()=>{
 let passed=[];
 const check=(pass,name)=>{if(!pass)throw Error(name);passed.push(name)};
 const step=n=>{for(let i=0;i<n;i++)tick(1/60)};
 const fire=id=>{let el=targets.find(e=>e.id===id);if(!el)throw Error('missing '+id);el.fn()};
 const view=(w,h)=>{VW=w;VH=h;let cv=surface(w,h);switchC(cv);paint();return cv};
 const within=()=>targets.every(t=>t.x>=-1&&t.y>=-1&&t.x+t.w<=VW+1&&t.y+t.h<=VH+1);
 for(let [w,h] of [[1440,900],[1280,720],[844,390],[667,375],[390,844],[360,740],[340,568]].slice(viewport,viewport+1)){
  P=fresh();A=model();view(w,h);
  check(within(),'hud '+w+'x'+h);
  fire('player');paint();check(A.menu==='team'&&within(),'roster '+w+'x'+h);
  fire('pick1');paint();check(P.fighter===1,'pick '+w+'x'+h);
  fire('drill');paint();check(A.drill&&within(),'practice '+w+'x'+h);
  fire('fighter2');paint();fire('skill1');step(40);paint();check(P.hp===100&&within(),'thumb chain '+w+'x'+h);
  fire('endDrill');paint();check(!A.drill&&P.fighter===2&&P.y===770,'practice exit '+w+'x'+h);
  fire('map');paint();check(within(),'map '+w+'x'+h);
  fire('dowse');paint();check(A.dowsing&&within(),'dowsing '+w+'x'+h);
  let {x,y,k}=mapBounds;
  pointDown(x+sites[2].x*k,y+sites[2].y*k,1,'touch');
  paint();fire('go');check(!A.dowsing&&A.route.length>0&&distance(A.target,sites[2])<.1,'select mill '+w+'x'+h);
  step(10);paint();fire('mission');check(A.route.length===0,'cancel '+w+'x'+h);
  fire('book');paint();check(A.menu==='book'&&within(),'book '+w+'x'+h);
  fire('resume');paint();fire('pause');paint();check(within(),'pause '+w+'x'+h);
  fire('restart');paint();fire('back');paint();fire('resume');check(P.x>0&&A.menu==='','resume '+w+'x'+h)
 }
 if(viewport<7)return {passed:passed.length,cache:tiles.size};
 P=fresh();A=model();view(390,844);
 pointDown(69,VH-78,1,'touch');pointMove(69,VH-138,1);step(12);
 check(P.y<767,'joystick north');let y=P.y;pointUp(1);step(6);check(P.y===y,'joystick release');
 pointDown(195,355,1,'touch');check(A.route.length>0,'tap to move');step(4);
 pressKey('Escape');let pos=xy(P.x,P.y);step(50);check(distance(P,pos)===0,'pause freezes route');
 pressKey('Escape');step(3);check(distance(P,pos)>0,'resume route');
 pressKey('d');step(5);check(!A.route.length&&P.x>350,'keyboard overrides');release();
 P=restore(JSON.stringify({version:1,stage:1}));A=model();view(390,844);
 function walkTo(q){
    let count=0;
    while(A.route.length&&count++<6000)tick(1/60);
    check(distance(q,P)<.01,'touch walk '+q.x+','+q.y);paint()
 }
 for(let s of sites.slice(2,4)){paint();fire('mission');walkTo(s);fire('sense');paint()}
 check(P.stage===3,'touch three traces');
 fire('mission');walkTo(sites[4]);travel(lookout);walkTo(lookout);interact();check(P.stage===3&&A.alarm>0,'noise alerts deer');
 fire('hide');step(190);paint();fire('interact');check(P.stage===4,'quiet approach');paint();fire('continue');paint();
 fire('mission');walkTo(returnPoint);fire('interact');check(P.stage===5,'touch hand-in');paint();fire('continue');paint();
 fire('book');paint();fire('coat1');check(P.coat===1,'reward outfit');fire('coat2');check(P.coat===1,'locked outfit stays locked');fire('resume');
 const snapshot=JSON.stringify(P);let coord=xy(P.x,P.y);P=restore(snapshot);A=model();
 check(distance(coord,P)===0&&P.stage===5&&P.coat===1,'restore position quest cosmetics');
 P=fresh();P.x=350;P.y=809;A=model();pressKey('s');pressKey('Shift');step(30);check(legal(P.x,P.y)&&P.y<=811,'pier blocks dash');
 P=fresh();P.x=457;P.y=630;A=model();pressKey('d');step(64);
 check(P.x>476&&legal(P.x,P.y),'walk manually across river');
 P=fresh();P.x=680;P.y=172;A=model();step(135);check(P.hp===76,'one telegraphed impact');pressKey('j');step(110);release();
 check(P.wins.length===1&&P.wins[0]===5,'defeat spirit');step(80);check(A.enemy===null,'reward stays claimed');
 P=fresh();A=model();view(1280,760);
 for(let p of sites){P.x=p.x;P.y=p.y;A=model();tick(.02);paint()}
 check(tiles.size<=tileLimit,'bounded terrain cache');
 return {passed:passed.length,canvases:7,cache:tiles.size}
}
