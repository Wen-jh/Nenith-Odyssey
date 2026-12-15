// The baked camera has a 30° elevation. Screen travel and model yaw therefore
// use different angles. The original rigs still drive all unsupported moves.
const gonAsset=/*GON_ATLAS*/null;
const gonJabs=/*GON_JABS*/null;
const gonDodge=/*GON_DODGE*/null;
const gonUpright=gonAsset?.elevation??.5;
const gonStride=gonAsset?.stride??1.43*52;
const gonBrakeTime=.195;
const gonTurnTime=.18;
let gonSheets,gonJabSheets,gonDodgeSheets,gonModelEnabled=false;

// The release HTML excludes the archival atlas altogether. Developers can
// explicitly build the 30+ MB legacy variant for animation reference.
let gonLoadPromise=null;
function requestGonAtlas(){
 if(gonLoadPromise||!gonAsset||typeof Image!=='function')return gonLoadPromise;
 gonLoadPromise=Promise.all([
  loadGonSheets(gonAsset),loadGonSheets(gonJabs),loadGonSheets(gonDodge)
 ]).then(([main,jabs,dodge])=>{
  gonSheets=main;gonJabSheets=jabs;gonDodgeSheets=dodge;
 },()=>{gonLoadPromise=null;gonModelEnabled=false;});
 return gonLoadPromise
}
function loadGonSheets(asset){
 const images=asset.images.map(src=>{
  const image=new Image();
  image.src=src;
  return image
 });
 return Promise.all(images.map(image=>image.decode())).then(()=>images)
}

function gonHeading(dx,dy){return atan2(dx*gonUpright,dy)}
function angularDistance(a,b){return atan2(sin(b-a),cos(b-a))}
function gonEligible(){return gonSheets&&gonModelEnabled&&P.fighter===0&&P.coat===0}
function toggleGonModel(){
 if(!gonAsset){tell('探索角色已统一二维；旧蒙皮仅限开发构建',1.8);return}
 gonModelEnabled=!gonModelEnabled;
 if(gonModelEnabled)requestGonAtlas();
 if(!A.drill)tell(gonModelEnabled?'小杰 · 蒙皮动作对照':'小杰 · 统一二维角色',1.3)
}
function updateGonMotion(dt){
 if(P.fighter!==0){A.gon=A.gonDodge=null;return}
 const desired=gonHeading(A.dx,A.dy);
 const s=A.gon??={yaw:desired,target:desired,phase:0,elapsed:gonBrakeTime,x:P.x,y:P.y,
  brakePhase:0,pivot:null,running:false};
 const dx=P.x-s.x,dy=P.y-s.y;
 s.x=P.x;s.y=P.y;
 const running=A.moving&&!A.act&&!A.dash&&!A.quiet&&hypot(dx,dy)>.001;
 if(A.act||A.dash){
  s.yaw=desired;s.target=desired;s.pivot=null
 }else{
  if(running&&!A.drill&&abs(angularDistance(s.target,desired))>=.99){
   s.pivot={elapsed:0,x:P.x,y:P.y}
  }
  s.target=desired;
  const delta=angularDistance(s.yaw,desired);
  s.yaw+=clamp(delta,-dt*13,dt*13);
  if(s.pivot){
   s.pivot.elapsed+=dt;
   if(s.pivot.elapsed>=gonTurnTime||!running)s.pivot=null
  }
 }
 if(running){
  const along=sin(s.yaw),depth=cos(s.yaw);
  s.phase+=(dx*along+dy/gonUpright*depth)*10/(gonStride*fieldBodyScale());
  s.elapsed=0;
 }else{
  if(s.running)s.brakePhase=s.phase;
  s.elapsed=min(gonBrakeTime,s.elapsed+dt)
 }
 s.running=running;
 const dodge=A.gonDodge;
 if(!dodge)return;
 if(A.quiet||A.down||A.hurt>.08||A.time-dodge.time>DASH_TIME+.13){
  A.gonDodge=null;
  return
 }
 const latest=dodge.echoes.at(-1)??dodge;
 if(A.dash&&distance(latest,P)>=2.6){
  dodge.echoes.push({x:P.x,y:P.y,time:A.time,pose:gonDodgeFrame(dodge)});
  if(dodge.echoes.length>2)dodge.echoes.shift()
 }
}

function gonAngleIndex(yaw,count){return (round(yaw*count/TAU)%count+count)%count}
function gonFrame(yaw,frame,x=0,y=0,asset=gonAsset,sheets=gonSheets){
 const index=gonAngleIndex(yaw,sheets.length);
 const entry=asset.frames[index][frame];
 const [, , , , , ,fx,fy,hx,hy, , , , ,ix,iy,mx,my]=entry;
 return {index,frame,entry,image:sheets[index],x,y,hand:xy(x+fx,y+fy),eyes:xy(x+hx,y+hy),
  fingers:[xy(x+ix,y+iy),xy(x+mx,y+my)]}
}
function captureGonDodge(dir){
 if(!gonEligible()||!gonDodgeSheets)return null;
 const yaw=dir?gonHeading(dir.x,dir.y):gonHeading(A.dx,A.dy);
 const s=A.gon;
 let lane=null;
 if(s?.running&&!s.pivot&&abs(angularDistance(s.yaw,yaw))<=PI/4){
  const phase=s.phase-floor(s.phase);
  lane=phase>=.25&&phase<.75?1:0
 }
 return {yaw,lane,first:currentGonFrame(),x:P.x,y:P.y,time:A.time,echoes:[]}
}
function gonDodgeFrame(dodge){
 const {steps,entry}=gonDodge,u=unit(1-A.dash/DASH_TIME);
 const step=round(u*steps);
 const dx=(dodge.x-P.x)*10/fieldBodyScale(),dy=(dodge.y-P.y)*10/fieldBodyScale();
 if(step===0&&dodge.first){
  const first=dodge.first;
  if(!dx&&!dy)return first;
  const shift=point=>xy(point.x+dx,point.y+dy);
  return {...first,x:first.x+dx,y:first.y+dy,hand:shift(first.hand),
    eyes:shift(first.eyes),fingers:first.fingers.map(shift)}
 }
 const frame=dodge.lane!==null&&step>0&&step<entry
   ?steps+1+dodge.lane*(entry-1)+step-1:step;
 const lag=.48*(1-ramp(u,.05,.43));
 return gonFrame(dodge.yaw,frame,dx*lag,dy*lag,gonDodge,gonDodgeSheets)
}
function gonWindSample(time,wind,frames){
 return min(frames-1,floor(unit(time/wind)*frames))
}
function gonJabFrame(move,time){
 if(!gonJabSheets)return null;
 const {wind,recover}=gonJabs,age=time-move.wind;
 const step=age<0?gonWindSample(time,move.wind,wind):wind+floor(unit(age/move.end)*recover);
 const frame=(move.order-1)*(wind+recover+1)+step;
 return gonFrame(gonHeading(move.dx,move.dy),frame,0,0,gonJabs,gonJabSheets)
}
function gonAttackFrame(move,time=move.time){
 if(move.mode==='jab')return gonJabFrame(move,time);
 const {run,brakePhases,brake,turn,wind,recover,paperWind,paperRecover,
  scissorsRecover,scissorsSwitch,scissorsStarts}=gonAsset;
 const rock=1+run+brakePhases*brake+turn;
 const paper=rock+wind+recover+1,scissors=paper+paperWind+paperRecover+1;
 const age=time-move.wind,yaw=gonHeading(move.dx,move.dy);
 let frame;
 switch(move.mode){
  case 'rock':
   frame=rock+(age<0?gonWindSample(time,move.wind,wind):wind+floor(unit(age/move.end)*recover));
   break;
  case 'paper':
   frame=paper+(age<0?gonWindSample(time,move.wind,paperWind):paperWind+floor(unit(age/move.end)*paperRecover));
   break;
  case 'scissors': {
   const {time:formed,wind:originalWind}=move.form;
   const from=min(scissorsStarts-1,gonWindSample(formed,originalWind,wind));
   if(age>=0){
    frame=scissors+floor(unit(age/move.end)*scissorsRecover);
   }else{
    const step=gonWindSample(time-formed,move.wind-formed,scissorsSwitch);
    frame=step===0?rock+from:scissors+scissorsRecover+1+from*(scissorsSwitch-1)+step-1;
   }
   break;
  }
  default:return null
 }
 return gonFrame(yaw,frame)
}
function gonAttackAnchor(move){
 if(A.act!==move)return;
 const sample=currentGonFrame(),k=fieldBodyScale();
 if(sample){
  const {x,y}=gonAttackFrame(move,move.wind).hand;
  return xy(x*k,y*k)
 }
 if(!A.drill&&!A.spar){
  const pose=fieldCharacterPose(liveRig(A.time));
  return xy(pose.sign*pose.hand.x*k,pose.hand.y*k)
 }
}
function currentGonFrame(){
 if(!gonEligible()||A.down||A.result==='lost'||A.quiet||A.hurt>.08)return null;
 if(A.dash)return A.gonDodge?gonDodgeFrame(A.gonDodge):null;
 if(A.act)return gonAttackFrame(A.act);
 const s=A.gon;
 const {run,brakePhases,brake,turn,stride,elevation}=gonAsset;
 const yaw=s?.yaw??gonHeading(A.dx,A.dy);
 if(s?.pivot){
  const u=unit(s.pivot.elapsed/gonTurnTime);
  const start=1+run+brakePhases*brake;
  const setback=(1-ease(u))*.68;
  const x=clamp((s.pivot.x-P.x)*10*setback,-10,10);
  const y=clamp((s.pivot.y-P.y)*10*setback,-10,10);
  return gonFrame(yaw,start+round(u*(turn-1)),x,y)
 }
 if(s?.running){
  const sample=round(s.phase*run);
  const frame=(sample%run+run)%run;
  // Compensate for the sub-frame travel while the atlas is holding a contact pose.
  const offset=(s.phase-sample/run)*stride;
  return gonFrame(yaw,1+frame,-offset*sin(yaw),-offset*cos(yaw)*elevation)
 }
 if(s&&s.elapsed<gonBrakeTime){
  const sample=round(s.brakePhase*brakePhases);
  const phase=(sample%brakePhases+brakePhases)%brakePhases;
  const u=unit(s.elapsed/gonBrakeTime);
  const step=round(u*(brake-1));
  const offset=(s.brakePhase-sample/brakePhases)*stride*(1-ease(u));
  return gonFrame(yaw,1+run+phase*brake+step,-offset*sin(yaw),-offset*cos(yaw)*elevation)
 }
 return gonFrame(yaw,0)
}
function drawGonFrame(sample){
 const [sx,sy,w,h,ox,oy]=sample.entry,scale=gonAsset.density;
 c.drawImage(sample.image,sx,sy,w,h,sample.x+ox/scale,sample.y+oy/scale,w/scale,h/scale)
}
