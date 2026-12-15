()=>{
 let count=0;
 const check=(v,s)=>{if(!v)throw Error(s+' '+JSON.stringify([A.time,A.act?.mode,P.hp,A.damageTotal,P.x,P.y]));count++};
 const steps=n=>{for(let i=0;i<n;i++)tick(1/60)};
 P=fresh();P.hp=71;P.energy=44;P.stage=2;P.seals=[6];A=model();
 const snapshot=JSON.stringify(P);
 pressKey('b');
 for(let n=0;n<4;n++){
  pressKey(String(n+1));check(P.fighter===n,'switch');
  for(let s=0;s<2;s++){
   drillReset();
   const q=abilities[n][s];
   A.enemy.lock=xy(389,663);
   pressKey('kl'[s]);check(A.act?.mode===q.mode&&P.energy===100-q.cost,'start '+q.mode);
   steps(floor(q.wind*60)-1);
   check(!A.hitCount&&P.hp===62,'no damage before hit '+q.mode);
   steps(2);
   if(q.mode==='paper'){
    check(!A.hitCount&&A.missiles.length===1,'paper travels');steps(18)
   }
   check(A.damageTotal===q.damage,'damage '+q.mode);
   if(q.mode==='heal')check(P.hp===100&&!A.hitCount,'heal without hit');
   if(n===1)check(A.enemy.lock===null&&A.enemy.stun>0,'shock interrupts');
   if(q.mode==='pulse'){
    check(A.enemy.marked>0,'mark created');
    steps(45);pressKey('k');steps(44);check(A.damageTotal===26+115,'marked uppercut');steps(245);check(!A.enemy.marked,'mark expired')
   }
  }
  drillReset();pressKey('j');steps(85);release();steps(38);check(A.hitCount>=4,'hold attack '+n);
  check(!P.wins.length,'no farm');
 }
 drillReset();pressKey('1');pressKey('k');steps(14);let energy=P.energy;pressKey('k');
 check(A.act.mode==='scissors'&&P.energy===energy,'second input converts same charge');
 steps(32);check(A.damageTotal===78,'scissors hit');
 pressKey('3');steps(50);check(P.fighter===2&&!A.act,'queued switch after recovery');
 drillReset();pressKey('l');steps(84);P.hp=11;pressKey('l');steps(45);check(P.hp===11,'no cooldown bypass');
 pressKey('m');pressKey('z');pointDown(140,451,1,'touch');check(!A.menu&&!A.quiet&&!A.route.length&&!A.joy,'isolated controls');
 pressKey('1');pressKey('Escape');
 check(JSON.stringify(P)===snapshot&&journeyState===null,'exit restores world');
 const legacy=JSON.parse(snapshot);delete legacy.fighter;
 check(restore(JSON.stringify(legacy)).fighter===0&&restore(JSON.stringify({...legacy,fighter:9})).fighter===0,'legacy saves');
 P.energy=0;skill(0);check(!A.act,'low energy');
 P.energy=90;A.quiet=true;skill(1);attack();check(!A.act,'stealth blocks attack');
 // Test a vertical barrier on the real walk grid and restore it immediately afterwards.
 A.quiet=false;practice();
 const cells=Array.from({length:21},(_,i)=>cell(395,653+i)).map(i=>[i,walk[i]]);
 try{
  for(let [i] of cells)walk[i]=0;
  for(let [n,s] of [[0,1],[1,0],[1,1],[2,0],[3,0],[3,1]]){
   drillReset();switchHunter(n);skill(s);steps(52);
   check(!A.damageTotal&&P.x<395&&legal(P.x,P.y),'barrier '+n+' '+s)
  }
 }finally{for(let [i,k] of cells)walk[i]=k}
 practice();
 for(let n=0;n<4;n++){
   P=fresh();P.x=680;P.y=172;A=model();switchHunter(n);steps(1);
   check(A.enemy?.id===5,'field encounter');
   practice();check(!A.drill,'no practice during combat');
   pressKey('k');steps(99);check(A.damageTotal>0,'field special '+n);
   pressKey('j');steps(139);release();check(P.wins.includes(5)&&!A.enemy,'field victory '+n);
   const save=restore(JSON.stringify(P));check(save.fighter===n&&save.wins.length===1,'selected hunter persists')
 }
 P=fresh();A=model();
 pressKey('m');pressKey('k');check(!A.dowsing,'only the chain bearer can dowse');closeMenu();
 pressKey('3');
 for(let j=0;j<3;j++){
    pressKey('m');pressKey('k');
    const found=A.dowsing;
    check(found&&!P.seals.includes(found.id),'locate unclaimed cache');
    pressKey('Enter');check(A.route.length&&distance(A.target,found)<.1,'follow the map mark');
    for(let i=0;i<9000&&A.route.length;i++)tick(1/60);
    check(distance(P,found)<.1,'land at seal');pressKey('g');check(P.seals.length===j+1,'collect using Gyo')
 }
 pressKey('m');pressKey('k');check(!A.dowsing,'hide when exhausted');
 return {passed:count,fieldVictories:4}
}
