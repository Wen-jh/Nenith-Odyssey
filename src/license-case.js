// First association commission after receiving a Tide Isle hunter license.
const licenseBoard=xy(344,751),forestSign=xy(711,515),signOffcut=xy(699,521);
const forestRanger={repaired:xy(724,506),sealed:xy(693,504)};
const forestStops=[xy(729,488),xy(728,458)];
const forestWorkshop=xy(1036,507);
const forestAuditSites={ledger:xy(748,450),support:xy(756,463)};
const forestRubbing=[[0,-2],[-1,0],[2,1]];
const forestTools=[
 {name:'旧榫尺',slots:[[2,0],[0,0],[-1,2]]},
 {name:'柳柄凿',slots:[[2,0],[0,-1],[-1,2]]},
 {name:'平口刀',slots:[[2,0],[0,-1],[1,2]]}
];
const forestOutcomes={
 repaired:{name:'恢复路签',report:'岔口已经恢复指向，巡林员可直接通过。改签的手法已记下。'},
 sealed:{name:'封存假签',report:'假签和料片已入证物袋。巡林员改走外侧主路，协会将比对作坊的刀痕。'}
};
const licenseCaseActions={forestAccept:'接下路签委托',forestInspect:'调查苔光林路签',forestEvidence:'拾取刻槽料片',
 forestReport:'回报路签调查',forestReview:'查看协会回执',forestResult:'查看路签处置',forestTalk:'询问巡林员',
 escortStart:'和榆一起回巡',escortCheck:'核对路标',escortFinish:'领取巡林日志',
 workshop:'比对作坊刻槽',workshopReview:'查看作坊勘验',
 auditLedger:'核对便道料账',auditSupport:'检查便道地桩',auditSubmit:'交付便道复查',auditReview:'查看便道公告',...northRoadActions,...fogRescueActions};

const newForestAudit=()=>({ledger:false,support:false});
const newLicenseCase=()=>({phase:'offer',read:false,trace:false,evidence:false,result:null,revisit:'offer',audit:newForestAudit()});
function restoreLicenseCase(data,licensed){
 if(!licensed)return null;
 if(!['search','report','closed'].includes(data?.phase))return newLicenseCase();
 const read=data.read===true,trace=read&&data.trace===true,evidence=trace&&data.evidence===true;
 if(data.phase==='search')return {...newLicenseCase(),phase:'search',read,trace,evidence};
 const result=read&&(data.result==='repaired'||evidence&&data.result==='sealed')?data.result:null;
 if(!result)return newLicenseCase();
 const steps=result==='repaired'?['watching','checked']:['workshop'];
 const accepted=[...steps,'lead','audit','filed'];
 let revisit=data.phase==='closed'&&accepted.includes(data.revisit)?data.revisit:'offer';
 const audit=['audit','filed'].includes(revisit)?{
   ledger:data.audit?.ledger===true,support:data.audit?.support===true
 }:newForestAudit();
 if(revisit==='filed'&&!(audit.ledger&&audit.support))revisit='audit';
 return {phase:data.phase,read,trace,evidence,result,revisit,audit,northRoad:revisit==='filed'?restoreNorthRoad(data.northRoad):null}
}
function forestEscortLeg(){
 const dossier=P.licenseCase;
 if(dossier?.phase!=='closed'||dossier.result!=='repaired')return -1;
 return ['watching','checked'].indexOf(dossier.revisit)
}
function forestEscortOrigin(leg){return leg===0?forestRanger.repaired:forestStops[leg-1]}
function forestAuditVisible(){return ['lead','audit','filed'].includes(P.licenseCase?.revisit)}
function forestAuditReady(){return P.licenseCase?.revisit==='audit'&&P.licenseCase.audit.ledger&&P.licenseCase.audit.support}
function forestCaseActive(){return ['search','report'].includes(P.licenseCase?.phase)||forestEscortLeg()>=0||['workshop','audit'].includes(P.licenseCase?.revisit)}
function forestCanTrack(){
 const dossier=P.licenseCase;
 return !!dossier&&dossier.revisit!=='filed'
}
function forestCaseDestination(){
 const {phase,trace,evidence,result,audit}=P.licenseCase;
 if(phase==='offer'||phase==='report')return {point:licenseBoard,name:phase==='offer'?'前往协会告示':'回协会交付'};
 if(phase==='closed'){
   if(forestAuditReady())return {point:licenseBoard,name:'回协会提交复查'};
   if(forestAuditVisible())return audit.ledger?{point:forestAuditSites.support,name:'前往便道地桩'}:{point:forestAuditSites.ledger,name:'前往旧便道料棚'};
   if(result==='sealed')return {point:forestWorkshop,name:'前往琥珀市集作坊'};
   const leg=forestEscortLeg();
   if(leg>=0)return {point:A.forestGuide||forestEscortOrigin(leg),name:'前往巡林员榆的位置'};
   return {point:forestRanger.repaired,name:'前往苔光林回访'}
 }
 if(trace&&!evidence)return {point:signOffcut,name:'前往料片落点'};
 return {point:forestSign,name:'前往苔光林岔口'}
}
function forestCaseText(){
 const {phase,read,trace,evidence,result}=P.licenseCase;
 if(phase==='closed'){
   if(P.licenseCase.revisit==='filed')return northRoadText();
   if(forestAuditReady())return '料账与地桩已核对，回协会';
   if(forestAuditVisible())return P.licenseCase.audit.ledger?'查清便道地桩的状况':'带线索到旧便道料棚';
   if(result==='sealed')return '去市集作坊比对刻槽';
   if(forestEscortLeg()>=0)return A.forestGuide?.arrived?'到榆身边核对位置':'跟着榆沿北道回巡';
   return '前往苔光林回访巡林员'
 }
 if(phase==='offer')return '晴帆港的协会告示有新委托';
 if(phase==='report')return '把处置结果带回协会';
 if(evidence)return '带料片返回岔口选择处置';
 if(trace)return '沿西侧泥痕找刻槽料片';
 return read?'可修正路签，或用「凝」追证':'去苔光林调查倒挂的路签'
}
function forestCaseAction(){
 const dossier=P.licenseCase;
 if(!dossier)return '';
 const rescueAction=fogRescueAction();if(rescueAction)return rescueAction;
 const northAction=northRoadAction();if(northAction)return northAction;
 if(distance(P,licenseBoard)<4.4){
   if(dossier.phase==='offer')return 'forestAccept';
   if(dossier.phase==='report')return 'forestReport';
   if(dossier.phase==='closed')return forestAuditReady()?'auditSubmit':'forestReview';
 }
 if(forestAuditVisible()){
   if(dossier.revisit==='filed'){
     if(distance(P,forestAuditSites.support)<4.5||distance(P,forestAuditSites.ledger)<4.5)return 'auditReview';
   }else{
     if(distance(P,forestAuditSites.ledger)<4.5)return 'auditLedger';
     if(distance(P,forestAuditSites.support)<4.5)return 'auditSupport';
   }
 }
 if(dossier.phase==='closed'&&dossier.result==='sealed'&&distance(P,forestWorkshop)<4.4){
   return forestAuditVisible()?'workshopReview':'workshop'
 }
 if(distance(P,forestSign)<4.6){
   if(dossier.phase==='search')return 'forestInspect';
   if(dossier.result)return 'forestResult';
 }
 const leg=forestEscortLeg(),guide=A.forestGuide;
 if(leg>=0&&guide?.arrived&&distance(P,guide)<4.8)return leg===0?'escortCheck':'escortFinish';
 if(dossier.phase==='closed'&&dossier.result==='repaired'&&dossier.revisit==='offer'&&distance(P,forestRanger.repaired)<5)return 'escortStart';
 if(dossier.result&&leg<0&&(dossier.revisit!=='filed'||dossier.result==='sealed')&&distance(P,forestAuditVisible()&&dossier.result==='repaired'?forestStops[1]:forestRanger[dossier.result])<5)return 'forestTalk';
 if(dossier.phase==='search'&&dossier.trace&&!dossier.evidence&&distance(P,signOffcut)<4.2)return 'forestEvidence';
 return ''
}
function trackForestCase(){
 if(!forestCanTrack())return;
 const {point,name}=forestCaseDestination();
 if(distance(P,point)<2){closeMenu();if(forestCaseAction())interact();else tell(forestCaseText())}
 else travel(point,name)
}
function scanForestCase(){
 if(scanFogRescue())return true;
 if(scanNorthRoad())return true;
 const dossier=P.licenseCase;
 if(dossier?.phase!=='search'||!dossier.read||distance(P,forestSign)>=7)return false;
 dossier.trace=true;saveGame();sound('find');
 tell('牌背有新削刻留下的念痕，拖向西侧泥地。',4);return true
}
function interactForestCase(){
 const action=forestCaseAction();
 if(!action)return false;
 const dossier=P.licenseCase;
 cancel();
 if(action==='forestAccept'){
   dossier.phase='search';
   say('持照委托 · 倒挂的路签','苔光林的路签把巡林员引向了旧沟。去岔口查清楚。扶正路签可以恢复引路，找到改签的物证也可以封存原件。');
 }else if(action==='forestInspect'){
   dossier.read=true;openMenu('forestChoice');
 }else if(action==='forestEvidence'){
   dossier.evidence=true;sound('find');
   say('西侧泥地 · 刻槽料片','料片和牌背的新槽能拼合。这块牌经过重新削刻，单纯按回原处会抹掉木屑和刀痕。','证物 · 刻槽料片');
 }else if(action==='forestReport'){
   dossier.phase='closed';sound('card');
   say('协会 · 路签委托结案',forestOutcomes[dossier.result].report+' 手记里有复查去处。','协会回执 · '+forestOutcomes[dossier.result].name);
 }else if(action==='escortStart'){
   dossier.revisit='watching';
   say('苔光林 · 北道回巡','榆要沿重新开放的北道核对两处路标。跟在他十几步内，他会在每处停下，等你一起签认。');
 }else if(action==='escortCheck'){
   dossier.revisit='checked';A.forestGuide=null;
   say('北道 · 首道木桩','旧沟的牵引绳已经退开。榆在木桩上记下通过的位置，请你继续跟到坡脚的路牌。');
 }else if(action==='escortFinish'){
   dossier.revisit='lead';A.forestGuide=null;sound('card');
   say('北道 · 坡脚路牌','北道两处都已复核。榆把巡林日志交给你，上面记着一批写有「岔口便道」的木料。','巡林日志');
 }else if(action==='workshop'){
   dossier.revisit='workshop';A.forestTurn=0;A.forestHint='';openMenu('forestWorkshop');
 }else if(action==='workshopReview'){
   say('作坊 · 留档','三处刻槽都与柳柄凿的样板对上。该批木料发往苔光林岔口便道，领用人未填。');
 }else if(action==='auditLedger'||action==='auditSupport'){
   const ledger=action==='auditLedger';
   dossier.revisit='audit';dossier.audit[ledger?'ledger':'support']=true;
   const source=dossier.result==='repaired'?'巡林日志':'作坊勘验联';
   const finding=ledger?'料账上的批次与'+source+'一致。木料用于岔口便道，验收栏空着。':'便道入口有新木，下面却沿用了旧地桩。榆的北道在另一侧，能照常走。';
   say(ledger?'旧便道 · 料账':'旧便道 · 地桩',finding+(forestAuditReady()?' 两项齐了，回协会交付。':''));
 }else if(action==='auditSubmit'){
   dossier.revisit='filed';dossier.northRoad=restoreNorthRoad();sound('card');
   say('协会 · 便道复查归档','协会公告暂停使用旧便道，派榆在岔口引导行人走北道。料账与地桩记录随原案一起归档。','协会回执 · 便道复查');
 }else if(action==='auditReview'){
   say('旧便道 · 协会公告','旧便道暂停使用。北道照常通行，请沿榆核验过的路标走。');
 }else if(Object.hasOwn(fogRescueActions,action)){
   interactFogRescue(action);
 }else if(Object.hasOwn(northRoadActions,action)){
   interactNorthRoad(action);
 }else if(action==='forestTalk'){
   say('巡林员 · 榆','「'+(dossier.result==='repaired'?'箭头又对着正路了。我刚把下一班人送过岔口。':'原签留给协会查。我已把下一班人带上外侧主路。')+'」');
 }else{
   const extra=action==='forestReview'&&dossier.revisit==='filed'?' 旧便道复查也已归档。':'';
   say(action==='forestReview'?'协会 · 归档回执':'苔光林 · 岔口',forestOutcomes[dossier.result].report+extra);
 }
 return true
}
function turnedForestRubbing(turn){
 return forestRubbing.map(([x,y])=>[[x,y],[-y,x],[-x,-y],[y,-x]][turn])
}
function forestRubbingMatches(slots,turn){
 return turnedForestRubbing(turn).every(([x,y])=>slots.some(([sx,sy])=>x===sx&&y===sy))
}
function turnForestRubbing(delta){
 if(A.menu==='forestWorkshop'){A.forestTurn=(A.forestTurn+delta+4)%4;A.forestHint='';sound('menu')}
}
function checkForestRubbing(index){
 if(A.menu!=='forestWorkshop'||forestCaseAction()!=='workshop'||!forestTools[index])return;
 if(!forestRubbingMatches(forestTools[index].slots,A.forestTurn)){
   A.forestHint='有刻槽未对上。三个刻口都须落在同一格。';sound('menu');return
 }
 P.licenseCase.revisit='lead';sound('card');
 say('作坊 · 勘验联','三处都对上了。作坊主翻出柳柄凿的留样单：这批料发往苔光林岔口便道，领用人一栏空着。','作坊勘验联');
}
function updateForestEscort(dt){
 const leg=forestEscortLeg();
 if(leg<0)return;
 const origin=forestEscortOrigin(leg),stop=forestStops[leg];
 let guide=A.forestGuide;
 if(!guide){
   if(distance(P,origin)>14)return;
   const route=plan(origin,stop);
   if(!route.length)return;
   guide={...origin,route,step:0,dir:1,arrived:false,walking:false};A.forestGuide=guide
 }
 if(distance(P,guide)>14||guide.arrived){guide.walking=false;return}
 if(!stepFieldWalker(guide,dt,10)){
   A.forestGuide=null;tell('榆回到上一处路标，请在那里接应。');return
 }
 if(!guide.route.length){
   guide.arrived=true;guide.walking=false;sound('find');
   tell('榆停下来核对路标。到他身旁调查。')
 }
}
function chooseForestCase(result){
 const dossier=P.licenseCase;
 if(A.menu!=='forestChoice'||forestCaseAction()!=='forestInspect'||!Object.hasOwn(forestOutcomes,result))return;
 if(result==='sealed'&&!dossier.evidence){tell('先用「凝」查牌，再沿泥痕找物证。');closeMenu();return}
 dossier.phase='report';dossier.result=result;sound('find');
 say(forestOutcomes[result].name,forestOutcomes[result].report+' 回晴帆港的协会告示处交付。');
}
