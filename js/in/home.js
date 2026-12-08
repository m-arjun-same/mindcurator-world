/* Mind Curator World — inside the home (js/home.js, same local metres). Three rooms off one plan:
   the big room (kitchen along the back wall, a table for two, a sofa by the front window), the bedroom at the front on
   the right, the bathroom behind it. What is done here (cooking, washing, sleeping) is in js/npc/at/home.js; the spots it
   needs are in SPOT below. */
import * as THREE from 'three';
import { kit } from '../kit.js';
import { furniture, fittings, roomMats, settle, room, noSun } from '../inkit.js';
import { H } from '../home.js';

const fy = H.F + 0.02;
export const SPOT = { fy,
  counter: fy + 0.92, coffee: [-4.65, -3.98], hob: [-1.55, -3.95], sink: [-3.2, -3.93],
  basin: [3.1, -0.86], tap: [3.1, -0.74], basinTop: fy + 0.86, wash: [3.1, -1.36],
  shower: { x0: 4.02, x1: 5.24, z0: -4.24, z1: -3.02, head: [5.02, fy + 2.06, -3.63] },
  bed: { top: fy + 0.56, head: [4.9, 1.15], foot: [3.2, 1.15], side: [3.9, 2.3] }, bedside: [4.97, fy + 0.462, 2.15] };

/* a house plant in a pot: a rosette of stalked leaves, the inner ones upright, the outer ones arching over; (x, y, z) is the middle of the pot's rim */
function potPlant(K, x, y, z, s, seed, n = 15) {
  let q = seed * 7919 + 13; const R = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; };
  K.cyl('soil', 0.27 * s, 0.27 * s, 0.004, x, y - 0.006, z, 14);
  for (let i = 0; i < n; i++) { const f = i / (n - 1), tilt = 0.12 + f * 1.05 + (R() - 0.5) * 0.2, yaw = i * 2.39996 + R() * 0.5, L = s * (0.55 - f * 0.22 + R() * 0.12), lw = s * (0.2 + R() * 0.07), ll = s * (0.38 + R() * 0.14);
    const st = new THREE.CylinderGeometry(0.02 * s, 0.028 * s, L, 5); st.translate(0, L / 2, 0);
    const lf = new THREE.SphereGeometry(1, 10, 8); lf.scale(lw, ll, 0.012 * s + 0.004);
    { const p = lf.attributes.position; for (let j = 0; j < p.count; j++) { const u = p.getY(j) / ll, v = p.getX(j) / lw; p.setX(j, p.getX(j) * (1 - 0.35 * Math.max(0, u)) ); p.setZ(j, p.getZ(j) + 0.1 * s * (v * v) - 0.14 * s * (u + 1) * (u + 1) * 0.5); } lf.computeVertexNormals(); }
    lf.translate(0, ll * 0.9, 0); lf.rotateX(-(0.25 + f * 0.5 + R() * 0.2)); lf.translate(0, L, 0);
    for (const g of [st, lf]) { g.rotateX(-tilt); g.rotateY(yaw); g.translate(x + (R() - 0.5) * 0.02 * s, y - 0.01, z + (R() - 0.5) * 0.02 * s); }
    K.add('plant', st); K.add(i % 3 === 1 ? 'plant2' : 'plant', lf); }
}

export default async function ({ env, manager, M: M0 }, host) {
  const G = new THREE.Group(), seats = [], PI = Math.PI, C = H.C;
  const { M, own, mk } = roomMats(M0, ({ std, tint }) => ({
    oakP: tint(M0.oak, 0xd9c7a8, 0.3), linen: std({ color: 0x8b8f8a, roughness: 0.96 }), cab: std({ color: 0x59625c, roughness: 0.62 }), cabL: std({ color: 0xe4e1d9, roughness: 0.6 }),
    worktop: tint(M0.stone, 0xe9e6df, 0.5, { roughness: 0.3 }), chrome: std({ color: 0xd4d7da, metalness: 1, roughness: 0.14 }), inox: std({ color: 0xa9adb1, metalness: 1, roughness: 0.34 }),
    enamel: std({ color: 0xf3f2ee, roughness: 0.16, metalness: 0.02, side: THREE.DoubleSide }), tileW: std({ color: 0xe8e9e6, roughness: 0.28 }), grout: std({ color: 0xb9bbb8, roughness: 0.9 }),
    frost: std({ color: 0xe6ecee, roughness: 0.6, transparent: true, opacity: 0.8, side: THREE.DoubleSide }), mirror: std({ color: 0xdfe5e8, metalness: 1, roughness: 0.03, envMapIntensity: 1.4 }),
    duvet: std({ color: 0xdcd8cf, roughness: 0.95 }), sheet: std({ color: 0xf1efe9, roughness: 0.9 }), throwB: std({ color: 0x4d5f6b, roughness: 0.95 }), towel: std({ color: 0x7c8f95, roughness: 1 }),
    wallP: std({ color: 0xefebe3, roughness: 0.94 }), skirt: std({ color: 0xf5f3ee, roughness: 0.55 }), curtain: std({ color: 0xa9a294, roughness: 1, side: THREE.DoubleSide }), blind: std({ color: 0xe9e5db, roughness: 0.9 }),
    tileF: std({ color: 0x9a9d9c, roughness: 0.9 }), mat: std({ color: 0xcfcabf, roughness: 1 }), tray: std({ color: 0xeeeeea, roughness: 0.3 }), hobG: std({ color: 0x0d0e10, roughness: 0.08, metalness: 0.4 }), plant: std({ color: 0x35612f, roughness: 0.5 }), plant2: std({ color: 0x5b8a3c, roughness: 0.5 }), soil: std({ color: 0x2a211a, roughness: 1 }), pot: std({ color: 0xb9735a, roughness: 0.85 })
  }));
  own.forEach(noSun);
  const K = kit(M), L = fittings(env, K, G, mk);
  const F = furniture(K, seats, { fabric: 'linen', base: 'steel', wood: 'oakP', leg: 'steel', hide: 'hide' });
  const x0 = H.x0 + H.T, x1 = H.x1 - H.T, z0 = H.z0 + H.T, z1 = H.z1 - H.T, xi = H.xi, zi = H.zi;

  /* ================= the kitchen: a run of units along the back wall ================= */
  { const zc = z0 + 0.3, a = x0 + 0.02, b = -0.72, top = fy + 0.9;
    K.box('gap', b - a, 0.1, 0.5, (a + b) / 2, fy + 0.05, zc - 0.03);
    const n = 7, w = (b - a) / n;
    for (let i = 0; i < n; i++) { const cx = a + w * (i + 0.5); K.box('cab', w - 0.006, 0.78, 0.58, cx, fy + 0.1 + 0.39, zc);
      if (i === 4) { for (const j of [0, 1, 2]) { K.box('cab', w - 0.012, 0.252, 0.02, cx, fy + 0.1 + 0.13 + j * 0.26, zc + 0.3); K.box('inox', w * 0.5, 0.012, 0.012, cx, fy + 0.3 + j * 0.26, zc + 0.318); } }
      else { K.box('cab', w - 0.012, 0.772, 0.02, cx, fy + 0.1 + 0.39, zc + 0.3); K.box('inox', 0.012, 0.16, 0.012, cx + (i % 2 ? -1 : 1) * (w / 2 - 0.05), fy + 0.74, zc + 0.318); } }
    K.rbox('worktop', b - a + 0.02, 0.04, 0.63, (a + b) / 2, top, zc + 0.015, 0.008);
    K.box('tileW', b - a, 0.5, 0.012, (a + b) / 2, top + 0.27, z0 + 0.008);
    /* the sink under the window: a steel bowl let into the top, a swan-neck tap */
    { const [sx, sz] = SPOT.sink; K.box('inox', 0.5, 0.012, 0.4, sx, top + 0.022, sz); K.box('gap', 0.44, 0.004, 0.34, sx, top + 0.029, sz); K.box('inox', 0.36, 0.006, 0.26, sx, top + 0.031, sz);
      K.cyl('chrome', 0.014, 0.016, 0.26, sx, top + 0.15, sz - 0.24, 12); const g = new THREE.TorusGeometry(0.07, 0.012, 8, 16, PI); g.rotateY(PI / 2); g.translate(sx, top + 0.28, sz - 0.17); K.add('chrome', g);
      K.cyl('chrome', 0.012, 0.012, 0.05, sx, top + 0.255, sz - 0.1, 10); K.cyl('chrome', 0.008, 0.008, 0.07, sx + 0.06, top + 0.06, sz - 0.24, 8);
      K.cyl('cabL', 0.03, 0.03, 0.15, sx + 0.33, top + 0.095, sz - 0.2, 14); K.cyl('inox', 0.012, 0.03, 0.03, sx + 0.33, top + 0.185, sz - 0.2, 10); }
    /* the hob: a sheet of black glass with four rings, a steel hood over it, the oven under it */
    { const [hx, hz] = SPOT.hob; K.box('hobG', 0.6, 0.008, 0.5, hx, top + 0.024, hz + 0.03); for (const [dx, dz, r] of [[-0.14, -0.1, 0.085], [0.15, -0.1, 0.07], [-0.14, 0.14, 0.07], [0.15, 0.14, 0.095]]) { const g = new THREE.RingGeometry(r - 0.004, r, 32); g.rotateX(-PI / 2); g.translate(hx + dx, top + 0.0292, hz + 0.03 + dz); K.add('inox', g); }
      K.box('inox', 0.6, 0.06, 0.48, hx, fy + 1.62, z0 + 0.25); K.box('inox', 0.26, 0.74, 0.24, hx, fy + 2.02, z0 + 0.13); K.box('lamp', 0.3, 0.006, 0.05, hx, fy + 1.588, z0 + 0.3);
      K.box('hobG', 0.56, 0.44, 0.012, hx, fy + 0.56, zc + 0.316); K.box('inox', 0.5, 0.016, 0.02, hx, fy + 0.83, zc + 0.335); K.box('inox', 0.58, 0.07, 0.014, hx, fy + 0.855, zc + 0.314); }
    /* wall units either side of the window and the hood */
    for (const [a2, b2] of [[x0 + 0.02, -4.42], [-1.2, b]]) { const nn = Math.max(1, Math.round((b2 - a2) / 0.6)), ww = (b2 - a2) / nn; for (let i = 0; i < nn; i++) { K.box('cabL', ww - 0.006, 0.72, 0.32, a2 + ww * (i + 0.5), fy + 1.86, z0 + 0.16); K.box('inox', 0.012, 0.14, 0.012, a2 + ww * (i + 0.5) + (ww / 2 - 0.05), fy + 1.6, z0 + 0.328); } }
    /* on the top: a kettle, a jar of spoons, a board, two tins */
    { const kx = -2.35, kz = zc - 0.02;
      /* the kettle: a brushed-steel body that narrows to the lid, a black base and handle, a short spout */
      { const pr = [[0, 0.02], [0.078, 0.02], [0.088, 0.035], [0.086, 0.11], [0.07, 0.165], [0.05, 0.185], [0, 0.19]].map((q) => new THREE.Vector2(q[0], q[1])); const g = new THREE.LatheGeometry(pr, 28); g.translate(kx, top + 0.02, kz); K.add('inox', g);
        K.cyl('gap', 0.09, 0.092, 0.022, kx, top + 0.031, kz, 28); K.cyl('gap', 0.05, 0.052, 0.012, kx, top + 0.212, kz, 20); { const g2 = new THREE.SphereGeometry(0.014, 12, 8); g2.translate(kx, top + 0.228, kz); K.add('gap', g2); }
        { const g2 = new THREE.CylinderGeometry(0.011, 0.02, 0.085, 12); g2.rotateZ(0.95); g2.translate(kx - 0.1, top + 0.165, kz); K.add('inox', g2); }
        { const g2 = new THREE.TorusGeometry(0.062, 0.011, 8, 20, PI * 1.05); g2.rotateZ(-PI * 0.52); g2.translate(kx + 0.085, top + 0.125, kz); K.add('gap', g2); } }
      K.cyl('pot', 0.05, 0.045, 0.13, -0.95, top + 0.085, zc - 0.1, 16); for (const [dx, dz, t] of [[0.01, 0, 0.1], [-0.015, 0.012, -0.12], [0.0, -0.015, 0.02]]) { const g2 = new THREE.CylinderGeometry(0.006, 0.006, 0.26, 6); g2.rotateZ(t); g2.translate(-0.95 + dx, top + 0.2, zc - 0.1 + dz); K.add('oakP', g2); }
      { const g2 = new THREE.BoxGeometry(0.42, 0.018, 0.28); g2.rotateX(-1.25); g2.translate(-3.95, top + 0.16, z0 + 0.07); K.add('oakP', g2); }
      K.cyl('cabL', 0.05, 0.05, 0.14, -4.15, top + 0.09, zc - 0.12, 16); K.cyl('cab', 0.05, 0.05, 0.11, -4.03, top + 0.075, zc - 0.1, 16); }
    /* the fridge: tall, brushed steel, at the end of the run */
    { const fx = b + 0.4; K.rbox('inox', 0.68, 1.86, 0.64, fx, fy + 0.93, zc + 0.02, 0.012); K.box('gap', 0.66, 0.006, 0.02, fx, fy + 1.2, zc + 0.343); for (const [y, h] of [[1.55, 0.5], [0.8, 0.6]]) K.box('chrome', 0.014, h, 0.02, fx - 0.27, fy + y, zc + 0.36); }
    L.pool(-2.9, fy + 0.925, zc + 0.02, 4.0, 0.7); }

  /* ================= the table for two ================= */
  { const tx = -3.1, tz = -1.5; F.table(tx, fy, tz, 1.15, 0.78); F.seat(tx, fy, tz - 0.56, 0); F.seat(tx, fy, tz + 0.56, PI); L.pendant(tx, fy + C - 0.02, tz, C - 1.72, 0.2); L.pool(tx, fy + 0.76, tz, 1.5, 1.1);
    K.cyl('pot', 0.05, 0.038, 0.09, tx + 0.46, fy + 0.785, tz, 16); potPlant(K, tx + 0.46, fy + 0.83, tz, 0.13, 3, 12);   /* at the end of the table, clear of both plates */ }

  /* ================= the sitting corner ================= */
  { K.box('rugL', 2.9, 0.012, 2.1, -3.75, fy + 0.006, 1.25); F.sofa(-3.75, fy, 2.22, 2.2, PI); F.low(-3.75, fy, 0.95, 1.0, 0.55); L.books(-3.95, fy + 0.385, 0.95, 3, 2); K.cyl('cup', 0.04, 0.032, 0.075, -3.45, fy + 0.422, 1.02, 16);
    F.chair(-1.75, fy, 1.3, -PI / 2);
    /* the shelf on the wall between the two inner doors */
    const sx = xi - 0.06 - 0.16; for (const y of [0.42, 0.84, 1.26, 1.68]) K.box('oakP', 0.3, 0.03, 1.5, sx, fy + y, -0.1, 'z'); for (const z of [-0.84, 0.64]) K.box('oakP', 0.3, 1.72, 0.03, sx, fy + 0.86, z);
    let s = 7; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (const y of [0.435, 0.855, 1.275]) { let z = -0.8; while (z < 0.5) { const t = 0.022 + r() * 0.03, h = 0.2 + r() * 0.1; if (r() < 0.14) { z += 0.12; continue; } K.box(r() < 0.5 ? 'paper' : r() < 0.5 ? 'gap' : r() < 0.5 ? 'throwB' : 'pot', 0.17 + r() * 0.05, h, t, sx + 0.02, fy + y + h / 2, z + t / 2); z += t + 0.003; } }
    K.cyl('pot', 0.08, 0.06, 0.13, sx, fy + 1.76, 0.25, 16); potPlant(K, sx, fy + 1.825, 0.25, 0.27, 5, 18);
    L.pendant(-3.75, fy + C - 0.02, 1.0, C - 1.9, 0.24); L.pool(-3.75, fy + 0.03, 1.2, 2.6, 2.0);
    K.box('oakP', 0.7, 0.07, 0.02, -0.2, fy + 1.62, z1 - 0.012); for (const d of [-0.24, 0, 0.24]) K.cyl('inox', 0.008, 0.008, 0.05, -0.2 + d, fy + 1.61, z1 - 0.04, 8); K.box('mat', 0.9, 0.012, 0.55, H.door[0], fy + 0.006, z1 - 0.45); }

  /* ================= the bedroom ================= */
  { const b = SPOT.bed, bx = (b.head[0] + b.foot[0]) / 2 + 0.08, bz = b.head[1], bw = 1.55, bl = 2.02;
    K.box('rugL', 2.6, 0.012, 2.5, bx - 0.5, fy + 0.006, bz);
    K.box('oakP', bl + 0.06, 0.2, bw + 0.06, bx, fy + 0.2, bz, 'x'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box('oakP', 0.06, 0.1, 0.06, bx + sx * (bl / 2 - 0.05), fy + 0.05, bz + sz * (bw / 2 - 0.05));
    K.box('oakP', 0.05, 0.95, bw + 0.2, x1 - 0.03, fy + 0.6, bz, 'z');
    K.rbox('sheet', bl, 0.22, bw, bx, fy + 0.41, bz, 0.05);
    K.rbox('duvet', bl * 0.6, 0.06, bw + 0.08, bx - bl * 0.2, fy + 0.53, bz, 0.03); K.rbox('throwB', 0.5, 0.03, bw + 0.1, bx - bl / 2 + 0.3, fy + 0.57, bz, 0.012);
    for (const sg of [-1, 1]) { const g = new THREE.SphereGeometry(1, 16, 10); g.scale(0.2, 0.06, 0.32); g.translate(x1 - 0.3, fy + 0.56, bz + sg * 0.38); K.add('sheet', g); }
    for (const sg of [-1, 1]) { const z = bz + sg * (bw / 2 + 0.34); K.box('oakP', 0.4, 0.46, 0.5, x1 - 0.24, fy + 0.23, z); K.box('gap', 0.36, 0.006, 0.01, x1 - 0.445, fy + 0.3, z);
      { const lx = x1 - 0.13, lz = z + sg * 0.15; K.cyl('inox', 0.05, 0.06, 0.012, lx, fy + 0.466, lz, 14); K.cyl('inox', 0.006, 0.006, 0.2, lx, fy + 0.57, lz, 6); K.cyl('shade', 0.07, 0.1, 0.14, lx, fy + 0.72, lz, 20); K.cyl('lamp', 0.06, 0.06, 0.005, lx, fy + 0.652, lz, 14); } L.pool(x1 - 0.24, fy + 0.47, z, 0.7, 0.7); }
    /* the wardrobe on the wall behind the bathroom */
    { const a = xi + 0.1, c = xi + 1.9, n = 3, w = (c - a) / n; for (let i = 0; i < n; i++) { K.box('cabL', w - 0.006, 2.1, 0.56, a + w * (i + 0.5), fy + 1.05, zi + 0.06 + 0.29); K.box('inox', 0.012, 0.22, 0.012, a + w * (i + 0.5) + (w / 2 - 0.05), fy + 1.05, zi + 0.06 + 0.58); } }
    L.pendant(bx - 0.6, fy + C - 0.02, bz, 0.5, 0.22); }

  /* ================= the bathroom ================= */
  { const S = SPOT.shower;
    K.box('tileW', x1 - xi - 0.07, 2.1, 0.012, (xi + x1) / 2 + 0.03, fy + 1.05, z0 + 0.007); K.box('tileW', 0.012, 2.1, zi - z0 - 0.07, x1 - 0.007, fy + 1.05, (z0 + zi) / 2 - 0.03); K.box('tileW', x1 - xi - 0.07, 1.25, 0.012, (xi + x1) / 2 + 0.03, fy + 0.625, zi - 0.067);
    for (let y = 0.3; y < 2.1; y += 0.3) { K.box('grout', x1 - xi - 0.07, 0.004, 0.002, (xi + x1) / 2 + 0.03, fy + y, z0 + 0.0142); K.box('grout', 0.002, 0.004, zi - z0 - 0.07, x1 - 0.0142, fy + y, (z0 + zi) / 2 - 0.03); }
    for (let x = xi + 0.4; x < x1; x += 0.6) K.box('grout', 0.004, 2.1, 0.002, x, fy + 1.05, z0 + 0.0142); for (let z = z0 + 0.4; z < zi; z += 0.6) K.box('grout', 0.002, 2.1, 0.004, x1 - 0.0142, fy + 1.05, z);
    /* the shower: a low tray, a frosted screen with a steel edge, a fixed head on an arm, a mixer, a drain */
    K.box('tray', S.x1 - S.x0, 0.035, S.z1 - S.z0, (S.x0 + S.x1) / 2, fy + 0.0175, (S.z0 + S.z1) / 2); K.cyl('inox', 0.045, 0.045, 0.004, (S.x0 + S.x1) / 2, fy + 0.037, (S.z0 + S.z1) / 2, 18);
    K.box('frost', 0.012, 1.98, S.z1 - S.z0, S.x0, fy + 0.035 + 0.99, (S.z0 + S.z1) / 2); K.box('frost', 0.5, 1.98, 0.012, S.x1 - 0.25, fy + 0.035 + 0.99, S.z1);
    K.box('chrome', 0.02, 2.0, 0.02, S.x0, fy + 1.03, S.z1); K.box('chrome', 0.02, 0.02, S.z1 - S.z0, S.x0, fy + 2.03, (S.z0 + S.z1) / 2); K.box('chrome', 0.5, 0.02, 0.02, S.x1 - 0.25, fy + 2.03, S.z1); K.box('chrome', 0.02, 2.0, 0.02, S.x1 - 0.5, fy + 1.03, S.z1);
    { const [hx, hy, hz] = S.head; const g = new THREE.CylinderGeometry(0.011, 0.011, x1 - hx, 10); g.rotateZ(PI / 2); g.translate((hx + x1) / 2, hy + 0.03, hz); K.add('chrome', g); K.cyl('chrome', 0.1, 0.1, 0.012, hx, hy, hz, 28); K.cyl('chrome', 0.012, 0.012, 0.04, hx, hy + 0.02, hz, 10);
      K.box('chrome', 0.02, 0.1, 0.16, x1 - 0.022, fy + 1.15, hz); { const g2 = new THREE.CylinderGeometry(0.02, 0.02, 0.06, 12); g2.rotateZ(PI / 2); g2.translate(x1 - 0.06, fy + 1.15, hz); K.add('chrome', g2); }
      K.box('inox', 0.1, 0.02, 0.3, x1 - 0.062, fy + 1.0, S.z0 + 0.25); K.cyl('cabL', 0.028, 0.028, 0.16, x1 - 0.06, fy + 1.09, S.z0 + 0.18, 12); K.cyl('throwB', 0.028, 0.028, 0.13, x1 - 0.06, fy + 1.075, S.z0 + 0.3, 12); }
    K.box('mat', 0.75, 0.014, 0.5, (S.x0 + S.x1) / 2 - 0.2, fy + 0.007, S.z1 + 0.45);
    /* the basin: a white bowl on an oak unit, a mirror over it, a light over that */
    { const [bx, bz] = SPOT.basin, top = SPOT.basinTop; K.box('oakP', 1.0, 0.5, 0.46, bx, top - 0.29, zi - 0.06 - 0.23, 'x'); K.box('gap', 0.96, 0.006, 0.01, bx, top - 0.29, zi - 0.06 - 0.462); K.rbox('worktop', 1.04, 0.04, 0.5, bx, top - 0.02, zi - 0.06 - 0.25, 0.008);
      { const g = new THREE.CylinderGeometry(0.21, 0.15, 0.12, 32, 1, true); g.translate(bx, top + 0.06, bz); K.add('enamel', g);
        const g3 = new THREE.CircleGeometry(0.15, 32); g3.rotateX(-PI / 2); g3.translate(bx, top + 0.004, bz); K.add('enamel', g3); const g4 = new THREE.TorusGeometry(0.21, 0.008, 8, 40); g4.rotateX(PI / 2); g4.translate(bx, top + 0.12, bz); K.add('enamel', g4); K.cyl('chrome', 0.02, 0.02, 0.004, bx, top + 0.007, bz, 14); }
      const [tx, tz] = SPOT.tap; K.cyl('chrome', 0.016, 0.02, 0.25, tx, top + 0.125, tz + 0.06, 12); { const g = new THREE.CylinderGeometry(0.011, 0.011, 0.17, 10); g.rotateX(PI / 2); g.translate(tx, top + 0.235, tz - 0.02); K.add('chrome', g); } K.cyl('chrome', 0.011, 0.011, 0.03, tx, top + 0.222, tz - 0.1, 10); K.box('chrome', 0.07, 0.012, 0.018, tx, top + 0.262, tz + 0.06);
      K.cyl('cabL', 0.028, 0.028, 0.13, bx + 0.36, top + 0.065, zi - 0.2, 12); K.cyl('inox', 0.01, 0.026, 0.03, bx + 0.36, top + 0.145, zi - 0.2, 8);
      K.box('oakP', 0.84, 0.99, 0.006, bx, fy + 1.62, zi - 0.064); K.box('mirror', 0.8, 0.95, 0.008, bx, fy + 1.62, zi - 0.07);
      /* what the mirror shows: the tiled wall behind you, the ceiling and its light, the shower screen to one side, all a little soft */
      { const c = document.createElement('canvas'); c.width = 320; c.height = 380; const g = c.getContext('2d'), W = 320, Hh = 380;
        const wg = g.createLinearGradient(0, 0, 0, Hh); wg.addColorStop(0, '#f1eee7'); wg.addColorStop(0.16, '#e9e6de'); wg.addColorStop(0.2, '#dfe1dd'); wg.addColorStop(1, '#c4c8c5'); g.fillStyle = wg; g.fillRect(0, 0, W, Hh);
        g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, W, 34); const cg = g.createRadialGradient(150, 20, 2, 150, 20, 90); cg.addColorStop(0, 'rgba(255,246,226,0.95)'); cg.addColorStop(1, 'rgba(255,246,226,0)'); g.fillStyle = cg; g.fillRect(0, 0, W, 110);   /* ceiling and its lamp */
        g.strokeStyle = 'rgba(150,154,150,0.5)'; g.lineWidth = 1; for (let y = 70; y < Hh; y += 62) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } for (let x = 30; x < W; x += 124) { g.beginPath(); g.moveTo(x, 70); g.lineTo(x, Hh); g.stroke(); }   /* tile joints */
        const sg = g.createLinearGradient(0, 0, 96, 0); sg.addColorStop(0, 'rgba(226,234,236,0.92)'); sg.addColorStop(0.9, 'rgba(214,224,227,0.8)'); sg.addColorStop(1, 'rgba(170,176,178,0.9)'); g.fillStyle = sg; g.fillRect(0, 44, 96, Hh);       /* the frosted screen */
        g.fillStyle = 'rgba(190,194,196,0.9)'; g.fillRect(94, 44, 3, Hh); g.fillRect(0, 42, 97, 3);
        g.fillStyle = 'rgba(232,232,228,0.9)'; g.beginPath(); g.ellipse(250, 372, 34, 40, 0, 0, 7); g.fill();                                                    /* the cistern, low down */
        const vg = g.createRadialGradient(W / 2, Hh / 2, 120, W / 2, Hh / 2, 260); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,24,26,0.22)'); g.fillStyle = vg; g.fillRect(0, 0, W, Hh);
        const t = mk(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso;
        const mm = mk(new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.28, roughness: 0.12, metalness: 0, envMapIntensity: 0.25 })); mm.userData.ownGlow = true; noSun(mm);
        L.hang(new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.95), mm), bx, fy + 1.62, zi - 0.0745, PI); } K.box('lamp', 0.6, 0.03, 0.03, bx, fy + 2.17, zi - 0.085); L.wash(bx, fy + 1.9, zi - 0.09, 1.5, 0.9, PI); }
    /* the lavatory on the back wall */
    { const wx = 2.05, wz = z0 + 0.02; K.rbox('enamel', 0.4, 0.42, 0.18, wx, fy + 0.6, wz + 0.1, 0.03); K.box('chrome', 0.07, 0.035, 0.008, wx, fy + 0.83, wz + 0.1); { const g = new THREE.CylinderGeometry(0.19, 0.13, 0.4, 28); g.scale(1, 1, 1.35); g.translate(wx, fy + 0.2, wz + 0.47); K.add('enamel', g); const g2 = new THREE.CylinderGeometry(0.2, 0.2, 0.025, 28); g2.scale(1, 1, 1.35); g2.translate(wx, fy + 0.415, wz + 0.47); K.add('enamel', g2); }
      K.cyl('chrome', 0.012, 0.012, 0.14, wx + 0.5, fy + 0.72, wz + 0.07, 8); K.cyl('paper', 0.055, 0.055, 0.1, wx + 0.5, fy + 0.72, wz + 0.09, 16); }
    /* two oak shelves over the lavatory: folded towels, bottles, a small plant; a ring for the hand towel by the basin; a longer mat by the door */
    { const wx = 2.05, zs = z0 + 0.11; for (const y of [1.25, 1.62]) { K.box('oakP', 0.7, 0.028, 0.18, wx, fy + y, zs, 'x'); for (const e of [-0.3, 0.3]) K.box('steel', 0.012, 0.09, 0.14, wx + e, fy + y - 0.055, zs - 0.01); }
      for (let i = 0; i < 3; i++) K.rbox(i === 1 ? 'towel' : 'sheet', 0.26, 0.045, 0.15, wx - 0.17, fy + 1.287 + i * 0.047, zs, 0.018);
      K.cyl('cabL', 0.026, 0.026, 0.15, wx + 0.1, fy + 1.34, zs, 12); K.cyl('throwB', 0.03, 0.03, 0.11, wx + 0.19, fy + 1.32, zs + 0.01, 12); K.cyl('inox', 0.012, 0.024, 0.03, wx + 0.1, fy + 1.43, zs, 8);
      K.cyl('pot', 0.045, 0.035, 0.08, wx + 0.2, fy + 1.675, zs, 14); potPlant(K, wx + 0.2, fy + 1.715, zs, 0.13, 9, 11);
      for (let i = 0; i < 2; i++) K.rbox('sheet', 0.24, 0.045, 0.15, wx - 0.12, fy + 1.657 + i * 0.047, zs, 0.018);
      { const g = new THREE.TorusGeometry(0.075, 0.007, 8, 24); g.translate(3.95, fy + 1.2, zi - 0.085); K.add('chrome', g); K.box('towel', 0.13, 0.36, 0.02, 3.95, fy + 0.98, zi - 0.09); }
      K.box('rugL', 0.6, 0.012, 1.1, xi + 0.55, fy + 0.006, -1.55); }
    /* towels on the inner wall */
    { const g = new THREE.CylinderGeometry(0.01, 0.01, 0.7, 8); g.rotateX(PI / 2); g.translate(xi + 0.11, fy + 1.25, -3.2); K.add('chrome', g); K.box('towel', 0.03, 0.62, 0.42, xi + 0.11, fy + 0.95, -3.25); K.box('sheet', 0.03, 0.5, 0.2, xi + 0.115, fy + 1.0, -2.95); }
    for (const [x, z] of [[2.2, -2.4], [3.9, -2.0]]) L.spot(x, fy + C, z); L.pool(3.1, fy + 0.03, -2.2, 3.4, 2.6); }

  /* ================= finishes: paint on the outer walls, skirting, lights let into the ceiling, curtains, pictures ================= */
  { const CH = C + 0.02 - fy, yc = C + 0.02;   /* the ceiling's underside */
    /* a painted lining on the room side of an outer wall: along x at z (ax) or along z at x, leaving the openings [a, b, sill, head] */
    const lining = (ax, at, a, b, holes) => { const put = (p, q, ya, yb) => { if (q - p < 0.01 || yb - ya < 0.01) return; ax ? K.box('wallP', q - p, yb - ya, 0.008, (p + q) / 2, fy + (ya + yb) / 2, at) : K.box('wallP', 0.008, yb - ya, q - p, at, fy + (ya + yb) / 2, (p + q) / 2); };
      let p = a; for (const h of holes.slice().sort((u, v) => u[0] - v[0])) { put(p, h[0], 0, CH); put(h[0], h[1], 0, h[2]); put(h[0], h[1], h[3], CH); p = h[1]; } put(p, b, 0, CH); };
    lining(true, z1 - 0.004, x0, x1, [[-5.0, -2.75, 0.45, 2.3], [-1.92, -0.88, 0, 2.1], [2.0, 4.7, 0.85, 2.3]]);
    lining(true, z0 + 0.004, x0, x1, [[-4.3, -2.1, 1.12, 2.2], [3.3, 4.5, 1.75, 2.3]]);
    lining(false, x0 + 0.004, z0, z1, [[-2.2, 0.6, 0.45, 2.3]]); lining(false, x1 - 0.004, z0, z1, []);
    /* skirting */
    const sk = (ax, at, a, b) => (ax ? K.box('skirt', b - a, 0.085, 0.014, (a + b) / 2, fy + 0.0425, at) : K.box('skirt', 0.014, 0.085, b - a, at, fy + 0.0425, (a + b) / 2));
    sk(true, z1 - 0.012, x0, -1.95); sk(true, z1 - 0.012, -0.85, xi - 0.06); sk(true, z1 - 0.012, xi + 0.06, x1); sk(false, x0 + 0.012, z0 + 0.62, z1); sk(true, z0 + 0.012, 0.3, xi - 0.06);
    sk(false, x1 - 0.012, zi + 0.06, z1); sk(true, zi + 0.067, xi + 1.92, x1);
    for (const sd of [-1, 1]) { sk(false, xi + sd * 0.067, z0 + (sd < 0 ? 0.62 : 0), -2.19); sk(false, xi + sd * 0.067, -1.08, sd > 0 ? zi - 0.06 : 0.81); if (sd > 0) sk(false, xi + 0.067, zi + 0.06, 0.81); sk(false, xi + sd * 0.067, 1.89, z1); }
    /* small lights let into the ceiling: a row over the kitchen run, two by the door, two in the bedroom */
    for (const [x, z] of [[-4.5, z0 + 0.8], [-3.3, z0 + 0.8], [-2.1, z0 + 0.8], [-0.9, z0 + 0.8], [-1.4, 2.0], [-0.2, 0.4], [1.9, 2.1], [1.9, 0.3]]) { K.cyl('skirt', 0.062, 0.062, 0.006, x, yc - 0.003, z, 20); K.cyl('lamp', 0.044, 0.044, 0.004, x, yc - 0.007, z, 16); }
    L.pool(-1.4, fy + 0.03, 2.0, 1.8, 1.8); L.pool(-0.2, fy + 0.03, 0.4, 1.8, 1.8);
    /* curtains: linen in soft folds, drawn back to either side of each window, on a slim dark rail */
    const fold = (ax, at, a, b, ya, yb, seed) => { const n = Math.max(8, Math.round((b - a) / 0.03)), pos = [], idx = [];
      for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n, d = 0.028 * Math.sin(i * 1.05 + seed) + 0.012 * Math.sin(i * 0.37 + seed * 2), hem = 0.012 * Math.sin(i * 0.6 + seed); for (const y of [fy + yb, fy + ya + hem]) ax ? pos.push(u, y, at + d) : pos.push(at + d, y, u); }
      for (let i = 0; i < n; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); K.add('curtain', g); };
    const drapes = (ax, at, a, b, seed) => { fold(ax, at, a - 0.3, a + 0.22, 0.03, 2.43, seed); fold(ax, at, b - 0.22, b + 0.3, 0.03, 2.43, seed + 3);
      const g = new THREE.CylinderGeometry(0.011, 0.011, b - a + 0.8, 10); ax ? g.rotateZ(PI / 2) : g.rotateX(PI / 2); ax ? g.translate((a + b) / 2, fy + 2.45, at) : g.translate(at, fy + 2.45, (a + b) / 2); K.add('steel', g);
      for (const e of [a - 0.4, b + 0.4]) { const s2 = new THREE.SphereGeometry(0.02, 10, 8); ax ? s2.translate(e, fy + 2.45, at) : s2.translate(at, fy + 2.45, e); K.add('steel', s2); } };
    drapes(true, z1 - 0.075, -5.0 + 0.12, -2.75, 1); drapes(true, z1 - 0.075, 2.0, 4.7, 5); drapes(false, x0 + 0.075, -2.2, 0.6, 9);
    /* a roller blind part down over the kitchen window */
    K.box('blind', 2.16, 0.36, 0.006, -3.2, fy + 2.02, z0 + 0.03); K.box('skirt', 2.24, 0.07, 0.07, -3.2, fy + 2.235, z0 + 0.045); K.box('inox', 2.16, 0.016, 0.012, -3.2, fy + 1.835, z0 + 0.03);
    /* pictures: prints made here, in thin black frames */
    const print = (w, h, seed, kind) => { const c = document.createElement('canvas'), px = 512; c.width = px; c.height = Math.round(px * h / w); const g = c.getContext('2d'); let sd = seed; const r = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
      g.fillStyle = '#ece7dc'; g.fillRect(0, 0, c.width, c.height); const m = c.width * 0.09, W2 = c.width - 2 * m, H2 = c.height - 2 * m; g.save(); g.beginPath(); g.rect(m, m, W2, H2); g.clip(); g.fillStyle = ['#d9cdb8', '#cfd6d2', '#e2d3c0'][seed % 3]; g.fillRect(m, m, W2, H2);
      if (kind === 'hills') { const cols = ['#b9856a', '#8c6b58', '#5d6a66', '#39474a']; g.fillStyle = '#e9c9a0'; g.beginPath(); g.arc(m + W2 * (0.3 + r() * 0.4), m + H2 * 0.34, H2 * 0.16, 0, 7); g.fill();
        cols.forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.moveTo(m, m + H2); const y0 = m + H2 * (0.45 + i * 0.13); g.lineTo(m, y0); for (let x = 0; x <= 1.001; x += 0.05) g.lineTo(m + W2 * x, y0 + Math.sin(x * (3 + i * 1.7) + seed + i * 2) * H2 * 0.06 + Math.sin(x * 9 + i) * H2 * 0.015); g.lineTo(m + W2, m + H2); g.fill(); }); }
      else { const cols = ['#b5694a', '#2f4a52', '#d8a657', '#8a9a8c', '#3b3a38']; for (let i = 0; i < 5; i++) { g.fillStyle = cols[(i + seed) % 5]; g.globalAlpha = 0.92; const x = m + W2 * (0.12 + r() * 0.6), y = m + H2 * (0.12 + r() * 0.6), q = Math.min(W2, H2) * (0.14 + r() * 0.2); g.beginPath(); if (i % 3 === 0) g.arc(x, y, q, 0, 7); else if (i % 3 === 1) g.arc(x, y + q, q, PI, 0); else g.rect(x - q * 0.5, y - q, q, q * 2); g.fill(); } g.globalAlpha = 1; g.strokeStyle = '#3b3a38'; g.lineWidth = 2; g.beginPath(); g.moveTo(m + W2 * 0.1, m + H2 * 0.82); g.lineTo(m + W2 * 0.9, m + H2 * 0.82); g.stroke(); }
      g.restore(); const t = mk(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mk(new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }))); return mesh; };
    L.framed(print(0.6, 0.8, 3, 'shapes'), 0.6, 0.8, x0 + 0.02, fy + 1.55, 1.75, PI / 2); L.framed(print(1.2, 0.5, 8, 'hills'), 1.2, 0.5, x1 - 0.02, fy + 1.78, SPOT.bed.head[1], -PI / 2);
    L.framed(print(0.45, 0.6, 14, 'shapes'), 0.45, 0.6, xi - 0.075, fy + 1.55, 2.3, -PI / 2);
    /* the tiles over the kitchen top: small ones laid in brick bond */
    { const a = x0 + 0.02, b = -0.72, top = fy + 0.9, y0 = top + 0.02; for (let j = 1; j < 5; j++) K.box('grout', b - a, 0.003, 0.002, (a + b) / 2, y0 + j * 0.1, z0 + 0.0145);
      for (let j = 0; j < 5; j++) for (let x = a + (j % 2 ? 0.1 : 0.2); x < b; x += 0.2) K.box('grout', 0.003, 0.1, 0.002, x, y0 + j * 0.1 + 0.05, z0 + 0.0145);
      /* a rail of things to cook with, hung under the window */
      const ry = top + 0.36, rz = z0 + 0.04; { const g = new THREE.CylinderGeometry(0.006, 0.006, 1.5, 8); g.rotateZ(PI / 2); g.translate(-3.2, ry, rz); K.add('inox', g); } for (const e of [-3.9, -2.5]) K.box('inox', 0.012, 0.012, 0.04, e, ry, rz - 0.02);
      [[-3.75, 'ladle'], [-3.5, 'turner'], [-3.25, 'whisk'], [-3.0, 'spoon'], [-2.75, 'turner']].forEach(([x, kind], i) => { const len = 0.2 + (i % 2) * 0.03; K.cyl('inox', 0.004, 0.004, len, x, ry - 0.02 - len / 2, rz + 0.008, 6); const y = ry - 0.02 - len;
        if (kind === 'ladle') { const g = new THREE.SphereGeometry(0.035, 14, 8, 0, PI * 2, PI / 2, PI / 2); g.translate(x, y, rz + 0.02); K.add('inox', g); }
        else if (kind === 'turner') K.box(i > 2 ? 'gap' : 'inox', 0.06, 0.085, 0.003, x, y - 0.04, rz + 0.008);
        else if (kind === 'whisk') { const g = new THREE.SphereGeometry(1, 10, 8); g.scale(0.026, 0.06, 0.026); g.translate(x, y - 0.055, rz + 0.012); K.add('inox', g); }
        else { const g = new THREE.SphereGeometry(1, 12, 8); g.scale(0.024, 0.036, 0.008); g.translate(x, y - 0.03, rz + 0.008); K.add('oakP', g); } });
      K.box('towel', 0.2, 0.32, 0.012, SPOT.hob[0] + 0.12, fy + 0.68, z0 + 0.3 + 0.348); }   /* a cloth over the oven's handle */
    /* the bathroom floor: joints between the tiles */
    for (let x = xi + 0.36; x < x1; x += 0.3) K.box('tileF', 0.004, 0.002, zi - z0 - 0.07, x, fy + 0.001, (z0 + zi) / 2 - 0.03); for (let z = z0 + 0.3; z < zi - 0.07; z += 0.3) K.box('tileF', x1 - xi - 0.07, 0.002, 0.004, (xi + x1) / 2 + 0.03, fy + 0.001, z);
  }

  for (const m of settle(K, G, /^(lamp|rug|rugL|shade|mat|tray|curtain|skirt|wallP|blind|tileF|grout)$/)) if (/^(curtain|skirt|wallP|blind)$/.test(m.userData.k)) m.receiveShadow = true;   /* these lie on the outer walls: the sun must not reach them through the wall */
  return room(G, seats, own, L, { SPOT });
}
