'use strict';
/* M2 gameplay integration regression, NOT a substitute for final art sign-off.
 * One exact map/collider/A* source is shared with the V1.26 Whale Island game.
 */
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..');
const data=require(path.join(root,'data/whale-island-v1.25.json'));
const tracks=require(path.join(root,'data/foundation/root-motion-playback-v2.json'));
const golden=require(path.join(root,'data/foundation/whale-route-parity-v2.json'));
const {createNavigation}=require(path.join(root,'src/whale-navigation.js'));
const {TraversalController,TraversalStoryLab,SAVE_KEY,turnToward}=require(path.join(root,'src/foundation/whale-traversal.js'));
const nav=createNavigation(data);
const stem=tracks.actors.find(a=>a.stem==='gon');
const points=[{id:'spawn',x:348,y:584},...data.landmarks,...data.interactables];
const lookup=Object.fromEntries(points.map(x=>[x.id,x]));
assert.equal(golden.source,'pre8_legacy_whaleAstar');
assert.equal(golden.routes.length,points.length*(points.length-1));
for(const [src,dst,count,hash] of golden.routes){
 const result=nav.route(lookup[src],lookup[dst]);
 assert.equal(result.length,count,src+' to '+dst+' path length changed from Pre8');
 assert.equal(crypto.createHash('sha256').update(JSON.stringify(result)).digest('hex'),hash,
   src+' to '+dst+' route diverged from Pre8 map');
}
assert.equal(nav.walkable(672,306),false,'swamp center blocked');
assert.equal(nav.walkable(277,474),false,'house center blocked');
assert.equal(nav.walkable(928,621),true,'pier remains traversable');
assert.equal(turnToward(0,Math.PI,1),1);
assert.throws(()=>new TraversalController({layout:{},actorRecord:stem}));
assert.throws(()=>new TraversalController({layout:data,actorRecord:stem,sceneUnitsPerMeter:-1}));
assert.throws(()=>new TraversalController({layout:data,actorRecord:stem,radius:90}));
assert.throws(()=>new TraversalController({layout:data,actorRecord:stem,spawn:{x:672,y:306}}));
const c=new TraversalController({layout:data,actorRecord:stem});
assert.equal(c.routeTo(672,306),true,'original A* snaps impossible pond destination to nearest ground');
assert.equal(c.routeTo(348,584),true);
c.stop();
assert.throws(()=>c.tick(9));assert.throws(()=>c.tick(-.01));assert.throws(()=>c.teleport(672,306));

// Confirm all eight authentic experimental track sets can be steered and
// traversed without fake independent speed applied on top of root displacement.
for(const actor of tracks.actors){
 const mover=new TraversalController({layout:data,actorRecord:actor});
 const start=mover.getState();
 for(let i=0;i<120;i++){
  mover.tick(1/60,{x:0,y:-1,run:false});
  assert(mover.nav.walkableRadius(mover.x,mover.y,4),actor.stem+' penetrated coastline or building');
 }
 const finish=mover.getState();
 assert(finish.attemptedSceneUnits>1,actor.stem+' has no real GLB root displacement');
 assert(finish.travelSceneUnits>1,actor.stem+' did not move');
 assert(finish.travelSceneUnits<=finish.attemptedSceneUnits+.001,'collision produced more travel than extracted root');
 assert(finish.rootWorldMeters[1]>start.rootWorldMeters[1],actor.stem+' track did not accumulate cycles');
}
// dt subdivision must be deterministic for identical fixed steps and target.
const left=new TraversalController({layout:data,actorRecord:stem});
const right=new TraversalController({layout:data,actorRecord:stem});
left.routeTo(581,340);right.routeTo(581,340);
for(let i=0;i<240;i++)left.tick(1/60,{run:true});
for(let i=0;i<120;i++)right.tick(1/30,{run:true});
assert(Math.hypot(left.x-right.x,left.y-right.y)<.02,'frame rate changed distance beyond deterministic tolerance');
// Reverse direction must play an in-place turn before locomotion, not slide backwards.
const turning=new TraversalController({layout:data,actorRecord:stem});
const origin=[turning.x,turning.y];
turning.tick(1/60,{x:0,y:1,run:true});
assert.equal(turning.getState().turning,true);
assert.deepEqual([turning.x,turning.y],origin);
for(let i=0;i<40;i++)turning.tick(1/60,{x:0,y:1,run:true});
assert(turning.y>origin[1],'actor did not move after in-place turn');

// Full playable story route on existing game-provided positions, with NO
// debug teleports and with a save key that never touches the V1.26 save.
const store=new Map([['gmzh.whale-island.v1','KEEP_CanonWhaleSave'],['gmzh.tide-isle.v1','KEEP_LegacySave']]);
const storage={getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,value)};
const game=new TraversalStoryLab(data,stem,{storage});
const travelTo=(point,run=true)=>{
 assert(game.actor.routeTo(point.x,point.y),'route unavailable '+point.id);
 let ticks=0;
 while(game.actor.route.length&&ticks++<18000){
  game.tick(1/60,{run});
  assert(game.actor.nav.walkableRadius(game.actor.x,game.actor.y,4),'traversal crossed blocked geometry en route to '+point.id);
 }
 assert(ticks<18000,'path stalled near '+point.id);
 assert(game.near(point.id),'path ended outside interaction reach '+point.id);
 return ticks;
};
const object=id=>data.interactables.find(x=>x.id===id);
travelTo(object('mito'));
assert(game.interact('mito'));assert.equal(game.stage,1);
travelTo(object('master_pond'));
assert(game.interact('master_pond')); // casts fishing line
assert.equal(game.interact('master_pond'),false,'early reeling must not catch fish');
assert(game.interact('master_pond'));
for(let i=0;i<100;i++)game.tick(1/60);
assert(game.interact('master_pond'));
assert.equal(game.stage,2);assert(game.fishCaught);
travelTo(object('mito'));assert(game.interact('mito'));
assert.equal(game.stage,3);assert(game.permission);
travelTo(object('dock_worker'));assert(game.interact('dock_worker'));
assert.equal(game.objective().target,'ship','dock conversation must guide player to vessel');
travelTo(object('ship'));assert(game.interact('ship'));
assert.equal(game.stage,4);assert.equal(game.embarked,true);
assert.equal(store.get('gmzh.whale-island.v1'),'KEEP_CanonWhaleSave');
assert.equal(store.get('gmzh.tide-isle.v1'),'KEEP_LegacySave');
const restored=new TraversalStoryLab(data,stem,{storage});
assert.equal(restored.stage,4);assert.equal(restored.embarked,true);
assert(Math.hypot(restored.actor.x-game.actor.x,restored.actor.y-game.actor.y)<.005);
assert.equal(restored.getState().objective.target,'ship');
assert.equal(store.get(SAVE_KEY).includes('"stage":4'),true);
const brokenStorage={getItem:key=>key===SAVE_KEY?JSON.stringify({version:1,sceneId:data.scene_id,stage:4,fishCaught:false,permission:false,x:672,y:306}):null,setItem(){}};
assert.equal(new TraversalStoryLab(data,stem,{storage:brokenStorage}).stage,0);
game.restart();assert.equal(game.stage,0);assert.equal(game.embarked,false);assert.equal(game.actor.travelSceneUnits,0);
assert.equal(store.get('gmzh.tide-isle.v1'),'KEEP_LegacySave');
console.log(`PASS traversal milestone: ${golden.routes.length} exact Pre8 routes; 8 real GLB actor tracks; deterministic contact movement, turn, 4 story gates, isolated save`);
