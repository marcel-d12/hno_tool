from bl import *;import sys,time
from scipy.ndimage import gaussian_filter
from PIL import Image
spp=int(sys.argv[1]);NL=int(sys.argv[2])
s=reset(spp,(64,64));s.cycles.use_denoising=False;s.cycles.max_bounces=6;s.cycles.diffuse_bounces=5
def lin(n):
    a=np.load(f'alb{n}.npy').astype(np.float32);N=a.shape[0]//2;a=a.reshape(N,2,N,2,3).mean((1,3));im=bpy.data.images.new('alb'+n,N,N,float_buffer=True,is_data=True);im.pixels.foreach_set(np.concatenate([a,np.ones((N,N,1),np.float32)],-1).ravel());return im
def tmat(n):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;p=t.nodes['Principled BSDF'];p.inputs['Roughness'].default_value=.6;x=t.nodes.new('ShaderNodeTexImage');x.image=lin(n);t.links.new(x.outputs[0],p.inputs['Base Color'])
    y=t.nodes.new('ShaderNodeTexImage');im=bpy.data.images.new('bake'+n,NL,NL,float_buffer=True,is_data=True);y.image=im;t.nodes.active=y;return m,im
T={}
for n in 'AB': z=np.load(f'uv{n}.npz');m,im=tmat(n);T[n]=[mesh(n,z['v'],z['f'],uv=z['uv'],mat=m)],im
z=np.load('uvC.npz');m,im=tmat('C');T['C']=[mesh(k[:-2],z[k],z[k[:-2]+'_f'],uv=z[k[:-2]+'_uv'],mat=m) for k in z.files if k.endswith('_v')],im
area((-70,95,120),(18,0,0),1.25e5,55,(1,.955,.89));area((110,25,110),(28,-2,0),3.4e4,70,(.86,.93,1));area((-20,30,-130),(10,0,-10),6e4,80);area((-150,-10,60),(0,0,0),3e4,60,(1,.93,.88))
s.world.node_tree.nodes['Background'].inputs[1].default_value=.42
s.render.bake.margin=0;s.render.bake.use_pass_color=False
for n,(obs,im) in T.items():
    t=time.time();L=np.zeros((NL,NL,4),np.float32)
    for q,o in enumerate(obs):
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
        s.render.bake.use_clear=(q==0);bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'})
    im.pixels.foreach_get(L.ravel()) if False else None
    b=np.empty(NL*NL*4,np.float32);im.pixels.foreach_get(b);np.save(f'light{n}.npy',b.reshape(NL,NL,4)[...,:3]);print(n,time.time()-t)
