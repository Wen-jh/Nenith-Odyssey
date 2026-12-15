function shot(w,h,name){
 VW=w;VH=h;const frame=surface(w,h);switchC(frame);paint();emit(name,frame)
}
const step=k=>{for(let j=0;j<k;j++)tick(1/60)};
for(let [w,h] of [[1280,720],[390,844],[340,568],[667,375],[844,390],[768,1024]]){
 P=fresh();A=model();
 shot(w,h,'port'+w);
 openGuide();shot(w,h,'guide'+w);
 for(let i=0;i<3;i++){
   startSpar(trials[i].id);step(66);
   shot(w,h,'spar'+w+'-'+i);
   if(w===1280){step(11);shot(w,h,'hit'+i);step(780);shot(w,h,'result'+i)}
   leaveSpar(true)
 }
}
