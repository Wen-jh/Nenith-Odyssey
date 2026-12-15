"""Optional editable-source bridge for M2 rig motion experiments, NOT M3 approval.

Run only in Blender 4.2+ after installing it locally:
  blender --background --python character/rig_trials/import_trials_blender.py -- --character gon
  blender --background --python character/rig_trials/import_trials_blender.py -- --all

The .blend files are saved to character/rig_trials/working/ (gitignored) until
reviewed. The current CI environment cannot execute Blender itself.
"""
import argparse
import sys
from pathlib import Path
import bpy

ROOT = Path(__file__).resolve().parents[2]
TRIAL = ROOT/'character/rig_trials'
WORK = TRIAL/'working'
ROSTER = ('gon','killua','kurapika','leorio','resident','courier','walker','stretcher')


def process(name):
    source = TRIAL/(name+'-motion-prototype.glb')
    if not source.is_file():
        raise FileNotFoundError(source)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(source))
    rigs = [ob for ob in bpy.data.objects if ob.type=='ARMATURE']
    if len(rigs)!=1 or len(rigs[0].data.bones)!=17:
        raise RuntimeError('Expected 17 bones in exactly one armature: '+name)
    rigs[0].name = 'M2 PROTOTYPE | '+name+' | DO NOT PROMOTE'
    rigs[0].show_in_front = True
    if not [ob for ob in bpy.data.objects if ob.type=='MESH']:
        raise RuntimeError('Missing skinned model mesh')
    WORK.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(WORK/(name+'.blend')),compress=True)
    print('EXPERIMENTAL_BLENDER_WORKFILE:',WORK/(name+'.blend'))
    print('Review animation Action/NLA slots, weights, toes, feet and scale manually.')


def main():
    cmd=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    parser=argparse.ArgumentParser()
    group=parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--all',action='store_true')
    group.add_argument('--character',choices=ROSTER)
    args=parser.parse_args(cmd)
    for name in ROSTER if args.all else (args.character,):
        process(name)


if __name__ == '__main__':
    main()
