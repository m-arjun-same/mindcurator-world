/* Mind Curator World — inside Approval: a steel stair of six flights in the left leg of the gate, and the viewing room in the beam.
   At the foot: the step on the wall, a bench. On the way up: a number at each landing. In the room: the stair comes up by the
   front glass; across the opening, the five things that happen here; a sofa that looks out over the road the site will go down;
   chairs at the desks; at the far end the site that is waiting for a yes, with what the revision rounds are, and a sofa to see it from.
   Same local metres as js/lm/approval.js. */
import * as THREE from 'three';
import { kit, V, workScreen } from '../kit.js?v=241';
import { furniture, fittings, roomMats, settle, room, board, note, cloth } from '../inkit.js?v=241';
import { RM } from '../lm/approval.js?v=241';

export default async function ({ env, manager, M: M0 }, host) {
  const G = new THREE.Group(), seats = [], PI = Math.PI, MC = window.MC || {}, ST = (MC.STEPS || []).find((s) => s.slug === 'approval') || {}, si = (MC.STEPS || []).indexOf(ST);
  const { M, own, mk } = roomMats(M0, ({ std, tint }) => ({
    plateS: tint(M0.plate, 0x4a4d52, 0.5), tread: tint(M0.oak, 0x9aa2a4, 0.3), wool: cloth(std({ color: 0xb9b5ab, roughness: 0.98 })), leather: std({ color: 0x4a3a2e, roughness: 0.62 }),
    green: std({ color: 0x031a0a, emissive: 0x00b836, emissiveIntensity: 1.3, roughness: 0.4 }), lit: M0.lit }));
  const K = kit(M), KW = kit(M) /* what is walked on */, L = fittings(env, K, G, mk);
  const F = furniture(K, seats, { fabric: 'wool', base: 'steel', wood: 'birch', leg: 'steel', hide: 'leather' }), Fd = furniture(K, seats, { fabric: 'leather', base: 'steel', wood: 'ply', leg: 'steel', hide: 'leather' });
  const FS = furniture(KW, [], { wood: 'tread', leg: 'steel' });
  const y0 = RM.Y, yT = RM.T, N = RM.N, Y = (i) => y0 + (yT - y0) * i / N, xm = (RM.xa + RM.xb) / 2, wd = RM.xb - RM.xa - 0.04, zs = RM.zs;

  /* ---------- the stair: six flights, up the left lane and back down the right one, landings at either end ---------- */
  for (let i = 0; i < N; i++) { const odd = i % 2, x = odd ? RM.LB : RM.LA, za = odd ? -zs : zs;
    FS.stair(V(x, Y(i), za), V(x, Y(i + 1), -za), 1.8, { rail: 1 });
    if (i < N - 1) { const z = -za, zc = z + Math.sign(z) * (RM.zb - zs - 0.02) / 2, d = RM.zb - zs - 0.02, y = Y(i + 1);
      KW.box('plateS', wd, 0.03, d, xm, y - 0.015, zc); KW.box('steel', wd, 0.16, 0.06, xm, y - 0.11, z + Math.sign(z) * 0.03); KW.box('steel', wd, 0.12, 0.05, xm, y - 0.09, zc);
      K.box('lit', wd - 1.0, 0.015, 0.05, xm, y - 0.2, z + Math.sign(z) * 0.5);          /* a line of light under each landing */
      /* the number of the floor you have reached, on the wall you face */
      L.hang(L.text(0.9, 0.9, (g, W, H) => { g.fillStyle = (() => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#16324e'); gr.addColorStop(0.55, '#0d1d30'); gr.addColorStop(1, '#2b1c0e'); return gr; })(); g.fillRect(0, 0, W, H); g.fillStyle = '#ff7d1f'; g.fillRect(0, 0, W * 0.34, Math.max(2, H * 0.008)); g.fillStyle = '#ff7d1f'; g.font = '300 ' + H * 0.62 + 'px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), W / 2, H * 0.54); }, { px: 256, glow: 0.8 }),
        odd ? RM.LB : RM.LA, y + 1.75, z > 0 ? RM.zb - 0.035 : RM.za + 0.035, z > 0 ? PI : 0); } }
  /* a slim green line climbs the middle of the shaft between the two lanes */
  K.box('green', 0.03, yT - y0 - 0.4, 0.03, xm, (yT + y0) / 2, zs + 0.6); K.box('green', 0.03, Y(N - 1) - y0 - 0.4, 0.03, xm, (Y(N - 1) + y0) / 2, -zs - 0.6);

  /* ---------- at the foot ---------- */
  { L.framed(board(env, 'step', 2.2, 1.4, { tone: 'approval', i: si }), 2.2, 1.4, RM.xb - 0.035, y0 + 1.7, -0.2, -PI / 2); L.wash(RM.xb - 0.08, y0 + 1.8, -0.2, 3.0, 3.0, -PI / 2);
    Fd.bench(RM.LB, y0, RM.zb - 0.36, 1.6, PI); L.spot(RM.LB, Y(2) - 0.16, zs + 0.7); L.pool(RM.LB, y0 + 0.02, 0, 2.0, 4.0); }

  /* ---------- the viewing room ---------- */
  { const fy = yT, cy = RM.C, gx = RM.gx;
    /* across the opening: what happens here */
    L.framed(note(env, 2.0, 2.5, { tone: 'approval', k: 'Step ' + String(si + 1).padStart(2, '0') + '  \u00b7  ' + (ST.nick || ''), t: ST.headline || [], ts: 10.5, list: ST.stops, ls: 5.4 }), 2.0, 2.5, -gx + 0.035, fy + 1.75, -0.6, PI / 2); L.wash(-gx + 0.08, fy + 1.9, -0.6, 3.0, 3.6, PI / 2);
    /* the sofa that looks out over the road, a side table, a rug */
    K.box('rug', 4.4, 0.014, 2.6, -3.3, fy + 0.007, 1.5); F.sofa(-3.3, fy, 1.0, 3.0, 0); F.low(-5.45, fy, 1.0, 0.6, 0.6); L.books(-5.45, fy + 0.385, 1.0, 3, 2); L.pool(-3.3, fy + 0.4, 1.4, 3.6, 2.2);
    K.box('rug', 4.0, 0.014, 2.6, 1.9, fy + 0.007, 1.5); Fd.chair(1.0, fy, 1.0, 0); Fd.chair(2.8, fy, 1.0, 0); F.low(1.9, fy, 1.0, 0.5, 0.5);
    /* chairs at the desks */
    for (const x of [-3.4, 0.8, 5.0]) for (const dx of [-0.5, 0.5]) Fd.seat(x + dx, fy, -0.62, PI);
    /* the far end: the site that waits for a yes, and what a revision round is; a sofa to look at it from */
    { const scr = await workScreen(env, manager, 6, 3.2, 2.0, { tone: 'approval', px: 1100 }); L.framed(scr, 3.2, 2.0, gx - 0.035, fy + 1.85, 0, -PI / 2); L.wash(gx - 0.08, fy + 1.9, 0, 4.0, 3.4, -PI / 2);
      K.box('green', 0.03, 0.03, 3.36, gx - 0.05, fy + 0.74, 0);
      L.framed(note(env, 1.5, 2.0, { tone: 'approval', k: 'Revision rounds', t: ['Part of', 'the package.'], ts: 12, body: ST.about, bs: 6.4 }), 1.5, 2.0, -gx + 0.035, fy + 1.85, 2.3, PI / 2);      /* moved across the room: the lift's doors are where it hung */
      L.framed(note(env, 1.5, 2.0, { tone: 'approval', k: 'Before it goes live', t: ['You review.', 'We revise.', 'You approve.'], ts: 11, list: ['Basic: 1 revision', 'Advance: 2 revisions'], ls: 7 }), 1.5, 2.0, gx - 0.035, fy + 1.85, 2.6, -PI / 2);
      K.box('rugL', 3.0, 0.014, 3.4, 7.9, fy + 0.007, 0); F.sofa(7.2, fy, 0, 2.4, PI / 2); L.pool(8.2, fy + 0.3, 0, 3.0, 3.2);
      for (const z of [-2.6, 0, 2.6]) L.spot(gx - 1.3, cy, z); }
  }

  /* ---------- the lift lobby at the foot of the right leg: the step, a light over the door ---------- */
  { const x0 = RM.bx0, x1 = RM.bx1, zc = 1.6; L.framed(note(env, 1.5, 1.9, { tone: 'approval', k: 'Lift to the viewing room', t: ST.headline || [], ts: 9.5 }), 1.5, 1.9, (x0 + x1) / 2, y0 + 1.65, RM.bz0 + 0.035, 0); L.wash((x0 + x1) / 2, y0 + 1.7, RM.bz0 + 0.08, 2.2, 2.8, 0);
    L.pendant((x0 + x1) / 2, RM.BC - 0.04, 1.2, 0.5, 0.2); L.pool((x0 + x1) / 2, y0 + 0.02, 0.5, 2.0, 5.0); K.box('green', 0.03, RM.BC - 0.3, 0.03, x0 + 0.04, RM.BC / 2, RM.bz1 - 0.3); }

  for (const m of KW.done(G)) { m.castShadow = false; m.receiveShadow = false; }
  settle(K, G, /^(lamp|rug|rugL|shade|lit|green)$/);
  return room(G, seats, own, L);
}
