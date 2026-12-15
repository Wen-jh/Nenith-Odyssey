#!/usr/bin/env python3
"""M2 contact trial invariants: real skinned feet, root-cycle contract, bone lengths."""
from __future__ import annotations
import hashlib
import json
import math
import sys
from pathlib import Path

import numpy as np

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from build_contact_motion_trials import (
    NEW_CLIPS, INPUT, DEST, MANIFEST, FRAMES, STRIDES, solve_leg,
    decode_glb, unwrapped_pose_doc, neutral_sole_refs)
from calibrate_rig_metrics import foot_masks, metrics_for_clip, CONFIG, AUDIT
from render_rig_motion_sheet import pose_matrix

manifest=json.loads(MANIFEST.read_text(encoding='utf-8'))
metric=json.loads(AUDIT.read_text(encoding='utf-8'))
cfg=json.loads(CONFIG.read_text(encoding='utf-8'))
assert manifest['status']=='M2_CONTACT_IK_TRIAL_NOT_APPROVED'
assert manifest['m3_assets_approved']==0 and not manifest['art_acceptance'] and not manifest['camera_frozen']
assert manifest['previous_legacy_warning_instances']==24 and manifest['new_warning_instances']==0
assert len(manifest['characters'])==8

baseline_by_stem={r['stem']:r for r in metric['characters']}

for row in manifest['characters']:
    stem=row['stem']; baserec=baseline_by_stem[stem]
    source=(INPUT/f'{stem}-metric-candidate.glb').read_bytes()
    out=(DEST/f'{stem}-contact-experimental.glb').read_bytes()
    assert hashlib.sha256(source).hexdigest()==row['source_metric_sha256']
    assert hashlib.sha256(out).hexdigest()==row['output_sha256']
    sd,sb=decode_glb(source); doc,binary=decode_glb(out)
    assert binary[:len(sb)]==sb
    assert doc['animations'][:6]==sd['animations'] and doc['skins']==sd['skins']
    assert doc['meshes']==sd['meshes'] and doc['nodes']==sd['nodes']
    assert doc['extras']['nenith_contact_trial']['no_game_runtime_integration'] is True
    assert [a['name'] for a in doc['animations'][-3:]]==list(NEW_CLIPS)
    d=unwrapped_pose_doc(doc)
    masks=foot_masks(d,binary,cfg['foot_influence_min'])
    refs=neutral_sole_refs(doc,binary,cfg)
    scale=baserec['meters_per_legacy_authoring_unit_candidate']
    off=baserec['ground_origin_adjustment_m_candidate']
    for name in NEW_CLIPS:
        m=metrics_for_clip(d,binary,name,scale,off,masks,cfg)
        info=row['clips'][name]
        original=baserec['clip_diagnostics'][name.split('_')[0]]
        assert info['new_skinned_mesh_contact_diagnostic']==m
        oldslide=max(original['grounded_foot_slide_m'].values())
        newslide=max(m['grounded_foot_slide_m'].values())
        assert oldslide>=2*newslide, (stem,name,oldslide,newslide)
        assert m['warnings']==[], (stem,name,m['warnings'])
        assert m['ground_penetration_m']<.005
        assert m['max_both_feet_hover_m']<.025
        assert all(v>=20 for v in m['contact_sample_count'].values())
        assert info['stride_candidate_m']==round(info['stride_legacy_units']*scale,6)
        assert info['maximum_hip_to_ankle_legacy_units']<1.02
        animation=next(a for a in d['animations'] if a['name']==name)
        targets=[(d['nodes'][c['target']['node']]['name'],c['target']['path'])
                 for c in animation['channels']]
        assert len(targets)==len(set(targets)),f'duplicate target in {name}'
        assert ('Root','translation') in targets and ('Pelvis','translation') in targets
        assert all((bone,'rotation') in targets for bone in (
            'Thigh.L','Shin.L','Foot.L','Thigh.R','Shin.R','Foot.R'))
        # Validate hierarchy link lengths, exact planted-world contact anchor
        # and cyclic continuity with extracted root delta, not raw GLB looping.
        duration=info['duration_s']
        delta=info['stride_legacy_units']
        poses={}
        for i in range(33):
            u=i/32
            joint_matrices=pose_matrix(duration*u,d,binary,name)
            world={}
            for side,hip_idx,knee_idx,ankle_idx,x in (
                ('L',5,6,7,-.19),('R',8,9,10,.19)):
                bindpoints=[np.array([x,0.,1.12,1.]),
                            np.array([x,0.,.62,1.]),
                            np.array([x,0.,.10,1.])]
                joints=[hip_idx,knee_idx,ankle_idx]
                hip,knee,ankle=[(joint_matrices[j]@pt)[:3] for j,pt in zip(joints,bindpoints)]
                assert abs(float(np.linalg.norm(knee-hip))-.5)<1e-4,(stem,name,side,i,'thigh')
                assert abs(float(np.linalg.norm(ankle-knee))-.52)<1e-4,(stem,name,side,i,'shin')
                world[side]=ankle + refs[side]['sole_local_offset']
            poses[i]=world
        for side in ('L','R'):
            for i in range(33):
                planted=(name=='turn_contact' or
                        (side=='L' and i<=16) or (side=='R' and i>=16))
                if not planted: continue
                origin=poses[0][side] if side=='L' or name=='turn_contact' else poses[16][side]
                drift=float(np.linalg.norm(poses[i][side][:2]-origin[:2]))
                assert drift<.015,(stem,name,side,i,drift)
            # The terminal world position is displaced exactly one stride;
            # with consumption of root cycle delta, local pose is seamless.
            drift=poses[32][side]-poses[0][side]
            assert abs(drift[1]-delta)<.002 and abs(drift[0])<.002,(stem,name,side,drift)
        assert info['root_delta_discontinuous_without_extraction']==bool(delta)
    print('PASS IK skeleton/contact/cycle:',stem)

for bad in ((0,0,1.1),(0,0,-1.2)):
    try:
        solve_leg(np.array([0,0,0]),np.array(bad),0.)
    except ValueError: pass
    else: raise AssertionError('Unreachable joint did not reject')
print('PASS M2 contact trials: 8 real skinned rigs, 24 new clips, stance + loop + link lengths, M3 CLOSED')
