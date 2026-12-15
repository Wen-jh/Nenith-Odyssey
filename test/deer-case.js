()=>{
 const {bridge,bell,wreck,cartFront,cover}=deerCaseSites;
 const step=()=>tick(1/60);
 let passed=0;
 function check(pass,text){
   if(!pass)throw Error(text+' '+JSON.stringify({x:P.x,y:P.y,case:P.deerCase,tip:A.message}));
   passed++
 }
 function until(condition,text,max=6000){
   for(let i=0;i<max&&!condition();i++)step();
   check(condition(),text)
 }
 const press=key=>{pressKey(key);A.keys.delete(key.toLowerCase())};
 function walk(point){
   check(travel(point),'path available');
   until(()=>!A.route.length,'route complete');
   check(distance(P,point)<.05,'arrives on foot')
 }
 function reload(){
   P=restore(JSON.stringify(P));A=model()
 }
 function closeTalk(){
   check(A.menu==='talk','dialogue is open');press('Enter')
 }
 function begin(){
   P=fresh();A=model();
   press('r');check(P.deerCase.phase==='search','accept with normal interaction');closeTalk();
   press('t');until(()=>!A.route.length,'guided route');check(distance(P,bridge)<.05,'route stops at west mill bridge');
 }
 function report(ending){
   closeTalk();
   reload();check(P.deerCase.ending===ending&&P.deerCase.phase==='report','pending ending survives reload');
   walk(returnPoint);press('r');check(P.deerCase.phase==='closed'&&P.stage===5&&unlocked(P,1),'normal delivery and unlock');
   closeTalk();reload();
   check(P.deerCase.ending===ending&&P.deerCase.phase==='closed','closed case survives reload');
   press('r');check(!A.dialog.reward&&!A.caseWatch,'rereading does not award or rerun quest');closeTalk()
 }
 function revisit(ending,point){
   // The first branching build persisted a closed case without a revisit field.
   delete P.deerCase.revisited;reload();
   check(P.deerCase.revisited===false,'old closed case enables the right follow-up');
   VW=390;VH=844;switchC(surface(VW,VH));
   press('i');paint();targets.find(t=>t.id==='caseNotes').fn();paint();
   targets.find(t=>t.name==='前往回访').fn();
   until(()=>!A.route.length,'journal route finishes');
   check(distance(P,point)<.05,'journal guides to the correct place');
   if(ending==='rescue'){
     press('r');check(!P.deerCase.revisited&&!A.menu,'frightened deer cannot be observed');
     press('z');until(()=>!A.alarm,'deer settles under concealment',200)
   }
   press('r');check(P.deerCase.revisited&&A.dialog.title===deerRevisits[ending].title,'visit records an ending-specific clue');closeTalk();
   reload();check(P.deerCase.revisited&&P.deerCase.ending===ending,'revisit survives reload');
   if(ending==='rescue')press('z');
   press('r');check(!A.dialog.reward&&P.deerCase.revisited,'revisit can be reread without a reward');closeTalk()
 }
 function verifyFreight(ending){
   // Upgrade a saved visit without the new freight investigation fields.
   delete P.deerCase.freight;reload();
   check(!P.deerCase.freight.clue&&!P.deerCase.freight.filed,'freight begins after the saved revisit');
   walk(freightDesk);press('r');
   check(A.dialog.title==='三张货签'&&!P.deerCase.freight.filed,'choosing signs requires evidence');closeTalk();
   press('i');paint();targets.find(t=>t.id==='caseNotes').fn();paint();
   targets.find(t=>t.name==='前往查验').fn();
   until(()=>!A.route.length,'freight route finishes');
   check(distance(P,freightPlaces[ending])<.05,'different endings lead to different freight evidence');
   if(ending==='rescue'){
     press('r');check(!P.deerCase.freight.clue&&A.message.includes('凝'),'bare eyes cannot read a masked seal');
     press('g');check(A.dialog.title==='青蜡的念痕','scan reveals the wax mark')
   }else{
     press('r');check(A.dialog.title==='过秤副联','physical manifest can be read by interaction')
   }
   closeTalk();reload();check(P.deerCase.freight.clue,'freight evidence survives a reload');
   walk(freightDesk);press('r');check(A.menu==='freight','matching interface opens after seeing evidence');
   press('2');check(A.menu==='freight'&&!P.deerCase.freight.filed&&A.freightHint.includes('一道裂纹'),'wrong sign is explained and leaves progress unchanged');
   press(ending==='witness'?'1':'3');check(P.deerCase.freight.filed&&A.dialog.body===freightLeads[ending].note,'right sign confirms a distinct destination');
   closeTalk();reload();check(P.deerCase.freight.filed,'verification survives a reload');
   press('r');check(A.dialog.title==='货签已核验'&&!A.dialog.reward,'freight report can be reread without an award');closeTalk()
 }
 function collectFreightEvidence(ending){
   delete P.deerCase.freight.confirmed;reload();
   check(P.deerCase.freight.filed&&!P.deerCase.freight.confirmed,'already verified freight picks up at the destination');
   press('i');paint();targets.find(t=>t.id==='caseNotes').fn();paint();
   targets.find(t=>t.name==='前往现场').fn();
   until(()=>!A.route.length,'destination route finishes');
   const destination=freightDestinations[ending];
   check(distance(P,destination.point)<.05,'verified freight leads to a distinct area');
   press('r');
   if(ending==='rescue'){
     check(!A.freightOpen&&!P.deerCase.freight.confirmed,'seal senses an exposed hunter');
     press('z');press('r');check(A.freightOpen>0,'concealment lets the hunter untie the seal');
     press('z');step();check(!A.freightOpen&&!P.deerCase.freight.confirmed,'dropping concealment interrupts the opening');
     press('z');press('r');until(()=>P.deerCase.freight.confirmed,'quiet opening completes',130)
   }
   check(P.deerCase.freight.confirmed&&A.dialog.reward===destination.item,'destination supplies the matching physical evidence');closeTalk();
   reload();check(P.deerCase.freight.confirmed,'evidence collection survives reload');
   press('r');check(A.dialog.title===destination.title&&!A.dialog.reward,'no duplicate collection on return');closeTalk()
 }
 function handInProof(ending){
   delete P.deerCase.harbor;reload();
   check(P.deerCase.harbor==='pending'&&P.deerCase.freight.confirmed,'1.10 physical proof unlocks harbor hand-in');
   press('i');paint();targets.find(t=>t.id==='caseNotes').fn();paint();
   targets.find(t=>t.name==='回港递交').fn();
   until(()=>!A.route.length,'physical proof routes back to the harbor');
   check(distance(P,returnPoint)<.05,'route stops at the harbor guide');
   press('r');check(P.deerCase.harbor==='active'&&A.dialog.title===harborOrders[ending].title,'proof issues the corresponding harbor order');closeTalk();
   reload();check(P.deerCase.harbor==='active','posted order survives reload');
   walk(harborApproach);
   press('r');check(A.dialog.body===harborOrders[ending].notice&&!A.dialog.reward,'posted notice explains the evidence-specific change');closeTalk()
 }
 function investigateMiddlePier(){
   press('i');paint();targets.find(t=>t.id==='caseNotes').fn();paint();
   targets.find(t=>t.name==='前往中栈桥').fn();
   until(()=>!A.route.length,'journal marks the middle pier');
   check(distance(P,middlePier)<.05,'guided route reaches the pier entrance');
   press('r');check(!A.harborTail,'visible hunter cannot start the tail');
   press('z');press('r');check(!!A.harborTail,'concealment starts the moving encounter');
   press('z');step();check(!A.harborTail&&P.deerCase.harbor==='active','loss of concealment aborts without losing the order');
   press('z');press('r');
   reload();check(!A.harborTail&&P.deerCase.harbor==='active','reload clears temporary pursuit and retains license to retry');
   press('z');press('r');
   until(()=>!A.harborTail,'staying at the entrance misses the handoff',560);
   check(P.deerCase.harbor==='active'&&A.message.includes('错过'),'missed handoff can be retried');
   press('r');let stayedOnPier=true;
   for(let i=0;i<600&&A.harborTail;i++){
     if(A.harborTail.y-P.y>8)A.keys.add('s');else A.keys.delete('s');
     stayedOnPier&&=legal(P.x,P.y)&&legal(A.harborTail.x,A.harborTail.y);
     step();
   }
   release();
   check(stayedOnPier,'player and contact stay on the pier throughout the pursuit');
   check(P.deerCase.harbor==='complete'&&A.dialog.title==='中栈桥扣船','following without detection reaches the handoff');closeTalk();
   reload();check(P.deerCase.harbor==='complete'&&!A.harborTail,'successful outcome is permanent across reload');
   walk(lookout);press('z');until(()=>!A.alarm,'white deer settles after the ship seizure',200);
   press('r');check(A.dialog.title==='回到潭边'&&!A.dialog.reward,'white deer is observable after rescue, without another reward');closeTalk()
 }
 function inspectEastPier(){
   press('i');paint();targets.find(t=>t.id==='caseNotes').fn();paint();
   targets.find(t=>t.name==='前往东栈桥').fn();
   until(()=>!A.route.length,'journal marks the east pier');
   check(distance(P,eastPier)<.05,'guidance stops at the first lamp');
   press('g');check(P.deerCase.harbor==='active'&&A.message.includes('没有念线'),'normal lamp does not grant progress');
   walk(outerLamp);press('r');check(P.deerCase.harbor==='active','looking without Gyo does not identify the thread');
   press('g');check(P.deerCase.harbor==='marked','Gyo on the double-flashing lamp exposes the thread');
   check(goal()===null&&mission()[1]==='开启「绝」再拆线','the local task HUD guides the exposed thread');
   reload();check(P.deerCase.harbor==='marked'&&!A.harborCut,'marked thread survives reload');
   press('r');check(!A.harborCut&&A.message.includes('绝'),'exposed aura cannot touch the thread');
   press('z');until(()=>harborLampLit(A.time,true),'wait for the flash',320);
   check(mission()[1]==='等第二次短亮结束','task HUD directs the player away from the short gap');
   press('r');check(!A.harborCut,'a glowing lamp cannot be disarmed');
   until(()=>A.time%lampPeriod>.73&&A.time%lampPeriod<.86,'misleading gap between the two flashes',340);
   press('r');check(A.harborCut>0,'first dark gap allows an attempt');
   until(()=>!A.harborCut,'second flash stops the cut',40);
   check(P.deerCase.harbor==='marked','interrupted attempt keeps the identified clue');
   until(()=>A.time%lampPeriod>1.78&&A.time%lampPeriod<2.1,'stable dark interval',340);
   press('r');press('z');step();check(!A.harborCut&&P.deerCase.harbor==='marked','losing concealment resets the cut');
   press('z');press('r');until(()=>P.deerCase.harbor==='complete','quiet disarm finishes in the stable dark interval',90);
   check(A.dialog.title==='东栈桥验灯','harbor closes the signal investigation');closeTalk();
   reload();press('r');check(P.deerCase.harbor==='complete'&&!A.harborCut&&A.message.includes('熄灭'),'lamp stays disabled on return');
   check(harborLampLit(0,false)&&!harborLampLit(1.2,false)&&harborLampLit(1.2,true),'real and fake lamps have distinct timing')
 }

 begin();
 walk(wreck);press('r');closeTalk();
 check(P.deerCase.notes.includes('wreck'),'wreck leaves recorded clue');
 walk(bridge);
 press('g');reload();
 check(distance(P,bell)<13&&P.deerCase.notes.includes('bell'),'detected thread survives reload');
 check(!P.deerCase.notes.includes('witness'),'witness evidence is optional');
 press('t');check(A.menu==='caseNotes','clues replace exact destination');press('Escape');
 walk(cover);press('r');
 check(!A.caseWatch&&A.message.includes('绝'),'visible listener cannot start');
 press('z');press('r');
 check(A.caseWatch>0,'quiet listener starts');
 press('z');step();
 check(!A.caseWatch&&P.deerCase.phase==='search','dropping concealment interrupts listening');
 press('z');press('r');
 until(()=>P.deerCase.phase==='report','hold position to finish listening',280);
 check(P.deerCase.ending==='witness'&&P.wins.length===0&&A.hitCount===0,'noncombat outcome');
 report('witness');
 revisit('witness',xy(847,645));
 verifyFreight('witness');
 collectFreightEvidence('witness');
 handInProof('witness');
 investigateMiddlePier();

 begin();
 walk(cartFront);press('r');
 check(!A.enemy,'unrevealed cart cannot start confrontation');
 walk(wreck);press('r');closeTalk();
 walk(millWitness);press('r');closeTalk();reload();
 check(knowsDeerCart(P.deerCase.notes)&&!P.deerCase.notes.includes('bell'),'wheel marks and testimony lead to the same cart');
 walk(cartFront);press('r');
 check(A.enemy?.id===bellSpiritId,'intercept using normal interaction');
 press('j');
 until(()=>!A.act,'opening punch ends',80);
 check(A.enemy.hp===A.enemy.maxHp,'hidden apparition cannot be damaged');
 until(()=>!!A.enemy?.lock,'ring warning',180);
 const target=xy(P.x,P.y);
 press('d');press('Shift');
 until(()=>A.enemy?.exposed>0,'dodge through to solid window',180);
 release();
 check(distance(P,target)>5.8&&P.hp===100,'out of the danger radius before impact');
 press('k');
 until(()=>P.deerCase.phase==='unseal','timed charged counter breaks apparition',150);
 check(!A.enemy&&!P.wins.length&&!P.deerCase.ending,'defeat waits for player to open the cage');
 reload();check(P.deerCase.phase==='unseal','defeated guardian stays defeated after reload');
 walk(cartFront);press('r');
 check(P.deerCase.ending==='rescue','release the deer from its cage');
 report('rescue');
 revisit('rescue',lookout);
 verifyFreight('rescue');
 collectFreightEvidence('rescue');
 handInProof('rescue');
 inspectEastPier();

 const old=restore(JSON.stringify({version:1,x:350,y:770,stage:5,coat:1,wins:[5],seals:[6]}));
 check(old.deerCase.phase==='offer'&&old.coat===1&&old.wins[0]===5&&old.seals[0]===6,'completed legacy save can take case and keep progress');
 const ongoing=restore(JSON.stringify({version:1,stage:2}));
 check(ongoing.deerCase===null&&ongoing.stage===2,'legacy quest remains playable in progress');
 return {passed,endings:2}
}
