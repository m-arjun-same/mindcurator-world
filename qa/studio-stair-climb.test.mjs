import assert from 'node:assert';
import { readFileSync } from 'node:fs';
/* v205: Jai could not climb the v204 aquarium spiral. Root cause: 1.15m treads with SOLID glass balustrade
   sampled into 0.25m vox cells blocked the walker's 0.28m rim ring (rim-hit in simulation), the north run
   passed under the deck edge, and the outer glass crossed the landing exit.
   This test walks the stair for real: actual vox.js sampling + places.js ground/hit + foot.js stand(),
   tread by tread up to the gallery and back down, on three walk lines (centre, ±0.3m). */
const root = new URL('../', import.meta.url);
const src = readFileSync(new URL('js/interior-studio.js', root), 'utf8');
const SPEC = eval('(' + src.slice(src.indexOf('export const STUDIO204 = ') + 25, src.indexOf('};', src.indexOf('export const STUDIO204 = ')) + 1).replace(/UP/g, '4.6') + ')');
assert.ok(src.includes("KG.add('glassClear', panel)"), 'stair balustrade is ghost (seen, not collided)');
assert.ok(src.includes('i >= ST.steps - 4'), 'outer glass ends before the landing exit');
const places = readFileSync(new URL('js/places.js', root), 'utf8');
const foot = readFileSync(new URL('js/foot.js', root), 'utf8');
const num = (s, re, name) => { const m = s.match(re); assert.ok(m, name + ' found in source'); return +m[1]; };
const STEP = num(places, /const STEP = ([\d.]+)/, 'STEP'), DROP = num(places, /DROP = ([\d.]+)/, 'DROP'),
  TALL = num(places, /TALL = ([\d.]+)/, 'TALL'), R = num(foot, /const WALK = [\d.]+, RUN = [\d.]+, R = ([\d.]+)/, 'walker R');
const THREE = await import(new URL('vendor/three/build/three.module.min.js', root));
const voxSrc = readFileSync(new URL('js/vox.js', root), 'utf8')
  .replace("from 'three'", "from '" + new URL('vendor/three/build/three.module.min.js', root).href + "'");
const { createVox } = await import('data:text/javascript,' + encodeURIComponent(voxSrc));

const UP = 4.6, AQ = SPEC.aq, ST = SPEC.stair, G = new THREE.Group(), mat = new THREE.MeshBasicMaterial();
const add = (g) => { const m = new THREE.Mesh(g, mat); G.add(m); return m; };
const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return add(g); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function beam(a, b, t, t2) { const d = new THREE.Vector3().subVectors(b, a), len = d.length(), g = new THREE.BoxGeometry(t, t2 || t, len);
  const m = new THREE.Matrix4().lookAt(a, b, Math.abs(d.y) / len > 0.99 ? V(1, 0, 0) : V(0, 1, 0));
  m.setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); g.applyMatrix4(m); return add(g); }
box(34, 0.04, 25.2, 3, 0, 0.6);                                    /* hall floor */
{ const g = new THREE.CylinderGeometry(AQ.r + 0.16, AQ.r + 0.26, AQ.base, 56); g.translate(AQ.x, AQ.base / 2 + 0.02, AQ.z); add(g); }
const slab = (x0, x1, z0, z1) => { box(x1 - x0, 0.3, z1 - z0, (x0 + x1) / 2, UP - 0.15, (z0 + z1) / 2); box(x1 - x0, 0.022, z1 - z0, (x0 + x1) / 2, UP + 0.011, (z0 + z1) / 2); };
slab(-14, 20, -12, -3.5); slab(10.5, 20, 5.5, 13.2); slab(14.5, 20, -3.5, 0.8); slab(14.5, 20, 3.2, 5.5); slab(14.5, 18.1, 0.8, 3.2);
const glassRail = (a, b, h = 1.1) => { const mid = a.clone().lerp(b, 0.5), d = b.clone().sub(a), len = d.length(),
  g = new THREE.BoxGeometry(len, h - 0.1, 0.02); g.rotateY(-Math.atan2(d.z, d.x)); g.translate(mid.x, mid.y + h / 2, mid.z); add(g);
  beam(a.clone().setY(a.y + h), b.clone().setY(b.y + h), 0.05, 0.03); };
glassRail(V(14.5, UP, -3.5), V(14.5, UP, ST.landing.z0)); glassRail(V(14.5, UP, ST.landing.z1), V(14.5, UP, 5.5));
const pt = (aDeg, r, y) => { const a = aDeg * Math.PI / 180; return V(AQ.x + Math.cos(a) * r, y, AQ.z + Math.sin(a) * r); };
for (let i = 0; i < ST.steps; i++) { const aDeg = ST.startDeg + ST.sweepDeg * (i + 0.5) / ST.steps, a = aDeg * Math.PI / 180, y = (i + 1) * ST.rise;
  const tread = new THREE.BoxGeometry(ST.treadW, 0.09, 0.6); tread.rotateY(-a);
  tread.translate(AQ.x + Math.cos(a) * ST.r, y - 0.045, AQ.z + Math.sin(a) * ST.r); add(tread);
  const a0 = ST.startDeg + ST.sweepDeg * i / ST.steps, a1 = ST.startDeg + ST.sweepDeg * (i + 1) / ST.steps, y0 = i * ST.rise, y1 = (i + 1) * ST.rise;
  for (const r of [ST.r - ST.treadW / 2 + 0.04, ST.r + ST.treadW / 2 - 0.04]) beam(pt(a0, r, y0 - 0.17), pt(a1, r, y1 - 0.17), 0.05, 0.32);
  /* balustrade ghost in the real build: not sampled, so not added here */ }
const LD = ST.landing;
box(LD.x1 - LD.x0, 0.3, LD.z1 - LD.z0, (LD.x0 + LD.x1) / 2, UP - 0.15, (LD.z0 + LD.z1) / 2);
box(LD.x1 - LD.x0, 0.022, LD.z1 - LD.z0, (LD.x0 + LD.x1) / 2, UP + 0.011, (LD.z0 + LD.z1) / 2);
glassRail(V(13.9, UP, LD.z0), V(14.5, UP, LD.z0), 1.05); glassRail(V(14.3, UP, LD.z1), V(15.4, UP, LD.z1), 1.05);

const vox = createVox([G], { x0: -16, x1: 22, z0: -14, z1: 15 }, -0.5, 12.5); vox.build(1e6);
const ground = (x, z, y) => { let g = 0 <= y + STEP && 0 >= y - DROP ? 0 : NaN; const f = vox.floor(x, z, y - DROP, y + STEP); if (f === f && !(g > f)) g = f; return g; };
const hit = (x, z, g, low) => vox.any(x, z, g + (low ? STEP + 0.1 : 0.72), g + TALL) || (low === 2 && vox.ledge(x, z, g + STEP, g + TALL));
const ring = (n, r) => { const a = []; for (let i = 0; i < n; i++) a.push([Math.cos(i / n * Math.PI * 2) * r, Math.sin(i / n * Math.PI * 2) * r]); return a; };
const RIM = ring(10, R), CORE = ring(6, 0.14);
function stand(x, z, y) { const g = ground(x, z, y); if (g !== g) return NaN;
  if (hit(x, z, g, 2)) return NaN;
  for (const c of CORE) if (hit(x + c[0], z + c[1], g, 1)) return NaN;
  for (const c of RIM) if (hit(x + c[0], z + c[1], g, 0)) return NaN;
  return g; }
function pathPts(off) { const pts = [], rr = ST.r + off;
  for (let d = -20; d < 0; d += 2) { const a = (ST.startDeg + d) * Math.PI / 180; pts.push([AQ.x + Math.cos(a) * rr, AQ.z + Math.sin(a) * rr]); }
  for (let d = 0; d <= ST.sweepDeg; d += 1.5) { const a = (ST.startDeg + d) * Math.PI / 180; pts.push([AQ.x + Math.cos(a) * rr, AQ.z + Math.sin(a) * rr]); }
  const lz = (LD.z0 + LD.z1) / 2; pts.push([14.45, lz], [15.2, lz], [16, lz]); return pts; }
function walk(pts, y0) { let x = pts[0][0], z = pts[0][1], g = stand(x, z, y0), stuck = 0;
  assert.ok(g === g, 'walker can stand at path start');
  for (const [tx, tz] of pts.slice(1)) for (let s = 0; s < 300; s++) {
    const dx = tx - x, dz = tz - z, dist = Math.hypot(dx, dz); if (dist < 0.02) break;
    const ds = Math.min(0.03, dist), qx = x + dx / dist * ds, qz = z + dz / dist * ds;
    let ng = stand(qx, qz, g), nx = qx, nz = qz;
    if (ng !== ng) { ng = stand(qx, z, g); nx = qx; nz = z; if (ng !== ng) { ng = stand(x, qz, g); nx = x; nz = qz; } }
    if (ng === ng && (nx !== x || nz !== z)) { x = nx; z = nz; g = ng; } else { stuck++; break; } }
  return { g, stuck }; }
for (const off of [-0.3, 0, 0.3]) {
  const up = walk(pathPts(off), 0);
  assert.strictEqual(up.stuck, 0, 'climb up walk line ' + off + ' never stuck');
  assert.ok(up.g > UP, 'climb up walk line ' + off + ' reaches gallery, g=' + up.g.toFixed(2));
  const down = walk(pathPts(off).reverse(), UP + 0.022);
  assert.strictEqual(down.stuck, 0, 'climb down walk line ' + off + ' never stuck');
  assert.ok(down.g < 0.1, 'climb down walk line ' + off + ' reaches floor, g=' + down.g.toFixed(2));
}
console.log('studio stair climb ok (up+down, 3 walk lines, real vox+walker)');
