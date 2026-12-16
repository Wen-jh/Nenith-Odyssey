"""Run with Blender --background --factory-startup --python-exit-code 1 --python review_candidate.py -- MODEL OUTPUT FRONT_AZIMUTH.
Does not alter mesh geometry or source input. Static candidate evidence only.
"""
import bpy, sys, math, json, traceback
from pathlib import Path
from mathutils import Vector
from collections import Counter
args=sys.argv[sys.argv.index("--")+1:]
src=Path(args[0]).resolve()
out=Path(args[1]).resolve()
azimuth=float(args[2]) if len(args)>2 else 0.0
out.mkdir(parents=True,exist_ok=True)
report={"status":"CANDIDATE_UNAPPROVED","source":str(src),"blender":bpy.app.version_string,"front_azimuth_degrees":azimuth,"art_approval":False}
def save_report():
    (out/"qa.json").write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding="utf-8")
try:
    if src.suffix.lower() not in {".glb",".gltf"}: raise ValueError("Only GLB/GLTF supported by this script")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(src))
    scene=bpy.context.scene
    meshes=[o for o in scene.objects if o.type=="MESH"]
    if not meshes: raise ValueError("No meshes imported")
    coords=[o.matrix_world@Vector(v) for o in meshes for v in o.bound_box]
    lo=Vector([min(v[i] for v in coords) for i in range(3)])
    hi=Vector([max(v[i] for v in coords) for i in range(3)])
    center=(lo+hi)/2
    span=max(hi-lo)
    if not math.isfinite(span) or span<=1e-7: raise ValueError("Invalid bounds")
    items=[]
    for o in meshes:
        m=o.data; m.calc_loop_triangles()
        edge_uses=Counter(tuple(sorted((p.vertices[i],p.vertices[(i+1)%len(p.vertices)]))) for p in m.polygons for i in range(len(p.vertices)))
        items.append({"name":o.name,"vertices":len(m.vertices),"triangles":len(m.loop_triangles),"boundary_edges":sum(v==1 for v in edge_uses.values()),"edges_with_over_two_faces":sum(v>2 for v in edge_uses.values()),"near_zero_area_faces":sum(p.area<=1e-12 for p in m.polygons),"negative_scale":any(v<0 for v in o.scale),"materials":len(m.materials)})
    report.update(bounds=[list(lo),list(hi)],mesh_reports=items,triangles=sum(i["triangles"] for i in items),armatures=[o.name for o in scene.objects if o.type=="ARMATURE"],actions=[a.name for a in bpy.data.actions],limitations=["Boundary edges may be intentional. No visual approval or animation/foot contact QA is automated.","Front axis and head crop require human checking."])
    # Prevent imported camera/light objects from determining studio lighting.
    for o in list(scene.objects):
        if o.type in {"LIGHT","CAMERA"}: bpy.data.objects.remove(o,do_unlink=True)
    scene.render.engine="CYCLES"
    scene.cycles.device="CPU"
    scene.cycles.samples=16
    scene.render.resolution_x=1000;scene.render.resolution_y=1000;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"
    scene.world=bpy.data.worlds.new("Review_world");scene.world.use_nodes=True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value=(.28,.28,.28,1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value=.5
    for name,offset,power,size in [("Key",(-3,-4,5),1200,4),("Fill",(4,-2,2),550,4),("Rim",(1,4,5),800,3)]:
        l=bpy.data.lights.new(name,"AREA");l.energy=power*span**2;l.size=size*span
        o=bpy.data.objects.new(name,l);scene.collection.objects.link(o);o.location=center+Vector(offset)*span
        o.rotation_euler=(center-o.location).to_track_quat("-Z","Y").to_euler()
    camdata=bpy.data.cameras.new("Review_camera");cam=bpy.data.objects.new("Review_camera",camdata);scene.collection.objects.link(cam);scene.camera=cam
    camdata.type="ORTHO";camdata.clip_start=max(span*.0001,.000001);camdata.clip_end=span*100
    # Sizing from bounding sphere diagonal prevents clipping.
    scale=(hi-lo).length*1.10
    for label,angle in [("front",0),("front45_left",45),("left",90),("back",180),("right",270),("front45_right",315)]:
        a=math.radians(azimuth+angle);v=Vector((math.sin(a),-math.cos(a),0))
        cam.location=center+v*span*4;cam.rotation_euler=(-v).to_track_quat("-Z","Y").to_euler();camdata.ortho_scale=scale
        scene.render.filepath=str(out/(label+".png"));bpy.ops.render.render(write_still=True)
    # Full-head candidates are best submitted separately; do not guess a head crop.
    bpy.ops.wm.save_as_mainfile(filepath=str(out/"review_candidate.blend"))
    report["status"]="RENDERED_CANDIDATE_NOT_APPROVED"
except Exception:
    report["status"]="FAILED";report["error"]=traceback.format_exc()
    save_report();raise
save_report()
