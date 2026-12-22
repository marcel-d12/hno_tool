# Gemeinsame Baukette: Distanzfeld -> Netz -> vereinfachen -> UV -> Farbe -> Licht -> Dateien
# python kit.py <schritt> <modul> [zahlen]   Schritte: mc dec uv tex | bake comp
import sys,time,os,importlib,numpy as np
S,M=sys.argv[1],sys.argv[2];D=f'/tmp/ear/{M}/';os.makedirs(D,exist_ok=True);t0=time.time()
arg=lambda i,d:float(sys.argv[3+i]) if len(sys.argv)>3+i else d
def clean(d):
    from skimage.measure import label
    L=label(d<0,connectivity=1);n=np.bincount(L.ravel());n[0]=0;d[(d<0)&(L!=n.argmax())]=.1
    A=label(d>=0,connectivity=1);d[(d>=0)&(A!=A[0,0,0])]=-.1;return d
def pad(d):
    d[0]=d[-1]=1;d[:,0]=d[:,-1]=1;d[:,:,0]=d[:,:,-1]=1;return d
def field(fn,lo,hi,h):
    # grob vorrechnen, nur nahe der Oberfläche fein auswerten
    from scipy.ndimage import zoom,map_coordinates
    ax=[np.arange(lo[k],hi[k],h) for k in range(3)];n=[len(a) for a in ax];H=3*h
    if np.prod(n)<3e6:
        P=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32);return pad(fn(P))
    cx=[np.arange(lo[k],hi[k]+H,H) for k in range(3)];c=np.concatenate([fn(np.stack(np.meshgrid(cx[0][a:a+24],cx[1],cx[2],indexing='ij'),-1).astype(np.float32)) for a in range(0,len(cx[0]),24)]);print('grob',round(time.time()-t0),flush=True)
    d=np.empty(n,np.float32);cnt=0
    for a in range(0,n[0],24):
        P=np.stack(np.meshgrid(ax[0][a:a+24],ax[1],ax[2],indexing='ij'),-1).astype(np.float32);q=(P-np.array(lo,np.float32))/H;e=map_coordinates(c,[q[...,i].ravel() for i in range(3)],order=1,mode='nearest').reshape(P.shape[:-1]);m=np.abs(e)<1.05*H+.25;cnt+=m.sum();e[m]=fn(P[m][None])[0];d[a:a+24]=e
    print('fein',round(cnt/np.prod(n),2),round(time.time()-t0),flush=True);return pad(d)
def mesh_of(fn,lo,hi,h,tris,keep=True):
    from skimage.measure import marching_cubes
    import fast_simplification as fs
    d=field(fn,lo,hi,h);d=clean(d) if keep else d;v,f,_,_=marching_cubes(d,0,spacing=(h,)*3);v=v+np.array(lo);print('mc',d.shape,len(f),round(time.time()-t0))
    if len(f)>tris: v,f=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=int(tris),agg=3)
    vol=(v[f[:,0]]*np.cross(v[f[:,1]],v[f[:,2]])).sum();return v.astype(np.float32),(f if vol>0 else f[:,::-1]).astype(np.int32)
if S=='mc':
    m=importlib.import_module(M);h=arg(0,.25);v,f=mesh_of(m.solid,m.LO,m.HI,h,arg(1,380000));np.savez(D+'hi.npz',v=v,f=f)
    for k,(fn,lo,hi,hh,tr) in getattr(m,'PARTS',{}).items(): v,f=mesh_of(fn,lo,hi,hh,tr,False);np.savez(D+f'part_{k}.npz',v=v,f=f);print(k,len(v),v.min(0),v.max(0))
if S=='dec':
    import bpy;from bl import *
    reset();z=np.load(D+'hi.npz');o=mesh('b',z['v'],z['f']);m=o.modifiers.new('d','DECIMATE');m.ratio=arg(0,120000)/len(z['f']);m.use_collapse_triangulate=True
    d=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();V=np.empty(len(d.vertices)*3,np.float32);d.vertices.foreach_get('co',V);F=np.empty(len(d.loops),np.int32);d.loops.foreach_get('vertex_index',F);np.savez(D+'lo.npz',v=V.reshape(-1,3),f=F.reshape(-1,3));print(len(F)//3)
if S=='uv':
    import xatlas,igl
    m=importlib.import_module(M);z=np.load(D+'lo.npz');v,f=z['v'],z['f'];N=np.nan_to_num(igl.per_vertex_normals(v.astype(float),f.astype(np.int64))).astype(np.float32)
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);fn/=np.linalg.norm(fn,axis=1)[:,None]+1e-12;c=v[f].mean(1);A=m.front(c,fn) if hasattr(m,'front') else np.zeros(len(f),bool);print('front',A.sum())
    o={}
    if A.any():
        u=m.plane(v) if hasattr(m,'plane') else v[:,:2];ua=np.unique(f[A]);mp=np.zeros(len(v),int);mp[ua]=np.arange(len(ua));q=u[ua];lo=q.min(0);sc=(q.max(0)-lo).max();o['A']=dict(v=v[ua],f=mp[f[A]].astype(np.int32),uv=((q-lo)/sc*.996+.002).astype(np.float32),n=N[ua])
    def atlas(ms,cost):
        a=xatlas.Atlas();co=xatlas.ChartOptions();co.max_iterations=2;co.max_cost=cost;co.normal_deviation_weight=.6;co.straightness_weight=2.
        for vv,ff,nn in ms:a.add_mesh(vv.astype(np.float32),ff.astype(np.uint32),nn.astype(np.float32))
        po=xatlas.PackOptions();po.resolution=4096;po.padding=3;po.create_image=False;a.generate(co,po);W=max(a.width,a.height);print('charts',a.chart_count,a.width,a.height,a.utilization,round(time.time()-t0));r=[]
        for i,(vv,ff,nn) in enumerate(ms): vm,ix,uv=a[i];r.append(dict(v=vv[vm],f=ix.astype(np.int32),uv=(uv*np.array([a.width,a.height])/W).astype(np.float32),n=nn[vm]))
        return r
    ms=[(v,f[~A],N)];ks=['B']
    for k in getattr(m,'PARTS',{}): q=np.load(D+f'part_{k}.npz');ms.append((q['v'],q['f'],np.nan_to_num(igl.per_vertex_normals(q['v'].astype(float),q['f'].astype(np.int64))).astype(np.float32)));ks.append(k)
    for k,r in zip(ks,atlas(ms,16.)): o[k]=r
    np.savez(D+'uv.npz',**{f'{k}|{a}':x for k,r in o.items() for a,x in r.items()})
def load():
    z=np.load(D+'uv.npz');o={}
    for q in z.files: k,a=q.split('|');o.setdefault(k,{})[a]=z[q]
    return o
if S=='tex':
    m=importlib.import_module(M);from tex import raster,dilate;from PIL import Image
    G=load();N=int(arg(0,3072));names=dict(getattr(m,'VARIANTS',{'':m.colour}));only=sys.argv[4] if len(sys.argv)>4 else 'AB'
    for T in only:
        ks=['A'] if T=='A' else [k for k in G if k!='A']
        if not all(k in G for k in ks): continue
        img={w:np.zeros((N,N,3),np.float32) for w in names};MM=np.zeros((N,N),bool)
        for k in ks:
            K,(P,)=raster(G[k]['uv'],G[k]['f'],N,[G[k]['v']]);p=P[K]
            for w,fn in names.items():
                fn=getattr(m,'PCOLV',{}).get(w,{}).get(k) or getattr(m,'PCOL',{}).get(k,fn);q=np.empty_like(p)
                for a in range(0,len(p),1000000):q[a:a+1000000]=fn(p[a:a+1000000])
                img[w][K]=q
            MM|=K
        for w in names:c=dilate(img[w],MM);np.save(D+f'alb{T}{w}.npy',c.astype(np.float16));print(T,w,MM.mean(),round(time.time()-t0))
if S=='bake':
    from bl import *
    m=importlib.import_module(M);G=load();spp,NL=int(arg(0,128)),int(arg(1,1280));s=reset(spp,(64,64));s.cycles.use_denoising=False;s.cycles.max_bounces=6;s.cycles.diffuse_bounces=5;mats={}
    for T in 'AB':
        if not os.path.exists(D+f'alb{T}.npy'): continue
        a=np.load(D+f'alb{T}.npy').astype(np.float32);N=a.shape[0]//2;a=a.reshape(N,2,N,2,3).mean((1,3));im=bpy.data.images.new('alb'+T,N,N,float_buffer=True,is_data=True);im.pixels.foreach_set(np.concatenate([a,np.ones((N,N,1),np.float32)],-1).ravel())
        q=bpy.data.materials.new(T);q.use_nodes=True;t=q.node_tree;p=t.nodes['Principled BSDF'];p.inputs['Roughness'].default_value=.6;x=t.nodes.new('ShaderNodeTexImage');x.image=im;t.links.new(x.outputs[0],p.inputs['Base Color']);y=t.nodes.new('ShaderNodeTexImage');o=bpy.data.images.new('bake'+T,NL,NL,float_buffer=True,is_data=True);y.image=o;t.nodes.active=y;mats[T]=[q,o,[]]
    for k,g in G.items(): T='A' if k=='A' else 'B';ob=mesh(k,g['v'],g['f'],uv=g['uv'],mat=mats[T][0]);mats[T][2].append((k,ob))
    m.lights(area,s);hide=getattr(m,'NOSHADOW',());s.render.bake.margin=0;s.render.bake.use_pass_color=False
    for k,ob in [x for T in mats for x in mats[T][2]]:
        if k in hide: ob.visible_shadow=False;ob.visible_diffuse=False
    for T,(q,im,obs) in mats.items():
        for i,(k,ob) in enumerate(obs): bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob;s.render.bake.use_clear=(i==0);bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'})
        b=np.empty(NL*NL*4,np.float32);im.pixels.foreach_get(b);np.save(D+f'light{T}.npy',b.reshape(NL,NL,4)[...,:3]);print(T,round(time.time()-t0))
if S=='comp':
    from comp import fin;from PIL import Image;import glob
    m=importlib.import_module(M);ex=arg(0,1.);out=f'/home/claude/hno_tool/models/{getattr(m,"OUT",M)}/';os.makedirs(out,exist_ok=True)
    for fn in sorted(glob.glob(D+'alb*.npy')):
        w=os.path.basename(fn)[3:-4];T=w[0];L=np.load(D+f'light{T}.npy');g=getattr(m,'GAMMA',1.);L=np.maximum(L,0)**g;a=np.load(fn);N=int(getattr(m,'SIZE',{}).get(T,a.shape[0]));print(w,np.percentile(L[L.sum(-1)>0].mean(-1),[5,50,95]))
        Image.fromarray((fin(a,L,N,ex)*255).astype(np.uint8)[::-1]).save(out+w+'.jpg',quality=int(getattr(m,'Q',84)))
    import json,gzip;from packer import pack
    P={}
    for k,g in load().items():
        n=np.nan_to_num(g['n']).copy()
        if k=='A': t=np.clip((n[:,2:]-.55)/.3,0,1)*.8;n=n*(1-t)+np.array([0,0,1])*t;n/=np.linalg.norm(n,axis=1)[:,None]+1e-9
        P[k]=pack(g['v'],g['f'],g['uv'],n)
        if hasattr(m,'attrs') and k in 'AB':
            for q,x in m.attrs(g['v'].astype(np.float32)).items(): import base64;P[k][q]=base64.b64encode(np.round(np.clip(x,0,1)*255).astype('u1').tobytes()).decode()
    import igl
    for k,(fn,lo,hi,hh,tr) in getattr(m,'FLUIDS',{}).items(): v,f=mesh_of(fn,lo,hi,hh,tr,False);P[k]=pack(v,f,n=igl.per_vertex_normals(v.astype(float),f.astype(np.int64)));print(k,len(f),v.min(0),v.max(0))
    J=dict(note=getattr(m,'NOTE','eigenes Modell'),parts=P,**getattr(m,'EXTRA',{}));s=json.dumps(J,separators=(',',':'));open(out+'model.json','w').write(s);print(round(len(s)/1e6,2),'MB',round(len(gzip.compress(s.encode()))/1e6,2),{k:len(g['f']) for k,g in load().items()})
