# Kehlkopf im Schnitt von vorn (mm), Schnittebene z=0 in der Mitte der Stimmlippen
from lar import *
import lar
LO=np.array([-31.,-42.,-24.]);HI=np.array([31.,26.,1.])
def hard(p):
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2];n=(snoise(p,3,3)-.5)*.6;t=Line([(13.4,-8.5,.9),(14.0,-2,1.25),(15.2,6,1.3),(17.0,14.5,1.2)]);d,r,_=t(x+.22*z,y);th=d-r
    cr=Poly([(9.8,-10.2),(12.4,-10.8),(13.0,-14),(12.4,-18),(10.6,-18.8),(10.4,-14)],g=.08)(x,y);k=(y+15)%4.7;rg=smax(np.abs(np.hypot(x,z-0)-11.2)-.95,np.maximum(np.abs(((y+19.5)%4.7)-2.35)-1.55,y+19.6),.4);return np.minimum(np.minimum(th,cr),rg)+n*.3
def outc(p): x,y,z=p[...,0],p[...,1],p[...,2];w=(snoise(p,14,20)-.5)*2.5;return smax(smax(np.abs(x)-27-w,smax(y-22-w,-38.5-w-y,3),8),-(z+21),4)
def fieldsc(p):
    o=fields(p);x=np.abs(p[...,0]);y=p[...,1];o['hard']=hard(p);o['ph']=smax(o['ph'],-(y-1.5),1.);ph2=Poly([(12.2,3),(14.2,2.2),(16.0,8),(17.5,18),(18.5,40),(9.8,40),(10.2,20),(9.8,12)],g=.1)(x,y)
    a=o['in'];o['a']=np.minimum(a,smax(ph2,-(hard(p)-1.),.5));return o
def solid(p):
    o=fieldsc(p);f1,f2,_=cells(p,1.6,8);rel=np.where(o['hard']>.3,.12*(f2-f1),0.);d=smax(outc(p),(p[...,2]-rel).astype(np.float32),.2);return smax(d,-o['a'],.2)
def musc(p,ux,uy,k):
    a=-uy*p[...,0]+ux*p[...,1];l=ux*p[...,0]+uy*p[...,1];q=np.stack([a*2.4,l*.24,p[...,2]*2.4],-1);m=lerp(C['musc2'],C['musc'],noise(q,1,k)*1.3);return lerp(m,C['fat2'],step(.8,.94,snoise(q*np.array([.5,.7,.5]),2,k+2)))
def colour(p):
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2];o=fieldsc(p);n1=snoise(p,1.1,31);f1,f2,idf=cells(p+(np.stack([noise(p,1.3,k) for k in(81,82,83)],-1)-.5)*.9,1.6,8);e=f2-f1;tone=((np.sin(idf*12.99)*43758.5)%1).astype(np.float32)
    fat=lerp(C['fat'],C['fat2'],tone*.45+n1*.7);fat=lerp(C['sept'],fat,step(0,.22,e)*.75+.25);c=fat;q=np.stack([x,y,z],-1)
    c=lerp(c,musc(q,.15,1,41),step(.4,-.4,np.maximum(np.abs(x-21.0-.05*y+(n1-.5))-3.1,-y-30)));thy=el(x,y,20.5,-25,6.5,9);c=lerp(c,lerp(srgb('#a8483f'),srgb('#c8695a'),n1*.8+.2*tone),step(.3,-.3,thy))
    ta=np.maximum(np.abs(x-11.2)-2.3,np.abs(y+2.5)-7);c=lerp(c,musc(q,.3,1,47),step(.3,-.3,ta))
    gl=el(x,y,8.6,7.2,2.6,2.4);c=lerp(c,lerp(srgb('#d9a08c'),srgb('#efd0b8'),n1),step(.4,-.4,gl))
    ct=lerp(srgb('#c4d4d6'),srgb('#e6eeec'),n1);c=lerp(c,lerp(ct,C['bone2'],step(.55,.8,snoise(p,3,62))*.6),step(.1,-.1,o['hard']))
    m=lar.colour(p);c=lerp(c,m,step(.08,-.08,o['a']-.7-(n1-.5)*.25));return np.clip(c,0,1).astype(np.float32)
def el(x,y,cx,cy,rx,ry): return ((np.hypot((x-cx)/rx,(y-cy)/ry)-1)*min(rx,ry)).astype(np.float32)
def foldc(s):
    f=fold(s)
    return lambda p:np.maximum(f(p),p[...,2]-.12)
FW=Poly([(.12,.25),(.55,.95),(3,1.2),(9,1.3),(20,1.3),(30,1.3),(30,-9.3),(20,-9.3),(9.0,-9.2),(6.2,-5.6),(3.0,-2.6),(.9,-1.1)],g=.06,pad=8)
def fcc(p):
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2];d=-FW(x,y);n=snoise(p,1.1,31);c=fcol(p);cut=z>-.12;q=np.stack([x,y,z],-1);m=lerp(C['musc2'],C['musc'],snoise(p*np.array([1.8,1.8,.4]),1,44)*1.2);
    i=lerp(srgb('#f3e3d3'),srgb('#e8cdb0'),step(.35,1.0,d));i=lerp(i,srgb('#efe6c8'),step(.9,1.2,d));i=lerp(i,m,step(1.5,1.9,np.minimum(d,np.where(x>9.5,9,9))));i=lerp(c,i,step(.12,.3,d));return np.where(cut[...,None],i,c).astype(np.float32)
PARTS=dict(VFL=(foldc(1),(-1,-10,-11.5),(14,3.5,.6),.1,9000),VFR=(foldc(-1),(-14,-10,-11.5),(1,3.5,.6),.1,9000),POLYP=lar.PARTS['POLYP']);PCOL=dict(VFL=fcc,VFR=fcc,POLYP=pcol)
def front(c,n): return (n[:,2]>.45)&(c[:,2]>-.4)
SIZE=dict(A=2048,B=2048);GAMMA=.85
def lights(area,s):
    area((-40,70,90),(0,0,0),8e4,45,(1,.955,.89));area((80,20,80),(0,0,0),2.6e4,50,(.86,.93,1));area((0,0,120),(0,0,-8),2.2e4,30,(1,.95,.9))
    s.world.node_tree.nodes['Background'].inputs[1].default_value=.30;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.95,.82,.78,1)
