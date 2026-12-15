// Feet are at (0,0). Gait phase advances with distance, never with the frame rate.
const coats=[['#126a70','#1a9893','#78e1c1'],['#304678','#5069aa','#a9bbf8'],['#992e34','#e95136','#ffc476'],['#8b562b','#d09033','#fff299']];
function boot(side,cycle,moving,profile){
 const stride=sin(cycle)*moving,lift=max(0,cos(cycle))*moving;
 const footX=side*(6-profile*3)+stride*profile*11,footY=-4-8*lift+stride*(1-profile)*2.4;
 const knee=footX*.65+profile*(3+4*lift);
 line(ink,10.8,side*5,-24,knee,-14-lift*3,footX,footY-2);
 line('#41536a',6,side*5,-23,knee,-14-lift*3,footX,footY-4);
 at(footX,footY,side<0&&!profile?-1:1,1);
 shape('#743c30','M-5 -9 L4 -10 L5 -3 Q10 -1 8 3 L-5 3Z',ink,2.4);
 box(-4,-9,9,3,'#e29a52',1);line('#f6c17b',1.6,-3,2,7,2);done()
}
function sleeve(side,phase,moving,profile,coat,punch){
 const x=side*(11-profile*4),s=sin(phase)*moving;
 const u=x+side*4-profile*s*12+profile*punch*15,v=-23-abs(s)*4-punch*9;
 const elbow=x+side*4-profile*s*6,ey=-31-abs(s)*2;
 line(ink,12,x,-39,elbow,ey,u,v);line(coat[1],8.5,x,-39,elbow,ey,u,v);
 line(coat[2],2,x-2,-39,elbow-2,ey);
 at(u,v);ell(0,0,6,6.5,ink);ell(0,-1,4.6,5,'#89503c');ell(-1,1,3,3,'#c97f4b');
 line(gold,2.8,-4,-4,4,-4);done()
}
function pack(){
 box(-12,-44,24,27,ink,6);box(-10,-43,20,24,'#905038',4);
 box(-9,-42,18,10,'#e9a357',4);box(-8,-29,16,8,'#ba703c',2);
 for(let x of [-6,5])box(x,-35,2.6,6,'#f2ca7e');
 box(-13,-45,26,6,'#edf3d6',3);line('#387375',2,-8,-45,-8,-39);line('#387375',2,7,-45,7,-39)
}
function face(profile,back,blink,npc,style){
 const f='#ffd399',hair=npc?['#643738','#743f32','#a74733','#4a4551'][style]:ink;
 // Ears, cheek rim and jaw
 for(let a of [-1,1]){ell(a*15,1,4.5,5.5,ink);ell(a*15,1,3.4,4,'#f2a065')}
 shape(f,'M-16 -10 Q-14 -21 0 -21 Q17 -21 17 -5 L17 4 Q16 11 6 15 Q1 18 -5 15 Q-16 11 -16 5 Z',ink,2.3);
 shape('#efa467','M-15 -6 L12 -8 L15 0 L10 -3 L-6 1 L-11 9 L-15 6Z');
 if(!back){
  for(let side of [-1,1]){
   if(profile&&side===1)continue;
   let u=profile?10:side*7;
   ell(u+side*2,7.4,3.5,1.7,'#f19970');
   if(!blink){
     ell(u,2,3.4,5.1,ivory);ell(u+.45,2.5,2.75,4.7,ink);ell(u+.4,4.4,1.7,1.3,'#287d77');ell(u-.4,1.1,1.1,1.3,'#fff')
   }else line(ink,1.8,u-3,3,u+2,3);
   line(ink,1.8,u-2.6,-3-side*.8,u+2.7,-3+side*.8)
  }
  line('#ad5036',1.3,profile?10:-1.7,10.2,profile?13:.6,10.9,profile?15:3,9.6)
 }
 at(profile?-2:0,0);
 shape(hair,'M-16 7 L-23 1 L-19 -3 L-25 -10 L-18 -10 L-22 -19 L-10 -18 Q-15 -23 -11 -27 L-4 -22 Q1 -31 10 -28 L7 -23 Q20 -25 23 -17 L18 -17 L25 -8 L18 -8 L19 0 L13 -6 L8 -4 L8 -11 L0 -6 L-6 -2 L-5 -8 L-13 1 L-14 8Z',ink,1.3);
 if(back)shape(hair,'M-20 -10 Q-23 10 -13 13 L-15 8 L-5 15 L-6 12 L4 16 L8 11 L16 12 L14 8 Q25 -4 16 -15Z');
 if(profile&&!back)shape(hair,'M-17 -4 Q-16 11 -8 9 L-4 5 L1 8 L0 -6 L7 -11 L-4 -14Z');
 shape(npc?'#c47a48':'#426079','M-19 -17 Q-10 -17 -7 -14 L-11 -23 L-3 -18 L6 -26 L3 -20 Q10 -23 17 -19 L10 -17 L13 -14 L3 -17 L-5 -12Z');
 if(npc){
   ell(0,-13,26,6,timber);ell(0,-15,27,6,'#f5c665');
   box(-16,-30,32,16,'#ffdf88',[9,9,1,1]);box(-16,-19,32,4,coats[style][1])
 }else{
   line('#b76b37',5,-19,-11,-8,-14,10,-14,19,-11);
   line('#ffe094',1.4,-18,-12,1,-15,18,-12);
   if(!back){
    for(let a of [-1,1]){
     let x=a*8+profile*6;
     ell(x,-14,8.4,7.8,ink);ell(x,-14,7.3,6.8,'#ed9745');ell(x,-14,5.6,5.3,'#2b596b');
     ell(x-1,-15,4,3.2,'#52bfbd');line(ivory,1.9,x-3,-14,x,-17)
    }
   }
 }
 done()
}
function human(t,phase,moving,dx,dy,style=0,npc=false,punch=0){
 const coat=coats[style],back=dy<-.48,profile=abs(dx)>.65?1:0;
 const bob=moving*(1.4-abs(sin(phase))*3.6)+sin(3.6*t)*.8*(1-moving);
 at(0,0,dx<-.15?-1:1,1);
 boot(-1,phase+PI,moving,profile);boot(1,phase,moving,profile);
 at(moving*profile*3,bob);
 if(profile)sleeve(-1,phase+PI,moving,profile,coat,0);
 if(!npc){
   let lag=sin(phase-.7)*moving*3+sin(t*4.7)*2;
   at(-6,-43,1,1,lag*.037);
   shape('#dd4328','M0 0 Q-13 -3 -24 3 Q-33 6 -41 1 L-36 8 L-42 11 Q-30 17 -17 9 Q-12 6 1 9Z','#983025',1.5);
   shape('#ff9336','M0 0 Q-14 -4 -26 4 L-38 3 Q-29 10 -19 6 L0 4Z');
   line('#ffe290',2,-30,6,-31,11);done()
 }
 shape(coat[0],'M-10 -42 Q-5 -47 8 -44 L12 -37 L11 -31 L15 -18 L0 -16 L-15 -18 L-11 -33Z',ink,2.4);
 shape(coat[1],'M-10 -39 L6 -39 L8 -19 L-12 -19 L-8 -28Z');
 if(!back){
   line(coat[2],2,profile?5:0,-39,profile?7:0,-19);
   line('#57382e',4,-10,-41,8,-24);line('#ffc469',1.4,-10,-42,8,-25);
   box(-12,-27,25,5,'#663738',1.5);box(-3,-27,7,5,gold,1);box(7,-28,6,8,'#e59a4f',1)
 }
 if(!profile)sleeve(-1,phase+PI,moving,0,coat,0);
 if((back||profile)&&!npc){at(profile?-9:0,0,profile?.8:1,1);pack();done()}
 sleeve(1,phase,moving,profile,coat,punch);
 shape(npc?coat[2]:'#ff6428','M-14 -46 Q2 -43 13 -48 L14 -40 Q9 -35 1 -36 L-14 -40 Z',ink,1.8);
 line(npc?ivory:'#ffbd41',2,-11,-43,0,-40,11,-43);
 at(profile*3,-57,1,1,moving*.046*sin(phase));face(profile,back,(t%4.3)<.11,npc,style);done();
 done();done()
}
function fox(t,moving,dir,spirit=false){
 let fur=spirit?'#207c8a':'#ee7829',pale=spirit?'#72f2d5':'#fff3ce',k=17*t;
 at(0,0,dir<0?-1:1,1);
 const lift=moving*abs(sin(k))*1.8;
 function legs(near){
   for(let j=0;j<2;j++){
    const a=k+(near?PI:0)+j*PI,x=(j?9:-10)+(near?-1.5:1.5);
    const u=x+sin(a)*moving*5.3,y=-1.5-max(0,cos(a))*moving*5-(near?0:1.4);
    const knee=(u+x)*.5+(j?-1.4:1.3),color=near?'#853d29':ink;
    line(color,near?4.1:3.7,x,-12-lift,knee,-6-lift,u,y);
    if(near)line(fur,4.5,x,-12-lift,knee,-7-lift);
    ell(u+.8,y,2.7,1.65,color)
   }
 }
 legs(false);
 at(-10,-15-lift,1,1,.23*sin(t*4));
 shape(fur,'M3 -4 Q-14 -24 -31 -20 Q-24 8 2 4Z',ink,1.7);shape(pale,'M-31 -20 Q-20 -21 -14 -15 L-18 -14 L-15 -10 L-21 -11 L-20 -6 Q-28 -10 -31 -20');done();
 at(0,-4-lift);
 ell(0,-12,17,10,ink);ell(0,-12,16,9,fur);ell(6,-10,9,6,pale);
 at(12,-20,1,1,sin(t*3)*.06);
 shape(fur,'M-13 -4 L-13 -19 Q-7 -16 -4 -10 L5 -10 L13 -19 L13 -4 L17 3 Q0 20 -17 3Z',ink,1.8);
 for(let i of [-1,1]){poly(ink,i*11,-14,i*7,-9,i*11,-6);ell(i*6,-1,2.1,3.3,ink);ell(i*6-.5,-2,.8,.9,ivory)}
 shape(pale,'M-15 2 L-8 3 L-5 6 L0 3 L5 5 L9 2 L15 2 Q0 18 -15 2');ell(0,4,2.6,1.7,ink);done();
 if(!spirit){box(3,-11,15,3,'#168991',2);ell(10,-8,2.5,2.5,gold)}
 done();legs(true);done()
}
function deer(t){
 const white='#fffceb',shade='#96c9bc',edge='#407879';
 at(0,0,-1,1);
 for(let i=0;i<4;i++){
   let x=(i%2?15:-17)+(i<2?4:-4),y=i<2?-6:-3;
   line(edge,5.8,x,-39,x+(i%2?2:-4),-20,x+1,y);
   line(i<2?shade:white,4.6,x,-39,x+(i%2?2:-4),-20,x+1,y);line(ink,4,x+1,y,x+3,y)
 }
 shape(white,'M-19 -44 Q-37 -62 -39 -50 Q-30 -35 -19 -35Z',edge,1.8);
 shape(white,'M-25 -32 Q-33 -54 -8 -53 Q18 -48 24 -68 L36 -65 L27 -36 Q20 -24 9 -27 L-12 -29 L-21 -23Z',edge,1.8);
 shape('#c1dfd6','M-19 -39 Q3 -29 21 -35 Q10 -24 -10 -32Z');
 for(let i=0;i<7;i++)ell(i*4-20,-47+sin(i*4)*3,2,1.7,'#e3b35d');
 at(28,-69,1,1,.09*sin(t*2));
 for(let i of [-1,1]){
   line('#a36235',4,i*4,-3,i*13,-18,i*14,-32);
   line('#ffc955',3.2,i*4,-4,i*12,-19,i*14,-33);
   line('#ffc955',3,i*12,-18,i*21,-22,i*24,-31);line('#ffc955',2.5,i*13,-24,i*8,-32);
   ell(i*14,-6,11,4.4,white,-i*.53);ell(i*15,-6,6,2,'#ffb686',-i*.53)
 }
 shape(white,'M-12 -3 Q-8 -14 7 -8 Q12 -6 17 10 L12 15 L0 11 Q-16 9 -12 -3Z',edge,1.8);
 ell(3,0,2.8,3.6,ink);ell(4,-1,.9,.9,ivory);ell(16,11,3.5,2.5,edge);done();done()
}
