/* Mind Curator World — Build: a stack of painted shipping-container modules with steel stairs, balconies, a small roof crane
   and a tall phone on the front that shows the studio's real work. Built to the approved concept (mcw3-build). */
import { makeLift } from '../lift.js?v=221roadclear1';
import { THREE, RoundedBoxGeometry, TAU, V, boxM, kit, plaque, loadImg, leafBlob, tree, shrubs, planter, bench, bikeRack, bollard, lamp, rnd, calm } from '../kit.js?v=221roadclear1';
import { ledScreen } from '../led.js?v=221roadclear1';
import { swingDoors } from '../inkit.js?v=221roadclear1';

const doors = [];
/* it has an inside (js/in/build.js): the workshop cafe on the ground and three rooms up the steel stair; the doors swing for whoever walks up */
export const inside = { yMax: 19, tick(dt, who, onFoot) { for (const d of doors) d.tick(dt, who, onFoot); } };
/* the building is drawn 0.82 as wide as it is set out (the concept's tall proportion): real x = SX * x */
export const SX = 0.82, LV = { Y0: 0.45, y1: 4.95, H: 3.3 };

/* the phone screen: the studio's own sites laid out as the blocks of a phone-first page */
async function phoneCanvas(manager) {
  const W = 512, H = 1664, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const work = (window.MC && MC.WORK || []).slice(11, 16), ver = '?v=' + (window.MC && (MC.PIN || MC.V) || 1), imgs = await Promise.all(work.map(w => loadImg(w.img + ver, manager)));
  const F = (w, px) => w + ' ' + px + 'px "Helvetica Neue", Helvetica, Arial, sans-serif';
  const shot = (im, x, y, w, h) => { if (!im) { g.fillStyle = '#d9d7d1'; g.fillRect(x, y, w, h); return; } const s = Math.max(w / im.width, h / im.height); g.drawImage(im, (im.width - w / s) / 2, 0, w / s, h / s, x, y, w, h); };
  g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle';
  g.fillStyle = '#111317'; g.font = F(600, 22); g.fillText('9:41', 40, 44); g.fillRect(190, 26, 132, 34);
  g.font = F(300, 54); g.fillText('Phone first.', 36, 132); g.font = F(400, 21); g.fillStyle = '#5a5e66'; g.fillText('Then every other screen.', 38, 184);
  const blocks = ['Hero', 'Gallery', 'Text', 'Menu', 'Contact']; let y = 226;
  blocks.forEach((b, i) => { g.fillStyle = '#fff'; g.fillRect(28, y, W - 56, 236); shot(imgs[i], 40, y + 12, W - 80, 168); g.fillStyle = '#111317'; g.font = F(500, 22); g.fillText(b + ' block', 44, y + 208); g.fillStyle = '#9aa0aa'; g.font = F(400, 18); g.textAlign = 'right'; g.fillText('0' + (i + 1), W - 44, y + 208); g.textAlign = 'left'; y += 252; });
  g.fillStyle = '#111317'; g.fillRect(28, y + 6, W - 56, 76); g.fillStyle = '#f3f1ec'; g.font = F(500, 24); g.textAlign = 'center'; g.fillText('Button block', W / 2, y + 45); g.textAlign = 'left';
  g.fillStyle = '#111317'; g.fillRect(W / 2 - 70, H - 22, 140, 6);
  return cv;
}
function solarTex(env) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#c9ced4'; g.fillRect(0, 0, 256, 256);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const gr = g.createLinearGradient(i * 64, j * 64, i * 64 + 64, j * 64 + 64); gr.addColorStop(0, '#16284a'); gr.addColorStop(1, '#0c1730'); g.fillStyle = gr; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
  return env.canvasTex(c, true, 1 / 0.8, 1 / 0.8);
}

export const plot = { w: 36, d: 26 };
export default async function ({ env, manager, M }, G) {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  M = Object.assign({}, M, {
    ceil: std({ color: 0x1b1c1f, roughness: 0.9 }),
    solar: std({ map: solarTex(env), metalness: 0.9, roughness: 0.14, envMapIntensity: 1.3 }),
    gl2: std({ color: 0x9fb0b8, metalness: 1, roughness: 0.05, transparent: true, opacity: 0.3, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide }),
    ply: (() => { const m = calm(M.oak.clone()); m.color.set(0x8f9a9c); m.envMapIntensity = 0.35; return m; })(),
    cfloor: (() => { const m = M.granite.clone(); m.color.set(0x7e7f81); m.roughnessMap = null; m.roughness = 0.4; m.envMapIntensity = 0.45; return m; })(),
    flr: (() => { const m = calm(M.oak.clone()); m.color.set(0x9fa8aa); m.envMapIntensity = 0.3; return m; })(),
    grate: std({ color: 0x2c2e33, metalness: 0.8, roughness: 0.5 })
  });
  const K = kit(M), KS = kit(M) /* the rooms' own floors, linings and ceilings: out of the sun */, Y0 = LV.Y0, y1 = LV.y1, H = LV.H, y2 = y1 + H, y3 = y2 + H, y4 = y3 + H, seats = [];
  doors.length = 0;
  const door = (x, y, z, w, h, ry) => doors.push(swingDoors(G, { x: x * SX, y, z, w, h, ry, frame: M.black, glass: M.gl2, pull: M.alu }));

  /* ---------- helpers ---------- */
  /* a balustrade of slim vertical bars between a and b (may slope) */
  const bal = (a, b, h = 1.05) => {
    const len = a.distanceTo(b), n = Math.max(2, Math.round(len / 0.16)), up = (p, d) => p.clone().setY(p.y + d);
    K.bar('black', up(a, h), up(b, h), 0.06, 0.04); K.bar('black', up(a, 0.1), up(b, 0.1), 0.035, 0.03);
    for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n), post = i % 8 === 0 || i === n; K.box('black', post ? 0.045 : 0.016, h - (post ? 0 : 0.1), post ? 0.045 : 0.016, p.x, p.y + (post ? h / 2 : h / 2 + 0.05), p.z); }
  };
  const lights = (x0, x1, z, y, n) => { for (let i = 0; i < n; i++) K.cyl('lit', 0.085, 0.085, 0.03, x0 + (x1 - x0) * (i + 0.5) / n, y, z, 12); };
  const hang = (x, y, z, len, seed) => { for (let i = 0; i < 3; i++) K.add('leaf', leafBlob(x + (i - 1) * 0.24, y - len * (0.4 + i % 2 * 0.1), z + (i % 2) * 0.08, 0.13, len * (0.4 + i % 2 * 0.1), 0.1, Math.round(14 * len), seed * 7 + i, 0.1)); };
  /* a glazed opening in a wall plane: clear glass set back in a black frame with mullions. axis 'z': spans a..b in x at depth c; axis 'x': spans a..b in z at x = c.
     s = outward sign. dr = [da, db]: a pair of real doors in it, from the floor of the opening up to a transom */
  const glazing = (axis, a, b, ya, yb, c, s, dr) => {
    const in_ = c - s * 0.16, fz = c - s * 0.1, bx = (k, ww, hh, dd, p, y, q) => axis === 'z' ? K.box(k, ww, hh, dd, p, y, q) : K.box(k, dd, hh, ww, q, y, p);
    const pane = (p0, p1, y0, y1) => { if (p1 - p0 > 0.05) bx('gl2', p1 - p0, y1 - y0, 0.03, (p0 + p1) / 2, (y0 + y1) / 2, in_); };
    const mull = (q, y0, y1, t = 0.06) => bx('black', t, y1 - y0, 0.22, q, (y0 + y1) / 2, fz);
    const span = (p0, p1) => { if (p1 - p0 < 0.05) return; const n = Math.max(1, Math.round((p1 - p0) / 1.25)); pane(p0, p1, ya, yb); bx('black', p1 - p0, 0.08, 0.22, (p0 + p1) / 2, ya + 0.04, fz); for (let i = 1; i < n; i++) mull(p0 + (p1 - p0) * i / n, ya, yb); };
    bx('black', b - a, 0.08, 0.22, (a + b) / 2, yb - 0.04, fz); mull(a + 0.045, ya, yb, 0.09); mull(b - 0.045, ya, yb, 0.09);
    if (!dr) return span(a, b);
    const dh = Math.min(yb - 0.3, ya + 2.3), m = (dr[0] + dr[1]) / 2, dw = dr[1] - dr[0] - 0.08;
    span(a, dr[0]); span(dr[1], b); mull(dr[0], ya, yb, 0.08); mull(dr[1], ya, yb, 0.08); pane(dr[0], dr[1], dh, yb); bx('black', dr[1] - dr[0], 0.07, 0.22, m, dh, fz);
    if (axis === 'z') door(m, ya, in_, dw * SX, dh - ya - 0.04, s > 0 ? 0 : Math.PI); else door(in_, ya, m, dw, dh - ya - 0.04, s > 0 ? Math.PI / 2 : -Math.PI / 2);
  };
  /* a wall with one optional opening [a, b, ya, yb] */
  let K_ = K;
  const wall = (k, axis, p0, p1, yb, yt, c, op, t = 0.09) => {
    const bx = (w, hh, p, y) => { if (w < 0.02 || hh < 0.02) return; axis === 'z' ? K_.box(k, w, hh, t, p, y, c) : K_.box(k, t, hh, w, c, y, p); };
    if (!op) return bx(p1 - p0, yt - yb, (p0 + p1) / 2, (yb + yt) / 2);
    bx(op[0] - p0, yt - yb, (p0 + op[0]) / 2, (yb + yt) / 2); bx(p1 - op[1], yt - yb, (op[1] + p1) / 2, (yb + yt) / 2);
    bx(op[1] - op[0], op[2] - yb, (op[0] + op[1]) / 2, (yb + op[2]) / 2); bx(op[1] - op[0], yt - op[3], (op[0] + op[1]) / 2, (op[3] + yt) / 2);
  };
  const wallS = (...a) => { const k = K; K_ = KS; wall(...a); K_ = k; };
  /* one container module: corrugated steel walls, the corner posts and rails of a real box, glazed cut-outs.
     o.f / o.r / o.l = [a, b, ya, yb] opening on the front (+z), right (+x), left face; a..b absolute, ya..yb above the floor.
     o.fd / o.rd / o.ld = [a, b] doors within that opening. A module with openings is a room: boarded floor, lined walls and ceiling;
     what stands in it comes with js/in/build.js */
  const container = (key, x0, x1, yb, z0, z1, o = {}, hh = H) => {
    const yt = yb + hh, e = 0.05, op = (v) => v ? [v[0], v[1], yb + (v[2] ?? 0.32), yb + (v[3] ?? hh - 0.3)] : null, F = op(o.f), R = op(o.r), L = op(o.l);
    wall(key, 'z', x0 + e, x1 - e, yb, yt, z1 - e, F); wall(key, 'z', x0 + e, x1 - e, yb, yt, z0 + e);
    wall(key, 'x', z0 + e, z1 - e, yb, yt, x1 - e, R); wall(key, 'x', z0 + e, z1 - e, yb, yt, x0 + e, L);
    K.box(key, x1 - x0 - 0.1, 0.1, z1 - z0 - 0.1, (x0 + x1) / 2, yt - 0.07, (z0 + z1) / 2); K.box('dark', x1 - x0 - 0.1, 0.12, z1 - z0 - 0.1, (x0 + x1) / 2, yb + 0.08, (z0 + z1) / 2);
    for (const x of [x0 + 0.09, x1 - 0.09]) for (const z of [z0 + 0.09, z1 - 0.09]) K.box('dark', 0.18, hh, 0.18, x, yb + hh / 2, z);
    for (const y of [yb + 0.08, yt - 0.08]) { for (const z of [z0 + 0.08, z1 - 0.08]) K.box('dark', x1 - x0 - 0.3, 0.16, 0.16, (x0 + x1) / 2, y, z); for (const x of [x0 + 0.08, x1 - 0.08]) K.box('dark', 0.16, 0.16, z1 - z0 - 0.3, x, y, (z0 + z1) / 2); }
    if (F) glazing('z', F[0], F[1], F[2], F[3], z1 - e, 1, o.fd); if (R) glazing('x', R[0], R[1], R[2], R[3], x1 - e, 1, o.rd); if (L) glazing('x', L[0], L[1], L[2], L[3], x0 + e, -1, o.ld);
    if (F || R || L) { const i = 0.17, yc = yt - 0.2, lk = o.line || 'ply';
      KS.box('flr', x1 - x0 - 0.3, 0.035, z1 - z0 - 0.3, (x0 + x1) / 2, yb + 0.158, (z0 + z1) / 2, 'x');
      wallS(lk, 'z', x0 + i, x1 - i, yb + 0.17, yc, z1 - i, F, 0.03); wallS(lk, 'z', x0 + i, x1 - i, yb + 0.17, yc, z0 + i, null, 0.03);
      wallS(lk, 'x', z0 + i, z1 - i, yb + 0.17, yc, x1 - i, R, 0.03); wallS(lk, 'x', z0 + i, z1 - i, yb + 0.17, yc, x0 + i, L, 0.03);
      KS.box('ceil', x1 - x0 - 0.3, 0.04, z1 - z0 - 0.3, (x0 + x1) / 2, yc + 0.02, (z0 + z1) / 2);
      /* two lines of light in the ceiling */
      for (const q of [0.3, 0.7]) KS.box('lit', 0.07, 0.02, z1 - z0 - 1.6, x0 + (x1 - x0) * q, yc - 0.011, (z0 + z1) / 2);
    }
  };
  /* a balcony / deck slab with downlights under its front edge */
  const slab = (x0, x1, y, z0, z1, t = 0.28, n = 0) => { K.box('dark', x1 - x0, t, z1 - z0, (x0 + x1) / 2, y - t / 2, (z0 + z1) / 2); if (n) lights(x0 + 0.3, x1 - 0.3, z1 - 0.45, y - t - 0.012, n); };

  /* ---------- the plot: paving, bands, a works yard ---------- */
  K.box('paving', 35.6, 0.06, 25.6, 0, 0.03, 0);
  for (const s of [-1, 1]) { K.box('wall', 0.5, 0.085, 25.6, s * 17.55, 0.0425, 0); K.box('wall', 34.6, 0.085, 0.5, 0, 0.0425, s * 12.55); }
  for (const x of [-11.6, 10.4]) K.box('wall', 0.3, 0.085, 24.6, x, 0.0425, 0);
  K.box('paving', 6.6, 0.1, 13.4, 13.95, 0.05, -5.4);                         /* the works yard, right rear */
  K.box('paving', 5.4, 0.1, 9, -14.6, 0.05, -7.6);
  const mark = {}; for (const k in K.parts) mark[k] = K.parts[k].length;   /* everything from here to the end of the building is narrowed by SX to the concept's tall proportion */
  /* the plinth with its front steps */
  K.box('wall', 15.4, Y0, 11.4, -0.5, Y0 / 2, 0.4); K.box('paving', 14.9, 0.03, 2.6, -0.5, Y0 + 0.015, 4.75);                        /* x -8.2..7.2, z -5.3..6.1 */
  K.box('wall', 15.44, 0.14, 0.2, -0.5, Y0 - 0.07, 6.12);
  for (let k = 1; k <= 2; k++) K.box('wall', 6.4, Y0 - 0.15 * k, 0.36, -1.2, (Y0 - 0.15 * k) / 2, 6.1 + 0.36 * (k - 0.5) + 0.02);
  planter(K, -6.3, 0, 6.85, 3.7, 1.4, 0.8, 11, 'wall'); planter(K, 4.6, 0, 6.85, 5.0, 1.4, 0.8, 12, 'wall');
  planter(K, -10.9, 0, 5.4, 4.2, 2.2, 0.7, 13, 'wall'); planter(K, 14.2, 0, 4.4, 3.6, 1.8, 0.65, 14, 'wall');

  /* ---------- ground floor: a glazed workshop cafe, concrete piers, a steel fascia with the name ---------- */
  { const yc = y1 - 0.3, hw = yc - Y0, ym = (Y0 + yc) / 2;
    K.box('wall', 14, hw, 0.3, 0, ym, -4.35);                                 /* back wall */
    K.box('wall', 0.3, hw, 4.5, -6.85, ym, -2.05);                            /* left wall behind the side glazing */
    K.box('wall', 3.4, hw, 4.2, 5.3, ym, -2.1);                               /* the service core, right rear */
    K.box('dark', 14.3, 0.3, 8.2, 0, y1 - 0.15, -0.55);                       /* first-floor slab: x -7.15..7.15, z -4.65..3.55 */
    KS.box('cfloor', 10.3, 0.04, 7.5, -1.55, Y0 + 0.02, -0.45);                /* the cafe floor: x -6.7..3.6, z -4.2..3.3 */
    KS.box('ceil', 10.3, 0.03, 7.5, -1.55, yc - 0.015, -0.45);
    for (let x = -6; x <= 2.6; x += 1.45) { K.box('black', 0.015, 0.9, 0.015, x, y1 - 0.75, 1.9); K.add('lit', new THREE.SphereGeometry(0.15, 12, 8).translate(x, y1 - 1.3, 1.9)); }
    for (const x of [-6.75, 3.35]) K.box('wall', 0.5, hw, 0.5, x, ym, 3.3); }
  { const a = -6.5, b = 3.1, yb = Y0 + 0.05, yt = y1 - 0.75, z = 3.32, d0 = -2.9, d1 = -0.5, tr = Y0 + 2.75;        /* the shopfront, with the doors in its fourth and fifth bays */
    const pane = (x0, x1, ya, yz) => K.box('gl2', x1 - x0, yz - ya, 0.03, (x0 + x1) / 2, (ya + yz) / 2, z);
    pane(a, d0, yb, yt); pane(d1, b, yb, yt); pane(d0, d1, tr, yt);
    K.box('black', b - a, 0.45, 0.16, (a + b) / 2, yt + 0.225, z); K.box('black', d0 - a, 0.07, 0.14, (a + d0) / 2, yb, z); K.box('black', b - d1, 0.07, 0.14, (d1 + b) / 2, yb, z); K.box('black', b - a, 0.06, 0.12, (a + b) / 2, tr, z);
    for (let i = 0; i <= 8; i++) { const lo = i === 4 ? tr : yb; K.box('black', 0.07, yt - lo, 0.14, a + (b - a) * i / 8, (lo + yt) / 2, z); }
    door((d0 + d1) / 2, Y0 + 0.04, z, (d1 - d0 - 0.08) * SX, tr - Y0 - 0.08, 0);
    K.box('gl2', 0.03, yt - yb, 3.0, -6.98, (yb + yt) / 2, 1.6); for (const zz of [0.12, 1.6, 3.05]) K.box('black', 0.14, yt - yb, 0.07, -6.98, (yb + yt) / 2, zz); K.box('black', 0.16, 0.45, 3.0, -6.98, yt + 0.225, 1.6); }
  /* right of the cafe: a grey module on a concrete base, a wall light */
  K.box('wall', 3.4, y1 - 0.3 - Y0, 3.0, 5.3, (Y0 + y1 - 0.3) / 2, 1.5); for (const y of [Y0 + 1.5, Y0 + 3.0]) K.box('black', 3.42, 0.03, 3.02, 5.3, y, 1.5); K.box('black', 0.03, y1 - 0.3 - Y0, 0.03, 5.3, (Y0 + y1 - 0.3) / 2, 3.0);
  K.rbox('black', 0.22, 0.34, 0.14, 4.1, Y0 + 2.6, 3.08, 0.03); K.box('lit', 0.14, 0.05, 0.1, 4.1, Y0 + 2.4, 3.09);
  /* the fascia canopy and sign */
  K.rbox('dark', 6.4, 0.95, 1.9, 0.6, y1 - 0.32, 4.35, 0.03); K.box('black', 6.44, 0.06, 1.94, 0.6, y1 + 0.17, 4.35);
  lights(-2.3, 3.5, 4.9, y1 - 0.81, 6); lights(-2.3, 3.5, 3.9, y1 - 0.81, 6);
  { const s = plaque(env, 'Build', 2.7, 0.78, { bg: '#3b3e44', fg: '#ffffff', edge: 0x3b3e44, weight: 600, size: 0.82, glow: 0.55, depth: 0.04 }); s.position.set(-0.7 * SX, y1 - 0.32, 5.35); G.add(s); }
  /* the canvas awning over the left corner */
  { const g = boxM(4.2, 0.04, 2.5); g.rotateX(0.16); g.translate(-7.5, 3.3, 4.5); K.add('cream', g);
    for (const x of [-9.5, -5.5]) { K.bar('black', V(x, 3.5, 3.3), V(x, 3.1, 5.7), 0.04); K.bar('black', V(x, 2.6, 3.3), V(x, 3.1, 5.7), 0.03); } }
  /* cafe tables on the terrace */
  { const chair = (x, z, r) => { const m = new THREE.Matrix4().makeRotationY(r).setPosition(x, Y0, z), put = (k, w, h, d, px, py, pz, gr) => { const b = boxM(w, h, d, gr); b.translate(px, py, pz); b.applyMatrix4(m); K.add(k, b); };
      seats.push([x * SX, Y0 + 0.03, z, r]); put('oak', 0.44, 0.04, 0.42, 0, 0.45, 0, 'x'); put('oak', 0.44, 0.34, 0.03, 0, 0.74, -0.2, 'x'); for (const sx of [-1, 1]) { put('black', 0.03, 0.45, 0.03, sx * 0.19, 0.225, 0.18); put('black', 0.03, 0.9, 0.03, sx * 0.19, 0.45, -0.2); } };
    for (const [x, z] of [[-6.0, 4.75], [-3.9, 4.75]]) { K.rbox('oak', 0.85, 0.045, 0.85, x, Y0 + 0.75, z, 0.02); K.cyl('black', 0.035, 0.035, 0.73, x, Y0 + 0.365, z, 10); K.cyl('black', 0.24, 0.24, 0.02, x, Y0 + 0.01, z, 16);
      chair(x - 0.72, z, Math.PI / 2); chair(x + 0.72, z, -Math.PI / 2); chair(x, z + 0.72, Math.PI); chair(x, z - 0.72, 0); }
    planter(K, 2.3, Y0, 4.3, 0.7, 0.7, 0.65, 21, 'wall'); planter(K, -7.6, Y0, 5.5, 0.7, 0.7, 0.65, 22, 'wall'); }

  /* ---------- level 1 ---------- */
  container('cGrey', -7, -2.62, y1, -3.8, 2.6);
  container('cTeal', -2.6, 1.2, y1, -3.0, 3.2);
  container('cChar', 1.22, 7, y1, -4.2, 1.6, { f: [1.7, 5.4, 0.18], fd: [2.75, 4.35], r: [-0.9, 1.1] });
  K.box('wall', 0.45, H, 0.45, 5.9, y1 + H / 2, 1.85);
  K.box('oak', 5.7, 0.04, 1.9, 4.2, y1 + 0.02, 2.55, 'x');
  bal(V(1.3, y1, 3.45), V(7.05, y1, 3.45));
  K.box('oak', 0.1, 0.04, 1.9, 7.1, y1 + 0.02, 2.55); planter(K, 2.0, y1, 3.08, 1.3, 0.45, 0.5, 31, 'dark');

  /* ---------- level 2 ---------- */
  container('cChar', -8.6, -4.22, y2, -3.4, 2.9);
  for (const z of [-3.0, 2.5]) K.bar('dark', V(-7.05, y2 - 1.5, z), V(-8.4, y2, z), 0.1);
  container('cGrey', -4.2, -1.22, y2, -3.6, 2.4);
  container('cOrange', -1.2, 6.6, y2, -3.2, 2.8, { f: [0.3, 4.7, 0.18], fd: [1.7, 3.3], r: [-1.6, 1.6] });
  slab(-1.6, 7.0, y2, 2.8, 4.9, 0.28, 6); bal(V(-1.55, y2, 4.85), V(6.95, y2, 4.85)); bal(V(-1.55, y2, 2.9), V(-1.55, y2, 4.85)); bal(V(6.95, y2, 4.5), V(6.95, y2, 4.85));
  K.box('oak', 8.5, 0.03, 2.0, 2.7, y2 + 0.015, 3.85, 'x');
  for (const [x, l, s] of [[-1.2, 2.3, 41], [-0.5, 1.7, 42], [0.2, 2.0, 43], [0.9, 1.3, 44]]) hang(x, y2 - 0.25, 4.95, l, s);

  /* ---------- level 3: a pergola terrace on the left, the dark module with its balcony, a deck on the orange roof ---------- */
  K.box('oak', 4.2, 0.04, 6.1, -6.4, y3 + 0.02, -0.25, 'x');
  bal(V(-8.5, y3, 2.8), V(-4.3, y3, 2.8)); bal(V(-8.5, y3, -3.3), V(-8.5, y3, 2.8)); bal(V(-8.5, y3, -3.3), V(-4.3, y3, -3.3));
  { const x0 = -8.4, x1 = -4.4, z0 = -3.2, z1 = 2.7, yt = y3 + 2.95;
    for (const x of [x0, x1]) for (const z of [z0, z1]) K.box('black', 0.13, 2.95, 0.13, x, y3 + 1.475, z);
    for (const x of [x0, x1]) K.box('black', 0.13, 0.2, z1 - z0 + 0.5, x, yt, (z0 + z1) / 2); for (const z of [z0, z1]) K.box('black', x1 - x0 + 0.13, 0.2, 0.13, (x0 + x1) / 2, yt, z);
    for (let z = z0 - 0.1; z <= z1 + 0.11; z += 0.36) K.box('oak', x1 - x0 + 0.7, 0.16, 0.05, (x0 + x1) / 2, yt + 0.18, z, 'x'); }
  planter(K, -6.4, y3, -2.5, 3.2, 0.9, 0.6, 51, 'dark', 3.4); planter(K, -7.9, y3, 1.2, 0.6, 2.4, 0.55, 52, 'dark');
  for (const [x, l, s] of [[-8.3, 1.9, 53], [-7.6, 1.3, 54], [-6.9, 1.6, 55]]) hang(x, y3 + 0.15, 2.98, l, s);
  container('cChar', -3.0, 2.4, y3, -3.6, 3.6, { f: [-2.3, 1.6], r: [0.5, 3.2, 0.18], rd: [1.05, 2.65], l: [-1.0, 1.0, 0.18, 2.6], ld: [-0.8, 0.8] });
  /* its balcony, carried round the corner to the deck on the orange roof */
  slab(-3.0, 3.9, y3, 3.6, 5.3, 0.45, 5); K.box('dark', 1.5, 0.2, 0.95, 3.15, y3 - 0.1, 3.15); K.box('oak', 6.8, 0.04, 1.6, 0.45, y3 + 0.02, 4.45, 'x'); K.box('oak', 1.4, 0.04, 0.9, 3.15, y3 + 0.02, 3.2, 'x');
  bal(V(-2.95, y3, 5.25), V(3.85, y3, 5.25)); bal(V(-2.95, y3, 3.7), V(-2.95, y3, 5.25)); bal(V(3.85, y3, 2.8), V(3.85, y3, 5.25));
  K.box('oak', 4.1, 0.04, 5.9, 4.5, y3 + 0.02, -0.2, 'x');
  bal(V(3.9, y3, 2.75), V(5.2, y3, 2.75)); bal(V(6.55, y3, -2.3), V(6.55, y3, 2.4));
  /* the roof of the grey module between the room and the pergola terrace: boarded, railed front and back */
  K.box('oak', 1.3, 0.04, 5.7, -3.65, y3 + 0.02, -0.45, 'x'); bal(V(-4.3, y3, 2.42), V(-3.05, y3, 2.42)); bal(V(-4.3, y3, 2.42), V(-4.3, y3, 2.8)); bal(V(-4.3, y3, -3.3), V(-3.05, y3, -3.3));

  /* ---------- level 4: the raised grey module on the right, the roof of the dark one with solar panels and the crane ---------- */
  const yg = y3 + 1.5;
  container('cGrey', 2.0, 7.05, yg, -4.2, 0.6, { r: [-2.7, -1.2, 1.15, 2.5], f: [4.9, 6.5, 1.15, 2.5] });
  for (const x of [2.5, 6.2]) for (const z of [-3.0, 0.3]) K.box('dark', 0.18, 1.5, 0.18, x, y3 + 0.75, z);
  K.box('dark', 5.15, 0.14, 4.9, 4.525, yg - 0.07, -1.8); lights(2.6, 6.9, 0.2, yg - 0.152, 4);
  const top = y4;
  bal(V(-3.3, top, 3.5), V(2.3, top, 3.5)); bal(V(-3.3, top, -3.5), V(-3.3, top, 3.5)); bal(V(2.3, top, 0.7), V(2.3, top, 3.5));
  for (let i = 0; i < 3; i++) { const g = boxM(1.12, 0.05, 2.3); g.rotateX(0.38); g.translate(-2.45 + i * 1.2, top + 0.75, 1.6); K.add('solar', g); const f = boxM(1.16, 0.035, 2.34); f.rotateX(0.38); f.translate(-2.45 + i * 1.2, top + 0.722, 1.6 - 0.012); K.add('alu', f); }
  for (const x of [-3.0, -1.25, 0.5]) { K.box('alu', 0.05, 1.18, 0.05, x, top + 0.59, 0.62); K.box('alu', 0.05, 0.32, 0.05, x, top + 0.16, 2.6); K.bar('alu', V(x, top + 0.3, 2.6), V(x, top + 1.16, 0.62), 0.04); }
  planter(K, -2.3, top, -2.5, 1.5, 1.5, 0.6, 61, 'dark', 3.2);
  /* the roof crane: a short lattice mast, jib with its tie bars, counterweight, hooks */
  { const cxm = 0.4, czm = -1.7, h = 4.5, a = 0.32, yel = 'yellow', legs = [[-a, -a], [a, -a], [a, a], [-a, a]], st = 0.9;
    K.box('dark', 1.3, 0.16, 1.3, cxm, top + 0.08, czm);
    for (const [x, z] of legs) K.box(yel, 0.07, h, 0.07, cxm + x, top + h / 2, czm + z);
    for (let n = 0; n * st <= h + 0.01; n++) for (let i = 0; i < 4; i++) { const y = n * st, p = legs[i], q = legs[(i + 1) % 4], lo = n % 2 ? q : p, hi = n % 2 ? p : q;
      K.bar(yel, V(cxm + p[0], top + y, czm + p[1]), V(cxm + q[0], top + y, czm + q[1]), 0.04);
      if (y + st <= h + 0.01) K.bar(yel, V(cxm + lo[0], top + y, czm + lo[1]), V(cxm + hi[0], top + y + st, czm + hi[1]), 0.03); }
    const jy = top + h + 0.3, dir = V(0.96, 0, 0.28).normalize(), side = V(-dir.z, 0, dir.x), base = V(cxm, jy, czm);
    K.cyl('dark', 0.5, 0.5, 0.3, cxm, jy - 0.15, czm, 20);
    const at = (d, sdo, up) => base.clone().addScaledVector(dir, d).addScaledVector(side, sdo).setY(jy + up), JL = 7.2, CJ = 2.6, jw = 0.3;
    for (const sd of [-jw, jw]) K.bar(yel, at(-CJ, sd, 0.06), at(JL, sd * 0.6, 0.06), 0.06);
    K.bar(yel, at(0, 0, 0.72), at(JL, 0, 0.3), 0.06);
    for (let d = 0, sp = 0.72; d < JL - 0.3; d += sp) { const f = d / JL, f2 = (d + sp) / JL, w0 = jw * (1 - 0.4 * f), w1 = jw * (1 - 0.4 * f2), um = 0.72 - 0.42 * (f + f2) / 2, mid = at(d + sp / 2, 0, um);
      K.bar(yel, at(d, -w0, 0.06), mid, 0.028); K.bar(yel, mid, at(d + sp, -w1, 0.06), 0.028); K.bar(yel, at(d, w0, 0.06), mid, 0.028); K.bar(yel, mid, at(d + sp, w1, 0.06), 0.028); K.bar(yel, at(d, -w0, 0.06), at(d, w0, 0.06), 0.026); }
    for (let d = -CJ; d < -0.3; d += 0.65) { K.bar(yel, at(d, -jw, 0.06), at(d + 0.65, jw, 0.06), 0.026); K.bar(yel, at(d, -jw, 0.06), at(d, jw, 0.06), 0.026); }
    const apex = at(0, 0, 2.0); for (const sd of [-jw, jw]) { K.bar(yel, at(-0.35, sd, 0.06), apex, 0.055); K.bar(yel, at(0.35, sd, 0.06), apex, 0.055); }
    K.bar('black', apex, at(JL * 0.62, 0, 0.5), 0.02); K.bar('black', apex, at(JL * 0.95, 0, 0.34), 0.02); K.bar('black', apex, at(-CJ + 0.3, 0, 0.1), 0.02);
    const cw = at(-CJ + 0.55, 0, -0.38); K.box('wall', 1.0, 0.75, 0.9, cw.x, cw.y, cw.z);
    const cab = at(0.75, 0.62, -0.52); K.rbox(yel, 0.8, 0.95, 0.8, cab.x, cab.y, cab.z, 0.04); K.box('black', 0.84, 0.5, 0.62, cab.x + 0.02, cab.y + 0.14, cab.z);
    for (const [d, drop] of [[JL - 0.5, 2.3], [JL * 0.6, 1.5]]) { const tr = at(d, 0, 0); K.box('dark', 0.34, 0.12, 0.5, tr.x, tr.y - 0.03, tr.z); K.bar('black', tr, V(tr.x, tr.y - drop, tr.z), 0.018);
      K.box(yel, 0.2, 0.3, 0.14, tr.x, tr.y - drop - 0.15, tr.z); const hk = new THREE.TorusGeometry(0.13, 0.03, 8, 16, Math.PI * 1.4); hk.rotateZ(-Math.PI * 0.95); hk.translate(tr.x, tr.y - drop - 0.42, tr.z); K.add('dark', hk); } }

  /* ---------- the stair: a black steel dog-leg up the right-hand side. Two lanes side by side: at every floor a landing at the front that
     meets that floor's balcony, a half-landing at the back, the outer flight going back and the inner one returning, so there is a
     full storey of headroom over every step ---------- */
  { const xa = 7.2, xm = 8.62, xb = 10.04, zf = 2.4, zb = -1.6, LD = 1.3, lv = [0.06, y1, y2, y3];
    const flight = (x0, x1, za, ya, zc, yc, rails) => { const n = Math.round((yc - ya) / 0.172), go = (zc - za) / n, xc = (x0 + x1) / 2;
      for (const x of [x0 + 0.05, x1 - 0.05]) K.bar('black', V(x, ya - 0.15, za), V(x, yc - 0.15, zc), 0.05, 0.26);
      for (let t = 1; t <= n; t++) { const y = ya + (yc - ya) * t / n; K.box('grate', x1 - x0 - 0.12, 0.04, Math.abs(go) + 0.02, xc, y - 0.02, za + go * (t - 0.5)); K.box('black', x1 - x0 - 0.12, 0.05, 0.02, xc, y - 0.045, za + go * (t - 1) + Math.sign(go) * 0.01); }
      for (const x of rails) bal(V(x, ya, za), V(x, yc, zc), 1.0); };
    const deck = (x0, x1, y, z0, z1) => { K.box('grate', x1 - x0, 0.06, z1 - z0, (x0 + x1) / 2, y - 0.03, (z0 + z1) / 2); for (const z of [z0 + 0.03, z1 - 0.03]) K.box('black', x1 - x0, 0.18, 0.06, (x0 + x1) / 2, y - 0.12, z); for (const x of [x0 + 0.03, x1 - 0.03]) K.box('black', 0.06, 0.18, z1 - z0, x, y - 0.12, (z0 + z1) / 2); };
    for (let i = 0; i < 3; i++) { const y0 = lv[i], yt = lv[i + 1], ym = (y0 + yt) / 2;
      flight(xm + 0.03, xb, zf, y0, zb, ym, [xm + 0.06, xb - 0.03]);                       /* outer lane, going back */
      deck(xa, xb, ym, zb - LD, zb); bal(V(xa + 0.03, ym, zb - LD + 0.03), V(xb - 0.03, ym, zb - LD + 0.03)); bal(V(xb - 0.03, ym, zb - LD), V(xb - 0.03, ym, zb)); bal(V(xa + 0.03, ym, zb - LD), V(xa + 0.03, ym, zb));
      flight(xa, xm - 0.03, zb, ym, zf, yt, [xa + 0.03, xm - 0.06]);                       /* inner lane, coming forward */
      const x0 = i === 0 ? 7.15 : i === 1 ? 7.0 : 5.2;                                     /* the front landing reaches that floor's balcony */
      deck(x0, xb, yt, zf, zf + LD); bal(V(i === 0 ? 7.08 : i === 1 ? xm : x0 + 0.03, yt, zf + LD - 0.03), V(xb - 0.03, yt, zf + LD - 0.03));   /* the landing's outer end is open: the lift's doors are there */
      if (i === 0) bal(V(7.08, yt, 3.45), V(7.08, yt, zf + LD - 0.03));
      if (i === 1) { deck(7.0, xm, yt, zf + LD, 4.5); bal(V(7.03, yt, 4.47), V(xm, yt, 4.47)); bal(V(xm - 0.03, yt, zf + LD), V(xm - 0.03, yt, 4.5)); K.box('grate', 0.4, 0.06, 0.4, 6.8, yt - 0.03, 2.6); bal(V(6.62, yt, zf), V(xa, yt, zf)); }
      if (i === 2) { bal(V(5.23, yt, 2.78), V(5.23, yt, zf + LD - 0.03)); bal(V(xm, yt, zf), V(xb - 0.03, yt, zf)); bal(V(6.6, yt, zf), V(xa + 0.03, yt, zf)); } }
    for (const [x, z] of [[xb - 0.03, zb - LD + 0.03], [xb - 0.03, zf + LD - 0.03], [xa + 0.03, zb - LD + 0.03]]) K.box('black', 0.14, y3 + 1.05, 0.14, x, (y3 + 1.05) / 2, z);
    K.box('black', 0.14, y1, 0.14, xa + 0.03, y1 / 2, zf + LD - 0.03);
    K.box('wall', 3.4, 0.1, 2.2, 8.75, 0.05, 3.3);
    /* the lift: an open black steel frame like the stair beside it, glazed, so the car is seen riding up and down; a slim tower set at the
       outer end of the front landings, its hoist beam in the crane's yellow (js/lift.js draws the car and the doors) */
    { const LW = 1.6, LDp = 1.6, LX = xb * SX + 0.16 + LDp / 2, LZ = zf + LD / 2, HT = y3 + 3.0, hx = LDp / 2 + 0.07, hz = LW / 2 + 0.2, q = (x) => x / SX, B = (k, w, h, d, x, y, z) => K.box(k, w / SX, h, d, q(x), y, z);
      const P = (x, y, z) => V(q(x), y, z), fl = [0.06, y1, y2, y3];
      B('wall', 2 * hx + 0.3, 0.3, 2 * hz + 0.3, LX + 0.05, 0.15, LZ);                                                  /* a concrete pit kerb */
      for (const s of [-1, 1]) for (const t of [-1, 1]) B('black', 0.1, HT, 0.1, LX + t * hx, HT / 2, LZ + s * hz);       /* four posts */
      const ring = (y, front) => { for (const s of [-1, 1]) B('black', 2 * hx, 0.1, 0.08, LX, y, LZ + s * hz); B('black', 0.08, 0.1, 2 * hz, LX + hx, y, LZ); if (front) B('black', 0.08, 0.1, 2 * hz, LX - hx, y, LZ); };
      fl.forEach((y, i) => { const top = i < 3 ? fl[i + 1] : HT, a = y + 2.62; ring(y - 0.05, false); ring(a, true);
        B('glassClear', 0.02, top - a - 0.1, 2 * hz - 0.1, LX - hx, (a + top) / 2, LZ);                                  /* glass over each doorway */
        for (const s of [-1, 1]) { K.bar('black', P(LX - hx, y + 0.1, LZ + s * hz), P(LX + hx, a - 0.05, LZ + s * hz), 0.022); K.bar('black', P(LX + hx, y + 0.1, LZ + s * hz), P(LX - hx, a - 0.05, LZ + s * hz), 0.022); } });   /* tie rods crossing each bay */
      ring(HT - 0.05, true);
      for (const s of [-1, 1]) B('glassClear', 2 * hx - 0.1, HT - 0.3, 0.02, LX, HT / 2 + 0.1, LZ + s * hz); B('glassClear', 0.02, HT - 0.3, 2 * hz - 0.1, LX + hx, HT / 2 + 0.1, LZ);
      for (const s of [-1, 1]) { B('alu', 0.05, HT - 0.4, 0.07, LX + 0.1, HT / 2, LZ + s * (LW / 2 + 0.07)); for (let y = 1.2; y < HT - 0.5; y += 2.2) B('dark', 0.1, 0.08, 0.1, LX + 0.1, y, LZ + s * (LW / 2 + 0.13)); }   /* guide rails and their brackets */
      B('black', 2 * hx + 0.24, 0.08, 2 * hz + 0.24, LX, HT + 0.04, LZ); B('yellow', 0.16, 0.2, 2 * hz + 0.5, LX, HT + 0.2, LZ); B('dark', 0.5, 0.34, 0.5, LX, HT + 0.27, LZ - 0.25);   /* the cap, the hoist beam and its motor */
      const lw = LW, ld = LDp;
      makeLift(G, { x: LX, z: LZ, ry: -Math.PI / 2, w: lw, d: ld, glass: true, floors: [{ y: 0.06, label: 'G', name: 'Street and the cafe' }, { y: y1, label: '1', name: 'First room' }, { y: y2, label: '2', name: 'Second room' }, { y: y3, label: '3', name: 'Third room and the terrace' }], name: 'build' }); } }

  /* ---------- the phone on the front ---------- */
  { const px = -4.45, pw = 2.85, ph = 8.9, py = y1 + 0.1 + ph / 2, pz = 4.05;
    const body = new THREE.Mesh(new RoundedBoxGeometry(pw, ph, 0.34, 6, 0.16), new THREE.MeshPhysicalMaterial({ color: 0x0a0b0d, metalness: 0.9, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 })); body.position.set(px, py, pz); body.castShadow = true; G.add(body);
    const t = new THREE.CanvasTexture(await phoneCanvas(manager)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.24, (pw - 0.24) * 3.25), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.62, roughness: 0.12, metalness: 0 })); scr.position.set(px, py, pz + 0.173); G.add(scr);
    { const sw = pw - 0.24, led = ledScreen(env, { name: 'build-phone', w: sw, h: sw * 3.25, reel: { kind: 'phone', picks: [11, 12, 13, 14, 15] }, range: 30, bezel: 0, px: 512 }); led.position.set(px, py, pz + 0.18); G.add(led); }
    for (const y of [y1 + 1.6, y2 + 1.4, y3 + 0.6]) for (const x of [px - 0.8, px + 0.8]) K.bar('dark', V(x / SX, y, pz - 0.1), V(x / SX, y, 2.5), 0.1); }

  for (const k in K.parts) for (let i = mark[k] || 0; i < K.parts[k].length; i++) K.parts[k][i].scale(SX, 1, 1);
  for (const k in KS.parts) for (const g of KS.parts[k]) g.scale(SX, 1, 1);
  const nS = {}; for (const k in KS.parts) nS[k] = KS.parts[k].length;

  /* ---------- around the building: trees behind, lamps, a bench, bike hoops, and a few things of a working yard ---------- */
  tree(K, -13.6, 0, -8.4, 11, 71); tree(K, 11.6, 0, -10.6, 12, 72); tree(K, -15.2, 0, 1.0, 7, 73); tree(K, -10.9 * SX, 0, 5.4, 4.2, 74);
  lamp(K, -15.6, 0, 10.6, 5, 0); lamp(K, 15.6, 0, 10.6, 5, Math.PI);
  bench(K, -13.2, 0, 8.6, 2.2, 0); bikeRack(K, -14.6, 0, -4.2, 4, Math.PI / 2);
  for (let x = -15; x <= 15.01; x += 3) if (Math.abs(x + 1.2) > 4) bollard(K, x, 0, 12.1);
  { const pallet = (x, y, z, r) => { const m = new THREE.Matrix4().makeRotationY(r).setPosition(x, y, z), put = (w, h, d, px, py, pz, gr) => { const b = boxM(w, h, d, gr); b.translate(px, py, pz); b.applyMatrix4(m); K.add('oak', b); };
      for (let i = 0; i < 5; i++) put(1.2, 0.022, 0.14, 0, 0.133, -0.33 + i * 0.165, 'x'); for (const sx of [-0.55, 0, 0.55]) put(0.1, 0.1, 0.8, sx, 0.07, 0, 'z'); for (const sz of [-0.33, 0.33]) put(1.2, 0.02, 0.1, 0, 0.012, sz, 'x'); };
    const R = rnd(5); for (let i = 0; i < 5; i++) pallet(12.6, 0.1 + i * 0.146, -1.2, (R() - 0.5) * 0.1); for (let i = 0; i < 2; i++) pallet(14.3, 0.1 + i * 0.146, -1.0, 0.2 + (R() - 0.5) * 0.1);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) K.rbox('cream', 0.62, 0.15, 0.4, 14.0 + i * 0.64 - (j % 2) * 0.05, 0.1 + 0.292 + 0.075 + j * 0.15, -1.0 + (j % 2) * 0.06, 0.05);
    for (const z of [-5.2, -2.9]) K.box('oak', 1.6, 0.1, 0.1, 15.9, 0.15, z, 'x');
    for (let i = 0; i < 4; i++) { const x = 15.35 + i * 0.36; K.box('dark', 0.2, 0.025, 4.6, x, 0.2125, -4.05); K.box('dark', 0.2, 0.025, 4.6, x, 0.4375, -4.05); K.box('dark', 0.025, 0.2, 4.6, x, 0.325, -4.05); }
    { const d = new THREE.CylinderGeometry(0.75, 0.75, 0.07, 28); d.rotateX(Math.PI / 2); K.add('oak', d.clone().translate(12.4, 0.85, -4.6)); K.add('oak', d.clone().translate(12.4, 0.85, -3.7)); const c = new THREE.CylinderGeometry(0.36, 0.36, 0.85, 20); c.rotateX(Math.PI / 2); c.translate(12.4, 0.85, -4.15); K.add('black', c); K.box('oak', 0.5, 0.1, 1.1, 12.4, 0.15, -4.15, 'z'); }
    /* the site cabin at the back of the yard */
    container('cTeal', 11.2, 16.8, 0.1, -11.4, -8.8, { f: [14.4, 16.2, 0.95, 2.1] }, 2.6);
    K.box('dark', 0.95, 2.05, 0.06, 12.4, 0.1 + 1.12, -8.82); K.box('alu', 0.04, 0.14, 0.05, 12.72, 1.15, -8.78);
    /* mesh site fence panels on concrete feet */
    for (let i = 0; i < 3; i++) { const x = 11.3, z = -6.8 + i * 2.3; K.bar('alu', V(x, 0.1, z), V(x, 2.0, z), 0.04); K.bar('alu', V(x, 0.1, z + 2.2), V(x, 2.0, z + 2.2), 0.04); K.bar('alu', V(x, 2.0, z), V(x, 2.0, z + 2.2), 0.04); K.bar('alu', V(x, 0.3, z), V(x, 0.3, z + 2.2), 0.04);
      for (let k = 1; k < 14; k++) K.box('alu', 0.012, 1.7, 0.012, x, 1.15, z + k * 2.2 / 14); for (let k = 1; k < 6; k++) K.box('alu', 0.012, 0.012, 2.2, x, 0.3 + k * 0.283, z + 1.1);
      for (const zz of [z + 0.05, z + 2.15]) K.rbox('wall', 0.24, 0.14, 0.6, x, 0.17, zz, 0.03); }
  }
  K.done(G);
  for (const m of KS.done(G)) { m.castShadow = false; m.receiveShadow = false; }
  return { x: -0.5, y: 10.5, z: 2, seats };
}
