/* The Client is Slop New York's coded character (js/client/person.js, ported
   from pedestrians.js): geometry, seeded appearance, PersonRig gait/IK and
   the coded.js adapter poses, checked in Node against the real port. */
import assert from 'node:assert';
import { register } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const loader = `
export async function resolve(spec, ctx, next) {
  const clean = spec.split('?')[0];
  if (clean === 'three') return { url: 'file://${join(root, 'vendor/three/build/three.module.min.js')}', shortCircuit: true };
  if (clean.startsWith('three/addons/')) return { url: 'file://${join(root, 'vendor/three/examples/jsm')}/' + clean.slice(13), shortCircuit: true };
  if (clean !== spec) return next(clean, ctx);
  return next(spec, ctx);
}`;
register('data:text/javascript,' + encodeURIComponent(loader));

const P = await import('../js/client/person.js');
const { createCodedClient } = await import('../js/client/coded.js');

/* geometry: their lofted body, ~1.75 m, skinned attributes present */
const geo = P.buildPersonGeometry(1);
const pos = geo.attributes.position;
assert.ok(pos.count > 1500 && pos.count < 4000, 'near-LOD vertex count ' + pos.count);
geo.computeBoundingBox();
const bb = geo.boundingBox;
assert.ok(Math.abs(bb.max.y - 1.752) < 0.01, 'head top at their 1.752 m, got ' + bb.max.y);
assert.ok(bb.min.y > -0.01 && bb.min.y < 0.01, 'soles at ground');
assert.ok(Math.abs(bb.max.x) < 0.35 && Math.abs(bb.min.x) < 0.35, 'body width sane');
for (const a of ['skin', 'extra', 'femaleDelta', 'hairDelta']) assert.ok(geo.attributes[a], a + ' attribute');
const parts = new Set(); for (let i = 0; i < pos.count; i++) parts.add(geo.attributes.skin.getW(i));
assert.deepEqual([...parts].sort(), [0, 1, 2, 3, 4, 5, 6, 7], 'all 8 body parts');

/* appearance: their player seed 4.2 = dark knit sweater, trousers, leather shoes, blue eyes */
const look = P.personAppearance(4.2, 0);
const code = Math.round(look[10]), flags = Math.round(look[11]);
assert.equal(code % 4, P.TOP.KNIT, 'knit sweater');
assert.equal(Math.floor(code / 4) % 4, 0, 'trousers, not jeans/shorts');
assert.equal(flags & 1, 0, 'leather shoes, not sneakers');
assert.ok(flags & 4, 'blue-grey eyes');
assert.ok(look[8] > 0.9 && look[8] < 0.93, 'sweater hem at waistband');

/* PersonRig: planted footsteps — a stance foot does not slide, pelvis rides at standing height */
const rig = new P.PersonRig({ seed: 4.2, scale: 1.0, girth: 1.02, hair: 0.18, armSwing: 1.0 });
const ground = () => 0;
rig.reset(0, 0, 0, ground);
assert.ok(Math.abs(rig.pelvisY - 0.957) < 0.01, 'pelvis standing height ' + rig.pelvisY);
let x = 0, planted = null, maxSlide = 0, steps = 0, wasSwing = [false, false];
for (let t = 0; t < 4; t += 1 / 60) {
  x += 1.75 / 60;
  rig.update(1 / 60, x, 0, 0, ground);
  rig.feet.forEach((f, i) => {
    if (f.swing && !wasSwing[i]) steps++;
    wasSwing[i] = f.swing;
    if (!f.swing && f.contact > 0.9) {
      if (planted && planted.i === i) maxSlide = Math.max(maxSlide, Math.hypot(f.ax - planted.x, f.az - planted.z));
      planted = { i, x: f.ax, z: f.az };
    }
  });
  assert.ok(rig.pose.every(Number.isFinite), 'pose finite while walking');
}
assert.ok(steps >= 4, 'steps taken: ' + steps);
assert.ok(maxSlide < 0.02, 'planted foot slide ' + maxSlide.toFixed(3) + ' m');
assert.ok(rig.gait > 0.9 && rig.run < 0.2, 'walking gait, not running');
/* run + turn */
for (let t = 0; t < 2; t += 1 / 60) { x += 4.6 / 60; rig.update(1 / 60, x, 0, 0.6, ground); }
assert.ok(rig.run > 0.8, 'running at 4.6 m/s');
assert.ok(rig.pose.every(Number.isFinite), 'pose finite while running');

/* adapter: walk, sit, drive, ride, wave — poses always finite, head above pelvis seated */
const c = await createCodedClient({});
assert.equal(c.status, 'slop-ny-coded');
assert.equal(c.height, 1.75);
const THREE = await import('three');
const eye = new THREE.Vector3();
for (let t = 0; t < 2; t += 1 / 60) c.update(1 / 60, { speed: 1.75, run: false });
c.eye(eye); assert.ok(eye.y > 1.42 && eye.y < 1.6, 'eye height walking ' + eye.y.toFixed(2));
for (const s of [{ seated: true }, { seated: true, seat: 'drive', kind: 'car' },
                 { seated: true, kind: 'bike', speed: 3 }, { seated: true, kind: 'moto', speed: 8 },
                 { seated: true, kind: 'heli' }]) {
  for (let t = 0; t < 1; t += 1 / 60) c.update(1 / 60, s);
  c.eye(eye);
  assert.ok(Number.isFinite(eye.y) && eye.y > 0.9 && eye.y < 1.6, 'seated eye ' + JSON.stringify(s) + ' ' + eye.y.toFixed(2));
}
c.play('wave');
for (let t = 0; t < 1.6; t += 1 / 60) c.update(1 / 60, { speed: 0 });
c.eye(eye); assert.ok(eye.y > 1.45, 'standing again after wave');
console.log('slop-ny coded client ok: ' + pos.count + ' verts, steps ' + steps + ', slide ' + maxSlide.toFixed(3) + ' m');
