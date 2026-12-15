// The view scrolls over a single world. No region swap or camera reset occurs on a bridge.
let VW=1280,VH=760,zoom=1,shiftX=0,shiftY=0;
function sparkle(x,y,r,col){
 poly(col,x,y-r,x+.22*r,y-r*.18,x+r*.79,y,x+.22*r,y+r*.16,x,y+r,x-r*.22,y+r*.16,x-r*.79,y,x-r*.22,y-r*.18)
}
function waterLight(left,top,right,bottom,t){
 for(let i=floor(left/5);i<=right/5;i++)for(let j=floor(top/4);j<=bottom/4;j++){
   let f=(i*967+j*349)%197,q=f*.671;
   let x=i*5+2+sin(q+t*.45),y=j*4+sin(q*3+t);
   if(land[idx(x,y)])continue;
   let w=1+sin(q*7+t*2.4);
   ell(x*10,y*10,6*w,1.2,'#effff399');if(w>1.58)sparkle(x*10-4,y*10,16*(w-1.55),ivory)
 }
}
function routeArt(t){
 if(!A.route.length)return;
 let u=P.x,v=P.y,d=0;
 for(let q of A.route){
   let a=hypot(q.x-u,q.y-v);
   if(a>.01){
    for(let k=1.9-(d+1.9-(t*4)%1.9)%1.9;k<a;k+=1.9){
     let x=mix(u,q.x,k/a)*10,y=mix(v,q.y,k/a)*10;
     ell(x,y,4.4,3.6,'#206974b3');ell(x,y-1,2.85,2.45,'#fff1a3')
    }
   }
   u=q.x;v=q.y;d+=a;if(d>140)return
 }
 ring(u*10,v*10,13+sin(t*6)*3,8,'#fff6b0',3);ring(u*10,v*10,18,12,'#457873',2)
}
function fxArt(f){
 let p=f.t/f.duration;
 at(f.x*10,f.y*10);
 c.globalAlpha*=min(1,(1-p)*3.5);
 switch(f.kind){
  case 'unleash':unleash(f.zone,p);break;
  case 'fall':fadeSpirit(f,p);break;
  case 'scan':case 'blast':{
    let r=f.kind==='blast'?68:200*(1-(1-p)**3);
    let col=f.kind==='blast'?'#ff6437':'#75fff0';
    ell(0,0,r,r,col+'36');ring(0,0,r,r,col,4);ring(0,0,r*.96,r*.96,ivory,1.4);
    for(let i=0;i<16;i++)sparkle(r*cos(i*.393),r*sin(i*.393),5*sin(PI*p),ivory)
   }break;
  case 'track':{
    let a=atan2(f.toward.y-f.y,f.toward.x-f.x);
    c.rotate(a);
    for(let i=0;i<min(12,ceil(f.t*9));i++){
     at(i*15+6,i%2?5:-5);halo(0,0,20,'#40ffe8cc');
     for(let j of [-1,1])ell(0,j*2.5,5,2.5,ivory,-j*.28);
     done()
    }
   }break;
  case 'loot':
   for(let i=0;i<26;i++){
    let u=sin(i*23.6)*84*p,v=-28-p*(40+i*4)+65*p*p;
    sparkle(u,v,4+sin(i*38)*2,i%2?ivory:gold)
   }break;
  case 'hit':
   for(let i=0;i<11;i++){
    let a=i*.572,r=63*p,k=22*p;
    line(i%2?gold:ivory,3,cos(a)*k,sin(a)*k-23,cos(a)*r,sin(a)*r-23)
   }
   label((f.amount>0?'−':'')+f.amount,0,-47-p*62,26,ink);label((f.amount>0?'−':'')+f.amount,0,-50-p*62,26,f.amount<0?'#ff7755':ivory);
   break;
  default:nenEffect(f,p);break;
  case 'dash':
   c.rotate(atan2(f.dy,f.dx));
   for(let j=-2;j<=2;j++)line(j%2?ivory:'#84fcfb',3,8+abs(j*12),j*9,87-p*12,j*9);
 }
 done()
}
function drawDeerCaseProp(kind,t){
 if(kind==='caseBell'){
   const chime=t%4.8;
   shadow(0,0,10,3);line('#794b35',5,-6,0,-6,-36,-17,-42);
   at(-17,-42,1,1,sin(chime*18)*.29*max(0,1-chime));
   line('#a66c3e',2,0,0,0,6);
   shape('#e5af58','M-9 17 Q-6 4 0 5 Q6 4 9 17 L10 21 L-10 21Z','#704736',1.5);
   line('#fff0a3',1.5,-5,15,-3,9);ell(0,23,2.7,2.7,'#f1d781');
   if(chime<.9||A.scan>0)halo(0,17,17,'#b8ffee');
   done();return
 }
 if(kind==='caseWreck'){
   shadow(0,0,23,6);
   at(-7,-7,1,.68,-.26);ring(0,0,12,12,'#69432e',4);ring(0,0,9,9,'#e3a760',1.4);
   for(let a=0;a<PI;a+=PI/3)line('#ac724e',1.6,cos(a)*9,sin(a)*9,-cos(a)*9,-sin(a)*9);
   done();line('#9a6548',4,1,-3,19,-12,15,-3);
   return
 }
 if(kind==='caseCover'){
   shadow(0,0,32,9);
   for(let n=0;n<3;n++){
     ell(n*15-15,-5-n%2*6,15,10,'#aa7541');
     ell(n*15-16,-8-n%2*6,14,9,'#e0af5d');
     for(let k=0;k<3;k++)line('#f4ca78',1.4,n*15-25+k*7,-5,n*15-19+k*7,-14);
   }
   ell(1,-15,17,10,'#c7954e');ell(1,-18,16,9,'#e5b565');
   line('#f6d98e',1.5,-11,-16,-4,-24,8,-24);
   return
 }
 const sealed=P.deerCase.phase==='search'||P.deerCase.phase==='unseal';
 shadow(0,1,47,12);
 for(let x of [-32,25]){ell(x,-1,10,10,'#5a4536');ring(x,-1,7,7,'#dea463',1.6);ell(x,-1,2,2,'#f3cf88')}
 box(-43,-17,85,12,'#8f5b41',3);line('#e4b66d',2,-43,-16,43,-16);
 shape('#b35a48','M-40 -18 L-35 -42 Q-16 -61 6 -59 Q29 -56 39 -41 L41 -18Z','#623f37',2.1);
 shape('#e9a469','M-38 -32 Q-22 -63 7 -58 Q29 -57 40 -34 L36 -29 Q18 -52 -8 -48Z');
 box(-32,-34,62,18,'#422f34',2);
 for(let x=-27;x<29;x+=11)line('#c6895b',2.5,x,-34,x,-17);
 if(sealed){
   ell(1,-26,9,6,'#6edacc48');poly('#bcfff0',1,-34,7,-26,1,-18,-5,-26);
   if(P.deerCase.phase==='unseal')halo(1,-26,24,'#a8ffe77b')
 }
}
function drawFreightProp(kind){
 if(kind==='freightCage'){
   const open=P.deerCase.freight.confirmed;
   shadow(0,0,35,8);box(-30,-30,62,30,'#81523c',3);
   box(-27,-27,55,22,'#513931',2);box(-32,-35,65,6,'#b78052',2);
   for(let x of [-22,-12,-2,8,18,28])line('#c3905c',3,x,-29,x,-3);
   if(open){
     poly('#886347',5,-29,37,-40,37,-13,5,-3);line('#d39f68',2,7,-28,36,-37);
   }else{
     line('#e2c48a',2.4,-29,-25,28,-7);line('#e2c48a',2.4,-29,-7,28,-25);
     const strength=A.freightOpen>0?A.freightOpen/1.6:1;
     halo(0,-16,19,'#85eed755');sparkle(0,-16,4+4*strength,'#b6f2d6');
   }
   return
 }
 if(kind==='freightWax'){
   shadow(0,0,23,6);
   for(let x of [-18,14]){
     box(x-4,-28,8,28,'#765038',2);line('#bb8653',2,x-2,-26,x-2,-4);
   }
   for(let y of [-25,-16,-7])box(-21,y,39,4,'#b68055',1);
   line('#ead3a0',2,7,-27,10,-15);
   ell(10,-13,6,5,'#426f65');ell(9,-14,4,3,'#7ec3a4');
   if(A.scan>0||P.deerCase.freight.clue)sparkle(10,-13,5,cream);
   return
 }
 const size=kind==='freightDesk'?52:34;
 shadow(0,1,size*.55,7);
 for(let x of [-size*.37,size*.37])line('#774935',5,x,0,x,-29);
 poly('#ad714f',-size/2,-27,-size*.37,-39,size*.45,-39,size/2,-27);
 box(-size/2,-27,size,5,'#754638',1);
 const slips=kind==='freightDesk'?[-14,0,14]:[0];
 for(let x of slips){
   poly('#fce6b3',x-6,-30,x-5,-42,x+5,-42,x+6,-30);
   line('#a17352',1,x-3,-38,x+2,-38);
   ell(x+1,-33,2,1.7,x===0?'#ae6243':'#5b9f87')
 }
}
function drawHarborLamp(t,fake){
 const state=P.deerCase.harbor,cut=fake&&state==='complete';
 const lit=!cut&&harborLampLit(t,fake);
 at(0,0,-1,1);
 shadow(0,0,15,4);box(-4,-53,8,53,'#794c3b',2);
 line('#f0b577',1.7,-1,-49,-1,-5);line('#794c3b',4.5,0,-51,-17,-51,-17,-46);
 if(lit)halo(-17,-34,39,'#ffe587ad');
 poly('#4d4b42',-29,-44,-17,-52,-5,-44);box(-27,-44,20,22,'#73503b',2);
 box(-24,-41,14,15,lit?'#ffe592':'#6d7467',1);
 line(lit?'#f8f5c7':'#9a9b76',1.5,-21,-40,-21,-27);
 if(fake&&state==='marked'){
   const end=A.harborCut>0?mix(-16,-38,A.harborCut/1.4):-33;
   shape(null,'M-10 -26 Q5 -24 5 '+end,'#67ddc7',1.9);
   sparkle(-10,-26,4,'#c3fff5')
 }else if(cut)line('#83b6a1',1.4,-10,-26,-6,-18);
 done()
}
function drawNorthRoadGround(){
 const trip=northRoadCase();
 if(!trip?.survey||distance(P,northRoadSites.steps)>96)return;
 const {steps,road}=northRoadSites;
 at(steps.x*10,steps.y*10,1,1,-.46);
 for(let i=-1;i<=1;i++){
   const x=i*18;
   poly('#586c58',x-8,-17,x+7,-21,x+11,11,x-6,14);
   poly('#9ca48a',x-8,-17,x+7,-21,x+10,4,x-6,9);
   line('#71935e',3,x-5,-1,x+6,-5);
   if(A.scan>0)line('#b2efe0',1.6,x-4,8,x+7,5)
 }
 done();
 at(road.x*10,road.y*10,1,1,-.23);
 for(const y of [-9,9]){
   shape(null,`M-24 ${y+4} Q0 ${y-6} 27 ${y}`, '#8d7954',2.5);
   line('#c9aa78',1.3,-20,y+6,8,y+1,23,y+2)
 }
 done()
}
function drawActor(o,t){
 let {x,y,kind}=o;
 if(kind==='deer'&&A.alarm>0)y-=sin(A.alarm/2.8*PI)*3.5;
 at(x*10,y*10);
 if(kind==='player'){
   const scale=fieldBodyScale();
   c.scale(scale,scale);
   shadow(0,1,20+sin(A.phase),7);
   if(A.quiet){ring(0,0,23,10,'#a1fff9',1.7);c.globalAlpha=.68}
   if(A.scan>0){
    halo(0,-37,64,'#bffff3cc');ring(0,0,29,12,'#fff8be',2);
    for(let j=0;j<8;j++)sparkle(sin(j*4.51+t*3)*29,-(t*36+j*13)%90,4,ivory)
   }
   if(A.hurt>0&&!A.down&&!reduced&&sin(A.time*53)<0)c.globalAlpha=.76;
   drawPlayer(t)
 }else if(kind==='pet'){
   c.scale(.65,.65);
   shadow(-3,0,20,6);if(A.quiet)c.globalAlpha=.52;
   fox(t,A.pet.moving,A.pet.dir)
 }else if(kind==='person'){
   shadow(0,0,17,5.4);at(0,0,fieldNpcScale(kind));(drawRigAtlasSprite(o.v%2?'walker':'resident',{dx:0,dy:1,phase:t,move:0},104)||human(t+x,0,0,0,1,o.v,true));done();
   if(distance(P,o)<24){
    let z=-90+sin(t*3+x)*2;
    box(-12,z-8,24,16,ink,7);poly(ink,-4,z+7,0,z+12,4,z+7);
    for(let i=-1;i<=1;i++)ell(i*5,z,1.5,1.5,ivory)
   }
 }else if(kind==='deer'){
   c.scale(.82,.82);
   shadow(0,0,35,10);halo(0,-47,85,'#fbffa5a6');deer(t);
   for(let j=0;j<9;j++)sparkle(sin(t+j*31)*48,-(j*43+t*11)%114,3+sin(t*3+j),ivory);
   if(A.alarm>0)label('!',0,-121,26,'#e34e36')
 }else if(kind==='beast'){
   // Keep the practice target's snout clear of the taller fighter's face.
   const scale=A.drill?.78:fieldBeastScale();
   c.scale(scale,scale);
   guardian(o.state,t,P.x>x?1:-1)
 }else if(kind==='caseDecoy'){
   c.scale(.82,.82);
   c.globalAlpha=.65*o.strength;halo(0,-47,68,'#7bf3efae');deer(t);
 }else if(kind.startsWith('case')){
   drawDeerCaseProp(kind,t)
 }else if(kind.startsWith('freight')){
   drawFreightProp(kind)
 }else if(kind==='harborNotice'){
   const hue=P.deerCase.ending==='witness'?'#ae583d':'#197c7f';
   box(-17,-59,35,27,'#7e4f37',2);box(-15,-58,31,23,'#fff0c5',2);
   box(-14,-57,29,5,hue,1);
   for(let i=0;i<3;i++)line('#b69468',1.4,-10,-48+i*4,8-i*2,-48+i*4);
   ell(12,-38,4,3,hue);
 }else if(kind==='harborCourier'){
   shadow(0,1,17,5.4);at(0,0,fieldNpcScale(kind));(drawRigAtlasSprite('courier',{dx:0,dy:1,phase:o.elapsed*8,move:o.moving},104)||human(t,o.elapsed*8,o.moving?1:0,0,1,0,true));done();
   box(-14,-34,28,18,'#734d38',3);box(-12,-32,24,13,'#e2a76a',2);
   box(-14,-36,28,4,'#ffd790',2);line('#7f503a',1.6,-5,-19,-5,-33,5,-33,5,-19);
   sparkle(0,-26,4,'#f7eac1');
 }else if(kind==='fieldWalker'){
   shadow(0,1,17,5.4);at(0,0,fieldNpcScale(kind));(drawRigAtlasSprite('walker',{dx:o.dir||1,dy:0,phase:o.step||0,move:o.walking},104)||human(t,o.step||0,o.walking?1:0,o.dir||1,0,o.coat,true));done();
   if(o.parcel){
     box(7,-34,18,12,'#694d3b',2);box(8,-35,16,9,'#d5ae75',2);line('#f3dec1',1.4,15,-35,15,-25)
   }
   if(distance(P,o)<26){box(-o.name.length*7-5,-91,o.name.length*14+10,18,'#183939',6);label(o.name,0,-82,12,ivory)}
 }else if(kind==='fogStretcher'){
   const bob=o.walking?sin(o.step*2)*1.4:0;
   shadow(0,3,49,11);
   for(const side of [-1,1]){
     at(side*32,side*3,fieldNpcScale(kind));
     (drawRigAtlasSprite('stretcher',{dx:o.dir||1,dy:0,phase:(o.step||0)+(side+1)*1.4,move:o.walking},104)||human(t,(o.step||0)+(side+1)*1.4,o.walking?1:0,o.dir,0,2,true));done()
   }
   at(0,bob,1,1,.08);
   box(-28,-35,56,15,'#567a72',4);
   line('#9ac4a9',1.6,-26,-30,26,-30);
   if(o.loaded){
     ell(-19,-33,6,4,'#473c33');ell(-18,-33,4,3,'#c79879');
     shape('#c5b986','M-13 -37 Q3 -40 19 -35 L23 -29 Q8 -23 -13 -28Z');
     line('#f0deac',1.3,-10,-31,3,-33,18,-31)
   }
   line('#ac8155',3,-43,-36,43,-36);line('#d6a974',3,-43,-21,43,-21);
   done();
   if(distance(P,o)<26){box(-32,-86,64,17,'#183939',6);label('担架队',0,-78,12,ivory)}
 }else if(kind==='northCart'){
   shadow(0,0,29,8);
   line('#7b533a',3.5,-24*o.dir,-9,-38*o.dir,-11);box(-23,-13,46,7,'#805638',2);
   box(-20,-30,40,18,'#9c6445',3);line('#e3af71',2,-18,-26,18,-26);
   if(o.loaded){
     box(-15,-37,20,11,'#c8ad80',3);line('#eee0bd',2,-5,-35,-5,-27);
     box(8,-39,9,13,'#719489',2);box(9,-42,7,4,'#9b704e',1)
   }
   for(const x of [-15,15]){
     ell(x,-6,7,7,'#584638');ring(x,-6,5,5,'#d1a16c',1.3);
     at(x,-6,1,1,(o.step||0)*.9);
     line('#d1a16c',1,-4,0,4,0);line('#d1a16c',1,0,-4,0,4);done()
   }
 }else if(kind==='northAidKit'){
   shadow(0,1,29,8);box(-20,-19,40,19,'#7e5941',3);line('#b48c61',1.7,-16,-14,16,-14);
   if(o.open){
     box(-14,-30,22,12,'#e7d1aa',2);line('#97654c',1.5,-11,-24,6,-24);
     for(const [x,color] of [[12,'#3f776f'],[19,'#4d8479']]){
       box(x-3,-31,7,13,color,2);box(x-2,-34,5,4,'#957355',1)
     }
   }
 }else if(kind==='forestSign'){
   const repaired=o.result==='repaired',sealed=o.result==='sealed';
   shadow(0,0,18,6);box(-4,-59,8,59,'#745540',2);line('#d4ac76',1.4,-2,-54,-2,-4);
   at(0,-46,repaired?1:-1,1,o.result?0:.17);
   poly(sealed?'#788072':repaired?'#348978':'#b77448',-19,-9,14,-9,25,0,14,9,-19,9);
   stroke('#4e5140',1.5);line('#faebba',1.6,-10,0,11,0,6,-5);line('#faebba',1.6,11,0,6,5);done();
   if(sealed){line('#f4cb79',3,-19,-50,20,-40);line('#f4cb79',2,-18,-40,20,-50);ell(5,-39,5,6,'#a74642')}
 }else if(kind==='signOffcut'){
   at(0,-2,1,1,.38);box(-13,-6,26,11,'#956847',3);line('#eac38b',2,-7,-3,0,-2,5,2,10,1);done();
   if(A.scan>0)sparkle(0,-12,6,'#9ffff0');
 }else if(kind==='auditLedger'){
   shadow(0,0,23,8);box(-18,-24,36,26,'#684e3d',4);
   for(let i=-13;i<16;i+=9)line('#b2926c',1.4,i,-19,i,-2);
   poly('#d4aa76',-23,-24,-16,-33,20,-33,24,-24);
   box(-12,-35,23,8,'#f1d6ab',2);line('#8d654b',1,0,-35,0,-27);
   if(!o.checked)sparkle(10,-41,5,'#f7e1aa')
 }else if(kind==='auditSupport'){
   shadow(0,0,26,6);
   for(const side of [-1,1]){
     at(18*side,0,1,1,side*.13);box(-5,-36,10,37,'#785740',3);line('#c79162',1.7,-2,-33,-2,-2);done()
   }
   line('#5f4938',3,-19,-28,2,-23,19,-30);line('#c69966',1.3,-19,-29,2,-24,19,-31);
   if(o.filed){box(-15,-36,30,18,'#a84c3e',3);label('停',0,-27,12,ivory)}
   else if(!o.checked)sparkle(0,-34,5,'#f7e1aa')
 }else if(kind==='examPost'){
   shadow(-1,0,13,5);box(-4,-51,8,51,'#765039',2);line('#d6a362',1.5,-2,-47,-2,-4);
   poly(o.checked?'#27877a':'#b86842',4,-47,23,-44,19,-35,23,-29,4,-32);
   label(o.mark,12,-39,9,ivory);
   if(o.checked)sparkle(4,-53,5,'#98efcb')
 }else if(kind==='examStone'){
   shadow(0,0,26,8);
   poly('#546a6a',-19,0,-15,-30,-6,-40,12,-38,20,-5,17,0);
   poly('#9ab5a7',-15,-30,-6,-40,12,-38,14,-32,-5,-34,-10,-26);
   if(P.exam.seen){sparkle(1,-20,7,'#a7f7dc');ring(0,-21,10,10,'#85d4c2',1.5)}
 }else if(kind==='harborLamp'){
   drawHarborLamp(t,o.fake)
 }else if(kind==='fogBeacon'){
   shadow(0,0,16,5);
   box(-13,-15,26,15,'#777966',3);box(-9,-30,18,17,'#6e513b',2);
   if(o.lit)halo(0,-22,40,'#77f3cabc');
   box(-6,-27,12,11,o.lit?'#a4ffce':'#9caf82',2);
   if(o.calibrated){
     line('#d9b477',1.8,-8,-29,7,-29,11,-24);
     if(o.lit)poly('#b0f8cb30',-7,-24,-48,-17,-48,-5,6,-18)
   }
   poly('#554d3b',-12,-31,0,-40,12,-31)
 }else if(kind==='fogRope'){
   shadow(0,0,30,6);
   box(-22,-24,6,24,'#6b4b38',2);box(17,-29,6,24,'#6b4b38',2);
   shape(null,'M-21 -18 Q0 -8 21 -25','#f0cea0',2.8);
   for(const [x,y] of [[-19,-18],[20,-24]]){
     ring(x,y,3.7,3,'#8d6943',1.5);
     if(A.scan>0||o.checked)sparkle(x,y-3,4,'#a6fed9')
   }
 }else if(kind==='seal'){
   let y=-20+4*sin(t*3);
   halo(0,y,32,'#89fff3');poly(ink,-14,y,0,y-18,14,y,0,y+18);sparkle(0,y,13,gold)
 }
 done()
}
function drawEchoCourse(){
 if(A.drill||A.spar||distance(P,echoCenter)>=52)return;
 const impact=A.fx.find(fx=>fx.kind==='echoImpact');
 if(!echoActive()&&!impact)return;
 const r=echoRadius*10,x=echoCenter.x*10,y=echoCenter.y*10,zone=echoZone();
 if(impact||zone&&!A.echoTrial.interval){
   c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();
   if(impact){
     c.globalAlpha=1-impact.t/impact.duration;
     warningArt(impact.zone,1)
   }else warningArt(zone,1-A.echoTrial.remaining/zone.duration);
   c.restore()
 }
 ring(x,y,r,r,'#8b6239',4);ring(x,y,r,r,'#f7dc8e',2);
 if(!zone&&!impact){
   ring(x,y,16,16,'#f7dc8e',2);sparkle(x,y,8,'#fff0ab')
 }
}
function drawPairPlates(){
 const station=pairStation();
 if(!station||A.drill||A.spar||distance(P,station.signal)>58)return;
 const pads=[[station.player,'青','#64c6b0',pairOccupies(P,station.player)&&(!station.quiet||A.quiet)],
             [station.mate,'赭','#e6b279',A.examMate?.ready]];
 for(const [point,mark,color,pressed] of pads){
   const r=pairRadius*10;
   at(point.x*10,point.y*10);
   ell(0,1,r+2,r+1,'#294049');ell(0,0,r-1,r-1,pressed?color:'#415e5d');
   ring(0,0,r,r,color,2);label(mark,0,0,13,pressed?ink:cream);done()
 }
}
function paintWorld(){
 const t=A.time;
 zoom=max(VW/2780,VH/1560,clamp(min(VW/1140,VH/710),.72,1.38)*P.zoom);
 if(A.drill)zoom=min(VW/274,VH/269,3.35);
 else if(A.spar)zoom=min(VW/385,VH/339*(reduced?.86:A.focusTime),2.65);
 else zoom*=1+(reduced?0:.24*A.focusTime);
 const shake=reduced?0:sin(t*93)*(A.hurt*12+A.camPunch*24);
 shiftX=VW*.5-A.camX*10*zoom+shake;shiftY=VH*(A.drill?.53:.51)-A.camY*10*zoom+(A.drill?46*zoom:A.spar?33*zoom:0)-shake*.36;
 const left=-shiftX/zoom/10,top=-shiftY/zoom/10,right=left+VW/zoom/10,bottom=top+VH/zoom/10;
 at(shiftX,shiftY,zoom);
 ground(left,top,right,bottom);
 if(!reduced)waterLight(left,top,right,bottom,t);
 drawNorthRoadGround();
 drawHarborGround(left,top,right,bottom,t);
 let visible=nearby(left,top,right,bottom).filter(o=>o.x>=left-20&&o.x<=right+20&&o.y>=top-34&&o.y<=bottom+38);
 for(let o of visible)if(o.kind==='bridge'||o.kind==='pier')scenery(o,t);
 visible=visible.filter(o=>o.kind!=='bridge'&&o.kind!=='pier');
 for(let o of visible)objectShadow(o);
 if(A.drill){
  for(let o of visible)if(!['pier','bridge'].includes(o.kind))scenery(o,t);
  visible=[]
 }
 done();lensLight();at(shiftX,shiftY,zoom);
 routeArt(t);
 if(A.spar){
   const b=trials.find(q=>q.id===A.spar);
   ring(b.x*10,b.y*10,210,210,'#f9ebb980',1.6)
 }
 if(A.enemy?.lock?.shape)warningArt(A.enemy.lock,1-A.enemy.wait/A.enemy.lock.duration);
 drawEchoCourse();
 drawPairPlates();
 let s=goal();
 if(!A.drill&&!A.spar&&!P.deerCase&&P.stage<3&&distance(P,s)<35){
   at(s.x*10,s.y*10);
   ring(0,0,46+sin(t*4)*2,28,'#fff6be',2);ring(0,0,42,25,'#c39446',1.4);
   for(let j=0;j<9;j++)sparkle(39*cos(j*.7),-((t*12+j*8)%58),4,gold);
   done()
 }
 for(let f of A.fx)if(['track','scan','blast','unleash','dash','aim','senseWave','swap'].includes(f.kind))fxArt(f);
 const actor=(kind,obj)=>visible.push({...obj,kind,actor:true});
 let escortFocus=null;
 if(A.drill){actor('player',P);actor('beast',{...A.enemy,state:A.enemy})}
 else if(A.spar){
   actor('player',P);if(A.enemy)actor('beast',{...A.enemy,state:A.enemy})
 }else {
 for(let person of people){
   if(distance(P,person)<190&&!(A.harborTail&&person===middlePierWorker))actor('person',person)
 }
 actor('pet',A.pet);actor('player',P);
 if(examUnlocked()&&P.exam.phase!=='offer'&&distance(P,examStone)<90){
   actor('examStone',{x:examStone.x+2,y:examStone.y-1})
 }
 if(examRunning()&&P.exam.phase==='search'){
   if(distance(P,oathStart)<95)actor('examPost',{x:oathStart.x+2.3,y:oathStart.y-1,mark:'始',checked:!!A.examOath});
   if(distance(P,oathCheck)<95)actor('examPost',{x:oathCheck.x+2.3,y:oathCheck.y-1,mark:'验',checked:!!A.examOath?.checked});
   if(distance(P,oathSeal)<95)actor('examPost',{x:oathSeal.x+2.3,y:oathSeal.y-1,mark:'印',checked:!!A.examOath?.checked})
 }
 if(P.exam.phase==='passed'&&distance(P,examReport)<95){
   actor('examPost',{x:examReport.x+2.3,y:examReport.y-1,mark:P.exam.pair==='passed'?'照':'考',checked:P.exam.reported})
 }
 if(examCourseActive()){
   const posts=[[examDispatch,'领'],[examRelay,'换'],[examFinish,'交']];
   const next=examDestination().point;
   for(const [post,mark] of posts){
     if(distance(P,post)<95)actor('examPost',{x:post.x+1.8,y:post.y-1.8,mark,checked:post===next})
   }
 }
 if(echoUnlocked()&&distance(P,echoPlaque)<95){
   actor('examPost',{x:echoPlaque.x+1.8,y:echoPlaque.y-1.8,mark:'听',checked:P.exam.echo.clue})
 }
 if(pairUnlocked()&&distance(P,pairStations.first.signal)<112){
   const station=pairStation()||(!P.exam.pair?pairStations.first:null);
   const post=station?.signal||pairGate;
   actor('examPost',{x:post.x+1.8,y:post.y-1.8,mark:station?'印':'验',checked:P.exam.pair==='passed'});
   if(station)actor('fieldWalker',{...(A.examMate||station.wait),name:'阿禾',coat:2})
 }
 const dossier=P.licenseCase;
 if(dossier&&distance(P,licenseBoard)<86){
   actor('examPost',{x:licenseBoard.x+1.8,y:licenseBoard.y-1.8,mark:'协',checked:dossier.phase==='closed'})
 }
 if(dossier?.phase==='closed'&&dossier.result==='sealed'&&distance(P,forestWorkshop)<90){
   actor('examPost',{x:forestWorkshop.x+2,y:forestWorkshop.y-1.5,mark:'验',checked:forestAuditVisible()});
   actor('person',{x:forestWorkshop.x-2.6,y:forestWorkshop.y-2,v:2})
 }
 if(dossier&&dossier.phase!=='offer'&&distance(P,forestSign)<90){
   actor('forestSign',{x:forestSign.x+1.5,y:forestSign.y-1.8,result:dossier.result});
   if(dossier.trace&&!dossier.evidence&&!dossier.result)actor('signOffcut',{x:signOffcut.x,y:signOffcut.y-1});
   if(dossier.result==='sealed')actor('person',{...forestRanger.sealed,v:3});
   if(dossier.result==='repaired'&&dossier.revisit!=='filed'){
     const leg=forestEscortLeg();
     const place=leg>=0?A.forestGuide||forestEscortOrigin(leg):forestAuditVisible()?forestStops[1]:forestRanger.repaired;
     actor('fieldWalker',{...place,name:'巡林员 · 榆',coat:3});
     if(leg>=0)actor('examPost',{...forestStops[leg],mark:'巡',checked:!!A.forestGuide?.arrived})
   }
 }
 if(forestAuditVisible()&&distance(P,forestAuditSites.ledger)<96){
   const filed=dossier.revisit==='filed';
   actor('auditLedger',{x:forestAuditSites.ledger.x+1.7,y:forestAuditSites.ledger.y-2,checked:dossier.audit.ledger});
   actor('auditSupport',{x:forestAuditSites.support.x+1.8,y:forestAuditSites.support.y-1.6,checked:dossier.audit.support,filed});
 }
 const trip=northRoadCase();
 if(trip&&distance(P,northRoadSites.guide)<96){
   const {guide,steps,road,clinic,aid,stock}=northRoadSites;
   const walker=trip.route&&!trip.arrived?A.northEscort||northRoadOrigin(trip):null;
   const onCart=trip.route==='cart'&&!trip.arrived;
   const dir=walker?.dir||1;
   const place=walker?{...walker,x:walker.x-(onCart?dir*3.9:0),y:walker.y-(onCart?1.2:0)}:
     trip.arrived?xy(clinic.x-3,clinic.y-1.8):xy(guide.x+2.5,guide.y-2);
   if(walker&&distance(P,walker)<28)escortFocus=onCart?walker:place;
   actor('fieldWalker',{...place,name:'巡林员 · 榆',coat:3,parcel:!!walker&&!onCart});
   if(trip.survey){
     actor('examPost',{x:steps.x-2,y:steps.y-2,mark:'步',checked:trip.steps});
     actor('examPost',{x:road.x+2,y:road.y-2,mark:'车',checked:trip.road})
   }
   if(trip.filed){
     actor('examPost',{x:clinic.x+1.8,y:clinic.y-2.1,mark:'医',checked:trip.delivered});
     actor('fieldWalker',{x:clinic.x+4,y:clinic.y+3,name:'医师 · 棠',coat:2});
     const cart=onCart?walker:trip.route==='cart'?xy(clinic.x+3,clinic.y-3):stock;
     actor('northCart',{...cart,dir,loaded:!northAidOpen()&&trip.supply!=='carry'})
   }
   if(trip.delivered){
     const open=northAidOpen();
     actor('examPost',{x:aid.x+1.7,y:aid.y-2,mark:'救',checked:open});
     actor('northAidKit',{x:aid.x+3.7,y:aid.y+.6,open})
   }
 }
 if(northAidOpen()&&distance(P,fogRescueSites.board)<115){
   const rescue=fogRescueCase(),{board,trail,patient,beacon,rope,shelter,shiftDesk}=fogRescueSites;
   actor('examPost',{x:board.x+1.7,y:board.y-1.4,mark:'援',checked:rescue?.phase==='reported'});
   if(rescue?.phase==='search'||rescue?.phase==='trace')
     actor('examPost',{x:trail.x+1.7,y:trail.y-1.9,mark:'岔',checked:rescue.phase==='trace'});
   const calibrated=['aligned','verified','filed'].includes(rescue?.relay);
   const shift=rescue?.shift;
   const diverted=shift?.route==='divert'&&shift.applied;
   if(calibrated)actor('examPost',{x:trail.x+1.7,y:trail.y-1.9,mark:diverted?'绕':'灯',checked:rescue.relay!=='aligned'});
   if(rescue?.relay==='filed')actor('examPost',{x:shiftDesk.x+1.4,y:shiftDesk.y-1.7,mark:'值',checked:!!shift?.filed});
   if(shift?.filed){
     const patrol=shift.patrol;
     const walker=A.fogPatrol||(patrol==='waiting'||patrol==='returning'?fogPatrolCheckpoint(shift):
       patrol==='arrived'||patrol==='filed'?fogRescueSites.patrolEnd:patient);
     actor('fieldWalker',{...walker,name:'巡路人 · 川',coat:3});
     if(A.fogPatrol&&distance(P,walker)<22)escortFocus=walker
   }
   if(['trace','treated','sent'].includes(rescue?.phase))
     actor('fieldWalker',{...patient,name:'林工 · 岚',coat:1});
   if(rescue?.phase==='sent'||rescue?.phase==='carrying'){
     const crew=A.fogCrew||fogCrewOrigin(rescue);
     actor('fogStretcher',{dir:rescue.phase==='sent'?1:-1,...crew,loaded:rescue.phase==='carrying'});
     if(distance(P,crew)<22)escortFocus=crew
   }
   if(rescue?.phase==='escort'){
     const walker=A.fogEscort||fogEscortOrigin(rescue);
     actor('fieldWalker',{...walker,name:'林工 · 岚',coat:1});
     if(distance(P,walker)<22)escortFocus=walker
   }
   if(rescue?.phase==='treated'||rescue?.phase==='escort'||rescue?.anchors||shift){
     const secured=shift?shift.route==='repair'&&shift.applied:rescue.anchors;
     actor('fogRope',{x:rope.x+1.5,y:rope.y+1,checked:secured});
     actor('examPost',{x:shelter.x+1.7,y:shelter.y-1.4,mark:'避',checked:rescue.checkpoint||rescue.phase==='returned'||rescue.method==='rope'})
   }
   if(['received','returned','reported'].includes(rescue?.phase))
     actor('fieldWalker',{x:board.x+3.6,y:board.y+2.1,name:'林工 · 岚',coat:1});
   const lit=calibrated?fogRelayLit(t%fogRelayCycle-fogRelayLead):
     ['sent','carrying','received'].includes(rescue?.phase)||rescue?.method==='signal';
   actor('fogBeacon',{x:beacon.x+1.6,y:beacon.y-1.7,lit,calibrated})
 }
 if(distance(den,P)<165&&(!P.deerCase||P.deerCase.ending==='rescue'||P.deerCase.harbor==='complete'))actor('deer',den);
 if(P.deerCase&&P.deerCase.phase!=='offer'){
   const {bell,wreck,cart,cover,decoy}=deerCaseSites,phase=P.deerCase.phase;
   if(distance(P,bell)<115){
     actor('caseWreck',wreck);actor('caseBell',bell);
     const strength=max(0,1-abs(t%4.8-.75)/.72);
     if(phase==='search'&&strength>0)actor('caseDecoy',{...decoy,strength})
   }
   if(distance(P,cart)<115){
     actor('caseCover',{x:cover.x+3,y:cover.y-2.4});
     if(P.deerCase.ending!=='witness')actor('caseCart',cart);
     if(phase==='search'&&A.enemy?.id!==bellSpiritId){
       actor('person',{x:555,y:635,v:3});actor('person',{x:552,y:644,v:2})
     }
   }
   if(A.enemy?.id===bellSpiritId)actor('beast',{...A.enemy,state:A.enemy})
 }
 if(currentFreightLead()&&distance(P,freightDesk)<115){
   const kind=P.deerCase.ending==='witness'?'freightStub':'freightWax',place=freightPlaces[P.deerCase.ending];
   actor('freightDesk',{x:freightDesk.x+2,y:freightDesk.y-1.5});
   actor(kind,{x:place.x+.8,y:place.y-1.8});
 }
 const delivery=currentFreightDestination();
 if(delivery&&P.deerCase.ending==='rescue'&&distance(P,delivery.point)<85){
   actor('freightCage',{x:delivery.point.x+3.2,y:delivery.point.y-1.7})
 }
 if(currentHarborOrder()&&P.deerCase.harbor!=='pending'&&distance(P,harborBoard)<100){
   actor('harborNotice',{x:harborBoard.x,y:harborBoard.y+.05})
   if(P.deerCase.ending==='rescue'){
     actor('harborLamp',{x:eastPier.x+2.4,y:eastPier.y,fake:false});
     actor('harborLamp',{x:outerLamp.x+2.4,y:outerLamp.y,fake:true})
   }
 }
 if(A.harborTail)actor('harborCourier',A.harborTail);
 for(let a of trials)if(distance(P,a)<170&&!P.wins.includes(a.id)){
  const e=A.enemy?.id===a.id?A.enemy:{...a,hp:spirits[a.id].max,maxHp:spirits[a.id].max};actor('beast',{x:e.x,y:e.y,state:e})
 }
 for(let a of caches)if(!P.seals.includes(a.id)&&distance(P,a)<35)actor('seal',a);
 }
 visible.sort((a,b)=>a.y-b.y);
 for(let o of visible){
  if(o.actor){drawActor(o,t);continue}
  // Fade objects that overlap the player or another actor the player is following.
  let {ax,ay}=sprite(o.kind,o.v);
  let front=o.y>P.y&&abs(o.x-P.x)*10<=ax*o.s+8&&(o.y-P.y)*10<ay*o.s-5;
  if(A.enemy&&o.y>A.enemy.y&&abs(o.x-A.enemy.x)*10<=ax*o.s+16&&(o.y-A.enemy.y)*10<ay*o.s)front=true;
  if(escortFocus&&o.kind==='tree'&&o.y>escortFocus.y&&abs(o.x-escortFocus.x)*10<=ax*o.s+17&&(o.y-escortFocus.y)*10<ay*o.s)front=true;
  if(!A.spar&&['arch','banner','chimes'].includes(o.kind))front=false;
  if(A.spar&&['arch','pillar','tree'].includes(o.kind)){
    const near=q=>q&&o.y>q.y&&(o.y-q.y)*10<ay*o.s+18&&abs(o.x-q.x)*10<ax*o.s+68;
    front=front||near(P)||near(A.enemy);
  }
  if(front)c.globalAlpha=A.spar?.14:.26;
  scenery(o,t);c.globalAlpha=1
 }
 for(let b of A.missiles)flyingPaper(b);
 for(let f of A.fx)if(!['track','scan','blast','unleash','dash','aim','senseWave','swap','echoImpact'].includes(f.kind))fxArt(f);
 if(A.scan>0){
   let g=c.createRadialGradient(P.x*10,P.y*10,70,P.x*10,P.y*10,490);
   g.addColorStop(0,'#08747100');g.addColorStop(1,'#08486555');box(left*10,top*10,(right-left)*10,(bottom-top)*10,g)
 }
 done();
 if(!reduced&&!A.drill){
  for(let j=0;j<3;j++){
    const x=(t*49+VW*.12+j*65)%(VW+180)-90,y=VH*.76+sin(.42*t+j)*11+(j%2)*19;
    const u=(x-shiftX)/(10*zoom),v=(y-shiftY)/(10*zoom);
    if(land[idx(u,v)]||deck[idx(u,v)])continue;
    at(x,y,.75,.75,.1);
    let d=sin(t*4.5+j*.6)*6-6;
    ell(-4,13,13,3,'#164f6260');
    line(ink,3,-12,d,0,2,12,d);line(cream,3,-12,d-1.8,0,0,12,d-1.8);
    done()
  }
  for(let i=0;i<5;i++){
   let f=t*.072+i*23.19,xx=((sin(f+1)*.64+.5)*VW),yy=(cos(f*.65+5)*.7+.5)*VH;
   at(xx,yy,1,.58,-.32);halo(0,0,234,'#20486220');done()
  }
  for(let i=0;i<38;i++){
   let x=((i*351+t*16+cos(t+i)*12)%VW),y=(i*247+t*12+sin(t+i)*8)%VH;
   ell(x,y,2.2,.95,'#fff6acbe',sin(t+i))
  }
 }
 const shade=c.createRadialGradient(VW*.5,VH*.5,min(VW,VH)*.31,VW*.5,VH*.5,hypot(VW,VH)*.52);
 shade.addColorStop(0,'#102f3f00');shade.addColorStop(1,'#183e4936');box(0,0,VW,VH,shade);
}
