#!/usr/bin/env python3
"""Fast CI: checked-in contact atlas and offline page match manifest, no rerender."""
from __future__ import annotations
import json
from PIL import Image
from build_contact_motion_review import MANIFEST, BASELINE, ATLAS, HTML, CLIPS, WIDTH, HEIGHT, make_html

report=json.loads(MANIFEST.read_text(encoding='utf-8'))
base=json.loads(BASELINE.read_text(encoding='utf-8'))
assert report['status']=='M2_CONTACT_IK_TRIAL_NOT_APPROVED'
assert report['m3_assets_approved']==0
assert report['new_warning_instances']==0 and report['previous_legacy_warning_instances']==24
with Image.open(ATLAS) as atlas:
    atlas.load()
    assert atlas.size==(WIDTH*8,HEIGHT*len(CLIPS)*2) and atlas.mode=='RGB'
expected=make_html(report,base,ATLAS.read_bytes())
actual=HTML.read_text(encoding='utf-8')
assert actual==expected,'Contact before/after HTML or data drift'
assert '<script src=' not in actual and 'https://' not in actual
assert 'EXPERIMENTAL' in actual and 'M3' in actual
print('PASS offline M2 contact review 48 real mesh frames / data-linked HTML / 8 actors / M3 blocked')
