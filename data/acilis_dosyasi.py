"""Açılıştaki hareketli harita için küçük dosya: site/data/acilis.json
2026'nın 1 Şubat - 30 Haziran günlük puanları (ilçe başına 0-15 basamak), günlük ortalama rüzgar (kaba ızgara) ve günün en yaygın iki bitkisi.
Kullanım: python data/acilis_dosyasi.py site/data/hesap site/data/acilis.json"""
import base64, datetime as dt, gzip, json, sys
import numpy as np

H, CIKTI = sys.argv[1:3]
yer = json.load(open(f"{H}/ilceler.json"))["ilceler"]
y = json.load(open(f"{H}/yil-2026.json"))
kural = json.load(open(f"{H}/kural.json"))
ac = lambda s, t=np.uint8: np.frombuffer(gzip.decompress(base64.b64decode(s)), t)
b64 = lambda a: base64.b64encode(a.tobytes()).decode()
n, G, K = len(yer), y["gun"], len(y["bitkiler"])
bas, son = dt.date(2026, 2, 1), dt.date(2026, 6, 30)
g0, g1 = (bas - dt.date.fromisoformat(y["bas"])).days, (son - dt.date.fromisoformat(y["bas"])).days + 1

p = ac(y["puan"]).reshape(n, G)[:, g0:g1].astype(float)
p = np.where(p == 255, 0, p)
d = np.rint(p / 100 * 15).astype(np.uint8)
if d.shape[1] % 2: d = np.pad(d, ((0, 0), (0, 1)))
paket = (d[:, ::2] << 4 | d[:, 1::2]).astype(np.uint8)

la, lo = np.array([c[2] for c in yer]), np.array([c[3] for c in yer])
Z = dict(la=42.2, lo=25.6, d=1.5, ny=5, nx=14)
u, v = (ac(y["hava"][k]).reshape(n, G)[:, g0:g1].astype(float) for k in "uv")
ruz = np.zeros((Z["ny"], Z["nx"], g1 - g0, 2), np.uint8)
for i in range(Z["ny"]):
    for j in range(Z["nx"]):
        m = np.hypot(la - (Z["la"] - i * Z["d"]), (lo - (Z["lo"] + j * Z["d"])) * 0.77)
        s = np.argsort(m)[:12]; w = 1 / (m[s] + 0.2); w /= w.sum()
        ruz[i, j, :, 0] = np.rint(w @ u[s]); ruz[i, j, :, 1] = np.rint(w @ v[s])

pol = ac(y["polen"]).reshape(n, K, G)[:, :, g0:g1].astype(float) * 2
say = (pol >= kural.get("sinif", [20])[0]).sum(0)          # bitki x gün: en az "orta" uçtuğu ilçe
iki = np.argsort(-say, 0)[:2].T
json.dump(dict(v=1, bas=str(bas), gun=g1 - g0, bitkiler=y["bitkiler"], one=[[int(b) if say[b, g] else -1 for b in iki[g]] for g in range(g1 - g0)],
               yer=b64(np.rint(np.stack([(la - 35) * 6000, (lo - 25) * 3000], 1)).astype("<u2")), puan=b64(paket), izgara=Z, ruzgar=b64(ruz)),
          open(CIKTI, "w"), separators=(",", ":"))
