import numpy as np,pandas as pd,obs
Tm,P=pd.read_pickle('ty.pkl');A=pd.read_csv('/mnt/project-files/veri/atlas_izgara.csv',encoding='utf-8-sig')
LR=.006
def ti(t): return float(t[:151].mean())   # Ocak-Mayıs ortalaması
X={}
for c,(la,lo,h,ys) in obs.S.items():
    v=[Tm[la,lo,y][0]+(Tm[la,lo,y][1]-h)*LR for y in ys if (la,lo,y) in Tm]
    if v:X[c]=np.mean([ti(t) for t in v])
if 'Sinop' not in X:
    X['Sinop']=9.0 # aşağıda ERA5 ile yenilenir
from fen import peak
OB={}
for (c,g) in list(obs.M)+list(obs.D): OB.setdefault(g,{})[c]=peak(c,g)
def fit(x,y,k0,lam):  # y=a-k(x-xm), k -> k0'a çekilir
    xm=x.mean();sx=((x-xm)**2).sum();k=(-((x-xm)*(y-y.mean())).sum()+lam*k0)/(sx+lam);return y.mean()+k*xm,k
if __name__=='__main__':
    print({c:round(x,1) for c,x in X.items()})
    for a in ['Fındık','Zeytin','Çavdar','Mısır','Elma','Kiraz','Badem','Erik','Buğday']:
        x=[];y=[]
        for r in P.itertuples():
            v=A.loc[r.Index,a];ts=[ti(Tm[r.enlem,r.boylam,q][0]) for q in(2003,2007,2010) if (r.enlem,r.boylam,q) in Tm]
            if not np.isnan(v) and ts:x.append(np.mean(ts));y.append(v*15.2+8)
        x=np.array(x);y=np.array(y);p=np.polyfit(x,y,1);print(a,len(y),'k=%.1f a=%.0f'%(-p[0],p[1]),'|e|=%.1f takvim=%.1f r=%.2f'%(np.abs(np.polyval(p,x)-y).mean(),np.abs(y-np.median(y)).mean(),np.corrcoef(x,y)[0,1]))
    tot=[]
    for g,o in sorted(OB.items()):
        cs=list(o);x=np.array([X[c] for c in cs]);y=np.array([o[c] for c in cs])
        if len(cs)<3:print(g,o);continue
        s=f'{g:11s} n={len(cs):2d} ham k={-np.polyfit(x,y,1)[0]:5.1f} '
        for k0 in (0,2,3,4):
            for lam in (30,):
                e=[]
                for i in range(len(cs)):
                    m=np.arange(len(cs))!=i;a,k=fit(x[m],y[m],k0,lam);e.append(a-k*x[i]-y[i])
                s+=f' k0={k0}:{np.mean(np.abs(e)):.0f}'
        e=[np.median(np.delete(y,i))-y[i] for i in range(len(cs))];s+=f' takvim:{np.mean(np.abs(e)):.0f}';print(s,{c:round(v) for c,v in o.items()})
