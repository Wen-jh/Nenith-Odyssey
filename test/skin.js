()=>{
 const canvas=document.createElement('canvas');
 const ctx=canvas.getContext('2d');
 const actions=[
   u=>({move:1,phase:u*TAU}),
   u=>({move:1,phase:u*TAU,reverse:true}),
   u=>({guard:u}),
   u=>({hurt:u}),
   u=>({fall:u}),
   ...['rock','bolt','heal','remote','pulse','speed'].map(mode=>u=>({
     mode,guard:1,power:u<.5?sin(TAU*u):0,strike:u>=.5?-sin(TAU*u):0
   }))
 ];
 let samples=0;
 for(let n=0;n<4;n++)for(let direction=0;direction<8;direction++){
   const angle=direction*PI/4,dx=sin(angle),dy=cos(angle);
   for(const [index,action] of actions.entries())for(let frame=0;frame<=36;frame++){
     const r=hunterRig(n,.8,{dx,dy,...action(frame/36)});
     for(const l of r.limbs){
       const root=xy(mix(l.sh.x,r.hx,.23),l.sh.y-2.4);
       const skin=[
         [l.hip,l.knee,l.foot,[6.4,6.2,4.55,3.45],false],
         [root,l.elbow,l.fist,[6.3,5.85,4.55,3.25],true]
       ];
       for(const [start,bend,tip,radii,openRoot] of skin){
         const {path}=limbSurface(start,bend,tip,radii,openRoot);
         if(!ctx.isPointInPath(path,bend.x,bend.y)){
           throw Error(`Limb contour opened at the joint: hunter ${n}, direction ${direction}, action ${index}, frame ${frame}`)
         }
         samples++;
       }
     }
   }
 }
 return {samples}
}
