import bpy,numpy as np,math
from mathutils import Vector,Matrix
def reset(samples=32,res=(900,700)):
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene
    s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=samples;s.cycles.use_denoising=True
    s.render.resolution_x,s.render.resolution_y=res;s.view_settings.view_transform='AgX'
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.8,.85,.9,1);w.node_tree.nodes['Background'].inputs[1].default_value=.5
    return s
def mesh(n,v,f,smooth=True,col=None,mat=None,uv=None):
    me=bpy.data.meshes.new(n);me.from_pydata([tuple(map(float,x)) for x in v],[],[tuple(map(int,x)) for x in f]) if len(v)<20000 else fast(me,v,f)
    if smooth: me.shade_smooth()
    if col is not None:
        a=me.color_attributes.new('Col','FLOAT_COLOR','POINT');c=np.ones((len(v),4),np.float32);c[:,:3]=col;a.data.foreach_set('color',c.ravel())
    if uv is not None:
        u=me.uv_layers.new(name='UV');u.data.foreach_set('uv',np.asarray(uv,np.float32)[np.asarray(f).ravel()].ravel())
    me.update();o=bpy.data.objects.new(n,me);bpy.context.scene.collection.objects.link(o)
    if mat: me.materials.append(mat)
    return o
def fast(me,v,f):
    v=np.asarray(v,np.float32);f=np.asarray(f,np.int32);me.vertices.add(len(v));me.vertices.foreach_set('co',v.ravel());me.loops.add(f.size);me.loops.foreach_set('vertex_index',f.ravel());me.polygons.add(len(f));me.polygons.foreach_set('loop_start',np.arange(0,f.size,3));me.update(calc_edges=True)
def mat(n,color=(.8,.8,.8),rough=.5,sss=0,ssr=(1,.3,.15),scale=1,tex=None,col=False,metal=0,trans=0,coat=0,spec=.5):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;p=t.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Subsurface Weight'].default_value=sss;p.inputs['Subsurface Radius'].default_value=ssr;p.inputs['Subsurface Scale'].default_value=scale;p.inputs['Metallic'].default_value=metal;p.inputs['Transmission Weight'].default_value=trans;p.inputs['Coat Weight'].default_value=coat;p.inputs['Specular IOR Level'].default_value=spec
    if tex: x=t.nodes.new('ShaderNodeTexImage');x.image=bpy.data.images.load(tex);t.links.new(x.outputs[0],p.inputs['Base Color'])
    if col: x=t.nodes.new('ShaderNodeVertexColor');x.layer_name='Col';t.links.new(x.outputs[0],p.inputs['Base Color'])
    return m
def area(loc,tgt,power,size,color=(1,1,1)):
    l=bpy.data.lights.new('a','AREA');l.energy=power;l.size=size;l.color=color;o=bpy.data.objects.new('a',l);o.location=loc;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();bpy.context.scene.collection.objects.link(o);return o
def cam(loc,tgt,fov=30,up=(0,1,0),ortho=None):
    c=bpy.data.cameras.new('c');c.angle=math.radians(fov);c.clip_start=.1;c.clip_end=5000
    if ortho: c.type='ORTHO';c.ortho_scale=ortho
    o=bpy.data.objects.new('c',c);z=(Vector(loc)-Vector(tgt)).normalized();x=Vector(up).cross(z).normalized();y=z.cross(x);M=Matrix((x,y,z)).transposed().to_4x4();M.translation=Vector(loc);o.matrix_world=M;bpy.context.scene.collection.objects.link(o);bpy.context.scene.camera=o;return o
def render(p): bpy.context.scene.render.filepath=p;bpy.ops.render.render(write_still=True)
