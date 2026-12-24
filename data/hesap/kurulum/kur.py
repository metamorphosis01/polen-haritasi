import numpy as np,pandas as pd,json,re,join,obs,fen2
from shapely import STRtree,points
from scipy.ndimage import gaussian_filter
z=np.load('g1.npz');idr=z['idr'];el=np.clip(z['elev'],0,None)
c=pd.read_pickle('ilce.pkl').reset_index(drop=True)
# --- kitapçık eşleştirme
FIX={('Ankara','Çamlıder'):'Çamlıdere',('Ankara','Kazan'):'Kahramankazan',('Bursa','Kemalpaşa'):'Mustafakemalpaşa',('Mersin','Gölnar'):'Gülnar',('İstanbul','Eyüp'):'Eyüpsultan',('Kastamonu','Azdavaç'):'Azdavay',('Kastamonu','İhsaniye'):'İhsangazi',('Kırklareli','Kofcaz'):'Kofçaz',('Kırıkkale','Bahşili'):'Bahşılı',('Afyonkarahisar','İşcehisar'):'İscehisar'}
AD=[a.replace('Elâzığ','Elazığ') for a in c.ad];key={(a,b):i for i,(a,b) in enumerate(zip(c.il,AD))}
k=join.k;kit={}
for r in k.itertuples():
    i=join.out.get(r.Index)
    if i is None: i=key.get((r.il,FIX.get((r.il,r.ilce),r.ilce))) if r.ilce!='Merkez' else key.get((r.il,r.il+' Merkez'))
    if i is None: print('eşleşmedi',r.il,r.ilce);continue
    kit.setdefault(i,[]).append(r)
c['ad2']=[a[:-7] if a.endswith(' Merkez') else a for a in AD]
drop=c.index[(c.ad=='Kara Ada')];print('çıkarılan',list(drop))
n=len(c)
# --- arazi
WC=np.load('wc.npy');la=42.5-.005*(np.arange(1400)+.5);lo=25.5+.005*(np.arange(3900)+.5)
sub={}
for cl in(10,20,30,40,50):
    m=(WC==cl).astype('f4');I=((45-la)*800).astype(int)[:,None]+np.array([-2,-1,0,1]);J=((lo-24)*800).astype(int)[:,None]+np.array([-2,-1,0,1])
    sub[cl]=sum(m[I[:,a]][:,J[:,b]] for a in range(4) for b in range(4))/16
cnt=np.bincount(idr.ravel(),minlength=n+1)[1:]
fr={cl:np.bincount(idr.ravel(),v.ravel(),minlength=n+1)[1:]/cnt for cl,v in sub.items()}
def wm(w,x): 
    a=np.bincount(idr.ravel(),(w*x).ravel(),minlength=n+1)[1:];b=np.bincount(idr.ravel(),w.ravel(),minlength=n+1)[1:];return a/np.maximum(b,1e-9)
LO,LA=np.meshgrid(lo,la);b=sub[50]+1e-5
c['enlem']=wm(b,LA);c['boylam']=wm(b,LO);c['yuk_yerlesim']=wm(b,el);c['yuk_orman']=wm(sub[10]+1e-5,el);c['alan']=cnt*(.555*.557*np.cos(np.radians(c.enlem)))
for cl,nm in ((10,'orman'),(30,'cayirlik'),(40,'tarim'),(50,'yerlesim')): c[nm]=fr[cl]
# --- bölge ağırlığı (sınırda yumuşak)
L=re.findall(r"'([^']*,[^']*)'",open('/mnt/project-files/polen-app/site/js/bolge.js').read().split('const L')[1].split('];')[0]);L=[x.split(',') for x in L]
rg=np.array([next(i for i,l in enumerate(L) if x in l) for x in c.il])
xy=np.c_[c.boylam*111.3*np.cos(np.radians(39)),c.enlem*111.2]
d=np.hypot(*(xy[:,None]-xy[None]).transpose(2,0,1));K=np.exp(-.5*(d/35)**2)*c.alan.values[None]
RW=np.stack([(K*(rg==r)).sum(1) for r in range(5)],1);RW/=RW.sum(1,keepdims=True)
# --- gruplar
T='''cam|Çam|Pinus|20.28 28.24 14.88 30.97 11.90
servi|Servi, ardıç|Cupressus Hesperocyparis Juniperus Platycladus Taxus|13.44 13.57 45.77 13.64 12.71
mese|Meşe|Quercus|5.05 6.70 6.54 5.67 2.84
cinar|Çınar|Platanus|3.97 7.65 4.58 6.48 2.56
dut|Dut|Morus|1.13 1.94 5.10 1.67 9.11
zeytin|Zeytin|Olea|0.01 7.01 4.42 0.00 0.67
kavak|Kavak|Populus|4.12 0.78 0.13 1.92 2.43
hus|Huş|Betula|3.85 0.06 0.91 0.75 2.98
kizilagac|Kızılağaç|Alnus|5.68 0.94 0.35 0.22 0.22
findik|Fındık|Corylus|5.70 0.56 0.01 0.13 0.07
disbudak|Dişbudak|Fraxinus|1.64 0.69 0.90 0.53 2.67
sogut|Söğüt|Salix|1.26 1.30 0.15 2.45 1.07
gurgen|Gürgen|Carpinus|3.42 0.71 0.05 0.18 0.85
ceviz|Ceviz|Juglans|0.58 1.04 0.21 1.27 1.32
akcaagac|Akçaağaç|Acer|0.23 0.89 0.69 1.05 0.80
kayin|Kayın|Fagus|2.24 0.44 0.02 0.71 0.11
kestane|Kestane|Castanea|1.67 0.70 0.07 0.20 0.02
fistik|Antep fıstığı, sakız|Pistacia|1.10 0.57 0.47 0.07 0.03
karaagac|Karaağaç|Ulmus|0.45 0.36 0.08 0.18 0.72
cayir|Çayır otları ve tahıllar|Poaceae|9.43 10.29 5.24 11.72 20.23
horozibigi|Sirken, horozibiği|Amaranthaceae|2.12 2.37 1.27 4.86 4.52
isirgan|Isırgan, yapışkan otu|Urtica Parietaria|2.06 0.85 1.42 1.19 3.83
sinirotu|Sinirotu|Plantago|0.61 1.43 0.74 1.04 1.75
pelin|Pelin|Artemisia|0.58 0.45 0.24 0.78 2.33
pitrak|Pıtrak|Xanthium|1.04 1.18 0.16 0.14 1.71
labada|Labada, kuzukulağı|Rumex|0.32 0.43 0.21 0.53 1.44
ambrosia|Ambrosia|Ambrosia|0.50 0.00 0.04 0.00 0.27
elma|Meyve ağaçları (elma, kiraz, erik, badem)|Prunus Malus Pyrus Cydonia|1.0 1.0 1.0 1.0 1.0
okaliptus|Okaliptüs|Eucalyptus|0 0.6 0.9 0 0
ihlamur|Ihlamur|Tilia|0.15 0.10 0.01 0.03 0.01
sedir|Sedir|Cedrus|0.05 0.5 0.9 0.2 0.05
funda|Funda (püren)|Erica|0.3 0.4 0.3 0 0'''
G=[x.split('|') for x in T.split('\n')];ids=[g[0] for g in G];S=np.array([[float(v) for v in g[3].split()] for g in G]).T
KITAP={'cam':'Çam','mese':'Meşe','zeytin':'Zeytin','kizilagac':'Kızılağaç','findik':'Fındık','sogut':'Söğüt','ceviz':'ceviz','kestane':'Kestane','fistik':'Antep fıstığı|Menengiç|Çitlembik','cayir':'Mısır|buğday','elma':'Kiraz|Elma|Badem|Kayısı|Armut|Vişne|Erik|Şeftali|Ayva|Ahlat|Alıç','okaliptus':'Okaliptüs','ihlamur':'Ihlamur','sedir':'Sedir|Katran ağacı','isirgan':'Isırgan','dut':'Dut','pelin':'Yavşan','servi':'Ardıç','funda':'Püren|Süpürge otu'}
base=RW@S
# --- GBIF
g=pd.read_pickle('gbif.pkl');g=g[g.decimallatitude.between(35.7,42.3)&g.decimallongitude.between(25.6,44.95)&~(g.coordinateuncertaintyinmeters>10000)&(g.basisofrecord!='FOSSIL_SPECIMEN')]
g=g.assign(a=g.decimallatitude.round(3),o=g.decimallongitude.round(3)).drop_duplicates(['species','genus','family','a','o'])
ia=((42.5-g.a)/.005).astype(int).clip(0,1399);io=((g.o-25.5)/.005).astype(int).clip(0,3899);g['ilce']=idr[ia,io]-1;g=g[g.ilce>=0];print('kullanılan GBIF kaydı',len(g))
CE=20  # 0.1 derece kare
def kde(q): 
    h=np.zeros((70,195));np.add.at(h,(((42.5-q.a)/.1).astype(int).clip(0,69),((q.o-25.5)/.1).astype(int).clip(0,194)),1);return gaussian_filter(h,(2.2,2.8),mode='constant')
ci=(((42.5-c.enlem)/.1).astype(int),((c.boylam-25.5)/.1).astype(int));al=kde(g)[ci]*85  # ~ çevredeki kayıt sayısı
A=fen2.A;at={}
for nm in('Zeytin','Fındık'):
    m=np.zeros((70,195));q=A[A[nm].notna()];m[((42.5-q.enlem+.05)/.1).astype(int).clip(0,69),((q.boylam-25.5+.05)/.1).astype(int).clip(0,194)]=1
    f=m[np.ix_(((42.5-la)/.1).astype(int).clip(0,69),((lo-25.5)/.1).astype(int).clip(0,194))];at[nm]=np.bincount(idr.ravel(),f.ravel(),minlength=n+1)[1:]/cnt
kn=np.zeros((n,len(G)),'u1');fac=np.ones((n,len(G)));NG=np.zeros((n,len(G)),int);KB=np.zeros((n,len(G)),bool)
near=(d<30)
for j,(i_,ad,gen,_) in enumerate(G):
    q=g[g.family.isin([gen])] if gen in('Poaceae','Amaranthaceae') else g[g.genus.isin(gen.split())]
    NG[:,j]=np.bincount(q.ilce,minlength=n);kk=kde(q)[ci]*85
    qr=(RW.T@kk)/(RW.T@al);q0=RW@qr;fac[:,j]=np.sqrt((kk+40*q0)/(al+40)/np.maximum(q0,1e-9))
    pat=set(KITAP.get(i_,'').split('|'))
    KB[:,j]=[any(pat&{b.strip() for b in str(r.bitkiler).split(';')} for r in kit.get(i,[])) for i in range(n)]
fac=np.clip(fac,.4,2.2)
# Yayınlardan yerler. servi: doğal servilikler (hrcak 462383, Tablo 1); cinar: makalelerde adı geçen ilçeler
SERVI=[(36.765,28.185),(37.665,27.168),(37.049,27.651),(36.515,29.118),(36.582,29.335),(37.199,31.135),(36.602,30.485),(36.499,30.418),(36.582,30.535),(36.449,30.418),(36.282,29.368),(36.749,30.435),(36.082,32.918),(36.399,33.801),(36.215,33.435),(36.149,33.335)]
CINAR={('Gaziantep','Şahinbey'),('Gaziantep','Nizip'),('Gaziantep','Şehitkamil'),('Gaziantep','İslahiye'),('Antalya','Kemer'),('Antalya','Korkuteli'),('Isparta','Sütçüler'),('Isparta','Yenişarbademli'),('Hatay','Defne'),('İstanbul','Fatih'),('İstanbul','Beşiktaş'),('İstanbul','Kadıköy'),('İstanbul','Tuzla'),('İstanbul','Pendik'),('İstanbul','Sarıyer'),('Bursa','Osmangazi')}
LIT=np.zeros((n,len(G)),bool);js,jc=ids.index('servi'),ids.index('cinar')
for la_,lo_ in SERVI:
    q=idr[int((42.5-la_)/.005),int((lo_-25.5)/.005)]-1
    if q<0: q=int(np.argmin((c.enlem-la_)**2+((c.boylam-lo_)*.8)**2))
    LIT[q,js]=True
LIT[:,jc]=[(a,b) in CINAR for a,b in zip(c.il,c.ad)];print('yayın yeri',c.ad[LIT[:,js]].tolist(),LIT[:,jc].sum(),len(CINAR))
fac[LIT[:,js],js]*=1.3
def rel(x,p): m=(RW.T@x)/RW.sum(0);return np.clip((x+.02)/(RW@m+.02),.05,6)**p
for j,i_ in enumerate(ids):
    if i_ in('cam','mese','kayin','gurgen','kestane','kizilagac','ihlamur','sedir','hus'): fac[:,j]*=np.clip(rel(c.orman.values,.5),.35,1.8)
    if i_ in('cayir','sinirotu','labada','pelin','horozibigi','pitrak'): fac[:,j]*=np.clip(rel((c.cayirlik+c.tarim).values,.4),.4,1.4)
    if i_ in('cinar','servi','dut','akcaagac','disbudak'): fac[:,j]*=np.clip(rel(c.yerlesim.values,.15),.8,1.4)
    fac[KB[:,j],j]*=1.3
    if i_=='zeytin': fac[:,j]*=np.clip(.1+1.5*at['Zeytin'],.1,1.4)
    if i_=='findik': fac[:,j]*=np.clip(.35+1.0*at['Fındık'],.35,1.35)
atk=np.zeros_like(KB);atk[:,ids.index('zeytin')]=at['Zeytin']>.1;atk[:,ids.index('findik')]=at['Fındık']>.1;atk[:,ids.index('cayir')]=atk[:,ids.index('elma')]=True
kay=(NG>0)|KB|atk|LIT
kn[:]=1;kn[(near.astype(int)@(NG>0).astype(int)>0)|(near.astype(int)@(KB|LIT).astype(int)>0)]=2;kn[kay]=3
pay=base*np.clip(fac,.08,3);pay[:,ids.index('cinar')]*=.6  # Aydın, Denizli, Antalya ve İstanbul ölçümlerinin 1,4-3,2 katı çıkıyordu

# bölge payı ~0 ve kayıt yok -> bilinmiyor
yok=(kn==1)&(base<.05)
for q in('zeytin','findik','okaliptus'): yok[:,ids.index(q)]|=kn[:,ids.index(q)]==1   # atlasta ve kayıtlarda yoksa bölge ortalaması kullanılmaz
_by=json.load(open('bolum_yayilis.json'))['bolumde_yok']  # Bizimbitkiler: bitki o coğrafi bölümde yoksa ve yakında kayıt da yoksa tahmin yazılmaz
for i_r,(a,b) in enumerate(zip(c.il,c.ad)):
    for q in _by.get(a+'|'+b,[]):
        if any(q in fen2.OB and s_ in fen2.OB[q] and np.hypot(c.enlem[i_r]-v_[0],(c.boylam[i_r]-v_[1])*.78)*111<40 for s_,v_ in fen2.obs.S.items()): continue  # 40 km içindeki şehirde poleni ölçülmüş
        yok[i_r,ids.index(q)]|=kn[i_r,ids.index(q)]==1
kn[yok]=0;pay[yok]=0
pay[(kn>=2)]=np.maximum(pay,.02)[kn>=2]
c['bolge']=rg
keep=~c.index.isin(drop);kp=np.where(keep)[0]
print('ilçe',keep.sum());print(pd.DataFrame({'id':ids,**{f'k{v}':(kn[kp]==v).sum(0) for v in range(4)},'GBIF':NG[kp].sum(0),'kitap':KB[kp].sum(0),'ort':pay[kp].mean(0).round(2),'max':pay[kp].max(0).round(1)}).to_string())
pd.to_pickle(dict(c=c.loc[kp].reset_index(drop=True),pay=pay[kp],kn=kn[kp],NG=NG[kp],KB=KB[kp],atk=atk[kp],d=d[np.ix_(kp,kp)],xy=xy[kp],G=G,kit={int(np.where(kp==i)[0][0]):[(r.ciceklenme_donemi,r.bitkiler,r.kitap_sayfasi) for r in v] for i,v in kit.items() if i in kp},S=S),'tablo.pkl')
