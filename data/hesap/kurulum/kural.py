import numpy as np,pandas as pd,obs,fen2,json
T=pd.read_pickle('tablo.pkl');X=fen2.X;OB=fen2.OB
# k0: sıcaklık duyarlılığının (gün/°C) başlangıç değeri; atl: atlastan; sabit: listedeki aydan
EARLY={'servi':3,'kizilagac':4,'disbudak':4,'karaagac':4,'hus':2,'findik':4,'kavak':2,'akcaagac':2}
SPR={'cam':3,'mese':2,'dut':2,'cinar':2,'gurgen':2,'kayin':2,'ceviz':2,'sogut':2,'cayir':2,'zeytin':4}
SUM={'isirgan':3,'horozibigi':0,'sinirotu':1,'labada':2,'pelin':0,'kestane':3}
ATL={'zeytin':(192,4.7),'findik':(98,6.1),'elma':(130,3.2)}
SEH={'pelin':(215,-6.5)}  # 3 şehir: serin yerde yaz ortası, sahilde eylül sonu
   # Fenoloji Atlası regresyonu; elma = elma, kiraz, erik ortalaması
SAB={'ambrosia':(247,0),'pitrak':(258,0),'fistik':(148,3),'ihlamur':(196,3),'okaliptus':(225,0),'sedir':(280,0),'funda':(112,3),'kestane':(190,3)}
AYLAR='Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'.split()
def genis(g):
    a=[];b=[]
    for c,o in OB.get(g,{}).items():
        if (c,g) in obs.D:
            s,p,e=obs.D[c,g]
            if e>p>s: a.append((p-s)/2.2);b.append((e-p)/2.2)
        else:
            v=obs.M[c,g];s=np.sqrt((v*(obs.mid-o)**2).sum());a.append(max(5,s*.85));b.append(max(6,s*1.1))
    return (float(np.clip(np.median(a),5,40)),float(np.clip(np.median(b),6,30))) if a else None
SW={'ambrosia':(12,14),'pitrak':(22,22),'fistik':(12,14),'ihlamur':(10,11),'okaliptus':(18,20),'sedir':(16,18),'funda':(18,20),'elma':(10,14),'pelin':(16,14)}
NAB={'agac':[15,90,1500],'cimen':[5,20,200],'ot':[10,50,500]}
OT={'isirgan','sinirotu','pelin','pitrak','labada','ambrosia','horozibigi'}
W1={'cayir','zeytin','servi','hus','findik','kizilagac','ambrosia','pelin','isirgan','cinar','disbudak'};W3={'cam','kayin','sogut','kavak','karaagac','elma','ihlamur','okaliptus','sedir','fistik','funda'}
def ab(g,haric=None):
    if g in ATL: return ATL[g]
    if g in SAB: return SAB[g]
    if g in SEH: return SEH[g]
    k0={**EARLY,**SPR,**SUM}[g];o={c:v for c,v in OB[g].items() if c!=haric and c in X and not(c=='Trabzon' and g=='cayir')}
    x=np.array([X[c] for c in o]);y=np.array([o[c] for c in o]);xm=x.mean();k=(-((x-xm)*(y-y.mean())).sum()+30*k0)/(((x-xm)**2).sum()+30);k=float(np.clip(k,0 if g in SUM else 1.5,6.5));return float(np.median(y+k*x)),k
def kural():
    R=[]
    for i_,ad,gen,_ in T['G']:
        a,k=ab(i_);w=SW.get(i_) or genis(i_)
        n=len(OB.get(i_,{}));src='Türkiye Fenoloji Atlası' if i_ in ATL else 'bitki listesindeki aylar (tahmin)' if i_ in SAB else f'{n} şehrin polen sayımı'
        t=a-k*7
        R.append(dict(id=i_,ad=ad,kisa=ad.split(',')[0].split(' (')[0],a=round(a,1),k=round(k,2),en_erken=5 if i_ in EARLY else 60,en_gec={'sedir':330,'pelin':272}.get(i_,290),s1=round(w[0],1),s2=round(w[1],1),
          tur='cimen' if i_=='cayir' else 'ot' if i_ in OT else 'agac',esik=NAB['cimen' if i_=='cayir' else 'ot' if i_ in OT else 'agac'],agirlik=1.0 if i_ in W1 else .4 if i_ in W3 else .7,donem_kaynagi=src,donem_kesinligi='tahmin' if i_ in SAB else 'veriye dayalı',cins=gen))
    return R
if __name__=='__main__':
    for r in kural(): print(r['id'],r['a'],r['k'],r['s1'],r['s2'],r['donem_kaynagi'],'10C:',round(r['a']-10*r['k']),'2C:',round(r['a']-2*r['k']))
