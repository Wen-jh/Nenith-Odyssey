"""Import the exact rigged GLB files produced by build_studio.py into Blender and save .blend.

From the repository root (with Blender 4.2+ installed):
  blender --background --python character/studio/blender_import.py -- --all
  blender --background --python character/studio/blender_import.py -- --character gon

Each imported model contains a 17-bone armature, skin weights, and idle/walk/run clips.
The .blend files remain editable; adjust meshes, weights or NLA tracks in Blender.
"""
import argparse
import sys
from pathlib import Path
import bpy
from mathutils import Vector

HERE=Path(__file__).resolve().parent
OUT=HERE/'output'
CAST='gon killua kurapika leorio resident courier walker stretcher'.split()

def convert(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    src=OUT/(name+'.glb')
    if not src.is_file():raise FileNotFoundError(src)
    bpy.ops.import_scene.gltf(filepath=str(src))
    rigs=[o for o in bpy.data.objects if o.type=='ARMATURE']
    if len(rigs)!=1:raise RuntimeError('Expected one armature; got '+str([o.name for o in rigs]))
    rig=rigs[0]
    # Keep the skeleton visible for artists to adjust skin weights / IK controls.
    rig.name='Tide Isle | '+name+' | 17-bone rig'
    rig.show_in_front=True
    for ob in bpy.data.objects:
        if ob.type=='MESH':
            ob.name='Tide Isle | '+name+' | skinned body'
            ob.hide_set(False)
    if len(bpy.data.actions)<3:
        raise RuntimeError('Missing animation clips: '+str([a.name for a in bpy.data.actions]))
    # A standard orthographic 3/4 preview camera, separate from the game atlas renderer.
    camera_data=bpy.data.cameras.new('Atlas orthographic camera')
    camera=bpy.data.objects.new('Atlas orthographic camera',camera_data)
    bpy.context.collection.objects.link(camera)
    camera.location=(0,-7,4.65)
    lookat=Vector((0,0,1.43));camera.rotation_euler=(lookat-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.type='ORTHO';camera.data.ortho_scale=3.72
    bpy.context.scene.camera=camera
    light_data=bpy.data.lights.new('Warm sun','AREA')
    light=bpy.data.objects.new('Warm sun',light_data)
    bpy.context.collection.objects.link(light)
    light.location=(-3,-4,8);light_data.energy=550;light_data.shape='DISK';light_data.size=5
    scene=bpy.context.scene
    scene.render.resolution_x=736;scene.render.resolution_y=1320;scene.render.resolution_percentage=100
    scene.render.film_transparent=True
    scene.frame_set(1)
    bpy.context.view_layer.objects.active=rig;rig.select_set(True)
    dest=OUT/(name+'.blend')
    bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
    print('BLENDER_SAVED',dest,'bones',len(rig.data.bones),'actions',len(bpy.data.actions))

def main():
    cli=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    parser=argparse.ArgumentParser();group=parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--all',action='store_true');group.add_argument('--character',choices=CAST)
    args=parser.parse_args(cli)
    for name in CAST if args.all else [args.character]:convert(name)

if __name__=='__main__':main()
