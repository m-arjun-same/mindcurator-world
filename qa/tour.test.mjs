/* Pure tests for the guided journey's strict gates: node qa/tour.test.mjs
   Per building: go to it -> go INTO it -> speak with its manager -> only
   then the next building opens. Arrival alone completes nothing. */
import assert from 'node:assert';
import { TOUR_STEPS, STAGES, cleanDone, cleanState, currentStep, currentIndex, gate, isComplete }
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
console.log('tour tests pass');
