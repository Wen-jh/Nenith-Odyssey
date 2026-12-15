#!/usr/bin/env python3
"""End-to-end M2 GLB motion trial QA; checks actual binary animation accessors."""
import hashlib
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from build_rig_motion_trials import (CLIPS, ROOT as TOOL_ROOT, decode_glb,
    generate_trial, accessor_values, build_all)
from audit_asset_pipeline import parse_glb_bytes

assert ROOT == TOOL_ROOT
files = build_all()
assert len(files) == 10
assert all(p.is_file() and p.read_bytes() == content for p,content in files.items()), 'build output drift'
TOTAL_NEW_TRACKS = 0
for actor in ['gon','killua','kurapika','leorio','resident','courier','walker','stretcher']:
    src = (ROOT/'character/studio/output'/f'{actor}.glb').read_bytes()
    dest = (ROOT/'character/rig_trials'/f'{actor}-motion-prototype.glb').read_bytes()
    a, a_bin = decode_glb(src)
    b, b_bin = decode_glb(dest)
    assert len(a['animations']) == 3 and len(b['animations']) == 6
    assert b_bin[:len(a_bin)] == a_bin,actor
    assert b['animations'][:3] == a['animations']
    assert b['nodes'] == a['nodes'] and b['meshes'] == a['meshes'] and b['skins'] == a['skins']
    assert b['materials'] == a['materials']
    assert b['extras']['nenith_trial']['status'] == 'M2_EXPERIMENTAL_NOT_PRODUCTION'
    assert b['extras']['nenith_trial']['raw_source_sha256'] == hashlib.sha256(src).hexdigest()
    assert parse_glb_bytes(dest)['bones'] == 17
    assert parse_glb_bytes(dest)['clips'] == ['idle','walk','run','turn','interact','hurt']
    names = {n['name']:i for i,n in enumerate(b['nodes'])}
    for clip in b['animations'][3:]:
        expected = CLIPS[clip['name']]
        targets = set()
        peak = 0
        for c in clip['channels']:
            target = c['target']
            assert target['path'] == 'rotation'
            assert target['node'] not in targets,'duplicate animation target'
            targets.add(target['node'])
            assert target['node'] in {names[n] for n in expected['rotations']}
            assert b['nodes'][target['node']]['name'] not in {'Thigh.L','Thigh.R','Shin.L','Shin.R','Foot.L','Foot.R','Pelvis'}
            sampler = clip['samplers'][c['sampler']]
            assert sampler['interpolation'] == 'LINEAR'
            times = accessor_values(b,b_bin,sampler['input'])
            quats = accessor_values(b,b_bin,sampler['output'])
            assert len(times) == len(quats) == 6
            assert times[0] == 0 and all(x < y for x,y in zip(times,times[1:]))
            assert math.isclose(times[-1],expected['times'][-1],abs_tol=1e-5)
            assert all(len(q)==4 and abs(math.hypot(*q)-1)<1e-5 for q in quats)
            assert all(abs(x-y)<1e-5 for x,y in zip(quats[0],[0,0,0,1]))
            assert all(abs(x-y)<1e-5 for x,y in zip(quats[-1],[0,0,0,1]))
            peak=max(peak, *(2*math.acos(min(1,abs(q[3]))) for q in quats))
            TOTAL_NEW_TRACKS += 1
        assert len(targets) >= 5
        assert peak > 0.20, f'{actor} {clip["name"]}: no meaningful movement'
    # Reproduction from read-only source must reproduce bytes deterministically.
    assert dest == generate_trial(src)

# Corrupt model input must fail closed.
try:
    generate_trial(src[:-13])
except (ValueError,KeyError,IndexError):
    pass
else:
    raise AssertionError('Truncated legacy GLB unexpectedly accepted')
assert TOTAL_NEW_TRACKS == 8 * sum(len(c['rotations']) for c in CLIPS.values())
print(f'PASS M2 real GLB motion tracks: 8 prototypes, 24 new clips, {TOTAL_NEW_TRACKS} animated bone channels, original skins/animations/bytes unchanged, repeatable; NO production approval')
