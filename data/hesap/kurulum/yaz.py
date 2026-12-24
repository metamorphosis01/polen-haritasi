import sys;sys.path.insert(0,'hesap')
import numpy as np,json,shapely,csv,base64,datetime as dt,os
from kos import *
import gunluk_hesap as gh
r=np.load('sonuc.npz');PP=np.load('puan.npz');P=PP['P'][...,:365].copy();GP=PP['GP'][:,:365];hv=np.load('hava.npz')
kn=T['kn'];c=T['c'];os.makedirs('hesap',exist_ok=True)
nr=bil(np.load('norm.npy').mean(0)).astype('f4')
np.savez_compressed('hesap/sabit.npz',enlem=c.enlem.values,boylam=c.boylam.values,alan=c.alan.values,pay=pay,kanit=kn,normal=nr,dz_isi=dz,dz_yer=dzy.astype('f4'),olcek=r['olcek'])
print('normal isi',(nr.mean(1)+dz).mean(),'2026',r['isi'].mean())
KJ=dict(v=1,sinif=[20,50,80],sinif_ad=['Düşük','Orta','Yüksek','Çok yüksek'],
 aciklama='tepe günü = a - k x (ocak-mayıs ortalama sıcaklığı); s1, s2: eğrinin öncesi ve sonrası genişliği (gün); esik: NAB düşük/orta/yüksek/çok yüksek sınırları (tane/m3); agirlik: genel puandaki ağırlık (TAHMİN, alerji uzmanı onaylamalı)',
 hava=dict(yagmur='Saatte 0,5 mm ve üstü yağışta salım durur, havadaki polen iner.',ruzgar='Rüzgar arttıkça salım artar (4 m/s ölçeği).',nem='%50 üstünde azalır, %90 üstünde durma noktasına iner.',sicaklik='1 derecenin altında salım yok, 10 derecede tam.',depo='Yağmurlu günde açan çiçeğin poleni birikir, ilk kuru ve rüzgarlı günde boşalır.',tasima='Havadaki polenin %35 kadarı rüzgarın estiği yöndeki komşu ilçelerden gelebilir (50 km ölçeği).',kesinlik='Katsayılar tahmindir.'),
 kaynaklar=['Bıçakçı ve ark., Türkiye’de alerjenik polenler, Tablo I (bölge payları)','Şimşek ve ark. 2014, Türkiye Fenoloji Atlası (MGM)','Cınbırtoğlu, Türkiye İl-İlçe Ballı ve Polenli Bitkiler','GBIF.org (1 Aralık 2026) https://doi.org/10.15468/dl.kbnnz3','19 şehrin yayımlanmış polen sayımları (liste README.md içinde)','Doğal servilikler: hrcak.srce.hr/file/462383','Bizimbitkiler (2013), http://www.bizimbitkiler.org.tr, erişim 24.12.2026 (bitkinin bulunduğu coğrafi bölümler)','ESA WorldCover 2021','Copernicus ERA5, ECMWF açık tahmin (Open-Meteo arşivi)','İlçe sınırları: © OpenStreetMap katkıcıları, Overture Maps (ODbL)'],bitkiler=[])
ayg=lambda g:(dt.date(2026,1,1)+dt.timedelta(days=int(round(g))-1)).month
for i,x in enumerate(R):
    w=T['pay'][:,i];q=lambda f:float(np.average(f,weights=w))
    t_=np.sort(tep[:,i]);a0,a1=np.percentile(tep[:,i],[10,90])
    x=dict(x);x['ay']=[ayg(max(1,a0-1.6*x['s1'])),ayg(min(365,a1+1.6*x['s2']))];x['tepe']=[ayg(a0),ayg(a1)];x['kaynak']=x.pop('donem_kaynagi');x['kesinlik']=x.pop('donem_kesinligi');KJ['bitkiler'].append(x)
json.dump(KJ,open('hesap/kural.json','w'),ensure_ascii=False,indent=1)
# ilçeler
g=np.array(list(c.g),dtype=object)
xy2=shapely.transform(g,lambda p:np.c_[(p[:,0]-25.6)*20.2073,(42.15-p[:,1])*26.0035])
try: sm=shapely.coverage_simplify(xy2,.22)
except Exception as e: print('coverage',e);sm=shapely.simplify(xy2,.15)
def yol(G_):
    o=''
    ps=[p for p in shapely.get_parts(G_) if p.geom_type=='Polygon'];mx=max(p.area for p in ps)
    for p in ps:
        if p.area<max(.02,.004*mx) and p.area<mx: continue
        cr=np.round(shapely.get_coordinates(p.exterior),1);k=np.r_[True,(np.diff(cr,axis=0)!=0).any(1)];cr=cr[k][:-1]
        if len(cr)>2:o+='M'+'L'.join(f'{a:g} {b:g}' for a,b in cr)+'Z'
    return o
ad=[a.replace('Elâzığ','Elazığ') for a in c.ad]
IL=[[a,i_,round(float(e),3),round(float(b_),3),yol(s)] for a,i_,e,b_,s in zip(ad,c.il,c.enlem,c.boylam,sm)]
print('boş sınır',[x[0] for x in IL if not x[4]]);json.dump(dict(v=1,lisans='İlçe sınırları: © OpenStreetMap katkıcıları, Overture Maps Foundation, ODbL 1.0',ilceler=IL),open('hesap/ilceler.json','w'),ensure_ascii=False,separators=(',',':'))
# yıl
def paket(gi,polen=True):
    yk=np.repeat(kn[:,:,None]==0,len(gi),2);d_=dict(v=1,uretim=int(dt.datetime(2026,12,24,tzinfo=dt.timezone.utc).timestamp()*1000),gunler=[(dt.date(2026,1,1)+dt.timedelta(days=int(q))).isoformat() for q in gi],bitkiler=[x['id'] for x in R],
     hava=dict(yagmur=gh.b64(hv['yagmur'][:,gi],4),kar=gh.b64(hv['kar'][:,gi],4),ruzgar=gh.b64(hv['ruzgar'][:,gi],8),sicaklik=gh.b64(hv['sic'][:,gi],1,60)),puan=gh.b64(GP[:,gi]))
    if polen: d_['polen']={x['id']:gh.b64(P[:,i][:,gi],yok=yk[:,i]) for i,x in enumerate(R)};d_['kanit']={x['id']:gh.b64(kn[:,i]) for i,x in enumerate(R)}
    return d_
ng=363
gh.yaz(paket(np.arange(2,ng,7)),'hesap/yil-2026.json');gh.yaz(paket(np.arange(ng),False),'hesap/yil-2026-puan.json')
# tablo
G=T['G'];tg=lambda q:(dt.date(2026,1,1)+dt.timedelta(days=int(np.clip(round(float(q)),1,365))-1)).strftime('%d.%m')
nt=pm.tepe_gunu(R,nr.mean(1)+dz)
with open('hesap/ilce_bitki.csv','w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f);w.writerow(['il','ilce','bitki_grubu','kanit','acik_kayit_sayisi','kitapcikta_var','atlasta_var','yillik_polen_payi_tahmini_%','normal_yil_tepe','2026_baslangic','2026_tepe','2026_bitis'])
    tot=T['pay'].sum(1)
    for i in range(n):
        for j,x in enumerate(R):
            w.writerow([c.il[i],ad[i],x['ad'],['bilinmiyor','bölge tahmini','yakınında kayıtlı','ilçede kayıtlı'][kn[i,j]],T['NG'][i,j],'evet' if T['KB'][i,j] else '','evet' if T['atk'][i,j] else '',round(100*T['pay'][i,j]/tot[i],2),tg(nt[i,j]),tg(tep[i,j]-1.6*x['s1']),tg(tep[i,j]),tg(tep[i,j]+1.6*x['s2'])])
with open('hesap/ilce_kitapcik_bitkileri.json','w') as f: json.dump({str(i):v[0][1] for i,v in T['kit'].items() if isinstance(v[0][1],str)},f,ensure_ascii=False)
for q in sorted(os.listdir('hesap')): print(q,os.path.getsize('hesap/'+q)//1024,'KB') if os.path.isfile('hesap/'+q) else 0
