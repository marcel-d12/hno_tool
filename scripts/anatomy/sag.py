# Längsschnitt durch Nase, Mund, Rachen und Kehlkopf (mm). X = nach vorn, Y = oben (0 = 1,5 m im Kopfmodell), Z = zum Betrachter (rechts des Patienten); Schnittebene Z=0
from nose import noise,snoise,cells,smin,smax,step,srgb,lerp,C,mucosa
from shapes import *
LO=np.array([-29.,-60.,-31.]);HI=np.array([112.,130.,1.4])
P=lambda *a:Poly(a,g=.2,pad=24)
SKIN=P((-60,170),(60,170),(84,142),(87,122),(85.5,109),(92,99),(101,86),(107,76),(107.5,69.5),(101,62.5),(94,58.5),(91,55),(93.2,47),(93,41.5),(87.5,38.4),(91.4,34),(90,28.5),(83.5,22.5),(86,11),(81,0),(66,-6.5),(44,-7),(33,-10),(27.5,-18),(23,-29),(19,-40),(17.5,-60),(16,-90),(-60,-90))
NAS=P((99,64),(92,63.2),(70,62.4),(45,62.6),(26,63.5),(22,72),(24,84),(31.5,95),(41,106),(58,110.5),(72,106),(84,95),(94,83),(101.5,73))
NPH=P((27,63.5),(27,83),(20,87.5),(9,85.5),(1,78),(-2,64),(-3,50),(5,54),(14,58.5),(21,62))
OPH=P((14,55),(4,56),(-2.8,52),(-4,30),(-5,10),(-5.5,-3),(-1,-6),(5,-3),(11.5,2),(14.2,8),(13,20),(16.5,33),(23,43))
ORL=P((23,43),(17,37),(14,48),(22,53.2),(30,54.0),(46,53.2),(60,51.5),(69,46),(73,40),(74,34.5),(70.5,31.5),(68,36),(60,44.6),(46,49.8),(33,48.4))
VEST=P((85.5,55),(83.6,54),(83.6,44),(83.8,38),(78.6,29),(76.0,22),(77.2,20.8),(80.5,29),(84.8,36.5),(86.0,38.4),(85.2,42),(84.8,48))
LAR=P((9.8,5),(3,3),(0,-3),(1.6,-9),(1.2,-17),(.2,-22),(-2.6,-34),(-5.2,-44),(-6,-70),(10,-70),(10.4,-44),(11,-32),(14,-22),(15,-17),(14.2,-11),(12.6,-5),(11.2,3))
EPI=Line([(15.6,-12,1.3),(14.2,-5,1.5),(12,3,1.45),(9.6,10,1.25),(9.4,15.5,.9)])
VEL=Line([(28,58,2.7),(20,57.2,3.0),(11,53.0,3.0),(5.6,46.5,2.4),(4.2,41.5,1.8)])
TNG=P((69.5,33.8),(65,41),(56,46.5),(44,49.0),(31,46.8),(21,39),(16,29),(14.6,18),(15,9),(19,4),(26,9.5),(40,7.5),(56,8.5),(62,17),(63,27))
FS=P((83,122),(82.5,133),(77,141),(74,130),(76.5,119),(80,114.5));SPH=P((25.5,98),(24.5,105.5),(16,107.5),(8,102.5),(7.5,96),(14,92.3),(22.5,93))
BONE={'pal':P((26.5,57.5),(45,55.8),(66,54.6),(72,50),(74.5,43),(81.5,44),(82.6,53),(80,62.5),(66,62),(45,62),(27,62.6)),
 'mand':P((61.5,29.5),(60,18),(60,8),(65,2.4),(74,2.6),(79.5,8),(78.5,17),(74.5,23),(73.5,30),(67,31)),
 'fro':P((86,112),(84.6,121),(85.5,133),(80,150),(60,150),(70,128),(68,113.5),(75,107),(80,105.5)),'nb':P((86.8,108),(91.8,97.5),(90.4,96.6),(83.5,104),(80,108)),
 'sph':P((40,111),(30,111.5),(20,113.8),(16,109.5),(10,113.5),(4,110),(-6,95),(-14,78),(-18.5,66),(-14.5,63),(-8.5,70),(-1,83),(8,88.5),(20,88.5),(31,91),(33,101)),
 'crib':P((74,111.5),(58,112.8),(38,111.5),(38,109.4),(58,110.8),(74,108.5)),
 'at':P((-10.5,54),(-10.2,46),(-13.5,42),(-16,46),(-16,54),(-13,57)),
 'ax':P((-17.5,55),(-16,48),(-17,38),(-13,30),(-13,22.5),(-31,21),(-33,40),(-28,55),(-22,58))}
for i,(a,b) in enumerate([(20,8.5),(5.5,-5.5),(-8.5,-19.5),(-22.5,-33),(-36,-46.5),(-49.5,-62)]): BONE[f'c{i}']=P((-12.2,a),(-13.4,(a+b)/2),(-11.8,b),(-26,b-1),(-40,b),(-40,a+1),(-26,a-.5))
HYO=P((23.4,10.5),(27.4,9.5),(28.6,5),(26.6,1.6),(23.6,3.5));THY=P((17.4,-10),(21.6,-11),(22.4,-16),(20,-25.5),(17.2,-26),(17.6,-18))
CRA=P((12.8,-29),(15.4,-30),(14.8,-36),(12.2,-36));CRL=P((-2.6,-16),(-1.6,-22),(-4.0,-34.5),(-7.6,-35.5),(-7.8,-25),(-6,-16.5));ARY=P((.2,-8.5),(1.2,-13),(-.6,-16),(-3.6,-15.6),(-3.4,-10))
UI=Poly([(80.8,33.4),(82.2,41),(81.6,48),(77.5,58),(75.8,57),(77,47.5),(77.6,41.5)],g=.1);LI=Poly([(75.6,39.6),(76.6,34.5),(75.8,27),(69.5,12),(68,12.5),(71.5,28),(74.8,33)],g=.1)
UIP=Line([(79.8,40.5,.15),(78.9,48,.6),(76.9,56.5,.2)]);LIP_=Line([(74.8,34.8,.15),(74,27,.55),(69.2,13.5,.2)])
ST=lambda x,y,q:np.interp(y,*q).astype(np.float32)
def bar(p,pts,ry,rz,dep):                    # Muschel: längs verlaufender Wulst an der Seitenwand
    L=Line([(a,b,1.) for a,b in pts]);d,_,u=L(p[...,0],p[...,1]);return ((np.hypot(d/ry,(p[...,2]+dep)/rz)-1)*min(ry,rz)).astype(np.float32)
def tonsil(p,k=1.):
    n=(snoise(p,3.4,55)-.5)*1.6;f1,f2,_=cells(p,4.2,56);cr=np.exp(-((f2-f1)/.55)**2)*1.0
    q=np.stack([(p[...,0]-9.8)/(6.2*k),(p[...,1]-33)/(10.5*k),(p[...,2]+14.6)/(5.4*k)],-1);return ((np.linalg.norm(q,axis=-1)-1)*5.6*k+n*.6+cr).astype(np.float32)
def fields(p):
    o={};x,y,z=p[...,0],p[...,1],p[...,2];D=-z;n1=snoise(p,7,2)-.5;n2=snoise(p,2.8,3)-.5;xw=x+n1*1.0;yw=y+(snoise(p,8,6)-.5)*1.0
    dd,uu,ww=VEL(xw,y);vel=dd-uu;ed,er,eu=EPI(xw,y)
    # Nase
    w=ST(x,y,([60,66,80,95,105,111],[13.5,15,14.5,11,6,3]))-np.maximum(0,x-78)*.32-.02*np.maximum(0,34-x)**1.5
    nas=smax(NAS(xw,yw),D-w,3.5);it=bar(p,[(80,70),(66,71.5),(48,70.5),(30,68.5)],5.4,7.6,13.2)+n2*.6;mt=bar(p,[(68,92),(58,87.5),(44,84.5),(30,82)],5.0,7.0,11.6)+n2*.5;su=bar(p,[(50,99),(42,97),(32,94)],3.4,5.,9.2)+n2*.4
    tb=np.minimum(np.minimum(it,mt),su);tb=smax(tb,-(D-3.2),.8);o['turb']=tb;nas=smax(nas,-tb,.8)
    # Nasenrachen mit Tubenwulst und Rachendach
    nph=smax(NPH(xw,yw),D-13.5-n1*2,4);tor=np.linalg.norm(np.stack([(x-9.5)/5.5,(y-74)/6.5,(D-14)/4.6],-1),axis=-1)-1;tub=np.hypot(x-13.5,(y-71.5)*.6)-1.7;nph=smax(nph,-np.minimum(tor*4.6,9),1.);nph=smin(nph,np.maximum(tub,np.abs(D-14)-4),.6)
    ade=np.linalg.norm(np.stack([(x-5)/9,(y-86)/4.4,D/8.5],-1),axis=-1)-1;nph=smax(nph,-(ade*4.4+n2*1.2+np.abs(np.sin(D*.9+x*.2))*.5),.8)
    # Mund und Mundrachen, Gaumenbögen, Mandelbett
    oph=smax(OPH(xw,yw),D-14.5-n1*2-.12*np.clip(y-20,-20,30),4);orl=smax(ORL(xw,yw),D-22,5)
    a1=Line([(24,53,2.4),(19.5,45,2.2),(17.8,34,2.1),(18.5,23,2.4)]);a2=Line([(6,48,2.4),(2.4,38,2.3),(1.2,28,2.0),(1.2,17,1.6)])
    d,r,_=a1(x,y);g1=np.hypot(d,np.maximum(0,14.2-D)*.9)-r;d,r,_=a2(x,y);g2=np.hypot(d,np.maximum(0,12.4-D)*.9)-r
    bed=np.linalg.norm(np.stack([(x-9.8)/7,(y-33)/11,(D-15)/5.2],-1),axis=-1)-1;air=smin(oph,orl,1.5);air=smin(air,bed*5.2,.8);air=smax(air,-np.minimum(g1,g2),1.1)
    f1,f2,_=cells(p,2.6,58);ling=np.linalg.norm(np.stack([(x-17)/4.5,(y-19)/11,(D-0)/13],-1),axis=-1)-1;air=smax(air,-(ling*4.5+.5-.8*np.exp(-((f2-f1)/.5)**2)*-1),.7)     # Zungenmandel
    air=smin(air,nph,1.2);air=smax(air,-(vel+np.maximum(0,D-30)),.5)
    o['uv']=np.maximum(np.hypot(x-4.0-.0*y,D)-2.6,np.abs(y-42.2)-4.2)
    # Kehldeckel, Kehlkopfeingang, Taschenfalte, Tasche, Stimmlippe, Luftröhre
    wl=ST(x,y,([-60,-40,-30,-23,-18.6,-17.2,-16.4,-14.6,-13.2,-12,-9,-2,6],[8.4,8.4,8.0,5.6,1.1,1.0,3.2,6.2,5.0,3.0,3.4,7,9.5]));wl=wl+np.where((y>-21)&(y<-11),np.maximum(0,1.5-(x))*.5,0)
    lar=smax(LAR(xw,yw),(D-wl-n2*.4)*.8,.9)
    tr=np.where(y<-38,.55*np.cos((y+38)*2*np.pi/5.2),0);lar=lar+tr*step(-37,-41,y)
    air=smin(air,lar,1.0);epi=np.maximum(ed-er,D-8.5+.02*(y-6)**2);air=smax(air,-epi,.6);air=np.minimum(air,smax(np.abs(x+7.4+.02*np.minimum(y+4,0)*-1)-.35,np.maximum(y+1,D-11),.4))
    air=np.minimum(air,nas);ves=smax(VEST(x,y),D-24,1);air=np.minimum(air,ves);nst=np.maximum(np.hypot(x-97.5-(y-60)*.1,(D-6.5)*.9)-4.3,np.abs(y-62)-6);air=smin(air,nst,1)
    fs=smax(FS(xw,yw),D-15,3);sp=smax(SPH(xw,yw),D-11,3);o['sinus']=np.minimum(fs,sp);o['nas']=nas;o['main']=air;o['air']=np.minimum(air,o['sinus'])
    b=np.full(x.shape,99.,np.float32)
    for k,q in BONE.items():
        e=q(x,y)
        if k in('pal','mand'): e=np.maximum(e,D-(29 if k=='pal' else 29))
        if k=='nb': e=np.maximum(e,D-7)
        b=np.minimum(b,e)
    o['bone']=b+n2*.5;c=np.minimum.reduce([THY(x,y),CRA(x,y),CRL(x,y),ARY(x,y),ed-er+.7]);sepc=np.maximum(np.abs(x-103)-9,99)
    ring=np.maximum.reduce([np.abs(((y+38)%5.2)-2.6)-1.55,o['main']-2.0,.75-o['main'],y+38.5,2-x]);o['cart']=np.minimum(c,ring);o['hyo']=HYO(x,y)
    o['ui'],o['li']=np.maximum(UI(x,y),D-4),np.maximum(LI(x,y),D-2.8);o['tng']=TNG(x,y);o['vel']=vel;o['epi']=ed-er;o['skin']=SKIN(x+n1*.3,y);return o
def outline(p):
    x,y,z=p[...,0],p[...,1],p[...,2];w=(snoise(p,18,20)-.5)*3;return smax(smax(-24.5-w-x,np.maximum(y-126-w,-55.5-w-y),9),-(z+29),5)
def solid(p):
    o=fields(p);f1,f2,_=cells(p,2.,8);h=np.minimum(o['bone'],o['cart']);soft=(h>.3)&(o['tng']>.3)&(o['vel']>.5);rel=np.where(soft,.16*(f2-f1),.05*(snoise(p,1.2,3)-.5))
    sk=np.maximum(o['skin'],-p[...,2]-24+.35*np.maximum(0,p[...,0]-86)**1.3)
    d=smax(smax(sk,outline(p),1.),(p[...,2]-rel).astype(np.float32),.25)
    f1,f2,_=cells(p+(np.stack([noise(p,3,k) for k in(5,6,7)],-1)-.5)*1.2,1.35,5);sp=.19-(f2-f1)*.6+.35*(snoise(p,4,15)-.45);g=np.maximum.reduce([o['bone']+1.0,.9-np.minimum(o['ui'],o['li']),1.2-np.abs(o['air'])]);d=smax(d,-smax(sp,g,.25),.12)
    return smax(d,-o['air'],.2)
def colour(p,ill=False):
    x,y,z=p[...,0],p[...,1],p[...,2];o=fields(p);n1=snoise(p,1.1,31);n2=snoise(p,5,33);n3=noise(p,.28,35)
    wp=p+(np.stack([noise(p,1.3,k) for k in(81,82,83)],-1)-.5)*.9;f1,f2,idf=cells(wp,2.,8);e=f2-f1;tone=((np.sin(idf*12.99)*43758.5)%1).astype(np.float32)
    fat=lerp(C['fat'],C['fat2'],tone*.45+n1*.7);fat=fat*(.9+.14*step(0,.8,e))[...,None];fat=lerp(C['sept'],fat,step(0,.22,e)*.75+.25)
    def muscle(ux,uy,k=41):                  # Fasern entlang (ux,uy)
        a=-uy*x+ux*y;l=ux*x+uy*y;q=np.stack([a*2.3,l*.22,z*2.3],-1);m=lerp(C['musc2'],C['musc'],noise(q,1,k)*1.3+n2*.3);return lerp(m,C['fat2'],step(.8,.94,snoise(q*np.array([.5,.7,.5]),2,k+2)))
    c=fat;y0=y
    # Vorderhals, Mundboden, Lippen, Rachenhinterwand
    c=lerp(c,muscle(.98,.2),step(.4,-.4,smax(np.abs(y-1.5-.02*(x-45))-4.2,np.abs(x-46)-17,3)))
    c=lerp(c,muscle(.2,1),step(.4,-.4,smax(np.abs(x-(-8.8-.02*(y-10)))-1.5,y-66,1)))
    lip=np.minimum(np.hypot((x-87.7)/2.6,(y-46.5)/6)-1,np.hypot((x-85.8)/2.8,(y-30.5)/5.5)-1);c=lerp(c,muscle(.3,1),step(.12,-.12,lip+(n1-.5)*.2))
    # Zunge: Fächer des Kinn-Zungen-Muskels, darüber Längsfasern
    r=np.hypot(x-60,y-13)+1e-3;fan=np.arctan2(y-13,x-60);q=np.stack([fan*26,r*.16,z*2.],-1);tm=lerp(C['musc2'],C['musc'],noise(q,1,45)*1.25+n2*.3);tm=lerp(tm,C['fat2'],step(.74,.92,snoise(q*np.array([.6,.6,.5]),2,46))*.8)
    lon=lerp(C['musc2'],C['musc'],noise(np.stack([o['tng']*2.6,x*.2+y*.2,z*2],-1),1,47)*1.3);tm=lerp(tm,lon,step(-3.8,-2.6,o['tng']));c=lerp(c,tm,step(.25,-.25,o['tng']))
    # Gehirn, Hirnhaut
    g=np.abs(snoise(p*np.array([1,1,.3]),9,51)-.5)*2;br=lerp(C['brain2'],C['brain'],step(0,.1,g)*.8+.2+n1*.15);br=lerp(br,srgb('#efdcd0'),step(.35,.6,g)*.55);br=lerp(C['dura'],br,step(.7,1.1,np.abs(o['bone'])));top=(o['bone']>0)&(((y>108)&(x<75)&(x>32))|((y>100)&(x<33))|((y>64)&(x<2)));c=np.where(top[...,None],br,c)
    pit=np.hypot((x-13)/4.6,(y-114.2)/3)-1;c=lerp(c,srgb('#c98a7a'),step(.1,-.1,pit))
    cord=(x<-17)&(y<66)&(o['bone']>0)
    ad=np.linalg.norm(np.stack([(x-5)/11,(y-87)/6.5,-z/10],-1),axis=-1)-1;c=np.where(((ad<0)&(o['bone']>.1)&(o['main']>.6))[...,None],lerp(srgb('#c9756a'),srgb('#dc9a8e'),n1),c)
    # Bandscheiben zwischen den Wirbeln
    disc=(x<-12)&(y<22.5)&(o['bone']>0);c=np.where(disc[...,None],lerp(srgb('#cfc6b4'),srgb('#e9e4d6'),noise(np.stack([x*2,y*2.6,z],-1),1,61)),c)
    # Haut
    sk=-o['skin'];der=lerp(srgb('#e6b3a0'),C['fat2'],step(1.3,2.1,sk+(n1-.5)*.8));c=lerp(der,c,step(1.6,2.3,sk+(n1-.5)*.8));out=(sk<.6)|(p[...,2]<-22);sc=lerp(srgb('#d9a084'),srgb('#e8b89c'),n1*.7);lipz=np.hypot((x-90.5)/4.5,(y-38.6)/7.8)-1;sc=lerp(sc,srgb('#c4706a'),step(.1,-.1,lipz));c=np.where((sk<.5)[...,None],sc,c)
    # Knochen und Knorpel
    b=lerp(C['bone'],C['bone2'],n1*.9+.1);b=lerp(b,C['marrow'],step(.5,.75,snoise(p,2.2,61))*.35*step(.8,2.2,-o['bone']));b=lerp(b,b*.82,step(.62,.75,n3)*.5);c=lerp(c,b,step(.12,-.12,np.minimum(o['bone'],o['hyo'])))
    ct=lerp(srgb('#c4d4d6'),srgb('#e6eeec'),n1);c=lerp(c,ct,step(.12,-.12,o['cart']))
    # Schleimhaut, Gaumensegel mit Drüsen und Muskel
    v=o['vel'];vm=lerp(muscle(1,.3),C['fat2'],step(.5,.62,n1)*.5);c=lerp(c,vm,step(.1,-.1,v)*(1-step(-1,1,-o['bone'])))
    mm=lerp(mucosa(p),srgb('#e09a90'),.25);th=np.where(o['nas']<1.4,.8,.75);c=lerp(c,mm,step(.08,-.08,o['main']-th-(n1-.5)*.3));c=lerp(c,mm,step(.07,-.07,o['sinus']-.5))
    tur=lerp(C['cav'],C['cav2'],step(.48,.62,snoise(p,1.,77))*.8);dors=(o['tng']<1.6)&(o['main']<1.0)&(y>10);tp=lerp(srgb('#d98d88'),srgb('#efc0b8'),step(.45,.7,noise(p,.9,78)));c=np.where((dors&(o['main']<.75)&(x<72))[...,None],tp,c)
    vf=(np.abs(y+17.9)<1.5)&(o['main']<.8)&(p[...,2]>-3.5)&(x>.5)&(x<15.5);c=np.where(vf[...,None],lerp(c,srgb('#f3e9e0'),.8),c)
    # Zähne
    for t,pu,nk in((o['ui'],UIP,lambda:44.5-y),(o['li'],LIP_,lambda:y-30.2)):
        d,r,_=pu(x,y);tc=lerp(C['dent'],C['dent']*1.08,n1);en=nk();tc=lerp(C['enam'],tc,step(-.08,.08,-t-1.1*step(-.5,1.2,en)));tc=lerp(tc,C['pulp'],step(.08,-.08,d-r));c=lerp(c,lerp(C['pulp'],C['muc'],.5),step(.3,.18,t)*(en<0));c=lerp(c,tc,step(.06,-.06,t))
    return np.clip(c,0,1).astype(np.float32)
# ---- Teile: Scheidewand (mit Schleimhaut, Gerüst, herausnehmbares Stück), Mandel ------------------------------------
CRK=P((86,86),(94,80),(96,71),(90,66),(74,66.5),(62,70),(64,79),(74,84))
def sepbase(p): x,y,z=p[...,0],p[...,1],p[...,2];return np.minimum(NAS(x,y)-.6,np.maximum(np.hypot(x-98.5,y-68)-7,-y+61))
def sm(p): return smax(sepbase(p),np.abs(p[...,2]+.9)-1.25,.5)
def sf(p): return smax(smax(sepbase(p),-(CRK(p[...,0],p[...,1])),.2),np.abs(p[...,2]+.9)-.75,.3)
def sp_(p): return smax(CRK(p[...,0],p[...,1])+.25,np.abs(p[...,2]+.9)-.75,.3)
def smc(p): return lerp(mucosa(p),srgb('#e3a197'),.3+.3*snoise(p,7,66))
def sfc(p):
    x,y=p[...,0],p[...,1];n1=snoise(p,1.1,31);b=lerp(C['bone'],C['bone2'],n1);b=lerp(b,C['marrow'],step(.55,.8,snoise(p,2.6,61))*.3);w=(snoise(p,6,33)-.5)*4;ca=lerp(srgb('#bfd2d6'),srgb('#e3ecea'),n1*.7+.3*snoise(p,6,34));k=np.minimum(x-57-.35*(y-66)+w,(x-60)*.55+94-y+w);v=np.abs(snoise(p,5,73)-.5);b=lerp(srgb('#c08a6e'),b,step(0,.02,v)*.6+.4);return lerp(b,ca,step(-.4,.4,k))
def tc(p):
    f1,f2,_=cells(p,4.2,56);n=snoise(p,1.2,57);c=lerp(srgb('#cf7468'),srgb('#e09488'),n);c=lerp(srgb('#8d3a36'),c,step(.0,.7,f2-f1));v=np.abs(snoise(p,2.4,73)-.5);return lerp(srgb('#a83232'),c,step(0,.02,v)*.6+.4)
def tic(p): c=tc(p);w=step(.6,.72,snoise(p,2.1,59));return lerp(c*np.array([1.0,.62,.58],np.float32),srgb('#efe2b4'),w*.85)
PARTS=dict(SEPTM=(sm,(20,58,-3),(110,114,1),.3,9000),SEPTF=(sf,(20,58,-3),(110,114,1),.3,9000),SEPTP=(sp_,(58,62,-3),(100,90,1),.2,4000),TONS=(tonsil,(1,20,-22),(19,46,-6),.2,7000))
PCOL=dict(SEPTM=smc,SEPTF=sfc,SEPTP=sfc,TONS=tc);NOSHADOW=('SEPTM','SEPTF','SEPTP')
def front(c,n): return (n[:,2]>.45)&(c[:,2]>-.5)
SIZE=dict(A=4096,B=2048);GAMMA=.8;Q=82
def lights(area,s):
    area((-60,190,190),(40,40,0),4.6e5,90,(1,.955,.89));area((190,70,170),(40,30,0),1.8e5,100,(.9,.94,1));area((40,30,260),(40,35,-10),1.7e5,70,(1,.95,.9))
    s.world.node_tree.nodes['Background'].inputs[1].default_value=.30;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.95,.82,.78,1)
