import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,zoom,distance_transform_edt
from tex import raster
def fin(alb,L,N,ex=1.0,sig=1.3):
    M=L.sum(-1)>1e-5;w=gaussian_filter(M.astype(np.float32),sig)+1e-6;S=np.stack([gaussian_filter(L[...,k]*M,sig)/w for k in range(3)],-1)
    d,(i,j)=distance_transform_edt(~M,return_indices=True);S=np.where(M[...,None],S,S[i,j])
    z=N/L.shape[0];S=np.stack([zoom(S[...,k],z,order=1,grid_mode=True,mode='nearest') for k in range(3)],-1)
    a=alb.astype(np.float32);
    if a.shape[0]!=N: a=np.asarray(Image.fromarray((np.clip(a,0,1)**(1/2.2)*255).astype(np.uint8)).resize((N,N),Image.LANCZOS),np.float32)/255;a=a**2.2
    x=a*S*ex;k=.55;x=np.where(x>k,k+(1-k)*(1-np.exp(-(x-k)/(1-k))),x);x=x+(x-x.mean(-1,keepdims=True))*.06
    x=np.clip(x,0,1);return np.where(x<.0031308,x*12.92,1.055*x**(1/2.4)-.055)
if __name__=='__main__':
    import sys
    ex=float(sys.argv[1])
    for n,N,q in(('A',3072,86),('B',3072,84),('C',2048,88)):
        L=np.load(f'light{n}.npy');print(n,np.percentile(L[L.sum(-1)>0].mean(-1),[5,50,95]))
        L=(L*1.15)**.72 if n=='C' else L
        Image.fromarray((fin(np.load(f'alb{n}.npy'),L,N,ex)*255).astype(np.uint8)[::-1]).save(f'/tmp/ear/ear{n}.jpg',quality=q)
