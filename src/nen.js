// Skill clocks are shared by the simulation, the arm pose and the impact renderer.
// Times are seconds. Ranges are measured from the actor's ground contact.
const abilities=[
 [{mode:'rock',cost:25,reach:12,wind:.83,end:.51,damage:108,cd:2.1},
  {mode:'paper',cost:20,reach:24,wind:.38,end:.58,damage:56,cd:1.5}],
 [{mode:'speed',cost:24,reach:18,wind:.29,end:.43,damage:72,cd:1.8},
  {mode:'bolt',cost:30,reach:21,wind:.43,end:.57,damage:59,cd:2.6}],
 [{mode:'chain',cost:20,reach:20,wind:.4,end:.57,damage:62,cd:1.5},
  {mode:'heal',cost:32,reach:0,wind:.55,end:.67,damage:0,cd:6}],
 [{mode:'remote',cost:25,reach:23,wind:.57,end:.61,damage:85,cd:1.9},
  {mode:'pulse',cost:16,reach:16,wind:.35,end:.55,damage:26,cd:2.3}]
];
const fastClock=()=>({links:0,linkTime:0,linkFlash:0,dodgeTag:0,buffer:0,act:null,flash:null,stop:0,combo:0,chainTime:0,timers:Array.from({length:4},()=>[0,0]),focusTime:0,
  missiles:[],queue:null,drill:false,damageTotal:0,hitCount:0,moveName:'',moveTime:0,camPunch:0,trail:[],crush:0});
let journeyState=null;
function clearStrike(){
 A.act=null;A.queue=null;A.chain=0;A.links=A.linkTime=A.buffer=A.linkFlash=0;A.combo=0;A.chainTime=0;A.pressed=false;
 A.trail=[];A.keys.delete('j')
}
function switchHunter(i){
 if(A.down||A.result||i<0||i>=roster.length||i===P.fighter)return;
 if(A.act||A.stop>0){A.queue={switch:i};return}
 clearStrike();P.fighter=i;
 if(A.drill)drillReset();
 A.moveName='';effect('swap',P,.45,{who:i});sound('menu');
 if(!A.drill)saveGame()
}
function practice(){
 if(A.down||A.result||A.spar)return;
 if(A.drill){
  const selected=P.fighter,noise=P.sound;
  ({P,A}=journeyState);journeyState=null;P.fighter=selected;P.sound=noise;
  closeMenu();clearStrike();saveGame();return
 }
 if(A.enemy||A.act){tell('脱离战斗后再开始演练');return}
 release();cancel();closeMenu();saveGame();journeyState={P,A};
 P={...P,found:[...P.found],wins:[...P.wins],seals:[...P.seals]};
 drillReset();sound('find')
}
function drillReset(){
 if(!journeyState)return;
 const clock=A.drill?A.time:0,pace=A.drill?A.pace:1;
 P.x=389;P.y=663;P.energy=100;P.hp=62;
 A=model();A.drill=true;A.area=1;A.dx=1;A.dy=0;A.camX=395;A.camY=663;
 A.enemy={x:401,y:663,hp:1000,maxHp:1000,flash:0,lock:null,wait:2,home:xy(401,663),id:-1,stun:0,marked:0};
 A.time=clock;A.pace=pace;A.stance=1;
}
function canChangeForm(){
 return A.act?.mode==='rock'&&!A.act.hit&&A.act.time<min(.62,A.act.wind-.1)
}
function skill(slot){
 if(A.down||A.result||A.menu)return;
 if(A.dash>0){if(A.linkTime>0)A.queue={skill:slot};return}
 if(A.quiet){tell('先解除「绝」再出招');return}
 // A second press during the wind-up changes the existing move. One cost, one cooldown.
 if(slot===0&&canChangeForm()){
   const m=A.act;
   m.form={time:m.time,wind:m.wind};
   m.mode='scissors';m.reach=17;m.damage=m.linked?98:78;
   m.wind=max(m.linked?.37:.53,m.time+(m.linked?.13:.19));m.end=.45;
   m.target=xy(P.x+m.dx*m.reach,P.y+m.dy*m.reach);
   A.moveName='猜猜拳 · 剪刀';A.moveTime=m.wind-m.time+m.end+.2;
   sound('dash');return
 }
 if(A.timers[P.fighter][slot]>0)return;
 if(A.act||A.stop>0){if(A.act?.slot===-1||A.stop>0)A.queue={skill:slot};return}
 const spec=skillPreview(slot);
 if(P.energy<spec.cost){tell('念量不足');return}
 P.energy-=spec.cost;A.timers[P.fighter][slot]=spec.cd;
 A.chainTime=0;A.chain=0;A.links=0;A.linkTime=0;A.buffer=0;
 if(spec.linked)effect('link',P,.45,{who:P.fighter});
 startMove({...spec,slot});
 A.moveName=roster[P.fighter][slot?'l':'k'];A.moveTime=spec.wind+spec.end+.24;
 sound(spec.mode==='heal'?'find':'scan')
}
function skillPreview(slot){
 const spec=abilities[P.fighter][slot];
 return A.links>=3&&A.linkTime>0?{...spec,linked:true,cost:spec.cost-10,damage:round(spec.damage*1.25),wind:spec.wind*.7}:spec
}
function attack(tap=true){
 if(A.down||A.result||A.menu)return;
 if(A.act||A.stop>0||A.dash>0){
   if(tap&&A.act?.slot===-1)A.buffer=.23;
   return
 }
 A.buffer=0;
 if(A.quiet){if(!A.toast)tell('先解除「绝」再出招');return}
 const n=P.fighter,order=A.chainTime>0?A.chain%4+1:1;
 A.chain=order;A.chainTime=.66;
 const fin=order===4;
 // One jab, return hand, rising sweep, full-body finisher.
 const tempo=[1,.91,1.16,1][order-1];
 const spec={slot:-1,mode:['jab','claw','swing','box'][n],reach:[12,12,14,12][n],
  wind:(fin?.155:.094)*tempo*[1,.73,1.06,1.07][n],end:fin?.24:[.15,.108,.158,.169][n],
  damage:(fin?[42,29,40,43]:[22,17,21,23])[n],order};
 startMove(spec)
}
function startMove(spec){
 cancel();A.dash=0;
 const e=A.enemy,dir=input(),auto=e&&distance(P,e)<max(18,spec.reach+2);
 let dx=auto?e.x-P.x:dir?.x??A.dx,dy=auto?e.y-P.y:dir?.y??A.dy;
 const d=hypot(dx,dy);
 if(d<.01){dx=1;dy=0}else{dx/=d;dy/=d}
 const target=auto&&d<=spec.reach?xy(e.x,e.y):xy(P.x+dx*spec.reach,P.y+dy*spec.reach);
 A.dx=dx;A.dy=dy;A.aim=atan2(dy,dx);
 A.act={...spec,who:P.fighter,dx,dy,time:0,hit:false,origin:xy(P.x,P.y),target,marked:!!(e?.marked>0)};
 if(spec.slot>=0&&['remote','bolt'].includes(spec.mode))effect('aim',target,spec.wind,{who:P.fighter});
 if(spec.mode==='pulse')effect('senseWave',P,.62,{who:3,r:160});
}
function tryHit(move,pos,rad,amount=move.damage){
 const e=A.enemy;
 if(!e||distance(e,pos)>rad||!clear(P,e))return false;
 if(e.id===bellSpiritId&&!e.exposed){
   tell('拳劲穿过了鹿影。等它放完震波再出手。');return false
 }
 const heavy=move.slot>=0||move.order===4;
 if(move.slot===-1){
   A.links=min(3,A.links+1);A.linkTime=1.55;
   if(A.links===3)A.linkFlash=.35
 }
 let dmg=round(amount*(e.marked>0?1.35:1));
 if(move.mode==='pulse')e.marked=4.5;
 if(move.mode==='bolt'||move.mode==='speed'){
   e.stun=move.mode==='bolt'?1.45:.57;e.lock=null;e.wait=.75;
 }
 e.hp=max(0,e.hp-dmg);e.flash=.21;
 A.stop=heavy?(move.mode==='rock'?.086:.056):.027;
 A.camPunch=heavy?.26:.11;A.crush=heavy?.25:.09;
 A.combo=A.combo>0&&A.comboClock>0?A.combo+1:1;A.comboClock=1.1;
 A.damageTotal+=dmg;A.hitCount++;
 const impact=move.mode==='paper'&&move.socket?paperDrawPoint(move):null;
 effect('impact',e,heavy?.52:.32,{amount:dmg,who:move.who,mode:move.mode,angle:atan2(e.y-P.y,e.x-P.x),heavy,impact});
 if(move.order===4||move.linked)effect('break',e,.38,{angle:atan2(e.y-P.y,e.x-P.x),who:move.who});
 if(e.hp>0&&!A.drill&&(move.mode==='rock'||move.order===4)){
   if(!e.lock)advance(e,move.dx*(move.order===4?.8:2),move.dy*(move.order===4?.8:2),false)
 }
 hitSound(move.mode,heavy);
 if(e.hp<=0){
   if(A.drill){e.hp=e.maxHp;return true}
   effect('fall',e,1.14,{state:{...e,lock:null,flash:0,stun:0,marked:0},side:e.side});
   A.enemy=null;A.links=A.linkTime=0;
   if(A.spar){
     A.result='won';A.elapsed=0;release();cancel();A.moving=0;A.missiles=[];sound('card');return true
   }
   if(e.id===bellSpiritId){defeatBellSpirit();return true}
   if(!P.wins.includes(e.id))P.wins.push(e.id);
   effect('loot',e,2);
   tell(P.wins.length===3?'试炼完成　金麦旅装已解锁':'念兽试炼　'+P.wins.length+' / 3');
   sound('card');saveGame()
 }
 return true
}
const strikeHeight=41;
function fieldStrikeHeight(){return strikeHeight*fieldBeastScale()}
function scissorsTarget(move){
 const e=A.enemy;
 if(!e)return null;
 const x=e.x-P.x,y=e.y-P.y;
 return x*move.dx+y*move.dy>0&&abs(x*move.dy-y*move.dx)<3.6&&hypot(x,y)<=move.reach&&clear(P,e)?e:null
}
function paperDrawPoint(b){
 const release=1-ease(b.life/min(8,b.reach));
 const height=fieldStrikeHeight();
 return xy(b.x*10+(b.socket?.x??0)*release,b.y*10+mix(-height,b.socket?.y??-height,release))
}
function strikeFrame(m){
 const n=m.who,e=A.enemy,mode=m.mode;
 const r=distance(m.origin,P),remaining=max(.1,m.reach-r);
 if(mode==='heal'){
   const amount=min(100-P.hp,38);P.hp+=amount;
   effect('cross',P,1.04,{amount:round(amount),who:n});sound('card');return
 }
 if(mode==='scissors'){
   const target=scissorsTarget(m);
   if(target){
    m.bladeContact=xy(target.x,target.y);
    tryHit(m,P,m.reach)
   }
   return
 }
 if(mode==='paper'){
   A.missiles.push({...m,x:P.x,y:P.y,life:0,socket:gonAttackAnchor(m)});sound('dash');return
 }
 if(mode==='bolt'||mode==='remote'){
   const ok=clear(P,m.target);
   if(ok){effect(mode,m.target,.57,{who:n,origin:xy(P.x,P.y)});tryHit(m,m.target,mode==='bolt'?4.6:3.5)}
   else tell('落点被阻挡');
   return
 }
 if(mode==='pulse'){tryHit(m,P,m.reach);return}
 if(mode==='chain'||mode==='swing'){
   m.target=e&&distance(P,e)<=m.reach&&clear(P,e)?xy(e.x,e.y):m.target;
   tryHit(m,m.target,1.4);return
 }
 // Guard against hitting an enemy that has crossed behind the attacking shoulder.
 const facing=e&&(e.x-P.x)*m.dx+(e.y-P.y)*m.dy;
 const canHit=e&&facing>=-.6&&distance(P,e)<=max(remaining,8.8);
 if(mode==='rock'||mode==='speed')effect(mode,P,.49,{origin:m.origin,dx:m.dx,dy:m.dy,who:n,
   socket:mode==='rock'?gonAttackAnchor(m):undefined});
 if(canHit)tryHit(m,P,max(remaining,8.8));
}
function combatStep(dt){
 for(let row of A.timers)for(let i=0;i<2;i++)row[i]=max(0,row[i]-dt);
 for(const k of ['moveTime','chainTime','camPunch','crush','comboClock','buffer','linkTime','linkFlash','dodgeTag'])A[k]=max(0,A[k]-dt);
 if(A.linkTime<=0)A.links=0;
 for(let a of A.trail)a.age+=dt;
 A.trail=A.trail.filter(a=>a.age<.27);
 for(let b of A.missiles){
   const length=min(dt*46,b.reach-b.life);
   const next=xy(b.x+length*b.dx,b.y+length*b.dy);
   if(!clear(b,next)){b.life=b.reach;continue}
   b.x=next.x;b.y=next.y;b.life+=length;
   if(tryHit(b,b,2.6))b.life=b.reach;
 }
 A.missiles=A.missiles.filter(b=>b.life<b.reach-.001);
 let e=A.enemy;
 if(e){
  e.stun=max(0,(e.stun||0)-dt);e.marked=max(0,(e.marked||0)-dt);
  if(A.drill){e.flash=max(0,e.flash-dt);P.energy=min(100,P.energy+dt*22)}
 }
 if(A.result)return;
 if(A.queue?.skill!=null&&A.act?.slot===-1&&A.act.hit&&A.act.time>=A.act.wind+.045&&A.links>=3&&
    !A.timers[P.fighter][A.queue.skill]&&P.energy>=skillPreview(A.queue.skill).cost){
   const prev=liveRig(A.time),slot=A.queue.skill;
   A.act=null;A.queue=null;skill(slot);
   if(A.act)A.act.from=prev
 }
 if(!A.act&&A.queue&&A.dash<=0){
   let q=A.queue;A.queue=null;
   if(q.switch!=null)switchHunter(q.switch);else skill(q.skill)
 }
 if(A.pressed||A.buffer>0||A.keys.has('j'))attack(false);
 const m=A.act;
 if(!m){
   if(A.drill){
     // Return to the starting mark between attacks so ranged attacks have room.
     let prev=P.x;P.x=max(389,P.x-dt*21);
     A.moving=prev>P.x?1:0;advanceStride(P.x-prev)
   }
   return
 }
 if(A.drill)A.moving=0;
 m.time+=dt;
 let travelTime=m.wind-m.time;
 const d=e?distance(P,e):Infinity;
 const fast=m.mode==='speed',close=['jab','claw','box','rock','speed'].includes(m.mode);
 if(!m.hit&&close&&travelTime<(fast?.18:.105)&&d>8.7){
   const maxReach=fast?13.6:m.mode==='rock'?7.4:5.3;
   let length=max(0,min(d-8.7,maxReach-distance(m.origin,P),dt*(fast?94:82)));
   if(length>.001){
    if(fast||m.mode==='claw'||m.mode==='rock'){
      A.trail.push({x:P.x,y:P.y,dx:m.dx,dy:m.dy,who:m.who,age:0,t:A.time,mode:m.mode})
    }
    advance(P,m.dx*length,m.dy*length,false)
   }
 }
 if(!m.hit&&m.time>=m.wind){m.hit=true;strikeFrame(m)}
 if(m.time>=m.wind+m.end)A.act=null;
}
function hitSound(mode,heavy){
 if(!P.sound||typeof AudioContext==='undefined')return;
 try{
  audioContext??=new AudioContext();
  const ac=audioContext,t=ac.currentTime;
  const freq=({rock:166,chain:1180,bolt:674,speed:522,remote:240})[mode]||224;
  for(let i=0;i<2;i++){
   const tone=ac.createOscillator(),vol=ac.createGain(),duration=i?.066:heavy?.32:.14;
   tone.type=i?'sawtooth':'triangle';tone.frequency.setValueAtTime(freq*(i?2:1),t);
   tone.frequency.exponentialRampToValueAtTime(i?98:36,t+duration);
   vol.gain.setValueAtTime(i?.032:heavy?.19:.12,t);
   vol.gain.exponentialRampToValueAtTime(.0001,t+duration);
   tone.connect(vol).connect(ac.destination);tone.start(t);tone.stop(t+duration)
  }
 }catch{}
}
