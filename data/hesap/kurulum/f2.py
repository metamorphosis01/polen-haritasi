import era,omr,numpy as np,time,sys
from concurrent.futures import ThreadPoolExecutor
t=time.time();what=sys.argv[1]
i0=round((35.5+90)/.25);j0=round((25.5+180)/.25)
def rt(*a):
    for q in range(4):
        try:return era.rows(*a).astype('f4')
        except Exception as e: err=e;time.sleep(1)
    raise err
if what=='ifs':
    h0=1767225600//3600//3  # 3 saatlik adım
    s=(1797638400//3600//3-24)//104; e=1798621200//3600//3//104
    V=dict(t='temperature_2m',p='precipitation',s='snowfall_water_equivalent',rh='relative_humidity_2m',u='wind_u_component_10m',v='wind_v_component_10m')
    K=[(k,c) for k in V for c in range(s,e+1)]
    with ThreadPoolExecutor(6) as ex:o=list(ex.map(lambda k:rt(f'ecmwf_ifs025/{V[k[0]]}/chunk_{k[1]}.om',i0,29,j0,79),K))
    n=e-s+1;O={k:np.concatenate(o[i*n:(i+1)*n],2) for i,k in enumerate(V)}
    np.savez('ifs.npz',t0=s*104*3,**O);print({k:(x.shape,float(np.nanmean(x)),np.isnan(x[10,30]).sum()) for k,x in O.items()})
if what=='cams':
    c0=1767225600//3600//193;c1=1798000000//3600//193
    la=round((71.95-42.65)/.1);lo=round((25.45+24.95)/.1)
    S=['olive','grass','birch','alder','mugwort','ragweed'];K=[(s,c) for s in S for c in range(c0,c1+1)]
    import tempfile,os,omfiles,gb
    def one(k):
        for q in range(4):
            try:
                r=gb.P.request('GET',omr.B+f'cams_europe/{k[0]}_pollen/chunk_{k[1]}.om')
                if r.status!=200:return k,None
                f=tempfile.mktemp();open(f,'wb').write(r.data);R=omfiles.OmFileReader(f);a=np.asarray(R[la:la+72,lo:min(lo+196,R.shape[1]),0:R.shape[2]]);os.remove(f)
                n=a.shape[2]//3*3;return k,a
            except Exception as e: time.sleep(1)
        return k,None
    with ThreadPoolExecutor(12) as ex:o=dict(ex.map(one,K))
    print('eksik',[k for k,v in o.items() if v is None][:20]);sh=next(v for v in o.values() if v is not None).shape;print(sh)
    ds=[]
    for s in S:
        a=np.concatenate([o[s,c] if o[s,c] is not None else np.full(sh,np.nan,'f4') for c in range(c0,c1+1)],2)
        k=1767225600//3600-3-c0*193   # yerel gün
        nd=(a.shape[2]-k)//24;ds.append(a[:,:,k:k+nd*24].reshape(a.shape[0],a.shape[1],nd,24).mean(3))
    np.save('cams.npy',np.stack(ds));print(ds[0].shape,[float(np.nanmax(x)) for x in ds])
if what=='norm':
    K=list(range(2015,2022))
    def y(q):
        import omr
        r=omr.rd(f'copernicus_era5/temperature_2m/year_{q}.om');n=151*24
        with ThreadPoolExecutor(12) as ex:a=np.stack(list(ex.map(lambda i:np.asarray(r[i,j0:j0+79,0:n]).reshape(79,n),range(i0,i0+29))))
        return a.reshape(29,79,151,24).mean(3)
    with ThreadPoolExecutor(3) as ex:o=np.stack(list(ex.map(y,K)))
    np.save('norm.npy',o);print(o.shape,np.nanmean(o,(1,2,3)))
print(what,time.time()-t)
