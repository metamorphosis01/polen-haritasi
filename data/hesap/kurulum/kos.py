import sys;sys.path.insert(0,'hesap')
import numpy as np,pandas as pd,time,kural,polen_model as pm,json
t0=time.time();T=pd.read_pickle('tablo.pkl');c=T['c'];n=len(c)
E=np.load('era26.npz');I=np.load('ifs.npz');z=np.load('g1.npz');el=np.clip(z['elev'],0,None)
# ızgara yüksekliği (0.25)
ge=np.zeros((29,79))
for i in range(29):
    for j in range(79):
        y=(42.5-(35.5+.25*i))/.005;x=(.25*j)/.005;a=el[int(max(0,y-25)):int(max(1,y+25)),int(max(0,x-25)):int(x+25)];ge[i,j]=a.mean() if a.size else 0
fi=(c.enlem.values-35.5)/.25;fj=(c.boylam.values-25.5)/.25;i=fi.astype(int);j=fj.astype(int);a=(fi-i)[:,None];b=(fj-j)[:,None]
def bil(g): g=np.asarray(g);return (g[i,j]*(1-a)+g[i+1,j]*a)*(1-b)+(g[i,j+1]*(1-a)+g[i+1,j+1]*a)*b
H=lambda g:bil(g).astype('f4')
gz=bil(ge[...,None])[:,0];dz=(gz-(.7*c.yuk_yerlesim+.3*c.yuk_orman).values)*.006;dzy=(gz-c.yuk_yerlesim.values)*.006
S0=int(E['t0']);nh=8568
def full(k):
    g=H(E[k]);
    return g
t=full('t');p=full('p');sn=full('s');dd=full('d');u=full('u');v=full('v')
rh=100*np.exp(17.62*dd/(243.1+dd)-17.62*t/(243.1+t))
last=np.where(np.isfinite(t).all(0)&np.isfinite(p).all(0)&np.isfinite(u).all(0))[0].max();print('ERA5 son saat',last/24)
NH=(int(I['t0'])-S0)+I['t'].shape[2]*3
def ext(era,key,rate=False):
    q=H(I[key]);
    if rate:q=q/3
    out=np.zeros((n,NH),'f4');off=int(I['t0'])-S0
    out[:,off:]=np.repeat(q,3,1)
    if rate: # 3 saatlik yağış önceki 3 saatin toplamı
        out[:,off:]=np.repeat(q,3,1)
    out[:,:last+1]=era[:,:last+1];return out
W=dict(t=ext(t,'t')+dzy[:,None].astype('f4'),p=np.clip(ext(p,'p',True),0,None),rh=np.clip(ext(rh,'rh'),5,100),u=ext(u,'u'),v=ext(v,'v'));sn=ext(sn,'s',True)
# yerel saat = UTC+3: 1 Ocak 00 yerel, dizinin 3 saat öncesi; ilk günü 3 saatle doldur
W={k:np.concatenate([x[:,:3],x],1) for k,x in W.items()};sn=np.concatenate([sn[:,:3],sn],1)
nd=W['t'].shape[1]//24;W={k:x[:,:nd*24] for k,x in W.items()};sn=sn[:,:nd*24];print('gün',nd,time.time()-t0)
isi=W['t'][:,:151*24].mean(1)+(dz-dzy)
# 3 saatlik adıma indir
s3=lambda x:x[:,:nd*24].reshape(n,-1,3).mean(2)
W3={k:s3(x) for k,x in W.items()}
R=kural.kural();tep=pm.tepe_gunu(R,isi)
d=T['d'];xy=T['xy'];yon=(xy[:,None]-xy[None])/np.maximum(d,1)[...,None]
AP=21000/100
pay=(T['pay']).astype('f4')
def kos(tep,W3=W3,R=R): return pm.calistir(W3,0,3,pay,tep,R,np.ones(len(R)),d,yon.astype('f4'),c.alan.values)
if __name__=='__main__':
    C=kos(tep);print(C.shape,time.time()-t0)
    # ölçek: yıllık toplam = bölge payı x 21.000 tane·gün/m3 (ülke ortalaması)
    ol=np.array([AP*pay[:,g].mean()/C[:,g,:].sum(1).mean() for g in range(len(R))]);print('ölçek',ol.round(0))
    o=float(np.median(ol));C*=o;np.savez('sonuc.npz',C=C.astype('f4'),tep=tep,isi=isi,olcek=o)
    gun=lambda x:x.reshape(n,nd,24)
    np.savez('hava.npz',yagmur=gun(W['p']).sum(2),kar=gun(sn).sum(2),ruzgar=gun(np.hypot(W['u'],W['v'])).mean(2),sic=gun(W['t']).mean(2),u=gun(W['u']).mean(2),v=gun(W['v']).mean(2),rh=gun(W['rh']).mean(2))
    P=pm.puan(C,R);GP=pm.genel_puan(P,R);np.savez('puan.npz',P=P.astype('f4'),GP=GP.astype('f4'))
    print('genel puan yüzdelikleri',np.percentile(GP,[5,25,50,75,90,95,99]).round(1))
    for ay in range(12):
        s=slice(int(ay*30.4),int(ay*30.4+30));print(ay+1,GP[:,s].mean().round(1),np.percentile(GP[:,s],95).round(1),[(R[q]['id'],round(float(P[:,q,s].mean()),1)) for q in np.argsort(-P[:,:,s].mean((0,2)))[:4]])
    print(time.time()-t0)
