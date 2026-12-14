import assert from 'node:assert';
import { gait, stridePhase } from '../js/client/coded-logic.js';
for (let ph = 0; ph < Math.PI * 4; ph += 0.1) {
  const g = gait(ph, 0.5);
  assert.ok(Math.abs(g.thighL + g.thighR) < 1e-9, 'legs opposite');
  assert.ok(g.kneeL >= 0 && g.kneeR >= 0, 'knees never bend forward');
  assert.ok(Math.abs(g.armL + g.thighL * 0.75) < 1e-9, 'arms counter-swing');
  assert.ok(g.bob >= 0 && g.bob < 0.08, 'bob bounded');
}
assert.ok(gait(1, 1).lean > gait(1, 0).lean, 'run leans more');
assert.ok(stridePhase(1.75, 1) > 6 && stridePhase(0, 1) === 0, 'phase from ground speed');
console.log('coded client gait ok');
