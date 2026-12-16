"""Generate a standalone offline animation inspection page and turntable reference board."""
from base64 import b64encode
import json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from build_studio import CAST,OUT

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
payload={name:'data:image/webp;base64,'+b64encode((OUT/(name+'.webp')).read_bytes()).decode() for name in CAST}
html=r'''<!doctype html>
<!-- Qingfan Harbor, bright late morning, warm parchment sky. Layers: pale clouds, turquoise
horizon, lighthouse, sailboats, dock planks, contact shadow and the rigged hero at the center.
The character's shoes contact the deck; arms connect at shoulders and the spine carries its head.
The hero's costume accent remains the focal point; sky, sea, wood, and evergreen stay harmonious. -->
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>潮见岛 · 角色动作工作台</title><style>
:root{--ink:#163d46;--teal:#277c7a;--sea:#67b9ab;--sun:#efb96d;--paper:#fcf6e9;--sand:#ebd9b7;--pale:#d8e8db;--orange:#db8153}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font-family:system-ui,-apple-system,"Noto Sans CJK SC",sans-serif}main{max-width:1280px;margin:auto;padding:26px clamp(18px,4vw,52px)}
header{display:flex;align-items:center;gap:14px;border-bottom:1px solid #bfcfc3;padding-bottom:18px}.mark{width:37px;height:37px;display:grid;place-items:center;border-radius:50%;background:var(--ink);color:#fff5dd;font-size:20px}.eyebrow{font-size:11px;letter-spacing:.2em;color:#6d8882}h1{font-size:clamp(25px,3vw,40px);line-height:1.14;margin:4px 0 0;font-weight:750}h2{font-size:15px;font-weight:750;margin:0 0 12px}.subtitle{margin:18px 0 23px;line-height:1.65;color:#536d69;font-size:14px}
.layout{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(305px,.85fr);gap:25px;align-items:start}.scene{background:#e4dfcd;border-radius:15px;overflow:hidden;box-shadow:0 17px 30px #4e756b24}.scene canvas{display:block;width:100%;aspect-ratio:11/7}.scene figcaption{font-size:12px;letter-spacing:.04em;color:#4c6969;padding:14px 16px;background:#f8eedb;display:flex;justify-content:space-between;gap:14px}.panel{border:1px solid #d8d7c3;border-radius:15px;padding:18px;background:#fffbf3;box-shadow:0 10px 28px #435c4d0b}.choose{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-bottom:19px}.choose button{min-height:44px;border-radius:8px;font-size:13px;padding:5px 2px}.button-row{display:flex;flex-wrap:wrap;gap:8px}button{border:1px solid #bdcfc7;background:#fffdf7;color:var(--ink);padding:10px 12px;border-radius:9px;cursor:pointer;font-family:inherit;font-weight:650}button.selected,button[aria-pressed="true"]{background:var(--ink);color:#fff9ea;border-color:var(--ink)}button:hover{border-color:var(--teal)}button:focus-visible,input:focus-visible{outline:3px solid var(--orange);outline-offset:2px}.actions button{flex:1}
.controls{margin-top:17px}.angle{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}.angle button{padding:9px 0;font-size:12px}.play{display:flex;align-items:center;gap:8px;margin-top:18px}.play button:first-child{background:var(--ink);color:#fff8eb;flex:1}.play label{display:flex;gap:6px;align-items:center;font-size:12px;white-space:nowrap}.play input{width:70px;accent-color:var(--teal)}.info{margin-top:16px;font-size:12px;line-height:1.65;color:#688078;border-top:1px solid #e2ded0;padding-top:12px}footer{border-top:1px solid #bfcfc3;margin-top:26px;padding-top:13px;font-size:12px;color:#72837e;display:flex;justify-content:space-between;gap:20px}
@media(max-width:850px){.layout{grid-template-columns:1fr}.panel{padding:15px}.scene canvas{aspect-ratio:11/7}}@media(max-width:480px){.choose{grid-template-columns:repeat(4,1fr)}.choose button{font-size:11px}.scene figcaption{font-size:10px}.angle button{padding:8px 0}}
</style></head><body><main><header><div class="mark">◈</div><div><div class="eyebrow">TIDE ISLE · CHARACTER STUDIO / 01</div><h1>晴帆港 · 人物动作工作台</h1></div></header>
<p class="subtitle">晴日潮声里，检验每一次转身与落脚。八个角色共用同一套骨骼；切换方向和动作，检查肩肘、膝盖、鞋底是否自然连接。</p>
<div class="layout"><figure class="scene" style="margin:0"><canvas id="scene" width="1100" height="700" aria-label="晴帆港角色八方向动作预览"></canvas><figcaption><span id="info">小杰 · 正面 · 待机</span><span>8 DIRECTIONS × 3 CLIPS</span></figcaption></figure>
<aside class="panel"><h2>01 / 选择人物</h2><div id="cast" class="choose"></div><h2>02 / 动作类型</h2><div class="button-row actions" id="actions"></div><div class="controls"><h2>03 / 面向角度</h2><div class="angle" id="directions"></div></div><div class="play"><button id="play" type="button" aria-pressed="true">❚❚ 暂停</button><button id="restart" type="button">↺ 重播</button><label>速度 <input id="speed" type="range" min="0.4" max="2" value="1" step="0.2"><span id="speedlabel">1×</span></label></div><p class="info">模型来源：同一套 17 根骨骼的三维角色资产；展示图由动画骨骼驱动的固定摄像机批量生成。GLB 文件可在 Blender 中打开编辑。</p></aside></div>
<footer><span>HARBOR FIELD JOURNAL · 2026</span><span>每一个方向，都要脚踏实地。</span></footer></main>
<script>
const atlasData=/*ATLAS_DATA*/null;
const castNames={gon:'小杰',killua:'奇犽',kurapika:'酷拉皮卡',leorio:'雷欧力',resident:'港口居民',courier:'接货人',walker:'巡路者',stretcher:'救援队'};
const dirs=['正面','右前 45°','右侧','右后 135°','背面','左后 135°','左侧','左前 45°'];
const actionNames={idle:'待机',walk:'步行',run:'跑步'};
let character='gon',direction=0,action='walk',playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,speed=1,elapsed=0,last=0;
const cache={},canvas=document.getElementById('scene'),ctx=canvas.getContext('2d');
for(const id of Object.keys(castNames)){
 const b=document.createElement('button');b.textContent=castNames[id];b.dataset.id=id;b.onclick=()=>{character=id;elapsed=0;updateControls()};document.getElementById('cast').append(b);
}
for(const id of Object.keys(actionNames)){
 const b=document.createElement('button');b.textContent=actionNames[id];b.dataset.id=id;b.onclick=()=>{action=id;elapsed=0;updateControls()};document.getElementById('actions').append(b)
}
dirs.forEach((name,i)=>{const b=document.createElement('button');b.textContent=(i*45)+'°';b.title=name;b.dataset.id=i;b.onclick=()=>{direction=i;updateControls()};document.getElementById('directions').append(b)});
const playButton=document.getElementById('play');playButton.onclick=()=>{playing=!playing;updateControls()};
document.getElementById('restart').onclick=()=>{elapsed=0;draw()};
document.getElementById('speed').oninput=e=>{speed=+e.target.value;document.getElementById('speedlabel').textContent=speed.toFixed(1)+'×'};
function updateControls(){
 for(const b of document.querySelectorAll('.choose button'))b.setAttribute('aria-pressed',String(b.dataset.id===character));
 for(const b of document.querySelectorAll('.actions button'))b.setAttribute('aria-pressed',String(b.dataset.id===action));
 for(const b of document.querySelectorAll('.angle button'))b.setAttribute('aria-pressed',String(+b.dataset.id===direction));
 playButton.textContent=playing?'❚❚ 暂停':'▶ 播放';playButton.setAttribute('aria-pressed',String(playing));
 document.getElementById('info').textContent=castNames[character]+' · '+dirs[direction]+' · '+actionNames[action];
 if(!cache[character]){const img=new Image();cache[character]=img;img.src=atlasData[character];}
}
function path(color,points){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill()}
function draw(){
 const c=ctx,w=canvas.width,h=canvas.height;
 c.clearRect(0,0,w,h);const sky=c.createLinearGradient(0,0,0,410);sky.addColorStop(0,'#f6e6c7');sky.addColorStop(1,'#e1eddf');c.fillStyle=sky;c.fillRect(0,0,w,385);
 // Low, sunlit clouds, distant shoreline, gulls and harbor lighthouse.
 c.fillStyle='#fff8e1';for(const [x,y,rx] of [[170,135,90],[290,92,70],[850,120,120],[975,90,80]]){c.beginPath();c.ellipse(x,y,rx,19,0,0,Math.PI*2);c.fill()}
 c.fillStyle='#bbd6c2';path('#bdd7c3',[[0,319],[180,291],[330,303],[470,292],[660,312],[860,290],[1100,319],[1100,402],[0,402]]);
 c.fillStyle='#70b7af';c.fillRect(0,356,w,180);
 c.strokeStyle='#b4dbcb';c.lineWidth=2;for(let i=0;i<27;i++){const x=(i*171)%1100,y=382+(i*37)%120;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+15,y-4,x+30,y);c.stroke()}
 // Lighthouse on the near point, with a warm roof and cream striped masonry.
 c.fillStyle='#36565b';c.fillRect(113,258,112,13);path('#bf654e',[[118,258],[169,216],[223,258]]);
 c.fillStyle='#fff2d9';path('#f9ecd7',[[130,273],[204,273],[217,365],[119,365]]);
 c.fillStyle='#bf7154';c.fillRect(128,302,78,18);c.fillRect(119,337,97,18);
 c.fillStyle='#2d6973';c.fillRect(155,284,26,27);c.fillRect(155,344,26,22);
 c.fillStyle='#eac578';c.beginPath();c.arc(168,263,8,0,Math.PI*2);c.fill();
 // Three small sailboats and distant movement.
 for(const [x,y,scale] of [[315,418,.8],[910,411,1],[1020,465,.7]]){
 c.save();c.translate(x,y);c.scale(scale,scale);path('#946b57',[[-28,0],[31,0],[18,12],[-12,12]]);path('#fff1d0',[[0,-55],[0,-3],[26,-3]]);path('#d77b58',[[-3,-46],[-27,-4],[-3,-4]]);c.restore()
 }
 // Warm oak-plank boardwalk, panel seams, foreground edge and railings.
 const deck=c.createLinearGradient(0,488,0,700);deck.addColorStop(0,'#b88358');deck.addColorStop(1,'#966744');c.fillStyle=deck;c.fillRect(0,488,w,212);
 c.fillStyle='#d5a372';c.fillRect(0,480,w,15);c.fillStyle='#654f42';c.fillRect(0,698,w,3);
 c.lineWidth=3;c.strokeStyle='#916542';for(let y=510;y<700;y+=35){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
 for(let i=0;i<25;i++){const x=i*58+(i%3)*17;for(const y of [512,582,652]){c.fillStyle='#ebbd8a';c.fillRect(x,y,5,3)}}
 for(const x of [65,1040]){c.fillStyle='#654f42';c.fillRect(x-11,425,22,70);c.fillStyle='#e5c598';c.fillRect(x-10,425,20,10);c.strokeStyle='#6d6d57';c.lineWidth=5;c.beginPath();c.moveTo(x,428);c.quadraticCurveTo(550,385,1100-x,428);c.stroke()}
 // Hero: anchored at feet, all 8 directions share one deck contact point.
 const img=cache[character];const frame=action==='idle'?0: (action==='walk'?1:9)+Math.floor(elapsed*(action==='run'?13:9))%8;
 const footX=555,footY=580; c.fillStyle='#2e55504b';c.beginPath();c.ellipse(footX,footY+5,74,18,0,0,Math.PI*2);c.fill();
 if(img?.complete&&img.naturalWidth){const scale=2.45,dw=92*scale*1.12,dh=132*scale;c.imageSmoothingEnabled=true;
  c.drawImage(img,direction*92,frame*132,92,132,footX-dw*.5,footY-dh*116/132,dw,dh)}
 c.fillStyle='#19474dcc';c.fillRect(24,22,228,42);c.fillStyle='#f9eed1';c.font='700 18px system-ui';c.fillText(castNames[character]+' / '+actionNames[action],40,49);
}
function tick(t){if(last&&playing)elapsed+=Math.min(.045,(t-last)/1000)*speed;last=t;draw();requestAnimationFrame(tick)}
updateControls();requestAnimationFrame(tick)
</script></body></html>'''
html=html.replace('/*ATLAS_DATA*/null',json.dumps(payload,separators=(',',':')))
page=OUT/'character-studio-preview.html';page.write_text(html,encoding='utf-8')

font_path='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
if Path(font_path).is_file():
 font=ImageFont.truetype(font_path,20);small=ImageFont.truetype(font_path,12)
else:
 font=ImageFont.load_default(size=20);small=ImageFont.load_default(size=12)
board=Image.new('RGB',(1120,1560),'#f8f0e2');d=ImageDraw.Draw(board)
d.text((42,21),'TIDE ISLE / CHARACTER TURNAROUND / 2026',fill='#284852',font=font)
d.line((42,54,1080,54),fill='#a3c4b8',width=2)
for index,name in enumerate(CAST):
 row,col=divmod(index,2);x=42+col*540;y=78+row*360
 d.rounded_rectangle((x,y,x+510,y+333),16,fill='#fffdf4',outline='#c9d2c1',width=2)
 d.text((x+24,y+14),name.upper()+'  /  17 bones  /  idle-walk-run',fill='#274852',font=font)
 im=Image.open(OUT/(name+'.webp')).convert('RGBA')
 for j,k in enumerate([0,1,2,4]):
  spr=im.crop((92*k,0,92*(k+1),132));spr=spr.resize((100,164),Image.Resampling.LANCZOS)
  board.paste(spr,(x+20+j*120,y+56),spr)
  d.text((x+24+j*120,y+220),['FRONT','45 DEG','LEFT','BACK'][j],fill='#7d8d82',font=small)
 for action_idx,label in [(3,'WALK CONTACT'),(11,'RUN CONTACT')]:
  spr=im.crop((0,action_idx*132,92,(action_idx+1)*132)).resize((75,99),Image.Resampling.LANCZOS)
  xx=x+80 if action_idx==3 else x+300
  board.paste(spr,(xx,y+230),spr)
  d.text((xx+78,y+280),label,fill='#67786d',font=small)
board.save(OUT/'crew-turnaround.png',quality=95)

gon=Image.open(OUT/'gon.webp').convert('RGBA')
frames=[]
for phase in range(8):
 spr=gon.crop((92, (1+phase)*132,184, (2+phase)*132))
 image=Image.new('RGBA',(300,300),'#fff5df')
 brush=ImageDraw.Draw(image)
 brush.ellipse((65,260,235,284),fill='#abc5b9');brush.line((0,288,300,288),fill='#816f52',width=7)
 large=spr.resize((140,205),Image.Resampling.LANCZOS)
 image.alpha_composite(large,(80,67));frames.append(image.convert('RGB'))
frames[0].save(OUT/'gon-walk-preview.gif',save_all=True,append_images=frames[1:],duration=120,loop=0,disposal=2,optimize=True)
print('preview',page.stat().st_size,'turnaround', (OUT/'crew-turnaround.png').stat().st_size,'gif',(OUT/'gon-walk-preview.gif').stat().st_size)
