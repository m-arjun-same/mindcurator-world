/* Plan A spaces: grown plots clear of carriageway + neighbours (plan-a-logic). */
import assert from 'assert';
import { PLAN_STOPS, planRoadSD, plotHalf } from '../js/plan-a-logic.js';
assert.equal(PLAN_STOPS.length, 13, '13 stops');
for (const s of PLAN_STOPS) {
  assert.ok(s.grow >= 0.9 && s.grow <= 1.3, s.id + ' grow ' + s.grow);
  const h = plotHalf(s);
  assert.ok(planRoadSD(s.lm.x, s.lm.z) > Math.min(h.hx, h.hz), s.id + ' plot clear of road');
}
for (let i = 0; i < PLAN_STOPS.length; i++) for (let j = i + 1; j < PLAN_STOPS.length; j++) {
  const a = PLAN_STOPS[i], b = PLAN_STOPS[j], ha = plotHalf(a), hb = plotHalf(b);
  assert.ok(Math.abs(a.lm.x - b.lm.x) >= ha.hx + hb.hx + 2 || Math.abs(a.lm.z - b.lm.z) >= ha.hz + hb.hz + 2,
    a.id + '/' + b.id + ' gap >= 2m');
}
console.log('spaces ok:', PLAN_STOPS.map(s => s.id + ' ' + s.w + 'x' + s.d + ' grow ' + s.grow).join(', '));
