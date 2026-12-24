import importlib,sys,numpy as np,obs,fen2,json
K={k['id']:k for k in json.load(open('yedek/kural.json'))['bitkiler']}
new=['İstanbul','Denizli','Aydın','Kırklareli','Posof'];print({c:round(fen2.X.get(c,-99),1) for c in new})
import kural
R={r['id']:r for r in kural.kural()}
e0=[];e1=[]
for g,o in fen2.OB.items():
    for c in o:
        if c in new or (c,g)==('Büyükorhan','sedir'):
            f=lambda q:np.clip(q['a']-q['k']*fen2.X[c],q['en_erken'],q['en_gec'])
            a=f(K[g])-o[c];b=f(R[g])-o[c];e0.append(a);e1.append(b);print(f'{g:10s}{c:11s} ölçüm {o[c]:.0f} eski {a:+.0f} yeni {b:+.0f}')
print('ort mutlak hata eski',np.mean(np.abs(e0)),'medyan',np.median(np.abs(e0)),'yeni',np.mean(np.abs(e1)),len(e0))
