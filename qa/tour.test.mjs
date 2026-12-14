/* Pure tests for the guided journey: node qa/tour.test.mjs */
import assert from 'node:assert';
import { TOUR_STEPS, cleanDone, currentStep, currentIndex, arrive, isComplete } from '../js/tour-logic.js';

assert.equal(TOUR_STEPS.length, 13);
assert.deepEqual(TOUR_STEPS.map((s) => s.id),
  ['studio', 'understand', 'free-sample', 'quote', 'papers', 'build', 'approval',
   'showroom', 'packages', 'go-live', 'handover', 'after-care', 'contact']);
assert.equal(currentStep([]).id, 'studio');
assert.equal(currentIndex([]), 0);
/* out-of-order arrival does not skip the journey */
assert.equal(arrive([], 'build').advanced, false);
assert.deepEqual(arrive([], 'build').done, []);
/* in-order arrival advances one by one */
let d = [];
for (const s of TOUR_STEPS) { const r = arrive(d, s.id); assert.equal(r.advanced, true, s.id); d = r.done; }
assert.equal(isComplete(d), true);
assert.equal(currentStep(d), null);
assert.equal(currentIndex(d), -1);
assert.equal(arrive(d, 'studio').advanced, false);
/* saved progress is cleaned to a valid prefix */
assert.deepEqual(cleanDone(['studio', 'understand', 'quote']), ['studio', 'understand']);
assert.deepEqual(cleanDone(['nope', 'studio', 'studio']), ['studio']);
assert.deepEqual(cleanDone(null), []);
assert.equal(currentStep(['studio']).id, 'understand');
console.log('tour tests pass');
