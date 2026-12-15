#!/usr/bin/env python3
"""Build fully offline Whale Island playable root-motion traversal milestone.

The exact collision and quest data are shared with the existing V1.26 game.
The raster is a screenshot of whaleSceneCanvas() and is legacy experimental art,
NOT a new map or official canon. Source sprite is the GLB CPU-skinned atlas.
"""
from __future__ import annotations
import argparse
import base64
import hashlib
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
SHELL=ROOT/'tools/traversal/shell.html'
OUTPUT=ROOT/'tools/whale-traversal.html'


def build():
    source=SHELL.read_text(encoding='utf8')
    content={
        '/*__TRAVERSAL_STYLE__*/': (ROOT/'tools/traversal/style.css').read_text(encoding='utf8'),
        '/*__ROOT_ENGINE__*/': (ROOT/'src/foundation/root-motion-player.js').read_text(encoding='utf8'),
        '/*__NAV_ENGINE__*/': (ROOT/'src/whale-navigation.js').read_text(encoding='utf8'),
        '/*__TRAVERSAL_ENGINE__*/': (ROOT/'src/foundation/whale-traversal.js').read_text(encoding='utf8'),
        '/*__ISLAND_DATA__*/null': json.dumps(json.loads((ROOT/'data/whale-island-v1.25.json').read_text()),ensure_ascii=False,separators=(',',':')),
        '/*__RIG_DATA__*/null': json.dumps(json.loads((ROOT/'data/foundation/root-motion-playback-v2.json').read_text()),ensure_ascii=False,separators=(',',':')),
        '/*__MAP_BASE64__*/': base64.b64encode((ROOT/'tools/traversal/legacy-whale-landscape.png').read_bytes()).decode(),
        '/*__SPRITE_BASE64__*/': base64.b64encode((ROOT/'docs/root-motion-sprite-atlas-v2.png').read_bytes()).decode(),
        '/*__TRAVERSAL_APP__*/': (ROOT/'tools/traversal/app.js').read_text(encoding='utf8'),
    }
    for key,value in content.items():
        if source.count(key)!=1:raise RuntimeError('Bad build marker '+key)
        source=source.replace(key,value)
    return source


def main():
    parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');args=parser.parse_args()
    content=build()
    if args.check:
        if OUTPUT.read_text(encoding='utf8')!=content:raise SystemExit('Generated Whale Island traversal HTML differs; run generator')
    else:
        OUTPUT.write_text(content,encoding='utf8')
    print('PASS Whale Island playable traversal HTML',len(content),'bytes',hashlib.sha256(content.encode()).hexdigest()[:15])
if __name__=='__main__':main()
