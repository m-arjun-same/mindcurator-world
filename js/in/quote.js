/* Mind Curator World — inside Quote: one tall white room in the fold between the two bodies, lit from a slot overhead.
   On the back wall: the step, and the two documents signed here. In the middle: the table where the quote is read and the
   agreement signed, six chairs, the papers laid out, three shades hung low. A bench by the door.
   Same local metres as js/lm/quote.js. */
import * as THREE from 'three';
import { kit, metreUV } from '../kit.js';
import { furniture, fittings, roomMats, settle, room, board, note, wovenMat, rugPlane, sideboard, tableLamp, floorLamp, carafe, floorPlant, potPlant } from '../inkit.js';
import { RM } from '../lm/quote.js';

export default async function ({ env, manager, M: M0 }, host) {
  const G = new THREE.Group(), seats = [], PI = Math.PI, MC = window.MC || {}, ST = (MC.STEPS || []).find((s) => s.slug === 'quote') || {}, si = (MC.STEPS || []).indexOf(ST), D = MC.DOCS || [], DT = MC.DOCTEXT || [];
  const { M, own, mk } = roomMats(M0, ({ std, tint, mk }) => ({ oakP: tint(M0.oak, 0xc4cccc, 0.3), oakS: tint(M0.oak, 0x9aa3a4, 0.3), leather: std({ color: 0x6b5a48, roughness: 0.62 }), steelL: std({ color: 0xc9cccf, metalness: 1, roughness: 0.34 }),
    wool: std({ color: 0x8a7a68, roughness: 0.97 }), pot: std({ color: 0xdedad2, roughness: 0.55 }), weave: wovenMat(env, mk, '#b3a48d', '#6f5f4c', '#e9dfca'),
    /* the lining: warm oak boards that carry their own soft light, a lime plaster for the back wall, brass and linen for the wall lights */
    oakW: (() => { const m = tint(M0.oak, 0xb7a58d, 0.25); m.emissive = new THREE.Color(0xffeedd); m.emissiveMap = m.map; m.emissiveIntensity = 0.24; return m; })(),
    oakF: (() => { const m = tint(M0.oak, 0xa8957c, 0.3); m.emissive = new THREE.Color(0xffeedd); m.emissiveMap = m.map; m.emissiveIntensity = 0.2; return m; })(),
    plas: (() => { const m = tint(M0.white, 0xe2d6c0, 0.15); m.emissive = new THREE.Color(0xffe6c6); m.emissiveIntensity = 0.3; return m; })(),
    brass: std({ color: 0xa8894f, metalness: 1, roughness: 0.32 }), linen: std({ color: 0xf1e6d0, roughness: 0.8, emissive: 0xffd9a8, emissiveIntensity: 0.85 }) }));
  own.push(M.weave.userData.tex);
  const K = kit(M), L = fittings(env, K, G, mk), fy = RM.Y, cy = RM.C;
  const F = furniture(K, seats, { fabric: 'felt', base: 'steel', wood: 'oakF', leg: 'oakF', hide: 'leather' });

  /* the back wall: the step between the two documents */
  const zb = RM.zb + 0.075;
  /* ---------- the lining: what makes a stone fold a room ---------- */
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), Y0 = 0.06;
  /* the two side walls are the inner faces of the two bodies (js/lm/quote.js): each a flat sheet through its foot (front, back) and a top corner (the stone is two flat triangles; this is the lower one) */
  const FL = [V3(-3.9, Y0, 3.6), V3(-3.4, Y0, -5.5), V3(-2.6, 22, -7)], FR = [V3(1.7, Y0, 3.6), V3(4.4, Y0, -5.5), V3(-0.5, 22.4, 4.4)];
  /* the point of a face at depth z and height y */
  const on = (f, z, y) => { const t = (y - Y0) / (f[2].y - Y0), u = (z - f[0].z - t * (f[2].z - f[0].z)) / (f[1].z - f[0].z); return V3(f[0].x + u * (f[1].x - f[0].x) + t * (f[2].x - f[0].x), y, z); };
  /* a board standing on a wall: four corners (foot near, foot far, top far, top near), th thick towards the room (sx) */
  const slab = (c, sx, th) => { const o = c.map((p) => p.clone().setX(p.x + sx * th)), P = [], q = (a, b, cc, d) => P.push(a, b, cc, a, cc, d);
    sx > 0 ? q(o[0], o[1], o[2], o[3]) : q(o[1], o[0], o[3], o[2]); q(c[0], o[0], o[3], c[3]); q(o[1], c[1], c[2], o[2]); q(o[3], o[2], c[2], c[3]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap((p) => [p.x, p.y, p.z]), 3)); g.computeVertexNormals();
    /* which way round the edge faces wind does not matter for a board 2 cm thick seen face on; the face is what is seen */
    return metreUV(g); };
  const PH = 3.25, z0 = 2.98, z1 = RM.zb + 0.05, bw = 0.165;
  [[FL, 1], [FR, -1]].forEach(([f, sx]) => { const n = Math.round((z0 - z1) / bw), w = (z0 - z1) / n, at = (z, y, d) => { const p = on(f, z, y); p.x += sx * d; return p; };
    K.add('gap', slab([at(z0, fy, 0.03), at(z1, fy, 0.03), at(z1, fy + PH, 0.03), at(z0, fy + PH, 0.03)], sx, 0.004));                                   /* the dark behind the gaps */
    for (let i = 0; i < n; i++) { const a = z0 - i * w - 0.006, b = z0 - (i + 1) * w + 0.006, lo = fy + 0.1, d = 0.04 + ((i * 7) % 3) * 0.004;
      K.add('oakW', slab([at(a, lo, d), at(b, lo, d), at(b, fy + PH, d), at(a, fy + PH, d)], sx, 0.02)); }
    K.add('gap', slab([at(z0, fy, 0.04), at(z1, fy, 0.04), at(z1, fy + 0.1, 0.04), at(z0, fy + 0.1, 0.04)], sx, 0.012));                                   /* a recessed dark plinth */
    K.bar('oakF', at(z0, fy + PH + 0.03, 0.07), at(z1, fy + PH + 0.03, 0.07), 0.12, 0.06);                                                             /* a capping shelf, and light thrown up the stone from behind it */
    K.bar('lamp', at(z0 - 0.1, fy + PH + 0.062, 0.035), at(z1 + 0.1, fy + PH + 0.062, 0.035), 0.03, 0.006);
    /* above the boards: the same lime plaster as the back wall, up to a shadow gap under the ceiling, with an oak fin over each wall light */
    { const lo = fy + PH + 0.07, hi = cy - 0.06; K.add('plas', slab([at(z0, lo, 0.03), at(z1, lo, 0.03), at(z1, hi, 0.03), at(z0, hi, 0.03)], sx, 0.012));
      K.add('gap', slab([at(z0, hi, 0.03), at(z1, hi, 0.03), at(z1, cy, 0.03), at(z0, cy, 0.03)], sx, 0.004));
      for (const z of [2.9, 0.3, -2.5, -5.05]) K.add('oakF', slab([at(z + 0.05, lo, 0.042), at(z - 0.05, lo, 0.042), at(z - 0.05, hi, 0.042), at(z + 0.05, hi, 0.042)], sx, 0.03)); }
    for (const z of [1.7, -1.1, -3.9]) { const m = on(f, z, fy + PH + 1.5); L.wash(m.x + sx * 0.05, fy + PH + 1.3, z, 3.4, 3.6, sx * PI / 2); }
    /* three wall lights a side: a brass plate and arm, a linen drum, its glow on the boards */
    for (const z of [1.7, -1.1, -3.9]) { const p = at(z, fy + 2.0, 0.062), x = p.x;
      K.box('brass', 0.012, 0.26, 0.09, x, fy + 2.0, z); K.box('brass', 0.1, 0.014, 0.014, x + sx * 0.05, fy + 2.02, z);
      K.cyl('linen', 0.062, 0.07, 0.17, x + sx * 0.11, fy + 2.08, z, 20); K.cyl('lamp', 0.05, 0.05, 0.004, x + sx * 0.11, fy + 2.168, z, 16); K.cyl('lamp', 0.05, 0.05, 0.004, x + sx * 0.11, fy + 1.992, z, 16);
      L.wash(x + sx * 0.012, fy + 2.05, z, 1.5, 2.3, sx * PI / 2); L.pool(x + sx * 0.5, fy + 0.02, z, 1.3, 1.5); } });
  /* the back wall: lime plaster to the ceiling, an oak bay behind the step, a picture rail */
  K.box('plas', 9.4, cy - fy, 0.03, 0.5, (cy + fy) / 2, RM.zb + 0.02);
  L.panelled('oakW', -1.3, 2.1, fy + 0.1, fy + 4.3, RM.zb + 0.045, 0.2); K.box('oakF', 3.52, 0.06, 0.1, 0.4, fy + 4.33, RM.zb + 0.07);
  K.box('lamp', 3.3, 0.006, 0.03, 0.4, fy + 4.362, RM.zb + 0.055); L.wash(0.4, fy + 5.6, RM.zb + 0.05, 5.2, 3.2, 0);
  /* over the table: an oak raft hung from the ceiling on four rods, the three shades dropping through it, light lying on its top */
  { const rx = -0.5, rz = -1.6, ry = fy + 3.55, rl = 4.1, rd = 1.9;
    for (const s of [-1, 1]) { K.box('oakF', rl, 0.16, 0.07, rx, ry, rz + s * rd / 2, 'x'); K.box('lamp', rl - 0.3, 0.006, 0.03, rx, ry + 0.085, rz + s * (rd / 2 - 0.06));
      for (const t of [-1, 1]) K.cyl('steel', 0.006, 0.006, cy - ry - 0.08, rx + t * (rl / 2 - 0.25), (cy + ry + 0.08) / 2, rz + s * rd / 2, 6); }
    for (const s of [-1, 1]) K.box('oakF', 0.07, 0.16, rd + 0.07, rx + s * rl / 2, ry, rz, 'z');
    for (let i = 0; i < 20; i++) K.box('oakW', 0.045, 0.1, rd - 0.07, rx - rl / 2 + 0.15 + i * 0.2, ry - 0.01, rz, 'z');
    L.pool(rx, ry + 0.2, rz, rl + 1.6, rd + 1.6); }
  L.framed(board(env, 'step', 2.7, 1.7, { i: si }), 2.7, 1.7, 0.4, fy + 1.9, zb, 0); L.wash(0.4, fy + 2.4, zb + 0.04, 3.6, 4.6, 0);
  [[0, -2.55], [1, 3.35]].forEach(([i, x]) => { const d = D[i] || {};
    L.framed(note(env, 1.7, 2.3, { k: 'Document ' + (d.n || i + 1) + ' of 4', t: String(d.name || '').split(/ & | \/ /), ts: 9, body: DT[i], bs: 6 }), 1.7, 2.3, x, fy + 1.75, zb, 0, 'steelL'); L.wash(x, fy + 2.2, zb + 0.04, 2.4, 4.2, 0); });
  K.box('brass', 8.6, 0.014, 0.014, 0.5, fy + 3.31, RM.zb + 0.045);

  /* the table: six chairs, the papers, a pen, three shades */
  { const tx = -0.5, tz = -1.6; rugPlane(K, 'weave', tx, fy, tz, 4.2, 3.4); carafe(K, tx + 0.95, fy + 0.74, tz + 0.05, 4);
    F.table(tx, fy, tz, 3.0, 1.0); for (const dx of [-1.0, 0, 1.0]) { F.seat(tx + dx, fy, tz - 0.85, 0); F.seat(tx + dx, fy, tz + 0.85, PI); L.pendant(tx + dx, cy, tz, cy - fy - 1.75, 0.2); }
    L.pool(tx, fy + 0.76, tz, 3.6, 1.7);
    for (const [dx, dz, r] of [[-0.75, 0.08, 0.06], [-0.2, -0.06, -0.1], [0.5, 0.1, 0.04]]) { const g = new THREE.BoxGeometry(0.21, 0.004, 0.3); g.rotateY(r); g.translate(tx + dx, fy + 0.742, tz + dz); K.add('paper', g); }
    { const g = new THREE.CylinderGeometry(0.006, 0.006, 0.14, 8); g.rotateZ(PI / 2); g.rotateY(0.5); g.translate(tx + 0.1, fy + 0.748, tz + 0.12); K.add('steel', g); }
    L.books(tx + 1.2, fy + 0.74, tz - 0.1, 2, 3); }

  /* under the step: a long oak sideboard with the things a meeting needs; a lamp, books, a plant on it */
  { const sx = 0.4, sz = RM.zb + 0.29; sideboard(K, 'oakS', sx, fy, sz, 3.2, 0); const ty = fy + 0.72;
    tableLamp(K, sx - 1.3, ty, sz, 'steelL'); L.books(sx - 0.75, ty, sz, 3, 4); L.books(sx + 0.2, ty, sz + 0.02, 2, 7); K.cyl('pot', 0.075, 0.06, 0.13, sx + 1.25, ty + 0.065, sz, 16); potPlant(K, sx + 1.25, ty + 0.135, sz, 0.24, 6, 15);
    K.box('paper', 0.24, 0.05, 0.32, sx + 0.65, ty + 0.025, sz); K.box('gap', 0.25, 0.012, 0.33, sx + 0.65, ty + 0.056, sz); L.pool(sx - 1.3, ty + 0.01, sz, 1.0, 0.5); }
  /* by the right wall: two armchairs and a small table between them, a floor lamp behind, for whoever is waiting to sign */
  { const Fw = furniture(K, seats, { fabric: 'wool', base: 'steel', wood: 'oakS', leg: 'steel', hide: 'leather' }), ax = (z) => RM.xr(z) - 0.62;
    Fw.chair(ax(-3.45), fy, -3.45, -PI / 2); Fw.chair(ax(-2.15), fy, -2.15, -PI / 2);
    const mx = ax(-2.8) + 0.12, mz = -2.8; K.cyl('oakS', 0.2, 0.2, 0.03, mx, fy + 0.5, mz, 24); K.cyl('steel', 0.015, 0.015, 0.48, mx, fy + 0.25, mz, 8); K.cyl('steel', 0.14, 0.14, 0.015, mx, fy + 0.008, mz, 18); K.cyl('cup', 0.035, 0.028, 0.06, mx + 0.05, fy + 0.545, mz - 0.04, 12);
    floorLamp(K, RM.xr(-4.2) - 0.4, fy, -4.2, 'steelL'); L.pool(RM.xr(-3.6) - 0.9, fy + 0.02, -3.4, 2.2, 2.6); }
  /* green in the corners */
  floorPlant(K, RM.xl(-4.75) + 0.42, fy, -4.75, 0.5, 0.75, 4); floorPlant(K, RM.xr(-4.85) - 0.45, fy, -4.85, 0.44, 0.6, 9); floorPlant(K, RM.xl(2.6) + 0.45, fy, 2.6, 0.48, 0.7, 12);

  /* a bench by the door, on the right */
  F.bench(RM.xr(1.4) - 0.5, fy, 1.4, 2.2, -PI / 2);
  settle(K, G);
  return room(G, seats, own, L);
}
