import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { PLAN, planRoadSD, crossings } from '../js/plan-a-logic.js';
/* Plan A roads: dark asphalt, white markings only, no breakers/cycle lane. */
const root = new URL('../', import.meta.url);
const city = readFileSync(new URL('js/city.js', root), 'utf8');
const kit = readFileSync(new URL('js/kit.js', root), 'utf8');
const index = readFileSync(new URL('index.html', root), 'utf8');
const lit = (src, name) => {
  const i = src.indexOf('export const ' + name + ' = ');
  assert.ok(i >= 0, name + ' exported');
  return eval('(' + src.slice(i + name.length + 16, src.indexOf('};', i) + 1) + ')');
};
const SLAB = lit(kit, 'FOOTPATH_SLAB');
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
for (const key of ['base', 'plazaBase']) {
  const [r, g, b] = rgb(SLAB[key]);
  assert.ok(r > 105 && r < 150 && b < 110 && r - b > 25, key + ' warm beige not white ' + SLAB[key]);
}
assert.ok(SLAB.slabM[0] >= 1.6 && SLAB.tileM >= 3.6 && SLAB.jointPx <= 5, 'large slabs');
assert.ok(!kit.includes('concrete_pavers_02') && !kit.includes('rectangular_paving'), 'no brown photo pavers');
const X = crossings();
assert.ok(X.length >= 12, 'crossings: ' + X.length);
for (const c of X) assert.ok(planRoadSD(c[0], c[1]) < -2, 'crossing on carriageway ' + JSON.stringify(c));
for (const bx of [PLAN.westX, PLAN.eastX]) for (const jz of [-165, -40, 70, 180])
  assert.ok(X.some((c) => Math.abs(c[0] - bx) < 1 && Math.abs(c[1] - jz) < 20), 'zebra near junction ' + bx + ',' + jz);
assert.ok(!city.includes('#e0a81c'), 'no yellow breaker paint');
assert.ok(city.includes('speedBreakers: 0'), 'no speed breakers');
assert.ok(!city.includes('0x0f7a3e') && !/bike symbols/i.test(city), 'no cycle lane');
assert.ok(city.includes("'BUS STOP'"), 'bus stop words painted');
assert.ok(city.includes('#303338'), 'dark charcoal asphalt');
assert.ok(city.includes('glsl-studies'), 'GLSL asphalt credit in code');
assert.ok(index.includes('MC.V = 224') && index.includes("MC.PIN = '224plana1'"), 'v224 pins');
console.log('roads ok: crossings ' + X.length);
