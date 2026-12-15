// Portraits are rendered with the same face cels as the field actors.
function faceBadge(n,x,y,r,on=true){
 const f=roster[n];
 medallion(x,y,r+1,pine,on?f.aura:'#99bcb6');
 at(x,y);c.beginPath();c.arc(0,0,r-1,0,TAU);c.clip();
 box(-r,-r,2*r,2*r,grad(0,-r,0,r,f.aura,f.edge));
 const s=r/[30,26,25,27][n];
 at(0,[10,5,3,5][n]*s,s);
 poly(Hcol(n,P.coat),-26,31,-15,18,-7,15,6,15,17,18,26,31);
 hunterHead(n,false,false,false,on);done();
 if(!on)box(-r,-r,2*r,2*r,'#0e203862');
 done()
}
function teamMenu(){
 const narrow=VW<664&&VH>480,cols=narrow?2:4;
 const {x,y,w,h}=modalFrame('出战猎人',944,narrow?805:552);
 const pad=w<440?10:17,gap=w<640?6:11,cw=(w-pad*2-gap*(cols-1))/cols;
 const ch=(h-77-gap*(4/cols-1))/(4/cols),small=cw<120,tiny=ch<245;
 const textSize=min(22,cw/5.1);
 if(w>450)label('选择头像或按 1 – 4 切换',x+w-66,y+31,13,muted,'right',500);
 roster.forEach((f,i)=>{
   let u=x+pad+(i%cols)*(cw+gap),v=y+66+floor(i/cols)*(ch+gap),active=i===P.fighter;
   panel(u,v,cw,ch,12,grad(u,v,u+cw,v+ch,active?'#30625c':'#213f4d','#112c39'),active?sand:'#456574');
   c.save();c.clip();
   const strip=ch-(tiny?46:small?52:ch<320?76:105);
   const sky=['#8bc585','#91cbf1','#f9bb65','#61c2b8'][i];
   box(u,v,cw,strip,grad(u,v,u+cw,v+strip,sky,'#fff2ce'));
   at(u+cw*.5,v+strip*.52);
   const rad=min(cw*.44,strip*.39);
   ell(0,0,rad,rad,'#fff8db59');ring(0,0,rad-5,rad-5,'#fffbe189',1.1);
   poly('#ffffff3b',-cw,strip*.5,cw,-strip*.46,cw,-strip*.37,-cw,strip*.68);
   done();
   const scale=min((strip-16)/[139,128,131,151][i],cw/61);
   at(u+cw*.5,v+strip-10,scale);
   shadow(0,0,22,5);drawHunter(hunterRig(i,A.time,{dx:0,dy:1}),P.coat);done();
   done();
   box(u+5,v+5,small?15:22,small?17:22,pine,5);
   label(String(i+1),u+(small?12.5:16),v+(small?13.5:16),small?10:13,cream);
   if(active&&!small){
    box(u+cw-48,v+5,42,22,pine,6);label('出战',u+cw-27,v+16,12,sand)
   }
   let cy=v+strip+(tiny||small?14:18);
   label(f.name,u+cw/2,cy,min(textSize,tiny?16:22),active?sand:cream,'center',800,serif);
   label(f.type,u+cw/2,cy+(tiny||small?18:23),small?11:13,f.aura);
   if(!tiny&&!small){
    if(ch<320)label(f.k,u+cw/2,v+ch-16,12,cream,'center',500);
    else{
      label('K  '+f.k,u+cw/2,v+ch-39,14,cream);
      label('L  '+f.l,u+cw/2,v+ch-17,14,muted)
    }
   }
   hit('pick'+i,'切换至'+f.name,u,v,cw,ch,()=>{closeMenu();switchHunter(i)})
 })
}
function moveTag(y,scale=1){
 const f=roster[P.fighter],name=A.moveTime>0&&A.moveName?A.moveName:A.act?.slot===-1?f.j:'';
 if(!name)return;
 const r=max(94,31+name.length*13);
 at(VW*.5,y,scale);c.transform(1,0,-.16,1,0,0);
 poly('#102537ee',-r,-20,r+14,-20,r-6,18,-r-18,18);
 poly(f.aura,-r+5,16,r+24,14,r-18,20,-r-22,20);
 for(let i=0;i<3;i++)poly(f.aura,-r-12+6*i,-20,-r-8+6*i,-20,-r-26+6*i,8);
 label(name,0,-2,23,ivory,'center',900,serif);
 done()
}
function drillHUD(){
 const n=P.fighter,f=roster[n],low=VH<490,slim=VW<750;
 const r=low||slim?19:25,top=low||slim?10:21,left=low||slim?13:26;
 const bottom=low?9:slim?17:26,bh=low?48:slim?63:80,row=VH-bh-bottom;
 box(0,0,VW,top+2*r+48,grad(0,0,0,top+2*r+48,'#071f30dd','#0a2a3e00'));
 box(0,row-72,VW,VH-row+72,grad(0,row-72,0,VH,'#0b1b2e00','#0a2238eb'));
 for(let i=0;i<4;i++){
   const x=left+r+i*(r*2+(slim?11:18)),y=top+r;
   faceBadge(i,x,y,r,i===n);
   if(i===n)ring(x,y,r+4,r+4,f.aura,1.8);
   ell(x+r*.77,y+r*.66,9,9,i===n?f.aura:pine);
   label(String(i+1),x+r*.77,y+r*.66,11,i===n?pine:cream);
   hit('fighter'+i,'演练 · '+roster[i].name,x-r-3,y-r-3,2*r+6,2*r+6,()=>switchHunter(i),true)
 }
 const ew=slim?95:131;
 const pw=slim?76:116;
 textButton('pace',(slim?'':'P  ')+'慢放 '+A.pace+'×',VW-left-pw,top+2*r+(slim&&!low?53:10),pw,low?31:36,cyclePace,A.pace<1,slim?12:14);
 textButton('endDrill',slim?'退出演练':'退出演练　B',VW-left-ew,top,ew,r*2,practice,false,slim?13:15);
 if(n===0&&P.coat===0&&gonSheets){
   const y=top+2*r+(slim&&!low?53:10);
   textButton('gonModel',gonModelEnabled?'蒙皮样板':'统一二维',VW-left-2*pw-6,y,pw,low?31:36,
      ()=>{if(!A.act)toggleGonModel()},gonModelEnabled,slim?12:14)
 }
 if(!slim){
  textButton('resetDrill','重置',VW-left-ew-79,top,67,2*r,drillReset,false,14);
  if(!A.act&&A.moveTime<=0){
   label('念能力演练',VW*.5,top+r,23,cream,'center',800,serif);
   for(let s of [-1,1])sparkle(VW*.5+86*s,top+r,6,sand)
  }
 }
 moveTag(slim&&VW<580?top+2*r+29:top+r,slim?.64:1);
 if(!low)linkMeter(left,top+2*r+(slim&&VW<580?57:13),slim?145:181);
 const wide=VW>=900&&!low,deck=wide?min(VW*.56,695):min(VW-2*left,640);
 const x0=wide?VW-left-deck:(VW-deck)/2,gap=slim?6:11,ww=(deck-gap*2)/3;
 if(wide){
   label(f.name,left,row+12,27,cream,'left',800,serif);
   label(f.type,left+f.name.length*27+16,row+12,15,f.aura,'left');
   label(f.hint,left,row+44,VW<1080?13:15,ivory,'left',500);
   label('命中  '+A.hitCount+'     伤害  '+A.damageTotal+'     体力  '+round(P.hp)+'     念量  '+round(P.energy),left,row+69,13,muted,'left',600)
 }else if(!low){
   label(f.name+'  ·  '+f.type,x0,row-22,15,cream,'left');
   label('体力 '+round(P.hp)+'   伤害 '+A.damageTotal,x0+deck,row-22,13,f.aura,'right')
 }
 if(slim&&!low)textButton('resetDrill','重置',VW-left-60,top+r*2+11,60,35,drillReset,false,13);
 for(let j=0;j<3;j++){
   const x=x0+j*(ww+gap),key='JKL'[j],cd=j?A.timers[n][j-1]:0;
   const name=[f.j,A.act?.mode==='scissors'?A.moveName:f.k,f.l][j],selected=A.act?.slot===j-1,small=ww<163;
   panel(x,row,ww,bh,10,selected?'#2c474e':'#0e2938eb',selected?f.aura:'#8facab');
   if(cd>0)box(x+3,row+bh-6,(ww-6)*cd/abilities[n][j-1].cd,3,f.aura,2);
   const offset=small?0:21,r=low?14:18;
   if(!small){
    const xx=x+14+r;
    box(xx-r,row+bh/2-r,2*r,2*r,selected?f.aura:'#325061',8);
    label(key,xx,row+bh/2,17,selected?pine:f.aura)
   }
   label(small?name.replace(/^.*· /,''):name,x+ww/2+offset,row+bh*.35,low||small?14:ww<200?15:17,cream);
   if(j&&A.links===3&&!cd){c.beginPath();c.roundRect(x+1,row+1,ww-2,bh-2,10);stroke(sand,2)}
   const subtitle=j===1&&canChangeForm()?'再按变剪刀':cd>0?'冷却 '+cd.toFixed(1):j?(A.links===3?'强念 ':'念量 ')+skillPreview(j-1).cost:'长按连击';
   label((small?key+'  ':'')+subtitle,x+ww/2+offset,row+bh*.72,low?10:small?11:13,cd>0?sand:muted);
   hit(['attack','skill0','skill1'][j],name+' '+key,x,row,ww,bh,j?()=>skill(j-1):attack)
 }
}
