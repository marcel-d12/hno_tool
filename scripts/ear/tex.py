from block import *;import sys,time
from PIL import Image
def raster(uv,f,N,attrs):
    U=uv[f]*N-.5;out=[np.zeros((N,N,a.shape[1]),np.float32) for a in attrs];M=np.zeros((N,N),bool)
    lo=np.maximum(np.floor(U.min(1)).astype(int),0);hi=np.minimum(np.ceil(U.max(1)).astype(int)+1,N)
    A,B,Cc=U[:,0],U[:,1],U[:,2];det=(B[:,0]-A[:,0])*(Cc[:,1]-A[:,1])-(Cc[:,0]-A[:,0])*(B[:,1]-A[:,1])
    at=[a[f].astype(np.float32) for a in attrs]
    for t in range(len(f)):
        if abs(det[t])<1e-9: continue
        x0,y0=lo[t];x1,y1=hi[t]
        if x1<=x0 or y1<=y0: continue
        gx=np.arange(x0,x1)[None];gy=np.arange(y0,y1)[:,None]
        w1=((gx-A[t,0])*(Cc[t,1]-A[t,1])-(Cc[t,0]-A[t,0])*(gy-A[t,1]))/det[t];w2=((B[t,0]-A[t,0])*(gy-A[t,1])-(gx-A[t,0])*(B[t,1]-A[t,1]))/det[t]
        m=(w1>=-.02)&(w2>=-.02)&(w1+w2<=1.02)
        if not m.any(): continue
        iy,ix=np.nonzero(m);a1=w1[m][:,None];a2=w2[m][:,None];a0=1-a1-a2;iy+=y0;ix+=x0;M[iy,ix]=True
        for o,a in zip(out,at):o[iy,ix]=a0*a[t,0]+a1*a[t,1]+a2*a[t,2]
    return M,out
def dilate(img,M,r=8):
    d,(i,j)=distance_transform_edt(~M,return_indices=True);return img[i,j]
if __name__=='__main__':
    for k in sys.argv[2:]:
        t=time.time();z=np.load(f'uv{k}.npz');N=int(sys.argv[1]);M,(P,)=raster(z['uv'],z['f'],N,[z['v']]);print(k,M.mean(),time.time()-t)
        c=np.zeros((N,N,3),np.float32);p=P[M];q=np.empty_like(p)
        for a in range(0,len(p),1000000):q[a:a+1000000]=colour(p[a:a+1000000])
        c[M]=q;c=dilate(c,M);np.save(f'alb{k}.npy',c.astype(np.float16));Image.fromarray((np.clip(c,0,1)**(1/2.2)*255).astype(np.uint8)[::-1]).save(f'alb{k}.jpg',quality=92);print(time.time()-t)
