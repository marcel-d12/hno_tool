# schnelle Vorschau der Schnittfläche: python prev.py modul out
import sys,importlib,numpy as np
from PIL import Image
m=importlib.import_module(sys.argv[1]);h=float(sys.argv[3]) if len(sys.argv)>3 else .12;x=np.arange(m.LO[0],m.HI[0],h);y=np.arange(m.LO[1],m.HI[1],h);P=np.stack(np.meshgrid(x,y,[-.35],indexing='ij'),-1).astype(np.float32)
d=m.solid(P)[:,:,0];c=m.colour(P)[:,:,0]**(1/2.2);c[d>0]=c[d>0]*.25+.1*(P[:,:,0,:1][d>0]*0);Image.fromarray((c.transpose(1,0,2)[::-1]*255).astype(np.uint8)).save(sys.argv[2])
