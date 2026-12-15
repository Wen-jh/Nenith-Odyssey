const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const pine='#13343d',deep='#102c36ee',cream='#fff2ce',sand='#fece73',muted='#bcdbce';
const serif='"Songti SC","Noto Serif CJK SC","STSong",serif';
let targets=[],compact=false,short=false,atlas=null,mapBounds=null;
function hit(id,name,x,y,w,h,fn,round=false){targets.push({id,name,x:roundHalf(x),y:roundHalf(y),w:roundHalf(w),h:roundHalf(h),fn,round})}
const roundHalf=n=>round(n*2)/2;
function panel(x,y,w,h,r=14,fill=deep,edge='#f4d795'){
 box(x,y+3,w,h,'#102e3442',r);box(x,y,w,h,fill,r);stroke(edge,1.3)
}
function medallion(x,y,r,col=pine,edge=sand){
 ell(x,y+3,r+1,r+1,'#0d242e42');ell(x,y,r,r,col);ring(x,y,r,r,edge,1.8);ring(x,y,r-4,r-4,'#d9f6e43b',1)
}
function compass(x,y,size,a=0){
 at(x,y,size/12,size/12,a);
 poly(sand,0,-12,5,1,0,6,-5,1);poly('#e37c3b',0,-12,0,6,-5,1);
 poly(cream,0,11,-5,1,0,4,5,1);ell(0,1,2,2,pine);done()
}
function bookIcon(x,y){
 at(x,y);shape(null,'M0 -7 Q-5 -11 -12 -9 L-12 8 Q-5 6 0 10 Q5 6 12 8 L12 -9 Q6 -11 0 -7 L0 10',cream,2);line(sand,1.5,4,-7,4,1,6,-1,8,1,8,-8);done()
}
function textButton(id,title,x,y,w,h,fn,primary=false,sz=15){
 panel(x,y,w,h,10,primary?sand:'#224852',primary?'#ffe4af':'#61807e');
 label(title,x+w/2,y+h/2+.5,sz,primary?pine:cream);
 hit(id,title,x,y,w,h,fn)
}
function miniButton(id,x,y,r,fn,name,glyph){
 medallion(x,y,r);if(glyph==='book')bookIcon(x,y);
 else if(glyph==='pause'){for(let h of [-5,5])box(x+h-2,y-8,4.3,16,ivory,2)}
 else if(glyph==='close'){line(cream,2.4,x-6,y-6,x+6,y+6);line(cream,2.4,x+6,y-6,x-6,y+6)}
 else label(glyph,x,y,21,ivory);
 hit(id,name,x-r,y-r,2*r,2*r,fn,true)
}
function atlasImage(){
 if(atlas)return atlas;
 const cv=surface(W,H),old=switchC(cv),im=c.createImageData(W,H),d=im.data;let rand=seed(15753);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  let i=idx(x,y),z=shore[i]/6,k=(x+y*W)*4,b=biome(x,y);
  const paving=land[i]&&z>=1&&harborPaving(x,y);
  let col=land[i]?(paving?paving.color:z<6?[249,211,143]:areas[b]):z> -2?[238,249,200]:z>-8?[99,191,176]:z>-18?[58,164,165]:[42,139,156];
  let f=(rand()-.5)*10+sin(.036*x+.092*y)*4+sin(y*.25+x*.063)*2;
  if(land[i])f+=sin(.041*y+sin(x*.043))*7;
  for(let n=0;n<3;n++)d[k+n]=col[n]+f;d[k+3]=255
 }
 c.putImageData(im,0,0);
 for(let o of objects){
  if(o.kind==='tree'){
   let a=leaves[o.v];ell(o.x+1,o.y,4.8,3.6,a[0]+'99');ell(o.x,o.y-2,4.6,3.7,a[2]);ell(o.x-1,o.y-3,2.8,2.4,a[3])
  }
 }
 for(let [col,w] of [['#ad885d',6],['#fff0b7',4]])for(let p of roads){c.strokeStyle=col;c.lineWidth=w;c.stroke(curve(p))}
 for(let b of bridges){box(b.x-14,b.y-5,28,10,timber);box(b.x-14,b.y-3,28,6,'#ebae67')}
 for(const {x,paint} of harborPiers){box(x-4,781,8,30,'#865d43',1);box(x-3,782,6,26,'#c69766',1);box(x-4,784,8,5,paint)}
 for(let o of objects)if(o.kind==='house'||o.kind==='tower'){
  box(o.x-7,o.y-6,14,10,timber,2);box(o.x-7,o.y-9,14,10,roofs[o.v][2],1)
 }
 for(let i=0;i<1500;i++){
   let x=rand()*W,y=rand()*H;if(shore[idx(x,y)]<-70)ell(x,y,rand()*7,1,'#cffbde5c')
 }
 c=old;atlas=cv;return cv
}
function minimap(x,y,r){
 medallion(x,y,r);
 at(x,y);c.beginPath();c.arc(0,0,r-4,0,TAU);c.clip();
 let size=compact?184:222;const k=2*r/size;
 c.drawImage(atlasImage(),-P.x*k,-P.y*k,W*k,H*k);
 const s=A.target||goal();
 if(s){
  let a=atan2(s.y-P.y,s.x-P.x),d=min(r-11,distance(s,P)*k);
  let xx=cos(a)*d,yy=sin(a)*d;
  ell(xx,yy,6.5,6.5,ink);sparkle(xx,yy,7,gold)
 }
 if(A.route.length){
  c.beginPath();c.moveTo(0,0);for(let q of A.route)c.lineTo((q.x-P.x)*k,(q.y-P.y)*k);stroke('#fff4b1',2.3)
 }
 ell(0,0,9,9,pine);ring(0,0,9,9,cream,1.6);
 compass(0,0,8,atan2(A.dy,A.dx)+PI*.5);
 done();ell(x,y-r+3,9,9,pine);label('N',x,y-r+3,11,cream);
 hit('map','全岛地图 M',x-r,y-r,r*2,r*2,()=>openMenu('map'),true)
}
function statusHUD(){
 const x=compact?10:21,y=compact?12:20,r=compact?23:31,w=compact?155:217,h=compact?48:65;
 panel(x+9,y,w-9,h,14);
 const f=roster[P.fighter];
 faceBadge(P.fighter,x+r,y+h/2,r);
 let u=x+r*2+10,l=w-2*r-22;
 label(f.name,u,y+h*.26,compact?13:18,cream,'left',800,serif);
 label(compact?'换人':f.type,u+l,y+h*.26,compact?10:12,sand,'right',600);
 for(let j=0;j<2;j++){
   let v=y+h*(.5+j*.21);box(u,v,l,compact?5:7,'#061f28',4);
   box(u,v,l*(j?P.energy:P.hp)/100,compact?5:7,j?'#6bd8ed':'#86dd83',4)
 }
 hit('player','切换出战猎人 1–4',x,y,w,h,()=>openMenu('team'));
 const [title,body]=mission(),target=goal(),len=target?round(distance(P,target)):0;
 let v=y+h+(compact?9:13),ww=compact?min(VW-125,184):243,hh=compact?52:68;
 panel(x,v,ww,hh,12,'#15353deb','#c5ae74');
 let tx=x+(compact?29:40);
 compass(x+(compact?16:22),v+hh/2,compact?10:14,A.target?atan2(A.target.y-P.y,A.target.x-P.x)+PI/2:target?atan2(target.y-P.y,target.x-P.x)+PI/2:0);
 label(A.waypoint&&A.route.length?A.waypoint:title,tx,v+hh*.31,compact?13:16,sand,'left');
 label(A.route.length?'停止寻路':body,tx,v+hh*.7,compact?11:13,cream,'left',500);
 if(A.target||target&&body.length<(compact?8:11))label((A.target?round(distance(P,A.target)):len)+' m',x+ww-10,v+hh*.71,compact?10:12,muted,'right',500);
 hit('mission',A.route.length?'停止寻路':'追踪委托 '+title,x,v,ww,hh,follow);
 if(!A.enemy){
  const y0=v+hh+8;
  if(!short)textButton('drill','念能力演练'+(compact?'':'   B'),x,y0,compact?104:133,compact?35:39,practice,false,compact?12:14);
  else textButton('drill','演练',x+ww+7,v,50,hh,practice,false,12);
  if(!short)textButton('guide',compact?'念兽图鉴':'念兽图鉴 V',x+(compact?110:141),y0,compact?81:102,compact?35:39,openGuide,false,compact?12:14);
  else if(VW<420)textButton('guide','图鉴',x,v+hh+6,60,32,openGuide,false,12);
  else textButton('guide','图鉴',x+ww+63,v,50,hh,openGuide,false,12)
 }else{
  if(!compact)moveTag(88,.85);
  linkMeter(x,v+hh+8,compact?151:ww)
 }
 const mr=compact?38:63,mx=VW-mr-(compact?13:22),my=mr+(compact?15:23);
 minimap(mx,my,mr);
 const by=compact?my+mr+28:my+mr+35;
 miniButton('book',mx-24,by,22,()=>openMenu('book'),'猎人手记 I','book');
 miniButton('pause',mx+24,by,22,()=>openMenu('pause'),'暂停与设置 Esc','pause');
 miniButton('canonAtlas',mx,by+52,19,()=>openMenu('canonWorld'),'原作世界航图 Y','◇');
 if(!compact){
  let mid=VW/2;
  at(mid,35);box(-124,-20,248,40,grad(-124,0,124,0,'#14343e00','#14343edc','#13333ede','#14333c00'));
  label(sites[A.area].name,0,0,20,cream,'center',800,serif);sparkle(-66,0,5,sand);sparkle(66,0,5,sand);done()
 }
}
function actionButtons(){
 const right=VW-(compact?44:68),bt=VH-(compact?46:63),r=compact?32:42,d=compact?24:31;
 const f=roster[P.fighter],names=[['石','布'],['迅','雷'],['链','愈'],['拳','波']][P.fighter];
 const step=compact?58:78,row=bt-(compact?66:87);
 const buttons=[
  ['attack','击','J',right,bt,r,attack,A.act?.slot===-1,'#ab4729',f.j],
  ['skill0',names[0],'K',right-step-5,bt,d+2,()=>skill(0),A.act?.slot===0,'#855733',f.k],
  ['skill1',names[1],'L',right-2*step-5,bt,d+2,()=>skill(1),A.act?.slot===1,'#315878',f.l],
  ['sense','凝','G',right-2*step-5,row,d,scan,A.scan>0,'#136979','凝 · 感知'],
  ['hide','绝','Z',right-step-5,row,d,hush,A.quiet,'#304267','绝 · 潜行'],
  ['dash','疾','⇧',right,row,d,dash,A.dashCD>0,'#297863','疾行']
 ];
 for(let [id,name,key,x,y,w,fn,on,col,desc] of buttons){
   if(A.spar&&(id==='sense'||id==='hide'))continue;
   const special=id.startsWith('skill'),cd=special?A.timers[P.fighter][+id.slice(-1)]:0;
   medallion(x,y,w,grad(x,y-w,x,y+w,col,pine),on?'#a4fff6':special?f.aura:cream);
   if(special&&A.links===3&&!cd)ring(x,y,w+3,w+3,sand,2+(reduced?0:sin(A.time*9)));
   if(on)ell(x,y,w-4,w-4,'#69fcca63');
   label(id==="skill0"&&canChangeForm()?"剪":cd>0?cd.toFixed(1):name,x,y+(compact?0:-4),cd>0?w*.55:w*.8,ivory,'center',800,serif);
   if(!compact)label(key,x,y+w*.53,11,sand);
   hit(id,desc+' '+key,x-w,y-w,w*2,w*2,fn,true)
 }
 let text=promptText();
 if(text&&!A.spar&&!A.enemy){
   const w=compact?116:155,u=VW*.5-w/2,v=short&&VW>560?VH-52:compact?VH-191:VH-88;
   panel(u,v,w,40,20,pine);label((compact?'':'R　')+text,VW/2,v+20,compact?13:14,sand);
   hit('interact',text,u,v,w,40,interact)
 }
 if(compact||touchMode){
  const x=A.joy?.x??69,y=A.joy?.y??VH-78;
  ell(x,y,45,45,'#12394756');ring(x,y,44,44,'#fff7dba1',1.6);
  for(let a=0;a<4;a++){at(x,y,1,1,a*PI/2);poly('#fffee4c9',-4,-34,0,-39,4,-34);done()}
  ell(x+(A.joy?.dx||0)*25,y+(A.joy?.dy||0)*25,19,19,'#fff4cfbc')
 }else if(!A.spar){
   let w=min(398,VW-365);
   panel(20,VH-59,w,38,12,'#163440de','#e6d19c88');
   label(w>366?'WASD  移动　·　点击地面寻路　·　M  地图　·　H  帮助':'点击地面移动　·　M  地图　·　H  帮助',20+w/2,VH-40,13,cream,'center',500);
   hit('help','操作帮助 H',20,VH-59,w,38,()=>openMenu('pause'))
 }
 if(A.toast>0&&!(A.enemy&&A.act)){
   const w=min(VW-18,A.message.length*(compact?12:15)+45),y=short?VH-98:compact?max(138,VH*.26):VH*.245;
   panel((VW-w)/2,y,w,36,18,'#12333ef2','#f4d097ab');label(A.message,VW/2,y+18,compact?12:15,ivory)
 }
}
function dowse(){
 if(P.fighter!==2||A.menu!=='map')return;
 const q=closest(caches.filter(a=>!P.seals.includes(a.id)));
 if(!q)return;
 A.dowsing=q;A.selected=q.id;sound('find')
}
function goFromMap(){
 const dest=A.dowsing||sites[A.selected];
 travel(dest,sites[A.selected].name+(A.dowsing?' · 藏印':''))
}
function drawMap(){
 const w=min(VW-18,(VH-132)*1.5,1190),h=w/1.5,x=(VW-w)/2,y=(VH-h)*.5-12,k=w/W;
 mapBounds={x,y,w,h,k};
 panel(x-4,y-4,w+8,h+8,10,pine);c.drawImage(atlasImage(),x,y,w,h);
 const chosen=sites[A.selected],m=goal();
 if(w>=640){
  let u=x+w*.07,v=y+h*.105;
  ring(u,v,28,28,'#f7d693a6',1.3);compass(u,v,32);label('N',u,v-40,12,cream)
 }
 if(A.route.length){
   c.beginPath();c.moveTo(x+P.x*k,y+P.y*k);
   for(let q of A.route)c.lineTo(x+q.x*k,y+q.y*k);stroke('#ffa842',3)
 }
 for(let s of sites){
   let u=x+s.x*k,v=y+s.y*k,highlight=s.id===A.selected,r=w<570?8:10;
   if(highlight){ring(u,v,r+5,r+5,cream,1.8);ell(u,v,r+3,r+3,'#fb9438')}
   ell(u,v,r,r,P.found.includes(s.id)?'#126757':pine);ring(u,v,r,r,highlight?gold:cream,1.4);
   if(m?.id===s.id)sparkle(u,v,r-1,gold);
   else label(w<570?s.glyph:P.found.includes(s.id)?'✓':s.glyph,u,v+.6,w<570?10:12,cream);
   if(w>=570){
    let tw=s.name.length*12+11;
    box(u-tw/2,v+12,tw,19,highlight?sand:'#13343deb',5);
    label(s.name,u,v+21.5,12,highlight?pine:cream)
   }
 }
 if(m&&m.id===undefined){
   const u=x+m.x*k,v=y+m.y*k;
   ell(u,v,8,pine);sparkle(u,v,7,sand)
 }
 let px=x+P.x*k,py=y+P.y*k;
 at(px-7,py-9);poly('#f45533',0,9,-7,-8,7,-8);ell(0,-7,7,7,'#f45533');ring(0,-7,7,7,cream,2);ell(0,-7,2.3,2.3,ivory);done();
 label('潮见岛',x+3,y-30,compact?21:25,ivory,'left',800,serif);
 const finder=P.fighter===2&&P.seals.length<3;
 if(!finder||w>=505)label('已到访  '+P.found.length+' / 14',x+103,y-28,13,sand,'left');
 if(finder){
   const tx=x+w-161;
   textButton('dowse','导向之链  K',tx,y-49,109,36,dowse,!!A.dowsing,13);
   if(A.dowsing){
     const q=A.dowsing,u=x+q.x*k,v=y+q.y*k;
     const scale=clamp(k*1.9,.8,1.45);
     at(u,v,scale);
     ring(0,0,15,15,'#ffdf6b',2.5);
     silverChain(xy(-24,-53),xy(0,0),8,A.time);
     done()
   }
 }
 miniButton('close',x+w-18,y-31,20,closeMenu,'返回','close');
 let v=y+h+18;
 label(chosen.name,x+2,v+8,compact?16:20,sand,'left',800,serif);
 const info=A.dowsing?'抵达后用「凝」取印':round(distance(P,chosen))+' m　'+(trials.some(a=>a.id===chosen.id)?(P.wins.includes(chosen.id)?'试炼已完成':'念兽试炼'):caches.some(a=>a.id===chosen.id)?(P.seals.includes(chosen.id)?'已取得藏印':'藏印线索'):P.found.includes(chosen.id)?'已到访':'待探索');
 label(info,x+2,v+31,compact?11:13,muted,'left',500);
 if(w>670)label(A.dowsing?'链球停在最近的一枚藏印上。':chosen.note,x+w*.51,v+20,14,cream,'center',500);
 textButton('go','前往此处',x+w-(compact?104:134),v-1,compact?104:134,42,goFromMap,true);
 if(VH-h>225)label('点地标选择目的地，再点「前往此处」',VW/2,v+77,13,muted,'center',500)
}
function modalFrame(title,width,height,exit=closeMenu){
 const w=min(width,VW-24),h=min(height,VH-18),x=(VW-w)/2,y=(VH-h)/2;
 panel(x,y,w,h,21,'#14353e');label(title,x+19,y+30,21,sand,'left',800,serif);
 miniButton('close',x+w-28,y+29,20,exit,'返回','close');
 line('#6a8a80',1,x+16,y+58,x+w-16,y+58);return {x,y,w,h}
}
function multiline(str,x,y,w,size,lineHeight){
 let row='';
 for(let ch of str){
  if(c.measureText(row+ch).width>w&&row){label(row,x,y,size,cream,'left',500);row='';y+=lineHeight}
  row+=ch
 }
 label(row,x,y,size,cream,'left',500)
}
function freightMenu(){
 const lead=currentFreightLead(),{x,y,w,h}=modalFrame('白桦驿站 · 核对货签',490,355);
 label('选出和证据相符的货签',x+18,y+78,13,cream,'left',500);
 freightOptions.forEach(({id,title,mark},i)=>{
   const v=y+93+i*44;
   panel(x+18,v,w-36,38,9,'#234851','#63827f');
   label((i+1)+'　'+title,x+30,v+19,14,sand,'left');
   label(mark,x+w-30,v+19,13,cream,'right',500);
   hit('freight-'+id,title+' '+mark,x+18,v,w-36,38,()=>fileFreight(id))
 });
 multiline(A.freightHint||lead.clue,x+20,y+min(243,h-80),w-40,13,19);
 textButton('resume','回卸货台',x+18,y+h-51,w-36,36,closeMenu,true,14)
}
function forestGrooveArt(x,y,cell,slots){
 box(x-cell*2.7,y-cell*2.7,cell*5.4,cell*5.4,'#dfbb88',5);
 for(let i=-2;i<=2;i++){
   line('#9f7a58',.65,x+i*cell,y-cell*2.35,x+i*cell,y+cell*2.35);
   line('#9f7a58',.65,x-cell*2.35,y+i*cell,x+cell*2.35,y+i*cell)
 }
 for(const [u,v] of slots){
   const a=x+u*cell,b=y+v*cell;
   ell(a,b,3.7,3.7,'#313835')
 }
}
function forestWorkshopMenu(){
 const {x,y,w,h}=modalFrame('作坊 · 比对刻槽',510,325);
 multiline(A.forestHint||'先转拓片，再选刻口对得上的样板。',x+18,y+77,w-36,13,17);
 const cy=y+118;
 forestGrooveArt(x+w/2,cy+7,11,turnedForestRubbing(A.forestTurn));
 textButton('rubbingLeft','向左转',x+18,cy-13,81,35,()=>turnForestRubbing(-1),false,13);
 textButton('rubbingRight','向右转',x+w-99,cy-13,81,35,()=>turnForestRubbing(1),false,13);
 label('料片拓印',x+w/2,cy+49,12,sand);
 const pitch=(w-36)/3,top=y+min(h-115,186);
 forestTools.forEach(({name,slots},i)=>{
   const u=x+18+pitch*i,center=u+(pitch-7)/2;
   panel(u,top,pitch-7,104,9,'#234851','#63827f');
   forestGrooveArt(center,top+36,8,slots);
   label((i+1)+' · '+name,center,top+80,14,cream);
   hit('workshopTool'+i,name,u,top,pitch-7,104,()=>checkForestRubbing(i))
 })
}
function fogRelayReadMenu(){
 const {x,y,w,h}=modalFrame('主路岔口 · 验看灯号',470,270);
 const ready=A.fogReadTime>=fogRelayEnd;
 const lit=fogRelayLit(A.fogReadTime-fogRelayLead);
 const cy=y+117;
 multiline(A.fogReadHint||'观察三次亮灭，选出你看到的顺序。',x+18,y+77,w-36,14,19);
 medallion(x+w/2-23,cy,16,lit?sand:'#234851',lit?cream:'#63827f');
 label(lit?'亮':'灭',x+w/2+15,cy,15,lit?cream:muted);
 if(ready){
   textButton('fogRelayReplay','重看灯号',x+w/2-51,cy+26,102,33,()=>replayFogRelay(),false,13);
   const bw=(w-48)/3;
   fogSignals.forEach((signal,i)=>textButton('fogRelayRead'+i,(i+1)+' · '+signal,x+18+i*(bw+6),y+h-59,bw,41,()=>readFogRelay(i),false,13))
 }else label('灯号播放中',x+w/2,y+h-38,14,muted)
}

// The hunter journal distinguishes firsthand observations, statements and deductions.
// All buttons work in desktop browsers and simulated touch hit targets.
function worldFieldGuideMenu(){
 const {x,y,w,h}=modalFrame('潮见岛 · 非原作调查测试区',550,515,()=>openMenu('book'));
 const index=(A.worldPage+worldRegions.length)%worldRegions.length;
 const region=worldRegions[index],all=worldRegionSurvey(region.id);
 const narrow=h<415,selectedIndex=Math.min(A.worldSurveyStep||0,all.length-1);
 const selected=all[selectedIndex],now=worldCondition();
 const next=()=>{A.worldPage=(index+1)%worldRegions.length;A.worldSurveyStep=0;sound('menu')};
 const prev=()=>{A.worldPage=(index+worldRegions.length-1)%worldRegions.length;A.worldSurveyStep=0;sound('menu')};
 textButton('regionPrev','◀',x+14,y+65,46,33,prev,false,16);
 label(region.id+' · '+region.name,x+w/2,y+81,Math.min(17,w/21),sand,'center',800,serif);
 textButton('regionNext','▶',x+w-60,y+65,46,33,next,false,16);
 label('第 '+(index+1)+'/8 区 · '+(P.world.visited.includes(region.id)?'已踏足':'尚未到访'),x+18,y+118,12,muted,'left',500);
 label(now.phase+' '+now.time+' · '+now.tide+' · '+now.weather,x+w-17,y+118,12,muted,'right',500);
 if(!narrow){
   multiline(region.tone,x+18,y+149,w-36,13,19);
   label('观察资料 '+P.world.observed.length+'/'+worldSurveys.length+'　·　事实 / 口述 / 推论独立记载',x+18,y+179,12,sand,'left',500)
 }else{
   label('观察资料 '+P.world.observed.length+'/'+worldSurveys.length+'　·　现场调查',x+18,y+151,12,sand,'left',500)
 }
 const start=narrow?y+162:y+191,rowHeight=narrow?42:79,rowGap=narrow?5:10;
 all.forEach((s,i)=>{
   const done=P.world.observed.includes(s.id),active=i===selectedIndex;
   const top=start+i*(rowHeight+rowGap);
   panel(x+16,top,w-32,rowHeight,9,active?'#264f53':'#1b3f47',active?sand:'#567a72');
   label((done?'✓ ':'◇ ')+s.title,x+26,top+(narrow?15:21),narrow?13:15,done?'#a4e5ae':cream,'left',650);
   label(WORLD_DATA.evidence_semantics[s.evidence_type],x+w-26,top+(narrow?15:21),11,sand,'right',500);
   if(!narrow)multiline(done?s.finding:s.hint,x+26,top+42,w-52,12,17);
   hit('worldSurveyChoice'+i,s.title,x+16,top,w-32,rowHeight,()=>{A.worldSurveyStep=i;sound('menu')})
 });
 if(narrow)label(P.world.observed.includes(selected.id)?'已归档 '+selected.journal_tag:'条件：'+worldModes[selected.required_nen]+' · 到现场观察',x+18,y+h-114,12,cream,'left',500);
 const actionTop=y+h-100,bw=(w-42)/2;
 textButton('worldRoute','追踪观察点',x+14,actionTop,bw,36,()=>worldTravel(selected.id),true,13);
 textButton('worldSurvey','现场记录 F',x+28+bw,actionTop,bw,36,()=>worldSurvey(selected.id),false,13);
 textButton('worldReportOpen',P.world.report?'查看提交结果':'提交调查报告',x+14,y+h-55,bw,38,()=>openMenu('fieldReport'),false,13);
 textButton('worldBack','返回手记',x+28+bw,y+h-55,bw,38,()=>openMenu('book'),false,13);
}
function worldFieldReportMenu(){
 const {x,y,w,h}=modalFrame('调查报告 · 势力与后果',530,350,()=>openMenu('fieldGuide'));
 const seen=P.world.observed.length;
 const rep=P.world.reputation;
 const stat=worldFactions.map(f=>f.name+' '+rep[f.id]);
 label('现场观察 '+seen+'/'+worldSurveys.length+'　·　提交门槛至少 5 条，含事实和口述',x+17,y+82,13,sand,'left');
 multiline(stat.slice(0,3).join('　'),x+17,y+116,w-34,13,22);
 multiline(stat.slice(3).join('　'),x+17,y+153,w-34,13,22);
 if(P.world.report){
  const report=worldReportById[P.world.report];
  multiline('已提交：'+report.title+'。'+report.response,x+18,y+205,w-36,14,22);
  textButton('worldReturn','返回调查档案',x+16,y+h-57,w-32,39,()=>openMenu('fieldGuide'),true,14);
 }else{
  multiline('报告只能提交一次。提交港务或林野将改变双方信任。没有充分证据时，先去现场核对。',x+18,y+207,w-36,13,19);
  const bw=(w-47)/2;
  textButton('reportPort','交港务公所',x+15,y+h-58,bw,40,()=>worldReport('port'),true,13);
  textButton('reportWarden','交林野守护者',x+30+bw,y+h-58,bw,40,()=>worldReport('wardens'),false,13)
 }
}
// The original Hunter world is the project destination; the older island is
// a separately labelled playable mechanics sandbox. These canvases never
// invent official world coordinates or claim unfinished scenes are playable.
function canonWorldMenu(){
 const {x,y,w,h}=modalFrame('H×H · 原作世界航图',640,530);
 const index=((A.canonPage||0)+canonChapters.length)%canonChapters.length;
 const ch=canonChapterAt(index),places=canonChapterPlaces(index),small=h<430||w<420,shortScreen=h<430;
 const prev=()=>{A.canonPage=(index+canonChapters.length-1)%canonChapters.length;A.canonPlace=0;sound('menu')};
 const next=()=>{A.canonPage=(index+1)%canonChapters.length;A.canonPlace=0;sound('menu')};
 textButton('canonPrev',w<420?'◀':'◀ 上一篇',x+14,y+64,w<420?48:88,35,prev,false,12);
 textButton('canonNext',w<420?'▶':'下一篇 ▶',x+w-(w<420?62:102),y+64,w<420?48:88,35,next,false,12);
 label('第 '+(index+1)+' / '+canonChapters.length+' 篇'+(w<420?'':' · 原作世界资料导航'),x+w/2,y+83,12,muted,'center',500);
 label(ch.title,x+w/2,y+119,Math.min(w<390?16:20,w/17),sand,'center',800,serif);
 label(ch.id==='departure'?'已开放鲸鱼岛序章 · 房屋与道路为游戏化补全':'已核对原作资料 · 对应可玩地图尚未制作',x+w/2,y+150,small?11:13,'#b8daca');
 if(small){
  multiline(ch.short,x+19,y+179,w-38,12,19);
  label('原作地点',x+19,y+225,13,sand,'left',700);
  multiline(places.length?places.map(p=>p.name).join(' · '):'此篇暂不指定未经核实的固定地点',x+19,y+248,w-38,12,18);
  if(!shortScreen){
   label('场景目标',x+19,y+301,14,sand,'left',700);
   multiline(ch.goal,x+19,y+328,w-38,12,19);
   label('原作规则',x+19,y+386,13,sand,'left',700);
   multiline(ch.canon_rule,x+19,y+411,w-38,12,18);
  }
  if(shortScreen)label('模式：原作优先 / 不接入旧岛坐标',x+19,y+h-110,11,muted,'left',500);
 }else{
  multiline(ch.short,x+23,y+191,w-46,15,25);
  label('场景制作目标',x+23,y+246,15,sand,'left',700);
  multiline(ch.goal,x+23,y+276,w-46,13,22);
  label('原作世界规则',x+23,y+337,15,sand,'left',700);
  multiline(ch.canon_rule,x+23,y+364,w-46,13,22);
  label('主要地点：'+(places.length?places.map(p=>p.name).join('、'):'未固定'),x+23,y+418,13,cream,'left',500);
  label('资料来源：'+canonSourceNames(ch.source_ids),x+23,y+446,11,muted,'left',500);
 }
 const bw=(w-43)/2;
 textButton('canonPlaces','查看地点档案',x+14,y+h-56,bw,39,()=>{A.canonPlace=0;openMenu('canonPlace')},true,13);
 textButton('canonSandbox',whaleActive?'返回鲸鱼岛':'返回旧岛测试区',x+27+bw,y+h-56,bw,39,closeMenu,false,13);
 if(ch.id==='departure')textButton('canonEnterWhale','▶ 进入鲸鱼岛可玩序章',x+14,y+h-102,w-28,36,()=>canonTryEnter('whale_island'),true,13);
}
function canonPlaceMenu(){
 const {x,y,w,h}=modalFrame('原作地点 · 资料核对',590,465,()=>openMenu('canonWorld'));
 const index=((A.canonPage||0)+canonChapters.length)%canonChapters.length;
 const ch=canonChapterAt(index),places=canonChapterPlaces(index),small=h<420;
 const point=places.length?places[((A.canonPlace||0)+places.length)%places.length]:null;
 if(!point){
  label(ch.title,x+w/2,y+102,17,sand,'center',700,serif);
  multiline('本篇还没有通过来源核对的固定地图坐标。不能为了填满世界地图而编造官方地点。',x+21,y+147,w-42,small?13:15,23);
 }else{
  const idx=((A.canonPlace||0)+places.length)%places.length;
  label(point.name,x+w/2,y+111,20,sand,'center',800,serif);
  label('第 '+(idx+1)+' / '+places.length+' 处 · '+canonInfoStatus(point),x+w/2,y+143,12,muted,'center',500);
  if(places.length>1){
   textButton('canonPlacePrev','◀',x+18,y+93,42,33,()=>{A.canonPlace=(idx+places.length-1)%places.length},false,15);
   textButton('canonPlaceNext','▶',x+w-60,y+93,42,33,()=>{A.canonPlace=(idx+1)%places.length},false,15);
  }
  multiline(point.description,x+21,y+184,w-42,small?13:15,22);
  label('场景状态：'+canonInfoStatus(point),x+21,y+(small?244:257),small?11:13,sand,'left',500);
  if(!small)label('原作地图：未确立可核对的精确坐标',x+21,y+279,12,muted,'left',500);
  if(!small){
   label('通行与世界规则',x+21,y+311,14,sand,'left',700);
   multiline(point.travel_constraint,x+21,y+336,w-42,13,21);
   label('资料来源：'+canonSourceNames(point.source_ids),x+21,y+h-108,12,muted,'left',500);
  }else{
   multiline(point.travel_constraint,x+21,y+269,w-42,12,19);
  }
 }
 const bw=(w-42)/2;
 textButton('canonPlaceBack',canonSceneReady(point)?'▶ 进入鲸鱼岛':'返回篇章',x+14,y+h-58,bw,39,()=>canonSceneReady(point)?canonTryEnter(point.id):openMenu('canonWorld'),true,13);
 textButton('canonPlaceExit',whaleActive?'继续鲸鱼岛':'继续旧岛测试区',x+28+bw,y+h-58,bw,39,closeMenu,false,13);
}
function modal(){
 if(whaleActive&&A.menu.startsWith('whale'))return whaleModal();
 box(0,0,VW,VH,'#0b242fc4');
 if(A.menu==='map')return drawMap();
 if(A.menu==='canonWorld')return canonWorldMenu();
 if(A.menu==='canonPlace')return canonPlaceMenu();
 if(A.menu==='fieldGuide')return worldFieldGuideMenu();
 if(A.menu==='fieldReport')return worldFieldReportMenu();
 if(A.menu==='guide')return guideMenu();
 if(A.menu==='result')return sparResults();
 if(A.menu==='team')return teamMenu();
 if(A.menu==='freight')return freightMenu();
 if(A.menu==='forestWorkshop')return forestWorkshopMenu();
 if(A.menu==='fogRelayRead')return fogRelayReadMenu();
 if(A.menu==='fogShiftPlan'){
   const {x,y,w,h}=modalFrame('雾班交接 · 今夜路线',490,267);
   multiline('主路绕行   到岔口挂牌，南坡留待白班检修。',x+18,y+91,w-36,15,20);
   multiline('加固南坡   领楔钉补牢桩脚，保留南坡近路。',x+18,y+146,w-36,15,20);
   const bw=(w-46)/2;
   textButton('fogShiftDivert','1 · 主路绕行',x+18,y+h-59,bw,41,()=>chooseFogShift('divert'),true);
   textButton('fogShiftRepair','2 · 加固南坡',x+w/2+5,y+h-59,bw,41,()=>chooseFogShift('repair'));return
 }
 if(A.menu==='fogSignal'){
   const {x,y,w,h}=modalFrame('白鹿潭 · 石台信标',460,250);
   multiline('转动灯罩发信。选岚交代的三拍灯号。',x+20,y+84,w-40,15,22);
   const bw=(w-48)/3;
   fogSignals.forEach((signal,i)=>textButton('fogSignal'+i,(i+1)+' · '+signal,x+18+i*(bw+6),y+h-59,bw,41,()=>chooseFogSignal(i),false,13));
   return
 }
 if(A.menu==='northDepart'){
  const {x,y,w,h}=modalFrame('北道护送 · 选择路线',490,295);
  multiline('苔阶送药　榆提着一只药箱走石阶，先给伤员换药。整车补给留在坡脚。',x+20,y+88,w-40,15,23);
  multiline('土路随车　带着药箱、棉布和药瓶一起走土路。车速慢，跟在车旁。',x+20,y+153,w-40,15,23);
  const bw=(w-46)/2;
  textButton('northFoot','1 · 苔阶送药',x+18,y+h-58,bw,41,()=>chooseNorthRoad('foot'),true);
  textButton('northCart','2 · 土路随车',x+w/2+5,y+h-58,bw,41,()=>chooseNorthRoad('cart'));return
 }
 if(A.menu==='forestChoice'){
  const {x,y,w,h}=modalFrame('苔光林 · 倒挂的路签',492,320);
  multiline('指向旧沟的木牌被重新削过。扶正可当场恢复引路，但会擦掉改签时留下的痕迹。',x+20,y+90,w-40,15,22);
  multiline(P.licenseCase.evidence?'料片和原签可一并封存。巡林员暂改走外侧主路。':'先用「凝」找痕迹，再取回料片，才有足够物证封存。',x+20,y+167,w-40,15,22);
  const bw=(w-46)/2;
  textButton('forestRepair','1 · 恢复路签',x+18,y+h-58,bw,41,()=>chooseForestCase('repaired'),true);
  textButton('forestSeal','2 · 封存假签',x+w/2+5,y+h-58,bw,41,()=>chooseForestCase('sealed'));return
 }
 if(A.menu==='licenseCase'){
  const aidOpen=northAidOpen();
  const {x,y,w,h}=modalFrame(aidOpen?'北道医棚 · 救援手记':'协会委托 · 倒挂的路签',490,305,()=>openMenu('book'));
  if(aidOpen){
    const rescue=fogRescueCase();
    const shiftDesk=rescue?.relay==='filed',dest=shiftDesk?fogShiftDestination(rescue.shift):fogRescueDestination();
    multiline(dest.name,x+21,y+90,w-42,15,20);
    multiline(fogRescueNote(),x+21,y+130,w-42,14,21);
    const bw=(w-46)/2;
    if(rescue?.phase==='treated'){
      textButton('fogRescueRoute','前往石台发灯号',x+18,y+h-58,bw,41,
        ()=>trackFogRescue({point:fogRescueSites.beacon,name:'前往石台发信号'}),true);
      textButton('fogRopeRoute',rescue.anchors?'回岚身边扶行':'前往查验安全绳',x+w/2+5,y+h-58,bw,41,
        ()=>trackFogRescue(rescue.anchors?fogRescueDestination(rescue):{point:fogRescueSites.rope,name:'前往查验安全绳'}));
    }else{
      if(rescue?.phase==='reported'&&!rescue.relay)
        textButton('fogRelayRoute','前往石台复检',x+18,y+h-58,bw,41,()=>trackFogRescue(fogRelayDestination(null)),true);
      else if(shiftDesk)
        textButton('fogShiftRoute',rescue.shift?.patrol==='filed'?'查看雾班记录':rescue.shift?.filed?'追踪雾班试走':rescue.shift?'追踪雾班交接':'前往值夜桌',x+18,y+h-58,bw,41,()=>trackFogRescue(dest),true);
      else textButton('fogRescueRoute',rescue?.relay?'追踪复检':'追踪救援',x+18,y+h-58,bw,41,trackFogRescue,true);
      textButton('northRoadRoute','前往医棚休整',x+w/2+5,y+h-58,bw,41,trackNorthRoad)
    }
    return
  }
  const {phase,read,trace,evidence,result}=P.licenseCase;
  multiline(forestCaseText(),x+21,y+90,w-42,15,20);
  const note=forestAuditVisible()?P.licenseCase.revisit==='filed'?'旧便道公告已张贴，北道照常开放。原案处置：'+forestOutcomes[result].name+'。':
    (result==='repaired'?'巡林日志':'作坊勘验联')+'已取得。料账'+(P.licenseCase.audit.ledger?'已核对':'待核对')+'，地桩'+(P.licenseCase.audit.support?'已核对':'待核对')+'。':
    phase==='closed'&&forestCanTrack()?result==='repaired'?'岔口恢复通行后，榆要重新查验北道的两处路标。':'带封存料片去琥珀市集，用作坊样板核验刻槽。':
    result?forestOutcomes[result].report:evidence?'西侧料片已能和原签新槽拼合。可封存交给协会。':
    trace?'念痕指向路签西侧的泥地。':read?'可当场扶正路签，或先为协会查清篡改的手法。':'晴帆港北路口的协会告示上贴着这份委托。';
  multiline(note,x+21,y+130,w-42,14,21);
  const north=northRoadCase();
  if(north){
    textButton('northRoadRoute',northRoadDestination().name,x+18,y+h-58,w-36,41,trackNorthRoad,true);return
  }
  const track=forestCanTrack();
  textButton('forestRoute',track?forestCaseDestination().name:'继续探索',x+18,y+h-58,w-36,41,track?trackForestCase:closeMenu,true);return
 }
 if(A.menu==='examDispatch'){
  const {x,y,w,h}=modalFrame('南桥送签 · 领签处',480,290);
  multiline('原封直送　领签后 '+examRushLimit+' 秒内到南桥西桥头交签。沿东南小路走。',x+20,y+88,w-40,15,22);
  multiline('北路换封　先在北路换封台验印，再带副封签去交验。无时限。',x+20,y+153,w-40,15,22);
  const bw=(w-46)/2;
  textButton('examDirect','1 · 原封直送',x+18,y+h-58,bw,41,()=>chooseExamDelivery('direct'),true);
  textButton('examRelay','2 · 北路换封',x+w/2+5,y+h-58,bw,41,()=>chooseExamDelivery('relay'));return
 }
 if(A.menu==='exam'){
  const passed=P.exam.phase==='passed';
  const courseDone=echoUnlocked();
  const echoDone=!!P.exam.echo.result;
  const pairDone=P.exam.pair==='passed';
  const licensed=P.exam.licensed;
  const {x,y,w,h}=modalFrame(passed?'猎人考试 · 考务记录':'猎人考试 · 岛上预选',472,320,()=>openMenu('book'));
  multiline(examText(),x+22,y+92,w-44,15,23);
  if(P.exam.phase==='search'){
   multiline('带回任一枚考印即可交卷。辨痕线用「凝」查石碑。守约线较短，要一路保持「绝」，在中途旗验记。',x+22,y+123,w-44,14,21);
   const bw=(w-46)/2;
   textButton('examTrace','走辨痕线',x+18,y+h-109,bw,39,()=>selectExamRoute('trace'),P.exam.route==='trace');
   textButton('examOath','走守约线',x+w/2+5,y+h-109,bw,39,()=>selectExamRoute('oath'),P.exam.route==='oath');
  }else{
   const route=P.exam.seal==='oath'?'守约':'辨痕';
   const details=echoDone?pairDone?licensed?'岛内实务资格已登记，正式猎人执照需协会认可。':'三场成绩已入册。回晴帆港北路登记实务资格。':'双印考场在白桦驿站南侧。与阿禾分别踩赭印和青印，第二组须用「绝」。':
     courseDone?P.exam.echo.clue?'听石牌念痕：'+echoMarks+'。':P.exam.echo.read?'到阵心开始。也可用「凝」拓下三道震波的顺序。':'下一场在回声石阵西坪。先到听石牌查看规则。':
     P.exam.reported?'原封直送须在时限内交签。北路换封可先验印再交签。':passed?'预选 · '+route+'。在出港北路的考务牌报到。':'带回一枚考印即可交卷。';
   multiline(details,x+22,y+126,w-44,14,21);
   if(courseDone)multiline('预选 '+route+' · 第一场 '+examResults[P.exam.delivery],x+22,y+188,w-44,13,20);
   if(echoDone)multiline('第二场 '+echoResults[P.exam.echo.result]+(pairDone?' · 第三场 双印同验':''),x+22,y+212,w-44,13,20)
  }
  const inCourse=A.examRush>0||A.echoTrial;
  textButton('examRoute',licensed?'查看持照委托':inCourse?'返回考场':examDestination().name,x+18,y+h-58,w-36,41,
    licensed?()=>openMenu('licenseCase'):inCourse?closeMenu:trackExam,true);return
 }
 if(A.menu==='caseNotes'){
  const {x,y,w,h}=modalFrame('白鹿失踪案 · 手记',530,340,()=>openMenu('book'));
  const {phase,notes,ending,revisited,freight,harbor}=P.deerCase;
  const revisit=phase==='closed'?deerRevisits[ending]:null;
  const lead=currentFreightLead();
  const destination=currentFreightDestination();
  const order=currentHarborOrder();
  const copy=order?[
   destination.item,harbor==='pending'?'把物证交给晴帆港的领航员澄。':order.title,harbor==='pending'?'':harborNote()
  ].filter(Boolean):destination?[
   lead.filed,freight.confirmed?destination.item:destination.hint,freight.confirmed?destination.report:''
  ].filter(Boolean):lead?[
   revisit.lead,freight.clue?lead.clue:lead.search,freight.filed?lead.filed:freight.clue?'到卸货台东侧对照三张货签。':''
  ].filter(Boolean):ending?[
   deerEndings[ending][0],deerEndings[ending][1],revisit?revisit.hint:'回晴帆港向澄交付。'
  ]:phase==='offer'?['找晴帆港的领航员澄。']:phase==='unseal'?['桥铃的念偶已散开。到篷车旁解开念笼。']:[
   ...Object.entries(deerEvidence).filter(([key])=>notes.includes(key)).map(([,note])=>note[1]),
   knowsDeerCart(notes)?'草垛后可用「绝」监听买家，篷车前可拦车救鹿。买家亮出货签后，车会先离开。':'可用「凝」查桥铃，也可调查桥西车辙，再问磨坊的麦婆婆。'
  ];
  copy.forEach((row,i)=>{
   sparkle(x+24,y+87+i*47,5,sand);multiline(row,x+38,y+86+i*47,w-55,w<395?13:15,19)
  });
  textButton('caseReturn','返回手记',x+18,y+h-58,(w-46)/2,41,()=>openMenu('book'));
  const track=revisit&&!revisited;
  const inspect=lead&&!freight.confirmed;
  const buttonText=order?harborDestination().button:inspect?(destination?'前往现场':'前往查验'):track?'前往回访':'继续探索';
  textButton('resume',buttonText,x+w/2+5,y+h-58,(w-46)/2,41,order?trackHarborCase:inspect?trackFreight:track?trackDeerRevisit:closeMenu,true);return
 }
 if(A.menu==='talk'){
  const {title,body,reward}=A.dialog,{x,y,w,h}=modalFrame(title,472,265);
  label('',x,y,15,cream,'left',500);multiline(body,x+21,y+87,w-42,15,26);
  if(reward){sparkle(x+28,y+h-86,9,sand);label(reward,x+47,y+h-86,15,sand,'left')}
  textButton('continue','继续探索',x+18,y+h-62,w-36,44,closeMenu,true);
  return
 }
 if(A.menu==='book'){
  let {x,y,w,h}=modalFrame('猎人手记',510,487);
  const showExam=examUnlocked(),showLicense=!!P.licenseCase;
  const extra=Number(showExam)+Number(showLicense);
  const tight=h<425, step=(h-135)/(8+extra);
  if(!tight&&w>410){at(x+w-51,y+151,.56);drawHunter(hunterRig(P.fighter,A.time),P.coat);done()}
  const rows=[['白鹿委托',P.deerCase?.ending?deerEndings[P.deerCase.ending][0]:P.stage===5&&!deerCaseActive()?'已获指定卡 · 白鹿之约':mission()[1]],
   ['岛屿踏查',P.found.length+' / 14　地标'],['林间藏印',P.seals.length+' / 3　'+(w<392?'用凝探查':'镜湖、雾松祠与灯塔')],
   ['念兽试炼',P.wins.length+' / 3　'+(w<392?'遗迹与石阵':'遗迹、赤枫台地与石阵')]];
  if(showExam)rows.push([P.exam.phase==='passed'?'猎人考试':'预选考试',examText()]);
  if(showLicense)rows.push(['持照委托',forestCaseText()]);
  rows.forEach(([a,b],i)=>{
   label(a,x+21,y+70+step*(.5+i),14,sand,'left');
   label(b,x+103,y+70+step*(.5+i),w<392?12:14,cream,'left',500)
  });
  if(showExam)hit('examNotes',P.exam.phase==='passed'?'猎人考试手记':'预选考试手记',x+15,y+70+step*4,w-30,step,()=>openMenu('exam'));
  if(showLicense)hit('licenseCaseNotes','持照委托手记',x+15,y+70+step*5,w-30,step,()=>openMenu('licenseCase'));
  if(P.deerCase){
   const h0=step*.88,ey=y+70+step*.5-h0/2;
   label('查看 →',x+w-(w>410&&!tight?112:20),ey+h0/2,12,muted,'right',500);
   hit('caseNotes','白鹿委托手记',x+15,ey,w-30,h0,()=>openMenu('caseNotes'))
  }
  label('旅装',x+20,y+70+step*(4.55+extra),16,cream,'left');
  label('完成委托、藏印、试炼依次解锁',x+w-18,y+70+step*(4.55+extra),w<380?10:12,muted,'right',500);
  const bw=(w-50)/4;
  ['原装','靛蓝','朱红','金麦'].forEach((name,i)=>{
   let u=x+16+i*(bw+6),v=y+69+step*(5.1+extra),hh=step*2.1;
   panel(u,v,bw,hh,10,P.coat===i?'#31595b':'#0f2d37',P.coat===i?sand:'#456260');
   if(hh>=55){ell(u+bw/2,v+hh*.33,11,11,Hcol(P.fighter,i));ring(u+bw/2,v+hh*.33,10,10,coats[i][2],2)}
   label(unlocked(P,i)?name:'未解锁',u+bw/2,v+hh*(hh<55?.51:.73),13,unlocked(P,i)?cream:muted);
   hit('coat'+i,name+'旅装',u,v,bw,hh,()=>{if(unlocked(P,i)){P.coat=i;saveGame();sound('menu')}else{A.focus=i}})
  });
  if(A.focus&& !unlocked(P,A.focus))label(['','交付白鹿委托后解锁','集齐三枚藏印后解锁','通过三场念兽试炼后解锁'][A.focus],VW/2,y+h-72,12,sand);
  const bw4=(w-62)/4;
  textButton('canonOpen','原作世界 Y',x+14,y+h-58,bw4,41,()=>openMenu('canonWorld'),true,11);
  textButton('worldOpen','旧版调查 U',x+24+bw4,y+h-58,bw4,41,()=>openMenu('fieldGuide'),false,11);
  textButton('openmap','旧岛地图',x+34+bw4*2,y+h-58,bw4,41,()=>openMenu('map'),false,11);
  textButton('resume','继续探索',x+44+bw4*3,y+h-58,bw4,41,closeMenu,false,11);return
 }
 if(A.menu==='reset'){
   let {x,y,w,h}=modalFrame('重新启程',410,218);
   label('当前岛屿进度会被新旅程替换。',VW/2,y+95,15,ivory);
   textButton('back','取消',x+17,y+h-64,(w-44)/2,43,()=>openMenu('pause'),true);
   textButton('confirm','重新开始',x+w/2+5,y+h-64,(w-44)/2,43,()=>{P=fresh();A=model();saveGame()});return
 }
 const {x,y,w,h}=modalFrame('歇一歇',470,470),s=(h-163)/6.25;
 const rows=[['移动','WASD / 左侧摇杆 / 点击地面'],['追踪','点左上委托带路，再点一次停止'],['念能力','G 凝查足迹　Z 绝隐去气息'],['战斗','长按 J 连击　K / L 能力　Shift 疾行'],['猎人','1–4 换人　B 演练　V 图鉴'],['调查','Y 原作世界　U 旧岛调查　I 手记']];
 rows.forEach(([a,b],i)=>{
  label(a,x+17,y+59+(i+.6)*s,w<384?12:14,sand,'left');
  label(b,x+(w<384?74:100),y+59+(i+.6)*s,w<384?12:14,cream,'left',500)
 });
 label(storageOK?'进度已保存在当前浏览器':'无法存档，请允许本地存储',VW*.5,y+h-119,12,storageOK?muted:sand,'center',500);
 const bw=(w-48)/3;
 textButton('sound',P.sound?'音效开':'音效关',x+16,y+h-100,bw,39,()=>{P.sound=!P.sound;sound('menu');saveGame()},false,13);
 textButton('scale','视距 '+round(100/P.zoom)+'%',x+24+bw,y+h-100,bw,39,()=>{P.zoom=P.zoom===1?.8:P.zoom<1?1.28:1;saveGame()},false,13);
 textButton('restart','重开',x+32+bw*2,y+h-100,bw,39,()=>openMenu('reset'),false,13);
 textButton('resume','继续旅程',x+16,y+h-54,w-32,39,closeMenu,true)
}
function paint(){
 targets=[];mapBounds=null;compact=VW<770||VH<550;short=VH<445;
 if(whaleActive){whalePaint();if(A.menu)modal();else whaleHUD();return}
 paintWorld();
 worldAtmosphere();
 if(A.menu)modal();
 else if(A.down||A.result){
   const p=A.down?1.38-A.down:A.elapsed;
   box(0,0,VW,VH,'rgba(10,24,45,'+(.55*ramp(p,.55,1.3))+')');
   if(p>.55)label(A.result==='won'?'对练胜利':'体力耗尽',VW/2,VH*.28,25,cream,'center',800,serif)
 }else if(A.drill)drillHUD();
 else if(A.spar)sparHUD();
 else{statusHUD();actionButtons()}
}
let touchMode=false;
function pressKey(key,repeat=false){
 const k=key.toLowerCase();
 if(repeat)return;
 if(whaleActive&&!['canonWorld','canonPlace'].includes(A.menu)&&whaleKey(k))return;
 if(A.menu==='result'){
   if(k==='enter')startSpar(A.spar);
   else if(k==='escape'||k==='v')leaveSpar();
   return
 }
 if(A.down||A.result)return;
 if(A.menu==='guide'){
   if(k==='escape'||k==='v')closeMenu();
   if(k==='arrowright'||k==='d')choosePage(A.page+1);
   if(k==='arrowleft'||k==='a')choosePage(A.page-1);
   if(k==='enter')startSpar(trials[A.page].id);
   if(k==='t')visitTrial();
   return
 }
 if(A.spar&&!A.menu&&(k==='escape'||k==='v')){leaveSpar();return}
 if(A.spar&&!A.menu&&!['j','k','l','shift',' ','a','w','s','d','arrowleft','arrowup','arrowright','arrowdown','1','2','3','4'].includes(k))return;
 if(A.drill&&(k==='escape'||k==='b')){practice();return}
 if(/^[1-4]$/.test(k)&&(!A.menu||A.menu==='team')){
   if(A.menu)closeMenu();switchHunter(+k-1);return
 }
 if(k==='escape'){A.menu?closeMenu():openMenu('pause');return}
 if(A.menu){
  if(A.menu==='canonWorld'){
   if(k==='arrowright'||k==='d')A.canonPage=((A.canonPage||0)+1)%canonChapters.length;
   else if(k==='arrowleft'||k==='a')A.canonPage=((A.canonPage||0)+canonChapters.length-1)%canonChapters.length;
   else if(k==='enter'){A.canonPlace=0;openMenu('canonPlace')}
   else if(k==='b'&&A.canonPage===0){canonTryEnter('whale_island')}
   else if(k==='y'||k==='i')A.menu=whaleActive?'whaleJournal':'book';
   return
  }
  if(A.menu==='canonPlace'){
   const n=canonChapterPlaces(A.canonPage||0).length;
   if(n&&(k==='arrowright'||k==='d'))A.canonPlace=((A.canonPlace||0)+1)%n;
   else if(n&&(k==='arrowleft'||k==='a'))A.canonPlace=((A.canonPlace||0)+n-1)%n;
   else if(k==='enter'||k==='y'||k==='i')openMenu('canonWorld');
   return
  }
  if(A.menu==='fieldGuide'){
   if(k==='arrowright'||k==='d'){A.worldPage=(A.worldPage+1)%worldRegions.length;A.worldSurveyStep=0}
   else if(k==='arrowleft'||k==='a'){A.worldPage=(A.worldPage+worldRegions.length-1)%worldRegions.length;A.worldSurveyStep=0}
   else if(k==='1'||k==='2')A.worldSurveyStep=+k-1;
   else if(k==='f'||k==='enter')worldSurvey(worldRegionSurvey(worldRegions[A.worldPage].id)[A.worldSurveyStep||0].id);
   else if(k==='t')worldTravel(worldRegionSurvey(worldRegions[A.worldPage].id)[A.worldSurveyStep||0].id);
   else if(k==='u'||k==='i')openMenu('book');
   return
  }
  if(A.menu==='fieldReport'){if(k==='1')worldReport('port');else if(k==='2')worldReport('wardens');else if(k==='i'||k==='u')openMenu('fieldGuide');return}
  if(k==='enter'&&A.menu==='map')goFromMap();
  else if(A.menu==='freight'&&/^[1-3]$/.test(k))fileFreight(freightOptions[+k-1].id);
  else if(A.menu==='examDispatch'&&(k==='1'||k==='2'))chooseExamDelivery(k==='1'?'direct':'relay');
  else if(A.menu==='forestChoice'&&(k==='1'||k==='2'))chooseForestCase(k==='1'?'repaired':'sealed');
  else if(A.menu==='northDepart'&&(k==='1'||k==='2'))chooseNorthRoad(k==='1'?'foot':'cart');
  else if(A.menu==='fogSignal'&&/^[1-3]$/.test(k))chooseFogSignal(+k-1);
  else if(A.menu==='fogRelayRead'&&/^[1-3]$/.test(k))readFogRelay(+k-1);
  else if(A.menu==='fogShiftPlan'&&(k==='1'||k==='2'))chooseFogShift(k==='1'?'divert':'repair');
  else if(A.menu==='forestWorkshop'&&['a','d','arrowleft','arrowright'].includes(k))turnForestRubbing(k==='a'||k==='arrowleft'?-1:1);
  else if(A.menu==='forestWorkshop'&&/^[1-3]$/.test(k))checkForestRubbing(+k-1);
  else if(k==='k'&&A.menu==='map')dowse();
  else if(['m','q','h','i','r','enter',' '].includes(k))closeMenu();
  return
 }
 if(A.drill&&k==='p'){cyclePace();return}
 if(k==='o'&&!A.act&&P.fighter===0&&P.coat===0){toggleGonModel();return}
 if(A.drill&&!['j','k','l'].includes(k))return;
 A.keys.add(k);
 if(k==='m'||k==='q')openMenu('map');
 else if(k==='h')openMenu('pause');
 else if(k==='i')openMenu('book');
 else if(k==='y')openMenu('canonWorld');
 else if(k==='u')openMenu('fieldGuide');
 else if(k==='f')worldSurvey();
 else if(k==='r'||k==='e')interact();
 else if(k==='g')scan();
 else if(k==='z')hush();
 else if(k==='j')attack();
 else if(k==='b')practice();
 else if(k==='v')openGuide();
 else if(k==='k'||k==='l')skill(k==='k'?0:1);
 else if(k==='shift'||k===' ')dash();
 else if(k==='t')follow()
}
function pointDown(x,y,id,type){
 if(type==='touch')touchMode=true;
 if(whaleActive){whalePointer(x,y,id,type);return}
 if(A.drill||A.down||A.result)return;
 if(A.menu){
  if(mapBounds){
   let {x:u,y:v,w,h,k}=mapBounds;
   if(x>=u&&x<=u+w&&y>=v&&y<=v+h){
    A.dowsing=null;A.selected=closest(sites,xy((x-u)/k,(y-v)/k)).id;sound('menu')
   }
  }
  return
 }
 if((type==='touch'||compact)&&x<VW*.41&&y>VH*.59){
   let fixed=hypot(x-69,y-(VH-78))<56;
   A.joy={id,x:fixed?69:x,y:fixed?VH-78:y,dx:0,dy:0};cancel();pointMove(x,y,id);return
 }
 const dest=xy((x-shiftX)/(10*zoom),(y-shiftY)/(10*zoom));
 if(A.spar){if(distance(dest,trials.find(e=>e.id===A.spar))<=21)travel(dest);return}
 let person=people.find(p=>abs(p.x-dest.x)<2.5&&dest.y>p.y-9&&dest.y<p.y+1);
 if(person){
  if(distance(P,person)<7.5)interact();else travel(xy(person.x,person.y+3.5),person.name);
  return
 }
 if(deerCanBeApproached()&&abs(dest.x-den.x)<5&&abs(dest.y-den.y+4)<7){
  if(distance(P,den)<7)interact();else travel(lookout,'白鹿');return
 }
 travel(dest)
}
function pointMove(x,y,id){
 const j=A.joy;if(!j||j.id!==id)return;
 let u=x-j.x,v=y-j.y,d=max(25,hypot(u,v));
 j.dx=u/d;j.dy=v/d
}
function pointUp(id){if(A.joy?.id===id)A.joy=null}
function attach(){
 const cv=$('view'),wrap=$('wrap'),nav=$('controls'),a11y=$('announce');
 let dpr=1,ratio=1,prevTime=0,attackId=null;
 const buttons=new Map();
 function resize(){
   let w=wrap.clientWidth,h=wrap.clientHeight;
   if(!w||!h)return;
   ratio=max(1,340/w,335/h);VW=w*ratio;VH=h*ratio;
   dpr=min(2*ratio,devicePixelRatio/ratio,2100/VW,1500/VH);
   cv.width=round(VW*dpr);cv.height=round(VH*dpr);switchC(cv);c.scale(dpr,dpr);
   buttons.forEach(b=>b.remove());buttons.clear();paint();syncButtons()
 }
 function syncButtons(){
  const active=new Set();
  for(let target of targets){
   let {id,name,x,y,w,h,round}=target,btn=buttons.get(id);
   if(!btn){
    btn=document.createElement('button');btn.type='button';btn.className=round?'round':'';
    btn.addEventListener('pointerdown',e=>{
      if(e.pointerType==='touch')touchMode=true;
      if(id==='attack'&&attackId===null){
       attackId=e.pointerId;A.pressed=true;attack();btn.setPointerCapture(e.pointerId)
      }
    });
    btn.addEventListener('click',e=>{
      if(id==='attack'&&e.detail>0)return;
      if(targets.some(t=>t.id===id)){btn.action();paint();syncButtons()}if(e.detail)btn.blur()
    });
    nav.appendChild(btn);buttons.set(id,btn)
   }
   if(btn.className!==(round?'round':''))btn.className=round?'round':'';
   btn.action=target.fn;active.add(id);
   if(btn.title!==name){btn.setAttribute('aria-label',name);btn.title=name}
   let pos=[x/ratio,y/ratio,w/ratio,h/ratio].join(',');
   if(btn.pos!==pos){
    btn.pos=pos;btn.style.left=x/ratio+'px';btn.style.top=y/ratio+'px';btn.style.width=w/ratio+'px';btn.style.height=h/ratio+'px'
   }
  }
  for(let [key,b] of buttons)if(!active.has(key)){b.remove();buttons.delete(key)}
  const msg=(whaleActive?whaleMessage||whaleQuest().objective:null)||A.dialog?.body||(A.menu==='freight'?(A.freightHint||currentFreightLead().clue):'')||(A.spar&&A.enemy?.lock?spirits[A.spar].tip:'')||(A.toast?A.message:mission().join('，'));
  if(a11y.textContent!==msg)a11y.textContent=msg
 }
 function pos(e){let r=cv.getBoundingClientRect();return [(e.clientX-r.left)*ratio,(e.clientY-r.top)*ratio,e.pointerId]}
 cv.addEventListener('pointerdown',e=>{e.preventDefault();cv.setPointerCapture(e.pointerId);pointDown(...pos(e),e.pointerType)});
 cv.addEventListener('pointermove',e=>pointMove(...pos(e)));
 function lift(e){pointUp(e.pointerId);if(attackId===e.pointerId){A.pressed=false;attackId=null}}
 for(let evt of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(evt,lift);
 window.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||e.key==='Tab')return;
   if(e.target.tagName==='BUTTON'&&['Enter',' '].includes(e.key))return;
   e.preventDefault();pressKey(e.key,e.repeat)
 });
 window.addEventListener('keyup',e=>A.keys.delete(e.key.toLowerCase()));
 window.addEventListener('contextmenu',e=>e.preventDefault());
 window.addEventListener('blur',()=>{release();attackId=null;saveGame()});
 window.addEventListener('pagehide',saveGame);
 document.addEventListener('visibilitychange',()=>{prevTime=0;if(document.hidden){release();saveGame()}});
 window.addEventListener('resize',resize);
 function loop(now){
  let remaining=prevTime?min(.1,(now-prevTime)/1000):0;prevTime=now;
  while(remaining>1e-6){let dt=min(1/60,remaining);tick(dt);remaining-=dt}
  paint();syncButtons();requestAnimationFrame(loop)
 }
 whaleEnter();resize();requestAnimationFrame(loop)
}
attach();
