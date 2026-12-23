/* Mind Curator World — inside After-Care: the glasshouse and the shed.
   Glasshouse: stone flags from the doors to a gravel clearing among the plants; two benches and a small table; on an oak stand,
   what the care plan is. Shed: the workbench along the back with pots and tools, shelves, the three parts of the plan on the wall,
   a stool at the bench and a bench by the door.
   Same local metres as js/lm/after-care.js. */
import * as THREE from 'three';
import { kit, V } from '../kit.js?v=230';
import { furniture, fittings, roomMats, settle, room, note, tableLamp, workWall } from '../inkit.js?v=230';
import { RM } from '../lm/after-care.js?v=230';

export default async function ({ env, manager, M: M0 }, host) {
  const G = new THREE.Group(), seats = [], PI = Math.PI, MC = window.MC || {}, ST = (MC.STEPS || []).find((s) => s.slug === 'after-care') || {}, si = (MC.STEPS || []).indexOf(ST);
  const { M, own, mk } = roomMats(M0, ({ std, tint }) => ({
    flag: tint(M0.granite, 0xa9aeb2, 0.4), gravel: tint(M0.cobble, 0xb9b2a4, 0.3), pine: tint(M0.timber, 0xd9b38a, 0.3), dk: tint(M0.timber, 0x6a5d52, 0.3),
    terra: std({ color: 0xb46a44, roughness: 0.85 }), potW: std({ color: 0xe9e5dc, roughness: 0.55 }), zinc: std({ color: 0x8d9296, metalness: 0.8, roughness: 0.45 }), sack: std({ color: 0xa08f72, roughness: 1 }),
    board: std({ color: 0x2b2f2c, roughness: 0.9 }), accent: std({ color: 0xff6a00, roughness: 0.4, emissive: 0xa04000, emissiveIntensity: 0.5 }), cream: std({ color: 0xf5f1e8, roughness: 0.55, emissive: 0xffe6c4, emissiveIntensity: 0.18 }), green: std({ color: 0x4f7036, roughness: 0.7 }) }));
  const K = kit(M), KW = kit(M) /* what is walked on */, L = fittings(env, K, G, mk);
  const F = furniture(K, seats, { fabric: 'felt', base: 'steel', wood: 'pine', leg: 'dk', hide: 'hide' });
  const num = 'Step ' + String(si + 1).padStart(2, '0');

  /* ---------- the glasshouse ---------- */
  { const y = RM.FY, [cx, cz] = RM.C, dx = RM.DX;
    /* flags from the door, a little uneven, and a round of gravel */
    let z = RM.DZ - 0.5, i = 0; while (z > cz + RM.CR - 0.2) { const d = 0.75 + (i % 3) * 0.12; KW.box('flag', 1.9 - (i % 2) * 0.15, 0.03, d - 0.05, dx + (i % 2 ? 0.06 : -0.05), y + 0.015, z - d / 2); z -= d; i++; }
    KW.cyl('gravel', RM.CR, RM.CR, 0.03, cx, y + 0.015, cz, 40); K.add('dk', new THREE.TorusGeometry(RM.CR, 0.03, 6, 48).rotateX(PI / 2).translate(cx, y + 0.03, cz));
    F.bench(cx - 1.95, y + 0.03, cz, 2.0, PI / 2); F.bench(cx + 1.95, y + 0.03, cz, 2.0, -PI / 2);
    K.cyl('pine', 0.42, 0.42, 0.04, cx, y + 0.5, cz, 28); K.cyl('dk', 0.05, 0.05, 0.46, cx, y + 0.26, cz, 10); K.cyl('dk', 0.24, 0.24, 0.02, cx, y + 0.04, cz, 20);
    K.cyl('terra', 0.11, 0.08, 0.16, cx + 0.1, y + 0.6, cz - 0.05, 14); K.add('green', new THREE.SphereGeometry(0.13, 10, 8).translate(cx + 0.1, y + 0.76, cz - 0.05)); L.books(cx - 0.14, y + 0.52, cz + 0.08, 2, 3);
    /* the stand at the back of the clearing: what the plan is, and what it covers */
    const zs = cz - RM.CR + 0.35; for (const x of [cx - 1.75, cx + 1.75, cx]) K.box('pine', 0.09, 2.3, 0.09, x, y + 1.15, zs - 0.06); K.box('pine', 3.6, 0.09, 0.09, cx, y + 2.3, zs - 0.06); K.box('pine', 3.6, 0.09, 0.09, cx, y + 0.5, zs - 0.06);
    /* v220: Sample D presentation wall behind the plan screens */
    K.box('cream', 3.55, 1.95, 0.05, cx, y + 1.42, zs - 0.14);
    K.box('accent', 3.55, 0.07, 0.06, cx, y + 2.36, zs - 0.13);
    K.add('accent', new THREE.TorusGeometry(RM.CR - 0.12, 0.018, 6, 64).rotateX(PI / 2).translate(cx, y + 0.045, cz));
    L.framed(note(env, 1.55, 1.6, { tone: 'after-care', k: num + '  \u00b7  ' + (ST.nick || ''), t: ST.headline || [], ts: 10.5 }), 1.55, 1.6, cx - 0.86, y + 1.4, zs, 0, 'dk');
    L.framed(note(env, 1.55, 1.6, { tone: 'after-care', k: 'The care plan covers', t: ['Optional.', 'Quoted per client.'], ts: 9.5, list: ST.stops, ls: 6.4 }), 1.55, 1.6, cx + 0.86, y + 1.4, zs, 0, 'dk');
  }

  /* ---------- the shed ---------- */
  { const S = RM.S, y = S.y, xa = S.x0 + 0.1, xb = S.x1 - 0.1, zb = S.zb + 0.1, zf = S.zf - 0.1, mx = (xa + xb) / 2;
    /* the workbench along the back: a thick top on trestle frames, a shelf under it, a vice, trays of pots */
    const bz = zb + 0.42, bl = 6.2, bx0 = xa + 0.5;
    K.box('pine', bl, 0.07, 0.8, bx0 + bl / 2, y + 0.9, bz, 'x'); K.box('pine', bl - 0.3, 0.04, 0.6, bx0 + bl / 2, y + 0.3, bz, 'x');
    for (let x = bx0 + 0.15; x <= bx0 + bl; x += (bl - 0.3) / 3) for (const dz of [-0.32, 0.32]) K.box('dk', 0.08, 0.87, 0.08, x, y + 0.435, bz + dz);
    K.box('zinc', 0.22, 0.16, 0.3, bx0 + 0.5, y + 1.015, bz + 0.3); K.box('zinc', 0.08, 0.2, 0.34, bx0 + 0.5, y + 1.04, bz + 0.5);
    for (let i = 0; i < 1; i++) { /* one pot on the bench (there were seven) */ const x = bx0 + 1.4 + i * 0.42, r = 0.1 + (i % 3) * 0.02; K.cyl(i % 2 ? 'terra' : 'potW', r, r * 0.75, r * 1.7, x, y + 0.935 + r * 0.85, bz - 0.12 + (i % 2) * 0.16, 14); if (i % 3 !== 1) K.add('green', new THREE.SphereGeometry(r * 1.05, 9, 7).translate(x, y + 0.95 + r * 2.1, bz - 0.12 + (i % 2) * 0.16)); }
    K.box('zinc', 0.7, 0.1, 0.45, bx0 + 5.2, y + 0.985, bz); K.box('sack', 0.6, 0.02, 0.36, bx0 + 5.2, y + 1.03, bz);
    for (let i = 0; i < 4; i++) K.cyl('terra', 0.16, 0.12, 0.24, bx0 + 0.6 + i * 0.4, y + 0.44, bz, 14);
    for (let i = 0; i < 3; i++) K.box('sack', 0.62, 0.2, 0.42, bx0 + 3.2 + (i % 2) * 0.1, y + 0.42 + i * 0.2, bz);
    /* the tool wall over the bench: a dark board, a rail, tools hung on it */
    K.box('board', 4.4, 1.2, 0.03, bx0 + 2.6, y + 1.9, zb + 0.03);
    for (let i = 0; i < 9; i++) { const x = bx0 + 0.75 + i * 0.46, h = 0.5 + (i % 4) * 0.12; K.box('pine', 0.035, h, 0.03, x, y + 2.35 - h / 2, zb + 0.06); K.box('zinc', i % 3 ? 0.12 : 0.05, i % 3 ? 0.16 : 0.26, 0.02, x, y + 2.35 - h - 0.07, zb + 0.06); }
    K.box('pine', 4.4, 0.04, 0.2, bx0 + 2.6, y + 2.56, zb + 0.12, 'x'); for (let i = 0; i < 6; i++) K.cyl(i % 2 ? 'potW' : 'terra', 0.09, 0.07, 0.15, bx0 + 0.8 + i * 0.7, y + 2.655, zb + 0.12, 12);
    F.stool(bx0 + 2.4, y, bz + 0.85, PI); F.stool(bx0 + 4.2, y, bz + 0.85, PI);
    /* shelves on the right wall: pots, tins, folded sacks */
    for (let j = 0; j < 4; j++) { const sy = y + 0.45 + j * 0.55; K.box('pine', 0.4, 0.04, 4.6, xb - 0.22, sy, -0.4, 'z');
      for (let i = 0; i < 9; i++) { const z = -2.5 + i * 0.52, q = (i + j * 2) % 4; if (q === 0) K.cyl('terra', 0.12, 0.09, 0.2, xb - 0.22, sy + 0.12, z, 12); else if (q === 1) K.cyl('zinc', 0.09, 0.09, 0.24, xb - 0.22, sy + 0.14, z, 12); else if (q === 2) K.box('sack', 0.3, 0.12, 0.36, xb - 0.22, sy + 0.08, z); } }
    for (const z of [-2.75, -0.4, 1.95]) K.box('dk', 0.42, 2.3, 0.06, xb - 0.22, y + 1.15, z);
    /* the left wall: the three parts of the plan */
    (ST.papers || []).forEach((p, i) => { const z = -2.5 + i * 1.75; L.framed(note(env, 1.35, 1.5, { tone: 'after-care', k: (ST.papersLabel || 'Covers') + '  ' + String(i + 1).padStart(2, '0'), t: String(p.name).replace(' & ', ' &\n').split('\n'), ts: 12, body: p.text, bs: 6.6 }), 1.35, 1.5, xa + 0.06, y + 1.65, z, PI / 2, 'dk'); });
    L.wash(xa + 0.1, y + 1.7, -0.75, 5.4, 2.6, PI / 2);
    /* by the door: a bench; in the middle a potting table with a tray, a watering can */
    F.bench(mx + 1.6, y, zf - 0.4, 2.6, PI);
    K.box('pine', 2.0, 0.06, 0.9, mx + 0.6, y + 0.86, 0.3, 'x'); for (const sx of [-0.9, 0.9]) for (const sz of [-0.36, 0.36]) K.box('dk', 0.07, 0.83, 0.07, mx + 0.6 + sx, y + 0.415, 0.3 + sz);
    K.box('zinc', 0.9, 0.08, 0.5, mx + 0.4, y + 0.93, 0.3); for (let i = 0; i < 0; i++) { K.cyl('terra', 0.07, 0.055, 0.12, mx + 0.1 + (i % 3) * 0.3, y + 1.0, 0.18 + Math.floor(i / 3) * 0.24, 10); K.add('green', new THREE.SphereGeometry(0.07, 8, 6).translate(mx + 0.1 + (i % 3) * 0.3, y + 1.1, 0.18 + Math.floor(i / 3) * 0.24)); }
    K.cyl('zinc', 0.13, 0.13, 0.26, mx + 1.3, y + 1.02, 0.3, 14); K.bar('zinc', V(mx + 1.4, y + 1.0, 0.3), V(mx + 1.72, y + 1.2, 0.3), 0.035);
    /* a plain pine desk in the front corner, past the shelves: where the care plans are written up, for whoever he gives a desk here */
    F.table(14.03, y, 2.85, 0.7, 1.25); F.seat(13.35, y, 2.85, PI / 2); L.books(14.12, y + 0.743, 3.3, 3, 5);
    tableLamp(K, 14.15, y + 0.743, 2.38, 'dk'); workWall(K, L, xb - 0.01, y, 2.85, -PI / 2, { w: 0.9, h: 0.6, at: 1.42, frame: 'dk', wood: 'pine', shelf: 1.95 });   /* a lamp, the week's visits pinned up, a shelf of files */
    for (const x of [mx - 1.6, mx + 1.6]) L.pendant(x, y + S.hb + 0.1, -0.6, 1.0, 0.2);
    L.pool(mx, y + 0.02, -1.0, 6.0, 4.0);
  }

  for (const m of KW.done(G)) { m.castShadow = false; m.receiveShadow = false; }
  settle(K, G, /^(lamp|rug|rugL|shade|lit|green|accent)$/);
  return room(G, seats, own, L);
}
