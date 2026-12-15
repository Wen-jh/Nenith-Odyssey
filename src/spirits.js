// A trial apparition has an elongated muzzle, a plated ruff and forked tails.
// The animal companion remains a fox and uses its original walk cycle.
function foxSpirit(e,t,side){
 const float=sin(t*4)*2,snap=e.flash>0?sin(e.flash/.21*PI):0;
 const col=e.stun>0?'#94dfff':'#65ffe0';

 at(-snap*6*side,0,side,1);
 for(let j of [-1,1]){
  at(-17,-33,1,1,.36*j+.12*sin(4*t+j));
  oshape('M17 -5 Q-13 2 -17 -24 Q-20 -48 -48 -43 Q-37 -34 -41 -24 Q-46 5 -2 6Z','#144666');
  shape('#28b5b2','M-4 -3 Q-20 -7 -23 -20 Q-27 -35 -43 -40 Q-34 -30 -37 -22 Q-40 -3 -4 -3');
  shape(col,'M-45 -41 Q-30 -39 -27 -25 L-31 -28 L-30 -19 L-35 -23 L-35 -14 Q-36 -32 -45 -41');
  done()
 }
 for(let j=0;j<2;j++){
  let u=e.walking?sin(e.step)*(j?1:-1):0;
  at((j?6:-6)+u*6,(j?0:-3)-max(0,u)*4);
  oshape('M-26 -35 L-5 -27 L-21 -15 L-24 -6 Q-16 -6 -14 -1 L-30 -1 L-32 -15 L-27 -22Z',j?'#236380':outline);
  oshape('M9 -33 L23 -33 L18 -19 L21 -6 Q28 -6 29 -1 L14 -1 L10 -20Z',j?'#276480':outline);
  if(j){line(col,2.1,13,-19,18,-13,19,-18);line(col,1.9,-29,-14,-25,-10,-23,-14)}
  done()
 }
 at(-5*snap+(e.attack||0)*18,-float-snap*6+(e.lock?4:0));
 oshape('M-32 -29 Q-27 -55 -4 -50 L25 -54 L25 -24 Q11 -12 -9 -22 L-25 -16Z','#206180');
 shape('#449aaa','M-30 -34 Q-18 -56 12 -44 L7 -38 L-10 -33 L-6 -39 L-21 -32 L-17 -40Z');
 oshape('M30 -54 L-12 -66 L-6 -55 L-21 -58 L-11 -46 L-23 -43 L-8 -36 L-14 -31 L5 -27 L3 -17 L14 -23 L22 -16 L28 -37Z','#173252');
 shape('#399496','M-7 -61 L8 -53 L-6 -53 L5 -42 L-16 -43 L4 -35 L-6 -31 L13 -32 L7 -25 L19 -29 L15 -49Z');
 at(19,-48,1,1,e.lock?.16:-.04-snap*.23);
 oshape('M-20 -6 L-23 -30 L-7 -18 L6 -17 L17 -29 L18 -8 L22 0 L29 5 L23 13 L10 16 L-4 9 L-17 11 L-12 4 L-24 2Z','#153655');
 poly('#4396af',-19,-23,-9,-15,-16,-10);poly('#53abb8',9,-15,15,-22,15,-10);
 shape('#e3f2df','M-13 -12 L-3 -5 L4 -10 L17 -14 L16 -3 L23 3 L28 5 L23 12 L11 14 L1 5 L-12 7 L-7 2 L-19 -1 L-11 -3Z');
 poly('#1f364e',-7,-6,8,-2,4,3,-2,1);poly('#1f364e',10,-3,18,-6,17,0,12,1);
 line(e.lock?'#ff5440':col,1.64,-2,-3,4,-.5);line(col,1.27,13,-1.6,16,-3);
 poly(outline,20,3,29,4,25,8,21,7);
 line(outline,1.1,13,8,22,10,24,8);poly(ivory,15,9,18,10,17,14);
 poly('#ef8c50',1,-16,6,-25,11,-16,6,-5);sparkle(6,-15,7,ivory);
 for(let i of [-1,1]){
  at(i<0?-12:11,-15,i*.78,.87);
  oshape('M-2 1 L6 -8 L12 -25 L12 -10 L6 2Z','#ffd273');line('#fffae1',1.5,4,-4,10,-16);done()
 }
 done();done();done();
}
// 丹枫隼。翅膀从胸腔两侧展开，外侧飞羽依次滞后，蓄力时向后收。
function pinion(t,far,wind,beat){
 const base=far?'#762c58':'#a42e4d',warm=far?'#b43743':'#ee5032';
 const lit=far?'#ef8646':'#ffb13c';
 at(far?4:-10,far?-12:-7,far?-.77:1,far?.82:1,(far?.08:-.17)+.21*beat-.38*wind);
 oshape('M8 5 Q-12 -33 -45 -43 Q-39 -36 -37 -24 L-26 -4 L-10 9Z',base,1.35);
 for(let k=0;k<6;k++){
   const p=k/5;
   at(-18+8*p,-19+25*p,1.05-p*.24,1,-.23-k*.205+.13*sin(t*6-k*.4));
   oshape('M6 8 Q-17 9 -32 -9 L-45 -29 Q-28 -21 -17 -18 Q-6 -15 6 0Z',base,1.28);
   shape(warm,'M-37 -21 Q-26 -11 -3 -9 L4 3 Q-16 5 -37 -21');
   shape(lit,'M-42 -26 L-26 -17 L-19 -12 L-27 -13 L-23 -7 Q-34 -12 -42 -26');
   line('#ffe08a',.85,-38,-22,-26,-14,-18,-11);done()
 }
 oshape('M5 9 Q-7 14 -21 8 L-18 4 L-31 -2 L-25 -5 L-38 -18 L-30 -17 L-42 -32 Q-12 -28 7 -6Z',warm);
 shape(lit,'M-38 -29 Q-11 -23 0 -9 L-11 -11 L-5 -6 L-18 -10 L-15 -6 L-29 -14 L-21 -13Z');
 shape('#ffedaf','M-31 -25 Q-11 -19 -6 -13 L-21 -18 L-16 -16Z');done()
}
function mapleHawk(e,t,side){
 const beat=sin(t*5.3),wind=e.lock?unit(1-e.wait/e.lock.duration):0;
 const snap=e.flash>0?sin(e.flash/.21*PI):0,launch=(e.attack||0)/.38;
 at(-snap*8*side,-46+beat*3+wind*5-launch*5,side*.88,.88,.1*snap+.09*wind);
 for(let i of [-1,0,1]){
   at(-15,4,.92,.92,.27*i-.07*sin(4*t+i));
   oshape('M12 -6 Q-9 10 -31 13 L-54 6 Q-33 32 -10 18 L11 6Z','#842454');
   shape('#f85931','M-48 10 Q-34 21 -6 12 L-26 19 L-21 20 Q-35 22 -48 10');
   shape('#ffce6b','M-51 8 L-33 13 L-40 14 L-31 18 L-39 16Z');done()
 }
 pinion(t,true,wind,beat);
 for(let i of [-1,1]){
   at(i*8,9+i*3,1,1,.24+.26*beat);
   oshape('M-5 -4 L4 -2 L3 7 L10 13 L8 18 L6 13 L1 12 L0 17 L-2 14 L-5 15 L-3 9Z','#f1a035');
   line('#fff1a3',1,-1,0,-.4,8,5,11);done()
 }
 oshape('M-31 8 Q-14 -17 6 -21 Q23 -23 26 -6 Q25 12 1 18 L-11 14 L-10 19 L-26 11Z','#c63742',1.4);
 shape('#ffb536','M-20 10 L-6 1 L-1 7 L8 3 L3 10 L17 8 Q11 18 -4 15Z');
 pinion(t,false,wind,beat);
 at(13,-17,1,1,-.06+wind*.22-snap*.28);
 oshape('M-16 1 L-26 -18 L-15 -14 L-20 -28 L-3 -19 L-8 -33 L5 -24 L12 -14 Q26 -9 24 5 L19 11 L11 12 L3 21 L1 14 L-10 19 L-7 12 L-20 10Z','#bd314b',1.44);
 shape('#ff8a2b','M-19 -15 L-12 -11 L-16 -24 L-1 -14 L-5 -29 L7 -21 L13 -11 L8 -14 L8 -8 L1 -11 L4 -5Z');
 shape('#fff3c6','M-16 -5 L-2 0 L6 -4 L16 -9 L21 -6 L20 1 L22 9 L12 8 L6 16 L1 11 L-6 15 L-3 10 L-13 7 L-6 6Z');
 oshape('M14 4 Q28 -2 29 8 L26 14 L23 10 L14 9Z','#ffac2b');
 shape('#ffe889','M16 5 Q25 0 28 7 L23 5Z');
 poly(outline,-5,-2,16,-7,11,2,5,4);
 ell(8,-.65,3.2,3.5,e.lock?'#ff7061':'#ffc23a');ell(9,-1,1.5,2.4,outline);ell(7.8,-2.2,.85,.85,ivory);
 line('#fff2bf',1.6,-6,-3,4,-4,18,-9);
 poly('#673057',-10,-9,-7,-19,-3,-10,-6,-3);sparkle(-6.8,-11,5,'#ffe894');
 done();done()
}
// 玄龟的前后足落在同一块地带，晶簇和背甲随呼吸及冲击一起运动。
function geodeTurtle(e,t,side){
 const snap=e.flash>0?sin(e.flash/.21*PI):0;
 const charge=e.lock?unit(1-e.wait/e.lock.duration):0,smash=(e.attack||0)/.38;
 const glow=charge>.72?'#fffbd4':'#a6fffa';
 at(-snap*5*side,0,.91*side,.91);
 oshape('M-32 -30 L-64 -21 L-56 -18 L-61 -13 L-30 -12Z','#463a72');
 shape('#947bd6','M-57 -21 L-31 -27 L-36 -20 L-49 -18Z');
 for(let depth of [-1,1])for(let j of [-1,1]){
   let step=e.walking?sin(e.step)*j*depth:0;
   at(j*25+depth*6+step*5,depth<0?-5:-1-max(0,step)*4);
   oshape('M-7 -27 L9 -27 L12 -7 L16 -1 L-10 -1 L-11 -13Z',depth===1?'#455080':'#25335c');
   if(depth===1){
     shape('#687aad','M-8 -22 L9 -22 L8 -16 L0 -12 L-6 -14Z');
     line('#cf9c69',2,-8,-10,1,-7,10,-11);
     for(let k=0;k<3;k++)oshape('M'+(-5+k*7)+' -1 l4 -6 4 6Z','#ffe0a3',.8)
   }
   done()
 }
 at(-2,-24+1.1*sin(3*t)+charge*5-4*snap-smash*6);
 oshape('M-43 -4 Q-38 -42 -10 -44 Q29 -47 42 -3 L28 9 L-24 10Z','#332e58',1.6);
 shape('#7d61af','M-40 -7 L-30 -28 L-15 -37 L-12 -17 L-22 -8 L-20 3Z');
 shape('#544088','M-18 -9 L-7 -21 L11 -19 L18 -5 L12 5 L-14 6Z M18 -19 L26 -31 L39 -6 L24 5Z');
 for(let j of [-1,1])line('#eeac64',1.6,j*9,-35,j*11,-20,j*22,-12,j*18,1);
 for(let [x,y,size,a] of [[-28,-21,.77,-.46],[24,-23,.84,.48],[-11,-30,1.04,-.21],[9,-29,.85,.32],[0,-24,1.15,.04]]){
   at(x,y,size,size,a);
   oshape('M-10 5 L-9 -20 L0 -36 L11 -23 L9 2 L1 10Z','#7048a8',1.37);
   shape('#b386ff','M-8 -19 L0 -33 L1 -13 L-2 6 L-8 2Z');
   shape('#e8ceff','M0 -34 L9 -22 L1 -16 L-8 -20Z');
   shape('#975bec','M1 -16 L9 -21 L6 -4 L2 4Z');
   line(glow,1.35,-7,-20,0,-32,1,-15,-2,1);done()
 }
 oshape('M-49 -9 Q-12 1 41 -11 L45 0 L25 8 L-29 9 L-50 0Z','#a56551');
 line('#ffd386',3.5,-47,-6,-27,0,19,-1,42,-7);
 for(let j of [-1,0,1]){
   at(j*22,-5-abs(j)*2);
   oshape('M-9 0 L0 -10 L10 0 L1 10Z','#ffe299');poly('#3c3469',-6,0,0,-6,7,0,0,7);sparkle(0,0,4+charge*2,glow);done()
 }
 at(37-6*charge,-6,1,1,-.25+charge*.39);
 oshape('M-12 -11 L-8 -20 L2 -17 Q22 -18 24 0 L30 7 L20 16 L1 14 L-8 10 L-6 3 L-15 3Z','#485780',1.65);
 shape('#8a9dcc','M-10 -11 L-5 -18 L6 -15 L18 -11 L21 -5 L11 -8 L4 -4Z');
 shape('#efbd7a','M-2 4 L9 7 L27 5 L22 13 L5 12Z');
 poly(outline,0,-4,16,-7,12,1,5,2);ell(9,-2,3,2.4,e.lock?'#ff9c72':glow);ell(10,-2,1,1.9,outline);
 line('#252b50',1.2,14,8,23,8,28,6);line('#f2ab64',2,-6,-6,6,-9,19,-9);
 done();done();done()
}
function spiritArt(e,t,side){
 if(e.id===bellSpiritId){
   const solid=e.exposed>0;
   at(0,0,side,.86);
   c.globalAlpha*=solid?.94:.48+.08*sin(t*7);
   halo(0,-46,68,solid?'#fff4a4a6':'#8df9e2a6');deer(t);
   ring(0,-24,29,8,solid?'#ffd574':'#8df9e2',2);
   done()
 }
 else if(e.id===9)mapleHawk(e,t,side);
 else if(e.id===13)geodeTurtle(e,t,side);
 else foxSpirit(e,t,side)
}
function guardian(e,t,side){
 shadow(0,0,e.id===9?28:41,10);
 spiritArt(e,t,e.side||side);
 if(e.stun>0)boltLine(xy(-26,-61),xy(22,-20),'#eefbff','#57bcff',floor(t*13),1.36);
 if(e.marked>0){ring(0,0,36,9,'#61ffdc',1.92);spirals(0,-1,39,t*8,'#d7fff7',1.5)}
 if(!A.drill&&!A.spar){
   const y=e.id===9?-130:-106;
   box(-34,y,68,7,outline,4);box(-32,y+2,64*e.hp/e.maxHp,3.3,'#ff7747',2);
   if(e.lock)label('!',0,y-12,20,'#ff4725')
 }
}
// Both outline and fill use the exact dimensions sampled by dangerAt().
function zonePath(z){
 c.beginPath();
 if(z.shape==='lane')c.rect(z.start*10,-z.width*10,(z.end-z.start)*10,z.width*20);
 else{
   c.arc(0,0,z.r*10,0,TAU);
   if(z.inner){c.moveTo(z.inner*10,0);c.arc(0,0,z.inner*10,0,TAU,true)}
 }
}
function warningArt(z,q){
 const lane=z.shape==='lane',p=unit(q),danger=p>.78;
 at(z.x*10,z.y*10,1,1,lane?z.a:0);
 zonePath(z);c.fillStyle=danger?'#ff341777':'#dc343a59';c.fill('evenodd');stroke('#8f1a37',4);stroke('#fff3c0',1.85);
 c.save();c.clip('evenodd');
 if(lane){
   box(z.start*10,-z.width*10,p*(z.end-z.start)*10,z.width*20,'#ff5e315e');
   for(let i=-1;i<10;i++){
     const u=i*26+q*52;
     line('#ffedb7b8',2.5,u,-20,u+12,0,u,20)
   }
 }else{
   let r=10*mix(z.inner||0,z.r,p);
   ring(0,0,r,r,'#ff5031',5);ring(0,0,max(.01,r-1),max(.01,r-1),'#fff7c1',1.8);
   for(let j=0;j<20;j++){
     at(0,0,1,1,j*TAU/20);
     line('#fff1b7',2,z.r*10-3,0,z.r*10-11,0);
     if(z.inner)line('#fff1b7',2,z.inner*10+3,0,z.inner*10+10,0);done()
   }
 }
 done();done()
}
function unleash(z,p){
 const r=z.r*10,jump=sin(p*PI);
 if(z.shape==='lane'){
   at(0,0,1,1,z.a);
   for(let j=-2;j<=2;j++){
     const u=p*z.end*10,v=j*z.width*4;
     at(u,v,1,1,.04*j);
     shape('#ff5838','M-74 0 Q-30 -10 15 -1 Q-4 6 -43 5 L-35 1Z');
     line('#fff3b1',2,-67,1,15,-1);done()
   }
   done()
 }else if(z.shape==='disc'){
   bloom(0,0,86,'#fff6c5','#ff5430',1-p);
   for(let i=0;i<3;i++){
     at(0,0,1,1,i*TAU/3+p*2);
     shape('#ff9a60','M-65 -8 Q-54 -79 26 -57 Q-49 -62 -65 -8');
     shape(null,'M-65 -8 Q-54 -79 26 -57',ivory,2);done()
   }
   ring(0,0,r,r,ivory,3*(1-p)+.3)
 }else{
   for(let i=0;i<3;i++){
     const rad=mix(z.inner*10,r,(i+p)/3);
     ring(0,0,rad,rad,'#bd78ef99',8);ring(0,0,rad,rad,ivory,1.25)
   }
   for(let i=0;i<26;i++){
     const a=i*2.4,k=mix(z.inner*10+9,r-8,(i%9)/9);
     at(cos(a)*k,sin(a)*k,.7+jump*.3,.01+jump);
     poly('#7746a8',-7,0,0,-24,6,-6,3,3);poly('#f8dbff',0,-24,-6,-1,0,-6);done()
   }
 }
}
function fadeSpirit(f,p){
 const col=spirits[f.state.id].color;
 const scale=fieldBeastScale();
 at(0,0,scale);
 const v=ramp(p,0,.44);
 shadow(0,0,36*(1-p),8*(1-p));
 at(-f.side*v*7,0);
 c.globalAlpha*=1-ramp(p,.24,.83);
 c.beginPath();c.rect(-130,-182,260,max(0,183-305*ramp(p,.28,.99)));c.clip();
 at(0,0,1,1-.51*v,-f.side*v*.23);
 spiritArt(f.state,A.time,f.side);done();done();
 const rand=seed(f.state.id*567);
 for(let j=0;j<46;j++){
    const q=unit(p*1.66-rand()*.67);
    if(q<=0)continue;
    const u=rand()*76-38+q*sin(j)*28,y=-rand()*35-q*(70+rand()*50);
    at(u,y,1,1,q*3+j);sparkle(0,0,(2+rand()*6)*sin(PI*q),j%3?col:ivory);done()
 }
 done()
}
