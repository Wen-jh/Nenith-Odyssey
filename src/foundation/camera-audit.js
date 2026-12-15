/* M2 / Camera framing QA. Exact world-space projection; no visual sign-off is implied. */
(function (host, factory) {
  const api = factory(typeof module === 'object' && module.exports
    ? require('./geometry.js') : host.GMZHFoundation);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (host) host.GMZHCameraAudit = api;
})(typeof globalThis === 'object' ? globalThis : null, function (geometry) {
  'use strict';
  const finite = value => typeof value === 'number' && Number.isFinite(value);
  const round = value => Math.round(value * 100) / 100;
  function check(viewport, margin) {
    if (!viewport || !finite(viewport.width) || !finite(viewport.height) ||
        viewport.width <= 0 || viewport.height <= 0 || !finite(margin) ||
        margin < 0 || margin * 2 >= Math.min(viewport.width, viewport.height)) {
      throw Error('Invalid viewport or safe margin');
    }
  }
  function samplePoints(scene, registry) {
    if (!scene || !Array.isArray(scene.objects) || !registry || !Array.isArray(registry.assets)) {
      throw Error('Invalid camera audit scene/registry');
    }
    const assets = new Map(registry.assets.map(item => [item.asset_id, item]));
    const width = scene.ground.width_m / 2, depth = scene.ground.depth_m / 2;
    const samples = [];
    for (const x of [-width, width]) for (const y of [-depth, depth]) {
      samples.push({x, y, z:0, id:'ground'});
    }
    for (const o of scene.objects) {
      const asset = assets.get(o.asset_id);
      if (!asset || !Array.isArray(asset.dimensions_m) ||
          asset.dimensions_m.length !== 3 ||
          !asset.dimensions_m.every(v => finite(v) && v > 0) ||
          !finite(o.x_m) || !finite(o.y_m)) {
        throw Error('Invalid asset dimensions or object placement: ' + o.id);
      }
      const [w, d, h] = asset.dimensions_m;
      for (const dx of [-w / 2, w / 2]) for (const dy of [-d / 2, d / 2]) {
        for (const z of [0, h]) samples.push({x:o.x_m + dx, y:o.y_m + dy, z, id:o.id});
      }
    }
    return samples;
  }
  function bounds(points, camera, viewport) {
    const coords = points.map(p => geometry.project(p, camera, viewport));
    return {
      left:Math.min(...coords.map(p => p.x)), right:Math.max(...coords.map(p => p.x)),
      top:Math.min(...coords.map(p => p.y)), bottom:Math.max(...coords.map(p => p.y))
    };
  }
  function frame(standards, scene, registry, viewport, elevation, options = {}) {
    const margin = options.safe_margin_px ?? 24;
    const minAdultPx = options.min_adult_display_px ?? 48; // provisional QA warning, not approved art spec
    check(viewport, margin);
    if (!finite(elevation) || !standards.camera.trial_elevations_deg.includes(elevation)) {
      throw Error('Elevation is not a registered camera candidate');
    }
    const samples = samplePoints(scene, registry);
    const camera = {...standards.camera, elevation_deg:elevation,
      origin_normalized:[0,0], pixels_per_meter_reference:1};
    const unit = bounds(samples, camera, viewport);
    const unitWidth = unit.right - unit.left;
    const unitHeight = unit.bottom - unit.top;
    if (unitWidth <= 0 || unitHeight <= 0) throw Error('Degenerate reference lot');
    const fullPpm = Math.min((viewport.width - 2 * margin) / unitWidth,
                             (viewport.height - 2 * margin) / unitHeight);
    const adultM = standards.human_classes.adult.standing_height_m;
    const teenM = standards.human_classes.adolescent.standing_height_m;
    const fitCamera = {...camera, pixels_per_meter_reference:fullPpm};
    const baselinePpm = standards.camera.pixels_per_meter_reference;
    const focus = scene.objects.find(o => o.id === 'teen_01');
    if (!focus) throw Error('Teen reference hero is absent');
    const center = geometry.project({x:focus.x_m,y:focus.y_m,z:0},
      {...camera,pixels_per_meter_reference:baselinePpm},viewport);
    const shiftX = viewport.width * .5 - center.x;
    const shiftY = viewport.height * .70 - center.y;
    const anchors = scene.objects.filter(o => o.id !== 'door_01').map(o => {
      const p = geometry.project({x:o.x_m,y:o.y_m,z:0},
        {...camera,pixels_per_meter_reference:baselinePpm},viewport);
      return {id:o.id, in_view:p.x+shiftX >= margin && p.x+shiftX <= viewport.width-margin &&
        p.y+shiftY >= margin && p.y+shiftY <= viewport.height-margin};
    });
    const fullAdult = geometry.visibleHeight(adultM,fitCamera);
    const fullTeen = geometry.visibleHeight(teenM,fitCamera);
    const followAdult = geometry.visibleHeight(adultM,
      {...camera,pixels_per_meter_reference:baselinePpm});
    return {
      elevation_deg:elevation, viewport:[viewport.width,viewport.height], safe_margin_px:margin,
      lot_unit_bounds:{width_m_projected:round(unitWidth),height_m_projected:round(unitHeight)},
      full_lot_fit:{pixels_per_meter:round(fullPpm),adult_px:round(fullAdult),
        teen_px:round(fullTeen), adult_below_candidate_legibility:fullAdult<minAdultPx,
        adolescent_below_candidate_legibility:fullTeen<minAdultPx},
      hero_follow:{pixels_per_meter:baselinePpm,adult_px:round(followAdult),
        teen_px:round(geometry.visibleHeight(teenM,
          {...camera,pixels_per_meter_reference:baselinePpm})),
        adolescent_below_candidate_legibility:geometry.visibleHeight(teenM,
          {...camera,pixels_per_meter_reference:baselinePpm}) < minAdultPx,
        visible_ground_anchors:anchors.filter(item => item.in_view).length,
        total_ground_anchors:anchors.length,
        missing_ground_anchors:anchors.filter(item => !item.in_view).map(item => item.id)},
      review_status:'CANDIDATE_NOT_VISUALLY_APPROVED'
    };
  }
  function matrix(standards, scene, registry) {
    const viewports = standards.quality_gates.required_viewports;
    return {
      schema_version:'2.0.3', phase:'M2_CANDIDATE_NOT_FROZEN',
      methodology:'Projected axis-aligned proxy corners plus ground lot; orthographic. Full-fit accounts for 24px safe margins. Hero-follow centers teen foot at 50% width/70% height. No actual HUD occlusion or visual art judgment.',
      proposed_adult_legibility_px:48,
      candidate_angles_deg:standards.camera.trial_elevations_deg.slice(),
      entries:standards.camera.trial_elevations_deg.flatMap(angle => viewports.map(([width,height]) =>
        frame(standards,scene,registry,{width,height},angle))),
      acceptance:'BLOCKED_REQUIRES_HUMAN_VISUAL_AND_DEVICE_REVIEW'
    };
  }
  return Object.freeze({samplePoints,frame,matrix});
});
