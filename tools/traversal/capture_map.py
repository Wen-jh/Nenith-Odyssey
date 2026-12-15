#!/usr/bin/env python3
"""Optional artist-facing bridge: export the real legacy Whale Island map canvas.

This PNG is a derived PROXY artifact, not a second editable island source.
The authority is whaleSceneCanvas() in src/whale-island.js and its JSON layout.
Requires Playwright and an installed Chromium, not installed by normal CI.

Usage:
  python3 build.py
  python3 tools/traversal/capture_map.py [--check]
  python3 tools/build_whale_traversal.py
"""
from __future__ import annotations
import argparse
import base64
import hashlib
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
IMAGE=ROOT/'tools/traversal/legacy-whale-landscape.png'
HTML=ROOT/'gmzh-tide-isle.html'

def export_png():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path='/usr/bin/chromium',headless=True,
                                           args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
        page=browser.new_page(viewport={'width':1280,'height':800})
        page.set_content(HTML.read_text(encoding='utf8'),wait_until='load',timeout=60000)
        page.wait_for_function('typeof whaleSceneCanvas==="function"&&whaleActive',timeout=40000)
        encoded=page.evaluate('whaleSceneCanvas().toDataURL("image/png").split(",")[1]')
        browser.close()
    return base64.b64decode(encoded)

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');args=p.parse_args()
    png=export_png()
    if args.check and IMAGE.read_bytes()!=png:
        raise SystemExit('Derived map differs; inspect legacy map changes / Chromium version before recapturing')
    if not args.check:IMAGE.write_bytes(png)
    print('PASS legacy map canvas capture',hashlib.sha256(png).hexdigest()[:18],len(png),'bytes')
