import omr,numpy as np,pandas as pd,time,obs
from concurrent.futures import ThreadPoolExecutor
z=np.load('g1.npz');el=z['elev']
def gel(la,lo,h=.05): 
    i=int((42.5-la)/.005);j=int((lo-25.5)/.005);k=int(h/.005);a=el[max(0,i-k):i+k,max(0,j-k):j+k];return float(np.clip(a,0,None).mean())
R={}
def rd(y):
    if y not in R:R[y]=omr.rd(f'copernicus_era5_land/temperature_2m/year_{y}.om')
    return R[y]
def pt(k):
    la,lo,y=k
    for q in range(4):
        try:
            r=rd(y);best=None
            for di,dj in((0,0),(0,1),(0,-1),(1,0),(-1,0)):
                i=round((la+90)/.1)+di;j=round((lo+180)/.1)+dj;a=np.asarray(r[i,j,0:r.shape[2]]).ravel()
                if np.isfinite(a).mean()>.99:
                    n=len(a)//24;return a[:n*24].reshape(n,24).mean(1)[:365],gel(i*.1-90,j*.1-180)
            return None
        except Exception as e: time.sleep(1)
    return None
t=time.time()
K=[(la,lo,y) for la,lo,h,ys in obs.S.values() for y in ys]
A=pd.read_csv('/mnt/project-files/veri/atlas_izgara.csv',encoding='utf-8-sig')
rng=np.random.default_rng(1);P=pd.concat([A.sample(110,random_state=1),A[A['Fındık'].notna()].sample(25,random_state=1),A[A['Zeytin'].notna()].sample(35,random_state=1)]).drop_duplicates(['enlem','boylam'])
K+=[(r.enlem,r.boylam,y) for r in P.itertuples() for y in (2003,2007,2010)]
for y in {k[2] for k in K}: rd(y)
with ThreadPoolExecutor(40) as ex: o=list(ex.map(pt,K))
pd.to_pickle(({k:v for k,v in zip(K,o) if v},P),'ty.pkl');print(len(K),sum(v is not None for v in o),time.time()-t)
