"""Render each assembled prop using the same orthographic camera and local lighting."""
from pathlib import Path
from mathutils import Vector
import bpy

root=Path(__file__).resolve().parent
working=root/'working'
working.mkdir(exist_ok=True)
scene=bpy.context.scene
studio=next(c for c in scene.collection.children if c.name.startswith('Studio'))
elements=[c for c in scene.collection.children if c!=studio and any(o.type=='MESH' for o in c.objects)]
lamps={'Warm key':(-3.7,-5.0,7.5),'Sky bounce':(4.8,-2.6,6.3),'Limestone rim':(3.4,5.5,7.2)}
scene.render.resolution_x=480;scene.render.resolution_y=440
scene.render.resolution_percentage=100
scene.render.film_transparent=True;scene.cycles.samples=42
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
def aim(o,at):o.rotation_euler=(at-o.location).to_track_quat('-Z','Y').to_euler()
for c in elements:
    for x in elements:x.hide_render=x!=c
    bpy.context.view_layer.update()
    verts=[o.matrix_world@Vector(v) for o in c.objects for v in o.bound_box]
    lo=Vector([min(v[k] for v in verts) for k in range(3)])
    hi=Vector([max(v[k] for v in verts) for k in range(3)])
    focus=(lo+hi)*.5
    for obj in studio.objects:
        if obj.type=='LIGHT':
            obj.location=focus+Vector(lamps[obj.name]);aim(obj,focus)
    camera=scene.camera
    camera.location=focus+Vector((6,-8,8));aim(camera,focus)
    camera.data.ortho_scale=max(.22,max(hi-lo)*1.52)
    scene.render.filepath=str(working/(c.name+'.png'))
    bpy.ops.render.render(write_still=True)
