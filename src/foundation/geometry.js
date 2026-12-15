/* GMZH Foundation v2. Pure orthographic geometry shared by previews and QA. */
(function (host, make) {
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (host) host.GMZHFoundation = api;
})(typeof globalThis === 'object' ? globalThis : null, function () {
  'use strict';
  const radians = degrees => degrees * Math.PI / 180;
  function normalizedCamera(camera) {
    const azimuth = Number(camera.azimuth_deg);
    const elevation = Number(camera.elevation_deg ?? camera.candidate_elevation_deg);
    const pixels = Number(camera.pixels_per_meter_reference);
    const origin = camera.origin_normalized || [.5, .63];
    if (!Number.isFinite(azimuth) || !Number.isFinite(elevation) ||
        elevation <= 0 || elevation >= 90 || !Number.isFinite(pixels) || pixels <= 0 ||
        !Array.isArray(origin) || origin.length !== 2) {
      throw Error('Invalid orthographic camera parameters');
    }
    return {azimuth, elevation, pixels, origin};
  }
  function project(point, camera, viewport) {
    const c = normalizedCamera(camera);
    const a = radians(c.azimuth), e = radians(c.elevation);
    const scale = Number(camera.scale_multiplier ?? 1) * c.pixels;
    const x = Number(point.x ?? 0), y = Number(point.y ?? 0), z = Number(point.z ?? 0);
    if (![x,y,z,scale].every(Number.isFinite) || scale <= 0) {
      throw Error('Invalid world position or camera scale');
    }
    return {
      x: viewport.width * c.origin[0] + scale * (-Math.sin(a) * x + Math.cos(a) * y),
      y: viewport.height * c.origin[1] + scale *
         (Math.sin(e) * (Math.cos(a) * x + Math.sin(a) * y) - Math.cos(e) * z)
    };
  }
  function visibleHeight(meters, camera) {
    const c = normalizedCamera(camera);
    return meters * Math.cos(radians(c.elevation)) * c.pixels *
           Number(camera.scale_multiplier ?? 1);
  }
  function doorClearance(standards) {
    return standards.architecture.standard_door_clear_height_m /
           standards.human_classes.adult.standing_height_m;
  }
  function projectedFootDepth(item, camera, viewport) {
    return project({x:item.x_m,y:item.y_m,z:0},camera,viewport).y;
  }
  function worldBounds(points, camera, viewport) {
    const projected = points.map(p=>project(p,camera,viewport));
    return {left: Math.min(...projected.map(p=>p.x)),
            right: Math.max(...projected.map(p=>p.x)),
            top: Math.min(...projected.map(p=>p.y)),
            bottom: Math.max(...projected.map(p=>p.y))};
  }
  return Object.freeze({normalizedCamera,project,visibleHeight,doorClearance,
                        projectedFootDepth,worldBounds});
});
