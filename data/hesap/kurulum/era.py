import omr,numpy as np,time,sys,threading
from concurrent.futures import ThreadPoolExecutor
# TR kutusu 0.25: enlem 35.5..42.5, boylam 25.5..45
LA=np.arange(35.5,42.51,.25);LO=np.arange(25.5,45.01,.25)
V=dict(t='temperature_2m',p='precipitation',s='snowfall_water_equivalent',d='dew_point_2m',u='wind_u_component_10m',v='wind_v_component_10m')
ci0=int((1.7672256e9)//3600//504)  # 2026-01-01
def rows(p,i0,n,j0,m):
    r=omr.rd(p); nt=r.shape[2]
    with ThreadPoolExecutor(10) as ex:
        return np.stack(list(ex.map(lambda i:np.asarray(r[i,j0:j0+m,0:nt]).reshape(m,nt),range(i0,i0+n))))
if __name__=='__main__':
    r=omr.rd(f'copernicus_era5/temperature_2m/chunk_{ci0}.om');print(ci0,r.shape,r.chunks)
    i0=round((35.5+90)/.25);j0=round((25.5+180)/.25)
    t=time.time();a=rows(f'copernicus_era5/temperature_2m/chunk_{ci0}.om',i0,29,j0,79);print(a.shape,np.nanmean(a),time.time()-t)
    cs=list(range(ci0,int(1797638400//3600//504)+1));print(len(cs))
    def job(k): 
        k,c=k
        for q in range(4):
            try: return rows(f'copernicus_era5/{V[k]}/chunk_{c}.om',i0,29,j0,79).astype('f4')
            except Exception as e: err=e
        raise err
    ks=[(k,c) for k in V for c in cs]
    with ThreadPoolExecutor(4) as ex: o=list(ex.map(job,ks))
    O={k:np.concatenate(o[i*len(cs):(i+1)*len(cs)],2) for i,k in enumerate(V)}
    np.savez('era26.npz',t0=cs[0]*504,**O);print({k:(x.shape,float(np.nanmean(x)),float(np.isnan(x).mean())) for k,x in O.items()},time.time()-t)
