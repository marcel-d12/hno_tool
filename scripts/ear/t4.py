from rig import *;from bl import *
s=reset(8,(1280,1280));s.render.film_transparent=True;a,b=RL['R_MALLEUS'];a,b=igl.loop(a,b,1);q=rig(a);k=(q[:,1]<3.7);mesh('m',q,b[k[b].all(1)],mat=mat('m',(1,1,1)));cam((0,0,80),(0,0,0),ortho=10.5);render('/tmp/ear/mall.png')
