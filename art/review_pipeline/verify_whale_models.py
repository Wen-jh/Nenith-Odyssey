"""Validate actual exported GLBs, measured door opening, and metric metadata."""
from pathlib import Path
import bpy, json, math
from mathutils import Vector

root=Path(__file__).resolve().parents[1]/'review_assets'/'whale_island'
all_bounds={}
for filename in ['dimensions.json','extension-dimensions.json']:
    p=root/filename
    if p.is_file():all_bounds.update(json.loads(p.read_text()))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/'door.glb'))
bpy.context.view_layer.update()
objects={o.name:o for o in bpy.context.scene.objects if o.type=='MESH'}
jambs=sorted((o for name,o in objects.items() if name.startswith('Timber jamb')),key=lambda o:o.matrix_world.translation.x)
assert len(jambs)==2
outer_left,outer_right=[[o.matrix_world@Vector(p) for p in o.bound_box] for o in jambs]
width=min(v.x for v in outer_right)-max(v.x for v in outer_left)
lintel=objects['Timber lintel']
height=min((lintel.matrix_world@Vector(v)).z for v in lintel.bound_box)
assert abs(width-.94)<1e-4 and abs(height-2.16)<1e-4,(width,height)
dep=bpy.context.evaluated_depsgraph_get()
for x in [-.385,0,.385]:
    for z in [.18,.85,1.84]:
        hit,*_=bpy.context.scene.ray_cast(dep,Vector((x,-.36,z)),Vector((0.,1.,0.)),distance=.53)
        assert not hit,(x,z)

for id,entry in all_bounds.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(root/entry['file']))
    actual=[o.matrix_world@Vector(v.co) for o in bpy.context.scene.objects if o.type=='MESH' for v in o.data.vertices]
    assert actual and all(math.isfinite(c) for v in actual for c in v)
    measured=[[fn(v[k] for v in actual) for k in range(3)] for fn in (min,max)]
    # Native diagonal bounding boxes can conservatively overestimate sharply
    # curved parts, so assert each real vertex lies within the claimed bounds.
    declared=entry['bounds_m']
    assert all(declared[0][k]-.013<=measured[0][k]<=measured[1][k]<=declared[1][k]+.013 for k in range(3)),(id,measured,declared)
    print('PASS mesh import',id,[[round(v,3) for v in bn] for bn in measured])
print('PASS',len(all_bounds),'actual GLBs, measured clear aperture',round(width,3),round(height,3),'m, nine pass-through rays')
