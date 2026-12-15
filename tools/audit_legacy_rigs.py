#!/usr/bin/env python3
"""Read-only audit of old rig files. Structural GLB validity != art sign-off."""
from __future__ import annotations
import json
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ART = json.loads((ROOT / 'data' / 'art-rules-v1.0.json').read_text(encoding='utf-8'))
REQUIRED = set(ART['human_rig']['mandatory_animation_clips'])
EXPECTED_BONES = ART['human_rig']['base_bones']
ROSTER = ['gon','killua','kurapika','leorio','resident','courier','walker','stretcher']


def inspect(path: Path):
    content = path.read_bytes()
    if len(content)<20 or content[:4]!=b'glTF':
        raise ValueError('missing glTF magic')
    version,total=struct.unpack_from('<II',content,4)
    if version!=2 or total!=len(content):
        raise ValueError('glTF version/byte length mismatch')
    chunk_size,chunk_type=struct.unpack_from('<II',content,12)
    if chunk_type!=0x4e4f534a or chunk_size>len(content)-20:
        raise ValueError('bad glTF JSON chunk')
    doc=json.loads(content[20:20+chunk_size])
    if doc.get('asset',{}).get('version')!='2.0':
        raise ValueError('glTF JSON asset version mismatch')
    skins=doc.get('skins',[])
    if len(skins)!=1:
        raise ValueError('exactly one humanoid skin required in the old sample')
    joints=skins[0].get('joints',[])
    names=[doc['nodes'][index].get('name','') for index in joints]
    animations=[animation.get('name','') for animation in doc.get('animations',[])]
    mesh_count=len(doc.get('meshes',[]))
    return {'bytes':len(content),'bones':len(joints),'skeleton_names_match_compat17':names==EXPECTED_BONES,
            'animation_clips':animations,'missing_target_clips':sorted(REQUIRED-set(animations)),
            'mesh_count':mesh_count,'structural_pass':names==EXPECTED_BONES and mesh_count>=1 and
            {'idle','walk','run'}.issubset(animations)}


def main():
    results={}
    for name in ROSTER:
        path=ROOT/'character'/'studio'/'output'/(name+'.glb')
        results[name]=inspect(path)
        assert results[name]['structural_pass'],f'{name} legacy skeleton corruption'
    report={'schema_version':'2.0.0','scope':'LEGACY_ONLY_NOT_PRODUCTION_APPROVAL',
            'summary':{'models':len(results),'structurally_valid':sum(r['structural_pass'] for r in results.values()),
                       'fully_animated_for_new_target':sum(not r['missing_target_clips'] for r in results.values())},
            'limitations':['No Blender animation graph, topology quality, realistic walk cycle, scale or silhouette QA has been performed.',
                           'GLB inspection alone does not verify visual fidelity or canonical character appearance.'],
            'models':results}
    path=ROOT/'docs'/'legacy-rig-audit-v2.json'
    path.write_text(json.dumps(report,indent=2,ensure_ascii=True)+'\n',encoding='utf-8')
    print('PASS legacy rig audit: 8 structurally valid GLBs, 0 M3 approved, missing clips not concealed.')
    return path


if __name__=='__main__':main()
