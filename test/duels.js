// Inputs run through the same handlers as play. Two 60 Hz steps per frame,
// exported at 24 fps for a slightly slowed combat reel. No state injection.
VW=1280;VH=720;
const frame=surface(VW,VH);switchC(frame);
let count=0;
function play(n,shot){
 for(let j=0;j<n;j++){
   tick(1/60);tick(1/60);count++;
   if(video||shot&&j===n-1)paint();
   if(video)write(frame)
 }
 if(shot)emit(shot,frame)
}
function key(k){pressKey(k);A.keys.delete(k.toLowerCase())}
function until(fn,maxFrames=210){
 let i=0;
 while(!fn()&&i++<maxFrames)play(1);
 if(!fn())throw Error('missed cue at '+count+' / '+A.time+' : '+[A.spar,A.act?.mode,A.links,A.result,A.enemy?.hp,P.hp])
}
function combo(){
 pressKey('j');until(()=>A.links===3);A.keys.delete('j');key('k')
}
function note(){console.error(count,A.spar,P.fighter,A.damageTotal,A.evades,A.links,A.result,P.hp)}
play(10,'intro');
for(let keys of ['d','dw','w','wa','a','as','s','sd']){
 for(let k of keys)pressKey(k);
 play(5);release()
}
play(7);key('v');play(40,'catalogue');
key('Enter');play(4);combo();play(13,'link');play(12,'stone');note();
until(()=>!A.act);key('l');play(27,'ranged');
until(()=>!A.act);pressKey('j');until(()=>!!A.result);
play(12,'shatter');play(34,'win');note();
key('v');key('2');key('v');key('ArrowRight');play(19,'hawk');
key('Enter');play(33,'lane');until(()=>A.enemy.lock&&A.enemy.wait<.15);
pressKey('s');key('Shift');A.keys.delete('s');key('k');play(6,'evade');
play(8,'thunder');until(()=>!A.act);key('l');play(17,'storm');play(19);note();
key('v');key('3');key('v');key('ArrowLeft');play(18,'geode');
key('Enter');play(33,'ring');key('k');play(14,'silver');play(20);note();
key('l');play(22,'cure');play(20);key('4');play(6);
key('l');play(31,'sonar');key('k');play(22,'fist');play(21);note();
key('v');key('1');key('b');play(9);combo();play(12,'drillcharge');play(13,'drillhit');play(26);
key('b');play(5);key('v');play(21);
console.error('Duel reel',count,'frames');
