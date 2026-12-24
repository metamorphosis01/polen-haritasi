import re,json,numpy as np,pandas as pd,shapely
from shapely.geometry import Polygon,Point
from scipy.optimize import minimize
s=open('i.html').read();i=s.index('const REGION_GEO=')+17;RG=json.JSONDecoder().raw_decode(s[i:])[0]
P={k[8:]:Polygon([tuple(map(float,q.split(','))) for q in v['p'].split()]).buffer(0) for k,v in RG.items()}
T=pd.read_pickle('/root/w/tablo.pkl');c=T['c'];g=np.array(list(c.g),dtype=object)
U=shapely.simplify(shapely.union_all(shapely.simplify(g,.01).tolist() if False else shapely.buffer(shapely.simplify(g,.01),.005)),.02)
V=shapely.union_all([p.buffer(1.2) for p in P.values()])
b=V.bounds;t=U.bounds
x0=np.array([(b[2]-b[0])/(t[2]-t[0]),b[0]-t[0]*(b[2]-b[0])/(t[2]-t[0]),-(b[3]-b[1])/(t[3]-t[1]),b[1]+t[3]*(b[3]-b[1])/(t[3]-t[1]),0,0])
def tr(x,q): return np.c_[x[0]*q[:,0]+x[1]+x[4]*(q[:,1]-39)*(1 if 1 else 0),x[2]*q[:,1]+x[3]+x[5]*(q[:,0]-35)]
def iou(x):
    A=shapely.make_valid(shapely.transform(U,lambda q:tr(x,q)));return -A.intersection(V).area/A.union(V).area
sc=np.array([.5,15,.5,20,.5,.5]);r=minimize(lambda d:iou(x0+d*sc),np.zeros(6),method='Nelder-Mead',options=dict(maxiter=500,initial_simplex=np.vstack([np.zeros(6),np.eye(6)*.3])));x=x0+r.x*sc
print('IoU',-iou(x0),-iou(x),x)
q=tr(x,np.c_[c.boylam,c.enlem]);K=list(P);D=np.array([[P[k].distance(Point(*a)) for k in K] for a in q]);reg=np.array(K)[D.argmin(1)];print('dışta kalan',(D.min(1)>3).sum())
c=c.assign(bb=reg);print(c.groupby('bb').il.apply(lambda v:', '.join(v.value_counts().index[:7])).to_string())
json.dump(reg.tolist(),open('ilce_bolge.json','w'))
Y=json.load(open('yayilis.json'));ids=[a[0] for a in T['G']]
for j,k in enumerate(ids):
    if k not in Y: continue
    on={a for _,v in Y[k] for a in v};var=np.isin(reg,list(on));kn=T['kn'][:,j];yok=~var
    print(f"{k:10s} bölüm {len(on):2d} | sitede yok bizde tahmin {((kn==1)&yok).sum():3d} (pay ort {T['pay'][(kn==1)&yok,j].mean() if ((kn==1)&yok).any() else 0:.2f}) kayıtlı {((kn==3)&yok).sum():3d} | sitede var bizde bilinmiyor {((kn==0)&var).sum():3d}", sorted(set(K)-on) if 0<len(set(K)-on)<11 else '')
yk={}
for j,k in enumerate(ids):
    if k not in Y: continue
    on=[K.index(a) for _,v in Y[k] for a in v];d=D[:,sorted(set(on))].min(1)  # 5 birim ~ 12 km pay
    for i in np.where(d-D.min(1)>5)[0]: yk.setdefault(c.il[i]+'|'+c.ad[i],[]).append(k)
json.dump(dict(kaynak='Bizimbitkiler (2013). http://www.bizimbitkiler.org.tr, erişim 24 12 2026. Güner ve ark. 2012, Türkiye Bitkileri Listesi (Damarlı Bitkiler)',bolum=dict(zip(c.il+'|'+c.ad,[RG['yayilis_'+r]['n'] for r in reg])),bolumde_yok=yk),open('/root/w/bolum_yayilis.json','w'),ensure_ascii=False)
