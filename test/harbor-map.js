()=>{
 const surface=(point,index)=>harborPaving(point.x,point.y)===harborDistricts[index].surface;
 const assert=(condition,message)=>{if(!condition)throw Error(message)};
 const square=sites[0],entry=xy(380,721),hill=sites[1];
 const quays=harborPiers.map(({x})=>xy(x,782));
 const piers=harborPiers.map(({x})=>xy(x,806));
 for(const quay of quays)assert(surface(quay,0)&&land[idx(quay.x,quay.y)],'Pier head must meet the paved quay');
 assert(surface(square,1)&&surface(entry,2),'Town and north exit must each use their own pavement');
 assert(!harborPaving(hill.x,hill.y),'The exit must give way to the hillside');
 const pairs=quays.flatMap((quay,i)=>[[piers[i],quay],[quay,square]]);
 pairs.push([square,entry],[entry,hill],[square,harborApproach]);
 let legs=0;
 for(const [a,b] of pairs.flatMap(([a,b])=>[[a,b],[b,a]])){
  P=fresh();Object.assign(P,a);A=model();
  assert(legal(a.x,a.y)&&legal(b.x,b.y)&&travel(b),'Port connection has no route');
  let frames=0;
  while(A.route.length&&frames++<1800){
   tick(1/60);
   assert(legal(P.x,P.y)&&legal(A.pet.x,A.pet.y),'Port path crossed a wall or the water');
  }
  assert(distance(P,b)<.01,'Port route stopped before its destination');
  const loaded=restore(JSON.stringify(P));
  assert(distance(loaded,b)<.01,'Port position did not survive reload');
  legs++
 }
 return {districts:harborDistricts.length,pierHeads:quays.length,legs}
}
