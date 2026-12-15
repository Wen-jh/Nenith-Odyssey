/* M2 / HUD occlusion & projected sprite bounds. Candidate only: NO ART SIGN-OFF.
 * Legacy HUD rectangles mirror whaleHUD() in src/whale-island.js; this is a
 * conservative AABB snapshot, NOT an independently approved UI specification.
 */
(function (host, factory) {
  const api = factory(typeof module === 'object' && module.exports
    ? require('./geometry.js') : host.GMZHFoundation,
    typeof module === 'object' && module.exports
    ? require('./camera-audit.js') : host.GMZHCameraAudit);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (host) host.GMZHHudOcclusion = api;
})(typeof globalThis === 'object' ? globalThis : null, function (geometry, audit) {
  'use strict';
  const finite = x => typeof x === 'number' && Number.isFinite(x);
  const round = x => Math.round(x * 100) / 100;
  const box = (id, label, x, y, w, h) => ({id, label, x, y, w, h});
  function validateViewport(v) {
    if (!v || !finite(v.width) || !finite(v.height) ||
        v.width < 280 || v.height < 280 || v.width > 4096 || v.height > 4096) {
      throw Error('Invalid viewport for HUD occlusion');
    }
  }
  function legacyWhaleHudRects(viewport, scenario = 'exploration') {
    validateViewport(viewport);
    if (!['exploration', 'interaction'].includes(scenario)) throw Error('Invalid UI scenario');
    const W=viewport.width, H=viewport.height;
    const small=W<780||H<500, narrow=W<500, short=H<470;
    const x=small?10:22,y=small?10:20;
    const statusW=small?(narrow?194:205):225,statusH=small?51:65;
    const questY=y+statusH+(small?7:12),questW=small?(narrow?202:224):258,questH=small?64:83;
    const mapR=short?34:(narrow?42:(small?44:59));
    const mapX=W-mapR-(small?12:22),mapY=mapR+(small?15:23);
    const iconR=short?16:(small?18:21),iconY=mapY+mapR+(short?21:(small?24:32));
    const rects=[
      box('portrait','Profile / journal',x,y,statusW,statusH),
      box('quest','Main quest',x,questY,questW,questH),
      box('minimap','Mini-map',mapX-mapR,mapY-mapR,2*mapR,2*mapR),
      box('journal-button','Journal',mapX-2*iconR-6,iconY-iconR,2*iconR,2*iconR),
      box('pause-button','Pause',mapX+6,iconY-iconR,2*iconR,2*iconR),
      box('atlas-button','Atlas',mapX-(small?16:19),iconY+(short?39:small?44:52)-(small?16:19),2*(small?16:19),2*(small?16:19)),
    ];
    if (!small) rects.push(box('chapter','Area title',W/2-140,15,280,42));
    const trW=small?(narrow?83:90):109,trH=small?34:39;
    rects.push(box('track','Track quest',W-trW-(small?10:22),H-(short?59:small?100:111),trW,trH));
    if (small) {
      // Touch-mode joystick center defaults to x=65, y=H-79 with an outer 46px ring.
      rects.push(box('joystick','Movement joystick',19,H-125,92,92));
    } else {
      rects.push(box('keyboard-help','Keyboard help',x,H-59,416,38));
    }
    if (scenario==='interaction') {
      const bw=narrow?136:(small?154:178),bh=small?39:43;
      rects.push(box('interact','Interact prompt',W/2-bw/2,H-(short?55:small?103:88),bw,bh));
    }
    return rects.map(r=>Object.freeze(r));
  }
  function rectArea(r) { return Math.max(0,r.w) * Math.max(0,r.h); }
  function intersect(a,b) {
    const left=Math.max(a.x,b.x),top=Math.max(a.y,b.y);
    const right=Math.min(a.x+a.w,b.x+b.w),bottom=Math.min(a.y+a.h,b.y+b.h);
    return box('intersection','',left,top,Math.max(0,right-left),Math.max(0,bottom-top));
  }
  function areaUnion(rects) {
    // Exact area union for axis-aligned HUD AABBs, avoiding double-counted panels.
    const clean=rects.filter(r=>rectArea(r)>0);
    if (!clean.length) return 0;
    const edges=[...new Set(clean.flatMap(r=>[r.x,r.x+r.w]))].sort((a,b)=>a-b);
    let area=0;
    for (let i=0;i+1<edges.length;i++) {
      const x0=edges[i],x1=edges[i+1];
      const ranges=clean.filter(r=>r.x<x1&&r.x+r.w>x0)
        .map(r=>[r.y,r.y+r.h]).sort((a,b)=>a[0]-b[0]);
      let span=0,start=NaN,end=NaN;
      for(const [lo,hi] of ranges){
        if(!finite(start)){start=lo;end=hi;}
        else if(lo>end){span+=end-start;start=lo;end=hi;}
        else end=Math.max(end,hi);
      }
      if(finite(start))span+=end-start;
      area+=(x1-x0)*span;
    }
    return area;
  }
  function cameraFrame(S,L,A,viewport,elevation,mode='hero_follow') {
    validateViewport(viewport);
    if (!['hero_follow','full_lot_fit'].includes(mode)) throw Error('Invalid framing mode');
    const measured=audit.frame(S,L,A,viewport,elevation);
    const ppm=mode==='hero_follow'?S.camera.pixels_per_meter_reference:
      // frame() rounds presentation values; compute precise scale from its exact unit bounds.
      (()=>{
        const unitCam={...S.camera,elevation_deg:elevation,origin_normalized:[0,0],pixels_per_meter_reference:1};
        const unitPts=audit.samplePoints(L,A).map(p=>geometry.project(p,unitCam,viewport));
        const x=unitPts.map(p=>p.x),y=unitPts.map(p=>p.y);
        return Math.min((viewport.width-48)/(Math.max(...x)-Math.min(...x)),
                        (viewport.height-48)/(Math.max(...y)-Math.min(...y)));
      })();
    const camera={...S.camera,elevation_deg:elevation,origin_normalized:[0,0],pixels_per_meter_reference:ppm};
    const focus=L.objects.find(o=>o.id==='teen_01');
    if(!focus)throw Error('Teen focus is missing');
    let offsetX,offsetY;
    if (mode==='hero_follow') {
      const p=geometry.project({x:focus.x_m,y:focus.y_m,z:0},camera,viewport);
      offsetX=viewport.width/2-p.x;offsetY=viewport.height*.70-p.y;
    } else {
      const points=audit.samplePoints(L,A).map(p=>geometry.project(p,camera,viewport));
      offsetX=viewport.width/2-(Math.min(...points.map(p=>p.x))+Math.max(...points.map(p=>p.x)))/2;
      offsetY=viewport.height/2-(Math.min(...points.map(p=>p.y))+Math.max(...points.map(p=>p.y)))/2;
    }
    return {camera,offsetX,offsetY,ppm,mode,measured};
  }
  function projectedObjectBounds(o,asset,viewport,frame) {
    if (!asset || !Array.isArray(asset.dimensions_m) || asset.dimensions_m.length!==3 ||
        !asset.dimensions_m.every(n=>finite(n)&&n>0)) throw Error('Invalid proxy dimensions');
    const [w,d,h]=asset.dimensions_m;
    const points=[];
    for(const dx of [-w/2,w/2]) for(const dy of [-d/2,d/2]) for(const z of [0,h]) {
      const p=geometry.project({x:o.x_m+dx,y:o.y_m+dy,z},frame.camera,viewport);
      points.push({x:p.x+frame.offsetX,y:p.y+frame.offsetY});
    }
    const left=Math.min(...points.map(p=>p.x)),right=Math.max(...points.map(p=>p.x));
    const top=Math.min(...points.map(p=>p.y)),bottom=Math.max(...points.map(p=>p.y));
    return box(o.id,o.id,left,top,right-left,bottom-top);
  }
  function evaluate(standards,scene,registry,viewport,elevation,mode,scenario='exploration') {
    const frame=cameraFrame(standards,scene,registry,viewport,elevation,mode);
    const masks=legacyWhaleHudRects(viewport,scenario);
    const canvas=box('viewport','Viewport',0,0,viewport.width,viewport.height);
    const assets=new Map(registry.assets.map(a=>[a.asset_id,a]));
    const objects=scene.objects.filter(o=>o.id!=='door_01').map(o=>{
      const asset=assets.get(o.asset_id);
      const bounds=projectedObjectBounds(o,asset,viewport,frame);
      const inScreen=intersect(bounds,canvas);
      const area=rectArea(bounds),visible=rectArea(inScreen);
      const masked=areaUnion(masks.map(m=>intersect(inScreen,m)));
      const unmasked=Math.max(0,visible-masked);
      return {id:o.id,bounds:{x:round(bounds.x),y:round(bounds.y),w:round(bounds.w),h:round(bounds.h)},
        unmasked_fraction:round(unmasked/area),cropped_fraction:round(1-visible/area),
        hud_masked_fraction:visible?round(masked/visible):0,
        overlapping_hud:masks.filter(m=>rectArea(intersect(bounds,m))>0).map(m=>m.id)};
    });
    const hero=objects.find(o=>o.id==='teen_01');
    const alert=hero.cropped_fraction>0.02 || hero.hud_masked_fraction>0.01 ||
      frame.measured[mode].adolescent_below_candidate_legibility;
    return {elevation_deg:elevation,viewport:[viewport.width,viewport.height],mode,scenario,
      ppm:round(frame.ppm), hud_coverage_percent:round(areaUnion(masks.map(m=>intersect(m,canvas)))/rectArea(canvas)*100),
      teen_display_px:round(geometry.visibleHeight(standards.human_classes.adolescent.standing_height_m,frame.camera)),
      hero:{...hero,legibility_alert:frame.measured[mode].adolescent_below_candidate_legibility},
      hero_warning:alert,visible_object_count:objects.filter(o=>o.unmasked_fraction>=.5).length,
      total_object_count:objects.length,
      masks,objects,
      status:'REVIEW_ONLY_NOT_APPROVED'};
  }
  function matrix(standards,scene,registry) {
    const entries=[];
    for(const elevation of standards.camera.trial_elevations_deg)
      for(const [width,height] of standards.quality_gates.required_viewports)
        for(const mode of ['hero_follow','full_lot_fit'])
          for(const scenario of ['exploration','interaction'])
            entries.push(evaluate(standards,scene,registry,{width,height},elevation,mode,scenario));
    return {schema_version:'2.0.4',status:'M2_NOT_FROZEN',
      method:'Conservative axis-aligned proxy envelopes, actual candidate camera and a snapshot of V1.26 Whale Island HUD rectangles. No Blender silhouettes, true UI pixel masks or device measurements.',
      bbox_caution:'AABB intersections deliberately overestimate occupied pixels. Counts are diagnostic flags, NOT game quality grades.',
      candidate_hero_legibility_threshold_px:48,entries,
      acceptance:'REQUIRES_HUMAN_VISUAL_AND_DEVICE_REVIEW'};
  }
  return Object.freeze({legacyWhaleHudRects,intersect,areaUnion,cameraFrame,
                        projectedObjectBounds,evaluate,matrix});
});
