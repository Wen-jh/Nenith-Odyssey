// Simulation has no render or DOM dependencies. Controls drive the same functions in tests and play.
const SAVE='gmzh.tide-isle.v1', RUN=19.5, QUIET=8.4, DASH_TIME=.18;
const den=xy(797,420),lookout={x:790.6,y:421.4,id:4},returnPoint={x:352.4,y:771.5,id:0};
const fresh=()=>({version:1,fighter:0,x:350,y:770,hp:100,energy:100,stage:0,found:[0],wins:[],seals:[],coat:0,sound:false,zoom:1,world:newWorldLog(),deerCase:newDeerCase(),exam:newExam(),licenseCase:null});
let P=fresh(),storageOK=true;
function restore(raw){
 let p=fresh();
 try{
  const a=JSON.parse(raw);
  if(a?.version!==1)return p;
  if(Number.isFinite(a.x)&&Number.isFinite(a.y)&&legal(a.x,a.y)){p.x=a.x;p.y=a.y}
  for(let k of ['stage','hp','energy','coat','zoom'])if(Number.isFinite(a[k]))p[k]=a[k];
  p.hp=clamp(p.hp,1,100);p.energy=clamp(p.energy,0,100);
  p.stage=clamp(floor(p.stage),0,5);p.zoom=clamp(p.zoom,.78,1.45);
  p.world=restoreWorldLog(a.world);
  p.deerCase=restoreDeerCase(a.deerCase,p.stage);
  p.exam=restoreExam(a.exam,p.deerCase?.harbor==='complete');
  p.licenseCase=restoreLicenseCase(a.licenseCase,p.exam.licensed);
  if(p.deerCase?.phase==='closed')p.stage=5;
  for(let [key,list] of [['wins',trials],['seals',caches],['found',sites]]){
    if(Array.isArray(a[key]))p[key]=list.filter(s=>a[key].includes(s.id)).map(s=>s.id)
  }
  if(!p.found.includes(0))p.found.unshift(0);
  if(![0,1,2,3].includes(p.coat)||!unlocked(p,p.coat))p.coat=0;
  p.fighter=[0,1,2,3].includes(a.fighter)?a.fighter:0;
  p.sound=a.sound===true
 }catch{}
 return p
}
function unlocked(p,i){return i===0||i===1&&p.stage===5||i===2&&p.seals.length===3||i===3&&p.wins.length===3}
function saveGame(){if(whaleActive){whaleSave();return}if(typeof A!=='undefined'&&(A.drill||A.spar||A.down))return;try{localStorage.setItem(SAVE,JSON.stringify(P));storageOK=true}catch{storageOK=false}}
try{P=restore(localStorage.getItem(SAVE))}catch{storageOK=false}
const model=()=>({...fastClock(),spar:0,page:0,down:0,result:'',elapsed:0,evades:0,comboClock:0,time:0,camX:P.x,camY:P.y,dx:0,dy:1,phase:0,gait:0,stance:0,pace:1,moving:0,quiet:false,worldPage:0,worldSurveyStep:0,canonPage:0,canonPlace:0,
 pet:{...nearest(P.x-4.8,P.y+1.7),dir:1,moving:0},crumbs:[],route:[],target:null,waypoint:'',message:'',toast:0,
 scan:0,fx:[],chain:0,dash:0,dashCD:0,gonDodge:null,hurt:0,regen:0,alarm:0,enemy:null,aim:0,caseWatch:0,freightOpen:0,harborTail:null,harborCut:0,
 menu:'',dialog:null,freightHint:'',dowsing:null,selected:1,saveClock:0,area:0,joy:null,keys:new Set(),pressed:false,focus:null,examOath:null,examRush:0,echoTrial:null,examMate:null,forestGuide:null,forestTurn:0,forestHint:'',northEscort:null,fogEscort:null,fogCrew:null,fogPatrol:null});
let A=model();
function fieldBodyScale(){return A.drill||A.spar?1:.55}
function fieldBeastScale(){return A.drill||A.spar?1:.82}
let audioContext;
function sound(kind){
 if(!P.sound||typeof AudioContext==='undefined')return;
 try{
  audioContext??=new AudioContext();
  if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
  const notes=({find:[587,740,880],card:[523,659,784,1047],scan:[740,987],hit:[169,98],dash:[310],menu:[550],bell:[1047,1568]})[kind]||[440];
  notes.forEach((freq,i)=>{
   let ac=audioContext,osc=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.095;
   osc.type=kind==='hit'?'triangle':'sine';osc.frequency.value=freq;g.gain.setValueAtTime(.001,t);
   g.gain.exponentialRampToValueAtTime(.063,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.4);
   osc.connect(g).connect(ac.destination);osc.start(t);osc.stop(t+.41)
  })
 }catch{}
}
function tell(msg,d=2.6){A.message=msg;A.toast=d}
function cancel(){A.route=[];A.target=null;A.waypoint=''}
function travel(dest,name=''){
 if(A.drill||A.down||A.result)return false;
 if(A.act)clearStrike();
 let r=plan(P,dest);
 if(!r.length){tell('那边没有落脚处，换个位置吧');return false}
 A.route=r;A.target=r.at(-1);A.waypoint=name;A.toast=0;A.menu='';return true;
}
const closest=(a,p=P)=>a.reduce((u,v)=>!u||distance(p,v)<distance(p,u)?v:u,null);
function goal(){
 if(A.harborTail||harborLampHint())return null;
 if(deerCaseActive())return deerCaseGoal();
 if(fogRescueActive())return fogRescueDestination().point;
 if(northRoadActive())return northRoadDestination().point;
 if(forestCaseActive())return forestCaseDestination().point;
 if(A.echoTrial)return null;
 if(examRunning()||examCourseActive()||echoActive()||pairActive()||licensePending())return examDestination().point;
 if(P.stage<3)return sites[P.stage+1];
 if(P.stage===3)return A.quiet?lookout:sites[4];
 if(P.stage===4)return returnPoint;
 return closest(sites.filter(s=>!P.found.includes(s.id)))||closest(caches.filter(s=>!P.seals.includes(s.id)))||closest(trials.filter(s=>!P.wins.includes(s.id)))
}
function mission(){
 if(A.harborTail)return ['中栈桥接应',distance(P,A.harborTail)>12?'保持「绝」，跟近几步':'保持「绝」，留出距离'];
 const lampHint=harborLampHint();if(lampHint)return ['东栈桥验灯',lampHint];
 if(deerCaseActive())return deerCaseMission();
 if(fogRescueActive())return [fogRescueCase().shift?'雾班交接':'雾线求援',fogRescueDestination().name];
 if(northRoadActive())return [northRoadCase().delivered?'医棚追加补给':northRoadCase().route?'北道护送':'北道试行',northRoadText()];
 if(forestCaseActive())return [P.licenseCase.phase==='closed'?'苔光林回访':'倒挂的路签',forestCaseText()];
 if(examRunning())return ['猎人考试预选',examText()];
 if(examCourseActive())return ['南桥送签',examText()];
 if(echoActive())return ['听石过阵',examText()];
 if(pairActive())return ['双印同验',examText()];
 if(licensePending())return ['岛内实务资格',examText()];
 const s=goal(),d=s?distance(P,s):0;
 if(P.stage<3)return [s.name+'的蹄印',d<=14?'开启「凝」辨认足迹':'前往'+s.name];
 if(P.stage===3)return ['白鹿潭的访客',!A.quiet?(d<24?'开启「绝」隐去气息':'前往白鹿潭'):d<3?'观察白鹿':'保持「绝」接近白鹿'];
 if(P.stage===4)return ['带回白鹿的消息',distance(P,people[0])<7.5?'与领航员对话':'回晴帆港交付'];
 if(!s)return ['全岛踏查完成','翻开猎人手记'];
 if(P.found.length<sites.length)return ['全岛踏查  '+P.found.length+'/14','探索'+s.name];
 if(P.seals.length<3)return ['藏印  '+P.seals.length+'/3','在'+sites[s.id].name+'用「凝」'];
 return ['念兽试炼  '+P.wins.length+'/3','挑战'+sites[s.id].name+'的念兽']
}
function follow(){
 if(A.route.length){cancel();return}
 if(A.harborTail){tell('保持「绝」，和接货人留出几步距离。');return}
 const lampHint=harborLampHint();if(lampHint){tell(lampHint);return}
 if(deerCaseActive()){followDeerCase();return}
 if(fogRescueActive()){trackFogRescue();return}
 if(northRoadActive()){trackNorthRoad();return}
 if(forestCaseActive()){trackForestCase();return}
 if(examRunning()||examCourseActive()||echoActive()||pairActive()||licensePending()){trackExam();return}
 const s=goal();if(!s){openMenu('book');return}
 if(P.stage===5&&P.found.length===14){
    if(P.seals.length<3&&distance(P,s)<20){tell('附近有一道藏印，开启「凝」找到它');return}
    if(P.seals.length===3&&distance(P,s)<9){tell('长按「击」出招，见红圈用「疾」躲避');return}
 }
 if(P.stage===3&&!A.quiet&&distance(P,s)<16){tell('按 Z 或点「绝」，收敛气息再靠近');return}
 if(P.stage<3&&distance(P,s)<14){tell('按 G 或点「凝」，观察这片地面');return}
 if((P.stage===4&&distance(P,people[0])<7.5)||(P.stage===3&&A.quiet&&distance(P,s)<3)){interact();return}
 travel(s,s.name||mission()[0])
}
function effect(kind,o,duration,data={}){
 A.fx.push({kind,x:o.x,y:o.y,t:0,duration,...data})
}
function scan(){
 if(A.act)return;
 if(A.scan>4.4)return;
 if(P.energy<12){tell('念量不足，稍等片刻');return}
 P.energy-=12;A.scan=5;A.quiet=false;sound('scan');effect('scan',P,1.2);
 if(breakExamOath())return;
 if(scanExam()||scanForestCase()||scanHarborLamp()||scanDeerCase()||scanFreight())return;
 if(!P.deerCase&&P.stage<3&&distance(P,sites[P.stage+1])<=14){
  if(A.target&&distance(A.target,sites[P.stage+1])<1)cancel();
  const s=sites[P.stage+1];P.stage++;
  effect('track',s,5,{toward:sites[P.stage+1]});
  tell(['','蹄印 1 / 3　穿过木桥，向磨坊去','蹄印 2 / 3　潮湿的苔藓指向东北','蹄印 3 / 3　到白鹿潭后开启「绝」'][P.stage],3.8);
  sound('find');saveGame();return
 }
 let cache=closest(caches.filter(a=>!P.seals.includes(a.id)));
 if(cache&&distance(cache,P)<20){
  P.seals.push(cache.id);effect('loot',cache,2.7);sound('card');saveGame();
  tell(P.seals.length<3?'发现藏印　'+P.seals.length+' / 3':'集齐藏印　朱红旅装已解锁');return
 }
 if(!P.deerCase&&P.stage===3)tell('白鹿容易受惊，用「绝」隐去气息');
 else tell('凝已展开　附近没有新的念痕',1.8)
}
function hush(){
 if(A.act)return;
 A.quiet=!A.quiet; A.scan=0;
 if(!A.quiet&&breakExamOath())return;
 if(A.quiet){A.dash=0;clearStrike()}
 tell(A.quiet?'绝　隐去气息，放轻脚步':'绝已解除',1.6);sound('menu')
}
function say(title,body,reward=''){
 openMenu('talk');A.dialog={title,body,reward}
}
function settleNearDeer(){
 if(A.alarm>0){tell('白鹿受惊了，稍等它平静');return false}
 if(!A.quiet){tell('先用「绝」隐去气息');return false}
 return true
}
function interact(){
 if(A.menu){closeMenu();return}
 if(A.drill||A.spar||A.enemy||A.down||A.result||A.echoTrial)return;
 if(interactForestCase()||interactExam()||interactHarborCase()||interactDeerCase()||interactFreight())return;
 if(!P.deerCase&&P.stage===3&&distance(P,den)<=7){
   if(!settleNearDeer())return;
   P.stage=4;cancel();A.quiet=false;sound('card');saveGame();
   say('白鹿的信任','它低下头，轻轻碰了碰你的额头。收好这片会发光的鹿角碎屑，回晴帆港把消息告诉澄。','鹿角碎屑');return
 }
 const p=closest(people);
 if(distance(p,P)<7.5){
   cancel();
   if(p===people[0]&&P.deerCase?.phase==='closed'){
     const [title,report]=deerEndings[P.deerCase.ending];say(title,report);return
   }
   if(p===people[0]&&!P.deerCase&&P.stage===4){
     P.stage=5;sound('card');saveGame();say('白鹿归林','「谢谢你留给它一片安静的林子。」澄把海蓝色外套和一张指定卡交到你手里。现在可以在手记里换装，继续寻找其余地标。','指定卡  001  ·  白鹿之约');return
   }
   say(p.name,worldFactionResponse(p.name,p===people[0]&&P.stage>=3?'林里的风停了。你也听见那声鹿鸣了吗？':p.line));return
 }
 const s=closest(sites);if(distance(P,s)<14){say(s.name,s.note);return}
 tell('靠近旅人或地标后再调查')
}
function promptText(){
 if(A.echoTrial)return '';
 const examPrompt=examAction();
 const casePrompt=licenseCaseActions[forestCaseAction()]||pairActions[examPrompt]||examActions[examPrompt]||harborActions[harborCaseAction()]||deerActions[deerCaseAction()]||freightActions[freightAction()];if(casePrompt)return casePrompt;
 if(!P.deerCase&&P.stage===3&&distance(P,den)<7)return '观察白鹿';
 let p=closest(people);if(distance(p,P)<7.5)return '对话 · '+p.name.split(' · ')[0];
 if(!P.deerCase&&P.stage<3&&distance(P,goal())<=14)return '';
 if(distance(P,closest(sites))<13)return '调查地标';
 return ''
}
function dash(){
 if(A.dashCD>0||A.menu||A.down||A.result||A.drill)return;
 if(A.act&&!(A.act.hit&&A.act.slot===-1))return;
 if(A.quiet){tell('「绝」状态下无法疾行');return}
 if(P.energy<15){tell('念量不足');return}
 const dir=input();
 A.gonDodge=captureGonDodge(dir);
 if(A.act){A.act=null;A.queue=null}
 const e=A.enemy;
 if(e?.lock&&e.wait<=.18&&dangerAt(e.lock,P)&&clear(e,P)){
    e.lock.evaded=true;chargeLink();A.evades++;A.dodgeTag=.88;effect('slip',P,.48,{who:P.fighter});sound('card')
 }
 P.energy-=15;cancel();A.dash=DASH_TIME;A.dashCD=.72;sound('dash');
 if(dir){A.dx=dir.x;A.dy=dir.y}
 effect('dash',P,.32,{dx:A.dx,dy:A.dy})
}
function input(){
 const k=A.keys;
 let x=+(k.has('d')||k.has('arrowright'))- +(k.has('a')||k.has('arrowleft'));
 let y=+(k.has('s')||k.has('arrowdown'))- +(k.has('w')||k.has('arrowup'));
 if(A.joy){x=A.joy.dx;y=A.joy.dy}
 let d=hypot(x,y);return d>.09?xy(x/d,y/d):null
}
function advance(p,x,y,slide=true){
 const n=ceil(hypot(x,y)/.23);
 for(let i=0;i<n;i++){
  let u=p.x+x/n,v=p.y+y/n;
  if(A.spar&&A.enemy&&hypot(u-A.enemy.home.x,v-A.enemy.home.y)>21)return false;
  if(legal(u,v)){p.x=u;p.y=v}
  else if(slide&&legal(u,p.y))p.x=u;
  else if(slide&&legal(p.x,v))p.y=v;
  else return false
 }
 return true
}
function stepFieldWalker(walker,dt,speed){
 const next=walker.route[0];
 walker.walking=false;
 if(!next)return true;
 const d=distance(walker,next),step=min(d,dt*speed);
 if(d>0){
   const dx=next.x-walker.x,dy=next.y-walker.y;
   if(abs(dx)>.02)walker.dir=Math.sign(dx);
   if(!advance(walker,dx*step/d,dy*step/d,false))return false;
   walker.step+=step*1.3;walker.walking=step>0
 }
 if(d<=step){walker.x=next.x;walker.y=next.y;walker.route.shift()}
 return true
}
function advanceStride(moved){
 A.phase+=moved*10*TAU/(fieldBodyScale()*roster[P.fighter].tall*(A.drill||A.spar?strideLength(A.dx,A.dy):fieldStrideLength(A.dx,A.dy)))
}
function updatePose(dt){
 // Keep locomotion physics immediate. Settle the last raised foot over a few frames.
 const toward=(x,target,d)=>x+clamp(target-x,-d,d);
 const running=A.moving&&!A.act&&!A.dash;
 A.gait=toward(A.gait,running?1:0,dt*(A.act?13:running?10:7.5));
 A.stance=toward(A.stance,(A.enemy||A.act||A.chainTime>0)&&!A.quiet&&!running?1:0,dt*(A.act?13:7))
}
function walkPlayer(dt){
 const before=xy(P.x,P.y),dir=A.act?null:input();if(dir)cancel();
 let step=(A.dash>0?52:A.quiet?QUIET:RUN)*dt;
 if(A.dash>0||dir){
   if(dir&&A.dash<=0){A.dx=dir.x;A.dy=dir.y}
   advance(P,A.dx*step,A.dy*step)
 }else while(A.route.length&&step>.00001){
   const q=A.route[0],d=distance(P,q);
   if(d<.0001){A.route.shift();continue}
   A.dx=(q.x-P.x)/d;A.dy=(q.y-P.y)/d;
   const k=min(step,d);
   // Exact endpoints prevent drift on the final approach to a bridge.
   if(!advance(P,A.dx*k,A.dy*k,false)){cancel();tell('前面有障碍，请重新选点');break}
   step-=k;
   if(d<=k+.00001){P.x=q.x;P.y=q.y;A.route.shift()}
 }
 if(!A.route.length&&A.target){cancel();saveGame()}
 let moved=distance(P,before);
 A.moving=moved>.001?1:0;if(A.dash<=0)advanceStride(moved);
 if(moved>.001){
  if(!A.crumbs.length||distance(A.crumbs.at(-1),P)>.4)A.crumbs.push(xy(P.x,P.y));
  if(A.crumbs.length>96)A.crumbs.splice(0,12)
 }
 if(A.spar){A.crumbs.length=0;return}
 let pet=A.pet;pet.moving=0;
 // Leave the line between fighter and spirit clear. Keep real foot contact
 // on the walk grid and continue to use the usual trail when the fight ends.
 if(A.enemy&&distance(P,A.enemy)<17){
   const dx=P.x-A.enemy.x,dy=P.y-A.enemy.y,len=hypot(dx,dy)||1;
   for(let off of [.32,-.32,.9,-.9]){
     const tx=P.x+(dx*cos(off)-dy*sin(off))*7.7/len;
     const ty=P.y+(dy*cos(off)+dx*sin(off))*7.7/len;
     if(!clear(pet,xy(tx,ty)))continue;
     const delta=hypot(tx-pet.x,ty-pet.y);
     if(delta>.24){
       const amount=min(1,dt*26/delta);
       advance(pet,(tx-pet.x)*amount,(ty-pet.y)*amount,false);
       pet.moving=1;pet.dir=tx>pet.x?1:-1
     }else pet.dir=dx<0?1:-1;
     A.crumbs.length=0;return
   }
 }
 while(A.crumbs.length&&distance(A.crumbs[0],pet)<.45)A.crumbs.shift();
 if(A.crumbs.length&&(distance(P,pet)>4.8||A.crumbs.length>16)){
   let q=A.crumbs[0],d=distance(q,pet),f=min(1,dt*27/d);
   if(!advance(pet,(q.x-pet.x)*f,(q.y-pet.y)*f)){
    let r=plan(pet,q);if(r.length>1)A.crumbs.unshift(...r.slice(0,-1));else if(!r.length)A.crumbs.shift()
   }
   if(abs(q.x-pet.x)>.1)pet.dir=q.x>pet.x?1:-1;
   pet.moving=1
 }
}
function cyclePace(){
 if(A.drill)A.pace=A.pace===1?.5:A.pace===.5?.25:1
}
function tick(dt){
 if(whaleActive){whaleTick(dt);return}
 if(A.drill)dt*=A.pace;
 if(A.menu==='fogRelayRead')A.fogReadTime=min(fogRelayEnd,A.fogReadTime+dt);
 if(A.menu)return;
 if(A.stop>0){A.stop=max(0,A.stop-dt);return}
 A.time+=dt;
 if(A.down||A.result){
   if(A.result==='won'){
     if(A.act&&(A.act.time+=dt)>=A.act.wind+A.act.end)A.act=null;
     for(const a of A.trail)a.age+=dt;
     A.trail=A.trail.filter(a=>a.age<.27)
   }
   for(let f of A.fx)f.t+=dt;
   A.fx=A.fx.filter(f=>f.t<f.duration);
   A.hurt=max(0,A.hurt-dt);A.camPunch=max(0,A.camPunch-dt);
   advanceResults(dt);return
 }
 for(let key of ['scan','dash','dashCD','toast','hurt','alarm','regen'])A[key]=max(0,A[key]-dt);
 combatStep(dt);
 P.energy=min(100,P.energy+dt*8);
 if(!A.regen&&!A.enemy&&!A.result)P.hp=min(100,P.hp+dt*5);
 if(!A.drill&&!A.result)walkPlayer(dt);

 updateEnemies(dt);updatePose(dt);updateGonMotion(dt);
 for(let fx of A.fx)fx.t+=dt;A.fx=A.fx.filter(fx=>fx.t<fx.duration);
 if(A.drill)return;
 if(A.spar){
   const e=A.enemy||P;
   const f=1-Math.exp(-dt*8);
   const extra=max(0,abs(P.y-e.y)-3);
   A.focusTime=mix(A.focusTime,1/(1+extra*.041),f);
   A.camX=mix(A.camX,mix(P.x,e.x,.45),f);
   A.camY=mix(A.camY,mix(P.y,e.y,.45),f);
   return
 }
 if(A.down)return;
 worldTick(dt);
 updateDeerCase(dt);
 updateFreight(dt);
 updateHarborCase(dt);
 updateExamOath();
 updateExamRush(dt);
 updateEchoExam(dt);
 updatePairExam(dt);
 updateForestEscort(dt);
 updateNorthEscort(dt);
 updateFogRescue(dt);
 if(deerCanBeApproached()&&!A.quiet&&distance(P,den)<9){
  if(!A.alarm)tell('白鹿受到惊吓　开启「绝」并稍候');
  A.alarm=2.8
 }
 const s=closest(sites);A.area=s.id;
 if(distance(P,s)<14&&!P.found.includes(s.id)){
   P.found.push(s.id);if(!A.enemy)tell('发现  '+s.name+'　'+P.found.length+' / 14');sound('find');saveGame()
 }
 if((A.saveClock+=dt)>4){saveGame();A.saveClock=0}
 A.focusTime=mix(A.focusTime,A.enemy?1:0,1-Math.exp(-dt*4));
 let f=1-Math.exp(-dt*9);
 A.camX=mix(A.camX,P.x+A.dx*A.moving*2.1,f);A.camY=mix(A.camY,P.y+A.dy*A.moving*2.1,f);
}
function release(){A.buffer=0;A.keys.clear();A.queue=null;A.joy=null;A.pressed=false}
function openMenu(name){
 release();A.menu=name;
 if(name==='map'){const dest=goal();A.dowsing=null;A.selected=dest?dest.id??closest(sites,dest).id:A.area}
 if(name==='fieldGuide')A.worldPage=worldRegions.findIndex(r=>r.id===worldRegionAt(P.x,P.y).id);
 sound('menu');saveGame()
}
function closeMenu(){A.menu='';A.dialog=null;release()}
