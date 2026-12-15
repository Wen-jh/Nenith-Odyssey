()=>{
 let passed=0;
 function check(ok,label){if(!ok)throw Error(label+' '+JSON.stringify(P.licenseCase));passed++}
 function press(key){pressKey(key);A.keys.delete(key.toLowerCase())}
 function reload(){P=restore(JSON.stringify(P));A=model()}
 function frames(n){for(let i=0;i<n;i++)tick(1/60)}
 function finishWalk(point){
   for(let i=0;i<7500&&A.route.length;i++)tick(1/60);
   check(!A.route.length&&distance(P,point)<.09,'reaches the route destination')
 }
 function walk(point){check(travel(point),'valid walk');finishWalk(point)}
 function closeTalk(){check(A.menu==='talk','opens a dialogue');press('enter')}
 const old={version:1,x:344,y:751,stage:5,deerCase:{
   phase:'closed',notes:['bell'],ending:'rescue',revisited:true,freight:{clue:true,filed:true,confirmed:true},harbor:'complete'
 },exam:{phase:'passed',read:true,seen:true,seal:'trace',route:'trace',reported:true,delivery:'direct',
   echo:{read:true,clue:true,result:'scouted'},pair:'passed',licensed:true},
 licenseCase:{phase:'closed',read:true,trace:false,evidence:false,result:'repaired'}};
 P=restore(JSON.stringify(old));A=model();
 check(forestCanTrack()&&!forestCaseActive()&&P.licenseCase.revisit==='offer','old repaired save gets an optional revisit');
 VW=390;VH=844;switchC(surface(VW,VH));press('i');paint();targets.find(t=>t.id==='licenseCaseNotes').fn();
 paint();targets.find(t=>t.id==='forestRoute').fn();finishWalk(forestRanger.repaired);
 press('r');check(P.licenseCase.revisit==='watching'&&forestCaseActive(),'ranger starts the first survey leg');closeTalk();
 walk(xy(711,515));frames(30);
 const paused=xy(A.forestGuide.x,A.forestGuide.y);frames(90);
 check(distance(P,paused)>14&&distance(paused,A.forestGuide)<.001&&!A.forestGuide.walking,'ranger waits when player moves too far away');
 function escortTo(leg){
   for(let i=0;i<8&&!A.forestGuide?.arrived;i++){
     const guide=A.forestGuide||forestEscortOrigin(leg);
     walk(xy(guide.x,guide.y));frames(58);
     check(legal(A.forestGuide.x,A.forestGuide.y),'navigating ranger remains on walkable ground')
   }
   check(A.forestGuide?.arrived&&distance(A.forestGuide,forestStops[leg])<.09,'ranger physically reaches the selected stop');
   walk(forestStops[leg]);paint();press('r')
 }
 escortTo(0);check(P.licenseCase.revisit==='checked','first check is filed at the marker');closeTalk();reload();
 check(P.licenseCase.revisit==='checked'&&!A.forestGuide,'refresh restarts from the first checked marker');
 escortTo(1);check(P.licenseCase.revisit==='lead'&&A.dialog.reward==='巡林日志','second check earns the field log');closeTalk();
 reload();check(P.licenseCase.revisit==='lead'&&!forestCaseActive()&&P.licenseCase.result==='repaired','saved follow-up retains original disposition');
 const repairedLead=JSON.stringify(P);
 press('r');check(!A.dialog?.reward,'the log cannot be issued twice');
 const sealed={...old,licenseCase:{phase:'closed',read:true,trace:true,evidence:true,result:'sealed'}};
 P=restore(JSON.stringify(sealed));A=model();
 check(forestCanTrack()&&!forestCaseActive()&&P.licenseCase.revisit==='offer','legacy sealed save offers workshop verification');
 press('i');paint();targets.find(t=>t.id==='licenseCaseNotes').fn();paint();
 targets.find(t=>t.id==='forestRoute').fn();finishWalk(forestWorkshop);
 press('r');check(A.menu==='forestWorkshop'&&P.licenseCase.revisit==='workshop','workshop opens the rubbing puzzle');
 press('2');check(A.forestHint&&P.licenseCase.revisit==='workshop','matching sample in the wrong orientation is rejected');
 press('arrowleft');check(A.forestTurn===3,'left rotation wraps');
 reload();press('r');check(A.forestTurn===0&&A.menu==='forestWorkshop','refresh keeps access to the workshop and resets the manipulation');
 const solutions=[];
 for(let i=0;i<forestTools.length;i++)for(let turn=0;turn<4;turn++){
   if(forestRubbingMatches(forestTools[i].slots,turn))solutions.push([i,turn])
 }
 check(JSON.stringify(solutions)==='[[1,1]]','only one of the twelve orientations and sample choices matches');
 VW=844;VH=390;switchC(surface(VW,VH));paint();
 targets.find(t=>t.id==='rubbingRight').fn();paint();targets.find(t=>t.id==='workshopTool0').fn();
 check(A.forestHint&&P.licenseCase.revisit==='workshop','wrong tool is rejected even at the right orientation');
 paint();targets.find(t=>t.id==='workshopTool1').fn();
 check(P.licenseCase.revisit==='lead'&&A.dialog.reward==='作坊勘验联','matching all grooves yields the workshop record');closeTalk();
 reload();check(!forestCaseActive()&&P.licenseCase.revisit==='lead'&&P.licenseCase.result==='sealed','verification preserves sealing evidence after reload');
 const sealedLead=JSON.stringify(P);
 press('r');check(!A.dialog?.reward,'verification cannot award the record twice');
 for(const [snapshot,result,first] of [[repairedLead,'repaired','support'],[sealedLead,'sealed','ledger']]){
   P=restore(snapshot);A=model();
   check(forestCanTrack()&&forestAuditVisible(),'both leads open the same field inspection');
   walk(licenseBoard);press('r');check(!A.dialog.reward,'no archive reward before physical inspection');closeTalk();
   walk(forestAuditSites[first]);press('r');closeTalk();
   check(P.licenseCase.revisit==='audit'&&P.licenseCase.audit[first]&&!forestAuditReady(),'a single observation cannot complete the inspection');
   reload();check(P.licenseCase.audit[first],'partial field evidence survives refresh');
   const other=first==='ledger'?'support':'ledger';
   press('t');finishWalk(forestAuditSites[other]);press('r');closeTalk();
   check(forestAuditReady(),'observations work in either order');
   reload();press('t');finishWalk(licenseBoard);press('r');check(A.dialog.reward==='协会回执 · 便道复查','both observations can be filed');closeTalk();
   reload();check(P.licenseCase.revisit==='filed'&&P.licenseCase.result===result&&!forestCanTrack(),'archive persists with original disposition');
   press('r');check(!A.dialog.reward,'archive receipt cannot be issued twice');closeTalk();
   walk(forestAuditSites.support);paint();press('r');
   check(A.dialog.body.includes('暂停使用')&&!A.dialog.reward,'posted notice is visible and readable after returning');closeTalk();
 }
 return {passed}
}
