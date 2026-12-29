/* Plan A road-clear: footpath bands + props never on carriageway, no roundabout. */
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { FOOTPATH_BAND, ROAD_CLEAR, onCarriageway } from '../js/footpath-logic.js';
import { CITYLIFE_POINTS } from '../js/citylife-logic.js';
import { PLAN } from '../js/plan-a-logic.js';
import { wholeWorld, dronePlaces } from '../js/drone-logic.js';
const root = new URL('../', import.meta.url);
const src = (p) => readFileSync(new URL(p, root), 'utf8');
for (const bx of [PLAN.westX, PLAN.eastX]) for (const sd of [-1, 1])
  for (let z = PLAN.zMin + 4; z < PLAN.zMax; z += 8) {
    if (PLAN.ew.some((s) => Math.abs(z - s.z) < 8)) continue;
    for (const c of FOOTPATH_BAND) assert.ok(!onCarriageway(bx + sd * c, z), `band ${bx + sd * c},${z} on road`);
  }
assert.ok(!onCarriageway(0, 0) && !onCarriageway(15, 15), 'former roundabout centre is not carriageway');
for (const p of CITYLIFE_POINTS) assert.ok(!onCarriageway(p.x, p.z, 0.3), `prop ${p.x},${p.z} on road`);
assert.ok(src('js/blocks.js').includes('l.z - l.d / 2 < -282'), 'sea tower guard');
assert.ok(wholeWorld(1.6).dist >= 950, 'whole world pulled back');
const places = dronePlaces([{ id: 'papers', name: 'Papers', lm: { x: -68, z: 135 } }]);
const papers = places.find((p) => p.id === 'papers');
assert.ok(Math.abs(papers.yaw + Math.PI / 2) < 0.01 && papers.dist <= 95, 'papers front-on from west boulevard');
assert.ok(!src('js/shell.js').includes('Roundabout'), 'no roundabout label in shell');
assert.ok(src('index.html').includes('MC.V = 226') && src('index.html').includes("MC.PIN = '226enter1'"), 'v225 pins');
console.log('roadclear ok');
