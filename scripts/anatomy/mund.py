# Offener Mund von vorn (mm): x = links des Patienten, y = oben, z = nach vorn (0 = Mandelebene)
from nose import noise,snoise,cells,smin,smax,step,srgb,lerp,C,mucosa
from shapes import *
LO=np.array([-54.,-58.,-20.]);HI=np.array([54.,50.,76.])
I=lambda v,a,b:np.interp(v,a,b).astype(np.float32)
MOUTH=Poly([(30,-4.6),(29,-2.4),(26.4,5.8),(21,14.4),(13,18.8),(5.6,22),(0,21),(-5.6,22),(-13,18.8),(-21,14.4),(-26.4,5.8),(-29,-2.4),(-30,-4.6),(-29,-6.6),(-26,-14.6),(-20.4,-22.6),(-11,-27.6),(0,-29.4),(11,-27.6),(20.4,-22.6),(26,-14.6),(29,-6.6)],g=.2,pad=34)
A1=Poly([(0,10.6),(6,11.4),(12.4,9.2),(16.6,3.6),(18.4,-4),(18.8,-12),(18.6,-22),(15,-36),(0,-40),(-15,-36),(-18.6,-22),(-18.8,-12),(-18.4,-4),(-16.6,3.6),(-12.4,9.2),(-6,11.4)],g=.15,pad=30)
A2=Poly([(0,10),(5,9.0),(9.0,5),(11.2,-2),(12.6,-11),(13.4,-24),(12,-48),(0,-52),(-12,-48),(-13.4,-24),(-12.6,-11),(-11.2,-2),(-9.0,5),(-5,9.0)],g=.15,pad=30)
class Arch:                                  # Zahnbogen: Weg entlang des Bogens, Abstand nach außen
    def __init__(s,a,b,z0,w,hh,th,te):
        t=np.linspace(0,1.95,600);s.q=np.stack([a*np.sin(t),z0+b*np.cos(t)],1);s.l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(s.q,axis=0),axis=1))];s.t=cKDTree(s.q);g=np.gradient(s.q,axis=0);s.n=np.stack([-g[:,1],g[:,0]],1)/np.linalg.norm(g,axis=1)[:,None];s.n*=np.sign(s.n[0,1]) or 1
        s.e=np.r_[0,np.cumsum(w)];s.w=np.array(w);s.h=np.array(hh);s.th=np.array(th);s.te=np.array(te)
    def __call__(s,x,z):
        d,i=s.t.query(np.stack([np.abs(x).ravel(),z.ravel()],1),workers=-1);i=i.astype(int);v=np.stack([np.abs(x).ravel(),z.ravel()],1)-s.q[i];dn=(v*s.n[i]).sum(1);l=s.l[i];k=np.clip(np.searchsorted(s.e,l,'right')-1,0,len(s.w)-1);sh=x.shape
        return d.reshape(sh).astype(np.float32),dn.reshape(sh).astype(np.float32),l.reshape(sh).astype(np.float32),k.reshape(sh)
UP=Arch(26.5,41,18,[8.6,6.6,7.6,7,6.6,10,9.4],[10,8.8,10,8.2,7.6,7,6.6],[3.4,3.1,3.8,4.4,4.5,5.2,5.2],[.9,.8,1.3,3.2,3.4,4.3,4.3])
LW=Arch(24.5,38.5,17.5,[5.4,6,7,7,7.1,11,10.4],[8.8,9,10.4,8.6,8,7.2,7],[2.9,3,3.7,3.8,4.1,5,5],[.7,.8,1.2,2.8,3.2,4.2,4.2])
YU=lambda z:18.6+.02*np.maximum(0,50-z)
YL=lambda z:-26.2+.30*np.maximum(0,57-z)
def teeth(p,A,edge,sg,n):                   # sg=-1: Krone zeigt nach unten (oben), +1: nach oben (unten)
    x,y,z=p[...,0],p[...,1],p[...,2];d,dn,l,k=A(x,z);w=A.w[k]/2;m=(A.e[k]+A.e[k+1])/2;ds=np.abs(l-m);H=A.h[k];mol=k>=3
    h=np.clip((y-edge)*-sg/H,-.3,1.6);u=1-h                                    # 0 Hals … 1 Schneide
    cz=np.where(k==2,-1.6+np.minimum(ds*.75,2.4),np.where(mol,.75*np.cos(ds/w*2.6)*1+.65*np.abs(dn)/A.th[k]*-1.4+.5,.10*ds))
    a=w*(.985-.13*np.clip(1-u*1.7,0,1)**1.5-.0*u);b=A.th[k]*(1-u)+A.te[k]*u;b=b+.7*np.sin(np.clip(u,0,1)*np.pi)*np.where(mol,1.4,.9);r=np.minimum(np.where(mol,2.4,1.5),b*.95);off=np.where(mol,0,.9*(1-u)*0-.8*(1-u))
    qx,qy=ds-a+r,np.abs(dn-off)-b+r;e=np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r
    top=(y-edge)*sg+cz;return smax(e,top,1.1).astype(np.float32),d,dn,l,k,h
def tonsil0(p,k=1.):
    n=(snoise(p,3.4,55)-.5)*1.5;f1,f2,_=cells(p+(np.stack([noise(p,2,k) for k in(5,6,7)],-1)-.5)*1.5,4.8,56);cr=np.exp(-((f2-f1)/.5)**2)*1.0*step(.42,.62,snoise(p,3,57));q=np.stack([(np.abs(p[...,0])-17.1)/7.6,(p[...,1]+3.4)/11.0,(p[...,2]-1.6)/6.0],-1);return ((np.linalg.norm(q,axis=-1)-1)*6.2+n*.6+cr).astype(np.float32)
def fossa(p,g=0.): q=np.stack([(np.abs(p[...,0])-19.4)/(6.8+g),(p[...,1]+3.2)/(12.4+g),(p[...,2]-1.8)/(5.9+g)],-1);return ((np.linalg.norm(q,axis=-1)-1)*6.0).astype(np.float32)
def fields(p):
    x,y,z=p[...,0],p[...,1],p[...,2];ax=np.abs(x);o={};n1=snoise(p,7,2)-.5;n2=snoise(p,2.6,3)-.5;c=MOUTH(x,y);o['c']=c;zl=67.5+3*step(-14,6,y)-30*(1-np.exp(-x*x/1100));o['zl']=zl=zl.astype(np.float32)
    # Mundhöhle
    ck=I(z,[-2,8,25,45,58,68],[20,27,33.5,31.5,27.5,21]);oral=np.maximum(smax(ax-ck-n1,np.maximum(y-36,-46-y),5),np.maximum(z-zl+5.5,-z+2))
    slit=smax(c-.3*np.maximum(0,z-zl+4)**1.5*.12,np.maximum(-z+45,z-90),1);oral=smin(oral,slit,2.2)
    # Gaumen: harter Gaumen mit Querfalten, weicher Gaumen nach hinten unten
    cl=I(z,[2,5,9,14,20,28,40,50,56,60],[9,12.5,18,23,26.5,28.6,30.0,28.4,25.8,24])-.010*x*x*step(4,16,z)+.45*np.cos((z-.09*x*x)*1.55)*step(38,42,z)*step(56,51,z)*step(1,4,ax)*step(17,12,ax)-.35*np.exp(-(x/1.1)**2)*step(18,24,z)
    oral=smax(oral,np.minimum(y-cl-n2*.35,62-z),1.5)
    # Zahnfleischkämme
    tu,du,dnu,lu,ku,hu=teeth(p,UP,YU(z),-1,n2);tl,dl,dnl,ll,kl,hl=teeth(p,LW,YL(z),1,n2);o['tu'],o['tl']=tu,tl
    def ridge(A,d,dn,l,k,h,wd):
        w=A.w[k]/2;ds=np.abs(l-(A.e[k]+A.e[k+1])/2)/w;pap=.80+.0*ds-.20*ds**2;lev=(pap-h)*A.h[k];return smax(lev,np.hypot(np.maximum(d-1,0),0)-wd-1.1*np.clip(-lev/7,0,1.6),2.0)+n2*.25+.35*np.cos(ds*np.pi)*-step(0,6,-lev)*.6
    gu=smax(ridge(UP,du,dnu,lu,ku,hu,3.6),1.5-z+10,2);gl=smax(ridge(LW,dl,dnl,ll,kl,hl,3.4),1.5-z+9,2);o['gum']=np.minimum(gu,gl)
    # Zunge
    hw=I(z,[-6,6,18,30,42,50],[17,22,23,21,16.5,9]);yt=I(z,[-9,-5,0,6,14,26,38,46,50.5,53],[-46,-32,-22,-16.4,-14.2,-15.2,-19.0,-23.5,-28,-36])-4.6*(ax/hw)**2.6-1.5*np.exp(-(x/2.6)**2)*step(-2,8,z)*step(50,38,z)+n1*1.2
    f1,f2,_=cells(p*np.array([1,.6,1]),1.15,58);pp=np.clip((f2-f1),0,.8);tg=smax((y-yt)*.85,ax-hw-1.5,3)-.10*pp;o['tg']=tg;o['pp']=pp
    oral=smax(oral,-tg,.8);oral=smax(oral,-(np.maximum(y+33-.10*np.maximum(0,40-z),ax-24)),2);oral=smax(oral,-np.minimum(gu,gl),.6)
    # Rachen, Gaumenbögen, Mandelnische, Zäpfchen
    zc=7.2+.010*x*x+.42*np.maximum(0,y-9);zp=-2.6+.006*x*x;f1,f2,_=cells(p,3.6,60);gran=np.maximum(0,snoise(p,9,61)-.42)*6*np.exp(-(f1/1.5)**2)
    ph=smax(np.maximum(np.maximum(ax-18.5,y-24),-54-y),np.maximum(-12.5+gran*.7+.012*x*x+n1*1.2-z,z-zc+1.5),3);ph=smax(ph,-smax(A2(x,y)*-1,np.abs(z-zp)-1.9,2.2),1.0)
    fo=fossa(p)+n2*.5;o['fo']=fo;air=np.minimum(ph,fo);air=smin(air,smax(A1(x,y)+n2*.5,np.abs(z-zc)-5,1.0),.7)
    pl=-smax(-A1(x,y)-.0,np.abs(z-zc)-2.2,2.4);o['a1']=A1(x,y);rim=np.exp(-((o['a1']-2.6)/2.4)**2)*2.2*step(9.5,5,y)-1.6*np.exp(-((o['a1']-7.5)/3.)**2)*step(10,4,y);oral2=np.maximum(oral,zc+1.9+rim-z);air=smin(air,oral2,1.4);air=smax(air,-tg,.8)
    t=np.clip((11-y)/12.5,0,1);uv=np.hypot(x-.25*t,(z-zc+.8+1.2*t))-(3.0-1.1*t+1.1*np.exp(-((t-.82)/.2)**2));uv=smax(uv,-1.8-y,2.2);uv=smax(uv,y-10.5,3);o['uv']=uv;air=smax(air,-uv,2.6)
    air=smax(air,-np.minimum(tu,tl),.05);o['air']=air;return o
def face(p,o):
    c,zl,z,y=o['c'],o['zl'],p[...,2],p[...,1];up=step(-12,2,y);R=5.4*up+6.4*(1-up);t=np.hypot((c-R+.4)*(.92),z-zl+R*.8)-R
    f=z-(zl-3.2-.035*np.maximum(0,c-9)**1.35)+2.2*np.exp(-((c-12.5)/2.6)**2)*(1-.5*up)+(1.6*np.exp(-(p[...,0]/2.2)**2)*step(9,13,c)-0)*up*-1*-1
    return smin(t,f,2.2)
def solid(p):
    o=fields(p);d=smax(face(p,o),np.maximum(-18.5-p[...,2],np.hypot(p[...,0]/1.02,p[...,1]+4)-51),2);return smax(d,-o['air'],.3)
def musc(p,k=41,s=1.):
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2];q=np.stack([(z+.25*y+.6*np.sin(y*.3))*2.2*s,(y-.25*z)*.25*s,x*1.2],-1);m=lerp(C['musc2'],C['musc'],noise(q,1,k)*1.4);return lerp(m,C['fat2'],step(.74,.9,snoise(q*np.array([.6,.8,.5]),2,k+2))*.7)
def colour(p):
    x,y,z=p[...,0],p[...,1],p[...,2];o=fields(p);c=lerp(mucosa(p),srgb('#dc9488'),.55);n=snoise(p,1.1,31);n5=snoise(p,6,65);c=lerp(c,srgb('#e6a598'),step(.35,.75,n5)*.45);v=np.abs(snoise(p,2.8,79)-.5);c=lerp(srgb('#b04a46'),c,step(0,.016,v)*.35+.65)
    hp=step(20,28,z)*step(17,22,y);c=lerp(c,lerp(srgb('#e2a99a'),srgb('#efc6b8'),n),hp*.7)
    tg=step(.5,.0,o['tg']);tc=lerp(srgb('#c4656a'),srgb('#e0989a'),n*.6+.4*n5);tc=lerp(tc,srgb('#eccfc8'),step(.25,.7,o['pp'])*(.25+.55*step(-2,10,z)*step(50,34,z)*snoise(p,5,67)));tc=lerp(tc,srgb('#a9474e'),np.exp(-(x/1.3)**2)*.35);c=lerp(c,tc,tg)
    g=step(.35,.0,o['gum']);gc=lerp(srgb('#cf6f72'),srgb('#e79c98'),n*.6+.4*snoise(p,3,68));c=lerp(c,gc,g)
    for t,yy,sg,A in((o['tu'],YU(z),-1,UP),(o['tl'],YL(z),1,LW)):
        h=(y-yy)*-sg;ec=lerp(srgb('#f1ead6'),srgb('#fbf8ee'),step(8,2,h));ec=lerp(ec,srgb('#e4d3ac'),step(4.5,8.5,h)*.75);ec=ec*(.95+.08*n)[...,None];_,_,l,k=A(x,z);gap=np.minimum(np.abs(l-A.e[k]),np.abs(l-A.e[k+1]));gap=np.where(l<.6,l,gap);ec=lerp(srgb('#8a5c48'),ec,step(.05,.55,gap));c=lerp(c,ec,step(.10,.0,t)*step(-.05,.12,o['gum']))
    # Lippen und Haut
    out=np.maximum(step(-5.5,-3.5,z-o['zl'])*step(-3.2,-1.2,o['c']),step(1,3,o['c'])*(z>45-.0*y));cc=o['c'];up=step(-12,2,y);lw=8.6*(1-up)+7.2*up-3.4*(np.abs(x)/27)**3-1.8*np.exp(-(x/2.6)**2)*up;fis=np.abs(snoise(np.stack([np.arctan2(y+4,x)*26,cc*.22,z*.1],-1),1.1,90)-.5)
    lp=lerp(srgb('#a94e52'),srgb('#cf8078'),n*.5+.5*snoise(p,4,91));lp=lerp(srgb('#8c3a40'),lp,step(0,.10,fis)*.35+.65);sk=lerp(srgb('#c98d74'),srgb('#e4b196'),n*.35+.65*snoise(p,8,92));pore=noise(p,.55,93);sk=sk*(.93+.10*pore)[...,None];s=lerp(lp,sk,step(-.6,.6,cc-lw+(n-.5)*.8));c=lerp(c,s,out)
    dk=step(9,25,cc+3*(n5-.5));c=lerp(c,np.array([.004,.0025,.0025],np.float32),np.where(z>20,dk,0));return np.clip(c,0,1).astype(np.float32)
def ill(p):
    c=colour(p);x,y,z=np.abs(p[...,0]),p[...,1],p[...,2];k=step(24,9,z)*step(24,12,y)*step(-32,-18,y)*(.75+.5*snoise(p,3,95));tg=step(.5,.0,fields(p)['tg'])*step(6,14,z);k=np.clip(k,0,1)*(1-.8*tg);return lerp(c,c*np.array([1.0,.46,.42],np.float32)+np.array([.05,0,0],np.float32),k*.9)
def tcol(p):
    f1,f2,_=cells(p+(np.stack([noise(p,2,k) for k in(5,6,7)],-1)-.5)*1.5,4.8,56);n=snoise(p,1.2,57);c=lerp(srgb('#cb6f64'),srgb('#e29a8c'),n);c=lerp(srgb('#8e3a36'),c,np.maximum(step(.0,.6,f2-f1),step(.62,.42,snoise(p,3,57))));v=np.abs(snoise(p,2.4,73)-.5);c=lerp(srgb('#a83232'),c,step(0,.02,v)*.6+.4);cap=step(20.5,22,np.abs(p[...,0])+(n-.5)*2);return lerp(c,lerp(srgb('#d9b3a4'),srgb('#a83c38'),snoise(p,2,58)),cap)
def till(p): c=tcol(p);w=step(.6,.72,snoise(p,2.3,59))*step(21,19,np.abs(p[...,0]));return lerp(c*np.array([1.0,.55,.50],np.float32),srgb('#efe2b4'),w*.9)
def bed(p): o=fields(p);n=(snoise(p,2.4,99)-.5)*3;return np.maximum(np.maximum(np.abs(o['air'])-.4,fossa(p)-.5+n*.25),16.6+n-np.abs(p[...,0])).astype(np.float32)
def bcol(p):
    m=musc(p);n=snoise(p,2.2,96);w=step(.62,.8,snoise(p,4,97));c=lerp(m*np.array([1.05,.72,.66],np.float32),srgb('#7c0f12'),step(.55,.8,n)*.6);return lerp(c,srgb('#e3c0a8'),w*.35)
def bfib(p): n=snoise(p,1.6,98);return lerp(srgb('#d8c69c'),srgb('#f4ecd6'),n)
S=lambda f,s:(lambda p:np.maximum(f(p),-s*p[...,0]))
PARTS=dict(TONL=(S(tonsil0,1),(8.5,-17,-7),(26,10,9),.15,12000),TONR=(S(tonsil0,-1),(-26,-17,-7),(-8.5,10,9),.15,12000),BEDL=(S(bed,1),(13,-18,-7),(28,12,12),.16,5000),BEDR=(S(bed,-1),(-28,-18,-7),(-13,12,12),.16,5000))
PCOL=dict(TONL=tcol,TONR=tcol,BEDL=bcol,BEDR=bcol);PCOLV={'ill':dict(TONL=till,TONR=till,BEDL=bfib,BEDR=bfib)};VARIANTS={'':colour,'ill':ill};NOSHADOW=('TONL','TONR','BEDL','BEDR');GAMMA=.72;SIZE=dict(B=3072)
front=lambda c,n:np.zeros(len(c),bool)
def attrs(v): return {}
def lights(area,s):
    import bpy;from mathutils import Vector
    for loc,tg,e,sp in(((4,14,330),(0,-2,10),8.5e5,.34),((-26,34,240),(0,-4,30),1.2e5,.5)):
        l=bpy.data.lights.new('p','SPOT');l.energy=e;l.shadow_soft_size=7.;l.spot_size=sp;l.spot_blend=.9;l.color=(1,.97,.93);o=bpy.data.objects.new('p',l);o.location=loc;o.rotation_euler=(Vector(tg)-Vector(loc)).to_track_quat('-Z','Y').to_euler();bpy.context.scene.collection.objects.link(o)
    s.world.node_tree.nodes['Background'].inputs[1].default_value=.18;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.95,.82,.78,1)
