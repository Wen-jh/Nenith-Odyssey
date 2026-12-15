"""Optional native Blender QA bridge for metric-candidate GLBs (not approval).

Requires Blender installed on the reviewing artist's computer. This file is
not executed by the project's non-Blender CI.

Usage:
  blender --background --python character/metric_trials/import_metric_trials_blender.py -- --character gon
  blender --background --python character/metric_trials/import_metric_trials_blender.py -- --all

Creates editable local `.blend` files with the candidate GLB, a common 2.16 m
reference doorway, metric scene units and an orthographic inspection camera.
Raw GLB sources and main game files remain untouched.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
INPUT = ROOT / 'character/metric_trials'
WORK = INPUT / 'working'
AUDIT = ROOT / 'data/foundation/rig-metric-audit-v2.json'
ROSTER = ('gon','killua','kurapika','leorio','resident','courier','walker','stretcher')


def reference_beam(name, position, size, color):
    bpy.ops.mesh.primitive_cube_add(size=1, location=position)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    material = bpy.data.materials.new('M2_REFERENCE_ONLY_' + name)
    material.diffuse_color = color
    obj.data.materials.append(material)
    return obj


def setup_reference():
    bpy.context.scene.unit_settings.system = 'METRIC'
    bpy.context.scene.unit_settings.scale_length = 1.0
    door_center_x = 1.25
    height, clear_width, thickness = 2.16, .94, .05
    reference_beam('M2 REF LEFT DOOR POST',
                   (door_center_x-clear_width/2, 0, height/2),
                   (thickness,.08,height),(.64,.36,.23,1.0))
    reference_beam('M2 REF RIGHT DOOR POST',
                   (door_center_x+clear_width/2, 0, height/2),
                   (thickness,.08,height),(.64,.36,.23,1.0))
    reference_beam('M2 REF DOOR HEADER',
                   (door_center_x,0,height),
                   (clear_width+thickness,.08,thickness),(.64,.36,.23,1.0))
    reference_beam('M2 REF FLOOR', (0,0,-.022), (3.8,3.8,.04), (.88,.83,.72,1.0))
    bpy.ops.object.camera_add(location=(4.8,-6.0,5.7))
    camera = bpy.context.object
    camera.name = 'M2 CAM 45 DEG CANDIDATE NOT FROZEN'
    target = Vector((.35,0,1.05))
    camera.rotation_euler = (target - camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 4.25
    bpy.context.scene.camera = camera
    bpy.ops.object.light_add(type='AREA', location=(-3,-3,5))
    light = bpy.context.object
    light.name = 'M2 REFERENCE LIGHT NOT FROZEN'
    light.data.energy = 900
    light.data.shape = 'DISK'
    light.data.size = 4


def world_bounds(mesh_objects):
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    points = []
    for ob in mesh_objects:
        evaluated = ob.evaluated_get(depsgraph)
        mesh = evaluated.to_mesh()
        try:
            points.extend((evaluated.matrix_world @ v.co for v in mesh.vertices))
        finally:
            evaluated.to_mesh_clear()
    if not points:
        raise RuntimeError('No imported skinned geometry for Blender metric measurement')
    return min(p.z for p in points), max(p.z for p in points)


def process(name, manifest):
    file = INPUT / f'{name}-metric-candidate.glb'
    if not file.exists():
        raise FileNotFoundError(file)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(file))
    rigs = [ob for ob in bpy.data.objects if ob.type == 'ARMATURE']
    meshes = [ob for ob in bpy.data.objects if ob.type == 'MESH']
    if len(rigs) != 1 or len(rigs[0].data.bones) != 17 or not meshes:
        raise RuntimeError(f'{name}: expected a 17-bone humanoid and one/more skinned meshes')
    rigs[0].name = 'M2 METRIC CANDIDATE | '+name+' | NOT APPROVED'
    rigs[0].show_in_front = True
    scene = bpy.context.scene
    scene.frame_set(0)
    lower, upper = world_bounds(meshes)
    actual_span = upper - lower
    target = next(a['target_display_height_m'] for a in manifest['characters'] if a['stem']==name)
    # Do not fake success if glTF axis/import orientation disagrees with project.
    print('BLENDER_METRIC_PROBE',name,'height',round(actual_span,6),
          'floor',round(lower,6),'target',target)
    if abs(actual_span-target)>.08 or abs(lower)>.10:
        raise RuntimeError(f'{name}: Blender import size/axis disagrees with candidate. '
                           'Inspect importer orientation and rig root; do NOT approve.')
    setup_reference()
    WORK.mkdir(parents=True, exist_ok=True)
    outfile = WORK / f'{name}-metric-review.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(outfile),compress=True)
    print('EDITABLE_M2_BLENDER_WORKFILE',outfile)
    print('Manual review required: foot IK, root rotation, weight deformation, '
          'six clips, costume fidelity, 35/45/55/60 degree camera and visual approval.')


def main():
    cmd = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    p = argparse.ArgumentParser()
    group = p.add_mutually_exclusive_group(required=True)
    group.add_argument('--all', action='store_true')
    group.add_argument('--character', choices=ROSTER)
    args = p.parse_args(cmd)
    manifest = json.loads(AUDIT.read_text(encoding='utf-8'))
    if manifest['m3_assets_approved'] != 0:
        raise RuntimeError('M2 Blender bridge cannot sign off any production assets')
    for name in ROSTER if args.all else (args.character,):
        process(name, manifest)


if __name__ == '__main__':
    main()
