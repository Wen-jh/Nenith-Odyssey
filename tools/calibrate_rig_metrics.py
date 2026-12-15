#!/usr/bin/env python3
"""Make *reversible* metric-scale GLB trial copies and audit actual skinned feet.

Unlike a visual thumbnail, this tool derives geometry bounds from the skinned
GLB at idle t=0, fixes one transform for EVERY animation pose, and samples each
actual foot-weighted vertex cluster throughout all six clips. It does not
create an accepted Blender asset, infer canonical heights, or change the game.

    python3 tools/calibrate_rig_metrics.py --write
    python3 tools/calibrate_rig_metrics.py --check
"""
from __future__ import annotations
import argparse
import hashlib
import json
import math
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from build_rig_motion_trials import decode_glb, encode_glb  # noqa: E402
from render_rig_motion_sheet import read_accessor, skin_geometry  # noqa: E402

CONFIG = ROOT / 'data/foundation/metric-rig-targets-v2.json'
STANDARDS = ROOT / 'data/foundation/standards-v2.json'
IN_DIR = ROOT / 'character/rig_trials'
OUT_DIR = ROOT / 'character/metric_trials'
AUDIT = ROOT / 'data/foundation/rig-metric-audit-v2.json'
REQUIRED = ('idle', 'walk', 'run', 'turn', 'interact', 'hurt')


def finite_round(value: float, digits: int = 6) -> float:
    if not math.isfinite(float(value)):
        raise ValueError('Nonfinite metric in rig')
    return round(float(value), digits)


def foot_masks(doc: dict, binary: bytes, foot_weight: float) -> dict:
    names = [doc['nodes'][node]['name'] for node in doc['skins'][0]['joints']]
    out = {}
    for side in ('L', 'R'):
        joint = names.index('Foot.' + side)
        selections = []
        total = 0
        for prim in doc['meshes'][0]['primitives']:
            a = prim['attributes']
            joints = read_accessor(doc, binary, a['JOINTS_0']).astype(int)
            weights = read_accessor(doc, binary, a['WEIGHTS_0']).astype(float)
            mask = (np.where(joints == joint, weights, 0.0).sum(axis=1) >= foot_weight)
            selections.append(mask)
            total += int(mask.sum())
        if total < 20:
            raise ValueError('Missing skinned foot vertices: ' + side)
        out[side] = selections
    return out


def get_limits(parts: list, scale: float, offset: float):
    bounds = [p[0] for p in parts]
    bottom = min(float(a[:, 2].min()) for a in bounds) * scale + offset
    top = max(float(a[:, 2].max()) for a in bounds) * scale + offset
    return bottom, top


def pose_metrics(parts: list, masks: dict, scale: float, offset: float, cfg: dict):
    result = {}
    for side, selectors in masks.items():
        verts = np.concatenate([part[0][select] for part, select in zip(parts, selectors)])
        verts = verts * scale
        verts[:, 2] += offset
        zmin = float(verts[:, 2].min())
        # Each foot's ground contact centroid is computed from the actual mesh.
        near = verts[:, 2] <= zmin + cfg['foot_contact_slice_m']
        centroid = np.mean(verts[near, :2], axis=0)
        result[side] = {'z': zmin, 'xy': centroid}
    return result


def metrics_for_clip(doc, binary, clip, scale, offset, masks, cfg):
    anim = next(x for x in doc['animations'] if x['name'] == clip)
    # Use all keyframe times as well as a uniform grid (avoids undersampling peaks).
    times = [0.0]
    for sampler in anim['samplers']:
        times.extend(float(v[0]) for v in read_accessor(doc, binary, sampler['input']))
    stop = max(times)
    assert stop > 0
    times.extend(stop * i / (cfg['sample_count_per_clip'] - 1)
                 for i in range(cfg['sample_count_per_clip']))
    times = sorted(set(round(t, 8) for t in times))
    floor_bottoms = []
    top_heights = []
    foot_heights = {'L': [], 'R': []}
    contact_slide = {'L': 0.0, 'R': 0.0}
    start_contact = {'L': None, 'R': None}
    contact_count = {'L': 0, 'R': 0}
    hover = 0.0
    for t in times:
        parts = skin_geometry(doc, binary, clip, t)
        bottom, top = get_limits(parts, scale, offset)
        floor_bottoms.append(bottom)
        top_heights.append(top)
        feet = pose_metrics(parts, masks, scale, offset, cfg)
        hover = max(hover, min(feet['L']['z'], feet['R']['z']))
        for side in ('L', 'R'):
            pt = feet[side]
            foot_heights[side].append(pt['z'])
            if pt['z'] <= cfg['foot_contact_max_height_m']:
                contact_count[side] += 1
                if start_contact[side] is None:
                    start_contact[side] = pt['xy']
                contact_slide[side] = max(contact_slide[side],
                                          float(np.linalg.norm(pt['xy'] - start_contact[side])))
            else:
                start_contact[side] = None
    penetration = max(0, -min(floor_bottoms))
    limits = cfg['warning_thresholds_m']
    slide = max(contact_slide.values())
    alerts = []
    if penetration > limits['ground_penetration']:
        alerts.append('GROUND_PENETRATION')
    if slide > limits['grounded_foot_slide']:
        alerts.append('FOOT_CONTACT_SLIDE')
    if hover > limits['both_feet_hover']:
        alerts.append('BOTH_FEET_HOVER')
    return {
        'duration_s': finite_round(stop), 'samples': len(times),
        'lowest_mesh_z_m': finite_round(min(floor_bottoms)),
        'max_mesh_z_m': finite_round(max(top_heights)),
        'ground_penetration_m': finite_round(penetration),
        'max_both_feet_hover_m': finite_round(max(0, hover)),
        'grounded_foot_slide_m': {k: finite_round(v) for k, v in contact_slide.items()},
        'contact_sample_count': contact_count,
        'foot_z_bounds_m': {side: [finite_round(min(vals)), finite_round(max(vals))]
                            for side, vals in foot_heights.items()},
        'warnings': alerts,
    }


def build_one(stem: str, target: float, cfg: dict, standards: dict):
    if not isinstance(target, (float, int)) or not math.isfinite(target) or not .8 <= target <= 2.5:
        raise ValueError('Unreasonable or nonfinite candidate height')
    raw = (IN_DIR / f'{stem}-motion-prototype.glb').read_bytes()
    doc, binary = decode_glb(raw)
    assert [a['name'] for a in doc['animations']] == list(REQUIRED)
    assert len(doc['skins'][0]['joints']) == 17
    assert doc['scenes'][doc.get('scene', 0)]['nodes'] == [0, 17]
    neutral = skin_geometry(doc, binary, 'idle', 0.0)
    z0 = min(float(part[0][:, 2].min()) for part in neutral)
    z1 = max(float(part[0][:, 2].max()) for part in neutral)
    span = z1 - z0
    if span <= 1 or span >= 6:
        raise ValueError(f'Unusual model authoring span: {stem} {span}')
    scale = round(target / span, 10)
    offset = round(-z0 * scale, 10)
    # Measurements are performed with the same constant scene wrapper on all frames.
    masks = foot_masks(doc, binary, cfg['foot_influence_min'])
    clips = {clip: metrics_for_clip(doc, binary, clip, scale, offset, masks, cfg)
             for clip in REQUIRED}
    wrapper = len(doc['nodes'])
    roots = doc['scenes'][doc.get('scene', 0)]['nodes'][:]
    doc['nodes'].append({
        'name': 'M2_METRIC_CANDIDATE_NOT_APPROVED',
        'translation': [0, 0, offset],
        'scale': [scale, scale, scale],
        'children': roots,
        'extras': {'qa_status': 'M2_METRIC_TRIAL_NOT_APPROVED',
                   'do_not_auto_promote': True},
    })
    doc['scenes'][doc.get('scene', 0)]['nodes'] = [wrapper]
    doc.setdefault('extras', {})['nenith_metric_trial'] = {
        'status': 'NOT_APPROVED', 'source_sha256': hashlib.sha256(raw).hexdigest(),
        'world_scale_reference': standards['id'],
        'target_display_height_m': target, 'actual_legacy_units': 'UNKNOWN',
        'calibration': 'CONSTANT_SCENE_PARENT_TRANSFORM',
        'blender_review_required': True,
    }
    final = encode_glb(doc, binary)
    decoded, final_binary = decode_glb(final)
    assert final_binary[:len(binary)] == binary
    assert decoded['animations'] == decode_glb(raw)[0]['animations']
    assert decoded['skins'] == decode_glb(raw)[0]['skins']
    assert decoded['meshes'] == decode_glb(raw)[0]['meshes']
    assert decoded['scenes'][0]['nodes'] == [wrapper]
    assert decoded['nodes'][wrapper]['children'] == roots
    rec = {
        'stem': stem, 'human_class': cfg['rig_classifications'][stem],
        'target_display_height_m': target,
        'measured_idle_authoring_height_units': finite_round(span),
        'measured_idle_base_z_units': finite_round(z0),
        'meters_per_legacy_authoring_unit_candidate': scale,
        'ground_origin_adjustment_m_candidate': offset,
        'idle_normalized_height_m': finite_round(span * scale),
        'source_sha256': hashlib.sha256(raw).hexdigest(),
        'candidate_sha256': hashlib.sha256(final).hexdigest(),
        'candidate_path': f'character/metric_trials/{stem}-metric-candidate.glb',
        'clip_diagnostics': clips,
        'warning_clips': [clip for clip, m in clips.items() if m['warnings']],
        'approval': 'BLOCKED_PENDING_BLENDER_AND_VISUAL_QA',
    }
    return final, rec


def validate_config(cfg: dict, std: dict):
    if cfg.get('schema_version') != '2.0.0' or cfg.get('status') != 'M2_METRIC_TRIAL_NOT_APPROVED':
        raise ValueError('Metric candidate profile cannot declare production approval')
    if std.get('camera', {}).get('freeze_status') != 'UNFROZEN':
        raise ValueError('Metric trial requires an explicitly unfrozen camera')
    if cfg.get('source_class') != 'G' or cfg.get('quality_gate', '').find('never auto-approve') == -1:
        raise ValueError('Metric trial must remain a game-side diagnostic')
    samples = cfg.get('sample_count_per_clip')
    if not isinstance(samples, int) or not 10 <= samples <= 160:
        raise ValueError('Insufficient or excessive pose samples')
    for key, lo, hi in [('foot_influence_min', .30, .95),
                        ('foot_contact_max_height_m', .005, .12),
                        ('foot_contact_slice_m', .005, .10)]:
        v = cfg.get(key)
        if not isinstance(v, (int, float)) or not math.isfinite(v) or not lo <= v <= hi:
            raise ValueError('Invalid metric contact threshold: ' + key)
    for k in ('ground_penetration', 'grounded_foot_slide', 'both_feet_hover'):
        v = cfg.get('warning_thresholds_m', {}).get(k)
        if not isinstance(v, (int, float)) or not math.isfinite(v) or not .001 <= v <= .20:
            raise ValueError('Invalid warning threshold: ' + k)
    for stem, cls in cfg.get('rig_classifications', {}).items():
        if cls not in std.get('human_classes', {}) or not isinstance(stem, str):
            raise ValueError('Unrecognized candidate model classification')
    if len(cfg.get('rig_classifications', {})) != 8:
        raise ValueError('Expected all eight original legacy rigs')


def generate():
    cfg = json.loads(CONFIG.read_text(encoding='utf-8'))
    std = json.loads(STANDARDS.read_text(encoding='utf-8'))
    validate_config(cfg, std)
    assert std['camera']['freeze_status'] == 'UNFROZEN'
    assert cfg['status'] == 'M2_METRIC_TRIAL_NOT_APPROVED'
    assert sorted(cfg['rig_classifications']) == sorted(p.name.removesuffix('-motion-prototype.glb')
                                                          for p in IN_DIR.glob('*-motion-prototype.glb'))
    candidates = {}
    records = []
    for stem, klass in sorted(cfg['rig_classifications'].items()):
        height = std['human_classes'][klass]['standing_height_m']
        bytes_, record = build_one(stem, height, cfg, std)
        candidates[stem] = bytes_
        records.append(record)
    warnings = sum(len(x['warning_clips']) for x in records)
    manifest = {
        'schema_version': '2.0.0',
        'status': 'DIAGNOSTIC_ONLY_NO_PRODUCTION_APPROVAL',
        'source_class': 'G',
        'source_standards': std['id'],
        'camera_accepted': False, 'scale_accepted': False, 'm3_assets_approved': 0,
        'unit_note': 'Experimental visual conversion; not canonical character heights',
        'diagnostic_method': 'actual skinned GLB mesh and Foot.L/R influence, 25+ samples/clip',
        'thresholds_m': cfg['warning_thresholds_m'],
        'total_rigs': len(records), 'total_clips': len(records) * len(REQUIRED),
        'warning_clip_instances': warnings,
        'characters': records,
    }
    return candidates, json.dumps(manifest, ensure_ascii=False, indent=2) + '\n'


def main():
    parser = argparse.ArgumentParser()
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--write', action='store_true')
    group.add_argument('--check', action='store_true')
    args = parser.parse_args()
    candidates, manifest = generate()
    if args.write:
        OUT_DIR.mkdir(parents=True, exist_ok=True)
        for stem, binary in candidates.items():
            (OUT_DIR / f'{stem}-metric-candidate.glb').write_bytes(binary)
        AUDIT.write_text(manifest, encoding='utf-8')
        print(f'WROTE M2 metric diagnostic: {len(candidates)} reversible GLBs and JSON')
    else:
        for stem, binary in candidates.items():
            output = OUT_DIR / f'{stem}-metric-candidate.glb'
            if not output.is_file() or output.read_bytes() != binary:
                raise SystemExit(f'M2 candidate stale or modified: {output}')
        if not AUDIT.is_file() or AUDIT.read_text(encoding='utf-8') != manifest:
            raise SystemExit('M2 metric audit stale or modified')
        print(f'PASS M2 metric candidates: {len(candidates)} scale wrappers, '
              'all clips sampled, originals untouched, approval gates CLOSED')
    obj = json.loads(manifest)
    for character in obj['characters']:
        print(f"  {character['stem']:10s}  factor={character['meters_per_legacy_authoring_unit_candidate']:.6f}"
              f"  candidate height={character['target_display_height_m']:.2f}m"
              f"  warning clips={len(character['warning_clips'])}")
    print('Warning-clip instances:', obj['warning_clip_instances'])


if __name__ == '__main__':
    main()
