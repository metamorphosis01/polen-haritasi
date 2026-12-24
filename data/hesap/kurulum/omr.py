import omfiles,numpy as np,urllib3,os,time
from concurrent.futures import ThreadPoolExecutor
import gb
from fsspec import AbstractFileSystem
B='https://openmeteo.s3.amazonaws.com/data/'
class FS(AbstractFileSystem):
    protocol='x'
    def size(s,path): 
        r=gb.P.request('HEAD',B+path);assert r.status==200,(path,r.status);return int(r.headers['Content-Length'])
    def info(s,path,**k): return dict(name=path,size=s.size(path),type='file')
    def cat_file(s,path,start=None,end=None,**k):
        for q in range(5):
            r=gb.P.request('GET',B+path,headers={'Range':f'bytes={start}-{end-1}'})
            if r.status==206: return r.data
            time.sleep(1+q)
        raise IOError(r.status)
def rd(p): return omfiles.OmFileReader.from_fsspec(FS(skip_instance_cache=True),p)
if __name__=='__main__':
    for u,i in [('copernicus_era5_land/temperature_2m/year_2008.om',(1280,2150)),('copernicus_era5/precipitation/chunk_920.om',(510,860)),('copernicus_era5_land/temperature_2m/chunk_960.om',(1280,2150))]:
        t=time.time();r=rd(u);print(u,r.shape,r.chunks,time.time()-t)
        t=time.time();a=np.asarray(r[i[0],i[1],0:r.shape[2]]);print(a.shape,np.nanmean(a),a[:3],time.time()-t)
        t=time.time();a=np.asarray(r[i[0]:i[0]+20,i[1]:i[1]+20,0:r.shape[2]]);print(a.shape,time.time()-t)
