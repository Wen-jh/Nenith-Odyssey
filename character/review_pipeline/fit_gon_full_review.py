"""Fit the new portrait to the existing project-owned static full-body study."""
import bpy,sys,math
from pathlib import Path
from mathutils import Vector,Matrix

work=Path(__file__).resolve().parent
repo=work.parents[1]
(work/'working').mkdir(exist_ok=True)
folder=repo/'character/review_assets/gon'
scene=bpy.context.scene
for obj in list(scene.objects):
    if obj.type=='MESH' and any(c.name.startswith(('01 ·','02 ·')) for c in obj.users_collection):
        bpy.data.objects.remove(obj,do_unlink=True)
before=set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=str(folder/'gon-close-review.glb'))
bpy.context.view_layer.update()
add=[o for o in set(bpy.data.objects)-before if o.type=='MESH']
keep=('Face and cranium','Neck','Ear ','Hair ·','Fine running','Interlocking zipper')
for o in add:
    if not o.name.startswith(keep):bpy.data.objects.remove(o,do_unlink=True)
solid=[o for o in scene.objects if o.type=='MESH']
maxz=max((o.matrix_world@Vector(v)).z for o in solid for v in o.bound_box)
minz=min((o.matrix_world@Vector(v)).z for o in solid for v in o.bound_box)
t=Matrix.Translation((0,0,-minz*1.50/(maxz-minz)))@Matrix.Scale(1.50/(maxz-minz),4)
for o in solid:
    world=o.matrix_world.copy()
    o.parent=None
    o.matrix_world=t@world
bpy.ops.object.select_all(action='DESELECT')
for o in solid:o.select_set(True)
bpy.context.view_layer.objects.active=solid[0]
bpy.ops.export_scene.gltf(filepath=str(folder/'gon-full-review.glb'),export_format='GLB',use_selection=True,
    export_materials='EXPORT',export_vertex_color='MATERIAL')
bpy.ops.object.select_all(action='DESELECT')
p=Vector((0,.027,.822))
cam=scene.camera
cam.location=p+Vector((2.9,-4.1,.17))
cam.rotation_euler=(p-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.ortho_scale=1.89
scene.cycles.samples=67
scene.render.film_transparent=True
scene.render.resolution_x=510;scene.render.resolution_y=756
scene.render.resolution_percentage=100
scene.render.filepath=str(work/'working/gon-full-review.png')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'gon-full-review.blend'),compress=True)
bpy.ops.render.render(write_still=True)
