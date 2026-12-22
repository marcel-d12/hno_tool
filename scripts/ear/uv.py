import numpy as np,xatlas,time,igl
z=np.load('blocklo.npz');v,f=z['v'],z['f'];t=time.time()
N=igl.per_vertex_normals(v.astype(float),f.astype(np.int64)).astype(np.float32)
from block import height
fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);fn/=np.linalg.norm(fn,axis=1)[:,None]+1e-12;c=v[f].mean(1);A=(fn[:,2]>.45)&(c[:,2]>height(c[:,0],c[:,1])-.35)&(c[:,0]>3)
print('front',A.sum());fa,fb=f[A],f[~A]
a=xatlas.Atlas();co=xatlas.ChartOptions();co.max_iterations=2;co.max_cost=16.;co.normal_deviation_weight=.6;co.straightness_weight=2.
a.add_mesh(v.astype(np.float32),fb.astype(np.uint32),N);po=xatlas.PackOptions();po.resolution=4096;po.padding=3;po.bilinear=True;po.create_image=False
a.generate(co,po);vm,ix,uv=a[0];print(len(vm),len(ix),a.chart_count,a.width,a.height,a.utilization,time.time()-t)

ua=np.unique(fa);mp=np.zeros(len(v),int);mp[ua]=np.arange(len(ua));pa=v[ua];lo=pa[:,:2].min(0);S=(pa[:,:2].max(0)-lo).max();print('front mm',S,lo)
np.savez('uvA.npz',v=pa,f=mp[fa].astype(np.int32),uv=((pa[:,:2]-lo)/S*.996+.002).astype(np.float32),n=N[ua])
np.savez('uvB.npz',v=v[vm],f=ix.astype(np.int32),uv=(uv*np.array([a.width,a.height])/max(a.width,a.height)).astype(np.float32),n=N[vm]);print(len(ua),len(vm))
