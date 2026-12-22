from field import *;from PIL import Image,ImageDraw,ImageFilter
import math
N=1280;S=10.5;L=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);G=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-9,1)**(1/2.4)-.055)
B=L(np.asarray(Image.open('behind.png').convert('RGB'),np.float32)/255);M=np.asarray(Image.open('mall.png'),np.float32)[...,3]/255
yy,xx=np.mgrid[0:N,0:N];x=(xx+.5)/N*S-S/2;y=S/2-(yy+.5)/N*S;R=np.hypot(x/.94,y);th=np.arctan2(y,x/.94)
bl=lambda a,s:np.stack([gaussian_filter(a[...,k],s) for k in range(3)],-1) if a.ndim==3 else gaussian_filter(a,s)
q3=lambda a,b,c:np.stack([a,b,c],-1).astype(np.float32)
hexl=lambda h:L(np.array([int(h[i:i+2],16) for i in(1,3,5)])/255)
mix=lambda a,b,t:a*(1-t[...,None])+b*t[...,None]
rnd=np.random.default_rng(12)
def vessels(seed,n,inner,dens=1.):
    r=np.random.default_rng(seed);im=Image.new('L',(N*2,N*2));d=ImageDraw.Draw(im);X=lambda p:((p[0]+S/2)/S*2*N,(S/2-p[1])/S*2*N)
    def walk(p,a,w,l,depth):
        for _ in range(l):
            a+=r.normal(0,.16);q=(p[0]+.07*math.cos(a),p[1]+.07*math.sin(a));rr=math.hypot(q[0]/.94,q[1])
            if rr>4.25 or rr<inner:break
            d.line([X(p),X(q)],fill=int(255*min(1,.35+w*.3)),width=max(1,int(w*3.2)));p=q;w*=.975
            if depth and r.random()<.11*dens: walk(p,a+r.choice([-1,1])*r.uniform(.35,.9),w*.65,int(l*.6),depth-1)
    for i in range(n):
        t=r.uniform(0,2*math.pi);walk((4.1*.94*math.cos(t),4.1*math.sin(t)),t+math.pi+r.normal(0,.35),r.uniform(.5,1.2),int(r.uniform(9,26)),2)
    for sg in(-1,1):                                    # Gefäßstraße am Hammergriff
        walk((-.45+sg*.42,3.6),-1.42+sg*.02,1.9,46,2);walk((-.35+sg*.5,3.4),-1.4,1.1,40,2)
    return np.asarray(im.resize((N,N),Image.LANCZOS),np.float32)/255
fib=noise(q3(th*22,R*.35,R*0),1,1)*.5+noise(q3(th*48,R*.5,R*0),1,2)*.3+noise(q3(R*7,th*1.2,R*0),1,3)*.3;fib-=fib.mean()
cl=snoise(q3(x,y,x*0),2.6,5);fine=snoise(q3(x,y,x*0),.5,6)
hand=np.clip(gaussian_filter(M,2.2),0,1)*step(4.0,3.2,y);halo=gaussian_filter(M*(y<3.8),14)
spr=np.exp(-((x+.42)**2+(y-3.2)**2)/.10)                 # kurzer Fortsatz
flac=step(2.9,3.6,y+.10*np.cos(x*2.4)+ .12*np.abs(x))
def drum(eff):
    b=bl(B,9)*1.55;b2=bl(B,20)*1.5
    if not eff:
        pearl=mix(hexl('#cfc3b8'),hexl('#e9e1d6'),np.clip(cl*1.1,0,1));t=.44+.12*step(3.6,1.2,R);c=mix(pearl,b*.65+b2*.35,t)
        c=mix(c,hexl('#f1ece4'),.16*step(1.5,4.0,R));c*=(1+fib*.24)[...,None]
        ves=vessels(5,26,2.9);k=.42
    else:
        am=mix(hexl('#a8640f'),hexl('#dc9f38'),np.clip(cl*1.15-.05,0,1));lum=b2.mean(-1);c=am*(.62+.9*lum[...,None]);c=mix(c,b*np.array([1.05,.72,.32]),np.full(x.shape,.30));c*=(1+fib*.2)[...,None]
        c*=(1.12-.3*step(1.0,4.2,R))[...,None];ves=vessels(8,44,1.7,1.5);k=.62
    c=c*(1-.28*np.clip(halo*1.4,0,1)*(1-hand))[...,None]
    ho=mix(hexl('#d8c6a4'),hexl('#f6ecd8'),np.clip(fine*.6+.45+hand*.1,0,1));e=np.clip(gaussian_filter(M,5)*1.6-.6,0,1);ho=ho*(.62+.42*e)[...,None]
    if eff: ho*=np.array([1.0,.86,.62])
    c=mix(c,ho,hand*.93);c=mix(c,hexl('#fdf6e8')*(np.array([1,.9,.7]) if eff else 1),np.clip(spr*1.1,0,.95))
    c=mix(c,hexl('#cf8172')*(.8+.45*cl)[...,None],flac*.82*(1-np.clip(spr*1.4,0,1)))
    v=np.clip(gaussian_filter(ves,.7)*1.3,0,1)*(1-hand*.75);c=mix(c,hexl('#9d2b2c'),v*k);v2=gaussian_filter(ves,6);c=mix(c,hexl('#c96a5c'),np.clip(v2*.9,0,.3))
    ring=np.exp(-((R-4.05)/.13)**2)*step(3.9,3.3,y);c=mix(c,hexl('#f2e9da')*(.85+.3*fine)[...,None],ring*.8);c=mix(c,hexl('#c98d7c'),step(4.14,4.32,R))
    return G(np.clip(c,0,1))
W=Image.new('RGB',(3*N,N))
for i,im in enumerate((drum(0),drum(1),G(np.clip(B*1.25,0,1)))):
    j=Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8));j.save(('drum_healthy','drum_effusion','drum_behind')[i]+'.jpg',quality=88);W.paste(j,(i*N,0))
W.resize((1920,640)).save('tx.png')
