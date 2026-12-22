from block import *
YR=np.array([-DN[1],DN[0],0]);YR/=np.linalg.norm(YR)
def rig(p): q=p-DC;return np.stack([q[...,2],q@YR,-(q@DN)],-1)
def unrig(q): return DC+q[...,0:1]*np.array([0,0,1.])+q[...,1:2]*YR-q[...,2:3]*DN
