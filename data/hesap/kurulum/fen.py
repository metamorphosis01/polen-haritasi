import numpy as np,pandas as pd,obs,ty,itertools,json
Tm,P=pd.read_pickle('ty.pkl');A=pd.read_csv('/mnt/project-files/veri/atlas_izgara.csv',encoding='utf-8-sig')
LR=.0060; TB=[0,3,5,8]
def T(la,lo,h,y): 
    v=Tm.get((la,lo,y)); 
    return None if v is None else v[0]+(v[1]-h)*LR
GRID=np.arange(20,3000,10)
def gdoy(t,tb,F): 
    c=np.cumsum(np.clip(t-tb,0,None));return np.searchsorted(c,F)+1
def gval(t,tb,doy): return np.cumsum(np.clip(t-tb,0,None))[int(np.clip(doy,1,365))-1]
C={}
for c,(la,lo,h,ys) in obs.S.items():
    ts=[T(la,lo,h,y) for y in ys];ts=[x for x in ts if x is not None]
    if ts:C[c]=np.stack(ts)
    else: print('sıcaklık yok',c)
G=sorted({g for _,g in list(obs.M)+list(obs.D)})
def peak(c,g):
    if (c,g) in obs.M:
        v=obs.M[c,g].copy();v[v<.03*v.max()]=0;return float((v*obs.mid).sum()/v.sum())
    return float(obs.D[c,g][1])
OB={g:{c:peak(c,g) for c in C if (c,g) in obs.M or (c,g) in obs.D} for g in G}
def pred(c,tb,F): return np.mean([gdoy(t,tb,F) for t in C[c]])
def fit(cs,g):
    best=None
    for tb in TB:
        Fc=np.array([np.mean([gval(t,tb,OB[g][c]) for t in C[c]]) for c in cs])
        for F in np.linspace(Fc.min(),Fc.max(),25)+1:
            e=np.mean([abs(pred(c,tb,F)-OB[g][c]) for c in cs])
            if best is None or e<best[0]: best=(e,tb,F)
    return best
if __name__=='__main__':
    for g in G:
        cs=list(OB[g]);y=np.array([OB[g][c] for c in cs])
        if len(cs)<3: print(g,OB[g]);continue
        eg=[];ec=[]
        for c in cs:
            r=[x for x in cs if x!=c];b=fit(r,g);eg.append(pred(c,b[1],b[2])-OB[g][c]);ec.append(np.median([OB[g][x] for x in r])-OB[g][c])
        b=fit(cs,g);print(f"{g:11s} n={len(cs):2d} GDD tb={b[1]} F={b[2]:.0f} LOO|e|={np.mean(np.abs(eg)):.0f} takvim|e|={np.mean(np.abs(ec)):.0f} ",{c:(round(OB[g][c]),round(pred(c,b[1],b[2]))) for c in cs})
    print('ATLAS')
    for a in ['Fındık','Zeytin','Çavdar','Mısır','Elma','Kiraz','Badem','Yulaf','Buğday']:
        X=[];Y=[]
        for r in P.itertuples():
            v=A.loc[r.Index,a]
            if np.isnan(v): continue
            ts=[Tm.get((r.enlem,r.boylam,y)) for y in(2003,2007,2010)];ts=[x[0] for x in ts if x]
            if ts: X.append(ts);Y.append(v*15.2+8)
        Y=np.array(Y);best=None
        for tb in TB:
            Fm=[np.mean([gval(t,tb,y) for t in x]) for x,y in zip(X,Y)]
            for F in np.percentile(Fm,[30,40,50,60,70]):
                e=np.array([np.mean([gdoy(t,tb,F) for t in x]) for x in X])-Y;m=np.abs(e).mean()
                if best is None or m<best[0]:best=(m,tb,F,np.corrcoef(e+Y,Y)[0,1])
        print(a,len(Y),'ort',Y.mean().round(),'takvim|e|',np.abs(Y-np.median(Y)).mean().round(1),'GDD|e|,tb,F,r',[round(float(x),2) for x in best])
