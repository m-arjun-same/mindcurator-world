/* Mind Curator World — inside Free Sample: the lobby in the foot of the core, a stair up, and the glass vitrine you walk round in
   the air with the sample hung in the middle of it.
   Lobby: the step on the wall, a bench. Upstairs in the core: what the sample is, in the studio's words. In the glass: the back of the
   exhibit carries the headline; a lounge in the side wing.
   Same local metres as js/lm/free-sample.js. */
import * as THREE from 'three';
import { kit, V, workScreen } from '../kit.js';
import { furniture, fittings, roomMats, settle, room, board, note } from '../inkit.js';
import { RM } from '../lm/free-sample.js';

export default async function ({ env, manager, M: M0 }, host) {
  const G = new THREE.Group(), seats = [], PI = Math.PI, MC = window.MC || {}, ST = (MC.STEPS || []).find((s) => s.slug === 'free-sample') || {}, si = (MC.STEPS || []).indexOf(ST);
  const { M, own, mk } = roomMats(M0, ({ std, tint }) => ({
    oakD: tint(M0.oak, 0x6f6a62, 0.3), leather: std({ color: 0x4a3a2e, roughness: 0.62 }), wool: std({ color: 0xb4b0a6, roughness: 0.98 }), bronzeI: tint(M0.bronze, 0x8a7558, 0.7) }));
  const K = kit(M), KW = kit(M) /* what is walked on: the stair and its landing */, L = fittings(env, K, G, mk);
  const F = furniture(K, seats, { fabric: 'wool', base: 'steel', wood: 'birch', leg: 'steel', hide: 'leather' }), Fd = furniture(K, seats, { fabric: 'leather', base: 'steel', wood: 'oakD', leg: 'steel', hide: 'leather' });
  const FS = furniture(KW, [], { wood: 'birch', leg: 'steel' });
  const y0 = RM.Y, y1 = RM.Y1, ym = y0 + (y1 - y0) * 12 / 23;

  /* ---------- the stair: two flights and a landing in the left of the core ---------- */
  FS.stair(V(-4.62, y0, -1.5), V(-4.62, ym, -4.6), 1.08, { rail: 1 });
  KW.box('birch', RM.sx - RM.x0, 0.06, 1.3, (RM.x0 + RM.sx) / 2, ym - 0.03, -5.25, 'x'); KW.box('steel', RM.sx - RM.x0, 0.14, 0.05, (RM.x0 + RM.sx) / 2, ym - 0.13, -4.6);
  FS.stair(V(-3.46, ym, -4.6), V(-3.46, y1, -1.8), 1.08, { rail: 0 });
  KW.rail(V(RM.sx + 0.04, y1, RM.z0 + 0.1), V(RM.sx + 0.04, y1, -1.85), 1.05, 'steel');
  KW.rail(V(RM.x0 + 0.1, y1, -1.82), V(-4.05, y1, -1.82), 1.05, 'steel');

  /* ---------- the lobby ---------- */
  { L.framed(board(env, 'step', 2.3, 1.45, { i: si }), 2.3, 1.45, RM.x1 - 0.03, y0 + 1.7, -3.4, -PI / 2); L.wash(RM.x1 - 0.07, y0 + 1.8, -3.4, 3.0, 3.0, -PI / 2);
    Fd.bench(RM.x1 - 0.42, y0, -4.6, 1.9, -PI / 2); L.pendant(-1.3, y1 - 0.2, -3.2, 1.0, 0.24); L.pool(-1.3, y0 + 0.02, -3.2, 2.6, 2.6);
    L.spot(-1.3, y1 - 0.2, -1.2); }

  /* ---------- upstairs in the core ---------- */
  { L.framed(note(env, 2.4, 2.0, { k: ST.nick, t: ST.aboutHead ? ['See it first.', 'Decide after.'] : [], body: ST.about, bs: 5.4 }), 2.4, 2.0, -1.35, y1 + 1.6, RM.z0 + 0.03, 0); L.wash(-1.35, y1 + 1.7, RM.z0 + 0.07, 3.0, 3.0, 0);
    for (const z of [-4.6, -2.0]) L.spot(-1.35, RM.C, z); }

  /* ---------- in the glass ---------- */
  { /* the back of the exhibit: the headline, and the five things that happen */
    const bx = 1.4, bz = 1.9 - 0.075;
    L.hang(note(env, 4.0, 3.0, { k: 'Step ' + String(si + 1).padStart(2, '0'), t: ST.headline || [], ts: 10, list: ST.stops, ls: 5 }), bx - 1.9, y1 + 3.1, bz, PI);
    const more = await workScreen(env, manager, 10, 3.4, 2.1, { px: 900 }); L.hang(more, bx + 2.2, y1 + 3.1, bz, PI);
    /* the lounge in the side wing */
    const cx = 4.3, cz = -3.0; K.box('rug', 4.6, 0.014, 3.6, cx, y1 + 0.007, cz);
    F.sofa(cx, y1, cz - 1.5, 2.8, 0); Fd.chair(cx - 2.0, y1, cz + 0.3, PI / 2); Fd.chair(cx + 2.0, y1, cz + 0.3, -PI / 2);
    F.low(cx, y1, cz + 0.3, 1.1, 0.7); L.books(cx - 0.2, y1 + 0.385, cz + 0.3, 3, 2); L.pool(cx, y1 + 0.4, cz + 0.2, 3.2, 2.8);
    K.cyl('steel', 0.012, 0.012, 1.5, cx + 1.75, y1 + 0.75, cz - 1.7, 8); K.cyl('steel', 0.15, 0.15, 0.02, cx + 1.75, y1 + 0.01, cz - 1.7, 16); K.cyl('shade', 0.11, 0.17, 0.26, cx + 1.75, y1 + 1.6, cz - 1.7, 24);
  }

  for (const m of KW.done(G)) { m.castShadow = false; m.receiveShadow = false; }
  settle(K, G);
  return room(G, seats, own, L);
}
