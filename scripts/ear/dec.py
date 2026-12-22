import numpy as np,sys,time,trimesh
import bpy
from bl import *
reset();z=np.load('block.npz');v,f=z['v'],z['f'];o=mesh('b',v,f)
m=o.modifiers.new('d','DECIMATE');m.ratio=int(sys.argv[1])/len(f);m.use_collapse_triangulate=True
t=time.time();d=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();n=len(d.vertices);V=np.empty(n*3,np.float32);d.vertices.foreach_get('co',V);F=np.empty(len(d.loops),np.int32);d.loops.foreach_get('vertex_index',F);V=V.reshape(-1,3);F=F.reshape(-1,3);print(len(V),len(F),time.time()-t);np.savez('blocklo.npz',v=V,f=F)
