// Two candidates operate paired seals at the White Birch station court.
const pairStations={
 first:{signal:xy(854,657),wait:xy(859,660),player:xy(865,658),mate:xy(872,662),quiet:false},
 second:{signal:xy(877,680),wait:xy(881,675),player:xy(872,675),mate:xy(883,681),quiet:true}
};
const pairGate=xy(880,690);
const pairRadius=1.65,pairHold=1.25;
const pairActions={pairMeet:'查看双印考规',pairSignal:'请阿禾站上踏印',pairVerify:'交验双印',
 licenseClaim:'领取岛内实务凭证',licenseRecord:'核对实务凭证'};

function pairUnlocked(){return !!P.exam.echo.result}
function pairActive(){return pairUnlocked()&&P.exam.pair!==null&&P.exam.pair!=='passed'}
function licensePending(){return P.exam.pair==='passed'&&!P.exam.licensed}
function pairStation(){return pairStations[P.exam.pair]}
function pairDestination(){
 if(licensePending())return {point:examReport,name:'回晴帆港登记实务资格'};
 if(P.exam.pair==='verified')return {point:pairGate,name:'前往双印验门'};
 const station=pairStation();
 if(!station)return {point:pairStations.first.signal,name:'前往驿站双印坪'};
 return A.examMate?.assigned?{point:station.player,name:'前往自己的踏印'}:{point:station.signal,name:'前往号旗'}
}
function pairText(){
 if(P.exam.pair==='verified')return '带双印去南面的验门';
 if(licensePending())return '三场通过 · 回港登记实务资格';
 if(P.exam.licensed)return '岛内实务资格已登记';
 if(!pairStation())return '到驿站双印坪看考规';
 if(!A.examMate?.assigned)return '到号旗旁和阿禾约位';
 if(A.examMate.ready&&pairStation().quiet&&!A.quiet)return '站上青印，保持「绝」';
 if(!A.examMate.ready)return '阿禾前往赭印，去踩青印';
 return '两人站稳，等踏印亮起'
}
function pairAction(){
 if(!pairUnlocked())return '';
 if(P.exam.pair==='passed'&&distance(P,examReport)<4.5)return P.exam.licensed?'licenseRecord':'licenseClaim';
 if(!P.exam.pair&&distance(P,pairStations.first.signal)<3.8)return 'pairMeet';
 if(P.exam.pair==='verified'&&distance(P,pairGate)<4)return 'pairVerify';
 const station=pairStation();
 return station&&distance(P,station.signal)<3.8?'pairSignal':''
}
function pairOccupies(point,plate){return distance(point,plate)<=pairRadius}
function orderExamMate(mate,point,assigned){
 const route=plan(mate,point);
 if(!route.length)return false;
 Object.assign(mate,{route,assigned,ready:false,held:0});
 A.examMate=mate;return true
}
function interactPairExam(action){
 const station=pairStation();
 if(action==='pairMeet'){
   P.exam.pair='first';
   say('猎人考试 · 双印同验','候考人阿禾说：「到号旗旁给我手势，我去踩赭印，你踩青印。两人要一起站稳。第二组的青印怕外泄的念，得用『绝』。」');
 }else if(action==='pairSignal'){
   if(A.examMate?.assigned){tell(pairText());return}
   const mate=A.examMate||{...station.wait,step:0,dir:1};
   if(orderExamMate(mate,station.mate,true)){sound('bell');tell('阿禾去赭印。请站上另一侧的青印。')}
   else tell('阿禾找不到落脚点，等他站稳再打手势。');
 }else if(action==='pairVerify'){
   P.exam.pair='passed';A.examMate=null;sound('card');
   say('第三场通过','验门亮起，阿禾和你的成绩一同入册。带着三场成绩回晴帆港北路的考务牌领取执照。','猎人考试 · 双印同验');
 }else if(action==='licenseClaim'){
   P.exam.licensed=true;P.licenseCase=newLicenseCase();sound('card');
   say('岛内实务资格登记','潮见岛考务员核验了三场实务成绩，并完成本地调查资格登记。正式猎人执照仍须通过猎人协会认可的考试。港北的委托公告已开放。','潮见岛实务凭证');
 }else if(action==='licenseRecord'){
   say('实务名册','潮见岛本地实务资格已登记，三场成绩与预选记录都在案；这不等同于猎人协会正式执照。');
 }
}
function updatePairExam(dt){
 const mate=A.examMate,station=pairStation();
 if(!mate||!station)return;
 if(!stepFieldWalker(mate,dt,13)){
   A.examMate=null;tell('这段路被挡住了，请回号旗重新约位。');return
 }
 if(!mate.assigned)return;
 mate.ready=!mate.route.length&&pairOccupies(mate,station.mate);
 const both=mate.ready&&pairOccupies(P,station.player)&&(!station.quiet||A.quiet);
 mate.held=both?mate.held+dt:0;
 if(mate.held<pairHold)return;
 cancel();sound('find');
 if(P.exam.pair==='first'){
   P.exam.pair='second';
   if(!orderExamMate(mate,pairStations.second.wait,false))A.examMate=null;
   tell('第一组已验记。去南侧号旗，第二组须保持「绝」。',4)
 }else{
   P.exam.pair='verified';A.examMate=null;
   tell('双印均已验记。去南面的验门交卷。',4)
 }
 saveGame()
}
