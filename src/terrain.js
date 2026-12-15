// Drawing dimensions are in design pixels. Ten design pixels equal one world unit.
let c;
const ink='#20394a',ivory='#fff3cf',gold='#ffcb57',timber='#753e37',sea='#20637a';
function ell(x,y,w,h,color,a=0){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);c.fill()}
function box(x,y,w,h,color,r=0){c.fillStyle=color;if(r){c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}else c.fillRect(x,y,w,h)}
function stroke(col,width){c.strokeStyle=col;c.lineWidth=width;c.stroke()}
function line(col,w,...a){c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);stroke(col,w)}
function poly(col,...a){c.fillStyle=col;c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.closePath();c.fill()}
function shape(col,s,border,width=1){const p=new Path2D(s);if(col){c.fillStyle=col;c.fill(p)}if(border){c.lineWidth=width;c.strokeStyle=border;c.stroke(p)}}
function ring(x,y,w,h,col,t){c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);stroke(col,t)}
function at(x,y,sx=1,sy=sx,a=0){c.save();c.translate(x,y);if(a)c.rotate(a);c.scale(sx,sy)}
const done=()=>c.restore();
function grad(x,y,u,v,...colors){const g=c.createLinearGradient(x,y,u,v);colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g}
function halo(x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');ell(x,y,r,r,g)}
function shadow(x,y,w,h){ell(x+3,y+2,w*1.05,h*1.07,'#153d4221');ell(x,y,w,h,'#15363740')}
function switchC(cv){let old=c;c=cv.getContext('2d');c.lineCap=c.lineJoin='round';return old}
function label(t,x,y,size,col=ivory,align='center',weight=700,font='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'){
 c.fillStyle=col;c.font=weight+' '+size+'px '+font;c.textAlign=align;c.textBaseline='middle';c.fillText(t,x,y)
}
const tileSize=32,tiles=new Map(),tileLimit=68;
const areas=[[143,197,94],[221,195,85],[104,173,126],[205,162,80],[93,183,115]];
function makeTile(tx,ty){
 const k=tileSize*10,X=tx*tileSize,Y=ty*tileSize,L=2*tileSize+2;
 const cv=surface(k),old=switchC(cv),tmp=surface(L),g=tmp.getContext('2d'),im=g.createImageData(L,L),data=im.data;
 const rand=seed(31357+tx*13963+ty*239003);
 for(let j=0;j<L;j++)for(let i=0;i<L;i++){
   const x=X+(i-.5)/2,y=Y+(j-.5)/2,h=idx(x,y),z=shore[h]/6, b=biome(x,y);
   const patch=sin(.65*x+sin(y*.41))+cos(.58*y+x*.18)+sin(x*.25+y*.37)+sin(x*.138-y*.194);
   let base,light=(rand()-.5)*8+patch*3,dy=z+.25*patch;
   const paving=land[h]&&z>=.7&&harborPaving(x,y);
   if(!land[h]){
     let t=clamp((-z+sin(x*.7+y*1.5)*.4)/14,0,1);
     base=z>-.85?[239,255,225]:z>-1.6?[143,230,201]:[68-48*t,206-70*t,190-19*t];
     light+=sin(y*4+.7*cos(x*.71+y))*(2+4*(1-t));
   }else if(paving){base=paving.color;light*=.65}
   else if(trail[h]){
     base=[245,212,147];light=light*.55+3;
     if(!trail[h-1]||!trail[h+1]||!trail[h-NX]||!trail[h+NX])light-=17
   }else if(dy<4.5||hypot(x-1259,y-560)+patch<34){base=dy<.85?[225,182,118]:dy<1.65?[255,218,147]:[255,232,166]}
   else if(dy<5.45){base=[185,198,96]}
   else{
     base=areas[b];
     if(b===1)light+=sin((x+y*.21)*3.7)*12;
     if(patch>1.45)light+=6;
     if(patch<-1.65)light-=7;
     if(trail[idx(x-1,y)]||trail[idx(x+1,y)]||trail[idx(x,y-1)]||trail[idx(x,y+1)])base=[195,207,107]
   }
   let p=4*(j*L+i);for(let h=0;h<3;h++)data[p+h]=base[h]+light;data[p+3]=255;
 }
 g.putImageData(im,0,0);c.drawImage(tmp,-5,-5,k+10,k+10);
 // Drifts of small brush marks give each meadow a different grain.
 for(let n=0;n<1080;n++){
   let u=rand()*k,v=rand()*k,x=X+u/10,y=Y+v/10,i=idx(x,y),b=biome(x,y);
   if(!land[i]){
     if(rand()<.25)ell(u,v,rand()*10+1,.4+rand()*.9,rand()>.37?'#e0fff04d':'#005e8028');
     if(shore[i]>-6)ell(u,v,rand()*6,1.6,'#ffffefd6');
   }else if(shore[i]>=5&&harborPaving(x,y)){
     if(rand()<.3)ell(u,v,rand()*2.6+.65,.65,'#7f785f40');
   }else if(trail[i]){
     if(rand()<.26){
       const w=rand()*6+1;ell(u,v,w,w*.43,'#ce94585a');ell(u-.6,v-.8,w,w*.34,'#fff0beab')
     }
   }else if(shore[i]<30||hypot(x-1259,y-560)<34){
     ell(u,v,rand()*2.3,1,rand()<.5?'#c8855355':'#ffffcc88')
   }else{
     let color=rand()<.47?'#235c5433':'#feffb44d';
     ell(u,v,rand()*4+.8,rand()*1.1+.3,color,-.22);
     if(rand()<(b===1?.5:.14)){
       let len=rand()*5+3;
       poly(color,u-4,v-len*.7,u,v-1,u-1,v-len,u+1,v-2,u+5,v-len,u+2,v,u-1,v);
       if(b===1)ell(u+2,v-len,1.4,3,'#ffec8c',.3)
     }
     if(rand()<.026){
       for(let j=0;j<4;j++){let xx=u+rand()*15,yy=v+rand()*10;ell(xx,yy,2,1.5,'#38804d');ell(xx,yy-2,1.9,1.9,b===4?'#a2ffe2':j%2?'#fffad9':'#ffcf4c')}
     }
   }
 }
 if(X<404&&X+tileSize>295&&Y<792&&Y+tileSize>689){
   for(const {surface} of harborDistricts)drawPaving(X,Y,surface,(x,y)=>shore[idx(x,y)]>=5&&harborPaving(x,y)===surface)
 }
 if(X<1087&&X+tileSize>1033&&Y<520&&Y+tileSize>466){
   for(let row=Y;row<=Y+tileSize;row++)for(let col=floor(X*10/19)-1;col<=(X+tileSize)*10/19+1;col++){
     const x=col*19+row%2*9,y=row*10,i=idx(x/10,y/10);
     if(!trail[i]||!land[i]||hypot(x-10600,y-4930)>=264)continue;
     const u=x-X*10-8.8,v=y-Y*10-5,colour=sin(x*y+12);
     box(u,v+1,17.8,9,'#c09c718c',2);
     box(u,v,17.8,8.6,colour<-.6?'#f5d6a3':colour>.64?'#ffebc4':'#fce2b0',2);
     box(u+1,v,14,1,'#fff5d2a3')
   }
 }
 c=old;return cv;
}
function drawPaving(X,Y,{color,size:[w,h],joint,light},contains){
 // World-aligned courses allow the same stone to be drawn in either cache tile.
 for(let row=floor(Y*10/h)-1;row*h<=(Y+tileSize)*10+h/2;row++){
  for(let col=floor(X*10/w)-1;col*w<=(X+tileSize)*10+w;col++){
   const x=col*w+(row%2)*w/2,y=row*h;
   if(!contains(x/10,y/10))continue;
   if(!contains((x-w*.38)/10,y/10)||!contains((x+w*.38)/10,y/10))continue;
   const u=x-X*10-w/2,v=y-Y*10-h/2;
   const shade=round(sin(x*y+12)*10+5);
   box(u+.5,v+1.4,w-1,h-1,joint,1.5);
   box(u+.5,v+.35,w-1,h-1.4,`rgb(${color.map(n=>clamp(n+shade,0,255)).join(',')})`,1.5);
   box(u+2,v+.7,w-4,.75,light)
  }
 }
}
function ground(left,top,right,bottom){
 for(let j=floor(top/tileSize);j<=floor(bottom/tileSize);j++)for(let i=floor(left/tileSize);i<=floor(right/tileSize);i++){
   let key=j*100+i,t=tiles.get(key);
   if(!t){t=makeTile(i,j);if(tiles.size>=tileLimit)tiles.delete(tiles.keys().next().value)}
   else tiles.delete(key);
   tiles.set(key,t);c.drawImage(t,i*320,j*320,321.8,321.8)
 }
}
// Uniform bins bound culling work independently of island area.
const bins=new Map();
for(let o of objects){
 let key=floor(o.x/32)+floor(o.y/32)*100;
 if(!bins.has(key))bins.set(key,[]);bins.get(key).push(o)
}
function nearby(left,top,right,bottom){
 let a=[];
 for(let i=floor((left-24)/32);i<=floor((right+24)/32);i++)for(let j=floor((top-40)/32);j<=floor((bottom+44)/32);j++){
  let list=bins.get(i+100*j);if(list)a.push(...list)
 }
 return a
}
