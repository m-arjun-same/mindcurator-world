/* Mind Curator World — where people live. One block of flats across the road from the Build building, on a lot of the
   first row (js/blocks.js keeps it free): three floors of brick and render over a small forecourt, four flats to a floor
   off a middle corridor, a stair at the back of the hall. The shell, the floors and the windows are here; the rooms
   (js/in/flats.js) are built when someone walks up, like any other place. Who lives in which flat, and when they are in,
   is in js/npc/days.js: a window is lit at night only when someone is at home and awake behind it.
   Local metres: origin at the middle of the block, y = 0 at the pavement, +z facing the street. */
import * as THREE from 'three';
import { kit, materials, plaque, bench, bikeRack, V, merge } from './kit.js?v=221roadclear1';
import { faceMats } from './flats-face.js?v=221roadclear1';
import { furniture, swingDoors } from './inkit.js?v=221roadclear1';
import { places, plotBox } from './places.js?v=221roadclear1';
import { resLot, resLot2 } from './blocks.js?v=221roadclear1';
import { days, FLATS as ALL } from './npc/days.js?v=221roadclear1';

/* the block: half width, half depth, wall, the hall's half width, the corridor's half width, floors, storey */
export const B = { X: 10, Z: 6, T: 0.24, C: 1.6, K: 0.9, N: 3, S: 3.0, F: 0.2 };
export const level = (k) => B.F + B.S * k;
/* the roof: its finished top, and the gym that stands on it (a glazed room at the right-hand end, reached by the stair) */
export const ROOF = level(B.N) - 0.2 + 0.355;
export const GY = { x0: 2.7, x1: 9.3, z0: -5.1, z1: 5.1, y: ROOF + 0.03, h: 2.72, door: [-1.3, 0.3] };
/* a flat's own metres: u along the corridor outwards from the hall, v from the corridor wall to the outer wall.
   Flat n (1..12): floor (n - 1) / 4, then front-left, front-right, back-left, back-right. */
export const flatAt = (n) => { const i = (n - 1) % 4; return { k: Math.floor((n - 1) / 4), sx: i % 2 ? 1 : -1, sz: i < 2 ? 1 : -1 }; };
export const toB = (f, u, v) => [f.sx * (B.C + u), f.sz * (B.K + v)];
export const DOOR_U = [2.0, 3.3];
/* the blocks: each has its own doors and its own twelve tenants (flat 1..12 of the block is ALL[off + n] of js/npc/days.js).
   The first has the gym on its roof; the second is built of red brick with a pale top storey, so the two are not twins. */
export const FLS = [{ doors: [], world: null }, { doors: [], world: null }];
export const FL = FLS[0];
const slice = (off) => { const o = {}; for (let n = 1; n <= 12; n++) if (ALL[n + off]) o[n] = ALL[n + off]; return o; };
export const BLOCKS = [{ blk: 0, id: 'flats', name: 'The Residences', gym: true, FL: FLS[0], FLATS: slice(0), look: 0 }, { blk: 1, id: 'flats2', name: 'Curator Court', gym: false, FL: FLS[1], FLATS: slice(12), look: 1 }];

export async function buildFlats(env) { const a = await buildBlock(env, BLOCKS[0], resLot); if (a && resLot2) await buildBlock(env, BLOCKS[1], resLot2); return a; }
async function buildBlock(env, D, lot) {
  if (!lot) return null; const FL = D.FL, FLATS = D.FLATS; D.lot = lot;
  const M0 = materials(env), std = (o) => new THREE.MeshStandardMaterial(o);
  const FACE = faceMats(env, M0, D.look);
  const M = Object.assign({}, M0, FACE.mats, {
    sill: FACE.mats.trim, frame: std({ color: 0x2a2c30, roughness: 0.5, metalness: 0.55 }),
    pane: std({ color: 0x9fb4be, metalness: 1, roughness: 0.05, transparent: true, opacity: 0.34, envMapIntensity: 1.7, depthWrite: false }),
    slabC: std({ color: 0xb9b6ae, roughness: 0.9 }), rubber: std({ color: 0x2b2d30, roughness: 0.95 }), gymC: std({ color: 0xe9e6de, roughness: 0.95, emissive: 0xe9e6de, emissiveIntensity: 0.18 }), roofT: std({ color: 0x3a3c40, roughness: 0.9 }), cope: std({ color: 0x34363a, roughness: 0.6, metalness: 0.4 }),
    doorW: (() => { const m = M0.oak.clone(); m.color.set(0x6f4a2c); return m; })(), pull: std({ color: 0xb9bcc0, metalness: 1, roughness: 0.3 }), rail: std({ color: 0x2a2c30, roughness: 0.5, metalness: 0.6 }) });
  if (D.look) { M.brick = M0.brick.clone(); M.brick.color.set(0xb06a4c); }
  const rot = Math.atan2(lot.face[0], lot.face[1]);
  const G = new THREE.Group(); G.userData.blk = D.blk; G.position.set(lot.x, 0.15, lot.z); G.rotation.y = rot; env.scene.add(G);
  const K = kit(M), { X, Z, T, C, N, S } = B, top = level(N) - 0.2, W = 1.6;
  const hw = (Math.abs(lot.face[0]) ? lot.d : lot.w) / 2, hd = (Math.abs(lot.face[0]) ? lot.w : lot.d) / 2;

  /* ---------- the plot: paving, a path to the door, a bench ---------- */
  K.box('paving', hw * 2, 0.04, hd * 2, 0, 0.02, 0);
  K.box('cobble', 2.6, 0.02, hd - Z + 0.2, 0, 0.05, (hd + Z) / 2);
  if (hd - Z > 3.2) { bench(K, 3.4, 0.04, Z + 2.6, Math.PI); bikeRack(K, -4.6, 0.04, Z + 2.4, 4, 0); }

  /* ---------- floors and roof ---------- */
  K.box('concreteD', X * 2 + 0.2, B.F - 0.02, Z * 2 + 0.2, 0, (B.F - 0.02) / 2, 0);
  K.box('paving', 3.6, B.F - 0.06, 1.5, 0, (B.F - 0.06) / 2, Z + 0.75);                                   /* the step at the door */
  for (let k = 1; k < N; k++) { const y = level(k) - 0.16;                                                /* each upper floor, open over the stair */
    K.box('slabC', X * 2 - 0.1, 0.28, Z + W - 0.05, 0, y, (Z - W) / 2 + 0.025); for (const s of [-1, 1]) K.box('slabC', X - C - 0.05, 0.28, Z - W, s * (X + C) / 2, y, -(Z + W) / 2); }
  /* the stair, at the back of the hall: a dog-leg round a spine wall, going back on the right, a half landing against the back wall, returning on the left */
  { const F = furniture(K, [], { wood: 'slabC', leg: 'rail' }), zf = -W, zb = -4.1, lw = 1.26;
    for (let k = 0; k < N; k++) { const y0 = level(k), y1 = k === N - 1 ? ROOF : level(k + 1), ym = (y0 + y1) / 2;   /* the last flights go on up to the roof */
      F.stair({ x: C / 2, y: y0, z: zf }, { x: C / 2, y: ym, z: zb }, lw, { rail: 0 }); F.stair({ x: -C / 2, y: ym, z: zb }, { x: -C / 2, y: y1, z: zf }, lw, { rail: 0 });
      K.box('slabC', C * 2 - 0.1, 0.2, Z - T + zb, 0, ym - 0.1, (zb - Z + T) / 2); }
    K.box('render', 0.12, ROOF + 1.0 - B.F, zf - zb, 0, (ROOF + 1.0 + B.F) / 2, (zf + zb) / 2);
    K.rail(V(0.06, ROOF, zf), V(C - 0.14, ROOF, zf), 1.0, 'rail');
    for (const s of [-1, 1]) K.box('render', 0.14, top - B.F, Z - 0.9 - T, s * (C - 0.07), (top + B.F) / 2, -(Z + 0.9 - T) / 2 - 0.0); }
  /* the roof slab, open over the stair */
  { const zh = -W; K.box('slabC', X * 2 + 0.3, 0.3, Z + 0.15 - zh, 0, top + 0.15, (Z + 0.15 + zh) / 2); K.box('roofT', X * 2 - 0.3, 0.05, Z - 0.15 - zh, 0, top + 0.33, (Z - 0.15 + zh) / 2);
    for (const s of [-1, 1]) { K.box('slabC', X + 0.15 - C + 0.14, 0.3, Z + 0.15 + zh, s * (X + 0.15 + C - 0.14) / 2, top + 0.15, (zh - Z - 0.15) / 2); K.box('roofT', X - 0.15 - C, 0.05, Z - 0.15 + zh, s * (X - 0.15 + C) / 2, top + 0.33, (zh - Z + 0.15) / 2); }
    K.box('slabC', C * 2, 0.3, T + 0.15, 0, top + 0.15, -Z - 0.15 + (T + 0.15) / 2); }
  /* the stair-head: the well's walls carried up above the roof under a small flat roof of its own, a steel door standing open onto the terrace, a lamp over it */
  { const hh = 2.5, y0 = top + 0.3, ym = y0 + hh / 2, zf = -0.9;
    for (const s of [-1, 1]) K.box('render', 0.14, hh, Z - T + zf, s * (C - 0.07), ym, (-Z + T + zf) / 2 - 0.0);
    K.box('render', C * 2, hh, T, 0, ym, -Z + T / 2); for (const s of [-1, 1]) K.box('render', C - 0.72, hh, 0.14, s * (C + 0.72) / 2, ym, zf - 0.07); K.box('render', 1.44, y0 + hh - ROOF - 2.14, 0.14, 0, (y0 + hh + ROOF + 2.14) / 2, zf - 0.07);
    K.box('slabC', C * 2 + 0.5, 0.16, Z + zf + 0.5, 0, y0 + hh + 0.08, (-Z + zf) / 2); K.box('cope', C * 2 + 0.56, 0.05, Z + zf + 0.56, 0, y0 + hh + 0.185, (-Z + zf) / 2);
    for (const s of [-1, 1]) K.box('frame', 0.06, 2.14, 0.18, s * 0.69, ROOF + 1.07, zf - 0.07); K.box('frame', 1.44, 0.06, 0.18, 0, ROOF + 2.11, zf - 0.07);
    K.box('frame', 0.05, 2.06, 1.3, -0.75, ROOF + 1.05, zf + 0.66); K.box('pull', 0.03, 0.2, 0.03, -0.71, ROOF + 1.02, zf + 1.2);       /* the door, held open */
    K.box('frame', 0.2, 0.08, 0.14, 0, ROOF + 2.36, zf + 0.06); K.box('lantern', 0.16, 0.05, 0.1, 0, ROOF + 2.31, zf + 0.07);
    K.cyl('lantern', 0.06, 0.06, 0.012, 0, y0 + hh - 0.01 - 0.0, -2.6, 14); }
  /* the terrace: a strip of tiles from the stair-head to the gym; the gym: steel posts and glass on three sides, a solid wall to the back, a flat roof with a deep fascia */
  if (D.gym) { const g = GY, y = ROOF, h = g.h + 0.03, yt = y + h, pw = 0.09, zm = (g.z0 + g.z1) / 2, xm = (g.x0 + g.x1) / 2, D = g.door;
    K.box('tiles', g.x0 + 1.3, 0.02, 1.9, (g.x0 - 1.3) / 2, y + 0.012, 0.05);
    K.box('rubber', g.x1 - g.x0, 0.03, g.z1 - g.z0, xm, y + 0.015, zm);
    K.box('slabC', g.x1 - g.x0 + 0.9, 0.14, g.z1 - g.z0 + 0.9, xm, yt + 0.07, zm); K.box('cope', g.x1 - g.x0 + 0.96, 0.24, g.z1 - g.z0 + 0.96, xm, yt + 0.2, zm); K.box('gymC', g.x1 - g.x0 - 0.1, 0.02, g.z1 - g.z0 - 0.1, xm, yt - 0.01, zm);
    for (const x of [4.3, 6.0, 7.7]) for (const z of [-3.2, 0, 3.2]) K.box('lantern', 0.16, 0.02, 1.3, x, yt - 0.03, z);
    K.box('render', g.x1 - g.x0, h, 0.16, xm, y + h / 2, g.z0 + 0.08);                                                     /* the back wall */
    /* a glazed side between two points: posts about every 1.65 m, a rail at the floor and the head, a transom at 1.0 m; gap: [a, b] along it left open for the door */
    const side = (ax, at, a, b, gap) => { const n = Math.round((b - a) / 1.65), put = (kk, p, q, ya, yb, th) => { if (q - p < 0.01) return; ax ? K.box(kk, q - p, yb - ya, th, (p + q) / 2, (ya + yb) / 2, at) : K.box(kk, th, yb - ya, q - p, at, (ya + yb) / 2, (p + q) / 2); };
      for (let i = 0; i <= n; i++) { const c = a + (b - a) * i / n; if (gap && c > gap[0] + 0.05 && c < gap[1] - 0.05) continue; put('frame', c - pw / 2, c + pw / 2, y, yt, pw); }
      for (const [p, q] of gap ? [[a, gap[0]], [gap[1], b]] : [[a, b]]) { put('frame', p, q, y + 0.03, y + 0.11, 0.07); put('frame', p, q, y + 1.0, y + 1.05, 0.05); put('pane', p, q, y + 0.11, yt - 0.08, 0.02); }
      put('frame', a, b, yt - 0.1, yt, 0.08); if (gap) { put('frame', gap[0] - 0.06, gap[0], y, y + 2.2, 0.1); put('frame', gap[1], gap[1] + 0.06, y, y + 2.2, 0.1); put('frame', gap[0], gap[1], y + 2.14, y + 2.2, 0.1); put('pane', gap[0], gap[1], y + 2.2, yt - 0.08, 0.02); } };
    side(true, g.z1 - 0.05, g.x0, g.x1); side(false, g.x1 - 0.05, g.z0 + 0.16, g.z1); side(false, g.x0 + 0.05, g.z0 + 0.16, g.z1, D);
    { const p = plaque(env, 'Gym', 0.62, 0.2, { bg: '#22242a', fg: '#efe9dc', edge: 0x2a2c30, metal: 0.4, rough: 0.5, glow: 0.12, size: 0.6, depth: 0.012 }); p.position.set(g.x0 - 0.03, y + 2.42, (D[0] + D[1]) / 2); p.rotation.y = -Math.PI / 2; G.add(p); }}
  for (const [w, d, x, z] of [[X * 2 + 0.5, 0.3, 0, Z + 0.1], [X * 2 + 0.5, 0.3, 0, -Z - 0.1], [0.3, Z * 2 + 0.5, X + 0.1, 0], [0.3, Z * 2 + 0.5, -X - 0.1, 0]]) { K.box('render', w, 0.6, d, x, top + 0.6, z); K.box('cope', w + 0.06, 0.04, d + 0.06, x, top + 0.92, z); }

  /* ---------- the outer walls: brick to the first floor on a stone plinth, stucco above. Every window is set back in the wall
     behind a stone surround with a sill that throws the rain clear (and the marks where it has not); behind the glass,
     somebody's curtains or a blind, each flat its own. The front rooms of the upper floors open onto balconies. ---------- */
  const wins = [], RW = (() => { let q = 97; return () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; }; })();
  /* a mark on a wall face: ax, at, out as for a wall; a..b along it, from y1 down to y0 */
  const mark = (ax, at, out, a, b, y0, y1) => { const g = new THREE.PlaneGeometry(b - a, y1 - y0); g.rotateY(ax ? (out > 0 ? 0 : Math.PI) : (out > 0 ? Math.PI / 2 : -Math.PI / 2)); const o = at + out * (T / 2 + 0.006); g.translate(ax ? (a + b) / 2 : o, (y0 + y1) / 2, ax ? o : (a + b) / 2); K.add('streak', g); };
  /* a wall along x (ax) at z = at, or along z at x = at; out: which way is outside; holes: [a, b, sill, head, flat, door?] on floor k */
  const wall = (ax, at, out, a, b, k, holes) => { const y0 = k ? level(k) - 0.3 : B.F - 0.02, y1 = level(k + 1) - 0.3 + (k === N - 1 ? 0.1 : 0), fy = level(k), mat = (D.look ? k < N - 1 : !k) ? 'brick' : 'render', IN = -0.065, PR = T / 2 + 0.01;
    const put = (kk, p, q, ya, yb, th = T, o = 0) => { if (q - p < 0.01 || yb - ya < 0.01) return; ax ? K.box(kk, q - p, yb - ya, th, (p + q) / 2, (ya + yb) / 2, at + out * o) : K.box(kk, th, yb - ya, q - p, at + out * o, (ya + yb) / 2, (p + q) / 2); };
    let p = a; for (const h of holes.slice().sort((u, v) => u[0] - v[0])) { put(mat, p, h[0], y0, y1); put(mat, h[0], h[1], y0, fy + h[2]); put(mat, h[0], h[1], fy + h[3], y1); p = h[1]; if (h[5]) continue;
      const ya = fy + h[2], yb = fy + h[3], w = h[1] - h[0], n = Math.max(1, Math.round(w / 0.9)), tall = h[2] < 0.3;
      put('pane', h[0] + 0.03, h[1] - 0.03, ya + 0.03, yb - 0.03, 0.02, IN); put('frame', h[0], h[1], yb - 0.05, yb, 0.07, IN); put('frame', h[0], h[1], ya, ya + (tall ? 0.09 : 0.05), 0.07, IN); put('frame', h[0], h[0] + 0.05, ya, yb, 0.07, IN); put('frame', h[1] - 0.05, h[1], ya, yb, 0.07, IN);
      for (let i = 1; i < n; i++) put('frame', h[0] + i * w / n - 0.022, h[0] + i * w / n + 0.022, ya, yb, 0.06, IN);
      if (tall) for (let i = 0; i < n; i++) put('pull', h[0] + (i + (i % 2 ? 0.12 : 0.88)) * w / n - 0.01, h[0] + (i + (i % 2 ? 0.12 : 0.88)) * w / n + 0.01, ya + 0.95, ya + 1.2, 0.03, IN + 0.045);
      /* the surround, standing proud of the wall: jambs, a deeper head, the sill on two small corbels */
      put('trim', h[0] - 0.1, h[0], ya, yb, 0.1, PR); put('trim', h[1], h[1] + 0.1, ya, yb, 0.1, PR); put('trim', h[0] - 0.14, h[1] + 0.14, yb, yb + (k ? 0.13 : 0.2), 0.13, PR + 0.01);
      if (!tall) { put('trim', h[0] - 0.17, h[1] + 0.17, ya - 0.075, ya, 0.34, T / 2 + 0.03); put('trim', h[0] - 0.1, h[1] + 0.1, ya - 0.15, ya - 0.075, 0.1, PR);
        if (RW() < 0.6) for (const e of [h[0] - 0.13, h[1] + 0.13]) { const ww = 0.16 + RW() * 0.16; mark(ax, at, out, e - ww / 2, e + ww / 2, ya - 0.15 - (0.5 + RW() * 0.7), ya - 0.15); } }
      const v = h[4] ? FACE.cur[(h[4] * 5 + Math.round(Math.abs(h[0]) * 3) + (ax ? 0 : 2)) % FACE.cur.length] : FACE.hall;
      const g = new THREE.PlaneGeometry(w - 0.02, yb - ya - 0.02), m = new THREE.Mesh(g, v.day); m.position.set(ax ? (h[0] + h[1]) / 2 : at - out * (T / 2 - 0.02), (ya + yb) / 2, ax ? at - out * (T / 2 - 0.02) : (h[0] + h[1]) / 2); m.rotation.y = ax ? (out > 0 ? 0 : Math.PI) : (out > 0 ? Math.PI / 2 : -Math.PI / 2); m.updateMatrix();
      /* (the curtained pane, seen from outside and from the room: both faces go into one mesh per kind of curtain, below) */
      const gb = g.clone(); gb.rotateY(Math.PI); g.applyMatrix4(m.matrix); gb.applyMatrix4(m.matrix); wins.push({ n: h[4] || 0, v, on: false, gs: [g, gb] }); }
    put(mat, p, b, y0, y1); };
  /* a balcony: a slab on the floor's level, a steel rail of upright bars; (x0..x1) along the wall, out from z = sz * Z */
  const balcony = (x0, x1, k, sz, ac) => { const y = level(k), d = 1.2, z0 = sz * Z, z1 = sz * (Z + d), zm = (z0 + z1) / 2;
    K.box('slabC', x1 - x0, 0.16, d, (x0 + x1) / 2, y - 0.1, zm); K.box('trim', x1 - x0 + 0.04, 0.2, 0.05, (x0 + x1) / 2, y - 0.1, z1 + sz * 0.02); for (const x of [x0, x1]) K.box('trim', 0.05, 0.2, d, x + (x === x0 ? -0.02 : 0.02), y - 0.1, zm);
    K.box('tiles', x1 - x0 - 0.1, 0.012, d - 0.1, (x0 + x1) / 2, y - 0.014, zm);
    const run = (ax0, az0, ax1, az1) => { const L = Math.hypot(ax1 - ax0, az1 - az0), n = Math.round(L / 0.11), alongX = Math.abs(ax1 - ax0) > Math.abs(az1 - az0);
      for (const hh of [0.09, 1.04]) K.box('rail', alongX ? L : 0.045, hh > 1 ? 0.045 : 0.03, alongX ? 0.045 : L, (ax0 + ax1) / 2, y + hh, (az0 + az1) / 2);
      for (let i = 1; i < n; i++) K.box('rail', 0.014, 0.94, 0.014, ax0 + (ax1 - ax0) * i / n, y + 0.565, az0 + (az1 - az0) * i / n); };
    const e = 0.05, zr = z1 - sz * e; run(x0 + e, zr, x1 - e, zr); run(x0 + e, z0, x0 + e, zr); run(x1 - e, z0, x1 - e, zr); for (const x of [x0 + e, x1 - e]) K.box('rail', 0.05, 1.06, 0.05, x, y + 0.53, zr);
    for (const x of [x0 + 0.5, x1 - 0.5]) mark(true, sz * (Z - T / 2), sz, x - 0.2, x + 0.2, y - 1.3, y - 0.2);
    if (ac) unit(ac > 0 ? x1 - 0.5 : x0 + 0.5, y - 0.005, sz * (Z + 0.3), sz); };
  /* the outdoor half of an air conditioner: on a balcony floor, or on two brackets under a window */
  const unit = (x, y, z, sz, bracket) => { K.rbox('acu', 0.78, 0.54, 0.3, x, y + 0.3, z, 0.02); for (const s of [-1, 1]) K.box('pipe', 0.06, 0.03, 0.26, x + s * 0.28, y + 0.015, z);
    const g = new THREE.PlaneGeometry(0.74, 0.5); g.rotateY(sz > 0 ? 0 : Math.PI); g.translate(x, y + 0.3, z + sz * 0.153); K.add('acf', g);
    if (bracket) for (const s of [-1, 1]) { K.box('pipe', 0.03, 0.03, 0.36, x + s * 0.3, y - 0.015, z - sz * 0.03); K.bar('pipe', V(x + s * 0.3, y - 0.03, z + sz * 0.14), V(x + s * 0.3, y - 0.3, z - sz * 0.19), 0.025); }
    K.cyl('pipe', 0.014, 0.014, 0.7, x + 0.3, y + 0.75, z - sz * 0.17, 6); };
  for (let k = 0; k < N; k++) {
    for (const sz of [1, -1]) { const h = [];
      for (const sx of [-1, 1]) { const n = k * 4 + (sz > 0 ? 0 : 2) + (sx > 0 ? 2 : 1); for (const [u0, u1] of [[1.5, 3.7], [5.9, 7.5]]) h.push([Math.min(sx * (C + u0), sx * (C + u1)), Math.max(sx * (C + u0), sx * (C + u1)), k && u0 < 2 ? 0.04 : 0.9, 2.3, n]);
        if (k) balcony(sx * (C + 2.6) - 1.9, sx * (C + 2.6) + 1.9, k, sz, (n % 3 === 0 ? sx : 0)); }
      if (sz > 0) h.push(k ? [-0.9, 0.9, 0.9, 2.3, 0] : [-0.66, 0.66, 0, 2.24, 0, 1]); else h.push([-0.4, 0.4, 1.2, 2.5, 0]);
      wall(true, sz * (Z - T / 2), sz, -X, X, k, h); }
    for (const sx of [-1, 1]) wall(false, sx * (X - T / 2), sx, -Z + T, Z - T, k, [[-0.45, 0.45, 0.9, 2.3, 0], [3.3, 4.5, 0.9, 2.3, k * 4 + (sx > 0 ? 2 : 1)], [-4.5, -3.3, 0.9, 2.3, k * 4 + (sx > 0 ? 4 : 3)]]);
    if (k) { const y = level(k) - 0.3; for (const sz of [-1, 1]) K.box('trim', X * 2 + 0.16, 0.14, 0.12, 0, y, sz * (Z + 0.02)); for (const sx of [-1, 1]) K.box('trim', 0.12, 0.14, Z * 2 + 0.16, sx * (X + 0.02), y, 0); }  /* a string course at each floor: a band round the outside only (a plate right across would roof the stairwell) */
  }
  /* a stone plinth under the brick (broken at the door), a cornice under the parapet, rain marks below the coping */
  for (const s of [-1, 1]) { K.box('trim', X - 1.8 + 0.05, 0.5, 0.08, s * (X + 1.8 + 0.05) / 2, B.F + 0.23, Z + 0.02); K.box('trim', 0.08, 0.5, Z * 2 + 0.1, s * (X + 0.02), B.F + 0.23, 0); } K.box('trim', X * 2 + 0.1, 0.5, 0.08, 0, B.F + 0.23, -Z - 0.02);
  for (const sz of [-1, 1]) { K.box('trim', X * 2 + 0.5, 0.16, 0.2, 0, top - 0.02, sz * (Z + 0.14)); for (let i = 0; i < 7; i++) { const x = -X + 0.6 + RW() * (X * 2 - 1.2), w = 0.3 + RW() * 0.5; mark(true, sz * (Z - T / 2), sz, x - w / 2, x + w / 2, top - 0.3 - (0.5 + RW() * 0.9), top - 0.1); } }
  for (const sx of [-1, 1]) { K.box('trim', 0.2, 0.16, Z * 2 + 0.5, sx * (X + 0.14), top - 0.02, 0); for (let i = 0; i < 4; i++) { const z = -Z + 0.6 + RW() * (Z * 2 - 1.2), w = 0.3 + RW() * 0.5; mark(false, sx * (X - T / 2), sx, z - w / 2, z + w / 2, top - 0.3 - (0.5 + RW() * 0.9), top - 0.1); } }
  /* rainwater pipes down the front and the back, each from a hopper under the parapet, clipped to the wall, with a shoe at the foot */
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) { const x = sx * (X - 0.42), z = sz * (Z + 0.09); K.cyl('pipe', 0.05, 0.05, top - 0.75, x, (top - 0.35 + 0.4) / 2 + 0.0, z, 12); K.box('pipe', 0.22, 0.24, 0.16, x, top - 0.3, z + sz * 0.0);
    for (let y = 1.0; y < top - 0.8; y += 1.7) K.box('pipe', 0.16, 0.035, 0.1, x, y, z - sz * 0.03); K.bar('pipe', V(x, 0.45, z), V(x, 0.3, z + sz * 0.14), 0.09); }
  /* on the roof: two water tanks on a low stand, their pipes */
  for (const i of [0, 1]) { const x = -X + 2.2 + i * 1.7, z = -Z + 2.0; K.box('slabC', 1.5, 0.25, 1.5, x, top + 0.47, z); K.cyl('tank', 0.62, 0.66, 1.25, x, top + 1.22, z, 22); K.cyl('tank', 0.3, 0.6, 0.16, x, top + 1.93, z, 22); K.cyl('tank', 0.2, 0.2, 0.05, x, top + 2.03, z, 16); K.cyl('pipe', 0.025, 0.025, 1.2, x + 0.7, top + 0.95, z, 8); }
  /* aircon units on brackets beside two bedroom windows at the front */
  unit((GY.x0 + GY.x1) / 2 + 1.2, ROOF - 0.005, GY.z0 - 0.3, -1); unit(-6.78, level(1) + 0.55, Z + 0.2, 1, 1); unit(6.78, level(2) + 0.55, Z + 0.2, 1, 1);

  /* ---------- the door: a stone architrave, a steel canopy with a timber soffit hung on two rods, lights in the soffit, a lantern
     either side, the name over it, the bells with everyone's name ---------- */
  { const zf = Z, yd = B.F + 2.24;
    for (const s of [-1, 1]) K.box('trim', 0.24, 2.3, 0.14, s * 0.8, B.F + 1.13, zf + 0.03); K.box('trim', 2.1, 0.3, 0.16, 0, yd + 0.17, zf + 0.04);
    K.box('frame', 1.44, 0.06, 0.1, 0, B.F + 2.27, zf - T / 2); for (const s of [-1, 1]) K.box('frame', 0.06, 2.3, 0.1, s * 0.69, B.F + 1.13, zf - T / 2);
    const cy = 2.72, cw = 3.7, cd = 1.7, cz = zf + cd / 2;
    K.box('cope', cw, 0.05, cd, 0, cy + 0.09, cz); for (const s of [-1, 1]) K.box('cope', 0.08, 0.16, cd, s * (cw / 2 - 0.04), cy, cz); K.box('cope', cw, 0.16, 0.08, 0, cy, zf + cd - 0.04); K.box('soffit', cw - 0.16, 0.03, cd - 0.1, 0, cy - 0.05, cz - 0.02, 'x');
    for (const s of [-1, 1]) { K.bar('rail', V(s * (cw / 2 - 0.1), cy + 0.1, zf + cd - 0.2), V(s * (cw / 2 - 0.1), cy + 1.25, zf + 0.02), 0.028); K.box('rail', 0.12, 0.12, 0.03, s * (cw / 2 - 0.1), cy + 1.25, zf + 0.015); }
    for (const x of [-1.1, 0, 1.1]) { K.cyl('cope', 0.075, 0.075, 0.02, x, cy - 0.07, zf + 0.85, 18); K.cyl('lantern', 0.055, 0.055, 0.012, x, cy - 0.078, zf + 0.85, 16); }
    for (const s of [-1, 1]) { K.box('frame', 0.14, 0.34, 0.05, s * 1.3, B.F + 1.95, zf + 0.025); K.box('lantern', 0.1, 0.24, 0.07, s * 1.3, B.F + 1.95, zf + 0.085); K.box('frame', 0.16, 0.03, 0.14, s * 1.3, B.F + 2.1, zf + 0.07); }
    const names = {}; for (const n in FLATS) names[n] = FLATS[n].name + (FLATS[n].with ? ' & ' + FLATS[n].with : ''); const bell = FACE.bells(names); bell.position.set(1.3, B.F + 1.38, zf + 0.04); G.add(bell);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.4), FACE.pool); pool.rotation.x = -Math.PI / 2; pool.position.set(0, B.F + 0.02, zf + 1.1); pool.userData.ghost = true; pool.renderOrder = 2; G.add(pool); }
  { const p = plaque(env, D.name, 2.6, 0.42, { bg: '#22242a', fg: '#efe9dc', edge: 0x2a2c30, metal: 0.4, rough: 0.5, glow: 0.12, size: 0.62, depth: 0.02 }); p.position.set(0, 3.32, Z + 0.02); G.add(p); }
  K.done(G); G.traverse((o) => { if (o.isMesh) { o.castShadow = !o.userData.ghost && !(o.material && o.material.transparent); o.receiveShadow = true; } });

  /* the front door: one oak leaf that swings in for whoever walks up */
  const piv = new THREE.Group(); piv.position.set(-0.64, B.F, Z - T / 2); piv.userData.ghost = true; G.add(piv);
  { const g = new THREE.BoxGeometry(1.28, 2.22, 0.05); g.translate(0.64, 1.11, 0); const m = new THREE.Mesh(g, M.doorW); m.castShadow = true; piv.add(m); const gl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.3, 0.06), M.pane); gl.position.set(0.64, 1.35, 0); piv.add(gl);
    for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 10), M.pull); q.position.set(1.14, 1.1, s * 0.06); piv.add(q); } }
  const gdoor = !D.gym ? null : swingDoors(G, { x: GY.x0 + 0.05, y: ROOF + 0.03, z: (GY.door[0] + GY.door[1]) / 2, w: GY.door[1] - GY.door[0], h: 2.1, ry: -Math.PI / 2, frame: M.frame, glass: M.pane, pull: M.pull });
  let open = 0; const dc = new THREE.Vector3();
  G.updateWorldMatrix(true, true); FL.world = (x, y, z) => G.localToWorld(new THREE.Vector3(x, y, z)); FL.group = G; FL.rot = rot;
  /* every window with the same curtains is one mesh by day and one lit: a window shows in one of the two and is folded away to nothing
     in the other (a hundred windows drawn one by one cost a hundred draw calls each way; this is two per kind of curtain) */
  { const kinds = new Map(); for (const w of wins) { let k = kinds.get(w.v); if (!k) kinds.set(w.v, k = { ws: [], n: 0 }); k.ws.push(w); }
    for (const [v, k] of kinds) { const parts = []; for (const w of k.ws) { w.k = k; w.at = k.n; for (const g of w.gs) { parts.push(g); k.n += g.index ? g.index.count : g.attributes.position.count;   /* (merged, every triangle has its own three corners) */ } w.len = k.n - w.at; }
      const gd = merge(parts), gl = gd.clone(); k.src = gd.attributes.position.array.slice(); gd.computeBoundingSphere(); gl.boundingSphere = gd.boundingSphere.clone(); for (const g of parts) g.dispose();
      k.day = gd.attributes.position; k.lit = gl.attributes.position; k.lit.array.fill(0); k.lit.needsUpdate = true;
      for (const [g, m] of [[gd, v.day], [gl, v.lit]]) { const me = new THREE.Mesh(g, m); me.userData.ghost = true; G.add(me); } } for (const w of wins) w.gs = null; }
  const fold = (w, on) => { w.on = on; const k = w.k, a = w.at * 3, b = (w.at + w.len) * 3, show = on ? k.lit : k.day, hide = on ? k.day : k.lit; show.array.set(k.src.subarray(a, b), a); hide.array.fill(0, a, b); show.needsUpdate = hide.needsUpdate = true; };
  const curtain = () => { const d = window.MCW && MCW.day, n = d ? Math.min(1, Math.max(0, (d.night - 0.25) * 2.2)) : 0; FACE.night(n);
    for (const w of wins) { const who = w.n ? FLATS[w.n] : null, on = n > 0.05 && (w.n ? !!who && days.state(who.name) === 'home' : true); if (on !== w.on) fold(w, on); } };
  let ct = 0;
  /* the windows are lit for whoever sees the block, from across the street or the other end of town: looked to every two seconds
     whether or not he is at the door (it used to wait for him to come within the plot) */
  { let last = 0; env.pre.push(() => { const now = performance.now(); if (now - last < 2000) return; last = now; ct = 1.5; curtain(); }); }
  places.add({ id: D.id, name: D.name, box: plotBox(lot.x, lot.z, X * 2, Z * 2, rot, 2.2, 0.6), roots: [G], yMax: top + 4.6,
    inner: { host: G, load: () => import('./in/flats.js?v=' + (window.MC && (MC.PIN || MC.V) || 1)).then((m) => m.default({ env, M: M0 }, G)) },
    tick: (dt, who, onFoot) => { dc.set(0, 0, Z - T / 2); G.localToWorld(dc); const near = onFoot && Math.hypot(who.x - dc.x, who.z - dc.z) < 2.1 && Math.abs((who.y || 0) - 0.3) < 1.5; open += ((near || FL.hold ? 1 : 0) - open) * Math.min(1, dt * 4.5); piv.rotation.y = -open * open * (3 - 2 * open) * 1.5;
      if (gdoor) gdoor.tick(dt, who, onFoot); ct -= dt; if (ct <= 0) { ct = 1.5; curtain(); } } });
  return { group: G, look: { x: lot.x, y: 4, z: lot.z } };
}
