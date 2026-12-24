"""Natural Earth 50m ülke sınırlarından (kamu malı) komşu kara parçası: site/js/komsu.js
Kullanım: python3 data/komsu.py ne_50m_admin_0_countries.geojson"""
import json, sys
from shapely.geometry import box, shape
S = 390 / 19.3; SY = S / 0.7771
kutu = box(16, 26, 55, 51)
def d(g):
    o = []
    for p in ([g] if g.geom_type == "Polygon" else [x for x in g.geoms if x.geom_type == "Polygon"]):
        for r in [p.exterior, *p.interiors]:
            o.append("M" + "L".join(f"{(x-25.6)*S:.1f} {(42.15-y)*SY:.1f}" for x, y in list(r.coords)[:-1]) + "Z")
    return "".join(o)
l = []
for f in json.load(open(sys.argv[1]))["features"]:
    if f["properties"]["ADMIN"] == "Turkey": continue
    g = shape(f["geometry"]).buffer(0).intersection(kutu).simplify(0.03)
    if not g.is_empty: l.append(d(g))
open("site/js/komsu.js", "w").write("// data/komsu.py üretir: komşu ülkeler, Natural Earth 50m (kamu malı).\nexport const KOMSU = " + json.dumps(l) + ";\n")
print(len(l))
