// Whale Island V1.26: a small, authored home interior, with explicit GAMEPLAY_INFILL provenance.
// Scene-local coordinates never replace the outdoor whale.x/y or the legacy tide-isle save.
const whaleRoom=WHALE_DATA.interiors.mito_home;
const whaleRoomItems=Object.fromEntries(whaleRoom.interactables.map(item=>[item.id,item]));
let whaleRoomGrid=null,whaleRoomPath=[],whaleRoomCamera={scale:1,left:0,top:0};
const whaleInHome=()=>whale.interior==='mito_home';
const whaleRoomPos=()=>({x:whale.roomX,y:whale.roomY});
function whaleRoomWalkable(x,y){
 const b=whaleRoom.walk_bounds,margin=10;
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<b.left+margin||x>b.right-margin||y<b.top+margin||y>b.bottom-margin)return false;
 for(const o of whaleRoom.obstacles)if(x>=o.x-margin&&x<=o.x+o.w+margin&&y>=o.y-margin&&y<=o.y+o.h+margin)return false;
 return true;
}
function whaleRoomBuildGrid(){
 if(whaleRoomGrid)return whaleRoomGrid;
 const step=16,cols=64,rows=48,pass=new Uint8Array(cols*rows);
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)pass[y*cols+x]=+whaleRoomWalkable((x+.5)*step,(y+.5)*step);
 return whaleRoomGrid={step,cols,rows,pass};
}
function whaleRoomNearestCell(x,y){
 const g=whaleRoomBuildGrid(),cx=Math.max(0,Math.min(g.cols-1,Math.floor(x/g.step))),cy=Math.max(0,Math.min(g.rows-1,Math.floor(y/g.step)));
 for(let radius=0;radius<=18;radius++){
  let candidate=-1,best=Infinity;
  for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){
   if(Math.max(Math.abs(i),Math.abs(j))!==radius)continue;
   const xx=cx+i,yy=cy+j;if(xx<0||yy<0||xx>=g.cols||yy>=g.rows)continue;
   const k=yy*g.cols+xx;if(!g.pass[k])continue;
   const d=(xx+.5-x/g.step)**2+(yy+.5-y/g.step)**2;
   if(d<best){best=d;candidate=k}
  }
  if(candidate>=0)return candidate;
 }
 return -1;
}
function whaleRoomRoute(start,end){
 const g=whaleRoomBuildGrid(),source=whaleRoomNearestCell(start.x,start.y),dest=whaleRoomNearestCell(end.x,end.y);
 if(source<0||dest<0)return [];
 if(source===dest)return whaleRoomWalkable(end.x,end.y)?[{x:end.x,y:end.y}]:[];
 const N=g.cols*g.rows,cost=new Float64Array(N),parent=new Int32Array(N),closed=new Uint8Array(N);
 cost.fill(Infinity);parent.fill(-1);cost[source]=0;
 const tx=dest%g.cols,ty=Math.floor(dest/g.cols),q=[[source,0]],dirs=[[-1,0,1],[1,0,1],[0,-1,1],[0,1,1],[-1,-1,Math.SQRT2],[1,-1,Math.SQRT2],[-1,1,Math.SQRT2],[1,1,Math.SQRT2]];
 function push(node,priority){q.push([node,priority]);let i=q.length-1;while(i){const j=(i-1)>>1;if(q[j][1]<=priority)break;q[i]=q[j];i=j}q[i]=[node,priority]}
 function pop(){const first=q[0],tail=q.pop();if(q.length){let i=0;while(true){let j=2*i+1;if(j>=q.length)break;if(j+1<q.length&&q[j+1][1]<q[j][1])j++;if(tail[1]<=q[j][1])break;q[i]=q[j];i=j}q[i]=tail}return first[0]}
 while(q.length){
  const node=pop();if(closed[node])continue;closed[node]=1;if(node===dest)break;
  const x=node%g.cols,y=Math.floor(node/g.cols);
  for(const [dx,dy,w] of dirs){
   const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=g.cols||ny>=g.rows)continue;
   const next=ny*g.cols+nx;if(!g.pass[next]||closed[next])continue;
   if(dx&&dy&&(!g.pass[y*g.cols+nx]||!g.pass[ny*g.cols+x]))continue;
   const nd=cost[node]+w;if(nd>=cost[next])continue;cost[next]=nd;parent[next]=node;
   push(next,nd+Math.hypot(nx-tx,ny-ty));
  }
 }
 if(parent[dest]<0)return [];
 let current=dest,route=[],guard=0;
 while(current!==source&&guard++<N){route.push({x:(current%g.cols+.5)*g.step,y:(Math.floor(current/g.cols)+.5)*g.step});current=parent[current];if(current<0)return []}
 route.reverse();if(whaleRoomWalkable(end.x,end.y))route.push({x:end.x,y:end.y});
 return route;
}
function whaleRoomTravel(x,y){
 const route=whaleRoomRoute(whaleRoomPos(),{x,y});
 if(!route.length){whaleSay('屋里的家具挡住了路，试试走廊。');return false}
 whaleRoomPath=route;return true;
}
function whaleRoomEnter(){
 if(!whaleNear(whaleObjects.home_door)){whaleSay('请先走到米特家的门前。');return false}
 whale.interior='mito_home';whale.roomX=whaleRoom.spawn.x;whale.roomY=whaleRoom.spawn.y;
 whaleStopMotion();whale.faceX=0;whale.faceY=-1;whalePath.length=0;whaleRoomPath.length=0;
 A.keys.clear();A.joy=null;A.menu='';whaleSave();sound('menu');whaleSay('推开木门。屋里还留着出发前的温暖气息。');return true;
}
function whaleRoomLeave(){
 if(!whaleInHome())return false;
 if(Math.hypot(whale.roomX-whaleRoomItems.exit.x,whale.roomY-whaleRoomItems.exit.y)>whaleRoomItems.exit.reach){
  whaleSay('走到门口再回到村里。');return false;
 }
 whale.interior=null;whaleRoomPath.length=0;whalePath.length=0;whale.x=314;whale.y=557;
 whaleStopMotion();whale.faceX=0;whale.faceY=1;A.keys.clear();A.joy=null;A.menu='';whaleSave();sound('menu');return true;
}
function whaleRoomNear(item){return Math.hypot(whale.roomX-item.x,whale.roomY-item.y)<=item.reach}
function whaleRoomInteract(id){
 if(!whaleInHome())return false;
 const item=whaleRoomItems[id];if(!item)return false;
 if(!whaleRoomNear(item)){whaleSay('靠近「'+item.name+'」再查看。');return false}
 if(item.action==='LEAVE')return whaleRoomLeave();
 if(item.note&&!whale.homeNotes.includes(item.note)){
  whale.homeNotes.push(item.note);whaleSave();sound('find');
 }
 whaleDialogue(item.name,item.desc+(item.note?' （出发记事 '+whale.homeNotes.length+'/'+whaleRoom.optional_notes.length+'）':''));
 return true;
}
function whaleRoomInteractClosest(){
 const items=whaleRoom.interactables.filter(o=>whaleRoomNear(o)).sort((a,b)=>Math.hypot(whale.roomX-a.x,whale.roomY-a.y)-Math.hypot(whale.roomX-b.x,whale.roomY-b.y));
 if(items.length)return whaleRoomInteract(items[0].id);
 whaleSay('可以看看餐桌、背包、相框，或从门口回到村里。');return false;
}
function whaleRoomTick(dt){
 whale.elapsed+=dt;whaleToast=Math.max(0,whaleToast-dt);
 const moved=whaleAdvance(whaleRoomPos(),dt,whaleRoomPath,whaleRoomWalkable,whaleIndoorScale,1.21,1.84);
 whale.roomX=moved.x;whale.roomY=moved.y;
 if(whale.elapsed%4<dt)whaleSave();
}
function whaleRoomKey(k){
 if(k==='escape'||k==='h'){A.menu='whalePause';return true}
 if(k==='i'){A.menu='whaleJournal';return true}
 if(k==='m'){whaleDialogue('米特家 · 客厅','沿木地板走动，可查看旅行背包、餐桌、旧相框和面海的窗户。木门在房间下方。');return true}
 if(k==='y'){A.menu='canonWorld';A.canonPage=0;return true}
 if(k==='t'){whaleRoomTravel(whaleRoomItems.exit.x,whaleRoomItems.exit.y);return true}
 if(k==='e'||k==='r'||k==='f'){whaleRoomInteractClosest();return true}
 if(k==='g'||k==='z'||k==='j'||k==='k'||k==='l'){whaleSay('小杰此时还没学念能力。先准备好旅途吧。');return true}
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift',' '].includes(k)){A.keys.add(k);return true}
 return false;
}
function whaleRoomPointer(x,y,id,type){
 if(A.menu)return;
 if((type==='touch'||compact)&&x<VW*.40&&y>VH*.60){
  const fixed=Math.hypot(x-65,y-(VH-79))<57;
  A.joy={id,x:fixed?65:x,y:fixed?VH-79:y,dx:0,dy:0};whaleRoomPath.length=0;pointMove(x,y,id);return;
 }
 const dest={x:(x-whaleRoomCamera.left)/whaleRoomCamera.scale,y:(y-whaleRoomCamera.top)/whaleRoomCamera.scale};
 const closest=whaleRoom.interactables.filter(o=>Math.hypot(dest.x-o.x,dest.y-o.y)<49).sort((a,b)=>Math.hypot(dest.x-a.x,dest.y-a.y)-Math.hypot(dest.x-b.x,dest.y-b.y))[0];
 if(closest){if(whaleRoomNear(closest))whaleRoomInteract(closest.id);else whaleRoomTravel(closest.x,closest.y);return}
 whaleRoomTravel(dest.x,dest.y);
}
function whaleRoomMinimap(x,y,r){
 medallion(x,y,r,'#153d43','#e6c78c');
 c.save();c.beginPath();c.arc(x,y,r-4,0,Math.PI*2);c.clip();
 const b=whaleRoom.walk_bounds,k=(2*r-14)/820,cx=(b.left+b.right)/2,cy=(b.top+b.bottom)/2;
 c.translate(x,y);c.fillStyle='#a57c59';c.fillRect(-r,-r,2*r,2*r);
 c.fillStyle='#e3c99a';c.fillRect((b.left-cx)*k,(b.top-cy)*k,(b.right-b.left)*k,(b.bottom-b.top)*k);
 for(const ob of whaleRoom.obstacles){c.fillStyle='#735d4d';c.fillRect((ob.x-cx)*k,(ob.y-cy)*k,ob.w*k,ob.h*k)}
 c.fillStyle='#f1d494';c.fillRect((whaleRoomItems.exit.x-cx)*k-5,(whaleRoomItems.exit.y-cy)*k-1,10,4);
 c.beginPath();c.arc((whale.roomX-cx)*k,(whale.roomY-cy)*k,5.5,0,Math.PI*2);c.fillStyle='#f9e3a5';c.fill();
 c.strokeStyle='#1b4445';c.lineWidth=2;c.stroke();c.restore();
 hit('whaleHomeMap','室内位置',x-r,y-r,r*2,r*2,()=>whaleDialogue('米特家 · 客厅','木门位于客厅南侧。其他可调查物品都能沿木地板抵达。'),true);
}
function whaleRoomHUD(){
 const small=VW<780||VH<500,narrow=VW<500,short=VH<470;
 const x=small?10:22,y=small?10:20,a=small?20:29,statusH=small?51:65,statusW=small?narrow?194:205:225;
 panel(x+8,y,statusW-8,statusH,13,'#15363deb','#e0bc83');whaleVisualBadge(x+a,y+statusH/2,a);
 label('小杰',x+a*2+8,y+statusH*.29,small?14:19,cream,'left',800,serif);
 label('鲸鱼岛',x+statusW-12,y+statusH*.27,small?10:13,sand,'right',650);
 label('米特家 · 客厅',x+a*2+8,y+statusH*.70,small?10:12,muted,'left',500);
 hit('whaleHomeProfile','家中回忆 I',x,y,statusW,statusH,()=>{A.menu='whaleJournal'});
 const questY=y+statusH+(small?7:12),qw=small?narrow?202:224:258,qh=small?64:83;
 panel(x,questY,qw,qh,12,'#153d42ed','#d4b47a');
 label('出发前 · 收拾行囊',x+11,questY+20,small?12:16,sand,'left',800);
 label(whale.homeNotes.length+'/'+whaleRoom.optional_notes.length,x+qw-12,questY+20,small?10:12,muted,'right');
 c.save();c.beginPath();c.rect(x+11,questY+31,qw-22,small?25:35);c.clip();
 multiline('看看背包、餐桌和旧相框。',x+12,questY+43,qw-25,small?10:12,small?14:17);c.restore();
 const dotY=questY+qh-8;
 for(let i=0;i<3;i++)box(x+12+i*23,dotY-2,17,3,i<whale.homeNotes.length?'#f9c66e':'#52767a',2);
 hit('whaleHomeJournal','出发准备记录 I',x,questY,qw,qh,()=>{A.menu='whaleJournal'});
 const r=short?34:narrow?42:small?44:59,mapX=VW-r-(small?12:22),mapY=r+(small?15:23);
 whaleRoomMinimap(mapX,mapY,r);
 const ir=short?16:small?18:21,iy=mapY+r+(short?21:small?24:32);
 miniButton('whaleHomeJournalButton',mapX-ir-6,iy,ir,()=>{A.menu='whaleJournal'},'出发手记 I','book');
 miniButton('whaleHomePause',mapX+ir+6,iy,ir,()=>{A.menu='whalePause'},'暂停 H','pause');
 miniButton('whaleHomeAtlas',mapX,iy+(short?39:small?44:52),16,()=>{A.menu='canonWorld';A.canonPage=0},'原作航图 Y','◇');
 if(!small){
  panel(VW/2-145,15,290,40,13,'#153b43d5','#bfa979');label('鲸鱼岛 · 米特家',VW/2,35,18,cream,'center',800,serif)
 }
 const focus=whaleRoom.interactables.filter(o=>whaleRoomNear(o)).sort((a,b)=>Math.hypot(whale.roomX-a.x,whale.roomY-a.y)-Math.hypot(whale.roomX-b.x,whale.roomY-b.y))[0];
 if(focus){
  const bw=narrow?152:180,bh=small?39:43,bx=VW/2-bw/2,by=VH-(short?55:small?103:88);
  panel(bx,by,bw,bh,16,'#173f45','#ffd282');
  box(bx+7,by+6,30,bh-12,'#f1c16b',9);label('E',bx+22,by+bh/2,16,pine);
  label(focus.name,bx+bw*.61,by+bh/2,small?12:14,cream);
  hit('whaleHomeInteract','互动 E · '+focus.name,bx,by,bw,bh,()=>whaleRoomInteract(focus.id));
 }
 const ww=small?narrow?91:98:120,wx=VW-ww-(small?10:22),wy=VH-(short?59:small?100:111);
 panel(wx,wy,ww,small?34:39,12,'#163d43eb','#c6b18d');label('返回门口 T',wx+ww/2,wy+(small?17:19),small?10:13,cream);
 hit('whaleHomeTrack','返回门口 T',wx,wy,ww,small?34:39,()=>whaleRoomTravel(whaleRoomItems.exit.x,whaleRoomItems.exit.y));
 if(whaleToast>0){const tw=Math.min(VW-24,440),ty=short?120:small?160:194;
  panel((VW-tw)/2,ty,tw,37,12,'#153e44ed','#e0c48f');label(whaleMessage.length>32?whaleMessage.slice(0,31)+'…':whaleMessage,VW/2,ty+18,small?11:13,cream)}
 if(small||touchMode){
  const xx=A.joy?.x??65,yy=A.joy?.y??VH-79;
  ell(xx,yy,46,46,'#123c4466');ring(xx,yy,44,44,'#fff1c7b0',1.5);
  ell(xx+(A.joy?.dx||0)*23,yy+(A.joy?.dy||0)*23,20,20,'#f4e1b5cf');
 }else{
  panel(x,VH-59,425,38,11,'#113842d8','#dac08988');
  label('WASD 移动 · 点击走动 · E 查看 · T 返回门口 · I 手记',x+212,VH-39,12,cream);
 }
}
