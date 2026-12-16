#!/usr/bin/env python3
"""Strict, offline validation of the data/code contracts used by Tide Isle 1.23.

Visual art compliance, proper Blender import, NPC AI and real mobile FPS are
NOT validated here: they must be checked in their real target environments.
"""
from __future__ import annotations
import ast
import json
import re
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]

def load(relative):return json.loads((ROOT/relative).read_text(encoding='utf-8'))

def check():
    errors=[]
    def require(ok,msg):
        if not ok:errors.append(msg)
    world=load('data/world-v1.23.json')
    art=load('data/art-rules-v1.0.json')
    experience=load('data/experience-guidelines-v1.23.json')
    story=load('data/story-acts-v1.23.json')
    chars=load('data/character-asset-register-v1.23.json')
    canon=load('data/canon-world-v1.24.json')
    region=world['regions']; observations=world['observations']; factions=world['factions']
    rids=[r['id'] for r in region]; sids=[s['id'] for s in observations]; fids=[f['id'] for f in factions]
    require(len(region)==8 and len(set(rids))==len(rids),'exactly 8 unique regions')
    require(len(observations)==16 and len(set(sids))==len(sids),'exactly 16 unique observations')
    require(len(set(fids))==len(fids),'faction IDs unique')
    require(world['world_dimensions']['width_world_units']==art['world']['width_world_units'],'art world width mismatch')
    require(world['world_dimensions']['height_world_units']==art['world']['height_world_units'],'art world height mismatch')
    text=(ROOT/'src/island.js').read_text(encoding='utf-8')
    m=re.search(r'const sites=\[([\s\S]*?)\]\.map\(',text)
    require(m is not None,'cannot parse historical site table')
    sites=ast.literal_eval('['+m.group(1)+']') if m else []
    require(len(sites)==14,'original 14 game sites changed')
    require(len(art['human_rig']['base_bones'])==17,'17-bone compatibility contract changed')
    for r in region:
        require(r['id'].isascii() and len(r['id'])==1,'non-ASCII region id')
        require(r['canonical_status']=='F','region should be marked fan original')
        require(r['faction_id'] in fids, 'unknown region faction '+r['id'])
        require(len(r['survey_ids'])==2,'region '+r['id']+' should have two surveys')
        for i in r['site_ids']:require(isinstance(i,int) and 0<=i<len(sites),'region '+r['id']+' bad site ref')
        for sid in r['survey_ids']:
            require(sid in sids,'region '+r['id']+' bad survey ID '+str(sid))
            if sid in sids:require(next(s for s in observations if s['id']==sid)['region_id']==r['id'],'survey region mismatch '+sid)
    for s in observations:
        require(s['region_id'] in rids,'survey '+s['id']+' unknown region')
        require(s['evidence_type'] in ('fact','testimony','inference'),'survey evidence type invalid '+s['id'])
        require(s['required_nen'] in ('none','gyo','zetsu'),'unknown Nen requirement '+s['id'])
        require(0<s['point']['x']<1440 and 0<s['point']['y']<960,'survey out of map '+s['id'])
        require(4<=s['radius']<=30,'survey radius out of bounds '+s['id'])
        require(s['canonical_status']=='F','survey must be fan original '+s['id'])
    for report in world['reports']:
        require(report['requires_observations']>=5,'report too cheap '+report['id'])
        require(all(k in fids for k in report['changes']),'unknown faction in report '+report['id'])
    require(sum(experience['activity_target_percent'].values())==100,'design weights do not total 100%')
    require(len(experience['reference_games'])==5,'inspiration references not complete')
    require(len(story['acts'])==6,'five-act + prologue/finale data need six rows')
    require(story['acts'][-1]['status']=='DESIGN_ONLY','do not misreport the finale as implemented')
    for c in chars['rigs']:
        for field in ('model_path','atlas_path'):
            require((ROOT/c[field]).is_file(),'missing original rig asset '+c[field])
        require(c['directions']==art['human_rig']['directions'],'direction mismatch '+c['id'])
        require(c['rig_bones']==17,'rig reference mismatch '+c['id'])
        require(c['qa_status']!='PASS','do not declare untested character rig production-ready')
    require(art['status']=='PROPOSED_PENDING_GOLDEN_SCENE','art projection improperly frozen without golden scene')
    build_manifest=load('data/foundation/build-modules-v2.json')
    built_modules=[n for group in build_manifest['groups'] for n in group['modules']]
    require('world-systems' in built_modules,'missing runtime module build integration')
    require('/*WORLD_DATA*/null' in (ROOT/'src/world-systems.js').read_text(),'missing build data marker')
    # Canon-first gate: unknown official geography stays unknown, and
    # legacy Tide Isle data may not be disguised as a canonical world region.
    require(canon['data_contract']=='CANON_FIRST','canon-first project contract missing')
    require(len(canon['chapters'])==9,'canon atlas chapter count changed without design review')
    require(len(canon['locations'])==11,'canon atlas location count changed without design review')
    require(canon['setting_policy']['canon_is_source_of_truth'],'canon precedence disabled')
    require(canon['setting_policy']['do_not_place_fan_island_on_canon_map'],'fan island mixed into official atlas')
    require(canon['existing_demo']['canonical_status']=='F/G','legacy island must be flagged non-canon')
    require(canon['existing_demo']['separate_from_canon_map'],'demo sandbox must be separated')
    require(canon['existing_demo']['existing_save_key']=='gmzh.tide-isle.v1','old save key changed')
    canon_places=canon['locations'];canon_chapters=canon['chapters']
    place_ids=[place['id'] for place in canon_places]
    chapter_ids=[ch['id'] for ch in canon_chapters]
    sources={src['id']:src for src in canon['source_register']}
    require(len(set(place_ids))==len(place_ids),'duplicate canonical location identifiers')
    require(len(set(chapter_ids))==len(chapter_ids),'duplicate canonical chapter identifiers')
    require(canon_chapters[0]['id']=='departure','official starting location must be Whale Island chapter')
    require(canon_chapters[0]['primary_location_ids']==['whale_island'],'starting official location mismatch')
    for ch in canon_chapters:
        require(ch['source_ids'] and all(s in sources for s in ch['source_ids']),'missing chapter source: '+ch['id'])
        require(any(sources[s]['authority']=='PRIMARY' for s in ch['source_ids'] if s in sources),'no primary chapter source: '+ch['id'])
        require(all(p in place_ids for p in ch['primary_location_ids']),'bad chapter location: '+ch['id'])
        require('tide_isle' not in ch['primary_location_ids'],'noncanon island in official chapter '+ch['id'])
        require(ch['play_status']!='PLAYABLE','canon chapter declared playable before golden scene '+ch['id'])
    for place in canon_places:
        require(place['canonical_status']=='C','unmarked noncanon place '+place['id'])
        require(place['world_coordinates'] is None,'unverified official coordinates '+place['id'])
        require(place['scene_status']=='NOT_IMPLEMENTED' if place['id']!='whale_island' else place['scene_status']=='PLAYABLE_CANON_ADAPTED','unverified canon scene marked playable '+place['id'])
        require(place['source_ids'] and all(s in sources for s in place['source_ids']),'invalid official sources '+place['id'])
        require(any(sources[s]['authority']=='PRIMARY' for s in place['source_ids'] if s in sources),'no primary evidence for '+place['id'])
        require(all(ch in chapter_ids for ch in place['arc_ids']),'unknown chapter in location '+place['id'])
    # A playable scene needs real, bounded, local gameplay data and an independently
    # marked adapted layout. Unknown official coordinates must still be null.
    whale=load('data/whale-island-v1.25.json')
    require(whale['scene_id']=='whale_island_departure_slice','Whale Island scene ID mismatch')
    require(whale['dimension']['official_world_position'] is None,'local scene coordinates misrepresented as official')
    require(whale['layout_status']=='GAMEPLAY_ADAPTATION_NOT_OFFICIAL_MAP','Whale Island gameplay infill not labeled')
    require(whale['save_key']=='gmzh.whale-island.v1','Whale Island save key changed')
    require(len(whale['interactables'])>=5,'Whale Island too few interactions')
    require({o['id'] for o in whale['interactables']}=={'mito','master_pond','wind_ridge','dock_worker','ship','villager','home_door'},'Whale Island interactable contract changed')
    room=whale['interiors']['mito_home']
    require(room['canonical_status']=='G' and room['layout_status']=='GAMEPLAY_INFILL_NOT_CANON_FLOORPLAN','indoor layout must not be mislabeled official')
    require(len(room['interactables'])>=5 and len(room['optional_notes'])==3,'interior exploration checklist missing')
    require({i['note'] for i in room['interactables'] if 'note' in i}==set(room['optional_notes']),'interior notes mismatch')
    require('whale-interior' in built_modules,'indoor runtime missing from build')
    require([q['stage'] for q in whale['quest']]==list(range(5)),'Whale Island quest gates not sequential')
    require([q['target'] for q in whale['quest']]==['mito','master_pond','mito','dock_worker','ship'],'Whale Island quest targets inconsistent')
    require(canon['chapters'][0]['play_status']=='PLAYABLE_CANON_ADAPTED_SLICE','Whale Island playable chapter status missing')
    require(len(canon.get('playable_scenes',[]))==1 and canon['playable_scenes'][0]['location_id']=='whale_island','scene registry must list only real playable official location')
    require('whale-island' in built_modules,'Whale Island module missing from build')
    require('/*WHALE_DATA*/null' in (ROOT/'src/whale-island.js').read_text(),'Whale Island data injection missing')
    for source in canon['source_register']:
        require(source['url'].startswith('https://'),'non-HTTPS source '+source['id'])
    require('canon-world' in built_modules,'canon world JS module missing from build')
    require('/*CANON_DATA*/null' in (ROOT/'src/canon-world.js').read_text(),'canon data injection missing')
    require((ROOT/'docs/CANON_FIRST_MASTER_V1.24.md').is_file(),'new canonical design guide missing')
    review_catalog=load('art/review_assets/review-catalog.json')
    # Future-map studies have their own count and approval boundary; they must
    # not inflate the existing character/prop candidate count.
    candidates=[entry for entry in review_catalog['records']
                if entry.get('file') and entry.get('type')!='future_map']
    future_maps=[entry for entry in review_catalog['records'] if entry.get('type')=='future_map']
    require(len(candidates)==review_catalog['model_count'],'review catalog model count mismatch')
    require(len(future_maps)==review_catalog['future_map_count'],'review catalog future-map count mismatch')
    for entry in candidates+future_maps:
        require(entry.get('file') and (ROOT/entry['file']).is_file(),'missing review asset: '+str(entry.get('file')))
    if errors:
        for error in errors:print('FAIL:',error)
        return 1
    print(f'PASS: original {len(sites)} landmarks; {len(region)} regions; {len(observations)} observations; '
          f'{len(factions)} factions; {len(chars["rigs"])} rigs; art rules PROPOSED; canon 9 chapters, 11 places; playable Whale Island slice.')
    return 0

if __name__=='__main__':sys.exit(check())
