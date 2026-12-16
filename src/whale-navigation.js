/* Nenith Odyssey: one source of truth for the existing Whale Island gameplay
 * collision and A* navigation. The supplied island coordinates are explicitly
 * NON-CANON gameplay pixels, never official world metre coordinates.
 * This module is deliberately usable by the V1.26 game and the M2 traversal lab.
 */
(function(root, factory) {
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.NenithWhaleNavigation=api;
})(typeof globalThis==='object'?globalThis:null,function(){
  'use strict';
  const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
  function createNavigation(data,solids=[]){
    if(!data||!Array.isArray(data.coastline)||!Array.isArray(data.buildings)||
       !Array.isArray(data.piers)||!data.swamp||data.dimension?.unit!=='SCENE_PIXEL')
      throw new TypeError('Whale Island needs the documented, noncanonical SCENE_PIXEL layout');
    let grid=null;
    function insidePoly(x,y,points=data.coastline){
      let inside=false;
      for(let i=0,j=points.length-1;i<points.length;j=i++){
        const a=points[i],b=points[j];
        if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]))inside=!inside;
      }
      return inside;
    }
    function walkable(x,y){
      if(!Number.isFinite(x)||!Number.isFinite(y)||x<22||x>1010||y<65||y>747)return false;
      const dock=data.piers.some(p=>x>=p.x-12&&x<=p.x+p.w-5&&y>=p.y+7&&y<=p.y+p.h-9);
      if(!dock&&!insidePoly(x,y))return false;
      const pond=data.swamp;
      if(((x-pond.x)/(pond.rx+7))**2+((y-pond.y)/(pond.ry+5))**2<1)return false;
      for(const b of data.buildings){
        if(x>b.x-b.w*.5-8&&x<b.x+b.w*.5+8&&y>b.y-b.h*.48-16&&y<b.y+20)return false;
      }
      return !solids.some(o=>((x-o.x)/o.r)**2+((y-o.y)/(o.r*.72))**2<1);
    }
    function walkableRadius(x,y,radius=0){
      if(!Number.isFinite(radius)||radius<0||radius>24)throw new RangeError('Invalid actor radius');
      if(!walkable(x,y))return false;
      if(radius===0)return true;
      // Four 45-degree probes supplement the cardinal probes for corner safety.
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        if(!walkable(x+Math.cos(a)*radius,y+Math.sin(a)*radius))return false;
      }
      return true;
    }
    function buildGrid(){
      if(grid)return grid;
      const step=16,cols=64,rows=48,pass=new Uint8Array(cols*rows);
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)pass[y*cols+x]=+walkable((x+.5)*step,(y+.5)*step);
      return grid={step,cols,rows,pass};
    }
    function cell(x,y){
      const g=buildGrid();
      return clamp(Math.floor(y/g.step),0,g.rows-1)*g.cols+clamp(Math.floor(x/g.step),0,g.cols-1);
    }
    function nearestCell(x,y){
      const g=buildGrid(),raw=cell(x,y);if(g.pass[raw])return raw;
      const cx=raw%g.cols,cy=Math.floor(raw/g.cols);
      for(let radius=1;radius<=16;radius++){
        let winner=-1,best=Infinity;
        for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){
          if(Math.max(Math.abs(i),Math.abs(j))!==radius)continue;
          const xx=cx+i,yy=cy+j;if(xx<0||yy<0||xx>=g.cols||yy>=g.rows)continue;
          const k=yy*g.cols+xx;if(!g.pass[k])continue;
          const d=(xx+.5-x/g.step)**2+(yy+.5-y/g.step)**2;
          if(d<best){winner=k;best=d}
        }
        if(winner>=0)return winner;
      }
      return -1;
    }
    function route(start,end){
      if(!start||!end||![start.x,start.y,end.x,end.y].every(Number.isFinite))return [];
      const g=buildGrid(),source=nearestCell(start.x,start.y),dest=nearestCell(end.x,end.y);
      if(source<0||dest<0)return [];
      if(source===dest)return walkable(end.x,end.y)?[{x:end.x,y:end.y}]:[];
      const N=g.cols*g.rows,dist=new Float64Array(N),parent=new Int32Array(N),visited=new Uint8Array(N);
      dist.fill(Infinity);parent.fill(-1);dist[source]=0;
      const heap=[];
      function push(node,cost){let p=heap.length;heap.push([node,cost]);while(p>0){const q=(p-1)>>1;if(heap[q][1]<=cost)break;heap[p]=heap[q];p=q}heap[p]=[node,cost]}
      function pop(){const item=heap[0],tail=heap.pop();if(heap.length){let p=0;while(true){let q=p*2+1;if(q>=heap.length)break;if(q+1<heap.length&&heap[q+1][1]<heap[q][1])q++;if(tail[1]<=heap[q][1])break;heap[p]=heap[q];p=q}heap[p]=tail}return item}
      const tx=dest%g.cols,ty=Math.floor(dest/g.cols);
      push(source,Math.hypot(source%g.cols-tx,Math.floor(source/g.cols)-ty));
      const dirs=[[-1,0,1],[1,0,1],[0,-1,1],[0,1,1],[-1,-1,Math.SQRT2],[1,-1,Math.SQRT2],[-1,1,Math.SQRT2],[1,1,Math.SQRT2]];
      while(heap.length){
        const [node]=pop();if(visited[node])continue;visited[node]=1;if(node===dest)break;
        const x=node%g.cols,y=Math.floor(node/g.cols);
        for(const [dx,dy,weight] of dirs){
          const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=g.cols||ny>=g.rows)continue;
          const next=ny*g.cols+nx;if(!g.pass[next]||visited[next])continue;
          if(dx&&dy&&(!g.pass[y*g.cols+nx]||!g.pass[ny*g.cols+x]))continue;
          const nd=dist[node]+weight;
          if(nd>=dist[next])continue;
          dist[next]=nd;parent[next]=node;push(next,nd+Math.hypot(nx-tx,ny-ty));
        }
      }
      if(parent[dest]===-1)return [];
      let n=dest,points=[],guard=0;
      while(n!==source&&guard++<N){points.push({x:(n%g.cols+.5)*g.step,y:(Math.floor(n/g.cols)+.5)*g.step});n=parent[n];if(n<0)return []}
      points.reverse();if(walkable(end.x,end.y))points.push({x:end.x,y:end.y});
      return points;
    }
    return Object.freeze({insidePoly,walkable,walkableRadius,route,buildGrid,nearestCell});
  }
  return Object.freeze({createNavigation});
});
