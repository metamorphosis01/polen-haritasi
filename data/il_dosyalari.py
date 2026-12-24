"""Yavaş internet için yılı illere böler. Her il küçük bir dosya: site/data/hesap/il/<sıra>.json (sıra: ilin ilceler.json'da ilk görünüşü).
  ilce    ilçe sıraları
  hafta   ilçe x (genel puan + bitkiler) x 52: haftalık ortalama 0-100, 255 = bitkinin ilçede olup olmadığı bilinmiyor
  neden   (varsa) ilçe x [acik, ruzgar, yagmur, isi] x gün; etkiler +128
Kullanım: python data/il_dosyalari.py site/data/hesap <neden-2026.json veya -> site/data/hesap/il"""
import base64, gzip, json, os, sys
import numpy as np

H, NEDEN, CIKTI = sys.argv[1:4]
J = lambda p: json.load(open(p, encoding="utf-8"))
yer = J(f"{H}/ilceler.json")["ilceler"]; y = J(f"{H}/yil-2026.json"); kanit = J(f"{H}/gunluk.json")["kanit"]
ac = lambda s: np.frombuffer(gzip.decompress(base64.b64decode(s)), np.uint8)
n, G, K = len(yer), y["gun"], len(y["bitkiler"])
p = ac(y["puan"]).reshape(n, 1, G).astype(float); b = ac(y["polen"]).reshape(n, K, G).astype(float) * 2
bilinmiyor = np.stack([np.zeros(n, bool)] + [np.frombuffer(base64.b64decode(kanit[k]), np.uint8) == 0 for k in y["bitkiler"]], 1)
d = np.concatenate([np.where(p == 255, 0, p), b], 1)
hafta = np.stack([d[:, :, w * 7:min(G, w * 7 + 7) if w < 51 else G].mean(2) for w in range(52)], 2)
hafta = np.where(bilinmiyor[:, :, None], 255, np.rint(hafta)).astype(np.uint8)
z = lambda a: base64.b64encode(gzip.compress(a.tobytes(), 9, mtime=0)).decode()
ne = None
if NEDEN != "-":
    q = J(NEDEN); ne = np.stack([ac(q[a]).reshape(n, G) for a in ("acik", "ruzgar", "yagmur", "isi")], 1); tavan = np.frombuffer(base64.b64decode(q["tavan"]), np.uint8)
iller = list(dict.fromkeys(c[1] for c in yer)); os.makedirs(CIKTI, exist_ok=True); boy = []
for i, il in enumerate(iller):
    s = [k for k, c in enumerate(yer) if c[1] == il]
    o = dict(v=1, il=il, bas=y["bas"], gun=G, bitkiler=y["bitkiler"], ilce=s, hafta=z(hafta[s]))
    if ne is not None: o.update(neden=z(ne[s]), tavan=[int(tavan[k]) for k in s])
    json.dump(o, open(f"{CIKTI}/{i}.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":")); boy.append(os.path.getsize(f"{CIKTI}/{i}.json"))
print(len(iller), "il, dosya boyu en çok", max(boy), "ortalama", sum(boy) // len(boy))
