// Render the same field trial in two offline builds. A fixed camera and identical
// crop keep the shoreline and the ruins registered during different attack frames.
const {createCanvas,Path2D}=require('@napi-rs/canvas'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),v2=path.join(root,'gmzh-tide-isle.html'),v1=process.argv[2];
if(!v1)throw Error('Provide the original island HTML path');
function field(file,action,frames){
 let body=fs.readFileSync(file,'utf8').match(/<script>([\s\S]*?)<\/script>/)[1].replace(/attach\(\);\s*$/,'');
 const game=new Function('document','Path2D',body+`
 VW=480;VH=363;let cv=surface(VW,VH);switchC(cv);
 P.x=680;P.y=174;P.zoom=2.34;A=model();A.time=1;
 if(!legal(P.x,P.y))throw Error('invalid start');
 tick(1/60);
 ${action}
 for(let i=0;i<${frames};i++)tick(1/60);
 A.camX=676.5;A.camY=169.7;A.focusTime=0;A.camPunch=0;
 paintWorld();return cv`);
 return game({createElement:()=>createCanvas(1,1)},Path2D)
}
const output=createCanvas(1460,433),ctx=output.getContext('2d');
ctx.fillStyle='#112a36';ctx.fillRect(0,0,1460,433);
for(const [i,[file,action,frames,title]] of [
 [v1,'attack()',5,'上一版　·　念击'],
 [v2,'skill(0)',36,'本版　·　猜猜拳蓄力'],
 [v2,'skill(0)',63,'本版　·　石头命中']
].entries()){
 let x=6+i*484;
 ctx.drawImage(field(file,action,frames),x,64);
 ctx.fillStyle=i?'#ffe1a1':'#c9e1e0';ctx.font='bold 23px "Noto Sans CJK SC",sans-serif';ctx.textAlign='center';
 ctx.fillText(title,x+240,41)
}
fs.mkdirSync(path.join(root,'captures'),{recursive:true});
fs.writeFileSync(path.join(root,'captures','compare.png'),output.toBuffer('image/png'));
