/* Mind Curator World — inside Quote: one tall white room in the fold between the two bodies, lit from a slot overhead.
   On the back wall: the step, and the two documents signed here. In the middle: the table where the quote is read and the
   agreement signed, six chairs, the papers laid out, three shades hung low. A bench by the door.
   Same local metres as js/lm/quote.js. */
import * as THREE from 'three';
import { kit } from '../kit.js';
import { furniture, fittings, roomMats, settle, room, board, note } from '../inkit.js';
import { RM } from '../lm/quote.js';

export default async function ({ env, manager, M: M0 }, host) {
  const G = new THREE.Group(), seats = [], PI = Math.PI, MC = window.MC || {}, ST = (MC.STEPS || []).find((s) => s.slug === 'quote') || {}, si = (MC.STEPS || []).indexOf(ST), D = MC.DOCS || [], DT = MC.DOCTEXT || [];
  const { M, own, mk } = roomMats(M0, ({ std, tint }) => ({ oakP: tint(M0.oak, 0xc4cccc, 0.3), leather: std({ color: 0x6b5a48, roughness: 0.62 }), steelL: std({ color: 0xc9cccf, metalness: 1, roughness: 0.34 }) }));
  const K = kit(M), L = fittings(env, K, G, mk), fy = RM.Y, cy = RM.C;
  const F = furniture(K, seats, { fabric: 'felt', base: 'steel', wood: 'oakP', leg: 'steelL', hide: 'leather' });

  /* the back wall: the step between the two documents */
  const zb = RM.zb + 0.03;
  L.framed(board(env, 'step', 2.7, 1.7, { i: si }), 2.7, 1.7, 0.4, fy + 1.9, zb, 0); L.wash(0.4, fy + 2.4, zb + 0.04, 3.6, 4.6, 0);
  [[0, -2.55], [1, 3.35]].forEach(([i, x]) => { const d = D[i] || {};
    L.framed(note(env, 1.7, 2.3, { k: 'Document ' + (d.n || i + 1) + ' of 4', t: String(d.name || '').split(/ & | \/ /), ts: 9, body: DT[i], bs: 6 }), 1.7, 2.3, x, fy + 1.75, zb, 0, 'steelL'); L.wash(x, fy + 2.2, zb + 0.04, 2.4, 4.2, 0); });
  K.box('steelL', 8.0, 0.012, 0.012, 0.4, fy + 3.25, zb + 0.01);

  /* the table: six chairs, the papers, a pen, three shades */
  { const tx = -0.5, tz = -1.6; K.box('rugL', 4.2, 0.012, 3.4, tx, fy + 0.006, tz);
    F.table(tx, fy, tz, 3.0, 1.0); for (const dx of [-1.0, 0, 1.0]) { F.seat(tx + dx, fy, tz - 0.85, 0); F.seat(tx + dx, fy, tz + 0.85, PI); L.pendant(tx + dx, cy, tz, cy - fy - 1.75, 0.2); }
    L.pool(tx, fy + 0.76, tz, 3.6, 1.7);
    for (const [dx, dz, r] of [[-0.75, 0.08, 0.06], [-0.2, -0.06, -0.1], [0.5, 0.1, 0.04]]) { const g = new THREE.BoxGeometry(0.21, 0.004, 0.3); g.rotateY(r); g.translate(tx + dx, fy + 0.742, tz + dz); K.add('paper', g); }
    { const g = new THREE.CylinderGeometry(0.006, 0.006, 0.14, 8); g.rotateZ(PI / 2); g.rotateY(0.5); g.translate(tx + 0.1, fy + 0.748, tz + 0.12); K.add('steel', g); }
    L.books(tx + 1.2, fy + 0.74, tz - 0.1, 2, 3); }

  /* a bench by the door, on the right */
  F.bench(RM.xr(1.4) - 0.5, fy, 1.4, 2.2, -PI / 2);
  settle(K, G);
  return room(G, seats, own, L);
}
