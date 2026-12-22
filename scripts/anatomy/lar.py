# Kehlkopf von oben (mm): x = links des Patienten, y = oben (0 = Stimmlippenebene), z = nach vorn
from nose import noise,snoise,cells,smin,smax,step,srgb,lerp,C,mucosa
from shapes import *
LO=np.array([-29.,-44.,-24.]);HI=np.array([29.,40.,31.])
I=lambda v,a,b:np.interp(v,a,b).astype(np.float32)
YS=[-60,-14,-9,-5,-2,1.6,2.7,3.8,5.4,7.5,10,14,20,30]
W=[8.4,8.6,9.2,10.2,10.8,10.6,9.6,6.6,4.7,5.0,6.6,8.8,11,13];ZF=[8.4,8.6,9.0,9.4,9.8,10,9.8,9.4,9.4,9.8,10.8,12.4,14.8,19];ZB=[-8.6,-8.8,-9.2,-9.6,-9.8,-9.8,-9.4,-9.0,-8.6,-8.6,-8.8,-9.6,-10.5,-12]
FOLD=Poly([(.12,.25),(.55,.95),(3,1.2),(8,1.3),(12.5,1.1),(13,-4),(12,-9),(9.0,-9.2),(6.2,-5.6),(3.0,-2.6),(.9,-1.1)],g=.06,pad=8,smooth=True)
def inlet(p,n2=0):
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2];w,zf,zb=I(y,YS,W),I(y,YS,ZF),I(y,YS,ZB);c=(zf+zb)/2;h=(zf-zb)/2;u=(z-c)/h
    ww=w*np.where((y>-12)&(u>0),1-.55*step(-13,-6,y)*step(18,8,y)*np.clip(u,0,1)**1.6,1);k=np.hypot(x/ww,np.abs(u));return ((k-1)*np.minimum(ww,h)).astype(np.float32)
def fields(p):
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2];o={};n1=snoise(p,6,2)-.5;n2=snoise(p,2.6,3)-.5;q=p+np.stack([n2,n1,n2],-1)*.5
    a=inlet(q)+n2*.35;tr=np.where(y<-15,.55*np.cos((y+15)*2*np.pi/4.7)*step(-15,-18,y)*step(-6.5,-3.5,z),0);a=a+tr;o['in']=a
    # Rand des Kehlkopfeingangs: hinten niedrig (Stellknorpel), vorn hoch (Kehldeckel)
    rim=I(z,[-12,-9,-5,0,5,10,14,20],[8.6,9.4,10.6,12.6,16.5,22,27,31])+n1*.8
    th=I(z,[-12,-6,4,12,18],[3.0,2.6,2.0,1.7,1.5]);sh=smax(a-th,y-rim,1.6)
    lum=np.minimum(np.linalg.norm((p*np.array([1,1,1])-0)*0+np.stack([x-3.1,y-9.2,z+10.0],-1),axis=-1)-2.5,np.linalg.norm(np.stack([x-7.4,(y-10.6),z+6.4],-1),axis=-1)-2.1);sh=smin(sh,smax(lum,-(a+.2),.5),1.4)
    # Rachen: hinter und neben dem Eingang, Boden der Schlundtaschen
    fl=I(x,[0,5,10,14.5,19,23],[4.5,3.5,-1,-5,-1,12])+I(z,[-18,-6,4,12,16,22,28],[0,0,6,15,15.5,20,34]);tub=np.maximum((np.hypot(x/21.5,np.where(z<0,(z)/17.5,z/25.))-1)*18,fl+n1*2-y)
    ph=smax(tub,-sh,1.2);med=np.maximum(np.abs(p[...,0])-.7,-(z-12));ph=smax(ph,-smax(np.abs(p[...,0])-.9-.12*np.maximum(0,20-y),12.5-z,1)+0*med,1.5)
    o['ph']=ph;o['air']=np.minimum(smax(a,y-60,.1),ph).astype(np.float32);return o
def outline(p): x,y,z=p[...,0],p[...,1],p[...,2];return np.maximum.reduce([(np.hypot(x/26,(z-3)/25)-1)*25,-40-y,y-I(z,[-20,0,12,20,28],[22,24,30,35,37])]).astype(np.float32)
def solid(p): o=fields(p);return smax(smax(outline(p),-o['air'],.3),-(o['air']+0)-40,.1)
def fold(s,cut=False):
    def f(p):
        x,y,z=p[...,0]*s,p[...,1],p[...,2];n=(snoise(p,3,5)-.5)*.25;xx=x-.9*np.clip((-z-5.5)/4,0,1)**2-.10*np.sin(np.clip((z+6)/15,0,1)*np.pi)
        d=FOLD(xx,y+n*.6-.9*step(-5,-8.5,z));return smax(d,np.maximum(z-9.6,-z-10.4),.8)
    return f
def fcol(p):
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2];n=snoise(p,1.6,31);w=lerp(srgb('#efe2d6'),srgb('#fbf5ee'),n);v=np.abs(snoise(p*np.array([1.6,1.6,.35]),2.2,73)-.5);w=lerp(srgb('#d68b80'),w,step(0,.02,v)*.45+.55)
    m=mucosa(p);k=np.maximum.reduce([step(3.4,6.0,x+(n-.5)*1.5),step(-1.6,-4.5,y),step(-5.2,-7.6,z)*.75]);return lerp(w,m,k)
def polyp(p):
    x,y,z=p[...,0],p[...,1],p[...,2];n=(snoise(p,1.2,8)-.5)*.5;a=np.linalg.norm(np.stack([x/1.9,(y-.25)/1.6,z/2.1],-1),axis=-1)-1;b=np.hypot(np.hypot(y+.05,z*.75)-0,0)-.75;return smin(a*1.75+n,np.maximum(b,np.abs(x+1.9)-1.2),.7)
def pcol(p):
    n=snoise(p,.9,31);c=lerp(srgb('#c9564e'),srgb('#e08d80'),n);v=np.abs(snoise(p,1.1,73)-.5);return lerp(srgb('#8e1f24'),c,step(0,.035,v)*.75+.25)
def colour(p):
    x,y,z=p[...,0],p[...,1],p[...,2];o=fields(p);c=lerp(mucosa(p),srgb('#d98f84'),.5);n=snoise(p,6,65);c=lerp(c,srgb('#e9b0a4'),step(.4,.75,n)*.4);v=np.abs(snoise(p,2.0,79)-.5);c=lerp(srgb('#a63a3a'),c,step(0,.02,v)*.35+.65)
    ep=step(9,12,z)*step(14,19,y);c=lerp(c,srgb('#e9b8a0'),ep*.55);rg=(np.cos((y+15)*2*np.pi/4.7)>.25)&(y<-15.5)&(z>-5);c=np.where(rg[...,None],lerp(c,srgb('#efd3c6'),.6),c)
    ton=step(20.5,22.5,z+.0*y)*step(14,18,y);b=lerp(srgb('#cf7f78'),srgb('#e6aca2'),noise(p,1.5,78));c=lerp(c,b,ton);return np.clip(c,0,1).astype(np.float32)
PARTS=dict(VFL=(fold(1),(-1,-10,-11.5),(14,3.5,10.5),.14,9000),VFR=(fold(-1),(-14,-10,-11.5),(1,3.5,10.5),.14,9000),POLYP=(polyp,(-3.6,-2.6,-3),(2.8,3,3),.1,4000))
PCOL=dict(VFL=fcol,VFR=fcol,POLYP=pcol);front=lambda c,n:np.zeros(len(c),bool);GAMMA=.6;NOSHADOW=('POLYP',)
def attrs(v): return {}
def lights(area,s):
    import bpy;from mathutils import Vector
    l=bpy.data.lights.new('p','SPOT');l.energy=60000;l.shadow_soft_size=3.;l.spot_size=1.3;l.spot_blend=.6;l.color=(1,.97,.93);o=bpy.data.objects.new('p',l);o.location=(3,95,-6);o.rotation_euler=(Vector((0,0,2))-Vector((3,95,-6))).to_track_quat('-Z','Y').to_euler();bpy.context.scene.collection.objects.link(o)
    s.world.node_tree.nodes['Background'].inputs[1].default_value=.22;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.95,.82,.78,1)
