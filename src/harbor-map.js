// Sunny, low tide in Qingfan Harbor. Limestone quays meet a warm market
// court and a slate lane up the hill. Doorsteps, jetty heads and both fork
// approaches share the original world coordinates and walking surface.
const harborDistricts=[
 {
  surface:{color:[197,188,154],size:[25,12],joint:'#8e89687d',light:'#fff0c567'},
  ground:[[296,778],[310,774],[332,775],[347,774],[363,775],[382,772],[400,775],[403,783],[395,789],[367,791],[330,790],[301,786]],
  place(){
   harborPiers.forEach(({x},i)=>{add('pier',x,781,1,i);add('boat',x+10,801,.92,+(x===350))})
   tree(307,783,1.18);tree(393,779,1.3,1);tree(340,782,.82,1);
   for(const [x,y,v] of [[326,778,0],[320,779,1],[342,779,0],[359,782,1],[377,775,0],[376,781,2],[315,774,0]])add('crate',x,y,1,v);
   for(const [x,y] of [[345,783],[355,783],[310,778],[375,769]])add('lamp',x,y);
   for(const x of [306,328,336,363,372,396])add('fence',x,785);
  }
 },
 {
  surface:{color:[229,200,150],size:[19,10],joint:'#aa805985',light:'#fff5d293'},
  ground:[[315,761],[329,757],[339,748],[360,747],[373,754],[376,762],[392,770],[394,776],[376,778],[361,775],[343,777],[330,776],[319,771]],
  place(){
   house(322,761,1.14,0);house(335,750,1,1);house(363,751,1.05,0);house(302,775,1,2);
   tower(383,764.6,1.06);stall(368,767,1,0);stall(334,775,.91,1);
   tree(311,766,1.18);tree(324,753,1.3,1);tree(374,754,1.35);
   add('crate',363,769,1,1);add('crate',343,759);
   add('lamp',344,762);add('lamp',358,761);
   add('flags',344,762,1,14);add('flags',315,765,1,15);
   add('sign',360,758)
  }
 },
 {
  surface:{color:[176,187,166],size:[16,9],joint:'#707c6988',light:'#f7f1c277'},
  ground:[[342,747],[345,737],[352,729],[370,720],[376,713],[372,697],[375,690],[380,698],[385,715],[384,724],[378,730],[365,736],[360,739],[354,745],[356,752],[346,754]],
  place(){
   add('sign',366,726);
   add('lamp',373,720);add('lamp',386,726);
  }
 }
];
const harborPiers=[
 {x:317,name:'西栈桥',paint:'#a64935'},
 {x:350,name:'中栈桥',paint:'#2e606b'},
 {x:386,name:'东栈桥',paint:'#66804b'}
];
function harborPaving(x,y){
 if(x<296||x>403||y<690||y>791)return null;
 for(const {ground,surface} of harborDistricts){
  let inside=false;
  for(let i=0,j=ground.length-1;i<ground.length;j=i++){
   const [u,v]=ground[i],[p,q]=ground[j];
   if((v>y)!==(q>y)&&x<(p-u)*(y-v)/(q-v)+u)inside=!inside
  }
  if(inside)return surface
 }
 return null
}
function populateHarbor(){
 for(const district of harborDistricts)district.place();
 // Dialogue and case logic depend on these actors retaining their order and positions.
 villager(357,769,'领航员 · 澄','北边的风铃坡有一串会发光的蹄印。走到草坡上，用「凝」看看。点左上的委托，我会给你带路。',1);
 villager(329,769,'果商','回声石阵的玄龟会敲响晶壳。听见回声时，贴着它站反倒安全。',2);
 villager(348,795,'船工','星砂湾的海水一到傍晚就会变成银色。',3)
}

function drawHarborGround(left,top,right,bottom,t){
 if(right<296||left>403||bottom<690||top>812)return;
 for(const {x} of harborPiers){
  // The pier sprite covers the inboard end of each mooring rope.
  const bob=boatBob(t,x+10);
  at(x*10,7990);
  line('#164b5680',3,36,2,61,23+bob/2,85,14+bob);
  line('#875e3e',2.6,36,-1,61,20+bob/2,85,11+bob);
  line('#ebc17a',1.1,38,-1,61,19+bob/2,84,11+bob);
  done();
 }
 at(3500,7655);
 const brass='#ae8760',stone='#fff0cb';
 ring(0,0,34,30,'#997b59',2.4);ring(0,0,30,26,'#f9e3b3',2);
 poly(brass,0,-25,6,-7,24,0,6,6,0,23,-6,6,-24,0,-6,-7);
 poly(stone,0,-20,0,0,-20,0,-4,-4);poly(stone,20,0,4,4,0,19,0,0);
 ring(0,0,5,5,'#844b3f',2);
 done();
}
