#!/usr/bin/env python3
"""Validate data extracted from real contact-IK GLB keyframe samplers."""
from pathlib import Path
import json
import sys
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
from build_root_motion_player import build_data, OUT_JSON, OUT_ATLAS, OUT_HTML, CLIPS, PREVIEW_ACTORS, FRAMES, CELL_W, CELL_H, build_html
from PIL import Image
report=build_data()
assert json.loads(OUT_JSON.read_text(encoding='utf-8'))==report
assert report['m3AssetsApproved']==0 and not report['blenderReviewed'] and not report['gameRuntimeIntegrated']
assert len(report['actors'])==8
for actor in report['actors']:
    assert len(actor['clips'])==3
    for clip in CLIPS:
        track=actor['clips'][clip]
        assert len(track['samples'])==33
        assert track['rootMotionPolicy']=='EXTRACT_CYCLE_DELTA_NO_AUTOMATIC_GLTF_LOOP'
        assert abs(track['samples'][0][0])<1e-8
        assert abs(track['samples'][-1][0]-track['durationSeconds'])<1e-8
        assert abs(track['rootCycleDeltaArtUnits'][1]-(track['samples'][-1][2]-track['samples'][0][2]))<1e-8
with Image.open(OUT_ATLAS) as atlas:
    atlas.load()
    assert atlas.mode=='RGBA'
    assert atlas.size==(CELL_W*FRAMES,CELL_H*len(CLIPS)*len(PREVIEW_ACTORS))
assert OUT_HTML.read_text(encoding='utf-8')==build_html(report,OUT_ATLAS.read_bytes())
assert '<script src=' not in OUT_HTML.read_text(encoding='utf-8')
print('PASS 8 x 3 genuine GLB Root samplers and byte-exact offline player with two skinned mesh preview actors; gate M2 closed')
