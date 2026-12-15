// 晴帆港，晴午。石板从中栈桥通向北门；海青、麦金、绿衣和朱橙分层交叠。
// 足底与石板接触，袖口连手掌，领口承托头颈，背囊扣在肩后。
// This small-field illustration is deliberately NOT the close-up Blender rig:
// all four hunters share a fixed foot anchor, short two-part legs, solid arms,
// a large readable head, and one distance-driven gait. Cutscenes keep their rigs.
const fieldStrideLength=(dx,dy)=>45-6*abs(dy);
const fieldCharacterGeometry=Object.freeze({
 hairTop:-135,headCenter:-85,shoulder:-68,waist:-38,foot:0,
 headWidth:43,torsoWidth:39,bootWidth:14
});

function fieldSegment(a,b,wa,wb,color,edge=outline,glint){
 const dx=b.x-a.x,dy=b.y-a.y,len=max(.01,hypot(dx,dy));
 const nx=-dy/len,ny=dx/len;
 c.beginPath();
 c.moveTo(a.x+nx*wa,a.y+ny*wa);
 c.quadraticCurveTo(mix(a.x,b.x,.52)+nx*mix(wa,wb,.52),mix(a.y,b.y,.52)+ny*mix(wa,wb,.52),b.x+nx*wb,b.y+ny*wb);
 c.lineTo(b.x-nx*wb,b.y-ny*wb);
 c.quadraticCurveTo(mix(a.x,b.x,.52)-nx*mix(wa,wb,.52),mix(a.y,b.y,.52)-ny*mix(wa,wb,.52),a.x-nx*wa,a.y-ny*wa);
 c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=edge;c.lineWidth=1.35;c.stroke();
 if(glint){line(glint,1.05,a.x-nx*wa*.43,a.y-ny*wa*.43,b.x-nx*wb*.46,b.y-ny*wb*.46)}
}
function fieldShoe(n,x,y,step,far){
 const boot=['#247b49','#6068b8','#67422d','#253750'][n];
 const trim=['#e0a243','#f7f0e9','#f5d69e','#ffffff'][n];
 at(x,y,1,1,clamp(step*.013,-.16,.16));
 shape(boot,'M-7 -6 Q-2 -8 3 -6 L7 -3 Q11 -2 10 3 Q2 6 -8 4Z',outline,1.5);
 shape(n===1?'#f2ecfd':'#40352f','M-8 2 Q1 4 10 2 L10 5 Q0 8 -8 5Z');
 line(trim,1.2,-3,-3,2,-3,5,-1);
 if(n===0)box(-6,-6,11,2,'#b8cd66',1);
 if(n===1)line('#e2f9ff',.8,-2,-4,1,-2,4,-3);
 done()
}
function fieldLeg(n,side,pose,coat){
 const l=pose.legs[side===-1?0:1];
 const shorts=n===0||n===1;
 const cloth=n===1?'#413b9a':n===2?'#e9e4ef':Hcol(n,coat);
 const dark=n===1?'#2b2a65':n===2?'#bbc4d8':shadeSuit[n];
 const skin=lightSkin[n];
 const knee=l.knee,foot=l.foot,hip=l.hip;
 fieldSegment(hip,knee,6.6,5.3,cloth,outline,n===0?'#73d487':n===3?'#50668b':'#aabce2');
 if(shorts){
  at(hip.x,hip.y,1,1,atan2(knee.y-hip.y,knee.x-hip.x));
  shape(dark,'M-6 -7 L15 -6 L15 6 L-6 7Z');
  box(9,-6,7,12,n===0?'#279e52':'#4d44a2',1.3);
  done();
  fieldSegment(knee,foot,4.2,3.2,skin,outline,'#ffe4ba');
  fieldSegment({x:mix(knee.x,foot.x,.7),y:mix(knee.y,foot.y,.7)},foot,4.7,4.3,
    n===0?'#27865b':'#6963ae',outline,n===0?'#78bb70':'#c2caf4');
 }else{
  fieldSegment(knee,foot,5.2,3.9,cloth,outline,n===2?'#fffbea':'#6781aa');
  ell(knee.x,knee.y,3.2,3.1,dark);
 }
 fieldShoe(n,foot.x,foot.y,l.sample.step,side<0)
}
function fieldHand(n,x,y,back){
 ell(x,y,5.2,5.5,outline);ell(x-.2,y-.3,4.05,4.2,lightSkin[n]);
 ell(x-1.5,y-2,1.45,.9,'#fff2cf');
 if(back)line(shadeSkin[n],.8,x-1,y+2,x+2,y+2)
}
function fieldArm(n,side,pose,coat,far){
 const arm=pose.arms[side===-1?0:1];
 const cloth=n===2?'#fff9e8':n===1?'#f3f4ff':Hcol(n,coat);
 const dark=n===1?'#9ba8dd':n===2?'#d9e2ed':shadeSuit[n];
 fieldSegment(arm.shoulder,arm.elbow,6.7,5.6,cloth,outline,dark);
 fieldSegment(arm.elbow,arm.wrist,5.4,4.3,cloth,outline,
  n===0?'#83d9a4':n===2?'#fffdf4':n===3?'#afc5d6':'#e8faff');
 ell(arm.elbow.x,arm.elbow.y,3.6,3.8,cloth);
 const cuff=n===0?'#f7a541':n===1?'#8586d2':n===2?'#d8a843':'#f5f8ff';
 fieldSegment({x:mix(arm.elbow.x,arm.wrist.x,.80),y:mix(arm.elbow.y,arm.wrist.y,.80)},
  {x:mix(arm.elbow.x,arm.wrist.x,.91),y:mix(arm.elbow.y,arm.wrist.y,.91)},4.8,4.8,cuff,outline);
 fieldHand(n,arm.wrist.x,arm.wrist.y,pose.back);
}
function fieldTorso(n,coat,back,t,move){
 const cloth=Hcol(n,coat),dark=n===1?'#bec7eb':n===2?'#204176':shadeSuit[n];
 const light=n===0?'#61d27c':n===1?'#fffdf8':n===2?'#5e91ce':'#65809e';
 // Rounded shoulders grow out of the collar, not from free-floating arms.
 shape(cloth,'M-13 -72 Q-19 -71 -20 -63 L-18 -44 Q-17 -37 -13 -36 L14 -36 Q18 -37 19 -45 L20 -63 Q19 -70 13 -72 L7 -75 L-8 -75Z',outline,1.7);
 shape(dark,'M-16 -65 Q-11 -67 -10 -61 L-10 -45 Q-5 -38 4 -38 L-13 -38 Q-18 -42 -18 -49Z');
 shape(light,'M-11 -70 Q0 -74 12 -70 L13 -66 Q0 -67 -11 -65Z');
 if(n===0){
  shape('#219d54','M-13 -66 L0 -64 L0 -43 L-13 -43Z');
  line('#f7a047',2.6,0,-66,0,-39);line('#ffda74',.9,-1,-65,-1,-39);
  line('#d18c34',1.8,-8,-72,8,-72);
  box(-14,-42,28,5,'#755236',2);box(-4,-43,8,6,'#ffd777',1.5);
  for(let side of [-1,1])line('#1e6e4f',1.2,side*8,-50,side*13,-47);
 }else if(n===1){
  shape('#edf6ff','M-9 -68 Q0 -70 8 -68 L10 -42 L-9 -42Z');
  shape('#6a6aaf','M-10 -71 L-7 -63 L0 -60 L7 -63 L10 -71 L4 -72 L0 -67 L-4 -72Z');
  line('#a8b6e0',1.2,-11,-41,11,-41);
  box(-15,-40,30,3,'#716db1',1.5)
 }else if(n===2){
  shape('#fff9e9','M-12 -73 L-8 -61 L0 -56 L9 -62 L12 -73 L7 -73 L0 -65 L-8 -74Z');
  line('#f5b945',2.6,0,-63,0,-35);
  for(let s of [-1,1])line('#f6c767',1.7,s*14,-69,s*11,-55,s*15,-43);
  shape(cloth,'M-16 -39 L16 -39 L19 -30 Q0 -27 -19 -30Z',outline,1.1);
  line('#ffdc7b',1.5,-17,-32,17,-32);
  ell(0,-52,3,3,'#ffd35b');ell(0,-52,1.5,1.5,'#3167a0')
 }else{
  shape('#fffbed','M-9 -71 L9 -71 L6 -40 L-6 -40Z');
  shape('#344867','M-14 -71 L-4 -62 L-11 -44 L-5 -39 L-16 -40Z M14 -71 L4 -62 L11 -44 L5 -39 L16 -40Z');
  shape('#df4560','M-3 -66 L0 -70 L3 -66 L2 -60 L4 -50 L0 -44 L-4 -50 L-2 -60Z');
  line('#f1f5ff',1.2,-16,-39,16,-39);
  for(let y of [-52,-44])ell(8,y,1.35,1.35,'#f3d68e')
 }
 if(back){
  shape('#102e4560','M-13 -67 L-5 -67 L-4 -42 L-14 -40Z');
  if(n===0){
   box(-10,-64,20,18,'#c67643',4);box(-8,-61,16,12,'#eca760',2);
   line('#4d7756',2,-12,-66,-11,-42);line('#4d7756',2,11,-66,10,-42)
  }
 }
}
// Build an anatomical pose once; the same foot coordinates are inspectable in QA.
function fieldCharacterPose(r){
 const {n,o}=r,dx=o.dx??0,dy=o.dy??1;
 const side=abs(dx)>.56,back=dy<-.52,sign=dx<-.15?-1:1;
 const move=clamp(o.move||0,0,1),phase=o.phase||0;
 const strike=clamp(o.strike||0,0,1),power=clamp(o.power||0,0,1),hurt=clamp(o.hurt||0,0,1);
 const low=clamp(o.low||0,0,1),fall=clamp(o.fall||0,0,1);
 const bob=-(abs(sin(phase))*2.2+1.05)*move-.6*sin(r.t*3.3)*(1-move)+6*low+12*fall+2*hurt;
 const legs=[-1,1].map(i=>{
  const sample=strideSample(phase,i<0,fieldStrideLength(dx,dy));
  const hip=xy(i*7,-36+bob),foot=xy(i*(side?6.5:8)+abs(dx)*sample.step*move,
     -4+dy*sample.step*move-sample.lift*.57*move);
  const knee=xy(mix(hip.x,foot.x,.58)+i*(side?1:1.3),mix(hip.y,foot.y,.56)-sample.lift*.09*move);
  return {sample,hip,knee,foot}
 });
 const arms=[-1,1].map(i=>{
  const swing=sin(phase+(i===-1?PI:0))*move;
  const shoulder=xy(i*18,-65+bob),elbow=xy(i*(21+abs(swing)*2)-swing*(side?1.3:1),-53+bob+max(0,swing)*3);
  let wrist=xy(i*19-swing*7,-40+bob+swing*4);
  if(strike>0){wrist=xy(i*17+sign*strike*17,-49+bob-14*strike)}
  if(power>0){wrist=xy(i*17+sign*power*8,-49+bob-11*power)}
  if(fall>0){wrist=xy(i*17+sign*fall*11,-41+bob+10*fall)}
  return {shoulder,elbow,wrist}
 });
 return {n,side,back,sign,move,phase,bob,legs,arms,head:xy(side?2:0,-85+bob),hand:arms[1].wrist}
}
function drawFieldHunter(r,coat=0){
 const p=fieldCharacterPose(r),n=p.n;
 // A common world anchor: the ground shadow is drawn by render.js, not here.
 at(0,0,p.sign,1);
 fieldLeg(n,-1,p,coat);
 fieldArm(n,-1,p,coat,true);
 fieldLeg(n,1,p,coat);
 at(0,p.bob);
 fieldTorso(n,coat,p.back,r.t,p.move);
 done();
 at(p.head.x,p.head.y,1.31,1.27,-.025*sin(p.phase)*p.move);
 hunterHead(n,p.side,p.back,r.o.hurt>.4||r.o.fall>.3,
    (r.o.power||0)>.3||(r.o.guard||0)>.6,p.side?2:0);
 done();
 fieldArm(n,1,p,coat,false);
 done()
}
function fieldNpcScale(kind){
 return {person:.79,harborCourier:.77,fieldWalker:.77,fogStretcher:.71}[kind]||.79
}
