// 海岛手记。每张图鉴沿用场上念兽的关节和羽毛，背后是所在地点的地貌。
function guideCard(x,y,w,h,i){
 const id=trials[i].id,s=spirits[id],on=A.page===i,won=P.wins.includes(id);
 const small=h<197||w<180,trim=small?35:59;
 const cx=x+w/2,cy=y+(h-trim)*.53,scale=min((h-trim-4)/148,w/191,1.78);
 const ringR=min(w*.35,(h-trim)*.39);
 c.save();c.beginPath();c.roundRect(x,y,w,h,12);c.clip();
 box(x,y,w,h,grad(x,y,x+w*.22,y+h,s.sky[0],s.sky[1],'#fff1b6'));
 at(cx,cy);
 const rnd=seed(2455+id);
 for(let k=0;k<44;k++){
   const u=(rnd()-.5)*w,v=(rnd()-.52)*h;
   ell(u,v,rnd()*.82+.41,rnd()*.74+.49,'#ffffdf88')
 }
 bloom(0,0,ringR*1.7,'#fff1c5','#ffdfa2',.57);
 ell(0,0,ringR,ringR,'#fff6c553');
 ring(0,0,ringR,ringR,'#fff6c5b3',1.2);
 ring(0,0,ringR+6,ringR+6,'#fff4d4b2',.86);
 for(let k=0;k<24;k++){
   at(0,0,1,1,k*PI/12);
   if(k%6===0)sparkle(0,ringR+6,6,ivory);
   else line('#ffefc4ad',1,0,ringR+4,0,ringR+8);
   done()
 }
 done();
 const groundY=y+h-trim;
 for(let j=0;j<3;j++){
   let points=[x-2,y+h];
   for(let k=0;k<=10;k++)points.push(x+w*k/10,groundY-h*(.19-.07*j+.1*rnd()+.095*cos(k*.63+j*.2)));
   poly([s.sky[0]+'50',s.sky[0]+'80','#16374bbd'][j],...points,x+w+1,y+h)
 }
 for(let j of [-1,1]){
   at(cx+j*w*.37,groundY,j,1);
   for(let a=0;a<4;a++){
     const u=(a-1)*w*.047,v=h*(.12+.21*rnd());
     if(id===9){
       poly('#683045a1',u-1,0,u+2,-v*.76,u+4,0);
       for(let b=0;b<3;b++)ell(u+(b-1)*7,-v*.67-4*sin(b*3),w*.051,w*.067,'#a8354985')
     }else if(id===5){
       box(u,-v,w*.04,v,'#19456185');box(u-2,-v,w*.04+4,3,'#24445995')
     }else poly('#4130669c',u-6,0,u-4,-v*.76,u+3,-v,u+8,-v*.8,u+6,0)
   }
   done()
 }
 const foot=cy+scale*(id===9?54:46);
 at(cx+(i===0?3:0),foot,scale);
 shadow(0,0,44,9);
 spiritArt({id,flash:0},A.time+i*.3,i===2?-1:1);done();
 for(let k=0;k<14;k++){
   const a=k*2.39;
   sparkle(cx+cos(a)*(ringR+13),cy+sin(a)*(ringR+8),rnd()*4+1.4,'#fff5b7')
 }
 box(x,groundY-28,w,trim+29,grad(0,groundY-28,0,y+h,'#102e4200','#10273be8','#10273b'));
 if(!on)box(x,y,w,h,'#04183133');
 done();
 c.beginPath();c.roundRect(x+1,y+1,w-2,h-2,12);stroke(on?'#ffda80':'#91c0be',on?2.8:1);
 box(x+9,y+9,small?36:45,small?19:23,'#10283be0',5);
 label('0'+(i+1),x+(small?27:31),y+(small?18:20.5),small?11:13,on?sand:ivory,'center',800,serif);
 if(won&&w>105){
   box(x+w-62,y+10,52,21,'#143943df',6);label('已通过',x+w-36,y+20.5,11,sand)
 }
 label(s.name,cx,y+h-(small?19:42),small?16:25,on?sand:ivory,'center',900,serif);
 if(!small)label(sites[id].name,cx,y+h-17,13,'#b8ded6','center',500);
 hit('beast'+i,'选择'+s.name,x,y,w,h,()=>choosePage(i))
}
function choosePage(i){A.page=(i+3)%3;sound('menu')}
function visitTrial(){
 const spot=trials[A.page];

 travel(sites[spot.id],spirits[spot.id].name+' · '+sites[spot.id].name)
}
function guideMenu(){
 const {x,y,w,h}=modalFrame('念兽图鉴',938,578),i=A.page,id=trials[i].id,s=spirits[id];
 const narrow=w<560&&h>410,tiny=h<400,pad=w<530?12:20;
 const content=w-2*pad,top=y+70,gap=w<630?7:14,cw=(content-2*gap)/3;
 const won=P.wins.includes(id);
 if(w>585)label('岛上试炼    '+P.wins.length+'  /  3',x+w-68,y+31,14,muted,'right',500);
 if(narrow){
   const ch=h-276;
   guideCard(x+pad,top,content,ch,i);
   for(let j=0;j<3;j++){
     const q=trials[j],name=spirits[q.id].name;
     textButton('tab'+j,name,x+pad+j*(cw+gap),top+ch+10,cw,37,()=>choosePage(j),i===j,cw<93?12:14)
   }
 }else{
   for(let j=0;j<3;j++)guideCard(x+pad+j*(cw+gap),top,cw,h-(tiny?150:218),j)
 }
 const h0=y+h-(tiny?62:128),u=x+pad;
 if(tiny){
   label(s.move+' · '+s.tip,u,h0+18,w<530?11:14,cream,'left');
 }else{
   label(s.move,u,h0,narrow?17:20,sand,'left',800,serif);
   label(s.hint,u,h0+27,narrow?13:15,cream,'left',500);
   if(w>610){
    label('按回车开始对练，按 T 前往岛上试炼',x+w-pad,h0,14,muted,'right',500);
    label('对练中念兽体力为野外的 3 倍，不计入岛上进度。',x+w-pad,h0+27,13,muted,'right',500)
   }else label('对练中念兽体力翻三倍，不计入岛上进度。',u,h0+49,12,muted,'left',500)
 }
 const bw=tiny?min(122,w*.224):(content-12)/2,bh=tiny?39:46;
 const u0=tiny?x+w-pad-2*bw-8:u,bt=y+h-bh-(tiny?15:14);
 const caption=won?'重访地标':tiny?'岛上寻路':'前往'+sites[id].name;
 textButton('visit',caption,u0,bt,bw,bh,visitTrial,false,tiny||narrow?13:16);
 textButton('spar','开始对练',x+w-pad-bw,bt,bw,bh,()=>startSpar(id),true,tiny||narrow?14:16)
}
function sparResults(){
 const s=spirits[A.spar],won=A.result==='won',id=A.spar;
 const {x,y,w,h}=modalFrame(won?'对练胜利':'再试一次',416,298,()=>leaveSpar());
 label(s.name+'  ·  '+sites[id].name,VW/2,y+87,18,s.color,'center',800,serif);
 label('命中 '+A.hitCount+' 次　伤害 '+A.damageTotal+'　精准闪避 '+A.evades+' 次',VW/2,y+121,14,cream);
 label(won?'野外挑战可在图鉴中选择前往。':s.hint,VW/2,y+154,13,muted,'center',500);
 textButton('retry','再次对练',x+16,y+h-114,w-32,43,()=>startSpar(id),true);
 textButton('another','选择念兽',x+16,y+h-60,(w-42)/2,42,()=>leaveSpar(true));
 textButton('backWorld','返回岛上',x+w/2+5,y+h-60,(w-42)/2,42,()=>leaveSpar())
}
function linkMeter(x,y,w){
 const ready=A.links===3,linked=A.act?.linked,glow=roster[P.fighter].aura;
 const txt=A.dodgeTag>0?'精准闪避':linked?'强念追击':ready?'强念 K / L':A.comboClock>0?A.combo+' 连击':'三击蓄念';
 box(x,y,w,31,'#102a3aef',8);
 if(ready&&A.linkFlash>0){c.beginPath();c.roundRect(x+1,y+1,w-2,29,8);stroke(glow,1.3)}
 if(ready)box(x+3,y+28,(w-6)*A.linkTime/1.55,2,glow,2);
 for(let i=0;i<3;i++){
   const u=x+14+i*15;
   at(u,y+15,1,1,PI/4);
   box(-5,-5,10,10,A.links>i||linked?glow:'#315565',1.5);
   stroke(ready?'#ffffc6':'#7fafb3',1);done()
 }
 label(txt,x+54+(w-56)/2,y+15,w<144?11:13,ready||linked||A.dodgeTag?sand:cream);
}
function sparHUD(){
 const s=spirits[A.spar],e=A.enemy,f=roster[P.fighter];
 const v=compact?10:20,left=compact?10:22,fw=compact?147:215,fh=compact?50:63;
 const narrow=VW<620,ew=compact?88:116;
 panel(left,v,fw,fh,12,deep,'#d3b97d');
 faceBadge(P.fighter,left+fh/2,v+fh/2,fh*.44);
 label(f.name,left+fh+3,v+fh*.27,compact?13:16,cream,'left',800,serif);
 label('换人',left+fw-10,v+fh*.27,compact?10:12,sand,'right');
 for(let j=0;j<2;j++){
   const x=left+fh+3,y=v+fh*(.49+j*.21);
   box(x,y,fw-fh-14,fh*.11,'#0a1729',4);box(x,y,(fw-fh-14)*(j?P.energy:P.hp)/100,fh*.11,j?'#79dafa':'#8fe394',3)
 }
 hit('player','切换出战猎人',left,v,fw,fh,()=>openMenu('team'));
 textButton('endSpar',compact?'退出对练':'退出对练  V',VW-ew-left,v,ew,compact?39:46,()=>leaveSpar(),false,compact?13:15);
 const w=narrow?min(VW-24,350):min(VW-2*(fw+left+12),405);
 const cy=narrow?v+fh+14:v+5,cx=(VW-w)/2;
 panel(cx,cy,w,compact?50:62,12,'#10283bf2',s.color);
 const pct=e?e.hp/e.maxHp:0;
 label(s.name,cx+14,cy+(compact?15:20),compact?14:17,s.color,'left',800,serif);
 const text=e?.stun?'麻痹':e?.lock?s.move:'强化对练';
 label(text,cx+w-13,cy+(compact?15:20),compact?12:14,e?.lock?'#ffaa86':ivory,'right');
 const ty=cy+(compact?30:38);
 box(cx+12,ty,w-24,8,'#332636',4);
 if(pct>0)box(cx+12,ty,(w-24)*pct,8,grad(cx,0,cx+w,0,'#eb6242','#ffba67'),4);
 const my=narrow?cy+57:v+fh+9;
 linkMeter(left,my,compact?147:fw);
 if(!short&&e?.lock){
   const w0=compact?134:205;
   const u=narrow?VW-left-w0:(VW-w0)*.5;
   const yy=narrow?my:cy+(compact?57:70);
   box(u,yy,w0,31,'#611e30e8',7);
   label(s.tip,u+w0/2,yy+15.5,compact?12:14,ivory)
 }else if(!compact)moveTag(cy+97,.82);
 if(!compact&&!touchMode){
   const msg=A.links===3?'强念已就绪，按 K / L 追击':'命中三次普攻或精准闪避，再按 K / L';
   box(20,VH-65,340,43,'#102d40ee',10);label(msg,190,VH-44,15,cream)
 }
 actionButtons()
}
