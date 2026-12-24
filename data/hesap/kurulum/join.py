import pandas as pd,json
c=pd.read_pickle('ilce.pkl');k=pd.read_csv('/mnt/project-files/veri/kitapcik_ilceler.csv',encoding='utf-8-sig')
def n(s): return s.replace('İ','i').replace('I','ı').lower().replace('â','a').replace('î','i').replace('19 mayıs','ondokuzmayıs').replace(' ','')
A={(n(a),n(b)):i for i,(a,b) in enumerate(zip(c.il,c.ad))};out={};miss=[]
E={}
for r in k.itertuples():
    key=(n(r.il),n(r.ilce))
    if key in A: out[r.Index]=A[key]
    else: miss.append((r.il,r.ilce))
u=[(a,b) for i,(a,b) in enumerate(zip(c.il,c.ad)) if i not in out.values()]
if __name__=='__main__': print(len(out));print(miss);print(u)
