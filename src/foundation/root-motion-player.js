/* Nenith Odyssey M2: cycle-safe root motion of experimental GLB animation tracks.
 * The player NEVER rescales or edits source skeletons. No DOM, no GLB loader,
 * no side effects. For demo/test use only; not integrated with production game.
 * Units are legacy rig authoring units until multiplied by candidate metres/unit.
 */
(function(root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.NenithRootMotion = api;
})(typeof globalThis !== 'undefined' ? globalThis : null, function() {
  'use strict';
  const EPS = 1e-5;
  function finite(value, label) {
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError(label + ' must be a finite number');
    return value;
  }
  function vec3(value, label) {
    if (!Array.isArray(value) || value.length !== 3) throw new TypeError(label + ' must be a length-3 array');
    return value.map((v, i) => finite(v, label + '[' + i + ']'));
  }
  function scaled(v, s) { return v.map(x => x * s); }
  function sum(a, b) { return a.map((x, i) => x + b[i]); }
  function diff(a, b) { return a.map((x, i) => x - b[i]); }
  function interpolate(a, b, ratio) { return a.map((x, i) => x + (b[i] - x) * ratio); }

  function makeTrack(raw) {
    if (!raw || typeof raw !== 'object') throw new TypeError('Missing GLB root track');
    const duration = finite(raw.durationSeconds, 'durationSeconds');
    const scale = finite(raw.metersPerArtUnit, 'metersPerArtUnit');
    if (duration <= 0 || scale <= 0) throw new RangeError('Duration and metric scale must be positive');
    const samples = raw.samples;
    if (!Array.isArray(samples) || samples.length < 2) throw new RangeError('Root track requires at least two real samples');
    let previous = -Infinity;
    const keys = samples.map((sample, i) => {
      if (!Array.isArray(sample) || sample.length !== 4) throw new TypeError('Root sample must be [seconds, x, y, z]');
      const time = finite(sample[0], 'sample time');
      if (time <= previous) throw new RangeError('Root sample timestamps must strictly increase');
      previous = time;
      return {time, value: vec3(sample.slice(1), 'sample ' + i)};
    });
    if (Math.abs(keys[0].time) > EPS || Math.abs(keys[keys.length - 1].time - duration) > EPS)
      throw new RangeError('Track must cover the exact GLB animation interval [0, duration]');
    const start = keys[0].value;
    const delta = diff(keys[keys.length - 1].value, start);
    const supplied = vec3(raw.rootCycleDeltaArtUnits, 'rootCycleDeltaArtUnits');
    if (delta.some((v, i) => Math.abs(v - supplied[i]) > EPS))
      throw new RangeError('Root cycle metadata disagrees with actual GLB channel endpoints');
    if (raw.rootMotionPolicy !== 'EXTRACT_CYCLE_DELTA_NO_AUTOMATIC_GLTF_LOOP')
      throw new RangeError('Unrecognized source root-motion policy');
    const frozenKeys = keys.map(k => Object.freeze({time: k.time, value: Object.freeze(k.value)}));
    return Object.freeze({
      name: String(raw.name || ''), durationSeconds: duration, metersPerArtUnit: scale,
      keys: Object.freeze(frozenKeys), first: Object.freeze(start),
      deltaArtUnits: Object.freeze(delta), deltaMeters: Object.freeze(scaled(delta, scale))
    });
  }

  function samplePoseRoot(track, localTime) {
    finite(localTime, 'localTime');
    if (localTime <= 0) return track.first.slice();
    const keys = track.keys;
    if (localTime >= track.durationSeconds) return keys[keys.length - 1].value.slice();
    let lo = 0, hi = keys.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (keys[mid].time <= localTime) lo = mid; else hi = mid;
    }
    const a = keys[lo], b = keys[hi];
    return interpolate(a.value, b.value, (localTime - a.time) / (b.time - a.time));
  }

  class RootMotionPlayer {
    constructor(rawTrack, originMeters = [0, 0, 0]) {
      this.track = makeTrack(rawTrack);
      this.originMeters = vec3(originMeters, 'originMeters');
      this.elapsedSeconds = 0;
      this.speed = 1;
    }
    setSpeed(multiplier) {
      finite(multiplier, 'speed');
      if (multiplier < 0 || multiplier > 8) throw new RangeError('Speed must be between 0 and 8');
      this.speed = multiplier;
      return this.getState();
    }
    seek(seconds) {
      finite(seconds, 'seek time');
      if (seconds < 0) throw new RangeError('Cannot seek before first cycle');
      this.elapsedSeconds = seconds;
      return this.getState();
    }
    advance(realSeconds) {
      finite(realSeconds, 'delta time');
      if (realSeconds < 0) throw new RangeError('Delta time cannot be negative');
      this.elapsedSeconds += realSeconds * this.speed;
      if (!Number.isFinite(this.elapsedSeconds)) throw new RangeError('Playback time exceeded finite range');
      return this.getState();
    }
    switchTrack(rawTrack) {
      // Lock actor position at the exact world-space location before swapping
      // clips. The new clip begins at local time zero; no teleport.
      const world = this.getState().worldMeters;
      this.track = makeTrack(rawTrack);
      this.originMeters = world;
      this.elapsedSeconds = 0;
      return this.getState();
    }
    getState() {
      const track = this.track;
      const cycles = Math.floor(this.elapsedSeconds / track.durationSeconds);
      if (!Number.isSafeInteger(cycles)) throw new RangeError('Unsafe cycle counter');
      const localSeconds = Math.max(0, Math.min(track.durationSeconds,
        this.elapsedSeconds - cycles * track.durationSeconds));
      const localRootArtUnits = samplePoseRoot(track, localSeconds);
      // IMPORTANT: local GLB Root translation must be applied once *only*.
      // Renderer: set entity parent to cycleBaseMeters; let GLB animation
      // animate Root locally under its existing metres/unit wrapper.
      const cycleBaseMeters = sum(this.originMeters, scaled(track.deltaMeters, cycles));
      const localMotionMeters = scaled(diff(localRootArtUnits, track.first), track.metersPerArtUnit);
      const worldMeters = sum(cycleBaseMeters, localMotionMeters);
      return {
        clipName: track.name,
        elapsedSeconds: this.elapsedSeconds,
        poseSeconds: localSeconds,
        phase: localSeconds / track.durationSeconds,
        completedCycles: cycles,
        speed: this.speed,
        cycleBaseMeters,
        localMotionMeters,
        localRootArtUnits,
        worldMeters,
        perCycleMeters: track.deltaMeters.slice()
      };
    }
  }
  return Object.freeze({makeTrack, samplePoseRoot, RootMotionPlayer});
});
