# Waagerechter Schnitt durch den Mund in Höhe der Mandeln, Blick von oben. X = links des Patienten, Y = nach hinten (= -z in mund), Z = nach oben; Schnittebene Z=0
from mund import *
import mund
YC=-3.
LO=np.array([-49.,-76.,-39.]);HI=np.array([49.,40.,1.2])
def T(p): return np.stack([p[...,0],p[...,2]+YC,-p[...,1]],-1).astype(np.float32)
RAM=Poly([(30.6,-7),(33.6,-9),(35.6,-3),(36.0,8),(35,19),(32.2,24.5),(30.6,20),(31.4,8)],g=.1);PTE=Poly([(24.6,-5),(29.0,-6.5),(30.0,0),(30.0,8),(29.0,13.6),(26.4,12.5),(24.8,5)],g=.1);MAS=Poly([(37.6,-7),(42,-5),(45.4,4),(45.6,14),(43,24),(38.4,26),(37.0,20),(37.8,8)],g=.1)
VER=Poly([(0,-23.4),(7,-23.6),(12.6,-26),(14,-31),(12,-46),(-12,-46),(-14,-31),(-12.6,-26),(-7,-23.6)],g=.15);LCO=Poly([(1.2,-18.6),(7,-18.0),(11.4,-19.6),(11.8,-22.6),(7,-22.4),(1.4,-22.2)],g=.1);BUC=Line([(24.5,9,.9),(30.5,14,1.3),(37.0,25,1.4),(36.5,40,1.5),(33.4,50,1.4),(29.5,57,1.0)])
def outq(m,p):
    x,y,z=m[...,0],m[...,1],m[...,2];w=(snoise(p,16,20)-.5)*2.5;ax=np.abs(x);sk=ax-I(z,[-38,-30,-10,10,30,45,56,64,72],[36,43,46,46.5,44.5,41,36,29.5,20])-w*.3;return smax(sk,-35.5-w-z,7),sk
def fq(p):
    m=T(p);o=fields(m);o['out'],o['sk']=outq(m,p);ax=np.abs(m[...,0]);o['ram']=RAM(ax,m[...,2]);o['ver']=VER(ax,m[...,2]);return m,o
def solid(p):
    m,o=fq(p);f1,f2,_=cells(p,1.9,8);b=np.minimum(o['ram'],o['ver']);soft=b>.3;d=smax(np.minimum(o['out'],face(m,o)+0*b),np.maximum((p[...,2]-np.where(soft,.15*(f2-f1),.05*n_(p))).astype(np.float32),-36.-p[...,2]),.25)
    d=smax(d,np.minimum(o['zl']*0+m[...,2]-o['zl']-3,9)*0+(face(m,o)*(m[...,2]>40)-9*(m[...,2]<=40)),.4)
    f1,f2,_=cells(p+(np.stack([noise(p,3,k) for k in(5,6,7)],-1)-.5)*1.2,1.35,5);sp=.2-(f2-f1)*.6+.35*(snoise(p,4,15)-.45);d=smax(d,-smax(sp,b+1.0,.25),.12);return smax(d,-o['air'],.2)
n_=lambda p:snoise(p,1.2,3)-.5
def mus(p,ux,uy,k=41): a=-uy*p[...,0]+ux*p[...,1];l=ux*p[...,0]+uy*p[...,1];q=np.stack([a*2.3,l*.24,p[...,2]*2.3],-1);m=lerp(C['musc2'],C['musc'],noise(q,1,k)*1.35);return lerp(m,C['fat2'],step(.8,.94,snoise(q*np.array([.5,.7,.5]),2,k+2)))
def colour(p,ill=False):
    m,o=fq(p);x,z=np.abs(m[...,0]),m[...,2];q=np.stack([x,p[...,1],p[...,2]],-1);n1=snoise(p,1.1,31);n2=snoise(p,5,33);f1,f2,idf=cells(p+(np.stack([noise(p,1.3,k) for k in(81,82,83)],-1)-.5)*.9,1.9,8);e=f2-f1;tone=((np.sin(idf*12.99)*43758.5)%1).astype(np.float32)
    c=lerp(C['fat'],C['fat2'],tone*.45+n1*.7)*(.9+.14*step(0,.8,e))[...,None];c=lerp(C['sept'],c,step(0,.22,e)*.75+.25);w=(n1-.5)*.4
    c=lerp(c,mus(q,.1,1),step(.4,-.4,MAS(x,z)+w));c=lerp(c,mus(q,.15,1,44),step(.4,-.4,PTE(x,z)+w));c=lerp(c,mus(q,.2,1,47),step(.3,-.3,LCO(x,z)+w));d,r,_=BUC(x,z);c=lerp(c,mus(q,.1,1,50),step(.25,-.25,d-r))
    c=lerp(c,mus(q,1,.05,53),step(.3,-.3,np.maximum(np.abs(o['c']-5.5)-2.6,np.abs(z-o['zl']+7.5)-3.2)*np.where(z>40,1,9)+np.where(z>40,0,9)))
    con=np.maximum(np.abs(np.where(z<12,np.minimum(o['air'],o['fo']),9)-2.3)-.95,z-10);c=lerp(c,mus(q,-.4,1,56),step(.2,-.2,con));c=lerp(c,srgb('#eadccb'),step(.18,.0,np.maximum(np.abs(np.where(z<12,np.minimum(o['air'],o['fo']),9)-1.15)-.18,z-9)))
    for cx,cz,rr,col in((25.6,-15.5,2.6,'#b3222a'),(30.6,-17.5,3.5,'#5a5f8f')):                                     # Halsschlagader, Drosselvene
        d=np.hypot(x-cx,z-cz)-rr;c=lerp(c,srgb('#e2b8a4'),step(.15,-.1,d));c=lerp(c,srgb(col)*(.75+.4*n1)[...,None],step(.1,-.1,d+.65))
    d=np.hypot(x-28.2,z+13.2)-.9;c=lerp(c,C['nerve'],step(.1,-.1,d))
    b=lerp(C['bone'],C['bone2'],n1*.9+.1);ob=np.minimum(o['ram'],o['ver']);b=lerp(b,C['marrow'],step(.5,.75,snoise(p,2.2,61))*.35*step(.8,2.2,-ob));c=lerp(c,b,step(.12,-.12,ob))
    sk=-o['sk'];der=lerp(srgb('#e6b3a0'),C['fat2'],step(1.3,2.1,sk+w));c=lerp(der,c,step(1.6,2.3,sk+w));c=np.where((sk<.5)[...,None],lerp(srgb('#d9a084'),srgb('#e8b89c'),n1),c)
    M=(mund.ill if ill else mund.colour)(m);dark=np.where((z>20)&(o['c']>3),0,1);c=lerp(c,M,np.maximum(step(.08,-.08,o['air']-.75-w*.4),step(.1,-.1,o['tg'])*(p[...,2]<-1.5))*np.where((o['c']>1)&(z>40),step(1.2,.6,np.abs(o['air'])),1))
    fc=face(m,o);c=np.where(((fc>-.7)&(z>45)&(o['c']>0))[...,None],lerp(srgb('#bd5f60'),srgb('#d9a084'),step(7,9,o['c'])),c);return np.clip(c,0,1).astype(np.float32)
def ill(p): return colour(p,True)
def TQ(m): q=m.copy();q[...,0]=np.sign(m[...,0])*((np.abs(m[...,0])-18.3)*.92+17.1);q[...,2]=(m[...,2]-1.7)*.94+1.6;return tonsil0(q)
def tq(s):
    def f(p): return np.maximum(np.maximum(TQ(T(p)),-s*p[...,0]),p[...,2]-.1).astype(np.float32)
    return f
def tqc(i):
    def f(p):
        m=T(p);d=-TQ(m);c=(mund.till if i else mund.tcol)(m);n=snoise(p,1.1,31);k=np.abs(snoise(p,1.7,34)-.5);fol=step(.45,.6,snoise(p,1.5,35));q=lerp(srgb('#c98078'),srgb('#e6b0a2'),fol*.7+n*.3);q=lerp(srgb('#8f3f3b'),q,step(.0,.03,np.abs(snoise(p,3.4,36)-.5))*.75+.25);q=q*np.array([1,.72,.68],np.float32) if i else q
        q=lerp(q,srgb('#f0e4d2'),step(1.0,.8,d)*(np.abs(p[...,0])>17.5)) ;q=lerp(c,q,step(.1,.35,d));return np.where((p[...,2]>-.25)[...,None],q,c).astype(np.float32)
    return f
PARTS=dict(TONL=(tq(1),(8.5,-10,-14),(28,8,.5),.14,9000),TONR=(tq(-1),(-28,-10,-14),(-8.5,8,.5),.14,9000));PCOL=dict(TONL=tqc(0),TONR=tqc(0));PCOLV={'ill':dict(TONL=tqc(1),TONR=tqc(1))};VARIANTS={'':colour,'ill':ill};NOSHADOW=('TONL','TONR')
def front(c,n): return (n[:,2]>.45)&(c[:,2]>-.45)
SIZE=dict(A=2560,B=2048);GAMMA=.8
def lights(area,s):
    area((-60,50,110),(0,-10,0),1.6e5,60,(1,.955,.89));area((100,-30,100),(0,-10,0),6e4,70,(.9,.94,1));area((0,-20,170),(0,-15,-10),6e4,50,(1,.95,.9))
    s.world.node_tree.nodes['Background'].inputs[1].default_value=.32;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.95,.82,.78,1)
