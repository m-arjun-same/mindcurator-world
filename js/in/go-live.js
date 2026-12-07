/* Mind Curator World — inside Go-Live: the launch hall under the podium's white vault, and the lounge on the first terrace.
   The hall: the step written on a stone stele facing the door, the invoice and the domain on two more, a wall of live sites on
   either side with a lounge in front of each, a desk by the door, a long table at the back where the invoice is settled.
   The stair winds round the core to the first terrace: two lounges looking out through the glass, a table, the facts on a stele,
   and a door out to the planted deck.
   Same local metres as js/lm/go-live.js. */
import * as THREE from 'three';
import { kit, workScreen } from '../kit.js';
import { furniture, fittings, roomMats, settle, room, board, note } from '../inkit.js';
import { RM } from '../lm/go-live.js';

export default async function ({ env, manager, M: M0 }, host) {
  const G = new THREE.Group(), seats = [], PI = Math.PI, MC = window.MC || {}, ST = (MC.STEPS || []).find((s) => s.slug === 'go-live') || {}, si = (MC.STEPS || []).indexOf(ST);
  const { M, own, mk } = roomMats(M0, ({ std, tint }) => ({
    oakD: tint(M0.oak, 0x6f6a62, 0.3), stoneB: tint(M0.basalt, 0x2c2d31, 0.4), stoneW: std({ color: 0xd6d3cc, roughness: 0.55 }), leather: std({ color: 0x4a3a2e, roughness: 0.62 }),
    wool: std({ color: 0xbdb9ae, roughness: 0.98 }), woolD: std({ color: 0x55585c, roughness: 0.98 }), brassI: tint(M0.brass, 0xb8975a, 0.9) }));
  const K = kit(M), L = fittings(env, K, G, mk);
  const F = furniture(K, seats, { fabric: 'wool', base: 'steel', wood: 'oakD', leg: 'steel', hide: 'leather' }), Fd = furniture(K, seats, { fabric: 'leather', base: 'steel', wood: 'birch', leg: 'steel', hide: 'leather' });
  /* a stone stele carrying a board. ry: 0 faces +z, PI faces -z, PI/2 faces +x, -PI/2 faces -x */
  const stele = (mesh, w, h, x, y, z, ry, k = 'stoneB') => { const ax = Math.abs(Math.sin(ry)) > 0.5, t = 0.32, n = [Math.sin(ry), Math.cos(ry)];
    K.box(k, ax ? t : w + 0.4, h + 0.5, ax ? w + 0.4 : t, x, y + (h + 0.5) / 2, z); K.box('steel', ax ? t + 0.04 : w + 0.44, 0.03, ax ? w + 0.44 : t + 0.04, x, y + h + 0.515, z);
    L.hang(mesh, x + n[0] * (t / 2 + 0.012), y + 0.3 + h / 2, z + n[1] * (t / 2 + 0.012), ry); L.wash(x + n[0] * (t / 2 + 0.02), y + 0.3 + h / 2, z + n[1] * (t / 2 + 0.02), w + 0.8, h + 0.9, ry); };
  const hangTo = (x, z, yLow, r = 0.2) => { const top = RM.ceil(Math.hypot(x, z)) - 0.05; L.pendant(x, top, z, top - yLow - 0.2, r); };

  /* ================= the launch hall ================= */
  { const fy = RM.Y;
    stele(board(env, 'step', 4.2, 2.6, { i: si }), 4.2, 2.6, 0, fy, 13, 0);
    stele(note(env, 2.5, 2.5, { k: 'Document 3 of 4', t: 'Invoice', body: (ST.about || [])[0], list: (ST.stops || []).slice(0, 3) }), 2.5, 2.5, -8.6, fy, 15.5, 0);
    stele(note(env, 2.5, 2.5, { k: ST.nick, t: ['Your domain.', 'Live site.'], body: (ST.about || [])[1], list: (ST.stops || []).slice(3) }), 2.5, 2.5, 8.6, fy, 15.5, 0);
    /* a wall of live sites on either side, a lounge in front of each */
    const picks = [[3, 7, 12], [14, 19, 23]];
    for (const s of [-1, 1]) { const wx = s * 17.6, shots = await Promise.all(picks[s < 0 ? 0 : 1].map((i) => workScreen(env, manager, i, 2.7, 1.65, { px: 900 })));
      K.box('stoneB', 0.4, 3.4, 10.4, wx, fy + 1.7, -0.5); K.box('steel', 0.44, 0.03, 10.44, wx, fy + 3.415, -0.5);
      shots.forEach((m, i) => L.framed(m, 2.7, 1.65, wx - s * 0.2, fy + 1.75, -0.5 + (i - 1) * 3.3, -s * PI / 2));
      for (let i = 0; i < 4; i++) L.wash(wx - s * 0.26, fy + 1.8, -0.5 + (i - 1.5) * 3.3, 0.9, 3.4, -s * PI / 2);
      const sx = s * 12.6; K.box('rug', 4.6, 0.014, 6.6, s * 13.9, fy + 0.007, -0.5);
      F.sofa(sx, fy, -0.5, 3.4, s * PI / 2); Fd.chair(s * 14.6, fy, -3.3, 0); Fd.chair(s * 14.6, fy, 2.3, PI);
      F.low(s * 14.5, fy, -0.5, 0.8, 1.5); L.books(s * 14.5, fy + 0.385, -0.9, 3, 2); L.books(s * 14.52, fy + 0.385, -0.05, 2, 5);
      hangTo(s * 14.5, -0.5, fy + 2.3, 0.36); L.pool(s * 14.2, fy + 0.4, -0.5, 4.0, 4.6); }
    /* the desk by the door, a bench on the other side */
    { const x = 8.2, z = 21.2; K.rbox('oakD', 3.6, 0.05, 0.75, x, fy + 0.735, z, 0.012); K.box('stoneW', 3.5, 0.71, 0.08, x, fy + 0.355, z + 0.3); for (const dx of [-1.7, 1.7]) K.box('stoneW', 0.08, 0.71, 0.66, x + dx, fy + 0.355, z);
      for (const dx of [-0.8, 0.8]) { F.stool(x + dx, fy, z - 0.8, 0); hangTo(x + dx, z, fy + 1.75, 0.14); } L.books(x + 1.2, fy + 0.76, z - 0.05, 3, 4); L.pool(x, fy + 0.77, z, 3.6, 1.2);
      Fd.bench(-8.2, fy, 21.2, 3.4, 0); L.pool(-8.2, fy + 0.47, 21.2, 3.8, 1.2); }
    /* the long table at the back, where the invoice is settled: eight chairs, the papers, three shades */
    { const tz = -15.5; K.box('rugL', 6.0, 0.012, 3.4, 0, fy + 0.006, tz);
      Fd.table(0, fy, tz, 4.6, 1.1); for (const dx of [-1.65, -0.55, 0.55, 1.65]) { Fd.seat(dx, fy, tz - 0.9, 0); Fd.seat(dx, fy, tz + 0.9, PI); }
      for (const dx of [-1.5, 0, 1.5]) hangTo(dx, tz, fy + 1.7, 0.22); L.pool(0, fy + 0.76, tz, 5.2, 1.8);
      for (const dx of [-0.9, 0.4]) K.box('paper', 0.21, 0.004, 0.3, dx, fy + 0.742, tz + 0.1); L.books(1.6, fy + 0.74, tz - 0.05, 3, 6); }
  }

  /* ================= the lounge on the first terrace ================= */
  { const fy = RM.Y1 + 0.03, cy = RM.C1;
    for (const s of [-1, 1]) { const cx = s * 9.5, zo = s > 0 ? -8.6 : 0;      /* the right-hand one sits further back, clear of the door to the deck */
      K.box('rug', 5.4, 0.014, 3.6, cx, fy + 0.007, 9.2 + zo);
      F.sofa(cx, fy, 8.0 + zo, 3.0, 0); Fd.chair(cx - 2.2, fy, 9.9 + zo, PI / 2); Fd.chair(cx + 2.2, fy, 9.9 + zo, -PI / 2);
      F.low(cx, fy, 9.8 + zo, 1.1, 0.7); L.books(cx - 0.2, fy + 0.385, 9.8 + zo, 3, s + 3); L.pendant(cx, cy, 9.8 + zo, 1.15, 0.3); L.pool(cx, fy + 0.4, 9.6 + zo, 3.4, 2.8); }
    { const tz = -11.5; K.box('rugL', 4.8, 0.012, 3.2, 0, fy + 0.006, tz);
      Fd.table(0, fy, tz, 3.4, 1.0); for (const dx of [-1.1, 0, 1.1]) { Fd.seat(dx, fy, tz - 0.85, 0); Fd.seat(dx, fy, tz + 0.85, PI); }
      for (const dx of [-0.9, 0.9]) L.pendant(dx, cy, tz, 1.2, 0.2); L.pool(0, fy + 0.76, tz, 4.0, 1.7); L.books(-1.1, fy + 0.74, tz, 3, 2); }
    stele(note(env, 2.3, 2.1, { k: ST.nick, t: ST.headline || [], ts: 10.5 }), 2.3, 2.1, 10.5, fy, -8.2, -PI / 2);
    stele(board(env, 'facts', 2.6, 2.1, { n: 7 }), 2.6, 2.1, -12.2, fy, -5.5, PI / 2);
    /* a bench by the door to the deck */
    Fd.bench(3.0, fy, 15.4, 2.4, PI);
  }

  settle(K, G);
  return room(G, seats, own, L);
}
