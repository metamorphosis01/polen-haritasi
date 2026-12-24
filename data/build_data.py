"""Açık CAMS polen ve ECMWF rüzgar tahminini Türkiye kutusuna kesip site/data/tahmin.json yazar."""
import argparse, base64, datetime as dt, json, os, sys, tempfile, urllib.request
import numpy as np

BASE = "https://openmeteo.s3.amazonaws.com/data"
SPECIES = {"zeytin": "olive", "cayir": "grass", "hus": "birch", "kizilagac": "alder", "pelin": "mugwort", "ambrosia": "ragweed"}
TR = dt.timezone(dt.timedelta(hours=3))
STEP = 3  # saat
# Çıktı ızgaraları: kuzeyden güneye, batıdan doğuya
PG = dict(lat0=42.4, lon0=25.4, d=0.2, ny=35, nx=99)
WG = dict(lat0=48.0, lon0=19.0, d=0.5, ny=37, nx=67)  # komşu ülkeler ve denizler de
RG = dict(lat0=48.0, lon0=19.0, d=0.4, ny=46, nx=83)
# Kaynak ızgaraları (ilk satırın enlemi, enlem adımının işareti)
CAMS = dict(lat0=71.95, lon0=-24.95, dlat=-0.1, dlon=0.1, chunk=193, dt=1)
IFS = dict(lat0=-90.0, lon0=-180.0, dlat=0.25, dlon=0.25, chunk=104, dt=3)
MAX_POLLEN = 20000
MIN_FRAMES = 17  # en az iki tam gün


def encode_pollen(a):
    return np.clip(np.round(np.sqrt(np.maximum(a, 0)) * 4), 0, 255).astype(np.uint8)


def encode_wind(a):
    return np.clip(np.round(a * 4) + 128, 0, 255).astype(np.uint8)


def encode_rain(a):
    """mm/3 saat, karekök ölçekli."""
    return np.clip(np.round(np.sqrt(np.maximum(a, 0)) * 24), 0, 255).astype(np.uint8)


def axis(g):
    return g["lat0"] - g["d"] * np.arange(g["ny"]), g["lon0"] + g["d"] * np.arange(g["nx"])


def window(src, lats, lons):
    """Kaynaktan okunacak satır/sütun aralığı ve pencere içindeki kesirli konumlar."""
    r = (np.asarray(lats) - src["lat0"]) / src["dlat"]
    c = (np.asarray(lons) - src["lon0"]) / src["dlon"]
    c = np.minimum(c, src.get("ncol", 10**9) - 1)
    r0, c0 = int(np.floor(r.min())), int(np.floor(c.min()))
    r1, c1 = int(np.ceil(r.max())) + 1, int(np.ceil(c.max())) + 1
    return (r0, r1), (c0, c1), r - r0, c - c0


def bilinear(a, r, c):
    """a[satır, sütun, zaman] -> çıktı[zaman, enlem, boylam]"""
    i = np.minimum(np.floor(r).astype(int), a.shape[0] - 1)
    j = np.minimum(np.floor(c).astype(int), a.shape[1] - 1)
    i1, j1 = np.minimum(i + 1, a.shape[0] - 1), np.minimum(j + 1, a.shape[1] - 1)
    f, g = (r - i)[:, None, None], (c - j)[None, :, None]
    v = (a[np.ix_(i, j)] * (1 - f) + a[np.ix_(i1, j)] * f) * (1 - g) + (a[np.ix_(i, j1)] * (1 - f) + a[np.ix_(i1, j1)] * f) * g
    return np.moveaxis(v, 2, 0)


def validate_pollen(name, a):
    if not np.isfinite(a).all():
        raise ValueError(f"{name}: eksik değer var")
    if a.min() < -1 or a.max() > MAX_POLLEN:
        raise ValueError(f"{name}: olmayacak değer ({a.min():.1f}..{a.max():.1f})")


def validate_wind(a):
    if not np.isfinite(a).all():
        raise ValueError("rüzgar: eksik değer var")
    if np.abs(a).max() > 75 or np.abs(a).max() < 0.1:
        raise ValueError("rüzgar: olmayacak değer")


def validate_rain(a):
    if not np.isfinite(a).all():
        raise ValueError("yağış: eksik değer var")
    if a.min() < -0.5 or a.max() > 400:
        raise ValueError("yağış: olmayacak değer")


def frames_for(now, data_end):
    """Bugünün yerel gece yarısından başlayan 3 saatlik kareler (Unix saat), veri bitince kesilir."""
    day = now.astimezone(TR).replace(hour=0, minute=0, second=0, microsecond=0)
    h0 = int(day.timestamp()) // 3600
    last = int(data_end) // 3600 - 1
    f = [h for h in range(h0, h0 + 97, STEP) if h <= last]
    if len(f) < MIN_FRAMES:
        raise ValueError(f"tahmin çok kısa: {len(f)} kare")
    return f


class Remote:
    def __init__(self, cache):
        self.cache = cache
        os.makedirs(cache, exist_ok=True)

    def _get(self, url, path):
        for attempt in range(3):
            try:
                with urllib.request.urlopen(url, timeout=120) as r, open(path + ".part", "wb") as f:
                    while block := r.read(1 << 20):
                        f.write(block)
                os.replace(path + ".part", path)
                return
            except OSError:
                if attempt == 2:
                    raise

    def meta(self, model):
        p = os.path.join(self.cache, model + ".json")
        self._get(f"{BASE}/{model}/static/meta.json", p)
        with open(p) as f:
            return json.load(f)

    def read(self, model, var, chunk, rows, cols):
        import omfiles
        p = os.path.join(self.cache, f"{model}-{var}-{chunk}.om")
        if not os.path.exists(p):
            self._get(f"{BASE}/{model}/{var}/chunk_{chunk}.om", p)
        r = omfiles.OmFileReader(p)
        return np.asarray(r[rows[0]:min(rows[1], r.shape[0]), cols[0]:min(cols[1], r.shape[1]), 0:r.shape[2]])


def read_frames(src_api, model, var, src, grid, hours):
    lats, lons = axis(grid)
    if model == "cams_europe":
        lons = np.minimum(lons, 44.95)  # kaynağın doğu sınırı
    rows, cols, r, c = window(src, lats, lons)
    idx = [h // src["dt"] for h in hours]
    parts = {k: src_api.read(model, var, k, rows, cols) for k in sorted({i // src["chunk"] for i in idx})}
    a = np.stack([parts[i // src["chunk"]][:, :, i % src["chunk"]] for i in idx], axis=2)
    return bilinear(a, r, c)


def iso(h):
    return dt.datetime.fromtimestamp(h * 3600, dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def build(now, api):
    mc, mw = api.meta("cams_europe"), api.meta("ecmwf_ifs025")
    hours = frames_for(now, min(mc["data_end_time"], mw["data_end_time"]))
    b64 = lambda x: base64.b64encode(x.tobytes()).decode()
    pollen = {}
    for key, var in SPECIES.items():
        a = read_frames(api, "cams_europe", var + "_pollen", CAMS, PG, hours)
        validate_pollen(key, a)
        pollen[key] = None if a.max() < 0.5 else b64(encode_pollen(a))
    uv = [read_frames(api, "ecmwf_ifs025", f"wind_{k}_component_10m", IFS, WG, hours) for k in "uv"]
    w = np.stack(uv, axis=1)
    validate_wind(w)
    rain = read_frames(api, "ecmwf_ifs025", "precipitation", IFS, RG, hours)
    validate_rain(rain)
    return dict(v=1, uretim=now.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                kosu=iso(mc["last_run_initialisation_time"] // 3600), bas=iso(hours[0]), adim=STEP, kare=len(hours),
                izgara=PG, ruzgarIzgara=WG, polen=pollen, ruzgar=b64(encode_wind(w)),
                yagisIzgara=RG, yagis=b64(encode_rain(rain)))


def write(doc, out):
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(os.path.abspath(out)))
    with os.fdopen(fd, "w") as f:
        json.dump(doc, f, separators=(",", ":"))
    os.chmod(tmp, 0o644)
    os.replace(tmp, out)


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out", default="site/data/tahmin.json")
    p.add_argument("--cache", default=None)
    p.add_argument("--now", help="deneme için ISO tarih")
    a = p.parse_args(argv)
    now = dt.datetime.fromisoformat(a.now) if a.now else dt.datetime.now(dt.timezone.utc)
    with tempfile.TemporaryDirectory() as tmp:
        try:
            doc = build(now, Remote(a.cache or tmp))
        except Exception as e:
            print(f"HATA: {e}. Eski dosyaya dokunulmadı.", file=sys.stderr)
            return 1
    write(doc, a.out)
    print(f"{a.out}: {doc['kare']} kare, {doc['bas']} başlangıç, mevsimde: {[k for k, v in doc['polen'].items() if v]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
