/* M2/M4 functional traversal integration: genuine GLB root motion -> actor
 * heading -> shared Whale Island scene-pixel collision/path grid -> story lab.
 * Important: SCENE_PIXEL is not an official metre or canonical world layout.
 * Sprite frames are unapproved experimental assets. The V1.26 save is untouched.
 */
(function(root,factory){
  'use strict';
  const api=factory(
    typeof module==='object'&&module.exports?require('./root-motion-player.js'):root.NenithRootMotion,
    typeof module==='object'&&module.exports?require('../whale-navigation.js'):root.NenithWhaleNavigation
  );
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.NenithWhaleTraversal=api;
})(typeof globalThis==='object'?globalThis:null,function(Root,Navigation){
  'use strict';
  const tau=Math.PI*2;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const finite=(n,label)=>{if(typeof n!=='number'||!Number.isFinite(n))throw new TypeError(label+' must be finite');return n};
  const hyp=(x,y)=>Math.hypot(x,y);
  function turnToward(from,to,max){
    const delta=Math.atan2(Math.sin(to-from),Math.cos(to-from));
    return from+clamp(delta,-max,max);
  }
  class TraversalController{
    constructor({layout,actorRecord,spawn={x:348,y:584},sceneUnitsPerMeter=52,walkTempo=3,runTempo=3.75,radius=4}){
      this.nav=Navigation.createNavigation(layout);
      this.record=actorRecord;
      this.config=Object.freeze({sceneUnitsPerMeter:finite(sceneUnitsPerMeter,'sceneUnitsPerMeter'),walkTempo:finite(walkTempo,'walkTempo'),runTempo:finite(runTempo,'runTempo'),radius:finite(radius,'radius')});
      if(this.config.sceneUnitsPerMeter<=0||this.config.sceneUnitsPerMeter>500||this.config.walkTempo<=0||this.config.walkTempo>8||this.config.runTempo<=0||this.config.runTempo>8||this.config.radius<0||this.config.radius>12)
        throw new RangeError('Invalid candidate scene scale / playback tempo / radius');
      if(!this.nav.walkableRadius(spawn.x,spawn.y,radius))throw new RangeError('Spawn is blocked');
      this.x=spawn.x;this.y=spawn.y;this.heading=-Math.PI/2;this.turning=false;
      this.route=[];this.mode='walk';this.moving=false;this.collided=false;
      this.travelSceneUnits=0;this.attemptedSceneUnits=0;this.blockedFrames=0;
      this.clip=new Root.RootMotionPlayer(this.record.clips.walk_contact);
      this.clip.setSpeed(this.config.walkTempo);
      this.clockSeconds=0;
    }
    _setMode(mode){
      if(mode!==this.mode){
        this.clip.switchTrack(this.record.clips[mode+'_contact']);
        this.mode=mode;
      }
      this.clip.setSpeed(mode==='run'?this.config.runTempo:this.config.walkTempo);
    }
    routeTo(x,y){
      if(!Number.isFinite(x)||!Number.isFinite(y))return false;
      const route=this.nav.route({x:this.x,y:this.y},{x,y});
      if(!route.length)return false;
      // The source A* is point-agent navigation. Clip any last goal that is
      // visually legal for a point but illegal for our finite contact radius.
      this.route=route;
      return true;
    }
    stop(){this.route=[];this.moving=false;this.turning=false;this.blockedFrames=0;}
    teleport(x,y){
      finite(x,'x');finite(y,'y');
      if(!this.nav.walkableRadius(x,y,this.config.radius))throw new RangeError('Cannot teleport into blocked geometry');
      this.x=x;this.y=y;this.stop();this.clip=new Root.RootMotionPlayer(this.record.clips.walk_contact);this.clip.setSpeed(this.config.walkTempo);
    }
    getState(){
      const pose=this.clip.getState();
      return {x:this.x,y:this.y,heading:this.heading,mode:this.mode,moving:this.moving,turning:this.turning,collided:this.collided,
        route:this.route.map(p=>({x:p.x,y:p.y})),poseSeconds:pose.poseSeconds,phase:pose.phase,completedCycles:pose.completedCycles,
        rootWorldMeters:pose.worldMeters.slice(),travelSceneUnits:this.travelSceneUnits,
        attemptedSceneUnits:this.attemptedSceneUnits,blockedFrames:this.blockedFrames};
    }
    tick(deltaSeconds,input={}){
      finite(deltaSeconds,'deltaSeconds');
      if(deltaSeconds<0||deltaSeconds>1.5)throw new RangeError('Expected a bounded real-time frame');
      const manual=typeof input.x==='number'&&typeof input.y==='number'?hyp(input.x,input.y)>.12:false;
      if(manual)this.route=[];
      const steps=Math.max(1,Math.ceil(deltaSeconds/(1/120)));
      const dt=deltaSeconds/steps;
      for(let iteration=0;iteration<steps;iteration++)this._substep(dt,input,manual);
      return this.getState();
    }
    _substep(dt,input,manual){
      this.clockSeconds+=dt;
      let dx=manual?input.x:0,dy=manual?input.y:0,goalDistance=Infinity;
      if(!manual&&this.route.length){
        // A* cell centers remain the same exact locations as the existing game.
        while(this.route.length&&hyp(this.route[0].x-this.x,this.route[0].y-this.y)<5)this.route.shift();
        if(this.route.length){dx=this.route[0].x-this.x;dy=this.route[0].y-this.y;goalDistance=hyp(dx,dy);}
      }
      const length=hyp(dx,dy);
      if(length<=1e-6){this.moving=false;this.turning=false;this.collided=false;return;}
      dx/=length;dy/=length;
      // GLB in-place turn clip is used for sharp turns. The contact action
      // does not move the entity, so a 180-degree reversal cannot slide the
      // actor backwards before the feet and heading have turned.
      const desired=Math.atan2(dy,dx);
      const error=Math.atan2(Math.sin(desired-this.heading),Math.cos(desired-this.heading));
      if(Math.abs(error)>.42){
        this._setMode('turn');this.heading=turnToward(this.heading,desired,8*dt);
        this.clip.advance(dt);this.turning=true;this.moving=false;this.collided=false;
        return;
      }
      this.turning=false;
      this._setMode(input.run?'run':'walk');
      this.heading=turnToward(this.heading,desired,10*dt);
      const last=this.clip.getState();
      this.clip.advance(dt);
      const next=this.clip.getState();
      // The same GLB root delta used by Pre8 is consumed exactly ONCE here.
      // It is already metric-scaled by the RootMotionPlayer. There is no
      // separate time-based world translation that could double movement.
      const extracted=next.worldMeters[1]-last.worldMeters[1];
      if(extracted < -1e-5)throw new RangeError('Unexpected backward-moving GLB root sample');
      const amount=clamp(extracted*this.config.sceneUnitsPerMeter,0,goalDistance);
      this.attemptedSceneUnits+=amount;
      const stepX=Math.cos(this.heading)*amount,stepY=Math.sin(this.heading)*amount;
      const r=this.config.radius;
      const can=(x,y)=>this.nav.walkableRadius(x,y,r);
      let moved=false;const oldX=this.x,oldY=this.y;
      if(can(this.x+stepX,this.y+stepY)){this.x+=stepX;this.y+=stepY;moved=true;}
      else if(can(this.x+stepX,this.y)){this.x+=stepX;moved=true;}
      else if(can(this.x,this.y+stepY)){this.y+=stepY;moved=true;}
      // If blocked, the GLB pose can animate in place but the entity must not
      // cross the wall. Report blocked frames instead of fake progress.
      this.collided=!moved&&amount>0;
      this.blockedFrames=this.collided?this.blockedFrames+1:0;
      if(moved)this.travelSceneUnits+=hyp(this.x-oldX,this.y-oldY);
      this.moving=moved;
      if(this.blockedFrames>45&&this.route.length)this.stop();
    }
  }
  const SAVE_KEY='nenith.m2.whale-traversal-lab.v1';
  class TraversalStoryLab{
    constructor(layout,actorRecord,{storage=null}={}){
      this.layout=layout;
      this.actor=new TraversalController({layout,actorRecord});
      this.storage=storage;
      this.stage=0;this.fishCaught=false;this.permission=false;this.embarked=false;this.dockReady=false;
      this.fishing=null;this.message='先找到米特，完成离岛前的约定。';this.clock=0;this.lastAutosaveCycle=0;
      this._load();
    }
    _load(){
      if(!this.storage)return;
      try{
        const saved=JSON.parse(this.storage.getItem(SAVE_KEY));
        if(saved?.version!==1||saved?.sceneId!==this.layout.scene_id)return;
        const stage=Number.isInteger(saved.stage)?clamp(saved.stage,0,4):0;
        const fish=!!saved.fishCaught,permission=!!saved.permission,board=!!saved.embarked;
        if((stage>=2&&!fish)||(stage>=3&&!permission)||(stage===4&&!board))return;
        if(!Number.isFinite(saved.x)||!Number.isFinite(saved.y)||!this.actor.nav.walkableRadius(saved.x,saved.y,4))return;
        this.stage=stage;this.fishCaught=fish;this.permission=permission;this.embarked=board;this.dockReady=!!saved.dockReady;
        this.actor.teleport(saved.x,saved.y);
        this.message=stage===4?'出发篇已经完成。这是独立测试进度。':'已恢复本地样板进度。';
      }catch{} // No global game state or legacy save is touched.
    }
    save(){
      if(!this.storage)return false;
      try{
        this.storage.setItem(SAVE_KEY,JSON.stringify({version:1,sceneId:this.layout.scene_id,
          x:Number(this.actor.x.toFixed(3)),y:Number(this.actor.y.toFixed(3)),stage:this.stage,
          fishCaught:this.fishCaught,permission:this.permission,embarked:this.embarked,dockReady:this.dockReady}));
        return true;
      }catch{return false;}
    }
    tick(dt,input={}){
      const state=this.actor.tick(dt,input);
      this.clock+=dt;
      if(Math.floor(this.clock/4)>this.lastAutosaveCycle){this.lastAutosaveCycle=Math.floor(this.clock/4);this.save();}
      if(this.fishing){
        this.fishing.time+=dt;
        if(this.fishing.time>this.fishing.biteAt+this.fishing.open){this.fishing=null;this.message='鱼已经逃走，再试一次。';}
      }
      return state;
    }
    objective(){
      if(this.stage===3&&this.dockReady)return {stage:3,title:'登船出发',objective:'沿栈桥走向离岛航船，按 E 确认出发。',target:'ship'};
      return this.layout.quest[Math.min(this.stage,4)];
    }
    near(id){
      const point=this.layout.interactables.find(p=>p.id===id);
      if(!point)return false;
      return hyp(this.actor.x-point.x,this.actor.y-point.y)<=point.reach;
    }
    interact(id){
      const point=this.layout.interactables.find(p=>p.id===id);
      if(!point||!this.near(id)){this.message='请先走近目标，再进行互动。';return false;}
      if(id==='mito'){
        if(this.stage===0){this.stage=1;this.message='米特：先证明你能独自面对自然吧。去寻找沼泽之主。';this.save();return true;}
        if(this.stage===2){this.stage=3;this.permission=true;this.message='米特：约定完成。去码头吧，别忘了回家。';this.save();return true;}
        this.message='米特：记得你的约定。';return true;
      }
      if(id==='master_pond'){
        if(this.stage!==1){this.message=this.stage<1?'先找米特。':'沼泽之主已经钓到了。';return false;}
        if(!this.fishing){this.fishing={time:0,biteAt:1.35,open:.85};this.message='鱼漂入水……等待水花再收线。';return true;}
        if(this.fishing.time>=this.fishing.biteAt&&this.fishing.time<=this.fishing.biteAt+this.fishing.open){
          this.stage=2;this.fishCaught=true;this.fishing=null;this.message='钓到了沼泽之主！现在返回米特家。';this.save();return true;
        }
        this.fishing=null;this.message='太早收线了，再试一次。';return false;
      }
      if(id==='ship'){
        if(this.stage!==3){this.message='还没有得到米特的许可。';return false;}
        this.stage=4;this.embarked=true;this.message='出发篇完成！这是独立运动整合样板，旧游戏存档未改变。';this.save();return true;
      }
      if(id==='dock_worker'){
        this.dockReady=true;this.message='码头水手：船就在前方。沿栈桥去登船吧。';this.save();return true;
      }
      this.message=id==='home_door'?'室内场景请进入原版鲸鱼岛游戏体验。':'沿着小路探索鲸鱼岛。';
      return true;
    }
    interactClosest(){
      const near=this.layout.interactables.filter(p=>this.near(p.id)).sort((a,b)=>hyp(this.actor.x-a.x,this.actor.y-a.y)-hyp(this.actor.x-b.x,this.actor.y-b.y));
      if(!near.length){this.message='附近没有可互动目标。';return false;}
      const expected=this.objective().target;
      return this.interact(near.find(p=>p.id===expected)?.id||near[0].id);
    }
    restart(){
      this.actor.teleport(348,584);
      this.actor.travelSceneUnits=0;this.actor.attemptedSceneUnits=0;this.actor.blockedFrames=0;
      this.stage=0;this.fishCaught=false;this.permission=false;this.embarked=false;this.dockReady=false;
      this.fishing=null;this.clock=0;this.lastAutosaveCycle=0;this.message='新的独立技术测试已开始。';this.save();
    }
    getState(){return {stage:this.stage,objective:this.objective(),fishCaught:this.fishCaught,permission:this.permission,
      embarked:this.embarked,fishTime:this.fishing?.time??null,fishBiteAt:this.fishing?.biteAt??null,
      message:this.message,...this.actor.getState()};}
  }
  return Object.freeze({TraversalController,TraversalStoryLab,SAVE_KEY,turnToward});
});
