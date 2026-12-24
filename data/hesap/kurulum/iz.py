import numpy as np,json,sys
I=json.load(open('hesap/ilceler.json'))['ilceler']
import kural;ids=[r['id'] for r in kural.kural()]
for d in('yedek/','') :
  z=np.load(d+'sonuc.npz')['C'];P=np.load(d+'puan.npz')
  for a,il in(('Bornova','İzmir'),('Konak','İzmir'),('Efeler','Aydın')):
    i=[j for j,x in enumerate(I) if x[:2]==[a,il]][0];print(d or 'yeni',a,{g:round(float(z[i,ids.index(g),81:88].mean()),1) for g in('servi','cinar','isirgan','cayir')},P['GP'][i,81:88].mean().round())
  print('ort genel',P['GP'][:,:357].mean().round(2))
