()=>{
 let passed=0;
 function check(ok,label){if(!ok)throw Error(label+' '+JSON.stringify(northRoadCase()));passed++}
 function press(key){pressKey(key);A.keys.delete(key.toLowerCase())}
 function load(save){P=restore(JSON.stringify(save));A=model()}
 function reload(){load(P)}
 function arrive(point){
   for(let i=0;i<7500&&A.route.length;i++)tick(1/60);
   check(!A.route.length&&distance(P,point)<.09,'destination is reached by walking')
 }
 function walk(point){check(travel(point),'destination is reachable');arrive(point)}
 function openJournal(){
   press('i');paint();targets.find(t=>t.id==='licenseCaseNotes').fn();paint()
 }
 function tap(id){
   const button=targets.find(t=>t.id===id);
   check(button&&button.x>=0&&button.x+button.w<=VW&&button.y+button.h<=VH,'button fits '+id);
   button.fn()
 }
 const {board,trail,patient,beacon}=fogRescueSites;
 const old={
   version:1,x:board.x,y:board.y,stage:5,
   deerCase:{phase:'closed',notes:['bell'],ending:'rescue',revisited:true,freight:{clue:true,filed:true,confirmed:true},harbor:'complete'},
   exam:{phase:'passed',read:true,seen:true,seal:'trace',route:'trace',reported:true,delivery:'direct',
     echo:{read:true,clue:true,result:'scouted'},pair:'passed',licensed:true},
   licenseCase:{phase:'closed',read:true,trace:false,evidence:false,result:'repaired',revisit:'filed',
     audit:{ledger:true,support:true},northRoad:{survey:true,steps:true,road:true,filed:true,route:'cart',checkpoint:true,arrived:true,delivered:true}}
 };
 const oldRoad=old.licenseCase.northRoad;
 load({...old,licenseCase:{...old.licenseCase,northRoad:{...oldRoad,route:'foot',fogRescue:{phase:'reported'}}}});
 check(!fogRescueCase()&&!fogRescueAction(),'an unstocked aid station cannot dispatch a rescue');
 load(old);
 check(northAidOpen()&&!fogRescueActive()&&fogRescueAction()==='fogOffer','old stocked aid station offers an optional case');
 for(const point of Object.values(fogRescueSites))check(legal(point.x,point.y),'each exact interaction point is on land');
 VW=390;VH=844;switchC(surface(VW,VH));
 openJournal();check(!fogRescueActive(),'opening the journal does not accept the offer');
 tap('fogRescueRoute');check(fogRescueCase().phase==='search','interacting with the board accepts the case');press('enter');
 press('t');arrive(trail);paint();press('r');
 check(fogRescueCase().phase==='search','ordinary inspection does not reveal hidden evidence');
 press('enter');press('g');paint();check(fogRescueCase().phase==='trace','Gyo reveals the trail and draws its direction');
 reload();press('t');arrive(patient);press('r');
 check(fogRescueCase().phase==='treated'&&A.dialog.body.includes('短亮、长亮、短亮'),'treating the patient records the signal instructions');
 press('enter');reload();
 const treated=JSON.stringify(P);
 openJournal();check(fogRescueNote().includes('短亮、长亮、短亮'),'instructions can be recalled after refreshing');
 tap('fogRescueRoute');arrive(beacon);press('r');paint();
 check(A.menu==='fogSignal','the beacon exposes an explicit signal choice');
 tap('fogSignal0');
 check(A.menu==='talk'&&fogRescueCase().phase==='treated','a wrong signal does not dispatch a crew');
 press('enter');press('r');press('3');
 check(A.menu==='talk'&&fogRescueActive()&&fogRescueCase().phase==='treated','the other wrong signal is also rejected');
 press('enter');reload();walk(board);press('r');
 check(!A.dialog.reward&&fogRescueCase().phase==='treated','the board cannot issue a receipt before signaling');
 press('enter');walk(beacon);press('r');
 VW=844;VH=390;switchC(surface(VW,VH));paint();
 tap('fogSignal1');check(fogRescueCase().phase==='sent','touch selects the correct pattern');
 press('enter');reload();press('t');arrive(board);press('r');
 check(fogRescueActive()&&fogRescueAction()==='fogCrewStatus'&&!A.dialog,'the clinic cannot issue a receipt before the stretcher arrives');
 function waitForCrew(phase){
   for(let i=0;i<1800&&fogRescueCase().phase!==phase;i++){
     tick(1/60);
     if(A.fogCrew&&!legal(A.fogCrew.x,A.fogCrew.y))throw Error('The stretcher left the walkable route')
   }
   check(fogRescueCase().phase===phase,'the stretcher finishes the leg by walking')
 }
 waitForCrew('carrying');check(!A.fogCrew,'pickup sets a new checkpoint');
 reload();check(fogRescueCase().phase==='carrying'&&fogCrewOrigin(fogRescueCase())===patient,'a reload starts the return from the patient');
 tick(1/60);paint();
 const crewBeforeQuery={x:A.fogCrew.x,y:A.fogCrew.y};
 press('r');tick(1/60);
 check(distance(A.fogCrew,crewBeforeQuery)>0&&!A.menu,'inquiring at the clinic does not pause the stretcher');
 waitForCrew('received');reload();
 check(fogRescueCase().phase==='received'&&fogRescueAction()==='fogReport','arrival survives refresh and unlocks handoff');
 press('r');
 check(A.dialog.reward==='医棚回执 · 雾线求援'&&!fogRescueActive(),'the report issues exactly one receipt');
 press('enter');reload();press('r');
 check(!A.dialog.reward&&fogRescueCase().phase==='reported','receipt and settled status survive reload without duplication');
 press('enter');walk(northRoadSites.aid);press('r');
 check(A.dialog.title==='医棚 · 休整','the rescue does not remove the aid station rest action');

 load(JSON.parse(treated));press('r');
 check(A.dialog.title==='林工 · 岚'&&fogRescueCase().phase==='treated','the south slope requires a checked anchor');
 press('enter');openJournal();
 tap('fogRopeRoute');arrive(fogRescueSites.rope);press('r');
 check(!fogRescueCase().anchors,'ordinary inspection cannot certify the rope');
 press('enter');press('g');paint();
 check(fogRescueCase().anchors,'Gyo certifies both rope anchors');
 reload();openJournal();tap('fogRopeRoute');arrive(patient);press('r');press('enter');
 check(fogRescueCase().phase==='escort'&&!fogRescueCase().checkpoint,'checked anchors enable an independent walking route');
 walk(beacon);paint();press('r');
 check(A.menu!=='fogSignal'&&fogRescueCase().phase==='escort','a moving patient cannot be dispatched by beacon');
 const waiting={...A.fogEscort};
 for(let i=0;i<60;i++)tick(1/60);
 check(distance(P,waiting)>8&&distance(A.fogEscort,waiting)<.001&&!A.fogEscort.walking,'the patient pauses when the player strays');
 function escortTo(done){
   for(let i=0;i<24&&!done();i++){
     const walker=A.fogEscort||fogEscortOrigin(fogRescueCase());
     walk(xy(walker.x,walker.y));
     for(let j=0;j<55&&!done();j++){
       tick(1/60);
       if(A.fogEscort&&!legal(A.fogEscort.x,A.fogEscort.y))throw Error('The patient stepped off the walkable route')
     }
   }
   check(done(),'the patient physically reaches the end of this leg')
 }
 escortTo(()=>fogRescueCase().checkpoint);reload();
 check(fogRescueCase().checkpoint&&!A.fogEscort&&fogRescueDestination().point===fogRescueSites.shelter,'the route resumes from the windbreak on reload');
 escortTo(()=>fogRescueCase().phase==='returned');reload();
 walk(board);press('r');
 check(A.dialog.reward==='医棚回执 · 雾线求援'&&fogRescueCase().method==='rope','walking reaches the doctor and records the route');
 press('enter');reload();press('r');
 check(!A.dialog.reward&&A.dialog.body.includes('安全绳')&&fogRescueCase().method==='rope','the alternate field outcome is preserved');
 load({...old,licenseCase:{...old.licenseCase,northRoad:{...oldRoad,fogRescue:{phase:'reported'}}}});
 check(fogRescueCase().method==='signal','existing signal receipts keep their outcome');
 load({...old,licenseCase:{...old.licenseCase,northRoad:{...oldRoad,fogRescue:{phase:'sent',anchors:true}}}});
 check(fogRescueAction()==='fogCrewStatus'&&fogRescueCase().anchors,'an old pending dispatch resumes even if the anchors were checked');
 waitForCrew('carrying');waitForCrew('received');press('r');
 check(fogRescueCase().method==='signal','an old dispatch with checked anchors still records a stretcher return');
 for(const method of ['signal','rope']){
   load({...old,licenseCase:{...old.licenseCase,northRoad:{...oldRoad,fogRescue:{phase:'reported',anchors:true,method}}}});
   openJournal();tap('fogRelayRoute');arrive(beacon);press('r');
   check(fogRescueCase().relay===null&&A.dialog.body.includes('遮片'),'looking at the beacon gives a hint without revealing the fault');
   press('enter');press('g');paint();reload();
   check(fogRescueCase().relay==='scouted'&&fogRescueCase().method===method,'Gyo diagnosis survives a reload');
   press('r');check(fogRescueCase().relay==='aligned','interacting turns the shutter after diagnosis');
   press('enter');walk(board);press('r');
   check(!A.dialog.reward&&fogRescueCase().relay==='aligned','the clinic cannot file before line-of-sight verification');
   press('enter');press('t');arrive(trail);paint();press('r');
   check(A.menu==='fogRelayRead'&&fogRescueCase().relay==='aligned','reading is an observation rather than an automatic pass');
   press('2');paint();
   check(!targets.some(t=>t.id==='fogRelayRead1')&&fogRescueCase().relay==='aligned','answers are unavailable during playback');
   tick(.55);paint();
   check(fogRelayLit(A.fogReadTime-fogRelayLead),'the first pulse lights the reader');
   if(method==='signal'){
     press('escape');reload();press('r');
     check(A.fogReadTime===0&&fogRescueCase().relay==='aligned','closing or refreshing mid-reading leaves the beacon aligned');
   }
   for(let i=0;i<185;i++)tick(1/60);paint();tap('fogRelayRead0');
   check(A.fogReadTime===0&&A.fogReadHint.includes('对不上')&&fogRescueCase().relay==='aligned','a wrong answer replays without granting credit');
   for(let i=0;i<185;i++)tick(1/60);paint();tap('fogRelayReplay');
   check(A.fogReadTime===0,'players can replay the signal voluntarily');
   for(let i=0;i<185;i++)tick(1/60);paint();tap('fogRelayRead1');
   check(fogRescueCase().relay==='verified'&&A.dialog.body.includes('三次亮灭'),'the signal is checked from the trail');
   press('enter');reload();press('t');arrive(board);press('r');
   check(fogRescueCase().relay==='filed'&&A.dialog.reward==='医棚回执 · 灯号复检','the confirmed relay can be filed at the clinic');
   press('enter');reload();press('r');
   check(fogRescueCase().relay==='filed'&&!fogRescueActive()&&!A.dialog.reward&&A.dialog.body.includes(fogRescueReceipt(fogRescueCase())),'reload preserves the original outcome and files the relay only once');
 }
 check(restoreFogRescue({phase:'treated',relay:'verified'}).relay===null,'an unfinished rescue cannot restore a relay inspection');
 const {shiftDesk,rope}=fogRescueSites;
 const shiftSave={...old,licenseCase:{...old.licenseCase,northRoad:{
   ...oldRoad,fogRescue:{phase:'reported',anchors:true,method:'rope',relay:'filed'}
 }}};
 for(const route of ['divert','repair']){
   load(shiftSave);openJournal();tap('fogShiftRoute');arrive(shiftDesk);
   press('r');check(fogRescueActive()&&fogRescueCase().shift?.started,'an old filed relay can start a shift');
   press('enter');press('r');
   check(A.menu!=='fogShiftPlan','the desk needs both field checks before offering an option');
   press('enter');
   if(route==='repair'){
     walk(rope);press('r');check(!fogRescueCase().shift.rope,'looking at the wet rope cannot locate the loose anchor');
     press('enter');press('g');reload();
     check(fogRescueCase().shift.rope&&!fogRescueCase().shift.trail,'Gyo evidence survives reload independently');
   }
   press('t');arrive(trail);press('r');press('enter');reload();
   check(fogRescueCase().shift.trail,'road inspection is saved');
   if(route==='divert'){
     press('t');arrive(rope);press('g');reload();
     check(fogRescueCase().shift.rope,'the rope can be checked after the main road');
   }
   press('t');arrive(shiftDesk);press('r');paint();
   check(A.menu==='fogShiftPlan','two checks unlock the plan');
   tap(route==='divert'?'fogShiftDivert':'fogShiftRepair');
   press('enter');reload();press('r');
   check(fogRescueCase().shift.route===route&&!fogRescueCase().shift.applied&&!A.dialog.reward,'the selected tool is saved but does not count as applying it');
   press('enter');press('t');arrive(route==='divert'?trail:rope);press('r');
   check(fogRescueCase().shift.applied&&!fogRescueCase().shift.filed,'the route is treated only at the selected site');
   press('enter');reload();press('t');arrive(shiftDesk);press('r');
   check(A.dialog.reward==='医棚回执 · 雾班交接','the completed disposition can be handed off');
   press('enter');reload();press('r');
   check(!A.dialog.reward&&!fogRescueActive()&&fogRescueCase().shift.route===route,'the disposition persists and is awarded once');
   press('enter');walk(board);press('r');
   check(A.dialog.body.includes('安全绳勘验记录')&&A.dialog.body.includes('信标复检已登记'),'the older rescue receipt is still available');
   press('enter');openJournal();tap('fogShiftRoute');arrive(patient);press('r');press('enter');
   check(fogRescueCase().shift.patrol==='walking'&&fogRescueActive(),'the completed route unlocks an optional live patrol');
   tick(1/60);const walker=A.fogPatrol;
   const vanishing=route==='divert'?rope:beacon;
   walk(vanishing);
   const waitAt={x:walker.x,y:walker.y};
   for(let i=0;i<60;i++)tick(1/60);
   check(distance(walker,waitAt)<.001&&!walker.walking,'the patrol waits if left behind');
   function walkPatrol(until){
     for(let i=0;i<42&&fogRescueCase().shift.patrol!==until;i++){
       const origin=A.fogPatrol||fogPatrolOrigin(fogRescueCase().shift);
       if(distance(P,origin)>.09)walk(xy(origin.x,origin.y));
       for(let j=0;j<45&&fogRescueCase().shift.patrol!==until;j++){
         tick(1/60);
         if(A.fogPatrol&&!legal(A.fogPatrol.x,A.fogPatrol.y))throw Error('The patrol left the walkable route')
       }
     }
     check(fogRescueCase().shift.patrol===until,'the walker physically reaches '+until)
   }
   walkPatrol('waiting');reload();walk(route==='divert'?trail:rope);
   check(fogRescueAction()==='fogPatrolConfirm','each route has its own saved checkpoint');
   if(route==='repair'){
     press('r');
     check(!A.menu&&fogRescueCase().shift.patrol==='waiting','the repaired slope needs Zetsu during rope testing');
     press('z');check(A.quiet,'the player can use Zetsu at the rope');
   }
   press('r');check(fogRescueCase().shift.patrol==='returning','the checkpoint is explicitly confirmed');
   press('enter');reload();walkPatrol('arrived');reload();walk(shiftDesk);paint();
   press('r');check(A.dialog.reward==='医棚回执 · 试走登记','the patrol can be filed only after physical arrival');
   press('enter');reload();press('r');
   check(!A.dialog.reward&&fogRescueCase().shift.patrol==='filed'&&!fogRescueActive(),'the patrol result persists without another receipt');
 }
 check(restoreFogRescue({phase:'reported',relay:'verified',shift:{started:true}}).shift===null,'an unfiled relay cannot unlock the shift');
 check(!restoreFogShift({started:true,trail:true,route:'repair',applied:true,filed:true}).filed,'incomplete evidence cannot restore a filed disposition');
 return {passed}
}
