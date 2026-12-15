// A shared clearance mask means a dash, a touch move and a planned route obey identical banks.
const GW=W,GN=W*H,walk=new Uint8Array(GN);
const cell=(x,y)=>floor(x)+floor(y)*GW, center=i=>xy(i%GW+.5,floor(i/GW)+.5);
const legal=(x,y)=>x>0&&x<W&&y>0&&y<H&&walk[cell(x,y)]>0;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 const i=idx(x+.5,y+.5);
 if(shore[i]>=6||deck[i]&&deck[i+1]&&deck[i-1]&&deck[i+NX]&&deck[i-NX])walk[cell(x,y)]=trail[i]||deck[i]?1:2
}
for(let b of bridges)for(let x=b.x-15;x<b.x+15;x++)for(let y=b.y-6;y<b.y+6;y++){
 const i=cell(x,y);if(walk[i]&&abs(y+.5-b.y)>2)walk[i]=2
}
for(let b of blocks)for(let y=floor(b.y-b.h-1);y<=ceil(b.y+b.h+1);y++)
 for(let x=floor(b.x-b.w-1);x<=ceil(b.x+b.w+1);x++)if(inside(x+.5,y+.5,b,.85))walk[cell(x,y)]=0;
function clear(a,b){
 // Traverse every touched grid cell, including short clips at obstacle corners.
 let x=floor(a.x),y=floor(a.y),u=floor(b.x),v=floor(b.y);
 const dx=b.x-a.x,dy=b.y-a.y,sx=Math.sign(dx),sy=Math.sign(dy);
 let tx=dx?(x+(sx>0?1:0)-a.x)/dx:Infinity,ty=dy?(y+(sy>0?1:0)-a.y)/dy:Infinity;
 if(!legal(x,y))return false;
 while(x!==u||y!==v){
   if(x!==u&&y!==v&&abs(tx-ty)<1e-9){
     if(!legal(x+sx,y)||!legal(x,y+sy))return false;
     x+=sx;y+=sy;tx+=abs(1/dx);ty+=abs(1/dy)
   }else if(y===v||x!==u&&tx<ty){x+=sx;tx+=abs(1/dx)}
   else{y+=sy;ty+=abs(1/dy)}
   if(!legal(x,y))return false
 }
 return true
}
function nearest(x,y,r=12){
 if(legal(x,y))return xy(x,y);
 let best=null,dist=r;
 for(let i=floor(x-r);i<=x+r;i++)for(let j=floor(y-r);j<=y+r;j++){
   let d=hypot(i+.5-x,j+.5-y);
   if(d<dist&&legal(i,j)){dist=d;best=xy(i+.5,j+.5)}
 }
 return best
}
const cost=new Float32Array(GN),prev=new Int32Array(GN),stamp=new Int32Array(GN);
let serial=0;
function plan(start,dest){
 const end=nearest(dest.x,dest.y);
 if(!end||!legal(start.x,start.y))return [];
 if(distance(start,end)<36&&clear(start,end))return [end];
 const a=cell(start.x,start.y),b=cell(end.x,end.y),bx=b%GW,by=floor(b/GW),heap=[];
 function put(id,g,from){
   cost[id]=g;prev[id]=from;stamp[id]=serial;
   const dx=abs(id%GW-bx),dy=abs(floor(id/GW)-by);
   const n={id,f:g+1.11*(max(dx,dy)+.4142*min(dx,dy))};
   let j=heap.length;
   while(j>0&&heap[(j-1)>>1].f>n.f){heap[j]=heap[(j-1)>>1];j=(j-1)>>1}
   heap[j]=n
 }
 function take(){
   let id=heap[0].id,n=heap.pop(),j=0;
   if(heap.length){
     while(2*j+1<heap.length){
      let c=2*j+1;if(c+1<heap.length&&heap[c+1].f<heap[c].f)c++;
      if(heap[c].f>=n.f)break;
      heap[j]=heap[c];j=c
     }
     heap[j]=n
   }
   return id
 }
 serial++;put(a,0,-1);
 const dirs=[1,-1,GW,-GW,1+GW,1-GW,GW-1,-GW-1];
 while(heap.length){
   const id=take(); if(stamp[id]===-serial)continue;
   if(id===b){
     let path=[];
     for(let p=b;p!==-1;p=prev[p])path.push(center(p));
     path.reverse();
     if(distance(end,path[path.length-1])>.001)path.push(end);
     let result=[],q=start;
     for(let i=0;i<path.length;){
       let j=min(path.length-1,i+13);while(j>i&&!clear(q,path[j]))j--;
       if(!clear(q,path[j]))return [];
       q=path[j];result.push(q);i=j+1;
     }
     return result
   }
   stamp[id]=-serial;
   for(let k=0;k<8;k++){
     const t=id+dirs[k]; if(!walk[t]||stamp[t]===-serial)continue;
     if(k>=4&&(!walk[id+(dirs[k]>0?GW:-GW)]||!walk[id+(k<6?1:-1)]))continue;
     const g=cost[id]+(walk[t]===1?1:1.46)*(k>=4?1.41421:1);
     if(stamp[t]!==serial||g+.0001<cost[t])put(t,g,id);
   }
 }
 return []
}
