// The original evidence determines which inspection order the harbor can issue.
const harborBoard=xy(360,758);
const harborApproach=xy(362,761);
const middlePier=xy(350,787);
const middlePierWorker=people.find(person=>person.name==='船工');
const eastPier=xy(386,783);
const outerLamp=xy(386,798);
const lampPeriod=5;
const harborActions={
 submit:'递交白鹿物证',notice:'查看港务公告',tail:'跟踪交接人',abortTail:'停止跟踪',observed:'观察回潭白鹿',
 lamp:'查看放行灯',cut:'拆下伪灯念线',abortCut:'停止拆线'
};
const harborOrders={
 witness:{
   title:'芦行换船令',
   notice:'中栈桥的接货人会提着芦纹箱走到船边。用「绝」跟上，留出几步距离，记下他在哪一舱交接。',
   report:'澄按收货凭单查到芦行会在中栈桥换船。到栈桥口跟上接货人，等你核实交接的船舱，他就能拿着凭单查舱。',
   closed:'芦行这次换船已被扣查。白鹿从备用舱救出，回到了白鹿潭。'
 },
 rescue:{
   title:'双裂印查验令',
   notice:'东栈桥真灯一轮亮一次，伪灯连亮两次。用「凝」辨出念线，再等灯暗时用「绝」拆线。',
   report:'澄确认双裂青蜡曾被拿去给东栈桥的灯发假信号。他暂停了东栈桥放行，请你找出连亮两次的那盏灯。',
   marked:'念线已经验明。等伪灯第二次短亮结束，保持「绝」拆线。',
   closed:'伪造的放行灯已经熄灭。东栈桥改由港务员人工验签，真正的放行灯照常。'
 }
};
function restoreHarborCase(status,confirmed,ending){
 const valid=['active','complete'].includes(status)||status==='marked'&&ending==='rescue';
 return confirmed&&valid?status:'pending'
}
function currentHarborOrder(){
 const story=P.deerCase;
 if(story?.phase==='closed'&&story.freight.confirmed)return harborOrders[story.ending];
 return null
}
function harborNote(){
 const order=currentHarborOrder(),status=P.deerCase.harbor;
 return status==='complete'?order.closed:status==='marked'?order.marked:order.notice
}
function harborDestination(){
 const {harbor,ending}=P.deerCase;
 if(harbor==='pending')return {point:returnPoint,name:'回港递交物证',button:'回港递交'};
 if(harbor==='complete')return {point:harborApproach,name:'晴帆港 · 港务公告',button:'前往公告'};
 if(ending==='witness')return {point:middlePier,name:'晴帆港 · 中栈桥',button:'前往中栈桥'};
 return {point:harbor==='marked'?outerLamp:eastPier,name:'晴帆港 · 东栈桥',button:'前往东栈桥'}
}
function trackHarborCase(){
 if(!currentHarborOrder())return;
 if(A.harborTail){closeMenu();tell('保持「绝」，和接货人留出几步距离。');return}
 if(A.harborCut){closeMenu();tell('保持「绝」，别让灯亮起来。');return}
 const {point,name}=harborDestination();travel(point,name)
}
function harborCaseAction(){
 const order=currentHarborOrder();
 if(!order)return '';
 if(P.deerCase.harbor==='pending')return distance(P,people[0])<7.5?'submit':'';
 if(A.harborTail)return 'abortTail';
 if(P.deerCase.harbor==='active'&&P.deerCase.ending==='witness'&&distance(P,middlePier)<4)return 'tail';
 if(P.deerCase.harbor==='complete'&&P.deerCase.ending==='witness'&&distance(P,den)<7)return 'observed';
 if(P.deerCase.ending==='rescue'){
   if(A.harborCut)return 'abortCut';
   if(distance(P,outerLamp)<5)return P.deerCase.harbor==='marked'?'cut':'lamp';
   if(distance(P,eastPier)<5)return 'lamp';
 }
 return distance(P,harborBoard)<6?'notice':''
}
function interactHarborCase(){
 const action=harborCaseAction();
 if(!action)return false;
 const order=currentHarborOrder();
 cancel();
 if(action==='submit'){
   P.deerCase.harbor='active';sound('find');say(order.title,order.report,'港务公告已更新');
 }else if(action==='tail'){
   if(!A.quiet)tell('先用「绝」收敛气息，再跟上接货人。');
   else{
     A.harborTail={x:350,y:795,elapsed:0,heard:0};
     tell('跟着提芦纹箱的人。太近会被看见，太远会错过交接。',3.8)
   }
 }else if(action==='abortTail')stopHarborTail('接货人先回了栈桥口，可以重新跟踪。');
 else if(action==='observed'){
   if(settleNearDeer())say('回到潭边','白鹿在水边吃着新叶。它听到你的脚步，抬头看了一会儿，又低头去饮水。')
 }else if(action==='lamp'){
   if(distance(P,eastPier)<5)tell('栈桥口的灯一轮只亮一次。');
   else if(P.deerCase.harbor==='complete')tell('伪灯已经熄灭，念线也拆掉了。');
   else tell('外侧的灯连亮两次，可以用「凝」查看灯罩上的念线。');
 }else if(action==='cut'){
   if(!A.quiet)tell('先用「绝」收敛气息。');
   else if(harborLampLit(A.time,true))tell('灯亮着。等它第二次短亮结束，再动念线。');
   else {A.harborCut=1.4;tell('灯暗了。保持「绝」，慢慢拆线。',1.4)}
 }else if(action==='abortCut'){
   A.harborCut=0;tell('你松开了念线。');
 }
 else say(order.title,harborNote());
 return true
}
function stopHarborTail(message){
 A.harborTail=null;cancel();tell(message,3.5)
}
function updateHarborCase(dt){
 if(A.harborCut)updateHarborCut(dt);
 const tail=A.harborTail;
 if(!tail)return;
 const oldY=tail.y;
 tail.elapsed+=dt;tail.y=min(807,795+tail.elapsed*2.45);
 tail.moving=tail.y>oldY;
 const gap=distance(P,tail);
 if(gap<3||!A.quiet&&gap<13){
   stopHarborTail('接货人发觉有人跟着，折回了栈桥口。');return
 }
 const listening=A.quiet&&gap<=12&&clear(P,tail);
 if(listening)tail.heard+=dt;
 // The contact waits briefly at the end of the pier before returning.
 if(tail.y===807&&listening&&tail.heard>=2.2){
   A.harborTail=null;P.deerCase.harbor='complete';cancel();sound('card');
   say('中栈桥扣船','你听见接货人报出备用舱的号。澄带着凭单扣下换船，在舱里找到了白鹿。它已经回到潭边。','港务记录 · 中栈桥扣查');return
 }
 if(tail.elapsed>9)stopHarborTail('错过了交接。回中栈桥口，可以重新跟踪。')
}
function harborLampLit(time,fake){
 const phase=time%lampPeriod;
 return phase<.65||fake&&phase>=1&&phase<1.65
}
function harborLampHint(){
 if(P.deerCase?.harbor!=='marked'||distance(P,outerLamp)>=14)return '';
 if(A.harborCut)return '保持「绝」拆线';
 if(!A.quiet)return '开启「绝」再拆线';
 const phase=A.time%lampPeriod;
 return phase<1.65||phase>lampPeriod-1.4?'等第二次短亮结束':'趁灯暗拆线'
}
function scanHarborLamp(){
 const story=P.deerCase;
 if(!currentHarborOrder()||story.ending!=='rescue'||!['active','marked'].includes(story.harbor))return false;
 if(distance(P,outerLamp)<7){
   if(story.harbor==='active'){story.harbor='marked';sound('find');saveGame()}
   tell(harborOrders.rescue.marked,4);return true
 }
 if(distance(P,eastPier)<7){tell('这盏灯只有火光，灯罩上没有念线。');return true}
 return false
}
function updateHarborCut(dt){
 if(!A.quiet||distance(P,outerLamp)>=5||harborLampLit(A.time,true)){
   A.harborCut=0;tell('念线收紧了。等第二次短亮结束，再试一次。');return
 }
 A.harborCut=max(0,A.harborCut-dt);
 if(!A.harborCut){
   P.deerCase.harbor='complete';cancel();sound('card');
   say('东栈桥验灯',harborOrders.rescue.closed,'港务记录 · 伪灯停用')
 }
}
