// Deterministic vertical-slice state, navigation and save-isolation tests.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.join(__dirname,'..');
const scene=JSON.parse(fs.readFileSync(path.join(root,'data/whale-island-v1.25.json'),'utf8'));
const world=JSON.parse(fs.readFileSync(path.join(root,'data/canon-world-v1.24.json'),'utf8'));
const source=fs.readFileSync(path.join(root,'src/whale-island.js'),'utf8').replace('/*WHALE_DATA*/null',JSON.stringify(scene));
const storage=new Map([['gmzh.tide-isle.v1','EXISTING_LEGACY_SAVE']]);
const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
const A={menu:'',dialog:null,keys:new Set(),joy:null,route:[],target:null,drill:false,spar:false};
const ctx={A,localStorage,Math,console,sound(){},tell(){},clamp:(v,l,h)=>Math.max(l,Math.min(h,v)),
 seed(n){return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}},
 surface(){throw Error('Raster should not be used by logic tests')}
};
vm.createContext(ctx);vm.runInContext(source,ctx);
const get=exp=>vm.runInContext(exp,ctx);
assert.equal(scene.dimension.official_world_position,null);
assert.equal(scene.layout_status,'GAMEPLAY_ADAPTATION_NOT_OFFICIAL_MAP');
assert.equal(world.locations.find(p=>p.id==='whale_island').world_coordinates,null);
assert.equal(scene.interactables.filter(o=>o.canonical_status==='C').length,2);
for(const [k,name] of [['mito','米特'],['master_pond','沼泽之主'],['dock_worker','码头水手'],['ship','航船']]){
 assert.equal(get(`whaleObjects.${k}.name`).includes(name),true);
 assert.equal(get(`whaleWalkable(whaleObjects.${k}.x,whaleObjects.${k}.y)`),true,`unreachable ${k}`);
}
assert.equal(get('whaleWalkable(WHALE_DATA.swamp.x,WHALE_DATA.swamp.y)'),false,'cannot walk across pond');
assert.equal(get('whaleWalkable(277,474)'),false,'cannot walk through house');
assert.equal(get('whaleWalkable(922,615)'),true,'pier must be walkable');
for(const point of scene.landmarks){
 const r=get(`whaleRoute({x:348,y:584},{x:${point.x},y:${point.y}})`);
 assert(r.length>0,`home -> ${point.id}`);
 for(const p of r)assert(get(`whaleWalkable(${p.x},${p.y})`),`path crossed obstacle for ${point.id}`);
}
for(let i=0;i<scene.landmarks.length;i++)for(let j=0;j<scene.landmarks.length;j++){
 if(i===j)continue;
 const a=scene.landmarks[i],b=scene.landmarks[j];
 const r=get(`whaleRoute({x:${a.x},y:${a.y}},{x:${b.x},y:${b.y}})`);
 assert(r.length>0,`landmark route ${a.id} to ${b.id}`);
}
assert.equal(get('whale.stage'),0);
assert.equal(get('whaleEnter()'),true);
assert.equal(get('whaleActive'),true);
get('whale.x=328;whale.y=544;whaleInteract("mito")');
assert.equal(get('whale.stage'),1);
get('A.menu="";whale.x=581;whale.y=340;whaleInteract("master_pond")');
assert.equal(get('whale.casts'),1);
// Reeling too early cannot skip the fishing minigame.
get('whaleInteract("master_pond")');assert.equal(get('whale.fishCaught'),false);
get('whaleInteract("master_pond")');
get('whaleTick(1);whaleTick(1.20)');
assert(get('whaleFishing.time>=whaleFishing.biteAt'));
get('whaleInteract("master_pond")');
assert.equal(get('whale.fishCaught'),true);assert.equal(get('whale.stage'),2);
get('A.menu="";whale.x=328;whale.y=544;whaleInteract("mito")');
assert.equal(get('whale.stage'),3);assert.equal(get('whale.permission'),true);
get('A.menu="";whale.x=937;whale.y=623;whaleInteract("ship")');
assert.equal(A.menu,'whaleDepart');get('whaleBoard()');
assert.equal(get('whale.stage'),4);assert.equal(get('whale.embarked'),true);
assert.equal(storage.get('gmzh.tide-isle.v1'),'EXISTING_LEGACY_SAVE','legacy save must remain byte-for-byte intact');
const save=storage.get('gmzh.whale-island.v1');
assert(save&&JSON.parse(save).stage===4);
assert.equal(get('whaleRestore(localStorage.getItem(WHALE_SAVE)).stage'),4);
// Invalid fields and malicious progress skipping cannot bypass the story order.
assert.equal(get('whaleRestore(JSON.stringify({version:1,scene:"whale_island_departure_slice",stage:4,x:1e99,y:1e99})).stage'),1);
get('whaleExit()');assert.equal(get('whaleActive'),false);
console.log('PASS Whale Island: 20 directed landmark routes, 4 stage gates, timing challenge, collision, unique scene save and legacy isolation.');
