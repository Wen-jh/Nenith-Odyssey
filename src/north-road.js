// The first supply run after the old bypass is closed.
const northRoadSites={guide:xy(734,455),steps:xy(751,434),road:xy(760,440),clinic:xy(781,433),aid:xy(786,430),stock:xy(731,456)};
const northRoadRoutes={
 foot:{name:'苔阶送药',check:northRoadSites.steps,before:[xy(742,444)],after:[xy(763,432),xy(774,429)],speed:13},
 cart:{name:'土路随车',check:northRoadSites.road,before:[xy(738,453),xy(749,447)],after:[xy(771,435)],speed:7.5}
};
const northRoadActions={northOffer:'询问榆的试行委托',northSteps:'查看苔阶',northWidth:'查验车道宽度',northReport:'交付北道勘测',northReview:'查看北道勘测记录',
 northDepart:'与榆商定护送路线',northDeliver:'向医师交付补给',northClinic:'询问医棚补给',
 northAidOffer:'询问急救物资',northCollect:'拾取留置补给',northStock:'交付急救物资',northRest:'在医棚休整'};

function restoreNorthRoad(data){
 const survey=data?.survey===true,steps=survey&&data.steps===true,road=survey&&data.road===true;
 const filed=steps&&road&&data.filed===true;
 const route=filed&&(data.route==='foot'||data.route==='cart')?data.route:null;
 const checkpoint=!!route&&data.checkpoint===true,arrived=checkpoint&&data.arrived===true;
 const delivered=arrived&&data.delivered===true;
 const supply=delivered&&route==='foot'&&['fetch','carry','stocked'].includes(data.supply)?data.supply:null;
 const stocked=delivered&&(route==='cart'||supply==='stocked');
 return {survey,steps,road,filed,route,checkpoint,arrived,delivered,supply,fogRescue:stocked?restoreFogRescue(data.fogRescue):null}
}
function northRoadCase(){return P.licenseCase?.revisit==='filed'?P.licenseCase.northRoad:null}
function northRoadActive(){
 const trip=northRoadCase();
 if(!trip?.survey)return false;
 if(trip.delivered)return trip.supply==='fetch'||trip.supply==='carry';
 return !trip.filed||!!trip.route
}
function northAidOpen(){
 const trip=northRoadCase();
 return !!trip?.delivered&&(trip.route==='cart'||trip.supply==='stocked')
}
function northRoadOrigin(trip){return trip.checkpoint?northRoadRoutes[trip.route].check:northRoadSites.guide}
function northRoadDestination(){
 const trip=northRoadCase();
 if(trip.delivered){
   if(trip.supply==='fetch')return {point:northRoadSites.stock,name:'回坡脚取留置补给'};
   return {point:northRoadSites.aid,name:trip.supply==='carry'?'回医棚交付急救物资':'前往北道急救点'}
 }
 if(trip.arrived)return {point:northRoadSites.clinic,name:'前往医棚交付'};
 if(trip.route)return {point:A.northEscort||northRoadOrigin(trip),name:'跟上护送队伍'};
 if(trip.filed)return {point:northRoadSites.guide,name:'前往榆处商定护送'};
 if(!trip.survey)return {point:northRoadSites.guide,name:'前往北道找榆'};
 if(!trip.steps)return {point:northRoadSites.steps,name:'前往苔阶勘测'};
 if(!trip.road)return {point:northRoadSites.road,name:'前往车道勘测'};
 return {point:northRoadSites.guide,name:'回榆处交付勘测'}
}
function northRoadText(){
 const trip=northRoadCase();
 if(trip.delivered){
   if(northAidOpen())return '急救点开放 · '+northRoadRoutes[trip.route].name;
   if(trip.supply==='fetch')return '回坡脚取棉布和药瓶';
   if(trip.supply==='carry')return '回医棚交付急救物资';
   return '药箱已送达，可补齐物资'
 }
 if(trip.arrived)return '队伍到达 · 去医棚交付';
 if(trip.route)return trip.route==='cart'?'跟上土路补给车':'跟上提药箱的榆';
 if(trip.filed)return '勘测归档 · 找榆选路';
 if(!trip.survey)return '到北道坡脚找榆';
 if(!trip.steps)return '到苔阶用「凝」查石缝';
 if(!trip.road)return '到土路核对车辙';
 return '两处已查 · 回榆处交付'
}
function northRoadAction(){
 const trip=northRoadCase();
 if(!trip)return '';
 if(trip.delivered&&distance(P,northRoadSites.aid)<3.5){
   if(northAidOpen())return 'northRest';
   if(trip.supply==='carry')return 'northStock';
   return 'northAidOffer'
 }
 if(trip.supply==='fetch'&&distance(P,northRoadSites.stock)<3.5)return 'northCollect';
 if(trip.route&&distance(P,northRoadSites.clinic)<4.5){
   return trip.arrived&&!trip.delivered?'northDeliver':'northClinic'
 }
 if(distance(P,northRoadSites.guide)<4.4){
   if(!trip.survey)return 'northOffer';
   if(trip.steps&&trip.road&&!trip.filed)return 'northReport';
   if(trip.filed&&!trip.route)return 'northDepart';
   return 'northReview'
 }
 if(trip.survey&&distance(P,northRoadSites.steps)<4)return 'northSteps';
 if(trip.survey&&distance(P,northRoadSites.road)<4)return 'northWidth';
 return ''
}
function trackNorthRoad(){
 const {point,name}=northRoadDestination();
 if(distance(P,point)<2){
   closeMenu();
   const trip=northRoadCase();
   if((trip.route&&!trip.arrived)||(point===northRoadSites.steps&&!trip.steps))tell(northRoadText());else interact()
 }else travel(point,name)
}
function scanNorthRoad(){
 const trip=northRoadCase();
 if(!trip?.survey||distance(P,northRoadSites.steps)>=6)return false;
 if(!trip.steps){trip.steps=true;saveGame();sound('find')}
 tell('凝照出了石缝下的断续受力痕。靠山一侧能供行人踩过，车轮会陷进缝里。',4);
 return true
}
function interactNorthRoad(action){
 const trip=northRoadCase();
 if(action==='northOffer'){
   trip.survey=true;
   say('榆 · 北道试行','医棚来信，说他们等着换药，绷带和药箱也快用完了。先查两处：用「凝」看苔阶石缝，沿土路看看旧车辙到哪里。')
 }else if(action==='northSteps'){
   say('北道 · 苔阶',trip.steps?'贴山一侧可以逐级踩过。外侧石缝太宽，车不能走。':'青苔盖住了石缝。用「凝」看看哪一侧的石面还能承重。')
 }else if(action==='northWidth'){
   trip.road=true;
   say('北道 · 土路','两道旧车辙一直延伸过弯。弯外的碎石湾能让行，补给车可以走这边。')
 }else if(action==='northReport'){
   trip.filed=true;sound('card');
   say('榆 · 北道勘测归档','我把苔阶标作步行，把土路留给车。准备好以后，再来找我选路线。','协会记录 · 北道试行')
 }else if(action==='northDepart'){
   openMenu('northDepart')
 }else if(action==='northDeliver'){
   trip.delivered=true;sound('card');
   const report=trip.route==='foot'?'药箱到了，医师先给林工换药。车上的棉布和药瓶还留在坡脚。':'药箱、棉布和药瓶一并交接，医棚可以继续给后续的林工换药。';
   say('北道医棚 · 交接',report,'医棚回执 · '+northRoadRoutes[trip.route].name)
 }else if(action==='northClinic'){
   const note=northAidOpen()?'补给已收入医棚。走到旁边的急救牌就能休整。':trip.delivered?'已经用随身药箱给伤员换药。坡脚还有整车补给等候。':'医师正在等补给。请沿选定的路线把队伍带到医棚。';
   say('医师 · 棠',note)
 }else if(action==='northAidOffer'){
   if(trip.supply==='fetch')say('医棚 · 急救牌','去坡脚的补给车旁，拿棉布和药瓶。');
   else{
     trip.supply='fetch';
     say('医棚 · 追加补给','伤员已经换完药。再把坡脚车上的棉布和药瓶带来，医棚就能接收附近受伤的猎人。')
   }
 }else if(action==='northCollect'){
   trip.supply='carry';sound('find');
   say('坡脚 · 留置补给','榆给棉布和药瓶绑在一起，方便提走。带回医棚的急救牌。')
 }else if(action==='northStock'){
   trip.supply='stocked';sound('card');
   say('医棚 · 急救点开放','棠补齐了急救箱。以后在附近力竭，巡林员可以把你送到这里。','急救点 · 北道医棚')
 }else if(action==='northRest'){
   P.hp=100;P.energy=100;A.regen=0;
   say('医棚 · 休整','棠检查了你的伤势，换上干净的绷带。体力和念量已恢复。')
 }else{
   say('榆 · 北道勘测',northRoadText())
 }
}
function chooseNorthRoad(route){
 const trip=northRoadCase();
 if(A.menu!=='northDepart'||northRoadAction()!=='northDepart'||!Object.hasOwn(northRoadRoutes,route))return;
 trip.route=route;
 closeMenu();saveGame();
 tell(route==='foot'?'榆提上药箱。沿苔阶跟到医棚。':'补给车已经出发。沿土路走，别离车太远。',4)
}
function updateNorthEscort(dt){
 const trip=northRoadCase();
 if(!trip?.route||trip.arrived)return;
 const mode=northRoadRoutes[trip.route];
 let walker=A.northEscort;
 if(!walker){
   const origin=northRoadOrigin(trip);
   if(distance(P,origin)>12)return;
   const stops=trip.checkpoint?[...mode.after,northRoadSites.clinic]:[...mode.before,mode.check];
   let from=origin;
   const route=[];
   for(const stop of stops){
     const segment=plan(from,stop);
     if(!segment.length)return;
     route.push(...segment);from=stop
   }
   walker={...origin,route,step:0,dir:1,walking:false};A.northEscort=walker
 }
 if(distance(P,walker)>12){walker.walking=false;return}
 if(!stepFieldWalker(walker,dt,mode.speed)){
   A.northEscort=null;tell('队伍回到上一处验点，请去接应。');return
 }
 if(!walker.route.length){
   if(!trip.checkpoint){trip.checkpoint=true;A.northEscort=null;tell('队伍已过验点。')}
   else{trip.arrived=true;walker.walking=false;tell('队伍到达医棚，向医师交付。')}
   saveGame()
 }
}
