import json,base64,numpy as np
R='/home/claude/hno_tool/models/'
A=np.array([0.071,1.581,-0.010]);B=np.array([[-.937,0,.349],[0,1,0],[.349,0,.937]])
def loc(p): return ((p-A)@B.T)*1000
def b(s,t): return np.frombuffer(base64.b64decode(s),t)
def real():
    m=json.load(open(R+'real.json'));o={}
    for k,p in m['parts'].items():
        v=np.array(p['min'])+b(p['pos'],np.uint16).reshape(-1,3)*np.array(p['scale'])
        i=b(p['idx'],np.uint32 if p['w']==4 else np.uint16).reshape(-1,3).astype(int)
        o[k]=(loc(v),i[:,[0,2,1]])
    return o
def face():
    f=json.load(open(R+'face.json'))
    v=b(f['pos'],np.float32).reshape(-1,3)*0.040+np.array([0,1.546,0.001]);i=b(f['idx'],np.uint16).reshape(-1,3).astype(int);uv=b(f['uv'],np.float32).reshape(-1,2)
    for k in('color','normal'):
        h,d=f[k].split(',',1);open(f'/tmp/ear/face_{k}.'+('jpg' if 'jpeg' in h else 'png' if 'png' in h else 'webp'),'wb').write(base64.b64decode(d))
    return v,i,uv
def parts(rx):
    import re
    m=json.load(open(R+'head.json'));raw=open(R+'head.bin','rb').read();o={}
    for p in m['parts']:
        if re.search(rx,p['name']):
            q=np.frombuffer(raw,np.uint16,p['v']*3,p['po']).reshape(-1,3);v=np.array(m['min'])+q*np.array(m['scale'])
            i=np.frombuffer(raw,np.uint32 if p['w']==4 else np.uint16,p['i'],p['io']).reshape(-1,3).astype(int);o[p['name']]=(v,i)
    return o
