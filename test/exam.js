()=>{
 let passed=0;
 function check(ok,label){if(!ok)throw Error(label+' '+JSON.stringify(P.exam));passed++}
 function reload(){P=restore(JSON.stringify(P));A=model()}
 function press(key){pressKey(key);A.keys.delete(key.toLowerCase())}
 function finishRoute(position){
   for(let i=0;i<7500&&A.route.length;i++)tick(1/60);
   check(!A.route.length&&distance(P,position)<.09,'route reaches exam location')
 }
 function walk(position){check(travel(position),'valid walking route');finishRoute(position)}
 function closeTalk(){check(A.menu==='talk','opens dialogue');press('Enter')}
 function priorSave(ending){
   P=restore(JSON.stringify({version:1,x:350,y:770,stage:5,coat:1,deerCase:{
     phase:'closed',notes:['bell'],ending,revisited:true,freight:{clue:true,filed:true,confirmed:true},harbor:'complete'
   }}));A=model()
 }
 check(!examUnlocked(),'new game stays on the original case');
 for(const ending of ['witness','rescue']){
   priorSave(ending);check(examUnlocked()&&P.exam.phase==='offer'&&P.coat===1,'closed 1.11 save unlocks exam without replacing equipment');
   press('r');check(P.exam.phase==='search','port accepts enrollment');closeTalk();
   press('t');finishRoute(examTrail);press('r');closeTalk();
   reload();check(P.exam.read,'road sign survives reload');
   press('t');finishRoute(examStone);
   press('r');check(P.exam.phase==='search'&&!P.exam.seal,'search without Gyo cannot award a seal');
   press('g');check(P.exam.seen,'Gyo verifies the stone');
   reload();press('r');check(P.exam.phase==='earned'&&P.exam.seal==='trace','collect one persistent trace seal');closeTalk();
   press('t');finishRoute(returnPoint);press('r');check(P.exam.phase==='passed','validate at the harbor');closeTalk();
   reload();check(P.exam.phase==='passed'&&P.exam.seal==='trace'&&P.deerCase.ending===ending,'old ending and completed exam remain');
   press('r');check(!A.dialog.reward,'no duplicate exam award');closeTalk();
 }
 priorSave('rescue');press('r');closeTalk();
 VW=390;VH=844;switchC(surface(VW,VH));press('i');paint();targets.find(t=>t.id==='examNotes').fn();paint();
 targets.find(t=>t.id==='examOath').fn();finishRoute(oathStart);
 check(P.exam.route==='oath','journal selects the shorter route');
 press('r');check(!A.examOath,'ordinary aura cannot begin the oath');
 press('z');press('r');check(A.examOath&&!A.examOath.checked,'Z begins the oath at the start post');
 walk(oathSeal);press('r');check(!P.exam.seal&&A.examOath&&!A.examOath.checked,'cannot collect by skipping the checkpoint');
 press('g');check(!A.examOath&&P.exam.phase==='search','using Gyo breaks the active oath');
 walk(oathStart);press('z');press('r');press('t');finishRoute(oathCheck);press('r');
 check(A.examOath.checked,'middle station verifies the continuing oath');
 reload();check(!A.examOath&&P.exam.route==='oath','reload keeps the route but clears the ongoing oath');
 press('t');finishRoute(oathStart);press('z');press('r');
 press('t');finishRoute(oathCheck);press('r');press('t');finishRoute(oathSeal);press('r');
 check(P.exam.phase==='earned'&&P.exam.seal==='oath'&&!P.exam.seen,'oath alone satisfies the exam');closeTalk();
 reload();check(P.exam.seal==='oath','oath seal survives reload before hand-in');
 press('t');finishRoute(returnPoint);press('r');
 check(P.exam.phase==='passed'&&A.dialog.body.includes('守约'),'exam record reflects the completed route');closeTalk();
 reload();check(P.exam.phase==='passed'&&P.exam.seal==='oath','passed record retains oath after reload');
 check(!P.exam.reported,'old passed records can still report');
 press('i');paint();targets.find(t=>t.id==='examNotes').fn();paint();
 targets.find(t=>t.id==='examRoute').fn();finishRoute(examReport);
 press('r');check(P.exam.reported,'reporting at the board updates the roster');closeTalk();
 reload();check(P.exam.reported&&P.exam.seal==='oath','report and preliminary route survive reload');
 press('r');check(!A.dialog.reward,'reading the board again does not award anything');closeTalk();
 const reportedSave=JSON.stringify(P);
 walk(examFinish);press('r');check(!P.exam.delivery&&!A.menu,'cannot submit before collecting a seal');
 press('t');finishRoute(examDispatch);press('r');check(A.menu==='examDispatch','opens route choice at dispatch');
 VW=844;VH=390;switchC(surface(VW,VH));paint();
 check(targets.some(t=>t.id==='examDirect')&&targets.some(t=>t.id==='examRelay'),'both options visible in landscape');
 press('1');check(A.examRush===examRushLimit&&!P.exam.delivery,'direct seal starts the timer');
 press('t');check(!A.route.length,'timed leg gives directions without choosing a route');
 press('Escape');tick(1/60);check(A.examRush===examRushLimit,'pausing freezes the seal timer');press('Escape');
 for(let i=0;i<365;i++)tick(1/60);
 check(A.examRush===0&&!P.exam.delivery&&A.message.includes('失效'),'expired seal permits a retry');
 press('r');press('1');reload();check(!A.examRush&&!P.exam.delivery,'reload never refreshes the timed seal');
 press('r');press('1');
 A.keys.add('d');A.keys.add('s');
 for(let i=0;i<47;i++)tick(1/60);
 A.keys.delete('s');
 for(let i=0;i<160&&distance(P,examFinish)>=4.5;i++)tick(1/60);
 A.keys.clear();check(distance(P,examFinish)<4.5&&A.examRush>0,'direct route fits the timer with normal keyboard movement');
 press('r');check(P.exam.delivery==='direct'&&A.dialog.reward,'records direct delivery once');closeTalk();
 reload();check(P.exam.delivery==='direct'&&!examCourseActive(),'direct result persists and leaves the active course');
 press('r');check(!A.dialog?.reward,'completed route cannot claim a second result');if(A.menu)closeTalk();
 P=restore(reportedSave);A=model();press('t');finishRoute(examDispatch);press('r');
 VW=390;VH=844;switchC(surface(VW,VH));paint();targets.find(t=>t.id==='examRelay').fn();
 check(P.exam.delivery==='relay'&&A.examRush===0,'relay starts via the touch control without a timer');
 reload();check(P.exam.delivery==='relay','long route survives refresh before attestation');
 walk(examFinish);press('r');check(P.exam.delivery==='relay','unattested relay cannot finish');
 press('t');finishRoute(examRelay);press('r');check(P.exam.delivery==='countersealed','relay attendant verifies the seal');closeTalk();
 reload();check(P.exam.delivery==='countersealed','verified seal survives refresh');
 press('t');finishRoute(examFinish);press('r');check(P.exam.delivery==='witnessed','attested seal completes the exam');closeTalk();
 reload();check(P.exam.delivery==='witnessed'&&P.exam.seal==='oath','both stages retain their route');
 check(echoUnlocked()&&!P.exam.echo.read,'completed 1.13 roster opens the next exam');
 press('i');paint();targets.find(t=>t.id==='examNotes').fn();paint();
 targets.find(t=>t.id==='examRoute').fn();finishRoute(echoPlaque);
 press('r');check(P.exam.echo.read&&A.menu==='talk','read the survey plaque in the field');closeTalk();
 const beforeRubbing=JSON.stringify(P);
 press('g');check(P.exam.echo.clue,'Gyo reveals the local exam sequence');
 reload();check(P.exam.echo.read&&P.exam.echo.clue,'survey and rubbing survive reload');

 function frames(n){for(let i=0;i<n;i++)tick(1/60)}
 function moveEast(n){A.keys.add('d');frames(n);A.keys.delete('d')}
 function enterEcho(){
   walk(echoCenter);press('r');check(A.echoTrial?.index===0,'starts at the stone center')
 }
 enterEcho();
 const first=echoZone();
 check(!dangerAt(first,xy(echoCenter.x+first.inner-.01,echoCenter.y))&&dangerAt(first,xy(echoCenter.x+first.inner+.01,echoCenter.y)),
   'points on opposite sides of the inner boundary resolve differently');
 press('Escape');frames(15);check(A.echoTrial.remaining===first.duration,'pausing freezes the wave');press('Escape');
 moveEast(21);frames(145);
 check(!A.echoTrial&&!P.exam.echo.result&&A.message.includes('红区'),'standing in the ring fails without recording a grade');
 check(P.hp===100&&P.exam.echo.clue,'mistakes preserve health and field notes');
 enterEcho();moveEast(37);
 check(!A.echoTrial&&A.message.includes('金线'),'running outside the gold boundary fails');
 enterEcho();reload();check(!A.echoTrial&&P.exam.echo.clue,'reload drops the attempt and keeps the rubbing');
 function completeEcho(result){
   enterEcho();
   for(let i=0;i<170&&A.echoTrial?.index===0;i++)frames(1);
   check(echoZone()?.shape==='lane'&&dangerAt(echoZone(),P),'first safe position is exposed to the second wave');
   check(A.fx.some(f=>f.kind==='echoImpact'),'the prior wave is still flashing as the next one is queued');
   paint();
   moveEast(15);
   check(A.echoTrial&&!dangerAt(echoZone(),P),'moving perpendicular to the lane is safe');
   for(let i=0;i<150&&A.echoTrial?.index===1;i++)frames(1);
   check(echoZone()?.shape==='disc'&&dangerAt(echoZone(),P),'lane refuge is inside the third red area');
   moveEast(12);
   check(A.echoTrial&&!dangerAt(echoZone(),P)&&distance(P,echoCenter)<echoRadius,'outer strip avoids the disc without leaving the exam');
   for(let i=0;i<150&&A.echoTrial;i++)frames(1);
   check(P.exam.echo.result===result&&A.dialog?.reward,'completing all three waves records the chosen approach');closeTalk();
   reload();check(!echoActive()&&P.exam.echo.result===result&&P.exam.delivery==='witnessed'&&P.exam.seal==='oath','reload preserves all three results');
   walk(echoPlaque);press('r');check(!A.dialog?.reward,'reviewing the completed exam does not award again');closeTalk()
 }
 completeEcho('scouted');
 P=restore(beforeRubbing);A=model();completeEcho('observed');
 return {passed}
}
