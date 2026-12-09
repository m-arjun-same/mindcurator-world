/* Mind Curator World — the street in front of every landmark: a stone forecourt between the kerb and the plot, trees in
   stone-edged pits, benches, bollards along the kerb either side of the bay, planted beds down the sides, and street trees
   along the pavements between the lamps. */
import * as THREE from 'three';
import { SITE } from './city.js';
import { kit, V, tree, shrubs, bench, bollard, rnd } from './kit.js';
import { solids } from './solids.js';

export function buildStreet(env, M) {
  const S = SITE, Y = 0.15, root = new THREE.Group(); env.scene.add(root);
  for (const s of S.STOPS) {
    if (!s.lm || s.gate) continue;
    const G = new THREE.Group(); G.position.set(s.lm.x, Y, s.lm.z); G.rotation.y = s.lm.rot; root.add(G); s.fore = G; s.seatsOut = [];
    const K = kit(M), w = s.w, d = s.d, zf = d / 2, zk = zf + 5, R = rnd(s.along * 13 + w);
    /* forecourt: large stone slabs with a granite band at the kerb and at the plot */
    K.box('paving', w + 10, 0.03, 4.2, 0, 0.015, zf + 2.5); K.box('granite', w + 10, 0.035, 0.4, 0, 0.0175, zk - 0.2); K.box('granite', w + 10, 0.035, 0.4, 0, 0.0175, zf + 0.2);
    /* a tree each side in a pit with a stone kerb and low planting, a bench beside it */
    for (const sx of [-1, 1]) { const x = sx * (w / 2 + 2.6), z = zf + 2.5;
      for (const [bw, bd, bx, bz] of [[2.2, 0.16, 0, 1.02], [2.2, 0.16, 0, -1.02], [0.16, 1.88, 1.02, 0], [0.16, 1.88, -1.02, 0]]) K.box('granite', bw, 0.2, bd, x + bx, 0.1, z + bz);
      K.box('soil', 1.88, 0.06, 1.88, x, 0.05, z); shrubs(K, x - 0.85, z - 0.85, x + 0.85, z + 0.85, 0.06, Math.round(R() * 99), 0.35); tree(K, x, 0.06, z, 6.5 + R() * 2.5, Math.round(R() * 999));
      bench(K, x - sx * 3.2, 0, z + 0.6, 2, 0, 'oak'); for (const o of [-0.5, 0.5]) s.seatsOut.push([x - sx * 3.2 + o, 0, z + 0.6, 0]); }
    /* bollards along the kerb, left open where the bay is */
    for (let x = -w / 2 - 4; x <= w / 2 + 4.01; x += 2.4) if (Math.abs(x) > 5.2) bollard(K, x, 0, zk - 0.7, 0.85);
    /* planted beds down both sides of the plot */
    for (const sx of [-1, 1]) { const x = sx * (w / 2 + 2.2); K.box('dark', 1.7, 0.4, d - 1, x, 0.2, 0); K.box('soil', 1.5, 0.03, d - 1.2, x, 0.405, 0); shrubs(K, x - 0.7, -d / 2 + 0.6, x + 0.7, d / 2 - 0.6, 0.4, Math.round(R() * 99) + 3, 0.7); }
    K.done(G);
  }
  /* street trees along both pavements, between the lamps, wherever no landmark fronts the street */
  { const K = kit(M), R = rnd(77), busy = (x, z) => S.ALL.some(t => { if (!t.lm) return false; const sw = t.arm === 'S', ew = (sw ? t.d : t.w) / 2 + 9, ed = (sw ? t.w : t.d) / 2 + 9; return Math.abs(x - t.lm.x) < ew && Math.abs(z - t.lm.z) < ed; });
    const lowTier = env.q && env.q.tier === 0, gap = lowTier ? 34 : 17;
    for (let a = S.R_OUT + 16 + 8.5; a < 330; a += gap) for (const sd of [-1, 1]) for (const f of [(a, c) => [c, a], (a, c) => [a, c], (a, c) => [-a, c]]) {
      const p = f(a, sd * (S.A + 2.4)); if (busy(p[0], p[1])) continue;
      K.box('soil', 1.5, 0.04, 1.5, p[0], Y + 0.005, p[1]); for (const [bw, bd, bx, bz] of [[1.8, 0.14, 0, 0.82], [1.8, 0.14, 0, -0.82], [0.14, 1.5, 0.82, 0], [0.14, 1.5, -0.82, 0]]) K.box('granite', bw, 0.1, bd, p[0] + bx, Y + 0.05, p[1] + bz);
      tree(K, p[0], Y, p[1], 6 + R() * 3, Math.round(R() * 9999)); solids.circle(p[0], p[1], 0.2); }
    K.done(root);
  }
  /* ---------- behind the plots: a back lane each side of every street with parking bays along it, and between a landmark and
     its lane a lawn with a stone edge and a few trees. Thin, flat, a handful of boxes per stop. ---------- */
  { const K = kit(Object.assign({}, M, { lawn: lawnMat(env), line: new THREE.MeshStandardMaterial({ color: 0xc9cac5, roughness: 0.7 }) })), R = rnd(909), lowTier = env.q && env.q.tier === 0;
    const L0 = 54, L1 = 65, PK = 59, y = Y + 0.012;
    const foot = (x, z, m) => S.ALL.some(t => { if (!t.lm) return false; const sw = t.arm === 'S' || t.gate, ew = (sw ? t.d : t.w) / 2 + m, ed = (sw ? t.w : t.d) / 2 + m; return Math.abs(x - t.lm.x) < ew && Math.abs(z - t.lm.z) < ed; });
    /* a box given in a street's own terms: along it from a0 to a1, across it from c0 to c1 */
    const strip = (f, k, a0, a1, c0, c1, h, yy) => { const p = f((a0 + a1) / 2, (c0 + c1) / 2), al = Math.abs(a1 - a0), ac = Math.abs(c1 - c0); K.box(k, p[2] ? ac : al, h, p[2] ? al : ac, p[0], yy + h / 2, p[1]); };
    for (const f of [(a, c) => [c, a, 1], (a, c) => [a, c, 0], (a, c) => [-a, c, 0]]) for (const sd of [-1, 1]) {
      const c = (v) => sd * v; let a = L0;
      while (a < 334) { const b = Math.min(334, a + 14), pm = f((a + b) / 2, c((L0 + L1) / 2));
        if ((pm[1] < 0 && Math.abs(pm[0]) < 52) || foot(pm[0], pm[1], 9)) { a = b; continue; }                       /* not through the Studio's ground or a deep plot */
        strip(f, 'asphalt', a, b, c(L0), c(L1), 0.012, Y); strip(f, 'granite', a, b, c(L0 - 0.3), c(L0), 0.1, Y); strip(f, 'granite', a, b, c(L1), c(L1 + 0.3), 0.1, Y);
        strip(f, 'line', a, b, c(PK - 0.05), c(PK + 0.05), 0.004, y); for (let t = a; t < b - 0.1; t += 2.8) strip(f, 'line', t - 0.05, t + 0.05, c(L0 + 0.3), c(PK), 0.004, y);
        for (let t = a + 1; t < b - 2; t += 7) strip(f, 'line', t, t + 2.4, c((PK + L1) / 2 - 0.05), c((PK + L1) / 2 + 0.05), 0.004, y);
        a = b; } }
    K.done(root);
    for (const s of S.STOPS) { if (!s.fore || s.gate) continue; const K2 = kit(K.M || Object.assign({}, M, { lawn: lawnMat(env) })), w = s.w, d = s.d, zb = -d / 2 - 0.8, zl = -(L0 - 0.3 - (S.A + 5 + d / 2)) + 0.8;
      if (zb - zl < 3) continue; const x0 = -w / 2 - 4.5, x1 = w / 2 + 4.5, zc = (zb + zl) / 2, dz = zb - zl;
      K2.box('lawn', x1 - x0, 0.05, dz, 0, 0.025, zc);
      for (const [bw, bd, bx, bz] of [[x1 - x0 + 0.3, 0.15, 0, zb + 0.075], [x1 - x0 + 0.3, 0.15, 0, zl - 0.075], [0.15, dz, x0 - 0.075, zc], [0.15, dz, x1 + 0.075, zc]]) K2.box('granite', bw, 0.12, bd, bx, 0.06, bz);
      const n = lowTier ? 2 : Math.max(3, Math.round((x1 - x0) / 9));
      for (let i = 0; i < n; i++) { const x = x0 + 2 + (i + 0.5 + (R() - 0.5) * 0.5) * (x1 - x0 - 4) / n, z = zl + 1.6 + R() * Math.max(0.1, dz - 3.2); tree(K2, x, 0.04, z, 6.5 + R() * 4, Math.round(R() * 9999));
        const wx = s.lm.x + Math.cos(s.lm.rot) * x + Math.sin(s.lm.rot) * z, wz = s.lm.z - Math.sin(s.lm.rot) * x + Math.cos(s.lm.rot) * z; solids.circle(wx, wz, 0.22); }
      if (!lowTier) shrubs(K2, x0 + 0.6, zb - 1.4, x1 - 0.6, zb - 0.3, 0.04, Math.round(R() * 99) + 11, 0.8);
      K2.done(s.fore); }
  }
  return root;
}

/* mown grass, made here: fine blades and mowing stripes; one tile = 6 m */
let _lawn = null;
function lawnMat(env) { if (_lawn) return _lawn;
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = rnd(4242);
  g.fillStyle = '#5c7a3a'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(120,150,70,0.16)' : 'rgba(40,62,24,0.14)'; g.fillRect(i * N / 8, 0, N / 8, N); }
  for (let i = 0; i < 26000; i++) { const x = R() * N, y = R() * N, l = 2 + R() * 5, t = R(); g.strokeStyle = t < 0.4 ? 'rgba(150,176,88,0.35)' : t < 0.8 ? 'rgba(46,70,28,0.35)' : 'rgba(176,170,96,0.22)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 2.5, y - l); g.stroke(); }
  for (let i = 0; i < 40; i++) { const x = R() * N, y = R() * N, r = 20 + R() * 60, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, R() < 0.5 ? 'rgba(160,160,90,0.12)' : 'rgba(30,50,20,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  _lawn = new THREE.MeshStandardMaterial({ map: env.canvasTex(c, true, 1 / 6), roughness: 0.96, metalness: 0, envMapIntensity: 0.25 }); return _lawn; }
