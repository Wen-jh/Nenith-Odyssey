"""Measure actual housing-scale review character files after Blender GLB import."""
from pathlib import Path
import bpy,json,math,sys
from mathutils import Vector

root=Path(__file__).resolve().parents[1]/'review_assets'
repo=root.parents[1]
art=repo/'art'/'review_assets'/'whale_island'
sys.path.insert(0,str(repo/'tools'))
from bake_whale_visuals import import_whale_gon

names={'gon':'gon-tripo-v03-full-review','mito':'mito-close-review','killua':'killua-exam-review',
       'kurapika':'kurapika-exam-review','leorio':'leorio-exam-review'}
for role in ['dock_worker','villager','resident','courier','walker','stretcher']:
    names[role]=role+'-npc-review'
clearance=json.loads((art/'dimensions.json').read_text())['door']['clearance_m']['height']
out={}
for role,basename in names.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    path=root/role/(basename+'.glb')
    if role=='gon':
        actors=import_whale_gon()
    else:
        bpy.ops.import_scene.gltf(filepath=str(path))
        actors=[o for o in bpy.context.scene.objects if o.type=='MESH']
    points=[o.matrix_world@Vector(v.co) for o in actors for v in o.data.vertices]
    assert points and all(math.isfinite(v) for p in points for v in p)
    feet=min(p.z for p in points)
    crown=max(p.z for p in points)
    height=crown-feet
    assert abs(feet)<.012 and 1.42<height<1.85,(role,feet,height)
    if role in {'gon','mito','killua','kurapika','leorio'}:
        assert bpy.data.images and all(im.packed_file or im.source=='GENERATED' for im in bpy.data.images),role
    for ob in actors:ob.data.calc_loop_triangles()
    out[role]={'file':str(path.relative_to(root)),'feet_m':round(feet,5),'model_height_m':round(height,4),
        'door_model_height_ratio':round(clearance/height,4),'meshes':len(actors),
        'triangles':sum(len(o.data.loop_triangles) for o in actors),'art_gate':'M2_REVIEW_ONLY'}
    print('PASS',role,'feet',round(feet,4),'height',round(height,4),'clearance ratio',round(clearance/height,4))
(root/'character-review-metrics.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
