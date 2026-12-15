#!/usr/bin/env python3
"""M2 asset compliance tests: verify bad evidence cannot become production art."""
import copy
import json
import struct
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
import audit_asset_pipeline as A

config = A.load_config()
report = A.make_report()
assert len(report['models']) == 8
assert report['summary']['legacy_glb'] == 8
assert report['summary']['legacy_webp_atlases'] == 8
assert report['summary']['legacy_turntables'] == 8
assert report['summary']['structural_errors'] == 0
assert report['summary']['legacy_models_with_all_six_clips'] == 0
assert report['summary']['metric_scale_mappings_verified'] == 0
assert report['summary']['approved_production_assets'] == 0
assert all(not a['editable_blend_source_verified'] for a in report['models'])
assert all(set(a['missing_required_clips']) == {'turn', 'interact', 'hurt'} for a in report['models'])
assert all(a['raw_mesh_bounds']['z_span_authoring_units'] > 2.0 for a in report['models'])

# Seven deliberate corruptions or false approval attempts must be rejected.
rejected = 0
for field, value in [('reference_policy', 'AUTO_APPROVE'),
                     ('legacy_asset_units', 'METRES'),
                     ('required_humanoid_clips', ['idle'])]:
    bad = copy.deepcopy(config)
    bad[field] = value
    with tempfile.TemporaryDirectory() as folder:
        f = Path(folder) / 'config.json'
        f.write_text(json.dumps(bad), encoding='utf-8')
        try:
            A.load_config(f)
        except A.AuditError:
            rejected += 1
        else:
            raise AssertionError('False production approval was accepted: '+field)
for change in ('source_blend', 'art_units_to_meters'):
    bad = copy.deepcopy(config)
    bad['legacy_roster'][0][change] = 'false.blend' if change == 'source_blend' else 1
    with tempfile.TemporaryDirectory() as folder:
        f = Path(folder) / 'config.json'
        f.write_text(json.dumps(bad), encoding='utf-8')
        try:
            A.load_config(f)
        except A.AuditError:
            rejected += 1
        else:
            raise AssertionError('Unknown art evidence was accepted')

bad = copy.deepcopy(config)
bad['production_slots'][0]['status'] = 'ACCEPTED_PRODUCTION'
with tempfile.TemporaryDirectory() as folder:
    p = Path(folder) / 'config.json'
    p.write_text(json.dumps(bad), encoding='utf-8')
    try: A.load_config(p)
    except A.AuditError: rejected += 1
    else: raise AssertionError('Unreviewed production slot was accepted')

bad = copy.deepcopy(config)
bad['legacy_roster'][0]['stem'] = '../unsafe'
with tempfile.TemporaryDirectory() as folder:
    p = Path(folder) / 'config.json'
    p.write_text(json.dumps(bad), encoding='utf-8')
    try: A.load_config(p)
    except A.AuditError: rejected += 1
    else: raise AssertionError('Unsafe file path accepted')
assert rejected == 7

real_glb = (ROOT / 'character/studio/output/gon.glb').read_bytes()
real_webp = (ROOT / 'character/studio/output/gon.webp').read_bytes()
assert A.parse_glb_bytes(real_glb)['bones'] == 17
assert A.parse_webp_bytes(real_webp) == (736, 2244)
for bad in (b'', real_glb[:-1], b'BAD!' + real_glb[4:],
            real_glb[:4] + struct.pack('<I', 1) + real_glb[8:]):
    try: A.parse_glb_bytes(bad)
    except A.AuditError: pass
    else: raise AssertionError('Malformed binary model accepted')
for bad in (b'', real_webp[:-1], b'BAD!' + real_webp[4:]):
    try: A.parse_webp_bytes(bad)
    except A.AuditError: pass
    else: raise AssertionError('Malformed image atlas accepted')

# Asset audit outputs must be deterministic to detect accidental asset changes.
assert A.JSON_OUT.read_text(encoding='utf-8') == json.dumps(report, ensure_ascii=False, indent=2) + '\n'
print(f'PASS asset production audit: 8 model/atlas pairs, 7 false approvals + 7 binary corruptions rejected; all M2/M3 gates closed.')
