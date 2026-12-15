VW=1280;VH=720;let frame=surface(VW,VH);switchC(frame);
const fps=24;
let total=0,crossed=false;
function play(count){
 for(let i=0;i<count;i++){
  for(let j=0;j<3;j++)tick(1/(fps*3));
  if(video||i===count-1)paint();
  if(video)write(frame);
  total++
 }
}
function go(n){
 follow();let timeout=1800;
 while(A.route.length&&timeout-->0){
   if(video)play(1);
   else for(let j=0;j<3;j++)tick(1/(fps*3));
   if(!crossed&&abs(P.x-bridges[2].x)<.6&&abs(P.y-bridges[2].y)<6){crossed=true;paint();emit('bridge',frame)}
 }
 if(timeout<=0||distance(P,n)>.01)throw Error('arrival failed');
 console.error('Reached',n.x,n.y,total/fps)
}
play(30);emit('harbor',frame);
openMenu('map');play(48);emit('atlas',frame);closeMenu();play(9);
for(let i=1;i<=3;i++){
 go(sites[i]);play(18);emit('stop'+i,frame);scan();play(40);emit('trace'+i,frame)
}
go(sites[4]);play(32);emit('lake',frame);hush();play(15);go(lookout);play(28);emit('approach',frame);
interact();play(61);emit('deer',frame);
if(P.stage!==4||!crossed)throw Error('missing observation or bridge');
console.error(total+' frames');
