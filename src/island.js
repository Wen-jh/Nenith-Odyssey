// 晴午，海风吹过晴帆港。橙围巾的见习猎人与小狐沿两条河追踪白鹿。
// 从蓝绿浅海、沙岸、草坡与道路到树影、陶瓦、人物、浮云分层绘制。
// 胸带扣住背囊，围巾系在衣领，靴底与石路、小狐四爪与地面的接触点决定排序。
'use strict';
const W=1440,H=960,TAU=Math.PI*2, {abs,cos,sin,hypot,atan2,min,max,floor,ceil,round,sqrt,PI}=Math;
const clamp=(a,l,h)=>min(h,max(l,a)), mix=(a,b,t)=>a+t*(b-a), distance=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const xy=(x,y)=>({x,y});
function seed(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
const $=s=>document.getElementById(s);
function surface(w,h=w){const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv}
const sites=[
  [350,770,'晴帆港','涨潮之前，青石堤上能闻到柑橘的香味。','港'],
  [395,662,'风铃坡','风从坡顶落下时，路边的铜铃会一起鸣响。','坡'],
  [565,604,'蜜穗磨坊','麦穗向东伏倒，几行小蹄印穿过磨坊。','麦'],
  [695,506,'苔光林','蘑菇在有念流过的地方发出青光。','林'],
  [785,425,'白鹿潭','湖畔住着一只只肯靠近安静旅人的鹿。','鹿'],
  [680,172,'落星遗迹','海上的人曾靠石柱的影子辨认星时。','星'],
  [1154,714,'望潮灯塔','守灯人为每一艘归船点亮一扇窗。','灯'],
  [856,641,'白桦驿站','小狐狸最爱在驿站的花坛边打盹。','驿'],
  [1060,493,'琥珀市集','每逢满月，这里就会挂出蜂蜜色的旗子。','市'],
  [1132,294,'赤枫台地','红叶底下埋着猎人前辈留下的修行印。','枫'],
  [1255,555,'星砂湾','海水退去，贝壳在沙地上拼出星座。','湾'],
  [379,287,'雾松祠','很久以前，山里的人在这里向风祈愿。','祠'],
  [225,458,'镜湖西岸','有人说，湖中倒影会比本人早动一秒。','湖'],
  [654,783,'回声石阵','听说这里的石头能记住每一位访客的脚步。','石']
].map(([x,y,name,note,glyph],id)=>({x,y,name,note,glyph,id}));
// All authored coordinates use the same unit, including the atlas and the physical simulation.
const coast=[[88,430],[146,357],[170,275],[269,239],[302,154],[417,116],[468,144],[555,103],[649,75],[710,113],[769,91],[875,116],[923,167],[991,158],[1077,104],[1201,177],[1186,220],[1298,276],[1270,326],[1349,372],[1317,453],[1367,502],[1306,565],[1279,574],[1240,588],[1212,637],[1234,736],[1154,771],[1094,758],[1040,846],[970,798],[900,827],[865,801],[767,857],[673,873],[573,848],[519,881],[469,825],[419,787],[388,788],[368,789],[350,788],[323,789],[286,786],[249,747],[208,746],[172,675],[105,625],[116,548],[65,496]];
const lakes=[[[265,433],[282,379],[353,354],[407,401],[384,438],[405,485],[349,522],[300,488],[268,490]],[[751,390],[771,352],[826,341],[850,372],[843,404],[796,411],[774,404]],[[1028,611],[1078,583],[1128,614],[1117,638],[1066,664],[1040,648]]];
const rivers=[
 [[497,60],[462,174],[465,216],[465,260],[446,313],[484,365],[463,401],[463,444],[483,524],[438,575],[467,612],[467,648],[451,685],[482,730],[482,771],[469,797],[503,923]],
 [[927,116],[964,199],[946,224],[946,263],[973,310],[914,364],[928,386],[928,425],[944,465],[908,506],[923,522],[923,561],[951,612],[940,646],[965,686],[965,726],[942,762],[952,889]]
];
const bridges=[[465,238],[463,420],[467,630],[482,748],[946,245],[928,407],[923,542],[965,706]].map(([x,y])=>xy(x,y));
const roads=[
 [0,[351,740],[381,722],[377,689],1,[419,630],[443,630],[490,630],[528,635],2,[596,569],[651,551],3,[718,491],[728,458],[763,439],4],
 [0,[367,774],[392,774],[431,748],[460,748],[504,748],[553,737],[601,760],13,[737,747],[777,704],7,[878,679],[915,706],[989,706],[1027,733],[1080,711],6],
 [1,[337,621],[268,616],[204,548],12,[239,390],[280,327],11,[416,238],[441,238],[491,238],[531,219],[608,233],5,[735,201],[833,198],[902,245],[926,245],[966,245],[988,245],[1012,259],[1076,231],9],
 [11,[421,328],[425,391],[428,420],[488,420],[549,442],[590,426],[626,470],3,[766,539],[814,518],[873,542],[902,542],[944,542],[964,542],[1000,523],8,[1069,446],[1140,410],[1112,351],9],
 [5,[619,296],[631,333],[590,426],[563,486],[579,545],2,[598,672],[553,737]],
 [4,[841,434],[880,407],[908,407],[948,407],[971,407],[1006,422],[1069,446]],
 [13,[683,716],[766,672],7,[834,583],[873,542]],
 [9,[1197,350],[1182,441],[1202,498],10,[1196,573],[1168,621],6],
 [8,[1131,530],[1196,573]],[1,[403,738],[401,767],[388,770]],[7,[766,539]],[4,[736,408],[724,369],[719,298],[735,201]]
].map(row=>row.map(p=>typeof p==='number'?[sites[p].x,sites[p].y]:p));
// Centripetal-looking rounded junctions with an explicit straight deck at each crossing.
function curve(points,loop=false){
 const path=new Path2D(), n=points.length, get=i=>points[loop?(i+n)%n:clamp(i,0,n-1)];
 path.moveTo(...points[0]);
 for(let i=0;i<n-(loop?0:1);i++){
   let a=get(i-1),b=get(i),d=get(i+1),e=get(i+2),k=0.13;
   path.bezierCurveTo(b[0]+k*(d[0]-a[0]),b[1]+k*(d[1]-a[1]),d[0]+k*(b[0]-e[0]),d[1]+k*(b[1]-e[1]),...d);
 }
 if(loop)path.closePath(); return path;
}
const S=2, NX=W*S,NY=H*S, N=NX*NY;
const idx=(x,y)=>clamp(floor(y*S),0,NY-1)*NX+clamp(floor(x*S),0,NX-1);
const land=new Uint8Array(N),trail=new Uint8Array(N),deck=new Uint8Array(N),shore=new Int16Array(N);
function buildFields(){
 const cv=surface(NX,NY),g=cv.getContext('2d',{willReadFrequently:true});
 g.scale(S,S);g.lineJoin=g.lineCap='round';
 function pull(a){
   const data=g.getImageData(0,0,NX,NY).data;
   for(let i=0;i<N;i++)a[i]=+(data[4*i+3]>127);
   g.clearRect(0,0,W,H)
 }
 g.fill(curve(coast,true));g.globalCompositeOperation='destination-out';
 for(let p of lakes)g.fill(curve(p,true));
 g.lineWidth=15;for(let r of rivers)g.stroke(curve(r));
 g.globalCompositeOperation='source-over'; pull(land);
 g.lineWidth=9.6;
 for(let r of roads)g.stroke(curve(r));
 for(let {x,y,id} of sites){
   g.beginPath();g.ellipse(x,y,[0,8].includes(id)?22:11,id===0?11:8,0,0,TAU);g.fill();
 }
 pull(trail);
 for(let b of bridges)g.fillRect(b.x-15,b.y-6,30,12);
 for(const {x} of harborPiers)g.fillRect(x-4,781,8,30);
 pull(deck);
 // Two-pass chamfer distance field, signed in sixths of a unit for shoreline shading.
 shore.fill(320);
 for(let i=NX+1;i<N-NX-1;i++){
   if(land[i]!=land[i-1]||land[i]!=land[i+1]||land[i]!=land[i-NX]||land[i]!=land[i+NX])shore[i]=0;
   else shore[i]=min(shore[i],shore[i-1]+3,shore[i-NX]+3,shore[i-NX-1]+4,shore[i-NX+1]+4);
 }
 for(let i=N-NX-2;i>NX;i--)shore[i]=min(shore[i],shore[i+1]+3,shore[i+NX]+3,shore[i+NX+1]+4,shore[i+NX-1]+4);
 for(let i=0;i<N;i++)if(!land[i])shore[i]*=-1;
}
buildFields();
const objects=[], blocks=[], people=[], trials=[], caches=[];
const add=(kind,x,y,s=1,v=0)=>{const o={kind,x,y,s,v};objects.push(o);return o};
function solid(kind,x,y,s=1,v=0,w=2,h=2,dy=0){
 const o=add(kind,x,y,s,v);blocks.push({x,y:y+dy*s,w:w*s,h:h*s,o});return o
}
const house=(x,y,s=1,v=0)=>solid('house',x,y,s,v,8,4,-3.6);
const tree=(x,y,s=1,v=0)=>solid('tree',x,y,s,v,1.1,1,-.4);
const tower=(x,y,s=1,v=0)=>solid('tower',x,y,s,v,5,3,-2.5);
const stall=(x,y,s=1,v=0)=>solid('stall',x,y,s,v,5,2.3,-1.5);
function villager(x,y,name,line,v=0){people.push({...xy(x,y),name,line,v})}
function village(x,y){
 for(const [dx,dy,s,v] of [[-33,-4,1.08,0],[-15,-12,.95,1],[25,-18,1.07,0],[46,-6,1,2],[-18,32,.94,2],[16,33,1.1,1]])house(x+dx,y+dy,s,v);
 stall(x+14,y+4,1,2);stall(x-12,y+4);villager(x+6,y-3,'小贩','南边灯塔的潮汐匣藏在灯塔西侧，试试用「凝」去找。',1)
}
function gateway(x,y){
 const o=add('arch',x,y);
 for(let side of [-1,1])blocks.push({x:x+side*4.8,y,w:1.35,h:.95,o})
}
function ruins(x,y){
 for(let i=0;i<9;i++){
  let a=i*TAU/9; if(abs(sin(a))>.87||abs(sin(a))<.2)continue;
  solid('pillar',x+cos(a)*16,y+sin(a)*13,1+i%3*.25,i%2);
 }
 gateway(x,y-9);
}

function populate(){
 populateHarbor();
 add('chimes',397,651);
 for(let i of [-1,1])blocks.push({x:397+i*7.2,y:651,w:.44,h:.44,o:{kind:'post'}});
 add('banner',388,280);add('flags',1030,495,1,15);add('flags',1070,504,1,17);
 for(let [x,y] of [[1234,573],[1280,551],[1233,549],[1226,571]])solid('palm',x,y,1,0,1,1);
 for(let [x,y,v] of [[1246,568,0],[1261,564,1],[1270,558,0]])add('shade',x,y,1,v);
 for(let [x,y] of [[684,511],[702,493],[709,513],[697,520],[674,496],[672,516],[724,504],[773,415]])add('mushrooms',x,y,.9);
 for(let x of [380,413])add('lamp',x,652);
 tower(550,598,1.25,1);house(589,603,.91,2);add('cart',573,612);
 for(let i=0;i<4;i++) add('fence',529+i*8,615);
 villager(572,602,'麦婆婆','鹿沿麦田往东北去了。林子里的蘑菇能把它的足迹照得很清楚。',2);
 for(let [x,y] of [[395,662],[695,506],[225,458],[1255,555]])add('sign',x+9,y-5);
 for(let [x,y] of [[680,172],[654,783],[1132,294]])ruins(x,y);
 tower(1173,709,1.32);house(1132,705,.92,1);
 house(835,642,1,2);stall(869,639);house(205,458,1,0);
 house(367,278,1.35,1);gateway(388,280);village(1060,493);
 for(let [x,y] of [[839,652],[853,623],[1245,546],[708,522],[230,468],[382,302]])add('cart',x,y);
 villager(850,642,'信差 · 浅','雾松祠西边的印匣在念里藏了好久。找到三枚印记，就能换一件朱红旅装。',3);
 villager(223,455,'守湖人','试试在镜湖西岸的南边用「凝」。水里有个不太一样的影子。',0);
 for(let [x,y,id] of [[671,174,5],[1140,296,9],[662,785,13]])trials.push({x,y,id});
 for(let [x,y,id] of [[1141,718,6],[362,293,11],[223,471,12]])caches.push({x,y,id});
 for(let [x,y] of [[695,506],[785,425],[395,662]])for(let i=0;i<9;i++)add('bloom',x+cos(i*2.39)*(7+i),y+sin(i*2.39)*(8+i),.9,i%3);
 for(let b of bridges)add('bridge',b.x,b.y);
}
populate();
function biome(x,y){
 const u=x+14*sin(.047*y)+4*sin(.21*y+x*.18)+10*cos(.083*y+.03*x);
 const v=y+18*cos(.05*x)+6*sin(.11*x+.16*y)+3*cos(.3*x+.27*y);
 if(u>983&&v<410+.16*(u-1132))return 3;
 if(v<312+.035*u)return 2;
 if(((u-566)/88)**2+((v-602)/116)**2<1)return 1;
 if(((u-734)/110)**2+((v-439)/135)**2<1)return 4;
 return 0
}
const inside=(x,y,b,p=0)=>abs(x-b.x)<b.w+p&&abs(y-b.y)<b.h+p;
const detailSites=[...sites,...trials,...caches,...people,xy(797,420)];
function scatter(){
 const fixed=blocks.slice(),rand=seed(1824);
 const spaces=objects.filter(o=>!['flags','pier','boat','fence'].includes(o.kind));
 for(let x=76;x<W-70;x+=6.1)for(let y=70;y<H-70;y+=5.6){
  const u=x+rand()*5,v=y+rand()*4.9,i=idx(u,v),b=biome(u,v);
  if(shore[i]<29||trail[i]||deck[i]||trials.some(e=>abs(e.x-u)<11&&v>e.y&&v-e.y<22))continue;
  if(hypot(u-1255,v-555)<32)continue;
  if([0,2,8].some(j=>abs(sites[j].x-u)<46&&abs(sites[j].y-v)<(j===0?29:21)))continue;
  if(detailSites.some(a=>hypot(a.x-u,a.y-v)<(b===4?12:10))||spaces.some(a=>abs(a.x-u)<5&&abs(a.y-v)<5)||fixed.some(a=>inside(u,v,a,5)))continue;
  let thick=sin(u*.073+sin(v*.089)*1.5)+cos(v*.093+cos(.12*u));
  const chance=[.32,.075,.52,.42,.67][b]+thick*.2;
  const gap=trail[idx(u-3,v)]||trail[idx(u+3,v)]||trail[idx(u,v-3)]||trail[idx(u,v+4)];
  if(rand()<chance&&!gap){
   let variant=b===3?(rand()<.7?3:1):b===2?(rand()<.82?2:0):b===4?(rand()<.55?4:0):rand()<.3?1:0;
   tree(u,v,.68+rand()*.67,variant)
  }else if(rand()<.15&&!gap)solid('rock',u,v,.65+rand()*.75,0,1.45,.88,-.42);
  else if(rand()<.36)add(rand()<.78?'bush':'bloom',u,v,.54+rand()*.81,floor(rand()*3));
 }
}
scatter();
