import numpy as np,json,base64
b64=lambda a:base64.b64encode(a.tobytes()).decode()
def pack(v,f,uv=None,n=None):
    lo=v.min(0);sc=(v.max(0)-lo)/65535;o=dict(min=[round(float(x),5) for x in lo],scale=[float(x) for x in sc],pos=b64(np.round((v-lo)/sc).astype('<u2')),w=2 if len(v)<65536 else 4)
    o['idx']=b64(f.astype('<u2' if o['w']==2 else '<u4'))
    if uv is not None:o['uv']=b64(np.round(np.clip(uv,0,1)*65535).astype('<u2'))
    if n is not None:o['nrm']=b64(np.round(np.nan_to_num(n)*127).astype('i1'))
    return o
