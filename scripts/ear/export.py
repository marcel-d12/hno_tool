from rig import *;import json,base64
from skimage.measure import marching_cubes
import fast_simplification as fs
b64=lambda a:base64.b64encode(a.tobytes()).decode()
def pack(v,f,uv=None,n=None):
    lo=v.min(0);sc=(v.max(0)-lo)/65535;o=dict(min=[round(float(x),5) for x in lo],scale=[float(x) for x in sc],pos=b64(np.round((v-lo)/sc).astype('<u2')),w=2 if len(v)<65536 else 4)
    o['idx']=b64(f.astype('<u2' if o['w']==2 else '<u4'))
    if uv is not None:o['uv']=b64(np.round(np.clip(uv,0,1)*65535).astype('<u2'))
    if n is not None:o['nrm']=b64(np.round(np.nan_to_num(n)*127).astype('i1'))
    return o
P={}
for k in 'AB':
    z=np.load(f'uv{k}.npz');n=np.nan_to_num(z['n']).copy()
    if k=='A': t=np.clip((n[:,2:]-.55)/.3,0,1)*.8;n=n*(1-t)+np.array([0,0,1])*t;n/=np.linalg.norm(n,axis=1)[:,None]+1e-9
    P['BLOCK_'+k]=pack(z['v'],z['f'],z['uv'],n)
z=np.load('uvC.npz')
for k in z.files:
    if k.endswith('_v'): q=k[:-2];P[q[2:]]=pack(z[k],z[q+'_f'],z[q+'_uv'],z[q+'_n'])
# Erguss: Innenraum der Paukenhöhle bis zur Schnittebene
h=.13;ax=[np.arange(24,42,h),np.arange(-8,11,h),np.arange(-12,ZC+.5,h)];p=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32)
r=rig(p.astype(float));R=np.hypot(r[...,0]/.94,r[...,1]);PR=np.array([[0,1.58],[.5,1.5],[1.2,1.22],[2.2,.78],[3.4,.28],[4.2,0],[9,-.0]]);dep=np.interp(R,PR[:,0],PR[:,1])
n=(snoise(p,4,2)-.5);tb,u=TUBE.d(p);tb=np.maximum(tb+n*.25,(u-.24)*30)
d=smin(tymp(p),tb,.9)+.03;d=np.maximum(d,(r[...,2]+dep*1.2+.12).astype(np.float32));d=np.maximum(d,p[...,2]-(ZC-.06));d=np.maximum(d,.12-dlab(p))
d[0]=d[-1]=1;d[:,0]=d[:,-1]=1;d[:,:,0]=d[:,:,-1]=1
v,f,_,_=marching_cubes(d,0,spacing=(h,)*3);v+=np.array([a[0] for a in ax]);v,f=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=14000,agg=3);P['FLUID']=pack(v,f,n=igl.per_vertex_normals(v.astype(float),f.astype(np.int64)));print('fluid',len(v),v.min(0),v.max(0))
# Ohrtrompete: Wandabstand oben/unten in der Schnittebene je Station
us=np.linspace(.12,.86,60);cs=[];A=TUBE.p;N=len(A)
for q in us:
    i=int(q*(N-1));c=A[i];t=A[min(i+3,N-1)]-A[i-3];t[2]=0;t/=np.linalg.norm(t);m=np.array([-t[1],t[0],0])
    g=np.arange(0,6,.03);e=[]
    for sg in(1,-1):
        pp=(c+sg*g[:,None]*m);pp[:,2]=ZC-.35;dd=np.minimum(TUBE.d(pp.astype(np.float32))[0]+(snoise(pp.astype(np.float32),4,2)-.5)*.25,9);k=np.nonzero(dd>0)[0];e.append(float(g[k[0]]) if len(k) else 5.)
    cs.append([*map(lambda x:round(float(x),3),(c[0],c[1],m[0],m[1],e[0],e[1],TUBE.r[i]))])
J=dict(note='Ohrmodell: eigenes Modell; Ohrmuschel aus Scan Lee Perry-Smith (CC BY 3.0), Gehörknöchelchen und Innenohr nach Z-Anatomy (CC BY-SA 4.0)',zc=ZC,parts=P,tube=cs,canal=[[round(float(x),3) for x in (*CANAL.p[i],CANAL.r[i])] for i in range(0,300,6)])
s=json.dumps(J,separators=(',',':'));open('ear.json','w').write(s);print(len(s)/1e6,'MB');import gzip;print(len(gzip.compress(s.encode()))/1e6)
