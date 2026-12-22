from rig import *;from bl import *;from skimage.measure import marching_cubes;import sys
h=.16;ax=[np.arange(-8,8,h),np.arange(-8,11,h),np.arange(-9,.3,h)]
Q=np.stack(np.meshgrid(*ax,indexing='ij'),-1);P=unrig(Q).astype(np.float32)
tb,_=TUBE.d(P);d=smin(tymp(P),tb,.9);oval=ell(P,np.array([31.6,1.2,-1.0]),np.array([2.6,1.1,1.8]));rund=ell(P,np.array([30.5,-2.2,-3.6]),np.array([2.2,1.1,1.2]));d=smin(smin(d,oval,.5),rund,.5)
D=np.where(Q[...,2]>-.05,-1,d);D[0]=D[-1]=1;D[:,0]=D[:,-1]=1;D[:,:,0]=1
v,f,_,_=marching_cubes(D,0,spacing=(h,)*3);v=v+np.array([a[0] for a in ax]);
W=unrig(v).astype(np.float32);n1=snoise(W,2.5,101);c=lerp(srgb('#d9a58f'),srgb('#ecd2b4'),n1*1.2);ves=np.abs(snoise(W,1.8,102)-.5);c=lerp(srgb('#b4524c'),c,step(0,.03,ves)*.45+.55)
s=reset(40,(1280,1280));mesh('w',v,f,col=c,mat=mat('b',rough=.3,col=True,sss=0,scale=.6,coat=.5))
np.savez('tympcup.npz',v=v,f=f)
for kk,cc in(('R_MALLEUS','#f3e6cc'),('R_INCUS','#f1e2c6'),('R_STAPES','#f1e2c6')):
    a,b=RL[kk];a,b=igl.loop(a,b,1);b=b if kk!='x' else b;mesh(kk,rig(a),b,mat=mat(kk,tuple(srgb(cc)),.35,sss=0,scale=.5,coat=.3))
# Sehne des M. tensor tympani, Chorda tympani, Stapediussehne
def tubeo(pts,r,cc):
    cu=bpy.data.curves.new('t','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=4;sp=cu.splines.new('NURBS');sp.points.add(len(pts)-1);sp.use_endpoint_u=True;sp.order_u=3
    for q,p in zip(sp.points,pts):q.co=(*p,1)
    o=bpy.data.objects.new('t',cu);cu.materials.append(mat('t',tuple(srgb(cc)),.35,sss=0,scale=.4,coat=.3));bpy.context.scene.collection.objects.link(o)
tubeo([(-5.2,1.4,-1.6),(-3,3.0,-1.7),(-1,3.6,-1.9),(1.2,3.5,-1.7),(4,2.4,-1.4)],.17,'#f0dfae')
tubeo([(-3.9,.9,-5.4),(-2.6,.5,-4.6),(-1.6,.3,-4.1)],.16,'#efe4d2')
bpy.data.lights.new('x','AREA');area((0,2,70),(0,0,-3),1.6e4,5,(1,.97,.92));area((-12,14,50),(0,0,-3),3e3,14)
s.cycles.max_bounces=4;s.world.node_tree.nodes['Background'].inputs[1].default_value=.12;s.view_settings.view_transform='Standard'
cam((0,0,80),(0,0,0),ortho=10.5);render('/tmp/ear/behind.png')
