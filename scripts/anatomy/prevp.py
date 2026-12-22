import sys,importlib,numpy as np
from PIL import Image
m=importlib.import_module(sys.argv[1]);h=float(sys.argv[3]);x=np.arange(m.LO[0],m.HI[0],h);y=np.arange(m.LO[1],m.HI[1],h);P=np.stack(np.meshgrid(x,y,[-.35],indexing='ij'),-1).astype(np.float32)
d=m.solid(P)[:,:,0];c=m.colour(P)[:,:,0]**(1/2.2);c[d>0]=c[d>0]*.2
for k,(f,*_) in m.PARTS.items():
    if 'POL' in k: continue
    e=f(np.concatenate([P[...,:2],P[...,2:]*0+.05],-1))[:,:,0];q=m.PCOL[k](np.concatenate([P[...,:2],P[...,2:]*0+.05],-1))[:,:,0]**(1/2.2);c[e<0]=q[e<0]
Image.fromarray((c.transpose(1,0,2)[::-1]*255).astype(np.uint8)).save(sys.argv[2])
