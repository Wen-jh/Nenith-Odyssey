// Exercise the packed atlas using the same frame selection and draw path as the browser.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas');

async function main(){
 const root=path.join(__dirname,'..');
 const html=fs.readFileSync(path.join(root,'gmzh-tide-isle.html'),'utf8');
 // Exercise the archival rigs without inflating the default release HTML.
 // Inject metadata only; WebP pixels are loaded directly by the Canvas test.
 const atlasMeta=name=>JSON.stringify(JSON.parse(fs.readFileSync(
   path.join(root,'character',name,'frames.json'),'utf8')));
 let source=html.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/attach\(\);\s*$/,'');
 for(const [marker,asset] of [['GON_ATLAS','atlas'],['GON_JABS','atlas-jabs'],['GON_DODGE','atlas-dodge']]){
   const token='/*'+marker+'*/null';
   assert(source.includes(token),'expected compact standard bundle');
   source=source.replace(token,atlasMeta(asset));
 }
 const readAtlas=name=>{
   const dir=path.join(root,'character',name);
   return Promise.all(fs.readdirSync(dir).filter(name=>name.endsWith('.webp')).sort()
     .map(name=>loadImage(path.join(dir,name))))
 };
 const [images,jabImages,dodgeImages]=await Promise.all(['atlas','atlas-jabs','atlas-dodge'].map(readAtlas));
 const test=new Function('document','Path2D','images','jabImages','dodgeImages','assert',source+`
   gonSheets=images;gonJabSheets=jabImages;gonDodgeSheets=dodgeImages;
   gonModelEnabled=true;
   const {run,brakePhases,brake,turn,wind,recover,paperWind,paperRecover,
     scissorsRecover,scissorsSwitch,scissorsStarts,density,stride,elevation,frames}=gonAsset;
   const turnStart=1+run+brakePhases*brake,rockStart=turnStart+turn;
   const paperStart=rockStart+wind+recover+1;
   const scissorsStart=paperStart+paperWind+paperRecover+1;
   const switchStart=scissorsStart+scissorsRecover+1;
   assert.equal(frames.length,24);
   assert.equal(stride,gonStride);
   assert(Math.abs(elevation-gonUpright)<1e-8);
   let tileCount=0,feet=0;
   for(const [d, entries] of frames.entries()){
     const image=images[d];
     assert.equal(entries.length,switchStart+scissorsStarts*(scissorsSwitch-1));
     for(const [sx,sy,w,h,ox,oy,fx,fy] of entries){
       assert(w>0&&h>0&&sx>=0&&sy>=0&&sx+w<=image.width&&sy+h<=image.height);
       assert(fx*density>=ox-2&&fx*density<=ox+w+2&&fy*density>=oy-2&&fy*density<=oy+h+2);
       tileCount++;
     }
     const yaw=d*TAU/frames.length;
     for(const [leg,samples] of [[0,[-3,-2,-1,0,1,2,3]],[1,[5,6,7,8,9,10,11]]]){
       const indices=leg===0?[10,11]:[12,13];
       const points=samples.map(i=>{
         const f=entries[1+((i+run)%run)];
         const travel=i/run*stride;
         return [f[indices[0]]+travel*sin(yaw),f[indices[1]]+travel*cos(yaw)*elevation]
       });
       for(const [x,y] of points){
         assert(hypot(x-points[0][0],y-points[0][1])<1.2,'support foot slipped');
         feet++
       }
     }
     const move={dx:sin(yaw),dy:cos(yaw)*elevation,wind:.581,end:.51,mode:'rock'};
     assert(gonAttackFrame(move,move.wind-.000001).frame<rockStart+wind);
     assert.equal(gonAttackFrame(move,move.wind).frame,rockStart+wind);
     assert.equal(gonAttackFrame(move,move.wind).index,d);
     const paper={...move,mode:'paper'};
     assert.equal(gonAttackFrame(paper,paper.wind).frame,paperStart+paperWind);
     for(let i=0;i<scissorsStarts;i++){
       const time=move.wind*(i+.2)/wind;
       const blade={...move,mode:'scissors',wind:time+.19,form:{time,wind:move.wind}};
       assert.deepEqual(gonAttackFrame(blade,time),gonAttackFrame(move,time));
       const next=gonAttackFrame(blade,time+.19/scissorsSwitch*1.01);
       assert.equal(next.frame,switchStart+i*(scissorsSwitch-1));
       const contact=gonAttackFrame(blade,blade.wind);
       assert.equal(contact.frame,scissorsStart);
       assert(distance(contact.hand,contact.fingers[0])<3&&distance(contact.hand,contact.fingers[1])<3);
     }
   }

   const tickFrames=n=>{for(let k=0;k<n;k++)tick(1/60)};
   tickFrames(2);
   const start=xy(P.x,P.y);
   pressKey('d');tickFrames(14);
   assert(P.x>start.x+2,'moved from harbour');
   assert(currentGonFrame().frame>0&&currentGonFrame().frame<=run);
   A.keys.delete('d');pressKey('w');tickFrames(2);
   assert(A.gon.pivot&&currentGonFrame().frame>=turnStart);
   tickFrames(13);assert(!A.gon.pivot);
   A.keys.delete('w');tickFrames(2);
   assert(currentGonFrame().frame>run&&currentGonFrame().frame<turnStart);
   tickFrames(14);assert.equal(currentGonFrame().frame,0);
   const arrived=xy(P.x,P.y);
   const walkState={P,A};
   P={...P};A=model();
   skill(1);
   while(!A.act.hit)tickFrames(1);
   const fieldShot=A.missiles[0],fieldPalm=currentGonFrame().hand,k=fieldBodyScale();
   assert.deepEqual(fieldShot.socket,xy(fieldPalm.x*k,fieldPalm.y*k),'field projectile starts at the scaled palm');
   const origin=paperDrawPoint(fieldShot);
   assert.deepEqual(origin,xy(P.x*10+fieldShot.socket.x,P.y*10+fieldShot.socket.y));
   ({P,A}=walkState);
   practice();cyclePace();cyclePace();
   assert.equal(A.pace,.25);
   skill(0);tickFrames(120);
   assert.equal(A.damageTotal,0);
   assert(currentGonFrame().frame<rockStart+wind);
   while(!A.act.hit)tickFrames(1);
   assert.equal(A.damageTotal,108);
   const burst=A.fx.find(f=>f.kind==='rock');
   assert.deepEqual(burst.socket,currentGonFrame().hand);
   const canvas=document.createElement('canvas');canvas.width=400;canvas.height=320;
   switchC(canvas);
   at(200,240,1.5);
   drawGonFrame(currentGonFrame());
   done();
   assert(canvas.getContext('2d').getImageData(0,0,400,320).data.some((value,i)=>i%4===3&&value===255));
   drillReset();A.pace=1;A.links=3;A.linkTime=2;
   skill(0);assert.equal(A.act.wind,abilities[0][0].wind*.7);
   while(!A.act.hit)tickFrames(1);
   assert.equal(A.damageTotal,135);
   assert.deepEqual(A.fx.find(f=>f.kind==='rock').socket,currentGonFrame().hand);
   for(const [linked,delay,damage] of [[false,1,78],[false,36,78],[true,28,98]]){
     drillReset();A.pace=1;A.links=linked?3:0;A.linkTime=linked?2:0;
     skill(0);tickFrames(delay);
     const before=currentGonFrame(),energy=P.energy,cooldown=A.timers[0][0];
     skill(0);
     assert.equal(A.act.mode,'scissors');
     assert.deepEqual(currentGonFrame(),before);
     assert.equal(P.energy,energy);
     assert.equal(A.timers[0][0],cooldown);
     tickFrames(56);
     assert.equal(A.damageTotal,damage);
     assert.equal(A.hitCount,1);
   }
   for(const [linked,damage] of [[false,56],[true,70]]){
     drillReset();A.links=linked?3:0;A.linkTime=linked?2:0;
     skill(1);
     while(!A.act.hit)tickFrames(1);
     const [shot]=A.missiles;
     assert.equal(A.damageTotal,0);
     assert.equal(shot.life,0);
     assert.deepEqual(shot.socket,currentGonFrame().hand);
     const origin=paperDrawPoint(shot);
     assert(Math.abs(origin.x-(P.x*10+shot.socket.x))<1e-8);
     assert.equal(origin.y,P.y*10+shot.socket.y);
     tickFrames(45);
     assert.equal(A.damageTotal,damage);
     assert.equal(A.hitCount,1);
     assert.equal(A.missiles.length,0);
     const hit=A.fx.find(f=>f.kind==='impact'&&f.mode==='paper');
     assert.deepEqual(hit.impact,paperDrawPoint(shot));
   }
   const {wind:jabWind,recover:jabRecover,frames:jabFrames}=gonJabs;
   let jabSamples=0;
   for(const [index,frames] of jabFrames.entries()){
     const yaw=index*TAU/jabFrames.length;
     const image=jabImages[index];
     for(let order=1;order<=4;order++){
       const move={mode:'jab',order,dx:sin(yaw),dy:cos(yaw)*elevation,wind:.1,end:.15};
       const start=(order-1)*(jabWind+jabRecover+1);
       assert.equal(gonAttackFrame(move,0).frame,start);
       assert.equal(gonAttackFrame(move,move.wind).frame,start+jabWind);
       assert.equal(gonAttackFrame(move,move.wind+move.end).frame,start+jabWind+jabRecover);
       for(const [sx,sy,w,h,ox,oy,fx,fy] of frames.slice(start,start+jabWind+jabRecover+1)){
         assert(sx>=0&&sy>=0&&w>0&&h>0&&sx+w<=image.width&&sy+h<=image.height);
         assert(fx*density>=ox-2&&fx*density<=ox+w+2&&fy*density>=oy-2&&fy*density<=oy+h+2);
         jabSamples++;
       }
     }
   }
   for(const pace of [1,.25]){
     drillReset();A.pace=pace;
     for(const [order,value] of [[1,22],[2,44],[3,66],[4,108]]){
       pressKey('j');
       assert.equal(A.act.order,order);
       assert(currentGonFrame().image===jabImages[currentGonFrame().index]);
       A.keys.delete('j');
       while(!A.act.hit)tickFrames(1);
       assert.equal(A.damageTotal,value);
       assert.equal(A.hitCount,order);
       const contact=gonAttackFrame(A.act,A.act.wind);
       assert.deepEqual(currentGonFrame().hand,contact.hand);
       while(A.act)tickFrames(1);
     }
     assert.equal(A.hitCount,4);
   }
   drillReset();A.pace=1;
   for(let order=1;order<=3;order++){
     pressKey('j');A.keys.delete('j');
     assert.equal(A.act.order,order);
     while(!A.act.hit)tickFrames(1);
     if(order<3)while(A.act)tickFrames(1);
   }
   pressKey('k');
   while(A.act.mode==='jab')tickFrames(1);
   assert.equal(A.act.mode,'rock');
   assert(A.act.linked&&currentGonFrame());
   while(!A.act.hit)tickFrames(1);
   assert.equal(A.damageTotal,201);
   practice();assert.deepEqual(xy(P.x,P.y),arrived);
   toggleGonModel();assert.equal(currentGonFrame(),null);
   toggleGonModel();assert(currentGonFrame());

   const {frames:dodgeFrames,steps,entry}=gonDodge;
   assert.equal(dodgeFrames.length,24);
   let dodgeSamples=0;
   for(const [i,frames] of dodgeFrames.entries()){
     const image=dodgeImages[i];
     assert.equal(frames.length,steps+1+2*(entry-1));
     for(const [sx,sy,w,h] of frames){
       assert(sx>=0&&sy>=0&&w>0&&h>0&&sx+w<=image.width&&sy+h<=image.height);
       dodgeSamples++;
     }
   }
   function field(x=389,y=663){
     P={...fresh(),x,y};A=model();
   }
   for(let i=0;i<8;i++){
     const dx=sin(i*PI/4),dy=cos(i*PI/4);
     for(let lead=0;lead<2;lead++){
       field();
       A.dx=dx;A.dy=dy;A.joy={dx,dy};
       tickFrames(2);
       assert(A.gon.running);
       A.gon.phase=lead*.5;
       const before=currentGonFrame(),origin=xy(P.x,P.y);
       dash();A.joy=null;
       assert.equal(P.energy,85);
       assert.equal(A.gonDodge.lane,lead);
       assert.deepEqual(currentGonFrame(),before);
       tickFrames(2);
       const shot=currentGonFrame();
       assert.equal(shot.image,dodgeImages[gonAngleIndex(gonHeading(dx,dy),24)]);
       assert(shot.frame>=steps+1+lead*(entry-1)&&shot.frame<steps+1+(lead+1)*(entry-1));
       while(A.dash){
         assert(legal(P.x,P.y));
         tickFrames(1)
       }
       assert(distance(P,origin)>7.9&&distance(P,origin)<9.2);
       assert(A.gonDodge.echoes.length<=2);
       tickFrames(20);
       assert.equal(A.gonDodge,null);
       assert(!A.act);
     }
   }
   field();
   A.dx=1;A.dy=0;
   const wall=Array.from({length:21},(_,i)=>cell(392,653+i));
   const prior=wall.map(i=>walk[i]);
   try{
     for(const i of wall)walk[i]=0;
     dash();
     for(let i=0;i<13;i++){
       tickFrames(1);
       assert(P.x<392&&legal(P.x,P.y));
     }
     assert(!A.dash&&A.dashCD>0);
   }finally{
     for(const [i,slot] of wall.entries())walk[slot]=prior[i];
   }
   field();startSpar(5);
   let wait=200;
   while((!A.enemy.lock||A.enemy.wait>.15)&&wait-->0)tickFrames(1);
   assert(wait>0);
   pressKey('s');dash();skill(0);A.keys.delete('s');
   assert(A.dash&&A.evades===1&&A.queue.skill===0);
   tickFrames(13);
   assert.equal(P.hp,100);
   assert(A.act?.mode==='rock'&&A.act.linked&&currentGonFrame());
   assert(A.act.cost===15);
   leaveSpar();
   return {atlasFrames:tileCount,jabSamples,dodgeSamples,dodgeStarts:16,plantedFootSamples:feet,switchPoses:frames.length*scissorsStarts,regularRock:108,linkedRock:135,regularScissors:78,linkedScissors:98,regularPaper:56,linkedPaper:70}
 `);
 const report=test({createElement:()=>createCanvas(1,1)},Path2D,images,jabImages,dodgeImages,assert);
 console.log('gon',report);
}
main().catch(e=>{console.error(e);process.exitCode=1});
