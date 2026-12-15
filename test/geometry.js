()=>{
 const failures=[],wetBuildings=[],badRoads=[],badBridges=[];
 let wet=0,roadCells=0;
 for(let i=0;i<N;i++)if(trail[i]){
    roadCells++;
    if(!land[i]&&!deck[i]){
      wet++;
      if(badRoads.length<12&&!badRoads.some(p=>distance(p,xy(i%NX/S,floor(i/NX)/S))<8))badRoads.push(xy(i%NX/S,floor(i/NX)/S))
    }
 }
 for(let b of blocks)if(['tower','house','stall','arch','pillar'].includes(b.o.kind)){
    let d=1000;
    for(let u=-b.w;u<=b.w;u+=.25)for(let v=-b.h;v<=b.h;v+=.25)d=min(d,shore[idx(b.x+u,b.y+v)]);
    if(d<=0)wetBuildings.push([b.o,d]);
 }
 for(let b of bridges)if(!clear(xy(b.x-16,b.y),xy(b.x+16,b.y))||land[idx(b.x,b.y)]||!land[idx(b.x-15,b.y)]||!land[idx(b.x+15,b.y)])badBridges.push(b);
 let count=0,longest=0;
 for(let a of sites)for(let b of sites)if(a!==b){
  const route=plan(a,b);count++;
  if(!route.length||distance(route.at(-1),b)>1||!route.every((p,i)=>clear(i?route[i-1]:a,p)))failures.push([a.name,b.name]);
  longest=max(longest,route.reduce((s,p,i)=>s+distance(i?route[i-1]:a,p),0))
 }
 return {objects:objects.length,buildings:blocks.filter(b=>['tower','house','stall','arch','pillar'].includes(b.o.kind)).length,wetBuildings,roadCells,wet,badRoads,badBridges,count,failures,longest,illegal:detailSites.filter(p=>!legal(p.x,p.y))}
}
