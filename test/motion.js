()=>{
 let frames=0,cycles=0,contacts=0,slip=0,maxError=0,groundError=0,elbowJump=0;
 function expect(pass,msg){if(!pass)throw Error(msg)}
 const length=(a,b)=>hypot(a.x-b.x,a.y-b.y,(a.z||0)-(b.z||0));
 function checkRig(r){
   for(const l of r.limbs){
     for(const [a,b,L] of [[l.hip3,l.knee3,20],[l.knee3,l.foot3,20],[l.sh,l.elbow,17.95],[l.elbow,l.fist,17.95]]){
       const d=abs(length(a,b)-L);
       maxError=max(maxError,d);
       expect(d<1e-6,'limb stretch '+[r.n,r.dir,r.o.mode,d])
     }
     expect(l.knee3.y<=-4.99,'knee below ground '+[r.n,r.dir,r.o.mode,l.knee3.y])
   }
   frames++
 }
 for(let n=0;n<4;n++)for(let a=0;a<8;a++){
   const dx=sin(a*PI/4),dy=cos(a*PI/4),scale=roster[n].tall;
   // Walk the phase clock forwards and backwards through the wrap.
   for(let direction of [-1,1]){
     A=model();P.fighter=n;A.dx=dx;A.dy=dy;
     // This high-detail IK rig is now used in close-up, not field travel.
     A.drill=true;
     const worldScale=scale*fieldBodyScale();
     const step=direction*strideLength(dx,dy)*worldScale/180;
     const anchors=[null,null];
     for(let f=0;f<=360;f++){
       const r=hunterRig(n,f/120,{dx,dy,phase:A.phase,move:1});
       checkRig(r);
       r.limbs.forEach((l,i)=>{
         if(!l.planted){anchors[i]=null;return}
         const world=xy(dx*f*step+r.sign*l.foot.x*worldScale,dy*f*step+l.foot.y*worldScale);
         anchors[i]??=world;
         slip=max(slip,distance(anchors[i],world));
         expect(slip<1e-6,'sliding '+[n,a,direction,slip])
       });
       advanceStride(step/10)
     }
     cycles+=2
   }
   for(const spec of abilities[n]){
     P={...fresh(),fighter:n};A=model();A.stance=1;
     A.act={...spec,slot:0,dx,dy,order:0};
     let prev;
     for(let f=0;f<=300;f++){
       const time=f<=150?spec.wind*f/150:spec.wind+spec.end*(f-150)/150;
       A.act.time=time;const r=liveRig(time);checkRig(r);
       if(n===3&&f===150){
         groundError=max(groundError,abs(r.handWorld.y+5*scale));
         expect(groundError<1e-6,'missed ground '+a);contacts++
       }
       if(['bolt','heal'].includes(spec.mode)){
         expect(distance(r.head,r.hand)>19,'face obscured '+[a,f]);
         if(prev)elbowJump=max(elbowJump,distance(prev.limbs[1].elbow,r.limbs[1].elbow));
         expect(elbowJump<6,'elbow flip '+[n,a,f,elbowJump])
       }
       prev=r
     }
   }
 }
 P=fresh();A=model();A.keys.add('d');
 for(let i=0;i<30;i++)tick(1/60);
 const run=liveRig(A.time);release();tick(1/60);
 const slow=liveRig(A.time);
 expect(A.gait>0&&A.gait<1&&!A.moving,'missing settle');
 expect(slow.limbs.every((l,i)=>distance(l.foot,run.limbs[i].foot)<2),'snap on stop');
 const x=P.x;
 for(let i=0;i<15;i++)tick(1/60);
 expect(P.x===x&&!A.gait,'inertia changed collision point');
 A.keys.add('d');for(let i=0;i<28;i++)tick(1/60);
 const before=liveRig(A.time);attack();
 const jab=liveRig(A.time);
 expect(jab.limbs.every((l,i)=>distance(l.foot,before.limbs[i].foot)<1e-7),'snap at jab');
 // Carry a third-hit uppercut into a different skill without triggering its pose early.
 for(let n=0;n<4;n++){
   P={...fresh(),fighter:n};A=model();A.stance=1;A.dx=1;A.dy=0;
   A.act={order:3,mode:'jab',slot:-1,dx:1,dy:0,wind:.11,end:.15,time:.16};
   const outgoing=liveRig(0);
   A.act={...abilities[n][0],slot:0,dx:1,dy:0,from:outgoing,time:0};
   const incoming=liveRig(0);
   for(let i=0;i<2;i++)for(const key of ['foot','knee','sh','elbow','fist']){
     expect(distance(outgoing.limbs[i][key],incoming.limbs[i][key])<1e-6,'snap in linked '+[n,key])
   }
 }
 P=fresh();A=model();practice();
 for(let pace of [.5,.25,1]){
   cyclePace();const t=A.time;tick(.016);
   expect(abs(A.time-t-.016*pace)<1e-8,'practice clock');
 }
 cyclePace();switchHunter(2);expect(A.pace===.5,'switch lost pace');
 practice();expect(A.pace===1&&!A.drill,'pace leaked to island');
 return {frames,cycles,contacts,slip,maxError,groundError,elbowJump}
}
