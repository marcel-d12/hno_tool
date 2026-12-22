from block import *;import time,sys
from skimage.measure import marching_cubes
import fast_simplification as fs
h=float(sys.argv[1]);T=int(sys.argv[2]);t=time.time()
ax=[np.arange(LO[k],(HI[k] if k<2 else 5.),h) for k in range(3)];D=np.empty([len(a) for a in ax],np.float32);print(D.shape)
for a in range(0,len(ax[0]),40):
    P=np.stack(np.meshgrid(ax[0][a:a+40],ax[1],ax[2],indexing='ij'),-1).astype(np.float32);D[a:a+40]=solid(P)
print('field',time.time()-t);D[0]=D[-1]=1;D[:,0]=D[:,-1]=1;D[:,:,0]=D[:,:,-1]=1
from skimage.measure import label
L=label(D<0,connectivity=1);n=np.bincount(L.ravel());n[0]=0;D[(D<0)&(L!=n.argmax())]=.1
A=label(D>=0,connectivity=1);print('Luft',A.max());D[(D>=0)&(A!=A[0,0,0])]=-.1
np.save('/tmp/ear/D.npy',D);v,f,_,_=marching_cubes(D,0,spacing=(h,)*3);v=v+LO;print(len(f))
v2,f2=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=T,agg=3);print(len(f2),time.time()-t)
np.savez('/tmp/ear/block.npz',v=v2,f=f2)
