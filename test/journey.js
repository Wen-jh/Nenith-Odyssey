()=>{
 const check=(pass,name)=>{if(!pass)throw Error(name+' '+JSON.stringify({x:P.x,y:P.y,s:P.stage,msg:A.message}))};
 const dt=1/60,steps=n=>{for(let j=0;j<n;j++)tick(dt)};
 let seconds=0,stats={},visited=new Set(),main;
 function arrive(q){
   let frames=0,old=xy(P.x,P.y);
   while(A.route.length&&frames++<10000){
    tick(dt);check(legal(P.x,P.y)&&distance(P,old)<.34,'movement');old=xy(P.x,P.y);
    for(let [i,b] of bridges.entries())if(distance(b,P)<8)visited.add(i);
   }
   check(distance(P,q)<.05,'arrival '+q.x+','+q.y);seconds+=frames*dt
 }
 function trip(q){check(travel(q),'route');arrive(q)}
 // A save made mid-quest before the white-deer investigation upgrade.
 P=restore(JSON.stringify({version:1,stage:1,x:395,y:662}));A=model();
 for(let i=2;i<=3;i++){
   follow();arrive(sites[i]);scan();check(P.stage===i,'scan')
 }
 follow();arrive(sites[4]);check(P.stage===3,'deer');
 hush();follow();arrive(lookout);interact();check(P.stage===4,'observe');closeMenu();
 follow();arrive(returnPoint);interact();check(P.stage===5,'finish');closeMenu();
 stats.questSeconds=seconds;
 for(let b of bridges){trip(xy(b.x-15,b.y));trip(xy(b.x+15,b.y))}
 stats.bridges=visited.size;check(visited.size===8,'bridges');
 for(let s of sites)trip(s);
 check(P.found.length===14,'found');
 for(let a of caches){trip(a);scan();steps(60);scan()}
 check(P.seals.length===3,'seal');
 for(let a of trials){trip(a);A.keys.add('j');steps(150);A.keys.clear();check(P.wins.includes(a.id),'trial')}
 check(P.wins.length===3,'wins');
 P.coat=3;let data=JSON.stringify(P);
 check(JSON.stringify(restore(data).wins)===JSON.stringify(P.wins)&&restore(data).stage===5&&restore(data).coat===3,'restore');
 check(restore('{}').x===350&&restore('broken').stage===0,'fallback');
 stats.tourSeconds=seconds;stats.found=P.found.length;stats.seals=P.seals.length;stats.wins=P.wins.length;
 return stats
}
