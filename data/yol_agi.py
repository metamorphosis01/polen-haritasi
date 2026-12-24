"""Natural Earth 10m yollarından (kamu malı) Türkiye ana yol ağı: site/data/yollar.json
Kullanım: python data/yol_agi.py ne_10m_roads.geojson site/data/hesap/ilceler.json site/data/yollar.json"""
import json, sys, math, heapq
from collections import defaultdict
from shapely.geometry import LineString, Point
from shapely import STRtree
from shapely.ops import unary_union
KUTU = (25.6, 35.7, 44.95, 42.3); KAT = 1.03  # sadeleştirilmiş çizginin gerçek yoldan kısalığı
km = lambda a, b: math.hypot((a[1] - b[1]) * 111.2, (a[0] - b[0]) * 111.3 * math.cos(math.radians((a[1] + b[1]) / 2)))
yuv = lambda p: (round(p[0], 3), round(p[1], 3))
def sade(p, e=0.6):
    if len(p) < 3: return p
    (x0, y0), (x1, y1) = p[0], p[-1]; L = km(p[0], p[-1]); en, n = 0, 0
    for i in range(1, len(p) - 1):
        a, b = km(p[0], p[i]), km(p[i], p[-1]); s = (a + b + L) / 2
        h = 2 * math.sqrt(max(0, s * (s - a) * (s - b) * (s - L))) / L if L > 0.01 else a
        if h > en: en, n = h, i
    return [p[0], p[-1]] if en < e else sade(p[:n + 1], e)[:-1] + sade(p[n:], e)
# Veride olmayan yeni otoyollar ve eksik bağlantılar; ilçe merkezleri üzerinden yaklaşık (enlem, boylam)
EK = [[(40.80, 29.43), (40.70, 29.52), (40.49, 29.31), (40.27, 29.06), (40.22, 28.85), (40.04, 28.40), (39.92, 28.16), (39.64, 27.89), (39.19, 27.99), (38.92, 27.84), (38.61, 27.43), (38.47, 27.22)],  # Gebze-İzmir otoyolu
      [(39.80, 32.81), (39.44, 33.10), (38.94, 33.54), (38.37, 34.03), (37.97, 34.68), (37.42, 34.87), (37.03, 35.15)],  # Ankara-Niğde-Pozantı-Adana
      [(37.87, 32.48), (37.42, 31.85), (37.05, 31.79), (36.79, 31.44)], [(37.85, 27.84), (37.61, 28.06), (37.34, 28.14), (37.21, 28.36)]]  # Konya-Manavgat, Aydın-Muğla
def main(giris, ilce, cikis):
    g = defaultdict(dict)
    bag = lambda a, b: a != b and (g[a].__setitem__(b, km(a, b)), g[b].__setitem__(a, km(a, b)))
    say = 0; hatlar = []; otoyol = []; ana_yol = []; yavas = {}  # yavas: (a, b) -> otoyola göre süre katsayısı
    ilc = json.load(open(ilce))["ilceler"]; hucre = defaultdict(list)
    for c in ilc: hucre[int(c[2] * 2), int(c[3] * 2)].append((c[3], c[2]))
    yakin = lambda p, r: any(km(p, q) < r for i in (-1, 0, 1) for j in (-1, 0, 1) for q in hucre[int(p[1] * 2) + i, int(p[0] * 2) + j])
    for f in json.load(open(giris))["features"]:
        if (f["properties"].get("type") or "").startswith("Ferry"): continue
        G = f["geometry"]
        if not G: continue
        for hat in ([G["coordinates"]] if G["type"] == "LineString" else G["coordinates"]):
            if any(KUTU[0] < p[0] < KUTU[2] and KUTU[1] < p[1] < KUTU[3] for p in hat):
                l = LineString(hat); hatlar.append(l); q = f["properties"]
                if q.get("expressway"): otoyol.append(l)
                elif q["scalerank"] <= 6: ana_yol.append(l)
    # Kesişen yollar düğümde birleşsin
    birlik = unary_union(hatlar); ao, aa = STRtree(otoyol), STRtree(ana_yol)
    def kat(a, b):
        p = Point((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        return 1.0 if len(ao.query(p, "dwithin", 0.002)) else 1.25 if len(aa.query(p, "dwithin", 0.002)) else 1.5
    for hat in birlik.geoms:
        hat = [yuv(p) for p in hat.coords]
        for a, b in zip(hat, hat[1:]):
            if all(yakin(p, 45) for p in (a, b)): bag(a, b); say += 1; yavas[a, b] = yavas[b, a] = kat(a, b)
    for e in EK:
        n = []
        for la, lo in e:
            b = min(g, key=lambda q: km(q, (lo, la))); p = (lo, la); n.append(p)
            if km(b, p) < 12: g[p]; bag(b, p)
        for a, b in zip(n, n[1:]): bag(a, b); yavas[a, b] = yavas[b, a] = 1.0 if e in EK[:2] else 1.25
    # Kopuk uçları en yakın yola bağla
    def parcalar():
        gor, o = {}, 0
        for s in list(g):
            if s in gor: continue
            y = [s]; gor[s] = o
            while y:
                a = y.pop()
                for b in g[a]:
                    if b not in gor: gor[b] = o; y.append(b)
            o += 1
        return gor, o
    h = defaultdict(list)
    for a in g: h[int(a[0] * 10), int(a[1] * 10)].append(a)
    cev = lambda a: [b for i in (-1, 0, 1) for j in (-1, 0, 1) for b in h[int(a[0] * 10) + i, int(a[1] * 10) + j] if b != a]
    for a in [a for a in g if len(g[a]) == 1]:
        k = [b for b in cev(a) if b not in g[a]]
        if k:
            b = min(k, key=lambda b: km(a, b))
            if km(a, b) < 6: bag(a, b)
    gor, o = parcalar(); print("parça", o, "düğüm", len(g))
    while o > 1:
        boy = defaultdict(list)
        for a, k in gor.items(): boy[k].append(a)
        ana = max(boy, key=lambda k: len(boy[k])); A = boy[ana]; en = (1e9,)
        for k, B in boy.items():
            if k == ana: continue
            m = min(((km(a, b), a, b) for b in (B[:: max(1, len(B) // 15)] + [x for x in B if len(g[x]) == 1]) for a in A), key=lambda t: t[0])
            if m[0] < 12: bag(m[1], m[2])
            else:
                for b in B:
                    for q in list(g[b]): g[q].pop(b, None)
                    g.pop(b, None)
        gor, o = parcalar()
    # Yalnız kavşakları düğüm yap, aradaki çizgiyi sadeleştir
    kav = {a for a in g if len(g[a]) != 2}; no = {}; kenar = []; gec = set()
    num = lambda a: no.setdefault(a, len(no))
    for s in kav:
        for b in g[s]:
            if (s, b) in gec: continue
            y, onc, u, L = [s], s, b, g[s][b]; W = L * yavas.get((s, b), 1.5)
            while u not in kav: y.append(u); n = next(q for q in g[u] if q != onc); L += g[u][n]; W += g[u][n] * yavas.get((u, n), 1.5); onc, u = u, n
            y.append(u); gec.add((s, b)); gec.add((u, onc))
            if u != s: kenar.append([num(s), num(u), round(L * KAT, 1), [round(v, 3) for p in sade(y)[1:-1] for v in p], round(W / L, 2)])
    json.dump(dict(v=1, kaynak="Natural Earth 10m roads, kamu malı", dugum=[v for a in no for v in a], kenar=kenar), open(cikis, "w"), separators=(",", ":"))
    print("kavşak", len(no), "kenar", len(kenar))
if __name__ == "__main__": main(*sys.argv[1:])
