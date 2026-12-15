'use strict';
/* Root motion player contract: GLB Root pose animation and entity cycle offset
 * must compose continuously, exactly once, at every loop boundary. */
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {makeTrack, samplePoseRoot, RootMotionPlayer} = require('../../src/foundation/root-motion-player.js');
const report = JSON.parse(fs.readFileSync(path.join(__dirname,'../../data/foundation/root-motion-playback-v2.json'),'utf8'));
assert.equal(report.status,'M2_ROOT_MOTION_RUNTIME_EXPERIMENT_NOT_APPROVED');
assert.equal(report.m3AssetsApproved,0);
assert.equal(report.gameRuntimeIntegrated,false);
assert.equal(report.blenderReviewed,false);
assert.equal(report.actors.length,8);
const close=(a,b,epsilon=1e-6)=>assert.ok(Math.abs(a-b)<epsilon,`Expected ${a} ~ ${b} (tol=${epsilon})`);
let tests=0;
for(const actor of report.actors){
  for(const name of ['walk_contact','run_contact','turn_contact']){
    const raw=actor.clips[name];
    const track=makeTrack(raw);const player=new RootMotionPlayer(raw);
    const cycle=track.durationSeconds, stride=raw.rootCycleDeltaArtUnits[1]*actor.candidateScale;
    close(player.getState().worldMeters[1],0);
    close(track.deltaMeters[1],stride);
    close(samplePoseRoot(track,0)[1],raw.samples[0][2]);
    close(samplePoseRoot(track,cycle)[1],raw.samples.at(-1)[2]);
    const start=player.getState();assert.equal(start.completedCycles,0);
    for(const n of [1,2,3,17,101,1000]){
      const state=player.seek(n*cycle);
      assert.equal(state.completedCycles,n);
      close(state.worldMeters[1],n*stride,2e-5);
      close(state.cycleBaseMeters[1],n*stride,2e-5);
      close(state.localMotionMeters[1],0,2e-5);
      close(state.worldMeters[1],state.cycleBaseMeters[1]+state.localMotionMeters[1]);
    }
    const near=player.seek(7*cycle-0.0001),boundary=player.seek(7*cycle),after=player.seek(7*cycle+0.0001);
    assert.ok(Math.abs(boundary.worldMeters[1]-near.worldMeters[1])<.001);
    assert.ok(Math.abs(after.worldMeters[1]-boundary.worldMeters[1])<.001);
    player.seek(.43*cycle);
    const fraction=player.getState();
    close(fraction.worldMeters[1],fraction.cycleBaseMeters[1]+fraction.localMotionMeters[1]);
    const independent=new RootMotionPlayer(raw);independent.advance(cycle*3.8);
    const split=new RootMotionPlayer(raw);for(let i=0;i<380;i++)split.advance(cycle*.01);
    close(independent.getState().worldMeters[1],split.getState().worldMeters[1],2e-5);
    const accelerated=new RootMotionPlayer(raw);accelerated.setSpeed(2);accelerated.advance(cycle*1.3);
    close(accelerated.getState().worldMeters[1],new RootMotionPlayer(raw).seek(cycle*2.6).worldMeters[1]);
    accelerated.setSpeed(0);const held=accelerated.getState().worldMeters[1];accelerated.advance(99);
    close(accelerated.getState().worldMeters[1],held);
    if(name==='turn_contact')close(player.seek(cycle*89.7).worldMeters[1],0);
    tests++;
  }
}
const gon=report.actors.find(a=>a.stem==='gon');
const switched=new RootMotionPlayer(gon.clips.walk_contact,[1,4,0]);
switched.seek(switched.track.durationSeconds*3.48);
const origin=switched.getState().worldMeters;
switched.switchTrack(gon.clips.run_contact);
assert.equal(switched.getState().completedCycles,0);
for(let i=0;i<3;i++)close(switched.getState().worldMeters[i],origin[i]);
switched.advance(.17);
const originAfterRun=switched.getState().worldMeters;
switched.switchTrack(gon.clips.turn_contact);
for(let i=0;i<3;i++)close(switched.getState().worldMeters[i],originAfterRun[i]);
switched.advance(12);
for(let i=0;i<3;i++)close(switched.getState().worldMeters[i],originAfterRun[i]);

const example=gon.clips.walk_contact;
for(const update of [
  r=>({...r,durationSeconds:0}),
  r=>({...r,metersPerArtUnit:-1}),
  r=>({...r,rootCycleDeltaArtUnits:[0,999,0]}),
  r=>({...r,rootMotionPolicy:'UNSAFE_NAIVE_LOOP'}),
  r=>({...r,samples:r.samples.slice(1)}),
  r=>({...r,samples:[...r.samples].reverse()}),
  r=>({...r,samples:[r.samples[0],r.samples[0]]}),
  r=>({...r,samples:[...r.samples.slice(0,-1),[Infinity,0,0,0]]}),
])assert.throws(()=>new RootMotionPlayer(update(example)));
const unsafe=new RootMotionPlayer(example);
assert.throws(()=>unsafe.seek(-.5));
assert.throws(()=>unsafe.advance(-.1));
assert.throws(()=>unsafe.advance(Infinity));
assert.throws(()=>unsafe.setSpeed(-1));
assert.throws(()=>unsafe.setSpeed(9));
assert.throws(()=>unsafe.setSpeed(NaN));
assert.throws(()=>new RootMotionPlayer(example,[0,NaN,0]));
console.log(`PASS ${tests} actual GLB root tracks; multi-cycle offsets, boundaries, speed, pause, clip switching, invalid data, M3 closed`);
