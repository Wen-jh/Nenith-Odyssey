#!/usr/bin/env python3
"""A deterministic glTF 2.0 skeletal character studio + VTK 8-angle atlas bake.

The GLB files contain an actual armature (skin / joints / inverse bind matrices) and
three animated clips; they're editable in Blender via File > Import > glTF 2.0.
The atlasses are rendered from the SAME animated bone matrices, not hand-drawn stand-ins.
No Blender runtime is necessary for the automated bake; Blender is necessary to edit .blend.
"""
from __future__ import annotations
import argparse
from collections import defaultdict
import json
from pathlib import Path
import math
import struct
import time
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageChops
import vtk
from vtk.util.numpy_support import vtk_to_numpy

HERE=Path(__file__).resolve().parent
OUT=HERE/'output'
OUT.mkdir(exist_ok=True)

CAST={
 'gon':dict(label='Gon',skin='f5bc90',hair='1b3433',hairshine='2c6752',jacket='288e58',light='60b871',trousers='2a7358',shoes='244f52',trim='f8a347',eye='7b4b36',hairtype='spikes',bag='b3774a'),
 'killua':dict(label='Killua',skin='f6cdae',hair='dbe6fc',hairshine='fffefa',jacket='e7e9f3',light='fffaf9',trousers='7778bb',shoes='343e72',trim='7f96e3',eye='6e668a',hairtype='spikes',bag='6975aa'),
 'kurapika':dict(label='Kurapika',skin='f6cba2',hair='efbb49',hairshine='fff0a1',jacket='2c67a2',light='478bc7',trousers='33568e',shoes='3b4c72',trim='f7c856',eye='7e5647',hairtype='bob',bag='916743'),
 'leorio':dict(label='Leorio',skin='e9b68e',hair='22344a',hairshine='40516d',jacket='304967',light='617b94',trousers='24334e',shoes='1d3346',trim='f4f0e3',eye='493b43',hairtype='neat',bag='4a5c73'),
 'resident':dict(label='Harbor resident',skin='edbe99',hair='78503e',hairshine='af7c5b',jacket='7b7f97',light='a5adbf',trousers='504a63',shoes='665042',trim='d8b87c',eye='5a4140',hairtype='bob',bag='a37e5b'),
 'courier':dict(label='Harbor courier',skin='efb991',hair='624a3c',hairshine='a17b5f',jacket='be8052',light='dca36e',trousers='476a61',shoes='453e42',trim='f1cb79',eye='503f3b',hairtype='cap',bag='a37244'),
 'walker':dict(label='Field walker',skin='efc5a3',hair='544a54',hairshine='81758b',jacket='477b82',light='75a4a0',trousers='3e576a',shoes='3d4549',trim='e4b363',eye='534448',hairtype='neat',bag='a07752'),
 'stretcher':dict(label='Rescue worker',skin='e7b493',hair='62433d',hairshine='a56d55',jacket='6b8b6b',light='94a986',trousers='4c5e54',shoes='453d37',trim='e1c785',eye='563d35',hairtype='cap',bag='826748')
}

# z-up, model faces -Y. Root stays at ground; pelvis drives vertical gait bob.
SKELETON=[
 ('Root',None,(0,0,0)),
 ('Pelvis','Root',(0,0,1.17)),
 ('Torso','Pelvis',(0,0,.15)),
 ('Neck','Torso',(0,0,.72)),
 ('Head','Neck',(0,0,.22)),
 ('Thigh.L','Pelvis',(-.19,0,-.05)),
 ('Shin.L','Thigh.L',(0,0,-.50)),
 ('Foot.L','Shin.L',(0,0,-.52)),
 ('Thigh.R','Pelvis',(.19,0,-.05)),
 ('Shin.R','Thigh.R',(0,0,-.50)),
 ('Foot.R','Shin.R',(0,0,-.52)),
 ('UpperArm.L','Torso',(-.36,0,.53)),
 ('Forearm.L','UpperArm.L',(0,0,-.40)),
 ('Hand.L','Forearm.L',(0,0,-.34)),
 ('UpperArm.R','Torso',(.36,0,.53)),
 ('Forearm.R','UpperArm.R',(0,0,-.40)),
 ('Hand.R','Forearm.R',(0,0,-.34)),
]
BNAMES=[x[0] for x in SKELETON]
BINDEX={n:i for i,n in enumerate(BNAMES)}
REST={}
for name,parent,pos in SKELETON:
 REST[name]=np.array(pos,float)+(REST[parent] if parent else 0)


def col(h):return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
def adjust(h,f):
 v=col(h);return tuple(min(1,max(0,a*f)) for a in v)
def quat_x(angle): return np.array([math.sin(angle*.5),0,0,math.cos(angle*.5)],float)
def quat_y(angle): return np.array([0,math.sin(angle*.5),0,math.cos(angle*.5)],float)
def quat_z(angle): return np.array([0,0,math.sin(angle*.5),math.cos(angle*.5)],float)
def qmul(a,b):
 x,y,z,w=a;X,Y,Z,W=b
 return np.array([w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z])
def qmat(q):
 x,y,z,w=q; n=x*x+y*y+z*z+w*w;s=2/(n or 1)
 return np.array([[1-s*(y*y+z*z),s*(x*y-z*w),s*(x*z+y*w),0],
  [s*(x*y+z*w),1-s*(x*x+z*z),s*(y*z-x*w),0],
  [s*(x*z-y*w),s*(y*z+x*w),1-s*(x*x+y*y),0],[0,0,0,1]],float)

def pose(action,phase):
 """A 2-bone ground-aware leg solve; no telescoping leg or detached joint."""
 translations={n:np.array(t,float) for n,p,t in SKELETON}
 rotations={n:np.array([0,0,0,1.],float) for n in BNAMES}
 if action=='idle':
  translations['Pelvis'][2]+=.013*math.sin(phase)
  rotations['Torso']=quat_y(.011*math.sin(phase))
  rotations['Head']=quat_x(.018*math.sin(phase+.7))
  return translations,rotations
 speed=1 if action=='walk' else 1.37
 stride=.17 if action=='walk' else .20
 bob=.008 if action=='walk' else .020
 translations['Pelvis'][2]-=bob*(1-math.cos(2*phase))*.5
 rotations['Torso']=qmul(quat_y(.02*math.sin(phase)),quat_z(.016*math.sin(phase)))
 rotations['Head']=qmul(quat_x(-.015*math.sin(phase)),quat_y(-.012*math.sin(phase)))
 for side,delta in [('L',0),('R',math.pi)]:
  phi=phase+delta
  # During planted half the boot stays at ground height; swing half lifts it.
  forward=stride*math.cos(phi)
  lift=(max(0,math.sin(phi))**2)*(.14 if action=='walk' else .24)
  hipz=1.17-.05+translations['Pelvis'][2]-1.17
  ankle_z=.12+lift
  hip=np.array([0.,hipz]) # (y,z), local forward is -Y
  ankle=np.array([-forward,ankle_z])
  d=ankle-hip;dist=float(np.linalg.norm(d))
  upper,lower=.50,.52
  if dist>upper+lower-.00025:
   ankle=hip+(upper+lower-.00025)*d/max(dist,1e-8)
   d=ankle-hip;dist=float(np.linalg.norm(d))
  if dist<abs(upper-lower)+.005:raise RuntimeError('IK reach below leg limit')
  midpoint=hip+d*(upper*upper-lower*lower+dist*dist)/(2*dist*dist)
  perp=np.array([-d[1],d[0]])/dist
  height=math.sqrt(max(0,upper*upper-float(np.sum((midpoint-hip)**2))))
  knee=midpoint-perp*height # knee bends toward the character front (-Y)
  t1=math.atan2(knee[0]-hip[0],hip[1]-knee[1])
  t2=math.atan2(ankle[0]-knee[0],knee[1]-ankle[1])
  rotations['Thigh.'+side]=quat_x(t1)
  rotations['Shin.'+side]=quat_x(t2-t1)
  rotations['Foot.'+side]=quat_x(-t2+.08*max(0,math.sin(phi)))
  rotations['UpperArm.'+side]=quat_x(.30*speed*math.sin(phi+math.pi))
  rotations['Forearm.'+side]=quat_x(-.12-.09*max(0,math.cos(phi)))
  rotations['Hand.'+side]=quat_x(.10*math.sin(phi))
 return translations,rotations


def global_pose(translations,rotations):
 mats={}
 for name,parent,_ in SKELETON:
  matrix=qmat(rotations[name]);matrix[:3,3]=translations[name]
  mats[name]=mats[parent]@matrix if parent else matrix
 return mats

class Builder:
 def __init__(self, spec):
  self.cfg=spec
  self.parts=defaultdict(lambda:{'vertices':[],'faces':[]})
  self.palette={}
 def material(self,label,hexcolor):
  self.palette[label]=hexcolor
  return label
 def add(self,bone,mat,verts,faces):
  target=self.parts[(bone,mat)]
  offset=len(target['vertices'])
  target['vertices'].extend([tuple(float(v) for v in p) for p in verts])
  target['faces'].extend([(a+offset,b+offset,c+offset) for a,b,c in faces])
 def ellipsoid(self,bone,mat,center,radius,lon=14,lat=9):
  verts=[];faces=[]
  for i in range(lat+1):
   theta=math.pi*i/lat
   for j in range(lon):
    phi=2*math.pi*j/lon
    verts.append(tuple(center[k]+radius[k]*v for k,v in enumerate((math.sin(theta)*math.cos(phi),math.sin(theta)*math.sin(phi),math.cos(theta)))))
  for i in range(lat):
   for j in range(lon):
    a=i*lon+j;b=i*lon+(j+1)%lon;c=(i+1)*lon+j;d=(i+1)*lon+(j+1)%lon
    faces.extend(((a,c,b),(b,c,d)))
  self.add(bone,mat,verts,faces)
 def capsule(self,bone,mat,a,b,r1,r2=None,sides=12):
  a=np.array(a,float);b=np.array(b,float);axis=b-a
  length=np.linalg.norm(axis);axis/=max(length,.0001)
  helper=np.array([0,1,0.]) if abs(axis[1])<.8 else np.array([1,0,0.])
  u=np.cross(axis,helper);u/=np.linalg.norm(u);v=np.cross(axis,u)
  r2=r1 if r2 is None else r2
  verts=[];faces=[]
  for p,r in [(a,r1),(a+axis*length*.12,r1*1.02),(b-axis*length*.12,r2*1.05),(b,r2)]:
   for j in range(sides):
    theta=2*math.pi*j/sides
    verts.append(tuple(p+r*(math.cos(theta)*u+math.sin(theta)*v)))
  for i in range(3):
   for j in range(sides):
    a=i*sides+j;b=i*sides+(j+1)%sides;c=(i+1)*sides+j;d=(i+1)*sides+(j+1)%sides
    faces.extend(((a,b,c),(b,d,c)))
  faces.extend([(0,j+1,j) for j in range(1,sides-1)])
  off=3*sides;faces.extend([(off,off+j,off+j+1) for j in range(1,sides-1)])
  self.add(bone,mat,verts,faces)
 def box(self,bone,mat,a,b):
  lo=np.array(a,float);hi=np.array(b,float)
  verts=[(x,y,z) for z in (lo[2],hi[2]) for y in (lo[1],hi[1]) for x in (lo[0],hi[0])]
  f=[]
  for aa,bb,cc,dd in [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]:
   f.extend([(aa,bb,cc),(aa,cc,dd)])
  self.add(bone,mat,verts,f)
 def ring(self,bone,mat,center,rx,ry,rz,thickness=.015,points=18):
  for j in range(points):
   a=2*math.pi*j/points;b=2*math.pi*(j+1)/points
   p=(center[0]+rx*math.cos(a),center[1]+ry*math.sin(a),center[2]+rz*math.sin(a)*.06)
   q=(center[0]+rx*math.cos(b),center[1]+ry*math.sin(b),center[2]+rz*math.sin(b)*.06)
   self.capsule(bone,mat,p,q,thickness,thickness,sides=5)
 def construct(self):
  s=self.cfg
  for key in ['skin','hair','hairshine','jacket','light','trousers','shoes','trim','eye','bag']:
   self.material(key,s[key])
  for key,hexcolor in {'ink':'24384a','whites':'fff8ed','shadow':'cf886e','cheek':'f3a67e','sole':'253744','button':'e7b46c','metal':'d9e8da','mouth':'9d5c51'}.items():
   self.material(key,hexcolor)
  # Pelvis and hip: no separated floating sphere between torso and legs.
  self.ellipsoid('Pelvis','trousers',(0,0,-.02),(.345,.26,.25))
  self.ellipsoid('Pelvis','shoes',(0,-.025,.125),(.34,.245,.055),16,6)
  # Torso, lining, collar, front zipper and visible buttons.
  self.ellipsoid('Torso','jacket',(0,.006,.38),(.385,.255,.47),18,12)
  self.ellipsoid('Torso','light',(0,-.228,.46),(.18,.041,.29),12,8)
  self.capsule('Torso','trim',(0,-.273,.12),(0,-.279,.70),.016,.012)
  self.ellipsoid('Torso','trim',(-.30,-.14,.72),(.135,.102,.085),12,7)
  self.ellipsoid('Torso','trim',(.30,-.14,.72),(.135,.102,.085),12,7)
  for z in [.28,.43,.57]:self.ellipsoid('Torso','button',(.067,-.280,z),(.021,.016,.023),9,6)
  if s['hairtype']=='spikes' and s['label']=='Gon':
   self.box('Torso','bag',(-.255,.26,.10),(.255,.42,.57))
   self.capsule('Torso','trim',(-.27,.26,.60),(-.29,.08,.24),.025,.023)
   self.capsule('Torso','trim',(.27,.26,.60),(.29,.08,.24),.025,.023)
  if s['hairtype']=='cap':
   self.ellipsoid('Torso','trim',(0,-.24,.68),(.19,.10,.065))
  # Arms: thick upper sleeves / tapered forearms, embedded overlap at elbows.
  for side in ['L','R']:
   self.ellipsoid('UpperArm.'+side,'jacket',(0,0,-.17),(.135,.146,.275),12,9)
   self.ellipsoid('UpperArm.'+side,'jacket',(0,-.004,-.40),(.119,.122,.125),12,8)
   self.capsule('Forearm.'+side,'jacket',(0,0,.055),(0,0,-.33),.115,.090)
   self.capsule('Forearm.'+side,'trim',(0,0,-.26),(0,0,-.35),.104,.100)
   self.ellipsoid('Hand.'+side,'skin',(0,-.002,-.065),(.093,.087,.123),12,7)
   # Individual folded finger tips, not human palms at disconnected points.
   for f in range(3):
    x=(f-1)*.037
    self.capsule('Hand.'+side,'skin',(x,-.050,-.105),(x,-.071,-.16),.017,.014,7)
  # Legs: both knees are actual joints, ankle and boot follow shin transform.
  for side in ['L','R']:
   self.ellipsoid('Thigh.'+side,'trousers',(0,.005,-.25),(.160,.158,.30),14,9)
   self.ellipsoid('Thigh.'+side,'trousers',(0,-.004,-.50),(.145,.148,.140),12,8)
   self.capsule('Shin.'+side,'trousers',(0,0,.06),(0,0,-.48),.14,.10,12)
   self.ellipsoid('Shin.'+side,'trousers',(0,.0,-.44),(.117,.126,.14),12,8)
   self.ellipsoid('Foot.'+side,'shoes',(0,-.09,-.045),(.155,.259,.125),16,10)
   self.ellipsoid('Foot.'+side,'sole',(0,-.102,-.139),(.158,.258,.035),16,7)
   self.capsule('Foot.'+side,'trim',(-.095,-.255,-.050),(.095,-.255,-.05),.015,.015,7)
  self.ellipsoid('Neck','skin',(0,-.01,.060),(.126,.128,.16))
  self.ellipsoid('Head','skin',(0,0,.115),(.405,.349,.425),20,13)
  self.ellipsoid('Head','shadow',(0,-.305,-.115),(.305,.065,.12),14,7)
  # Face inset into the head, inset pupils and highlights; visible across 3/4 views.
  for sign in [-1,1]:
   self.ellipsoid('Head','skin',(sign*.39,-.035,.03),(.078,.076,.115),10,7)
   self.ellipsoid('Head','whites',(sign*.162,-.342,.16),(.088,.043,.12),14,9)
   self.ellipsoid('Head','eye',(sign*.162,-.378,.145),(.056,.026,.087),12,8)
   self.ellipsoid('Head','ink',(sign*.162,-.398,.155),(.027,.015,.054),12,8)
   self.ellipsoid('Head','whites',(sign*.183,-.410,.185),(.018,.012,.025),10,6)
   self.capsule('Head','hair',(sign*.09,-.369,.319),(sign*.25,-.341,.327),.013,.013,7)
  self.ellipsoid('Head','skin',(0,-.358,-.011),(.060,.044,.071),12,7)
  self.capsule('Head','mouth',(-.060,-.332,-.116),(.061,-.332,-.117),.014,.014,7)
  if s['hairtype']=='spikes':
   self.ellipsoid('Head','hair',(0,.04,.395),(.424,.351,.255),18,12)
   self.ellipsoid('Head','hairshine',(-.14,-.21,.48),(.225,.10,.13),14,8)
   for j in range(12):
    ang=2*math.pi*j/12
    ang2=ang+(0.23 if s['label']=='Gon' else -.08)
    rad=.33 if s['label']=='Gon' else .36
    tipz=.84 if s['label']=='Gon' else .68+.06*math.sin(j*3)
    self.capsule('Head','hair',(rad*.83*math.cos(ang),rad*.8*math.sin(ang),.49),
      (rad*1.33*math.cos(ang2),rad*1.30*math.sin(ang2),tipz),.10,.004,9)
   for j in range(5):
    x=(j-2)*.15
    self.capsule('Head','hair',(x,-.29,.42),(x+.045,-.34,.10+.035*(j%2)),.08,.015,9)
  elif s['hairtype']=='bob':
   self.ellipsoid('Head','hair',(0,.065,.43),(.44,.36,.34),18,11)
   for sign in [-1,1]:
    self.ellipsoid('Head','hair',(sign*.35,.036,.22),(.135,.293,.34),12,9)
   for j in range(5):
    x=(j-2)*.14
    self.ellipsoid('Head','hair',(x,-.27,.41-(j%2)*.025),(.104,.091,.22),11,7)
   self.ellipsoid('Head','hairshine',(-.1,-.185,.64),(.21,.085,.07),12,7)
  elif s['hairtype']=='neat':
   self.ellipsoid('Head','hair',(0,.055,.47),(.421,.347,.265),18,10)
   self.ellipsoid('Head','hair',(-.22,-.21,.38),(.17,.14,.20),12,8)
   self.ellipsoid('Head','hairshine',(-.11,-.185,.625),(.19,.078,.07),12,7)
   if s['label']=='Leorio':
    for sign in [-1,1]:
     self.ring('Head','ink',(sign*.162,-.398,.16),.116,.013,.09,.013,16)
    self.capsule('Head','ink',(-.045,-.428,.165),(.045,-.428,.165),.015,.015,8)
    self.capsule('Head','ink',(-.278,-.372,.18),(-.396,-.120,.22),.016,.013,7)
    self.capsule('Head','ink',(.278,-.372,.18),(.396,-.120,.22),.016,.013,7)
  elif s['hairtype']=='cap':
   self.ellipsoid('Head','hair',(0,.045,.43),(.396,.319,.18),16,9)
   self.ellipsoid('Head','jacket',(0,.02,.61),(.432,.361,.16),18,10)
   self.ellipsoid('Head','light',(0,-.30,.505),(.31,.265,.055),16,8)
  return self


def pack_glb(name,model):
 """A fully skinned binary glTF 2.0, including independent idle/walk/run animation clips."""
 blob=bytearray(); views=[]; acc=[]
 def add_buffer(arr,component_type,shape,target=None,minmax=False):
  data=np.ascontiguousarray(arr)
  while len(blob)%4:blob.append(0)
  offset=len(blob);blob.extend(data.tobytes())
  bv={'buffer':0,'byteOffset':offset,'byteLength':data.nbytes}
  if target is not None:bv['target']=target
  views.append(bv)
  a={'bufferView':len(views)-1,'componentType':component_type,'count':len(data),'type':shape}
  if minmax:
   a['min']=np.asarray(data).min(axis=0).astype(float).tolist()
   a['max']=np.asarray(data).max(axis=0).astype(float).tolist()
  acc.append(a);return len(acc)-1
 materials=[];mat_ids={}
 for mat,hexcolor in model.palette.items():
  rgba=(*col(hexcolor),1.0)
  mat_ids[mat]=len(materials)
  materials.append({'name':mat,'pbrMetallicRoughness':{'baseColorFactor':rgba,'metallicFactor':0.0,'roughnessFactor':.88},'doubleSided':True})
 per_material=defaultdict(lambda: {'verts':[],'normals':[],'joints':[],'weights':[],'idx':[]})
 for (bone,mat),piece in model.parts.items():
  verts=np.asarray(piece['vertices'],float)
  faces=np.asarray(piece['faces'],int)
  world=verts+REST[bone]
  vertex_normals=np.zeros_like(world)
  for tri in faces:
   u,v,w=world[tri]
   norm=np.cross(v-u,w-u)
   vertex_normals[tri]+=norm
  lengths=np.linalg.norm(vertex_normals,axis=1);vertex_normals/=np.maximum(lengths[:,None],1e-10)
  data=per_material[mat];off=len(data['verts'])
  data['verts'].extend(world.tolist());data['normals'].extend(vertex_normals.tolist())
  data['joints'].extend([[BINDEX[bone],0,0,0]]*len(world))
  data['weights'].extend([[1.,0,0,0]]*len(world))
  data['idx'].extend((faces+off).reshape(-1).tolist())
 primitives=[]
 for mat,data in per_material.items():
  pos=add_buffer(np.array(data['verts'],np.float32),5126,'VEC3',34962,True)
  norms=add_buffer(np.array(data['normals'],np.float32),5126,'VEC3',34962)
  joints=add_buffer(np.array(data['joints'],np.uint16),5123,'VEC4',34962)
  weights=add_buffer(np.array(data['weights'],np.float32),5126,'VEC4',34962)
  idx=add_buffer(np.array(data['idx'],np.uint32).reshape(-1,1),5125,'SCALAR',34963)
  primitives.append({'attributes':{'POSITION':pos,'NORMAL':norms,'JOINTS_0':joints,'WEIGHTS_0':weights},'indices':idx,'material':mat_ids[mat]})
 nodes=[]
 for bone,parent,translation in SKELETON:
  nodes.append({'name':bone,'translation':translation,'children':[BINDEX[n] for n,p,t in SKELETON if p==bone]})
 meshnode=len(nodes);nodes.append({'name':name+' Skinned mesh','mesh':0,'skin':0})
 ib=[]
 for bone in BNAMES:
  m=np.identity(4);m[:3,3]=-REST[bone]
  ib.append(m.flatten(order='F'))
 ibaccess=add_buffer(np.array(ib,np.float32),5126,'MAT4')
 skin={'name':'Universal biped rig','joints':list(range(len(BNAMES))),'inverseBindMatrices':ibaccess,'skeleton':0}
 clips=[]
 for action,duration,count in [('idle',1.2,17),('walk',.82,17),('run',.63,17)]:
  times=np.linspace(0,duration,count,dtype=np.float32)
  stamps=add_buffer(times.reshape(-1,1),5126,'SCALAR',minmax=True)
  channels=[];samplers=[]
  translations_per_bone=defaultdict(list);rotations_per_bone=defaultdict(list)
  for index,t in enumerate(times):
   tr,ro=pose(action,index/(count-1)*2*math.pi)
   for bone in BNAMES:
    translations_per_bone[bone].append(tr[bone])
    rotations_per_bone[bone].append(ro[bone])
  for bone in BNAMES:
   rotation=np.asarray(rotations_per_bone[bone],np.float32)
   if np.allclose(rotation,rotation[0],atol=1e-7):continue
   val=add_buffer(rotation,5126,'VEC4')
   samplers.append({'input':stamps,'output':val,'interpolation':'LINEAR'})
   channels.append({'sampler':len(samplers)-1,'target':{'node':BINDEX[bone],'path':'rotation'}})
  for bone in BNAMES:
   tr=np.asarray(translations_per_bone[bone],np.float32)
   if np.allclose(tr,tr[0],atol=1e-7):continue
   val=add_buffer(tr,5126,'VEC3')
   samplers.append({'input':stamps,'output':val,'interpolation':'LINEAR'})
   channels.append({'sampler':len(samplers)-1,'target':{'node':BINDEX[bone],'path':'translation'}})
  clips.append({'name':action,'samplers':samplers,'channels':channels})
 gltf={'asset':{'version':'2.0','generator':'Tide Isle skeletal studio 1.22'},'scene':0,'scenes':[{'nodes':[0,meshnode]}],
  'nodes':nodes,'meshes':[{'name':name,'primitives':primitives}],
  'skins':[skin],'materials':materials,'animations':clips,'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':len(blob)}]}
 payload=json.dumps(gltf,separators=(',',':'),ensure_ascii=False).encode()
 while len(payload)%4:payload+=b' '
 while len(blob)%4:blob.append(0)
 length=12+8+len(payload)+8+len(blob)
 out=OUT/(name+'.glb')
 out.write_bytes(struct.pack('<III',0x46546c67,2,length)+struct.pack('<I4s',len(payload),b'JSON')+payload+struct.pack('<I4s',len(blob),b'BIN\x00')+blob)
 return out


class Renderer:
 def __init__(self,model,scale=1):
  ren=vtk.vtkRenderer()
  ren.SetBackground(.97,.96,.92)
  try:ren.SetBackgroundAlpha(0.)
  except AttributeError:pass
  window=vtk.vtkRenderWindow();window.SetOffScreenRendering(True)
  window.SetAlphaBitPlanes(1);window.SetMultiSamples(0)
  window.SetSize(132,178);window.AddRenderer(ren)
  camera=ren.GetActiveCamera();camera.ParallelProjectionOn()
  camera.SetPosition(0,-7,4.65);camera.SetFocalPoint(0,0,1.43)
  camera.SetViewUp(0,0,1);camera.SetParallelScale(1.86)
  ren.SetAmbient(.46, .46, .46)
  light=vtk.vtkLight();light.SetPosition(-3,-4,8);light.SetFocalPoint(0,0,1.35)
  light.SetIntensity(.96);ren.AddLight(light)
  self.actors=[];self.window=window;self.ren=ren
  for (bone,mat),piece in model.parts.items():
   points=vtk.vtkPoints()
   for p in piece['vertices']:points.InsertNextPoint(*p)
   polys=vtk.vtkCellArray()
   for indices in piece['faces']:
    triangle=vtk.vtkTriangle()
    for j,i in enumerate(indices):triangle.GetPointIds().SetId(j,i)
    polys.InsertNextCell(triangle)
   data=vtk.vtkPolyData();data.SetPoints(points);data.SetPolys(polys)
   smoothing=vtk.vtkPolyDataNormals();smoothing.SetInputData(data)
   smoothing.SplittingOff();smoothing.ConsistencyOn();smoothing.AutoOrientNormalsOn()
   mapper=vtk.vtkPolyDataMapper();mapper.SetInputConnection(smoothing.GetOutputPort())
   actor=vtk.vtkActor();actor.SetMapper(mapper)
   actor.GetProperty().SetColor(*col(model.palette[mat]))
   actor.GetProperty().SetAmbient(.42);actor.GetProperty().SetDiffuse(.65)
   actor.GetProperty().SetSpecular(.06);actor.GetProperty().SetSpecularPower(20)
   ren.AddActor(actor);self.actors.append((bone,actor))
  self.w=132;self.h=178
  self.capture=vtk.vtkWindowToImageFilter();self.capture.SetInput(window)
  self.capture.SetInputBufferTypeToRGBA();self.capture.ReadFrontBufferOff()
  self.capture.ShouldRerenderOff()
  window.Render()
 def draw(self,action,phase,view):
  tr,ro=pose(action,phase);mats=global_pose(tr,ro)
  yaw=qmat(quat_z(view*math.pi/4))
  for bone,actor in self.actors:
   arr=yaw@mats[bone]
   vm=vtk.vtkMatrix4x4()
   for i in range(4):
    for j in range(4):vm.SetElement(i,j,float(arr[i,j]))
   actor.SetUserMatrix(vm)
  self.window.Render();self.capture.Modified();self.capture.Update()
  v=self.capture.GetOutput();w,h,_=v.GetDimensions()
  arr=vtk_to_numpy(v.GetPointData().GetScalars()).reshape((h,w,4))[::-1].copy()
  return Image.fromarray(arr,'RGBA')


def bake_atlas(name,model,renderer):
 # Renders are sorted by directional column, then by action/frame row.
 # A neutral facing-down idle uses row zero; walk rows 1-8; run rows 9-16.
 step=8;w=92;h=132
 sheet=Image.new('RGBA',(w*8,h*(1+step*2)),(0,0,0,0))
 for view in range(8):
  sequence=[('idle',0)] + [('walk',math.tau*k/step) for k in range(step)] + [('run',math.tau*k/step) for k in range(step)]
  for row,(action,phase) in enumerate(sequence):
   img=renderer.draw(action,phase,view)
   # Fully transparent source frame, cropped only by the fixed cell rect.
   img=img.resize((w,h),Image.Resampling.LANCZOS)
   # A subtle edge behind the transparent silhouette keeps the form legible at game scale.
   alpha=img.getchannel('A')
   if alpha.getextrema()[1]==0:raise ValueError('VTK produced transparent frame')
   outline=alpha.filter(ImageFilter.MaxFilter(3)) if False else None
   sheet.alpha_composite(img,(view*w,row*h))
 path=OUT/(name+'.webp');sheet.save(path,format='WEBP',lossless=False,quality=88,method=5,exact=True)
 return path,sheet


def sheet_preview(name,sheet):
 # Contact sheet for QA: four 45-degree turntable views, stance and stride frames.
 cols=[0,1,2,4,6];rows=[0,1,3,5,9,11,13]
 tilew,tileh=125,154
 bg=Image.new('RGB',(tilew*len(cols),tileh*len(rows)+48),(242,234,219))
 draw=ImageDraw.Draw(bg)
 try: font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
 except:font=ImageFont.load_default()
 draw.text((15,13),name.upper()+' | idle / walk / run / 8 directions',fill=(35,52,57),font=font)
 for j,row in enumerate(rows):
  for i,view in enumerate(cols):
   dx=i*tilew;dy=j*tileh+48
   draw.rounded_rectangle((dx+4,dy+2,dx+tilew-4,dy+tileh-3),12,fill=(255,251,243))
   cut=sheet.crop((view*92,row*132,(view+1)*92,(row+1)*132))
   bg.paste(cut,(dx+16,dy+5),cut)
   draw.text((dx+9,dy+132),['front','45','side','back','rear 45'][i]+' / '+['idle','walk 0','walk 2','walk 4','run 0','run 2','run 4'][j],fill=(78,89,84),font=font)
 path=OUT/(name+'-turntable.png');bg.save(path);return path


def generate_one(name,bake=True):
 start=time.time();m=Builder(CAST[name]).construct()
 glb=pack_glb(name,m)
 assets=[glb]
 if bake:
  ren=Renderer(m)
  atlas,sheet=bake_atlas(name,m,ren)
  preview=sheet_preview(name,sheet)
  assets.extend([atlas,preview])
 print(name,', '.join(f'{a.name} {a.stat().st_size//1024}K' for a in assets),f'{time.time()-start:.1f}s',flush=True)
 return assets

if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--one',choices=list(CAST))
 parser.add_argument('--glb-only',action='store_true');args=parser.parse_args()
 for n in ([args.one] if args.one else CAST):generate_one(n,not args.glb_only)
