import numpy as np,kural,obs,fen2,polen_model as pm,pandas as pd
from kos import *
C=kos(tep);o=float(np.median([AP*pay[:,g].mean()/C[:,g].sum(1).mean() for g in range(len(R))]));C*=o
ids=[r['id'] for r in R];ca=np.load('cams.npy')[...,:357]
la=((42.65-c.enlem)/.1).round().astype(int).clip(0,71).values;lo=((c.boylam-25.45)/.1).round().astype(int).clip(0,195).values
ok=(c.boylam<44.9).values
M=dict(zip(['zeytin','cayir','hus','kizilagac','pelin','ambrosia'],range(6)))
def rk(x): return np.argsort(np.argsort(x))
def r(a,b): return np.corrcoef(a,b)[0,1]
def ma(x,w=15): k=np.ones(w)/w;return np.apply_along_axis(lambda q:np.convolve(q,k,'same'),-1,x)
D={'tam':C}
W0={k:np.repeat(x.mean(1,keepdims=True),x.shape[1],1) for k,x in W3.items()};W0['p']=W0['p']*0;D['havasız']=kos(tep,W3=W0)*o
from itertools import product
for g,q in M.items():
    y=ca[q][la,lo][:,:357][ok];gi=ids.index(g);s=f'{g:9s} CAMS max {np.nanmax(y):.0f} '
    m=y.sum(1)>30
    for nm,X_ in D.items():
        x=X_[ok][:,gi,:357]
        pk=lambda v:(v.cumsum(1)>=v.sum(1,keepdims=True)/2).argmax(1)
        act=ma(y)>1; ax=np.log1p(x)-ma(np.log1p(x));ay=np.log1p(y)-ma(np.log1p(y))
        dly=[r(ax[i][act[i]],ay[i][act[i]]) for i in np.where(m)[0] if act[i].sum()>15 and ax[i][act[i]].std()>1e-6]
        ser=[r(np.log1p(x[i]),np.log1p(y[i])) for i in np.where(m)[0]]
        s+=f'| {nm}: ilçe n={m.sum()} mevsim ortası farkı med|{np.median(np.abs(pk(x)[m]-pk(y)[m])):.0f}g (işaretli {np.median(pk(x)[m]-pk(y)[m]):+.0f}) seri r={np.nanmedian(ser):.2f} günden güne r={np.nanmedian(dly) if dly else np.nan:.2f} uzamsal r={r(rk(x.sum(1)),rk(y.sum(1))):.2f} '
    print(s)
print('--- aylık bileşim (şehir dışarıda bırakılarak dönem)')
tot=[]
for ct in ['Balıkesir','Kütahya','Bitlis','Kuşadası','Kastamonu']:
    rw=T['c'];sh=[g for (cc,g) in obs.M if cc==ct];lat,lon,h,_=obs.S[ct]
    i=np.argmin((c.enlem-lat)**2+(c.boylam-lon)**2)
    obsM=np.stack([obs.M[ct,g] for g in sh]);prM=[];ol=[]
    for g in sh:
        a,k=kural.ab(g,haric=ct) ;rr=R[ids.index(g)];tp=np.clip(a-k*fen2.X[ct],rr['en_erken'],rr['en_gec']);e=pm.egri(np.arange(1,366),tp,rr['s1'],rr['s2'])
        mo=(pd.date_range('2025-01-01',periods=365).month.values);prM.append([e[mo==q].sum() for q in range(1,13)])
    prM=np.array(prM);ov=np.minimum(obsM,prM).sum(1);tot+=list(ov);print(ct,c.il[i],c.ad[i],'örtüşme ort %.2f'%ov.mean(),{g:round(x,2) for g,x in zip(sh,ov)})
print('genel örtüşme',np.mean(tot),len(tot))
for g in('zeytin','findik'):
    a,k=kural.ATL[g];e={ct:round(a-k*fen2.X[ct]-v) for ct,v in fen2.OB[g].items()};print('atlas->şehir',g,e,np.mean(np.abs(list(e.values()))))
np.savez('sonuc.npz',C=C.astype('f4'),tep=tep,isi=isi,olcek=o);gun=lambda x:x.reshape(n,nd,24)
np.savez('hava.npz',yagmur=gun(W['p']).sum(2),kar=gun(sn).sum(2),ruzgar=gun(np.hypot(W['u'],W['v'])).mean(2),sic=gun(W['t']).mean(2),u=gun(W['u']).mean(2),v=gun(W['v']).mean(2),rh=gun(W['rh']).mean(2))
P=pm.puan(C,R);GP=pm.genel_puan(P,R);np.savez('puan.npz',P=P.astype('f4'),GP=GP.astype('f4'))
print([(a+1,GP[:,int(a*30.4):int(a*30.4+30)].mean().round(),np.percentile(GP[:,int(a*30.4):int(a*30.4+30)],95).round()) for a in range(12)]);print('sınıf payı',[(np.mean((GP>=x)&(GP<y))).round(3) for x,y in((0,20),(20,50),(50,80),(80,101))])
# yağmur sonrası
hv=np.load('hava.npz');y=hv['yagmur'];G1=(y[:,1:-1]>3);kuru=(y[:,2:]<.3);tc=C.sum(1);s=np.arange(60,200)
q=(y[:,:-2]<.3)&G1&kuru;q[:,:58]=0;q[:,200:]=0;print('kuru→yağmur→kuru toplam polen',tc[:,:-2][q].mean(),tc[:,1:-1][q].mean(),tc[:,2:][q].mean(),q.sum())
