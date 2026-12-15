/* Offline, read-only HUD/camera safe-zone reviewer. No runtime game state is modified. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const safe={viewport: '1280x720',mode:'hero_follow',scenario:'exploration',masks:true};
 const palette={ground:'#bbd3ad',sky:'#f5e8cb',house:'#ad796c',tree:'#6a9a7a',adult:'#527f8a',teen:'#d17b56',child:'#af9c75',prop:'#b99769'};
 function figure(ctx,o,sx,sy){
   const b=o.bounds;const cx=b.x+b.w/2;
   if(o.id==='teen_01'||o.id==='adult_01'||o.id==='child_01'){
     const clr=o.id==='teen_01'?palette.teen:(o.id==='adult_01'?palette.adult:palette.child);
     ctx.fillStyle=clr;ctx.beginPath();ctx.ellipse(cx,b.y+b.h*.13,Math.max(5,b.w*.3),Math.max(6,b.h*.13),0,0,2*Math.PI);ctx.fill();
     ctx.fillRect(cx-b.w*.29,b.y+b.h*.25,b.w*.58,b.h*.45);
     ctx.fillRect(cx-b.w*.24,b.y+b.h*.70,b.w*.17,b.h*.28);
     ctx.fillRect(cx+b.w*.08,b.y+b.h*.70,b.w*.17,b.h*.28);
   }else if(o.id==='tree_01'){
     ctx.fillStyle=palette.tree;ctx.fillRect(cx-b.w*.065,b.y+b.h*.55,b.w*.13,b.h*.45);
     ctx.beginPath();ctx.ellipse(cx,b.y+b.h*.33,b.w*.42,b.h*.31,0,0,2*Math.PI);ctx.fill();
   }else{
     ctx.fillStyle=o.id==='house_01'?palette.house:palette.prop;
     ctx.fillRect(b.x,b.y,b.w,b.h);
     if(o.id==='house_01'){
       ctx.fillStyle='#7d594f';ctx.beginPath();ctx.moveTo(b.x-5,b.y+b.h*.22);ctx.lineTo(cx,b.y);ctx.lineTo(b.x+b.w+5,b.y+b.h*.22);ctx.closePath();ctx.fill();
       ctx.fillStyle='#e9cfa5';ctx.fillRect(cx-b.w*.12,b.y+b.h*.56,b.w*.24,b.h*.44);
     }
   }
   ctx.strokeStyle=o.id==='teen_01'?'#d78258aa':'#315e6a66';ctx.lineWidth=1;
   ctx.strokeRect(b.x,b.y,b.w,b.h);
 }
 function draw(canvas,data,showMasks){
   const [W,H]=data.viewport;canvas.width=W;canvas.height=H;canvas.style.aspectRatio=`${W}/${H}`;
   const ctx=canvas.getContext('2d');
   const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#f9ecd4');bg.addColorStop(.46,'#c7dfc4');bg.addColorStop(1,'#a6c8b0');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
   const factor=Math.min(W,H)/480;
   ctx.strokeStyle='#2e5e5a22';ctx.lineWidth=1;
   for(let x=0;x<W;x+=Math.max(20,48*factor)){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
   for(let y=0;y<H;y+=Math.max(20,48*factor)){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
   for(const o of [...data.objects].sort((a,b)=>(a.bounds.y+a.bounds.h)-(b.bounds.y+b.bounds.h)))figure(ctx,o);
   if(showMasks){
     for(const r of data.masks){
       ctx.fillStyle='rgba(173, 79, 59, .36)';ctx.fillRect(r.x,r.y,r.w,r.h);
       ctx.strokeStyle='#a75c4a';ctx.lineWidth=1.4;ctx.strokeRect(r.x,r.y,r.w,r.h);
     }
   }
   const hero=data.hero;
   ctx.strokeStyle=hero.hud_masked_fraction>.01?'#9a403e':'#f2e3b8';ctx.lineWidth=3;ctx.setLineDash([7,6]);ctx.strokeRect(hero.bounds.x,hero.bounds.y,hero.bounds.w,hero.bounds.h);ctx.setLineDash([]);
   ctx.fillStyle='#20464b';ctx.font='bold '+Math.max(10,Math.min(17,W/26))+'px system-ui';ctx.textAlign='center';
   ctx.fillText('REFERENCE ONLY',W/2,H-15);
 }
 function render(){
   safe.viewport=$('viewport').value;safe.mode=$('mode').value;safe.scenario=$('scenario').value;
   safe.masks=$('show-hud').checked;
   const cases=HUD_MATRIX.entries.filter(e=>e.viewport.join('x')===safe.viewport&&e.mode===safe.mode&&e.scenario===safe.scenario);
   $('cards').replaceChildren();
   for(const e of cases){
     const card=document.createElement('article');card.className='card';card.dataset.angle=String(e.elevation_deg);
     const top=document.createElement('div');top.className='meta';top.textContent='ORTHOGRAPHIC / '+e.ppm+' PX/M';
     const h=document.createElement('h2');h.textContent=e.elevation_deg+'°';
     const canvas=document.createElement('canvas');canvas.className='preview';canvas.setAttribute('aria-label',e.elevation_deg+' degree viewport: proxy objects and approximate HUD panels');
     const stats=document.createElement('div');stats.className='stats';
     for(const [label,val] of [['Hero height',e.teen_display_px+' px'],['HUD occupancy',e.hud_coverage_percent+'%'],['Objects ≥ 50% clear',e.visible_object_count+'/'+e.total_object_count],['Hero crop',Math.round(e.hero.cropped_fraction*100)+'%']]){
       const s=document.createElement('div');s.className='stat';const a=document.createElement('span');a.textContent=label;const b=document.createElement('b');b.textContent=val;s.append(a,b);stats.append(s);
     }
     const warn=document.createElement('div');warn.className='warning'+(e.hero_warning?'':' clear');
     warn.textContent=e.hero_warning?'HERO REVIEW FLAG · '+(e.hero.legibility_alert?'Too small at candidate 48px':'Cropped / under HUD'):'Hero AABB clear · not art-approved';
     const note=document.createElement('div');note.className='smallnote';note.textContent=`UI masks: ${e.masks.length} · Visible object count uses proxy AABB, not pixels.`;
     card.append(top,h,canvas,stats,warn,note);$('cards').append(card);draw(canvas,e,safe.masks);
   }
   $('summary-title').textContent=safe.viewport.replace('x',' × ')+' · '+(safe.mode==='hero_follow'?'Character-follow':'Fit entire lot');
   $('summary-copy').textContent=safe.mode==='hero_follow'
     ? 'Fixed trial scale keeps the hero readable; some distant objects are intentionally cropped. Compare how the HUD masks interact with projected object envelopes, especially in landscape.'
     : 'The entire metric reference lot fits the screen, but the hero can become unreadably small on mobile. HUD occupancy is measured separately from camera cropping.';
   document.body.dataset.mode=safe.mode;document.body.dataset.scenario=safe.scenario;
 }
 for(const id of ['viewport','mode','scenario','show-hud']) $(id).addEventListener('change',render);
 render();
})();
