#!/usr/bin/env python3
"""Create reversible, honest M2 *prototype* animation trials from legacy GLBs.

Adds three distinct skeletal actions (turn/interact/hurt) to separate GLB copies.
The original GLBs, WebP atlases, and saved-game assets are never modified.
Also emits a self-contained review lab from the *actual written GLB tracks*.

Usage:
    python3 tools/build_rig_motion_trials.py --write
    python3 tools/build_rig_motion_trials.py --check

No Blender evaluation or metric-size approval is implied by this export.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from audit_asset_pipeline import load_config, parse_glb_bytes  # noqa: E402

SOURCE_DIR = ROOT / 'character/studio/output'
TRIAL_DIR = ROOT / 'character/rig_trials'
JSON_OUT = ROOT / 'data/foundation/rig-motion-trials-v2.json'
HTML_OUT = ROOT / 'tools/rig-motion-lab.html'
HTML_TEMPLATE = ROOT / 'tools/foundation/rig-motion-lab-shell.html'

CLIPS = {
    'turn': {
        'times': [0.0, .16, .36, .57, .75, .95],
        'rotations': {
            'Root': ('z', [0, .18, .65, .65, .18, 0]),
            'Torso': ('z', [0, -.09, -.16, -.10, -.03, 0]),
            'Head': ('z', [0, -.08, -.12, -.09, -.03, 0]),
            'UpperArm.L': ('x', [0, -.18, -.28, -.21, -.07, 0]),
            'UpperArm.R': ('x', [0, .15, .23, .17, .05, 0]),
        },
    },
    'interact': {
        'times': [0.0, .20, .45, .75, 1.05, 1.28],
        'rotations': {
            'Torso': ('x', [0, -.07, -.12, -.12, -.05, 0]),
            'Head': ('x', [0, -.05, -.10, -.08, -.03, 0]),
            'UpperArm.L': ('x', [0, -.25, -.76, -.86, -.35, 0]),
            'UpperArm.R': ('x', [0, -.38, -1.03, -1.08, -.45, 0]),
            'Forearm.L': ('x', [0, -.10, -.29, -.33, -.15, 0]),
            'Forearm.R': ('x', [0, -.12, -.30, -.36, -.15, 0]),
        },
    },
    'hurt': {
        'times': [0.0, .12, .34, .55, .85, 1.12],
        'rotations': {
            'Torso': ('x', [0, .19, .32, .14, -.06, 0]),
            'Head': ('x', [0, -.08, -.24, -.04, .07, 0]),
            'UpperArm.L': ('x', [0, .33, .55, .30, .07, 0]),
            'UpperArm.R': ('x', [0, -.27, -.50, -.28, -.08, 0]),
            'Forearm.L': ('x', [0, .15, .33, .16, .03, 0]),
            'Forearm.R': ('x', [0, -.17, -.35, -.19, -.04, 0]),
        },
    },
}


def fail(message: str):
    raise ValueError('M2 rig trial: ' + message)


def decode_glb(content: bytes):
    if len(content) < 28 or content[:4] != b'glTF':
        fail('bad GLB header')
    version, total = struct.unpack_from('<II', content, 4)
    if version != 2 or total != len(content):
        fail('invalid GLB length/version')
    i, sections = 12, []
    while i < len(content):
        if i + 8 > len(content):
            fail('truncated chunk')
        size, kind = struct.unpack_from('<II', content, i)
        i += 8
        if size % 4 or i + size > len(content):
            fail('corrupt chunk alignment')
        sections.append((kind, content[i:i+size]))
        i += size
    if len(sections) != 2 or sections[0][0] != 0x4e4f534a or sections[1][0] != 0x004e4942:
        fail('expected standard 2-chunk GLB')
    doc = json.loads(sections[0][1])
    binary = sections[1][1]
    if doc['buffers'][0]['byteLength'] > len(binary):
        fail('short binary buffer')
    return doc, binary


def encode_glb(doc: dict, binary: bytes) -> bytes:
    doc['buffers'][0]['byteLength'] = len(binary)
    js = json.dumps(doc, ensure_ascii=True, separators=(',', ':')).encode('ascii')
    js += b' ' * (-len(js) % 4)
    binary += b'\0' * (-len(binary) % 4)
    total = 12 + 8 + len(js) + 8 + len(binary)
    return (b'glTF' + struct.pack('<II', 2, total) +
            struct.pack('<II', len(js), 0x4e4f534a) + js +
            struct.pack('<II', len(binary), 0x004e4942) + binary)


def quaternion(axis: str, angle: float):
    s, c = math.sin(angle/2), math.cos(angle/2)
    return {'x': [s, 0, 0, c], 'y': [0, s, 0, c], 'z': [0, 0, s, c]}[axis]


def generate_trial(raw: bytes) -> bytes:
    doc, original_binary = decode_glb(raw)
    old_animations = json.loads(json.dumps(doc.get('animations', [])))
    legacy = parse_glb_bytes(raw)
    if legacy['bones'] != 17 or legacy['clips'] != ['idle', 'walk', 'run']:
        fail('legacy source clips/skeleton changed; explicit migration needed')
    joints = {n['name']: i for i, n in enumerate(doc['nodes'])}
    binary = bytearray(original_binary)

    def append_accessor(samples: list, component_count: int, data_type: str):
        nonlocal binary
        while len(binary) % 4:
            binary.append(0)
        offset = len(binary)
        flat = [component for vec in samples for component in (vec if isinstance(vec, list) else [vec])]
        if len(flat) != len(samples) * component_count or not all(math.isfinite(v) for v in flat):
            fail('nonfinite or malformed channel')
        binary.extend(struct.pack('<' + str(len(flat)) + 'f', *flat))
        doc['bufferViews'].append({'buffer': 0, 'byteOffset': offset,
                                   'byteLength': len(flat)*4})
        view = len(doc['bufferViews']) - 1
        accessor = {'bufferView': view, 'componentType': 5126,
                    'count': len(samples), 'type': data_type}
        if component_count == 1:
            accessor['min'] = [min(flat)]
            accessor['max'] = [max(flat)]
        doc['accessors'].append(accessor)
        return len(doc['accessors']) - 1

    for name, recipe in CLIPS.items():
        timeline = recipe['times']
        if not all(b > a for a,b in zip(timeline, timeline[1:])):
            fail('nonstrict timeline')
        t_id = append_accessor(timeline, 1, 'SCALAR')
        channels, samplers = [], []
        for bone, (axis, angles) in recipe['rotations'].items():
            if bone not in joints or len(angles) != len(timeline):
                fail('bone or keyframes absent: '+bone)
            if abs(angles[0]) > 1e-9 or abs(angles[-1]) > 1e-9:
                fail('action does not return to rest: '+name)
            frames = [quaternion(axis, angle) for angle in angles]
            out_id = append_accessor(frames, 4, 'VEC4')
            samplers.append({'input': t_id, 'output': out_id, 'interpolation': 'LINEAR'})
            channels.append({'sampler': len(samplers)-1,
                             'target': {'node': joints[bone], 'path': 'rotation'}})
        doc['animations'].append({'name': name, 'samplers': samplers, 'channels': channels,
                                  'extras': {'classification': 'M2_MOTION_TRIAL_UNAPPROVED'}})

    doc.setdefault('extras', {})['nenith_trial'] = {
        'status': 'M2_EXPERIMENTAL_NOT_PRODUCTION',
        'raw_source_sha256': hashlib.sha256(raw).hexdigest(),
        'world_scale': 'UNVERIFIED_AUTHORING_UNITS',
        'animation_origin': 'reproducible procedural pose trial',
        'original_clips_preserved': ['idle', 'walk', 'run'],
        'added_clips': list(CLIPS),
        'limitations': ['not Blender-reviewed', 'no IK/foot lock proof',
                        'not canon character art approval', 'not a new WebP atlas'],
    }
    result = encode_glb(doc, bytes(binary))
    newdoc, newbinary = decode_glb(result)
    if newbinary[:len(original_binary)] != original_binary or newdoc['animations'][:3] != old_animations:
        fail('original animation or buffer changed')
    if parse_glb_bytes(result)['clips'] != ['idle','walk','run','turn','interact','hurt']:
        fail('invalid output clip set')
    return result


def accessor_values(doc: dict, binary: bytes, index: int) -> list:
    accessor = doc['accessors'][index]
    if accessor.get('componentType') != 5126:
        fail('only float animation tracks supported')
    parts = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}.get(accessor.get('type'))
    if not parts:
        fail('invalid animation track type')
    view = doc['bufferViews'][accessor['bufferView']]
    stride = view.get('byteStride', parts*4)
    start = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
    values = []
    for i in range(accessor['count']):
        if start + stride*i + parts*4 > len(binary):
            fail('truncated animation accessor')
        v = struct.unpack_from('<'+str(parts)+'f', binary, start+stride*i)
        values.append(round(v[0], 6) if parts == 1 else [round(x,6) for x in v])
    return values


def character_record(stem: str, original: bytes, result: bytes) -> dict:
    doc, binary = decode_glb(result)
    rest = doc['nodes']
    parent = {child: i for i,node in enumerate(rest) for child in node.get('children', [])}
    bones = [{'name': n['name'], 'parent': parent.get(i),
              'translation': [round(v, 6) for v in n.get('translation', [0,0,0])],
              'rotation': [round(v,6) for v in n.get('rotation', [0,0,0,1])]}
             for i,n in enumerate(rest) if i < 17]
    tracks = {}
    for animation in doc['animations']:
        a_tracks = []
        for chan in animation['channels']:
            sampler = animation['samplers'][chan['sampler']]
            if sampler.get('interpolation', 'LINEAR') != 'LINEAR':
                fail('unsupported animation interpolation')
            kind = chan['target']['path']
            if kind not in {'rotation','translation'}:
                fail('unsupported animation target')
            a_tracks.append({'node': chan['target']['node'], 'path': kind,
                             'times': accessor_values(doc,binary,sampler['input']),
                             'values': accessor_values(doc,binary,sampler['output'])})
        tracks[animation['name']] = a_tracks
    bounds = parse_glb_bytes(original)['raw_mesh_bounds']
    return {
        'name': stem, 'status': 'PROTOTYPE_ONLY_NOT_METRIC',
        'prototype_path': f'character/rig_trials/{stem}-motion-prototype.glb',
        'source_sha256': hashlib.sha256(original).hexdigest(),
        'prototype_sha256': hashlib.sha256(result).hexdigest(),
        'raw_mesh_bounds': bounds,
        'bones': bones, 'clips': tracks,
    }


def build_all():
    config = load_config()
    records = []
    generated = {}
    for item in config['legacy_roster']:
        stem = item['stem']
        src = (SOURCE_DIR / (stem+'.glb')).read_bytes()
        trial = generate_trial(src)
        name = f'character/rig_trials/{stem}-motion-prototype.glb'
        generated[ROOT / name] = trial
        records.append(character_record(stem, src, trial))
    report = {
        'schema_version': '2.0.5', 'stage': 'M2_RIG_MOTION_FEASIBILITY',
        'status': 'UNAPPROVED_TEST_ASSETS',
        'original_assets_mutated': False,
        'visible_scale_note': 'All bones are shown in authoring units normalized to a tentative reference height, NOT physically verified metres.',
        'reference_target_heights_m': {'gon': 1.47, 'killua': 1.47, 'kurapika': 1.72, 'leorio': 1.72,
                                       'resident': 1.72, 'courier': 1.72, 'walker': 1.72, 'stretcher': 1.72},
        'required_animation_names': ['idle','walk','run','turn','interact','hurt'],
        'limitations': ['Motion is procedurally keyed; no Blender evaluation performed',
                        'Feet are not IK-locked during legacy walk/run',
                        'Preview is real GLB skeleton pose data, not skinned-mesh image quality',
                        'M2 camera profile and source Blender edits remain unapproved'],
        'characters': records,
    }
    data = json.dumps(report, ensure_ascii=True, sort_keys=True, separators=(',', ':'))
    generated[JSON_OUT] = (json.dumps(report, ensure_ascii=False, indent=2)+'\n').encode('utf-8')
    template = HTML_TEMPLATE.read_text(encoding='utf-8')
    if template.count('/*RIG_MOTION_DATA*/null') != 1:
        fail('missing review HTML insertion point')
    html = template.replace('/*RIG_MOTION_DATA*/null', data)
    generated[HTML_OUT] = html.encode('utf-8')
    return generated


def main():
    ap = argparse.ArgumentParser()
    mode = ap.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    args = ap.parse_args()
    files = build_all()
    changed = []
    for path, expected in files.items():
        if args.write:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(expected)
        elif not path.is_file() or path.read_bytes() != expected:
            changed.append(path.relative_to(ROOT).as_posix())
    if changed:
        print('FAILED: rig trial output drift:\n'+'\n'.join(changed),file=sys.stderr)
        raise SystemExit(1)
    print(f'PASS M2 motion trial: {len(CLIPS)} new actual tracks x 8 GLBs; '
          f'{len(files)} deterministic outputs; originals unchanged; approved production assets 0')


if __name__ == '__main__':
    main()
