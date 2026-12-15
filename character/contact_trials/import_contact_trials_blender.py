"""Optional local Blender import bridge for M2 foot-contact trials.

Run on a machine with Blender, not in CI:
  blender --background --python character/contact_trials/import_contact_trials_blender.py -- --character gon
  blender --background --python character/contact_trials/import_contact_trials_blender.py -- --all

All outputs are *review candidates*. The walk/run Root translation must be
extracted and accumulated by a future GLB player; naive loop playback snaps.
Never promote these GLBs to main game assets without independent visual QA.
"""
from __future__ import annotations
import argparse
import json
import sys
from pathlib import Path

import bpy

ROOT=Path(__file__).resolve().parents[2]
INPUT=ROOT/'character/contact_trials'
AUDIT=ROOT/'data/foundation/rig-contact-trials-v2.json'
WORK=INPUT/'working'


def process(name,record):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    glb=INPUT/(name+'-contact-experimental.glb')
    bpy.ops.import_scene.gltf(filepath=str(glb))
    rigs=[ob for ob in bpy.data.objects if ob.type=='ARMATURE']
    meshes=[ob for ob in bpy.data.objects if ob.type=='MESH']
    if len(rigs)!=1 or len(rigs[0].data.bones)!=17 or not meshes:
        raise RuntimeError('Missing expected 17-bone armature and skinned geometry: '+name)
    bpy.context.scene.unit_settings.system='METRIC'
    bpy.context.scene.unit_settings.scale_length=1.0
    rigs[0].name='EXPERIMENTAL CONTACT IK / NOT APPROVED / '+name
    rigs[0].show_in_front=True
    # Imported NLA strips can have clip name prefixes depending on Blender.
    actions=[action.name for action in bpy.data.actions]
    print('BLENDER_ACTIONS_FOUND',name,actions)
    if len(actions)<9:
        raise RuntimeError('Nine authored clips not imported; inspect glTF/NLA mapping')
    if record['m3_approved']:
        raise RuntimeError('Blocked: this review cannot grant production approval')
    WORK.mkdir(parents=True,exist_ok=True)
    target=WORK/(name+'-contact-review.blend')
    bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
    print('EXPERIMENTAL_BLEND_REVIEW',target)
    print('CHECK: foot/ground contact, hip/knee weight deformation, no knee twist, '
          'root cycle delta extraction, collision, camera and original character silhouette.')


def main():
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    p=argparse.ArgumentParser()
    g=p.add_mutually_exclusive_group(required=True)
    g.add_argument('--all',action='store_true')
    g.add_argument('--character',choices=('gon','killua','kurapika','leorio','resident','courier','walker','stretcher'))
    flags=p.parse_args(args)
    manifest=json.loads(AUDIT.read_text(encoding='utf-8'))
    if manifest['m3_assets_approved'] or manifest['art_acceptance']:
        raise RuntimeError('M2 review bridge must never auto-approve')
    records={r['stem']:r for r in manifest['characters']}
    for name in records if flags.all else [flags.character]:process(name,records[name])

if __name__=='__main__':main()
