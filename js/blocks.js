/* Mind Curator World — the surrounding city. Every block is real geometry in scanned materials:
   glass set behind fins or between precast bands, concrete columns on the pavement, canopies, roof plant. */
import * as THREE from 'three';
import { merge } from './env.js';
import { SITE, boxM } from './city.js';


function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* glass does not come as a photo: it is a mirror of the sky, with each pane sitting a hair out of true like real units do */
function paneNormals(env, bay, floor) {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = rnd(9);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = 'rgb(' + Math.round(128 + (R() - 0.5) * 9) + ',' + Math.round(128 + (R() - 0.5) * 9) + ',255)'; g.fillRect(i * 64, j * 64, 64, 64); }
  return env.canvasTex(c, false, 1 / (4 * bay), 1 / (4 * floor));
}

export function buildBlocks(env, g, mats, KERB) {
  const S = SITE;
  const glass = (c, bay, fl, r) => new THREE.MeshStandardMaterial({ color: c, metalness: 1, roughness: r || 0.06, envMapIntensity: 1.2, normalMap: paneNormals(env, bay, fl), normalScale: new THREE.Vector2(0.35, 0.35) });
  const M = {
    glassA: glass(0x7d92a6, 1.5, 3.9), glassB: glass(0x8a9296, 1.8, 3.6), glassC: glass(0x8d877c, 1.35, 4.1), glassD: glass(0x6b7f8c, 3, 3.6, 0.09),
    lobby: new THREE.MeshStandardMaterial({ color: 0x56616a, metalness: 1, roughness: 0.05, envMapIntensity: 1.3 }),
    alu: new THREE.MeshStandardMaterial({ color: 0xb4b8bc, metalness: 1, roughness: 0.38 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x3b3e44, metalness: 0.7, roughness: 0.45 }),
    panels: env.pbr('concrete_panels', 3.6, { metalness: 0 }), wall: env.pbr('concrete_wall_008', 3.2, { metalness: 0 }),
    plate: env.pbr('metal_plate_02', 3), tiles: env.pbr('rectangular_facade_tiles', 2.4, { metalness: 0 }),
    timber: env.pbr('brown_planks_09', 2.2, { metalness: 0 }), stone: env.pbr('marble_01', 3, { metalness: 0 }), granite: mats.granite
  };
  M.plate.color.set(0x8d9094);
  const P = {}; for (const k in M) P[k] = [];
  const box = (k, w, h, d, x, y, z) => { const b = boxM(w, h, d); b.translate(x, y, z); P[k].push(b); };
  /* walk the outline of a w x d rectangle; cb(dx, dz, alongX) */
  const perim = (w, d, step, cb) => {
    const nx = Math.max(1, Math.round(w / step)), nz = Math.max(1, Math.round(d / step));
    for (let i = 0; i <= nx; i++) { cb(-w / 2 + i * w / nx, d / 2, true); cb(-w / 2 + i * w / nx, -d / 2, true); }
    for (let i = 1; i < nz; i++) { cb(w / 2, -d / 2 + i * d / nz, false); cb(-w / 2, -d / 2 + i * d / nz, false); }
  };

  const R = rnd(2026), lots = [];
  const row = (fx, a0, a1, side, depthMin) => { let a = a0; while (a < a1) { const w = 22 + R() * 26, d = depthMin + R() * 14, set = 5 + R() * 4; const c = fx(a + w / 2, side * (S.A + set + d / 2)); lots.push({ x: c[0], z: c[1], w: c[2] ? d : w, d: c[2] ? w : d, dist: a, face: c[2] ? [-Math.sign(c[0]), 0] : [0, -Math.sign(c[1])] }); a += w + 5 + R() * 9; } };
  for (const s of [-1, 1]) row((a, c) => [c, a, 1], S.R_OUT + 16, 320, s, 20);
  row((a, c) => [a, c, 0], S.R_OUT + 16, 320, 1, 20); row((a, c) => [-a, c, 0], S.R_OUT + 16, 320, 1, 20);
  row((a, c) => [a, c, 0], S.R_OUT + 62, 320, -1, 22); row((a, c) => [-a, c, 0], S.R_OUT + 62, 320, -1, 22);
  for (let i = 0; i < 46; i++) { const an = R() * Math.PI * 2, rr = 360 + R() * 520, x = Math.cos(an) * rr, z = Math.sin(an) * rr; if (Math.abs(x) < 60 && z < 0 && z > -300) continue; lots.push({ x, z, w: 26 + R() * 30, d: 26 + R() * 30, dist: rr, far: 1, face: [0, 1] }); }
  const kept = [];
  for (const l of lots) { if (Math.abs(l.x) < S.A + 4 || Math.abs(l.z) < S.A + 4) continue; if (S.STOPS.some(t => t.lm && Math.abs(l.x - t.lm.x) < 44 + l.w / 2 && Math.abs(l.z - t.lm.z) < 44 + l.d / 2)) continue; if (kept.some(k => Math.abs(k.x - l.x) < (k.w + l.w) / 2 + 3 && Math.abs(k.z - l.z) < (k.d + l.d) / 2 + 3)) continue; kept.push(l); }

  const BH = 5.4;
  kept.forEach((l, n) => {
    let t = Math.floor(R() * 6); const x = l.x, z = l.z, y0 = KERB, yb = y0 + BH;
    let floors = l.far ? 14 + Math.floor(R() * 22) : Math.max(4, Math.round(4 + (l.dist / 320) * 9 + R() * 5));
    if (t === 3 && (l.far || floors > 8)) t = 0;
    const fh = [3.9, 3.6, 4.1, 3.6, 3.6, 3.8][t], bay = [1.5, 5.4, 1.35, 0.55, 2.7, 7.6][t];
    const w = Math.round(l.w / 2.7) * 2.7, d = Math.round(l.d / 2.7) * 2.7, H = floors * fh, top = yb + H, near = !l.far;

    /* street level: a recessed glass lobby behind columns, a canopy over the door */
    const colK = t === 5 ? 'dark' : t === 4 ? 'tiles' : t === 0 || t === 2 ? 'granite' : 'wall';
    box('lobby', w - 2.6, BH, d - 2.6, x, y0 + BH / 2, z);
    if (near) {
      perim(w - 0.9, d - 0.9, 5.4, (dx, dz) => box(colK, 0.8, BH, 0.8, x + dx, y0 + BH / 2, z + dz));
      perim(w - 2.6, d - 2.6, 2.7, (dx, dz, ax) => box('dark', ax ? 0.07 : 0.14, BH, ax ? 0.14 : 0.07, x + dx, y0 + BH / 2, z + dz));
      box('dark', w - 2.5, 0.12, d - 2.5, x, y0 + 3.2, z);
      const fx = l.face[0], fz = l.face[1], cw = 8.1;
      box('dark', fx ? 3.4 : cw, 0.22, fx ? cw : 3.4, x + fx * (w / 2 + 0.6), y0 + 3.5, z + fz * (d / 2 + 0.6));
      box('granite', fx ? 2.2 : cw, 0.04, fx ? cw : 2.2, x + fx * (w / 2 + 0.4), y0 + 0.02, z + fz * (d / 2 + 0.4));
    } else box(colK, w, 1, d, x, y0 + BH - 0.5, z);

    if (t === 0 || t === 2) {
      /* curtain wall: glass, slab edges, fins standing proud of the glass */
      const gk = t === 0 ? 'glassA' : 'glassC', fk = t === 0 ? 'alu' : 'dark', fd = t === 0 ? 0.42 : 0.2;
      box(gk, w, H, d, x, yb + H / 2, z);
      for (let f = 0; f <= floors; f++) box('dark', w + 0.14, f === 0 ? 0.7 : 0.26, d + 0.14, x, yb + f * fh, z);
      if (near) perim(w, d, bay, (dx, dz, ax) => { const o = fd / 2 + 0.04; box(fk, ax ? 0.07 : fd, H, ax ? fd : 0.07, x + dx + (ax ? 0 : Math.sign(dx) * o), yb + H / 2, z + dz + (ax ? Math.sign(dz) * o : 0)); });
      box('dark', w + 0.3, 1.1, d + 0.3, x, top + 0.55, z);
    } else if (t === 3) {
      /* timber screen: boards on edge in front of the glass, concrete floor plates running through */
      box('glassD', w - 1.2, H, d - 1.2, x, yb + H / 2, z);
      for (let f = 0; f <= floors; f++) box('wall', w, 0.36, d, x, yb + f * fh + (f === floors ? 0 : 0.18), z);
      perim(w - 0.36, d - 0.36, bay, (dx, dz, ax) => box('timber', ax ? 0.09 : 0.3, H, ax ? 0.3 : 0.09, x + dx, yb + H / 2, z + dz));
    } else {
      /* solid bands and piers with the glazing set back between them */
      const k = t === 1 ? 'panels' : t === 4 ? 'tiles' : 'plate', gk = t === 5 ? 'glassC' : 'glassB', band = t === 5 ? 1.0 : 1.35, pier = t === 4 ? 1.2 : t === 5 ? 0.5 : 0.8;
      box(gk, w - 0.8, H, d - 0.8, x, yb + H / 2, z);
      for (let f = 0; f <= floors; f++) { const bh = f === floors ? 1.5 : band; box(k, w, bh, d, x, yb + f * fh + bh / 2 - (f === 0 ? 0.25 : 0), z); }
      if (near) perim(w - pier, d - pier, bay, (dx, dz) => box(k, pier, H, pier, x + dx, yb + H / 2, z + dz));
      else for (const [px, pz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(k, 2.7, H, 2.7, x + px * (w / 2 - 1.35), yb + H / 2, z + pz * (d / 2 - 1.35));
      if (near && t === 5) perim(w - 0.8, d - 0.8, 1.9, (dx, dz, ax) => box('dark', ax ? 0.06 : 0.12, H, ax ? 0.12 : 0.06, x + dx, yb + H / 2, z + dz));
    }
    /* roof: plant behind a louvred screen */
    if (near) { const pw = Math.min(w - 5, 6 + R() * 8), pd = Math.min(d - 5, 5 + R() * 5); box('plate', pw, 2.8, pd, x + (R() - 0.5) * (w - pw - 3), top + 1.4 + (t === 0 || t === 2 ? 1.1 : 1.5), z + (R() - 0.5) * (d - pd - 3)); }
    else if (R() < 0.5) box(t === 0 || t === 2 ? 'dark' : 'wall', w * 0.5, 6 + R() * 8, d * 0.5, x, top + 4, z);
  });

  for (const k in P) { if (!P[k].length) continue; const m = new THREE.Mesh(merge(P[k]), M[k]); m.castShadow = k !== 'lobby'; m.receiveShadow = true; g.add(m); }
  return M;
}
