from pathlib import Path
import bpy, math, sys
from mathutils import Vector
work=Path(__file__).resolve().parent
scene=bpy.context.scene
camera=scene.camera
camera.data.type='ORTHO'
camera.data.ortho_scale=.69
scene.render.threads_mode='FIXED';scene.render.threads=8
scene.render.engine='CYCLES'
scene.cycles.use_denoising=False
scene.cycles.samples=72
scene.render.resolution_x=510
scene.render.resolution_y=560
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.film_transparent=True
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
center=Vector((0,.026,1.58))
legacy='legacy' in sys.argv
preview='quick' in sys.argv
angles=[('front',0,.016),('quarter',38,.026),('side',90,.016),('game',33,2.601),('back',167,.096)]
if 'game-only' in sys.argv:
    angles=[a for a in angles if a[0]=='game']
if preview:
    angles=angles[:3]
    scene.render.resolution_percentage=68
    scene.cycles.samples=18
for key,angle,elev in angles:
    angle=math.radians(angle)
    camera.location=center+Vector((3.1*math.sin(angle),-3.1*math.cos(angle),elev))
    camera.rotation_euler=(center-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(work/(('legacy-' if legacy else 'new-')+key+('.quick' if preview else '')+'.png'))
    bpy.ops.render.render(write_still=True)
