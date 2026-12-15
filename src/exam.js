// Tide Isle's hunter exams after the harbor case.
const examTrail=xy(395,662);
const examStone=xy(414,637);
const examReport=xy(351,740);
const oathStart=xy(380,725),oathCheck=xy(377,704),oathSeal=xy(377,690);
const examDispatch=xy(403,738),examRelay=xy(377,695),examFinish=xy(457,748);
const examRushLimit=6;
const examResults={direct:'原封直送',witnessed:'北路换封'};
const echoPlaque=xy(582,750),echoCenter=xy(589,757);
const echoRadius=11.5;
const echoWaves=[
 {...echoCenter,shape:'ring',inner:4.4,r:echoRadius,duration:2.3,mark:'空心环',hint:'留在内圈'},
 {...echoCenter,shape:'lane',a:PI/2,dx:0,dy:1,start:-echoRadius,end:echoRadius,width:2.8,duration:1.8,mark:'直纹',hint:'向两侧避开'},
 {...echoCenter,shape:'disc',r:6.8,duration:1.8,mark:'实心圆',hint:'走向外圈'}
];
const echoResults={scouted:'读碑应阵',observed:'临场应阵'};
const echoMarks=echoWaves.map(wave=>wave.mark).join(' → ');
const examActions={enroll:'报名猎人预选',trace:'查看风铃路标',claim:'领取辨痕考印',submit:'交验考印',
 oathStart:'开始守约',oathCheck:'验中途旗',oathSeal:'领取守约考印',oathLocked:'查看守约规则',report:'到考务牌报到',rules:'查看正式考试公告',
 dispatch:'选择送签路线',relay:'验印换封',handover:'交验封签',finishRules:'查看交验条件',echoRead:'查看听石牌',echoStart:'开始听石过阵'};
const newExam=()=>({phase:'offer',read:false,seen:false,seal:null,route:'trace',reported:false,delivery:null,
 echo:{read:false,clue:false,result:null},pair:null,licensed:false});
function restoreExam(data,eligible){
 if(!eligible||!['offer','search','earned','passed'].includes(data?.phase))return newExam();
 const seal=data.seal==='oath'?'oath':data.seal==='trace'&&data.seen===true?'trace':null;
 if(['earned','passed'].includes(data.phase)&&!seal)return newExam();
 const reported=data.phase==='passed'&&data.reported===true;
 const delivery=reported&&['relay','countersealed','direct','witnessed'].includes(data.delivery)?data.delivery:null;
 const echoRead=Object.hasOwn(examResults,delivery)&&data.echo?.read===true;
 const echoClue=echoRead&&data.echo.clue===true;
 const echoResult=echoRead&&(data.echo.result==='observed'||echoClue&&data.echo.result==='scouted')?data.echo.result:null;
 const pair=echoResult&&['first','second','verified','passed'].includes(data.pair)?data.pair:null;
 return {phase:data.phase,read:data.phase!=='offer'&&data.read===true,seen:data.phase!=='offer'&&data.seen===true,
   seal:['earned','passed'].includes(data.phase)?seal:null,route:data.route==='oath'?'oath':'trace',reported,
   delivery,echo:{read:echoRead,clue:echoClue,result:echoResult},
   pair,licensed:pair==='passed'&&data.licensed===true}
}
function examUnlocked(){return P.deerCase?.harbor==='complete'}
function examRunning(){return examUnlocked()&&['search','earned'].includes(P.exam.phase)}
function echoUnlocked(){return Object.hasOwn(examResults,P.exam.delivery)}
function echoActive(){return echoUnlocked()&&P.exam.echo.read&&!P.exam.echo.result}
function echoZone(){return A.echoTrial?echoWaves[A.echoTrial.index]:null}
function examCourseActive(){return P.exam.reported&&!echoUnlocked()}
function examDestination(){
 const {phase,seen,read,reported,delivery}=P.exam;
 if(phase==='passed'){
   if(!reported)return {point:examReport,name:'前往报到'};
   if(pairUnlocked())return pairDestination();
   if(echoUnlocked())return P.exam.echo.read?{point:echoCenter,name:'前往石坪阵心'}:{point:echoPlaque,name:'前往西坪听石牌'};
   if(A.examRush>0||delivery==='countersealed')return {point:examFinish,name:'前往南桥西桥头'};
   if(delivery==='relay')return {point:examRelay,name:'前往北路换封台'};
   return {point:examDispatch,name:'前往领签处'}
 }
 if(phase==='offer'||phase==='earned')return {point:returnPoint,name:phase==='offer'?'前往报名':'回港交卷'};
 if(P.exam.route==='oath'){
   if(!A.examOath)return {point:oathStart,name:'前往系铃柱'};
   if(!A.examOath.checked)return {point:oathCheck,name:'前往中途旗'};
   return {point:oathSeal,name:'前往取印柱'}
 }
 return seen||read?{point:examStone,name:'查看山道石碑'}:{point:examTrail,name:'风铃坡 · 看路标'}
}
function selectExamRoute(route){
 if(!examRunning()||P.exam.phase!=='search')return;
 if(route!==P.exam.route){A.examOath=null;P.exam.route=route;saveGame()}
 trackExam()
}
function trackExam(){
 if(!examUnlocked()||P.exam.licensed)return;
 if(A.echoTrial){closeMenu();tell('看脚下预警，在震波落下前走进安全区。');return}
 if(A.examRush>0){closeMenu();tell('手动沿东南小路去南桥西桥头，靠近交签。');return}
 const {point,name}=examDestination();
 if(distance(P,point)<2){
   closeMenu();
   if(examAction()==='echoStart')tell('到阵心按「调查」开始过阵。');
   else if(examAction())interact();else tell(examText());
 }else travel(point,name)
}
function examText(){
 const {phase,seen,read,reported,delivery}=P.exam;
 if(phase==='offer')return '回晴帆港找澄报名';
 if(phase==='earned')return '带考印回晴帆港交卷';
 if(phase==='passed'){
   if(!reported)return '已通过预选 · 前往报到';
   if(pairUnlocked())return pairText();
   if(A.echoTrial)return '第 '+(A.echoTrial.index+1)+' 响 · '+echoZone().hint;
   if(echoActive())return '到阵心开始过阵';
   if(echoUnlocked())return '第一场通过 · '+examResults[delivery];
   if(A.examRush>0)return A.examRush.toFixed(1)+' 秒 · 南桥交签';
   if(delivery==='relay')return '去北路换封台验印';
   if(delivery==='countersealed')return '带副封签去南桥西桥头';
   return '到东路领签处选路线'
 }
 if(P.exam.route==='oath')return !A.examOath?'到系铃柱开「绝」':A.examOath.checked?'保持「绝」到取印柱':'保持「绝」验中途旗';
 if(seen)return '调查山道上的石碑';
 if(read)return '到石碑旁用「凝」';
 return '到风铃坡读路标'
}
function examAction(){
 if(!examUnlocked()||A.echoTrial)return '';
 const pair=pairAction();if(pair)return pair;
 const {phase,seen}=P.exam;
 if(phase==='passed'&&distance(P,examReport)<4.5)return P.exam.reported?'rules':'report';
 if(echoUnlocked()&&distance(P,echoPlaque)<4.5)return 'echoRead';
 if(echoActive()&&distance(P,echoCenter)<3.5)return 'echoStart';
 if(examCourseActive()){
   if(distance(P,examDispatch)<4.5)return 'dispatch';
   if(P.exam.delivery==='relay'&&distance(P,examRelay)<4.5)return 'relay';
   if(distance(P,examFinish)<4.5)return A.examRush>0||P.exam.delivery==='countersealed'?'handover':'finishRules';
 }
 if(phase==='offer'||phase==='earned'){
   if(distance(P,people[0])<7.5)return phase==='offer'?'enroll':'submit';
 }
 if(phase==='search'){
   if(distance(P,oathStart)<4.5)return 'oathStart';
   if(distance(P,oathCheck)<4.5)return A.examOath?'oathCheck':'oathLocked';
   if(distance(P,oathSeal)<4.5)return A.examOath?.checked?'oathSeal':'oathLocked';
   if(distance(P,examTrail)<6)return 'trace';
   if(seen&&distance(P,examStone)<5)return 'claim';
 }
 return ''
}
function scanExam(){
 if(echoActive()&&!A.echoTrial&&distance(P,echoPlaque)<6){
   if(!P.exam.echo.clue){P.exam.echo.clue=true;saveGame();sound('find')}
   tell('拓出三道念痕：'+echoMarks+'。',4);return true
 }
 if(!examUnlocked()||P.exam.phase!=='search'||distance(P,examStone)>=8)return false;
 if(!P.exam.seen||P.exam.route!=='trace'){P.exam.seen=true;P.exam.route='trace';sound('find');saveGame()}
 tell('朝向山上的浅刻痕会回应「凝」。现在可调查石碑。',3.8);
 return true
}
function interactExam(){
 const action=examAction();
 if(!action)return false;
 cancel();
 if(Object.hasOwn(pairActions,action)){
   interactPairExam(action);
 }else if(action==='enroll'){
   P.exam.phase='search';
   say('猎人考试 · 岛上预选','预选只验一枚考印。到风铃坡用「凝」辨痕，或从北路系铃柱起步，全程用「绝」通过中途旗。去手记选择路线。');
 }else if(action==='trace'){
   P.exam.read=true;P.exam.route='trace';
   say('风铃坡的预选路标','顺上坡主路到石碑。背向港口那一面有浅刻痕，用「凝」确认考印后才能取印。');
 }else if(action==='oathStart'){
   P.exam.route='oath';
   if(!A.quiet){saveGame();tell('先开「绝」。沿旗绳前行，到中途旗验记，再去取印柱。')}
   else{A.examOath={checked:false};saveGame();tell('守约开始。开启「绝」走中途旗，离开旗绳或解除「绝」须从头再来。',4)}
 }else if(action==='oathCheck'){
   if(A.quiet){A.examOath.checked=true;sound('find');tell('已验过中途旗。维持「绝」，走到取印柱。')}
   else breakExamOath()
 }else if(action==='oathLocked'){
   tell('从系铃柱开始守约，经过中途旗后才可取印。');
 }else if(action==='claim'||action==='oathSeal'){
   const oath=action==='oathSeal';
   if(oath&&!A.quiet){breakExamOath();return true}
   const route=oath?'oath':'trace';
   Object.assign(P.exam,{phase:'earned',seal:route,route});A.examOath=null;sound('card');
   say(oath?'守约考印':'辨痕考印',oath?'取印柱的铃静着。你按规则全程保持了「绝」，可以带考印回晴帆港。':'念痕亮过一瞬，石碑侧面弹出一枚考印。带回晴帆港交给澄。',oath?'考印 · 守约':'考印 · 辨痕');
 }else if(action==='submit'){
   P.exam.phase='passed';sound('card');
   const route=P.exam.seal==='oath'?'守约':'辨痕';
   say('岛上预选通过','澄在名册记下了你的'+route+'路线。下一场的考务牌在出港北路。可从手记前往报到。','猎人考试 · 预选通过记录');
 }else if(action==='report'||action==='rules'){
   P.exam.reported=true;
   if(action==='report')sound('card');
   say('正式考试 · 南桥送签','你已在名册报到。到东路领签处选路线。可赶在原封失效前直送，或先去北路换封台验印，再带副封签去南桥。');
 }else if(action==='dispatch'){
   openMenu('examDispatch');
 }else if(action==='relay'){
   P.exam.delivery='countersealed';sound('find');
   say('北路换封台','换封员对过号，把副封签交给你。现在可沿路去南桥西桥头交验。','副封签');
 }else if(action==='handover'){
   P.exam.delivery=A.examRush>0?'direct':'witnessed';A.examRush=0;sound('card');
   say('第一场通过','名册已记下「'+examResults[P.exam.delivery]+'」。下一场在回声石阵西坪。可从手记前往听石牌，先勘察地形。','猎人考试 · 南桥送签');
 }else if(action==='finishRules'){
   tell('需交原封签或副封签。先到东路领签处选路线。');
 }else if(action==='echoRead'){
   P.exam.echo.read=true;
   if(P.exam.echo.result){say('回声石阵 · 通过名册','监考员记下了你的路线：「'+echoResults[P.exam.echo.result]+'」。');return true}
   say('回声石阵 · 听石牌','到阵心开始过阵。三道震波落下时都要避开红区，也不能跨出金线。可先用「凝」读出顺序。');
 }else if(action==='echoStart'){
   A.echoTrial={index:0,remaining:echoWaves[0].duration,interval:0,scouted:P.exam.echo.clue};
   A.quiet=false;sound('bell');
   tell('第一响开始。站在安全区，别跨出石坪金线。');
 }
 return true
}
function chooseExamDelivery(route){
 if(A.menu!=='examDispatch'||examAction()!=='dispatch'||!['direct','relay'].includes(route))return;
 const direct=route==='direct';
 P.exam.delivery=direct?null:'relay';A.examRush=direct?examRushLimit:0;
 if(direct)A.quiet=false;
 closeMenu();saveGame();sound('bell');
 tell(direct?'沿东南小路到南桥西桥头，靠近后交签。':'先到北路换封台验印，再去南桥西桥头。');
}
function updateExamRush(dt){
 if(A.examRush<=0)return;
 A.examRush=max(0,A.examRush-dt);
 if(A.examRush===0){cancel();tell('原封已失效。回东路领签处重试，或改走北路。',4)}
}
function updateEchoExam(dt){
 const run=A.echoTrial;
 if(!run)return;
 if(distance(P,echoCenter)>echoRadius){
   A.echoTrial=null;cancel();tell('已踏出金线。回阵心重新开始。');return
 }
 if(run.interval>0){
   run.interval=max(0,run.interval-dt);
   if(run.interval===0)sound('bell');
   return
 }
 run.remaining-=dt;
 if(run.remaining>0)return;
 const zone=echoZone();
 effect('echoImpact',zone,.36,{zone});
 if(dangerAt(zone,P)){
   A.echoTrial=null;cancel();sound('hit');tell('这一响踩在红区。回阵心即可重试。');return
 }
 if(run.index+1===echoWaves.length){
   P.exam.echo.result=run.scouted?'scouted':'observed';A.echoTrial=null;cancel();sound('card');
   say('第二场通过','你以「'+echoResults[P.exam.echo.result]+'」过阵。第三场在白桦驿站南侧，可从手记前往。','猎人考试 · 听石过阵');return
 }
 run.index++;run.remaining=echoZone().duration;run.interval=.5;sound('find')
}
function breakExamOath(){
 if(!A.examOath)return false;
 A.examOath=null;cancel();tell('守约中断。回系铃柱重新开始。');return true
}
function updateExamOath(){
 if(A.examOath&&(!A.quiet||P.x<367||P.x>390||P.y<684||P.y>732))breakExamOath()
}
