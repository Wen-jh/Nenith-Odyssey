()=>{
 let passed=0;
 function check(ok,label){if(!ok)throw Error(label+' '+JSON.stringify(P.licenseCase));passed++}
 function press(key){pressKey(key);A.keys.delete(key.toLowerCase())}
 function reload(){P=restore(JSON.stringify(P));A=model()}
 function walk(point){
   check(travel(point),'route can be planned');
   for(let i=0;i<7500&&A.route.length;i++)tick(1/60);
   check(!A.route.length&&distance(P,point)<.09,'route reaches the exact interaction point')
 }
 const save={version:1,x:344,y:751,stage:5,deerCase:{
   phase:'closed',notes:['bell'],ending:'rescue',revisited:true,freight:{clue:true,filed:true,confirmed:true},harbor:'complete'
 },exam:{phase:'passed',read:true,seen:true,seal:'trace',route:'trace',reported:true,delivery:'direct',
   echo:{read:true,clue:true,result:'scouted'},pair:'passed',licensed:true}};
 for(const result of ['repaired','sealed']){
   const sealed=result==='sealed';
   const licenseCase={phase:'closed',read:true,trace:sealed,evidence:sealed,result,revisit:'filed',audit:{ledger:true,support:true}};
   P=restore(JSON.stringify({...save,licenseCase}));A=model();
   check(!northRoadActive()&&!northRoadCase().survey,'old archived save offers an optional survey');
   VW=sealed?844:390;VH=sealed?390:844;switchC(surface(VW,VH));
   press('i');paint();targets.find(t=>t.id==='licenseCaseNotes').fn();paint();
   targets.find(t=>t.id==='northRoadRoute').fn();
   for(let i=0;i<7500&&A.route.length;i++)tick(1/60);
   check(distance(P,northRoadSites.guide)<.09,'journal tracks the survey NPC');
   press('r');check(A.menu==='talk'&&northRoadActive()&&mission()[0]==='北道试行','interaction starts the survey');press('enter');
   walk(northRoadSites.road);paint();press('r');press('enter');reload();
   check(northRoadCase().road&&!northRoadCase().steps,'road evidence can be recorded first and survives reload');
   walk(northRoadSites.guide);press('r');
   check(!A.dialog.reward&&!northRoadCase().filed,'partial evidence cannot be filed');press('enter');
   walk(northRoadSites.steps);press('r');press('enter');
   check(!northRoadCase().steps,'looking at the moss does not count as checking its bearing surface');
   press('g');check(northRoadCase().steps&&northRoadDestination().point===northRoadSites.guide,'Gyo reveals load-bearing footsteps');
   reload();walk(northRoadSites.guide);press('r');
   check(A.dialog.reward==='协会记录 · 北道试行'&&northRoadCase().filed,'both findings can be filed');press('enter');reload();
   check(!northRoadActive()&&northRoadCase().filed&&P.licenseCase.result===result,'filing persists without changing the original disposition');
   press('r');check(A.menu==='northDepart'&&!A.dialog?.reward,'filed survey opens route selection instead of repeating its reward');paint();
   const mode=sealed?'cart':'foot',route=northRoadRoutes[mode];
   check(targets.some(t=>t.id==='northFoot')&&targets.some(t=>t.id==='northCart'),'both routes fit the route selection panel');
   if(sealed)targets.find(t=>t.id==='northCart').fn();else press('1');
   check(northRoadCase().route===mode&&!A.menu&&northRoadActive(),'chosen route starts the escort');
   reload();
   check(northRoadCase().route===mode&&!A.northEscort&&!northRoadCase().checkpoint,'reload restarts a just dispatched escort at the guide');
   walk(xy(711,515));
   const paused={...A.northEscort};
   for(let i=0;i<90;i++)tick(1/60);
   check(distance(P,paused)>12&&distance(A.northEscort,paused)<.001&&!A.northEscort.walking,'escort waits when the player leaves it behind');
   function followLeg(end){
     for(let i=0;i<25&&!end();i++){
       const walker=A.northEscort||northRoadOrigin(northRoadCase());
       walk(xy(walker.x,walker.y));
       for(let j=0;j<50&&!end();j++){
         tick(1/60);
         if(A.northEscort&&!legal(A.northEscort.x,A.northEscort.y))throw Error('Escort stepped off the navigation grid');
         if(mode==='cart'&&A.northEscort&&distance(A.northEscort,northRoadSites.steps)<5)throw Error('Supply cart entered the pedestrian steps')
       }
     }
     check(end(),'escort physically arrives at this stop');
   }
   followLeg(()=>northRoadCase().checkpoint);
   reload();
   check(northRoadCase().checkpoint&&!A.northEscort&&northRoadDestination().point===route.check,'mid-route checkpoint survives reload');
   followLeg(()=>northRoadCase().arrived);
   reload();
   check(northRoadCase().arrived&&!northRoadCase().delivered,'arrival is saved separately from delivery');
   walk(northRoadSites.clinic);paint();press('r');
   check(A.dialog.reward==='医棚回执 · '+route.name&&northRoadCase().delivered,'chosen load is delivered at the clinic');press('enter');
   reload();press('r');
   check(northRoadCase().delivered&&A.dialog.body.includes(sealed?'补给已收入':'坡脚还有整车')&&!A.dialog.reward,'reloaded clinic retains the route outcome once');press('enter');
   check(northAidOpen()===sealed,'only the complete wagon opens the clinic immediately');
   if(!sealed){
     knockout();for(let i=0;i<90;i++)tick(1/60);
     check(distance(P,northRoadSites.aid)>1,'an unstocked clinic cannot receive a fallen hunter');
     walk(northRoadSites.aid);press('r');press('enter');
     check(northRoadCase().supply==='fetch'&&northRoadActive(),'foot route can accept the extra supply run');
     walk(northRoadSites.stock);press('r');press('enter');reload();
     check(northRoadCase().supply==='carry'&&!northAidOpen(),'carried supplies survive a reload without opening the clinic early');
     walk(northRoadSites.aid);press('r');
     check(A.dialog.reward==='急救点 · 北道医棚'&&northAidOpen(),'delivering the missing supplies opens the clinic');press('enter');reload()
   }
   walk(northRoadSites.aid);P.hp=57;P.energy=38;A.regen=5;press('r');
   check(P.hp===100&&P.energy===100&&!A.regen&&!A.dialog.reward,'resting restores health and energy without repeating any receipt');press('enter');
   knockout();for(let i=0;i<90;i++)tick(1/60);
   check(distance(P,northRoadSites.aid)<.09&&A.message.includes('北道医棚'),'a nearby field knockout wakes at the stocked clinic');
   walk(sites[0]);knockout();for(let i=0;i<90;i++)tick(1/60);
   check(distance(P,sites[0])<.09,'a closer original rest site keeps priority');
   walk(forestAuditSites.support);press('r');check(A.dialog.body.includes('暂停使用'),'closure notice remains in place');
   P=restore(JSON.stringify({...save,licenseCase:{...licenseCase,audit:{ledger:true},northRoad:{survey:true,steps:true,road:true,filed:true}}}));A=model();
   check(!northRoadCase(),'an incomplete old-route audit cannot open the new commission');
 }
 return {passed}
}
