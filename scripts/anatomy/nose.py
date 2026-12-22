# Nase und Nebenhöhlen: Schnitt von vorn (mm; x = links des Patienten positiv, y = oben ab Nasenboden, z = nach vorn, Schnittebene z=0)
from field import noise,snoise,cells,smin,smax,step
from shapes import *
LO=np.array([-51.,-19.,-36.]);HI=np.array([51.,66.,1.2])
AIR=Poly([(1.9,2.2),(5,.4),(11.5,.7),(15.3,4.5),(16.0,10.5),(15.0,17),(14.6,22),(14,27),(12.6,31),(10,33.1),(7.8,33.4),(6.7,36.5),(5.3,41.5),(4.1,45.2),(2.7,46),(1.9,43.5),(1.9,30),(1.9,16)])
SIN=Poly([(16.0,25),(16.3,29.2),(18.6,30.5),(23,28.4),(30,26.1),(37,25.6),(41,21.5),(38.4,12),(31.5,3.2),(25,.9),(20,2.5),(17.2,8),(16.2,17)])
MT=Line([(6.1,35.5,1.1),(5.9,31,1.35),(5.8,26.5,1.7),(6.5,22.3,2.0),(8.3,19.9,1.95),(9.9,21.6,1.5)])
IT=Line([(16.6,15.8,1.5),(12.6,16.2,1.7),(9.0,14.2,2.3),(7.6,10.4,2.6),(9.3,7.0,2.45),(11.9,7.4,1.8)])
UN=Line([(14.9,19.5,.75),(13.4,23.8,.8),(11.6,27.6,.85),(10.7,30.2,.7)])
def el2(x,y,cx,cy,rx,ry): return ((np.hypot((x-cx)/rx,(y-cy)/ry)-1)*min(rx,ry)).astype(np.float32)
CELLS=[(11.5,36.4,3.0,2.5,-6,9),(12.9,42.0,2.2,2.2,-9,9),(8.9,41.4,1.45,2.6,-7,8),(12.6,47.3,1.9,1.6,-10,7)]
ORB=(32.6,44.,15.2,15.0)
def fields(p,front=False):
    o={};x,y,z=p[...,0],p[...,1],p[...,2];n1=snoise(p,6,2)-.5;n2=snoise(p,2.6,3)-.5;X=np.abs(x)+n1*.8*step(2.5,6,np.abs(x))
    Y=y+(snoise(p,7,6)-.5)*.8
    zf=np.maximum(z,0)
    o['X'],o['Y']=X,Y
    # Nasenhöhle; vorn enger werdend, hinten geschlossen
    Xa=X+ .05*np.maximum(zf-14,0)**1.3*step(4,14,X);Ya=Y*(1+.018*np.maximum(zf-10,0))
    a=AIR(Xa,Ya);a=smax(a,-z-32,3);o['nas']=a
    zs=1+np.where(z<0,(z/40)**2*.9,(z/15)**2);s=smax(SIN(27+(X-27)*zs,15+(Y-15)*zs)/zs,np.abs(z+7)-20.5+.6*n1,7);o['sin']=s+n2*.5
    d,r,u=MT(X-.0,Y+.05*z+.1*zf);h=np.maximum(z-5,0);o['mtc']=d-.38;mt=d-r*(1+n2*.35)+h*h*.035+n2*.2;o['mt']=mt
    d,r,u=IT(X,Y+.02*z);h=np.maximum(z-13,0);o['itc']=d-.42;o['it']=d-r*(1+n2*.4)+h*h*.03+n2*.35
    c=np.full(x.shape,9.,np.float32);sh=c.copy()
    for cx,cy,rx,ry,za,l in CELLS:
        q=np.sqrt(np.maximum(0,(z-za*.4)/l)**2*1.0+(np.minimum(z,0)/l/1.6)**2);e=el2(X,Y,cx,cy,rx,ry)+np.maximum(q-.8,0)*2.5+n2*.35;c=np.minimum(c,e)
    o['cell']=c
    # eröffneter Zugang zur Kieferhöhle (Zustand nach dem Eingriff)
    t=np.clip((X-11)/8,0,1);o['ost']=(np.sqrt((Y-(26.6+.1*(X-14)))**2+(z+1)**2*.55)-2.7+n2*.4+smax(11.5-X,X-19,1).clip(0)).astype(np.float32)
    # Mundhöhle
    ax=np.abs(x);v=-6.6-.018*np.minimum(ax,19)**2;tg=-11.6-.02*ax**2+(snoise(p,1.2,8)-.5)*.5;o['oral']=np.maximum.reduce([y-v,tg-y,ax-20.4-.12*(y+17)])
    o['ves']=np.maximum(np.abs(ax-33.4-.25*(y+12))-.35,y+9.5)
    o['orb']=el2(X,Y,*ORB)*1.0+n1*.6+np.maximum(-z-26,0)*.6
    b=smin(o['sin']-2.0-n2*.8,o['orb']-1.7-n2*.6,1.5)
    lat=np.maximum.reduce([X-18.5,3-X,Y-50,-1-Y]);b=smin(b,lat,1)
    b=smin(b,np.maximum.reduce([X-19,y-.2+n2*.3,-4.6-.012*ax**2-y+n2*.5]),1.2)          # harter Gaumen
    b=smin(b,smax(np.abs(X-25.4)-6.2-.15*(-y),smax(y-4,-9.2+n2-y,1),1.5),2)                # Alveolarfortsatz
    b=smin(b,np.maximum(np.abs(Y-47.6-.02*X*X*step(5,25,X)*.2)-1.6,X-16),1.2)               # Schädelbasis
    b=smin(b,np.maximum.reduce([X-1.5+.09*np.maximum(Y-49,0),Y-58,45.5-Y]),.8)                             # Crista galli
    b=smin(b,smax(np.hypot((X-45)/7,(Y-27)/8.5)*7-7+n1*2,-o['orb']+1,1),2)                 # Jochbein
    b=np.maximum(b,-(o['orb']));o['bone']=b.astype(np.float32)
    # Backenzahn
    w=np.interp(y,[-17,-15.5,-12,-9,-6,-1,1],[3.6,4.6,5.2,4.4,3.9,2.0,.4]);tw=np.abs(X-25.4)-w;fork=-(np.abs(X-25.4)-np.interp(y,[-7,-5,-1,2],[0,.7,1.3,2.0]))
    zz=np.abs((z+4)%10.6-5.3)*0;tooth=smax(np.maximum(tw,-16.3+.35*np.cos((X-25.4)*1.5)-y),y-.6,1);o['tooth']=np.where(y>-7,smax(tooth,fork,.5),tooth).astype(np.float32)
    pu=np.abs(np.abs(X-25.4)-np.interp(y,[-12,-8,-6,-1],[0,1.2,1.9,1.9]))-np.interp(y,[-13,-11,-8,-6,-2],[0,1.6,.9,.5,.25]);o['pulp']=np.maximum(pu,-12.8-y).astype(np.float32)
    # Luft: Nase ohne Muscheln, Höhlen, Zellen, Zugang
    na=smax(a,-np.minimum(mt,o['it']),.7);air=smin(np.minimum(np.minimum(na,o['sin']),c),smax(o['ost'],-mt,.4),.8)
    o['air']=np.minimum(np.minimum(air,o['oral']),o['ves']);o['na']=na
    return o
def outline(p):
    x,y,z=p[...,0],p[...,1],p[...,2];w=(snoise(p,16,20)-.5)*2.5
    return smax(smax(np.abs(x)-47-w,smax(y-61.5-.0-w+.004*x*x,-16.2-y,3),10),-(z+33.5),5)
def solid(p):
    o=fields(p);x,y=p[...,0],p[...,1];f1,f2,_=cells(p,1.9,8);soft=o['bone']>.3
    rel=np.where(soft,.18*(f2-f1),.05*(snoise(p,1.2,3)-.5));d=smax(outline(p),(p[...,2]-rel).astype(np.float32),.25)
    f1,f2,_=cells(p+(np.stack([noise(p,3,k) for k in(5,6,7)],-1)-.5)*1.2,1.3,5);sp=.25-(f2-f1)*.6+.35*(snoise(p,4,15)-.45)
    g=np.maximum.reduce([o['bone']+.75,1.0-np.where(o['air']>0,o['air'],0),.9-o['tooth'],np.where((np.abs(x)>36)|(y<3),-9,.6*np.ones_like(x))]);d=smax(d,-smax(sp,g,.25),.12)
    d=smax(d,-o['air'],.2);d=smax(d,-(np.abs(x)-1.75+9*(y<-.3)+9*(y>46.6)).astype(np.float32),.15)            # Spalt für die eigene Scheidewand
    return d
def srgb(h): h=h.lstrip('#');c=np.array([int(h[i:i+2],16) for i in(0,2,4)])/255;return np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4).astype(np.float32)
def lerp(a,b,t): t=np.clip(t,0,1)[...,None];return a*(1-t)+b*t
C={k:srgb(v) for k,v in dict(fat='#e3bf7a',fat2='#efd9a6',sept='#d9a583',musc='#b0524a',musc2='#8a3835',bone='#e8d9b8',bone2='#f4ead0',marrow='#c98a68',dura='#dfd3cc',brain='#dcb3a6',brain2='#b98277',muc='#dc948a',muc2='#c4655e',cav='#bf5d58',cav2='#94383a',enam='#f7f4ea',dent='#ecd9a8',pulp='#c25a55',gum='#d98a84',nerve='#f1e2a4',scl='#efe9e0').items()}
def mucosa(p,k=1.):
    n=snoise(p,1.6,71);m=lerp(C['muc'],C['muc2'],step(.42,.7,n)*.55);v=np.abs(snoise(p,3.0,73)-.5);v2=np.abs(snoise(p,1.3,74)-.5);m=lerp(srgb('#a13434'),m,step(0,.018,v)*.7+.3);return lerp(srgb('#b04541'),m,step(0,.014,v2)*.5+.5)
def colour(p):
    x,y,z=p[...,0],p[...,1],p[...,2];o=fields(p);X=o['X'];n1=snoise(p,1.1,31);n2=snoise(p,5,33);n3=noise(p,.28,35)
    wp=p+(np.stack([noise(p,1.3,k) for k in(81,82,83)],-1)-.5)*.9;f1,f2,idf=cells(wp,1.9,8);e=f2-f1;tone=((np.sin(idf*12.99)*43758.5)%1).astype(np.float32)
    fat=lerp(C['fat'],C['fat2'],tone*.45+n1*.7);fat=fat*(.9+.14*step(0,.8,e))[...,None];fat=lerp(C['sept'],fat,step(0,.22,e)*.75+.25)
    fib=noise(np.stack([X*2.4+y*.3,y*.35,z*2.6],-1),1,41);mus=lerp(C['musc2'],C['musc'],fib*1.3+n2*.3);mus=lerp(mus,C['fat2'],step(.78,.92,snoise(np.stack([X*1.3,y*.3,z],-1),2,43)))
    c=fat;masse=smax(40.5-X+(n2-.5)*2+.18*(y-10),y-17+(X-44)*.8,6);c=lerp(c,mus,step(.4,-.4,masse));
    # Gehirn
    top=np.minimum(o['bone'],o['orb']-1.7);g=np.abs(snoise(p*np.array([1,1,.3]),8,51)-.5)*2;br=lerp(C['brain2'],C['brain'],step(0,.1,g)*.8+.2+n1*.15);br=lerp(br,srgb('#efdcd0'),step(.35,.6,g)*.55);br=lerp(C['dura'],br,step(.7,1.1,o['bone']));c=np.where(((y>47)&(o['orb']>1)&(X<44))[...,None],br,c)
    # Augenhöhle: Fett, vier Augenmuskeln, Sehnerv
    ob=o['orb'];of=lerp(fat,C['fat2'],.35);cx,cy=ORB[0],ORB[1]
    for a,b,rx,ry in((0,10.3,4.4,1.5),(0,-10.2,4.4,1.5),(-10.4,0,1.5,4.3),(10.4,.4,1.5,4.3),(-7.8,8.2,1.7,1.5)):
        m=el2(X,o['Y'],cx+a,cy+b,rx,ry)+(n1-.5)*.3;of=lerp(of,C['sept'],step(.45,.15,m));of=lerp(of,mus,step(.12,-.12,m))
    d=np.hypot(X-cx,o['Y']-cy);of=lerp(of,C['scl'],step(.1,-.1,d-2.9));of=lerp(of,C['nerve'],step(.1,-.1,d-2.2+(n1-.5)*.2));of=lerp(of,C['cav'],step(.1,-.1,d-.35));of=lerp(C['dura'],of,step(-.1,-.5,ob));c=np.where((ob<.05)[...,None],of,c)
    # Knochen
    b=lerp(C['bone'],C['bone2'],n1*.9+.1);b=lerp(b,C['marrow'],step(.5,.75,snoise(p,2.2,61))*.3*step(.8,2.2,-o['bone']));b=lerp(b,b*.82,step(.62,.75,n3)*.5);c=lerp(c,b,step(.12,-.12,o['bone']))
    # Zunge und Mundschleimhaut
    tg=(y<-9)&(np.abs(x)<20.4)&(o['oral']>0)&(y<-6.6-.018*np.abs(x)**2);tm=lerp(mus,mucosa(p),step(1.3,.7,o['oral']));c=np.where(tg[...,None],tm,c)
    gum=np.maximum(np.abs(X-25.4)-8.2,y+7.4);c=lerp(c,lerp(C['gum'],C['muc2'],n1*.4),step(.2,-.2,np.maximum(gum,-.1-o['bone']-.0*y)));pal=np.where(y<-3,o['oral']-1.6,9);c=lerp(c,mucosa(p),step(.1,-.1,np.where(tg,9,pal)))
    # Zahn
    t=o['tooth'];tc=lerp(C['dent'],C['dent']*1.08,n1);en=np.where(y<-8.2,-t-1.5+.25*(y+8.2)*0,-9);tc=lerp(C['enam'],tc,step(-.08,.08,-t-1.35*step(-8,-9.5,y)));tc=lerp(tc,C['pulp'],step(.08,-.08,o['pulp']));c=lerp(c,lerp(C['pulp'],C['muc'],.5),step(.32,.18,t));c=lerp(c,tc,step(.06,-.06,t))
    # Muscheln: Schwellgewebe mit Knochenlamelle
    na=o['nas'];sw=snoise(p,1.0,77);cv=lerp(C['cav'],C['cav2'],step(.48,.62,sw)*.85);cv=lerp(cv,mucosa(p),step(-.75,-.35,np.maximum(np.minimum(o['mt'],o['it']),-9)))
    tb=np.minimum(o['mt'],o['it']);inn=(tb<.05);cv=lerp(cv,b,step(.1,-.1,np.minimum(o['mtc'],o['itc'])));c=np.where(inn[...,None],cv,c)
    # Schleimhäute
    ln=np.minimum.reduce([na-.95-(n1-.5)*.3,o['sin']-.55,(o['cell']-.5)/np.where(np.abs(z)>4,2.5,1),np.where(o['ost']<1.5,o['ost']-.6,9)]);c=np.where((~inn)[...,None],lerp(c,mucosa(p),step(.07,-.07,ln)),c)
    return np.clip(c,0,1).astype(np.float32)

# herausnehmbarer Hakenfortsatz (beidseits) und Schwellung um den Zugang
def unc(p):
    o=fields(p);d,r,u=UN(o['X'],o['Y']);return smax(d-r-.35,np.maximum(p[...,2]+.02,-p[...,2]-7),.3)
def unccol(p):
    d,r,u=UN(np.abs(p[...,0]),p[...,1]);b=lerp(C['bone'],C['bone2'],snoise(p,1.1,31));return lerp(b,mucosa(p),step(.42,.55,d-(snoise(p,2.6,3)-.5)*.2))
def sept(p):
    x,y,z=p[...,0],p[...,1],p[...,2];return smax(np.abs(x)-1.72,np.maximum.reduce([np.abs(z+15.9)-15.9,-.3-y,y-46.5]),.3)
def septcol(p):
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2];n1=snoise(p,1.1,31);b=lerp(C['bone'],C['bone2'],n1*.9+.1);ca=lerp(srgb('#c4d4d6'),srgb('#e6eeec'),n1);w=(snoise(p,5,33)-.5)*2;core=lerp(b,ca,step(-.5,.5,np.minimum(y-9+w,28-y+w)));return lerp(core,mucosa(p),step(.72,.86,x+(n1-.5)*.15))
PARTS=dict(UNCL=(unc,(9,17,-8),(17.5,33,.4),.12,5000),UNCR=(unc,(-17.5,17,-8),(-9,33,.4),.12,5000),SEPT=(sept,(-3,-1.5,-33),(3,48,.6),.2,9000))
PCOL=dict(UNCL=unccol,UNCR=unccol,SEPT=septcol);NOSHADOW=('UNCL','UNCR')
def front(c,n): return (n[:,2]>.45)&(c[:,2]>-.45)
def ill(p):                                  # gereizte, geschwollene Schleimhaut
    c=colour(p);o=fields(p);a=np.minimum(np.where(o['air']>-.5,np.abs(o['air']),9),9);k=step(1.6,.1,a)*(p[...,1]>-3);return lerp(c,c*np.array([.95,.50,.46],np.float32)+np.array([.05,0,0],np.float32),k*.8)
VARIANTS={'':colour,'ill':ill};SIZE=dict(A=3072,B=2048)
def attrs(v):                                # Schwellung: wie stark sich die Schleimhaut hier vorwölbt
    o=fields(v);n=np.abs(np.minimum(o['nas'],np.minimum(o['sin'],o['cell'])));near=step(.8,.05,np.abs(o['air']));return dict(swell=near*(v[:,1]>-2)*(v[:,2]<-.35))
def lights(area,s):
    area((-50,110,120),(0,18,0),1.9e5,60,(1,.955,.89));area((110,40,110),(0,15,0),6.e4,70,(.86,.93,1));area((0,10,170),(0,20,-10),5.e4,50,(1,.95,.9))
    s.world.node_tree.nodes['Background'].inputs[1].default_value=.30;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.95,.82,.78,1)
GAMMA=.85
def pus(side):                               # Innenraum der Kieferhöhle für den Sekretspiegel
    def f(p):
        o=fields(p);return np.maximum.reduce([o['sin']+.05,p[...,2]+.12,p[...,1]-26.5,-side*p[...,0]])
    return f
FLUIDS=dict(PUSL=(pus(1),(14,-1,-31),(43,28,0),.3,9000),PUSR=(pus(-1),(-43,-1,-31),(-14,28,0),.3,9000))
