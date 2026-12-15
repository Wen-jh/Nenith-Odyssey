()=>{
 let passed=0;
 function check(ok,label){if(!ok)throw Error(label+' '+JSON.stringify({pair:P.exam.pair,mate:A.examMate}));passed++}
 function press(key){pressKey(key);A.keys.delete(key.toLowerCase())}
 function reload(){P=restore(JSON.stringify(P));A=model()}
 function frames(n){for(let i=0;i<n;i++)tick(1/60)}
 function finishWalk(point){
   for(let i=0;i<7500&&A.route.length;i++)tick(1/60);
   check(!A.route.length&&distance(P,point)<.09,'arrives safely')
 }
 function walk(point){check(travel(point),'valid route');finishWalk(point)}
 function followTo(point){press('t');finishWalk(point)}
 const prior={version:1,x:589,y:757,stage:5,coat:1,deerCase:{
   phase:'closed',notes:['bell'],ending:'rescue',revisited:true,freight:{clue:true,filed:true,confirmed:true},harbor:'complete'
 },exam:{phase:'passed',read:true,seen:true,seal:'trace',route:'trace',reported:true,delivery:'direct',
   echo:{read:true,clue:true,result:'scouted'}}};
 check(!pairUnlocked(),'a fresh slot has no third exam');
 P=restore(JSON.stringify(prior));A=model();
 check(pairUnlocked()&&!pairActive()&&P.exam.pair===null,'old second-stage result offers the third exam');
 VW=390;VH=844;switchC(surface(VW,VH));press('i');paint();
 targets.find(t=>t.id==='examNotes').fn();paint();targets.find(t=>t.id==='examRoute').fn();
 const {first,second}=pairStations;
 finishWalk(first.signal);press('r');check(P.exam.pair==='first'&&A.menu==='talk','start at the station rules');press('enter');
 walk(first.player);frames(90);
 check(!A.examMate&&P.exam.pair==='first','one candidate cannot claim the plate');
 walk(first.signal);press('r');followTo(first.player);
 for(let i=0;i<180&&P.exam.pair==='first';i++){
   if(A.examMate)check(legal(A.examMate.x,A.examMate.y),'partner stays on walkable ground');
   tick(1/60)
 }
 check(P.exam.pair==='second','both candidates in position verify the first pair');
 reload();check(P.exam.pair==='second'&&!A.examMate,'refresh preserves the first seal and clears movement');
 followTo(second.signal);press('r');followTo(second.player);frames(180);
 check(A.examMate.ready&&!A.examMate.held&&P.exam.pair==='second','second pad rejects normal aura');
 paint();press('z');frames(28);check(A.examMate.held>0,'quiet stance starts the shared hold');
 press('g');frames(90);check(!A.examMate.held&&P.exam.pair==='second','Gyo breaks the hold');
 press('z');frames(90);check(P.exam.pair==='verified','sustaining Z validates the second pair');
 reload();check(P.exam.pair==='verified','both seals persist before hand-in');
 followTo(pairGate);press('r');check(P.exam.pair==='passed'&&A.dialog.reward,'pass requires handing in both seals');
 press('enter');reload();press('r');
 check(P.exam.pair==='passed'&&P.exam.echo.result==='scouted'&&!A.dialog?.reward,'no repeat award and earlier marks remain');
 if(A.menu)press('enter');
 check(licensePending()&&!P.exam.licensed,'finishing the third exam grants eligibility before issue');
 followTo(examReport);press('r');check(P.exam.licensed&&A.dialog.reward.includes('实务凭证'),'port issues only a local practical credential, not a Hunter Association license');press('enter');
 reload();check(P.exam.licensed&&!licensePending()&&P.exam.pair==='passed','license survives reload alongside exam results');
 press('r');check(!A.dialog.reward,'record can be read again without reissuing the license');press('enter');
 const invalid=restore(JSON.stringify({...P,exam:{...P.exam,pair:'second',licensed:true}}));
 check(!invalid.exam.licensed,'a saved license requires all three results');
 return {passed}
}
