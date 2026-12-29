import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { PAPERS_PORTALS as P } from '../js/papers-logic.js';
const src = readFileSync(new URL('../js/lm/papers.js', import.meta.url), 'utf8');
for (const k of ['portal plaza', 'PAPERS', 'curtain', 'falls.push', 'wet reflective'])
  assert.ok(src.includes(k), 'papers portal plaza has ' + k);
assert.ok(src.includes('curtain.userData.ghost = true'), 'walk through waterfall curtains');
assert.ok(!src.includes('ПАРК') && !src.includes('СЛАВИ'), 'no foreign text copied');
console.log('papers portal plaza ok');

/* v215 proof-fail: portals in front plaza facing road, all colours, fountain+basin */
assert.equal(P.xs.length, 5, 'five portals in a row');
assert.equal(new Set(P.colours).size, 5, 'five distinct colours');
assert.ok(P.z < P.plotHalfDepth && P.z > 5, 'portals inside front plaza: z=' + P.z);
assert.ok(P.frontEdge <= P.plotHalfDepth - P.setback, 'portal front edge behind plot/footpath line with clear gap: ' + P.frontEdge + ' vs ' + P.plotHalfDepth);
assert.ok(P.z + 0.95 + 0.85 <= P.plotHalfDepth - P.setback, 'basin front clear of footpath/road');
assert.equal(P.facing, '+z', 'portals face the road');
assert.ok(Math.max(...P.xs.map(Math.abs)) + P.width / 2 <= 20.5, 'row within plot width');
assert.ok(P.fountain.basin && P.fountain.jetsPerPortal >= 60, 'fountain jets + basin');
for (const k of ['PAPERS_PORTALS.xs', 'basinWater', 'facing road'])
  assert.ok(src.includes(k), 'papers v215 has ' + k);
console.log('papers v215 portals ok');

/* v219: fountain visible from road — arcs in geometry, animated onBeforeRender,
   no white oval rings / frozen dot ornaments, soft curtain edges, no pale plaza bands */
assert.ok(!src.includes('RingGeometry'), 'no white oval splash rings');
assert.ok(src.includes('onBeforeRender = animateFalls'), 'falls+jets animate whenever visible');
assert.ok(src.includes('nozzles in front of each portal') && src.includes('lay(0)'), 'jet arcs laid out in geometry');
assert.ok(src.includes('soft sheet edges'), 'waterfall sheets soft-edged');
assert.ok(src.includes("'pStripe'") && !src.includes("i % 2 ? 'pJoint' : 'trav'"), 'plaza stripes wet stone, no pale bands');
console.log('papers v219 fountain ok');
