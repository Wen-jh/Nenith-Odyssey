()=>{
 const failures=[];
 let total=0, longest={seconds:0},water=0,petWater=0;
 for(const start of sites)for(const end of sites){
   if(start===end)continue;
   P=fresh();P.x=start.x;P.y=start.y;A=model();total++;
   const dt=1/60;
   if(!travel(end)){failures.push([start.name,end.name,'no route']);continue}
   let frames=0;
   while(A.route.length&&++frames<9000){
     tick(dt);
     if(!legal(P.x,P.y))water++;
     if(!legal(A.pet.x,A.pet.y))petWater++
   }
   if(distance(P,end)>.01)failures.push([start.name,end.name,A.message]);
   if(frames*dt>longest.seconds)longest={from:start.name,to:end.name,seconds:frames*dt}
 }
 console.log({simulated:total,failures,invalidPlayer:water,invalidCompanion:petWater,longest});
 if(water||petWater||failures.length)throw Error('movement regression');
 return total
}
