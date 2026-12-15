/*
 * Golden scale reference: warm morning on an unnamed coastal test lot, not
 * an official Whale Island map. Hero = green-clad adolescent at the doorway;
 * an adult and a child compare size. All heads, shadows, house, road, and
 * foliage share exactly one ortho projection and ground contact geometry.
 * Layers: light paper sky -> far sea -> ground plane -> roads -> footprint
 * shadows -> ground-sorted volumes and characters -> optional QA annotations.
 */
(() => {
  'use strict';
  const F = globalThis.GMZHFoundation;
  const S = globalThis.GMZH_STANDARDS;
  const WORLD = globalThis.GMZH_REFERENCE_SCENE;
  const ASSETS = Object.fromEntries(globalThis.GMZH_REFERENCE_ASSETS.assets.map(a => [a.asset_id, a]));
  const el = id => document.getElementById(id);
  const canvas = el('golden');
  const ctx = canvas.getContext('2d', {alpha: false});
  const W = canvas.width, H = canvas.height;
  const C = S.rendering.palette;
  const ink = C.ink;
  const state = {elevation: S.camera.candidate_elevation_deg, grid: true, measures: true, anchors: false};
  const objects = WORLD.objects.map(o => ({...o, asset: ASSETS[o.asset_id]}));
  const node = Object.fromEntries(objects.map(o => [o.id, o]));
  const cam = () => ({...S.camera, elevation_deg: state.elevation, scale_multiplier: 1});
  const pos = (x,y,z=0) => F.project({x,y,z},cam(),{width:W,height:H});
  const arrayPos = corners => corners.map(p => pos(p[0],p[1],p[2] || 0));
  const line = (a,b,color=ink,width=1.5) => {
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  };
  const polygon = (points,fill,stroke=ink,width=1.4) => {
    if (!points.length) return;
    ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
    for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineJoin='round';ctx.stroke();}
  };
  const worldPoly = (coords,fill,stroke=ink,w=1.3) => polygon(arrayPos(coords),fill,stroke,w);
  const ellipse = (x,y,rx,ry,fill) => {
    ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
  };
  const rounded = (x,y,w,h,r,fill,stroke=null) => {
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.2;ctx.stroke();}
  };
  const shade = color => color;
  const toWorld = (o,x,y,z=0) => pos(o.x_m+x,o.y_m+y,z);
  const R = (o,coords) => coords.map(([x,y,z=0])=>toWorld(o,x,y,z));

  function background(){
    const sky=ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,'#f8efd6');sky.addColorStop(.52,'#f2e4c8');sky.addColorStop(1,'#b1d6c5');
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    ellipse(174,120,94,80,'#fff5d4');ellipse(174,120,60,60,'#fff3d4');
    polygon([{x:0,y:246},{x:215,y:236},{x:420,y:250},{x:570,y:228},{x:750,y:244},{x:960,y:231},{x:1120,y:249},{x:1120,y:680},{x:0,y:680}],
            '#b7d1c1',null);
    const sea=ctx.createLinearGradient(0,253,0,H);sea.addColorStop(0,'#8cc9c2');sea.addColorStop(1,'#70b0af');
    ctx.fillStyle=sea;ctx.fillRect(0,268,W,H-268);
    // Distant, low-relief island is intentionally behind the orthographic work plane.
    ctx.beginPath();ctx.moveTo(0,284);ctx.quadraticCurveTo(120,262,256,278);
    ctx.quadraticCurveTo(405,252,574,284);ctx.quadraticCurveTo(734,260,919,283);
    ctx.quadraticCurveTo(1026,271,1120,285);ctx.lineTo(1120,310);ctx.lineTo(0,310);
    ctx.fillStyle='#7eaaa2';ctx.fill();
    // A thin coastal breakwater, no invented named landmark or official geography.
    line({x:44,y:288},{x:302,y:286},'#e4ede1',2);
    for(let i=0;i<8;i++){
      const y=323+i*38;
      ctx.beginPath();ctx.moveTo((i%2)*17,y);ctx.quadraticCurveTo(160,y-12,355,y+3);
      ctx.strokeStyle='rgba(255,250,222,.18)';ctx.lineWidth=2;ctx.stroke();
    }
    ctx.strokeStyle='#49686a';ctx.lineWidth=1.5;ctx.lineCap='round';
    for(const [x,y,scale] of [[776,90,1],[811,112,.68],[903,91,.74]]){
      ctx.beginPath();ctx.moveTo(x-12*scale,y);ctx.quadraticCurveTo(x,y-10*scale,x+2,y+1);
      ctx.quadraticCurveTo(x+9*scale,y-9*scale,x+17*scale,y);ctx.stroke();
    }
    // Static, subtle paper grain, all deterministic and under scene geometry.
    for(let i=0;i<520;i++){
      const x=(i*139.7)%W,y=(i*94.3)%H;
      ctx.fillStyle=i%4===0?'#fff6e21b':'#436b6410';ctx.fillRect(x,y,1.1,1.1);
    }
  }

  function ground(){
    const w=WORLD.ground.width_m/2,d=WORLD.ground.depth_m/2;
    const corners=[[-w,-d,0],[w,-d,0],[w,d,0],[-w,d,0]];
    // Single reference surface with a shallow raised lip at the near edges.
    const upper=arrayPos(corners),lower=arrayPos(corners.map(([x,y])=>[x,y,-.13]));
    polygon([upper[1],upper[2],lower[2],lower[1]],'#618d7b','#37655f',1.3);
    polygon([upper[2],upper[3],lower[3],lower[2]],'#769e83','#39685e',1.3);
    polygon(upper,'#a9c997','#739f88',2.2);
    // A softly textured path runs from the cottage door toward the near edge.
    worldPoly([[-3.15,-.36],[-2.05,-.36],[-1.6,4],[-3.65,4]],'#e6c992','#beab7b',.7);
    worldPoly([[-3.01,-.36],[-2.22,-.36],[-1.85,4],[-3.35,4]],'#ecd8a4',null);
    // Meadow and patches are directly on the same plane as the collision grid.
    for(let j=0;j<85;j++){
      const x=-4.7+((j*1.379)%9.3),y=-3.7+((j*2.174)%7.3);
      if(x>-3.7&&x<-1.5&&y>-.4)continue;
      const q=pos(x,y,.004);ellipse(q.x,q.y,2.3+(j%3),1.1+(j%2),j%2?'#8daf85b8':'#c3d9a8b8');
    }
    if(state.grid){
      for(let x=-w;x<=w+.01;x+=1)line(pos(x,-d,.01),pos(x,d,.01),'#37635830',.9);
      for(let y=-d;y<=d+.01;y+=1)line(pos(-w,y,.01),pos(w,y,.01),'#37635830',.9);
    }
    // Stone plates are repeatable, metric and aligned with the path.
    for(let k=0;k<8;k++){
      const y=.32+k*.49,x=-2.62+(k%3-1)*.09;
      worldPoly([[x-.28,y-.10,.008],[x+.28,y-.12,.008],[x+.24,y+.11,.008],[x-.33,y+.11,.008]],
                k%2?'#c2b68a':'#cfbd91','#bba779',.5);
    }
    // Small flower clusters remain outside character silhouettes.
    for(const [x,y] of [[-4.7,-2.9],[-4.8,3.2],[3.75,3.35],[4.15,-3.45],[4.48,3.15]]){
      for(let k=0;k<4;k++){
        const p=pos(x+Math.sin(k*2)*.11,y+Math.cos(k*3)*.09,.01);
        line(p,{x:p.x,y:p.y-9},'#54796e',1.1);
        ellipse(p.x,p.y-10,2.1,2.6,k%2?'#d86d4e':'#fff2bd');
      }
    }
  }

  function house(o){
    const [w,d,h]=o.asset.dimensions_m,xx=w/2,yy=d/2;
    const floor=[[-xx,-yy,0],[xx,-yy,0],[xx,yy,0],[-xx,yy,0]];
    const wallH=h-.36;
    const front=[[-xx,yy,0],[xx,yy,0],[xx,yy,wallH],[-xx,yy,wallH]];
    const side=[[xx,-yy,0],[xx,yy,0],[xx,yy,wallH],[xx,-yy,wallH]];
    const back=[[-xx,-yy,0],[xx,-yy,0],[xx,-yy,wallH],[-xx,-yy,wallH]];
    ctx.save();
    const p=toWorld(o,0,0,0);ellipse(p.x+9,p.y+13,126,39,'#365c5440');
    polygon(R(o,back),'#e9dabc','#8b9c8a',1.6);
    polygon(R(o,side),'#cebb9f','#7c8276',1.9);
    polygon(R(o,front),'#f3e4c4','#8b927d',1.9);
    // Shaded cedar siding and painted vertical frame edges.
    for(let z=.32;z<wallH;z+=.36){
      line(toWorld(o,-xx,yy,z),toWorld(o,xx,yy,z),'#c0aa8d70',1.05);
      line(toWorld(o,xx,-yy,z),toWorld(o,xx,yy,z),'#978f7a50',1);
    }
    // The door is a child of the wall, not an independently scaled sprite.
    const door=node.door_01.asset.dimensions_m;
    const dx=door[0]/2, frontY=yy+.017;
    const doorPoints=R(o,[[-dx,frontY,0],[dx,frontY,0],[dx,frontY,door[2]],[-dx,frontY,door[2]]]);
    polygon(doorPoints,'#a56950','#5e6054',2.4);
    for(let i=1;i<5;i++){
      const x=-dx+(i*door[0]/5);
      line(toWorld(o,x,frontY+.008,.12),toWorld(o,x,frontY+.008,door[2]-.1),'#c88b66a0',1.2);
    }
    const knob=toWorld(o,dx-.18,frontY+.02,1.03);
    ellipse(knob.x,knob.y,2.8,3.6,'#f2d28b');
    // Stone doorstep sets a visible, walkable foot-contact benchmark.
    worldPoly([[-.64,yy,.01],[.64,yy,.01],[.67,yy+.42,.01],[-.66,yy+.42,.01]].map(([x,y,z])=>
              [x+o.x_m,y+o.y_m,z]),'#bcaf93','#918a77',1.2);
    for(const windowX of [-1.24,1.18]){
      const wy=yy+.03,low=1.18,high=1.94,half=.34;
      polygon(R(o,[[windowX-half,wy,low],[windowX+half,wy,low],
                   [windowX+half,wy,high],[windowX-half,wy,high]]),'#7cb1ae','#8b725f',3);
      line(toWorld(o,windowX,wy+.012,low),toWorld(o,windowX,wy+.012,high),'#e5dcc2',2.7);
      line(toWorld(o,windowX-half,wy+.012,(low+high)/2),
           toWorld(o,windowX+half,wy+.012,(low+high)/2),'#e5dcc2',2.7);
      polygon(R(o,[[windowX-half-.05,wy+.02,low-.13],[windowX+half+.05,wy+.02,low-.13],
                   [windowX+half+.05,wy+.12,low-.13],[windowX-half-.05,wy+.12,low-.13]]),
              '#d8b67d','#97785d',1.1);
      for(let i=0;i<4;i++){
        const fp=toWorld(o,windowX-.22+i*.15,wy+.13,low-.09);
        ellipse(fp.x,fp.y-6,3.5,3.1,i%2?'#d86d4e':'#fff2c1');
      }
    }
    // One coherent roof, eaves and ridge all projected through the same camera.
    const eave=wallH+.08,ridge=h+.30,over=.20;
    const a=[-xx-over,-yy-over,eave],b=[xx+over,-yy-over,eave],
          c=[xx+over,yy+over,eave],d0=[-xx-over,yy+over,eave],
          e=[-xx-over,0,ridge],f=[xx+over,0,ridge];
    polygon(R(o,[a,b,f,e]),'#c78266','#8f5a55',1.9);
    polygon(R(o,[e,f,c,d0]),'#a96057','#744f4b',2.0);
    line(toWorld(o,...e),toWorld(o,...f),'#e5a080',3);
    for(let i=1;i<=8;i++){
      const xx2=-xx-over + i*(w+2*over)/9;
      line(toWorld(o,xx2,.07,ridge-.1),toWorld(o,xx2,yy+over-.03,eave+.04),'#d5917560',1.2);
    }
    // Short chimney with a dark open mouth.
    const cz=wallH+.70;
    polygon(R(o,[[.81,-.66,cz-.65],[1.2,-.66,cz-.65],[1.2,-.66,cz+.32],[.81,-.66,cz+.32]]),
            '#d7b798','#7f7668',1.2);
    polygon(R(o,[[.77,-.71,cz+.34],[1.24,-.71,cz+.34],[1.24,-.25,cz+.34],[.77,-.25,cz+.34]]),
            '#425a58','#7b655e',1.2);
    ctx.restore();
  }

  function tree(o){
    const p=toWorld(o,0,0,0),top=toWorld(o,0,0,o.asset.dimensions_m[2]);
    ellipse(p.x+12,p.y+12,58,23,'#396b4f4c');
    const t0=toWorld(o,0,0,.09),t1=toWorld(o,0,0,2.7);
    line(t0,t1,'#6b6252',15);line({...t0,x:t0.x-3},{...t1,x:t1.x-3},'#ae835b',6);
    for(const [dx,dy,h] of [[-.32,.20,2.9],[.42,-.18,3.0],[-.54,.12,3.27]]){
      line(toWorld(o,0,0,1.85),toWorld(o,dx,dy,h),'#796951',5);
    }
    const centers=[[-.62,0,3.1,.72],[.65,-.25,3.23,.84],[0,.52,3.48,.83],[0,-.12,3.81,.96]];
    for(let i=0;i<centers.length;i++){
      const [x,y,z,r]=centers[i],v=toWorld(o,x,y,z);
      ctx.beginPath();ctx.ellipse(v.x,v.y,r*45,r*34,.15,0,2*Math.PI);
      ctx.fillStyle=['#689a7b','#79a988','#91ba8c','#83ae84'][i];ctx.fill();
      ctx.strokeStyle='#4d7765';ctx.lineWidth=1.7;ctx.stroke();
      ellipse(v.x-14,v.y-8,13,5,'#c6d7a768');
      for(let j=0;j<8;j++){
        const fx=v.x+Math.sin(j*2.5+i)*r*28,fy=v.y+Math.cos(j*3+i)*r*20;
        line({x:fx,y:fy},{x:fx+5,y:fy-1},'#b6ce9f90',1);
      }
    }
    ellipse(top.x-8,top.y+7,6,3,'#d7dfa4a0');
  }

  function crate(o){
    const [w,d,h]=o.asset.dimensions_m,xx=w/2,yy=d/2;
    const p=toWorld(o,0,0);ellipse(p.x+7,p.y+8,27,9,'#274c4140');
    polygon(R(o,[[xx,-yy,0],[xx,yy,0],[xx,yy,h],[xx,-yy,h]]),'#9d755d','#644d46');
    polygon(R(o,[[-xx,yy,0],[xx,yy,0],[xx,yy,h],[-xx,yy,h]]),'#c0946b','#7b614f');
    polygon(R(o,[[-xx,-yy,h],[xx,-yy,h],[xx,yy,h],[-xx,yy,h]]),'#ddb582','#896953');
    line(toWorld(o,-xx,yy,.12),toWorld(o,xx,yy,h-.08),'#9d7052',2);
    line(toWorld(o,xx,yy,.12),toWorld(o,-xx,yy,h-.08),'#ad805a',2);
    for(const x of [-.2,.21])line(toWorld(o,x,-yy,h+.005),toWorld(o,x,yy,h+.005),'#eed4a14d',1.2);
  }

  function fence(o){
    const [w,d,h]=o.asset.dimensions_m;
    const p=toWorld(o,0,0);ellipse(p.x,p.y+9,38,13,'#2a5d4730');
    for(let i=0;i<5;i++){
      const y=-d/2+i*d/4,a=toWorld(o,0,y,.02),b=toWorld(o,0,y,h);
      line(a,b,'#786753',7);line({...a,x:a.x-2},{...b,x:b.x-2},'#c89e75',2);
      polygon(R(o,[[-.055,y,h],[0,y,h+.14],[.055,y,h]]),'#c69d74','#7a6a57',.8);
    }
    for(const z of [.28,.59])line(toWorld(o,0,-d/2,z),toWorld(o,0,d/2,z),'#b68a63',4);
  }

  function lamp(o){
    const h=o.asset.dimensions_m[2],p=toWorld(o,0,0),t=toWorld(o,0,0,h);
    ellipse(p.x+5,p.y+8,21,9,'#2a59473f');
    line(p,t,'#436660',6);line({...p,x:p.x-1},{...t,x:t.x-1},'#a2b7a1',2);
    const roof=toWorld(o,0,0,h+.05),glass=toWorld(o,0,0,h-.27);
    polygon([{x:roof.x-14,y:roof.y+6},{x:roof.x,y:roof.y-8},{x:roof.x+14,y:roof.y+6}],
            '#af745d','#6a665a',1.5);
    rounded(glass.x-10,glass.y-8,20,20,3,'#ffe8aa','#527373');
    ellipse(glass.x,glass.y+2,4,5,'#fff6cf');
    line({x:t.x-12,y:t.y},{x:t.x+12,y:t.y},'#436660',2);
  }

  function actor(o){
    const [breadth,depth,h]=o.asset.dimensions_m;
    const foot=toWorld(o,0,0,0),height=F.visibleHeight(h,cam());
    const scale=height/88,top=foot.y-height;
    const type=o.asset.scale_class;
    const isTeen=type==='adolescent',isChild=type==='child';
    const coat=isTeen?'#6c956a':isChild?'#d5ad70':'#5c8d92';
    const coatShade=isTeen?'#426d64':isChild?'#b78a5c':'#416975';
    const pants=isTeen?'#50615d':isChild?'#738078':'#627477';
    const hair=isTeen?'#304d45':isChild?'#6a534e':'#75574d';
    const skin=isTeen?'#e8bb93':isChild?'#ecc49a':'#c99b7d';
    const light='#f5d7ae';
    ctx.save();
    ellipse(foot.x+5,foot.y+5,17*scale,6*scale,'#2959494c');
    const cx=foot.x;
    const hip=top+height*.58,shoulder=top+height*.36;
    const headCy=top+height*.17,headRx=12.8*scale,headRy=13.2*scale;
    // Far leg is behind the tunic, with a softly bent knee and proper boot.
    line({x:cx-4*scale,y:hip},{x:cx-9*scale,y:hip+height*.19},pants,7*scale);
    line({x:cx-9*scale,y:hip+height*.19},{x:cx-8*scale,y:foot.y-3*scale},pants,5.7*scale);
    polygon([{x:cx-15*scale,y:foot.y-5*scale},{x:cx-5*scale,y:foot.y-6*scale},
             {x:cx-4*scale,y:foot.y+1*scale},{x:cx-17*scale,y:foot.y+1*scale}],
            '#334f53',ink,.9);
    // Far arm starts from the shoulder, not as a disconnected rod.
    const farArm=[{x:cx-12*scale,y:shoulder+2*scale},
                  {x:cx-15*scale,y:shoulder+16*scale},
                  {x:cx-12*scale,y:hip-4*scale}];
    line(farArm[0],farArm[1],coatShade,7*scale);
    line(farArm[1],farArm[2],skin,5.2*scale);
    // Sturdy organic body; no circular torso or stick arms.
    polygon([{x:cx-11*scale,y:shoulder},{x:cx-15*scale,y:shoulder+10*scale},
             {x:cx-12*scale,y:hip+2*scale},{x:cx+10*scale,y:hip+3*scale},
             {x:cx+14*scale,y:shoulder+9*scale},{x:cx+9*scale,y:shoulder-1*scale}],
            coat,ink,1.35);
    polygon([{x:cx+3*scale,y:shoulder+1*scale},{x:cx+11*scale,y:shoulder+6*scale},
             {x:cx+10*scale,y:hip+1*scale},{x:cx+2*scale,y:hip+1*scale}],
            coatShade,null);
    line({x:cx-8*scale,y:hip-9*scale},{x:cx+10*scale,y:hip-9*scale},'#e8c08b',2.5*scale);
    // Near leg is drawn in front of garment with knee still slightly flexed.
    line({x:cx+5*scale,y:hip+2*scale},
         {x:cx+8*scale,y:hip+height*.2},pants,7*scale);
    line({x:cx+8*scale,y:hip+height*.2},
         {x:cx+8*scale,y:foot.y-4*scale},pants,5.8*scale);
    polygon([{x:cx+2*scale,y:foot.y-6*scale},{x:cx+15*scale,y:foot.y-6*scale},
             {x:cx+18*scale,y:foot.y},{x:cx+3*scale,y:foot.y+1*scale}],
            '#36585a',ink,.9);
    // Near upper arm and forearm; the folded elbow stays attached.
    line({x:cx+10*scale,y:shoulder+2*scale},
         {x:cx+16*scale,y:shoulder+18*scale},coatShade,7.2*scale);
    line({x:cx+16*scale,y:shoulder+18*scale},
         {x:cx+13*scale,y:hip-6*scale},skin,5.5*scale);
    ellipse(cx+13*scale,hip-5*scale,3.4*scale,4.3*scale,skin);
    // Neck and a recognizable head silhouette with small, tinted outlines.
    rounded(cx-3.8*scale,shoulder-7*scale,7.6*scale,9*scale,2*scale,skin);
    ellipse(cx,headCy,headRx,headRy,skin);
    ctx.strokeStyle=ink;ctx.lineWidth=1.1;ctx.beginPath();ctx.ellipse(cx,headCy,headRx,headRy,0,0,Math.PI*2);ctx.stroke();
    ellipse(cx-4*scale,headCy-3*scale,5*scale,3*scale,'#f5d4a3a2');
    // Stylized hair retains volume, never detached from the scalp.
    const hx=cx,hy=headCy;
    if(isTeen){
      polygon([{x:hx-12*scale,y:hy-1*scale},{x:hx-10*scale,y:hy-15*scale},
               {x:hx-17*scale,y:hy-21*scale},{x:hx-3*scale,y:hy-17*scale},
               {x:hx+1*scale,y:hy-24*scale},{x:hx+7*scale,y:hy-15*scale},
               {x:hx+14*scale,y:hy-20*scale},{x:hx+11*scale,y:hy+1*scale}],
              hair,ink,1.1);
    }else{
      polygon([{x:hx-12*scale,y:hy-4*scale},{x:hx-10*scale,y:hy-14*scale},
               {x:hx+3*scale,y:hy-17*scale},{x:hx+12*scale,y:hy-9*scale},
               {x:hx+10*scale,y:hy-2*scale},{x:hx-2*scale,y:hy-8*scale}],
              hair,ink,1.0);
      if(!isChild){ellipse(hx+11*scale,hy+6*scale,5*scale,9*scale,hair)}
    }
    ellipse(cx-4.8*scale,headCy+2*scale,1.25*scale,1.7*scale,ink);
    ellipse(cx+4.8*scale,headCy+2*scale,1.25*scale,1.7*scale,ink);
    line({x:cx-2*scale,y:headCy+8*scale},{x:cx+2*scale,y:headCy+8*scale},'#b06d5b',.9);
    if(isTeen){
      // Warm focal accent: red-orange neckerchief and one satchel strap.
      polygon([{x:cx-2*scale,y:shoulder-3*scale},{x:cx+4*scale,y:shoulder-3*scale},
               {x:cx+8*scale,y:shoulder+11*scale},{x:cx+1*scale,y:shoulder+6*scale}],
              C.coral,'#9c6657',.8);
      line({x:cx-8*scale,y:shoulder+2*scale},{x:cx+9*scale,y:hip-7*scale},'#caa178',1.9*scale);
    }else if(isChild){
      rounded(cx-7*scale,shoulder+5*scale,14*scale,5*scale,2*scale,'#f2d4a1');
    }else{
      polygon([{x:cx-6*scale,y:shoulder+5*scale},{x:cx+7*scale,y:shoulder+5*scale},
               {x:cx+6*scale,y:hip+1*scale},{x:cx-5*scale,y:hip+1*scale}],
              '#e0b69e',null);
    }
    ctx.restore();
  }

  function annotate(){
    if(state.anchors){
      for(const o of objects.filter(o=>o.id!=='door_01')){
        const p=toWorld(o,0,0,.02);
        ctx.beginPath();ctx.arc(p.x,p.y,5.5,0,2*Math.PI);
        ctx.fillStyle='#d86d4e';ctx.fill();ctx.lineWidth=2;
        ctx.strokeStyle='#fff8e9';ctx.stroke();
        line({x:p.x-8,y:p.y},{x:p.x+8,y:p.y},'#fff5e9',.8);
        line({x:p.x,y:p.y-8},{x:p.x,y:p.y+8},'#fff5e9',.8);
      }
    }
    if(!state.measures)return;
    const labels=[
      {o:node.adult_01,dx:31,text:'ADULT / 1.72m'},
      {o:node.teen_01,dx:-31,text:'TEEN / 1.47m'},
      {o:node.child_01,dx:31,text:'CHILD / 1.18m'}
    ];
    for(const {o,dx,text} of labels){
      const a=toWorld(o,0,0,0),b=toWorld(o,0,0,o.asset.dimensions_m[2]);
      const x=a.x+dx,sg=dx<0?-1:1;
      line({x,y:a.y},{x,y:b.y},'#28666cb8',1.5);
      line({x:x-4,y:a.y},{x:x+4,y:a.y},'#28666cb8',1.5);
      line({x:x-4,y:b.y},{x:x+4,y:b.y},'#28666cb8',1.5);
      ctx.font='bold 11px system-ui,Arial,sans-serif';
      const labelWidth=ctx.measureText(text).width+15;
      const labelX=sg<0?x-labelWidth-7:x+7;
      rounded(labelX,b.y-15,labelWidth,19,4,'#fff9edec');
      ctx.font='bold 11px system-ui,Arial,sans-serif';
      ctx.fillStyle='#29595d';ctx.fillText(text,labelX+7,b.y-2);
    }
    const d=node.door_01,p=toWorld(d,0,0,0),upper=toWorld(d,0,0,d.asset.dimensions_m[2]);
    const x=p.x+39;
    line({x,y:p.y},{x,y:upper.y},'#b35d4fd9',2);
    line({x:x-5,y:p.y},{x:x+5,y:p.y},'#b35d4fd9',2);
    line({x:x-5,y:upper.y},{x:x+5,y:upper.y},'#b35d4fd9',2);
    rounded(x+5,upper.y-20,96,20,4,'#fff5e8ea');
    ctx.fillStyle='#a45445';ctx.font='bold 11px system-ui,Arial,sans-serif';
    ctx.fillText('DOOR 2.16m',x+12,upper.y-6);
  }

  function draw(){
    ctx.globalAlpha=1;ctx.font='10px system-ui,Arial,sans-serif';
    ctx.lineCap='butt';ctx.lineJoin='miter';
    ctx.clearRect(0,0,W,H);
    background();ground();
    const drawables=objects.filter(o=>o.id!=='door_01').slice();
    drawables.sort((a,b)=>F.projectedFootDepth(a,cam(),{width:W,height:H})-
                            F.projectedFootDepth(b,cam(),{width:W,height:H}));
    const render={house_01:house,teen_01:actor,adult_01:actor,child_01:actor,
                  tree_01:tree,crate_01:crate,fence_01:fence,lamp_01:lamp};
    for(const o of drawables)render[o.id](o);
    annotate();
    // Scale ruler and scene proof line, intentionally placed outside silhouettes.
    rounded(30,H-66,167,37,5,'#fff8e7e9');
    ctx.font='bold 10px system-ui';ctx.fillStyle='#4b706b';ctx.fillText('GROUND METRE',42,H-48);
    const scale=S.camera.pixels_per_meter_reference;
    line({x:42,y:H-38},{x:42+scale,y:H-38},'#2b5d5d',2);
    for(const x of [42,42+scale])line({x,y:H-42},{x,y:H-34},'#2b5d5d',2);
    ctx.fillText('1m',48+scale,H-34);
  }

  function render(){
    draw();
    document.querySelectorAll('[data-angle]').forEach(button=>{
      button.setAttribute('aria-pressed',String(Number(button.dataset.angle)===state.elevation));
    });
    el('trial-status').textContent=state.elevation+' DEG / ELEVATION';
    el('adult-height').textContent=S.human_classes.adult.standing_height_m.toFixed(2)+' m';
    el('door-height').textContent=S.architecture.standard_door_clear_height_m.toFixed(2)+' m';
    el('door-ratio').textContent=F.doorClearance(S).toFixed(2)+'x';
    el('screen-height').textContent=Math.round(F.visibleHeight(S.human_classes.adult.standing_height_m,cam()))+' px';
  }
  el('angle-buttons').addEventListener('click',e=>{
    const button=e.target.closest('button[data-angle]');if(!button)return;
    const angle=Number(button.dataset.angle);
    if(!S.camera.trial_elevations_deg.includes(angle))return;
    state.elevation=angle;render();
  });
  for(const [id,key] of [['show-grid','grid'],['show-measures','measures'],['show-anchors','anchors']]){
    el(id).addEventListener('change',event=>{state[key]=event.target.checked;render()});
  }
  el('reset').addEventListener('click',()=>{
    state.elevation=S.camera.candidate_elevation_deg;
    state.grid=true;state.measures=true;state.anchors=false;
    el('show-grid').checked=true;el('show-measures').checked=true;el('show-anchors').checked=false;
    render();
  });
  // The mobile viewport starts on the people and door, not on empty sea.
  // The entire reference lot remains horizontally reviewable by scrolling.
  function centerMobileView(){
    const scroller=el('canvas-scroll');
    if(scroller.scrollWidth>scroller.clientWidth+5){
      scroller.scrollLeft=(scroller.scrollWidth-scroller.clientWidth)*.55;
    }
  }
  // Real visual stage QA is separate: never toggle acceptance.json from a browser.
  render();
  requestAnimationFrame(centerMobileView);
  window.addEventListener('resize',centerMobileView,{passive:true});
})();
