()=>{
 const assert=(ok,why)=>{if(!ok)throw Error(why)};
 const directions=Array.from({length:8},(_,i)=>i*PI/4);
 let poses=0,landings=0,pixels=0;
 const scale=fieldBodyScale(),npc=fieldNpcScale('person');
 assert(!A.drill&&!A.spar&&scale>.4&&scale<.7,'exploration scale drifted');
 assert(npc>.65&&npc<.9,'NPC scale must match architecture');
 const heroHeight=abs(fieldCharacterGeometry.hairTop)*scale;
 const npcHeight=91*npc;
 assert(heroHeight/npcHeight>.87&&heroHeight/npcHeight<1.22,'NPC and player became different species of scale');
 for(let n=0;n<4;n++)for(const yaw of directions){
  const dx=sin(yaw),dy=cos(yaw),length=fieldStrideLength(dx,dy);
  let planted=[null,null];
  for(let frame=0;frame<64;frame++){
   const phase=frame*TAU/64;
   const r={n,t:phase/4,o:{dx,dy,phase,move:1}};
   const p=fieldCharacterPose(r);
   assert(p.legs.length===2&&p.arms.length===2,'missing limb');
   assert(p.legs.every(l=>Number.isFinite(l.knee.x)&&Number.isFinite(l.foot.y)),'non-finite limb');
   assert(p.arms.every(a=>a.wrist.y>-75&&a.wrist.y<2),'detached arm');
   p.legs.forEach((l,i)=>{
    if(!l.sample.planted){planted[i]=null;return}
    const world=xy(dx*length*frame/64+p.sign*l.foot.x,dy*length*frame/64+l.foot.y);
    if(planted[i]){
     assert(distance(planted[i],world)<1e-6,'foot slides on planted phase '+[n,yaw,i,frame]);
     landings++
    }else planted[i]=world
   });
   poses++
  }
  const cv=surface(270,220);switchC(cv);
  at(130,175,1.1);drawFieldHunter({n,t:0,o:{dx,dy,phase:0,move:0}});done();
  const data=c.getImageData(0,0,270,220).data;
  assert(data.some((x,i)=>i%4===3&&x>0),'invisible hunter '+n+':'+yaw);
  pixels++
 }
 // A Paper projectile must emerge from the hand of the new field sprite,
 // rather than from the coordinate of the old 3D rig.
 const previousMove=A.act,previousFighter=P.fighter;
 for(let n=0;n<4;n++){
  P.fighter=n;const move={mode:'paper'};A.act=move;
  const pose=fieldCharacterPose(liveRig(A.time));
  const shot=gonAttackAnchor(move);
  assert(!!shot&&distance(shot,xy(pose.sign*pose.hand.x*scale,pose.hand.y*scale))<1e-7,
   'projectile originates at sprite wrist: '+n);
 }
 P.fighter=previousFighter;A.act=previousMove;
 return {poses,landings,pixels,sockets:4,heroHeight:round(heroHeight*10)/10,npcHeight:round(npcHeight*10)/10}
}
