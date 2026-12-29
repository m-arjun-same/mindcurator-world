/* v224 Plan A core: stop order/zones, boulevard roadSD, no roundabout,
   route 1-13 on carriageway, plots clear, footpath zones. */
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { PLAN, PLAN_STOPS, planRoadSD, plotHalf, journeyLeg } from '../js/plan-a-logic.js';
import { FOOTPATH_ZONES, onCarriageway } from '../js/footpath-logic.js';
import { destinations } from '../js/shell-logic.js';
import { CITYLIFE_POINTS } from '../js/citylife-logic.js';

const ids = ['studio', 'understand', 'free-sample', 'quote', 'papers', 'build', 'approval',
  'showroom', 'packages', 'go-live', 'handover', 'after-care', 'contact'];
assert.deepEqual(PLAN_STOPS.map((s) => s.id), ids, 'journey order 1-13');
const by = Object.fromEntries(PLAN_STOPS.map((s) => [s.id, s]));
/* zones: west column z increasing, build SW, east column z decreasing */
const west = ids.slice(0, 5).map((i) => by[i]);
for (let i = 1; i < west.length; i++) assert(west[i].lm.z > west[i - 1].lm.z, 'west z increases');
for (const s of west) assert(s.lm.x < PLAN.westX && s.x < PLAN.westX, s.id + ' west of west boulevard centre');
assert(by.studio.lm.z < -100 && by.studio.lm.x < -60, 'studio north-centre/west');
assert(by.build.lm.x < -100 && by.build.lm.z > 130, 'build SW');
const east = ids.slice(6).map((i) => by[i]);
for (let i = 1; i < east.length; i++) assert(east[i].lm.z < east[i - 1].lm.z, 'east z decreases');
for (const s of east) assert(s.lm.x > PLAN.eastX && s.x > PLAN.eastX, s.id + ' east of east boulevard');
assert(by.contact.lm.z < -150, 'contact NE');
assert(PLAN.home.x < -190 && Math.abs(PLAN.home.z - 35) < 6, 'home west by park');
assert(PLAN.pad.x > 130 && PLAN.pad.z > 150, 'helipad SE');
assert(PLAN.park.x < -110 && PLAN.park.x > -175 && Math.abs(PLAN.park.z) < 25, 'park centre-west');
/* boulevards + E-W carriageway; former roundabout centre is not carriageway */
for (const z of [-185, -125, -40, 0, 70, 135, 185]) {
  assert(planRoadSD(PLAN.westX, z) < -4.5, 'west boulevard ' + z);
  assert(planRoadSD(PLAN.eastX, z) < -4.5, 'east boulevard ' + z);
}
for (const s of PLAN.ew) assert(planRoadSD(7.5, s.z) < -4.5, 'ew street ' + s.z);
assert(planRoadSD(0, 0) > 20, 'no roundabout at origin');
assert(!onCarriageway(0, 0), 'origin off carriageway');
/* bays on carriageway, plots clear + non-overlapping */
for (const s of PLAN_STOPS) {
  assert(planRoadSD(s.x, s.z) < -1.05, s.id + ' bay on carriageway');
  const h = plotHalf(s);
  for (const [cx, cz] of [[s.lm.x - h.hx, s.lm.z - h.hz], [s.lm.x + h.hx, s.lm.z - h.hz],
    [s.lm.x - h.hx, s.lm.z + h.hz], [s.lm.x + h.hx, s.lm.z + h.hz], [s.lm.x, s.lm.z]])
    assert(planRoadSD(cx, cz) > 0.5, s.id + ' plot clear of carriageway');
}
for (let i = 0; i < PLAN_STOPS.length; i++) for (let j = i + 1; j < PLAN_STOPS.length; j++) {
  const a = PLAN_STOPS[i], b = PLAN_STOPS[j], ha = plotHalf(a), hb = plotHalf(b);
  assert(Math.abs(a.lm.x - b.lm.x) >= ha.hx + hb.hx || Math.abs(a.lm.z - b.lm.z) >= ha.hz + hb.hz,
    a.id + '/' + b.id + ' plots overlap');
}
/* route 1-13: every leg sampled on carriageway */
for (let i = 0; i < 12; i++) {
  const pts = journeyLeg(i);
  assert(pts.length >= 2, 'leg ' + i + ' has points');
  for (let k = 1; k < pts.length; k++) {
    const [ax, az] = pts[k - 1], [bx, bz] = pts[k], n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
    for (let j = 0; j <= n; j++) {
      const x = ax + (bx - ax) * j / n, z = az + (bz - az) * j / n;
      assert(planRoadSD(x, z) < -0.2, `leg ${i + 1}->${i + 2} off carriageway at ${x.toFixed(1)},${z.toFixed(1)}`);
    }
  }
}
/* no roundabout destination; park/home/helipad present */
const dests = destinations(PLAN_STOPS);
assert(!dests.some((d) => /roundabout/i.test(d.id + d.name)), 'no roundabout teleport');
for (const id of ['home', 'helipad', 'park']) assert(dests.some((d) => d.id === id), id + ' destination');
/* footpath zones + citylife off carriageway + helipad clear */
assert(/granite/.test(FOOTPATH_ZONES.westBoulevard.label), 'west granite/tactile zone');
assert(/brick/.test(FOOTPATH_ZONES.eastBoulevard.label), 'east brick zone');
for (const p of CITYLIFE_POINTS) {
  assert(planRoadSD(p.x, p.z) > 0.3, `citylife point on carriageway ${p.x},${p.z}`);
  assert(Math.hypot(p.x - PLAN.pad.x, p.z - PLAN.pad.z) > 16, 'citylife in helipad clear zone');
}
/* white markings only: no yellow chevron/breaker paint in city source */
const city = readFileSync(new URL('../js/city.js', import.meta.url), 'utf8');
assert(!/chevron|speedBreaker.*[1-9]|0xf5c518.*paint/i.test(city), 'no breaker/chevron paint');
assert(/224plana1|224plana1/.test(city), 'pin present');
console.log('plan-a ok');
