()=>{
 let passed=0,victories=0,sparVictories=0,poses=0;
 const check=(v,id)=>{if(!v)throw Error(id+' '+JSON.stringify({time:A.time,hero:P.fighter,id:A.spar,hp:P.hp,enemy:A.enemy?.hp,move:A.act?.mode}));passed++};
 const play=n=>{for(let i=0;i<n;i++)tick(1/60)};
 const wait=(condition,frames=600)=>{while(!condition()&&frames-->0)play(1);return condition()};
 const key=k=>{pressKey(k);A.keys.delete(k.toLowerCase())};
 const el=id=>{paint();const t=targets.find(o=>o.id===id);if(!t)throw Error('Missing control '+id);t.fn()};
 const useCanvas=(w,h)=>{VW=w;VH=h;switchC(surface(w,h))};
 const legalButtons=()=>targets.every(e=>e.x>=0&&e.x+e.w<=VW+.5&&e.y>=0&&e.y+e.h<=VH+.5);
 function reset(fighter=0){P={...fresh(),fighter};A=model();journeyState=null}
 if(viewport<7){
   const [w,h]= [[1440,900],[960,560],[768,1024],[844,390],[667,375],[390,844],[340,568]][viewport];
   reset();useCanvas(w,h);el('guide');paint();
   check(A.menu==='guide'&&legalButtons(),'guide '+w);
   el(w<560?'tab1':'beast1');el('spar');play(52);paint();
   check(A.spar===9&&legalButtons(),'spar '+w);
   el('player');el('pick1');play(1);el('skill1');play(32);
   check(A.enemy.stun>0&&!A.enemy.lock,'stun cancels lane '+w);
   el('endSpar');check(!A.spar&&P.fighter===1&&P.hp===100&&P.x===350,'exit '+w)
   return {passed}
 }
 useCanvas(960,600);
 for(let n=0;n<4;n++){
   reset(n);
   for(let a=0;a<8;a++){
     const dir=a*PI/4;
     const o={dx:sin(dir),dy:cos(dir),move:1};
     const first=hunterRig(n,0,o);
     check(first.dir===a&&first.back===(a>2&&a<6),'pose '+n+'/'+a);
     for(let j=0;j<4;j++){
       const r=hunterRig(n,j/4,{...o,phase:j*PI/2});
       if(!r.limbs.every(l=>distance(l.sh,l.fist)<=35.61&&Number.isFinite(l.knee.y)&&l.foot.y<3))
         throw Error('Invalid stride '+n+'/'+a+'/'+j);
       poses++;
     }
   }
   key('b');pressKey('j');
   check(wait(()=>A.links===3,110)&&A.hitCount===3,'three actual hits');
   A.keys.delete('j');key('k');
   check(wait(()=>A.act?.linked,22)&&A.act.slot===0,'queue from third hit');
   check(A.act.cost===abilities[n][0].cost-10&&abs(A.act.wind-abilities[n][0].wind*.7)<1e-6,'enhanced cost and wind');
   const expected=A.damageTotal+round(abilities[n][0].damage*1.25);
   check(wait(()=>A.act?.hit,70)&&A.damageTotal===expected&&A.links===0,'single enhanced hit');
   if(n===0){key('k');check(A.act.mode==='rock','cannot convert after impact')}
   drillReset();pressKey('j');wait(()=>A.links===3);release();play(111);
   check(!A.links&&!skillPreview(1).linked,'expiry');
   drillReset();key('j');play(5);key('j');play(45);
   check(A.hitCount===2,'buffered tap');
   drillReset();pressKey('j');wait(()=>A.links===3);release();play(15);switchHunter((n+1)%4);
   check(!A.links,'switch clears link');key('b')
 }
 reset();key('b');pressKey('j');wait(()=>A.links===3);release();play(16);key('k');play(7);key('k');
 check(A.act.mode==='scissors'&&A.act.damage===98,'linked scissors');key('b');
 // Lock and damage measurements share the same plane. Test points on both sides.
 const z5={shape:'disc',x:0,y:0,r:6.8};
 const z13={shape:'ring',x:0,y:0,r:16.5,inner:5.8};
 check(dangerAt(z5,xy(6.799,0))&&!dangerAt(z5,xy(6.801,0)),'radius');
 check(dangerAt(z13,xy(0,5.801))&&!dangerAt(z13,xy(0,5.799)),'safe core');
 check(dangerAt(z13,xy(16.499,0))&&!dangerAt(z13,xy(16.501,0)),'outer edge');
 for(let a of [0,PI/4,PI/2,PI*1.6]){
   const z={shape:'lane',x:0,y:0,dx:cos(a),dy:sin(a),width:3.15,start:-1,end:20};
   const q=(t,v)=>xy(t*z.dx-v*z.dy,t*z.dy+v*z.dx);
   check(dangerAt(z,q(12,3.14))&&!dangerAt(z,q(12,3.16))&&!dangerAt(z,q(20.1,0))&&!dangerAt(z,q(-1.1,0)),'rotated edges')
 }
 for(let [i,spot] of trials.entries()){
    const id=spot.id,s=spirits[id];
    reset();P.stage=3;P.hp=64;P.energy=41;P.wins=[id];P.seals=[6];
    const original=JSON.stringify(P);
    key('v');choosePage(i);key('Enter');
    check(A.spar===id&&P.hp===100&&A.enemy.maxHp===s.max*3,'spar init');
    check(wait(()=>A.enemy.lock)&&A.enemy.lock.shape===['disc','lane','ring'][i],'locked pattern');
    check(dangerAt(A.enemy.lock,P)&&P.hp===100,'startup safe');
    paint();wait(()=>!A.enemy.lock);paint();
    check(P.hp===100-s.power&&A.hurt>0,'one hit after telegraph');
    wait(()=>A.down>0);play(42);paint();
    check(P.hp===0&&A.down>0,'knockout');
    check(wait(()=>A.menu==='result')&&A.result==='lost','loss');paint();
    key('Enter');check(A.spar===id&&P.hp===100&&!A.menu,'retry');
    wait(()=>A.enemy.lock&&A.enemy.wait<.15);
    pressKey('s');key('Shift');key('k');A.keys.delete('s');play(13);
    check(P.hp===100&&A.evades===1&&A.act?.linked,'precise dodge plus queued move');
    play(90);key('v');check(JSON.stringify(P)===original&&!journeyState,'world untouched');
    reset();key('v');choosePage(i);key('t');
    check(wait(()=>!A.route.length,8000)&&distance(P,sites[id])<.1&&A.enemy?.id===id,'field navigation');
    for(let n=0;n<4;n++){
      reset(n);startSpar(id);pressKey('j');
      check(wait(()=>!!A.result,650)&&A.result==='won','spar victory');
      check(A.fx.some(f=>f.kind==='fall')&&A.enemy===null,'dissolve');
      play(34);paint();play(74);paint();
      check(A.menu==='result'&&!journeyState.P.wins.length,'no unlock');sparVictories++;
      el('another');check(A.menu==='guide'&&A.page===i,'return to catalogue');
      key('v');P.x=sites[id].x;P.y=sites[id].y;A=model();play(1);
      pressKey('j');
      check(wait(()=>P.wins.includes(id),260),'field victory');release();play(160);
      check(!A.enemy&&P.wins.length===1&&restore(JSON.stringify(P)).wins[0]===id,'persistent reward');
      victories++
    }
 }
 reset();P.x=680;P.y=172;P.hp=12;A=model();
 check(wait(()=>A.down>0),'field down');key('b');key('v');key('j');
 check(!A.drill&&!A.menu&&!A.act,'input blocked while down');
 play(95);check(P.hp===100&&distance(P,sites[0])<.1&&!A.enemy,'safe field respawn');
 return {passed,poses,victories,sparVictories}
}
