// 落星遗迹、赤枫台地、回声石阵。每次蓄力只锁定一次，预警和结算共用地面坐标。
// A spar uses a transient copy. Never change or serialise the field party while sparring.
const spirits={
  [bellSpiritId]:{name:'桥铃的念偶',max:86,speed:7,range:15,wait:1.06,power:16,color:'#8df9e2'},
  5:{name:'双尾星狐',move:'星火扑落',max:140,speed:8,range:10,wait:.87,power:24,
     color:'#82ffe6',sky:['#126285','#86e7c9'],hint:'圆心锁定后，向圈外疾行。',tip:'向圈外疾行'},
  9:{name:'丹枫隼',move:'赤羽掠阵',max:168,speed:9,range:16,wait:.76,power:26,
     color:'#ffbc87',sky:['#ae354e','#ffc073'],hint:'羽刃沿直线扫过，向两侧避开。',tip:'侧身躲开红带'},
 13:{name:'鸣晶玄龟',move:'回声震环',max:192,speed:5.5,range:15,wait:1.12,power:30,
     color:'#e4c4ff',sky:['#44306d','#bc9bfc'],hint:'贴近晶壳进内圈，或退到环外。',tip:'进入内圈或退远'}
};
function spawnSpirit(spot,spar=false){
 const hp=spirits[spot.id].max*(spar?3:1);
 return {...spot,hp,maxHp:hp,flash:0,lock:null,wait:spar?.64:1.1,home:spot,
         stun:0,marked:0,step:0,attack:0,side:P.x>=spot.x?1:-1}
}
function openGuide(){
 if(A.spar||A.drill||A.act||A.enemy||A.down)return;
 A.page=trials.findIndex(e=>!P.wins.includes(e.id));if(A.page<0)A.page=0;
 openMenu('guide')
}
function startSpar(id){
 const spot=trials.find(e=>e.id===id);
 if(!spot||A.drill||(!A.spar&&(A.enemy||A.act||journeyState)))return;
 if(!A.spar){
   release();cancel();closeMenu();saveGame();journeyState={P,A}
 }
 const f=P.fighter;
 P={...journeyState.P,...xy(sites[id].x,sites[id].y),fighter:f,hp:100,energy:100,
    wins:journeyState.P.wins.filter(i=>i!==id),found:[...journeyState.P.found],seals:[...journeyState.P.seals]};
 A=model();A.spar=id;A.area=id;A.enemy=spawnSpirit(spot,true);
 const d=distance(spot,P);
 A.dx=(spot.x-P.x)/d;A.dy=(spot.y-P.y)/d;
 A.camX=(spot.x+P.x)/2;A.camY=(spot.y+P.y)/2;A.focusTime=1;
 sound('find')
}
function leaveSpar(guide=false){
 if(!A.spar||!journeyState)return;
 const id=A.spar,selected=P.fighter;
 ({P,A}=journeyState);journeyState=null;
 P.fighter=selected;release();clearStrike();saveGame();
 if(guide){openGuide();A.page=trials.findIndex(s=>s.id===id)}
}
function beginLock(e){
 const type=spirits[e.id],duration=type.wait;
 const dx=P.x-e.x,dy=P.y-e.y,d=hypot(dx,dy);
 const a=d>.01?atan2(dy,dx):e.side>0?0:PI;
 const aim={id:e.id,duration,a,dx:cos(a),dy:sin(a)};
 if(e.id===bellSpiritId)return {...aim,shape:'disc',x:P.x,y:P.y,r:5.8};
 if(e.id===5)return {...aim,shape:'disc',x:P.x,y:P.y,r:6.8};
 if(e.id===9)return {...aim,shape:'lane',x:e.x,y:e.y,width:3.15,start:-1,end:20};
 return {...aim,shape:'ring',x:e.x,y:e.y,inner:5.8,r:16.5}
}
function dangerAt(z,q){
 if(z.shape==='lane'){
   const x=q.x-z.x,y=q.y-z.y,t=x*z.dx+y*z.dy;
   return t>=z.start&&t<=z.end&&abs(x*z.dy-y*z.dx)<=z.width
 }
 const d=distance(z,q);
 return d<=z.r&&d>=(z.inner||0)
}
function chargeLink(){
 A.links=3;A.linkTime=1.55;A.linkFlash=.35
}
function knockout(){
 clearStrike();release();cancel();A.missiles=[];A.dash=0;P.hp=0;A.down=1.38;A.regen=5;
 A.dx=A.enemy?.x<P.x?-1:1;A.dy=0;A.moving=0;
 if(A.spar)A.result='lost';
}
function wakeUp(){
 const safe=sites.filter(s=>P.found.includes(s.id)&&!spirits[s.id]);
 if(northAidOpen())safe.push({...northRoadSites.aid,name:'北道医棚'});
 const rest=closest(safe)||sites[0];
 P.hp=100;P.energy=100;P.x=rest.x;P.y=rest.y;
 A=model();A.area=rest.id??closest(sites,rest).id;tell('体力耗尽　在'+rest.name+'醒来');saveGame()
}
function resolveLock(e){
 const z=e.lock,amount=spirits[e.id].power;
 effect('unleash',z,.52,{zone:z});e.attack=.38;
 if(e.id===bellSpiritId){
   e.exposed=2.3;
   tell('铃灵现形，趁现在攻击',2.2)
 }
 if(!z.evaded&&dangerAt(z,P)&&A.dash<=0&&clear(e,P)){
    P.hp=max(0,P.hp-amount);A.hurt=.39;A.regen=6;A.camPunch=.19;
    A.comboClock=A.linkTime=A.links=0;
    effect('hit',P,.6,{amount:-amount});sound('hit');
    if(P.hp===0)knockout()
 }
 e.lock=null;e.wait=A.spar?.76:1.1
}
function updateEnemies(dt){
 if(A.drill||A.down||A.result)return;
 const spot=closest(trials.filter(e=>!P.wins.includes(e.id)));
 if(!A.spar&&!A.enemy&&spot&&distance(P,spot)<20){
   A.enemy=spawnSpirit(spot);
   if(!A.quiet)tell(spirits[spot.id].name+'　'+spirits[spot.id].tip,2)
 }
 const e=A.enemy;if(!e)return;
 if(!A.spar&&distance(P,e.home)>26){A.enemy=null;A.links=A.linkTime=0;return}
 const s=spirits[e.id];
 e.flash=max(0,e.flash-dt);e.attack=max(0,e.attack-dt);e.walking=false;
 if(e.id===bellSpiritId)e.exposed=max(0,(e.exposed||0)-dt);
 if((A.quiet&&!e.lock)||e.stun>0)return;
 e.wait-=dt;
 if(e.lock){if(e.wait<=0)resolveLock(e);return}
 const d=distance(P,e),x=d>.001?(P.x-e.x)/d:e.side,y=d>.001?(P.y-e.y)/d:0;
 if(abs(x)>.05)e.side=x<0?-1:1;
 // Keep the muzzle away from the actor's face. Only the apparition yields the ground.
 if(e.attack<.16){
   const spacing=e.id===13?7.6:e.id===9?9.6:8.5;
   const k=d<5.4?-min(5.4-d,dt*13):d>spacing?min(d-spacing,s.speed*dt):0;
   if(k){
     const prev=xy(e.x,e.y);advance(e,k*x,k*y);
     e.walking=distance(e,prev)>.001;e.step+=distance(e,prev)*1.1
   }
 }
 if(e.wait<=0&&!e.exposed&&distance(P,e)<=s.range&&clear(P,e)){
    e.lock=beginLock(e);e.wait=e.lock.duration
 }
}
function advanceResults(dt){
 if(A.down>0){
   A.down=max(0,A.down-dt);
   if(!A.down&&!A.spar){wakeUp();return}
 }
 if(A.spar&&A.result){
   A.elapsed+=dt;
   if(A.elapsed>=1.4)openMenu('result')
 }
}
