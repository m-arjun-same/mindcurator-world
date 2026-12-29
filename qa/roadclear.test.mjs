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
/* v222 lawn/grass ground quads clipped out of carriageway: connector verges split */
const nat = src('js/nature.js');
assert.ok(!nat.includes('rect(-92, -112, -64, 4'), 'old lawn quad across connector+W arm gone');
assert.ok(nat.includes('rect(-92, -112, -81.5, -7.5') && nat.includes('rect(-70.5, -112, -64, -7.5'), 'verges split clear');
for (const [x0, z0, x1, z1] of [[-92, -112, -81.5, -7.5], [-70.5, -112, -64, -7.5]])
  for (let x = x0; x <= x1; x += 2) for (let z = z0; z <= z1; z += 4)
    assert.ok(!onCarriageway(x, z), `lawn ${x},${z} on road`);
/* sample every carriageway: no ground-zone rect (lawn/footpath/plaza) may cover it.
   Zone rects audited: studio granite, arm bands, connector verges, beach promenade. */
const zones = [[4.7, -57.5, 11.5, -24.5], [-11.5, -57.5, -4.7, -24.5],
  [-92, -112, -81.5, -7.5], [-70.5, -112, -64, -7.5], [-330, -286.5, 40, -281.5]];
for (let a = 24; a < 340; a += 4) for (const c of [-5, 0, 5])
  for (const [x, z] of [[a, c], [-a, c], [c, a]])
    for (const [x0, z0, x1, z1] of zones)
      assert.ok(!(x > x0 && x < x1 && z > z0 && z < z1), `ground zone covers road ${x},${z}`);
assert.ok(index.includes('MC.V = 222') && index.includes("MC.PIN = '222lawn1'"), 'v222 pins');
console.log('roadclear ok');
