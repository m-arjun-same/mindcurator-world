/* Mind Curator World — the street in front of every landmark: a stone forecourt between the kerb and the plot, trees in
   stone-edged pits, benches, bollards along the kerb either side of the bay, planted beds down the sides, and street trees
   along the pavements between the lamps. */
import * as THREE from 'three';
import { SITE } from './city.js?v=221roadclear1';
import { kit, V, tree, shrubs, bench, bollard, rnd } from './kit.js?v=221roadclear1';
import { solids } from './solids.js?v=221roadclear1';
import { cityLots } from './blocks.js?v=221roadclear1';
import { inNatureZone } from './nature-logic.js?v=221roadclear1';
import { nearPad } from './shell-logic.js?v=221roadclear1';

export function buildStreet(env, M) {
  const S = SITE, Y = 0.15, root = new THREE.Group(); env.scene.add(root);
  /* trees away from the stops are gathered by the 75 m square they stand in, not into one mesh for the whole city: what is
     behind the camera or out of the sun's shadow window is then not drawn at all */
  const TK = new Map(), treeKit = (x, z) => { const k = Math.floor(x / 75) + ',' + Math.floor(z / 75); let t = TK.get(k); if (!t) TK.set(k, t = kit(M)); return t; };
  /* every tree planted here goes through plant(): nothing within 18 m of the helipad centre (world coords wx/wz,
     which differ from x/z only for the back-lawn trees planted in a forecourt's local frame) */
  const treeSpots = [], removedTrees = [];
  const plant = (K, x, y, z, h, seed, lite = 0, wx = x, wz = z) => { if (nearPad(wx, wz)) { removedTrees.push([wx, wz]); return false; } tree(K, x, y, z, h, seed, lite); treeSpots.push([wx, wz]); return true; };
  for (const s of S.STOPS) {
    if (!s.lm || s.gate) continue;
    const G = new THREE.Group(); G.position.set(s.lm.x, Y, s.lm.z); G.rotation.y = s.lm.rot; root.add(G); s.fore = G; s.seatsOut = [];
    const K = kit(M), w = s.w, d = s.d, zf = d / 2, zk = zf + 5, R = rnd(s.along * 13 + w);
    /* forecourt: plain stone slabs (v191: too many lines) */
    K.box('paving', w + 10, 0.03, 4.2, 0, 0.015, zf + 2.5);
    /* a tree each side in a pit with a stone kerb and low planting, a bench beside it */
    for (const sx of [-1, 1]) { const x = sx * (w / 2 + 2.6), z = zf + 2.5;
      const wx = s.lm.x + Math.cos(s.lm.rot) * x + Math.sin(s.lm.rot) * z, wz = s.lm.z - Math.sin(s.lm.rot) * x + Math.cos(s.lm.rot) * z;
      if (nearPad(wx, wz)) { removedTrees.push([wx, wz]); continue; }   /* no tree pit or bench in the helipad clear zone */
      for (const [bw, bd, bx, bz] of [[2.2, 0.16, 0, 1.02], [2.2, 0.16, 0, -1.02], [0.16, 1.88, 1.02, 0], [0.16, 1.88, -1.02, 0]]) K.box('granite', bw, 0.2, bd, x + bx, 0.1, z + bz);
      K.box('soil', 1.88, 0.06, 1.88, x, 0.05, z); shrubs(K, x - 0.85, z - 0.85, x + 0.85, z + 0.85, 0.06, Math.round(R() * 99), 0.35); plant(K, x, 0.06, z, 6.5 + R() * 2.5, Math.round(R() * 999), 0, wx, wz);
      bench(K, x - sx * 3.2, 0, z + 0.6, 2, 0, 'oak'); for (const o of [-0.5, 0.5]) s.seatsOut.push([x - sx * 3.2 + o, 0, z + 0.6, 0]); }
    /* bollards along the kerb, left open where the bay is */
    for (let x = -w / 2 - 4; x <= w / 2 + 4.01; x += 2.4) if (Math.abs(x) > 5.2) bollard(K, x, 0, zk - 0.7, 0.85);
    /* planted beds down both sides of the plot */
    for (const sx of [-1, 1]) { const x = sx * (w / 2 + 2.2); K.rbox('planter', 1.7, 0.4, d - 1, x, 0.2, 0, 0.035); K.box('soil', 1.5, 0.03, d - 1.2, x, 0.405, 0); shrubs(K, x - 0.7, -d / 2 + 0.6, x + 0.7, d / 2 - 0.6, 0.4, Math.round(R() * 99) + 3, 0.7); }
    K.done(G);
  }
  /* street trees along both pavements, between the lamps, wherever no landmark fronts the street */
  { const K = kit(M), R = rnd(77), busyF = (x, z) => S.ALL.some(t => { if (!t.lm || t.gate) return false; const sw = t.arm === 'S', ew = (sw ? t.d : t.w) / 2 + (sw ? 5.2 : 5), ed = (sw ? t.w : t.d) / 2 + (sw ? 5 : 5.2); return Math.abs(x - t.lm.x) < ew && Math.abs(z - t.lm.z) < ed; }), busy = (x, z) => S.ALL.some(t => { if (!t.lm) return false; const sw = t.arm === 'S', ew = (sw ? t.d : t.w) / 2 + 9, ed = (sw ? t.w : t.d) / 2 + 9; return Math.abs(x - t.lm.x) < ew && Math.abs(z - t.lm.z) < ed; });
    const lowTier = env.q && env.q.tier === 0, gap = lowTier ? 34 : 17;
    for (let a = S.R_OUT + 16 + 8.5; a < 330; a += gap) for (const sd of [-1, 1]) for (const f of [(a, c) => [c, a], (a, c) => [a, c], (a, c) => [-a, c]]) {
      const p = f(a, sd * (S.A + 2.4)); if (busy(p[0], p[1]) || nearPad(p[0], p[1]) || inNatureZone(p[0], p[1], 2)) continue;
      K.box('soil', 1.5, 0.04, 1.5, p[0], Y + 0.005, p[1]); for (const [bw, bd, bx, bz] of [[1.8, 0.14, 0, 0.82], [1.8, 0.14, 0, -0.82], [0.14, 1.5, 0.82, 0], [0.14, 1.5, -0.82, 0]]) K.box('granite', bw, 0.1, bd, p[0] + bx, Y + 0.05, p[1] + bz);
      if (plant(treeKit(p[0], p[1]), p[0], Y, p[1], 6 + R() * 3, Math.round(R() * 9999))) solids.circle(p[0], p[1], 0.2); }
    /* v191: kerbside paving strip removed — plain sidewalk to the kerb */
    K.done(root);
  }
  /* ---------- behind the plots: a back lane each side of every street with parking bays along it, and between a landmark and
     its lane a lawn with a stone edge and a few trees. Thin, flat, a handful of boxes per stop. ---------- */
  { const LM = Object.assign({}, M, { lawn: lawnMat(env), tuft: tuftMat(env), edging: new THREE.MeshStandardMaterial({ color: 0x3b3229, roughness: 1, metalness: 0, envMapIntensity: 0.3 }), line: new THREE.MeshStandardMaterial({ color: 0xb2b3ae, roughness: 0.7 }) });
    const K = kit(LM), R = rnd(909), lowTier = env.q && env.q.tier === 0;
    /* a lawn does not end in a ruled line: the turf stops a hand's width short of its kerb, a strip of bare soil shows there, and
       tufts of longer grass the mower missed lean out over it */
    let lawnN = 0; const lawnBox = (KK, w, h, d, x, yc, z, far) => { const e = 0.11; KK.box('edging', w, Math.max(0.012, h - 0.024), d, x, yc - 0.012, z); KK.box('lawn', w - 2 * e, h, d - 2 * e, x, yc, z);
      if (!(far && lowTier)) KK.add('tuft', tufts(x, yc + h / 2, z, w - 2 * e, d - 2 * e, ++lawnN * 37, far ? 0.8 : 0.45)); };
    const noCast = (out) => { for (const m of out) if (m.userData.k === 'tuft') m.castShadow = false; };
    const L0 = 54, L1 = 65, PK = 59, y = Y + 0.012;
    const foot = (x, z, m) => S.ALL.some(t => { if (!t.lm) return false; const sw = t.arm === 'S' || t.gate, ew = (sw ? t.d : t.w) / 2 + m, ed = (sw ? t.w : t.d) / 2 + m; return Math.abs(x - t.lm.x) < ew && Math.abs(z - t.lm.z) < ed; });
    /* a box given in a street's own terms: along it from a0 to a1, across it from c0 to c1 */
    const strip = (f, k, a0, a1, c0, c1, h, yy) => { const p = f((a0 + a1) / 2, (c0 + c1) / 2), al = Math.abs(a1 - a0), ac = Math.abs(c1 - c0); if (k === 'lawn') lawnBox(K, p[2] ? ac : al, h, p[2] ? al : ac, p[0], yy + h / 2, p[1]); else K.box(k, p[2] ? ac : al, h, p[2] ? al : ac, p[0], yy + h / 2, p[1]); };
    for (const f of [(a, c) => [c, a, 1], (a, c) => [a, c, 0], (a, c) => [-a, c, 0]]) for (const sd of [-1, 1]) {
      const c = (v) => sd * v; let a = L0;
      while (a < 334) { const b = Math.min(334, a + 14), pm = f((a + b) / 2, c((L0 + L1) / 2));
        if ((pm[1] < 0 && Math.abs(pm[0]) < 52) || foot(pm[0], pm[1], 9)) { a = b; continue; }                       /* not through the Studio's ground or a deep plot */
        strip(f, 'asphalt', a, b, c(L0), c(L1), 0.012, Y); strip(f, 'granite', a, b, c(L0 - 0.3), c(L0), 0.1, Y); strip(f, 'granite', a, b, c(L1), c(L1 + 0.3), 0.1, Y);
        strip(f, 'line', a, b, c(PK - 0.05), c(PK + 0.05), 0.004, y); for (let t = a; t < b - 0.1; t += 2.8) strip(f, 'line', t - 0.05, t + 0.05, c(L0 + 0.3), c(PK), 0.004, y);
        for (let t = a + 1; t < b - 2; t += 7) strip(f, 'line', t, t + 2.4, c((PK + L1) / 2 - 0.05), c((PK + L1) / 2 + 0.05), 0.004, y);
        a = b; } }
    /* beyond the lanes the city stands on streets, not on one endless pavement: asphalt between the blocks (each block brings its
       own kerbed pavement, js/blocks.js) and a mown square here and there where no block stands */
    { const F = S.FAR, E = 65.3, yy = Y + 0.035, Q = rnd(5151), parks = [];
      for (const [x0, x1, z0, z1] of [[-F, -E, E, F], [E, F, E, F], [-F, -70, -F, -E], [70, F, -F, -E], [-70, 70, -F, -335]]) K.box('asphalt', x1 - x0, 0.035, z1 - z0, (x0 + x1) / 2, Y + 0.0175, (z0 + z1) / 2);
      for (let i = 0; i < 400 && parks.length < (lowTier ? 16 : 34); i++) { const x = (Q() * 2 - 1) * 380, z = (Q() * 2 - 1) * 380, w = 22 + Q() * 22, d = 22 + Q() * 22;
        if (Math.abs(x) - w / 2 < 74 || Math.abs(z) - d / 2 < 74) continue; if (inNatureZone(x, z, Math.max(w, d) / 2)) continue;
        if (cityLots.some(k => Math.abs(k.x - x) < (k.w + w) / 2 + 9 && Math.abs(k.z - z) < (k.d + d) / 2 + 9) || parks.some(k => Math.abs(k.x - x) < (k.w + w) / 2 + 8 && Math.abs(k.z - z) < (k.d + d) / 2 + 8)) continue;
        parks.push({ x, z, w, d }); K.box('granite', w + 0.5, 0.14, d + 0.5, x, yy + 0.07, z); K.box('paving', w, 0.16, d, x, yy + 0.08, z); lawnBox(K, w - 4, 0.19, d - 4, x, yy + 0.095, z, 1);
        if (!lowTier && Math.hypot(x, z) < 240) for (let j = 0; j < 2; j++) { const tx = x + (Q() - 0.5) * (w - 9), tz = z + (Q() - 0.5) * (d - 9); if (plant(treeKit(tx, tz), tx, yy + 0.19, tz, 7 + Q() * 4, Math.round(Q() * 9999), 1)) solids.circle(tx, tz, 0.22); } } }
    /* along the streets, wherever neither a block nor a landmark stands, the open paving becomes a small park: a kerbed lawn
       with a stone path across it and trees, so no stop looks out over an empty square */
    { const Q = rnd(7373), C0 = S.A + 7.5, C1 = 52.5, yy = Y;
      const taken = (x, z) => foot(x, z, 7.5) || inNatureZone(x, z, 4) || (Math.abs(x + 58) < 19 && Math.abs(z + 21.5) < 17) || (z < 0 && Math.abs(x) < 62) || cityLots.some(k => !k.mid && Math.abs(k.x - x) < k.w / 2 + 5 && Math.abs(k.z - z) < k.d / 2 + 5);
      for (const f of [(a, c) => [c, a, 1], (a, c) => [a, c, 0], (a, c) => [-a, c, 0]]) for (const sd of [-1, 1]) {
        let run = null; for (let a = S.R_OUT + 20; a <= 334; a += 3) { const ok = a < 331 && ![C0, 22, 32, 42, C1].some(c => { const p = f(a, sd * c); return taken(p[0], p[1]); });
          if (ok) { run = run || [a, a]; run[1] = a; continue; } if (!run) continue; const a0 = run[0] + 1, a1 = run[1] - 1; run = null; if (a1 - a0 < 10) continue;
          strip(f, 'granite', a0 - 0.2, a1 + 0.2, sd * (C0 - 0.2), sd * (C1 + 0.2), 0.11, yy); strip(f, 'lawn', a0, a1, sd * C0, sd * C1, 0.14, yy);
          const cm = (C0 + C1) / 2 + (Q() - 0.5) * 12; strip(f, 'paving', a0 - 0.2, a1 + 0.2, sd * (cm - 1.1), sd * (cm + 1.1), 0.155, yy);
          if (a1 - a0 > 26) { const am = (a0 + a1) / 2; strip(f, 'paving', am - 1.1, am + 1.1, sd * (C0 - 0.2), sd * (C1 + 0.2), 0.155, yy); }
          const n = Math.round((a1 - a0) * (lowTier ? 0.06 : 0.14)); for (let i = 0; i < n; i++) { const ta = a0 + 2 + Q() * (a1 - a0 - 4); let tc = C0 + 2 + Q() * (C1 - C0 - 4); if (Math.abs(tc - cm) < 2.6) tc = cm + 3; if (a1 - a0 > 26 && Math.abs(ta - (a0 + a1) / 2) < 2.6) continue; const p = f(ta, sd * tc); if (plant(treeKit(p[0], p[1]), p[0], yy + 0.14, p[1], 6.5 + Q() * 4.5, Math.round(Q() * 9999), tc > 24 || lowTier ? 1 : 0)) solids.circle(p[0], p[1], 0.22); } } } }
    /* either side of the Studio's approach, between the roundabout and its terrace: two lawns with trees */
    { const Q = rnd(8181); for (const sx of [-1, 1]) { const x0 = 12, x1 = 46, z0 = -50, z1 = -31, cx = sx * (x0 + x1) / 2, cz = (z0 + z1) / 2;
        K.box('granite', x1 - x0 + 0.4, 0.11, z1 - z0 + 0.4, cx, Y + 0.055, cz); lawnBox(K, x1 - x0, 0.14, z1 - z0, cx, Y + 0.07, cz); K.box('paving', x1 - x0 + 0.4, 0.155, 2.2, cx, Y + 0.0775, cz + 4);
        /* v208: the west lawn is the park (js/citylife.js: play area + jogging ring), so its
           random trees are not planted (the dice are still thrown, keeping the east lawn's
           trees exactly as they were); citylife plants two corner trees clear of the track */
        for (let i = 0; i < (lowTier ? 3 : 6); i++) { const tx = sx * (x0 + 3 + Q() * (x1 - x0 - 6)); let tz = z0 + 3 + Q() * (z1 - z0 - 6); if (Math.abs(tz - cz - 4) < 2.6) tz -= 5; const th = 7 + Q() * 4, ts = Math.round(Q() * 9999); if (sx > 0 && plant(treeKit(tx, tz), tx, Y + 0.14, tz, th, ts, lowTier ? 1 : 0)) solids.circle(tx, tz, 0.22); } } }
    noCast(K.done(root)); for (const t of TK.values()) t.done(root);
    for (const s of S.STOPS) { if (!s.fore || s.gate) continue; const K2 = kit(LM), w = s.w, d = s.d, zb = -d / 2 - 0.8, zl = -(L0 - 0.3 - (S.A + 5 + d / 2)) + 0.8;
      if (zb - zl < 3) continue; const x0 = -w / 2 - 4.5, x1 = w / 2 + 4.5, zc = (zb + zl) / 2, dz = zb - zl;
      lawnBox(K2, x1 - x0, 0.05, dz, 0, 0.025, zc);
      for (const [bw, bd, bx, bz] of [[x1 - x0 + 0.3, 0.15, 0, zb + 0.075], [x1 - x0 + 0.3, 0.15, 0, zl - 0.075], [0.15, dz, x0 - 0.075, zc], [0.15, dz, x1 + 0.075, zc]]) K2.box('granite', bw, 0.12, bd, bx, 0.06, bz);
      const n = lowTier ? 2 : Math.max(3, Math.round((x1 - x0) / 9));
      for (let i = 0; i < n; i++) { const x = x0 + 2 + (i + 0.5 + (R() - 0.5) * 0.5) * (x1 - x0 - 4) / n, z = zl + 1.6 + R() * Math.max(0.1, dz - 3.2);
        const wx = s.lm.x + Math.cos(s.lm.rot) * x + Math.sin(s.lm.rot) * z, wz = s.lm.z - Math.sin(s.lm.rot) * x + Math.cos(s.lm.rot) * z;
        if (plant(K2, x, 0.04, z, 6.5 + R() * 4, Math.round(R() * 9999), 1, wx, wz)) solids.circle(wx, wz, 0.22); }
      if (env.q && env.q.tier === 2) shrubs(K2, x0 + 0.6, zb - 1.4, x1 - 0.6, zb - 0.3, 0.04, Math.round(R() * 99) + 11, 0.8);
      noCast(K2.done(s.fore)); }
  }
  root.userData.treeSpots = treeSpots; root.userData.removedTrees = removedTrees;
  return root;
}

/* grass: a scan of real turf (Poly Haven "Leafy Grass", its fallen leaves recoloured to thatch), 2.2 m to a tile, with the
   slow light and dark patches every scanned surface gets, so a lawn is not one even carpet. Fetched after the start. */
/* the fringe of a lawn: upright cards of long grass blades, cut out, set along its four edges and leaning outward */
let _tuft = null;
function tuftMat(env) { if (_tuft) return _tuft;
  const W = 256, H = 64, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = rnd(41);
  for (let i = 0; i < 170; i++) { const x = R() * W, h = H * (0.3 + R() * R() * 0.68), lean = (R() - 0.5) * 16, w = 2.2 + R() * 2.6; g.fillStyle = 'hsl(' + (76 + R() * 22) + ',' + (34 + R() * 14) + '%,' + (17 + R() * 12) + '%)' /* v206 tufts deepen with the lawn */;
    for (const dx of [0, W, -W]) { g.beginPath(); g.moveTo(x + dx - w / 2, H); g.quadraticCurveTo(x + dx - w * 0.2 + lean * 0.35, H - h * 0.6, x + dx + lean, H - h); g.quadraticCurveTo(x + dx + w * 0.3 + lean * 0.35, H - h * 0.6, x + dx + w / 2, H); g.fill(); } }
  const im = g.getImageData(0, 0, W, H), px = im.data; for (let i = 0; i < px.length; i += 4) if (px[i + 3] < 10) { px[i] = 74; px[i + 1] = 98; px[i + 2] = 44; }
  const t = new THREE.DataTexture(new Uint8Array(px.buffer), W, H, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = env.aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  _tuft = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 1, metalness: 0, envMapIntensity: 0.3 });
  /* lit like the turf it stands in (its normals point up) on both faces */
  _tuft.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n\tnormal *= faceDirection;\n#endif'); };
  return _tuft; }
function tufts(cx, y, cz, w, d, seed, gap) {
  const R = rnd(seed), pos = [], nor = [], uv = [];
  for (const [ox, oz, dx, dz, len] of [[-w / 2, -d / 2, 1, 0, w], [w / 2, -d / 2, 0, 1, d], [w / 2, d / 2, -1, 0, w], [-w / 2, d / 2, 0, -1, d]]) {
    const nx = dz, nz = -dx;   /* outward */
    for (let t = R() * gap; t < len; t += gap * (0.6 + R() * 0.8)) { const cw = 0.26 + R() * 0.3, h = 0.07 + R() * 0.1, inn = -0.01 - R() * 0.05, out = 0.02 + R() * 0.07, yaw = (R() - 0.5) * 0.7, u0 = R(), u1 = u0 + cw / 0.9;
      const ax = dx * Math.cos(yaw) + nx * Math.sin(yaw), az = dz * Math.cos(yaw) + nz * Math.sin(yaw), bx = cx + ox + dx * t + nx * inn, bz = cz + oz + dz * t + nz * inn;
      const P = [[bx - ax * cw / 2, y - 0.01, bz - az * cw / 2, u0, 1], [bx + ax * cw / 2, y - 0.01, bz + az * cw / 2, u1, 1], [bx + ax * cw / 2 + nx * out, y + h, bz + az * cw / 2 + nz * out, u1, 0], [bx - ax * cw / 2 + nx * out, y + h, bz - az * cw / 2 + nz * out, u0, 0]];
      for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(P[i][0], P[i][1], P[i][2]); nor.push(0, 1, 0); uv.push(P[i][3], P[i][4]); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; }
let _lawn = null;
function lawnMat(env) { if (_lawn) return _lawn;
  _lawn = env.weather(new THREE.MeshStandardMaterial({ map: env.tex('leafy_grass_diff.jpg', true, 2.2), normalMap: env.tex('leafy_grass_nor.jpg', false, 2.2), normalScale: new THREE.Vector2(1.5, 1.5), color: 0x7f9c58 /* v206 deeper, less mint */, roughness: 0.95, metalness: 0, envMapIntensity: 0.3 }));
  /* a lawn is never one green: lusher and drier patches metres across, finer mottling within them, and the faint bands a mower leaves */
  { const base = _lawn.onBeforeCompile; _lawn.onBeforeCompile = (sh, r) => { base(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n\t{ float lp = mcwV( vMcwW.xz * 0.9 + 11.0 ), lq = mcwV( vMcwW.xz * 0.075 + 4.0 ), band = smoothstep( 0.46, 0.54, abs( fract( vMcwW.x / 2.6 ) - 0.5 ) * 2.0 );\n\tdiffuseColor.rgb *= mix( vec3( 1.02, 0.98, 0.72 ), vec3( 0.72, 0.92, 0.78 ), smoothstep( 0.25, 0.75, lq ) ) * ( 0.9 + 0.2 * lp ) * ( 0.965 + 0.07 * band ); }'); }; _lawn.customProgramCacheKey = () => 'mcw-lawn'; }
  return _lawn; }
