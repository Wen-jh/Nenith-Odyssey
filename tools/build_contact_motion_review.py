#!/usr/bin/env python3
"""Offline actual GLB-skinned mesh before/after review, fixed candidate metres."""
from __future__ import annotations
import argparse
import base64
import io
import json
import sys
from pathlib import Path

from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'))
from build_contact_motion_trials import decode_glb,unwrapped_pose_doc  # noqa: E402
from build_metric_review import render_tile,WIDTH,HEIGHT  # noqa: E402
from render_rig_motion_sheet import skin_geometry  # noqa: E402

MANIFEST=ROOT/'data/foundation/rig-contact-trials-v2.json'
BASELINE=ROOT/'data/foundation/rig-metric-audit-v2.json'
ATLAS=ROOT/'docs/rig-contact-before-after-v2.png'
HTML=ROOT/'tools/contact-motion-review.html'
CLIPS=('walk','run','turn')


def render_atlas(manifest,baselines):
    image=Image.new('RGB',(WIDTH*8,HEIGHT*6),'#f7ecda')
    lookup={r['stem']:r for r in baselines['characters']}
    for i,record in enumerate(manifest['characters']):
        stem=record['stem']
        baseline=lookup[stem]
        source=ROOT/record['output_path']
        doc,binary=decode_glb(source.read_bytes())
        doc=unwrapped_pose_doc(doc)
        factor=baseline['meters_per_legacy_authoring_unit_candidate']
        offset=baseline['ground_origin_adjustment_m_candidate']
        for j,base in enumerate(CLIPS):
            for k,name in enumerate((base,base+'_contact')):
                at={'walk':.82*.28,'run':.63*.28,'turn':.95*.46}[base]
                pose=skin_geometry(doc,binary,name,at)
                warnings=(baseline['clip_diagnostics'][base]['warnings'] if k==0 else
                          record['clips'][name]['new_skinned_mesh_contact_diagnostic']['warnings'])
                tile=render_tile(pose,factor,offset,stem,name,warnings)
                image.paste(tile,(i*WIDTH,(j*2+k)*HEIGHT))
    buf=io.BytesIO()
    image.save(buf,format='PNG',optimize=True)
    return buf.getvalue()


def make_html(manifest,baselines,png):
    pair=[]
    old_lookup={r['stem']:r for r in baselines['characters']}
    for r in manifest['characters']:
        old=old_lookup[r['stem']]
        pair.append({'stem':r['stem'],'scale':old['meters_per_legacy_authoring_unit_candidate'],
                     'targetHeight':old['target_display_height_m'],
                     'clips':{clip:{
                         'old':old['clip_diagnostics'][clip]['grounded_foot_slide_m'],
                         'new':r['clips'][clip+'_contact']['new_skinned_mesh_contact_diagnostic']['grounded_foot_slide_m'],
                         'newPen':r['clips'][clip+'_contact']['new_skinned_mesh_contact_diagnostic']['ground_penetration_m'],
                         'reduction':r['clips'][clip+'_contact']['slide_reduction_percent'],
                         'stride':r['clips'][clip+'_contact']['stride_candidate_m']
                     } for clip in CLIPS}})
    data=json.dumps(pair,separators=(',',':'),ensure_ascii=True)
    atlas=base64.b64encode(png).decode('ascii')
    html='''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nenith Odyssey | Contact Motion Review</title>
<style>:root{--paper:#f6e9d3;--panel:#fff8ec;--ink:#264b4a;--muted:#737a6e;--orange:#b96848;--line:#ddcdb1}*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font-family:system-ui,Arial,sans-serif}header{background:var(--panel);border-bottom:1px solid var(--line);padding:25px max(20px,calc((100vw - 1140px)/2))}header .eyebrow{font-size:11px;letter-spacing:.18em;font-weight:750}h1{font-size:clamp(26px,4vw,42px);letter-spacing:-.05em;margin:5px 0 8px}header p{max-width:850px;color:var(--muted);line-height:1.6;font-size:13px;margin:0}main{max-width:1140px;margin:18px auto;padding:0 16px;display:grid;grid-template-columns:minmax(0,1fr) 290px;gap:15px}.board,.panel{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:16px}.twins{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}.snapshot{width:272px;max-width:100%}.snapshot h2{font-size:12px;letter-spacing:.07em;margin:0 0 8px}.snapshot canvas{border:1px solid var(--line);width:100%;height:auto;display:block}.warn{color:#af493a}.good{color:#287864}.tag{display:inline-block;color:var(--orange);font-size:10px;font-weight:800;border:1px solid var(--orange);border-radius:30px;padding:5px 9px;margin:8px 0}.description{font-size:12px;color:var(--muted);line-height:1.65;margin-top:16px}.panel h2{font-size:13px;margin:0 0 12px}.panel label{font-weight:700;font-size:12px;display:block;margin:14px 0 6px}.panel select{width:100%;background:white;border:1px solid var(--line);color:var(--ink);padding:10px;border-radius:7px}.metric{display:flex;justify-content:space-between;gap:10px;border-top:1px solid var(--line);padding:10px 0;font-size:12px}.metric strong{font-variant-numeric:tabular-nums;text-align:right}.bars{padding:10px 0}.bars span{font-size:11px;color:var(--muted)}.bar{height:10px;background:#e6e0ce;border-radius:7px;overflow:hidden;margin:5px 0 10px}.bar i{display:block;height:100%;width:0;background:var(--orange);border-radius:7px}.bar.new i{background:#2c796d}footer{max-width:1140px;margin:auto;padding:0 16px 25px;font-size:12px;color:var(--muted)}@media(max-width:880px){main{display:block}.panel{margin-top:12px}.snapshot{width:272px}.twins{justify-content:center}}@media(max-width:420px){.board{padding:10px}.snapshot{width:min(272px,100%)}header{padding:18px}}</style></head><body>
<header><div class="eyebrow">NENITH ODYSSEY / M2 / REAL SKIN CONTACT</div><h1>A planted foot should stay planted.</h1><p>Actual CPU-skinned GLB mesh comparisons at a fixed provisional scale and a shared 2.16 m door. Contact trials use 2-bone IK, planted sole world anchors, swing clearance and explicit root-motion per cycle. These are experimental assets, not accepted production animation.</p><div class="tag">EXPERIMENTAL · BLENDER REVIEW REQUIRED</div></header>
<main><section class="board"><div class="twins"><div class="snapshot"><h2>BEFORE · LEGACY MOTION</h2><canvas id="old" width="272" height="294" aria-label="Legacy mesh animation pose"></canvas></div><div class="snapshot"><h2>AFTER · CONTACT IK TRIAL</h2><canvas id="new" width="272" height="294" aria-label="Contact corrected mesh animation pose"></canvas></div></div><p class="description">Illustrations show real GLB weighted mesh snapshots of a single action phase, not line-stick rigs. The numerical comparison uses the same foot-vertex measurement across 25+ frames, including authored keyframes. No action is approved for the main game. This is not a complete Blender motion-quality or real-device acceptance test.</p></section>
<aside class="panel"><h2>Compare experimental rigs</h2><label for="actor">Character prototype</label><select id="actor"></select><label for="clip">Action</label><select id="clip"></select><div class="metric"><span>World height candidate</span><strong id="height">—</strong></div><div class="metric"><span>Root stride / cycle</span><strong id="stride">—</strong></div><div class="metric"><span>Old maximum sole drift</span><strong class="warn" id="old-slide">—</strong></div><div class="metric"><span>New maximum sole drift</span><strong class="good" id="new-slide">—</strong></div><div class="metric"><span>Slide reduction</span><strong class="good" id="reduction">—</strong></div><div class="metric"><span>New mesh penetration</span><strong id="penetration">—</strong></div><div class="bars"><span>Old measured drift (0.24m scale)</span><div class="bar"><i id="old-bar"></i></div><span>New measured drift (0.24m scale)</span><div class="bar new"><i id="new-bar"></i></div></div><p class="description">Walk/run clips intentionally move their GLB root. An engine must extract cycle displacement during loop playback; naive GLB looping will snap backward. Skeleton proportions, human visual quality, source editing, and camera final sign-off remain pending.</p></aside></main><footer>Original six clips and original game HTML remain unchanged. Candidate outputs are blocked from M3 until native Blender visual/IK assessment.</footer>
<script>const DATA=__DATA__;const IMAGE="__ATLAS__";(function(){'use strict';const $=id=>document.getElementById(id);let actor=0,clip='walk';const names=['walk','run','turn'];let img=new Image();img.src='data:image/png;base64,'+IMAGE;for(let i=0;i<DATA.length;i++){let x=document.createElement('option');x.value=String(i);x.textContent=DATA[i].stem.toUpperCase();$('actor').append(x)}for(const n of names){let x=document.createElement('option');x.value=n;x.textContent=n.toUpperCase();$('clip').append(x)}function update(){const c=DATA[actor],d=c.clips[clip],row=names.indexOf(clip)*2;for(const [id,offset] of [['old',0],['new',1]]){const ctx=$(id).getContext('2d');ctx.clearRect(0,0,272,294);if(img.complete&&img.naturalWidth)ctx.drawImage(img,actor*272,(row+offset)*294,272,294,0,0,272,294)}const old=Math.max(d.old.L,d.old.R),now=Math.max(d.new.L,d.new.R);$('height').textContent=c.targetHeight.toFixed(2)+' m · provisional';$('stride').textContent=d.stride.toFixed(3)+' m (extraction required)';$('old-slide').textContent=old.toFixed(3)+' m';$('new-slide').textContent=now.toFixed(3)+' m';$('reduction').textContent=d.reduction.toFixed(1)+'%';$('penetration').textContent=d.newPen.toFixed(3)+' m';$('old-bar').style.width=Math.min(100,old/.24*100).toFixed(1)+'%';$('new-bar').style.width=Math.min(100,now/.24*100).toFixed(1)+'%'}$('actor').addEventListener('change',e=>{actor=Number(e.target.value);update()});$('clip').addEventListener('change',e=>{clip=e.target.value;update()});img.onload=update;update();window.__contactReview={get:()=>({actor,clip,imageWidth:img.naturalWidth,imageHeight:img.naturalHeight}),set:(a,c)=>{actor=a;clip=c;$('actor').value=String(a);$('clip').value=c;update()}}})();</script></body></html>'''
    return html.replace('__DATA__',data).replace('__ATLAS__',atlas)


def main():
    p=argparse.ArgumentParser();g=p.add_mutually_exclusive_group(required=True)
    g.add_argument('--write',action='store_true');g.add_argument('--check',action='store_true')
    args=p.parse_args()
    manifest=json.loads(MANIFEST.read_text(encoding='utf-8'))
    baseline=json.loads(BASELINE.read_text(encoding='utf-8'))
    assert manifest['m3_assets_approved']==0 and not manifest['art_acceptance']
    atlas=render_atlas(manifest,baseline)
    html=make_html(manifest,baseline,atlas)
    if args.write:
        ATLAS.write_bytes(atlas); HTML.write_text(html,encoding='utf-8')
    else:
        if ATLAS.read_bytes()!=atlas or HTML.read_text(encoding='utf-8')!=html:
            raise SystemExit('Contact motion atlas or HTML changed; regenerate --write')
    print('PASS M2 contact motion review: 8 rigs x 3 action pairs = 48 real skinned snapshots')

if __name__=='__main__': main()
