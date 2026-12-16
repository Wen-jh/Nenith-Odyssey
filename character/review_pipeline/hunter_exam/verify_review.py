"""Reimport the three GLBs, check static review dimensions, and record actual counts."""
import bpy, math, json
from pathlib import Path
from mathutils import Vector

source=Path(__file__).resolve().parent
root=source.parents[2]/'character'/'review_assets'
out={}
for id,limits in [('killua',(1.40,1.61)),('kurapika',(1.56,1.78)),('leorio',(1.73,1.87))]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    asset=root/id/(id+'-exam-review.glb')
    bpy.ops.import_scene.gltf(filepath=str(asset))
    objs=[o for o in bpy.context.scene.objects if o.type=='MESH']
    p=[o.matrix_world@Vector(v.co) for o in objs for v in o.data.vertices]
    hi=[max(v[k] for v in p) for k in range(3)]
    lo=[min(v[k] for v in p) for k in range(3)]
    assert all(math.isfinite(x) for x in hi+lo)
    assert -.007<=lo[2]<=.009,(id,lo)
    assert limits[0] < hi[2]-lo[2] < limits[1],(id,hi,lo)
    assert any(im.size[0]==1408 and im.size[1]==1024 for im in bpy.data.images),id
    for o in objs:o.data.calc_loop_triangles()
    out[id]={'status':'M2_STATIC_ART_REVIEW','ground_m':round(lo[2],4),'height_m':round(hi[2]-lo[2],4),
        'meshes':len(objs),'triangles':sum(len(o.data.loop_triangles) for o in objs),'external_textures':0}
    print(id,out[id])
(root/'hunter-exam-metrics.json').write_text(json.dumps(out,indent=2)+'\n',encoding='utf-8')
