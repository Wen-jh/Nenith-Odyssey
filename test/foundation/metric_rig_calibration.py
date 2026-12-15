#!/usr/bin/env python3
"""M2 GLB metric-wrapper and planted-foot diagnostics; not visual sign-off."""
from __future__ import annotations
import copy
import hashlib
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
import calibrate_rig_metrics as metric
from build_rig_motion_trials import decode_glb
from render_rig_motion_sheet import skin_geometry

std = json.loads(metric.STANDARDS.read_text(encoding='utf-8'))
cfg = json.loads(metric.CONFIG.read_text(encoding='utf-8'))
metric.validate_config(cfg, std)
audit = json.loads(metric.AUDIT.read_text(encoding='utf-8'))
assert audit['status'] == 'DIAGNOSTIC_ONLY_NO_PRODUCTION_APPROVAL'
assert audit['m3_assets_approved'] == 0
assert audit['camera_accepted'] is False and audit['scale_accepted'] is False
assert audit['total_rigs'] == 8 and audit['total_clips'] == 48
assert audit['warning_clip_instances'] >= 8, 'Expected known legacy sliding to be flagged'

for rec in audit['characters']:
    stem = rec['stem']
    src = metric.IN_DIR / (stem+'-motion-prototype.glb')
    dst = metric.OUT_DIR / (stem+'-metric-candidate.glb')
    original = src.read_bytes()
    new = dst.read_bytes()
    od, ob = decode_glb(original)
    nd, nb = decode_glb(new)
    assert rec['source_sha256'] == hashlib.sha256(original).hexdigest()
    assert rec['candidate_sha256'] == hashlib.sha256(new).hexdigest()
    assert nb == ob, f'{stem}: binary modified instead of using scene wrapper'
    assert nd['animations'] == od['animations'], f'{stem}: animations modified'
    assert nd['skins'] == od['skins'], f'{stem}: skin changed'
    assert nd['meshes'] == od['meshes'], f'{stem}: meshes changed'
    assert nd['accessors'] == od['accessors'], f'{stem}: accessors changed'
    assert nd['bufferViews'] == od['bufferViews'], f'{stem}: buffer views changed'
    assert nd['nodes'][:len(od['nodes'])] == od['nodes'], f'{stem}: legacy rig changed'
    wrapper_idx = len(od['nodes'])
    assert nd['scenes'][nd['scene']]['nodes'] == [wrapper_idx]
    wrapper = nd['nodes'][wrapper_idx]
    assert wrapper['children'] == od['scenes'][od['scene']]['nodes'] == [0,17]
    assert wrapper['name'] == 'M2_METRIC_CANDIDATE_NOT_APPROVED'
    assert wrapper['extras']['do_not_auto_promote'] is True
    assert len(set(wrapper['scale'])) == 1, f'{stem}: nonuniform anatomy stretch'
    scale = wrapper['scale'][0]
    offset = wrapper['translation'][2]
    assert math.isclose(scale, rec['meters_per_legacy_authoring_unit_candidate'], abs_tol=1e-10)
    assert math.isclose(offset, rec['ground_origin_adjustment_m_candidate'], abs_tol=1e-10)
    assert math.isclose(rec['idle_normalized_height_m'], rec['target_display_height_m'], abs_tol=1e-5)
    # Verify the metric transform applied to the REAL skinned neutral geometry.
    neutral = skin_geometry(od, ob, 'idle', 0.0)
    vertices = [part[0] for part in neutral]
    floor_z = min(float(v[:,2].min()) for v in vertices) * scale + offset
    top_z = max(float(v[:,2].max()) for v in vertices) * scale + offset
    assert abs(floor_z) < 1e-7, (stem, floor_z)
    assert abs(top_z - rec['target_display_height_m']) < 1e-6, (stem, top_z)
    assert set(rec['clip_diagnostics']) == set(metric.REQUIRED)
    assert rec['approval'] == 'BLOCKED_PENDING_BLENDER_AND_VISUAL_QA'
    # Every original GLB must remain exactly as recorded in the audit.
    for name, detail in rec['clip_diagnostics'].items():
        assert detail['samples'] >= 25
        assert detail['duration_s'] > 0
        assert detail['max_mesh_z_m'] > detail['lowest_mesh_z_m']
        for side in ('L','R'):
            assert detail['contact_sample_count'][side] >= 0
            assert all(math.isfinite(float(v)) for v in detail['foot_z_bounds_m'][side])
    print('PASS metric GLB and skinned pose:', stem, 'flags', rec['warning_clips'])

for key, bad in [
    ('status','M2_APPROVED'), ('sample_count_per_clip',1),
    ('foot_influence_min', -1), ('foot_contact_max_height_m', float('nan')),
]:
    tmp = copy.deepcopy(cfg)
    tmp[key] = bad
    try:
        metric.validate_config(tmp, std)
    except ValueError:
        pass
    else:
        raise AssertionError(f'Invalid input not rejected: {key}')
for key, bad in [('ground_penetration', -1), ('grounded_foot_slide', .8)]:
    tmp = copy.deepcopy(cfg)
    tmp['warning_thresholds_m'][key] = bad
    try:
        metric.validate_config(tmp, std)
    except ValueError:
        pass
    else:
        raise AssertionError(f'Invalid threshold not rejected: {key}')
try:
    metric.build_one('gon', float('nan'), cfg, std)
except ValueError:
    pass
else:
    raise AssertionError('Nonfinite height not rejected')

print('PASS M2 metric validation: 8 actual skinned GLB wrappers, original bytes, finite ground contacts, approvals CLOSED')
