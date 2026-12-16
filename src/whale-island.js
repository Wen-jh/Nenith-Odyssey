// Whale Island episode-one playable slice. Coordinates are local design units, NOT canonical global coordinates.
// Canon: Gon lives here, catches the Master of the Swamp, wins Mito's permission and sails for the Hunter Exam.
// Game infill: local paths, the fisherman, outlook and shore NPC are explicitly non-canon gameplay additions.
const WHALE_DATA=/*WHALE_DATA*/null;
const WHALE_SAVE='gmzh.whale-island.v1';
const whaleObjects=Object.fromEntries(WHALE_DATA.interactables.map(item=>[item.id,item]));
let whaleActive=false,whaleCamera={scale:1,left:0,top:0};
const whaleNewGame=()=>({version:1,scene:'whale_island_departure_slice',x:348,y:584,faceX:0,faceY:1,stage:0,fishCaught:false,permission:false,windSeen:false,embarked:false,found:['home'],casts:0,elapsed:0,interior:null,roomX:500,roomY:546,homeNotes:[]});
let whale=whaleNewGame(),whalePath=[],whaleFishing=null,whaleMessage='',whaleToast=0;
function whaleRestore(raw){
 const v=whaleNewGame();
 try{
  const d=JSON.parse(raw);
  if(d?.version!==1||d.scene!==v.scene)return v;
  for(const k of ['x','y','elapsed'])if(Number.isFinite(d[k]))v[k]=d[k];
  if(!whaleWalkable(v.x,v.y)){v.x=348;v.y=584}
  v.stage=Number.isInteger(d.stage)?clamp(d.stage,0,4):0;
  v.fishCaught=!!d.fishCaught;v.permission=!!d.permission;v.windSeen=!!d.windSeen;v.embarked=!!d.embarked;
  v.casts=Number.isInteger(d.casts)?clamp(d.casts,0,999):0;
  for(const k of ['faceX','faceY'])if(Number.isFinite(d[k]))v[k]=clamp(d[k],-1,1);
  v.found=Array.isArray(d.found)?WHALE_DATA.landmarks.filter(p=>d.found.includes(p.id)).map(p=>p.id):['home'];
  // Additive V1.26 fields: previous V1 saves continue to restore without migration.
  v.homeNotes=Array.isArray(d.homeNotes)?WHALE_DATA.interiors.mito_home.optional_notes.filter(k=>d.homeNotes.includes(k)):[];
  if(d.interior==='mito_home'){
   const x=Number.isFinite(d.roomX)?d.roomX:v.roomX,y=Number.isFinite(d.roomY)?d.roomY:v.roomY;
   const room=WHALE_DATA.interiors.mito_home, b=room.walk_bounds, margin=10;
   // This runs before whale-interior.js initializes its consts; validate from data directly.
   const walk=Number.isFinite(x)&&Number.isFinite(y)&&x>=b.left+margin&&x<=b.right-margin&&y>=b.top+margin&&y<=b.bottom-margin&&
    room.obstacles.every(o=>!(x>=o.x-margin&&x<=o.x+o.w+margin&&y>=o.y-margin&&y<=o.y+o.h+margin));
   if(walk){v.interior='mito_home';v.roomX=x;v.roomY=y}
  }
  if(!v.found.includes('home'))v.found.unshift('home');
  // Restore only coherent progression: a corrupt or partial save must not skip the story gate.
  if(v.stage>=2&&!v.fishCaught)v.stage=1;
  if(v.stage>=3&&!v.permission)v.stage=2;
  if(v.stage===4&&!v.embarked)v.stage=3;
 }catch{}
 return v;
}
function whaleSave(){
 try{localStorage.setItem(WHALE_SAVE,JSON.stringify(whale));return true}catch{return false}
}
function whaleEnter(){
 if(typeof A!=='undefined'&&(A.drill||A.spar))return false;
 whaleActive=true;whaleStopMotion();whalePath.length=0;whaleRoomPath.length=0;whaleFishing=null;A.menu='';A.dialog=null;A.keys.clear();A.joy=null;
 A.route=[];A.target=null;whaleToast=0;return true;
}
function whaleExit(){
 whaleSave();whaleActive=false;A.menu='';A.keys.clear();A.joy=null;whalePath.length=0;whaleRoomPath.length=0;
 tell('已切换到潮见岛：非原作技术测试区',3.8);return true;
}
const whaleQuest=()=>WHALE_DATA.quest[Math.min(whale.stage,4)];
const whaleDst=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// The V1.26 game and M2 traversal integration now share exact collision and A* rules.
// The original scene-pixel coordinates remain intentionally NON-CANONICAL.
const whaleTreeSites=[
 [130,376,.90],[160,300,.84],[203,258,.79],[270,209,.92],[327,190,1.04],
 [370,168,.83],[389,246,.83],[258,363,.88],[137,500,.85],[617,166,.86],
 [715,186,1.07],[780,214,.86],[866,326,.97],[864,409,.88],[755,475,.83],
 [644,465,.88],[532,332,.77],[343,413,.74],[163,622,.78],[707,630,.76]
];
const treeRoots=whaleTreeSites.map(([x,y,s])=>({x,y,r:13*s}));
const whaleNavigation=NenithWhaleNavigation.createNavigation(WHALE_DATA,treeRoots);
try{whale=whaleRestore(localStorage.getItem(WHALE_SAVE))}catch{}
const whaleGroundPitch=Math.sin(46*Math.PI/180);
const whaleOutdoorScale=42,whaleIndoorScale=110;
const whaleStride={walk:.84,run:1.17};
const whaleMotion={mode:null,phase:.24,heading:null,moving:0,running:0};
function whaleScreenSpeed(dx,dy,metersPerSecond,pixelsPerMeter){
 return metersPerSecond*pixelsPerMeter/Math.hypot(dx,dy/whaleGroundPitch);
}
function whaleStopMotion(){
 Object.assign(whaleMotion,{mode:null,phase:.24,heading:null,moving:0,running:0});
}
function whaleApproach(value,target,step){
 return value+clamp(target-value,-step,step);
}
function whaleStepMotion(dx,dy,running,pixelsPerMeter,dt){
 const gait=whaleMotion,distance=Math.hypot(dx,dy/whaleGroundPitch)/pixelsPerMeter;
 const active=distance>=.0001;
 gait.moving=whaleApproach(gait.moving,active?1:0,dt/(active?.13:.16));
 if(!active){
  gait.mode=null;
  if(!gait.moving){gait.phase=.24;gait.running=0}
  return;
 }
 gait.mode=running?'run':'walk';
 gait.running=whaleApproach(gait.running,running?1:0,dt/.18);
 const stride=whaleStride.walk+(whaleStride.run-whaleStride.walk)*gait.running;
 gait.phase=(gait.phase+distance/stride)%1;

 const heading=Math.atan2(dx,dy);
 if(gait.heading===null)gait.heading=Math.atan2(whale.faceX,whale.faceY);
 const difference=heading-gait.heading;
 gait.heading+=clamp(Math.atan2(Math.sin(difference),Math.cos(difference)),-13*dt,13*dt);
 const planarLength=Math.hypot(dx,dy);
 whale.faceX=dx/planarLength;whale.faceY=dy/planarLength;
}
function whaleInsidePoly(x,y,points=WHALE_DATA.coastline){return whaleNavigation.insidePoly(x,y,points)}
function whaleWalkable(x,y){return whaleNavigation.walkable(x,y)}
function whaleRoute(start,end){return whaleNavigation.route(start,end)}
function whaleTravel(x,y){
 const path=whaleRoute(whale,{x,y});if(!path.length){whaleSay('那边无法通行，请沿小路走。');return false}
 whalePath=path;return true;
}
function whaleSay(msg,t=3.6){whaleMessage=msg;whaleToast=t;}
function whaleNear(point,reach=point.reach){return whaleDst(whale,point)<=reach}
function whaleObjective(){return whaleObjects[whaleQuest().target]}
function whaleInteract(id){
 const obj=whaleObjects[id];if(!obj)return false;
 if(!whaleNear(obj)){whaleSay('先靠近「'+obj.name+'」再调查。');return false}
 if(id==='home_door')return whaleRoomEnter();
 if(id==='mito'){
  if(whale.stage===0){whale.stage=1;whaleSave();whaleDialogue('米特','想去参加猎人考试，就先向我证明你有独自面对大自然的本领。去沼泽试试吧。');}
  else if(whale.stage===1)whaleDialogue('米特','先去沼泽看看。约定不是说说而已。');
  else if(whale.stage===2){whale.permission=true;whale.stage=3;whaleSave();whaleDialogue('米特','你真的办到了。我会担心，但不会阻止你去追寻自己的道路。去码头吧，别忘了回来。');}
  else whaleDialogue('米特',whale.stage===4?'大海很宽广。记得无论走多远，这里始终是你的家。':'已经做好出发的准备了吗？离岛的船就在港口。');
  return true;
 }
 if(id==='master_pond'){
  if(whale.stage===0){whaleSay('先找米特，问清她给你的约定。');return false}
  if(whale.fishCaught){whaleSay('你已经钓到过沼泽之主。把消息带回米特家。');return true}
  if(!whaleFishing){whaleFishing={time:0,biteAt:1.55+Math.min(.65,(whale.casts%3)*.25),open:.95};whale.casts++;whaleSay('鱼漂入水……静心等待，看到水花时再按 F 或「收线」。',3);}
  else if(whaleFishing.time>=whaleFishing.biteAt&&whaleFishing.time<=whaleFishing.biteAt+whaleFishing.open){
   whaleFishing=null;whale.fishCaught=true;whale.stage=2;whaleSave();sound('card');whaleDialogue('沼泽之主','水面猛地翻涌！你稳住鱼线，终于将这条传说中的大鱼拉出了水面。现在回家向米特报告。');
  }else{
   whaleFishing=null;whaleSay('太早收线了，鱼逃回水里。重新试一次！');
  }
  return true;
 }
 if(id==='wind_ridge'){
  if(!whale.windSeen){whale.windSeen=true;whaleSave();sound('find')}
  whaleDialogue('观风岭','海风沿着山脊吹过，远处云层正在移动。这里的风向观察属于游戏补全；航海天气判断将在后续篇章展开。');return true;
 }
 if(id==='villager'){
  whaleDialogue('岛上居民','沿着浅色泥路往北，就是林间沼泽。海风一变，码头上的帆也会跟着转向。');return true;
 }
 if(id==='dock_worker'){
  whaleDialogue('码头水手',whale.permission?'去参加猎人考试吗？登船的木栈桥就在前面。':'船会按时出航。不过想离岛，先把家里的事安顿好。');return true;
 }
 if(id==='ship'){
  if(whale.stage<3){whaleSay('还没有得到米特的许可。先完成你们的约定。');return false}
  A.menu='whaleDepart';sound('menu');return true;
 }
 return false;
}
function whaleDialogue(title,body){A.menu='whaleTalk';A.dialog={title,body};whalePath.length=0;whaleStopMotion();sound('menu')}
function whaleInteractClosest(){
 if(whaleInHome())return whaleRoomInteractClosest();
 const objs=WHALE_DATA.interactables.filter(o=>whaleDst(whale,o)<o.reach+8);
 objs.sort((a,b)=>whaleDst(whale,a)-whaleDst(whale,b));
 if(objs.length)return whaleInteract(objs[0].id);
 whaleSay('这附近没有可以调查的人或物。');return false;
}
function whaleBoard(){
 if(whaleInHome()||whale.stage<3||!whaleNear(whaleObjects.ship)){whaleSay('请先完成出发准备，走到船边。');A.menu='';return false}
 whale.stage=4;whale.embarked=true;whaleSave();A.menu='whaleComplete';sound('card');return true;
}
// Both scenes measure gait from movement accepted by the actual floor collider.
function whaleAdvance(position,dt,path,walkable,pixelsPerMeter,walkSpeed,runSpeed){
 const key=A.keys,running=key.has('shift');
 let dx=Number(key.has('d')||key.has('arrowright'))-Number(key.has('a')||key.has('arrowleft'));
 let dy=Number(key.has('s')||key.has('arrowdown'))-Number(key.has('w')||key.has('arrowup'));
 if(A.joy&&Math.hypot(A.joy.dx,A.joy.dy)>.15){dx+=A.joy.dx;dy+=A.joy.dy}
 let destination=null;
 if(dx||dy)path.length=0;
 else{
  while(path.length&&whaleDst(position,path[0])<1.4)path.shift();
  if(path.length){
   destination=path[0];
   dx=destination.x-position.x;dy=destination.y-position.y;
  }
 }
 let {x,y}=position;
 const length=Math.hypot(dx,dy);
 if(length>.001){
  dx/=length;dy/=length;
  const pace=whaleApproach(whaleMotion.running,running?1:0,dt/.18);
  const walkingSpeed=walkSpeed*(destination?1:.90);
  const ramp=destination?1:.72+.28*whaleApproach(whaleMotion.moving,1,dt/.13);
  const paceSpeed=(walkingSpeed+(runSpeed-walkingSpeed)*pace)*ramp;
  const speed=whaleScreenSpeed(dx,dy,paceSpeed,pixelsPerMeter);
  const amount=Math.min(speed*Math.min(dt,.1),destination?length:Infinity);
  const steps=Math.max(1,Math.ceil(amount/3.5));
  for(let i=0;i<steps;i++){
   const nx=x+dx*amount/steps,ny=y+dy*amount/steps;
   if(walkable(nx,ny)){x=nx;y=ny}
   else if(dx&&walkable(nx,y))x=nx;
   else if(dy&&walkable(x,ny))y=ny;
   else{path.length=0;break}
  }
 }
 whaleStepMotion(x-position.x,y-position.y,running,pixelsPerMeter,Math.min(dt,.1));
 return {x,y};
}

function whaleTick(dt){
 if(A.menu){whaleStopMotion();return}
 if(whaleInHome()){whaleRoomTick(dt);return}
 whale.elapsed+=dt;whaleToast=Math.max(0,whaleToast-dt);
 if(whaleFishing&&whaleFishing.time>whaleFishing.biteAt+whaleFishing.open){whaleFishing=null;whaleSay('鱼漂平静了，错过了收线时机。可以再抛一次。')}
 if(whaleFishing)whaleFishing.time+=dt;
 const moved=whaleAdvance(whale,dt,whalePath,whaleWalkable,whaleOutdoorScale,1.49,2.28);
 whale.x=moved.x;whale.y=moved.y;
 for(const point of WHALE_DATA.landmarks){
  if(whaleDst(whale,point)<70&&!whale.found.includes(point.id)){
   whale.found.push(point.id);whaleSave();whaleSay('发现地点：'+point.name);sound('find');
  }
 }
 if((whale.elapsed%4)<dt)whaleSave();
}
function whaleKey(k){
 if(A.menu){
  if(k==='escape'||k==='enter'||k===' '){if(A.menu==='whaleDepart'&&k==='enter')whaleBoard();else A.menu='';A.dialog=null;return true}
  if(A.menu==='whaleMap'&&k==='t'){A.menu='';const q=whaleObjective();whaleTravel(q.x,q.y);return true}
  if(A.menu==='whaleDepart'&&k==='b'){whaleBoard();return true}
  if(A.menu==='whalePause'&&k==='l'){whaleExit();return true}
  if(k==='y'){A.menu='canonWorld';return true}
  return true;
 }
 if(whaleInHome())return whaleRoomKey(k);
 if(k==='escape'||k==='h'){A.menu='whalePause';return true}
 if(k==='m'){A.menu='whaleMap';return true}
 if(k==='i'){A.menu='whaleJournal';return true}
 if(k==='y'){A.menu='canonWorld';A.canonPage=0;return true}
 if(k==='t'){const q=whaleObjective();whaleTravel(q.x,q.y);return true}
 if(k==='f'&&whaleFishing){whaleInteract('master_pond');return true}
 if(k==='e'||k==='r'||k==='f'){whaleInteractClosest();return true}
 if(k==='g'||k==='z'||k==='j'||k==='k'||k==='l'){whaleSay('这段旅程尚未学习念能力，先从观察和探索开始。');return true}
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift',' '].includes(k)){A.keys.add(k);return true}
 return false;
}
function whalePointer(x,y,id,type){
 if(whaleInHome())return whaleRoomPointer(x,y,id,type);
 if(A.menu)return;
 if((type==='touch'||compact)&&x<VW*.40&&y>VH*.60){
  const fixed=Math.hypot(x-65,y-(VH-79))<57;
  A.joy={id,x:fixed?65:x,y:fixed?VH-79:y,dx:0,dy:0};whalePath.length=0;pointMove(x,y,id);return;
 }
 const dest={x:(x-whaleCamera.left)/whaleCamera.scale,y:(y-whaleCamera.top)/whaleCamera.scale};
 let closest=null;
 for(const obj of WHALE_DATA.interactables){if(whaleDst(dest,obj)<32&&(!closest||whaleDst(dest,obj)<whaleDst(dest,closest)))closest=obj}
 if(closest){if(whaleNear(closest))whaleInteract(closest.id);else whaleTravel(closest.x,closest.y);return}
 whaleTravel(dest.x,dest.y);
}
// A shared design language with the original harbor HUD: portrait, task card,
// circular minimap, icon medallions, mobile thumb-safe actions and no false Nen bars.
function whaleMinimap(x,y,r){
 medallion(x,y,r,'#143d43','#f2d88c');
 c.save();c.beginPath();c.arc(x,y,r-4,0,Math.PI*2);c.clip();
 const k=(r*2)/250;
 c.translate(x,y);
 c.drawImage(whaleMapCanvas(),-whale.x*k,-whale.y*k,1024*k,760*k);
 const objective=whaleObjective();
 if(whalePath.length){
  c.strokeStyle='#fff5b0';c.lineWidth=2.4;c.lineCap='round';c.beginPath();c.moveTo(0,0);
  for(const pt of whalePath)c.lineTo((pt.x-whale.x)*k,(pt.y-whale.y)*k);
  c.stroke();
 }
 if(objective){
  const ox=(objective.x-whale.x)*k,oy=(objective.y-whale.y)*k;
  if(Math.hypot(ox,oy)<r-10){
   c.beginPath();c.arc(ox,oy,6,0,Math.PI*2);c.fillStyle='#ffd47b';c.fill();
   c.strokeStyle='#1d4548';c.lineWidth=2;c.stroke();
  }else{
   const a=Math.atan2(oy,ox),rr=r-13;
   c.save();c.translate(Math.cos(a)*rr,Math.sin(a)*rr);c.rotate(a+Math.PI/2);
   c.fillStyle='#ffd47b';c.beginPath();c.moveTo(0,-7);c.lineTo(5,4);c.lineTo(-5,4);c.closePath();c.fill();c.restore();
  }
 }
 c.beginPath();c.arc(0,0,7.6,0,Math.PI*2);c.fillStyle='#173e42';c.fill();
 c.strokeStyle='#fff0cc';c.lineWidth=2;c.stroke();
 compass(0,0,7,Math.atan2(whale.faceY,whale.faceX)+Math.PI/2);
 c.restore();
 ell(x,y-r+4,9,9,pine);label('N',x,y-r+4,11,cream);
 hit('whaleMapHud','鲸鱼岛地图 M',x-r,y-r,r*2,r*2,()=>{A.menu='whaleMap'},true);
}
function whaleHUD(){
 if(whaleInHome())return whaleRoomHUD();
 const small=VW<780||VH<500,veryNarrow=VW<500,shortScreen=VH<470;
 const x=small?10:22,y=small?10:20,avatar=small?20:29;
 const statusW=small?veryNarrow?194:205:225,statusH=small?51:65;
 panel(x+8,y,statusW-8,statusH,13,'#11353fe9','#d9be83');
 whaleVisualBadge(x+avatar,y+statusH/2,avatar);
 label('小杰',x+avatar*2+8,y+statusH*.27,small?14:19,cream,'left',800,serif);
 label('鲸鱼岛',x+statusW-13,y+statusH*.26,small?10:13,sand,'right',650);
 label('出发篇 · 猎人考试前夕',x+avatar*2+8,y+statusH*.67,small?10:12,muted,'left',500);
 hit('whaleProfile','小杰 · 出发手记 I',x,y,statusW,statusH,()=>{A.menu='whaleJournal'});
 const questY=y+statusH+(small?7:12),questW=small?veryNarrow?202:224:258,questH=small?64:83;
 panel(x,questY,questW,questH,12,'#12363feb','#d4b47a');
 compass(x+19,questY+22,11,Math.atan2(whaleObjective().y-whale.y,whaleObjective().x-whale.x)+Math.PI/2);
 label('主线 · '+whaleQuest().title,x+35,questY+20,small?12:16,sand,'left',800);
 label(whale.stage<4?'章节 '+(whale.stage+1)+' / 5':'已完成',x+questW-11,questY+20,small?10:12,muted,'right',550);
 const objective=whaleQuest().objective;
 c.save();c.beginPath();c.rect(x+11,questY+32,questW-22,small?27:33);c.clip();
 multiline(objective,x+12,questY+42,questW-25,small?10:12,small?14:16);
 c.restore();
 const dotY=questY+questH-8;
 for(let i=0;i<5;i++)box(x+12+i*(small?18:23),dotY-2,small?13:17,3,i<=whale.stage?'#f9c66e':'#52767a',2);
 hit('whaleQuestTrack','追踪主线 T',x,questY,questW,questH,()=>{const o=whaleObjective();whaleTravel(o.x,o.y)});
 const mapR=shortScreen?34:veryNarrow?42:small?44:59;
 const mapX=VW-mapR-(small?12:22),mapY=mapR+(small?15:23);
 whaleMinimap(mapX,mapY,mapR);
 const iconR=shortScreen?16:small?18:21,iconY=mapY+mapR+(shortScreen?21:small?24:32);
 miniButton('whaleJournal',mapX-iconR-6,iconY,iconR,()=>{A.menu='whaleJournal'},'出发手记 I','book');
 miniButton('whaleHelp',mapX+iconR+6,iconY,iconR,()=>{A.menu='whalePause'},'暂停 H','pause');
 if(!small){
  at(VW/2,36);box(-140,-21,280,42,grad(-140,0,140,0,'#13394100','#133941dc','#133941dc','#13394100'));
  label('鲸鱼岛 · 东岸村落',0,0,19,cream,'center',800,serif);done();
  miniButton('whaleAtlas',mapX,iconY+52,19,()=>{A.menu='canonWorld';A.canonPage=0},'原作航图 Y','◇');
 }else{
  miniButton('whaleAtlas',mapX,iconY+(shortScreen?39:44),16,()=>{A.menu='canonWorld';A.canonPage=0},'原作航图 Y','◇');
 }
 const focus=WHALE_DATA.interactables.filter(o=>whaleNear(o,80)).sort((a,b)=>whaleDst(whale,a)-whaleDst(whale,b))[0];
 const bottom=shortScreen?11:small?19:27;
 if(focus){
  const bw=veryNarrow?136:small?154:178,bh=small?39:43;
  const bx=VW/2-bw/2,by=VH-(shortScreen?55:small?103:88);
  const title=(whaleFishing?'收线 F':'互动 E')+' · '+focus.name;
  panel(bx,by,bw,bh,19,'#123b45','#ffd282');
  box(bx+6,by+5,small?28:32,bh-10,'#f1c16b',12);
  label(whaleFishing?'F':'E',bx+(small?20:22),by+bh/2,small?15:16,pine);
  label(focus.name,bx+bw*.60,by+bh/2,small?12:14,cream);
  hit('whaleInteract',title,bx,by,bw,bh,()=>whaleInteract(focus.id));
 }
 const trW=small?veryNarrow?83:90:109,trH=small?34:39;
 const trX=VW-trW-(small?10:22),trY=VH-(shortScreen?59:small?100:111);
 panel(trX,trY,trW,trH,13,'#143b44e8','#9db9a9');
 compass(trX+15,trY+trH/2,9,Math.atan2(whaleObjective().y-whale.y,whaleObjective().x-whale.x)+Math.PI/2);
 label('追踪 T',trX+trW*.63,trY+trH/2,small?11:13,cream);
 hit('whaleTrack','追踪 T',trX,trY,trW,trH,()=>{const o=whaleObjective();whaleTravel(o.x,o.y)});
 if(whaleFishing){
  const f=whaleFishing,ready=f.time>=f.biteAt&&f.time<=f.biteAt+f.open;
  const fw=Math.min(280,VW-30),fy=VH*(shortScreen?.23:.31);
  panel(VW/2-fw/2,fy,fw,59,12,ready?'#236554f2':'#153d46f0',ready?'#c8e8a5':'#d6bc84');
  label(ready?'鱼咬钩了！按 F 收线':'静候鱼漂，注意水面',VW/2,fy+21,small?12:15,ready?'#fcffe2':cream);
  box(VW/2-fw/2+15,fy+39,fw-30,6,'#102f37',4);
  box(VW/2-fw/2+15,fy+39,Math.min(fw-30,(fw-30)*f.time/(f.biteAt+f.open)),6,ready?'#b6e59f':'#f0c875',4);
 }
 if(whaleToast>0){
  const tw=Math.min(VW-24,440),ty=shortScreen?123:small?160:194;
  panel((VW-tw)/2,ty,tw,37,12,'#163d46f1','#e0c48f');
  label(whaleMessage.length>32?whaleMessage.slice(0,31)+'…':whaleMessage,VW/2,ty+18,small?11:13,cream,'center',500);
 }
 if(small||touchMode){
  const xx=A.joy?.x??65,yy=A.joy?.y??VH-79;
  ell(xx,yy,46,46,'#123c4466');ring(xx,yy,44,44,'#fff1c7b0',1.5);
  for(let i=0;i<4;i++){at(xx,yy,1,1,i*Math.PI/2);poly('#fffee4a9',-3,-29,0,-35,3,-29);done()}
  ell(xx+(A.joy?.dx||0)*23,yy+(A.joy?.dy||0)*23,20,20,'#f4e1b5cf');
 }else{
  panel(x,VH-59,416,38,11,'#113842d8','#dac08988');
  label('WASD 移动   ·   Shift 跑步   ·   点击寻路   ·   E 互动   ·   M 地图',x+208,VH-39,12,cream,'center',500);
  hit('whaleHelpKeyboard','鲸鱼岛操作帮助 H',x,VH-59,416,38,()=>{A.menu='whalePause'});
 }
 // Discreet provenance notice: do not compete visually with the quest or world.
 if(!shortScreen&&!veryNarrow)label('非官方同人 · 地形为游戏化设计',VW/2,VH-11,10,'#d5e8ccca','center',400);
}
function whaleModal(){
 const m=A.menu;if(m!=='whaleTalk'&&m!=='whaleJournal'&&m!=='whalePause'&&m!=='whaleMap'&&m!=='whaleDepart'&&m!=='whaleComplete')return;
 box(0,0,VW,VH,'#0b2934ce');
 const h=Math.min(VH-38,m==='whaleMap'?530:390),w=Math.min(VW-24,m==='whaleMap'?560:510),x=(VW-w)*.5,y=(VH-h)*.5;
 panel(x,y,w,h,15,'#183d45','#dfc38e');
 const title=({whaleTalk:A.dialog?.title||'对话',whaleJournal:'鲸鱼岛 · 出发手记',whalePause:'暂停 / 场景',whaleMap:'鲸鱼岛 · 可玩区域图',whaleDepart:'启航确认',whaleComplete:'出发篇完成'})[m];
 label(title,x+w/2,y+31,Math.min(20,w/15),sand,'center',800,serif);
 const close=()=>{A.menu='';A.dialog=null};
 miniButton('whaleClose',x+w-23,y+22,14,close,'关闭','close');
 if(m==='whaleMap'){
  const mw=Math.min(w-32,(h-120)*1.35),mh=Math.min(h-120,mw*.742),sx=x+(w-mw)/2,sy=y+59;
  c.drawImage(whaleMapCanvas(),sx,sy,mw,mh);
  for(const o of WHALE_DATA.landmarks){const px=sx+o.x/1024*mw,py=sy+o.y/760*mh;
   ell(px,py,5,5,o.id===whaleQuest().target?'#f4c77b':'#f6eed2');}
  ell(sx+whale.x/1024*mw,sy+whale.y/760*mh,5,5,'#d84b3a');
  label('红点：当前位置  ·  返回可点击目的地寻路',x+w/2,y+h-76,11,muted);
  textButton('whaleMapTrack','追踪当前目标 T',x+18,y+h-53,w-36,37,()=>{close();const o=whaleObjective();whaleTravel(o.x,o.y)},true,13);
 }else if(m==='whaleTalk'){
  multiline(A.dialog?.body||'',x+20,y+92,w-40,15,26);
  textButton('whaleTalkClose','继续冒险',x+18,y+h-59,w-36,39,close,true,13);
 }else if(m==='whaleJournal'){
  label(whaleQuest().title,x+18,y+91,16,sand,'left',750);
  multiline(whaleQuest().objective,x+18,y+123,w-36,14,22);
  label('已发现：'+whale.found.length+'/'+WHALE_DATA.landmarks.length+'　已抛竿：'+whale.casts+' 次',x+18,y+194,12,cream,'left');
  label('沼泽之主：'+(whale.fishCaught?'已钓到':'尚未完成')+'　米特许可：'+(whale.permission?'已取得':'未取得'),x+18,y+225,12,muted,'left');
  label('家中出发记事：'+whale.homeNotes.length+'/'+WHALE_DATA.interiors.mito_home.optional_notes.length+'　室内布局为游戏化补全',x+18,y+253,11,muted,'left');
  textButton('whaleJournalTrack','追踪当前目标',x+18,y+h-59,w-36,39,()=>{close();const o=whaleObjective();whaleTravel(o.x,o.y)},true,13);
 }else if(m==='whalePause'){
  multiline('当前为首张原作篇章可玩场景。潮见岛旧版本仍完整保留，但属于非原作技术测试区。独立存档不会覆盖旧岛进度。',x+18,y+88,w-36,14,23);
  const bw=(w-46)/2;
  textButton('whaleResume','继续探索',x+18,y+h-112,w-36,39,close,true,13);
  textButton('whaleAtlasMenu','原作航图',x+18,y+h-63,bw,39,()=>{A.menu='canonWorld';A.canonPage=0},false,12);
  textButton('whaleSandbox','进入旧岛沙盒',x+28+bw,y+h-63,bw,39,whaleExit,false,12);
 }else if(m==='whaleDepart'){
  multiline('米特已答应让你出发。确认登船后，本章将登记为完成；后续海上航行与猎人考试仍在开发，不会假装已经开放。',x+20,y+91,w-40,15,24);
  textButton('whaleBoard','确认启航 B / Enter',x+18,y+h-112,w-36,40,whaleBoard,true,13);
  textButton('whaleLater','再看看故乡',x+18,y+h-61,w-36,40,close,false,13);
 }else if(m==='whaleComplete'){
  multiline('你完成了出发前的约定，并在鲸鱼岛留下了自己的足迹。下一段将从航船上的考验开始；目前还没有制作，因此不会跳到一张冒充原作的地图。',x+20,y+90,w-40,15,25);
  textButton('whaleCompleteClose','继续自由探索鲸鱼岛',x+18,y+h-59,w-36,39,close,true,13);
 }
}
