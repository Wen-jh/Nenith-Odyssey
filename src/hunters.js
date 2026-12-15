// The four field costumes use the supplied PartyModel palettes and eye colours.
// Hair, collars, cuffs and boots are separate cels. All sockets are relative to the planted foot.
const teamPalette = {
  gon:      ['#158765','#11443e','#ff7141','#132d36','#215153','#985332'],
  killua:   ['#e2ecfa','#37376b','#5f94ff','#e6f1ff','#9dbcec','#3d72be'],
  kurapika: ['#2968aa','#1c335b','#f0b747','#ffcf63','#c87b35','#71527d'],
  leorio:   ['#2d4b67','#172b42','#3cc9ad','#223044','#38526b','#375275']
};
const outline='#172137',lightSkin=['#ffce91','#ffe1c2','#ffdfb7','#f6b880'],
 shadeSkin=['#dc7949','#e89f83','#edaa77','#c46a49'];
const roster=[
 {id:'gon',name:'小杰',type:'强化系',aura:'#ffb12a',edge:'#ed4a13',tall:1,j:'四连拳',k:'猜猜拳 · 石头',l:'猜猜拳 · 布',hint:'蓄力中再按一次「石头」变招为剪刀。'},
 {id:'killua',name:'奇犽',type:'变化系',aura:'#66e6ff',edge:'#416aff',tall:1.02,j:'疾爪',k:'神速 · 电光石火',l:'落雷',hint:'带电突进，快速贴身。落雷能打断蓄力。'},
 {id:'kurapika',name:'酷拉皮卡',type:'具现化系',aura:'#ffdc74',edge:'#ff8b30',tall:1.1,j:'链击',k:'导向之链',l:'治愈之链',hint:'拇指链恢复体力。打开地图按 K 寻找藏印。'},
 {id:'leorio',name:'雷欧力',type:'放出系',aura:'#52f6d4',edge:'#1087c5',tall:1.21,j:'直拳',k:'远隔拳',l:'脉冲探查',hint:'把拳劲传到目标脚下。脉冲命中后再追击。'}
];
const satin=['#56d66b','#e3ebff','#509df7','#546792'],suit=['#28ac56','#f7fbff','#2455b4','#2f4369'],
 shadeSuit=['#116346','#b0bfdf','#183374','#192846'];
const Hcol=(n,coat=0)=>coat?[null,'#495ea0','#cb4841','#d18c31'][coat]:suit[n];
const oshape=(d,col,w=1.18)=>shape(col,d,outline,w);
function eyeArt(n,angle,blink,intense){
 const iris=teamPalette[roster[n].id][5],sharp=n!==0;
 const pupil=n===2&&intense?'#e91d2a':iris;
 const lid=sharp?'M-5 0 Q-1 -2.8 5 -2.8 Q4.3 1.8 1 2.8 Q-3.2 4 -5 0':'M-4.9 0 Q-3.8 -4.4 1 -4.3 Q5 -4.5 4.5 1 Q3.6 5.4 -1 4.6 Q-4 4 -4.9 0';
 if(!blink){
  shape('#fffdf5',lid);
  c.save();c.clip(new Path2D(lid));
  const u=angle?1.7:-.55;
  ell(u,.1,3.45,4.9,outline);ell(u,.3,2.96,4.3,pupil);
  ell(u+.3,sharp?1.5:2.5,2.3,1.9,n===1?'#66dafe':n===0?'#eca138':n===2&&intense?'#ff6034':'#d69154');
  ell(u,-1.2,2,3.45,outline);ell(u-1,-1.56,.98,1.15,'#fff');ell(u+.9,sharp?1.4:2.6,.58,.54,ivory);
  done();
  shape(null,sharp?'M-5 0 Q-1 -2.8 5 -2.8 L6 -3.4':'M-4.9 .1 Q-4 -4.5 1 -4.5 Q5 -4.7 5 -.4',outline,1.4);
  line('#99533e',.55,1,sharp?3:4.8,3.7,sharp?2.2:3.5)
 }else shape(null,'M-4 1 Q0 3 5 -.6',outline,1.1);
 at(0,sharp?-4.7:-6,1,1,intense?-.22:-.04);
 poly(n===1?'#6876a2':outline,-5,.8,-1,-.1,4.4,-1.8,6,-1.2,0,.95,-4,2);done()
}
function hairBase(n){
 if(n===0){
  oshape('M-12 6 L-19 -10 L-22 -26 L-16 -21 L-16 -35 L-10 -28 L-9 -42 L-4 -34 L1 -46 L4 -34 L12 -42 L11 -27 L19 -35 L16 -20 L22 -27 L17 -9 L12 7Z','#15392e',1.45);
  shape('#11202b','M-16 -10 L-20 -23 L-14 -17 L-14 -30 L-8 -23 L-8 -36 L-3 -27 L1 -39 L4 -28 L10 -37 L9 -22 L17 -31 L14 -15 L20 -23 L14 0Z');
  shape('#27834c','M-15 -29 L-14 -19 L-11 -16 L-12 -24 L-9 -21 L-8 -32 L-6 -21 L-4 -25 L-2 -17 L-8 -19 L-8 -15 L-12 -16Z');
  shape('#338e4d','M1 -41 L3 -31 L4 -33 L3 -25 L2 -30 L0 -25 Z M14 -27 L15 -27 L13 -18 L10 -15 Z');
 }else if(n===1){
  oshape('M-15 11 L-23 8 L-18 4 L-26 3 L-20 -2 L-28 -7 L-20 -9 L-27 -17 L-16 -16 L-18 -24 L-9 -20 L-6 -29 L-2 -23 L5 -31 L5 -23 L17 -27 L12 -20 L24 -20 L18 -14 L27 -12 L20 -7 L26 -3 L19 -2 L23 5 L16 3 L17 9 L10 7 L6 16 L-4 12 L-9 15Z','#b8c4ea');
  shape('#7c8fbf','M-22 2 L-12 -6 L14 -7 L12 8 L4 15 L-6 11 L-12 13 L-10 6 L-20 7 L-16 3Z')
 }else if(n===2){
  oshape('M-18 17 Q-20 -12 -13 -17 Q2 -30 15 -15 Q19 -9 19 4 L20 16 L15 13 L14 20 L10 15 L-9 19 L-14 16Z','#c57929');
  shape('#ffe073','M-17 15 L-16 -7 L15 -9 L18 15 L11 9 L11 15 L0 12 L-11 17 L-11 9Z')
 }else{
  oshape('M-15 3 L-19 -12 L-23 -18 L-17 -18 L-21 -23 L-14 -22 L-15 -28 L-8 -24 L-6 -31 L0 -25 L7 -31 L9 -24 L18 -25 L15 -19 L22 -20 L17 -11 L14 4Z','#162336');
  shape('#354762','M-17 -21 L-11 -16 L-13 -24 L-6 -20 L-5 -26 L-1 -19 L5 -25 L6 -19 L15 -22 L10 -16 L-12 -14Z')
 }
}
function fringe(n,back,side){
 if(n===0){
  shape('#10202b',back?'M-17 -15 L17 -15 L13 6 L9 8 L4 14 L0 11 L-5 14 L-10 9 L-14 7Z':'M-17 -16 L17 -16 L15 1 L11 -9 L8 -8 L7 -11 L5 -9 L1 -11 L-2 -9 L-6 -11 L-8 -7 L-10 -9 L-13 3 L-14 -1Z');
  if(back)shape('#245148','M-12 -5 L-9 4 L-8 0 L-2 8 L-12 4Z M2 -3 L9 1 L6 5Z');
  if(side&&!back)shape('#132530','M-17 -11 L-6 -12 L-10 3 L-14 7Z');
 }else if(n===1){
  shape('#f6fbff','M-22 -14 L-13 -14 L-16 -21 L-7 -17 L-6 -25 L-2 -19 L4 -27 L3 -20 L13 -24 L9 -18 L21 -19 L15 -13 L24 -12 L17 -8 L22 -4 L15 -5 L17 1 L10 -8 L10 -3 L4 -8 L3 -2 L-1 -9 L-7 -4 L-6 -10 L-12 -3 L-15 -8 L-19 -4 L-17 -9 L-23 -8 L-17 -11Z');
  shape('#d0dafa','M-22 -13 L-16 -11 L-10 -14 L-13 -10 L-8 -11 L-14 -4 L-16 -8 L-23 -6 L-18 -10Z M-3 -15 L-1 -8 L1 -10 L4 -1 L4 -7 L10 -3 L7 -11 L4 -10 L0 -14 L0 -10Z');
  shape('#fff','M-15 -17 L-6 -14 L-12 -19 L-3 -15 L1 -19 L0 -15 L12 -19 L8 -15 L13 -15 L7 -12 L5 -14 L-4 -11Z');
  if(back){
    shape('#e4f0ff','M-19 -10 L18 -9 L22 3 L14 0 L16 7 L10 6 L5 12 L1 8 L-3 11 L-7 7 L-14 10 L-12 2 L-21 5 L-15 -1 L-22 -2Z');
    shape('#bbc9ed','M-19 -8 L-9 -4 L-12 -9 L-4 -3 L-4 -8 L3 -2 L2 -7 L12 1 L9 -6 L17 -2 L12 -9 L17 -7 L12 -13 L7 -7 L-2 -10 L-8 -6Z');
    shape('#f8fbff','M-18 -11 L-8 -5 L-9 -10 L0 -5 L1 -10 L8 -4 L8 -9 L15 -7 L10 -14 L-8 -12Z')
   }
  else {
   shape('#eef8ff','M-17 -8 Q-11 -16 -6 -13 L-6 -9 Q-10 -4 -12 6 L-14 0 L-19 3 L-16 -4Z');
   shape(null,'M-10 3 L-6 -9 L-7 -5 L1 -12 L1 -8 L4 -5 M8 -9 L13 -4 L12 -8','#8397c7',.73)
  }
 }else if(n===2){
  shape('#ffdb56',back?'M-17 14 L-16 -11 Q-10 -26 5 -21 Q20 -18 17 16 L13 14 L11 18 L7 13 L4 16 L-3 14 L-9 17 L-10 14Z':'M-17 16 L-17 -6 Q-15 -24 2 -22 Q16 -22 17 -5 L18 15 L13 17 L12 -5 L11 0 L6 -10 L6 -4 L2 -7 L0 1 L-2 -7 L-8 -1 L-7 -6 L-11 1 L-13 15Z');
  shape('#fff4a0','M-14 -10 Q-10 -20 1 -20 Q11 -20 13 -14 L5 -14 L6 -17 L1 -14 L-9 -12 L-6 -15Z');
  shape('#e69b32','M-17 14 L-14 -6 L-14 8 L-11 -3 L-13 15Z M13 -8 L17 8 L15 16Z');
  if(!back){
   shape(null,'M-9 -1 L-6 -9 L-6 -5 L-2 -11 L0 0 L2 -8 L6 -4 L5 -12 M10 -11 L12 -4 L12 -8','#b76a2a',.75);
   ell(-14,11,1.9,2.6,'#a02c31');ell(-14,10,1.35,1.85,'#ff4939');ell(-14.7,9.7,.55,.65,ivory)
  }
 }else{
  shape('#182536',back?'M-15 -14 L15 -14 L12 12 L-11 12Z':'M-17 -15 L-4 -18 L6 -16 L13 -16 L16 -9 L13 1 L10 -10 L5 -11 L-1 -8 L-10 -10 L-14 4Z');
  if(!back)shape('#304160','M-9 -13 L-2 -9 L0 -13 L-4 -11Z')
 }
}
// Profile has one visible eye, a separate ear and a different hairline.
function profileHead(n,blink,intense,rear){
 const skin=lightSkin[n],shade=shadeSkin[n],hair=['#10212b','#f7fbff','#ffdb56','#19283b'][n];
 if(rear){
   oshape('M1 -11 L13 -9 L16 1 L14 8 L10 12 L2 9Z',shade,1);
   shape(skin,'M10 -6 L15 1 L13 7 L10 10 L6 6Z');
   at(-4,0,.91,1);fringe(n,true,true);done();
   if(n===2)shape('#ffdb56','M3 -14 L16 -8 L15 12 L11 18 L8 7 L3 13Z');
   if(n===3)line(outline,1.7,6,-2,16,0,17,4);
   ell(8,3,2.4,3.5,shade);line(skin,.87,7,2,9,1,8,5);
   if(n===2)ell(8,9,1.55,2.2,'#e93839');
   return
 }
 at(1,0,1,n===3?1.07:1);
 const face='M-12 -7 Q-1 -21 13 -11 L15 -6 L15 1 L18 5 L15 6 L14 10 L11 15 Q10 17 6 15 L-5 11 L-13 3Z';
 oshape(face,skin,1.12);
 shape(shade,'M-12 -7 L8 -13 L14 -8 L12 -5 L5 -4 L1 3 L-3 3 L1 11 L8 15 L-5 11 L-12 4Z');
 shape(null,'M12 9 L9 9 L7 10','#904535',.85);
 line(shade,.95,14,6,16,5);
 at(9,0,-1,.94);eyeArt(n,0,blink,intense);done();
 if(n===3){
   line(outline,1.44,-8,-1,15,1);
   ell(11,2,5.4,5.6,'#1b3453df');ring(11,2,5.4,5.6,outline,1.12);
   line('#e3faff',.89,7,3,10,-1);line('#82daf1',.93,9,4,11,1)
 }
 const borders=[
   'M-17 -15 L9 -17 L18 -15 L13 -9 L10 -10 L8 -7 L4 -9 L0 -4 L-5 5 L-7 1 L-12 9 L-16 1Z',
   'M-24 -12 L-15 -13 L-17 -22 L-8 -18 L-5 -25 L-1 -20 L4 -27 L4 -21 L13 -23 L11 -18 L21 -19 L16 -15 L23 -12 L16 -9 L20 -4 L13 -7 L14 -4 L7 -10 L7 -5 L3 -7 L-3 2 L-5 -2 L-11 7 L-13 4 L-20 5 L-15 -1 L-21 0 L-16 -6Z',
   'M-18 12 Q-20 -16 -6 -20 Q13 -27 18 -5 L11 -11 L12 -6 L8 -9 L5 -3 L4 -6 L1 14 L-3 10 L-6 17 L-10 14 L-15 18Z',
   'M-16 -16 L12 -16 L17 -12 L14 -8 L9 -11 L2 -8 L-3 4 L-6 2 L-11 9 L-14 5Z'
 ];
 shape(hair,borders[n]);
 if(n===1)shape('#c7d5fd','M-20 -11 L-10 -8 L-14 -6 L-6 -7 L-9 -1 L1 -11 L-8 -10 L-5 -13 L-17 -12Z M5 -15 L12 -7 L8 -10 L6 -7Z');
 if(n===2){
   shape('#fff6a7','M-14 -9 Q-7 -22 5 -18 L1 -15 L7 -15 L0 -12 L-5 -13 L-4 -10Z');
   shape('#ed9f32','M-17 11 L-11 -4 L-14 11 L-9 7 L-11 13Z M-6 5 L-6 15 L-4 9 L0 13Z')
 }
 if(n===0)shape('#285048','M-15 -10 L-7 -5 L-10 -11 L-5 -7 L-8 -1Z');
 if(n!==2){ell(-7,3,3.8,4.7,outline);ell(-7,3,3,3.9,skin);line(shade,1.2,-9,3,-7,1,-6,4,-7,5)}
 else {ell(-3,10,1.8,2.6,'#932a36');ell(-3,9.3,1.35,1.9,'#ff6050');sparkle(-3.6,9,1.2,ivory)}
 done()
}
function hunterHead(n,side,back,blink=false,intense=false,turn=0){
 const skin=lightSkin[n],shade=shadeSkin[n],long=n===3;
 if(side)at(-1,0,.97,1);else at(0,0);
 hairBase(n);
 if(turn===2||turn===3){profileHead(n,blink,intense,back);done();return}
 if(!back){
  for(let s of [-1,1]){
   ell(s*13.3,3.3,3.6,4.6,outline);ell(s*13.3,3.4,2.5,3.6,skin);
   line(shade,.97,s*14.7,2,s*13.5,3.1,s*14.4,5)
  }
  at(side?3:0,0,side?.91:1,long?1.08:1);
  const contour=side?'M-14 -6 Q-14 -14 -4 -15 L11 -12 L14 -5 L14 2 L16 6 L14 7 L13 11 L7 16 L-4 12 L-12 5Z':long?'M-14 -12 L13 -12 L12 6 L9 12 L4 16 L-3 16 L-11 10 L-13 1Z':'M-14 -10 Q-11 -15 1 -15 Q13 -15 14 -7 L13 3 L11 9 Q8 13 1 16 L-2 16 L-11 10 L-13 6Z';
  oshape(contour,skin,1.05);
  c.save();c.clip(new Path2D(contour));
  shape(shade,'M-18 -15 L17 -17 L14 -4 L10 -6 L6 -4 L0 -6 L-6 -3 L-10 -6 L-11 4 L-6 10 L2 16 L-16 12Z');
  if(side)shape(shade,'M-14 -5 L-5 -3 L-8 6 L-5 12 L-15 7Z');
  done();
  for(let s of [-1,1]){
   const x=side?(s<0?.6:11.7):6.7*s;
   at(x,1,side?(s<0?.98:-.49):s,(long?.82:1));
   eyeArt(n,side,blink,intense);done();
  }
  if(long){
    let x=side?.4:-6.6,b=side?12:6.6;
    line(outline,1.1,-14,-1,x,1,b,1);
    for(let u of [x,b]){
      at(u,2,side&&u===b?.54:1,.9);ell(0,0,5.8,5.65,'#234567df');ring(0,0,5.8,5.65,outline,1.15);
      line('#a2e1ec',1.1,-4,0,-1,-3);line('#fff',.75,-2,1,1,-2);done()
    }
  }
  let u=side?8:.6;
  line(shade,.94,u+.3,4,u+1.25,6.65,u-.5,6.35);
  if(intense)shape(null,'M'+(u-3)+' 10.7 l3 -1.35 3 .3','#823d32',.94);
  else line('#894837',.89,u-3,10,u,10.7,u+2.75,9.4);
  if(n===3)for(let j=-2;j<3;j++)line('#a16454',.5,u+j*1.1,13.45,u+j*1.1-.31,14.2);
  done()
 }
 fringe(n,back,side);done()
}
// Cross-sections share a contour through the joint. The inside of a bend
// compresses while the outside stays rounded.
function limbSurface(root,bend,tip,radii,openRoot=false){
 const frame=(a,b)=>{
   const length=distance(a,b);
   return length>.01?xy((b.y-a.y)/length,(a.x-b.x)/length):null
 };
 const first=frame(root,bend),second=frame(bend,tip);
 const upper=first||second||xy(1,0),lower=second||upper;
 const point=(a,b,t)=>xy(mix(a.x,b.x,t),mix(a.y,b.y,t));
 const turn=upper.x*lower.y-upper.y*lower.x;
 const bisector=xy(upper.x+lower.x,upper.y+lower.y);
 const normalLength=hypot(bisector.x,bisector.y);
 const axis=xy(-upper.y,upper.x);
 const jointNormal=normalLength>1e-5?xy(bisector.x/normalLength,bisector.y/normalLength):axis;
 const [start,body,jointRadius,end]=radii;
 const slack=jointRadius*(.42+.22*abs(turn));
 // A limb folded toward the lens needs room for its round outer edge.
 // Add it gradually so the contour still covers the joint at full fold.
 const fold=max(0,1-normalLength/.26);
 const crest=xy(bend.x+axis.x*fold*jointRadius*.53,bend.y+axis.y*fold*jointRadius*.53);
 const before=1-min(.3,slack/max(.01,distance(root,bend)));
 const after=min(.3,slack/max(.01,distance(bend,tip)));
 const sections=[
   [root,upper,start],
   [point(root,bend,.42),upper,body],
   [point(root,bend,before),upper,mix(body,jointRadius,.8)],
   [crest,jointNormal,jointRadius],
   [point(bend,tip,after),lower,mix(jointRadius,end,.22)],
   [point(bend,tip,.62),lower,mix(jointRadius,end,.57)],
   [tip,lower,end]
 ];
 const edge=(side,inset=1)=>sections.map(([p,v,r],i)=>{
   const compression=i===3&&side*turn>0?.69:1;
   return xy(p.x+side*v.x*r*inset*compression,p.y+side*v.y*r*inset*compression)
 });
 function trace(path,points){
   for(let i=1;i<points.length-1;i++){
     const a=points[i],b=points[i+1];
     path.quadraticCurveTo(a.x,a.y,(a.x+b.x)*.5,(a.y+b.y)*.5)
   }
   const last=points[points.length-1];
   path.lineTo(last.x,last.y)
 }
 const left=edge(-1),right=edge(1);
 const path=new Path2D(),border=new Path2D();
 path.moveTo(left[0].x,left[0].y);trace(path,left);
 path.lineTo(right[6].x,right[6].y);trace(path,right.slice().reverse());path.closePath();
 // Leave the shoulder cap uninked where the upper arm merges into the chest.
 const startEdge=openRoot?.5:0;
 const lead=xy(mix(left[0].x,left[1].x,startEdge),mix(left[0].y,left[1].y,startEdge));
 const tail=xy(mix(right[0].x,right[1].x,startEdge),mix(right[0].y,right[1].y,startEdge));
 border.moveTo(lead.x,lead.y);trace(border,[lead,...left.slice(1)]);
 border.lineTo(right[6].x,right[6].y);trace(border,[...right.slice(1).reverse(),tail]);
 if(!openRoot)border.closePath();
 return {path,border,upper,lower,edge,trace}
}
function paintLimb(surface,base,shade,highlight,weight=1){
 const {path,border,edge,trace}=surface;
 c.fillStyle=base;c.fill(path);
 c.save();c.clip(path);
 const dark=edge(-1),mid=edge(-1,.18);
 c.beginPath();c.moveTo(dark[0].x,dark[0].y);trace(c,dark);
 c.lineTo(mid[6].x,mid[6].y);trace(c,mid.reverse());
 c.closePath();c.fillStyle=shade;c.fill();
 const lit=edge(1,.65).slice(1,6);
 c.beginPath();c.moveTo(lit[0].x,lit[0].y);trace(c,lit);
 stroke(highlight,weight*.66);
 done();
 c.strokeStyle=outline;c.lineWidth=weight;c.stroke(border)
}
function limbBand(a,b,normal,t,width,thickness,color){
 const x=mix(a.x,b.x,t),y=mix(a.y,b.y,t);
 line(color,thickness,x-normal.x*width,y-normal.y*width,x+normal.x*width,y+normal.y*width)
}
function knuckle(n,x,y,angle=0,s=1,charged=false){
 at(x,y,s,s,angle);
 oshape('M-5 -2 Q-4 -4 -2 -4 L1 -5 Q3 -6 4 -4 L5 -2 L5 2 Q4 4 2 4 L-2 4 Q-4 4 -5 2Z',lightSkin[n],.96);
 shape(shadeSkin[n],'M-5 0 L-1 1 Q1 2 5 -1 L5 2 Q4 4 2 4 L-2 4 Q-4 4 -5 2Z');
 shape(null,'M-1 -3 Q-3 -2 -2 0 L0 1 L2 0 M2 -3 L4 -2 M3 0 L5 0','#98604d',.62);
 line(charged?'#fff5ad':'#fff2d3',.75,-1,-4,1,-4);
 done()
}
function hunterLeg(n,hip,knee,foot,side,far,coat,roll){
 const base=n===1?'#46419b':n===2?'#f0efff':Hcol(n,coat);
 const fold=n===1?'#282650':n===2?'#a4b4d1':shadeSuit[n];
 const boot=['#20874c','#5457a4','#66423e','#19283e'][n];
 const sole=n===1?'#e0d9f6':'#503032',shorts=n<2;
 const radii=shorts?[6.4,6.2,4.55,n===0?4.15:3.45]:[6.55,6.23,4.8,3.85];
 const surface=limbSurface(hip,knee,foot,radii);
 const {path,upper,lower}=surface;
 at(foot.x,foot.y,side||!far?1:-1,1,roll);
 oshape('M-4 -5 Q-1 -5 3 -4 L6 -1 Q11 -1 12 2 L11 5 Q3 6 -5 5 L-6 2Z',boot,1.05);
 shape(sole,'M-5 2.7 Q1 4.5 11.6 2.8 L11 4.7 Q3 6 -5 4.8Z');
 line(n===1?'#9dabf2':'#b88a54',.85,3,-1.6,5,-.1,8,.15);
 if(n===1){line('#fff',.85,.3,-2.1,1.2,.5);line('#dddfff',.75,2.7,-1.8,3.5,.65)}
 done();
 paintLimb(surface,shorts?lightSkin[n]:base,shorts?shadeSkin[n]:fold,
   shorts?'#ffe9c4':n===2?'#fffdf2':satin[n],1.05);
 if(!shorts)return;
 c.save();c.clip(path);
 const hem=.62;
 at(hip.x,hip.y,1,1,atan2(knee.y-hip.y,knee.x-hip.x));
 const cut=distance(hip,knee)*hem;
 shape(base,'M-12 -9 L'+cut+' -10 Q'+(cut+2.5)+' 0 '+cut+' 10 L-12 10Z');
 shape(fold,'M-12 0 L'+cut+' 1 Q'+(cut+1.5)+' 6 '+cut+' 10 L-12 10Z');
 done();
 limbBand(hip,knee,upper,hem,8,1.3,n===1?'#7672b9':'#70cd76');
 const collar=n===0?.48:.82;
 at(knee.x,knee.y,1,1,atan2(foot.y-knee.y,foot.x-knee.x));
 const cuff=distance(knee,foot)*collar;
 shape(n===0?'#258855':'#53598e','M'+cuff+' -7 L32 -8 L32 8 L'+cuff+' 7Z');
 shape(n===0?'#165b47':'#3a406c','M'+cuff+' 1 L32 .65 L32 8 L'+cuff+' 7Z');done();
 limbBand(knee,foot,lower,collar,7,.9,n===0?'#7ccf6b':'#888ccd');
 done()
}
function hunterArm(n,shoulder,elbow,fist,forward,coat,main,near,root){
 const sleeve=n===2?'#fff6dc':Hcol(n,coat);
 const fold=n===2?'#b1bad1':shadeSuit[n];
 const lining=n===1?'#39346f':sleeve;
 const {x,y}=fist;
 const surface=limbSurface(root,elbow,fist,[n===1?6.3:5.95,5.85,n===1?4.25:4.55,3.25],near);
 const {path,upper,lower}=surface;
 knuckle(n,x,y,fist.ground?PI/2:atan2(y-elbow.y,x-elbow.x),fist.ground?1:forward?1.13:.93,forward);
 paintLimb(surface,lining,n===1?'#26224f':fold,n===2?'#fff9ec':satin[n],.96);
 c.save();c.clip(path);
 if(n===1){
   at(root.x,root.y,1,1,atan2(elbow.y-root.y,elbow.x-root.x));
   const end=distance(root,elbow)*.69;
   shape(sleeve,'M-9 -12 L'+end+' -12 Q'+(end+2)+' 0 '+end+' 12 L-9 12Z');
   shape('#c4cdec','M-8 3 L'+(end+1)+' 2.2 L'+end+' 10 L-8 10Z');
   done();
   limbBand(root,elbow,upper,.73,6.6,.78,'#e6e8fa')
 }else if(n===0){
   limbBand(shoulder,elbow,upper,.38,2.4,.65,'#2b8c51')
 }
 const trim=['#f3953e','#655eb3','#3977be','#f4f7ff'][n];
 limbBand(elbow,fist,lower,.88,5,2.25,trim);
 done();
 if(n===2&&main&&!forward){
   for(let j=1;j<9;j++){
     const dx=j*.92,dy=sin(j*.36)*7.4;
     ell(x+dx,y+dy,1.37,1.67,outline);ell(x+dx,y+dy,.90,1.05,ivory)
   }
 }
}
function hunterTorso(n,coat,back,side,t,wind){
 const fill=Hcol(n,coat),fold=shadeSuit[n],orn=n===0?'#ff7326':'#ffcf48';
 const shifting=sin(t*5.9-.45)*wind*2;
 if(n===2){
  at(-4,2,1,1,.1+.56*wind+shifting*.068);
  oshape('M-9 -6 L11 -4 L12 19 L0 23 L-17 20Z',fold);
  line(orn,1.9,-16,18,-2,21,12,18);done()
 }
 at(0,-35);
 const d=n===3?'M-8 0 L-19 5 L-13 27 L-16 43 L-4 44 L0 36 L4 44 L15 43 L12 24 L17 5 L7 0Z':n===1?'M-8 1 L-17 5 L-14 18 L-17 31 L-14 34 L-16 38 Q-4 42 14 38 L12 32 L15 24 L14 6 L7 2Z':'M-6 0 L-15 5 L-12 24 L-14 33 Q-4 37 14 33 L12 22 L15 5 L6 0Z';
 oshape(d,fill,1.52);
 shape(fold,'M-12 6 L-6 22 L-11 20 L3 30 L-8 27 L-3 32 L-13 33 L-11 23Z');
 shape(fold,'M4 24 L13 17 L12 21 L8 24 L12 24 L6 28Z');
 if(n===2){
  shape(fill,'M-12 28 L11 27 L17 52 L1 56 L-3 42 L-5 55 L-16 52Z',outline,1.02);
  line(orn,2,-13,50,-6,52,-3,39,2,54,15,50);
  line(orn,1.25,-11,47,-8,48);line(orn,1.2,4,50,12,47);
  poly(orn,-14,30,12,30,13,35,-14,35);
  line('#91492b',.89,-11,32,11,32)
 }
 if(!back){
  at(side?4.5:0,0,side?.74:1,1);
  if(n===0){
   line(orn,3,0,1,0,32);line('#fff0a3',.77,-1,2,-1,31);
   for(let i of [-1,1])line('#e38329',1.3,i*6,28,i*11,24);
   box(-14,31,27,5,'#723825',1);box(-3.5,30,7,6,'#ffbc43',1);box(-2.2,31.6,4.5,3,outline)
  }
  if(n===1){
   shape('#a0abdc','M-13 28 L-6 34 L-9 34 L-4 37 L-13 36Z M-4 9 L10 7 Q5 14 -4 9');
   line('#fff',1.4,0,32,8,29)
  }
  if(n===2){
   line(orn,2.3,-11,3,-10,11,0,18,10,11,11,3);
   line(orn,1.55,0,3,0,30);poly('#ffbb38',0,12,6,18,0,24,-6,18);poly('#184781',0,15,3,18,0,21,-3,18)
  }
  if(n===3){
   poly('#fff9e4',-8,1,8,1,0,26);
   if(!(side&&wind))poly('#cc2940',-3,6,0,3,3,6,1,9,3,19,0,25,-3,18,-1,9);
   for(let j of [-1,1]){
    at(0,0,j,1);shape('#526088','M5 1 L11 5 L9 8 L13 10 L0 28Z',outline,.8);done()
   }
   box(7,14,6,1.64,'#d2d7dc');ell(.3,30,1.35,1.35,'#ffc384')
  }
  done()
 }else if(n===2){
  poly(orn,0,7,9,17,0,27,-9,17);poly(fill,0,11,5,17,0,23,-5,17)
 }else if(!n)line('#57ce6e',1.4,-11,5,0,10,11,5);
 box(-5,-7,10,12,shadeSkin[n],2);
 if(n!==3){
  const collar=n===1?'#3c3278':fill;
  oshape('M-10 -4 Q0 -1 10 -5 L10 4 L1 7 L-9 5Z',collar);
  line(n===1?'#635db1':orn,n===1?1:2,-9,-2,-1,0,10,-3);
  if(!n)line(orn,1.7,0,0,1,6)
 }
 done()
}
// Local coordinates are in costume pixels. X goes right, Y down, Z towards the camera.
// The cels turn in octants. A planted shoe follows the exact movement vector between them.
const groundDepth=.65;
const strideLength=(dx,dy)=>78-11*abs(dy);
const vec=(x,y,z=0)=>({x,y,z});
const projectLeg=p=>xy(p.x,p.y+groundDepth*p.z);
function strideSample(phase,far,length){
 const u=phase/TAU+(far?.5:0),f=u-floor(u+.5),half=.15;
 if(abs(f)<=half)return {step:-length*f,lift:0,roll:0,planted:true};
 // Match ground velocity at both ends, recover the heel first, then swing the toe forward.
 const s=((f<0?1+f:f)-half)/(1-2*half);
 const arc=sin(PI*s)**2;
 return {step:length*(s*s*(3-2*s)-half-(1-2*half)*s)-2.8*arc*sin(TAU*s),
   lift:arc*(14+23*(1-arc)+3.6*sin(TAU*s)),roll:arc*(.32+.65*sin(TAU*s)),planted:false}
}
// Equal length two-link IK. Project the bend direction onto the plane perpendicular
// to the joint axis. The depth axis allows a bent limb to foreshorten without stretching.
function joint(a,b,pole,bone){
 const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,l2=x*x+y*y+z*z;
 const dot=(pole.x*x+pole.y*y+pole.z*z)/max(l2,1e-9);
 const px=pole.x-dot*x,py=pole.y-dot*y,pz=pole.z-dot*z;
 const h=sqrt(max(0,bone*bone-l2*.25))/max(1e-9,hypot(px,py,pz));
 return vec((a.x+b.x)*.5+px*h,(a.y+b.y)*.5+py*h,(a.z+b.z)*.5+pz*h)
}
function hunterRig(n,t,o={}){
 const {dx=0,dy=1,phase=0,move=0,power=0,strike=0,low=0,hurt=0,reverse=false,mode='',guard=0,order=0,fall=0}=o;
 const dir=(round(atan2(dx,dy)*4/PI)+8)%8,turn=min(dir,8-dir);
 const sign=dir>4?-1:1,side=turn>0&&turn<4,back=turn>2;
 const along=sin(turn*PI/4),depth=cos(turn*PI/4),front=abs(depth);
 const high=mode==='bolt'||mode==='heal',down=mode==='remote'||mode==='pulse';
 // Keep the outgoing uppercut separate from a queued ground hit.
 const release=o.release??strike;
 const slam=down?release:0,rush=mode==='speed'?release:0;
 const sweep=order===3?strike:o.from?.o.order===3?o.carry*o.from.o.strike:0,fin=order===4?strike:0;
 const rock=mode==='rock'?power:0,sway=cos(phase);
 const stance=max(guard,power,strike,low),run=move*(1-low)*(1-strike);
 const duck=low*10+power*6+rock*4+strike*2+rush*6+guard*2+hurt*5+sweep*2+slam*17+fall*24;
 const lean=along*((n===1?.32:.19)*run+.085*guard-.19*power+(.29+.1*fin)*strike+
    .24*rush+.34*low+.67*slam-hurt*.29+.63*fall-.14*(high?release:0));
 const hx=along*(strike*5-power*4-hurt*3+fin*1.5)+depth*sway*run*1.35;
 const breath=sin(3.2*t)*.49*(1-run)*(1-slam);
 let hy=-42+duck+run*(1.65*cos(2*phase)-1.25)+breath;
 const limbs=[],length=o.stride||strideLength(dx,dy);
 for(const i of [-1,1]){
   const far=i<0,lead=far===reverse;
   const step=strideSample(phase,far,length),travel=step.step*run;
   // Spread the feet once on entering guard. Left and right blows share the stance.
   const spread=(4.5+10*stance)*(1-run)+slam*(far?17:3);
   const lift=step.lift*run+(far?slam*4*along:0);
   const foot3=vec(i*(9*front+along*spread)+abs(dx)*travel,-5-lift,
     i*(2.4*along+depth*stance*5*(1-run))+dy*travel/groundDepth);
   if(fall){foot3.x=mix(foot3.x,far?-19:22,fall);foot3.y=mix(foot3.y,-5,fall)}
   const hip3=vec(hx+i*(6*front+1.4*along),1.6,i*along*2.3);
   // Lower the pelvis only if a long step would lock the knee.
   const reach=sqrt(max(0,39.85**2-(hip3.x-foot3.x)**2-(hip3.z-foot3.z)**2));
   hy=max(hy,foot3.y-hip3.y-reach);
   limbs.push({hip3,foot3,foot:projectLeg(foot3),lead,far,roll:step.roll*run*along+(far?slam*.4*along:0),
     planted:step.planted,lift,travel})
 }
 const width=turn===2?.82:side?.94:1;
 const fold=1-.48*front*slam-.08*fall;
 const transform=(x,y)=>xy(hx+x*width*cos(lean)-y*fold*sin(lean),hy+x*width*sin(lean)+y*fold*cos(lean));
 const head=transform(along,-48);
 head.y-=front*slam*6;
 const twist=(reverse?-1:1)*(strike*4-power*3)+sin(phase-.33)*run*2.4;
 for(const l of limbs){
   const {hip3,foot3,far,lead}=l,i=far?-1:1;
   hip3.y+=hy;
   const knee3=joint(hip3,foot3,vec(along+i*front*(.29+.22*stance+1.2*slam),0,depth+i*.15*along),20);
   l.knee3=knee3;l.hip=projectLeg(hip3);l.knee=projectLeg(knee3);
   // Sleeves and collar share the same rotated and foreshortened torso axes.
   const sh=transform(i*(12-8*along+along*twist),-28+i*along*1.4);
   const swing=i*sin(phase-.27),drive=n===1?-.27:.08;
   const upper=drive-.23+.88*swing,lower=upper+1.24+.25*swing;
   let x=i*(4.2-2*along),y=33.7,z=0;
   function pose(u,v,w,f){x=mix(x,u,f);y=mix(y,v,f);z=mix(z,w,f)}
   const pump=17.8*(sin(upper)+sin(lower));
   pose(along*pump+i*front*(3-4*swing),17.8*(cos(upper)+cos(lower))-depth*pump*.19,
     depth*pump*.72,run);
   pose(along*(far?23:14)+front*i*(-4),far?2:6,depth*(far?19:14),guard*(1-run));
   pose(-along*(19+i*4)+front*i*4,17,-depth*17,low);
   if(lead)pose(-along*(high?-9:20)+front*i*9,high?13:17,high?depth*7:-depth*12,power);
   else pose(along*23-front*i*5,high?9:2,depth*18,power);
   if(lead){
     const reach=[34.8,34,34.5,29,35][order],rise=[1,-1,6,-10,2][order];
     let tx=along*reach-front*i*4,ty=depth*16+rise+rush*2,tz=depth*28;
     if(high){tx=along*29+front*i*16;ty=-18;tz=depth*6}
     if(down){tx=along*9+front*i*9;ty=-5-sh.y;tz=0}
     pose(tx,ty,tz,strike)
   }else pose(-along*(rush?26:2)+front*i*4,rush?8:19,-depth*10,strike);
   pose(along*8+i*front*3,23,depth*6,hurt*(1-strike));
   pose(far?-14:12,-5-sh.y,0,fall);
   // Sweeping from a jab into a special keeps the previous wrist socket at entry.
   if(o.from){
     const prev=o.from.limbs[far?0:1].fist;
     pose(prev.x-sh.x,prev.y-sh.y,prev.z,o.carry)
   }
   const scale=min(1,35.55/max(.01,hypot(x,y,z)));
   x*=scale;y*=scale;z*=scale;
   const fist=vec(sh.x+x,sh.y+y,z);
   fist.ground=lead&&slam>.98;
   // A rearward elbow when running, flared out from the ribs in a frontal guard.
   const pole=vec(-y*along*.055+i*front*.94,x*along*.055+front*.94,-depth*.64+i*along*.27);
   const elbow=joint(vec(sh.x,sh.y),fist,pole,17.95);
   Object.assign(l,{sh,elbow,fist})
 }
 const hand=limbs[reverse?0:1].fist;
 return {n,t,o,limbs,head,sign,dir,turn,side,back,lean,hx,hy,hand,width,fold,
  handWorld:xy(hand.x*sign*roster[n].tall,hand.y*roster[n].tall)}
}
function drawHunter(r,coat=0){
 const {n,t,sign,limbs,head,side,back,lean,hx,hy,o,turn}=r;
 const {strike=0,power=0,guard=0,move=0,phase=0,fall=0,hurt=0}=o;
 const scale=roster[n].tall,flow=max(strike,power,move,o.low||0);
 at(0,0,sign*scale,scale);
 const leg=l=>hunterLeg(n,l.hip,l.knee,l.foot,side,l.far,coat,l.roll);
 const arm=(l,near)=>{
   const socket=xy(mix(l.sh.x,hx,near?.23:.08),l.sh.y-(near?2.4:1));
   hunterArm(n,l.sh,l.elbow,l.fist,strike>.4&&l.lead,coat,l.lead,near,socket)
 };
 const [far,near]=limbs;
 leg(far);leg(near);
 if(side||back)arm(far,false);
 // The neck continues into the collar when the torso bends toward the ground.
 const collar=xy(hx+31*r.fold*sin(lean),hy-31*r.fold*cos(lean));
 const chin=xy(head.x,head.y+8);
 line(outline,8.5,chin.x,chin.y,collar.x,collar.y);
 line(shadeSkin[n],6.9,chin.x,chin.y,collar.x,collar.y);
 at(hx,hy,r.width,r.fold,lean);
 hunterTorso(n,coat,back,side,t,flow);
 if(back&&n===1)shape('#bdcaee','M-13 -26 Q-5 -19 13 -27 L10 -22 Q-5 -16 -13 -26');
 if(back&&n===3){line('#53698c',1,-12,-29,0,-20,12,-29);line('#1a2a43',1,0,-20,0,0)}
 if(n===3&&!back&&side&&flow){
   at(4,-30,1,1,.65*flow+.13*sin(phase-.5)*move);
   oshape('M-2 0 L2 0 L3 14 L0 18 L-3 14Z','#cf3441',.75);done()
 }
 done();
 if(!side&&!back)arm(far,true);
 if(back)arm(near,true);
 at(head.x,head.y,1,1,-lean*.16+power*.08+fall*.7+hurt*.21+.035*move*sin(phase-.5));
 hunterHead(n,side,back,fall>.2||hurt>.44||(t+1.7)%4.85<.09&&!guard,guard||power>.3,turn);
 done();
 if(!back)arm(near,true);
 done()
}

const unit=x=>clamp(x,0,1);
const ease=x=>unit(x)**2*(3-2*unit(x));
const ramp=(x,a,b)=>ease((x-a)/(b-a));
function liveRig(t){
 const m=A.act;
 let o={dx:A.dx,dy:A.dy,move:ease(A.gait),phase:A.phase,
   hurt:unit(A.hurt/.39),guard:ease(A.stance),low:sin(A.dash/DASH_TIME*PI)};
 if(A.down||A.result==='lost'){
   const fall=ramp(1.38-A.down,.1,.77);
   return hunterRig(P.fighter,t,{dx:A.dx||1,dy:0,fall,hurt:(1-fall)*.9})
 }
 if(m){
  const time=m.time,fire=m.wind,age=time-fire;
  const shot=ramp(age,-min(.16,fire*.71),0)*(1-ramp(age,m.end*.18,m.end*.96));
  const wind=ramp(time,0,fire*.46)*(1-ramp(age,-min(.16,fire*.71),0));
  Object.assign(o,{dx:m.dx,dy:m.dy,reverse:m.order===2,mode:m.mode,order:m.order||0,
   strike:shot,power:wind*(m.slot<0?.38:1)});
  if(m.from&&time<.11){
   o.from=m.from;o.release=shot;o.carry=1-ramp(time,0,.11);
   o.strike=mix(o.strike,m.from.o.strike,o.carry);
   o.power*=1-o.carry
  }
 }
 return hunterRig(P.fighter,t,o)
}
