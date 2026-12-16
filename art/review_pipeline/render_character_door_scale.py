"""Compare selected static models and the door under the four M2 camera trials."""
from pathlib import Path
import json,math
import bpy
from mathutils import Vector,Matrix
base=Path(__file__).resolve().parent
repo=base.parents[1]
working=base/'working'
working.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
refs=[
  ('art/review_assets/whale_island/door.glb',(0,.96,0)),
  ('character/review_assets/gon/gon-full-review.glb',(-1.09,-.79,0)),
  ('character/review_assets/mito/mito-close-review.glb',(1.15,-.75,0)),
  ('character/review_assets/leorio/leorio-exam-review.glb',(0.08,-1.24,0)),
]
def add(path,at):
    old=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(repo/path))
    bpy.context.view_layer.update()
    mesh=[o for o in set(bpy.data.objects)-old if o.type=='MESH']
    mats=[o.matrix_world.copy() for o in mesh]
    for obj,m in zip(mesh,mats):
        obj.parent=None;obj.matrix_world=Matrix.Translation(at)@m
    for o in set(bpy.data.objects)-old:
        if o.type!='MESH':bpy.data.objects.remove(o,do_unlink=True)
for path,at in refs:add(path,at)
mat=bpy.data.materials.new('Muted ground');mat.diffuse_color=(.39,.41,.32,1)
bpy.ops.mesh.primitive_plane_add(size=14)
bpy.context.object.data.materials.append(mat)
world=bpy.data.worlds.new('Scale review daylight');scene.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.60,.67,.58,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.46
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for name,p,e,c in [('Key',(-3.7,-4.6,7.0),960,(1,.93,.8)),('Sky',(4.1,-2.0,6.0),590,(.83,.92,1)),('Rim',(3.2,4.6,6.3),770,(1,.96,.86))]:
    d=bpy.data.lights.new(name,'AREA');d.shape='DISK';d.size=4.6;d.energy=e;d.color=c
    o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=p;aim(o,(0,0,1))
cam=bpy.data.objects.new('Unfrozen trial camera',bpy.data.cameras.new('Unfrozen trial camera'))
scene.collection.objects.link(cam);scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=6.25
scene.render.engine='CYCLES';scene.cycles.samples=36;scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED';scene.render.threads=8
scene.render.resolution_x=680;scene.render.resolution_y=540
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast'
look=Vector((.10,-.02,.82))
standards=json.loads((repo/'data/foundation/standards-v2.json').read_text())['camera']
az=math.radians(standards['azimuth_deg'])
for degrees in standards['trial_elevations_deg']:
    tilt=math.radians(degrees)
    cam.location=look+7*Vector((math.sin(az)*math.cos(tilt),-math.cos(az)*math.cos(tilt),math.sin(tilt)))
    aim(cam,look)
    scene.render.filepath=str(working/f'person-door-{degrees}.png')
    bpy.ops.render.render(write_still=True)
