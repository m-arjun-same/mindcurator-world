/* Mind Curator World — inside the Residences (js/flats.js, same local metres). The corridor walls and the hall on each
   floor, and twelve flats from ONE plan (T below, in a flat's own metres: u along the corridor outwards from the hall,
   v from the corridor wall to the outer wall): a room to live and cook in with a table for two and a sofa, a bedroom with
   a wardrobe, a bathroom off it. Each flat has its number on the door and its tenant's name beside it. The doors are
   shut: knock, and whoever is in opens (js/npc/at/flats.js). */
import * as THREE from 'three';
import { kit, plaque } from '../kit.js?v=221roadclear1';
import { furniture, fittings, roomMats, settle, room, storeys, cloth } from '../inkit.js?v=221roadclear1';
import { B, level, flatAt, toB, BLOCKS } from '../flats.js?v=221roadclear1';
import { gymMats, buildGym } from './gym.js?v=221roadclear1';
import { solids } from '../solids.js?v=221roadclear1';

/* the one plan */
export const T = { W: B.X - B.C, D: B.Z - B.K, door: [2.15, 3.25], part: 5.0, bath: 1.9,
  inDoor: [2.7, 0.75], outDoor: [2.7, -0.5], stand: [2.5, 1.5],
  table: [1.8, 3.95], seatA: [1.22, 3.95, 1, 0], seatB: [2.38, 3.95, -1, 0],   /* the table stands clear of the balcony door */ cook: [1.05, 3.4, -1, 0], sink: [1.05, 2.2, -1, 0], top: 0.92,
  sofa: [4.45, 1.9], sofaSeat: [4.43, 2.25, -1, 0], guest: [4.43, 1.55, -1, 0],
  bed: { u: 7.1, v: 3.7, top: 0.52, head: [1, 0] }, bedDoor: [5.0, 4.25] };

export default async function ({ env, M: M0 }, host) {
  const D = BLOCKS[host.userData.blk || 0], FL = D.FL, FLATS = D.FLATS;
  const G = new THREE.Group(), seats = [], PI = Math.PI, { X, Z, C, K: KC, N, S } = B, TH = B.T;
  const { M, own, mk } = roomMats(M0, ({ std, tint }) => Object.assign(gymMats({ std }), {
    wallP: std({ color: 0xefe6d6, roughness: 0.96, emissive: 0xefe6d6, emissiveIntensity: 0.22 }), wallC: std({ color: 0xe3ddd0, roughness: 0.96, emissive: 0xe3ddd0, emissiveIntensity: 0.2 }), ceil: std({ color: 0x2a2926, roughness: 1, emissive: 0xe9e3d6, emissiveIntensity: 0.9 }),
    oakF: tint(M0.oak, 0xc9b08a, 0.3), tileF: std({ color: 0xb9b4a8, roughness: 0.5 }), tileW: std({ color: 0xe8e9e6, roughness: 0.28, emissive: 0xe8e9e6, emissiveIntensity: 0.12 }), skirt: std({ color: 0xf6f0e4, roughness: 0.5 }),
    cab: std({ color: 0x4f5a60, roughness: 0.6 }), cabL: std({ color: 0xe4e1d9, roughness: 0.6 }), worktop: tint(M0.stone, 0xe9e6df, 0.5, { roughness: 0.3 }), inox: std({ color: 0xa9adb1, metalness: 1, roughness: 0.34 }), hob: std({ color: 0x0e0f11, roughness: 0.12, metalness: 0.3 }),
    enamel: std({ color: 0xf3f2ee, roughness: 0.16 }), frost: std({ color: 0xe6ecee, roughness: 0.6, transparent: true, opacity: 0.55, side: THREE.DoubleSide }), mirror: std({ color: 0xdfe5e8, metalness: 1, roughness: 0.04 }),
    duvet: std({ color: 0xdcd8cf, roughness: 0.95 }), sheet: std({ color: 0xf1efe9, roughness: 0.9 }), linen: cloth(std({ color: 0x7d8a86, roughness: 0.96 })), ward: tint(M0.oak, 0xd8c8ac, 0.3),
    doorF: tint(M0.oak, 0x8a6240, 0.3), pull: std({ color: 0xb9bcc0, metalness: 1, roughness: 0.3 }), box: std({ color: 0x8d9195, metalness: 0.8, roughness: 0.4 })
  }));
  const K = kit(M), L = fittings(env, K, G, mk), F = furniture(K, seats, { fabric: 'linen', base: 'steel', wood: 'oak', leg: 'steel', hide: 'felt' });
  const doors = {}, _w = new THREE.Vector3();

  for (let k = 0; k < N; k++) { const fy = level(k), top = level(k + 1) - 0.3, h = top - fy, my = (fy + top) / 2;
    /* the corridor and the hall: tiles underfoot, a ceiling, walls with a door to each flat */
    K.box('tileF', X * 2 - TH * 2, 0.012, KC * 2, 0, fy + 0.006, 0); K.box('tileF', C * 2, 0.012, Z - KC - TH, 0, fy + 0.006, (Z + KC - TH) / 2);
    K.box('ceil', X * 2 - TH * 2, 0.02, Z - TH + 1.6, 0, top - 0.01, (Z - TH - 1.6) / 2); for (const s of [-1, 1]) K.box('ceil', X - TH - C, 0.02, Z - TH - 1.6, s * (X - TH + C) / 2, top - 0.01, -(Z - TH + 1.6) / 2);
    for (const s of [-1, 1]) { K.box('wallC', 0.12, h, Z - KC - TH, s * (C - 0.06), my, (Z + KC - TH) / 2);                                 /* the hall's side walls at the front */
      for (const sz of [-1, 1]) { const z = sz * (KC + 0.06), a = C + T.door[0], b = C + T.door[1];
        K.box('wallC', a - C + (sz < 0 ? 0 : 0), h, 0.12, s * (C + a) / 2, my, z); K.box('wallC', X - TH - b, h, 0.12, s * (b + X - TH) / 2, my, z); K.box('wallC', b - a, h - 2.08, 0.12, s * (a + b) / 2, top - (h - 2.08) / 2, z); }
      for (const x of [3.2, 6.8]) { K.cyl('skirt', 0.07, 0.07, 0.006, s * x, top - 0.023, 0, 18); K.cyl('lamp', 0.05, 0.05, 0.004, s * x, top - 0.027, 0, 14); } }
    K.cyl('skirt', 0.07, 0.07, 0.006, 0, top - 0.023, 2.6, 18); K.cyl('lamp', 0.05, 0.05, 0.004, 0, top - 0.027, 2.6, 14); L.pool(0, fy + 0.02, 2.6, 2.4, 2.4);
  }
  /* the letterboxes in the hall, one to a flat */
  { const fy = level(0), x = -C + 0.14; K.box('box', 0.1, 0.62, 1.32, x, fy + 1.3, 3.2); for (let i = 0; i < 12; i++) K.box('gap', 0.012, 0.022, 0.2, x + 0.052, fy + 1.12 + Math.floor(i / 4) * 0.18, 2.72 + (i % 4) * 0.32); }

  /* ---------- a flat, from the one plan ---------- */
  for (let n = 1; n <= N * 4; n++) { const f = flatAt(n), fy = level(f.k), top = level(f.k + 1) - 0.3, h = top - fy, my = (fy + top) / 2, who = FLATS[n];
    const P = (u, v) => toB(f, u, v), ang = (du, dv) => Math.atan2(f.sx * du, f.sz * dv);
    const bx = (k, su, hh, sv, u, y, v, g) => { const p = P(u, v); return K.box(k, su, hh, sv, p[0], fy + y, p[1], g); };
    const rb = (k, su, hh, sv, u, y, v, r) => { const p = P(u, v); return K.rbox(k, su, hh, sv, p[0], fy + y, p[1], r); };
    const cy = (k, r0, r1, hh, u, y, v, sg) => { const p = P(u, v); return K.cyl(k, r0, r1, hh, p[0], fy + y, p[1], sg || 16); };
    const W = T.W - TH, D = T.D - TH;
    bx('oakF', T.part - 0.05, 0.014, D - 0.06, T.part / 2, 0.007, D / 2 + 0.03, 'x'); bx('oakF', W - T.part - 0.05, 0.014, D - T.bath - 0.05, (T.part + W) / 2, 0.007, (T.bath + D) / 2, 'x'); bx('tileF', W - T.part - 0.05, 0.014, T.bath - 0.1, (T.part + W) / 2, 0.007, T.bath / 2 + 0.03);
    /* the wall between the room and the bedroom (a doorway by the window), the wall of the bathroom (its door from the bedroom) */
    bx('wallP', 0.1, h, 3.75 - 0.06, T.part, h / 2, (3.75 + 0.06) / 2); bx('wallP', 0.1, h, D - 4.75, T.part, h / 2, (4.75 + D) / 2); bx('wallP', 0.1, h - 2.08, 1.0, T.part, 2.08 + (h - 2.08) / 2, 4.25);
    bx('wallP', 0.3, h, 0.1, T.part + 0.15, h / 2, T.bath); bx('wallP', W - 6.3, h, 0.1, (6.3 + W) / 2, h / 2, T.bath); bx('wallP', 1.0, h - 2.08, 0.1, 5.8, 2.08 + (h - 2.08) / 2, T.bath);
    /* plaster on the inside of the outer walls, round the windows */
    for (const [a, b] of [[0, 1.5], [3.7, 5.9], [7.5, W]]) bx('wallP', b - a, 1.4, 0.02, (a + b) / 2, 1.6, D - 0.01); if (f.k) { bx('wallP', 1.5, 0.9, 0.02, 0.75, 0.45, D - 0.01); bx('wallP', W - 3.7, 0.9, 0.02, (3.7 + W) / 2, 0.45, D - 0.01); } else bx('wallP', W, 0.9, 0.02, W / 2, 0.45, D - 0.01);   /* upstairs the room opens onto its balcony by a glazed door */ bx('wallP', W, h - 2.3, 0.02, W / 2, (2.3 + h) / 2, D - 0.01);
    for (const [a, b] of [[T.bath, 2.4], [3.6, D]]) bx('wallP', 0.02, 1.4, b - a, W - 0.01, 1.6, (a + b) / 2); bx('wallP', 0.02, 0.9, D - T.bath, W - 0.01, 0.45, (T.bath + D) / 2); bx('wallP', 0.02, h - 2.3, D - T.bath, W - 0.01, (2.3 + h) / 2, (T.bath + D) / 2);
    /* the kitchen corner along the hall wall: fridge, sink, hob, cupboards over */
    bx('inox', 0.62, 1.82, 0.62, 0.38, 0.91, 0.62); bx('gap', 0.006, 1.7, 0.012, 0.692, 0.9, 0.62 + 0.0); bx('pull', 0.02, 0.5, 0.02, 0.705, 1.15, 0.84);
    bx('cab', 0.58, 0.86, 3.3, 0.36, 0.45, 2.85); bx('gap', 0.56, 0.08, 3.3, 0.33, 0.04, 2.85); bx('worktop', 0.64, 0.04, 3.34, 0.39, T.top - 0.02, 2.85);
    for (let i = 1; i < 6; i++) bx('gap', 0.008, 0.78, 0.008, 0.652, 0.47, 1.2 + i * 0.55);
    bx('inox', 0.4, 0.012, 0.5, 0.38, T.top + 0.004, 2.2); bx('gap', 0.32, 0.006, 0.4, 0.38, T.top + 0.011, 2.2); cy('pull', 0.012, 0.012, 0.24, 0.16, T.top + 0.12, 2.2, 8); bx('pull', 0.14, 0.018, 0.018, 0.22, T.top + 0.24, 2.2);
    bx('hob', 0.5, 0.008, 0.58, 0.38, T.top + 0.004, 3.4); for (const [a, b] of [[-0.12, -0.14], [0.12, -0.14], [-0.12, 0.14], [0.12, 0.14]]) cy('gap', 0.085, 0.085, 0.004, 0.38 + a, T.top + 0.011, 3.4 + b, 20);
    bx('cabL', 0.34, 0.68, 3.3, 0.23, 1.82, 2.85); for (let i = 1; i < 6; i++) bx('gap', 0.008, 0.66, 0.008, 0.402, 1.82, 1.2 + i * 0.55); bx('inox', 0.5, 0.05, 0.58, 0.31, 1.5, 3.4);
    bx('tileW', 0.012, 0.52, 3.3, 0.068, 1.2, 2.85); cy('cup', 0.04, 0.032, 0.085, 0.3, T.top + 0.043, 4.2); cy('inox', 0.075, 0.075, 0.19, 0.3, T.top + 0.095, 3.95, 18);
    /* a table for two by the window, a sofa and a low table */
    { const p = P(T.table[0], T.table[1]); F.table(p[0], fy, p[1], 0.7, 0.7); for (const s of [T.seatA, T.seatB]) { const q = P(s[0], s[1]); F.seat(q[0], fy, q[1], ang(s[2], s[3])); } L.pendant(p[0], top - 0.02, p[1], top - fy - 1.7, 0.18); L.pool(p[0], fy + 0.75, p[1], 1.2, 1.2); }
    { const p = P(T.sofa[0], T.sofa[1]); F.sofa(p[0], fy, p[1], 1.8, ang(-1, 0)); const q = P(3.45, 1.9); F.low(q[0], fy, q[1], 0.5, 1.0); const r = P(3.55, 1.9); K.box('rugL', 2.3, 0.012, 2.4, r[0], fy + 0.02, r[1]); L.books(q[0], fy + 0.385, q[1] + 0.2, 2, n); }
    /* the bedroom: a bed against the end wall, a wardrobe, a small table by the bed */
    { const b = T.bed; bx('ward', 2.02, 0.26, 1.54, b.u, 0.15, b.v); rb('sheet', 1.98, 0.2, 1.5, b.u, 0.38, b.v, 0.05); rb('duvet', 1.42, 0.1, 1.56, b.u - 0.3, 0.5, b.v, 0.04); for (const s of [-1, 1]) rb('sheet', 0.4, 0.11, 0.62, b.u + 0.72, 0.53, b.v + s * 0.36, 0.05); bx('ward', 0.06, 1.0, 1.6, b.u + 1.03, 0.5, b.v);
      bx('ward', 0.4, 0.44, 0.32, 7.9, 0.22, 4.68); cy('inox', 0.05, 0.06, 0.012, 7.9, 0.446, 4.68, 14); cy('inox', 0.006, 0.006, 0.2, 7.9, 0.55, 4.68, 6); cy('shade', 0.07, 0.1, 0.14, 7.9, 0.7, 4.68, 20);
      bx('ward', 1.5, 2.1, 0.56, 7.38, 1.05, T.bath + 0.33); for (const i of [-1, 0, 1]) { if (i) bx('gap', 0.006, 2.0, 0.006, 7.38 + i * 0.25, 1.05, T.bath + 0.612); bx('pull', 0.014, 0.3, 0.014, 7.38 + i * 0.5 - 0.2, 1.05, T.bath + 0.62); }
      const p = P(6.7, 3.5); K.cyl('skirt', 0.07, 0.07, 0.006, p[0], top - 0.023, p[1], 18); K.cyl('lamp', 0.05, 0.05, 0.004, p[0], top - 0.027, p[1], 14); }
    /* the bathroom: a basin under a mirror, a WC, a shower behind a glass screen */
    { bx('tileW', W - T.part - 0.1, h, 0.012, (T.part + W) / 2, h / 2, 0.066); bx('tileW', 0.012, h, T.bath - 0.1, W - 0.006, h / 2, T.bath / 2);
      bx('ward', 0.6, 0.6, 0.42, 5.65, 0.52, 0.33); rb('enamel', 0.64, 0.1, 0.46, 5.65, 0.87, 0.33, 0.04); bx('gap', 0.4, 0.004, 0.26, 5.65, 0.922, 0.33); cy('pull', 0.011, 0.011, 0.16, 5.65, 1.0, 0.16, 8); bx('mirror', 0.56, 0.7, 0.008, 5.65, 1.55, 0.078); bx('lamp', 0.5, 0.025, 0.025, 5.65, 1.97, 0.09);
      rb('enamel', 0.38, 0.38, 0.5, 6.7, 0.21, 0.5, 0.08); rb('enamel', 0.4, 0.03, 0.5, 6.7, 0.415, 0.5, 0.012); rb('enamel', 0.44, 0.36, 0.18, 6.7, 0.62, 0.17, 0.03); bx('pull', 0.06, 0.008, 0.04, 6.7, 0.806, 0.17);
      bx('enamel', 0.92, 0.06, T.bath - 0.14, W - 0.47, 0.03, T.bath / 2 + 0.01); bx('frost', 0.012, 1.95, T.bath - 0.14, W - 0.94, 1.0, T.bath / 2 + 0.01); cy('pull', 0.012, 0.012, 0.3, W - 0.2, 2.0, 0.24, 8); cy('pull', 0.07, 0.07, 0.014, W - 0.32, 2.0, 0.36, 16);
      const p = P(6.3, 1.0); K.cyl('lamp', 0.05, 0.05, 0.004, p[0], top - 0.027, p[1], 14); }
    /* a light over the room, and one by the door */
    for (const [u, v] of [[2.7, 1.3], [3.6, 2.6]]) { const p = P(u, v); K.cyl('skirt', 0.07, 0.07, 0.006, p[0], top - 0.023, p[1], 18); K.cyl('lamp', 0.05, 0.05, 0.004, p[0], top - 0.027, p[1], 14); }

    /* the door: an oak leaf hung on the hall side, opening into the flat; its number on it, the tenant's name beside it */
    { const hinge = P(T.door[0] + 0.02, 0.06), piv = new THREE.Group(); piv.position.set(hinge[0], fy, hinge[1]); piv.userData.ghost = true; G.add(piv);
      const w = T.door[1] - T.door[0] - 0.04, g = new THREE.BoxGeometry(w, 2.06, 0.045); g.translate(f.sx * w / 2, 1.03, 0); const m = new THREE.Mesh(g, M.doorF); piv.add(m);
      for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.13, 10), M.pull); q.rotation.z = PI / 2; q.position.set(f.sx * (w - 0.1), 1.02, s * 0.05); piv.add(q); }
      const num = plaque(env, String(n), 0.16, 0.16, { bg: '#22242a', fg: '#efe9dc', edge: 0x2a2c30, metal: 0.4, rough: 0.5, glow: 0.1, size: 0.62, depth: 0.008 }); num.position.set(f.sx * w / 2, 1.62, -f.sz * 0.03); num.rotation.y = f.sz > 0 ? PI : 0; piv.add(num);
      if (who) { const nm = plaque(env, who.name + (who.with ? ' & ' + who.with : ''), who.with ? 0.42 : 0.3, 0.1, { bg: '#e9e4d8', fg: '#22242a', edge: 0x8d9195, metal: 0.3, rough: 0.6, glow: 0.06, size: 0.66, weight: 600, depth: 0.008 }); const p = P(T.door[1] + 0.3, -0.002); nm.position.set(p[0], fy + 1.42, p[1] - f.sz * 0.0); nm.rotation.y = f.sz > 0 ? PI : 0; nm.userData.ghost = true; G.add(nm); }
      const a = P(T.door[0], 0.06), b = P(T.door[1], 0.06), wa = FL.world(a[0], 0, a[1]), wb = FL.world(b[0], 0, b[1]);
      doors[n] = { n, k: f.k, piv, open: false, e: 0, dir: -f.sx * f.sz, seg: solids.seg(wa.x, wa.z, wb.x, wb.z, 0.1) }; }
  }
  const gym = D.gym ? buildGym(env, K, G, M) : null;
  /* the walls and lamps of the top floor are not in the way of someone on the roof above them */
  { host.updateWorldMatrix(true, false); const cap = host.localToWorld(new THREE.Vector3(0, level(N) - 0.25, 0)).y; const ms = settle(K, G, /^(lamp|rug|rugL|shade|weave|oakF|tileF|ceil|gMatA|gMatB|gMatC)$/); for (const m of ms) if (!/^g[A-Z]/.test(m.userData.k)) m.userData.blockCap = cap;
    /* storey by storey: only the one he is on is drawn, with the one below while he is at the stair, and the next up once he is half way there */
    var floors = storeys(ms, G, Array.from({ length: N }, (_, i) => level(i + 1) - 0.31)); }
  FL.doors = doors;
  const it = room(G, seats, own, L, {
    doors, gym,
    tick(dt, who, onFoot) { if (gym) gym.tick(dt); { const y = (who.y || 0) - 0.15, lx = host.worldToLocal(_w.set(who.x, 0, who.z)).x, stair = Math.abs(lx) < C + 1.2, inn = onFoot && !who.far; floors.forEach((g, k) => { const d = y - level(k); g.visible = inn ? d > -1.7 && d < (stair ? S + 0.4 : S - 0.9) : k === 0; }); }
      const fl = (who.y || 0) - 0.15 > level(N - 1) + 1.5 ? -1 /* on the roof: no flat's door is in his way */ : Math.max(0, Math.min(N - 1, Math.round(((who.y || 0) - 0.15 - B.F) / S)));
      for (const n in doors) { const d = doors[n]; d.e += ((d.open ? 1 : 0) - d.e) * Math.min(1, dt * 4); const e = d.e * d.e * (3 - 2 * d.e); d.piv.rotation.y = d.dir * e * 1.45; d.seg.off = !onFoot || d.k !== fl || d.e > 0.6; } } });
  const disp = it.dispose; it.dispose = () => { solids.remove(Object.values(doors).map((d) => d.seg)); FL.doors = {}; if (gym) gym.dispose(); disp(); };
  return it;
}
