#!/usr/bin/env python3
"""Fast CI check: offline metric review is embedded from the checked-in atlas/data.

Actual pixel-by-pixel renderer reproducibility is separately tested by
`python3 tools/build_metric_review.py --check` during visual QA, not every build.
"""
import json
from PIL import Image
from build_metric_review import AUDIT, ATLAS, HTML, html_content, WIDTH, HEIGHT, CLIPS

report = json.loads(AUDIT.read_text(encoding='utf-8'))
assert report['m3_assets_approved'] == 0 and not report['scale_accepted']
with Image.open(ATLAS) as atlas:
    atlas.load()
    assert atlas.size == (WIDTH * 8, HEIGHT * len(CLIPS))
    assert atlas.mode == 'RGB'
expected = html_content(report, ATLAS.read_bytes()).encode('utf-8')
assert HTML.read_bytes() == expected, 'Review HTML/data/photo drift'
assert b'https://' not in expected and b'<script src=' not in expected
print('PASS M2 review snapshot: 48 true mesh images, embedded offline HTML and audit data are in sync')
