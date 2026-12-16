'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const root=path.join(__dirname,'..','..');
const read=name=>JSON.parse(fs.readFileSync(path.join(root,'data','foundation',name),'utf8'));
const art=read('standards-v2.json'),scene=read('golden-scene-v2.json'),assets=read('assets-v2.json');
const modules=read('build-modules-v2.json');
const G=require('../../src/foundation/geometry.js');
const viewport={width:1120,height:680};
const close=(a,b,epsilon=1e-8)=>assert(Math.abs(a-b)<epsilon,`${a} != ${b}`);
assert.equal(art.status,'CANDIDATE_PENDING_VISUAL_ACCEPTANCE');
assert.equal(art.camera.freeze_status,'UNFROZEN');
assert.equal(art.world_units.legacy_tide_wu_to_m,null);
assert.equal(art.world_units.legacy_whale_wu_to_m,null);
const adult=art.human_classes.adult.standing_height_m;
const door=art.architecture.standard_door_clear_height_m;
assert(door/adult>=art.architecture.minimum_adult_door_ratio);
let checked=0;
for(const degrees of art.camera.trial_elevations_deg){
 const camera={...art.camera,elevation_deg:degrees};
 const ground=G.project({x:0,y:0,z:0},camera,viewport);
 close(ground.x,viewport.width*art.camera.origin_normalized[0]);
 close(ground.y,viewport.height*art.camera.origin_normalized[1]);
 const head=G.project({x:0,y:0,z:adult},camera,viewport);
 close(head.x,ground.x);assert(head.y<ground.y);
 close(ground.y-head.y,G.visibleHeight(adult,camera));
 close(G.visibleHeight(door,camera)/G.visibleHeight(adult,camera),door/adult);
 const a=G.project({x:-1,y:0,z:0},camera,viewport);
 const b=G.project({x:1,y:0,z:0},camera,viewport);
 const c=G.project({x:-1,y:1,z:0},camera,viewport);
 const d=G.project({x:1,y:1,z:0},camera,viewport);
 close(b.x-a.x,d.x-c.x);close(b.y-a.y,d.y-c.y);
 const markers=[];
 for(const human of assets.assets.filter(x=>['character','npc'].includes(x.asset_type))){
  assert.equal(human.pivot,'foot_contact');
  markers.push(G.visibleHeight(human.dimensions_m[2],camera));
 }
 assert.equal(markers.length,3);
 assert(markers[1]>0);
 assert.equal(new Set(scene.objects.map(x=>x.id)).size,9);
 checked+=6;
}
const sequential=modules.groups.flatMap(g=>g.modules);
assert.equal(sequential.length,new Set(sequential).size,'double-included module');
assert.deepEqual(sequential,`harbor-map island navigation terrain artwork actors hunters rig-sprites field-characters gon nen harbor-case deer-freight deer-case pair-exam exam north-road fog-rescue license-case trials world-systems canon-world whale-navigation whale-island whale-interior whale-visuals game effects spirits render party-ui bestiary ui`.split(' '),'legacy module order plus the explicitly shared Whale Island A* dependency changed');
console.log(`PASS foundation projection: ${checked} metric/camera invariants across 4 elevations, 9 reference objects, stable module order.`);
