# 2D-Profile (Spline-Polygone, Linienzüge) als Distanzfelder; Bausteine für Nase, Kehlkopf und Mund
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree
from matplotlib.path import Path
def ring(pts,n=400):
    p=np.array(list(pts)+[pts[0]],float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1)**.5)];return CubicSpline(t,p,bc_type='periodic')(np.linspace(0,t[-1],n,endpoint=False))
class Poly:                                  # geschlossenes Spline-Polygon, negativ innen
    def __init__(s,pts,g=.12,pad=14,smooth=True):
        q=ring(pts) if smooth else np.array(pts,float);m=np.r_[q,q[:1]];seg=np.linalg.norm(np.diff(m,axis=0),axis=1);t=np.r_[0,np.cumsum(seg)];u=np.linspace(0,t[-1],int(t[-1]/.04));q=np.stack([np.interp(u,t,m[:,k]) for k in(0,1)],1)
        s.lo=q.min(0)-pad;hi=q.max(0)+pad;s.g=g;ax=[np.arange(s.lo[k],hi[k],g) for k in(0,1)];G=np.stack(np.meshgrid(*ax,indexing='ij'),-1);d=cKDTree(q).query(G.reshape(-1,2),workers=-1)[0];i=Path(q).contains_points(G.reshape(-1,2));s.d=np.where(i,-d,d).reshape(G.shape[:2]).astype(np.float32);s.q=q
    def __call__(s,x,y):
        a=(x-s.lo[0])/s.g;b=(y-s.lo[1])/s.g;sh=s.d.shape;ca=np.clip(a,0,sh[0]-1);cb=np.clip(b,0,sh[1]-1)
        return (map_coordinates(s.d,[ca.ravel(),cb.ravel()],order=1).reshape(x.shape)+np.hypot(a-ca,b-cb)*s.g).astype(np.float32)
class Line:                                  # offener Linienzug mit Radius (x,y,r); liefert Abstand zur Mitte, Radius, Parameter
    def __init__(s,pts,n=400):
        p=np.array(pts,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p[:,:2],axis=0),axis=1))];q=CubicSpline(t,p)(np.linspace(0,t[-1],n));s.q=q;s.t=cKDTree(q[:,:2]);s.n=n
    def __call__(s,x,y):
        d,i=s.t.query(np.stack([x.ravel(),y.ravel()],1),workers=-1);return d.reshape(x.shape).astype(np.float32),s.q[i,2].reshape(x.shape).astype(np.float32),(i/(s.n-1)).reshape(x.shape).astype(np.float32)
