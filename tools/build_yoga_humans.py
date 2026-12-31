"""Build clothed lightweight yoga meshes from CC0 MakeHuman assets.
Input folder: base.obj, default.mhskel, default_weights.mhw, asian-* targets.
Only clothing, exposed head/hands, eyes, and styled scalp are exported.
Original asset provenance is in dist/games/yoga/models/NOTICE.txt.
"""
import json, sys, base64
from pathlib import Path
import numpy as np
source=Path(sys.argv[1]); out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
verts=[]; faces=[]; group=''
for line in (source/'base.obj').read_text().splitlines():
    if line.startswith('v '): verts.append([float(x) for x in line.split()[1:4]])
    elif line.startswith('g '): group=line[2:].strip()
    elif line.startswith('f '): faces.append((group,[int(k.split('/')[0])-1 for k in line.split()[1:]]))
V=np.array(verts,dtype=np.float64)
skeleton=json.loads((source/'default.mhskel').read_text())
raw=json.loads((source/'default_weights.mhw').read_text())['weights']
def zone(name):
    side=0 if name.endswith('.R') else 1
    limb=3+side*6
    if name.startswith('upperarm'): return limb
    if name.startswith('lowerarm'): return limb+1
    if name.startswith(('wrist','finger','metacarpal')): return limb+2
    if name.startswith('upperleg'): return limb+3
    if name.startswith('lowerleg'): return limb+4
    if name.startswith(('foot','toe')): return limb+5
    if name.startswith(('root','pelvis','spine05')): return 0
    if name.startswith(('spine','breast','clavicle','shoulder','levator','special')): return 1
    return 2
W=np.zeros((len(V),15))
for bone,data in raw.items():
    for i,w in data: W[i,zone(bone)]+=w
# Clothing weights match the source proxy. Use nearest skinned body vertex for
# any helper vertex lacking weights rather than leaving it behind.
missing=np.where(W.sum(1)<1e-7)[0]
for i in missing:
    j=np.argmin(((V[:13380]-V[i])**2).sum(1));W[i]=W[j]
W[W.sum(1)<1e-7,1]=1
def enc(a,dtype):return base64.b64encode(np.array(a,dtype=dtype).tobytes()).decode()
def rgb(s):return np.array([int(s[i:i+2],16)/255 for i in (0,2,4)])
def fcolor(v,mat,base,skin,shirt,pants,hair,style):
    x,y,z=base
    if mat=='skin':
        # Subtle lips, brows, cheeks and scalp; no oversized cartoon facial geometry.
        c=skin.copy()
        if 6.85<y<7.07 and abs(x)<.42 and z>1.27: c=c*.80+rgb('a45f57')*.20
        if 7.40<y<7.54 and .12<abs(x)<.57 and z>1.12: c=c*.31+hair*.69
        if y>7.60+.12*(z>1.25) or (y>7.25 and z<.63):c=hair
        return c,0
    if mat=='hair':return hair*(.90+.1*np.clip((y-6)/2,0,1)),0
    if mat=='eye':
        # Separate natural-sized eye mesh, warm off-white sclera with brown iris.
        r=((abs(x)-.31)**2+(y-7.28)**2)**.5
        if z>1.31 and r<.115:return rgb('3a2a24'),0
        return rgb('dedbd3'),0
    if y< -7.35:return rgb('c5ccc5'),0
    # Athletic clothes: wide shirt, neck edge, sleeves, long pants.
    # Continuous helper-tights topology avoids exposed anatomy.
    if y<.74 and abs(x)<2.8:
        c=pants if y<.54 else pants*.70
        return c,5
    arm=abs(x)>1.85 and y>1.3
    if arm:
        c=shirt*(.96 if abs(x)>2.6 else 1)
        return c,2 if abs(x)>2.35 else 3
    if y<1.15:return shirt*.87,1
    return shirt,3 if y>4.3 else 1
def export(name,target,skin,shirt,pants,style):
    S=V.copy()
    for line in (source/target).read_text().splitlines():
        if not line or line.startswith('#'):continue
        a=line.split()
        if len(a)==4:S[int(a[0])]+=np.array(list(map(float,a[1:])))
    # Normalize all morph targets to rig-specific height, preserving age proportions.
    y0=S[:13380,1].min();y1=S[:13380,1].max();scale=2.42/(y1-y0)
    S[:,1]-=y0;S*=scale
    # Slightly ease the athletic fabric at waist & hips. The helper proxy is already
    # offset from the skin surface and avoids the anatomical genital helper.
    for i in range(15328,18002):
        x,y,z=V[i]
        if -.4<y<5.3 and abs(x)<1.8:
            S[i,0]*=1.045;S[i,2]*=1.055
    J={k:S[ids].mean(0) for k,ids in skeleton['joints'].items()}
    def bone(b,u='head'):return J[skeleton['bones'][b][u]].tolist()
    joints={'pelvis':bone('spine05'),'neck':bone('neck01'),'head':bone('head'),'sides':[]}
    for side in ['R','L']:
        joints['sides'].append(dict(shoulder=bone('upperarm01.'+side),elbow=bone('lowerarm01.'+side),wrist=bone('wrist.'+side),hip=bone('upperleg01.'+side),knee=bone('lowerleg01.'+side),ankle=bone('foot.'+side)))
    skin,shirt,pants,hair=map(rgb,[skin,shirt,pants,'272524'])
    indexed={}; data=[]; inds=[]; normals=[]
    # Mesh grouping is deliberate: only clothed proxy and genuinely exposed
    # face/hand surfaces; face list excludes all bare torso and genital helpers.
    for g,f in faces:
        base=V[f];center=np.mean(base,axis=0);x,y,z=center
        if g=='helper-tights':mat='fabric'
        elif g=='body':
            # Body face and neck above shirt collar; fingertips past clothing cuffs.
            if y>5.97 or (abs(x)>4.11 and y<2.89):mat='skin'
            else:continue
        elif g in ['helper-l-eye','helper-r-eye']:mat='eye'
        elif g=='helper-hair' and style in ['mom','girl']:
            # Styled hair helper: trim dangling geometry to shoulder or bob length.
            if y<(5.22 if style=='mom' else 4.9) or z>.92 and y<7.65:continue
            mat='hair'
        else:continue
        outface=[]
        for i in f:
            key=(i,mat)
            if key not in indexed:
                c,region=fcolor(S[i],mat,V[i],skin,shirt,pants,hair,style)
                # smooth color, real face normals, 4 strongest deform weights
                ids=np.argsort(W[i])[-4:][::-1];weights=W[i,ids];weights/=max(weights.sum(),1e-8)
                indexed[key]=len(data);data.append([*S[i],*c,*ids,*weights,region]);normals.append([0.,0.,0.])
            outface.append(indexed[key])
        for j in range(1,len(outface)-1):inds.extend([outface[0],outface[j],outface[j+1]])
    D=np.array(data,dtype=np.float32);N=np.array(normals,dtype=np.float32);tri=np.array(inds).reshape(-1,3)
    n=np.cross(D[tri[:,1],:3]-D[tri[:,0],:3],D[tri[:,2],:3]-D[tri[:,0],:3])
    for c in range(3):np.add.at(N,tri[:,c],n)
    N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-6)
    # 18 floats/vertex: pos(3) normal(3) rgb(3) indices(4) weights(4) region(1).
    buf=np.concatenate([D[:,:3],N,D[:,3:]],axis=1)
    assert buf.shape[1]==18 and len(buf)<65536
    result={'vertices':enc(buf,'<f4'),'indices':enc(inds,'<u2'),'indexCount':len(inds),'vertexCount':len(buf),'joints':joints}
    (out/(name+'.json')).write_text(json.dumps(result,separators=(',',':')))
    print(name,'vertices',len(buf),'triangles',len(inds)//3,'joint sample',joints['sides'][0])
export('dad','asian-male-young.target','b8876a','315e50','303b43','dad')
export('mom','asian-female-young.target','bd8c70','b76855','403d49','mom')
export('girl','asian-female-child.target','c99579','857ca6','59546d','girl')
export('boy','asian-male-child.target','c28b69','4e879e','3c5666','boy')
