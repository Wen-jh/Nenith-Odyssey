'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const load=n=>JSON.parse(fs.readFileSync(path.join(root,'data/foundation',n),'utf8'));
const S=load('standards-v2.json'),L=load('golden-scene-v2.json'),A=load('assets-v2.json');
const audit=require('../../src/foundation/hud-occlusion.js');
// Fail fast if the actual legacy HUD geometry changes without an audited mask update.
const whaleSource=fs.readFileSync(path.join(root,'src/whale-island.js'),'utf8');
for(const contract of [
 'function whaleHUD(){',
 'const small=VW<780||VH<500,veryNarrow=VW<500,shortScreen=VH<470;',
 'const x=small?10:22,y=small?10:20,avatar=small?20:29;',
 'const questY=y+statusH+(small?7:12),questW=small?veryNarrow?202:224:258,questH=small?64:83;',
 'const mapR=shortScreen?34:veryNarrow?42:small?44:59;',
 'const trW=small?veryNarrow?83:90:109,trH=small?34:39;'
]) assert(whaleSource.includes(contract),'Whale HUD geometry drift: update the audited mask snapshot');
const matrix=audit.matrix(S,L,A);
assert.equal(matrix.entries.length,48);
assert.equal(matrix.acceptance,'REQUIRES_HUMAN_VISUAL_AND_DEVICE_REVIEW');
assert.equal(load('acceptance-v2.json').status,'PENDING_VISUAL_ACCEPTANCE');
const key=(a,v,mode,state)=>matrix.entries.find(e=>e.elevation_deg===a&&e.viewport.join('x')===v&&e.mode===mode&&e.scenario===state);
for(const e of matrix.entries){
 assert.equal(e.status,'REVIEW_ONLY_NOT_APPROVED');
 assert(e.hud_coverage_percent>0&&e.hud_coverage_percent<50);
 assert(e.objects.length===8);
 assert(e.hero.id==='teen_01');
 assert(e.teen_display_px>0);
 assert(e.visible_object_count>=1&&e.visible_object_count<=8);
 assert(e.objects.every(o=>o.unmasked_fraction>=0&&o.unmasked_fraction<=1&&
   o.cropped_fraction>=0&&o.cropped_fraction<=1&&o.hud_masked_fraction>=0&&o.hud_masked_fraction<=1));
 const twin=key(e.elevation_deg,e.viewport.join('x'),e.mode,e.scenario==='exploration'?'interaction':'exploration');
 if(e.scenario==='interaction')assert(e.hud_coverage_percent>=twin.hud_coverage_percent);
}
// AABB union must not overcount overlapping rectangles.
const rect=(x,y,w,h)=>({x,y,w,h});
assert.equal(audit.areaUnion([rect(0,0,10,10),rect(5,5,10,10)]),175);
assert.equal(audit.areaUnion([]),0);
assert.equal(audit.areaUnion([rect(0,0,0,10)]),0);
assert.equal(audit.intersect(rect(0,0,10,10),rect(20,20,1,1)).w,0);
assert.equal(audit.intersect(rect(0,0,10,10),rect(5,5,10,10)).h,5);
const portraitFit=key(45,'390x844','full_lot_fit','exploration');
const portraitFollow=key(45,'390x844','hero_follow','exploration');
assert(portraitFit.teen_display_px<48);
assert(portraitFollow.teen_display_px>48);
assert(portraitFit.visible_object_count>portraitFollow.visible_object_count);
assert(portraitFollow.objects.some(o=>o.cropped_fraction>.25));
assert(portraitFollow.hero.cropped_fraction<.01);
const landscapeFollow=key(45,'844x390','hero_follow','interaction');
assert(landscapeFollow.masks.some(x=>x.id==='interact'));
assert(landscapeFollow.masks.some(x=>x.id==='joystick'));
const desktop=key(45,'1280x720','hero_follow','exploration');
assert(desktop.masks.some(x=>x.id==='keyboard-help'));
assert(!desktop.masks.some(x=>x.id==='joystick'));
const invalid=fn=>assert.throws(fn,Error);
invalid(()=>audit.legacyWhaleHudRects({width:0,height:844}));
invalid(()=>audit.legacyWhaleHudRects({width:390,height:844},'unknown'));
invalid(()=>audit.evaluate(S,L,A,{width:390,height:844},45,'unknown'));
invalid(()=>audit.evaluate(S,L,A,{width:390,height:844},22,'hero_follow'));
invalid(()=>audit.evaluate(S,{...L,objects:L.objects.filter(o=>o.id!=='teen_01')},A,{width:390,height:844},45,'hero_follow'));
invalid(()=>audit.evaluate(S,L,{...A,assets:A.assets.filter(a=>a.asset_id!=='REF_ADULT')},{width:390,height:844},45,'hero_follow'));
console.log('PASS M2 HUD occlusion: 48 cases, AABB area union, camera crop and 6 negative guards; production gate unchanged');
