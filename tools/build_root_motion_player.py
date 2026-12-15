#!/usr/bin/env python3
"""Build an offline M2 cycle-safe continuous root-motion demonstration.

Tracks are read from the actual root translation accessor of all eight GLBs.
The review sprite atlas uses actual CPU-skinned triangles of Gon and Killua,
not stick figures or invented poses; these are unapproved technical assets.

Fast --check validates deterministic data/page against checked-in sprite PNG.
--visual-check rerenders every true-skinned frame and compares PNG bytes.
"""
from __future__ import annotations
import argparse
import base64
import hashlib
import io
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from build_rig_motion_trials import decode_glb  # noqa: E402
from render_rig_motion_sheet import read_accessor, skin_geometry  # noqa: E402
from build_contact_motion_trials import unwrapped_pose_doc  # noqa: E402

CONTACT_AUDIT = ROOT / 'data/foundation/rig-contact-trials-v2.json'
METRIC_AUDIT = ROOT / 'data/foundation/rig-metric-audit-v2.json'
OUT_JSON = ROOT / 'data/foundation/root-motion-playback-v2.json'
OUT_ATLAS = ROOT / 'docs/root-motion-sprite-atlas-v2.png'
OUT_HTML = ROOT / 'tools/root-motion-player.html'
JS_MODULE = ROOT / 'src/foundation/root-motion-player.js'
PREVIEW_ACTORS = ('gon', 'killua')
CLIPS = ('walk_contact', 'run_contact', 'turn_contact')
FRAMES = 9
CELL_W, CELL_H = 176, 208


def finite_num(v):
    n = float(v)
    if not math.isfinite(n):
        raise ValueError('Nonfinite GLB root animation')
    return n


def root_track(doc, binary, clip_name, scale, stem):
    animation = next(a for a in doc['animations'] if a['name'] == clip_name)
    channels = [c for c in animation['channels'] if
                doc['nodes'][c['target']['node']]['name'] == 'Root' and
                c['target']['path'] == 'translation']
    if len(channels) != 1:
        raise ValueError('Expected exactly one Root translation track: ' + stem + '/' + clip_name)
    sampler = animation['samplers'][channels[0]['sampler']]
    if sampler.get('interpolation') != 'LINEAR':
        raise ValueError('This player supports only genuine GLB LINEAR translation samplers')
    times = read_accessor(doc, binary, sampler['input'])[:, 0]
    positions = read_accessor(doc, binary, sampler['output'])
    if len(times) != len(positions) or len(times) < 2:
        raise ValueError('Invalid GLB root keyframe count')
    if abs(float(times[0])) > 1e-7 or not all(b > a for a, b in zip(times, times[1:])):
        raise ValueError('Invalid GLB root keyframe order')
    first, last = positions[0], positions[-1]
    delta = last - first
    extras = animation.get('extras', {})
    expected = extras['root_cycle_delta_legacy_units']
    if not np.allclose(delta, expected, atol=1e-6):
        raise ValueError('Real GLB root delta mismatches clip metadata')
    if extras['root_motion_policy'] != 'EXTRACT_CYCLE_DELTA_NO_AUTOMATIC_GLTF_LOOP':
        raise ValueError('Unexpected source root-motion policy')
    return {
        'name': clip_name,
        'durationSeconds': finite_num(times[-1]),
        'metersPerArtUnit': finite_num(scale),
        'rootCycleDeltaArtUnits': [finite_num(v) for v in delta],
        'rootMotionPolicy': extras['root_motion_policy'],
        'samples': [[finite_num(t), *[finite_num(v) for v in p]]
                    for t, p in zip(times, positions)],
    }


def build_data():
    manifest = json.loads(CONTACT_AUDIT.read_text(encoding='utf-8'))
    metrics = json.loads(METRIC_AUDIT.read_text(encoding='utf-8'))
    if manifest['m3_assets_approved'] != 0 or manifest['art_acceptance'] or manifest['camera_frozen']:
        raise ValueError('Experimental rig trial unexpectedly marked production approved')
    lookup = {r['stem']: r for r in metrics['characters']}
    actors = []
    for r in manifest['characters']:
        stem = r['stem']
        content = (ROOT / r['output_path']).read_bytes()
        if hashlib.sha256(content).hexdigest() != r['output_sha256']:
            raise ValueError('Contact trial GLB SHA mismatch: ' + stem)
        doc, binary = decode_glb(content)
        source = lookup[stem]
        scale = source['meters_per_legacy_authoring_unit_candidate']
        clips = {}
        for name in CLIPS:
            record = root_track(doc, binary, name, scale, stem)
            if not np.allclose(np.array(record['rootCycleDeltaArtUnits']),
                               r['clips'][name]['stride_legacy_units'] * np.array([0, 1, 0]), atol=1e-6):
                raise ValueError('Stride mismatch against Pre7 independent contact audit')
            clips[name] = record
        actors.append({
            'stem': stem,
            'candidateHeightMeters': source['target_display_height_m'],
            'candidateScale': scale,
            'candidateFloorOffsetMeters': source['ground_origin_adjustment_m_candidate'],
            'glbSha256': r['output_sha256'],
            'clips': clips,
        })
    if len(actors) != 8:
        raise ValueError('Expected eight original experiment rigs')
    return {
        'schemaVersion': '2.0.0',
        'status': 'M2_ROOT_MOTION_RUNTIME_EXPERIMENT_NOT_APPROVED',
        'm3AssetsApproved': 0,
        'blenderReviewed': False,
        'gameRuntimeIntegrated': False,
        'rootStrategy': 'accumulate complete cycle delta at entity transform exactly once; keep pose root GLB local',
        'visualPreviewActors': list(PREVIEW_ACTORS),
        'spriteFramesPerClip': FRAMES,
        'spriteCell': [CELL_W, CELL_H],
        'actors': actors,
    }


def render_pose_sprite(parts, scale, offset, root_anim_units):
    """Render real GLB CPU-skinned triangles with Root translation removed.

    This does not modify the GLB. Runtime reintroduces root movement via the
    continuous world transform. The pose is not normalized independently.
    """
    canvas = Image.new('RGBA', (CELL_W, CELL_H), (0, 0, 0, 0))
    brush = ImageDraw.Draw(canvas)
    light = np.array([-.38, -.35, .88])
    light /= np.linalg.norm(light)
    faces = []
    for coords, indices, material in parts:
        vertices = (coords - root_anim_units) * scale
        vertices[:, 2] += offset
        px = np.stack([
            CELL_W * .48 + (vertices[:, 0] * .98 - vertices[:, 1] * .22) * 92,
            CELL_H - 19 - vertices[:, 2] * 91 + (vertices[:, 0] + vertices[:, 1]) * 8,
        ], axis=1)
        for aa, bb, cc in indices:
            tri = vertices[[aa, bb, cc]]
            normal = np.cross(tri[1] - tri[0], tri[2] - tri[0])
            length = float(np.linalg.norm(normal))
            if length < 1e-10:
                continue
            shade = .72 + .28 * max(0, float(np.dot(normal / length, light)))
            color = tuple(max(0, min(255, round(255 * float(x) * shade))) for x in material[:3])
            faces.append((float((tri[:, 0] + tri[:, 1]).mean()),
                          [tuple(float(v) for v in px[i]) for i in (aa, bb, cc)],
                          color + (255,)))
    for _, polygon, color in sorted(faces, key=lambda x: -x[0]):
        brush.polygon(polygon, fill=color)
    return canvas


def sample_root(track, at):
    keys = track['samples']
    for i in range(1, len(keys)):
        if at <= keys[i][0]:
            a, b = keys[i-1], keys[i]
            t = (at - a[0]) / (b[0] - a[0])
            return np.array([a[k] + (b[k] - a[k]) * t for k in (1, 2, 3)])
    return np.array(keys[-1][1:])


def render_sprite_atlas(report):
    image = Image.new('RGBA', (CELL_W * FRAMES, CELL_H * 3 * len(PREVIEW_ACTORS)), (0, 0, 0, 0))
    actors = {r['stem']: r for r in report['actors']}
    for actor_idx, stem in enumerate(PREVIEW_ACTORS):
        entry = actors[stem]
        content = (ROOT / f'character/contact_trials/{stem}-contact-experimental.glb').read_bytes()
        doc, binary = decode_glb(content)
        unwrapped = unwrapped_pose_doc(doc)
        for clip_idx, clip in enumerate(CLIPS):
            track = entry['clips'][clip]
            for frame in range(FRAMES):
                t = track['durationSeconds'] * frame / FRAMES
                # Both skin and the Root sampler are evaluated from the real GLB.
                geometry = skin_geometry(unwrapped, binary, clip, t)
                pose = render_pose_sprite(geometry, entry['candidateScale'],
                                          entry['candidateFloorOffsetMeters'], sample_root(track, t))
                image.paste(pose, (frame * CELL_W, (actor_idx * 3 + clip_idx) * CELL_H))
    buffer = io.BytesIO()
    image.save(buffer, format='PNG', optimize=True)
    return buffer.getvalue()


def build_html(report, png):
    engine = JS_MODULE.read_text(encoding='utf-8')
    html = (ROOT / 'tools/root-motion-player.template.html').read_text(encoding='utf-8')
    return (html.replace('/*__ROOT_MOTION_ENGINE__*/', engine)
            .replace('__TRACK_DATA_JSON__', json.dumps(report, separators=(',', ':'), ensure_ascii=True))
            .replace('__ATLAS_BASE64__', base64.b64encode(png).decode('ascii')))


def main():
    parser = argparse.ArgumentParser()
    modes = parser.add_mutually_exclusive_group(required=True)
    modes.add_argument('--write', action='store_true')
    modes.add_argument('--check', action='store_true')
    modes.add_argument('--visual-check', action='store_true')
    opts = parser.parse_args()
    report = build_data()
    manifest = json.dumps(report, ensure_ascii=False, indent=2) + '\n'
    if opts.write:
        sprite = render_sprite_atlas(report)
        OUT_ATLAS.write_bytes(sprite)
        OUT_JSON.write_text(manifest, encoding='utf-8')
        OUT_HTML.write_text(build_html(report, sprite), encoding='utf-8')
    else:
        if OUT_JSON.read_text(encoding='utf-8') != manifest:
            raise SystemExit('Root-motion JSON drift: regenerate with --write')
        sprite = OUT_ATLAS.read_bytes()
        if opts.visual_check and sprite != render_sprite_atlas(report):
            raise SystemExit('Real-skinned root-motion sprite atlas drift')
        with Image.open(OUT_ATLAS) as atlas:
            atlas.load()
            if atlas.size != (CELL_W * FRAMES, CELL_H * 3 * len(PREVIEW_ACTORS)) or atlas.mode != 'RGBA':
                raise ValueError('Corrupt root-motion sprite atlas')
        if OUT_HTML.read_text(encoding='utf-8') != build_html(report, sprite):
            raise SystemExit('Offline root-motion HTML differs from checked manifest/script/atlas')
    print(f'PASS actual GLB root tracks: {len(report["actors"])} actors x 3 clips; '
          f'{len(PREVIEW_ACTORS)} real skinned sprite actors x {FRAMES} frames x 3 actions; '
          'status stays M2 NOT APPROVED')


if __name__ == '__main__':
    main()
