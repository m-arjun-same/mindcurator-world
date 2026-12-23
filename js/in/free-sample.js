/* Mind Curator World — inside Free Sample: the lobby in the foot of the core, a stair up, and the glass vitrine you walk round in
   the air with the sample hung in the middle of it.
   Lobby: the step on the wall, a bench. Upstairs in the core: what the sample is, in the studio's words. In the glass: the back of the
   exhibit carries the headline; a lounge in the side wing.
   Same local metres as js/lm/free-sample.js. */
import * as THREE from 'three';
import { kit, V, workScreen } from '../kit.js?v=232';
import { furniture, fittings, roomMats, settle, room, board, note, wovenMat, rugPlane, tableLamp, floorPlant, potPlant, workWall, cloth } from '../inkit.js?v=232';
import { RM } from '../lm/free-sample.js?v=232';

export default async function ({ env, manager, M: M0 }, host) {
  const G = new THREE.Group(), seats = [], PI = Math.PI, MC = window.MC || {}, ST = (MC.STEPS || []).find((s) => s.slug === 'free-sample') || {}, si = (MC.STEPS || []).indexOf(ST);
  const { M, own, mk } = roomMats(M0, ({ std, tint, mk }) => ({
    oakD: tint(M0.oak, 0x6f6a62, 0.3), leather: std({ color: 0x4a3a2e, roughness: 0.62 }), wool: cloth(std({ color: 0xb4b0a6, roughness: 0.98 })), bronzeI: tint(M0.bronze, 0x8a7558, 0.7), pot: std({ color: 0x2c2d2f, roughness: 0.5 }), weave: wovenMat(env, mk, '#6b665e', '#3a3733', '#a39c8c', 0.1),
    plant: std({ color: 0x3d6b35, roughness: 0.5, emissive: 0x16260f, emissiveIntensity: 0.6 }), plant2: std({ color: 0x66943f, roughness: 0.5, emissive: 0x1c2e12, emissiveIntensity: 0.6 }) }));
  own.push(M.weave.userData.tex);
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
  { L.framed(board(env, 'step', 2.3, 1.45, { tone: 'free-sample', i: si }), 2.3, 1.45, RM.x1 - 0.03, y0 + 1.7, -2.5, -PI / 2); L.wash(RM.x1 - 0.07, y0 + 1.8, -2.5, 3.0, 3.0, -PI / 2);
    Fd.bench(RM.sx + 0.34, y0, -3.3, 1.5, PI / 2);   /* against the stair, clear of the lift */ L.pendant(-1.3, y1 - 0.2, -3.2, 1.0, 0.24); L.pool(-1.3, y0 + 0.02, -3.2, 2.6, 2.6);
    L.spot(-1.3, y1 - 0.2, -1.2);
    /* a rug under the lamp; birch boarding to dado height along the right wall; against the back wall a console with a lamp, books
       and a plant under one more of the studio's sites; a tall plant in the corner by the stair */
    rugPlane(K, 'weave', -1.35, y0, -3.2, 2.2, 3.0);
    L.panelledZ('birch', RM.LIFT.z1 + 0.2, -0.75, y0 + 0.02, y0 + 0.95, RM.x1 - 0.012, 1.02, -1); K.box('steel', 0.03, 0.02, -0.75 - RM.LIFT.z1 - 0.2, RM.x1 - 0.03, y0 + 0.96, (RM.LIFT.z1 + 0.2 - 0.75) / 2);
    { const cx = -2.17, cz = RM.z0 + 0.24;   /* moved along: the lift stands in the corner */ K.rbox('birch', 1.5, 0.045, 0.38, cx, y0 + 0.8, cz, 0.015); for (const s of [-1, 1]) K.box('steel', 0.03, 0.78, 0.3, cx + s * 0.68, y0 + 0.39, cz); K.box('steel', 1.36, 0.03, 0.03, cx, y0 + 0.2, cz);
      tableLamp(K, cx - 0.52, y0 + 0.823, cz, 'steel'); L.books(cx + 0.05, y0 + 0.823, cz, 3, 5); K.cyl('pot', 0.07, 0.055, 0.12, cx + 0.52, y0 + 0.883, cz, 14); potPlant(K, cx + 0.52, y0 + 0.948, cz, 0.22, 4, 14); L.pool(cx - 0.52, y0 + 0.83, cz, 0.9, 0.45);
      const w = await workScreen(env, manager, 12, 1.3, 0.82, { tone: 'free-sample', caption: false, glow: 0.6, px: 512 }); L.framed(w, 1.3, 0.82, cx, y0 + 1.75, RM.z0 + 0.03, 0); L.wash(cx, y0 + 1.8, RM.z0 + 0.07, 2.2, 2.2, 0); }
    floorPlant(K, RM.sx + 0.42, y0, -0.85, 0.5, 0.72, 7); }

  /* ---------- upstairs in the core ---------- */
  { L.framed(note(env, 1.8, 1.5, { tone: 'free-sample', k: ST.nick, t: ST.aboutHead ? ['See it first.', 'Decide after.'] : [], body: ST.about, bs: 5.4 }), 1.8, 1.5, -0.75, y1 + 1.6, RM.z1 - 0.03, PI); L.wash(-0.75, y1 + 1.7, RM.z1 - 0.07, 2.4, 2.6, PI);
    for (const z of [-4.6, -2.0]) L.spot(-1.35, RM.C, z); }

  /* ---------- in the glass ---------- */
  { /* the back of the exhibit: the headline, and the five things that happen */
    const bx = 1.4, bz = 1.9 - 0.075;
    L.hang(note(env, 4.0, 3.0, { tone: 'free-sample', k: 'Step ' + String(si + 1).padStart(2, '0'), t: ST.headline || [], ts: 10, list: ST.stops, ls: 5 }), bx - 1.9, y1 + 3.1, bz, PI);
    const more = await workScreen(env, manager, 10, 3.4, 2.1, { tone: 'free-sample', px: 900 }); L.hang(more, bx + 2.2, y1 + 3.1, bz, PI);
    /* the lounge in the side wing */
    const cx = 4.3, cz = -3.0; K.box('rug', 4.6, 0.014, 3.6, cx, y1 + 0.007, cz);
    F.sofa(cx, y1, cz - 1.5, 2.8, 0); Fd.chair(cx - 2.0, y1, cz + 0.3, PI / 2); Fd.chair(cx + 2.0, y1, cz + 0.3, -PI / 2);
    F.low(cx, y1, cz + 0.3, 1.1, 0.7); L.books(cx - 0.2, y1 + 0.385, cz + 0.3, 3, 2); L.pool(cx, y1 + 0.4, cz + 0.2, 3.2, 2.8);
    /* the desk stands against the concrete of the core (the one solid wall up here), beside the way out of it: a lamp, papers pinned
       over it, a shelf of files, the lounge behind the chair. For whoever he gives a desk here */
    Fd.table(0.77, y1, -1.2, 0.62, 1.2); Fd.seat(1.42, y1, -1.2, -PI / 2); tableLamp(K, 0.68, y1 + 0.743, -1.62, 'steel'); L.books(0.72, y1 + 0.743, -0.82, 2, 9);
    workWall(K, L, RM.x1 + 0.25 /* the core's face up here stands a quarter of a metre proud of the room's line */, y1, -1.2, PI / 2, { w: 0.9, h: 0.6, at: 1.42, frame: 'steel', wood: 'oakD', shelf: 1.95 });
    K.cyl('steel', 0.012, 0.012, 1.5, cx + 1.75, y1 + 0.75, cz - 1.7, 8); K.cyl('steel', 0.15, 0.15, 0.02, cx + 1.75, y1 + 0.01, cz - 1.7, 16); K.cyl('shade', 0.11, 0.17, 0.26, cx + 1.75, y1 + 1.6, cz - 1.7, 24);
  }

  for (const m of KW.done(G)) { m.castShadow = false; m.receiveShadow = false; }
  settle(K, G);
  return room(G, seats, own, L);
}
