// Illustrated scenery. Original sprites are drawn once, then reused at multiple scales.
const spriteCache=new Map();
const leaves=[
 ['#225a50','#247352','#389455','#69b844','#98d749','#d6ed6d'],
 ['#366640','#518636','#7faf3b','#a4cd36','#cae655','#fff087'],
 ['#174955','#226454','#2a805f','#4b9c63','#74c16c','#abde81'],
 ['#833e45','#ba4c3b','#d5622d','#ec862d','#ffae36','#ffda66'],
 ['#185054','#176652','#118864','#27ad6c','#62c95e','#ade569']
];
function crown(x,y,r,p,rand){
 ell(x+2,y+5,r,r*.75,p[0]);ell(x,y,r,r*.78,p[1]);
 for(let i=0;i<18;i++){
   let a=i*2.4,d=sqrt((i+.2)/18)*r*.88,u=x+cos(a)*d,v=y+sin(a)*d*.76;
   let z=r*(.27+rand()*.18),k=(u-x+v-y)/r>.65?1:2;
   ell(u+1,v+3,z,z*.87,p[k-1]);ell(u,v,z,z*.84,p[k]);
   ell(u-z*.2,v-z*.23,.84*z,.56*z,p[k+1],-.16)
 }
 for(let i=0;i<150;i++){
   const a=rand()*TAU,d=sqrt(rand())*r,u=x+cos(a)*d,v=y+sin(a)*d*.78;
   let k=clamp(round(3.25+rand()-(u-x+v-y)*1.36/r),1,5);
   let w=(rand()*.07+.047)*r;
   ell(u,v,w,w*.48,p[k],rand()*1.5-1);
   if(i%4===0)ell(u+w*.7,v-2,w*.7,w*.4,p[min(5,k+1)],.63)
 }
}
function foliage(v,rand,bush=false){
 const p=leaves[v];
 if(bush){
   crown(-9,-11,12,p,rand);crown(6,-17,16,p,rand);
   for(let i=0;i<13;i++)ell(rand()*29-15,-rand()*17-4,2,2,i%2?'#ff9064':ivory);
   return
 }
 shape('#654137','M-17 1 Q-5 -8 -9 -60 L-29 -83 L-3 -68 L2 -90 L7 -65 L24 -76 L9 -51 Q5 -8 17 1 L5 -2 L0 3 L-6 -2Z',ink,1.6);
 shape('#b47241','M-13 0 Q-4 -13 -8 -54 L-2 -50 L-3 -11 Z');
 line('#432f36',2,1,-37,2,-16,5,-6);
 if(v===2){
  for(let i=0;i<4;i++){
   let h=57+i*26,w=53-i*8;
   for(let j=0;j<2;j++){
     at(0,-h-j*5,w/60,w/58);
     poly(p[i>1?j+2:j],-59,21,-34,-9,0,-65,35,-5,60,21,29,16,37,29,9,24,1,34,-20,24,-39,27,-33,17);
     for(let n=0;n<34;n++){
       let x=(rand()-.5)*84;
       line(p[clamp(3+j+round(rand()-x/35),1,5)],2.5,x,abs(x)*.8-30,x*1.15-2,abs(x)*.8-23)
     }
     done()
   }
  }
  return
 }
 crown(1,-62,39,p,rand);crown(27,-79,34,p,rand);crown(-30,-78,32,p,rand);
 crown(-5,-100,45,p,rand);
 if(v===1)for(let i=0;i<18;i++){
  let u=rand()*89-46,y=-rand()*51-47;
  ell(u,y,3.9,4.4,'#c05827');ell(u-1,y-1.5,3.4,3.5,'#ff9935');ell(u-2,y-3,1.5,1.1,'#ffde72')
 }
}
function flowerBox(x,y,w,rand){
 box(x,y,w,9,'#733938',2);box(x,y+1,w-1,4,'#be6242',1);
 for(let i=0;i<w;i+=3){
   ell(x+i,y-2,4,4,i%2?'#517133':'#7fb232');
   ell(x+i+1,y-3-rand()*5,2.4,2.4,[ivory,'#fa8065',gold,'#fff'][floor(rand()*4)])
 }
}
function windowPane(x,y,rand){
 box(x-13,y-3,26,33,timber,3);box(x-10,y,20,27,'#26455b',2);
 box(x-8,y+3,16,21,grad(0,y,0,y+26,'#234559','#63bdd0'));
 line(ivory,2.2,x,y+2,x,y+25);line(ivory,2.2,x-9,y+12,x+9,y+12);
 for(let i of [-1,1]){
  box(x+i*16-3,y-1,7,29,'#278488');
  for(let j=0;j<5;j++)box(x+i*16-3,y+j*5+1,7,1,'#63b1a5')
 }
 flowerBox(x-15,y+26,30,rand)
}
const roofs=[['#823a33','#af4332','#d95530','#f47b42','#ffab60'],['#244559','#1c586a','#227582','#37999b','#6dc7b0'],['#713844','#a05347','#cf7840','#e4944c','#ffcf65']];
const houseDoorHeight=84;
function houseArt(v,rand){
 const r=roofs[v];
 poly('#413038',-89,-119,88,-119,88,0,-89,0);
 box(-85,-118,170,114,'#ffe0a0');box(-84,-104,164,94,'#ffedc1');
 box(-85,-111,170,24,'#d69a64');
 poly('#efbc7e',-85,-84,86,-103,86,-81,16,-69);
 for(let x of [-85,-26,22,80]){box(x,-111,6,107,timber);box(x,-107,2,99,'#bd6840')}
 for(let i=0;i<12;i++)box(-86+i*14.2,-9,13.4,7,i%3?'#b39175':'#92736b',1);
 for(let x of [-54,54])windowPane(x,-62,rand);
 box(-26,-houseDoorHeight,52,houseDoorHeight,timber,[23,23,0,0]);
 box(-21,5-houseDoorHeight,42,houseDoorHeight-5,'#185362',[20,20,0,0]);
 for(let i=-16;i<=16;i+=8)line('#26747a',3.6,i,-53,i,-2);
 ell(0,-62,10,10,gold);ell(0,-62,8,8,sea);
 line(ivory,1.5,-7,-62,7,-62);line(ivory,1.5,0,-69,0,-55);ell(13,-34,2.4,2.4,gold);
 box(-23,-3,46,6,'#9d7761',1);box(-26,2,52,5,'#e0c39e',2);
 at(0,-40);
 box(48,-157,19,43,'#b37254');box(48,-157,13,43,'#ffdc9f');
 box(44,-159,27,8,timber);box(45,-160,25,4,r[3]);
 poly(timber,-99,-65,-72,-130,76,-130,100,-65,97,-57,-96,-57);
 for(let row=0;row<7;row++){
   let w=74+row*3.5,y=-131+row*9.6;
   for(let x=-w;x<w;x+=11.5){
     let ww=min(w-x,11.3);
     box(x,y,ww,12,r[1],2);
     box(x,y,ww,9.7,r[2+ +(rand()>.55)],2);
     box(x+1,y+2,ww*.25,7,r[4],1)
   }
 }
 line(r[0],6,-96,-62,96,-62);
 line(r[4],4,-96,-65,96,-65);
 for(let side of [-1,1]){line(r[0],6,side*73,-130,side*97,-65);line(r[4],2,side*71,-130,side*95,-65)}
 line(r[0],9,-76,-132,77,-132);line(r[3],6,-76,-134,77,-134);line(r[4],2,-76,-136,77,-136);
 // Projecting dormer and its enamel sun emblem
 poly('#662c32aa',-34,-63,-2,-112,43,-69,36,-58,-28,-55);
 poly(timber,-30,-52,-30,-86,0,-113,30,-86,30,-52);
 poly('#ffe6b0',-25,-57,-25,-85,0,-107,25,-85,25,-57);
 line(r[0],10,-37,-80,0,-114,37,-80);line(r[3],6,-37,-84,0,-118,37,-84);line(r[4],2,-37,-87,0,-121,37,-87);
 ell(0,-78,14,14,timber);ell(0,-78,11,11,'#2a6373');ring(0,-78,10,10,gold,2);
 poly(ivory,0,-88,2,-80,9,-78,2,-76,0,-68,-2,-76,-9,-78,-2,-80);
 done();
 for(let x of [-81,82]){ell(x,-7,8,8,'#b75739');flowerBox(x-7,-13,15,rand)}
}
function towerArt(mill){
 const r=mill?roofs[1]:roofs[0], w=mill?58:49;
 ell(0,-6,w,17,'#775555');
 poly('#fff2ce',-w,-7,-29,-174,29,-174,w,-7);
 ell(0,-8,w,11,'#f8deb3');
 for(let i=0;i<2;i++){
   let y=-128+i*72,k=w+(w-29)*(y/167);
   poly(r[2],-k,y,k,y,k+3,y+27,-k-3,y+27);ell(0,y+27,k+3,5,r[2]);ell(0,y,k,5,'#fff2ce')
 }
 poly('#8b545647',7,-170,29,-170,w,-7,25,1);
 for(let y of [-150,-104]){box(-8,y,16,22,'#643e39',6);box(-5,y+3,10,17,sea,4);line(ivory,1.4,-4,y+12,4,y+12)}
 box(-24,-77,48,79,timber,[21,21,0,0]);box(-19,-72,38,74,sea,[17,17,0,0]);ell(12,-29,2.3,2.3,gold);
 box(-19,0,38,5,'#a0836a',1);box(-23,4,46,5,'#f1ce9d',1);
 for(let i=0;i<9;i++)line(ink,2,-40+i*10,-188,-40+i*10,-166);
 box(-27,-207,54,40,ink,4);
 for(let i=0;i<4;i++)box(-24+13*i,-203,10,33,i===0?'#fee6a1':'#fff7c9',1);
 line(ink,3,-41,-188,41,-188);
 box(-45,-168,90,9,ink,2);box(-44,-168,87,3,'#cd8453');
 poly(r[0],-39,-205,0,-237,39,-205);poly(r[3],-38,-209,0,-239,19,-209);
 line(r[4],3,-35,-210,32,-210);line(ink,3,0,-235,0,-263);
 poly('#f55237',0,-263,36,-259,0,-250);ell(0,-264,3,3,gold)
}
function blades(t){
 at(0,-151,1,1,t*.37);
 for(let j=0;j<4;j++){
   c.rotate(PI/2);box(-3,-96,7,96,timber);poly('#fff7d8',-1,-95,23,-93,16,-29,0,-23);
   line('#89503b',2.5,0,-96,23,-94,17,-28,0,-23);
   for(let i=0;i<5;i++)line('#ca8a59',2,0,-35-i*12,17+i,-39-i*12)
 }
 ell(0,0,10,10,timber);ell(0,0,7,7,gold);ell(0,0,3,3,'#754537');done()
}
function stallArt(v,rand){
 const r=roofs[v];
 for(let x of [-45,41])box(x,-65,5,65,timber);
 box(-46,-21,94,21,'#95492f',2);
 for(let i=0;i<3;i++){
   let x=-46+i*32;box(x,-27,30,16,'#643730',2);
   for(let j=0;j<13;j++){
    let u=x+3+rand()*24,y=-24+rand()*8;
    ell(u,y,4,4,['#f04524','#ffb333','#98ce45'][i]);ell(u-1,y-1,1.3,1.3,ivory)
   }
   box(x-1,-14,32,4,'#d88943')
 }
 for(let j=0;j<9;j++){
   const x=-54+j*12;
   poly(j%2?ivory:r[3],x,-43,x+12.5,-43,x*.85+10.6,-72,x*.85,-72);
   box(x,-45,12,12,j%2?'#ffdc9f':r[2],[0,0,6,6])
 }
 line(r[0],3,-46,-73,46,-73);
}
function dock(bridge,variant){
 const count=bridge?21:19,w=bridge?300:80,h=bridge?120:300;
 at(-w/2,bridge?-60:0);
 box(6,8,w,h,'#164c5866');box(0,0,w,h,'#673f34');
 for(let i=0;i<count;i++){
   const x=bridge?i*w/count:0,y=bridge?0:i*h/count,dx=bridge?w/count-1:w,dy=bridge?h:h/count-1;
   box(x,y,dx,dy,['#bf7444','#dc8e51','#d2874e','#eaab67','#cc8244'][i%5],1);box(x,y,dx,2,'#ffc981');
   for(let k=0;k<4;k++)box(x+dx*((i*301+k*41)%71)/110,y+dy*((i*47+k*27)%83)/100,dx*.29,1.2,'#8d52387a');
   for(let j of [.08,.91])ell(x+dx*(bridge?.5:j),y+dy*(bridge?j:.5),1.55,1.55,'#653934')
 }
 for(let side of [0,1]){
   let u=bridge?0:w*side,v=bridge?h*side:0;
   if(bridge){box(0,v-16,w,6,timber);box(0,v-17,w,2,'#ed9e57')}
   for(let j=0;j<=5;j++){
    let a=u+(bridge?j*60:0),b=v+(bridge?0:j*60);
    box(a-5,b-22,11,22,timber,2);box(a-4,b-20,5,19,'#b66c42');
    box(a-6,b-16,13,4,'#ffe3a0');ell(a,b-22,6.5,4,'#e9ac67');ell(a,b-22,4,2,'#9f5035')
   }
 }
 if(!bridge){
  const {name,paint}=harborPiers[variant];
  box(13,4,w-26,24,'#663f34',3);
  box(14,3,w-28,22,paint,2);
  box(18,5,w-36,1.3,'#fff3cf91');
  label(name,w/2,15,13,ivory)
 }
 done()
}
function boatArt(v){
 ell(0,7,33,74,'#06456554',.08);ring(-4,6,32,71,'#d9f7de73',2);
 shape('#8f4533','M0 -74 Q46 -28 21 56 Q0 66 -21 56 Q-46 -28 0 -74Z',ink,3);
 shape('#d99556','M0 -69 Q39 -27 18 49 Q0 54 -18 49 Q-39 -27 0 -69Z',ivory,3);
 for(let y of [-27,0,26,39])box(-20,y,40,6,'#8c4436');
 line(timber,4,0,35,0,-99);
 poly('#fff4d6',-2,-93,-42,-16,-2,-8);poly(v?'#217890':'#e95e38',-2,-84,-36,-19,-2,-12);
 shape('#fff6d7','M5 -88 Q47 -54 45 4 Q24 -3 4 1Z', '#f1b46a',1.8);
 shape(v?'#3195a4':'#f57844','M9 -76 Q32 -46 37 -5 L27 -7 Q24 -42 9 -76');
 poly('#ef5534',0,-99,31,-97,0,-85)
}
function propArt(kind,v,rand){
 switch(kind){
  case 'chimes':
   for(let side of [-1,1]){
    box(side*72-4,-139,9,139,timber,2);box(side*72-3,-136,3,132,'#df9751');
    box(side*72-6,-113,13,8,gold,2);box(side*72-7,-12,14,13,'#795548',2)
   }
   line(timber,10,-93,-145,-52,-141,0,-140,52,-141,93,-145);
   line('#e8893a',5,-93,-149,-52,-145,0,-144,52,-145,93,-149);
   line(gold,2,-91,-152,0,-147,91,-152);
   for(let i=-2;i<=2;i++){
    let x=i*26,y=-129+abs(i)*5;
    line(ink,1.5,x,-140,x,y);ell(x,y,4,4,'#a45235');
    box(x-7,y+2,14,10,i%2?'#c25f31':'#298f8d',[7,7,2,2]);
    box(x-8,y+10,16,3,gold,1);line(timber,1,x,y+12,x,y+19);
    poly(i%2?'#ee603b':'#fae7b5',x-3,y+18,x+3,y+18,x+1,y+29,x-5,y+31)
   }
   break;
  case 'mushrooms':
   for(let i=0;i<4;i++){
     at([-19,13,2,26][i],[-1,-5,3,7][i],[.83,1.45,.55,.71][i]);
     shape('#b0e4be','M-7 0 Q-2 -9 -6 -22 L5 -22 Q3 -9 8 0 Q1 3 -7 0');
     ell(0,-20,17,6,'#165765');ell(0,-21,14,4,'#edffd3');
     shape(i%2?'#168996':'#457abb','M-18 -20 Q-15 -43 0 -42 Q16 -41 18 -20 Q0 -26 -18 -20');
     for(let j=0;j<8;j++)ell(rand()*21-11,rand()*10-37,1.7,1.6,'#c5ffde');
     done()
   }
   break;
  case 'shade':
   line(timber,5,0,0,0,-68);ell(0,-69,45,27,timber);
   for(let j=0;j<10;j++){
    let a=j*TAU/10,b=(j+1)*TAU/10;
    const u=45*cos(a),z=-69+27*sin(a),u2=45*cos(b),z2=-69+27*sin(b);
    poly(j%2?'#fff4c5':v?'#159a9d':'#f16536',0,-82,u,z,u2,z2);
    line(j%2?'#e4c67c':v?'#116379':'#cd4532',4,u,z,u2,z2)
   }
   ell(0,-82,5,4,gold);break;
  case 'palm':
   shape('#9a5641','M-7 1 Q15 -62 -4 -111 L5 -113 Q26 -65 6 0Z',timber,1.6);
   for(let j=1;j<=9;j++)line('#edac65',2.5,8*sin(j*.297)-3,-10*j,8*sin(j*.297)+6,-10*j+3);
   at(2,-108,1,.88);
   for(let j=0;j<9;j++){
     c.rotate(.71);
     shape(j%2?'#3ba955':'#287552','M0 0 Q49 -40 77 6 L56 -2 L58 3 L43 -3 L46 5 L25 -2 L29 6Z');
     shape(j%2?'#bed84d':'#7cc344','M0 0 Q49 -40 77 6 Q44 -18 0 0')
   }
   done();for(let j=0;j<3;j++){ell(-8+9*j,-103+j%2*6,6,8,timber);ell(-10+9*j,-105+j%2*6,4,5,'#ce7735')}break;
  case 'banner':
   line(timber,6,-42,-9,-42,-111);line(timber,6,42,-9,42,-111);
   box(-50,-108,100,6,'#bf5d33',1);box(-49,-106,98,2,'#f8c24a');
   for(let j of [-1,0,1]){poly('#d84327',j*29-12,-101,j*29+12,-101,j*29+12,-74,j*29,-65,j*29-12,-74);sparkle(j*29,-85,8,ivory)}
   break;
  case 'sign':
   box(-3,-41,6,41,timber);poly('#844531',-22,-40,15,-40,26,-31,15,-22,-22,-22);poly('#edab56',-21,-40,13,-40,23,-32,13,-25,-21,-25);
   line(ivory,2.8,-11,-32,12,-32);line(ivory,2.8,8,-36,12,-32,8,-28);break;
  case 'fence':
   for(let j of [-15,-6]){box(-41,j,82,6,'#80412d');box(-41,j,82,3,'#da8245')}
   for(let x of [-36,0,36]){box(x-3,-21,7,23,timber);box(x-3,-21,5,21,'#d38041');ell(x,-20,4,2,ivory)}
   break;
  case 'flags':
   for(let x of [0,v*10]){line(timber,4,x,0,x,-67);ell(x,-68,4,4,gold)}
   for(let i=0;i<10;i++){
    const x=i*v,y=-65+sin(i*.314)*12;
    line(timber,1.6,x,y,x+v,-65+sin((i+1)*.314)*12);
    poly(['#f65533',ivory,'#1b9298',gold][i%4],x+1,y,x+v-1,y+1,x+v*.53,y+15)
   }break;
  case 'crate':case 'cart':
   if(kind==='cart')at(0,0,1.8);
   box(-13,-19,26,20,'#743b2d',2);box(-11,-18,22,16,'#c2703b');box(-13,-24,26,7,'#ffb859');
   line('#ed9a4d',3,-11,-16,11,-3);line('#f4ad5a',3,-11,-3,11,-16);
   if(v||kind==='cart')flowerBox(-13,-22,26,rand);
   if(kind==='cart'){for(let x of [-12,12]){ell(x,-3,6,6,timber);ell(x,-3,3,3,gold)}done()}break;
  case 'lamp':
   box(-4,-56,7,56,ink);box(-7,-6,14,7,ink,1);box(-9,-66,18,20,ink,3);box(-6,-63,12,14,'#ffcf52',2);
   poly(ink,-13,-65,0,-78,13,-65);line(ivory,3,-3,-59,-3,-53);ell(0,-77,2.4,2.4,gold);break;
  case 'rock':case 'pillar':{
   const h=kind==='pillar'?v?67:111:24;
   poly('#46605f',-23,0,-19,-h+5,-9,-h,15,-h,23,-h+7,23,-3,13,3,-9,5);
   poly('#889e86',-22,-2,-18,-h+4,-3,-h+9,-7,2);
   poly('#617f77',-5,1,-3,-h+7,11,-h+9,15,0);
   poly('#c6d1a4',-20,-h+6,-7,-h-2,14,-h,22,-h+7,-1,-h+11);
   if(h>30){box(-26,-h+4,51,10,'#b2b99a',2);box(-25,-9,51,12,'#819381',2);poly('#57eacc',-5,-h*.46,0,-h*.65,5,-h*.46,0,-h*.3)}
   for(let j=0;j<13;j++)ell(rand()*33-16,-rand()*7,rand()*8,3,j%2?'#6eac3d':'#408154');
  }break;
  case 'arch':
   for(let x of [-48,48]){at(x,0,.64,1);propArt('pillar',0,rand);done()}
   box(-72,-116,144,18,'#557275');box(-77,-120,154,8,'#adc694');box(-62,-94,124,8,'#526a65');
   poly(gold,-14,-105,0,-125,14,-105,0,-85);poly('#25686e',-9,-105,0,-118,9,-105,0,-92);break;
  case 'bloom':
   for(let j=0;j<11;j++){
    let x=rand()*30-15,y=-5-rand()*17;
    line('#26765c',2,x/2,0,x,y);ell(x,y,4,3,[ivory,'#ff8956','#79f6dd'][v],rand()-.5);ell(x,y-1,1.65,1.6,gold)
   }break;
 }
}
function sprite(kind,v){
 const key=kind+v;if(spriteCache.has(key))return spriteCache.get(key);
 const [w,h,ax,ay]=({chimes:[212,186,106,164],banner:[120,139,60,126],palm:[190,210,95,192],tree:[180,210,90,190],house:[230,230,115,210],tower:[160,310,80,284],bridge:[328,195,164,116],pier:[120,362,60,38],boat:[130,208,65,119],arch:[176,160,88,140],pillar:[80,155,40,140],flags:[200,100,20,87],stall:[140,105,70,90]})[kind]||[100,107,50,89];
 const cv=surface(w*2,h*2),old=switchC(cv),rand=seed(45668+v*33);
 c.scale(2,2);c.translate(ax,ay);
 switch(kind){
   case 'tree':case 'bush':foliage(v,rand,kind==='bush');break;
   case 'house':houseArt(v,rand);break;
   case 'tower':towerArt(v);break;
   case 'bridge':case 'pier':dock(kind==='bridge',v);break;
   case 'boat':boatArt(v);break;
   case 'stall':stallArt(v,rand);break;
   default:propArt(kind,v,rand)
 }
 c=old;let sp={cv,w,h,ax,ay};spriteCache.set(key,sp);return sp
}
const boatBob=(time,x)=>3*sin(time*2+x);
function scenery(o,t){
 const {kind,v,s}=o,{cv,w,h,ax,ay}=sprite(kind,v);
 at(o.x*10,o.y*10+(kind==='boat'?boatBob(t,o.x):0),s);
 c.drawImage(cv,-ax,-ay,w,h);
 if(kind==='tower'&&v)blades(t);
 if(kind==='mushrooms')halo(7,-40,52+6*sin(t*3+o.x),'#7dffdc7e');
 if(kind==='lamp')halo(0,-55,19,'#ffeb7d55');
 done()
}
function objectShadow({x,y,s,kind}){
 const sizes={mushrooms:[32,10],shade:[47,24],palm:[40,19],house:[98,34],tower:[59,25],tree:[49,24],bush:[22,8],stall:[54,15],pillar:[27,12],arch:[69,15],rock:[26,9],cart:[25,9],crate:[16,6]};
 if(!sizes[kind])return;
 const [w,h]=sizes[kind];
 at(x*10,y*10,s);shadow(w*.21,-h*.25,w,h);
 if(kind==='tree'){ell(28,-5,54,31,'#0a605122',.15);ell(2,1,15,7,'#23463ca3')}
 done()
}
