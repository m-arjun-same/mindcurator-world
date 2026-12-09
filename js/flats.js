/* Mind Curator World — where people live. One block of flats across the road from the Build building, on a lot of the
   first row (js/blocks.js keeps it free): three floors of brick and render over a small forecourt, four flats to a floor
   off a middle corridor, a stair at the back of the hall. The shell, the floors and the windows are here; the rooms
   (js/in/flats.js) are built when someone walks up, like any other place. Who lives in which flat, and when they are in,
   is in js/npc/days.js: a window is lit at night only when someone is at home and awake behind it.
   Local metres: origin at the middle of the block, y = 0 at the pavement, +z facing the street. */
import * as THREE from 'three';
import { kit, materials, plaque, tree, shrubs, bench, V } from './kit.js';
import { furniture } from './inkit.js';
import { places, plotBox } from './places.js';
import { resLot } from './blocks.js';
import { days, FLATS } from './npc/days.js';

/* the block: half width, half depth, wall, the hall's half width, the corridor's half width, floors, storey */
export const B = { X: 10, Z: 6, T: 0.24, C: 1.6, K: 0.9, N: 3, S: 3.0, F: 0.2 };
export const level = (k) => B.F + B.S * k;
/* a flat's own metres: u along the corridor outwards from the hall, v from the corridor wall to the outer wall.
   Flat n (1..12): floor (n - 1) / 4, then front-left, front-right, back-left, back-right. */
export const flatAt = (n) => { const i = (n - 1) % 4; return { k: Math.floor((n - 1) / 4), sx: i % 2 ? 1 : -1, sz: i < 2 ? 1 : -1 }; };
export const toB = (f, u, v) => [f.sx * (B.C + u), f.sz * (B.K + v)];
export const DOOR_U = [2.0, 3.3];
export const FL = { doors: [], world: null };

export async function buildFlats(env) {
  const lot = resLot; if (!lot) return null;
  const M0 = materials(env), std = (o) => new THREE.MeshStandardMaterial(o);
  const M = Object.assign({}, M0, {
    render: std({ color: 0xe9e4d8, roughness: 0.93 }), sill: std({ color: 0xcfcac0, roughness: 0.75 }), frame: std({ color: 0x2a2c30, roughness: 0.5, metalness: 0.55 }),
    pane: std({ color: 0xa9bfc9, metalness: 0.9, roughness: 0.06, transparent: true, opacity: 0.28, envMapIntensity: 1.5, depthWrite: false }),
    slabC: std({ color: 0xb9b6ae, roughness: 0.9 }), roofT: std({ color: 0x3a3c40, roughness: 0.9 }), cope: std({ color: 0x34363a, roughness: 0.6, metalness: 0.4 }),
    doorW: (() => { const m = M0.oak.clone(); m.color.set(0x6f4a2c); return m; })(), pull: std({ color: 0xb9bcc0, metalness: 1, roughness: 0.3 }), rail: std({ color: 0x2a2c30, roughness: 0.5, metalness: 0.6 }) });
  const dark = std({ color: 0xcfc8b8, roughness: 1 }), lit = std({ color: 0xf3dfb4, roughness: 1, emissive: 0xffc878, emissiveIntensity: 0.0 });
  const rot = Math.atan2(lot.face[0], lot.face[1]);
  const G = new THREE.Group(); G.position.set(lot.x, 0.15, lot.z); G.rotation.y = rot; env.scene.add(G);
  const K = kit(M), { X, Z, T, C, N, S } = B, top = level(N) - 0.2, W = 1.6;
  const hw = (Math.abs(lot.face[0]) ? lot.d : lot.w) / 2, hd = (Math.abs(lot.face[0]) ? lot.w : lot.d) / 2;

  /* ---------- the plot: paving, a path to the door, beds under the windows, a tree each side ---------- */
  K.box('paving', hw * 2, 0.04, hd * 2, 0, 0.02, 0);
  K.box('cobble', 2.6, 0.02, hd - Z + 0.2, 0, 0.05, (hd + Z) / 2);
  for (const s of [-1, 1]) { const a = s * 1.9, b = s * (X - 0.2); K.box('soil', Math.abs(b - a), 0.06, 1.3, (a + b) / 2, 0.07, Z + 0.85); shrubs(K, Math.min(a, b) + 0.15, Z + 0.3, Math.max(a, b) - 0.15, Z + 1.4, 0.09, 31 + s, 0.6);
    K.box('brick', Math.abs(b - a) + 0.1, 0.34, 0.12, (a + b) / 2, 0.21, Z + 1.56); K.box('sill', Math.abs(b - a) + 0.14, 0.04, 0.18, (a + b) / 2, 0.4, Z + 1.56);
    if (hw > X + 3) tree(K, s * (X + Math.min(2.6, (hw - X) / 2)), 0.05, Z - 1.5, 6.5, 50 + s * 7); }
  if (hd - Z > 3.2) bench(K, 3.4, 0.04, Z + 2.6, Math.PI);

  /* ---------- floors and roof ---------- */
  K.box('concreteD', X * 2 + 0.2, B.F - 0.02, Z * 2 + 0.2, 0, (B.F - 0.02) / 2, 0);
  K.box('paving', 3.6, B.F - 0.06, 1.5, 0, (B.F - 0.06) / 2, Z + 0.75);                                   /* the step at the door */
  for (let k = 1; k < N; k++) { const y = level(k) - 0.16;                                                /* each upper floor, open over the stair */
    K.box('slabC', X * 2 - 0.1, 0.28, Z + W - 0.05, 0, y, (Z - W) / 2 + 0.025); for (const s of [-1, 1]) K.box('slabC', X - C - 0.05, 0.28, Z - W, s * (X + C) / 2, y, -(Z + W) / 2); }
  /* the stair, at the back of the hall: a dog-leg round a spine wall, going back on the right, a half landing against the back wall, returning on the left */
  { const F = furniture(K, [], { wood: 'slabC', leg: 'rail' }), zf = -W, zb = -4.1, lw = 1.26;
    for (let k = 0; k < N - 1; k++) { const y0 = level(k), ym = y0 + S / 2, y1 = level(k + 1);
      F.stair({ x: C / 2, y: y0, z: zf }, { x: C / 2, y: ym, z: zb }, lw, { rail: 0 }); F.stair({ x: -C / 2, y: ym, z: zb }, { x: -C / 2, y: y1, z: zf }, lw, { rail: 0 });
      K.box('slabC', C * 2 - 0.1, 0.2, Z - T + zb, 0, ym - 0.1, (zb - Z + T) / 2); }
    K.box('render', 0.12, level(N - 1) + 1.0 - B.F, zf - zb, 0, (level(N - 1) + 1.0 + B.F) / 2, (zf + zb) / 2);
    K.rail(V(0.06, level(N - 1), zf), V(C - 0.14, level(N - 1), zf), 1.0, 'rail');
    for (const s of [-1, 1]) K.box('render', 0.14, top - B.F, Z - 0.9 - T, s * (C - 0.07), (top + B.F) / 2, -(Z + 0.9 - T) / 2 - 0.0); }
  K.box('slabC', X * 2 + 0.3, 0.3, Z * 2 + 0.3, 0, top + 0.15, 0); K.box('roofT', X * 2 - 0.3, 0.05, Z * 2 - 0.3, 0, top + 0.33, 0);
  for (const [w, d, x, z] of [[X * 2 + 0.5, 0.3, 0, Z + 0.1], [X * 2 + 0.5, 0.3, 0, -Z - 0.1], [0.3, Z * 2 + 0.5, X + 0.1, 0], [0.3, Z * 2 + 0.5, -X - 0.1, 0]]) { K.box('render', w, 0.6, d, x, top + 0.6, z); K.box('cope', w + 0.06, 0.04, d + 0.06, x, top + 0.92, z); }

  /* ---------- the outer walls: brick to the first floor, render above; windows with stone sills, a curtain behind each ---------- */
  const wins = [];   /* { n: flat or 0, m: the curtain } */
  /* a wall along x (ax) at z = at, or along z at x = at; out: which way is outside; holes: [a, b, sill, head, flat, door?] on floor k */
  const wall = (ax, at, out, a, b, k, holes) => { const y0 = k ? level(k) - 0.3 : B.F - 0.02, y1 = level(k + 1) - 0.3 + (k === N - 1 ? 0.1 : 0), fy = level(k), mat = k ? 'render' : 'brick';
    const put = (kk, p, q, ya, yb, th = T, o = 0) => { if (q - p < 0.01 || yb - ya < 0.01) return; ax ? K.box(kk, q - p, yb - ya, th, (p + q) / 2, (ya + yb) / 2, at + out * o) : K.box(kk, th, yb - ya, q - p, at + out * o, (ya + yb) / 2, (p + q) / 2); };
    let p = a; for (const h of holes.slice().sort((u, v) => u[0] - v[0])) { put(mat, p, h[0], y0, y1); put(mat, h[0], h[1], y0, fy + h[2]); put(mat, h[0], h[1], fy + h[3], y1); p = h[1]; if (h[5]) continue;
      const ya = fy + h[2], yb = fy + h[3], w = h[1] - h[0], n = Math.max(1, Math.round(w / 0.9));
      put('pane', h[0] + 0.03, h[1] - 0.03, ya + 0.03, yb - 0.03, 0.02); put('frame', h[0], h[1], yb - 0.05, yb, 0.08); put('frame', h[0], h[1], ya, ya + 0.05, 0.08); put('frame', h[0], h[0] + 0.05, ya, yb, 0.08); put('frame', h[1] - 0.05, h[1], ya, yb, 0.08);
      for (let i = 1; i < n; i++) put('frame', h[0] + i * w / n - 0.02, h[0] + i * w / n + 0.02, ya, yb, 0.06);
      put('sill', h[0] - 0.08, h[1] + 0.08, ya - 0.06, ya, 0.2, T / 2 + 0.04);
      const g = new THREE.PlaneGeometry(w - 0.02, yb - ya - 0.02), m = new THREE.Mesh(g, dark); m.position.set(ax ? (h[0] + h[1]) / 2 : at - out * (T / 2 - 0.02), (ya + yb) / 2, ax ? at - out * (T / 2 - 0.02) : (h[0] + h[1]) / 2); m.rotation.y = ax ? (out > 0 ? 0 : Math.PI) : (out > 0 ? Math.PI / 2 : -Math.PI / 2); m.userData.ghost = true; G.add(m);
      const m2 = new THREE.Mesh(g, m.material); m2.position.copy(m.position); m2.rotation.y = m.rotation.y + Math.PI; m2.userData.ghost = true; m.add(m2); m2.position.set(0, 0, 0); m2.rotation.y = Math.PI; wins.push({ n: h[4] || 0, m, m2 }); }
    put(mat, p, b, y0, y1); };
  for (let k = 0; k < N; k++) {
    for (const sz of [1, -1]) { const h = [];
      for (const sx of [-1, 1]) { const n = k * 4 + (sz > 0 ? 0 : 2) + (sx > 0 ? 2 : 1); for (const [u0, u1] of [[1.5, 3.7], [5.9, 7.5]]) h.push([Math.min(sx * (C + u0), sx * (C + u1)), Math.max(sx * (C + u0), sx * (C + u1)), 0.9, 2.3, n]); }
      if (sz > 0) h.push(k ? [-0.9, 0.9, 0.9, 2.3, 0] : [-0.66, 0.66, 0, 2.24, 0, 1]); else h.push([-0.4, 0.4, 1.2, 2.5, 0]);
      wall(true, sz * (Z - T / 2), sz, -X, X, k, h); }
    for (const sx of [-1, 1]) wall(false, sx * (X - T / 2), sx, -Z + T, Z - T, k, [[-0.45, 0.45, 0.9, 2.3, 0], [3.3, 4.5, 0.9, 2.3, k * 4 + (sx > 0 ? 2 : 1)], [-4.5, -3.3, 0.9, 2.3, k * 4 + (sx > 0 ? 4 : 3)]]);
    if (k) K.box('sill', X * 2 + 0.12, 0.1, Z * 2 + 0.12, 0, level(k) - 0.3, 0);                           /* a string course at each floor */
  }
  /* the door: a canopy on two flat brackets, the name over it, a light */
  K.box('cope', 3.2, 0.1, 1.5, 0, 2.62, Z + 0.72); K.box('frame', 1.44, 0.06, 0.1, 0, B.F + 2.27, Z - T / 2); for (const s of [-1, 1]) K.box('frame', 0.06, 2.3, 0.1, s * 0.69, B.F + 1.13, Z - T / 2);
  { const p = plaque(env, 'The Residences', 2.6, 0.42, { bg: '#22242a', fg: '#efe9dc', edge: 0x2a2c30, metal: 0.4, rough: 0.5, glow: 0.12, size: 0.62, depth: 0.02 }); p.position.set(0, 3.02, Z + 0.02); G.add(p); }
  K.done(G); G.traverse((o) => { if (o.isMesh) { o.castShadow = !o.userData.ghost; o.receiveShadow = true; } });

  /* the front door: one oak leaf that swings in for whoever walks up */
  const piv = new THREE.Group(); piv.position.set(-0.64, B.F, Z - T / 2); piv.userData.ghost = true; G.add(piv);
  { const g = new THREE.BoxGeometry(1.28, 2.22, 0.05); g.translate(0.64, 1.11, 0); const m = new THREE.Mesh(g, M.doorW); m.castShadow = true; piv.add(m); const gl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.3, 0.06), M.pane); gl.position.set(0.64, 1.35, 0); piv.add(gl);
    for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 10), M.pull); q.position.set(1.14, 1.1, s * 0.06); piv.add(q); } }
  let open = 0; const dc = new THREE.Vector3();
  G.updateWorldMatrix(true, true); FL.world = (x, y, z) => G.localToWorld(new THREE.Vector3(x, y, z)); FL.group = G; FL.rot = rot;
  const curtain = () => { const d = window.MCW && MCW.day, n = d ? Math.min(1, Math.max(0, (d.night - 0.25) * 2.2)) : 0; lit.emissiveIntensity = 0.75 * n;
    for (const w of wins) { const who = w.n ? FLATS[w.n] : null, on = n > 0.05 && (w.n ? !!who && days.state(who.name) === 'home' : true); const m = on ? lit : dark; if (w.m.material !== m) { w.m.material = m; w.m2.material = m; } } };
  let ct = 0;
  places.add({ id: 'flats', name: 'The Residences', box: plotBox(lot.x, lot.z, X * 2, Z * 2, rot, 2.2, 0.6), roots: [G], yMax: top + 1.2,
    inner: { host: G, load: () => import('./in/flats.js?v=' + (window.MC && MC.V || 1)).then((m) => m.default({ env, M: M0 }, G)) },
    tick: (dt, who, onFoot) => { dc.set(0, 0, Z - T / 2); G.localToWorld(dc); const near = onFoot && Math.hypot(who.x - dc.x, who.z - dc.z) < 2.1 && Math.abs((who.y || 0) - 0.3) < 1.5; open += ((near || FL.hold ? 1 : 0) - open) * Math.min(1, dt * 4.5); piv.rotation.y = -open * open * (3 - 2 * open) * 1.5;
      ct -= dt; if (ct <= 0) { ct = 1.5; curtain(); } } });
  return { group: G, look: { x: lot.x, y: 4, z: lot.z } };
}
