import pyarrow.parquet as pq,pyarrow as pa,pyarrow.compute as pc,json,urllib.request,re
from concurrent.futures import ThreadPoolExecutor
import gb
gb.B='https://overturemaps-us-west-2.s3.amazonaws.com/'
t=urllib.request.urlopen(gb.B+'?prefix=release/2026-12-16.0/theme=divisions/type=division_area/').read().decode()
L=re.findall(r'<Key>(.*?)</Key>.*?<Size>(\d+)<',t)
def fil(x):
    f=pq.ParquetFile(gb.RF(gb.B+x[0],int(x[1])));out=[];n=0
    names=[f.metadata.row_group(0).column(i).path_in_schema for i in range(f.metadata.num_columns)]
    ix={c:names.index('bbox.'+c) for c in('xmin','xmax','ymin','ymax')}
    for g in range(f.num_row_groups):
        r=f.metadata.row_group(g);s={c:r.column(i).statistics for c,i in ix.items()}
        if s['xmin'].min>45 or s['xmax'].max<25.5 or s['ymin'].min>42.2 or s['ymax'].max<35.7: continue
        n+=1
        c=f.read_row_group(g,columns=['country','subtype','class'])
        m=pc.and_(pc.equal(c['country'],'TR'),pc.is_in(c['subtype'],pa.array(['country','region','county'])))
        if pc.any(m).as_py(): out.append(f.read_row_group(g,columns=['id','division_id','country','region','subtype','class','names','geometry']).filter(m))
    print(x[0][-60:-40],f.num_row_groups,n,flush=True);return out
with ThreadPoolExecutor(8) as ex: R=sum(ex.map(fil,L),[])
T=pa.concat_tables(R);pq.write_table(T,'div.parquet');print(T.group_by(['subtype','class']).aggregate([('id','count')]).to_pandas())
