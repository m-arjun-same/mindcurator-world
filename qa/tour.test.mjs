/* Pure tests for the guided journey's strict gates: node qa/tour.test.mjs
   Per building: go to it -> go INTO it -> speak with its manager -> only
   then the next building opens. Arrival alone completes nothing. */
import assert from 'node:assert';
import { TOUR_STEPS, STAGES, cleanDone, cleanState, currentStep, currentIndex, gate, isComplete,
  talkCap, startTalk, talkStatus, finishTalk, createAuto, autoEvent, autoDriveInput, AUTO_PHASES, AUTO_TALK_CAP }
  from '../js/tour-logic.js';

assert.equal(TOUR_STEPS.length, 13);
assert.deepEqual(TOUR_STEPS.map((s) => s.id),
  ['studio', 'understand', 'free-sample', 'quote', 'papers', 'build', 'approval',
   'showroom', 'packages', 'go-live', 'handover', 'after-care', 'contact']);
assert.deepEqual(STAGES, ['go', 'enter', 'speak']);
assert.equal(currentStep(null).id, 'studio');
assert.equal(currentIndex(null), 0);

/* arrival alone does NOT complete the step or open the next building */
let s = cleanState(null);
let r = gate(s, 'reach', 'studio');
assert.equal(r.advanced, false); assert.equal(r.stageChanged, true);
assert.deepEqual(r.state, { done: [], stage: 'enter' });
s = r.state;
/* speaking before entering opens nothing */
r = gate(s, 'speak', 'studio');
assert.equal(r.advanced, false); assert.deepEqual(r.state, s);
/* entering moves to the speak gate, still not complete */
r = gate(s, 'enter', 'studio');
assert.equal(r.advanced, false); assert.deepEqual(r.state, { done: [], stage: 'speak' });
s = r.state;
/* re-reaching / re-entering at the speak gate changes nothing */
assert.equal(gate(s, 'reach', 'studio').stageChanged, false);
assert.equal(gate(s, 'enter', 'studio').stageChanged, false);
/* speaking with the manager completes the step and opens the next */
r = gate(s, 'speak', 'studio');
assert.equal(r.advanced, true); assert.equal(r.complete, false);
assert.deepEqual(r.state, { done: ['studio'], stage: 'go' });
assert.equal(currentStep(r.state).id, 'understand');

/* out of order: gates at other buildings never advance the journey */
s = cleanState(null);
for (const kind of ['reach', 'enter', 'speak']) {
  const g = gate(s, kind, 'build');
  assert.equal(g.advanced, false, kind); assert.equal(g.stageChanged, false, kind);
  assert.deepEqual(g.state, s);
}
/* teleporting straight inside passes reach+enter in order, speak still owed */
r = gate(cleanState(null), 'enter', 'studio');
assert.deepEqual(r.state, { done: [], stage: 'speak' }); assert.equal(r.advanced, false);

/* the whole journey, gate by gate */
s = cleanState(null);
for (const step of TOUR_STEPS) {
  assert.equal(currentStep(s).id, step.id);
  s = gate(s, 'reach', step.id).state; assert.equal(s.stage, 'enter');
  s = gate(s, 'enter', step.id).state; assert.equal(s.stage, 'speak');
  const g = gate(s, 'speak', step.id); s = g.state;
  assert.equal(g.advanced, true, step.id); assert.equal(s.stage, 'go');
}
assert.equal(isComplete(s), true);
assert.equal(currentStep(s), null);
assert.equal(currentIndex(s), -1);
assert.equal(gate(s, 'speak', 'studio').advanced, false);

/* saved progress: cleaned to a valid prefix, stage kept, old save migrates */
assert.deepEqual(cleanDone(['studio', 'understand', 'quote']), ['studio', 'understand']);
assert.deepEqual(cleanDone(['nope', 'studio', 'studio']), ['studio']);
assert.deepEqual(cleanDone(null), []);
assert.deepEqual(cleanState(['studio']), { done: ['studio'], stage: 'go' });   /* v196 bare array */
assert.deepEqual(cleanState({ done: ['studio'], stage: 'speak' }), { done: ['studio'], stage: 'speak' });
assert.deepEqual(cleanState({ done: ['studio', 'quote'], stage: 'bogus' }), { done: ['studio'], stage: 'go' });
assert.deepEqual(cleanState(null), { done: [], stage: 'go' });
assert.equal(currentStep({ done: ['studio'], stage: 'speak' }).id, 'understand');

/* ---- v211: short manager talk, progress, skip, cap, reload recovery ---- */
assert.equal(talkCap('studio'), 28);
assert.equal(talkCap('build'), 38);
assert.equal(AUTO_TALK_CAP, 15);
const T0 = 1_700_000_000_000;
const atSpeak = (id) => {
  let st = cleanState(null);
  for (const step of TOUR_STEPS) {
    if (step.id === id) break;
    st = gate(gate(gate(st, 'reach', step.id).state, 'enter', step.id).state, 'speak', step.id).state;
  }
  return gate(gate(st, 'reach', id).state, 'enter', id).state;
};
/* greeting alone (no started talk) completes nothing */
s = atSpeak('studio');
assert.equal(finishTalk(s, 'studio', T0 + 60000, true).advanced, false);
assert.equal(talkStatus(s, T0), null);
/* Step 1: progress parts, skip finishes, advances exactly once */
let started = startTalk(s, 'studio', T0, 4);
assert.equal(started.started, true); s = started.state;
assert.deepEqual(talkStatus(s, T0 + 1000), { id: 'studio', elapsed: 1, cap: 28, parts: 4, part: 1, remaining: 27, done: false });
assert.equal(talkStatus(s, T0 + 15000).part, 3);
assert.equal(finishTalk(s, 'studio', T0 + 5000, false).advanced, false);   /* not yet, no force */
r = finishTalk(s, 'studio', T0 + 5000, true);                              /* Finish / Skip */
assert.equal(r.advanced, true); assert.deepEqual(r.state, { done: ['studio'], stage: 'go' });
assert.equal(finishTalk(r.state, 'studio', T0 + 6000, true).advanced, false);
assert.equal(currentStep(r.state).id, 'understand');
/* cap finishes it even if voice/brain/manager stall, later building too */
s = startTalk(atSpeak('build'), 'build', T0, 4).state;
assert.equal(talkStatus(s, T0 + 37999).done, false);
r = finishTalk(s, 'build', T0 + 38000, false);
assert.equal(r.advanced, true); assert.equal(currentStep(r.state).id, 'approval');
/* reload during speak gate: talk record survives, cap already passed -> finish */
s = startTalk(atSpeak('studio'), 'studio', T0, 4).state;
const reloaded = cleanState(JSON.parse(JSON.stringify(s)));
assert.equal(reloaded.talk.id, 'studio');
assert.equal(finishTalk(reloaded, 'studio', T0 + 120000, false).advanced, true);
/* saved stuck speak state without talk: still at speak gate, can start+skip */
s = cleanState({ done: [], stage: 'speak' });
s = startTalk(s, 'studio', T0, 4).state;
assert.equal(finishTalk(s, 'studio', T0, true).advanced, true);
/* auto talk cap is short */
s = startTalk(atSpeak('studio'), 'studio', T0, 4, AUTO_TALK_CAP).state;
assert.equal(talkStatus(s, T0).cap, 15);
assert.equal(finishTalk(s, 'studio', T0 + 15000, false).advanced, true);

/* ---- Auto Tour state machine: proper procedure by car, per building ---- */
assert.deepEqual(AUTO_PHASES, ['getcar', 'drive', 'park', 'enter', 'manager', 'speak', 'exit', 'return', 'done']);
let a = createAuto(); assert.equal(a.on, false);                 /* Manual default */
const seq = [];
a = autoEvent(a, 'start'); seq.push(a.phase);
for (const ev of ['in-car', 'at-parking', 'parked', 'inside', 'at-manager']) { a = autoEvent(a, ev); seq.push(a.phase); }
a = autoEvent({ ...a, stepId: 'studio' }, 'step-done'); seq.push(a.phase);
a = autoEvent(a, 'exited'); seq.push(a.phase);                   /* back to the car */
a = autoEvent(a, 'in-car'); seq.push(a.phase);                   /* drive to next building */
assert.deepEqual(seq, ['getcar', 'drive', 'park', 'enter', 'manager', 'speak', 'exit', 'return', 'drive']);
/* stuck recovery counts, moving resets */
a = autoEvent(a, 'stuck'); a = autoEvent(a, 'stuck');
assert.deepEqual([a.stuck, a.recoveries], [2, 2]);
a = autoEvent(a, 'moving'); assert.equal(a.stuck, 0);
/* manual input / cancel while driving / reload all return to Manual */
assert.equal(autoEvent(a, 'manual-input').on, false);
assert.equal(autoEvent(a, 'cancel').on, false);
assert.equal(autoEvent(a, 'reload').on, false);
/* final building: task done + exit auto-cancels to Manual (no return leg) */
a = autoEvent(createAuto(), 'start');
for (const ev of ['in-car', 'at-parking', 'parked', 'inside', 'at-manager']) a = autoEvent(a, ev);
a = autoEvent({ ...a, stepId: 'contact' }, 'step-done');
assert.equal(a.phase, 'exit');
a = autoEvent(a, 'exited');
assert.deepEqual([a.on, a.phase], [false, 'done']);
/* car controller: straight ahead = gas, no steer; bay close = slow; fast = brake */
let inp = autoDriveInput({ x: 0, z: 0, th: 0, v: 0 }, 0, 50, 80);
assert.ok(inp.gas > 0 && Math.abs(inp.steer) < 0.01 && inp.targetSpeed === 11);
inp = autoDriveInput({ x: 0, z: 0, th: 0, v: 10 }, 0, 5, 5);
assert.ok(inp.brake > 0 && inp.targetSpeed < 2);
inp = autoDriveInput({ x: 0, z: 0, th: 0, v: 0 }, 50, 0, 80);
assert.ok(inp.steer > 0.9 && inp.targetSpeed <= 4);              /* sharp turn: slow, steer into it */
/* simulated drive: pure pursuit + the drive.js steering model reaches a bay
   round a corner and stops near it, never reversing */
{
  const car = { x: 0, z: 0, th: 0, v: 0 }, route = [{ x: 0, z: 60 }, { x: 0, z: 100 }, { x: -40, z: 100 }, { x: -80, z: 100 }];
  const bay = route[route.length - 1]; let ri = 0, arrived = false;
  for (let i = 0; i < 60 * 90 && !arrived; i++) {
    const dt = 1 / 60, distEnd = Math.hypot(car.x - bay.x, car.z - bay.z);
    while (ri < route.length - 1 && Math.hypot(car.x - route[ri].x, car.z - route[ri].z) < 4.5) ri++;
    let target = bay;
    for (let j = ri; j < route.length; j++)
      if (Math.hypot(car.x - route[j].x, car.z - route[j].z) > 7) { target = route[j]; break; }
    if (distEnd < 1.6 && Math.abs(car.v) < 1.2) { arrived = true; break; }
    const c = autoDriveInput(car, target.x, target.z, distEnd);
    let acc = c.gas * 6 - c.brake * 12 - car.v * 0.05;
    car.v = Math.max(0, car.v + acc * dt);
    const lim = 0.58 / (1 + Math.abs(car.v) * 0.075);
    let yaw = car.v / 2.86 * Math.tan(c.steer * lim);
    const grip = 9.5 / Math.max(Math.abs(car.v), 1); if (Math.abs(yaw) > grip) yaw = Math.sign(yaw) * grip;
    car.th += yaw * dt; car.x += Math.sin(car.th) * car.v * dt; car.z += Math.cos(car.th) * car.v * dt;
  }
  assert.equal(arrived, true, 'auto car reaches and stops at the bay');
}
console.log('tour tests pass');
