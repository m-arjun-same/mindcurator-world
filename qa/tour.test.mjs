/* Pure tests for the guided journey's strict gates: node qa/tour.test.mjs
   Per building: go to it -> go INTO it -> speak with its manager -> only
   then the next building opens. Arrival alone completes nothing. */
import assert from 'node:assert';
import { TOUR_STEPS, STAGES, cleanDone, cleanState, currentStep, currentIndex, gate, isComplete,
  talkCap, startTalk, talkStatus, finishTalk, createAuto, autoEvent, AUTO_TALK_CAP }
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

/* ---- Auto Tour state machine ---- */
let a = createAuto(); assert.equal(a.on, false);                 /* Manual default */
a = autoEvent(a, 'start'); assert.deepEqual([a.on, a.phase], [true, 'foot']);
a = autoEvent(a, 'on-foot'); assert.equal(a.phase, 'travel');
a = autoEvent(a, 'at-door'); assert.equal(a.phase, 'enter');
a = autoEvent(a, 'inside'); assert.equal(a.phase, 'manager');
a = autoEvent(a, 'at-manager'); assert.equal(a.phase, 'speak');
a = autoEvent({ ...a, stepId: 'studio' }, 'step-done'); assert.equal(a.phase, 'exit');
a = autoEvent(a, 'exited'); assert.deepEqual([a.on, a.phase], [true, 'travel']);
/* stuck recovery counts, moving resets */
a = autoEvent(a, 'stuck'); a = autoEvent(a, 'stuck');
assert.deepEqual([a.stuck, a.recoveries], [2, 2]);
a = autoEvent(a, 'moving'); assert.equal(a.stuck, 0);
/* manual input cancels immediately; reload resumes Manual */
assert.equal(autoEvent(a, 'manual-input').on, false);
assert.equal(autoEvent(a, 'cancel').on, false);
assert.equal(autoEvent(a, 'reload').on, false);
/* final building: exit auto-cancels to Manual, tour complete */
a = autoEvent(createAuto(), 'start');
a = autoEvent({ ...a, stepId: 'contact', phase: 'speak' }, 'step-done');
assert.equal(a.phase, 'exit');
a = autoEvent(a, 'exited');
assert.deepEqual([a.on, a.phase], [false, 'done']);
console.log('tour tests pass');
