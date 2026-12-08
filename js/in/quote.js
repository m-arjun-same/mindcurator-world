/* Mind Curator World — inside Quote: one tall white room in the fold between the two bodies, lit from a slot overhead.
   On the back wall: the step, and the two documents signed here. In the middle: the table where the quote is read and the
   agreement signed, six chairs, the papers laid out, three shades hung low. A bench by the door.
   Same local metres as js/lm/quote.js. */
import * as THREE from 'three';
import { kit } from '../kit.js';
import { furniture, fittings, roomMats, settle, room, board, note, wovenMat, rugPlane, sideboard, tableLamp, floorLamp, carafe, floorPlant, potPlant } from '../inkit.js';
import { RM } from '../lm/quote.js';

export default async function ({ env, manager, M: M0 }, host) {
  const G = new THREE.Group(), seats = [], PI = Math.PI, MC = window.MC || {}, ST = (MC.STEPS || []).find((s) => s.slug === 'quote') || {}, si = (MC.STEPS || []).indexOf(ST), D = MC.DOCS || [], DT = MC.DOCTEXT || [];
  const { M, own, mk } = roomMats(M0, ({ std, tint, mk }) => ({ oakP: tint(M0.oak, 0xc4cccc, 0.3), oakS: tint(M0.oak, 0x9aa3a4, 0.3), leather: std({ color: 0x6b5a48, roughness: 0.62 }), steelL: std({ color: 0xc9cccf, metalness: 1, roughness: 0.34 }),
    wool: std({ color: 0x8b8f8c, roughness: 0.97 }), pot: std({ color: 0xdedad2, roughness: 0.55 }), weave: wovenMat(env, mk, '#a9a59c', '#6d6a64', '#e4dfd2') }));
  own.push(M.weave.userData.tex);
  const K = kit(M), L = fittings(env, K, G, mk), fy = RM.Y, cy = RM.C;
  const F = furniture(K, seats, { fabric: 'felt', base: 'steel', wood: 'oakP', leg: 'steelL', hide: 'leather' });

  /* the back wall: the step between the two documents */
  const zb = RM.zb + 0.03;
  L.framed(board(env, 'step', 2.7, 1.7, { i: si }), 2.7, 1.7, 0.4, fy + 1.9, zb, 0); L.wash(0.4, fy + 2.4, zb + 0.04, 3.6, 4.6, 0);
  [[0, -2.55], [1, 3.35]].forEach(([i, x]) => { const d = D[i] || {};
    L.framed(note(env, 1.7, 2.3, { k: 'Document ' + (d.n || i + 1) + ' of 4', t: String(d.name || '').split(/ & | \/ /), ts: 9, body: DT[i], bs: 6 }), 1.7, 2.3, x, fy + 1.75, zb, 0, 'steelL'); L.wash(x, fy + 2.2, zb + 0.04, 2.4, 4.2, 0); });
  K.box('steelL', 8.0, 0.012, 0.012, 0.4, fy + 3.25, zb + 0.01);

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
