#!/usr/bin/env python3
"""Build an offline atlas of *actual skinned* GLB mesh poses at fixed metre scale.

The camera is a single 45-degree diagnostic camera (NOT approved). All models
are shown against the same 2.16 m reference doorway. Unlike the historical
contact sheet, each model uses a constant derived scale and floor baseline
across every action, not per-frame normalized silhouettes.
"""
from __future__ import annotations
import argparse
import base64
import io
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from build_rig_motion_trials import decode_glb  # noqa: E402
from render_rig_motion_sheet import skin_geometry, read_accessor  # noqa: E402

AUDIT = ROOT / 'data/foundation/rig-metric-audit-v2.json'
ATLAS = ROOT / 'docs/rig-metric-contact-atlas-v2.png'
HTML = ROOT / 'tools/metric-rig-review.html'
CONFIG = ROOT / 'data/foundation/standards-v2.json'
CLIPS = ['idle', 'walk', 'run', 'turn', 'interact', 'hurt']
WIDTH, HEIGHT = 272, 294
AZ = math.radians(45)
ELEV = math.radians(45)
PIXELS_PER_METER = 126


def project(pos):
    x, y, z = pos
    u = (x - y) * math.cos(AZ)
    depth = (x + y) * math.sin(AZ)
    v = z * math.cos(ELEV) - depth * math.sin(ELEV)
    return (109 + u * PIXELS_PER_METER, 244 - v * PIXELS_PER_METER)


def blend_lit(color, factor):
    return tuple(max(0, min(255, round(float(channel) * factor * 255))) for channel in color[:3])


def render_tile(geometry, scale: float, offset: float, stem: str, clip: str, warnings: list[str]):
    im = Image.new('RGB', (WIDTH, HEIGHT), '#faf1de')
    draw = ImageDraw.Draw(im)
    draw.rectangle((0, 0, WIDTH, HEIGHT), outline='#c9b9a1', width=1)
    draw.rectangle((0, 0, WIDTH, 30), fill='#e8e4d2')
    draw.text((11, 9), f'{stem.upper()} / {clip.upper()}', fill='#22464b')
    for i in range(-3, 4):
        a = project((i * 0.4, -2, 0))
        b = project((i * 0.4, 2, 0))
        c = project((-2, i * 0.4, 0))
        d = project((2, i * 0.4, 0))
        draw.line([a,b], fill='#e1d5ba', width=1)
        draw.line([c,d], fill='#e1d5ba', width=1)
    draw.ellipse((66, 232, 140, 260), fill='#d2c8ac')
    # Same reference doorway in every tile; z-up is inherited from legacy rig.
    door_height = 2.16
    door_center = 1.25
    door_width = .94
    L = project((door_center - door_width / 2, 0, 0))
    LT = project((door_center - door_width / 2, 0, door_height))
    RT = project((door_center + door_width / 2, 0, door_height))
    R = project((door_center + door_width / 2, 0, 0))
    draw.line([L,LT,RT,R], fill='#b57856', width=8, joint='curve')
    draw.line([L,LT,RT,R], fill='#f4d09e', width=2, joint='curve')
    light = np.array([-.38, -.30, .88])
    light /= np.linalg.norm(light)
    triangles = []
    for coords, indices, material in geometry:
        vertices = coords * scale
        vertices[:, 2] += offset
        projected = np.array([project(v) for v in vertices])
        for aa, bb, cc in indices:
            tri = vertices[[aa, bb, cc]]
            normal = np.cross(tri[1] - tri[0], tri[2] - tri[0])
            length = float(np.linalg.norm(normal))
            if length < 1e-12:
                continue
            brightness = .67 + .31 * max(0., float(np.dot(normal / length, light)))
            color = blend_lit(material, brightness)
            # Painter order uses camera depth, not world Y only.
            depth = float((tri[:, 0] + tri[:, 1]).mean())
            poly = [tuple(projected[i]) for i in [aa, bb, cc]]
            triangles.append((depth, poly, color))
    for _, poly, color in sorted(triangles, key=lambda x: -x[0]):
        draw.polygon(poly, fill=color)
    draw.text((9, 264), 'FIXED METRIC CANDIDATE / M2', fill='#4a655d')
    label = 'FLAG: ' + ','.join(w.replace('FOOT_CONTACT_', '') for w in warnings) if warnings else 'NO THRESHOLD FLAGS'
    draw.text((9, 280), label[:38], fill='#b04f38' if warnings else '#456e6b')
    return im


def peak_time(doc, binary, clip):
    if clip == 'idle':
        return .40
    if clip == 'walk':
        return .42
    if clip == 'run':
        return .38
    if clip == 'turn':
        return .40
    if clip == 'interact':
        return .74
    return .34


def render_atlas(audit):
    people = audit['characters']
    assert len(people) == 8
    atlas = Image.new('RGB', (WIDTH * len(people), HEIGHT * len(CLIPS)), '#f9f1df')
    for column, rec in enumerate(people):
        stem = rec['stem']
        src = ROOT / f'character/rig_trials/{stem}-motion-prototype.glb'
        doc, binary = decode_glb(src.read_bytes())
        for row, clip in enumerate(CLIPS):
            pose = skin_geometry(doc, binary, clip, peak_time(doc, binary, clip))
            image = render_tile(pose, rec['meters_per_legacy_authoring_unit_candidate'],
                                rec['ground_origin_adjustment_m_candidate'], stem, clip,
                                rec['clip_diagnostics'][clip]['warnings'])
            atlas.paste(image, (column * WIDTH, row * HEIGHT))
    out = io.BytesIO()
    atlas.save(out, 'PNG', optimize=True)
    return out.getvalue()


def html_content(audit, atlas_png):
    data = json.dumps(audit, separators=(',', ':'), ensure_ascii=True)
    img = base64.b64encode(atlas_png).decode('ascii')
    return '''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Nenith Odyssey | Metric Mesh Review</title>
<style>:root{--ink:#22464b;--cream:#fff7e9;--paper:#f6e8c7;--warm:#d86d4e;--line:#d8c8ae}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:14px system-ui,Arial,sans-serif}
header{padding:24px max(18px,calc((100vw - 1100px)/2));background:var(--cream);border-bottom:1px solid var(--line)}
small,.eyebrow{font-size:10px;letter-spacing:.15em;font-weight:800}h1{font-size:clamp(26px,4vw,42px);letter-spacing:-.06em;margin:6px 0}header p{max-width:750px;margin:5px 0;color:#6b6c61;line-height:1.5}
main{max-width:1100px;margin:18px auto;padding:0 16px;display:grid;grid-template-columns:minmax(0,1fr) 315px;gap:16px}
figure{margin:0;background:#fff9ed;border:1px solid var(--line);border-radius:16px;padding:18px;min-height:475px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px}
canvas{width:min(100%,400px);height:auto;aspect-ratio:272/294;image-rendering:auto}figcaption{color:#6a756e;text-align:center;font-size:12px}
.panel{background:#fff9ed;border:1px solid var(--line);padding:15px;border-radius:14px;margin-bottom:12px}h2{font-size:12px;letter-spacing:.06em;text-transform:uppercase;margin:0 0 12px}
label{display:block;font-size:12px;font-weight:700;margin:10px 0 5px}select{width:100%;padding:10px;background:white;color:var(--ink);border:1px solid #cfc1ae;border-radius:8px}
.metric{display:flex;justify-content:space-between;align-items:baseline;gap:12px;border-top:1px solid #e4d8c5;padding:9px 0;font-size:12px}.metric strong{font-variant-numeric:tabular-nums;text-align:right}
.alert{color:#af4e39}.ok{color:#3b6d61}.note{font-size:12px;line-height:1.6;color:#756f63}
.status{display:inline-block;border:1px solid #b65f4a;color:#a94b3b;padding:6px 9px;border-radius:15px;font-size:10px;font-weight:800;letter-spacing:.05em}
footer{max-width:1100px;margin:0 auto;padding:10px 16px 24px;color:#6a7167;font-size:12px}
@media(max-width:720px){main{display:block;margin:12px auto}figure{min-height:350px;padding:8px}canvas{max-width:270px}.panel{margin-top:12px}header{padding:18px}}
</style></head><body><header><div class="eyebrow">NENITH ODYSSEY / M2 / MESH METROLOGY</div><h1>One scale. Every pose.</h1><p>Actual GLB-skinned mesh snapshots, not rig stick figures. Fixed provisional metres, one shared 2.16 m doorway, and ground-contact flags. This is a diagnostic, never an art approval.</p><span class="status">M2 CANDIDATE · NOT PRODUCTION</span></header>
<main><figure><canvas id="preview" width="272" height="294" aria-label="Skinned character mesh at constant metric scale"></canvas><figcaption id="frameTitle">Actual skinned GLB at peak sample</figcaption><div class="note">Static frame; not a full Blender animation preview.</div></figure>
<aside><section class="panel"><h2>Review controls</h2><label for="actor">Character prototype</label><select id="actor"></select><label for="clip">Animation clip</label><select id="clip"></select></section>
<section class="panel"><h2>Measured scale</h2><div class="metric"><span>Display height candidate</span><strong id="target">—</strong></div><div class="metric"><span>Raw idle height</span><strong id="raw">—</strong></div><div class="metric"><span>Metres per art unit</span><strong id="factor">—</strong></div><div class="metric"><span>Door reference</span><strong>2.16 m</strong></div><div class="metric"><span>Per-frame rescaling</span><strong>NEVER</strong></div></section>
<section class="panel"><h2>True mesh contacts</h2><div class="metric"><span>Max foot slide L / R</span><strong id="slide">—</strong></div><div class="metric"><span>Ground penetration</span><strong id="pen">—</strong></div><div class="metric"><span>Both feet hover</span><strong id="hover">—</strong></div><div class="metric"><span>Flags (sampled)</span><strong id="warnings">—</strong></div><p class="note">These are computed from actual vertex skin weights at 25+ sample times per clip. Warnings are not automatic corrections and a clean sample is not approval.</p></section></aside></main>
<footer>Pending native Blender review, root motion / foot IK, source files, human camera selection and mobile visual sign-off. No original models, atlas files or game saves were changed.</footer>
<script>const DATA=__METRIC_DATA__;const TILE="__TILE_DATA__";(()=>{'use strict';const $=s=>document.getElementById(s);const clips=['idle','walk','run','turn','interact','hurt'];const image=new Image();image.src='data:image/png;base64,'+TILE;const canvas=$('preview');const ctx=canvas.getContext('2d');let actor=0,clip='idle';DATA.characters.forEach((c,i)=>{let opt=document.createElement('option');opt.value=String(i);opt.textContent=c.stem.toUpperCase();$('actor').append(opt)});clips.forEach(n=>{let opt=document.createElement('option');opt.value=n;opt.textContent=n.toUpperCase();$('clip').append(opt)});function update(){let c=DATA.characters[actor],m=c.clip_diagnostics[clip];ctx.clearRect(0,0,272,294);if(image.complete&&image.naturalWidth)ctx.drawImage(image,actor*272,clips.indexOf(clip)*294,272,294,0,0,272,294);$('target').textContent=c.target_display_height_m.toFixed(2)+' m (provisional)';$('raw').textContent=c.measured_idle_authoring_height_units.toFixed(3)+' uncalibrated';$('factor').textContent=c.meters_per_legacy_authoring_unit_candidate.toFixed(6);$('slide').textContent=m.grounded_foot_slide_m.L.toFixed(3)+' / '+m.grounded_foot_slide_m.R.toFixed(3)+' m';$('pen').textContent=m.ground_penetration_m.toFixed(3)+' m';$('hover').textContent=m.max_both_feet_hover_m.toFixed(3)+' m';$('warnings').textContent=m.warnings.length?m.warnings.join(', '):'none in sampled frames';$('warnings').className=m.warnings.length?'alert':'ok';$('frameTitle').textContent=c.stem.toUpperCase()+' / '+clip.toUpperCase()+' · skinned mesh diagnostic'}$('actor').addEventListener('change',e=>{actor=Number(e.target.value);update()});$('clip').addEventListener('change',e=>{clip=e.target.value;update()});image.onload=update;update();window.__metricReview={set:(a,c)=>{actor=a;clip=c;$('actor').value=String(a);$('clip').value=c;update()},get:()=>({actor,clip,width:image.naturalWidth,height:image.naturalHeight})};})();</script>
</body></html>'''.replace('__METRIC_DATA__', data).replace('__TILE_DATA__', img)


def generate():
    audit = json.loads(AUDIT.read_text(encoding='utf-8'))
    assert audit['status'] == 'DIAGNOSTIC_ONLY_NO_PRODUCTION_APPROVAL'
    atlas = render_atlas(audit)
    html = html_content(audit, atlas).encode('utf-8')
    return atlas, html


def main():
    parser = argparse.ArgumentParser()
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--write', action='store_true')
    group.add_argument('--check', action='store_true')
    args = parser.parse_args()
    atlas, html = generate()
    if args.write:
        ATLAS.write_bytes(atlas)
        HTML.write_bytes(html)
        print('WROTE actual metric skinned mesh atlas / offline review HTML')
    else:
        if ATLAS.read_bytes() != atlas or HTML.read_bytes() != html:
            raise SystemExit('M2 metric review atlas or HTML differs; regenerate --write')
        print('PASS deterministic 8x6 actual skinned mesh review and HTML')
    print('Atlas bytes:', len(atlas),'HTML bytes:',len(html))


if __name__=='__main__':
    main()
