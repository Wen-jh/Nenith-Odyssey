const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..');
const data=JSON.parse(fs.readFileSync(path.join(root,'data/world-v1.23.json'),'utf8'));
const source=fs.readFileSync(path.join(root,'src/world-systems.js'),'utf8').replace('/*WORLD_DATA*/null',JSON.stringify(data));
const events=[];
const ctx={console,Math,
 P:{x:350,y:770,hp:100},
 A:{scan:0,quiet:false,spar:0,drill:0,enemy:null,down:0,result:null,toast:0},
 tell:(t)=>events.push(t),
 saveGame:()=>events.push('save'),
 sound:()=>{},effect:()=>{},
 travel:(point,name)=>{events.push(name);return !!point},
 c:{save(){},restore(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}},
 VW:1280,VH:720};
vm.createContext(ctx);vm.runInContext(source,ctx);
const call=(expr)=>vm.runInContext(expr,ctx);
const plain=(value)=>JSON.parse(JSON.stringify(value));
let tested=0;
const check=(fn)=>{fn();tested++};
check(()=>{
 const w=plain(call('newWorldLog()'));
 assert.equal(w.version,1);assert.equal(w.observed.length,0);assert.equal(Object.keys(w.reputation).length,6);
 ctx.P.world=w;
});
check(()=>{
 assert.equal(call('worldRegionAt(350,770).id'),'A');
 assert.equal(call('worldRegionAt(565,604).id'),'B');
 assert.equal(call('worldRegionAt(1154,714).id'),'H');
});
check(()=>{
 const first=plain(call('worldNow(P.world)'));
 assert.equal(first.phase,'清晨');assert.ok(first.time.includes(':'));
 call('worldTick(20)');assert.ok(ctx.P.world.visited.includes('A'));
 assert.ok(ctx.P.world.elapsed>data.clock.start_elapsed_seconds);
});
check(()=>{
 assert.equal(call('worldSurvey("A01")'),true);
 assert.equal(call('worldSurvey("A01")'),false);
 assert.equal(ctx.P.world.observed.length,1);
});
check(()=>{
 ctx.P.x=395;ctx.P.y=662;
 assert.equal(call('worldSurvey("B01")'),false,'requires Gyo');
 ctx.A.scan=2;
 assert.equal(call('worldSurvey("B01")'),true);
});
check(()=>{
 ctx.P.x=785;ctx.P.y=425;
 assert.equal(call('worldSurvey("C02")'),false,'requires Zetsu');
 ctx.A.quiet=true;
 assert.equal(call('worldSurvey("C02")'),true);
});
check(()=>{
 assert.equal(call('worldReport("port")'),false,'missing evidence');
 ctx.P.x=565;ctx.P.y=604;assert.equal(call('worldSurvey("B02")'),true);
 ctx.P.x=357;ctx.P.y=769;assert.equal(call('worldSurvey("A02")'),true);
 assert.equal(ctx.P.world.observed.length,5);
 assert.equal(call('worldReport("port")'),true);
 assert.equal(ctx.P.world.report,'port');
 assert.equal(ctx.P.world.reputation.port,52);
 assert.equal(ctx.P.world.reputation.wardens,34);
 assert.equal(call('worldReport("wardens")'),false,'one-time decision');
});
check(()=>{
 const result=plain(call('restoreWorldLog({version:1,elapsed:42,visited:["A","A","bad"],observed:["A01","fake"],report:"wardens",reputation:{port:999,wardens:-4}})'));
 assert.deepEqual(result.visited,['A']);assert.deepEqual(result.observed,['A01']);
 assert.equal(result.report,null);assert.equal(result.reputation.port,100);assert.equal(result.reputation.wardens,0);
});
check(()=>{
 const result=plain(call('restoreWorldLog(null)'));
 assert.equal(result.version,1);assert.equal(result.elapsed,data.clock.start_elapsed_seconds);
});
check(()=>{
 const atStart=call('worldWeather(P.world, worldRegions[0])');
 assert.equal(atStart,'晴朗','initial sunny harbor art direction');
 const after=call('worldWeather(P.world, worldRegions[0])');assert.equal(after,atStart);
});
check(()=>{
 assert.equal(call('worldTravel("F01")'),true);
 assert.ok(events.some(t=>String(t).includes('医棚补给')));
});
check(()=>{
 // A recorded answer cannot be used to grant all side quest rewards on reload.
 const restored=plain(call('restoreWorldLog(P.world)'));
 assert.equal(restored.report,'port');
 assert.equal(restored.observed.length,5);
});
console.log('World director checks OK: '+tested+' groups, '+data.regions.length+' regions, '+data.observations.length+' observations.');
