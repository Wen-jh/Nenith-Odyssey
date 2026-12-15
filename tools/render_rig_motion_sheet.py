#!/usr/bin/env python3
"""Optional CPU-rendered contact sheet of the ACTUAL skinned GLB mesh poses.

Requires numpy + Pillow, does not require Blender or GPU. Uses the GLB's
POSITION/JOINTS_0/WEIGHTS_0 accessors, inverseBindMatrices, glTF animation
tracks and material colors. This is a diagnostic unlit/flat-shaded preview,
NOT a substitute for Blender shaded/rig/IK QA or an accepted art asset.
"""
from __future__ import annotations
import json
import math
import struct
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from build_rig_motion_trials import ROOT, decode_glb, accessor_values

SOURCE = ROOT / 'character/rig_trials/gon-motion-prototype.glb'
OUTPUT = ROOT / 'docs/rig-motion-mesh-contact-sheet-v2.png'


def read_accessor(doc, binary, index):
    a=doc['accessors'][index]
    count=a['count']
    parts={'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    dtype={5126:np.dtype('<f4'),5123:np.dtype('<u2'),5125:np.dtype('<u4'),5121:np.dtype('u1')}[a['componentType']]
    view=doc['bufferViews'][a['bufferView']]
    start=view.get('byteOffset',0)+a.get('byteOffset',0)
    stride=view.get('byteStride',parts*dtype.itemsize)
    if stride == parts*dtype.itemsize:
        output=np.frombuffer(binary,dtype=dtype,count=count*parts,offset=start).reshape(count,parts).copy()
    else:
        output=np.stack([np.frombuffer(binary,dtype=dtype,count=parts,offset=start+stride*i)
                         for i in range(count)])
    if a['type']=='MAT4':
        return output.reshape((count,4,4)).transpose(0,2,1)
    return output


def lerp_or_slerp(a,b,u,is_quat):
    a=np.array(a,dtype=float);b=np.array(b,dtype=float)
    if is_quat and a@b < 0:b=-b
    result=a*(1-u)+b*u
    return result/np.linalg.norm(result) if is_quat else result


def pose_matrix(t,doc,binary,clip):
    nodes=doc['nodes']; local=[]
    for n in nodes:
        local.append({'t':np.array(n.get('translation',[0,0,0]),float),
                      'q':np.array(n.get('rotation',[0,0,0,1]),float)})
    anim=next(a for a in doc['animations'] if a['name']==clip)
    for channel in anim['channels']:
        sampler=anim['samplers'][channel['sampler']]
        timeline=read_accessor(doc,binary,sampler['input'])[:,0]
        values=read_accessor(doc,binary,sampler['output'])
        i=int(np.searchsorted(timeline,t,side='right'))
        if i==0: v=values[0]
        elif i==len(timeline):v=values[-1]
        else:
            u=(t-timeline[i-1])/(timeline[i]-timeline[i-1])
            v=lerp_or_slerp(values[i-1],values[i],u,channel['target']['path']=='rotation')
        local[channel['target']['node']]['q' if channel['target']['path']=='rotation' else 't']=v
    parent={child:i for i,n in enumerate(nodes) for child in n.get('children',[])}
    mats=[]
    for i,n in enumerate(nodes):
        q=local[i]['q'];x,y,z,w=q
        rotation=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],
                           [2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],
                           [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
        m=np.eye(4)
        m[:3,:3]=rotation
        m[:3,3]=local[i]['t']
        if i in parent: m=mats[parent[i]]@m
        mats.append(m)
    skin=doc['skins'][0]
    ibm=read_accessor(doc,binary,skin['inverseBindMatrices'])
    joint_mats=np.stack([mats[j]@ibm[k] for k,j in enumerate(skin['joints'])])
    return joint_mats


def skin_geometry(doc,binary,clip,t):
    joints=pose_matrix(t,doc,binary,clip)
    parts=[]
    for primitive in doc['meshes'][0]['primitives']:
        a=primitive['attributes']
        xyz=read_accessor(doc,binary,a['POSITION']).astype(float)
        joint_ix=read_accessor(doc,binary,a['JOINTS_0']).astype(int)
        weights=read_accessor(doc,binary,a['WEIGHTS_0']).astype(float)
        verts=np.column_stack([xyz,np.ones(len(xyz))])
        transformed=np.zeros((len(xyz),3),float)
        for i in range(4):
            if weights[:,i].max()<1e-10:continue
            matrices=joints[joint_ix[:,i]]
            target=np.einsum('nij,nj->ni',matrices,verts)
            transformed+=target[:,:3]*weights[:,i,None]
        indices=read_accessor(doc,binary,primitive['indices']).astype(int).reshape(-1,3)
        m=doc['materials'][primitive['material']]
        base=m['pbrMetallicRoughness'].get('baseColorFactor',[.8,.8,.8,1])
        parts.append((transformed,indices,base))
    return parts


def contact_frame(parts, width=390, height=390):
    all_positions=np.concatenate([p[0] for p in parts])
    # M2 preview normalization to a tentative teen height; not a unit conversion.
    minz,maxz=np.min(all_positions[:,2]),np.max(all_positions[:,2])
    span=maxz-minz
    assert 1.0 < span < 6.0, 'deformed or inverted skinned mesh pose'
    tentative_height=1.47
    fac=tentative_height/span
    scl=min(width/3.7,(height-48)/2.55,128)
    center=width*.48
    bottom=height-50
    canvas=Image.new('RGB',(width,height),(249,243,227))
    pen=ImageDraw.Draw(canvas)
    pen.ellipse([center-40,bottom-13,center+40,bottom+1],fill=(210,207,183))
    for i in range(-3,4):
        y=bottom+(i*.22)*scl
        pen.line([(0,y),(width,y)],fill=(223,218,201),width=1)
    # Draw metric doorway as independently sized reference.
    doorx=center+115
    ytop=bottom-2.16*scl
    pen.line([(doorx-45,bottom),(doorx-45,ytop),(doorx+45,ytop),(doorx+45,bottom)],fill=(164,107,79),width=6)
    triangles=[]
    light=np.array([-.35,-.65,.92]);light/=np.linalg.norm(light)
    for coords,inds,material in parts:
        posed=coords.copy()
        posed[:,2]=(posed[:,2]-minz)*fac
        posed[:,:2]*=fac
        px=np.column_stack([center+(posed[:,0]-posed[:,1]*.28)*scl,
                            bottom-posed[:,2]*scl+(posed[:,0]+posed[:,1])*.1*scl])
        for a,b,c in inds:
            tr=posed[[a,b,c]]
            normal=np.cross(tr[1]-tr[0],tr[2]-tr[0]); nlen=np.linalg.norm(normal)
            if nlen < 1e-10:continue
            brightness=.73+.27*max(0,float((normal/nlen)@light))
            color=tuple(max(0,min(255,round(255*x*brightness))) for x in material[:3])
            xy=[tuple(float(v) for v in px[i]) for i in (a,b,c)]
            triangles.append((float(np.mean(tr[:,1])),xy,color))
    for _,xy,color in sorted(triangles,key=lambda t:-t[0]):
        pen.polygon(xy,fill=color)
    return canvas


def main():
    raw=SOURCE.read_bytes()
    doc,binary=decode_glb(raw)
    clips=['turn','interact','hurt']
    stages=[('START',0.0),('PEAK',None)]
    sheet=Image.new('RGB',(2*420,3*448),(251,246,233))
    pen=ImageDraw.Draw(sheet)
    for row,name in enumerate(clips):
        peak={'turn':.42,'interact':.63,'hurt':.34}[name]
        for col,(title,t) in enumerate(stages):
            time=t if t is not None else peak
            geometry=skin_geometry(doc,binary,name,time)
            tile=contact_frame(geometry)
            ox=col*420+15;oy=row*448+42
            sheet.paste(tile,(ox,oy))
            pen.text((ox,oy-26),f'{name.upper()} / {title} / {time:.2f}s',fill=(28,72,78))
            pen.text((ox,oy+395),'REAL SKINNED GLB MESH / NOT APPROVED',fill=(141,98,82))
    sheet.save(OUTPUT,format='PNG',optimize=True)
    print('PASS actual skinned GLB pose render:',OUTPUT.relative_to(ROOT),f'{OUTPUT.stat().st_size} bytes')

if __name__=='__main__':main()
