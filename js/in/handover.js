/* Mind Curator World — inside Handover: two buildings and the bridge between them.
   Limestone (right): a lobby behind the timber entrance with the step on the wall, a stair of two flights, a hall on the third floor
   where the five things you receive hang in a row. The glass bridge. Bronze (left): the hall where the Transfer Document hangs
   beside a finished site, a stair down, and a quiet lobby with a door to the plaza.
   Same local metres as js/lm/handover.js; everything is drawn once in |x| and placed on both sides. */
import * as THREE from 'three';
import { kit, V, workScreen } from '../kit.js?v=221';
import { furniture, fittings, roomMats, settle, room, board, note, tableLamp, workWall, cloth } from '../inkit.js?v=221';
import { RM } from '../lm/handover.js?v=221';

export default async function ({ env, manager, M: M0 }, host) {
  const G = new THREE.Group(), seats = [], PI = Math.PI, MC = window.MC || {}, ST = (MC.STEPS || []).find((s) => s.slug === 'handover') || {}, si = (MC.STEPS || []).indexOf(ST);
  const { M, own, mk } = roomMats(M0, ({ std, tint }) => ({
    plateS: tint(M0.plate, 0x4a4d52, 0.5), tread: tint(M0.oak, 0x9aa2a4, 0.3), treadD: tint(M0.granite, 0x4a4c50, 0.4), wool: cloth(std({ color: 0xbdb8ad, roughness: 0.98 })), char: cloth(std({ color: 0x3a3c40, roughness: 0.96 })),
    leather: std({ color: 0x5a4534, roughness: 0.62 }), bz: std({ color: 0x3a312a, metalness: 0.85, roughness: 0.45 }), lime: tint(M0.limestone, 0xe6dccb, 0.4), lit: M0.lit }));
  const K = kit(M), KW = kit(M) /* what is walked on */, L = fittings(env, K, G, mk);
  const FB = furniture(K, seats, { fabric: 'wool', base: 'steel', wood: 'birch', leg: 'steel', hide: 'leather' }), FA = furniture(K, seats, { fabric: 'char', base: 'steel', wood: 'ply', leg: 'steel', hide: 'leather' });
  const y0 = RM.Y, y1 = RM.Y1, y2 = RM.Y2, stops = ST.stops || [], num = 'Step ' + String(si + 1).padStart(2, '0');

  /* ---------- the stairs: the same in both buildings ---------- */
  for (const s of [-1, 1]) { const FS = furniture(KW, [], { wood: s > 0 ? 'tread' : 'treadD', leg: 'steel' });
    FS.stair(V(s * RM.LA, y0, RM.zs), V(s * RM.LA, y1, RM.zt), 1.6, { rail: s > 0 ? -1 : 1 });
    FS.stair(V(s * RM.LB, y1, RM.zt), V(s * RM.LB, y2, RM.zs), 1.6, { rail: 2 });
    const xa = RM.xs, xb = RM.xo, zc = (RM.z0 + RM.zt) / 2, d = RM.zt - RM.z0;
    KW.box('plateS', xb - xa - 0.04, 0.03, d, s * (xa + xb) / 2, y1 - 0.015, zc); KW.box('steel', xb - xa - 0.04, 0.16, 0.06, s * (xa + xb) / 2, y1 - 0.11, RM.zt - 0.03);
    K.box('lit', xb - xa - 1.0, 0.015, 0.05, s * (xa + xb) / 2, y1 - 0.2, RM.zt - 0.4);
    for (const z of [-8, -6.2, -4.4]) L.spot(s * RM.LB, RM.C2, z); }

  /* ---------- limestone: the lobby ---------- */
  { const y = y0;
    K.box('top', 0.75, 1.05, 2.3, 17.9, y + 0.525, 3.9); K.box('birch', 0.85, 0.04, 2.4, 17.9, y + 1.07, 3.9); K.box('lit', 0.02, 0.03, 2.1, 17.51, y + 0.12, 3.9);
    L.framed(board(env, 'step', 2.4, 1.5, { tone: 'handover', i: si }), 2.4, 1.5, RM.xo - 0.035, y + 1.8, 0.2, -PI / 2); L.wash(RM.xo - 0.08, y + 1.9, 0.2, 3.2, 3.0, -PI / 2);
    K.box('rugL', 3.2, 0.014, 4.4, 13.9, y + 0.007, -1.2); FB.sofa(13.0, y, -1.2, 3.0, PI / 2); FB.low(14.6, y, -1.2, 0.6, 1.3); L.books(14.6, y + 0.385, -1.0, 3, 4);
    FB.chair(15.9, y, -0.3, -PI / 2); L.pool(14.2, y + 0.3, -1.2, 3.4, 4.0);
    for (const z of [-2.4, 0]) L.pendant(14.6, RM.C0, z, 1.0);
    /* the lift stands in the back corner now; the headline hangs behind the desk */
    L.framed(note(env, 1.6, 2.0, { tone: 'handover', k: num + '  \u00b7  ' + (ST.nick || ''), t: ST.headline || [], ts: 10.5 }), 1.6, 2.0, RM.xo - 0.035, y + 2.05, 3.9, -PI / 2); L.wash(RM.xo - 0.08, y + 2.1, 3.9, 2.4, 3.0, -PI / 2);
    /* the back desk, on the concrete wall between the step board and the counter: a lamp, the day's papers pinned over it, the room
       open behind the chair. For whoever he gives a desk here */
    FB.table(18.33, y, 2.08, 0.62, 1.2); FB.seat(17.68, y, 2.08, PI / 2); tableLamp(K, 18.42, y + 0.743, 1.66, 'steel'); L.books(18.38, y + 0.743, 2.46, 3, 6);
    workWall(K, L, RM.xo - 0.05, y, 2.08, -PI / 2, { w: 0.9, h: 0.6, at: 1.5 });
    for (const [x, z] of [[15.4, 4.6], [13.4, 3.0], [16.6, 1.2]]) L.spot(x, RM.C0, z); }

  /* ---------- limestone: the hall. What you receive, five in a row; a bench to read them from; two chairs by the bridge ---------- */
  { const y = y2, n = stops.length || 1, w = 1.25, nh = 1.0, x0 = 11.3, dx = (17.9 - x0) / Math.max(1, n - 1);
    stops.forEach((t, i) => { const x = x0 + i * dx; L.framed(note(env, w, nh, { tone: 'handover', k: 'You receive  ' + String(i + 1).padStart(2, '0'), t: String(t).split(' ').reduce((a, wd) => { const l = a[a.length - 1]; if (l && (l + ' ' + wd).length <= 9) a[a.length - 1] = l + ' ' + wd; else a.push(wd); return a; }, []), ts: 15 }), w, nh, x, y + 1.65, RM.z1 - 0.035, PI); L.spot(x, RM.C2, RM.z1 - 1.1); });
    L.wash((x0 + 17.9) / 2, y + 1.8, RM.z1 - 0.09, 8.0, 3.0, PI);
    K.box('rugL', 5.0, 0.014, 2.2, 14.0, y + 0.007, 0.6); FB.bench(14.0, y, 0.4, 3.4, 0);
    FB.chair(11.3, y, -2.0, PI / 2); FB.chair(11.3, y, -3.5, PI / 2); FB.low(11.3, y, -2.75, 0.5, 0.4);
    L.framed(note(env, 2.0, 2.4, { tone: 'handover', k: num, t: (ST.aboutHead || '').split(' ').reduce((a, wd) => { const l = a[a.length - 1]; if (l && (l + ' ' + wd).length <= 12) a[a.length - 1] = l + ' ' + wd; else a.push(wd); return a; }, []), ts: 12, body: ST.about, bs: 5.6 }), 2.0, 2.4, RM.xo - 0.035, y + 1.75, -6.2, -PI / 2);
    L.pool(14.0, y + 0.3, 0.8, 5.0, 2.4); }

  /* ---------- bronze: the hall. The Transfer Document and a finished site; a sofa in front of them ---------- */
  { const y = y2, D = (MC.DOCS || [])[3] || {}, dt = (MC.DOCTEXT || [])[3] || '';
    const scr = await workScreen(env, manager, 9, 3.4, 2.1, { tone: 'handover', px: 1100 }); L.framed(scr, 3.4, 2.1, -15.6, y + 1.8, RM.z1 - 0.035, PI); L.wash(-15.6, y + 1.9, RM.z1 - 0.09, 4.2, 3.2, PI);
    L.framed(note(env, 1.9, 2.4, { tone: 'handover', k: 'Document ' + (D.n || 4) + ' of ' + ((MC.DOCS || []).length || 4), t: ['Transfer', 'Document', '/ Handover'], ts: 12.5, body: dt, bs: 6.2 }), 1.9, 2.4, -12.2, y + 1.75, RM.z1 - 0.035, PI); L.wash(-12.2, y + 1.9, RM.z1 - 0.09, 2.6, 3.2, PI);
    K.box('rug', 5.4, 0.014, 2.6, -14.2, y + 0.007, 0.2); FA.sofa(-14.2, y, -0.4, 3.0, 0); FA.low(-11.9, y, -0.4, 0.6, 0.6); L.books(-11.9, y + 0.385, -0.4, 2, 5);
    for (const x of [-16.6, -14.6, -12.2]) L.spot(x, RM.C2, RM.z1 - 1.2);
    L.framed(note(env, 2.0, 2.4, { tone: 'handover', k: 'After the handover', t: ['7-day', 'support'], ts: 17, body: (ST.about || [])[1], bs: 6 }), 2.0, 2.4, -RM.xo + 0.035, y + 1.75, -6.2, PI / 2);
    /* a long plinth by the bridge door with the papers on it */
    K.box('bz', 0.5, 0.9, 2.2, -10.5, y + 0.45, -2.6); L.books(-10.5, y + 0.9, -2.2, 3, 2); L.books(-10.5, y + 0.9, -3.1, 2, 7); L.pendant(-10.5, RM.C2, -2.6, 1.2); }

  /* ---------- bronze: the lobby. The last word of the step, a sofa, the door to the plaza ---------- */
  { const y = y0;
    L.framed(board(env, 'facts', 2.6, 1.6, { tone: 'handover',}), 2.6, 1.6, -13.0, y + 1.8, RM.z0 + 0.035, 0); L.wash(-13.0, y + 1.9, RM.z0 + 0.09, 3.4, 3.0, 0);
    K.box('rug', 4.0, 0.014, 3.0, -13.0, y + 0.007, -7.2); FA.sofa(-13.0, y, -6.4, 2.6, PI); FA.low(-13.0, y, -8.1, 1.2, 0.5);
    FA.bench(-11.9, y, 2.5, 2.4, PI); L.pool(-13.0, y + 0.3, -7.2, 3.6, 3.0);
    K.box('rugL', 3.4, 0.014, 3.0, -12.6, y + 0.007, -1.6); FA.chair(-13.6, y, -2.4, PI / 2); FA.chair(-13.6, y, -0.9, PI / 2); FA.low(-12.4, y, -1.65, 0.6, 1.2); L.books(-12.4, y + 0.385, -1.5, 3, 3); L.pendant(-12.4, RM.C0, -1.65, 0.9); L.pool(-12.6, y + 0.3, -1.6, 3.2, 3.0);
    K.box('bz', 4.2, 0.9, 0.5, -16.3, y + 0.45, 2.55); L.books(-17.4, y + 0.9, 2.55, 3, 1); L.books(-15.4, y + 0.9, 2.55, 2, 6);
    L.panelled('ply', -18.6, -10.1, y + 0.02, RM.C0 - 0.02, RM.z1 - 0.1, 1.05, -1);
    for (const [x, z] of [[-13.0, -8.4], [-11.4, 1.0], [-14.0, 1.6]]) L.spot(x, RM.C0, z); L.pendant(-13.0, RM.C0, -7.0, 0.9); }

  for (const m of KW.done(G)) { m.castShadow = false; m.receiveShadow = false; }
  settle(K, G, /^(lamp|rug|rugL|shade|lit)$/);
  return room(G, seats, own, L);
}
