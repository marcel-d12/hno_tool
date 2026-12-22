# Ohrblock als Distanzfeld (mm, rechte Seite: x = nach innen, y = oben, z = nach vorn; Ursprung Trommelfellhöhe am Ohreingang)
import numpy as np, igl, os
from scipy.ndimage import map_coordinates, gaussian_filter, distance_transform_edt
from scipy.spatial import cKDTree
from load import *
ZC=2.3                                   # Schnittebene
LO=np.array([-26.,-34.,-32.]);HI=np.array([68.,36.,22.])
_r=np.random.default_rng(3);_L=_r.random((64,64,64)).astype(np.float32)
def noise(p,s,o=0):                      # Wertrauschen 0..1, Wellenlänge s
    q=(p/s+o*17.3)%64;return map_coordinates(_L,[q[...,i].ravel() for i in range(3)],order=1,mode='grid-wrap').reshape(q.shape[:-1])
def snoise(p,s,o=0):
    a=noise(p,s,o);b=noise(p+s*.37,s*.5,o+1);c=noise(p+s*.71,s*.25,o+2);return (a*.55+b*.3+c*.15)
def cells(p,s,seed=1,jit=.9):            # Worley F1,F2
    g=np.random.default_rng(seed);lo=p.reshape(-1,3).min(0)-2*s;n=np.ceil((p.reshape(-1,3).max(0)+2*s-lo)/s).astype(int)
    lo=np.floor(lo/s)*s
    I=np.stack(np.meshgrid(*[np.arange(k+1) for k in n],indexing='ij'),-1).reshape(-1,3)
    # reproduzierbar je Gitterzelle
    K=I+np.round(lo/s).astype(int);h=np.stack([((np.sin((K*[127.1+j*13,311.7+j*7,74.7+j*29]).sum(1)+seed*3.7)*43758.5453)%1) for j in range(3)],1)
    t=cKDTree(lo+(I+.5+(h-.5)*jit)*s);d,i=t.query(p.reshape(-1,3),k=2,workers=-1)
    return d[:,0].reshape(p.shape[:-1]).astype(np.float32),d[:,1].reshape(p.shape[:-1]).astype(np.float32),i[:,0].reshape(p.shape[:-1])
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def step(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
class Curve:
    def __init__(s,pts,n=300):
        from scipy.interpolate import CubicSpline
        pts=np.array(pts,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts[:,:3],axis=0),axis=1))];c=CubicSpline(t,pts);q=c(np.linspace(0,t[-1],n));s.p=q[:,:3];s.r=q[:,3];s.t=cKDTree(s.p);s.u=np.linspace(0,1,n)
    def d(s,p,sq=(1,1,1)):               # Abstand zur Röhrenwand (negativ innen), Parameter u
        d,i=s.t.query(p.reshape(-1,3),workers=-1);return (d-s.r[i]).reshape(p.shape[:-1]).astype(np.float32),s.u[i].reshape(p.shape[:-1]).astype(np.float32)
CANAL=Curve([[-6,-2.6,1.6,6.2],[-2.5,-1.8,.8,5.0],[2,-1,.3,4.5],[9,1.2,-.2,4.0],[18,.8,0,3.9],[23.7,0,0,4.2],[31,-.4,0,4.2]])
TUBE=Curve([[29.5,-1.2,.6,3.0],[33.0,-3.6,.9,1.9],[38.5,-6.0,1.0,1.35],[43.5,-7.4,1.0,1.1],[49,-9.2,1.0,1.15],[54.5,-11.4,1.0,1.5],[62,-14.6,1.0,2.3],[70,-18,1,3.4]])
DN=np.array([1,.2,0])/np.hypot(1,.2)     # Normale der Trommelfellebene (nach innen)
DC=np.array([26.7,0,0])
def ell(p,c,r): q=(p-c)/r;l=np.linalg.norm(q,axis=-1);return ((l-1)*min(r)).astype(np.float32)
def tymp(p):
    # Paukenhöhle: Mesotympanon, Kuppelraum (Attik), Boden, Übergang zum Antrum hinten; innen wölbt das Promontorium vor
    n=(snoise(p,3.2,4)-.5)*.9
    a=ell(p,np.array([28.7,-.3,-.3]),np.array([3.0,5.4,5.0]));b=ell(p,np.array([28.4,5.6,-1.6]),np.array([3.5,3.6,4.8]));c=ell(p,np.array([27.4,6.8,-8.5]),np.array([3.0,2.7,5]))
    d=smin(smin(a,b,1.6),c,1.6);pr=ell(p,np.array([33.3,-1.3,.2]),np.array([3.6,3.0,3.6]));d=smax(d,-pr,1.0)
    return d+n*.5
_cache='/tmp/ear/skin.npz'
def skin_grid():
    if os.path.exists(_cache): z=np.load(_cache);return z['lo'],float(z['h']),z['d']
    v,i,uv=face();E=np.array([.011,-.0106,-.021]);vl=loc(v+E)
    u,inv=np.unique(vl.round(4),axis=0,return_inverse=True);f=inv.ravel()[i];f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])][:,[0,2,1]]
    u,f=igl.loop(u,f,2);h=.4;ax=[np.arange(LO[k],HI[k]+h,h) for k in range(3)];P=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
    near=np.linalg.norm(u-np.array([5,0,0]),axis=1)<120;keep=near[f].any(1);uu,ff,_,_=igl.remove_unreferenced(u,f[keep])
    d2,_,_=igl.point_mesh_squared_distance(P,uu,ff);w=igl.fast_winding_number(u,f,P)
    s=np.where(np.abs(w)>.5,-1,1);d=(np.sqrt(d2)*s).reshape([len(a) for a in ax]).astype(np.float32)
    np.savez(_cache,lo=LO,h=h,d=d);return LO,h,d
_g=None
def skin(p):
    global _g
    if _g is None:_g=skin_grid()
    lo,h,d=_g;q=(p-lo)/h;return map_coordinates(d,[q[...,i].ravel() for i in range(3)],order=1,mode='nearest').reshape(p.shape[:-1])
