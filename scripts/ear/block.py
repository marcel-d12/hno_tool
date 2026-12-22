from field import *
import igl
RL=real();LAB=[k for k in('R_COCHLEA','R_VESTIBULE','R_NERVE')]
def lab_mesh():
    V=[];F=[];n=0
    for k in LAB: v,f=RL[k];V.append(v);F.append(f+n);n+=len(v)
    return np.concatenate(V),np.concatenate(F)
_lt=None
def dlab(p):
    global _lt
    if _lt is None:
        v,f=lab_mesh();v,f=igl.loop(v,f,1);_lt=cKDTree(v)
    return _lt.query(p.reshape(-1,3),workers=-1)[0].reshape(p.shape[:-1]).astype(np.float32)
_H=None
def height(x,y):                          # Schnittfläche: eben, um das Innenohr herum vertieft (halb freigelegt)
    global _H
    if _H is None:
        g=.25;gx=np.arange(LO[0],HI[0],g);gy=np.arange(LO[1],HI[1],g);h=np.full((len(gx),len(gy)),ZC,np.float32)
        v,f=lab_mesh();v,f=igl.loop(v,f,2);ix=((v[:,0]-LO[0])/g).astype(int);iy=((v[:,1]-LO[1])/g).astype(int)
        top=np.full(h.shape,-99.);np.maximum.at(top,(ix,iy),v[:,2]);bot=np.full(h.shape,99.);np.minimum.at(bot,(ix,iy),v[:,2])
        m=top>-90;mid=np.where(m,top-1.25,0)
        # Ausdehnung um 0.7 mm mit nächstem Wert
        d,(jx,jy)=distance_transform_edt(~m,return_indices=True);cut=np.minimum(mid[jx,jy],ZC)
        w=step(3.2,.6,d*g);h=ZC*(1-w)+cut*w;_H=(gaussian_filter(h,1.6),g)
    h,g=_H;return map_coordinates(h,[((x-LO[0])/g).ravel(),((y-LO[1])/g).ravel()],order=1,mode='nearest').reshape(x.shape)
def bone(p):                               # Schläfenbein (negativ = Knochen)
    x,y=p[...,0],p[...,1];w=(snoise(p,7,9)-.5)*2.2
    yt=14+3.2*np.exp(-((x-36.5)/5)**2)-.16*np.maximum(x-42,0)+w;yb=-13.5-3.5*np.exp(-((x-18)/6)**2)+7.5*step(33,45,x)-1*step(48,60,x)+w
    pet=smax(smax(y-yt,yb-y,1.5),smax(13.6-x+w*.5+.07*np.maximum(-y,0),x-61+w,2),2)
    sq=smax(smax(14.2+w*.5-x,x-(18.6+w*.5),1),-y,1)
    return smin(pet,sq,2.5)
def fields(p,light=False):
    o={};x=p[...,0];o['skin']=np.minimum(skin(p),np.where(x>13,-(x-13)*1.2+1.5,9)).astype(np.float32);o['canal'],o['cu']=CANAL.d(p);n=(snoise(p,4,2)-.5)
    o['canal']=o['canal']+n*.55
    o['drumside']=((p-DC)*DN).sum(-1)      # <0 Gehörgang, >0 Paukenhöhle
    o['tymp']=tymp(p);o['tube'],o['tu']=TUBE.d(p);o['tube']=o['tube']+n*.25;o['bone']=bone(p);o['lab']=dlab(p)
    o['air']=smin(smax(o['canal'],o['drumside'],.01),smin(smax(o['tymp'],-o['drumside'],.01),smax(o['tube'],-o['drumside'],.01),.9),.02)
    return o
def voids(p,o):                             # lufthaltige Zellen und Spongiosa
    x,y,z=p[...,0],p[...,1],p[...,2]
    s=2.5;q=p+ (np.stack([noise(p,3,k) for k in(5,6,7)],-1)-.5)*1.6
    f1,f2,_=cells(q,s,2);big=.42-(f2-f1)*.62+ .25*(snoise(p,5,12)-.5)
    guard=np.maximum.reduce([o['bone']+1.3,1.35-o['air'],2.4-o['lab'],x-34+2*noise(p,4,3)])
    big=smax(big,guard,.35)
    f1,f2,_=cells(q,1.15,5);fine=.26-(f2-f1)*.6+.3*(snoise(p,4,15)-.42)
    g2=np.maximum.reduce([o['bone']+1.0,2.6-o['lab'],1.2-o['air'],39-x])
    return np.minimum(big,smax(fine,g2,.25))
def outline(p):
    x,y,z=p[...,0],p[...,1],p[...,2]
    t=step(-2,20,x);yt=34*(1-t)+(25.5-.05*x)*t;yb=-31*(1-t)+(-24.5)*t
    w=(snoise(p,16,20)-.5)*3
    a=smax(smax(y-yt-w,yb-w-y,7),x-63.5-w,7);b=smax(a,-(z+30-11*t),6);return b
def solid(p):
    o=fields(p);v=voids(p,o);H=height(p[...,0],p[...,1])
    f1,f2,_=cells(p,1.7,8);rel=np.where(o['bone']>.3,.16*(f2-f1),.05*(snoise(p,1.2,3)))   # Fettläppchen leicht gewölbt
    d=smax(o['skin'],outline(p),.8);d=smax(d,(p[...,2]-H-rel).astype(np.float32),.22)
    d=smax(d,-o['air'],.18);d=smax(d,-v,.12);d=smax(d,-(o['lab']-.28),.15)
    return d
def srgb(h): h=h.lstrip('#');c=np.array([int(h[i:i+2],16) for i in(0,2,4)])/255;return np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4).astype(np.float32)
C={k:srgb(v) for k,v in dict(skin='#d9a084',derm='#e6b3a0',fat='#e3bf7a',fat2='#efd9a6',sept='#d9a583',cart='#c9d6d6',cart2='#e6eeec',musc='#b0524a',musc2='#8a3835',bone='#e8d9b8',bone2='#f4ead0',marrow='#c98a68',cell='#dcc4a0',caps='#f5efdf',dura='#dfd3cc',brain='#dcb3a6',brain2='#b98277',muc='#d58a80',muc2='#c0675f',can='#dfae97',can2='#d2917c',per='#d9a78e').items()}
def lerp(a,b,t): t=np.clip(t,0,1)[...,None];return a*(1-t)+b*t
import re
_ft=None
def scancol(p):                             # Hautfarbe aus dem Scan (nächster Punkt auf dem Scan-Netz)
    global _ft
    from PIL import Image
    if _ft is None:
        v,i,uv=face();vl=loc(v+np.array([.011,-.0106,-.021]));u,inv=np.unique(vl.round(4),axis=0,return_inverse=True)
        k=np.linalg.norm(vl-np.array([5,0,0]),axis=1)<70;f=i[k[i].any(1)]
        # wie das Distanzfeld geglättet: UV je Ecke mitführen
        im=np.asarray(Image.open('/tmp/ear/face_color.jpg').convert('RGB'))/255.;_ft=(vl,f,uv,im)
    vl,f,uv,im=_ft
    P=p.reshape(-1,3).astype(float);d,fi,cp=igl.point_mesh_squared_distance(P,vl,f)
    a,b,c=vl[f[fi,0]],vl[f[fi,1]],vl[f[fi,2]];bc=igl.barycentric_coordinates(cp,a,b,c) if hasattr(igl,'barycentric_coordinates') else None
    t=(uv[f[fi]]*bc[...,None]).sum(1);x=t[:,0]*(im.shape[1]-1);y=(1-t[:,1])*(im.shape[0]-1)
    q=np.stack([map_coordinates(im[...,k],[y,x],order=1,mode='nearest') for k in range(3)],1);q=np.where(q<.04045,q/12.92,((q+.055)/1.055)**2.4)
    return q.reshape(p.shape).astype(np.float32)
def colour(p):
    x,y,z=p[...,0],p[...,1],p[...,2];o=fields(p);sk=-o['skin'];n1=snoise(p,1.1,31);n2=snoise(p,5,33);n3=noise(p,.28,35)
    H=height(x,y);oncut=(z>H-.45)
    wp=p+(np.stack([noise(p,1.3,k) for k in(81,82,83)],-1)-.5)*.9
    f1,f2,idf=cells(wp,1.7,8);e=f2-f1;tone=((np.sin(idf*12.99)*43758.5)%1).astype(np.float32)
    # Fett mit Läppchen und feinen Septen
    c=lerp(C['fat'],C['fat2'],tone*.45+n1*.7);c=c*(.9+.14*step(0,.8,e))[...,None];c=lerp(C['sept'],c,step(.0,.22,e)*.75+.25)
    # Muskel oberhalb/unterhalb
    fib=noise(np.stack([x*2.6,y*.35+x*.3,z*2.6],-1),1,41)
    mus=lerp(C['musc2'],C['musc'],fib*1.3+n2*.3);mus=lerp(mus,np.array(C['fat2']),step(.78,.9,snoise(np.stack([x*1.3,y*.3,z],-1),2,43)))
    mm=np.maximum(smax(8.2-x+(n2-.5)*2,5-y,1.5),x-14.5)
    c=lerp(c,mus,step(.35,-.35,mm))
    low=(o['bone']>0)&(y<0);ml=step(.52,.6,snoise(p*np.array([.7,1,1]),9,44))*step(17,21,x);c=np.where(low[...,None],lerp(c,mus,ml),c)
    # Gehirn und Hirnhaut
    top=(o['bone']>0)&(y>8)&(x>17.5);g=np.abs(snoise(p*np.array([1,1,.3]),7.5,51)-.5)*2;br=lerp(C['brain2'],C['brain'],step(.0,.1,g)*.8+.2+n1*.15);br=lerp(br,srgb('#efdcd0'),step(.35,.6,g)*.55);br=lerp(C['dura'],br,step(.7,1.1,o['bone']));c=np.where(top[...,None],br,c)
    # Haut
    der=lerp(C['derm'],C['fat2'],step(1.2,2.0,sk+(n1-.5)*.8));c=lerp(der,c,step(1.5,2.1,sk+(n1-.5)*.8))
    # Knorpel: Ohrmuschel und äußeres Gehörgangsdrittel
    dc=o['canal'];near=np.linalg.norm(p-np.array([0,0,-6.]),axis=-1)
    aur=np.maximum.reduce([1.0-sk,sk-2.7,np.minimum(x-1.5,near-13)]);ring=np.maximum.reduce([1.15-dc,dc-2.75,x-12.2+(n2-.5)*2,-8-x])
    cart=np.minimum(aur,ring)+(n1-.5)*.35;cc=lerp(C['cart'],C['cart2'],n1);cc=lerp(cc,C['cart']*.8,step(.55,.7,n3)*.35);c=lerp(c,cc,step(.12,-.12,cart))
    tc=np.maximum.reduce([.55-o['tube'],o['tube']-2.0,43-x,-(y-TUBE.p[np.clip((o['tu']*299).astype(int),0,299),1])-.6])+(n1-.5)*.3;c=lerp(c,cc,step(.12,-.12,tc))
    # Knochen: dichte Rinde, warmes Mark, glatte Labyrinthkapsel
    b=lerp(C['bone'],C['bone2'],n1*.9+.1);b=lerp(b,C['marrow'],step(.5,.75,snoise(p,2.2,61))*.34*step(.8,2.2,-o['bone']));b=lerp(b,b*.82,step(.62,.75,n3)*.6)
    b=lerp(C['caps'],b,step(1.5,3.4,o['lab']));b=lerp(b,C['caps'],step(1.1,.5,np.minimum(-o['bone'],np.abs(o['air']))))
    v=voids(p,o);b=lerp(lerp(C['cell'],C['muc'],.22+.25*n2),b,step(.0,.3,v)) 
    c=lerp(c,b,step(.12,-.12,o['bone']))
    # Auskleidungen
    th=1.05-.8*step(9,17,x)+(n1-.5)*.12;skl=lerp(C['can2'],C['can'],n1*.8+.35*n2);skl=lerp(skl,C['derm'],step(.12,.4,dc))
    can=np.where(o['drumside']<.35,dc-th,9);c=lerp(c,skl,step(.06,-.06,can))
    mt=np.minimum(np.where(o['drumside']>-.35,o['tymp'],9)-.34,o['tube']-.62);mc=lerp(C['muc'],C['muc2'],step(.45,.7,snoise(p,1.6,71))*.5)
    ves=np.abs(snoise(p,2.6,73)-.5);mc=lerp(srgb('#9c2f2f'),mc,step(.0,.022,ves)*.75+.25);c=lerp(c,mc,step(.06,-.06,mt))
    # Außenhaut aus dem Scan
    out=(sk<.55)&(~oncut|(sk<.18))&(dc>-.2)
    if out.any(): c[out]=lerp(scancol(p[out]),c[out],step(-1.0,2.5,x[out]+ (n1[out]-.5)*2)*step(3.,0.,dc[out]))
    c=lerp(c,c*np.array([1.0,.86,.8]),step(1.5,0,np.abs(o['bone']))*.18)
    return np.clip(c,0,1).astype(np.float32)
