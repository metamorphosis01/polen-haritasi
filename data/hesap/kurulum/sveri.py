import numpy as np,json,gzip,base64
T=__import__('pandas').read_pickle('tablo.pkl');I=json.load(open('hesap/ilceler.json'));K=json.load(open('hesap/kural.json'))['bitkiler'];kb=json.load(open('hesap/ilce_kitapcik_bitkileri.json'))
r=np.load('sonuc.npz');p=np.load('puan.npz');h=np.load('hava.npz');N=363
b=lambda a:base64.b64encode(gzip.compress(a.tobytes(),9)).decode()
u8=lambda x,c,e=0:np.clip(np.round(x*c+e),0,255).astype('u1')
pn=T['pay']/T['pay'].sum(1,keepdims=True)*100
json.dump([dict(ilce=[[a,i,s,kb.get(str(j),'')] for j,(a,i,_,_,s) in enumerate(I['ilceler'])],bitki=[dict(id=k['id'],ad=k['kisa'] if k['id'] not in('cayir','elma') else {'cayir':'Çayır otları, tahıl','elma':'Meyve ağaçları'}[k['id']],s1=k['s1'],s2=k['s2'],w=k['agirlik'],kes=k['kesinlik'],kay=k['kaynak']) for k in K],kanit=b(T['kn']),pay=b(u8(np.sqrt(pn),25)),tepe=b(r['tep'].round().astype('u2')))],open('sayfa/ilceler.json','w'),ensure_ascii=False)
json.dump([dict(gun=N,puan=b(u8(p['GP'][:,:N],1)),polen=b(u8(p['P'][:,:,:N],.5)),yagmur=b(u8(h['yagmur'][:,:N],4)),kar=b(u8(h['kar'][:,:N],4)),sic=b(u8(h['sic'][:,:N],1,60)),u=b(u8(h['u'][:,:N],8,128)),v=b(u8(h['v'][:,:N],8,128)),ruz=b(u8(h['ruzgar'][:,:N],8)))],open('sayfa/gunler.json','w'))
