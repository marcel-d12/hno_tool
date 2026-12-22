# Blick durch das Endoskop: Nasenhaupthöhle der linken Seite (x>0) mit mittlerem Nasengang und Kieferhöhle, ohne Schnittebene
from nose import *
import nose
LO=np.array([-3.,-3.,-34.]);HI=np.array([44.,50.,27.])
def fi(p):
    o=fields(p);z=p[...,2];x=np.abs(p[...,0]);na=smax(o['nas'],z-25.5,1)
    # Nasenwand wölbt sich vor dem mittleren Nasengang leicht vor, weicher Übergang
    side=np.minimum(smin(np.minimum(smax(na,-o['it'],.9),o['sin']),smax(o['ost'],-9*np.ones_like(x),.1),.9),o['cell']+9*(p[...,2]>-3));o['a2']=side;return o
def solid(p):
    o=fi(p);a=o['a2'];return np.maximum.reduce([-a,a-2.2,1.0-p[...,0],p[...,2]-24.]).astype(np.float32)
def mt(p): 
    o=fields(p);return np.maximum.reduce([o['mt'],p[...,1]-36.5,-p[...,2]-31])
def un(p):
    o=fields(p);z=p[...,2];d,r,u=UN(o['X'],o['Y']+.55*np.maximum(z-1,0));return smax(d-r-.45-.15*(snoise(p,2.6,3)-.5),np.abs(z+2)-6.2,.9)
def tint(c,p):
    n=snoise(p,.5,64);return c*(.9+.2*n)[...,None]
def colour(p):
    x,y,z=p[...,0],p[...,1],p[...,2];c=mucosa(p);n=snoise(p,6,65);c=lerp(c,srgb('#e6b3a4'),step(1.8,0,x-1.2)*.35+step(.45,.75,n)*.25);return np.clip(tint(c,p),0,1).astype(np.float32)
def mcol(p): return np.clip(tint(lerp(mucosa(p),srgb('#d98f86'),.3),p),0,1).astype(np.float32)
def ill(p): c=colour(p);return lerp(c,c*np.array([.92,.46,.44],np.float32)+np.array([.04,0,0],np.float32),.75)
PARTS=dict(MT=(mt,(1.5,14,-32),(13,38,14),.13,44000),UNC=(un,(8,15,-9.5),(18,34,6),.12,7000));PCOL=dict(MT=mcol,UNC=mcol)
VARIANTS={'':colour,'ill':ill};SIZE=dict(B=2048);GAMMA=.55;NOSHADOW=('UNC',);front=lambda c,n:np.zeros(len(c),bool)
def attrs(v):
    o=fi(v);q=step(9,3,np.hypot(np.hypot(v[:,1]-26,v[:,2]),v[:,0]-14));return dict(swell=np.clip(.35+q*.65,0,1)*(np.abs(o['a2'])<.6))
def lights(area,s):                          # Licht der Endoskopspitze plus weiche Aufhellung
    import bpy
    l=bpy.data.lights.new('p','POINT');l.energy=7000;l.shadow_soft_size=2.;l.color=(1,.96,.92);o=bpy.data.objects.new('p',l);o.location=(5,15,23);bpy.context.scene.collection.objects.link(o)
    for q,e in(((4.3,18,12),1500),((12.8,28,3),500),((27,14,-3),2500)):
        l=bpy.data.lights.new('p','POINT');l.energy=e;l.shadow_soft_size=1.;o=bpy.data.objects.new('p',l);o.location=q;bpy.context.scene.collection.objects.link(o)
    s.world.node_tree.nodes['Background'].inputs[1].default_value=.0
