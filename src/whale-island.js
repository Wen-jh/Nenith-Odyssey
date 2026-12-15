// Whale Island episode-one playable slice. Coordinates are local design units, NOT canonical global coordinates.
// Canon: Gon lives here, catches the Master of the Swamp, wins Mito's permission and sails for the Hunter Exam.
// Game infill: local paths, the fisherman, outlook and shore NPC are explicitly non-canon gameplay additions.
const WHALE_DATA=/*WHALE_DATA*/null;
const WHALE_SAVE='gmzh.whale-island.v1';
const whaleObjects=Object.fromEntries(WHALE_DATA.interactables.map(item=>[item.id,item]));
let whaleActive=false,whaleCanvas=null,whaleGrid=null,whaleCamera={scale:1,left:0,top:0};
const whaleNewGame=()=>({version:1,scene:'whale_island_departure_slice',x:348,y:584,faceX:0,faceY:1,stage:0,fishCaught:false,permission:false,windSeen:false,embarked:false,found:['home'],casts:0,elapsed:0,interior:null,roomX:500,roomY:546,homeNotes:[]});
let whale=whaleNewGame(),whalePath=[],whaleFishing=null,whaleMessage='',whaleToast=0;
function whaleRestore(raw){
 const v=whaleNewGame();
 try{
  const d=JSON.parse(raw);
  if(d?.version!==1||d.scene!==v.scene)return v;
  for(const k of ['x','y','elapsed'])if(Number.isFinite(d[k]))v[k]=d[k];
  if(!whaleWalkable(v.x,v.y)){v.x=348;v.y=584}
  v.stage=Number.isInteger(d.stage)?clamp(d.stage,0,4):0;
  v.fishCaught=!!d.fishCaught;v.permission=!!d.permission;v.windSeen=!!d.windSeen;v.embarked=!!d.embarked;
  v.casts=Number.isInteger(d.casts)?clamp(d.casts,0,999):0;
  for(const k of ['faceX','faceY'])if(Number.isFinite(d[k]))v[k]=clamp(d[k],-1,1);
  v.found=Array.isArray(d.found)?WHALE_DATA.landmarks.filter(p=>d.found.includes(p.id)).map(p=>p.id):['home'];
  // Additive V1.26 fields: previous V1 saves continue to restore without migration.
  v.homeNotes=Array.isArray(d.homeNotes)?WHALE_DATA.interiors.mito_home.optional_notes.filter(k=>d.homeNotes.includes(k)):[];
  if(d.interior==='mito_home'){
   const x=Number.isFinite(d.roomX)?d.roomX:v.roomX,y=Number.isFinite(d.roomY)?d.roomY:v.roomY;
   const room=WHALE_DATA.interiors.mito_home, b=room.walk_bounds, margin=10;
   // This runs before whale-interior.js initializes its consts; validate from data directly.
   const walk=Number.isFinite(x)&&Number.isFinite(y)&&x>=b.left+margin&&x<=b.right-margin&&y>=b.top+margin&&y<=b.bottom-margin&&
    room.obstacles.every(o=>!(x>=o.x-margin&&x<=o.x+o.w+margin&&y>=o.y-margin&&y<=o.y+o.h+margin));
   if(walk){v.interior='mito_home';v.roomX=x;v.roomY=y}
  }
  if(!v.found.includes('home'))v.found.unshift('home');
  // Restore only coherent progression: a corrupt or partial save must not skip the story gate.
  if(v.stage>=2&&!v.fishCaught)v.stage=1;
  if(v.stage>=3&&!v.permission)v.stage=2;
  if(v.stage===4&&!v.embarked)v.stage=3;
 }catch{}
 return v;
}
try{whale=whaleRestore(localStorage.getItem(WHALE_SAVE))}catch{}
function whaleSave(){
 try{localStorage.setItem(WHALE_SAVE,JSON.stringify(whale));return true}catch{return false}
}
function whaleEnter(){
 if(typeof A!=='undefined'&&(A.drill||A.spar))return false;
 whaleActive=true;whalePath.length=0;whaleRoomPath.length=0;whaleFishing=null;A.menu='';A.dialog=null;A.keys.clear();A.joy=null;
 A.route=[];A.target=null;whaleToast=0;return true;
}
function whaleExit(){
 whaleSave();whaleActive=false;A.menu='';A.keys.clear();A.joy=null;whalePath.length=0;whaleRoomPath.length=0;
 tell('已切换到潮见岛：非原作技术测试区',3.8);return true;
}
const whaleQuest=()=>WHALE_DATA.quest[Math.min(whale.stage,4)];
const whaleDst=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function whaleInsidePoly(x,y,points=WHALE_DATA.coastline){
 let inside=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const a=points[i],b=points[j];
  if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]))inside=!inside;
 }
 return inside;
}
function whaleWalkable(x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<22||x>1010||y<65||y>747)return false;
 const dock=WHALE_DATA.piers.some(p=>x>=p.x-12&&x<=p.x+p.w-5&&y>=p.y+7&&y<=p.y+p.h-9);
 if(!dock&&!whaleInsidePoly(x,y))return false;
 const pond=WHALE_DATA.swamp;
 if(((x-pond.x)/(pond.rx+7))**2+((y-pond.y)/(pond.ry+5))**2<1)return false;
 for(const b of WHALE_DATA.buildings){
  // Collision footprints stop actors entering roofs/walls; door approaches remain traversable.
  if(x>b.x-b.w*.5-8&&x<b.x+b.w*.5+8&&y>b.y-b.h*.48-16&&y<b.y+20)return false;
 }
 return true;
}
function whaleBuildGrid(){
 if(whaleGrid)return whaleGrid;
 const step=16,cols=64,rows=48,pass=new Uint8Array(cols*rows);
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)pass[y*cols+x]=+whaleWalkable((x+.5)*step,(y+.5)*step);
 return whaleGrid={step,cols,rows,pass};
}
function whaleCell(x,y){const g=whaleBuildGrid();return clamp(Math.floor(y/g.step),0,g.rows-1)*g.cols+clamp(Math.floor(x/g.step),0,g.cols-1)}
function whaleNearestCell(x,y){
 const g=whaleBuildGrid(),raw=whaleCell(x,y);if(g.pass[raw])return raw;
 const cx=raw%g.cols,cy=Math.floor(raw/g.cols);
 for(let radius=1;radius<=16;radius++){
  let winner=-1,best=Infinity;
  for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){
   if(Math.max(Math.abs(i),Math.abs(j))!==radius)continue;
   const xx=cx+i,yy=cy+j;if(xx<0||yy<0||xx>=g.cols||yy>=g.rows)continue;
   const k=yy*g.cols+xx;if(!g.pass[k])continue;
   const d=(xx+.5-x/g.step)**2+(yy+.5-y/g.step)**2;
   if(d<best){winner=k;best=d}
  }
  if(winner>=0)return winner;
 }
 return -1;
}
function whaleRoute(start,end){
 const g=whaleBuildGrid(),source=whaleNearestCell(start.x,start.y),dest=whaleNearestCell(end.x,end.y);
 if(source<0||dest<0)return [];
 if(source===dest)return whaleWalkable(end.x,end.y)?[{x:end.x,y:end.y}]:[];
 const N=g.cols*g.rows,dist=new Float64Array(N),parent=new Int32Array(N),visited=new Uint8Array(N);
 dist.fill(Infinity);parent.fill(-1);dist[source]=0;
 // Binary heap: A* on 3072 or fewer fixed cells, no extra runtime dependencies.
 const heap=[];
 function push(node,cost){let p=heap.length;heap.push([node,cost]);while(p>0){const q=(p-1)>>1;if(heap[q][1]<=cost)break;heap[p]=heap[q];p=q}heap[p]=[node,cost]}
 function pop(){const item=heap[0],tail=heap.pop();if(heap.length){let p=0;while(true){let q=p*2+1;if(q>=heap.length)break;if(q+1<heap.length&&heap[q+1][1]<heap[q][1])q++;if(tail[1]<=heap[q][1])break;heap[p]=heap[q];p=q}heap[p]=tail}return item}
 const tx=dest%g.cols,ty=Math.floor(dest/g.cols);
 push(source,Math.hypot(source%g.cols-tx,Math.floor(source/g.cols)-ty));
 const directions=[[-1,0,1],[1,0,1],[0,-1,1],[0,1,1],[-1,-1,Math.SQRT2],[1,-1,Math.SQRT2],[-1,1,Math.SQRT2],[1,1,Math.SQRT2]];
 while(heap.length){
  const [node]=pop();if(visited[node])continue;visited[node]=1;if(node===dest)break;
  const x=node%g.cols,y=Math.floor(node/g.cols);
  for(const [dx,dy,weight] of directions){
   const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=g.cols||ny>=g.rows)continue;
   const next=ny*g.cols+nx;if(!g.pass[next]||visited[next])continue;
   if(dx&&dy&&(!g.pass[y*g.cols+nx]||!g.pass[ny*g.cols+x]))continue;
   const nd=dist[node]+weight;
   if(nd>=dist[next])continue;
   dist[next]=nd;parent[next]=node;
   push(next,nd+Math.hypot(nx-tx,ny-ty));
  }
 }
 if(parent[dest]===-1)return [];
 let n=dest,route=[],guard=0;
 while(n!==source&&guard++<N){route.push({x:(n%g.cols+.5)*g.step,y:(Math.floor(n/g.cols)+.5)*g.step});n=parent[n];if(n<0)return []}
 route.reverse();if(whaleWalkable(end.x,end.y))route.push({x:end.x,y:end.y});
 return route;
}
function whaleTravel(x,y){
 const path=whaleRoute(whale,{x,y});if(!path.length){whaleSay('那边无法通行，请沿小路走。');return false}
 whalePath=path;return true;
}
function whaleSay(msg,t=3.6){whaleMessage=msg;whaleToast=t;}
function whaleNear(point,reach=point.reach){return whaleDst(whale,point)<=reach}
function whaleObjective(){return whaleObjects[whaleQuest().target]}
function whaleInteract(id){
 const obj=whaleObjects[id];if(!obj)return false;
 if(!whaleNear(obj)){whaleSay('先靠近「'+obj.name+'」再调查。');return false}
 if(id==='home_door')return whaleRoomEnter();
 if(id==='mito'){
  if(whale.stage===0){whale.stage=1;whaleSave();whaleDialogue('米特','想去参加猎人考试，就先向我证明你有独自面对大自然的本领。去沼泽试试吧。');}
  else if(whale.stage===1)whaleDialogue('米特','先去沼泽看看。约定不是说说而已。');
  else if(whale.stage===2){whale.permission=true;whale.stage=3;whaleSave();whaleDialogue('米特','你真的办到了。我会担心，但不会阻止你去追寻自己的道路。去码头吧，别忘了回来。');}
  else whaleDialogue('米特',whale.stage===4?'大海很宽广。记得无论走多远，这里始终是你的家。':'已经做好出发的准备了吗？离岛的船就在港口。');
  return true;
 }
 if(id==='master_pond'){
  if(whale.stage===0){whaleSay('先找米特，问清她给你的约定。');return false}
  if(whale.fishCaught){whaleSay('你已经钓到过沼泽之主。把消息带回米特家。');return true}
  if(!whaleFishing){whaleFishing={time:0,biteAt:1.55+Math.min(.65,(whale.casts%3)*.25),open:.95};whale.casts++;whaleSay('鱼漂入水……静心等待，看到水花时再按 F 或「收线」。',3);}
  else if(whaleFishing.time>=whaleFishing.biteAt&&whaleFishing.time<=whaleFishing.biteAt+whaleFishing.open){
   whaleFishing=null;whale.fishCaught=true;whale.stage=2;whaleSave();sound('card');whaleDialogue('沼泽之主','水面猛地翻涌！你稳住鱼线，终于将这条传说中的大鱼拉出了水面。现在回家向米特报告。');
  }else{
   whaleFishing=null;whaleSay('太早收线了，鱼逃回水里。重新试一次！');
  }
  return true;
 }
 if(id==='wind_ridge'){
  if(!whale.windSeen){whale.windSeen=true;whaleSave();sound('find')}
  whaleDialogue('观风岭','海风沿着山脊吹过，远处云层正在移动。这里的风向观察属于游戏补全；航海天气判断将在后续篇章展开。');return true;
 }
 if(id==='villager'){
  whaleDialogue('岛上居民','沿着浅色泥路往北，就是林间沼泽。海风一变，码头上的帆也会跟着转向。');return true;
 }
 if(id==='dock_worker'){
  whaleDialogue('码头水手',whale.permission?'去参加猎人考试吗？登船的木栈桥就在前面。':'船会按时出航。不过想离岛，先把家里的事安顿好。');return true;
 }
 if(id==='ship'){
  if(whale.stage<3){whaleSay('还没有得到米特的许可。先完成你们的约定。');return false}
  A.menu='whaleDepart';sound('menu');return true;
 }
 return false;
}
function whaleDialogue(title,body){A.menu='whaleTalk';A.dialog={title,body};whalePath.length=0;sound('menu')}
function whaleInteractClosest(){
 if(whaleInHome())return whaleRoomInteractClosest();
 const objs=WHALE_DATA.interactables.filter(o=>whaleDst(whale,o)<o.reach+8);
 objs.sort((a,b)=>whaleDst(whale,a)-whaleDst(whale,b));
 if(objs.length)return whaleInteract(objs[0].id);
 whaleSay('这附近没有可以调查的人或物。');return false;
}
function whaleBoard(){
 if(whaleInHome()||whale.stage<3||!whaleNear(whaleObjects.ship)){whaleSay('请先完成出发准备，走到船边。');A.menu='';return false}
 whale.stage=4;whale.embarked=true;whaleSave();A.menu='whaleComplete';sound('card');return true;
}
function whaleTick(dt){
 if(A.menu)return;
 if(whaleInHome()){whaleRoomTick(dt);return}
 whale.elapsed+=dt;whaleToast=Math.max(0,whaleToast-dt);
 if(whaleFishing&&whaleFishing.time>whaleFishing.biteAt+whaleFishing.open){whaleFishing=null;whaleSay('鱼漂平静了，错过了收线时机。可以再抛一次。')}
 if(whaleFishing)whaleFishing.time+=dt;
 const key=A.keys;
 let dx=(key.has('d')||key.has('arrowright')?1:0)-(key.has('a')||key.has('arrowleft')?1:0);
 let dy=(key.has('s')||key.has('arrowdown')?1:0)-(key.has('w')||key.has('arrowup')?1:0);
 if(A.joy&&Math.hypot(A.joy.dx,A.joy.dy)>.15){dx+=A.joy.dx;dy+=A.joy.dy}
 if(dx||dy)whalePath.length=0;
 else if(whalePath.length){
  const next=whalePath[0],dist=whaleDst(whale,next);
  if(dist<6){whalePath.shift();if(!whalePath.length){dx=0;dy=0}else{dx=whalePath[0].x-whale.x;dy=whalePath[0].y-whale.y}}
  else{dx=next.x-whale.x;dy=next.y-whale.y}
 }
 const length=Math.hypot(dx,dy),speed=key.has('shift')?176:127;
 if(length>.001){
  dx/=length;dy/=length;whale.faceX=dx;whale.faceY=dy;
  const amount=Math.min(speed*dt,whalePath.length?Math.hypot(whalePath[0].x-whale.x,whalePath[0].y-whale.y):speed*dt);
  const x=whale.x+dx*amount,y=whale.y+dy*amount;
  if(whaleWalkable(x,y)){whale.x=x;whale.y=y}
  else if(whaleWalkable(x,whale.y))whale.x=x;
  else if(whaleWalkable(whale.x,y))whale.y=y;
  else whalePath.length=0;
 }
 for(const point of WHALE_DATA.landmarks){
  if(whaleDst(whale,point)<70&&!whale.found.includes(point.id)){
   whale.found.push(point.id);whaleSave();whaleSay('发现地点：'+point.name);sound('find');
  }
 }
 if((whale.elapsed%4)<dt)whaleSave();
}
function whaleKey(k){
 if(A.menu){
  if(k==='escape'||k==='enter'||k===' '){if(A.menu==='whaleDepart'&&k==='enter')whaleBoard();else A.menu='';A.dialog=null;return true}
  if(A.menu==='whaleMap'&&k==='t'){A.menu='';const q=whaleObjective();whaleTravel(q.x,q.y);return true}
  if(A.menu==='whaleDepart'&&k==='b'){whaleBoard();return true}
  if(A.menu==='whalePause'&&k==='l'){whaleExit();return true}
  if(k==='y'){A.menu='canonWorld';return true}
  return true;
 }
 if(whaleInHome())return whaleRoomKey(k);
 if(k==='escape'||k==='h'){A.menu='whalePause';return true}
 if(k==='m'){A.menu='whaleMap';return true}
 if(k==='i'){A.menu='whaleJournal';return true}
 if(k==='y'){A.menu='canonWorld';A.canonPage=0;return true}
 if(k==='t'){const q=whaleObjective();whaleTravel(q.x,q.y);return true}
 if(k==='f'&&whaleFishing){whaleInteract('master_pond');return true}
 if(k==='e'||k==='r'||k==='f'){whaleInteractClosest();return true}
 if(k==='g'||k==='z'||k==='j'||k==='k'||k==='l'){whaleSay('这段旅程尚未学习念能力，先从观察和探索开始。');return true}
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift',' '].includes(k)){A.keys.add(k);return true}
 return false;
}
function whalePointer(x,y,id,type){
 if(whaleInHome())return whaleRoomPointer(x,y,id,type);
 if(A.menu)return;
 if((type==='touch'||compact)&&x<VW*.40&&y>VH*.60){
  const fixed=Math.hypot(x-65,y-(VH-79))<57;
  A.joy={id,x:fixed?65:x,y:fixed?VH-79:y,dx:0,dy:0};whalePath.length=0;pointMove(x,y,id);return;
 }
 const dest={x:(x-whaleCamera.left)/whaleCamera.scale,y:(y-whaleCamera.top)/whaleCamera.scale};
 let closest=null;
 for(const obj of WHALE_DATA.interactables){if(whaleDst(dest,obj)<32&&(!closest||whaleDst(dest,obj)<whaleDst(dest,closest)))closest=obj}
 if(closest){if(whaleNear(closest))whaleInteract(closest.id);else whaleTravel(closest.x,closest.y);return}
 whaleTravel(dest.x,dest.y);
}
function whaleSceneCanvas(){
 if(whaleCanvas)return whaleCanvas;
 const cv=surface(1024,760),g=cv.getContext('2d'),d=WHALE_DATA,coast=d.coastline;
 const R=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
 const E=(x,y,rx,ry,col)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=col;g.fill()};
 const P=(points,col,edge=null,width=1)=>{g.beginPath();points.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=col;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke()}};
 const C=(points,col,width)=>{g.beginPath();g.moveTo(...points[0]);for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];g.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)}g.lineTo(...points.at(-1));g.strokeStyle=col;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.stroke()};
 let ocean=g.createLinearGradient(0,0,1024,760);ocean.addColorStop(0,'#5fc2b9');ocean.addColorStop(.52,'#2e9faa');ocean.addColorStop(1,'#217986');R(0,0,1024,760,ocean);
 let rng=seed(35081);
 for(let j=0;j<250;j++){const x=rng()*1024,y=rng()*760;if(!whaleInsidePoly(x,y))E(x,y,6+rng()*27,.6+rng()*2,'#d2f9d945')}
 g.save();g.shadowColor='#15506477';g.shadowBlur=25;g.shadowOffsetY=10;P(coast,'#dfc68f');g.restore();
 // Sandy littoral; grassy inner shape is pulled toward the center for an uninterrupted beach band.
 P(coast,'#ead19c','#fff2c1',7);
 const inner=coast.map(([x,y])=>[512+(x-512)*.951,412+(y-412)*.93]);
 P(inner,'#a6c887','#89ad74',3);
 const mid=coast.map(([x,y])=>[512+(x-512)*.79,400+(y-400)*.71]);P(mid,'#b7d494');
 // Subtle topography, hill bands and meadow color patches.
 E(352,267,259,131,'#91bb83');E(525,204,274,96,'#8fba80');E(310,570,248,115,'#c3d99d');E(743,515,234,110,'#b2cf90');
 for(let i=0;i<1700;i++){const x=rng()*1024,y=rng()*760;if(!whaleInsidePoly(x,y))continue;
  E(x,y,.35+rng()*1.4,.45+rng()*1.1,rng()<.65?'#699b70a8':'#f7e7ab9c')}
 // Winding tracks are generated from editable source data; the same coordinates drive objective routes.
 for(const path of d.paths){C(path,'#819d72',79);C(path,'#f2deb0',67);C(path,'#ead29f',52)}
 // Worn cobblestones, exposed dirt and pale petals enrich the flat path fill.
 for(const path of d.paths){
  for(let j=1;j<path.length;j++){
   let [ax,ay]=path[j-1],[bx,by]=path[j],length=Math.hypot(bx-ax,by-ay);
   for(let t=0;t<length;t+=11){
    const f=t/length,px=ax+(bx-ax)*f,py=ay+(by-ay)*f;
    const offset=(rng()-.5)*29,angle=Math.atan2(by-ay,bx-ax);
    const xx=px+Math.cos(angle+Math.PI/2)*offset,yy=py+Math.sin(angle+Math.PI/2)*offset;
    E(xx,yy,2.2+rng()*2.5,.8+rng()*1.8,rng()>.5?'#cdb6897f':'#fff1cb7d');
   }
  }
 }
 // Forest clearing texture; non-collidable foliage to preserve the walk grid.
 for(let i=0;i<240;i++){const x=160+rng()*645,y=177+rng()*490;
  if(!whaleInsidePoly(x,y)||Math.abs(x-672)<130&&Math.abs(y-306)<104)continue;
  if(d.paths.some(path=>path.some(([u,v])=>Math.hypot(x-u,y-v)<38)))continue;
  const radius=2+rng()*5;E(x,y,radius,radius*.55,rng()<.45?'#609f69':'#e5e69b')}
 // Swamp water basin: layered shore -> shallow edge -> central pool.
 const pond=d.swamp;E(pond.x,pond.y,pond.rx+20,pond.ry+19,'#779b75');E(pond.x,pond.y,pond.rx+13,pond.ry+11,'#f0db9f');
 E(pond.x,pond.y,pond.rx,pond.ry,'#4a9d97');E(pond.x-5,pond.y-6,pond.rx*.83,pond.ry*.72,'#388888');
 for(let j=0;j<38;j++){const a=rng()*Math.PI*2,r=.78+rng()*.29,x=pond.x+Math.cos(a)*pond.rx*r,y=pond.y+Math.sin(a)*pond.ry*r;
  E(x,y,3+rng()*7,1.2,'#b7ead3aa');}
 for(let j=0;j<32;j++){const a=rng()*Math.PI*2,x=pond.x+Math.cos(a)*(pond.rx+13),y=pond.y+Math.sin(a)*(pond.ry+9);
  g.strokeStyle='#4d916c';g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.sin(a)*7,y-11-rng()*7);g.stroke();}
 // North ridge scenic terraces and lookout post.
 E(517,181,125,56,'#7fac7b');E(513,172,104,47,'#b4cc8e');
 for(let a=0;a<8;a++){E(446+a*18,175+Math.sin(a*2)*7,13,5,'#81ae7a')}
 // Timber pier with real usable footprint across the southern shoreline.
 const pier=d.piers[0];g.save();g.shadowColor='#0b464a66';g.shadowBlur=16;g.shadowOffsetY=8;
 R(pier.x,pier.y,pier.w,pier.h,'#715743');g.restore();
 for(let j=0;j<17;j++)R(pier.x+j*10,pier.y+3,7,pier.h-6,j%2?'#c79f6d':'#d5af79');
 for(let j=0;j<4;j++){R(pier.x+j*46,pier.y-8,9,13,'#79553c');R(pier.x+j*46,pier.y+pier.h-3,9,13,'#79553c')}
 // A waiting boat (side-on with distinct hull and sail, not a fake second region).
 E(929,648,85,16,'#226e78bb');P([[851,605],[1004,605],[983,647],[879,649]],'#7e4c3e','#4f3c3c',3);
 P([[854,608],[1000,608],[983,637],[878,638]],'#9b684e');R(921,537,7,71,'#6f4938');
 P([[926,544],[926,597],[981,603]],'#f9e8c2','#bcad8a',2);P([[919,553],[868,600],[918,599]],'#ead8b0','#c4a67a',2);
 R(885,605,62,12,'#765240');R(898,588,31,23,'#b98a5a');R(904,589,16,13,'#e7c5a0');
 // Building art shares standardized feet/door heights with characters.
 const house=(b)=>{
  const x=b.x,y=b.y,w=b.w,h=b.h;
  E(x+5,y+21,w*.63,18,'#38595147');
  P([[x-w*.5,y-h*.15],[x+w*.5,y-h*.15],[x+w*.5,y+18],[x-w*.5,y+18]],'#f7dfad','#936e55',2);
  for(let u=-1;u<=1;u+=2){R(x+u*w*.32-12,y-h*.06,24,25,'#765b54');R(x+u*w*.32-8,y-h*.06+4,16,17,'#b4dee0');R(x+u*w*.32-1,y-h*.06+2,2,21,'#fff0cc')}
  R(b.door_x-19,b.door_y-91,38,91,'#725440');R(b.door_x-15,b.door_y-85,30,78,'#9b694a');E(b.door_x+9,b.door_y-43,3,3,'#f4d68a');
  P([[x-w*.55,y-h*.17],[x-w*.33,y-h*.91],[x+w*.31,y-h*.92],[x+w*.55,y-h*.17]],b.style==='cottage'?'#c66a48':b.style==='hut'?'#866f53':'#ad744b','#745443',3);
  P([[x-w*.52,y-h*.26],[x-w*.33,y-h*.87],[x-.01*w,y-h*.9],[x-.15*w,y-h*.21]],'#e7a16a');
  for(let j=0;j<5;j++){const r=.19+j*.13;g.strokeStyle='#f2c18e77';g.lineWidth=2;g.beginPath();g.moveTo(x-w*.43+r*w*.17,y-h*(.24+r*.49));g.lineTo(x+w*.36-r*w*.03,y-h*(.24+r*.49));g.stroke()}
  // Roof shingles follow the single camera geometry; no mismatched perspective.
  g.save();g.beginPath();g.moveTo(x-w*.55,y-h*.17);g.lineTo(x-w*.33,y-h*.91);
  g.lineTo(x+w*.31,y-h*.92);g.lineTo(x+w*.55,y-h*.17);g.closePath();g.clip();
  for(let row=0;row<8;row++){
   const yy=y-h*.81+row*h*.088;
   g.strokeStyle=row%2?'#6c483647':'#f7cf9e90';g.lineWidth=1.5;
   g.beginPath();g.moveTo(x-w*.6,yy);g.lineTo(x+w*.6,yy);g.stroke();
   for(let k=-8;k<9;k++){
    let xx=x+(k+(row%2)*.5)*w*.10;
    g.strokeStyle='#86573d66';g.beginPath();g.moveTo(xx,yy);g.lineTo(xx+3,yy+7);g.stroke();
   }
  }
  g.restore();
  // Attic porthole and highlighted eaves distinguish each village house.
  E(x,y-h*.53,10,10,'#fff0d6');E(x,y-h*.53,7.2,7.2,'#4b8990');
  g.strokeStyle='#f8ddaa';g.lineWidth=2;g.beginPath();g.moveTo(x-5,y-h*.53);g.lineTo(x+5,y-h*.53);g.moveTo(x,y-h*.53-5);g.lineTo(x,y-h*.53+5);g.stroke();
  g.strokeStyle='#6b483d';g.lineWidth=3;g.beginPath();g.moveTo(x-w*.55,y-h*.17);g.lineTo(x+w*.55,y-h*.17);g.stroke();
  // Porch step, window shutters, planter boxes and warm flower accents.
  R(b.door_x-24,b.door_y-2,48,5,'#a7835e');R(b.door_x-21,b.door_y+3,42,4,'#ccae7d');
  if(b.id==='mito_home'){
   // Door mat visually communicates the indoor transition, without placing a fake building marker.
   R(b.door_x-26,b.door_y+8,52,14,'#a78461');
   for(let u=0;u<5;u++)R(b.door_x-22+u*10,b.door_y+10,3,10,'#d9bd8b');
  }
  for(let u=-1;u<=1;u+=2){
   const wx=x+u*w*.32;
   R(wx-16,y-h*.07-1,4,28,'#65947a');R(wx+12,y-h*.07-1,4,28,'#65947a');
   R(wx-16,y-h*.07+24,32,6,'#8d644c');
   for(let f=0;f<4;f++){E(wx-12+f*8,y-h*.07+22,4,4,f%2?'#f5c76f':'#e87961');E(wx-10+f*8,y-h*.07+18,2.7,2.7,'#b7d67f')}
  }
  R(x-w*.48,y+14,w*.96,7,'#7d5946');
  R(x-w*.48,y+14,w*.96,2,'#f4d9a1');
 };
 for(const b of d.buildings)house(b);
 // In-world placards and a neat vegetable garden near Mito's house.
 for(let j=0;j<3;j++)for(let k=0;k<7;k++){E(170+k*13,561+j*13,6,2,'#715847');E(170+k*13,558+j*13,6,4,(j+k)%3?'#5d9974':'#a6a56e')}
 for(let j=0;j<7;j++){E(217+j*14,600,6,7,'#5b9967');E(217+j*14,600,3,3,'#e7bd72')}
 R(516,191,6,39,'#6e5240');R(497,185,43,19,'#96724e');R(501,189,35,11,'#f0e1b7');
 // Mixed coastal woodland; deciduous canopies add the layered density
 // that was missing from the plain conifer triangles in the first slice.
 const trees=[[170,348,1.15],[211,289,1.22],[265,245,1.1],[329,205,1.25],[226,414,1.12],[137,510,1.08],[366,175,1.15],[755,245,1.25],[846,365,1.05],[842,457,1.0],[628,145,1.14],[688,471,1.14],[780,395,1.0],[337,365,.84],[414,226,.8]];
 for(const [index,[x,y,s]] of trees.entries()){
  E(x+4*s,y+4*s,26*s,9*s,'#375d4a46');R(x-5*s,y-35*s,10*s,36*s,'#846047');
  if(index%3===0){
   P([[x-31*s,y-28*s],[x,y-98*s],[x+31*s,y-28*s]],'#397f67','#326b5c',1.6);
   P([[x-28*s,y-46*s],[x,y-115*s],[x+28*s,y-46*s]],'#489978');
   P([[x-20*s,y-71*s],[x,y-125*s],[x+20*s,y-71*s]],'#79b890');
   g.strokeStyle='#cde9a5';g.lineWidth=1.8;g.beginPath();g.moveTo(x-8*s,y-79*s);g.lineTo(x-3*s,y-102*s);g.stroke();
  }else{
   // Six overlapping canopy lobes, a deep contour and dappled highlights.
   E(x,y-66*s,39*s,36*s,'#397d68','#2d6b61');
   E(x-21*s,y-66*s,22*s,24*s,'#4e9c6c');
   E(x+19*s,y-62*s,24*s,26*s,'#3f8c64');
   E(x-7*s,y-84*s,27*s,23*s,'#75b881');
   E(x+15*s,y-85*s,21*s,20*s,'#92c989');
   E(x-18*s,y-77*s,12*s,10*s,'#b3da96');
   for(let j=0;j<20;j++){
    const a=j*2.39996,rr=Math.sqrt((j+.5)/20)*32*s;
    const qx=x+Math.cos(a)*rr,qy=y-68*s+Math.sin(a)*rr*.8;
    E(qx,qy,2.7*s,1.7*s,j%3?'#d0e69b':'#c8df80');
   }
   for(let j=0;j<6;j++)E(x+(j-3)*8*s,y-49*s-Math.sin(j*1.7)*11*s,3*s,3*s,j%2?'#eeb16c':'#df9167');
  }
 }
 // Flowering hedges on the clearing edges, away from collision footprints.
 for(const [x,y,k] of [[155,475,1],[264,645,1],[379,628,.8],[589,483,1],[702,500,.85],[807,527,.85]]){
  E(x,y+3,23*k,7*k,'#46684d34');
  for(let j=0;j<8;j++){
   const xx=x+(j-3.5)*6*k,yy=y-7*k-Math.sin(j*1.4)*5*k;
   E(xx,yy,8*k,5*k,j%2?'#609c6d':'#78b982');
   E(xx-2*k,yy-3*k,2.4*k,2.4*k,j%2?'#ffcf72':'#f3937d');
  }
 }
 // A few hand-placed notices, barrels, and fishing supplies add signs of life.
 R(449,507,26,20,'#956e4a');R(452,510,20,12,'#c49b67');
 R(451,513,22,2,'#7a5644');R(451,518,22,2,'#7a5644');
 for(const [x,y] of [[770,573],[786,573],[806,581]]){
  E(x,y+7,9,4,'#264f5050');E(x,y,7,12,'#a8794d');R(x-7,y-3,14,3,'#dcba85');
 }
 // Worn stone markers at junctions.
 for(const [x,y] of [[471,523],[520,415],[762,578]]){E(x,y,11,4,'#60857b55');P([[x-6,y-2],[x-4,y-24],[x+4,y-24],[x+7,y-2]],'#c1b38d','#8c957f',1)}
 whaleCanvas=cv;return cv;
}
// Every field actor is anchored at their feet. Generic villagers reuse the
// same Blender-baked atlas as the protagonists rather than Canvas stick figures.
function whaleDrawMito(t){
 // Distinctive field portrait: layered clothing, readable hair and genuine leg/arm silhouettes.
 c.save();c.translate(0,Math.sin(t*1.8)*.65);
 const outline='#624d45';
 const draw=(points,fill,stroke=outline,lw=1.2)=>{
  c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();
  c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}
 };
 const oval=(x,y,rx,ry,fill,stroke=null)=>{
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=1.2;c.stroke()}
 };
 // Far leg and boot, then near leg with knee bend visible.
 draw([[-7,-21],[-1,-21],[0,-6],[-1,-1],[-8,-1],[-9,-9]],'#715f68');
 draw([[4,-21],[11,-20],[12,-5],[10,0],[3,0],[2,-9]],'#554c5b');
 oval(-5,0,5.8,3,'#594b4d');oval(8,0,5.8,3,'#56464a');
 // Back braid and blouse sleeves. Arms emerge from shoulders and taper at wrist.
 oval(12,-53,6,18,'#715047');
 draw([[-11,-57],[-17,-52],[-18,-31],[-12,-29],[-7,-44]],'#b95f5c');
 draw([[11,-56],[17,-52],[17,-34],[12,-31],[7,-47]],'#a74f54');
 oval(-14,-29,3,5,'#f0c69e');oval(14,-30,3,5,'#eac098');
 // Skirt and white apron, with narrow shaded fold panels.
 draw([[-12,-54],[11,-54],[15,-20],[-15,-20]],'#a44f53');
 draw([[-8,-50],[9,-50],[10,-22],[-11,-22]],'#e9d6b6','#987b6b',.95);
 draw([[-9,-47],[-5,-45],[-6,-23],[-10,-23]],'#fff1d3',null);
 draw([[4,-47],[8,-45],[9,-24],[5,-23]],'#cbbd9f',null);
 draw([[-12,-53],[13,-53],[10,-40],[-10,-40]],'#c46c68');
 oval(0,-52,4.8,3,'#f3ceaa');
 // Behind-face bangs, ears, and expressive head, all proportioned to Gon.
 oval(0,-70,17.5,18,'#714e43',outline);
 oval(-13,-66,3,5,'#e6bd95');oval(12,-66,3,5,'#e6bd95');
 oval(0,-66,12.8,15,'#f0caa4',outline);
 draw([[-14,-74],[-10,-83],[-2,-85],[7,-82],[12,-76],[5,-75],[-2,-79],[-6,-73]],'#775148',null);
 draw([[9,-81],[17,-79],[17,-67],[13,-59],[11,-69]],'#755047');
 oval(-4.8,-66,1.25,1.7,'#57413a');oval(4.2,-66,1.25,1.7,'#57413a');
 c.strokeStyle='#a05c57';c.lineWidth=1.1;c.beginPath();c.arc(0,-61,3.1,.1,Math.PI-.15);c.stroke();
 oval(-7,-60,2.4,1.2,'#e9a1a0a8');oval(6.8,-60,2.4,1.2,'#e9a1a0a8');
 // Warm reflected light ties the figure to the pastel scene.
 c.strokeStyle='#ffe8bc';c.lineWidth=1;c.beginPath();c.moveTo(-10,-47);c.lineTo(-11,-28);c.stroke();
 c.restore();
}
function whaleActor(x,y,kind,t){
 c.save();c.translate(x,y);
 c.fillStyle='#315b5850';c.beginPath();c.ellipse(0,2,17,6,0,0,Math.PI*2);c.fill();
 if(kind==='gon'){
  const move=A.keys.size||whalePath.length||(A.joy&&Math.hypot(A.joy.dx,A.joy.dy)>.15);
  if(!drawRigAtlasSprite('gon',{dx:whale.faceX,dy:whale.faceY,phase:t*8,move:move?1:0,run:A.keys.has('shift')},WHALE_DATA.reference_camera.character_atlas_draw_height)){
   c.fillStyle='#2d704c';c.fillRect(-13,-46,26,30);c.fillStyle='#edc89c';c.beginPath();c.arc(0,-56,14,0,Math.PI*2);c.fill();
   c.fillStyle='#253e3a';c.beginPath();c.moveTo(-14,-62);c.lineTo(0,-87);c.lineTo(14,-62);c.fill();
   c.fillStyle='#513f36';c.fillRect(-11,-15,8,15);c.fillRect(3,-15,8,15);
  }
 }else if(kind==='mito')whaleDrawMito(t);
 else {
  const atl=kind==='worker'?'courier':'resident';
  if(!drawRigAtlasSprite(atl,{dx:0,dy:1,phase:0,move:0,run:false},WHALE_DATA.reference_camera.character_atlas_draw_height))whaleDrawMito(t);
 }
 c.restore();
}
function whalePaint(){
 if(whaleInHome())return whaleRoomPaint();
 c.fillStyle='#287f8a';c.fillRect(0,0,VW,VH);
 // Fill tall screens instead of letterboxing the whole island into a small band.
 const scale=clamp(Math.max(VW/900,VH/700),.78,1.58),width=1024,height=760;
 let left=VW*.5-whale.x*scale,top=VH*.54-whale.y*scale;
 // Prevent cameras from drifting beyond shoreline, without making the edge jump.
 if(width*scale>VW)left=clamp(left,VW-width*scale-26,26);else left=(VW-width*scale)/2;
 if(height*scale>VH)top=clamp(top,VH-height*scale-26,26);else top=(VH-height*scale)/2;
 whaleCamera={scale,left,top};
 c.save();c.translate(left,top);c.scale(scale,scale);
 c.drawImage(whaleSceneCanvas(),0,0);
 const timer=whale.elapsed;
 // Shore ripples, drifting clouds, distant birds.
 for(let i=0;i<9;i++){
  const x=98+i*96+Math.sin(timer*.31+i)*13,y=88+(i%3)*25;
  if(whaleInsidePoly(x,y))continue;
  c.strokeStyle='#d8f1dfac';c.lineWidth=2;c.beginPath();c.arc(x,y,18+Math.sin(timer+i)*2,.1,2.1);c.stroke();
 }
 const npc=[['mito','mito'],['dock_worker','worker'],['villager','villager']];
 for(const [id,kind] of npc){const o=whaleObjects[id];whaleActor(o.x,o.y,kind,timer)}
 whaleActor(whale.x,whale.y,'gon',timer);
 const nearby=WHALE_DATA.interactables.filter(o=>whaleDst(whale,o)<82);
 for(const o of nearby){
  const y=o.y-(o.id==='ship'?86:97);c.fillStyle='#183c45e6';c.strokeStyle='#e1d6aa';c.lineWidth=1;
  const tw=Math.min(170,Math.max(64,o.name.length*12+19));
  c.beginPath();c.roundRect(o.x-tw/2,y-13,tw,21,9);c.fill();c.stroke();
  c.fillStyle='#fff2cb';c.font='12px "Noto Sans CJK SC",sans-serif';c.textAlign='center';c.fillText(o.name,o.x,y+1);
 }
 if(whaleFishing){
  const f=whaleFishing,pond=WHALE_DATA.swamp;
  c.strokeStyle='#f9e2b0';c.lineWidth=1.7;c.beginPath();c.arc(pond.x-11,pond.y-10,18+Math.sin(timer*8)*4,0,Math.PI*2);c.stroke();
  if(f.time>=f.biteAt){c.fillStyle='#fff0b8';c.font='bold 28px sans-serif';c.fillText('!',pond.x-11,pond.y-35)}
 }
 c.restore();
}
// A shared design language with the original harbor HUD: portrait, task card,
// circular minimap, icon medallions, mobile thumb-safe actions and no false Nen bars.
function whaleMinimap(x,y,r){
 medallion(x,y,r,'#143d43','#f2d88c');
 c.save();c.beginPath();c.arc(x,y,r-4,0,Math.PI*2);c.clip();
 const k=(r*2)/250;
 c.translate(x,y);
 c.drawImage(whaleSceneCanvas(),-whale.x*k,-whale.y*k,1024*k,760*k);
 const objective=whaleObjective();
 if(whalePath.length){
  c.strokeStyle='#fff5b0';c.lineWidth=2.4;c.lineCap='round';c.beginPath();c.moveTo(0,0);
  for(const pt of whalePath)c.lineTo((pt.x-whale.x)*k,(pt.y-whale.y)*k);
  c.stroke();
 }
 if(objective){
  const ox=(objective.x-whale.x)*k,oy=(objective.y-whale.y)*k;
  if(Math.hypot(ox,oy)<r-10){
   c.beginPath();c.arc(ox,oy,6,0,Math.PI*2);c.fillStyle='#ffd47b';c.fill();
   c.strokeStyle='#1d4548';c.lineWidth=2;c.stroke();
  }else{
   const a=Math.atan2(oy,ox),rr=r-13;
   c.save();c.translate(Math.cos(a)*rr,Math.sin(a)*rr);c.rotate(a+Math.PI/2);
   c.fillStyle='#ffd47b';c.beginPath();c.moveTo(0,-7);c.lineTo(5,4);c.lineTo(-5,4);c.closePath();c.fill();c.restore();
  }
 }
 c.beginPath();c.arc(0,0,7.6,0,Math.PI*2);c.fillStyle='#173e42';c.fill();
 c.strokeStyle='#fff0cc';c.lineWidth=2;c.stroke();
 compass(0,0,7,Math.atan2(whale.faceY,whale.faceX)+Math.PI/2);
 c.restore();
 ell(x,y-r+4,9,9,pine);label('N',x,y-r+4,11,cream);
 hit('whaleMapHud','鲸鱼岛地图 M',x-r,y-r,r*2,r*2,()=>{A.menu='whaleMap'},true);
}
function whaleHUD(){
 if(whaleInHome())return whaleRoomHUD();
 const small=VW<780||VH<500,veryNarrow=VW<500,shortScreen=VH<470;
 const x=small?10:22,y=small?10:20,avatar=small?20:29;
 const statusW=small?veryNarrow?194:205:225,statusH=small?51:65;
 panel(x+8,y,statusW-8,statusH,13,'#11353fe9','#d9be83');
 faceBadge(0,x+avatar,y+statusH/2,avatar);
 label('小杰',x+avatar*2+8,y+statusH*.27,small?14:19,cream,'left',800,serif);
 label('鲸鱼岛',x+statusW-13,y+statusH*.26,small?10:13,sand,'right',650);
 label('出发篇 · 猎人考试前夕',x+avatar*2+8,y+statusH*.67,small?10:12,muted,'left',500);
 hit('whaleProfile','小杰 · 出发手记 I',x,y,statusW,statusH,()=>{A.menu='whaleJournal'});
 const questY=y+statusH+(small?7:12),questW=small?veryNarrow?202:224:258,questH=small?64:83;
 panel(x,questY,questW,questH,12,'#12363feb','#d4b47a');
 compass(x+19,questY+22,11,Math.atan2(whaleObjective().y-whale.y,whaleObjective().x-whale.x)+Math.PI/2);
 label('主线 · '+whaleQuest().title,x+35,questY+20,small?12:16,sand,'left',800);
 label(whale.stage<4?'章节 '+(whale.stage+1)+' / 5':'已完成',x+questW-11,questY+20,small?10:12,muted,'right',550);
 const objective=whaleQuest().objective;
 c.save();c.beginPath();c.rect(x+11,questY+32,questW-22,small?27:33);c.clip();
 multiline(objective,x+12,questY+42,questW-25,small?10:12,small?14:16);
 c.restore();
 const dotY=questY+questH-8;
 for(let i=0;i<5;i++)box(x+12+i*(small?18:23),dotY-2,small?13:17,3,i<=whale.stage?'#f9c66e':'#52767a',2);
 hit('whaleQuestTrack','追踪主线 T',x,questY,questW,questH,()=>{const o=whaleObjective();whaleTravel(o.x,o.y)});
 const mapR=shortScreen?34:veryNarrow?42:small?44:59;
 const mapX=VW-mapR-(small?12:22),mapY=mapR+(small?15:23);
 whaleMinimap(mapX,mapY,mapR);
 const iconR=shortScreen?16:small?18:21,iconY=mapY+mapR+(shortScreen?21:small?24:32);
 miniButton('whaleJournal',mapX-iconR-6,iconY,iconR,()=>{A.menu='whaleJournal'},'出发手记 I','book');
 miniButton('whaleHelp',mapX+iconR+6,iconY,iconR,()=>{A.menu='whalePause'},'暂停 H','pause');
 if(!small){
  at(VW/2,36);box(-140,-21,280,42,grad(-140,0,140,0,'#13394100','#133941dc','#133941dc','#13394100'));
  label('鲸鱼岛 · 东岸村落',0,0,19,cream,'center',800,serif);done();
  miniButton('whaleAtlas',mapX,iconY+52,19,()=>{A.menu='canonWorld';A.canonPage=0},'原作航图 Y','◇');
 }else{
  miniButton('whaleAtlas',mapX,iconY+(shortScreen?39:44),16,()=>{A.menu='canonWorld';A.canonPage=0},'原作航图 Y','◇');
 }
 const focus=WHALE_DATA.interactables.filter(o=>whaleNear(o,80)).sort((a,b)=>whaleDst(whale,a)-whaleDst(whale,b))[0];
 const bottom=shortScreen?11:small?19:27;
 if(focus){
  const bw=veryNarrow?136:small?154:178,bh=small?39:43;
  const bx=VW/2-bw/2,by=VH-(shortScreen?55:small?103:88);
  const title=(whaleFishing?'收线 F':'互动 E')+' · '+focus.name;
  panel(bx,by,bw,bh,19,'#123b45','#ffd282');
  box(bx+6,by+5,small?28:32,bh-10,'#f1c16b',12);
  label(whaleFishing?'F':'E',bx+(small?20:22),by+bh/2,small?15:16,pine);
  label(focus.name,bx+bw*.60,by+bh/2,small?12:14,cream);
  hit('whaleInteract',title,bx,by,bw,bh,()=>whaleInteract(focus.id));
 }
 const trW=small?veryNarrow?83:90:109,trH=small?34:39;
 const trX=VW-trW-(small?10:22),trY=VH-(shortScreen?59:small?100:111);
 panel(trX,trY,trW,trH,13,'#143b44e8','#9db9a9');
 compass(trX+15,trY+trH/2,9,Math.atan2(whaleObjective().y-whale.y,whaleObjective().x-whale.x)+Math.PI/2);
 label('追踪 T',trX+trW*.63,trY+trH/2,small?11:13,cream);
 hit('whaleTrack','追踪 T',trX,trY,trW,trH,()=>{const o=whaleObjective();whaleTravel(o.x,o.y)});
 if(whaleFishing){
  const f=whaleFishing,ready=f.time>=f.biteAt&&f.time<=f.biteAt+f.open;
  const fw=Math.min(280,VW-30),fy=VH*(shortScreen?.23:.31);
  panel(VW/2-fw/2,fy,fw,59,12,ready?'#236554f2':'#153d46f0',ready?'#c8e8a5':'#d6bc84');
  label(ready?'鱼咬钩了！按 F 收线':'静候鱼漂，注意水面',VW/2,fy+21,small?12:15,ready?'#fcffe2':cream);
  box(VW/2-fw/2+15,fy+39,fw-30,6,'#102f37',4);
  box(VW/2-fw/2+15,fy+39,Math.min(fw-30,(fw-30)*f.time/(f.biteAt+f.open)),6,ready?'#b6e59f':'#f0c875',4);
 }
 if(whaleToast>0){
  const tw=Math.min(VW-24,440),ty=shortScreen?123:small?160:194;
  panel((VW-tw)/2,ty,tw,37,12,'#163d46f1','#e0c48f');
  label(whaleMessage.length>32?whaleMessage.slice(0,31)+'…':whaleMessage,VW/2,ty+18,small?11:13,cream,'center',500);
 }
 if(small||touchMode){
  const xx=A.joy?.x??65,yy=A.joy?.y??VH-79;
  ell(xx,yy,46,46,'#123c4466');ring(xx,yy,44,44,'#fff1c7b0',1.5);
  for(let i=0;i<4;i++){at(xx,yy,1,1,i*Math.PI/2);poly('#fffee4a9',-3,-29,0,-35,3,-29);done()}
  ell(xx+(A.joy?.dx||0)*23,yy+(A.joy?.dy||0)*23,20,20,'#f4e1b5cf');
 }else{
  panel(x,VH-59,416,38,11,'#113842d8','#dac08988');
  label('WASD 移动   ·   点击寻路   ·   E 互动   ·   M 地图   ·   I 手记',x+208,VH-39,12,cream,'center',500);
  hit('whaleHelpKeyboard','鲸鱼岛操作帮助 H',x,VH-59,416,38,()=>{A.menu='whalePause'});
 }
 // Discreet provenance notice: do not compete visually with the quest or world.
 if(!shortScreen&&!veryNarrow)label('非官方同人 · 地形为游戏化设计',VW/2,VH-11,10,'#d5e8ccca','center',400);
}
function whaleModal(){
 const m=A.menu;if(m!=='whaleTalk'&&m!=='whaleJournal'&&m!=='whalePause'&&m!=='whaleMap'&&m!=='whaleDepart'&&m!=='whaleComplete')return;
 box(0,0,VW,VH,'#0b2934ce');
 const h=Math.min(VH-38,m==='whaleMap'?530:390),w=Math.min(VW-24,m==='whaleMap'?560:510),x=(VW-w)*.5,y=(VH-h)*.5;
 panel(x,y,w,h,15,'#183d45','#dfc38e');
 const title=({whaleTalk:A.dialog?.title||'对话',whaleJournal:'鲸鱼岛 · 出发手记',whalePause:'暂停 / 场景',whaleMap:'鲸鱼岛 · 可玩区域图',whaleDepart:'启航确认',whaleComplete:'出发篇完成'})[m];
 label(title,x+w/2,y+31,Math.min(20,w/15),sand,'center',800,serif);
 const close=()=>{A.menu='';A.dialog=null};
 miniButton('whaleClose',x+w-23,y+22,14,close,'关闭','close');
 if(m==='whaleMap'){
  const mw=Math.min(w-32,(h-120)*1.35),mh=Math.min(h-120,mw*.742),sx=x+(w-mw)/2,sy=y+59;
  c.drawImage(whaleSceneCanvas(),sx,sy,mw,mh);
  for(const o of WHALE_DATA.landmarks){const px=sx+o.x/1024*mw,py=sy+o.y/760*mh;
   ell(px,py,5,5,o.id===whaleQuest().target?'#f4c77b':'#f6eed2');}
  ell(sx+whale.x/1024*mw,sy+whale.y/760*mh,5,5,'#d84b3a');
  label('红点：当前位置  ·  返回可点击目的地寻路',x+w/2,y+h-76,11,muted);
  textButton('whaleMapTrack','追踪当前目标 T',x+18,y+h-53,w-36,37,()=>{close();const o=whaleObjective();whaleTravel(o.x,o.y)},true,13);
 }else if(m==='whaleTalk'){
  multiline(A.dialog?.body||'',x+20,y+92,w-40,15,26);
  textButton('whaleTalkClose','继续冒险',x+18,y+h-59,w-36,39,close,true,13);
 }else if(m==='whaleJournal'){
  label(whaleQuest().title,x+18,y+91,16,sand,'left',750);
  multiline(whaleQuest().objective,x+18,y+123,w-36,14,22);
  label('已发现：'+whale.found.length+'/'+WHALE_DATA.landmarks.length+'　已抛竿：'+whale.casts+' 次',x+18,y+194,12,cream,'left');
  label('沼泽之主：'+(whale.fishCaught?'已钓到':'尚未完成')+'　米特许可：'+(whale.permission?'已取得':'未取得'),x+18,y+225,12,muted,'left');
  label('家中出发记事：'+whale.homeNotes.length+'/'+WHALE_DATA.interiors.mito_home.optional_notes.length+'　室内布局为游戏化补全',x+18,y+253,11,muted,'left');
  textButton('whaleJournalTrack','追踪当前目标',x+18,y+h-59,w-36,39,()=>{close();const o=whaleObjective();whaleTravel(o.x,o.y)},true,13);
 }else if(m==='whalePause'){
  multiline('当前为首张原作篇章可玩场景。潮见岛旧版本仍完整保留，但属于非原作技术测试区。独立存档不会覆盖旧岛进度。',x+18,y+88,w-36,14,23);
  const bw=(w-46)/2;
  textButton('whaleResume','继续探索',x+18,y+h-112,w-36,39,close,true,13);
  textButton('whaleAtlasMenu','原作航图',x+18,y+h-63,bw,39,()=>{A.menu='canonWorld';A.canonPage=0},false,12);
  textButton('whaleSandbox','进入旧岛沙盒',x+28+bw,y+h-63,bw,39,whaleExit,false,12);
 }else if(m==='whaleDepart'){
  multiline('米特已答应让你出发。确认登船后，本章将登记为完成；后续海上航行与猎人考试仍在开发，不会假装已经开放。',x+20,y+91,w-40,15,24);
  textButton('whaleBoard','确认启航 B / Enter',x+18,y+h-112,w-36,40,whaleBoard,true,13);
  textButton('whaleLater','再看看故乡',x+18,y+h-61,w-36,40,close,false,13);
 }else if(m==='whaleComplete'){
  multiline('你完成了出发前的约定，并在鲸鱼岛留下了自己的足迹。下一段将从航船上的考验开始；目前还没有制作，因此不会跳到一张冒充原作的地图。',x+20,y+90,w-40,15,25);
  textButton('whaleCompleteClose','继续自由探索鲸鱼岛',x+18,y+h-59,w-36,39,close,true,13);
 }
}
