"""Her gün çalışır: açık ECMWF tahminini okur, 973 ilçe x 32 bitki grubu için polen uçuşunu hesaplar, gunluk.json yazar.

Kullanım: python gunluk_hesap.py --out site/data/gunluk.json     (deneme: --tarih 2026-05-10)
Gerekenler: numpy, omfiles, fsspec, urllib3. Yanındaki sabit.npz ve kural.json dosyalarını kullanır.
"""
import argparse, base64, datetime as dt, json, os, sys, tempfile, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import polen_model as pm

KOK = "https://openmeteo.s3.amazonaws.com/data/"
MODEL, ADIM, PARCA = "ecmwf_ifs025", 3, 104          # 3 saatlik adım, dosya başına 104 adım
KUTU = dict(lat0=35.5, lon0=25.5, d=0.25, ny=29, nx=79)
DEG = dict(t="temperature_2m", p="precipitation", s="snowfall_water_equivalent", rh="relative_humidity_2m", u="wind_u_component_10m", v="wind_v_component_10m")
SINIR = dict(t=(-60, 60), p=(-0.1, 300), s=(-0.1, 300), rh=(-1, 130), u=(-75, 75), v=(-75, 75))
ISINMA, GUN = 14, 5
BURASI = os.path.dirname(os.path.abspath(__file__))


def ag():
    import urllib3
    kw = dict(maxsize=48, retries=urllib3.Retry(5, backoff_factor=0.5, status_forcelist=[500, 502, 503, 504]))
    ca = os.environ.get("SSL_CERT_FILE")
    if ca:
        kw["ca_certs"] = ca
    px = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    return urllib3.ProxyManager(px, **kw) if px else urllib3.PoolManager(**kw)


class Kaynak:
    """Büyük dosyanın yalnızca Türkiye kutusunu okur."""
    def __init__(self):
        from fsspec import AbstractFileSystem
        havuz = self.havuz = ag()

        class FS(AbstractFileSystem):
            def info(self, path, **k):
                r = havuz.request("HEAD", KOK + path)
                if r.status != 200:
                    raise OSError(f"{path}: {r.status}")
                return dict(name=path, size=int(r.headers["Content-Length"]), type="file")

            def size(self, path):
                return self.info(path)["size"]

            def cat_file(self, path, start=None, end=None, **k):
                r = havuz.request("GET", KOK + path, headers={"Range": f"bytes={start}-{end - 1}"})
                if r.status != 206:
                    raise OSError(f"{path}: {r.status}")
                return r.data
        self.fs = FS(skip_instance_cache=True)

    def meta(self):
        r = self.havuz.request("GET", f"{KOK}{MODEL}/static/meta.json")
        return json.loads(r.data)

    def parca(self, deg, no):
        import omfiles
        i0, j0 = round((KUTU["lat0"] + 90) / KUTU["d"]), round((KUTU["lon0"] + 180) / KUTU["d"])
        for deneme in range(4):
            try:
                r = omfiles.OmFileReader.from_fsspec(self.fs, f"{MODEL}/{deg}/chunk_{no}.om")
                nt = r.shape[2]
                with ThreadPoolExecutor(8) as ex:
                    sat = ex.map(lambda i: np.asarray(r[i, j0:j0 + KUTU["nx"], 0:nt]).reshape(KUTU["nx"], nt), range(i0, i0 + KUTU["ny"]))
                    return np.stack(list(sat)).astype("f4")
            except (OSError, RuntimeError):
                if deneme == 3:
                    raise
                time.sleep(1 + deneme)

    def oku(self, ad, a0, a1):
        """Unix'ten beri 3 saatlik adım numarası a0..a1 (a1 hariç)."""
        nolar = list(range(a0 // PARCA, (a1 - 1) // PARCA + 1))
        with ThreadPoolExecutor(4) as ex:
            x = np.concatenate(list(ex.map(lambda n: self.parca(DEG[ad], n), nolar)), 2)
        x = x[:, :, a0 - nolar[0] * PARCA:a1 - nolar[0] * PARCA]
        lo, hi = SINIR[ad]
        if x.shape[2] != a1 - a0 or not np.isfinite(x).all() or x.min() < lo or x.max() > hi:
            raise ValueError(f"{ad}: eksik ya da olmayacak değer")
        return x


def ilceye(g, enlem, boylam):
    fi, fj = (enlem - KUTU["lat0"]) / KUTU["d"], (boylam - KUTU["lon0"]) / KUTU["d"]
    i, j = np.minimum(fi.astype(int), KUTU["ny"] - 2), np.minimum(fj.astype(int), KUTU["nx"] - 2)
    a, b = (fi - i)[:, None], (fj - j)[:, None]
    return ((g[i, j] * (1 - a) + g[i + 1, j] * a) * (1 - b) + (g[i, j + 1] * (1 - a) + g[i + 1, j + 1] * a) * b).astype("f4")


def b64(x, carp=1, ekle=0, yok=None):
    q = np.clip(np.round(x * carp + ekle), 0, 254).astype("u1")
    if yok is not None:
        q[yok] = 255
    return base64.b64encode(q.tobytes()).decode()


def geometri(s):
    xy = np.c_[s["boylam"] * 111.3 * np.cos(np.radians(39)), s["enlem"] * 111.2]
    f = xy[:, None] - xy[None]
    d = np.hypot(f[..., 0], f[..., 1])
    return d, (f / np.maximum(d, 1)[..., None]).astype("f4")


def tepeler(kural, s, isi, gun):
    """Eylülden sonra kış ve bahar bitkileri için gelecek yılın (normal) sıcaklığı kullanılır."""
    t = pm.tepe_gunu(kural, isi)
    if gun > 240:
        n = pm.tepe_gunu(kural, s["normal"].mean(1) + s["dz_isi"])
        t = np.where(n < 150, n, t)
    return t


def hesapla(simdi, k, s, kural, gun_say=GUN):
    TR3 = dt.timedelta(hours=3)
    bugun = (simdi.astimezone(dt.timezone.utc) + TR3).date()
    adim = lambda g: int((dt.datetime(g.year, g.month, g.day, tzinfo=dt.timezone.utc) - TR3).timestamp()) // 10800
    bas, son = adim(bugun - dt.timedelta(days=ISINMA)), adim(bugun + dt.timedelta(days=gun_say))
    son = min(son, k.meta()["data_end_time"] // 10800)
    say = (son - bas) // 8 - ISINMA
    if say < 2:
        raise ValueError("tahmin iki günden kısa")
    son = bas + (ISINMA + say) * 8
    E, B = s["enlem"], s["boylam"]
    h = {a: ilceye(k.oku(a, bas, son), E, B) for a in DEG}
    h["t"] += s["dz_yer"][:, None]
    h["p"] = np.clip(h["p"], 0, None) / 3
    h["rh"] = np.clip(h["rh"], 5, 100)
    # Ocak-mayıs sıcaklığı: geçen günler gerçek, kalan günler normal
    yil = bugun.year
    y0, bugun_ad = adim(dt.date(yil, 1, 1)), min(adim(bugun), adim(dt.date(yil, 6, 1)))
    seri = s["normal"].copy()
    ng = (bugun_ad - y0) // 8
    if ng >= 1:
        g = ilceye(k.oku("t", y0, y0 + ng * 8), E, B)
        ng = min(ng, 151)
        seri[:, :ng] = g[:, :ng * 8].reshape(len(E), ng, 8).mean(2)
    gun = bugun.timetuple().tm_yday
    tep = tepeler(kural, s, seri.mean(1) + s["dz_isi"], gun)
    d, yon = geometri(s)
    c = pm.calistir(h, (gun - 1 - ISINMA) * 24, 3, s["pay"], tep, kural, np.full(len(kural), float(s["olcek"])), d, yon, s["alan"], ISINMA)
    p = pm.puan(c, kural)
    gp = pm.genel_puan(p, kural)
    gunluk = lambda x: x[:, ISINMA * 8:].reshape(len(E), say, 8)
    yok = np.repeat(s["kanit"][:, :, None] == 0, say, 2)
    return dict(v=1, uretim=int(simdi.timestamp() * 1000), gunler=[(bugun + dt.timedelta(days=i)).isoformat() for i in range(say)],
                bitkiler=[x["id"] for x in kural],
                hava=dict(yagmur=b64(gunluk(h["p"]).sum(2) * 3, 4), kar=b64(gunluk(h["s"]).sum(2), 4), ruzgar=b64(gunluk(np.hypot(h["u"], h["v"])).mean(2), 8), sicaklik=b64(gunluk(h["t"]).mean(2), 1, 60)),
                polen={x["id"]: b64(p[:, i], yok=yok[:, i]) for i, x in enumerate(kural)},
                puan=b64(gp), kanit={x["id"]: b64(s["kanit"][:, i]) for i, x in enumerate(kural)}), c, gp


def yaz(doc, out):
    kl = os.path.dirname(os.path.abspath(out)); os.makedirs(kl, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=kl)
    with os.fdopen(fd, "w") as f:
        json.dump(doc, f, separators=(",", ":"))
    os.chmod(tmp, 0o644); os.replace(tmp, out)


def main(argv=None):
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument("--out", default="gunluk.json"); a.add_argument("--tarih")
    a = a.parse_args(argv)
    simdi = dt.datetime.fromisoformat(a.tarih).replace(tzinfo=dt.timezone.utc) if a.tarih else dt.datetime.now(dt.timezone.utc)
    with open(os.path.join(BURASI, "kural.json"), encoding="utf-8") as f:
        kural = json.load(f)["bitkiler"]
    s = dict(np.load(os.path.join(BURASI, "sabit.npz")))
    try:
        doc, _, gp = hesapla(simdi, Kaynak(), s, kural)
    except Exception as e:
        print(f"HATA: {e}. Eski dosyaya dokunulmadı.", file=sys.stderr)
        return 1
    yaz(doc, a.out)
    print(f"{a.out}: {len(doc['gunler'])} gün, {doc['gunler'][0]} başlangıç, ilçe puanı ortalama {gp.mean():.1f}, en yüksek {gp.max():.0f}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
