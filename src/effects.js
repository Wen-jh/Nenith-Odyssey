// All special effects follow the same sampled fist joint, target or world-space projectile
// that owns the collision. No damage is generated in drawing functions.
function bloom(x,y,r,inner,outer,alpha=1){
 if(r<=0)return;
 c.save();c.globalAlpha*=alpha;
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,inner);g.addColorStop(.3,outer+'bf');g.addColorStop(1,outer+'00');
 ell(x,y,r,r,g);done()
}
function boltLine(a,b,col,outer,key,width=2,fork=true){
 const rand=seed(977311*key+217),dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy)||1,count=ceil(d/12)+1;
 let pts=[a.x,a.y],branches=[];
 for(let i=1;i<count;i++){
  let k=i/count,v=(rand()-.5)*min(27,d*.39),x=a.x+dx*k-dy*v/d,y=a.y+dy*k+dx*v/d;
  pts.push(x,y);
  if(fork&&rand()>.69)branches.push([x,y,x+dx*.15+v*2,y+dy*.15-v*2])
 }
 pts.push(b.x,b.y);
 line(outer+'42',width*6,...pts);line(outer+'a3',width*2.8,...pts);line(col,width*1.65,...pts);
 line('#fafaff',width*.74,...pts);
 for(let [x,y,u,v] of branches)boltLine(xy(x,y),xy(u,v),col,outer,key+13,1.05,false)
}
function spirals(x,y,r,t,shade,width=1){
 at(x,y,1,.47,-.19);
 for(let j=0;j<3;j++){
  at(0,0,1+j*.13,1+j*.13,t+j*2.11);
  c.beginPath();c.arc(0,0,r,-.83,.94);stroke(shade,width*(1+j*.3));
  done()
 }
 done()
}
function flames(t,n,gain){
 let {aura,edge}=roster[n],rand=seed(8680+n);
 at(0,-1);c.globalAlpha*=gain;
 bloom(0,-49,88,aura,edge,.89);
 for(let j=0;j<22;j++){
  let u=rand()*2-1,x=u*31,y=-abs(u)*8,h=(.48+rand()*.44)*(145+25*sin(t*12+5*j)),w=7+rand()*14;
  c.beginPath();c.moveTo(x-w,y);c.bezierCurveTo(x+u*20-w,y-h*.46,x-w+9*sin(t*6+j),y-h*.35,x*1.55,y-h);
  c.quadraticCurveTo(x*1.9+w,y-h*.44,x+w,y);
  c.fillStyle=grad(0,y,0,y-h,aura+'00',edge+'6b',aura+'96',aura+'10');c.fill()
 }
 for(let j=0;j<23;j++){
   let f=(t*(.8+rand()*.7)+j*.153)%1,x=(rand()-.5)*124+5*sin(t*6+j),y=-145*f;
   poly(j%2?aura:'#fffee5',x-1.65,y,x+3,y-12*rand(),x+1.32,y+3)
 }
 spirals(0,0,44,t*5,aura,1.8);done()
}
function chargeBall(x,y,v,time){
 let r=5+10*v+sin(time*19)*1.3;
 at(x,y);
 bloom(0,0,r*2.75,'#ffffa5','#ff5b10',.84);
 for(let i=0;i<13;i++){
   let a=i*2.4+time*(1+i%3),d=r*(1.02+((i*.17+10-time*1.7%1)%1)*1.14);
   at(0,0,1,1,a);
   poly(i%2?'#ffeca1':'#ff7924',r*.76,0,d+8,-.9,d-3,2,r+3,3);done()
 }
 ell(0,0,r,r,grad(-r,0,r,0,'#ff5c13','#ffac00','#fff916'));
 ring(0,0,r*.94,r*.94,'#fff68e',1.5);ell(0,0,r*.62,r*.62,'#fffcdc');
 for(let j of [-1,1]){
  at(0,0,1,1,time*3+j);c.beginPath();c.ellipse(0,0,r*1.5,r*.64,0,.4,5.85);stroke('#fffad4',1.8);done()
 }
 done()
}
function silverChain(a,b,slack,t,healing=false){
 const dx=b.x-a.x,dy=b.y-a.y,d=max(1,hypot(dx,dy)+abs(slack)*1.41),pieces=max(3,round(d/6.2));
 let last=a;
 for(let j=1;j<=pieces;j++){
   let k=j/pieces;
   const q=xy(mix(a.x,b.x,k),mix(a.y,b.y,k)+slack*sin(k*PI)+sin(k*PI)*sin(k*TAU+t*11)*min(3,abs(slack)*.18));
   let l=distance(last,q),h=j%2===0?1.35:2.68;
   at((last.x+q.x)/2,(last.y+q.y)/2,1,1,atan2(q.y-last.y,q.x-last.x));
   ring(0,0,l*.58+1,h,outline,2.67);ring(0,0,l*.58+1,h,'#bacbe1',1.4);
   line('#ffffff',1,-l*.22,-h,l*.27,-h);done();last=q
 }
 if(!healing){
   bloom(b.x,b.y,19,'#fffdfa','#e2a035',.71);
   ell(b.x,b.y,7.8,7.8,outline);ell(b.x,b.y,6.5,6.5,grad(b.x,b.y-6,b.x,b.y+7,'#ffffff','#a4b6c8','#223049','#eef3ff'));
   ell(b.x-2,b.y-3,2.4,2.2,'#ffffff');sparkle(b.x+3,b.y-5,6,ivory)
 }
}
function holyCross(x,y,t,k=1){
 at(x,y,k,k,.13*sin(t*6));bloom(0,0,29,'#f5ffae','#39d895',.81);
 const d='M-3 -12 H3 L2 -5 L10 -6 L10 0 L2 -1 L3 14 H-3 L-2 -1 L-10 0 L-10 -6 L-2 -5Z';
 shape('#fffadb',d,outline,1.35);line('#f4b945',1.6,0,-10,0,12);line('#f4b945',1.6,-8,-3,8,-3);
 ell(0,-3,2.2,2.2,'#169392');done()
}
function armEffects(r,t,sample){
 const n=r.n,{aura,edge}=roster[n],m=A.act,hand=sample?.hand??r.handWorld;
 if(A.scan>0&&!A.quiet){
   const eyes=sample?.eyes??xy(r.head.x*r.sign*roster[n].tall,(r.head.y+1)*roster[n].tall);
   at(eyes.x,eyes.y);
   if(!r.back)for(let x of [-6,6]){
    bloom(x,0,10,'#e7ffff','#31ece7',.85);line('#ccfffe',1.1,x-9,0,x+9,0)
   }done()
 }
 if(!m)return;
 const age=m.time-m.wind,pr=m.time/m.wind,{x,y}=hand,gain=unit(1-age/m.end);
 const k=fieldBodyScale();
 const dest=xy((m.target.x-P.x)*10/k,((m.target.y-P.y)*10-33*fieldBeastScale())/k);
 at(0,0);c.globalAlpha*=gain;
 if(m.mode==='rock'||m.mode==='paper'){
    if(age<(sample ? 0 : .07))chargeBall(x,y,unit(pr*1.45)*(sample ? .76 : m.mode==='rock'?1:.73),t);
 }else if(m.mode==='scissors'){
    const formed=unit((m.time-m.form.time)/(m.wind-m.form.time));
    const gainBlade=sample?ramp(formed,.22,.79)*(1-ramp(age,.09,.32)):1;
    if(sample&&formed<.64){
      chargeBall(x,y,.66*(1-ramp(formed,0,.66)),t)
    }
    const extend=ramp(age,-.11,.01),retract=1-ramp(age,.13,.41);
    const target=m.bladeContact??scissorsTarget(m)??m.target;
    const contact=xy((target.x-P.x)*10/k,((target.y-P.y)*10-fieldStrikeHeight())/k);
    c.globalAlpha*=gainBlade;
    bloom(x,y,24,'#fffdd5','#e7601d',.76);
    for(let dir of [-1,1]){
      const tip=sample?.fingers[dir<0?0:1]??hand;
      const dx=contact.x-tip.x,dy=contact.y-tip.y;
      const length=mix(24,max(24,hypot(dx,dy)),extend)*retract;
      const angle=atan2(dy,dx)+dir*mix(.19,.034,extend)+.32*extend*(1-retract);
      at(tip.x,tip.y,1,1,angle);
      if(length>1){
        const w=7+11*extend;
        shape('#f27624ca',`M0 -3 Q${length*.48} ${-w} ${length+7} 0 Q${length*.61} ${w*.87} 0 4Z`);
        shape('#ffe574',`M0 -2 Q${length*.54} ${-w*.65} ${length+2} 0 Q${length*.52} ${w*.47} 0 3Z`);
        shape('#fffdf6',`M0 -1 Q${length*.63} ${-w*.31} ${length} 0 Q${length*.61} ${w*.20} 0 1Z`);
      }
      if(!sample){
        line(outline,4.2,3,dir*1.5,13,dir*1.9);
        line(lightSkin[0],2.3,3,dir*1.5,13,dir*1.9)
      }
      done()
    }
 }else if(m.mode==='chain'||m.mode==='swing'){
    const release=ramp(pr,.42,1)*(1-ramp(age,.08,m.end));
    let u=m.mode==='chain'?release:sin(release*PI/2);
    let tip=xy(mix(x+5,dest.x,u),mix(y+19,dest.y,u)-sin(u*PI)*[22,10,-14,33,-27][m.order||0]);
    silverChain(hand,tip,8+sin(u*PI)*21,t)
 }else if(m.mode==='heal'){
    let p=xy(x+r.sign*(5+8*sin(t*5)),y+34);
    silverChain(hand,p,6,t,true);holyCross(p.x,p.y,t,.77);
 }else if(n===1&&m.slot>=0){
   bloom(x,y,20,'#d7ffff',edge);
   for(let i=0;i<4;i++){
     let a=i*1.57+t*4;
     boltLine(hand,xy(x+22*cos(a),y+22*sin(a)),aura,edge,floor(t*21)+i,1.38);
   }
   if(m.mode==='bolt'&&age<.06)boltLine(xy(x,y-2),xy(x+34,-168),aura,edge,floor(t*16),1.7);
 }else if(n===3&&m.slot>=0){
   bloom(x,y,22,'#ecfff3',aura);spirals(x,y,14,t*16,ivory,1.22);
   if(age>-.09)spirals(x,0,37,t*12,aura,2.2)
 }
 if(m.slot===-1&&age>-.035&&age<m.end*.9&&n!==2){
  let strength=unit(1-abs(age)/m.end);
  at(x,y,1,1,atan2(m.dy,m.dx)+[0,0,.18,-.41,0][m.order]);c.globalAlpha*=strength;
  if(m.order>=3){
    const s=m.order===3?1:-1;
    at(3,-1,1,s);
    shape(aura+'9b','M-42 29 Q-5 32 17 -20 Q6 37 -42 29');
    shape(null,'M-40 30 Q-1 37 19 -20',ivory,1.2);done()
  }
  if(n===1){
    for(let j=-1;j<=1;j++){
     at(0,j*6,1,1,-.21);shape('#80eaff','M-32 -17 Q-8 0 24 -3 Q4 4 -32 -17');
     shape(null,'M-32 -17 Q-8 0 24 -3','#faffff',1.45);done()
    }
  }else{
   poly(aura+'b5',-31,-11,17,-2,24,0,-34,9,-10,0);line('#fff7d2',2.4,-21,-6,18,-1);
   ring(9,0,4,11,ivory,1.45)
  }
  done()
 }
 done()
}
function drawGonDodgeEchoes(){
 if(reduced||!gonEligible()||!A.gonDodge)return;
 const k=fieldBodyScale();
 for(const echo of A.gonDodge.echoes){
  const alpha=.23*unit(1-(A.time-echo.time)/.10);
  if(alpha<=0)continue;
  at((echo.x-P.x)*10/k,(echo.y-P.y)*10/k);
  c.globalAlpha*=alpha;drawGonFrame(echo.pose);done()
 }
}
function drawPlayer(t){
 const r=liveRig(t),m=A.act,sample=currentGonFrame();
 const k=fieldBodyScale();
 // Field paper-doll hands and ability overlays must share the same anchor.
 if(!sample&&!A.drill&&!A.spar){
  const p=fieldCharacterPose(r);
  r.handWorld=xy(p.sign*p.hand.x,p.hand.y);
 }
 drawGonDodgeEchoes();
 for(let tr of A.trail){
   if(sample&&tr.mode==='rock')continue;
   at((tr.x-P.x)*10/k,(tr.y-P.y)*10/k);c.globalAlpha*=.26*unit(1-tr.age/.27);
   drawHunter(hunterRig(tr.who,tr.t,{dx:tr.dx,dy:tr.dy,mode:tr.mode,strike:.85,guard:1}),P.coat);done()
 }
 if(m&&m.slot>=0)flames(t,r.n,(sample ? .55 : [.88,.44,.42,.36][r.n])*ramp(m.time,0,m.wind*.6)*(1-ramp(m.time,m.wind,m.wind+m.end)));
 if(A.quiet)c.globalAlpha*=.74;
 if(A.hurt>.04&&!A.down){
   at(0,-56,1,1,A.hurt*2);spirals(0,0,32,t*7,'#ff714a',2);done()
 }
 if(sample)drawGonFrame(sample);else if(!A.drill&&!A.spar){
  if(P.coat!==0||!drawRigAtlasSprite(roster[r.n].id,{...r.o,move:Math.max(r.o.move||0,A.dash?1:0),run:!A.quiet},153*roster[r.n].tall))drawFieldHunter(r,P.coat);
 }else drawHunter(r,P.coat);
 if(A.links===3&&!m){
   const h=sample?.hand??r.handWorld;
   bloom(h.x,h.y,20,ivory,roster[r.n].aura,.73);
   spirals(h.x,h.y,9,t*10,ivory,1.25)
 }
 armEffects(r,t,sample)
}
function debris(t,r,scale,rand){
 for(let i=0;i<12;i++){
   const d=r*(rand()*.7+.34),a=rand()*TAU,w=scale*(1+rand()*3);
   at(cos(a)*d,sin(a)*d*.48-40*t*(1-t),1,1,i+t*8);
   poly('#6f4040',-w,0,w,-w*.6,w,w*.75,-w*.6,w);poly('#dd9a5c',-w,0,w,-w*.6,w*.25,w*.5);done()
 }
}
function remoteFist(v){
 at(0,0,v,v);
 const rim='#39ffe5',light='#defff7',deepBlue='#137a91';
 bloom(0,-32,63,'#86ffed','#00cba8',.9);
 shape('#1aa9a5','M-13 4 L-16 -23 L-23 -43 L-16 -52 L15 -47 L21 -32 L12 -19 L12 5Z',light,1.8);
 poly(deepBlue,-11,3,-15,-29,-6,-23,-7,-4,4,-22,5,4);
 for(let i=0;i<4;i++){
   let x=-17+i*9.7,y=-45-6*sin(.8*i);
   box(x-5,y-3,10,20,deepBlue,3);stroke(light,1.22);
   box(x-4.5,y-2,8.9,9,rim,2);line('#fff',1.4,x-2,y,x+2,y);
   line('#bffff4',1,x-4,y+11,x+3,y+11)
 }
 shape('#26aba5','M-19 -28 L-21 -41 L-13 -43 L0 -39 Q4 -34 -1 -31 L-10 -33 L-8 -28Z',light,1.45);
 line(rim,2.8,-14,-20,11,-20);line(light,1.6,-12,-17,11,-17);
 for(let x of [-18,-7,9,18])line(light,1.52,x,-13,x,-3);
 done()
}
function nenEffect(f,p){
 const r=roster[f.who],col=r.aura,alt=r.edge,t=A.time,rand=seed(83+f.who);
 if(f.kind==='slip'||f.kind==='link'){
   const a=f.kind==='slip'?'#65fbf3':col;
   for(let i=0;i<2;i++)spirals(0,-4-p*(22+i*63),22+28*sqrt(p),t*(i?11:-9),i?a:ivory,2.2);
   for(let i=0;i<13;i++){let x=rand()*84-42,y=-p*(54+67*rand());sparkle(x,y,4,a)}
 }else if(f.kind==='break'){
   at(0,-36,1,1,f.angle);const q=sqrt(p);
   for(let v of [-1,1]){
     at(0,0,1,v);c.globalAlpha*=.85;
     poly(alt+'bb',4,7,112*q,58*q,22*q,24*q,45*q,45*q);
     poly(ivory,8,6,105*q,54*q,18*q,15*q);done()
   }
   ring(25*q,0,13*q,48*q,ivory,2);done()
 }else if(f.kind==='impact'){
   const k=f.heavy?({rock:1.03,chain:.77,speed:.7,remote:.61,bolt:.6,pulse:.42,scissors:.66,paper:.87}[f.mode]||.8):.56;
   at(f.impact?f.impact.x-f.x*10:1,f.impact?f.impact.y-f.y*10:-fieldStrikeHeight(),k,k);
   if(p<.66){
    c.save();c.globalAlpha*=1-ramp(p,.18,.66);
    bloom(0,0,54,'#ffffff',alt,.89);
    for(let j=0;j<(f.mode==="rock"?23:f.mode==="remote"?8:14);j++){
     const a=j*2.4+f.angle,l=(.4+rand()*.85)*(24+66*sqrt(p)),w=rand()*3+.8;
     at(0,0,1,1,a);
     let b=p*p*150;
     if(l>b){poly(j%3?col:alt,b,-w,l,0,b,w);poly('#fffdda',b,-w*.48,l*.85,0,b,w*.52)}
     done()
    }
    sparkle(0,0,23*(1-p),'#fffcec');done()
   }
   for(let j=0;j<14;j++){
    const a=j*2.4,d=(22+85*p)*(.5+rand()*.7);
    at(cos(a)*d,sin(a)*d*.86+24*p*p,1,1,a);
    poly(col,-5,0,5,-1,2,2,-2,2);done()
   }
   done();
   const x=(f.mode==="remote"?45:24)*cos(f.angle),y=-98-28*sqrt(p);
   at(x,y,1+.2*(1-p),1+.2*(1-p),-.08);
   c.font='italic 900 '+(f.heavy?25:19)+'px sans-serif';c.textAlign='center';c.textBaseline='middle';
   c.lineWidth=4.4;c.strokeStyle='#3a2537';c.strokeText(f.amount,0,0);c.fillStyle=f.heavy?'#ffe68a':'#fffcec';c.fillText(f.amount,0,0);
   done()
 }else if(f.kind==='aim'){
   ring(0,0,33,11,col,1.4);ring(0,0,30*(1-p)+1,9*(1-p)+1,'#fff',1.2);
   spirals(0,0,36,t*7,col,2.3)
 }else if(f.kind==='bolt'){
   const key=floor(t*24);
   bloom(0,-58,97,'#b1faff',alt,.72);
   for(let i of [-1,1,0])boltLine(xy(i*75+sin(t*10)*27,-290),xy(i*8,-10),col,alt,key+i,i?1.8:5.1);
   spirals(0,-5,26+p*66,t*11,'#c1fdff',2.2);spirals(0,1,40+p*55,-t*10,col,1.8)
 }else if(f.kind==='remote'){
   const lift=ramp(p,0,.23)*(1-ramp(p,.5,1)),y=-3+10*(1-lift);
   bloom(0,0,61,'#b6fff6','#15cbc8',.75);
   ell(0,0,34,10,'#0d465a');ring(0,0,35,10,col,2);spirals(0,0,37+p*41,t*8,col,2);
   at(0,y-33*lift);remoteFist(1.22*lift+.08);done();
   for(let i=0;i<15;i++){let x=rand()*68-34;line(i%2?ivory:col,1.7,x,0,x*1.2,-13-rand()*45*lift)}
   debris(p,70*sqrt(p),1,rand)
 }else if(f.kind==='rock'){
   const k=fieldBodyScale();
   at(f.socket?.x??f.dx*44*k,f.socket?.y??(f.dy*44-44)*k,1,1,atan2(f.dy,f.dx));
   let d=sqrt(p);
   c.globalAlpha*=1-ramp(p,.46,1);
   for(let i=0;i<16;i++){
     let a=(rand()-.5)*1.85,l=f.socket?40+rand()*88:61+rand()*109;
     at(0,0,1,1,a);
     poly(i%2?'#ffad239f':'#ff441a99',4,-5,l*d,0,2,8);
     line('#fff8ab',2,11+d*29,1,d*l,0);done()
   }
   for(let j=0;j<(f.socket?2:3);j++){
    let x=(f.socket?14:0)+d*(38+40*j);
    let rad=(16+j*8)*(2.2-d)*(f.socket ? .75 : 1);
    ring(x,0,rad*.34,rad,j===1?col:'#fff1ac',1.8);
    at(x,0,.46,1);spirals(0,0,rad*1.12,p*7,alt,2);done()
   }
   done();debris(p,145*sqrt(p),1.05,rand)
 }else if(f.kind==='speed'){
   const u=(f.origin.x-f.x)*10,v=(f.origin.y-f.y)*10;
   for(let i of [-1,0,1])boltLine(xy(u-16,v-31+i*19),xy(f.dx*52,-31+i*4+f.dy*50),col,alt,11*i+floor(t*18),i?1.1:1.93);
   for(let i=0;i<8;i++){
    let j=rand()*67-58;line(i%2?'#c5faff99':col+'99',1.45,u*rand(),v+j-12,f.dx*51,j-15+f.dy*63)
   }
 }else if(f.kind==='cross'){
   for(let i=0;i<8;i++){
     let u=sin(i*2+t*2)*38,v=-12-p*104-(i%3)*17;
     holyCross(u,v,t,.22+rand()*.17)
   }
   spirals(0,-4,39,t*5,'#66ffc5',2.4);
   at(-17,-120-22*p);
   label('+'+f.amount,0,0,21,'#123c38');c.strokeStyle='#153639';c.lineWidth=3;c.strokeText('+'+f.amount,0,0);
   label('+'+f.amount,0,0,21,'#90ffc1');done()
 }else if(f.kind==='senseWave'||f.kind==='swap'){
   let k=f.r||43;
   for(let i of [.7,.97,1]){
    let rad=k*sqrt(p)*i;
    ring(0,0,rad,rad*(f.r?1:.39),i===.97?ivory:col,i===.97?1.24:2.3)
   }
 }
}
function flyingPaper(b){
 const p=paperDrawPoint(b),trail=min(1,b.life/8);
 at(p.x,p.y,1,1,atan2(b.dy,b.dx));
 bloom(0,0,30,'#ffffdb','#ffae1a');
 shape('#f49722b8',`M${-72*trail} 0 Q${-21*trail} -11 7 -9 Q28 0 6 10 Q${-23*trail} 9 ${-72*trail} 0Z`);
 ell(0,0,15,9,'#ffce34');ell(0,0,11,6.8,'#fffde4');ring(2,0,7,15,'#ffe071',1.58);
 if(trail>0)line('#fffcca',2,-43*trail,1,5,0);
 done()
}
function lensLight(){
 const act=A.act,glow=act&&act.slot>=0?sin(PI*unit(act.time/(act.wind+act.end))):0;
 if(!A.drill&&!A.enemy&&!glow)return;
 const v=A.drill?.25:.08;
 box(0,0,VW,VH,'rgba(9,18,42,'+(v+glow*(reduced?.08:.22))+')');
 let k=c.createRadialGradient(VW*.5,VH*.53,0,VW*.5,VH*.53,max(VW,VH)*.63);
 k.addColorStop(0,'#09163700');k.addColorStop(1,'#040d28a9');
 box(0,0,VW,VH,k);
 if(reduced||A.crush<=0)return;
 const centerX=VW*.5,centerY=VH*.52,rand=seed(8071);
 at(centerX,centerY);c.globalAlpha*=unit(A.crush*3.3);
 for(let i=0;i<80;i++){
   at(0,0,VW/1000,VH/670);c.rotate(i*.0797);
   const d=170+rand()*315,w=rand()*3.8;
   poly(i%4?'#fffce887':'#152146ce',d,0,709,-w,717,w);done()
 }
 done()
}
