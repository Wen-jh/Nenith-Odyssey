// Each shot plays the game's own input handlers. Render at 24 fps, sample the
// close-up exercise at 32 fps so the brief contact poses are easier to see.
VW=1280;VH=720;const frame=surface(VW,VH);switchC(frame);
let count=0;
function play(frames,name){
 for(let i=0;i<frames;i++){
  for(let j=0;j<3;j++)tick(1/(A.drill?96:72));
  if(video||i===frames-1)paint();
  if(video)write(frame);
  count++
 }
 if(name)emit(name,frame)
}
function key(k,frames,name){
 pressKey(k);A.keys.delete(k);play(frames,name)
}
play(20,'start');openMenu('team');play(39,'hunters');closeMenu();
key('b',14);
key('k',20,'charge');play(14,'rock');play(23);
key('l',18,'paper');play(27);
key('k',11);key('k',11,'scissors');play(24);
key('2',14);key('k',14,'speed');play(26);
key('l',21,'bolt');play(35);
key('3',14);key('k',19,'chain');play(29);
key('l',24,'heal');play(31);
key('4',14);key('l',17,'pulse');play(23);
key('k',25,'remote');play(37);
if(A.damageTotal!==141)throw Error('mark or remote attack failed');
key('b',8);key('3',10);key('m',14);key('k',40,'dowsing');key('m',8);key('1',6);
pressKey('d');play(24);release();play(12);
console.error('Combat reel '+count+' frames')
