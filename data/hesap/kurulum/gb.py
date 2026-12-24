import json,fsspec,pyarrow.parquet as pq,pyarrow as pa,pyarrow.compute as pc,sys,io,urllib.request,time
from concurrent.futures import ThreadPoolExecutor
import urllib3,os
px=os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
ca=os.environ.get('SSL_CERT_FILE') or os.path.expanduser('~/.ccr/ca-bundle.crt')
kw=dict(maxsize=96,ca_certs=ca,retries=urllib3.Retry(6,backoff_factor=.5,status_forcelist=[500,502,503,504]))
P=urllib3.ProxyManager(px,**kw) if px else urllib3.PoolManager(**kw)
B='https://gbif-open-data-eu-central-1.s3.amazonaws.com/'
class RF(io.RawIOBase):
    def __init__(s,u,n): s.u=u;s.n=n;s.p=0;t=min(n,20000);s.tail=s.get(n-t,t);s.t0=n-t
    def get(s,a,l):
        r=P.request('GET',s.u,headers={'Range':f'bytes={a}-{a+l-1}'});assert r.status==206,r.status;return r.data
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o;return s.p
    def tell(s): return s.p
    def seekable(s): return True
    def readable(s): return True
    def read(s,l=-1):
        if l<0:l=s.n-s.p
        l=min(l,s.n-s.p)
        if l<=0:return b''
        d=s.tail[s.p-s.t0:s.p-s.t0+l] if s.p>=s.t0 else s.get(s.p,l)
        s.p+=len(d);return d
W=['species','genus','family','decimallatitude','decimallongitude','coordinateuncertaintyinmeters','basisofrecord','year','month','license']
def one(x):
    for q in range(5):
        r=one1(x)
        if not isinstance(r,str): return r
        time.sleep(1+q)
    return r
def one1(x):
    k,n=x
    try:
        f=pq.ParquetFile(RF(B+k,int(n)));out=[]
        for g in range(f.num_row_groups):
            c=f.read_row_group(g,columns=['countrycode'])['countrycode']
            m=pc.equal(c,'TR').combine_chunks() if hasattr(c,'combine_chunks') else pc.equal(c,'TR')
            if not pc.any(m).as_py(): continue
            m=pc.and_kleene(m,pc.equal(f.read_row_group(g,columns=['kingdom'])['kingdom'],'Plantae'))
            if not pc.any(m).as_py(): continue
            out.append(f.read_row_group(g,columns=W).filter(m))
        return out
    except Exception as e: return repr(e)[:200]+k
if __name__=='__main__':
    o=json.load(open('gb.json'));t=time.time()
    a,b=int(sys.argv[1]),int(sys.argv[2]);o=o[a::b]
    if len(sys.argv)>3:o=o[:int(sys.argv[3])]
    R=[];E=[]
    with ThreadPoolExecutor(32) as ex:
        for i,r in enumerate(ex.map(one,o)):
            if isinstance(r,str):E.append(r)
            else:R+=r
            if i%200==0:print(i,sum(len(x) for x in R),len(E),round(time.time()-t),flush=True)
    if R: pq.write_table(pa.concat_tables(R),f'tr{a}.parquet')
    print('done',len(o),sum(len(x) for x in R),len(E),E[:3],time.time()-t)
