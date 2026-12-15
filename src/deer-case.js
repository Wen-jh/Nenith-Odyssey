// Field investigation at the mill bridge. Evidence changes the available actions.
const bellSpiritId = -2;
const deerCaseSites = {
 bridge: {...xy(478,630), name:'磨坊西桥'},
 bell: xy(477,625),
 wreck: xy(452,634),
 decoy: xy(499,629),
 cart: xy(552,639),
 cartFront: xy(546,642),
 cover: xy(531,650),
 guard: {...xy(540,638), id:bellSpiritId}
};
const deerEvidence = {
 wreck: ['车辙', '翻车后还有一组重车辙。它绕过磨坊正路，向东南草地去。'],
 bell: ['藏在铃里的念', '桥铃一响，东岸就出现假鹿影。念丝连向磨坊西南的篷车。'],
 witness: ['麦婆婆的证词', '篷车旁有两个人。买家只谈货，等交接时才会亮出自己的货签。']
};
const deerEndings = {
 witness: ['记下买家', '你记下了买家的芦纹货签。等两人分开，运鹿的车已经过了驿道。澄会沿货签追查白鹿的下落。'],
 rescue: ['白鹿归林', '你破开念笼，白鹿自行回了潭边。买家已走远，澄手里的线索只剩下一枚无字铜铃。']
};
const deerActions = {
 accept:'接白鹿委托', report:'交付白鹿委托', unseal:'解开念笼', wreck:'检查车辙',
 witness:'询问麦婆婆', listen:'藏身监听', stop:'停止监听', intercept:'拦下篷车',
 revisitCourier:'核对芦纹货签', revisitDeer:'观察归林白鹿'
};
const millWitness=people.find(p=>p.name==='麦婆婆');
const birchCourier=people.find(p=>p.name==='信差 · 浅');
const deerRevisits = {
 witness:{title:'驿站认签', hint:'去白桦驿站找信差浅，核对偷听时记下的芦纹货签。',
   lead:'浅认出芦纹货签，建议从驿站东侧的卸货台查起。',
   body:'「芦纹是夜里临时改签的记号。」浅指了指驿站东边，「刚过了一辆装活货的车。卸货台应该还有换下来的旧签。」'},
 rescue:{title:'故潭相逢', hint:'回白鹿潭，用「绝」靠近回到潭边的白鹿。',
   lead:'白鹿颈边留着青蜡，印纹与白桦驿站的货签相同。',
   body:'白鹿低头饮水。它颈边的绳印沾着一小片青蜡，压在蜡上的白桦枝纹，你曾在白桦驿站的货签上见过。'}
};
const newDeerCase = () => ({phase:'offer', notes:[], ending:null, revisited:false, freight:newFreight(), harbor:'pending'});
const knowsDeerCart = notes => notes.includes('bell')||notes.includes('wreck')&&notes.includes('witness');

function restoreDeerCase(data, stage){
 if(!data || !['offer','search','unseal','report','closed'].includes(data.phase)){
   // Preserve an unfinished original quest. Completed saves can play the new case.
   return stage>0&&stage<5?null:newDeerCase()
 }
 const notes = Object.keys(deerEvidence).filter(key=>Array.isArray(data.notes)&&data.notes.includes(key));
 const ending = Object.hasOwn(deerEndings,data.ending)?data.ending:null;
 let phase = data.phase;
 if(['report','closed'].includes(phase)&&!ending)phase='search';
 if(phase==='unseal'&&!knowsDeerCart(notes))phase='search';
 const revisited=phase==='closed'&&data.revisited===true;
 const freight=restoreFreight(data.freight,revisited);
 return {phase, notes, ending:['report','closed'].includes(phase)?ending:null, revisited, freight, harbor:restoreHarborCase(data.harbor,freight.confirmed,ending)}
}
function deerCaseActive(){
 return P.deerCase&&P.deerCase.phase!=='closed'
}
function deerCanBeApproached(){
 return P.deerCase ? P.deerCase.ending==='rescue'||P.deerCase.harbor==='complete' : P.stage===3
}
function trackDeerRevisit(){
 const story=P.deerCase;
 if(story?.phase!=='closed'||story.revisited)return;
 if(story.ending==='rescue')travel(lookout,'回访 · 白鹿潭');
 else travel(xy(847,645),'回访 · 白桦驿站')
}
function deerCaseGoal(){
 const {phase,notes}=P.deerCase;
 if(phase==='offer'||phase==='report')return returnPoint;
 if(phase==='unseal')return deerCaseSites.cartFront;
 // Guide players to the bridge. The journal carries the search beyond it.
 if(!knowsDeerCart(notes))return deerCaseSites.bridge;
 return null
}
function deerCaseMission(){
 const {phase,notes}=P.deerCase;
 if(phase==='offer')return ['白鹿失踪案','找领航员澄'];
 if(phase==='report')return ['白鹿失踪案','回港交付'];
 if(phase==='unseal')return ['白鹿失踪案','解开车上念笼'];
 if(A.enemy?.id===bellSpiritId)return ['磨坊西南的拦截',A.enemy.exposed>0?'趁铃灵显形攻击':'绕开震波'];
 if(A.caseWatch>0)return ['草垛后的交易','保持「绝」'];
 if(!knowsDeerCart(notes))return ['磨坊西桥',distance(P,deerCaseSites.bell)<13?'用「凝」查桥铃':'去磨坊西桥'];
 return ['磨坊西南的篷车','查手记或接近篷车']
}
function followDeerCase(){
 if(A.enemy?.id===bellSpiritId){tell('闪过震波，再趁铃灵显形出手');return}
 const dest=deerCaseGoal();
 if(!dest){openMenu('caseNotes');return}
 if(dest===deerCaseSites.bridge&&distance(P,deerCaseSites.bell)<13){
   tell('铃声一响，看看东岸。靠近桥铃用「凝」。');return
 }
 if(dest===deerCaseSites.cartFront&&distance(P,dest)<5){interact();return}
 if(dest===returnPoint&&distance(P,dest)<1.2){interact();return}
 travel(dest,dest.name||deerCaseMission()[0])
}
function recordDeerEvidence(key){
 const notes=P.deerCase.notes;
 if(!notes.includes(key)){
   notes.push(key);sound('find');saveGame()
 }
}
function scanDeerCase(){
 if(P.deerCase?.phase!=='search'||distance(P,deerCaseSites.bell)>=13)return false;
 const {bell,decoy}=deerCaseSites;
 recordDeerEvidence('bell');
 effect('track',bell,2.8,{toward:decoy});
 tell('桥铃上缠着念丝，线连向磨坊西南的篷车。',4);
 return true
}
function deerCaseAction(){
 if(!P.deerCase||A.spar||A.drill||A.enemy)return '';
 const {phase,notes,ending}=P.deerCase;
 if(phase==='closed'){
   if(ending==='witness'&&distance(P,birchCourier)<7.5)return 'revisitCourier';
   if(ending==='rescue'&&distance(P,den)<7)return 'revisitDeer';
   return ''
 }
 if((phase==='offer'||phase==='report')&&distance(P,people[0])<7.5){
   return phase==='offer'?'accept':'report'
 }
 if(phase==='unseal'&&distance(P,deerCaseSites.cartFront)<5)return 'unseal';
 if(phase!=='search')return '';
 if(distance(P,deerCaseSites.wreck)<5.5)return 'wreck';
 if(distance(P,millWitness)<7.5)return 'witness';
 if(!knowsDeerCart(notes))return '';
 if(distance(P,deerCaseSites.cover)<5)return A.caseWatch>0?'stop':'listen';
 if(distance(P,deerCaseSites.cartFront)<5)return 'intercept';
 return ''
}
function finishDeerRoute(ending){
 Object.assign(P.deerCase,{phase:'report',ending});
 A.caseWatch=0;A.quiet=false;cancel();saveGame();
 say(...deerEndings[ending])
}
function interactDeerCase(){
 const action=deerCaseAction();
 if(!action)return false;
 const story=P.deerCase;
 switch(action){
  case 'accept':
   story.phase='search';cancel();
   say('白鹿失踪案','货主说白鹿在磨坊西桥撞翻了他的车。澄请你先查清楚，再决定怎么处理。西桥是从港口去磨坊时过的第一座桥。');break;
  case 'wreck':
   recordDeerEvidence('wreck');cancel();
   say('桥西 · 两组车辙',deerEvidence.wreck[1]);break;
  case 'witness':
   recordDeerEvidence('witness');cancel();
   say('麦婆婆',deerEvidence.witness[1]);break;
  case 'listen':
   if(!A.quiet){tell('先用「绝」藏住气息，再从草垛后监听');break}
   cancel();A.caseWatch=3.5;tell('两人压低了声音。留在草垛后，等买家亮出货签。',3.5);break;
  case 'stop':
   A.caseWatch=0;tell('你离开了交易的监听处');break;
  case 'intercept':
   if(A.quiet){tell('解除「绝」再从车前拦截');break}
   cancel();clearStrike();
   A.enemy=spawnSpirit(deerCaseSites.guard);
   tell('买家退入草丛。避开铃灵的震波，等它显形！',4);break;
  case 'unseal':
   finishDeerRoute('rescue');break;
  case 'revisitDeer':
  case 'revisitCourier': {
   if(action==='revisitDeer'&&!settleNearDeer())break;
   const {title,body}=deerRevisits[story.ending];
   if(!story.revisited){story.revisited=true;sound('find')}
   cancel();say(title,body);break
  }
  case 'report': {
   const earned=P.stage!==5;
   story.phase='closed';P.stage=5;cancel();sound('card');
   const [title,report]=deerEndings[story.ending];
   say(title,report,earned?'指定卡  001  ·  白鹿之约　／　靛蓝旅装':'调查记录已写入猎人手记');break
  }
 }
 return true
}
function updateDeerCase(dt){
 if(P.sound&&P.deerCase?.phase==='search'&&A.time%4.8<dt&&distance(P,deerCaseSites.bell)<23)sound('bell');
 if(!A.caseWatch)return;
 if(!A.quiet||distance(P,deerCaseSites.cover)>=5||A.enemy){
   A.caseWatch=0;tell('听不清了。回草垛后重新监听。');return
 }
 A.caseWatch=max(0,A.caseWatch-dt);
 if(!A.caseWatch)finishDeerRoute('witness')
}
function defeatBellSpirit(){
 P.deerCase.phase='unseal';
 tell('铃灵已散开，走到车旁解开念笼',4);
 sound('find');saveGame()
}
