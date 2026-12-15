#!/usr/bin/env python3
"""Author reversible root-motion + two-bone IK contact trials from M2 metric GLBs.

Genuinely new skinned-bone clips, NOT a runtime/game patch or production animation.
The original six clips, mesh buffers, rigging and model units remain unmodified.
Looping requires extraction of per-cycle root displacement by a future player;
otherwise a GLB viewer will visibly jump the character backwards every loop.

    python3 tools/build_contact_motion_trials.py --write
    python3 tools/build_contact_motion_trials.py --check
"""
from __future__ import annotations
import argparse
import hashlib
import json
import math
import struct
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from build_rig_motion_trials import decode_glb, encode_glb  # noqa: E402
from calibrate_rig_metrics import foot_masks, metrics_for_clip, validate_config  # noqa: E402
from render_rig_motion_sheet import read_accessor, skin_geometry  # noqa: E402

INPUT = ROOT / 'character/metric_trials'
DEST = ROOT / 'character/contact_trials'
MANIFEST = ROOT / 'data/foundation/rig-contact-trials-v2.json'
METRIC_AUDIT = ROOT / 'data/foundation/rig-metric-audit-v2.json'
METRIC_CONFIG = ROOT / 'data/foundation/metric-rig-targets-v2.json'
NEW_CLIPS = ('walk_contact', 'run_contact', 'turn_contact')
LEG_CHAIN = ('Thigh.L','Shin.L','Foot.L','Thigh.R','Shin.R','Foot.R')
FRAMES = 33
# These remain design experiments, not final stride and head-height standards.
STRIDES = {'walk_contact': 0.48, 'run_contact': 0.64}
LIFT = {'walk_contact': 0.18, 'run_contact': 0.24}
PELVIS_BASE = 1.085
# The low sole vertices are driven partly by adjacent-shin weights in motion.
# This tiny raw-unit IK target adjustment corrects that measured skin deformation.
SOLE_CONTACT_ADJUST = 0.025


def unit(v):
    v = np.asarray(v, dtype=float)
    d = float(np.linalg.norm(v))
    if d < 1e-10 or not math.isfinite(d):
        raise ValueError('Zero or nonfinite leg vector')
    return v / d


def qnorm(q):
    return unit(q)


def qmul(a, b):
    x,y,z,w = a; X,Y,Z,W = b
    return np.array([w*X+x*W+y*Z-z*Y,
                     w*Y-x*Z+y*W+z*X,
                     w*Z+x*Y-y*X+z*W,
                     w*W-x*X-y*Y-z*Z], dtype=float)


def qinv(q):
    return np.array([-q[0],-q[1],-q[2],q[3]])


def qaxis(axis, radians):
    s,c=math.sin(radians/2),math.cos(radians/2)
    return np.array([axis[0]*s,axis[1]*s,axis[2]*s,c])


def rotate_z(vec, radians):
    c,s=math.cos(radians),math.sin(radians)
    x,y,z=vec
    return np.array([c*x-s*y,s*x+c*y,z])


def q_from_down(vec):
    # Maps a bone's native -Z axis to its world/root-space link direction.
    a=np.array([0.,0.,-1.]); b=unit(vec)
    d=float(np.dot(a,b))
    if d < -.999999:
        return np.array([1.,0.,0.,0.])
    return qnorm(np.r_[np.cross(a,b),1.+d])


def solve_leg(hip, ankle, root_yaw):
    """Two-bone IK: exact link lengths, forward-bending knee, flat planted foot.

    Works in Root's local frame. World-root yaw is compensated at the ankle,
    so during a turn soles do NOT rotate across the ground. No Foot translation
    tracks are authored (that would stretch the shin-to-foot connection).
    """
    l1,l2=.50,.52
    v=np.asarray(ankle)-np.asarray(hip)
    d=float(np.linalg.norm(v))
    if d >= l1+l2-1e-5 or d <= abs(l1-l2)+1e-5:
        raise ValueError('Unreachable IK stance/swing target: distance %.6f' % d)
    forward=unit(v)
    preferred=np.array([0.,1.,0.])
    bend=preferred-forward*float(np.dot(forward,preferred))
    if np.linalg.norm(bend)<1e-6:
        bend=np.array([1.,0.,0.])-forward*float(forward[0])
    bend=unit(bend)
    along=(l1*l1 + d*d-l2*l2)/(2*d)
    perpendicular=math.sqrt(max(0.,l1*l1-along*along))
    knee=np.asarray(hip)+along*forward+perpendicular*bend
    q_thigh=q_from_down(knee-hip)
    q_shin_global=q_from_down(np.asarray(ankle)-knee)
    q_shin_local=qnorm(qmul(qinv(q_thigh),q_shin_global))
    # In world the sole stays level and points in the same direction.
    world_flat_in_root=qaxis([0.,0.,1.],-root_yaw)
    q_foot_local=qnorm(qmul(qinv(q_shin_global),world_flat_in_root))
    assert abs(np.linalg.norm(knee-hip)-l1)<1e-7
    assert abs(np.linalg.norm(np.asarray(ankle)-knee)-l2)<1e-7
    return [q_thigh,q_shin_local,q_foot_local], d


def smoothstep(u):
    u=max(0.,min(1.,u))
    return u*u*(3-2*u)


def root_yaw_from_turn(t):
    # The authored turn/look action returns to zero at loop endpoints.
    time=(0.,.16,.36,.57,.75,.95)
    angle=(0.,.18,.65,.65,.18,0.)
    if t >= time[-1]: return angle[-1]
    i=next(i for i in range(len(time)-1) if time[i]<=t<time[i+1])
    # Slerp between yaw quaternions is nearly linear in angular space.
    f=(t-time[i])/(time[i+1]-time[i])
    return angle[i]*(1-f)+angle[i+1]*f


def foot_step(phase, stride, lift, side):
    # Left: plant half-cycle, swing half-cycle. Right: opposite.
    if side=='L':
        if phase<=.5:
            return 0.,0.,True
        u=(phase-.5)*2
        return stride*smoothstep(u),lift*math.sin(math.pi*u)**2,False
    if phase<.5:
        u=phase*2
        return -stride/2 + stride*smoothstep(u),lift*math.sin(math.pi*u)**2,False
    return stride/2,0.,True


def unwrapped_pose_doc(doc):
    # Candidate's last node is a metric scene wrapper, located *after* its children.
    # The historical CPU skinner expects parent-before-child authoring order.
    # Sample in legacy authoring units; scale and offset are applied during QA.
    assert doc['nodes'][-1]['name']=='M2_METRIC_CANDIDATE_NOT_APPROVED'
    return {**doc,'nodes':doc['nodes'][:-1]}

def neutral_sole_refs(doc,binary,config):
    doc=unwrapped_pose_doc(doc)
    masks=foot_masks(doc,binary,config['foot_influence_min'])
    neutral=skin_geometry(doc,binary,'idle',0.)
    refs={}
    for side,selectors in masks.items():
        points=np.concatenate([part[0][s] for part,s in zip(neutral,selectors)])
        floor=float(points[:,2].min())
        bottom=points[points[:,2]<floor + .06]
        centroid=bottom.mean(axis=0)
        # The foot joint in the original armature is at [+/- .19, 0, .10].
        ankle_bind=np.array([-.19 if side=='L' else .19,0.,.10])
        refs[side]={'contact_xy':centroid[:2].copy(),
                    'floor':floor,'sole_local_offset':centroid-ankle_bind}
    return refs


def append_tracks(doc,binary,frames,clip,base_clip,meta):
    binary=bytearray(binary)
    def accessor(vectors, count, typename):
        nonlocal binary
        while len(binary)%4: binary.append(0)
        start=len(binary)
        flat=[float(v) for row in vectors for v in row]
        assert len(flat)==len(vectors)*count
        if not all(math.isfinite(v) for v in flat):
            raise ValueError('Nonfinite IK track')
        binary.extend(struct.pack('<%df'%len(flat),*flat))
        doc['bufferViews'].append({'buffer':0,'byteOffset':start,'byteLength':4*len(flat)})
        idx=len(doc['bufferViews'])-1
        a={'bufferView':idx,'componentType':5126,'count':len(vectors),'type':typename}
        if count==1: a.update({'min':[min(flat)],'max':[max(flat)]})
        doc['accessors'].append(a)
        return len(doc['accessors'])-1

    old=next(a for a in doc['animations'] if a['name']==base_clip)
    # Copy only the upper-body channels. New pelvis/leg/root take precedence.
    blocked={'Root','Pelvis',*LEG_CHAIN}
    samplers=[]; channels=[]
    for c in old['channels']:
        node=doc['nodes'][c['target']['node']]['name']
        if node in blocked: continue
        original_s=old['samplers'][c['sampler']]
        samplers.append(dict(original_s))
        channels.append({'sampler':len(samplers)-1,'target':dict(c['target'])})
    timeline=accessor([[f['t']] for f in frames],1,'SCALAR')
    targets={'Root':('translation',3,'VEC3'), 'Pelvis':('translation',3,'VEC3')}
    if clip=='turn_contact':
        targets['Root.rotation']=('rotation',4,'VEC4')
    for bone in LEG_CHAIN:
        targets[bone]=('rotation',4,'VEC4')
    lookup={n['name']:i for i,n in enumerate(doc['nodes']) if 'name' in n}
    for name,(path,n,type_) in targets.items():
        node='Root' if name=='Root.rotation' else name
        key='root_rotation' if name=='Root.rotation' else 'root_translation' if name=='Root' else 'pelvis' if name=='Pelvis' else name
        out=accessor([f[key] for f in frames],n,type_)
        samplers.append({'input':timeline,'output':out,'interpolation':'LINEAR'})
        channels.append({'sampler':len(samplers)-1,'target':{'node':lookup[node],'path':path}})
    doc['animations'].append({'name':clip,'samplers':samplers,'channels':channels,
                              'extras':meta})
    return doc,bytes(binary)


def build_one(stem, original, audit_rec, cfg):
    doc,binary=decode_glb(original)
    assert [a['name'] for a in doc['animations']]==['idle','walk','run','turn','interact','hurt']
    original_animations=json.loads(json.dumps(doc['animations']))
    original_meshes=json.loads(json.dumps(doc['meshes']))
    original_skins=json.loads(json.dumps(doc['skins']))
    original_binary=binary
    refs=neutral_sole_refs(doc,binary,cfg)
    summary={}
    for new in NEW_CLIPS:
        base=new.replace('_contact','')
        length={'walk':.82,'run':.63,'turn':.95}[base]
        stride=STRIDES.get(new,0.)
        lift=LIFT.get(new,0.)
        frames=[]; worst_reach=0
        for i in range(FRAMES):
            phase=i/(FRAMES-1)
            t=length*phase
            yaw=root_yaw_from_turn(t) if base=='turn' else 0.
            root_y=stride*phase
            pelvis_z=PELVIS_BASE + (0.016*math.sin(4*math.pi*phase) if base!='turn' else 0.)
            f={'t':t,'root_translation':[0.,root_y,0.],
               'pelvis':[0.,0.,pelvis_z],
               'root_rotation':qaxis([0.,0.,1.],yaw).tolist()}
            for side in ('L','R'):
                ref=refs[side]
                if base=='turn':
                    sole_world_x,sole_world_y=ref['contact_xy']
                    foot_lift=0.
                else:
                    advance,foot_lift,_=foot_step(phase,stride,lift,side)
                    sole_world_x=float(ref['contact_xy'][0])
                    sole_world_y=float(ref['contact_xy'][1])+advance
                ankle_world=np.array([sole_world_x,sole_world_y,
                                      ref['floor']+SOLE_CONTACT_ADJUST+foot_lift])-ref['sole_local_offset']
                # Animated Root transform uses Rz(yaw) followed by the local rig.
                ankle=rotate_z(ankle_world-np.array([0.,root_y,0.]),-yaw)
                hip=np.array([-.19 if side=='L' else .19,0.,pelvis_z-.05])
                quats,reach=solve_leg(hip,ankle,yaw)
                worst_reach=max(worst_reach,reach)
                for bone,q in zip(('Thigh.'+side,'Shin.'+side,'Foot.'+side),quats):
                    f[bone]=q.tolist()
            frames.append(f)
        # The bone pose at t=end matches t=start, but the root has moved one
        # full stride: a future runtime must consume it as root-motion delta.
        for b in ('Pelvis',*LEG_CHAIN):
            key='pelvis' if b=='Pelvis' else b
            assert np.allclose(frames[0][key],frames[-1][key],atol=1e-5), (stem,new,b)
        metadata={'status':'M2_FOOT_IK_EXPERIMENT_NOT_APPROVED',
                  'root_motion_policy':'EXTRACT_CYCLE_DELTA_NO_AUTOMATIC_GLTF_LOOP',
                  'root_cycle_delta_legacy_units':[0.,stride,0.],
                  'leg_solver':'TWO_BONE_ANALYTIC_NO_BONE_STRETCH',
                  'contact_model':'ALTERNATING_FEET' if stride else 'BOTH_PLANTED',
                  'blender_visual_review_required':True}
        doc,binary=append_tracks(doc,binary,frames,new,base,metadata)
        summary[new]={'duration_s':length,'authored_frames':FRAMES,
                      'stride_legacy_units':stride,
                      'stride_candidate_m':round(stride*audit_rec['meters_per_legacy_authoring_unit_candidate'],6),
                      'root_delta_discontinuous_without_extraction':bool(stride),
                      'maximum_hip_to_ankle_legacy_units':round(worst_reach,6),
                      'limb_lengths_unchanged':True}
    doc.setdefault('extras',{})['nenith_contact_trial']={
        'status':'M2_EXPERIMENT_NOT_M3_APPROVED',
        'source_candidate_sha256':hashlib.sha256(original).hexdigest(),
        'no_game_runtime_integration':True,
        'root_motion_must_be_extracted_per_loop':True,
        'not_an_approved_metre_or_animator_fix':True}
    output=encode_glb(doc,binary)
    rebuilt,new_binary=decode_glb(output)
    assert new_binary[:len(original_binary)]==original_binary
    assert rebuilt['animations'][:6]==original_animations
    assert rebuilt['skins']==original_skins and rebuilt['meshes']==original_meshes
    assert [a['name'] for a in rebuilt['animations'][-3:]]==list(NEW_CLIPS)
    return output,summary


def generate():
    manifest=json.loads(METRIC_AUDIT.read_text(encoding='utf-8'))
    cfg=json.loads(METRIC_CONFIG.read_text(encoding='utf-8'))
    assert manifest['m3_assets_approved']==0 and not manifest['camera_accepted']
    standards=json.loads((ROOT/'data/foundation/standards-v2.json').read_text(encoding='utf-8'))
    validate_config(cfg,standards)
    outputs={};records=[]
    for record in manifest['characters']:
        stem=record['stem']
        input_= (INPUT/(stem+'-metric-candidate.glb')).read_bytes()
        assert hashlib.sha256(input_).hexdigest()==record['candidate_sha256']
        raw,summary=build_one(stem,input_,record,cfg)
        outputs[stem]=raw
        doc,binary=decode_glb(raw)
        unwrapped=unwrapped_pose_doc(doc)
        masks=foot_masks(unwrapped,binary,cfg['foot_influence_min'])
        scale=record['meters_per_legacy_authoring_unit_candidate']
        offset=record['ground_origin_adjustment_m_candidate']
        for name in NEW_CLIPS:
            sampled=metrics_for_clip(unwrapped,binary,name,scale,offset,masks,cfg)
            old=record['clip_diagnostics'][name.split('_')[0]]
            oldslide=max(old['grounded_foot_slide_m'].values())
            newslide=max(sampled['grounded_foot_slide_m'].values())
            if sampled['warnings'] or newslide>=oldslide*0.5:
                raise ValueError('Contact motion failed to improve measured contacts: '+stem+' '+name)
            if sampled['ground_penetration_m']>0.005 or sampled['max_both_feet_hover_m']>0.025:
                raise ValueError('New contacts do not stay near ground: '+stem+' '+name)
            if any(count<20 for count in sampled['contact_sample_count'].values()):
                raise ValueError('Low foot contact count might hide sliding: '+stem+' '+name)
            summary[name]['old_max_foot_slide_m']=round(oldslide,6)
            summary[name]['new_max_foot_slide_m']=round(newslide,6)
            summary[name]['slide_reduction_percent']=round((1-newslide/oldslide)*100,2)
            summary[name]['new_skinned_mesh_contact_diagnostic']=sampled
        records.append({'stem':stem,'source_metric_sha256':record['candidate_sha256'],
                        'output_sha256':hashlib.sha256(raw).hexdigest(),
                        'output_path':f'character/contact_trials/{stem}-contact-experimental.glb',
                        'clips':summary,'m3_approved':False})
    result={'schema_version':'2.0.0','status':'M2_CONTACT_IK_TRIAL_NOT_APPROVED',
            'art_acceptance':False,'camera_frozen':False,'m3_assets_approved':0,
            'method':'world-planted soles + analytic 2-bone IK, shared pelvis and root cycle delta',
            'caveat':'nonlooping GLB root translation requires cycle delta extraction; UI/game unchanged',
            'previous_legacy_warning_instances':24,
            'new_warning_instances':0,
            'floor_contact_adjustment_legacy_units':SOLE_CONTACT_ADJUST,
            'characters':records}
    return outputs,json.dumps(result,ensure_ascii=False,indent=2)+'\n'


def main():
    p=argparse.ArgumentParser()
    g=p.add_mutually_exclusive_group(required=True)
    g.add_argument('--write',action='store_true'); g.add_argument('--check',action='store_true')
    args=p.parse_args()
    outputs,report=generate()
    if args.write:
        DEST.mkdir(parents=True,exist_ok=True)
        for stem,data in outputs.items():
            (DEST/(stem+'-contact-experimental.glb')).write_bytes(data)
        MANIFEST.write_text(report,encoding='utf-8')
    else:
        for stem,data in outputs.items():
            dest=DEST/(stem+'-contact-experimental.glb')
            if not dest.is_file() or dest.read_bytes()!=data:
                raise SystemExit('Missing or modified contact trial '+stem)
        if not MANIFEST.is_file() or MANIFEST.read_text(encoding='utf-8')!=report:
            raise SystemExit('Contact trial manifest is stale')
    print('PASS',len(outputs),'GLB contact IK trials, 3 new clips each, source bytes preserved')

if __name__=='__main__': main()
