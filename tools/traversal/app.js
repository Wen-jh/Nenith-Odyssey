/* M2 functional traversal sample, using only shared game data and experimental
 * GLB-derived pose frames. This is not a final art/map/animation approval. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id),canvas=$('scene'),ctx=canvas.getContext('2d');
 const report=RIG_REPORT.actors.find(a=>a.stem==='gon');
 const lab=new NenithWhaleTraversal.TraversalStoryLab(ISLAND,report,{storage:(()=>{try{return localStorage}catch{return null}})()});
 const sprite=new Image(),map=new Image();
 sprite.src='data:image/png;base64,'+SPRITE_IMAGE;
 map.src='data:image/png;base64,'+MAP_IMAGE;
 let keyDown=new Set(),touchDirection=null,lastTime=null,ready=false,runToggle=false,camera={left:0,top:0,zoom:1};
 let showRoute=true,frameCount=0;
 const sizeCanvas=()=>{
   const b=$('canvasWrap').getBoundingClientRect();
   const dpr=Math.min(window.devicePixelRatio||1,2);
   const cw=Math.max(320,Math.round(b.width*dpr)),ch=Math.max(250,Math.round(b.height*dpr));
   if(canvas.width!==cw)canvas.width=cw;if(canvas.height!==ch)canvas.height=ch;
   return {w:canvas.width/dpr,h:canvas.height/dpr,dpr};
 };
 const edge=(value,min,max)=>Math.max(min,Math.min(max,value));
 function setCamera(w,h,state){
   // Human-readable actor on phone, overview on large monitors. Never
   // silently stretch the actor independently of the map or geometry.
   const zoom=w<520?1.03:w<900?.87:Math.min(w/1024,h/760)*1.17;
   const mapW=1024*zoom,mapH=760*zoom;
   let left=w*.5-state.x*zoom,top=h*.53-state.y*zoom;
   left=mapW>w?edge(left,w-mapW-16,16):(w-mapW)/2;
   top=mapH>h?edge(top,h-mapH-16,16):(h-mapH)/2;
   camera={left,top,zoom};return camera;
 }
 const screen=(x,y)=>({x:camera.left+x*camera.zoom,y:camera.top+y*camera.zoom});
 const world=(x,y)=>({x:(x-camera.left)/camera.zoom,y:(y-camera.top)/camera.zoom});
 function drawMarkers(state){
   ctx.lineWidth=1.4;
   const target=state.objective.target;
   for(const p of ISLAND.interactables){
     if(p.id==='home_door')continue;
     const active=p.id===target||state.stage===3&&p.id==='ship';
     const radius=active?11:7;
     ctx.fillStyle=active?'#f1c077':'#325c60';ctx.strokeStyle=active?'#5f5142':'#f7ebcc';
     ctx.beginPath();ctx.arc(p.x,p.y,radius,0,Math.PI*2);ctx.fill();ctx.stroke();
     if(active){ctx.fillStyle='#364e49';ctx.font='bold 13px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('!',p.x,p.y+1);}
     const distance=Math.hypot(state.x-p.x,state.y-p.y);
     if(active||distance<120){
       ctx.font='bold 13px system-ui';const width=Math.min(155,Math.max(56,ctx.measureText(p.name).width+17));
       ctx.fillStyle='#1b4247de';ctx.beginPath();ctx.roundRect(p.x-width/2,p.y-34,width,21,9);ctx.fill();
       ctx.fillStyle='#f9edd7';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.name,p.x,p.y-23);
     }
   }
 }
 function drawRoute(state){
   if(!showRoute||!state.route.length)return;
   ctx.beginPath();ctx.moveTo(state.x,state.y);
   for(const p of state.route)ctx.lineTo(p.x,p.y);
   ctx.strokeStyle='#284b51d8';ctx.lineWidth=5;ctx.lineCap='round';ctx.setLineDash([9,11]);ctx.stroke();
   ctx.strokeStyle='#f8e49d';ctx.lineWidth=2.5;ctx.stroke();ctx.setLineDash([]);
   for(const p of [state.route.at(-1)]){
     ctx.fillStyle='#e5ab70';ctx.beginPath();ctx.arc(p.x,p.y,5,0,2*Math.PI);ctx.fill();
   }
 }
 function drawActor(state){
   const cell=RIG_REPORT.spriteCell,frames=RIG_REPORT.spriteFramesPerClip;
   const r=state.mode==='run'?1:state.mode==='turn'?2:0;
   const frame=(state.moving||state.turning)?Math.min(frames-1,Math.floor(state.phase*frames)):0;
   const scale=.75; // Only source atlas proxy scale; shared camera scales everything.
   ctx.save();ctx.translate(state.x,state.y);
   ctx.fillStyle='#1d45464c';ctx.beginPath();ctx.ellipse(0,2,17,6,0,0,2*Math.PI);ctx.fill();
   // Experimental front-view atlas has no authored rear/diagonal frames.
   if(Math.cos(state.heading)<-.3)ctx.scale(-1,1);
   if(sprite.complete&&sprite.naturalWidth){
     ctx.drawImage(sprite,frame*cell[0],r*cell[1],cell[0],cell[1],
       -cell[0]*.5*scale,-cell[1]*.79*scale,cell[0]*scale,cell[1]*scale);
   }else{
     ctx.fillStyle='#315d45';ctx.fillRect(-11,-40,22,32);ctx.fillStyle='#f2c694';ctx.beginPath();ctx.arc(0,-52,12,0,2*Math.PI);ctx.fill();
   }
   ctx.restore();
 }
 function draw(){
   const s=lab.getState();
   const {w,h,dpr}=sizeCanvas();
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
   ctx.fillStyle='#34878c';ctx.fillRect(0,0,w,h);
   setCamera(w,h,s);
   ctx.save();ctx.translate(camera.left,camera.top);ctx.scale(camera.zoom,camera.zoom);
   if(map.complete&&map.naturalWidth)ctx.drawImage(map,0,0,1024,760);
   // A small readable wake at the fishing trigger; existing game map is reused.
   if(s.fishTime!==null){ctx.strokeStyle='#ffe7b2';ctx.lineWidth=3;ctx.beginPath();ctx.arc(669,312,17+Math.sin(frameCount*.08)*5,0,2*Math.PI);ctx.stroke();}
   drawRoute(s);drawMarkers(s);drawActor(s);ctx.restore();
   $('questTitle').textContent=s.objective.title;
   $('questText').textContent=s.objective.objective;
   $('progress').innerHTML=`<span>${Math.min(s.stage+1,4)}</span> / 4`;
   $('message').textContent=s.fishTime!==null&&s.fishTime>=s.fishBiteAt?'水花出现了！立即按 E 收线。':s.message;
   $('mode').textContent=s.turning?'转身':s.moving?(s.mode==='run'?'奔跑':'行走'):(s.collided?'受阻':'待机');
   $('heading').textContent=Math.round((s.heading*180/Math.PI+360)%360)+'°';
   $('distance').textContent=s.travelSceneUnits.toFixed(1)+' 场景单位';
   $('cycles').textContent=String(s.completedCycles);
   $('collisions').textContent=s.collided?'碰撞／已阻挡':'可通行';
   $('waypoints').textContent=String(s.route.length);
   $('navigate').disabled=s.stage===4;
   $('navigate').textContent=s.stage===4?'已完成出发篇':'前往目标 →';
 }
 function input(){
   let x=0,y=0;
   for(const k of keyDown){if(k==='arrowup'||k==='w')y--;if(k==='arrowdown'||k==='s')y++;
     if(k==='arrowleft'||k==='a')x--;if(k==='arrowright'||k==='d')x++;}
   if(touchDirection){x+=touchDirection.x;y+=touchDirection.y;}
   const m=Math.hypot(x,y);return {x:m?x/m:0,y:m?y/m:0,run:runToggle||keyDown.has('shift')};
 }
 function tick(timestamp){
   if(lastTime===null)lastTime=timestamp;
   const delta=Math.max(0,Math.min(.05,(timestamp-lastTime)/1000));lastTime=timestamp;
   if(ready)lab.tick(delta,input());
   frameCount++;draw();requestAnimationFrame(tick);
 }
 const goObjective=()=>{
   const goal=ISLAND.interactables.find(p=>p.id===lab.objective().target);
   if(!goal)return false;
   const ok=lab.actor.routeTo(goal.x,goal.y);
   lab.message=ok?'沿着地图上的路线前往目标。':'目标无法直接到达，请从道路上靠近。';
   draw();return ok;
 };
 $('navigate').addEventListener('click',goObjective);
 $('interact').addEventListener('click',()=>{lab.interactClosest();draw();});
 $('touchInteract').addEventListener('click',()=>{lab.interactClosest();draw();});
 $('run').addEventListener('change',()=>{runToggle=$('run').checked;draw();});
 $('touchRun').addEventListener('click',()=>{runToggle=!runToggle;$('run').checked=runToggle;draw();});
 $('showRoute').addEventListener('change',()=>{showRoute=$('showRoute').checked;draw();});
 $('reset').addEventListener('click',()=>{lab.restart();runToggle=false;$('run').checked=false;draw();});
 window.addEventListener('keydown',e=>{
   const k=e.key.toLowerCase();
   if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift'].includes(k)){
     if(e.target?.tagName!=='INPUT')e.preventDefault();keyDown.add(k);
   }
   if(k==='e'&&!e.repeat){lab.interactClosest();draw();}
   if(k==='t'&&!e.repeat)goObjective();
 });
 window.addEventListener('keyup',e=>keyDown.delete(e.key.toLowerCase()));
 window.addEventListener('blur',()=>{keyDown.clear();touchDirection=null;});
 document.querySelectorAll('[data-dx]').forEach(btn=>{
   const move=()=>{touchDirection={x:Number(btn.dataset.dx),y:Number(btn.dataset.dy)};btn.classList.add('held');};
   const stop=()=>{touchDirection=null;btn.classList.remove('held');};
   btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);move();});
   btn.addEventListener('pointerup',stop);btn.addEventListener('pointercancel',stop);btn.addEventListener('lostpointercapture',stop);
 });
 canvas.addEventListener('pointerdown',e=>{
   if(!ready)return;
   const b=canvas.getBoundingClientRect();const p=world(e.clientX-b.left,e.clientY-b.top);
   const closest=ISLAND.interactables.find(o=>Math.hypot(o.x-p.x,o.y-p.y)<21);
   if(closest){
     if(lab.near(closest.id))lab.interact(closest.id);
     else lab.actor.routeTo(closest.x,closest.y);
   }else lab.actor.routeTo(p.x,p.y);
   draw();
 });
 sprite.onload=()=>{ready=map.complete&&map.naturalWidth>0;draw();};
 map.onload=()=>{ready=sprite.complete&&sprite.naturalWidth>0;draw();};
 window.__whaleTraversal={
   get:()=>({...lab.getState(),ready,canvasWidth:canvas.width,canvasHeight:canvas.height,
     mapLoaded:map.naturalWidth>0,spriteLoaded:sprite.naturalWidth>0}),
   routeTo:(x,y)=>lab.actor.routeTo(x,y),
   followObjective:goObjective,
   step:(seconds,override={})=>{lab.tick(seconds,override);draw();return lab.getState();},
   simulateFrames:(count,override={run:true})=>{
     if(!Number.isInteger(count)||count<0||count>18000)throw new RangeError('Invalid simulation frame count');
     for(let i=0;i<count;i++)lab.tick(1/60,override);
     draw();return lab.getState();
   },
   interact:id=>{const success=id?lab.interact(id):lab.interactClosest();draw();return success;},
   near:id=>lab.near(id),
   restart:()=>{lab.restart();draw();},
   teleport:(x,y)=>{lab.actor.teleport(x,y);draw();}, // QA-only developer hook
   view:()=>({...camera}),
   nav:()=>lab.actor.nav,
   setRun:value=>{runToggle=!!value;$('run').checked=runToggle;draw();},
   getStorageKey:()=>NenithWhaleTraversal.SAVE_KEY
 };
 requestAnimationFrame(tick);
})();
