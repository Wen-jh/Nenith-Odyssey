// Same inputs in two HTML builds, captured with a fixed tracking camera and no particle layers.
// Usage: node test/motion-reel.cjs old.html | ffmpeg -f rawvideo -pix_fmt rgba -s 1280x720 -r 30 -i - -pix_fmt yuv420p preview.mp4
const fs=require('node:fs'),path=require('node:path'),{createCanvas,Path2D}=require('@napi-rs/canvas');
const cv=createCanvas(1280,720),ctx=cv.getContext('2d');
const load=file=>{
 const src=fs.readFileSync(file,'utf8').match(/<script>([\s\S]*?)<\/script>/)[1].replace(/attach\(\);\s*$/,'');
 const run=new Function('document','Path2D','cv',src+`
 switchC(cv);
 return {
   reset(n){P={...fresh(),fighter:n,x:389,y:663};A=model();A.dx=1;A.dy=0;A.time=.8},
   key(k){pressKey(k)},up(k){A.keys.delete(k)},
   frame(dt){
    tick(dt/2);tick(dt/2);
    return (P.x-389)*10
   },
   show(){const r=liveRig(A.time);shadow(0,0,24,5);drawHunter(r)}
 }`);
 return run({createElement:()=>createCanvas(1,1)},Path2D,cv)
};
const games=[load(process.argv[2]),load(path.join(__dirname,'../gmzh-tide-isle.html'))];
const ink='#153b40',sun='#f9bc62',paper='#fff3d9',sea='#95d5bf';
function text(str,x,y,size,color,align='left',weight=700){
 ctx.fillStyle=color;ctx.textAlign=align;ctx.font=weight+' '+size+'px "Noto Sans CJK SC",sans-serif';ctx.fillText(str,x,y)
}
function rect(x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
const shots=[
 [0,'小杰','侧跑、收步与四连拳',.4,158,{0:'d',60:'-d',78:'j',142:'-j'}],
 [1,'奇犽','斜向跑动与落雷',.4,132,{0:'d',26:'s',55:'-s',66:'-d',72:'l'}],
 [2,'酷拉皮卡','导向之链与治愈之链',.4,184,{8:'k',84:'l'}],
 [3,'雷欧力','远隔拳与脉冲探查',.4,183,{9:'k',106:'l'}]
];
const total=shots.reduce((s,a)=>s+a[4],0);
let serial=0;
for(const [id,name,desc,speed,frames,keys] of shots){
 games.forEach(g=>g.reset(id));
 for(let j=0;j<frames;j++){
  rect(0,0,1280,720,ink);
  text('潮见岛   /   动作对照',44,57,28,paper);
  text('0'+(id+1)+'    '+name,1236,57,26,sun,'right');
  games.forEach((g,i)=>{
   const cmd=keys[j];if(cmd){if(cmd.startsWith('-'))g.up(cmd[1]);else g.key(cmd)}
   const dist=g.frame(speed/30);
   ctx.save();ctx.translate(28+615*i,86);
   ctx.beginPath();ctx.roundRect(0,0,607,530,18);ctx.clip();
   const sky=ctx.createLinearGradient(0,0,0,452);
   sky.addColorStop(0,i?'#b2e1d3':'#e9dac1');sky.addColorStop(1,paper);
   rect(0,0,607,530,sky);
   ctx.beginPath();ctx.arc(301,282,191,0,Math.PI*2);ctx.fillStyle='#fffbe94a';ctx.fill();
   rect(0,421,607,109,i?'#99ceab':'#d9c59f');
   rect(0,451,607,2,'#294a444a');
   for(let k=0;k<14;k++){
     let x=k*54-(dist*2.67)%54;
     rect(x,469,2,11,'#294a4479')
   }
   text(i?'V1.4    新版':'V1.3    原版',25,44,22,ink);
   ctx.translate(id===3?261:282,450);ctx.scale(2.67,2.67);g.show();ctx.restore()
  });
  text(desc,44,675,28,paper);
  text('同一组输入    /    0.4 × 慢放',1236,674,21,sea,'right',500);
  rect(0,713,1280*(++serial)/total,7,sun);
  const data=cv.data();
  for(let off=0;off<data.length;)off+=fs.writeSync(1,data,off,data.length-off)
 }
}
