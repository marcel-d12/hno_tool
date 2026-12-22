from drum import vessels as _v
from field import *;from PIL import Image,ImageDraw;import math
W,H=2048,768;L=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);G=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-9,1)**(1/2.4)-.055)
hx=lambda h:L(np.array([int(h[i:i+2],16) for i in(1,3,5)])/255);mix=lambda a,b,t:a*(1-t[...,None])+b*t[...,None]
yy,xx=np.mgrid[0:H,0:W];z=(1-yy/H)*16.;t=xx/W*2*np.pi;P=np.stack([4.6*np.cos(t),4.6*np.sin(t),z],-1).astype(np.float32)
n1=snoise(P,2.4,1);n2=snoise(P,.7,2);n3=noise(P,.16,3)
c=mix(hx('#cf8f7d'),hx('#e6b79f'),np.clip(n1*.9+z/16*.45,0,1));c=mix(c,hx('#c56f62'),np.exp(-z/1.3)*.5+np.clip(.6-n2,0,1)*.18);c*=(.93+.14*n3)[...,None]
r=np.random.default_rng(4);im=Image.new('L',(W,H));d=ImageDraw.Draw(im)
def walk(x,y,a,w,l,dep):
    for _ in range(l):
        a+=r.normal(0,.2);X=x+7*math.cos(a);Y=y+7*math.sin(a)*1.1
        d.line([x,y,X,Y],fill=int(90+min(1,w/2)*120),width=max(1,int(w)));x,y=X,Y;w*=.98
        if dep and r.random()<.1:walk(x,y,a+r.choice([-1,1])*.6,w*.6,int(l*.6),dep-1)
for i in range(60):walk(r.uniform(0,W),H+4,-math.pi/2+r.normal(0,.25),r.uniform(1,3),int(r.uniform(10,55)),2)
v=gaussian_filter(np.asarray(im,np.float32)/255,.8);c=mix(c,hx('#a63a38'),v*.45)
sc=np.clip((snoise(P*np.array([1,1,2.]),.9,7)-.6)*5,0,1)*step(5,10,z);c=mix(c,hx('#f1d9c2'),sc*.35)
# Übergang an der Naht glätten
Image.fromarray((np.clip(G(c),0,1)*255).astype(np.uint8)).save('canalskin.jpg',quality=85)
