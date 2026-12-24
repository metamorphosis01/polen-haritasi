import numpy as np,pyarrow.parquet as pq,shapely,rasterio,io,json,time,math,os
from shapely import wkb
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.enums import Resampling
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import gb,pandas as pd
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',CURL_CA_BUNDLE=gb.ca,GDAL_HTTP_MULTIRANGE='YES')
t=time.time()
T=pq.read_table('div.parquet').to_pandas()
il={x.region:x.names['primary'].replace('â','a').replace('Elazıg','Elazığ') for x in T[(T.subtype=='region')&(T['class']=='land')].itertuples()}
c=T[T.subtype=='county'].copy();c['g']=[wkb.loads(bytes(b)) for b in c.geometry];c['ad']=[n['primary'] for n in c.names];c['il']=c.region.map(il)
print(c[c.duplicated(['il','ad'],keep=False)][['il','ad']]); print(c.g.map(lambda g:g.geom_type).value_counts())
c['area']=c.g.map(lambda g:g.area)
c=c.sort_values('area',ascending=False).drop_duplicates(['il','ad']).sort_values(['il','ad']).reset_index(drop=True);print(len(c))
D=.005;W=3900;H=1400;tr=from_origin(25.5,42.5,D,D)
idr=rasterize(((g,i+1) for i,g in enumerate(c.g)),(H,W),transform=tr,dtype='int16',fill=0);print('rasterda olmayan',len(c)-len(np.unique(idr))+1)
# yükseklik: terrarium z9
z=9;n=2**z
def px(lon,lat): return (lon+180)/360*n*256,(1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)/2*n*256
lo=25.5+D*(np.arange(W)+.5);la=42.5-D*(np.arange(H)+.5)
X=px(lo,0)[0];Y=px(0,la)[1];x0,x1,y0,y1=int(X[0]//256),int(X[-1]//256),int(Y[0]//256),int(Y[-1]//256)
def tile(k):
    r=gb.P.request('GET',f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{k[0]}/{k[1]}.png');assert r.status==200
    a=np.asarray(Image.open(io.BytesIO(r.data)).convert('RGB')).astype('f4');return k,a[...,0]*256+a[...,1]+a[...,2]/256-32768
E=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),'f4')
with ThreadPoolExecutor(24) as ex:
    for k,a in ex.map(tile,[(i,j) for i in range(x0,x1+1) for j in range(y0,y1+1)]): E[(k[1]-y0)*256:(k[1]-y0+1)*256,(k[0]-x0)*256:(k[0]-x0+1)*256]=a
elev=E[(Y-y0*256).astype(int)][:,(X-x0*256).astype(int)];print('dem',elev.shape,elev.min(),elev.max(),time.time()-t)
np.savez_compressed('g1.npz',idr=idr,elev=elev);c.drop(columns=['geometry','g','names']).to_csv('ilce.csv');pd.to_pickle(c[['il','ad','g']],'ilce.pkl')
# WorldCover: sınıf payları (0.005 derece içinde en yakın 5x5 örnek)
def wc(k):
    la0,lo0=k;p=f"/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N{la0:02d}E{lo0:03d}_Map.tif"
    try:
        with rasterio.open(p) as s: return k,s.read(1,out_shape=(2400,2400),resampling=Resampling.nearest)
    except Exception as e: return k,repr(e)[:150]
G=np.zeros((9*800,21*800),'u1')
with ThreadPoolExecutor(8) as ex:
    for k,a in ex.map(wc,[(a,b) for a in(33,36,39,42) for b in range(24,46,3)]):
        if isinstance(a,str): print(k,a);continue
        i=round((45-k[0]-3)*800);j=round((k[1]-24)*800)
        if 'GG' not in globals(): GG=np.zeros((12*800,24*800),'u1')
        GG[i:i+2400,j:j+2400]=a
np.save('wc.npy',GG);print('wc',time.time()-t,dict(zip(*np.unique(GG,return_counts=True))))
