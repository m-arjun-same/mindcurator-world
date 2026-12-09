// Café props made in code: espresso machine, flat-top grill, stone pizza oven, cup, burger, pizza slice, plate.
// Everything is metres, y up, front = +z, group origin at the bottom centre. No lights are created here:
// the look relies on scene.environment. Steam, smoke, streams and glows carry userData.ghost = true.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------- small maths ---------- */
const PI = Math.PI, TAU = PI * 2;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function h2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vn(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y) { return vn(x, y) * 0.5 + vn(x * 2.03 + 7.1, y * 2.03 + 3.3) * 0.3 + vn(x * 4.1 + 1.7, y * 4.1 + 9.2) * 0.2; }
const col = (hex) => new THREE.Color(hex);
const mixc = (a, b, t, out) => out.copy(a).lerp(b, t);

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
const _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _mi = new THREE.Matrix4(), _c = new THREE.Color();

/* ---------- geometry helpers (stateless) ---------- */
// move / rotate / scale a geometry in place
function T(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _e.set(rx, ry, rz); _q.setFromEuler(_e); _m.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); g.applyMatrix4(_m); return g;
}
// non-indexed, position/normal/uv/color only, optional flat colour
function prep(g, color) {
  if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; }
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') g.deleteAttribute(k);
  g.clearGroups();
  const n = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (!g.attributes.normal) g.computeVertexNormals();
  if (color !== undefined || !g.attributes.color) {
    const c = color === undefined ? _c.set(0xffffff) : (color.isColor ? color : _c.set(color));
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  }
  return g;
}
// world-scale box-projected uvs (s = repeats per metre) for a non-indexed geometry
function boxUV(g, s) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i += 3) {
    const nx = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2)), ny = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2)), nz = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2));
    for (let k = i; k < i + 3; k++) {
      if (nx >= ny && nx >= nz) uv.setXY(k, p.getZ(k) * s, p.getY(k) * s);
      else if (ny >= nz) uv.setXY(k, p.getX(k) * s, p.getZ(k) * s);
      else uv.setXY(k, p.getX(k) * s, p.getY(k) * s);
    }
  }
  return g;
}
const rbox = (w, h, d, r, seg = 1) => new RoundedBoxGeometry(w, h, d, seg, r);
const cyl = (rt, rb, h, seg = 20, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
// profile = [[r, y], ...] listed from the bottom up along the OUTSIDE (three's lathe then faces outward)
const lathe = (pts, seg = 24) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);
function tube(pts, r, tubular, radial = 8, closed = false) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), closed, 'catmullrom', 0.5);
  return new THREE.TubeGeometry(c, tubular, r, radial, closed);
}
// polygon with softly rounded corners -> Shape
function roundPoly(pts, r) {
  const sh = new THREE.Shape(), n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n];
    const l1 = Math.hypot(a[0] - b[0], a[1] - b[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const r1 = Math.min(r, l1 * 0.45), r2 = Math.min(r, l2 * 0.45);
    const p1x = b[0] + (a[0] - b[0]) / l1 * r1, p1y = b[1] + (a[1] - b[1]) / l1 * r1;
    const p2x = b[0] + (c[0] - b[0]) / l2 * r2, p2y = b[1] + (c[1] - b[1]) / l2 * r2;
    if (i === 0) sh.moveTo(p1x, p1y); else sh.lineTo(p1x, p1y);
    sh.quadraticCurveTo(b[0], b[1], p2x, p2y);
  }
  sh.closePath(); return sh;
}
// side profile given as [z, y] points, extruded across x from x0 to x1
function sideExtrude(pts, r, x0, x1, bevel = 0.002) {
  const g = new THREE.ExtrudeGeometry(roundPoly(pts, r), { depth: (x1 - x0) - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 5 });
  // shape x -> world z, shape y -> world y, extrusion -> world -x
  return T(g, x1 - bevel, 0, 0, 0, -PI / 2, 0);
}
// indexed accumulator for hand-built surfaces
function acc() { return { p: [], c: [], u: [], i: [] }; }
function av(A, x, y, z, c, u, v) { A.p.push(x, y, z); A.c.push(c.r, c.g, c.b); A.u.push(u, v); return A.p.length / 3 - 1; }
function accGeo(A) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(A.p), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(A.c), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(A.u), 2));
  g.setIndex(A.i); g.computeVertexNormals(); return g;
}
const triCount = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

/* ---------- canvas painting ---------- */
function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function blob(ctx, x, y, r, rgb, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.6, `rgba(${rgb},${a * 0.75})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}
function disc(ctx, x, y, r, style) { ctx.fillStyle = style; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
// per-pixel painter, fn(x, y) -> [r, g, b] 0..255
function pixels(size, fn) {
  const [c, ctx] = canvas(size); const im = ctx.createImageData(size, size), d = im.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const o = (y * size + x) * 4, v = fn(x, y); d[o] = v[0]; d[o + 1] = v[1]; d[o + 2] = v[2]; d[o + 3] = 255; }
  ctx.putImageData(im, 0, 0); return c;
}
// tileable value noise on a size x size canvas
function tnoise(x, y, size, f) { const p = size / f | 0 || 1; const wrap = (i, j) => h2(((i % p) + p) % p, ((j % p) + p) % p + f * 17); const X = x / f, Y = y / f, xi = Math.floor(X), yi = Math.floor(Y), xf = X - xi, yf = Y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = wrap(xi, yi), b = wrap(xi + 1, yi), c = wrap(xi, yi + 1), d = wrap(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }

function paintBrushed() { // roughness (G) for brushed steel: fine horizontal streaks
  const [c, x] = canvas(256); const r = rng(11);
  x.fillStyle = 'rgb(150,150,150)'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const y = r() * 256, x0 = r() * 256, l = 40 + r() * 216, v = 95 + r() * 120 | 0; x.strokeStyle = `rgba(${v},${v},${v},${0.10 + r() * 0.22})`; x.lineWidth = 0.6 + r() * 0.9; x.beginPath(); x.moveTo(x0, y); x.lineTo(x0 + l, y); x.moveTo(x0 - 256, y); x.lineTo(x0 + l - 256, y); x.stroke(); }
  return c;
}
function paintPatty() { // a pressed beef patty seen from above: coarse mince mottling, darker crust in patches, fat flecks, and the bars of a grill
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); let sd = 7331; const R = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
  g.fillStyle = '#d8cfc6'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 2600; i++) { const x = R() * N, y = R() * N, r = 1 + R() * 3.2, d = R(); g.fillStyle = d < 0.55 ? 'rgba(70,46,34,' + (0.12 + R() * 0.3) + ')' : d < 0.9 ? 'rgba(255,244,230,' + (0.1 + R() * 0.22) + ')' : 'rgba(20,10,6,' + (0.3 + R() * 0.4) + ')'; g.beginPath(); g.ellipse(x, y, r, r * (0.5 + R() * 0.6), R() * 3.14, 0, 6.2832); g.fill(); }
  for (let i = 0; i < 26; i++) { const x = R() * N, y = R() * N, r = 10 + R() * 26, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(40,22,12,' + (0.25 + R() * 0.3) + ')'); gr.addColorStop(1, 'rgba(40,22,12,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.save(); g.translate(N / 2, N / 2); g.rotate(0.5); for (let k = -3; k <= 3; k++) { const y = k * 34 + 6; for (let x = -N; x < N; x += 5) { g.fillStyle = 'rgba(14,7,3,' + (0.4 + R() * 0.45) + ')'; g.fillRect(x, y - 4 + (R() - 0.5) * 1.6, 5.5, 7 + R() * 2.5); } } g.restore();
  return c;
}
function paintGrain() { // light, softly mottled grain with small dark pores: multiplies food / mineral colours and doubles as a bump map
  const c = pixels(256, (x, y) => { const v = 0.87 + 0.13 * (tnoise(x, y, 256, 64) * 0.4 + tnoise(x, y, 256, 16) * 0.35 + tnoise(x, y, 256, 4) * 0.25) + (h2(x, y) - 0.5) * 0.035; const g = clamp(v, 0, 1) * 255 | 0; return [g, g, g]; });
  const x = c.getContext('2d'), r = rng(3);
  for (let i = 0; i < 260; i++) { const X = r() * 256, Y = r() * 256, R = 0.9 + r() * r() * 3.2, a = 0.18 + r() * 0.3; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) if (X + ox > -8 && X + ox < 264 && Y + oy > -8 && Y + oy < 264) blob(x, X + ox, Y + oy, R, '70,60,50', a); }
  return c;
}
function paintWood() {
  const [c, x] = canvas(128, 256); const r = rng(5);
  x.fillStyle = '#4a2a17'; x.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 420; i++) { const X = r() * 128, w = 0.5 + r() * 2.2, d = r(); x.strokeStyle = d < 0.5 ? `rgba(28,13,6,${0.15 + r() * 0.3})` : `rgba(122,74,40,${0.12 + r() * 0.25})`; x.lineWidth = w; x.beginPath(); x.moveTo(X, 0); x.bezierCurveTo(X + (r() - 0.5) * 10, 85, X + (r() - 0.5) * 10, 170, X, 256); x.stroke(); }
  return c;
}
function paintPuff() {
  const [c, x] = canvas(64); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(0.7, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c;
}
function paintCrema() {
  const [c, x] = canvas(128); const r = rng(21);
  x.fillStyle = '#9a6328'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 260; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 62; blob(x, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 3 + r() * 11, r() < 0.5 ? '196,140,70' : '120,70,26', 0.10 + r() * 0.2); }
  x.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 8 + r() * 46, s = 0.5 + r() * 1.3; x.strokeStyle = `rgba(74,38,12,${0.12 + r() * 0.2})`; x.lineWidth = 1 + r() * 3; x.beginPath(); x.arc(64 + (r() - 0.5) * 10, 64 + (r() - 0.5) * 10, d, a, a + s); x.stroke(); }
  const g = x.createRadialGradient(64, 64, 44, 64, 64, 64); g.addColorStop(0, 'rgba(60,30,10,0)'); g.addColorStop(0.75, 'rgba(60,30,10,0.35)'); g.addColorStop(1, 'rgba(226,186,120,0.9)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 40; i++) { const a = r() * TAU, d = 20 + r() * 40; disc(x, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 0.5 + r() * 1.1, 'rgba(236,206,150,0.5)'); }
  return c;
}
function paintGriddle() { // seasoned steel: colour map; roughness in a second canvas
  const [c, x] = canvas(256), [c2, x2] = canvas(256); const r = rng(31);
  x.fillStyle = '#3b3835'; x.fillRect(0, 0, 256, 256); x2.fillStyle = 'rgb(0,120,0)'; x2.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) { const X = r() * 256, Y = r() * 256, R = 14 + r() * 50, d = r(); const a1 = 0.12 + r() * 0.2, a2 = 0.2 + r() * 0.3; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { if (X + ox < -R || X + ox > 256 + R || Y + oy < -R || Y + oy > 256 + R) continue; blob(x, X + ox, Y + oy, R, d < 0.5 ? '20,17,14' : (d < 0.8 ? '74,62,50' : '90,84,80'), a1); blob(x2, X + ox, Y + oy, R, d < 0.5 ? '0,70,0' : '0,190,0', a2); } }
  for (let i = 0; i < 40; i++) { const X = r() * 256, Y = r() * 256, R = 30 + r() * 90, a = r() * TAU; x.strokeStyle = `rgba(120,112,104,${0.03 + r() * 0.05})`; x.lineWidth = 0.6 + r() * 1.5; x.beginPath(); x.arc(X, Y, R, a, a + 0.4 + r()); x.stroke(); }
  for (let i = 0; i < 90; i++) disc(x, 4 + r() * 248, 4 + r() * 248, 0.4 + r() * 0.9, `rgba(10,8,6,${0.15 + r() * 0.3})`);
  return [c, c2];
}
function paintGrillWear() { // what years of service leave on a grill, on clear canvases: [the splash-back, the cooking plate]
  const [c, x] = canvas(512, 96), [c2, x2] = canvas(256), r = rng(4117);
  // splash-back: straw-to-brown heat tint rising from the plate, baked-on spatter, a few runs, wipe marks
  const g = x.createLinearGradient(0, 96, 0, 0); g.addColorStop(0, 'rgba(70,44,18,0.62)'); g.addColorStop(0.25, 'rgba(120,84,34,0.42)'); g.addColorStop(0.55, 'rgba(150,120,60,0.18)'); g.addColorStop(0.8, 'rgba(110,110,150,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 512, 96);
  for (let i = 0; i < 26; i++) blob(x, r() * 340, 96 - r() * 30, 18 + r() * 40, '46,28,12', 0.1 + r() * 0.16);
  for (let i = 0; i < 520; i++) { const X = Math.pow(r(), 1.5) * 512, Y = 96 - Math.pow(r(), 1.8) * 92, R = 0.5 + r() * r() * 3.2; disc(x, X, Y, R, `rgba(${40 + r() * 40 | 0},${24 + r() * 22 | 0},${8 + r() * 10 | 0},${0.25 + r() * 0.5})`); }
  for (let i = 0; i < 9; i++) { const X = r() * 360, Y = 20 + r() * 40, L = 14 + r() * 40; const d = x.createLinearGradient(0, Y, 0, Y + L); d.addColorStop(0, 'rgba(60,36,14,0.5)'); d.addColorStop(1, 'rgba(60,36,14,0)'); x.fillStyle = d; x.fillRect(X, Y, 1.2 + r() * 1.6, L); disc(x, X + 1, Y, 2 + r() * 1.5, 'rgba(52,30,12,0.55)'); }
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 7; i++) { x.strokeStyle = `rgba(0,0,0,${0.1 + r() * 0.2})`; x.lineWidth = 8 + r() * 14; x.beginPath(); const Y = 10 + r() * 60; x.moveTo(r() * 200, Y); x.quadraticCurveTo(256, Y + (r() - 0.5) * 40, 300 + r() * 212, Y + (r() - 0.5) * 20); x.stroke(); } x.globalCompositeOperation = 'source-over';
  // plate: carbon baked on round the rim and in the corners, the middle scraped bright in long strokes, old grease rings
  for (let i = 0; i < 240; i++) { const e = r() * 4 | 0, t = r() * 256, d = Math.pow(r(), 2) * 34, X = e === 0 ? d : e === 1 ? 256 - d : t, Y = e === 2 ? d : e === 3 ? 256 - d : t; blob(x2, X, Y, 6 + r() * 16, '8,6,5', 0.16 + r() * 0.3); }
  for (const [X, Y] of [[0, 0], [256, 0], [0, 256], [256, 256]]) blob(x2, X, Y, 60, '6,5,4', 0.7);
  for (let i = 0; i < 7; i++) { const X = 50 + r() * 156, Y = 50 + r() * 156, R = 12 + r() * 20; x2.strokeStyle = `rgba(20,14,8,${0.12 + r() * 0.16})`; x2.lineWidth = 1.5 + r() * 3; x2.beginPath(); x2.ellipse(X, Y, R, R * (0.75 + r() * 0.25), r() * 3, 0, TAU); x2.stroke(); blob(x2, X, Y, R * 0.9, '70,50,24', 0.07); }
  for (let i = 0; i < 160; i++) disc(x2, r() * 256, r() * 256, 0.5 + r() * 1.4, `rgba(12,9,6,${0.2 + r() * 0.4})`);
  return [c, c2];
}
function paintAtlas() { // 512: gauge face (0..256), three button faces along the right; emissive twin
  const [c, x] = canvas(512), [e, y] = canvas(512);
  x.fillStyle = '#0b0b0c'; x.fillRect(0, 0, 512, 512); y.fillStyle = '#000'; y.fillRect(0, 0, 512, 512);
  // gauge
  const cx = 128, cy = 128; disc(x, cx, cy, 128, '#f4f1e8');
  const gg = x.createRadialGradient(cx, cy, 60, cx, cy, 128); gg.addColorStop(0, 'rgba(0,0,0,0)'); gg.addColorStop(1, 'rgba(60,50,30,0.22)'); x.fillStyle = gg; x.fillRect(0, 0, 256, 256);
  const A0 = PI * 0.75, A1 = PI * 2.25;
  x.lineWidth = 9; x.strokeStyle = '#3f9a4a'; x.beginPath(); x.arc(cx, cy, 86, lerp(A0, A1, 0.5), lerp(A0, A1, 0.72)); x.stroke();
  x.strokeStyle = '#c8281e'; x.beginPath(); x.arc(cx, cy, 86, lerp(A0, A1, 0.82), A1); x.stroke();
  x.strokeStyle = '#141414'; x.fillStyle = '#141414'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let i = 0; i <= 32; i++) { const a = lerp(A0, A1, i / 32), big = i % 4 === 0, r0 = big ? 92 : 100, r1 = 112; x.lineWidth = big ? 4 : 1.8; x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); x.stroke(); if (big) { x.font = 'bold 19px Arial, Helvetica, sans-serif'; x.fillText(String(i / 4 * 2), cx + Math.cos(a) * 72, cy + Math.sin(a) * 72); } }
  x.font = 'bold 15px Arial, Helvetica, sans-serif'; x.fillText('bar', cx, cy + 46); x.font = '11px Arial, Helvetica, sans-serif'; x.fillText('PUMP', cx, cy - 38);
  // buttons: dark faces with a lit ring and a pictogram
  for (let i = 0; i < 3; i++) {
    const bx = 320, by = 64 + i * 128;
    for (const k of [x, y]) {
      if (k === x) disc(k, bx, by, 64, '#141518');
      k.strokeStyle = k === x ? '#dfe9ff' : '#9fc2ff'; k.lineWidth = 5; k.beginPath(); k.arc(bx, by, 47, 0, TAU); k.stroke();
      k.lineWidth = 4; k.lineJoin = 'round'; const n = i === 1 ? 2 : 1;
      if (i < 2) for (let j = 0; j < n; j++) { const ox = bx + (j - (n - 1) / 2) * 30; k.beginPath(); k.moveTo(ox - 11, by - 9); k.lineTo(ox + 11, by - 9); k.lineTo(ox + 7, by + 12); k.lineTo(ox - 7, by + 12); k.closePath(); k.stroke(); }
      else { k.beginPath(); k.arc(bx, by, 16, -PI * 0.35, PI * 1.35); k.stroke(); k.beginPath(); k.moveTo(bx, by - 24); k.lineTo(bx, by - 6); k.stroke(); }
    }
  }
  disc(x, 448, 64, 40, '#c8ffd8'); disc(y, 448, 64, 40, '#35ff70');   // power light
  return [c, e];
}
function paintFirebrick() {
  const [c, x] = canvas(256); const r = rng(41);
  x.fillStyle = '#857869'; x.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 16; row++) for (let k = -1; k < 8; k++) { const X = k * 32 + (row % 2) * 16, Y = row * 16, v = 172 + r() * 40 | 0; x.fillStyle = `rgb(${v},${v * 0.9 | 0},${v * 0.8 | 0})`; x.fillRect(X + 1, Y + 1, 30, 14); }
  for (let i = 0; i < 700; i++) blob(x, r() * 256, r() * 256, 3 + r() * 12, r() < 0.65 ? '50,40,32' : '235,215,190', 0.05 + r() * 0.1);
  return c;
}
function paintEmber() { // charred wood with glowing cracks
  const [c, x] = canvas(128); const r = rng(51);
  x.fillStyle = '#0c0605'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 26; i++) blob(x, r() * 128, r() * 128, 6 + r() * 14, r() < 0.5 ? '255,90,14' : '255,150,30', 0.3 + r() * 0.5);
  for (let i = 0; i < 120; i++) blob(x, r() * 128, r() * 128, 3 + r() * 8, '10,6,5', 0.5 + r() * 0.45);
  x.strokeStyle = 'rgba(255,196,96,0.85)'; x.lineWidth = 1;
  for (let i = 0; i < 22; i++) { let X = r() * 128, Y = r() * 128; x.beginPath(); x.moveTo(X, Y); for (let k = 0; k < 4; k++) { X += (r() - 0.5) * 20; Y += (r() - 0.5) * 20; x.lineTo(X, Y); } x.stroke(); }
  return c;
}

/* pizza slice texture. Canvas 512: slice top with the tip at (256, 0) and 2750 px per metre; underside in the top-left
   150 px square; cross-section strip in rows 448..512 (x = distance from the tip). aux: R = height, G = roughness. */
const PZ = 2750, PZL = 0.16, PZA = PI / 8;
function paintPizza(baked) {
  const [c, x] = canvas(512), [c2, x2] = canvas(512); const r = rng(77);
  const A = (rgb, a, X, Y, R) => blob(x2, X, Y, R, rgb, a);
  // sauce everywhere first
  x.fillStyle = baked ? '#a12a10' : '#c23a22'; x.fillRect(0, 0, 512, 448); x2.fillStyle = 'rgb(105,105,0)'; x2.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 520; i++) { const X = r() * 512, Y = r() * 448, R = 4 + r() * 16, d = r(); blob(x, X, Y, R, d < 0.4 ? '110,22,8' : (d < 0.8 ? '204,70,26' : '226,120,40'), 0.10 + r() * 0.2); A(d < 0.4 ? '90,120,0' : '120,80,0', 0.3, X, Y, R); }
  // random spot inside the wedge: rr = distance from tip (m), a = angle
  const spot = (r0, r1) => { const rr = Math.sqrt(lerp(r0 * r0, r1 * r1, r())), a = (r() * 2 - 1) * PZA * 1.08; return [256 + Math.sin(a) * rr * PZ, Math.cos(a) * rr * PZ]; };
  // mozzarella: melted pools with a golden fringe, pale centres, browned blisters
  const np = baked ? 30 : 34;
  for (let k = 0; k < np; k++) {
    const [X, Y] = spot(0.008, 0.120), n = baked ? 5 + (r() * 6 | 0) : 2 + (r() * 2 | 0), R0 = baked ? 13 + r() * 16 : 9 + r() * 9; const parts = [];
    for (let j = 0; j < n; j++) { const a = r() * TAU, d = r() * R0 * (baked ? 1.5 : 0.8); parts.push([X + Math.cos(a) * d, Y + Math.sin(a) * d, R0 * (0.6 + r() * 0.6)]); }
    if (baked) for (const p of parts) blob(x, p[0], p[1], p[2] * 1.5, '224,146,54', 0.6);
    for (const p of parts) { if (baked) blob(x, p[0], p[1], p[2] * 1.25, '240,214,160', 0.95); else disc(x, p[0], p[1], p[2], '#f4efe2'); disc(x2, p[0], p[1], p[2] * 1.05, baked ? 'rgb(150,60,0)' : 'rgb(190,110,0)'); }
    for (const p of parts) { blob(x, p[0] - p[2] * 0.2, p[1] - p[2] * 0.2, p[2] * 0.8, baked ? '250,238,204' : '255,255,250', baked ? 0.6 : 0.7); A(baked ? '185,50,0' : '225,100,0', 0.8, p[0], p[1], p[2] * 0.8); }
    if (baked) {
      for (let j = 0; j < n; j++) { const p = parts[r() * n | 0]; blob(x, p[0] + (r() - 0.5) * p[2], p[1] + (r() - 0.5) * p[2], p[2] * (0.4 + r() * 0.5), '230,180,92', 0.3 + r() * 0.25); }
      for (let j = 0; j < n * 3; j++) { const p = parts[r() * n | 0], a = r() * TAU, d = r() * p[2] * 0.9, R = 1.5 + r() * r() * 8, dk = r(); blob(x, p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d, R, dk < 0.55 ? '200,132,56' : (dk < 0.9 ? '146,82,30' : '80,40,16'), 0.5 + r() * 0.35); A('215,95,0', 0.7, p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d, R); }
    }
  }
  if (baked) for (let i = 0; i < 160; i++) { const [X, Y] = spot(0.01, 0.12); blob(x, X, Y, 3 + r() * 9, '238,150,40', 0.07 + r() * 0.1); }
  // crust ring
  x.lineWidth = 96; x.strokeStyle = baked ? '#c48a45' : '#e7d6ad'; x.beginPath(); x.arc(256, 0, 398, 0, PI); x.stroke();
  x2.lineWidth = 96; x2.strokeStyle = 'rgb(128,225,0)'; x2.beginPath(); x2.arc(256, 0, 398, 0, PI); x2.stroke();
  const ring = (rm, spread) => { const rr = rm + (r() - 0.5) * spread, a = (r() * 2 - 1) * PZA * 1.15; return [256 + Math.sin(a) * rr * PZ, Math.cos(a) * rr * PZ]; };
  for (let i = 0; i < 700; i++) { const [X, Y] = ring(0.145, 0.034), d = r(), R = 3 + r() * 12; blob(x, X, Y, R, baked ? (d < 0.45 ? '226,178,108' : (d < 0.85 ? '160,100,44' : '120,70,28')) : (d < 0.5 ? '244,232,200' : '214,196,150'), 0.14 + r() * 0.2); }
  if (baked) for (let i = 0; i < 46; i++) { const [X, Y] = ring(0.146, 0.018), R = 3 + r() * 9; blob(x, X, Y, R * 1.5, '110,60,22', 0.5); blob(x, X, Y, R, '30,16,8', 0.75 + r() * 0.2); A('215,235,0', 0.8, X, Y, R * 1.3); }
  for (let i = 0; i < 180; i++) { const [X, Y] = ring(0.146, 0.03); disc(x, X, Y, 0.6 + r() * 1.3, `rgba(250,244,226,${0.15 + r() * 0.25})`); }
  for (let i = 0; i < 90; i++) { const [X, Y] = ring(0.1275, 0.006), R = 5 + r() * 9; blob(x, X, Y, R, baked ? '170,50,18' : '200,60,34', 0.6); A('112,110,0', 0.6, X, Y, R); }
  // pepperoni: darker curled rim, fine fat speckle, a little pooled oil
  for (const p of [[-0.2, 0.062], [0.5, 0.096], [-0.62, 0.108]]) {
    const a = p[0] * PZA, X = 256 + Math.sin(a) * p[1] * PZ, Y = Math.cos(a) * p[1] * PZ, R = 40;
    blob(x, X + 2, Y + 3, R * 1.3, '60,18,6', 0.5);
    const g = x.createRadialGradient(X - 4, Y - 4, R * 0.2, X, Y, R); g.addColorStop(0, baked ? '#a23a22' : '#b24030'); g.addColorStop(0.75, baked ? '#8c2a18' : '#a03022'); g.addColorStop(1, baked ? '#5e170c' : '#8a2418');
    disc(x, X, Y, R, g); disc(x2, X, Y, R + 1, 'rgb(220,90,0)'); disc(x2, X, Y, R - 6, 'rgb(175,70,0)');
    for (let i = 0; i < 26; i++) { const b = r() * TAU, d = R - 1 - r() * 5; blob(x, X + Math.cos(b) * d, Y + Math.sin(b) * d, 3 + r() * 5, baked ? '44,10,4' : '110,30,18', baked ? 0.5 : 0.25); }
    for (let i = 0; i < 110; i++) { const b = r() * TAU, d = Math.sqrt(r()) * (R - 6), q = r(); disc(x, X + Math.cos(b) * d, Y + Math.sin(b) * d, 0.6 + r() * 1.5, q < 0.5 ? 'rgba(214,146,116,0.5)' : (q < 0.8 ? 'rgba(70,14,8,0.45)' : 'rgba(180,70,40,0.5)')); }
    blob(x, X + 5, Y + 6, R * 0.55, '236,140,60', 0.22); x.strokeStyle = 'rgba(255,206,170,0.22)'; x.lineWidth = 3; x.beginPath(); x.arc(X, Y, R - 7, PI * 1.05, PI * 1.6); x.stroke();
  }
  // basil: irregular wilted leaves
  for (const p of [[0.55, 0.05, 0.6], [-0.1, 0.112, -0.9]]) {
    const a = p[0] * PZA, X = 256 + Math.sin(a) * p[1] * PZ, Y = Math.cos(a) * p[1] * PZ, ca = Math.cos(p[2]), sa = Math.sin(p[2]), pts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10 - 0.5, w = (1 - 4 * t * t) * (15 + r() * 6) + 4, bend = Math.sin(t * 3) * 6 + (r() - 0.5) * 4; pts.push([X + ca * t * 70 - sa * bend, Y + sa * t * 70 + ca * bend, w]); }
    for (const q of pts) blob(x, q[0] + 2, q[1] + 3, q[2] * 1.5, '40,20,6', 0.35);
    for (const q of pts) { disc(x, q[0], q[1], q[2], baked ? '#2a451b' : '#3f8a2a'); disc(x2, q[0], q[1], q[2], 'rgb(172,115,0)'); }
    for (const q of pts) { blob(x, q[0] + (r() - 0.5) * q[2], q[1] + (r() - 0.5) * q[2], q[2] * 0.8, r() < 0.5 ? (baked ? '24,36,14' : '40,110,30') : (baked ? '66,96,40' : '110,180,70'), 0.4); }
    x.strokeStyle = baked ? 'rgba(110,136,70,0.45)' : 'rgba(170,214,120,0.6)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (const q of pts) x.lineTo(q[0], q[1]); x.stroke();
  }
  // underside
  x.fillStyle = baked ? '#c79a5c' : '#e6d6ae'; x.fillRect(0, 0, 150, 150); x2.fillStyle = 'rgb(128,235,0)'; x2.fillRect(0, 0, 150, 150);
  for (let i = 0; i < 240; i++) { const d = r(); blob(x, r() * 150, r() * 150, 3 + r() * 11, baked ? (d < 0.5 ? '232,206,160' : (d < 0.85 ? '150,98,48' : '52,30,14')) : '240,230,205', 0.12 + r() * 0.3); }
  x.fillStyle = baked ? '#c79a5c' : '#e6d6ae'; x.fillRect(150, 0, 6, 156); x.fillRect(0, 150, 156, 6);
  // cross-section strip
  const y0 = 448, xs = 0.132 / PZL * 512;
  x.fillStyle = baked ? '#ecdcb2' : '#eadcb8'; x.fillRect(0, y0, 512, 64); x2.fillStyle = 'rgb(128,230,0)'; x2.fillRect(0, y0, 512, 64);
  for (let i = 0; i < 520; i++) { const X = r() * 512, Y = y0 + 6 + r() * 50, w = 1.5 + r() * (X > xs ? 9 : 4); x.fillStyle = `rgba(${baked ? '170,134,80' : '206,190,150'},${0.25 + r() * 0.4})`; x.beginPath(); x.ellipse(X, Y, w, w * (0.35 + r() * 0.4), 0, 0, TAU); x.fill(); }
  x.fillStyle = baked ? '#b07a3c' : '#dccba0'; x.fillRect(0, 505, 512, 7);                                  // browned base
  x.fillStyle = baked ? '#b8823f' : '#dccba0'; x.fillRect(xs, y0, 512 - xs, 6);                              // browned top of the rim
  x.fillStyle = baked ? '#a12a10' : '#c23a22'; x.fillRect(0, y0 + 9, xs, 9);                                  // sauce
  x.fillStyle = baked ? '#f1dfae' : '#f4efe2'; x.fillRect(0, y0, xs, 10);                                     // cheese
  for (let i = 0; i < 60; i++) blob(x, r() * xs, y0 + 9 + r() * 4, 3 + r() * 4, baked ? '236,170,70' : '244,239,226', 0.5);
  return [c, c2];
}

/* ====================================================================================================== */
export function createFood(env) {
  const renderer = env && env.renderer;
  const geos = new Set(), mats = new Set(), texs = new Set();
  const G = (g) => { geos.add(g); return g; };
  const M = (m) => { mats.add(m); return m; };
  const maxAniso = renderer && renderer.capabilities ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  function tex(cv, srgb, repeat) {
    const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    t.anisotropy = maxAniso; texs.add(t); return t;
  }
  // merge parts ([geometry, colour?] or geometry) into one tracked geometry
  function merge(parts, uvScale) {
    const list = parts.map((p) => (Array.isArray(p) ? prep(p[0], p[1]) : prep(p)));
    const g = mergeGeometries(list, false); for (const p of list) p.dispose();
    if (uvScale) boxUV(g, uvScale);
    return G(g);
  }
  function mesh(g, m, ghost) { const o = new THREE.Mesh(g, m); o.castShadow = false; o.receiveShadow = false; if (ghost) o.userData.ghost = true; return o; }
  function stats(group) { let t = 0; const ms = new Set(); group.traverse((o) => { if (o.isMesh) { t += triCount(o.geometry); ms.add(o.material); } }); return { triangles: Math.round(t), materials: ms.size }; }

  /* ---------- shared textures (made on first use) ---------- */
  const lazy = (fn) => { let v; return () => v || (v = fn()); };
  const tBrushed = lazy(() => tex(paintBrushed(), false, true));
  const tGrain = lazy(() => tex(paintGrain(), false, true));
  const tPatty = lazy(() => tex(paintPatty(), true, true));
  const tWood = lazy(() => tex(paintWood(), true, true));
  const tPuff = lazy(() => tex(paintPuff(), true, false));
  const tCrema = lazy(() => tex(paintCrema(), true, false));
  const tAtlas = lazy(() => { const [a, b] = paintAtlas(); return [tex(a, true, false), tex(b, true, false)]; });
  const tPizza = lazy(() => { const [a, b] = paintPizza(true); return [tex(a, true, false), tex(b, false, false)]; });
  const tPizzaRaw = lazy(() => tex(paintPizza(false)[0], true, false));

  /* ---------- shared materials. Colours come from vertex colours so parts can merge. ---------- */
  const mSteel = lazy(() => M(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.62, roughnessMap: tBrushed() })));
  const mChrome = lazy(() => M(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.07 })));
  const mPlastic = lazy(() => M(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.34 })));
  const mWood = lazy(() => M(new THREE.MeshPhysicalMaterial({ vertexColors: true, map: tWood(), roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.25 })));
  const mLamp = lazy(() => M(new THREE.MeshBasicMaterial({ vertexColors: true })));
  const mGlaze = lazy(() => M(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06 })));
  const mMineral = lazy(() => M(new THREE.MeshStandardMaterial({ vertexColors: true, map: tGrain(), bumpMap: tGrain(), bumpScale: 1.6, roughness: 0.92 })));
  const mAtlas = lazy(() => { const [a, b] = tAtlas(); return M(new THREE.MeshPhysicalMaterial({ vertexColors: true, map: a, emissiveMap: b, emissive: 0xffffff, emissiveIntensity: 1.6, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 })); });
  const mWisp = lazy(() => M(new THREE.MeshBasicMaterial({ map: tPuff(), vertexColors: true, transparent: true, depthWrite: false })));
  const mFlame = lazy(() => M(new THREE.MeshBasicMaterial({ map: tPuff(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  const mFoodGloss = lazy(() => M(new THREE.MeshPhysicalMaterial({ vertexColors: true, map: tGrain(), bumpMap: tGrain(), bumpScale: 0.5, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, side: THREE.DoubleSide })));
  const mFoodMatte = lazy(() => M(new THREE.MeshStandardMaterial({ vertexColors: true, map: tGrain(), bumpMap: tGrain(), bumpScale: 2.2, roughness: 0.86 })));
  const mPizza = lazy(() => { const [a, b] = tPizza(); return M(new THREE.MeshStandardMaterial({ map: a, bumpMap: b, bumpScale: 2.4, roughnessMap: b, roughness: 1 })); });

  const STEEL = col(0xc9ccd0), CHROME = col(0xf0f0f0), BLACK = col(0x0b0b0c), RUBBER = col(0x141414);

  /* ---------- wisps: a pool of soft camera-facing quads in one mesh (steam, smoke, flames) ---------- */
  function makeWisps(n, additive) {
    const pos = new Float32Array(n * 12), rgba = new Float32Array(n * 16), uv = new Float32Array(n * 8), idx = new Uint16Array(n * 6);
    for (let i = 0; i < n; i++) { uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); }
    const g = G(new THREE.BufferGeometry());
    const pa = new THREE.BufferAttribute(pos, 3), ca = new THREE.BufferAttribute(rgba, 4); pa.setUsage(THREE.DynamicDrawUsage); ca.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', pa); g.setAttribute('color', ca); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    // per particle: x y z vx vy vz age life s0 s1 alpha r g b
    const S = 14, st = new Float32Array(n * S); for (let i = 0; i < n; i++) st[i * S + 7] = 0;
    const o = mesh(g, additive ? mFlame() : mWisp(), true); o.frustumCulled = false; o.visible = false; o.renderOrder = 6;
    let live = 0, cur = 0;
    const R = new THREE.Vector3(1, 0, 0), U = new THREE.Vector3(0, 1, 0);
    function write() {
      for (let i = 0; i < n; i++) {
        const b = i * S, age = st[b + 6], life = st[b + 7], p = i * 12, c = i * 16;
        if (life <= 0 || age >= life) { for (let k = 0; k < 12; k++) pos[p + k] = 0; rgba[c + 3] = rgba[c + 7] = rgba[c + 11] = rgba[c + 15] = 0; continue; }
        const t = age / life, s = lerp(st[b + 8], st[b + 9], t) * 0.5, a = st[b + 10] * Math.sin(PI * Math.min(1, t * 1.02)) * (1 - t * 0.35);
        const x = st[b], y = st[b + 1], z = st[b + 2];
        pos[p] = x - (R.x + U.x) * s; pos[p + 1] = y - (R.y + U.y) * s; pos[p + 2] = z - (R.z + U.z) * s;
        pos[p + 3] = x + (R.x - U.x) * s; pos[p + 4] = y + (R.y - U.y) * s; pos[p + 5] = z + (R.z - U.z) * s;
        pos[p + 6] = x + (R.x + U.x) * s; pos[p + 7] = y + (R.y + U.y) * s; pos[p + 8] = z + (R.z + U.z) * s;
        pos[p + 9] = x - (R.x - U.x) * s; pos[p + 10] = y - (R.y - U.y) * s; pos[p + 11] = z - (R.z - U.z) * s;
        for (let k = 0; k < 4; k++) { rgba[c + k * 4] = st[b + 11]; rgba[c + k * 4 + 1] = st[b + 12]; rgba[c + k * 4 + 2] = st[b + 13]; rgba[c + k * 4 + 3] = a; }
      }
      pa.needsUpdate = true; ca.needsUpdate = true;
    }
    // remember which way the camera faces; quads are rebuilt on the next tick
    o.onBeforeRender = (r, s, cam) => { _mi.copy(o.matrixWorld).invert(); R.setFromMatrixColumn(cam.matrixWorld, 0).transformDirection(_mi); U.setFromMatrixColumn(cam.matrixWorld, 1).transformDirection(_mi); };
    return {
      mesh: o,
      get live() { return live; },
      spawn(x, y, z, vx, vy, vz, life, s0, s1, alpha, r = 1, gC = 1, b = 1) {
        const k = cur * S; cur = (cur + 1) % n;
        st[k] = x; st[k + 1] = y; st[k + 2] = z; st[k + 3] = vx; st[k + 4] = vy; st[k + 5] = vz; st[k + 6] = 0; st[k + 7] = life; st[k + 8] = s0; st[k + 9] = s1; st[k + 10] = alpha; st[k + 11] = r; st[k + 12] = gC; st[k + 13] = b;
        o.visible = true; if (live === 0) live = 1;
      },
      tick(dt) {
        if (!live) return;
        let c = 0;
        for (let i = 0; i < n; i++) {
          const b = i * S; if (st[b + 7] <= 0) continue;
          st[b + 6] += dt; if (st[b + 6] >= st[b + 7]) { st[b + 7] = 0; continue; }
          c++; const t = st[b + 6];
          st[b] += (st[b + 3] + Math.sin(t * 3.1 + i * 1.7) * 0.012) * dt; st[b + 1] += st[b + 4] * dt; st[b + 2] += (st[b + 5] + Math.cos(t * 2.7 + i * 2.3) * 0.012) * dt;
        }
        live = c; write(); if (!c) o.visible = false;
      },
    };
  }

  /* ====================================== plate ====================================== */
  function plate(d = 0.22) {
    const R = d / 2, top = 0.0062;
    const g = G(prep(lathe([[0, 0.003], [0.52 * R, 0.003], [0.545 * R, 0.0004], [0.60 * R, 0.0004], [0.625 * R, 0.0022], [0.80 * R, 0.0085], [0.965 * R, 0.0152], [0.992 * R, 0.0168], [R, 0.0182], [0.994 * R, 0.0196], [0.972 * R, 0.0192], [0.80 * R, 0.0128], [0.68 * R, 0.0078], [0.62 * R, 0.0064], [0, top]], 48), col(0xd9d5cc)));
    const group = new THREE.Group(); group.add(mesh(g, mGlaze()));
    return { group, top, stats: () => stats(group) };
  }

  /* ====================================== cup ====================================== */
  const CUP_IN = [[0, 0.0058], [0.016, 0.0062], [0.026, 0.0092], [0.031, 0.018], [0.0347, 0.032], [0.0378, 0.05], [0.0396, 0.066]];   // inner wall, bottom up
  const cupInnerR = (y) => { for (let i = 1; i < CUP_IN.length; i++) if (y <= CUP_IN[i][1]) { const a = CUP_IN[i - 1], b = CUP_IN[i]; return lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1])); } return CUP_IN[CUP_IN.length - 1][0]; };
  let cupGeo = null, coffeeGeo = null, mCoffee = null;
  function cup(kind = 'coffee') {
    if (!cupGeo) {
      const outer = [[0, 0.0022], [0.0225, 0.0022], [0.0242, 0.0002], [0.0272, 0.0002], [0.0288, 0.0014], [0.0298, 0.004], [0.0336, 0.016], [0.0376, 0.032], [0.0405, 0.05], [0.0420, 0.064], [0.0426, 0.0686], [0.0421, 0.0699], [0.0409, 0.0697]];
      const pts = outer.concat(CUP_IN.slice().reverse());
      const handle = tube([[0.0432, 0.0545, 0], [0.051, 0.0575, 0], [0.0615, 0.050, 0], [0.0625, 0.037, 0], [0.054, 0.0245, 0], [0.044, 0.0185, 0], [0.0372, 0.0175, 0]], 0.0044, 22, 8);
      T(handle, 0, 0, 0, 0, 0, 0, 1, 1, 1.25);
      cupGeo = merge([[lathe(pts, 40), col(0xdcd8cf)], [handle, col(0xdcd8cf)]]);
      coffeeGeo = G(T(new THREE.CircleGeometry(1, 32), 0, 0, 0, -PI / 2));
      mCoffee = M(new THREE.MeshPhysicalMaterial({ map: tCrema(), roughness: 0.16, clearcoat: 0.5, clearcoatRoughness: 0.1 }));
    }
    const group = new THREE.Group(); group.add(mesh(cupGeo, mGlaze()));
    const liquid = mesh(coffeeGeo, mCoffee); liquid.visible = false; liquid.rotation.y = h2(geos.size, mats.size) * TAU; group.add(liquid);
    let level = 0, surfaceY = 0.0062;
    function setLevel(k) {
      level = clamp(k, 0, 1); liquid.visible = level > 0.001; if (!liquid.visible) { surfaceY = 0.0062; return; }
      surfaceY = lerp(0.0085, 0.0595, Math.pow(level, 0.8)); const r = cupInnerR(surfaceY) + 0.0002;
      liquid.position.y = surfaceY; liquid.scale.set(r, 1, r);
    }
    return { group, kind, height: 0.07, setLevel, get level() { return level; }, get surfaceY() { return surfaceY; }, stats: () => stats(group) };
  }

  /* ====================================== burger ====================================== */
  // The burger is rebuilt per bite step from layers. Each layer is a solid over the part of its outline that is still
  // there, so the bitten face shows every layer in cross-section. Rays from a point inside the remaining piece find the edge.
  const BUR = { N: 56, Rb: 0.058, rb: 0.03, steps: 7 };
  function burgerRays(step) {
    const { N, Rb, rb } = BUR; let pz = 0, zp = Infinity; const circles = [];
    if (step > 0) {
      const zf = Rb - step * (2 * Rb / BUR.steps), zc = zf + rb * 0.8; zp = zc - rb * 0.74;
      const off = (step % 2) * 0.65 * rb + (h2(step, 3.1) - 0.5) * 0.01;
      for (let j = -2; j <= 2; j++) circles.push([j * 1.3 * rb + off - 0.325 * rb, zc + (h2(step, j + 9.7) - 0.5) * 0.006, rb * (0.88 + 0.2 * h2(j, step + 2.2))]);
      pz = (-Rb + (zc - rb)) / 2;
    }
    const cutDist = (dx, dz) => {
      let t = Infinity; if (step === 0) return t;
      if (dz > 1e-6) t = (zp - pz) / dz;
      for (const c of circles) { const ox = -c[0], oz = pz - c[1], b = ox * dx + oz * dz, d = b * b - (ox * ox + oz * oz - c[2] * c[2]); if (d > 0) { const tt = -b - Math.sqrt(d); if (tt > 0 && tt < t) t = tt; } }
      return t;
    };
    const ang = [];
    if (step === 0) for (let i = 0; i < N; i++) ang.push(i * TAU / N);
    else {
      let a0 = 0, a1 = 0; const Rr = 0.066;
      for (let i = -360; i <= 360; i++) { const a = i * PI / 360, dx = Math.sin(a), dz = Math.cos(a), pd = pz * dz, tO = -pd + Math.sqrt(pd * pd - pz * pz + Rr * Rr); if (cutDist(dx, dz) < tO) { if (a < a0) a0 = a; if (a > a1) a1 = a; } }
      a0 -= 0.01; a1 += 0.01; const nC = N >> 1, nO = N - nC;
      for (let i = 0; i < nC; i++) ang.push(a0 + (a1 - a0) * i / (nC - 1));
      for (let i = 1; i <= nO; i++) ang.push(a1 + (TAU - (a1 - a0)) * i / (nO + 1));
    }
    const dirs = new Float32Array(N * 2), tcut = new Float32Array(N);
    for (let i = 0; i < N; i++) { dirs[i * 2] = Math.sin(ang[i]); dirs[i * 2 + 1] = Math.cos(ang[i]); tcut[i] = cutDist(dirs[i * 2], dirs[i * 2 + 1]); }
    return { pz, dirs, tcut, cutDist };
  }
  function outlineDist(Rfn, pz, dx, dz) {
    let R = Rfn(Math.atan2(dx, dz)), t = 0; const pd = pz * dz;
    for (let k = 0; k < 3; k++) { t = -pd + Math.sqrt(Math.max(0, pd * pd - pz * pz + R * R)); R = Rfn(Math.atan2(dx * t, pz + dz * t)); }
    return t;
  }
  // L: { R(phi), top(x,z,dn,phi), bot(x,z,dn,phi), rt:[..1], rb:[..1]|null, cTop(out,x,z,dn,y), cBot, cSide, cCut, uv, wall }
  // S = accumulator for the skin (top, outer side, and bottom when L.botSkin), Cc = accumulator for cut faces (and other bottoms)
  function starLayer(Ry, L, S, Cc, TopA) {
    const { pz, dirs, tcut } = Ry, N = tcut.length, te = new Float32Array(N), cut = new Uint8Array(N), tmp = new THREE.Color();
    for (let i = 0; i < N; i++) { const tO = outlineDist(L.R, pz, dirs[i * 2], dirs[i * 2 + 1]); if (tcut[i] < tO) { te[i] = tcut[i]; cut[i] = 1; } else te[i] = tO; }
    const vert = (A, i, t, yFn, cFn) => {
      const x = dirs[i * 2] * te[i] * t, z = pz + dirs[i * 2 + 1] * te[i] * t, phi = Math.atan2(x, z), dn = Math.min(1, Math.hypot(x, z) / L.R(phi)), y = yFn(x, z, dn, phi);
      cFn(tmp, x, z, dn, y); return av(A, x, y, z, tmp, (x + y * 0.7) * L.uv + 0.37, (z + y * 0.7) * L.uv + 0.11);
    };
    const surface = (A, rings, yFn, cFn, up) => {
      const c0 = vert(A, 0, 0, yFn, cFn); let prev = null;
      for (let j = 0; j < rings.length; j++) {
        const cur = []; for (let i = 0; i < N; i++) cur.push(vert(A, i, rings[j], yFn, cFn));
        for (let i = 0; i < N; i++) {
          const k = (i + 1) % N;
          if (j === 0) { if (up) A.i.push(c0, cur[i], cur[k]); else A.i.push(c0, cur[k], cur[i]); }
          else if (up) A.i.push(prev[i], cur[i], cur[k], prev[i], cur[k], prev[k]); else A.i.push(prev[i], cur[k], cur[i], prev[i], prev[k], cur[k]);
        }
        prev = cur;
      }
      return prev;
    };
    const ring = (A, yFn, cFn) => { const o = []; for (let i = 0; i < N; i++) o.push(vert(A, i, 1, yFn, cFn)); return o; };
    const topEdge = surface(TopA || S, L.rt, L.top, L.cTop, true);
    let botEdgeS = null;
    if (L.rb) { const e = surface(L.botSkin ? S : Cc, L.rb, L.bot, L.cBot, false); if (L.botSkin) botEdgeS = e; }
    if (L.wall === false) return;
    const topS = (L.crispTop || (TopA && TopA !== S)) ? ring(S, L.top, L.cSide) : topEdge;
    if (!botEdgeS) botEdgeS = ring(S, L.bot, L.cSide);
    const colCache = new Map();
    for (let i = 0; i < N; i++) {
      const k = (i + 1) % N;
      if (!cut[i] && !cut[k]) { S.i.push(topS[i], botEdgeS[i], botEdgeS[k], topS[i], botEdgeS[k], topS[k]); continue; }
      const rows = L.cut, q = [];
      for (const j of [i, k]) {
        if (cut[j] && colCache.has(j)) { q.push(colCache.get(j)); continue; }
        const x = dirs[j * 2] * te[j], z = pz + dirs[j * 2 + 1] * te[j], phi = Math.atan2(x, z), dn = Math.min(1, Math.hypot(x, z) / L.R(phi));
        const yt = L.top(x, z, dn, phi), yb = L.bot(x, z, dn, phi), u = (j === i ? i : i + 1) * 0.0042 * L.uv * 1.3, o = [];
        for (const rw of rows) { const y = lerp(yt, yb, rw[0]); tmp.copy(rw[1]).multiplyScalar(0.93 + 0.14 * fbm(x * 220 + y * 260, z * 220 + 3)); o.push(av(Cc, x, y, z, tmp, u, y * L.uv * 1.3)); }
        q.push(o); if (cut[j]) colCache.set(j, o);
      }
      for (let w = 0; w < rows.length - 1; w++) Cc.i.push(q[0][w], q[0][w + 1], q[1][w + 1], q[0][w], q[1][w + 1], q[1][w]);
    }
  }
  const seedTpl = (() => { const g = new THREE.SphereGeometry(1, 5, 3); const o = { p: Array.from(g.attributes.position.array), i: Array.from(g.index.array) }; g.dispose(); return o; })();
  const BC = { crustTop: col(0xa85b1d), crustLow: col(0xdba559), crustDark: col(0x7c3f12), crumb: col(0xf1dba4), crumbEdge: col(0xe3bd78), bunBase: col(0xb97a35), patty: col(0x4a2815), pattyDark: col(0x23120a), pattyIn: col(0x8a5a48), pattySear: col(0x2c170c), cheese: col(0xf5a41c), cheeseIn: col(0xf8b83a), tomSkin: col(0xb31d0e), tomFlesh: col(0xd9503a), letIn: col(0xa3bf5c), letOut: col(0x2f6b1d), seed: col(0xf5e7bd) };
  const BL = (() => {
    const yb = 0.019, yp = 0.033, yc = 0.0355, yt = 0.0395, yl = 0.041, yu = 0.0425, H = 0.0335;
    const set = (c) => (o) => o.copy(c);
    return [
      { name: 'bunBottom', skin: 'm', cutA: 'm', R: (p) => 0.056 * (1 + 0.02 * Math.sin(2 * p + 0.5) + 0.012 * Math.sin(5 * p)), uv: 16,
        top: () => yb, bot: (x, z, dn) => 0.013 * (1 - Math.pow(1 - Math.pow(dn, 3.2), 0.45)), rt: [0.6, 0.82, 0.93, 1], rb: [0.72, 0.9, 1], botSkin: true, crispTop: true, topInCut: true,
        /* the cut face is pale crumb only in the middle; out by the rim it is toasted and lies in the patty's shadow, so no pale ring shows in the gap */
        cTop: (o, x, z, dn) => mixc(BC.crumb, BC.bunBase, sstep(0.55, 0.9, dn), o).multiplyScalar(1 - 0.5 * sstep(0.7, 1, dn)), cBot: (o, x, z, dn) => mixc(BC.bunBase, BC.crustLow, sstep(0.7, 1, dn), o), cSide: set(BC.crustLow), cut: [[0, BC.crumb], [0.82, BC.crumb], [1, BC.bunBase]] },
      { name: 'patty', skin: 'm', cutA: 'm', R: (p) => 0.0575 * (1 + 0.03 * Math.sin(3 * p + 1) + 0.02 * Math.sin(7 * p + 2)), uv: 30,
        top: (x, z, dn) => yp - 0.0045 * Math.pow(dn, 5) + 0.0016 * (fbm(x * 110, z * 110) - 0.5), bot: (x, z, dn) => yb + 0.0018 * Math.pow(dn, 5), rt: [0.6, 0.88, 1], rb: [1], botSkin: true,
        cTop: (o, x, z) => mixc(BC.patty, BC.pattyDark, fbm(x * 140 + 5, z * 140), o), cBot: set(BC.patty), cSide: set(BC.patty), cut: [[0, BC.pattySear], [0.2, BC.pattyIn], [0.8, BC.pattyIn], [1, BC.pattySear]] },
      { name: 'cheese', skin: 'g', cutA: 'g', R: (p) => { const a = p + 0.35, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return 0.05 / Math.pow(Math.pow(c, 6) + Math.pow(s, 6), 1 / 6); }, uv: 8,
        top: (x, z) => { const d = Math.hypot(x, z), e = Math.max(0, d - 0.054); return yc - 0.0125 * (1 - Math.exp(-e / 0.005)); }, bot: (x, z) => { const d = Math.hypot(x, z), e = Math.max(0, d - 0.054); return yc - 0.0024 - 0.0125 * (1 - Math.exp(-e / 0.005)); },
        rt: [0.7, 0.86, 0.94, 1], rb: null, cTop: set(BC.cheese), cSide: set(BC.cheese), cut: [[0, BC.cheeseIn], [1, BC.cheeseIn]] },
      { name: 'tomato', skin: 'g', cutA: 'g', R: (p) => 0.047 * (1 + 0.02 * Math.sin(4 * p)), uv: 12,
        top: () => yt, bot: () => yc, rt: [1], rb: null, cTop: set(BC.tomFlesh), cSide: set(BC.tomSkin), cut: [[0, BC.tomFlesh], [1, BC.tomFlesh]], crispTop: true },
      { name: 'lettuce', skin: 'g', cutA: 'g', R: (p) => 0.062 + 0.005 * Math.sin(5 * p + 1) + 0.003 * Math.sin(9 * p + 2) + 0.0015 * Math.sin(17 * p), uv: 14, wall: false,
        top: (x, z, dn, p) => yl + 0.0052 * Math.pow(dn, 2.5) * Math.sin(7 * p + 2 * Math.sin(2 * p)) - 0.007 * sstep(0.84, 1, dn) + 0.0022 * Math.sin(15 * p + 1.3) * dn * dn,
        rt: [0.55, 0.75, 0.86, 0.94, 1], rb: null, cTop: (o, x, z, dn) => mixc(BC.letIn, BC.letOut, sstep(0.6, 1, dn) * (0.7 + 0.3 * fbm(x * 60, z * 60)), o) },
      { name: 'bunTop', skin: 'm', cutA: 'm', R: (p) => 0.0565 * (1 + 0.015 * Math.sin(2 * p + 1) + 0.01 * Math.sin(3 * p)), uv: 16,
        top: (x, z, dn) => yu + H * Math.pow(Math.max(0, 1 - Math.pow(dn, 2.6)), 0.5) * (1 + 0.035 * (fbm(x * 30 + 2, z * 30) - 0.5)), bot: () => yu, rt: [0.4, 0.66, 0.84, 0.95, 1], rb: [1], botSkin: false,
        cTop: (o, x, z, dn, y) => { const t = sstep(0.0, 1, (y - yu) / H); mixc(BC.crustLow, BC.crustTop, t, o); return o.lerp(BC.crustDark, 0.55 * t * fbm(x * 60, z * 60 + 4)); }, cBot: set(BC.crumb), cSide: set(BC.crustLow), cut: [[0, BC.crustTop], [0.07, BC.crumbEdge], [0.2, BC.crumb], [1, BC.crumb]] },
    ];
  })();
  function burgerGeometry(step) {
    const Ry = burgerRays(step), A = { g: acc(), m: acc() };
    for (const L of BL) {
      starLayer(Ry, L, A[L.skin], A[L.cutA], L.topInCut ? A.m : null);   // the bottom bun's flat top is crumb (matte)
    }
    // sesame seeds on the dome
    const top = BL[5], r = rng(9), tmp = new THREE.Vector3(), n = new THREE.Vector3(), tx = new THREE.Vector3(), bz = new THREE.Vector3();
    for (let s = 0; s < 34; s++) {
      const d = Math.sqrt(r()) * 0.043, a = r() * TAU, x = Math.sin(a) * d, z = Math.cos(a) * d, rot = r() * PI;
      if (step > 0) { const dx = x, dz = z - Ry.pz, l = Math.hypot(dx, dz) || 1e-6; if (l > Ry.cutDist(dx / l, dz / l) - 0.004) continue; }
      const f = (X, Z) => { const p = Math.atan2(X, Z); return top.top(X, Z, Math.min(1, Math.hypot(X, Z) / top.R(p)), p); };
      const y = f(x, z), e = 0.002; n.set(-(f(x + e, z) - f(x - e, z)) / (2 * e), 1, -(f(x, z + e) - f(x, z - e)) / (2 * e)).normalize();
      tx.set(Math.cos(rot), 0, Math.sin(rot)); tx.addScaledVector(n, -tx.dot(n)).normalize(); bz.crossVectors(tx, n);
      const base = A.g.p.length / 3;
      for (let k = 0; k < seedTpl.p.length; k += 3) { tmp.set(x, y, z).addScaledVector(tx, seedTpl.p[k] * 0.0011).addScaledVector(n, seedTpl.p[k + 1] * 0.00075 + 0.0003).addScaledVector(bz, seedTpl.p[k + 2] * 0.0021 * (seedTpl.p[k + 2] > 0 ? 1.25 : 0.85)); av(A.g, tmp.x, tmp.y, tmp.z, BC.seed, 0.5, 0.5); }
      for (const i of seedTpl.i) A.g.i.push(base + i);
    }
    return [accGeo(A.g), accGeo(A.m)];
  }
  function burger() {
    const group = new THREE.Group(); const a = mesh(G(new THREE.BufferGeometry()), mFoodGloss()), b = mesh(G(new THREE.BufferGeometry()), mFoodMatte()); group.add(a, b);
    let step = -1;
    function setEaten(k) {
      const s = Math.min(BUR.steps, Math.floor(clamp(k, 0, 1) * BUR.steps + 1e-4)); if (s === step) return; step = s;
      if (s >= BUR.steps) { a.visible = b.visible = false; return; }
      const [g1, g2] = burgerGeometry(s); geos.delete(a.geometry); geos.delete(b.geometry); a.geometry.dispose(); b.geometry.dispose();
      a.geometry = G(g1); b.geometry = G(g2); a.visible = b.visible = true;
    }
    setEaten(0);
    return { group, setEaten, steps: BUR.steps, height: 0.076, stats: () => stats(group) };
  }

  /* ====================================== pizza ====================================== */
  // height of the top surface at distance r from the tip
  function pizzaH(r, x, z) {
    const bl = 0.0045 * (fbm(x * 55 + 3, z * 55 + 9) - 0.4), lump = 0.0016 * (fbm(x * 80 + 1, z * 80) - 0.5);
    if (r <= 0.146) { const t = sstep(0.124, 0.146, r); return 0.0065 + lump * (1 - t) + (0.017 + bl * 1.3) * t; }
    const q = (r - 0.146) / 0.014; return (0.0235 + bl * 1.3) * Math.pow(Math.max(0, 1 - q * q), 0.5);
  }
  const PZ_STEPS = 6;
  function sliceGeometry(step) {
    const nu = 22, nA = 18, nB = 14, rc = 0.126, L = PZL, nr = nA + nB;
    const p = [], u = [], ix = [];
    const V = (x, y, z, uu, vv) => { p.push(x, y, z); u.push(uu, vv); return p.length / 3 - 1; };
    const circles = []; let base = 0;
    if (step > 0) {
      const rb = 0.02, rf = step * L / PZ_STEPS, rcen = rf - rb * 0.7, w = 2 * rf * Math.tan(PZA), n = Math.max(1, Math.round(w / (1.5 * rb)));
      for (let j = 0; j < n; j++) circles.push([(j - (n - 1) / 2) * 1.5 * rb + (h2(step, j) - 0.5) * 0.006, rcen + (h2(j, step + 5) - 0.5) * 0.006, rb * (0.9 + 0.25 * h2(step + 1, j + 3))]);
      base = Math.max(0, rcen + 0.5 * rb);
    }
    const r0 = (a) => {
      if (step === 0) return 0; const dx = Math.sin(a), dz = Math.cos(a); let r = base / dz;
      for (const c of circles) { const b = dx * c[0] + dz * c[1], d = b * b - (c[0] * c[0] + c[1] * c[1]) + c[2] * c[2]; if (d > 0) r = Math.max(r, b + Math.sqrt(d)); }
      return Math.min(r, L - 0.006);
    };
    const top = [], rad = [];
    for (let i = 0; i <= nu; i++) {
      const a = (i / nu - 0.5) * 2 * PZA, s = Math.sin(a), c = Math.cos(a), ra = r0(a), rm = Math.max(rc, ra); top.push([]); rad.push([]);
      for (let j = 0; j <= nr; j++) {
        const r = j <= nA ? lerp(ra, rm, j / nA) : lerp(rm, L, (j - nA) / nB), x = r * s, z = -0.08 + r * c;
        top[i].push(V(x, pizzaH(r, x, z), z, (256 + x * PZ) / 512, 1 - ((z + 0.08) * PZ) / 512)); rad[i].push(r);
      }
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nr; j++) { const a = top[i][j], b = top[i][j + 1], c = top[i + 1][j], d = top[i + 1][j + 1]; ix.push(a, b, c, c, b, d); }
    // underside
    const bu = (x, z) => [(4 + (x + 0.065) / 0.13 * 142) / 512, 1 - (4 + (z + 0.08) / 0.16 * 142) / 512];
    const bot = [];
    for (let i = 0; i <= nu; i++) { const a = (i / nu - 0.5) * 2 * PZA, s = Math.sin(a), c = Math.cos(a); const o = []; for (const r of [rad[i][0], L]) { const x = r * s, z = -0.08 + r * c, q = bu(x, z); o.push(V(x, 0, z, q[0], q[1])); } bot.push(o); }
    for (let i = 0; i < nu; i++) ix.push(bot[i][0], bot[i + 1][0], bot[i][1], bot[i + 1][0], bot[i + 1][1], bot[i][1]);
    // knife-cut sides and the bitten face show the cross-section strip
    const vT = 1 - 450 / 512, vB = 1 - 510 / 512, P = (k) => [p[k * 3], p[k * 3 + 1], p[k * 3 + 2]];
    for (const side of [0, nu]) {
      const col2 = [];
      for (let j = 0; j <= nr; j++) { const q = P(top[side][j]), uu = rad[side][j] / L; col2.push([V(q[0], q[1], q[2], uu, vT), V(q[0], 0, q[2], uu, vB)]); }
      for (let j = 0; j < nr; j++) { const t1 = col2[j][0], b1 = col2[j][1], t2 = col2[j + 1][0], b2 = col2[j + 1][1]; if (side === 0) ix.push(t1, b1, b2, t1, b2, t2); else ix.push(t1, b2, b1, t1, t2, b2); }
    }
    if (step > 0) {
      const row = [];
      for (let i = 0; i <= nu; i++) { const q = P(top[i][0]), r = rad[i][0], uu = r < 0.128 ? 0.08 + 0.62 * i / nu : 0.85 + 0.13 * i / nu; row.push([V(q[0], q[1], q[2], uu, vT), V(q[0], 0, q[2], uu, vB)]); }
      for (let i = 0; i < nu; i++) { const t1 = row[i][0], b1 = row[i][1], t2 = row[i + 1][0], b2 = row[i + 1][1]; ix.push(t1, b2, b1, t1, t2, b2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(u), 2)); g.setIndex(ix); g.computeVertexNormals();
    return g;
  }
  function pizzaSlice() {
    const group = new THREE.Group(), m = mesh(G(new THREE.BufferGeometry()), mPizza()); group.add(m); let step = -1;
    function setEaten(k) {
      const s = Math.min(PZ_STEPS, Math.floor(clamp(k, 0, 1) * PZ_STEPS + 1e-4)); if (s === step) return; step = s;
      if (s >= PZ_STEPS) { m.visible = false; return; }
      geos.delete(m.geometry); m.geometry.dispose(); m.geometry = G(sliceGeometry(s)); m.visible = true;
    }
    setEaten(0);
    return { group, setEaten, steps: PZ_STEPS, stats: () => stats(group) };
  }
  // a whole round pizza made of eight wedges that reuse the slice texture (alternate wedges mirrored so seams match)
  function pizzaGeometry(radius) {
    const sc = radius / PZL, nu = 4, rows = [0, 0.03, 0.06, 0.09, 0.115, 0.128, 0.137, 0.146, 0.152, 0.157, 0.16], p = [], u = [], ix = [];
    for (let w = 0; w < 8; w++) {
      const grid = [];
      for (let i = 0; i <= nu; i++) {
        const al = (i / nu - 0.5) * 2 * PZA, a = w * PI / 4 + al, at = w % 2 ? -al : al; const o = [];
        for (const r of rows) { const tx = r * Math.sin(at), tz = r * Math.cos(at), x = r * Math.sin(a) * sc, z = r * Math.cos(a) * sc; p.push(x, pizzaH(r, x / sc, z / sc) * 0.9, z); u.push((256 + tx * PZ) / 512, 1 - (tz * PZ) / 512); o.push(p.length / 3 - 1); }
        grid.push(o);
      }
      for (let i = 0; i < nu; i++) for (let j = 0; j < rows.length - 1; j++) { const a = grid[i][j], b = grid[i][j + 1], c = grid[i + 1][j], d = grid[i + 1][j + 1]; ix.push(a, b, c, c, b, d); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(u), 2)); g.setIndex(ix);
    const m = mergeVertices(g, 1e-5); g.dispose(); m.computeVertexNormals(); return m;
  }
  // a lumpy hand-pressed patty (grill)
  function pattyGeometry() {
    let g = lathe([[0, 0], [0.044, 0], [0.049, 0.0015], [0.0515, 0.0055], [0.0512, 0.009], [0.048, 0.0125], [0.042, 0.0135], [0.035, 0.0137], [0.028, 0.0138], [0.021, 0.0138], [0.014, 0.0138], [0.007, 0.0138], [0, 0.0138]], 40);
    g.deleteAttribute('uv'); g.deleteAttribute('normal'); const w = mergeVertices(g, 1e-6); g.dispose(); g = w;
    const P = g.attributes.position, uv = new Float32Array(P.count * 2), c = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(x, z), d = Math.hypot(x, z);
      const k = 1 + (0.03 * Math.sin(3 * a + 1) + 0.022 * Math.sin(7 * a) + 0.1 * (fbm(x * 60 + 3, z * 60) - 0.5)) * sstep(0.02, 0.045, d);
      const ny = y + (y > 0.005 ? 0.0045 * (fbm(x * 95, z * 95 + 7) - 0.5) : 0);
      P.setXYZ(i, x * k, ny, z * k); uv[i * 2] = 0.5 + x * 9 + (y > 0.004 && d > 0.047 ? y * 9 : 0); uv[i * 2 + 1] = 0.5 + z * 9;
      const v = 0.6 + 0.55 * fbm(x * 120 + 9, z * 120); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = v;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
  }

  /* ====================================== espresso machine ====================================== */
  function atlasDisc(r, cx, cy, rp, seg = 24) {
    const g = new THREE.CircleGeometry(r, seg), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (cx + (uv.getX(i) - 0.5) * 2 * rp) / 512, 1 - (cy - (uv.getY(i) - 0.5) * 2 * rp) / 512);
    return g;
  }
  function espresso() {
    const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
    const steel = [], chrome = [], plastic = [], wood = [], atlas = [];
    const GX = 0.135, GZ = 0.075, TRAY = 0.122, SPOUT_Y = 0.2135;
    // body: base, boiler housing with the overhanging head, black side cheeks
    steel.push([T(rbox(0.60, 0.085, 0.50, 0.006, 2), 0, 0.0675, 0), STEEL]);
    steel.push([sideExtrude([[-0.25, 0.105], [-0.25, 0.44], [0.13, 0.44], [0.155, 0.415], [0.155, 0.325], [0.14, 0.31], [0.005, 0.31], [-0.01, 0.295], [-0.01, 0.105]], 0.006, -0.30, 0.30, 0.002), STEEL]);
    const cheek = [[-0.256, 0.018], [-0.256, 0.446], [0.133, 0.446], [0.161, 0.418], [0.161, 0.321], [0.144, 0.304], [0.035, 0.304], [-0.002, 0.268], [-0.002, 0.135], [0.018, 0.118], [0.256, 0.118], [0.256, 0.018]];
    plastic.push([sideExtrude(cheek, 0.008, 0.30, 0.314, 0.0025), BLACK], [sideExtrude(cheek, 0.008, -0.314, -0.30, 0.0025), BLACK]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) plastic.push([T(cyl(0.02, 0.022, 0.025, 16), sx * 0.25, 0.0125, sz * 0.19), RUBBER]);
    // drip tray: rim, dark well, wire grille
    steel.push([T(rbox(0.53, 0.014, 0.012, 0.003), 0, 0.115, 0.232), STEEL], [T(rbox(0.53, 0.014, 0.012, 0.003), 0, 0.115, 0.014), STEEL], [T(rbox(0.012, 0.014, 0.23, 0.003), -0.259, 0.115, 0.123), STEEL], [T(rbox(0.012, 0.014, 0.23, 0.003), 0.259, 0.115, 0.123), STEEL]);
    plastic.push([T(new THREE.BoxGeometry(0.508, 0.002, 0.208), 0, 0.111, 0.123), col(0x040404)]);
    for (let i = 0; i <= 40; i++) chrome.push([T(cyl(0.0022, 0.0022, 0.21, 6, true), -0.248 + i * 0.0124, TRAY - 0.0022, 0.123, PI / 2), CHROME]);
    for (const z of [0.06, 0.186]) chrome.push([T(cyl(0.002, 0.002, 0.50, 6, true), 0, 0.1165, z, 0, 0, PI / 2), CHROME]);
    // cup warmer on top: ribbed mat and a chrome rail
    plastic.push([T(rbox(0.50, 0.004, 0.27, 0.0015), 0, 0.4415, -0.06), RUBBER]);
    for (let i = 0; i < 11; i++) plastic.push([T(new THREE.BoxGeometry(0.46, 0.003, 0.006), 0, 0.4445, -0.18 + i * 0.024), RUBBER]);
    {
      const x1 = 0.285, z0 = -0.232, z1 = 0.112, cr = 0.03, y = 0.468, pts = [];
      const corner = (cx, cz, a0) => { for (let k = 0; k <= 4; k++) { const a = a0 + k / 4 * PI / 2; pts.push([cx + Math.cos(a) * cr, y, cz + Math.sin(a) * cr]); } };
      const mid = (ax, az, bx, bz) => { for (const t of [0.25, 0.5, 0.75]) pts.push([lerp(ax, bx, t), y, lerp(az, bz, t)]); };
      corner(x1 - cr, z1 - cr, 0); mid(x1 - cr, z1, -x1 + cr, z1); corner(-x1 + cr, z1 - cr, PI / 2); mid(-x1, z1 - cr, -x1, z0 + cr); corner(-x1 + cr, z0 + cr, PI); mid(-x1 + cr, z0, x1 - cr, z0); corner(x1 - cr, z0 + cr, PI * 1.5); mid(x1, z0 + cr, x1, z1 - cr);
      chrome.push([tube(pts, 0.004, 80, 8, true), CHROME]);
      for (const p of [[x1, -0.2], [x1, -0.06], [x1, 0.08], [-x1, -0.2], [-x1, -0.06], [-x1, 0.08], [0.15, z0], [-0.15, z0], [0.15, z1], [-0.15, z1]]) chrome.push([T(cyl(0.003, 0.003, 0.03, 8, true), p[0], 0.453, p[1]), CHROME]);
    }
    // groups, portafilters
    const th = PI / 2 + 0.2094, dy = -0.2079, dz = 0.9781;
    for (const gx of [-GX, GX]) {
      chrome.push([T(lathe([[0, 0.276], [0.0405, 0.276], [0.042, 0.2775], [0.042, 0.300], [0.0425, 0.301], [0.046, 0.302], [0.047, 0.3035], [0.047, 0.311]], 28), gx, 0, GZ), CHROME]);
      chrome.push([T(lathe([[0, 0.250], [0.012, 0.250], [0.030, 0.2535], [0.035, 0.2575], [0.0365, 0.262], [0.0365, 0.277]], 28), gx, 0, GZ), CHROME]);
      chrome.push([T(cyl(0.0095, 0.008, 0.014, 14), gx, 0.2445, GZ), CHROME]);
      for (const s of [-1, 1]) chrome.push([tube([[gx + s * 0.003, 0.243, GZ], [gx + s * 0.011, 0.238, GZ], [gx + s * 0.0165, 0.229, GZ], [gx + s * 0.017, SPOUT_Y, GZ]], 0.0042, 8, 6), CHROME]);
      const sy = 0.266, sz = GZ + 0.033;
      chrome.push([T(cyl(0.0065, 0.0065, 0.04, 10), gx, sy + dy * 0.02, sz + dz * 0.02, th), CHROME]);
      chrome.push([T(cyl(0.0122, 0.0112, 0.008, 16), gx, sy + dy * 0.04, sz + dz * 0.04, th), CHROME]);
      wood.push(T(T(lathe([[0, 0], [0.0105, 0], [0.0118, 0.004], [0.0128, 0.03], [0.0146, 0.07], [0.0142, 0.092], [0.012, 0.104], [0.007, 0.1095], [0, 0.11]], 18), 0, 0, 0, 0, 0, 0, 1, 0.9, 1), gx, sy + dy * 0.043, sz + dz * 0.043, th));
      // three lit buttons above each group
      for (let k = -1; k <= 1; k++) {
        chrome.push([T(cyl(0.0128, 0.0128, 0.005, 20), gx + k * 0.034, 0.37, 0.1565, PI / 2), CHROME]);
        atlas.push(T(atlasDisc(0.0108, 320, 64 + (k + 1) * 128, 60, 20), gx + k * 0.034, 0.37, 0.1593));
      }
    }
    // pressure gauge in the middle of the head
    chrome.push([T(cyl(0.037, 0.037, 0.006, 28), 0, 0.37, 0.157, PI / 2), CHROME], [T(new THREE.TorusGeometry(0.0345, 0.0035, 8, 28), 0, 0.37, 0.1605), CHROME], [T(cyl(0.0035, 0.0035, 0.004, 10), 0, 0.37, 0.1625, PI / 2), CHROME]);
    atlas.push(T(atlasDisc(0.033, 128, 128, 128, 28), 0, 0.37, 0.1604));
    const needle = mesh(G(prep(T(new THREE.BoxGeometry(0.03, 0.0016, 0.0008), 0.009, 0, 0), col(0x101010))), mPlastic()); needle.position.set(0, 0.37, 0.1616);
    const BAR = (bar) => -lerp(PI * 0.75, PI * 2.25, bar / 16); needle.rotation.z = BAR(0);
    // steam and hot-water knobs
    for (const s of [-1, 1]) {
      chrome.push([T(cyl(0.0075, 0.0075, 0.016, 12), s * 0.25, 0.37, 0.161, PI / 2), CHROME]);
      plastic.push([T(lathe([[0, 0], [0.0185, 0], [0.0215, 0.0025], [0.022, 0.006], [0.0215, 0.019], [0.0185, 0.0245], [0.012, 0.026], [0, 0.0262]], 24), s * 0.25, 0.37, 0.168, PI / 2), col(0x0e0e0f)]);
      chrome.push([T(cyl(0.0085, 0.0085, 0.002, 16), s * 0.25, 0.37, 0.1945, PI / 2), CHROME]);
    }
    // steam wand (left) with a rubber grip, hot-water spout (right)
    chrome.push([T(new THREE.SphereGeometry(0.011, 12, 8), -0.262, 0.305, 0.105), CHROME]);
    const wandPts = [[-0.262, 0.300, 0.105], [-0.264, 0.270, 0.118], [-0.270, 0.215, 0.150], [-0.274, 0.165, 0.176], [-0.275, 0.150, 0.184]];
    chrome.push([tube(wandPts, 0.0046, 22, 8), CHROME], [T(new THREE.SphereGeometry(0.0062, 10, 6), -0.275, 0.149, 0.1845), CHROME]);
    plastic.push([tube([[-0.2655, 0.258, 0.1245], [-0.268, 0.236, 0.1375], [-0.2705, 0.212, 0.1515]], 0.0075, 6, 10), RUBBER]);
    chrome.push([T(new THREE.SphereGeometry(0.011, 12, 8), 0.262, 0.305, 0.105), CHROME], [tube([[0.262, 0.300, 0.105], [0.262, 0.275, 0.108], [0.262, 0.245, 0.116], [0.262, 0.225, 0.120]], 0.0046, 12, 8), CHROME], [T(cyl(0.0075, 0.0085, 0.012, 12), 0.262, 0.222, 0.1205), CHROME]);
    // badge, rocker switch, power light
    plastic.push([T(rbox(0.024, 0.013, 0.005, 0.002), 0.215, 0.066, 0.2505), col(0x151515)]);
    atlas.push(T(atlasDisc(0.0034, 448, 64, 36, 12), 0.245, 0.066, 0.2506));

    body.add(mesh(merge(steel, 9), mSteel()), mesh(merge(chrome), mChrome()), mesh(merge(plastic), mPlastic()), mesh(merge(wood), mWood()), mesh(merge(atlas), mAtlas()), needle);
    // effects
    const mStream = M(new THREE.MeshStandardMaterial({ color: 0x2a1206, roughness: 0.12, metalness: 0 }));
    const gStream = G(T(cyl(1, 1, 1, 6, true), 0, -0.5, 0)), streams = [mesh(gStream, mStream, true), mesh(gStream, mStream, true)];
    streams.forEach((s, i) => { s.visible = false; s.position.set(-GX + (i ? 0.017 : -0.017), SPOUT_Y, GZ); body.add(s); });
    const steam = makeWisps(14, false); group.add(steam.mesh);
    const cupSpot = new THREE.Vector3(-GX, TRAY, GZ), cl = new THREE.Vector3();
    let on = false, t = 0, dur = 1, cupRef = null, after = 0, acc1 = 0, bar = 0;
    function brew(c, seconds = 8) {
      if (on) return false;
      on = true; t = 0; dur = Math.max(0.5, seconds); cupRef = c || null; acc1 = 0;
      if (c && c.group) { group.updateWorldMatrix(true, false); c.group.updateWorldMatrix(true, false); c.group.getWorldPosition(cl); group.worldToLocal(cl); c.setLevel(0); } else cl.copy(cupSpot);
      return true;
    }
    function tick(dt) {
      if (!on && after <= 0) { if (steam.live) steam.tick(dt); return; }
      const top = cl.y + (cupRef ? cupRef.surfaceY : 0.001);
      if (on) {
        t += dt; const pre = dur * 0.1, lv = clamp((t - pre) / (dur - pre), 0, 1), flow = t > pre && t < dur;
        if (cupRef) cupRef.setLevel(lv);
        body.position.set(Math.sin(t * 173) * 0.00022, Math.sin(t * 211) * 0.00012, 0);
        bar = 9 * sstep(0, pre * 1.2, t) * (1 + 0.012 * Math.sin(t * 9));
        for (let i = 0; i < 2; i++) { const s = streams[i], r = 0.0012 * (1 + 0.22 * Math.sin(t * 31 + i * 2)) * sstep(pre, pre + 0.5, t); s.visible = flow; s.scale.set(r, Math.max(0.001, SPOUT_Y - top), r); }
        acc1 += dt; if (flow && acc1 > 0.13) { acc1 = 0; steam.spawn(cl.x + (Math.random() - 0.5) * 0.03, top + 0.004, cl.z + (Math.random() - 0.5) * 0.03, 0, 0.035 + Math.random() * 0.02, 0, 1.5 + Math.random() * 0.6, 0.022, 0.08, 0.26 + lv * 0.1); }
        if (t >= dur) { on = false; after = 3; streams[0].visible = streams[1].visible = false; body.position.set(0, 0, 0); }
      } else {
        after -= dt; bar *= Math.exp(-dt * 2.5); acc1 += dt;
        if (acc1 > 0.3) { acc1 = 0; steam.spawn(cl.x + (Math.random() - 0.5) * 0.03, top + 0.004, cl.z + (Math.random() - 0.5) * 0.03, 0, 0.03, 0, 1.6, 0.018, 0.06, 0.12 * Math.max(0, after / 3)); }
        if (after <= 0) { after = 0; bar = 0; }
      }
      needle.rotation.z = BAR(bar); steam.tick(dt);
    }
    return { group, cupSpot, brew, tick, get busy() { return on; }, stats: () => stats(group) };
  }

  /* ====================================== flat-top grill ====================================== */
  let mPlate = null;
  function grill() {
    const group = new THREE.Group(); const steel = [], chrome = [], plastic = [], lamp = [], plate = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { steel.push([T(cyl(0.017, 0.013, 0.027, 14), sx * 0.26, 0.0165, -0.02 + sz * 0.185), STEEL]); plastic.push([T(cyl(0.0145, 0.0155, 0.004, 14), sx * 0.26, 0.002, -0.02 + sz * 0.185), RUBBER]); }
    steel.push([T(rbox(0.60, 0.13, 0.45, 0.008, 2), 0, 0.095, -0.02), STEEL]);
    // splash guards: back and tapered sides
    steel.push([T(rbox(0.56, 0.092, 0.005, 0.002), 0, 0.204, -0.2275), STEEL]);
    const sg = [[-0.23, 0.158], [-0.23, 0.25], [-0.19, 0.25], [0.125, 0.186], [0.14, 0.158]];
    steel.push([sideExtrude(sg, 0.004, 0.2745, 0.2795, 0.001), STEEL], [sideExtrude(sg, 0.004, -0.2795, -0.2745, 0.001), STEEL]);
    // cooking plate: flat on the left, ribbed on the right
    plate.push(T(rbox(0.345, 0.014, 0.36, 0.002), -0.0975, 0.165, -0.045));
    {
      const pts = [[0.075, 0.158], [0.27, 0.158], [0.27, 0.168]]; let x = 0.27;
      for (let k = 0; k < 15; k++) { pts.push([x - 0.0025, 0.174], [x - 0.0065, 0.174], [x - 0.009, 0.168], [x - 0.013, 0.168]); x -= 0.013; }
      const sh = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
      plate.push(T(new THREE.ExtrudeGeometry(sh, { depth: 0.36, bevelEnabled: false }), 0, 0, -0.225));
    }
    plastic.push([T(new THREE.BoxGeometry(0.54, 0.002, 0.042), 0, 0.1602, 0.164), col(0x070707)]);        // grease trough
    steel.push([T(rbox(0.56, 0.008, 0.008, 0.002), 0, 0.162, 0.192), STEEL]);
    // front: black control panel, two knobs with tick marks, pilot lights, grease drawer
    plastic.push([T(rbox(0.565, 0.08, 0.006, 0.003), 0, 0.092, 0.2055), BLACK]);
    for (const kx of [-0.19, -0.02]) {
      chrome.push([T(cyl(0.0265, 0.0265, 0.004, 28), kx, 0.092, 0.2105, PI / 2), CHROME]);
      const rz = kx < -0.1 ? -0.9 : 0.5;
      plastic.push([T(T(lathe([[0, 0], [0.0205, 0], [0.022, 0.002], [0.0212, 0.011], [0.0175, 0.0185], [0.014, 0.0205], [0, 0.021]], 24), 0, 0, 0, PI / 2), kx, 0.092, 0.2125, 0, 0, rz), col(0x0d0d0e)]);
      plastic.push([T(T(rbox(0.0065, 0.036, 0.008, 0.002), 0, 0, 0.004), kx, 0.092, 0.2315, 0, 0, rz), col(0x111112)]);
      plastic.push([T(T(new THREE.BoxGeometry(0.0016, 0.011, 0.0006), 0, 0.0115, 0.0082), kx, 0.092, 0.2315, 0, 0, rz), col(0xe8e8e8)]);
      for (let i = 0; i < 9; i++) { const a = -2.2 + i * 0.55; plastic.push([T(T(new THREE.BoxGeometry(i % 4 === 0 ? 0.0018 : 0.0011, i % 4 === 0 ? 0.007 : 0.0045, 0.0006), 0, 0.0345, 0), kx, 0.092, 0.2088, 0, 0, a), col(0xd8d8d8)]); }
      lamp.push([T(new THREE.SphereGeometry(0.0055, 12, 6), kx + 0.058, 0.118, 0.2085, 0, 0, 0, 1, 1, 0.5), col(kx < -0.1 ? 0xff7a1a : 0x3a1606)]);
      chrome.push([T(new THREE.TorusGeometry(0.0062, 0.0012, 6, 16), kx + 0.058, 0.118, 0.2088), CHROME]);
    }
    steel.push([T(rbox(0.17, 0.05, 0.012, 0.003), 0.175, 0.088, 0.211), STEEL]);
    chrome.push([tube([[0.118, 0.088, 0.214], [0.121, 0.088, 0.229], [0.133, 0.088, 0.236], [0.175, 0.088, 0.237], [0.217, 0.088, 0.236], [0.229, 0.088, 0.229], [0.232, 0.088, 0.214]], 0.0042, 24, 8), CHROME]);
    if (!mPlate) { const [a, b] = paintGriddle(); mPlate = M(new THREE.MeshStandardMaterial({ vertexColors: true, map: tex(a, true, true), roughnessMap: tex(b, false, true), roughness: 1, metalness: 0.75 })); }
    group.add(mesh(merge(steel, 9), mSteel()), mesh(merge(chrome), mChrome()), mesh(merge(plastic), mPlastic()), mesh(merge(lamp), mLamp()), mesh(merge(plate, 2.3), mPlate));
    // wear: heat tint and spatter up the splash-back, carbon and scraper marks on the plate
    { const [wa, wb] = paintGrillWear();
      const back = mesh(G(new THREE.PlaneGeometry(0.552, 0.09)), M(new THREE.MeshStandardMaterial({ map: tex(wa, true, false), transparent: true, depthWrite: false, metalness: 0.5, roughness: 0.55 })), true); back.position.set(0, 0.204, -0.2247); back.renderOrder = 2; group.add(back);
      const top = mesh(G(new THREE.PlaneGeometry(0.343, 0.358)), M(new THREE.MeshStandardMaterial({ map: tex(wb, true, false), transparent: true, depthWrite: false, metalness: 0, roughness: 0.85 })), true); top.rotation.x = -PI / 2; top.position.set(-0.0975, 0.1724, -0.045); top.renderOrder = 2; group.add(top); }
    // patty and smoke
    const RAW = col(0xb5524a), DONE = col(0x744a2e), spot = new THREE.Vector3(-0.0975, 0.172, -0.045);
    const mPatty = M(new THREE.MeshStandardMaterial({ vertexColors: true, map: tPatty(), bumpMap: tPatty(), bumpScale: 4, roughness: 0.5 }));
    const patty = mesh(G(pattyGeometry()), mPatty); patty.position.copy(spot); patty.visible = false; group.add(patty);
    const smoke = makeWisps(16, false); group.add(smoke.mesh);
    let on = false, t = 0, dur = 1, acc1 = 0, after = 0;
    function cook(seconds = 10) { if (on) return false; on = true; t = 0; dur = Math.max(0.5, seconds); acc1 = 0; patty.visible = true; mPatty.color.copy(RAW); mPatty.roughness = 0.45; patty.scale.setScalar(1); return true; }
    function take() { const had = patty.visible; patty.visible = false; after = 0; return had; }
    const puff = (a) => smoke.spawn(spot.x + (Math.random() - 0.5) * 0.08, spot.y + 0.012, spot.z + (Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.02, 0.07 + Math.random() * 0.05, 0, 1.3 + Math.random() * 0.7, 0.03, 0.12, a, 0.92, 0.92, 0.95);
    function tick(dt) {
      if (!on && after <= 0) { if (smoke.live) smoke.tick(dt); return; }
      if (on) {
        t += dt; const k = clamp(t / dur, 0, 1), b = sstep(0, 0.8, k);
        mPatty.color.copy(RAW).lerp(DONE, b); mPatty.roughness = lerp(0.45, 0.78, b); const s = 1 - 0.08 * b; patty.scale.set(s, 1 + 0.06 * b, s);
        acc1 += dt; if (acc1 > 0.11) { acc1 = 0; puff(0.10 + 0.14 * Math.sin(PI * Math.min(1, k * 1.1))); }
        if (k >= 1) { on = false; after = 4; }
      } else { after -= dt; acc1 += dt; if (patty.visible && acc1 > 0.3) { acc1 = 0; puff(0.08 * Math.max(0, after / 4)); } if (after < 0) after = 0; }
      smoke.tick(dt);
    }
    return { group, spot, cook, take, tick, get busy() { return on; }, stats: () => stats(group) };
  }

  /* ====================================== stone pizza oven ====================================== */
  let tBrick = null, tEmber = null;
  function oven() {
    const group = new THREE.Group(); const steel = [], plastic = [], mineral = [];
    const y0 = 0.097, zc = -0.02, AX = 0.285, AY = 0.30, CB = 0.25, CF = 0.40, ZF = 0.192;
    const FIRE = new THREE.Vector3(-0.105, y0 + 0.03, -0.125);
    // ellipsoid shell built from z slices, ending flat at zEnd
    function shell(ax, ay, cb, cf, zEnd, nb, nf, na, cFn, inward, uvk) {
      const A = acc(), rows = [], tmp = new THREE.Color(), chiMax = Math.asin(clamp((zEnd - zc) / cf, -1, 1));
      for (let i = 0; i <= nb; i++) { const psi = i / nb * PI / 2; rows.push([zc - cb * Math.cos(psi), Math.sin(psi)]); }
      for (let i = 1; i <= nf; i++) { const chi = chiMax * i / nf; rows.push([zc + cf * Math.sin(chi), Math.cos(chi)]); }
      const id = [];
      for (const r of rows) { const o = []; for (let j = 0; j <= na; j++) { const a = PI * j / na, x = ax * r[1] * Math.cos(a), y = y0 + ay * r[1] * Math.sin(a); cFn(tmp, x, y, r[0]); o.push(av(A, x, y, r[0], tmp, j / na * uvk, r[0] * uvk * 2.2)); } id.push(o); }
      for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < na; j++) { const a = id[i][j], b = id[i + 1][j], c = id[i][j + 1], d = id[i + 1][j + 1]; if (inward) A.i.push(a, b, c, b, d, c); else A.i.push(a, c, b, b, c, d); }
      return { A, hw: ax * Math.cos(chiMax), hh: ay * Math.cos(chiMax), rows, ax };
    }
    const STUCCO = col(0xcfc5b1), DECK = col(0xcfbb95);
    const outer = shell(AX, AY, CB, CF, ZF, 12, 8, 22, (o, x, y, z) => { o.copy(STUCCO).multiplyScalar(0.93 + 0.07 * sstep(y0, y0 + 0.2, y));
      /* years of smoke: a soot tongue up the crown from the mouth, strongest at the front edge, and a grey bloom round the flue */
      const soot = sstep(ZF - 0.2, ZF, z) * sstep(y0 + 0.13, y0 + 0.27, y) * (1 - sstep(0.03, 0.2, Math.abs(x))) * (0.75 + 0.25 * Math.sin(x * 190 + z * 70) * Math.sin(z * 130));
      const flue = (1 - sstep(0.03, 0.1, Math.hypot(x, z - zc))) * sstep(y0 + 0.2, y0 + 0.29, y) * 0.45, k = clamp(soot * 0.9 + flue, 0, 0.88);
      o.r *= 1 - k * 0.80; o.g *= 1 - k * 0.83; o.b *= 1 - k * 0.84; }, false, 1);
    mineral.push(accGeo(outer.A));
    // flat front with the arched mouth
    const MA = 0.15, MJ = 0.04, MB = 0.10;
    {
      const pts = [];
      for (let k = 0; k <= 28; k++) { const a = PI * k / 28; pts.push(new THREE.Vector2(outer.hw * Math.cos(a), y0 + outer.hh * Math.sin(a))); }
      pts.push(new THREE.Vector2(-MA, y0), new THREE.Vector2(-MA, y0 + MJ));
      for (let k = 1; k < 20; k++) { const a = PI - PI * k / 20; pts.push(new THREE.Vector2(MA * Math.cos(a), y0 + MJ + MB * Math.sin(a))); }
      pts.push(new THREE.Vector2(MA, y0 + MJ), new THREE.Vector2(MA, y0));
      mineral.push([T(new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.022, bevelEnabled: false }), 0, 0, ZF - 0.0215), STUCCO]);
    }
    // brick arch: wedge-shaped firebricks set into the front
    {
      const BR = [col(0x9a5a44), col(0xa8674c), col(0x8c5240), col(0xb07256), col(0x96604a)], n = 13, S = 260, P = [], th = 0.042, gap = 0.0016; let len = 0;
      for (let k = 0; k <= S; k++) { const a = PI - PI * k / S, x = MA * Math.cos(a), y = MB * Math.sin(a); if (k) len += Math.hypot(x - P[k - 1][0], y - P[k - 1][1]); P.push([x, y, len]); }
      const at = (l) => { let k = 1; while (k < S && P[k][2] < l) k++; const x = P[k][0], y = P[k][1]; let nx = x / (MA * MA), ny = y / (MB * MB); const nl = Math.hypot(nx, ny) || 1; return [x, y0 + MJ + y, nx / nl, ny / nl]; };
      const brick = (q, c) => mineral.push([T(new THREE.ExtrudeGeometry(new THREE.Shape(q.map((v) => new THREE.Vector2(v[0], v[1]))), { depth: 0.038, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelOffset: -0.002, bevelSegments: 1 }), 0, 0, ZF - 0.028), c]);
      { // mortar bed behind the bricks
        const o = [[-(MA + th + 0.003), y0 + 0.001]], inn = [[-MA + 0.001, y0 + 0.001]];
        for (let k = 0; k <= 28; k++) { const q = at(k / 28 * len); o.push([q[0] + q[2] * (th + 0.003), q[1] + q[3] * (th + 0.003)]); inn.push([q[0] - q[2] * 0.001, q[1] - q[3] * 0.001]); }
        o.push([MA + th + 0.003, y0 + 0.001]); inn.push([MA - 0.001, y0 + 0.001]);
        const sh = new THREE.Shape(o.concat(inn.reverse()).map((v) => new THREE.Vector2(v[0], v[1])));
        mineral.push([T(new THREE.ExtrudeGeometry(sh, { depth: 0.034, bevelEnabled: false }), 0, 0, ZF - 0.028), col(0x6f675c)]);
      }
      const tmp = new THREE.Color();
      for (let b = 0; b < n; b++) {
        const p0 = at(b / n * len + gap), p1 = at((b + 1) / n * len - gap), ny = (p0[3] + p1[3]) / 2;
        tmp.copy(BR[(b * 3 + 1) % 5]).multiplyScalar((0.9 + 0.2 * h2(b, 7)) * (1 - 0.6 * Math.pow(Math.max(0, ny), 2.5)));
        brick([[p0[0], p0[1]], [p1[0], p1[1]], [p1[0] + p1[2] * th, p1[1] + p1[3] * th], [p0[0] + p0[2] * th, p0[1] + p0[3] * th]], tmp.clone());
      }
      for (const s of [-1, 1]) brick([[s * MA, y0 + 0.001], [s * MA, y0 + MJ - gap], [s * (MA + th), y0 + MJ - gap], [s * (MA + th), y0 + 0.001]], BR[s > 0 ? 0 : 3]);
    }
    // stone deck, steel base, feet, flue
    mineral.push([T(rbox(0.585, 0.022, 0.535, 0.004), 0, 0.086, 0), DECK]);
    steel.push([T(rbox(0.60, 0.06, 0.55, 0.006), 0, 0.045, 0), col(0x55585e)]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) plastic.push([T(cyl(0.02, 0.022, 0.016, 14), sx * 0.26, 0.008, sz * 0.235), RUBBER]);
    steel.push([T(lathe([[0.037, 0.372], [0.037, 0.384], [0.031, 0.387], [0.031, 0.431], [0.045, 0.433], [0.045, 0.437], [0.014, 0.4492], [0, 0.45]], 20), 0, 0, zc), col(0x2a2b2e)]);
    group.add(mesh(merge(mineral, 7), mMineral()), mesh(merge(steel, 9), mSteel()), mesh(merge(plastic), mPlastic()));
    // soot above the mouth
    {
      const g = G(new THREE.PlaneGeometry(0.40, 0.2)), n = g.attributes.position.count, c = new Float32Array(n * 4); for (let i = 0; i < n; i++) c.set([0.03, 0.025, 0.02, 0.5], i * 4);
      g.setAttribute('color', new THREE.BufferAttribute(c, 4)); const m = mesh(g, mWisp(), true); m.position.set(0, y0 + MJ + MB + 0.065, ZF + 0.0008); group.add(m);
    }
    // fire-lit inside: vault and floor are unlit (the glow is baked into vertex colours), so the sky does not light the cavity
    const glowC = (o, x, y, z) => { const d = Math.hypot(x - FIRE.x, (y - FIRE.y) * 0.8, z - FIRE.z), g = 1 / (1 + Math.pow(d / 0.12, 2)), f = sstep(ZF, ZF - 0.12, z); return o.setRGB(0.03 + 1.5 * g * f + 0.07 * f, 0.016 + 0.5 * g * f + 0.022 * f, 0.01 + 0.09 * g * f + 0.006 * f); };
    const inner = shell(AX - 0.035, AY - 0.04, CB - 0.03, CF, ZF - 0.02, 8, 6, 14, glowC, true, 4);
    {
      const A = inner.A, tmp = new THREE.Color(), rows = inner.rows; let prev = null;
      for (const r of rows) { const x = inner.ax * r[1]; const L = av(A, -x, y0 + 0.0008, r[0], glowC(tmp, -x * 0.8, y0, r[0]), -x * 5, r[0] * 5), Rr = av(A, x, y0 + 0.0008, r[0], glowC(tmp, x * 0.8, y0, r[0]), x * 5, r[0] * 5); if (prev) A.i.push(prev[0], L, prev[1], prev[1], L, Rr); prev = [L, Rr]; }
    }
    if (!tBrick) { tBrick = tex(paintFirebrick(), true, true); tEmber = tex(paintEmber(), true, true); }
    const mInside = M(new THREE.MeshBasicMaterial({ vertexColors: true, map: tBrick })), mEmber = M(new THREE.MeshBasicMaterial({ map: tEmber, vertexColors: true }));
    group.add(mesh(G(accGeo(inner.A)), mInside));
    const logs = [[T(new THREE.SphereGeometry(0.065, 12, 6), FIRE.x, y0 + 0.003, FIRE.z, 0, 0, 0, 1, 0.16, 0.7), col(0xffffff)]];
    for (const l of [[-0.02, 0.016, 0.0, 0.5], [0.025, 0.02, 0.02, -0.4], [0.0, 0.042, -0.012, 1.3]]) logs.push([T(T(cyl(0.016, 0.013, 0.13, 9), 0, 0, 0, 0, 0, PI / 2), FIRE.x + l[0], y0 + l[1], FIRE.z + l[2], 0, l[3], 0.12), col(0x8a8a8a)]);
    const fireMesh = mesh(merge(logs), mEmber); group.add(fireMesh);
    const flames = makeWisps(18, true); group.add(flames.mesh);
    const steam = makeWisps(8, false); group.add(steam.mesh);
    const mHalo = M(new THREE.MeshBasicMaterial({ map: tPuff(), color: 0xff7a22, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending }));
    const halo = mesh(G(new THREE.PlaneGeometry(0.5, 0.3)), mHalo, true); halo.position.set(0, y0 + 0.085, ZF + 0.033); halo.renderOrder = 5; group.add(halo);
    // the pizza: raw texture blends to the baked one
    const bakeU = { value: 0 }, [pzMap, pzAux] = tPizza();
    const mOvenPizza = M(new THREE.MeshStandardMaterial({ map: pzMap, bumpMap: pzAux, bumpScale: 2, roughnessMap: pzAux, roughness: 1, emissive: 0xff7a30, emissiveMap: pzMap, emissiveIntensity: 0.55, envMapIntensity: 0.3 }));
    mOvenPizza.onBeforeCompile = (sh) => {
      sh.uniforms.uBake = bakeU; sh.uniforms.rawMap = { value: tPizzaRaw() };
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uBake;\nuniform sampler2D rawMap;\nvoid main() {').replace('#include <map_fragment>', '#include <map_fragment>\n\tdiffuseColor.rgb = mix( texture2D( rawMap, vMapUv ).rgb, diffuseColor.rgb, uBake );');
    };
    const spot = new THREE.Vector3(0.03, y0 + 0.0012, -0.01);
    const pizza = mesh(G(pizzaGeometry(0.115)), mOvenPizza); pizza.position.copy(spot); pizza.visible = false; group.add(pizza);
    let on = false, t = 0, dur = 1, clock = 0, fa = 0, sa = 0;
    function bake(seconds = 12) { if (on) return false; on = true; t = 0; dur = Math.max(0.5, seconds); bakeU.value = 0; pizza.visible = true; pizza.scale.set(1, 0.7, 1); return true; }
    function take() { const had = pizza.visible; pizza.visible = false; return had; }
    function tick(dt) {
      clock += dt; let boost = 0;
      if (on) {
        t += dt; const k = clamp(t / dur, 0, 1); bakeU.value = sstep(0.08, 0.96, k); pizza.scale.y = lerp(0.7, 1, sstep(0, 0.6, k)); boost = 0.14 + 0.14 * Math.sin(t * 4.2);
        sa += dt; if (sa > 0.35) { sa = 0; steam.spawn((Math.random() - 0.5) * 0.16, y0 + 0.12, ZF - 0.01, 0, 0.06, 0.035, 1.4, 0.04, 0.12, 0.07); }
        if (k >= 1) on = false;
      }
      const fl = 1 + 0.07 * Math.sin(clock * 7.3) + 0.05 * Math.sin(clock * 13.1 + 1) + boost;
      mInside.color.setScalar(fl); mEmber.color.setScalar(1.25 * fl); mHalo.opacity = 0.085 * fl + boost * 0.12;
      fa += dt; if (fa > 0.045) { fa = 0; const w = Math.random(); flames.spawn(FIRE.x + (Math.random() - 0.5) * 0.09, y0 + 0.04 + Math.random() * 0.02, FIRE.z + (Math.random() - 0.5) * 0.05, 0, 0.18 + Math.random() * 0.12, 0, 0.5 + Math.random() * 0.3, 0.085, 0.025, 0.6, 1, 0.5 + 0.35 * w, 0.1 + 0.25 * w); }
      flames.tick(dt); steam.tick(dt);
    }
    return { group, spot, bake, take, tick, get busy() { return on; }, stats: () => stats(group) };
  }

  /* ====================================== teardown ====================================== */
  function dispose() {
    for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); for (const t of texs) t.dispose();
    geos.clear(); mats.clear(); texs.clear(); cupGeo = coffeeGeo = mCoffee = mPlate = tBrick = tEmber = null;
  }
  return { espresso, grill, oven, cup, burger, pizzaSlice, plate, dispose };
}
