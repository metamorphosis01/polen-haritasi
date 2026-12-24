"""Günlük hesabı bir kez çalıştırır, iki dosya yazar: gunluk.json ve puanın nereden geldiğini gösteren neden.json.

Kullanım: python neden_hesap.py --out gunluk.json --neden neden.json
          python neden_hesap.py --yil 2026 --neden neden-2026.json --tavan tavan.json   (elle, yılda bir)

Puan şöyle ayrılır:
  tavan   ilçenin bitkileriyle, uygun havada 2026'da çıkabileceği en yüksek puan
  acik    o gün açık olan çiçeklerle, uygun havada çıkacak puan
  ruzgar, yagmur, isi   gerçek havanın puana etkisi; acik + ruzgar + yagmur + isi = puan
Etkiler, aynı hesabın o hava öğesi "uygun" değerde tutularak yeniden çalıştırılmasıyla bulunur. Öğeler birbirini
etkilediği için sıraya bağlı kalmasın diye 8 bileşimin hepsi hesaplanıp ortalaması alınır (Shapley değeri).
Rüzgarın yönü her çalıştırmada gerçektir, yalnız hızı değişir. Yağmur etkisi artı olabilir: yağmurda biriken polen
ilk kuru günde havalanır.
"""
import argparse, base64, datetime as dt, gzip, json, os, sys
from concurrent.futures import ProcessPoolExecutor
from math import factorial
import numpy as np
import gunluk_hesap as gh
import polen_model as pm

OGE = ("ruzgar", "yagmur", "isi")
UYGUN = dict(hiz=5.0, rh=50.0, t=15.0)      # 18 km/s rüzgar, kuru hava, %50 nem, 15 derece


def karisim(h, gercek):
    """gercek kümesindeki öğeler ölçülen/tahmin edilen değerde, ötekiler uygun değerde."""
    y = dict(h)
    if "ruzgar" not in gercek:
        k = UYGUN["hiz"] / np.maximum(np.hypot(h["u"], h["v"]), 0.1)
        y["u"], y["v"] = h["u"] * k, h["v"] * k
    if "yagmur" not in gercek:
        y["p"] = np.zeros_like(h["p"])
    if "isi" not in gercek:
        y["t"], y["rh"] = np.full_like(h["t"], UYGUN["t"]), np.full_like(h["rh"], UYGUN["rh"])
    return y


def _bir(a):
    girdi, m = a
    h, *kalan = girdi
    kural = kalan[4]
    return m, pm.genel_puan(pm.puan(pm.calistir(karisim(h, {o for i, o in enumerate(OGE) if m >> i & 1}), *kalan), kural), kural)


def bilesenler(girdi, isci=None):
    """girdi: pm.calistir ile aynı sırada. Döner: dict(puan, acik, ruzgar, yagmur, isi), hepsi [ilçe, gün]."""
    with ProcessPoolExecutor(isci or os.cpu_count()) as ex:
        s = dict(ex.map(_bir, [(girdi, m) for m in range(8)]))
    o = dict(puan=s[7], acik=s[0])
    for i, ad in enumerate(OGE):
        o[ad] = sum(factorial(b := bin(m).count("1")) * factorial(2 - b) / 6 * (s[m | 1 << i] - s[m]) for m in range(8) if not m >> i & 1)
    return o


def paket(o, gunler, tavan, uretim, sikistir=False):
    k = lambda x, e=0: np.clip(np.round(x + e), 0, 255).astype("u1").tobytes()
    b = lambda x: base64.b64encode(gzip.compress(x, 9, mtime=0) if sikistir else x).decode()
    return dict(v=1, uretim=uretim, gunler=gunler, gz=sikistir, tavan=base64.b64encode(k(tavan)).decode(), acik=b(k(o["acik"])), **{a: b(k(o[a], 128)) for a in OGE})


def era5_koy(h, bas, yol, E, B):
    """Yayımlanan yıl dosyası ERA5 havasıyla hesaplandı; ERA5'in kapsadığı saatlerde onu kullan. yol: t, p, d, u, v [enlem, boylam, saat] (35.5K, 25.5D, 0,25 derece) ve t0 (saat)."""
    e = np.load(yol); t0 = int(e["t0"]); fi, fj = (E - 35.5) / .25, (B - 25.5) / .25; i, j = fi.astype(int), fj.astype(int); a, b = (fi - i)[:, None], (fj - j)[:, None]
    il = lambda g: ((g[i, j] * (1 - a) + g[i + 1, j] * a) * (1 - b) + (g[i, j + 1] * (1 - a) + g[i + 1, j + 1] * a) * b).astype("f4")
    x = {k: il(e[k]) for k in "tpduv"}; son = int(np.where(np.all([np.isfinite(x[k]).all(0) for k in "tpduv"], 0))[0].max()) + 1
    rh = 100 * np.exp(17.62 * x["d"] / (243.1 + x["d"]) - 17.62 * x["t"] / (243.1 + x["t"])); k0 = t0 // 3 - bas; m = min(son // 3, h["t"].shape[1] - k0)
    uc = lambda q: q[:, :m * 3].reshape(len(E), -1, 3).mean(2)
    for ad, q in dict(t=x["t"], p=x["p"] * 3, rh=rh, u=x["u"], v=x["v"]).items(): h[ad][:, k0:k0 + m] = uc(q)


def yil_girdisi(yil, s, kural, era5=None):
    """Bütün yılın havası; çiçeklenme o yılın ocak-mayıs sıcaklığından."""
    k = gh.Kaynak(); ad = lambda g: int((dt.datetime(g.year, g.month, g.day, tzinfo=dt.timezone.utc) - dt.timedelta(hours=3)).timestamp()) // 10800
    y0 = dt.date(yil, 1, 1); bas = ad(y0 - dt.timedelta(days=gh.ISINMA)); son = min(ad(dt.date(yil + 1, 1, 1)), k.meta()["data_end_time"] // 10800)
    say = (son - bas) // 8; son = bas + say * 8; E, B = s["enlem"], s["boylam"]
    def oku(a):
        return np.concatenate([gh.ilceye(k.oku(a, n, min(son, n + 8 * 40)), E, B) for n in range(bas, son, 8 * 40)], 1)
    h = {a: oku(a) for a in ("t", "p", "rh", "u", "v")}
    if era5: era5_koy(h, bas, era5, E, B)
    isi = h["t"][:, gh.ISINMA * 8:][:, :151 * 8].mean(1) + s["dz_isi"]
    h["t"] += s["dz_yer"][:, None]; h["p"] = np.clip(h["p"], 0, None) / 3; h["rh"] = np.clip(h["rh"], 5, 100)
    d, yon = gh.geometri(s)
    return (h, -gh.ISINMA * 24, 3, s["pay"], pm.tepe_gunu(kural, isi), kural, np.full(len(kural), float(s["olcek"])), d, yon, s["alan"], gh.ISINMA), [(y0 + dt.timedelta(days=i)).isoformat() for i in range(say - gh.ISINMA)]


def main(argv=None):
    a = argparse.ArgumentParser(description=__doc__); a.add_argument("--out"); a.add_argument("--neden", required=True); a.add_argument("--yil", type=int); a.add_argument("--era5"); a.add_argument("--tarih"); a.add_argument("--tavan", default=os.path.join(gh.BURASI, "tavan.json"))
    a = a.parse_args(argv)
    kural = json.load(open(os.path.join(gh.BURASI, "kural.json"), encoding="utf-8"))["bitkiler"]; s = dict(np.load(os.path.join(gh.BURASI, "sabit.npz")))
    simdi = dt.datetime.fromisoformat(a.tarih).replace(tzinfo=dt.timezone.utc) if a.tarih else dt.datetime.now(dt.timezone.utc); ur = int(simdi.timestamp() * 1000)
    if a.yil:
        girdi, gunler = yil_girdisi(a.yil, s, kural, a.era5); o = bilesenler(girdi); tavan = np.maximum(o["acik"], o["puan"]).max(1)
        gh.yaz(dict(v=1, yil=a.yil, tavan=[int(round(float(x))) for x in tavan]), a.tavan); gh.yaz(paket(o, gunler, tavan, ur, True), a.neden)
        np.save(os.path.join(os.path.dirname(os.path.abspath(a.tavan)), "yil_puan_denetim.npy"), o["puan"]) if os.environ.get("DENETIM") else None
        print(f"{a.neden}: {len(gunler)} gün"); return 0
    # Günlük hesabın girdisini yakala: iki dosya aynı hesaptan çıksın
    asil, tut = pm.calistir, []
    def izle(*x):
        tut.append(x); return asil(*x)
    try:
        pm.calistir = izle
        try: doc, _, gp = gh.hesapla(simdi, gh.Kaynak(), s, kural)
        finally: pm.calistir = asil
        o = bilesenler(tut[0])
        if np.abs(o["puan"] - gp).max() > 0.01: raise ValueError("bileşenler puanla tutmuyor")
        tavan = np.array(json.load(open(a.tavan))["tavan"], "f4")
        if len(tavan) != len(gp): raise ValueError("tavan ilçe sayısı")
    except Exception as e:
        print(f"HATA: {e}. Eski dosyalara dokunulmadı.", file=sys.stderr); return 1
    if a.out: gh.yaz(doc, a.out)
    gh.yaz(paket(o, doc["gunler"], tavan, doc["uretim"]), a.neden)
    print(f"{len(doc['gunler'])} gün, {doc['gunler'][0]} başlangıç, puan ortalaması {gp.mean():.1f}"); return 0


if __name__ == "__main__":
    sys.exit(main())
