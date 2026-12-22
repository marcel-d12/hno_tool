# Vorschau per Strahlverfolgung: python ray.py modul out W H fov cam tgt [parts] [variant]
import sys,importlib,numpy as np
from PIL import Image
a=sys.argv;m=importlib.import_module(a[1]);W,H,fov=int(a[3]),int(a[4]),float(a[5]);cam=np.array(eval(a[6]),float);tg=np.array(eval(a[7]),float);ks=[k for k in(a[8].split(',') if len(a)>8 else []) if k];var=a[9] if len(a)>9 else ''
f=tg-cam;f/=np.linalg.norm(f);r=np.cross(f,[0,1,0]);r/=np.linalg.norm(r);u=np.cross(r,f);t=np.tan(np.radians(fov/2));X,Y=np.meshgrid((np.arange(W)+.5-W/2)/(H/2)*t,-(np.arange(H)+.5-H/2)/(H/2)*t);D=f+X[...,None]*r+Y[...,None]*u;D=(D/np.linalg.norm(D,axis=-1)[...,None]).reshape(-1,3)
lo,hi=m.LO,m.HI;t0=((np.where(D>0,lo,hi)-cam)/D).max(1);t1=((np.where(D>0,hi,lo)-cam)/D).min(1);T=np.maximum(t0,0);hit=np.zeros(len(D),int)-1;act=np.where(t1>T)[0]
def F(p):
    q=p.astype(np.float32)[None];d=m.solid(q)[0];i=np.zeros(len(p),int)
    for j,k in enumerate(ks): e=m.PARTS[k][0](q)[0];i[e<d]=j+1;d=np.minimum(d,e)
    return d,i
for it in range(90):
    if not len(act): break
    d,i=F(cam+D[act]*T[act][:,None]);h=d<.06;hit[act[h]]=i[h];T[act]+=np.where(h,0,np.maximum(d*.72,.04));act=act[(~h)&(T[act]<t1[act])]
g=np.where(hit>=0)[0];P=cam+D[g]*T[g][:,None];e=.12;N=np.stack([F(P+e*np.eye(3)[k])[0]-F(P-e*np.eye(3)[k])[0] for k in range(3)],-1);N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
ao=np.ones(len(g))
for s in(1.5,4,9): ao*=np.clip(.35+.65*F(P+N*s)[0]/s,0,1)**.7
q=P.astype(np.float32)[None];c=np.zeros((len(g),3),np.float32);base=dict(getattr(m,'VARIANTS',{'':m.colour}))[var]
for j,k in enumerate(['']+ks):
    s=hit[g]==j
    if s.any(): c[s]=(base if j==0 else (getattr(m,'PCOLV',{}).get(var,{}).get(k) or m.PCOL[k]))(q[:,s])[0]
L=-D[g];l=np.clip((N*L).sum(1),0,1);im=np.zeros((len(D),3));im[g]=c*(ao*(.25+.9*l))[:,None]+.12*(l[:,None]**30)*ao[:,None]
Image.fromarray((np.clip(im,0,1)**(1/2.2)*255).astype(np.uint8).reshape(H,W,3)).save(a[2])
