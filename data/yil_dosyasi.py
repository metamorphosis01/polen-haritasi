"""data/hesap/sayfa/gunler.json (günlük hesabın yıllık dökümü) dosyasından site/data/hesap/yil-2026.json üretir.
Kullanım: python data/yil_dosyasi.py <gunler.json> <ilceler.json (bitki sırası)> <çıktı>"""
import json, sys
g = json.load(open(sys.argv[1]))[0]; d = json.load(open(sys.argv[2]))[0]
json.dump(dict(v=2, bas="2026-01-01", gun=g["gun"], bitkiler=[b["id"] for b in d["bitki"]], puan=g["puan"], polen=g["polen"],
               hava=dict(yagmur=g["yagmur"], kar=g["kar"], ruzgar=g["ruz"], sicaklik=g["sic"], u=g["u"], v=g["v"]), acma=dict(tepe=d["tepe"], pay=d["pay"])), open(sys.argv[3], "w"), separators=(",", ":"))
