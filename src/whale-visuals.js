// Late-afternoon coastal light. Sea and meadow form the continuous ground plane;
// the house, grove and four residents share the same orthographic asset camera.
const whaleVisualPack=/*WHALE_VISUAL_PACK*/null;
let whaleVisualImages=null,whaleVisualError=false,whaleSeaCanvas=null,whaleFloorCanvas=null;

function whaleLoadVisuals(){
 if(!whaleVisualImages&&typeof Image!=='undefined'){
  whaleVisualImages=Object.fromEntries(Object.entries(whaleVisualPack.images).map(([name,src])=>{
   const image=new Image();
   image.addEventListener('error',()=>{whaleVisualError=true});
   image.src=src;
   return [name,image];
  }));
 }
 return whaleVisualImages&&Object.values(whaleVisualImages).every(image=>image.complete&&image.naturalWidth>0);
}

function whaleVisualLoading(color){
 c.fillStyle=color;c.fillRect(0,0,VW,VH);
 c.fillStyle='#f5e8c9';c.textAlign='center';c.font='15px sans-serif';
 c.fillText(whaleVisualError?'场景资源加载失败，请重新打开试玩。':'正在载入鲸鱼岛…',VW/2,VH*.55);
}

function whaleEll(g,x,y,rx,ry,color){
 g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();
}

function whalePathShape(g,points,color,closed=false,width=1){
 g.beginPath();
 for(const [i,[x,y]] of points.entries()){
  if(i===0)g.moveTo(x,y);else g.lineTo(x,y);
 }
 if(closed){g.closePath();g.fillStyle=color;g.fill()}
 else{
  g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.stroke();
 }
}

function whaleCurve(g,points,color,width){
 g.beginPath();g.moveTo(...points[0]);
 for(let i=1;i<points.length-1;i++){
  const a=points[i],b=points[i+1];
  g.quadraticCurveTo(...a,(a[0]+b[0])/2,(a[1]+b[1])/2);
 }
 g.lineTo(...points.at(-1));
 g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.stroke();
}

function whaleWaterColor(context){
 const water=context.createLinearGradient(40,30,780,760);
 water.addColorStop(0,'#376e77');water.addColorStop(.57,'#458d8d');water.addColorStop(1,'#5aa19a');
 return water;
}

function whaleSeaGround(){
 if(whaleSeaCanvas)return whaleSeaCanvas;
 const cv=surface(1024,760),g=cv.getContext('2d'),d=WHALE_DATA;
 const rng=seed(35081);
 g.fillStyle=whaleWaterColor(g);g.fillRect(0,0,1024,760);
 const coast=d.coastline;
 for(const [width,color] of [[71,'#73a99c66'],[42,'#88b8a4a0'],[16,'#b2d1b39c'],[5,'#e2ebc8d1']]){
  whalePathShape(g,[...coast,coast[0]],color,false,width);
 }
 for(let i=0;i<420;i++){
  const x=rng()*1024,y=rng()*760;
  if(whaleInsidePoly(x,y))continue;
  const w=4+rng()*25;
  whaleCurve(g,[[x-w,y+1],[x,y-2],[x+w,y]],i%4?'#b2d6c75c':'#e6edc58a',.48+rng()*1.3);
 }
 whalePathShape(g,coast,'#d8c799',true);
 const inner=coast.map(([x,y])=>[512+(x-512)*.945,411+(y-411)*.929]);
 const meadow=g.createLinearGradient(210,170,740,700);
 meadow.addColorStop(0,'#6e9875');meadow.addColorStop(.47,'#8fa873');meadow.addColorStop(1,'#aab581');
 whalePathShape(g,inner,meadow,true);
 g.save();g.clip();
 for(let i=0;i<85;i++){
  const x=rng()*1024,y=rng()*760,r=30+rng()*96;
  const tint=g.createRadialGradient(x,y,2,x,y,r);
  tint.addColorStop(0,i%3?'#c0c6864a':'#335e5442');
  tint.addColorStop(1,'#849e7900');
  whaleEll(g,x,y,r,r*.67,tint);
 }
 for(let i=0;i<3000;i++){
  const x=rng()*1024,y=rng()*760;
  whaleEll(g,x,y,.4+rng()*2,.25+rng()*.9,i%4?'#456e503d':'#ede1a073');
 }
 for(const path of d.paths){
  whaleCurve(g,path,'#657f5948',52);
  whaleCurve(g,path,'#c3ba8d',46);
  whaleCurve(g,path,'#d7c297',37);
  for(const delta of [-8,9]){
   whaleCurve(g,path.map(([x,y])=>[x,y+delta]),'#f6ddb150',4);
  }
  for(let j=1;j<path.length;j++){
   const [x,y]=path[j-1],[tx,ty]=path[j],len=Math.hypot(tx-x,ty-y);
   for(let i=3;i<len;i+=1+rng()*4){
    const f=i/len;
    whaleEll(g,x+f*(tx-x)+(rng()-.5)*26,y+f*(ty-y)+(rng()-.5)*22,
     .25+rng()*2,.25+rng()*.9,rng()<.5?'#937f5c69':'#eee2b291');
   }
  }
 }
 const {x,y,rx,ry}=d.swamp;
 whaleEll(g,x,y,rx+21,ry+12,'#637e61');
 whaleEll(g,x,y,rx+13,ry+8,'#b9b18a');
 whaleEll(g,x,y,rx+4,ry+3,'#6f9e8b');
 const pond=g.createRadialGradient(x+29,y-9,1,x,y,rx+11);
 pond.addColorStop(0,'#376d70');pond.addColorStop(.60,'#477e78');pond.addColorStop(1,'#80aaa0');
 whaleEll(g,x,y,rx,ry,pond);
 for(let i=0;i<85;i++){
  const angle=rng()*Math.PI*2,k=Math.sqrt(rng())*.97;
  const px=x+Math.cos(angle)*rx*k,py=y+Math.sin(angle)*ry*k;
  whaleEll(g,px,py,1+rng()*8,.35+rng()*.7,'#b6d7ba60');
 }
 for(let i=0;i<98;i++){
  const angle=rng()*Math.PI*2,k=1.01+rng()*.17;
  const px=x+Math.cos(angle)*rx*k,py=y+Math.sin(angle)*ry*k;
  whaleCurve(g,[[px,py],[px-1,py-4],[px+2,py-5-rng()*6]],i%3?'#526b56':'#ccd0a2',.7+rng());
 }
 for(let row=0;row<4;row++){
  const gy=549+row*11;
  whaleCurve(g,[[157,gy],[187,gy-8],[218,gy-8],[247,gy-5]],'#887557',7);
  for(let i=0;i<9;i++){
   const gx=161+i*9;
   whaleEll(g,gx,gy-Math.sin(i*Math.PI/9)*7.9,3.8,2.2,i%3?'#66835c':'#8f9f69');
  }
 }
 g.restore();
 whaleSeaCanvas=cv;return cv;
}

function whaleMapCanvas(){return whaleSeaGround()}

function whaleRoomGround(){
 if(whaleFloorCanvas)return whaleFloorCanvas;
 const cv=surface(1024,760),g=cv.getContext('2d'),rng=seed(200);
 const {left,top,right,bottom}=whaleRoom.walk_bounds;
 const wallHeight=205;
 const board=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 board(0,0,1024,760,'#403c38');
 const wall=g.createLinearGradient(0,top-wallHeight,0,top);
 wall.addColorStop(0,'#d6c8ac');wall.addColorStop(1,'#b59271');
 board(left-10,top-wallHeight,right-left+20,wallHeight+8,wall);
 for(let i=0;i<3700;i++){
  board(left+rng()*(right-left),top-wallHeight+rng()*wallHeight,.5+rng()*2,.65,i%2?'#84644325':'#fff6d754');
 }
 for(const x of [left-7,514,right-7]){
  board(x,top-wallHeight,14,wallHeight,'#825b47');board(x+4,top-wallHeight,2,wallHeight,'#c59b73');
 }
 board(left-12,top-wallHeight-9,right-left+24,14,'#6e503e');
 board(left-10,top-19,right-left+20,19,'#795a47');
 board(left-10,top-20,right-left+20,3,'#ad855d');
 for(const x of [265,731]){
  board(x-74,top-162,148,99,'#705241');board(x-67,top-157,134,88,'#8fbeb5');
  g.save();g.beginPath();g.rect(x-67,top-157,134,88);g.clip();
  whaleEll(g,x+25,top-73,85,47,'#d0d6a4');
  whaleEll(g,x-43,top-66,74,40,'#95ab7d');
  g.restore();board(x-3,top-156,6,88,'#e6c99d');board(x-67,top-115,134,5,'#e6c99d');
  board(x-83,top-70,166,6,'#c29c70');board(x-83,top-64,166,8,'#896347');
 }
 const tones=['#c09b72','#b99269','#c39e75','#c7a479','#b38964','#bc956c'];
 board(left-10,top,right-left+20,bottom-top+4,'#8a6b52');
 for(let y=top;y<bottom;y+=16){
  const row=Math.round((y-top)/16);
  for(let x=left-109+(row*53)%109;x<right+10;x+=109){
   const k=Math.max(x,left-10),w=Math.min(x+108,right+10)-k;
   if(w<1)continue;
   board(k,y,w,15,tones[Math.floor(rng()*tones.length)]);
   board(k,y,w,1,'#e6c79a86');
   for(let i=0;i<12;i++){
    const gx=k+rng()*w,gy=y+2+rng()*12;
    board(gx,gy,Math.min(2+rng()*11,k+w-gx),.55,i%2?'#7e594244':'#e9c49871');
   }
  }
 }
 g.save();g.beginPath();g.rect(left,top,right-left,bottom-top);g.clip();
 const sun=g.createLinearGradient(270,top,650,bottom);
 sun.addColorStop(0,'#ffe8af75');sun.addColorStop(1,'#ffe5a800');
 whalePathShape(g,[[198,top],[331,top],[718,bottom],[519,bottom]],sun,true);
 const rugX=511,rugY=597;
 whaleEll(g,rugX,rugY+3,119,37,'#8160489f');
 whaleEll(g,rugX,rugY,119,37,'#a77758');
 whaleEll(g,rugX,rugY,112,32,'#d3b58b');
 for(const [rx,ry] of [[104,27],[98,24],[65,15]]){
  g.beginPath();g.ellipse(rugX,rugY,rx,ry,0,0,Math.PI*2);
  g.strokeStyle='#936951a1';g.lineWidth=1.3;g.stroke();
 }
 g.restore();
 board(left-10,top,10,bottom-top,'#846447');board(right,top,10,bottom-top,'#684d40');
 board(left-10,bottom,right-left+20,6,'#815d46');board(468,bottom-5,84,13,'#e3bd8c');
 whaleFloorCanvas=cv;return cv;
}

function whaleGroundShadow(x,y,rx,ry,strength=.36){
 c.save();c.translate(x,y);c.scale(rx,ry);
 const shade=c.createRadialGradient(0,0,0,0,0,1);
 shade.addColorStop(0,'rgba(39,49,40,'+strength+')');
 shade.addColorStop(.51,'rgba(39,49,40,'+strength*.65+')');
 shade.addColorStop(1,'#27312800');
 whaleEll(c,0,0,1,1,shade);c.restore();
}

function whaleVisualSprite(key,x,y,pixels){
 const rect=whaleVisualPack.rects[key],ratio=pixels/whaleVisualPack.camera.pixelsPerMeter;
 const [sx,sy,w,h,ax,ay]=rect;
 c.drawImage(whaleVisualImages.scenery,sx,sy,w,h,x-ax*ratio,y-ay*ratio,w*ratio,h*ratio);
}

function whaleVisualProp(key,x,y,depth,{pixels=whaleOutdoorScale,shadow=null,
 cover=null,items=[]}={}){
 return {depth,paint(hero){
  if(shadow)whaleGroundShadow(x+shadow[0],y+shadow[1],shadow[2],shadow[3],.33);
  c.save();
  if(cover&&hero.y<depth){
   const overlap=Math.max(0,1-Math.abs(hero.x-x)/cover[0]);
   const behind=Math.max(0,1-Math.abs(hero.y-(y-cover[1]*.55))/(cover[1]*.68));
   c.globalAlpha=1-.62*Math.min(1,overlap*behind*3);
  }
  whaleVisualSprite(key,x,y,pixels);
  for(const [item,dx,dy] of items)whaleVisualSprite(item,x+dx,y+dy,pixels);
  c.restore();
 }};
}

let whaleGonBlend=null;
function whaleVisualGon(x,y,pixels){
 const {camera,feet}=whaleVisualPack;
 const {width,height,frames,directions}=camera;
 const {phase,moving,running}=whaleMotion;
 const angle=whaleMotion.heading??Math.atan2(whale.faceX,whale.faceY);
 const direction=(Math.round(angle*directions/(2*Math.PI))%directions+directions)%directions;
 const frame=Math.round(phase*frames)%frames;
 const weights=[
  ['gon_idle',0,0,1-moving],
  ['gon_walk',1,frame,moving*(1-running)],
  ['gon_run',1+frames,frame,moving*running]
 ];
 if(!whaleGonBlend)whaleGonBlend=surface(width,height);
 const blend=whaleGonBlend.getContext('2d');
 const footPositions=[[0,0,0],[0,0,0]];
 blend.clearRect(0,0,width,height);
 blend.globalCompositeOperation='lighter';
 for(const [clip,offset,pose,amount] of weights){
  if(amount<=0)continue;
  blend.globalAlpha=amount;
  blend.drawImage(whaleVisualImages[clip],direction*width,pose*height,width,height,0,0,width,height);
  const sample=feet[direction][offset+pose];
  for(let foot=0;foot<2;foot++){
   for(let axis=0;axis<3;axis++)footPositions[foot][axis]+=sample[foot][axis]*amount;
  }
 }
 // Blend only between movement states so successive frames and headings stay
 // sharp. The actor root follows the controller continuously.
 const [ax,ay]=camera.anchor,ratio=pixels/camera.pixelsPerMeter;
 whaleGroundShadow(x+pixels*.09,y+pixels*.05,pixels*.34,pixels*.15,.25);
 for(const [fx,fy,z] of footPositions){
  const strength=.49*Math.max(.03,1-z/.135);
  whaleGroundShadow(x+fx*pixels,y+fy*pixels,pixels*(.107+z*.27),pixels*(.061+z*.15),strength);
 }
 c.drawImage(whaleGonBlend,x-ax*ratio,y-ay*ratio,width*ratio,height*ratio);
}

function whaleVisualBadge(x,y,r){
 medallion(x,y,r+1,'#547b66',sand);
 if(!whaleLoadVisuals())return;
 c.save();
 c.beginPath();c.arc(x,y,r-1,0,Math.PI*2);c.clip();
 c.fillStyle='#b0b989';c.fillRect(x-r,y-r,r*2,r*2);
 const {width,directions,portrait}=whaleVisualPack.camera;
 const [sx,sy,pw,ph]=portrait;
 c.drawImage(whaleVisualImages.gon_idle,width*directions/8+sx,sy,pw,ph,x-r,y-r,r*2,r*2);
 c.restore();
}

function whaleVisualNPC(key,point){
 return {depth:point.y,paint(){
  whaleGroundShadow(point.x+3,point.y+2,17,7,.44);
  whaleVisualSprite(key,point.x,point.y,whaleOutdoorScale);
 }};
}

function whaleDrawDepth(list,hero,pixels){
 list.push({depth:hero.y,paint:()=>whaleVisualGon(hero.x,hero.y,pixels)});
 list.sort((a,b)=>a.depth-b.depth);
 for(const entry of list)entry.paint(hero);
}

function whaleOutdoorArt(){
 const pier=WHALE_DATA.piers[0];
 whaleVisualSprite('pier',pier.x+pier.w/2,pier.y+pier.h/2,whaleOutdoorScale);
 const list=[whaleVisualProp('ship',955,688,688,{pixels:whaleOutdoorScale*.59,
  shadow:[6,4,85,16],cover:[104,129]})];
 for(const [index,[x,y,scale]] of whaleTreeSites.entries()){
  list.push(whaleVisualProp(index%2?'tree_turn':'tree',x,y,y+6,
   {pixels:whaleOutdoorScale*scale,shadow:[11,5,42*scale,19*scale],cover:[47*scale,121*scale]}));
 }
 for(const b of WHALE_DATA.buildings){
  const depth=whaleVisualPack.depths[b.id],front=b.y+20;
  list.push(whaleVisualProp(b.id,b.x,front-depth*.5*whaleOutdoorScale*whaleGroundPitch,front,
   {shadow:[16,8,b.w*.64,Math.max(17,b.h*.42)],
    cover:[b.w*.59,b.h*1.34]}));
 }
 for(const [id,x,y] of [['barrel',750,567],['crate',777,556],['rock',498,198],['rock',734,381],
  ['rock',285,633],['grass',285,636],['grass',476,204],['grass',733,386],['grass',186,592]]){
  list.push(whaleVisualProp(id,x,y,y,{shadow:[3,1,12,5]}));
 }
 for(const id of ['mito','dock_worker','villager'])list.push(whaleVisualNPC(id,whaleObjects[id]));
 whaleDrawDepth(list,whale,whaleOutdoorScale);
}

function whaleInteriorArt(){
 const pixels=whaleIndoorScale,list=[];
 const accessories={
  dining_table:[['tea',9,-.745*pixels*Math.cos(46*Math.PI/180)]],
  satchel_bench:[['satchel',-4,-.449*pixels*Math.cos(46*Math.PI/180)]],
 };
 for(const {id,x,y,w,h} of whaleRoom.obstacles){
  list.push(whaleVisualProp(id,x+w/2,y+h/2,y+h,{pixels,shadow:[w*.08,h*.08,w*.68,h*.71],
   cover:[w*.57,Math.min(80,h*.8)],items:accessories[id]||[]}));
 }
 list.push(whaleVisualProp('family_photo',433,337,407,{pixels,shadow:[1,1,16,4]}));
 whaleDrawDepth(list,whaleRoomPos(),pixels);
}

function whalePaint(){
 if(whaleInHome())return whaleRoomPaint();
 if(!whaleLoadVisuals())return whaleVisualLoading('#4c8785');
 const scale=clamp(Math.max(VW/805,VH/675),.84,1.55),width=1024,height=760;
 let left=VW*.5-whale.x*scale,top=VH*.59-whale.y*scale;
 if(width*scale>VW)left=clamp(left,VW-width*scale-26,26);else left=(VW-width*scale)/2;
 if(height*scale>VH)top=clamp(top,VH-height*scale-26,26);else top=(VH-height*scale)/2;
 whaleCamera={scale,left,top};
 c.save();c.translate(left,top);c.scale(scale,scale);
 c.fillStyle=whaleWaterColor(c);c.fillRect(-left/scale,-top/scale,VW/scale,VH/scale);
 c.drawImage(whaleSeaGround(),0,0);
 whaleOutdoorArt();
 if(whaleFishing){
  const {x,y}=WHALE_DATA.swamp;
  const t=whaleFishing.time;
  c.strokeStyle='#f9e2b0';c.lineWidth=1.7;c.beginPath();
  c.ellipse(x-27,y+15,9+t%1*12,3+t%1*5,0,0,Math.PI*2);c.stroke();
  if(t>=whaleFishing.biteAt){
   c.fillStyle='#fff0b8';c.font='bold 24px sans-serif';c.fillText('!',x-29,y-8);
  }
 }
 c.restore();
}

function whaleRoomPaint(){
 if(!whaleLoadVisuals())return whaleVisualLoading('#51443b');
 c.fillStyle='#403c38';c.fillRect(0,0,VW,VH);
 const scale=clamp(Math.max(VW/1040,VH/840),.74,1.26);
 let left=VW*.5-whale.roomX*scale,top=VH*.53-whale.roomY*scale;
 if(1024*scale>VW)left=clamp(left,VW-1024*scale-20,20);else left=(VW-1024*scale)/2;
 if(760*scale>VH)top=clamp(top,VH-760*scale-18,18);else top=(VH-760*scale)/2;
 whaleRoomCamera={scale,left,top};
 c.save();c.translate(left,top);c.scale(scale,scale);
 c.drawImage(whaleRoomGround(),0,0);
 whaleInteriorArt();
 c.restore();
}
