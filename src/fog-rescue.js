// The stocked aid station dispatches its first field rescue.
const fogRescueSites={
 board:xy(794,435),trail:xy(810,431),patient:xy(848,444),beacon:xy(851,430),
 rope:xy(842,452),shelter:xy(825,446),shiftDesk:xy(802,437),patrolEnd:xy(803,439)
};
const fogRescuePhases=['search','trace','treated','sent','carrying','received','escort','returned','reported'];
const fogRelayPhases=['scouted','aligned','verified','filed'];
const fogSignals=['长 · 短 · 短','短 · 长 · 短','短 · 短 · 长'];
const fogRelayCode=1,fogRelayLead=.45,fogRelayEnd=3.05,fogRelayCycle=3.85;
function fogRelayLit(time){
 return time>=0&&time<.25||time>=.65&&time<1.61||time>=2.02&&time<2.27
}
const fogRescueActions={
 fogOffer:'查看医棚求援单',fogTrail:'检查路边脚印',fogPatient:'为伤员包扎',
 fogRope:'查看南侧安全绳',fogPatientReview:'询问岚的情况',fogEscort:'扶岚沿南坡撤离',
 fogBeacon:'发送求援灯号',fogCrewStatus:'询问担架队进度',fogReport:'向医棚交接伤员',fogReview:'查看救援回执',
 fogRelayInspect:'查看石台信标',fogRelayAlign:'校正信标遮片',fogRelayWatch:'从岔路验看灯号',fogRelayFile:'登记灯号复检',
 fogShiftOffer:'领取雾班交接',fogShiftTrail:'查验主路路面',fogShiftRope:'查看松动的绳桩',
 fogShiftPlan:'商定雾班路线',fogShiftDivert:'挂上主路绕行牌',fogShiftRepair:'用楔钉加固绳桩',
 fogShiftReport:'登记雾班处置',fogShiftReview:'查看雾班记录',
 fogPatrolStart:'陪巡路人试走',fogPatrolConfirm:'与巡路人确认通行',fogPatrolReport:'登记试走结果'
};

function restoreFogShift(data){
 if(!data||data.started!==true)return null;
 const trail=data.trail===true,rope=data.rope===true;
 const route=trail&&rope&&['divert','repair'].includes(data.route)?data.route:null;
 const applied=!!route&&data.applied===true;
 const filed=applied&&data.filed===true;
 const patrol=filed&&['walking','waiting','returning','arrived','filed'].includes(data.patrol)?data.patrol:null;
 return {started:true,trail,rope,route,applied,filed,patrol}
}
function restoreFogRescue(data){
 if(!fogRescuePhases.includes(data?.phase))return null;
 let phase=data.phase;
 const anchors=data.anchors===true&&phase!=='search'&&phase!=='trace';
 if(!anchors&&(phase==='escort'||phase==='returned'))phase='treated';
 const checkpoint=phase==='escort'&&data.checkpoint===true;
 const method=phase==='reported'?(anchors&&data.method==='rope'?'rope':'signal'):null;
 const relay=phase==='reported'&&fogRelayPhases.includes(data.relay)?data.relay:null;
 return {phase,anchors,checkpoint,method,relay,shift:relay==='filed'?restoreFogShift(data.shift):null}
}
function fogRescueCase(){return northAidOpen()?northRoadCase().fogRescue:null}
function fogShiftActive(shift){
 return !!shift&&(!shift.filed||!!shift.patrol&&shift.patrol!=='filed')
}
function fogRescueActive(){
 const rescue=fogRescueCase();
 return !!rescue&&(rescue.phase!=='reported'||!!rescue.relay&&rescue.relay!=='filed'||fogShiftActive(rescue.shift))
}
function fogPatrolCheckpoint(shift){return fogRescueSites[shift.route==='divert'?'trail':'rope']}
function fogPatrolOrigin(shift){return shift.patrol==='walking'?fogRescueSites.patient:fogPatrolCheckpoint(shift)}
function fogPatrolDestination(shift){
 if(!shift.patrol)return {point:fogRescueSites.patient,name:'去潭边接巡路人试走'};
 if(shift.patrol==='arrived'||shift.patrol==='filed')
   return {point:fogRescueSites.shiftDesk,name:shift.patrol==='filed'?'查看雾班记录':'回值夜桌登记试走'};
 return {point:A.fogPatrol||fogPatrolOrigin(shift),name:shift.patrol==='waiting'?'到巡路人身边确认通行':'跟上巡路人'}
}
function fogShiftDestination(shift=fogRescueCase()?.shift){
 const {shiftDesk,trail,rope}=fogRescueSites;
 if(!shift)return {point:shiftDesk,name:'前往值夜桌领取雾班交接'};
 if(shift.filed)return fogPatrolDestination(shift);
 if(!shift.trail)return {point:trail,name:'去岔口查验主路'};
 if(!shift.rope)return {point:rope,name:'去南坡用「凝」检查绳桩'};
 if(!shift.route)return {point:shiftDesk,name:'回值夜桌商定路线'};
 if(!shift.applied)return shift.route==='divert'?{point:trail,name:'在岔口挂主路绕行牌'}:{point:rope,name:'带楔钉加固南坡绳桩'};
 return {point:shiftDesk,name:'回值夜桌登记处置'}
}
function fogShiftNote(shift){
 if(!shift)return '会看灯号的人已经到岗。雨后的主路和南坡还没交接，去找值夜人。';
 if(shift.filed){
   const route=shift.route==='divert'?'今晚沿主路绕行，南坡留待白班检修。':'南坡绳桩已加固，今晚可沿绳线走。';
   if(shift.patrol==='filed')return route+' 巡路人已走完全程，试走结果已登记。';
   if(shift.patrol==='arrived')return '巡路人已到值夜桌，回去登记试走结果。';
   if(shift.patrol==='waiting')return shift.route==='repair'?'在绳桩旁用「绝」稳住念息，再请巡路人逐个试拉。':'到绕行牌旁与巡路人一起确认箭头朝向。';
   if(shift.patrol)return '在巡路人身边跟着走，离得太远他会停下。';
   return route+' 可到潭边陪巡路人试走。'
 }
 if(shift.applied)return '现场已处理。回来登记，值夜人按交接结果放行。';
 if(shift.route==='divert')return '绕行牌已领取。去主路岔口挂牌，指明夜间绕行方向。';
 if(shift.route==='repair')return '楔钉已领取。去南坡敲进松动的桩脚，再试拉一次。';
 const trail=shift.trail?'主路路基稳，担架能过。':'先到岔口查验主路。';
 const rope=shift.rope?'南坡绳没断，松动的是桩脚。':'去南坡用「凝」看绳桩。';
 return trail+rope+(shift.trail&&shift.rope?' 两处查齐，回值夜桌决定今夜怎么放行。':'')
}
function fogRelayDestination(relay){
 const {beacon,trail,board}=fogRescueSites;
 if(relay==='aligned')return {point:trail,name:'到岔路验看灯号'};
 if(relay==='verified')return {point:board,name:'回医棚登记复检'};
 return {point:beacon,name:relay==='scouted'?'校正石台信标':'查看石台信标'}
}
function fogEscortOrigin(rescue){return rescue.checkpoint?fogRescueSites.shelter:fogRescueSites.patient}
function fogRescueDestination(rescue=fogRescueCase()){
 const {board,trail,patient,beacon}=fogRescueSites;
 switch(rescue?.phase){
   case 'search':return {point:trail,name:'前往岔路辨认拖痕'};
   case 'trace':return {point:patient,name:'沿拖痕寻找林工'};
   case 'treated':return rescue.anchors?{point:patient,name:'回岚身边开始扶行'}:{point:beacon,name:'前往石台发信号'};
   case 'sent':return {point:board,name:'回医棚等担架队去接岚'};
   case 'carrying':return {point:board,name:'回医棚等担架队返程'};
   case 'received':return {point:board,name:'向医师交接伤员'};
   case 'escort':return {point:A.fogEscort||fogEscortOrigin(rescue),name:'跟上沿南坡撤离的岚'};
   case 'returned':return {point:board,name:'向医师交接伤员'};
   case 'reported':
     if(fogShiftActive(rescue.shift))return fogShiftDestination(rescue.shift);
     return rescue.relay&&rescue.relay!=='filed'?fogRelayDestination(rescue.relay):{point:board,name:'查看雾线救援回执'};
   default:return {point:board,name:'查看医棚求援单'}
 }
}
function fogRescueReceipt(rescue){
 return rescue.method==='rope'?'岚已沿南坡步行回来，医棚留存了安全绳勘验记录。':'岚已由担架队送回，伤员与用药都已交接。'
}
function fogRescueNote(){
 const rescue=fogRescueCase();
 switch(rescue?.phase){
   case 'search':return '巡路的岚未归。先在岔路用「凝」区分脚印和拖痕。';
   case 'trace':return '幼兽脚印向北，断手杖的拖痕从主路折向南侧坡下。';
   case 'treated':return rescue.anchors?'木桩承重正常。可以回去陪岚走南坡，也可去石台发短亮、长亮、短亮。':
     '石台灯号为短亮、长亮、短亮。愿意陪岚走回去，可先用「凝」检查南侧安全绳。';
   case 'sent':return '担架队正在沿主路去接岚。回医棚等他们，或沿路去看。';
   case 'carrying':return '担架队已接到岚，正在沿主路返回。抵达医棚后可交接。';
   case 'received':return '担架队已把岚送回医棚，请向棠交接。';
   case 'escort':return rescue.checkpoint?'通过避风木桩了。陪岚走完返程，离太远他会停下。':'在岚身边陪他走到避风木桩。离太远他会停下。';
   case 'returned':return '岚已走回医棚，请向棠交接。';
   case 'reported':
     if(rescue.relay==='scouted')return '石台的遮片偏向山壁。调整遮片，让灯光照向主路。';
     if(rescue.relay==='aligned')return '遮片已校正。到岔路观察三次亮灭，记下长亮出现在第几拍。';
     if(rescue.relay==='verified')return '岔路能辨清三拍灯号。回医棚登记，让轮值人员按这个方向校灯。';
     if(rescue.relay==='filed')return rescue.shift?fogShiftNote(rescue.shift):'信标复检已登记。岔路上能辨清短亮、长亮、短亮。';
     return fogRescueReceipt(rescue)+' 可以去石台复检灯号。';
   default:return '医棚已开放，求援单在休整牌东边。'
 }
}
function fogShiftAction(shift){
 const {shiftDesk,trail,rope,patient}=fogRescueSites;
 if(distance(P,shiftDesk)<3.5){
   if(!shift)return 'fogShiftOffer';
   if(shift.patrol==='arrived')return 'fogPatrolReport';
   if(shift.filed)return 'fogShiftReview';
   if(shift.applied)return 'fogShiftReport';
   if(!shift.route&&shift.trail&&shift.rope)return 'fogShiftPlan';
   return 'fogShiftReview'
 }
 if(shift?.filed&&!shift.patrol&&distance(P,patient)<3.8)return 'fogPatrolStart';
 if(shift?.patrol==='waiting'&&distance(P,fogPatrolCheckpoint(shift))<3.8)return 'fogPatrolConfirm';
 if(!shift||shift.applied)return '';
 if(distance(P,trail)<3.8){
   if(shift.route==='divert')return 'fogShiftDivert';
   if(!shift.route)return 'fogShiftTrail'
 }
 if(distance(P,rope)<3.8){
   if(shift.route==='repair')return 'fogShiftRepair';
   if(!shift.route)return 'fogShiftRope'
 }
 return ''
}
function fogRescueAction(){
 if(!northAidOpen())return '';
 const rescue=fogRescueCase(),phase=rescue?.phase,{board,trail,patient,beacon,rope}=fogRescueSites;
 if(distance(P,board)<3.5){
   if(!phase)return 'fogOffer';
   if(phase==='sent'||phase==='carrying')return 'fogCrewStatus';
   if(phase==='received'||phase==='returned')return 'fogReport';
   if(phase==='reported')return rescue.relay==='verified'?'fogRelayFile':'fogReview';
   return 'fogOffer'
 }
 if(phase==='search'&&distance(P,trail)<3.8)return 'fogTrail';
 if(phase==='trace'&&distance(P,patient)<4)return 'fogPatient';
 if(phase==='reported'){
   if(rescue.relay==='filed'){
     const shiftAction=fogShiftAction(rescue.shift);if(shiftAction)return shiftAction
   }
   if(distance(P,beacon)<3.8)return rescue.relay==='scouted'?'fogRelayAlign':'fogRelayInspect';
   if(rescue.relay==='aligned'&&distance(P,trail)<3.8)return 'fogRelayWatch'
 }
 if(phase==='treated'){
   if(distance(P,beacon)<3.8)return 'fogBeacon';
   if(distance(P,rope)<3.8)return 'fogRope';
   if(distance(P,patient)<4)return rescue.anchors?'fogEscort':'fogPatientReview'
 }
 return ''
}
function trackFogRescue({point,name}=fogRescueDestination()){
 if(distance(P,point)>=2){travel(point,name);return}
 closeMenu();
 const rescue=fogRescueCase();
 const walking=['walking','returning'].includes(rescue?.shift?.patrol);
 if(walking||['search','escort'].includes(rescue?.phase)||point===fogRescueSites.rope&&!rescue?.shift?.route)tell(fogRescueNote());
 else interact()
}
function scanFogRescue(){
 const rescue=fogRescueCase();
 const shift=rescue?.shift;
 if(shift&&!shift.route&&distance(P,fogRescueSites.rope)<5){
   if(!shift.rope){shift.rope=true;sound('find');saveGame()}
   tell(fogShiftNote(shift),4);return true
 }
 if(rescue?.phase==='reported'&&rescue.relay===null&&distance(P,fogRescueSites.beacon)<5){
   rescue.relay='scouted';sound('find');saveGame();tell(fogRescueNote(),4);
   return true
 }
 if(rescue?.phase==='treated'&&distance(P,fogRescueSites.rope)<5){
   if(!rescue.anchors){rescue.anchors=true;sound('find');saveGame()}
   tell('两处绳结和岩台锚点都稳固。可以回去陪岚走南坡。',4);
   return true
 }
 if(rescue?.phase!=='search'||distance(P,fogRescueSites.trail)>=6)return false;
 rescue.phase='trace';
 effect('track',fogRescueSites.trail,5,{toward:fogRescueSites.patient});
 sound('find');saveGame();tell(fogRescueNote(),4);
 return true
}
function interactFogRescue(action){
 const rescue=fogRescueCase();
 if(action.startsWith('fogShift')||action.startsWith('fogPatrol')){
   interactFogShift(action,rescue);
 }else if(action==='fogOffer'){
   if(!rescue)northRoadCase().fogRescue=restoreFogRescue({phase:'search'});
   say('医棚 · 雾线求援',fogRescueNote())
 }else if(action==='fogTrail'){
   say('白鹿潭 · 岔路','湿泥上尽是脚印，靠肉眼看不出哪一道是林工留下的。')
 }else if(action==='fogPatient'){
   rescue.phase='treated';
   say('林工 · 岚','「上面的信标，短亮、长亮、短亮，会叫来担架。要是南边的安全绳还稳，我也能扶着走。你想自己带我回去，就先查查绳桩。」')
 }else if(action==='fogRope'||action==='fogPatientReview'){
   say(action==='fogRope'?'南坡 · 安全绳':'林工 · 岚',fogRescueNote())
 }else if(action==='fogEscort'){
   rescue.phase='escort';
   say('林工 · 岚','「我沿绳子走。你离我近一些，过了避风木桩再往医棚去。」')
 }else if(action==='fogBeacon'){
   openMenu('fogSignal');
 }else if(action==='fogCrewStatus'){
   tell(fogRescueNote(),4);
 }else if(action==='fogReport'){
   rescue.method=rescue.phase==='returned'?'rope':'signal';
   rescue.phase='reported';sound('card');
   say('医棚 · 求援归档',fogRescueNote(),'医棚回执 · 雾线求援')
 }else if(action==='fogRelayInspect'){
   say('石台 · 信标',rescue.relay?fogRescueNote():'信标还能亮。从这里看不出灯光照向哪里，用「凝」检查遮片。')
 }else if(action==='fogRelayAlign'){
   rescue.relay='aligned';sound('bell');say('石台 · 校正遮片',fogRescueNote())
 }else if(action==='fogRelayWatch'){
   openMenu('fogRelayRead');replayFogRelay()
 }else if(action==='fogRelayFile'){
   rescue.relay='filed';sound('card');say('医棚 · 灯号复检',fogRescueNote(),'医棚回执 · 灯号复检')
 }else{
   const note=rescue.relay==='filed'?'信标复检已登记。':rescue.relay?fogRescueNote():'可以去石台复检灯号。';
   say('医棚 · 救援回执',fogRescueReceipt(rescue)+' '+note)
 }
}
function interactFogShift(action,rescue){
 const shift=rescue.shift;
 if(action==='fogShiftOffer'){
   rescue.shift=restoreFogShift({started:true});
   say('值夜桌 · 雾班交接','雨刚停，今晚可能还有人从白鹿潭回来。先去岔口踩踩主路，再用「凝」查南坡绳桩，两处都看过再定放行路线。')
 }else if(action==='fogShiftTrail'){
   shift.trail=true;
   say('岔口 · 查验主路',fogShiftNote(shift))
 }else if(action==='fogShiftRope'){
   say('南坡 · 雨后绳桩',shift.rope?fogShiftNote(shift):'绳上都是雨水。用「凝」看靠坡的木桩，分清松的是绳结还是桩脚。')
 }else if(action==='fogShiftPlan'){
   openMenu('fogShiftPlan');
 }else if(action==='fogShiftDivert'||action==='fogShiftRepair'){
   shift.applied=true;
   sound('find');say(shift.route==='divert'?'岔口 · 绕行牌':'南坡 · 加固绳桩',fogShiftNote(shift))
 }else if(action==='fogShiftReport'){
   shift.filed=true;sound('card');
   say('值夜桌 · 雾班交接',fogShiftNote(shift),'医棚回执 · 雾班交接')
 }else if(action==='fogPatrolStart'){
   shift.patrol='walking';
   say('巡路人 · 川','「我从潭边走一遍，到了第一个路标停一下。你跟我近些，过了路标再一起回值夜桌。」')
 }else if(action==='fogPatrolConfirm'){
   if(shift.route==='repair'&&!A.quiet){tell(fogShiftNote(shift),4);return}
   shift.patrol='returning';
   say(shift.route==='divert'?'岔口 · 核对绕行牌':'南坡 · 试拉新绳桩',
     shift.route==='divert'?'箭头朝着医棚主路，从潭边过来也能看清。继续陪川走回去。':'川依次试拉两根桩，绳没有再松。继续陪他沿避风木桩走回去。')
 }else if(action==='fogPatrolReport'){
   shift.patrol='filed';sound('card');
   say('值夜桌 · 试走登记',fogShiftNote(shift),'医棚回执 · 试走登记')
 }else say('值夜桌 · 雾班记录',fogShiftNote(shift))
}
function chooseFogShift(route){
 if(A.menu!=='fogShiftPlan'||fogRescueAction()!=='fogShiftPlan'||!['divert','repair'].includes(route))return;
 const shift=fogRescueCase().shift;
 shift.route=route;
 say('值夜桌 · 雾班交接',fogShiftNote(shift))
}
function replayFogRelay(hint=''){
 A.fogReadTime=0;
 A.fogReadHint=hint
}
function readFogRelay(index){
 if(A.menu!=='fogRelayRead'||A.fogReadTime<fogRelayEnd||
    fogRescueAction()!=='fogRelayWatch'||!fogSignals[index])return;
 if(index!==fogRelayCode){
   replayFogRelay('读数对不上。灯号会重放，再看哪一次亮得最久。');
   return
 }
 fogRescueCase().relay='verified';
 sound('bell');say('主路 · 验看灯号','短、长、短。三次亮灭都能看清。'+fogRescueNote())
}
function fogCrewOrigin(rescue){return rescue.phase==='sent'?fogRescueSites.board:fogRescueSites.patient}
function updateFogCrew(dt,rescue){
 const {board,trail,patient}=fogRescueSites;
 const outbound=rescue.phase==='sent';
 let crew=A.fogCrew;
 if(!crew){
   const origin=fogCrewOrigin(rescue),destination=outbound?patient:board;
   const first=plan(origin,trail),last=plan(trail,destination);
   if(!first.length||!last.length)return;
   A.fogCrew=crew={...origin,route:[...first,...last],step:0,dir:outbound?1:-1,walking:false}
 }
 if(!stepFieldWalker(crew,dt,outbound?12:9)){
   A.fogCrew=null;
   return
 }
 if(crew.route.length)return;
 rescue.phase=outbound?'carrying':'received';
 A.fogCrew=null;
 if(distance(P,board)<75)tell(fogRescueNote(),4);
 saveGame()
}
function updateFogRescue(dt){
 const rescue=fogRescueCase();
 if(rescue?.phase==='sent'||rescue?.phase==='carrying')updateFogCrew(dt,rescue);
 else if(rescue?.phase==='escort')updateFogEscort(dt,rescue);
 else if(['walking','returning'].includes(rescue?.shift?.patrol))updateFogPatrol(dt,rescue.shift)
}
function updateFogPatrol(dt,shift){
 if(A.enemy)return;
 let walker=A.fogPatrol;
 if(!walker){
   const origin=fogPatrolOrigin(shift);
   if(distance(P,origin)>10)return;
   const first=shift.patrol==='walking'?fogPatrolCheckpoint(shift):
     shift.route==='repair'?fogRescueSites.shelter:fogRescueSites.patrolEnd;
   const route=plan(origin,first);
   if(!route.length)return;
   if(first===fogRescueSites.shelter){
     const rest=plan(first,fogRescueSites.patrolEnd);
     if(!rest.length)return;
     route.push(...rest)
   }
   A.fogPatrol=walker={...origin,route,step:0,dir:-1,walking:false}
 }
 if(distance(P,walker)>10){walker.walking=false;return}
 if(!stepFieldWalker(walker,dt,7.6)){A.fogPatrol=null;return}
 if(walker.route.length)return;
 shift.patrol=shift.patrol==='walking'?'waiting':'arrived';
 A.fogPatrol=null;
 tell(fogShiftNote(shift),4);saveGame()
}
function updateFogEscort(dt,rescue){
 if(A.enemy)return;
 const {rope,shelter,trail,board}=fogRescueSites;
 let walker=A.fogEscort;
 if(!walker){
   const origin=fogEscortOrigin(rescue);
   if(distance(P,origin)>8)return;
   const stops=rescue.checkpoint?[trail,board]:[rope,shelter];
   const first=plan(origin,stops[0]),last=plan(stops[0],stops[1]);
   if(!first.length||!last.length)return;
   A.fogEscort=walker={...origin,route:[...first,...last],step:0,dir:-1,walking:false}
 }
 if(distance(P,walker)>8){walker.walking=false;return}
 if(!stepFieldWalker(walker,dt,5.7)){
   A.fogEscort=null;
   tell('岚在上一处安全点等你。');
   return
 }
 if(walker.route.length)return;
 if(rescue.checkpoint){
   rescue.phase='returned';rescue.checkpoint=false;tell('岚已回到医棚，请找棠交接。');
 }else{
   rescue.checkpoint=true;tell('过了避风木桩，继续陪岚回医棚。');
 }
 A.fogEscort=null;saveGame()
}
function chooseFogSignal(index){
 if(A.menu!=='fogSignal'||fogRescueAction()!=='fogBeacon'||!fogSignals[index])return;
 if(index!==1){
   say('石台信标','远处没有回灯。岚交代过三拍，长亮在中间。重新试一次。');
   return
 }
 fogRescueCase().phase='sent';
 sound('bell');
 say('石台信标','对面的林间亮了一下青灯。担架队会沿主路来接岚，等他们回到医棚再交接。')
}
