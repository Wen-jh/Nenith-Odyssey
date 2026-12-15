"""Asset-level validation for the deterministic 3D skeletal pipeline."""
import json
import math
from pathlib import Path
import struct
import sys
import numpy as np
from PIL import Image
from build_studio import CAST,OUT,BNAMES,pose,global_pose

results={'characters':0,'glb_animations':0,'atlas_frames':0,'bones_per_model':0,
         'maximum_limb_length_error':0,'highest_support_ankle_z':0,'frames_touching_cell_edge':0}
for name in CAST:
    binary=(OUT/(name+'.glb')).read_bytes()
    magic,version,declared=struct.unpack_from('<III',binary,0)
    assert magic==0x46546c67 and version==2 and declared==len(binary),(name,'glb invalid')
    n,chunk=struct.unpack_from('<I4s',binary,12)
    assert chunk==b'JSON'
    gltf=json.loads(binary[20:20+n])
    assert len(gltf['skins'])==1
    assert len(gltf['skins'][0]['joints'])==len(BNAMES)==17
    assert {a['name'] for a in gltf['animations']}=={'idle','walk','run'}
    for item in gltf['meshes'][0]['primitives']:
        assert {'POSITION','NORMAL','JOINTS_0','WEIGHTS_0'} <= item['attributes'].keys()
    results['bones_per_model']=len(BNAMES)
    results['glb_animations']+=len(gltf['animations'])
    im=Image.open(OUT/(name+'.webp')).convert('RGBA')
    assert im.size==(92*8,132*17),(name,'atlas wrong dimensions')
    for direction in range(8):
        for row in range(17):
            image=im.crop((direction*92,row*132,(direction+1)*92,(row+1)*132))
            alpha=image.getchannel('A')
            bounds=alpha.getbbox()
            assert bounds,(name,direction,row,'invisible frame')
            if bounds[0]<=0 or bounds[1]<=0 or bounds[2]>=92 or bounds[3]>=132:
                results['frames_touching_cell_edge']+=1
            results['atlas_frames']+=1
    results['characters']+=1

for action in ['idle','walk','run']:
    for sample in range(192):
        phi=sample*math.tau/192
        trans,rot=pose(action,phi)
        transforms=global_pose(trans,rot)
        for side in ('L','R'):
            hip=transforms['Thigh.'+side][:3,3]
            knee=transforms['Shin.'+side][:3,3]
            ankle=transforms['Foot.'+side][:3,3]
            err=max(abs(np.linalg.norm(knee-hip)-.50),abs(np.linalg.norm(ankle-knee)-.52))
            results['maximum_limb_length_error']=max(results['maximum_limb_length_error'],float(err))
            assert err<1e-7,(action,sample,side,err)
            assert -0.02<ankle[2]<.40,(action,sample,side,ankle)
            if action!='idle' and math.sin(phi+(math.pi if side=='R' else 0))<=0:
                results['highest_support_ankle_z']=max(results['highest_support_ankle_z'],float(ankle[2]))
assert results['frames_touching_cell_edge']==0,results
assert results['highest_support_ankle_z']<.16,results
print(json.dumps(results,indent=2))
