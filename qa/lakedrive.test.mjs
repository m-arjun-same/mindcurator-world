/* v225 drive Plan A nature access: River Street -> bridge -> north bank;
   east boulevard -> beach access; Build Street -> marina causeway. */
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { NATURE_ROADS, natureRoadSD, natureGroundAt } from '../js/nature-logic.js';
import { planRoadSD } from '../js/plan-a-logic.js';
const root = new URL('../', import.meta.url);
let total = 0;
for (const road of NATURE_ROADS) {
  const pts = [];
  for (let i = 0; i + 1 < road.pts.length; i++) {
    const [ax, az] = road.pts[i], [bx, bz] = road.pts[i + 1];
    const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5));
    for (let j = 0; j <= n; j++) pts.push([ax + (bx - ax) * j / n, az + (bz - az) * j / n]);
  }
  let prevY = null;
  for (const [x, z] of pts) {
    assert.ok(natureRoadSD(x, z) < -1.05, road.id + ' pinned ' + x.toFixed(1) + ',' + z.toFixed(1));
    const y = natureGroundAt(x, z);
    assert.ok(y != null && y > -0.1 && y < 3, road.id + ' ground ' + x + ',' + z);
    if (prevY != null) assert.ok(Math.abs(y - prevY) < 0.35, road.id + ' height jump ' + prevY + '->' + y);
    prevY = y; total++;
  }
}
assert.ok(planRoadSD(-40, -165) < 0, 'bridge road joins River Street');
assert.ok(planRoadSD(55, -184) < 0, 'beach access joins east boulevard');
assert.ok(planRoadSD(152, 180) < 0, 'marina access joins Build Street');
const index = readFileSync(new URL('index.html', root), 'utf8');
assert.ok(index.includes('MC.V = 226') && index.includes("MC.PIN = '226enter1'"), 'v225 pins');
console.log('nature drive ok', total, 'points (bridge/beach/marina)');
