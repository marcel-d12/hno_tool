# Gehörknöchelchen, Innenohr, Nerv: geglättet, gemeinsamer Atlas C
from block import *;import xatlas
from tex import raster,dilate
from PIL import Image
a=xatlas.Atlas();G=[];lv=dict(R_MALLEUS=1,R_INCUS=1,R_STAPES=0,R_COCHLEA=1,R_VESTIBULE=0,R_NERVE=1)
for k in lv:
    v,f=RL[k];u,inv=np.unique(v.round(4),axis=0,return_inverse=True);f=inv.ravel()[f];f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
    v,f=(igl.loop(u,f,lv[k]) if lv[k] else (u,f));vol=(v[f[:,0]]*np.cross(v[f[:,1]],v[f[:,2]])).sum();f=f if vol>0 else f[:,::-1]
    G.append((k,v,f,igl.per_vertex_normals(v,f)));print(k,len(v),len(f),vol/6)
    a.add_mesh(v.astype(np.float32),f.astype(np.uint32).copy(),G[-1][3].astype(np.float32))
co=xatlas.ChartOptions();co.max_cost=6;po=xatlas.PackOptions();po.resolution=2048;po.padding=4;a.generate(co,po);S=max(a.width,a.height);print(a.width,a.height)
o={};N=2048;alb=np.zeros((N,N,3),np.float32);MM=np.zeros((N,N),bool)
for n,(k,v,f,nn) in enumerate(G):
    vm,ix,uv=a[n];uv=uv*np.array([a.width,a.height])/S;V=v[vm];o[k+'_v']=V;o[k+'_f']=ix.astype(np.int32);o[k+'_uv']=uv.astype(np.float32);o[k+'_n']=nn[vm]
    M,(P,)=raster(uv,ix.astype(int),N,[V]);p=P[M];n1=snoise(p,1.2,91);n2=snoise(p,.35,92);n3=snoise(p,3,93)
    if k in('R_MALLEUS','R_INCUS','R_STAPES'): c=lerp(srgb('#d9c29a'),srgb('#f4ead2'),n1*.7+n2*.5);c=lerp(srgb('#c98f78'),c,step(.36,.43,snoise(p,1.1,95))*.35+.65)
    elif k=='R_NERVE': c=lerp(srgb('#d9bd62'),srgb('#f2e3a0'),noise(np.stack([p[:,0]*.25,p[:,1]*3.2,p[:,2]*3.2],-1),1,96)*1.0);
    else: c=lerp(srgb('#a9b7cf'),srgb('#dfe6f0'),n1*.8+n2*.25);c=lerp(c,srgb('#c9b4c9'),n3*.55);ves=np.abs(snoise(p,1.7,97)-.5);c=lerp(srgb('#b9808d'),c,step(0,.02,ves)*.3+.7)
    alb[M]=c;MM|=M
np.savez('uvC.npz',**o);alb=dilate(alb,MM);np.save('albC.npy',alb.astype(np.float16))
