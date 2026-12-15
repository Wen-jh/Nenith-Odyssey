()=>{
 let passed=0;
 function check(ok,label){if(!ok)throw Error(label+' '+JSON.stringify(P.licenseCase));passed++}
 function press(key){pressKey(key);A.keys.delete(key.toLowerCase())}
 function reload(){P=restore(JSON.stringify(P));A=model()}
 function finishWalk(point){
   for(let i=0;i<7500&&A.route.length;i++)tick(1/60);
   check(!A.route.length&&distance(P,point)<.09,'reaches commission location')
 }
 function followTo(point){press('t');finishWalk(point)}
 function closeTalk(){check(A.menu==='talk','opens dialogue');press('enter')}
 const old={version:1,x:351,y:740,stage:5,coat:1,deerCase:{
   phase:'closed',notes:['bell'],ending:'rescue',revisited:true,freight:{clue:true,filed:true,confirmed:true},harbor:'complete'
 },exam:{phase:'passed',read:true,seen:true,seal:'trace',route:'trace',reported:true,delivery:'direct',
   echo:{read:true,clue:true,result:'scouted'},pair:'passed',licensed:true}};
 check(!P.licenseCase&&!forestCaseActive(),'license is required');
 for(const result of ['repaired','sealed']){
   P=restore(JSON.stringify(old));A=model();
   check(P.licenseCase.phase==='offer'&&!forestCaseActive(),'older license records get an optional commission');
   VW=844;VH=390;switchC(surface(VW,VH));press('i');paint();
   targets.find(t=>t.id==='licenseCaseNotes').fn();paint();targets.find(t=>t.id==='forestRoute').fn();
   finishWalk(licenseBoard);press('r');check(forestCaseActive(),'accept from association board');closeTalk();
   followTo(forestSign);press('g');check(!P.licenseCase.trace,'cannot read cut marks before looking at the sign');
   press('r');check(P.licenseCase.read&&A.menu==='forestChoice','investigate sign gives the disposition choices');
   paint();check(targets.some(t=>t.id==='forestRepair')&&targets.some(t=>t.id==='forestSeal'),'both choices fit landscape');
   if(result==='sealed'){
     press('2');check(!P.licenseCase.result&&!A.menu,'sealing requires physical evidence');
     reload();press('g');check(P.licenseCase.trace,'Gyo gives the location of the offcut');
     followTo(signOffcut);press('r');check(P.licenseCase.evidence,'retrieve the offcut');closeTalk();reload();
     followTo(forestSign);press('r');press('2');
   }else{
     press('1');check(!P.licenseCase.evidence,'repair does not require tracing');
   }
   check(P.licenseCase.result===result&&P.licenseCase.phase==='report','outcome fixed in the field');closeTalk();
   reload();paint();check(P.licenseCase.result===result,'sign disposition persists before reporting');
   check(travel(forestRanger[result]),'ranger has an accessible location for each outcome');finishWalk(forestRanger[result]);
   press('r');check(A.dialog.title.startsWith('巡林员'),'the ranger responds from the selected route');closeTalk();
   followTo(licenseBoard);press('r');check(P.licenseCase.phase==='closed'&&A.dialog.reward,'report grants the association receipt');
   closeTalk();reload();check(P.licenseCase.result===result&&!forestCaseActive()&&P.exam.licensed,'closed record and license persist');
   press('r');check(!A.dialog.reward,'receipt is not awarded again');closeTalk()
 }
 const invalid=restore(JSON.stringify({...P,licenseCase:{phase:'closed',read:true,result:'sealed'}}));
 check(invalid.licenseCase.phase==='offer','sealed resolution must have evidence');
 return {passed,dispositions:2}
}
