/* v221 road-clear + roundabout extras removed + drone presets. */
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { FOOTPATH_BAND, ROAD_CLEAR, onCarriageway } from '../js/footpath-logic.js';
import { CITYLIFE_POINTS } from '../js/citylife-logic.js';
import { wholeWorld, dronePlaces } from '../js/drone-logic.js';
import { bridgeLamps, BRIDGE } from '../js/nature-logic.js';
const root = new URL('../', import.meta.url);
const src = (p) => readFileSync(new URL(p, root), 'utf8');
/* arm zone quads (kerb 6.5..11.5, from along 23) never on carriageway */
for (const arm of ['E', 'W', 'S']) for (const sd of [-1, 1]) for (let a = ROAD_CLEAR.armQuadFrom; a < 342; a += 8)
  for (const c of FOOTPATH_BAND) {
    const [x, z] = arm === 'E' ? [a, sd * c] : arm === 'W' ? [-a, sd * c] : [sd * c, a];
    assert.ok(!onCarriageway(x, z), `zone quad ${arm} ${a} ${c} on road`);
  }
/* studio granite/tactile corners clear of roundabout + forecourt */
for (const sx of [-1, 1]) for (const x of [4.7, 5.35, 6.15, 11.5]) for (const z of ROAD_CLEAR.studioQuadZ)
  assert.ok(!onCarriageway(sx * x, z), `studio quad ${sx * x},${z} on road`);
/* old corner extras were on the annulus — gone from source */
assert.ok(onCarriageway(15, 15) && onCarriageway(8.1, 15), 'audit: old corners/stop were on road');
const fp = src('js/footpath.js');
assert.ok(!fp.includes('CircleGeometry(F.cornerR') && !fp.includes('stopX'), 'corner extras removed');
assert.ok(!fp.includes('darkBrickMat ='), 'no junction disc material');
/* every citylife prop centre off carriageway */
for (const p of CITYLIFE_POINTS) assert.ok(!onCarriageway(p.x, p.z, 0.3), `prop ${p.x},${p.z} on road`);
/* towers out of sea, drone framing, bridge lamps outside deck */
assert.ok(src('js/blocks.js').includes('l.z - l.d / 2 < -282'), 'sea tower guard');
assert.ok(wholeWorld(1.6).dist >= 950, 'whole world pulled back');
const places = dronePlaces([{ id: 'papers', name: 'Papers', lm: { x: -254, z: 24 } }]);
const papers = places.find((p) => p.id === 'papers');
assert.ok(Math.abs(papers.yaw - Math.PI) < 0.01 && papers.dist <= 95, 'papers front-on road side');
assert.ok(places.find((p) => p.id === 'lake').dist <= 130, 'lake closer');
assert.ok(places.find((p) => p.id === 'beach').dist <= 140, 'beach closer');
for (const l of bridgeLamps()) assert.ok(Math.abs(l.poleR - 68) > BRIDGE.width / 2 + 1, 'lamp pole outside deck');
const index = src('index.html');
assert.ok(index.includes('MC.V = 221') && index.includes("MC.PIN = '221roadclear1'"), 'v221 pins');
console.log('roadclear ok');
