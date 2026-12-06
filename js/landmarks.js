/* Mind Curator World — the step landmarks. Each is a building whose form says what its step is:
   Understand, a timber pavilion under one long roof; Build, steel modules stacked by a crane, phone first; Go-Live, a white tower winding up to a launch. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { merge } from './env.js';
import { SITE, boxM } from './city.js';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);

/* a straight member between two points */
function beam(a, b, t, t2) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length(), g = boxM(t, t2 || t, len);
  const m = new THREE.Matrix4().lookAt(a, b, Math.abs(d.y) / len > 0.99 ? V(1, 0, 0) : V(0, 1, 0));
  m.setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); g.applyMatrix4(m); return g;
}
/* collects geometry per material, then becomes one mesh per material */
function kit(M) {
  const P = {};
  const add = (k, g) => { (P[k] || (P[k] = [])).push(g); return g; };
  const box = (k, w, h, d, x, y, z) => { const b = boxM(w, h, d); b.translate(x, y, z); return add(k, b); };
  const bar = (k, a, b, t, t2) => add(k, beam(a, b, t, t2));
  const done = (group) => { for (const k in P) { const m = new THREE.Mesh(merge(P[k]), M[k]); m.castShadow = true; m.receiveShadow = true; group.add(m); } };
  /* a steel balustrade from a to b: posts, a top rail and three wires */
  const rail = (a, b, h = 1.05) => {
    const n = Math.max(1, Math.round(a.distanceTo(b) / 1.15));
    for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); bar('dark', p, p.clone().setY(p.y + h), 0.045); }
    bar('dark', a.clone().setY(a.y + h), b.clone().setY(b.y + h), 0.06, 0.04);
    for (const f of [0.25, 0.5, 0.75]) bar('dark', a.clone().setY(a.y + h * f), b.clone().setY(b.y + h * f), 0.018);
  };
  return { add, box, bar, rail, done };
}
function sign(text, w, h, env, weight = 300) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = Math.round(2048 * h / w); const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.font = weight + ' ' + Math.round(c.height * 0.78) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 1024, c.height * 0.54, 1980);
  const t = new THREE.CanvasTexture(c); t.anisotropy = env.aniso;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: new THREE.Color(1.5, 1.5, 1.5) }));
}
const loadImg = (src, manager) => new Promise(res => { const im = new Image(); manager.itemStart(src); im.onload = () => { manager.itemEnd(src); res(im); }; im.onerror = () => { manager.itemEnd(src); res(null); }; im.src = src; });

/* ================= Understand: a timber pavilion under one long roof, where the first conversation happens ================= */
function understand(env, M, G) {
  M = Object.assign({}, M, { timber: M.cedar }); const SX = 0.72, G0 = G; G = new THREE.Group(); G.scale.x = SX; G0.add(G); const K = kit(M), KT = kit(M), Y = 0.45, FL = Y + 2.7, ZB = -4.6, ZF = 4.6;
  KT.box('granite', 46, 0.45, 30, 0, 0.225, 0); for (let i = 0; i < 2; i++) KT.box('granite', 46.8 + i * 0.8, 0.15 * (2 - i), 0.4, 0, 0.075 * (2 - i), 15.2 + i * 0.4);
  const ry = (x) => FL + 2.5 + 7.4 * Math.pow(Math.max(0, (16 - x) / 34), 1.7); /* underside of the roof */
  /* the roof: one sweep from the high tip down to the eaves; steel seams above, boards below, rafters showing at the edge */
  const N = 56, x0 = -18.5, x1 = 16.5;
  for (let i = 0; i < N; i++) {
    const xa = x0 + (x1 - x0) * i / N, xb = x0 + (x1 - x0) * (i + 1) / N + 0.02, a = V(xa, ry(xa), 0), b = V(xb, ry(xb), 0), up = (p, d) => p.clone().setY(p.y + d);
    K.bar('timber', up(a, 0.06), up(b, 0.06), 13.4, 0.12); K.bar('seam', up(a, 0.3), up(b, 0.3), 13.9, 0.14); K.bar('dark', up(a, 0.19), up(b, 0.19), 13.7, 0.14);
    for (const z of [-6.92, 6.92]) K.bar('timber', up(a, 0.17).setZ(z), up(b, 0.17).setZ(z), 0.1, 0.42);
  }
  for (let x = x0 + 0.5; x < x1; x += 1.25) K.box('timber', 0.14, 0.3, 13.2, x, ry(x) - 0.15, 0);
  for (const z of [-5.2, 5.2]) for (let i = 0; i < N; i += 2) { const xa = x0 + (x1 - x0) * i / N, xb = x0 + (x1 - x0) * (i + 2) / N + 0.02; K.bar('timber', V(xa, ry(xa) - 0.42, z), V(xb, ry(xb) - 0.42, z), 0.22, 0.36); }
  K.box('timber', 0.16, 0.5, 13.9, x0 - 0.05, ry(x0) + 0.16, 0); K.box('timber', 0.16, 0.5, 13.9, x1 + 0.05, ry(x1) + 0.16, 0);
  /* raking props under the tip */
  for (const z of [-5.2, 5.2]) { K.bar('timber', V(-14.2, Y, z + Math.sign(z) * 1.6), V(-15.4, ry(-15.4) - 0.6, z), 0.3); K.box('dark', 0.6, 0.12, 0.6, -14.2, Y + 0.06, z + Math.sign(z) * 1.6); }
  /* plinth and the body: vertical boards, dark-framed openings */
  const XA = -8, XB = 14.4;
  K.box('timber', XB - XA + 0.3, FL - Y - 0.14, ZF - ZB + 0.3, (XA + XB) / 2, (FL - 0.14 + Y) / 2, 0); K.box('wall', XB - XA + 0.7, 0.35, ZF - ZB + 0.7, (XA + XB) / 2, Y + 0.175, 0);
  K.box('glassD', 8.2, FL - Y - 0.3, 8.6, -12.6, (FL - 0.3 + Y) / 2, 0.4); for (const x of [-16.7, -14.65, -12.6, -10.55, -8.5]) for (const z of [-3.9, 4.7]) K.box('dark', 0.1, FL - Y - 0.3, 0.1, x, (FL - 0.3 + Y) / 2, z); for (let z = -3.9; z < 4.8; z += 2.15) K.box('dark', 0.1, FL - Y - 0.3, 0.1, -16.7, (FL - 0.3 + Y) / 2, z);
  const wall = (xa, xb, z, thick) => { for (let x = xa; x < xb - 0.01; x += 0.8) { const w = Math.min(0.8, xb - x), h = Math.min(ry(x), ry(x + w)) - 0.42 - FL; K.box('timber', w, h, thick, x + w / 2, FL + h / 2, z); } };
  wall(XA, XB, ZB, 0.3);
  wall(-1.4, 0.2, ZF, 0.3); wall(3.4, XB, ZF, 0.3);
  { const h = ry(XB) - 0.42 - FL; K.box('timber', 0.3, h, ZF - ZB, XB, FL + h / 2, 0); }
  const frame = (xa, xb, ya, yb, z, bars) => { K.box('glassW', xb - xa, yb - ya, 0.08, (xa + xb) / 2, (ya + yb) / 2, z); for (const x of [xa, xb]) K.box('timber', 0.12, yb - ya + 0.12, 0.2, x, (ya + yb) / 2, z); for (const y of [ya, yb]) K.box('timber', xb - xa + 0.12, 0.12, 0.2, (xa + xb) / 2, y, z);
    for (let i = 1; i < bars; i++) K.box('timber', 0.07, yb - ya, 0.16, xa + (xb - xa) * i / bars, (ya + yb) / 2, z); };
  /* the tall glazed corner by the deck, the door, and windows along the low end */
  frame(XA, -1.4, FL + 0.1, ry(-1.4) - 0.6, ZF - 0.05, 4); K.box('dark', 6.6, 0.1, 0.2, (XA - 1.4) / 2, FL + 2.5, ZF - 0.05);
  { const h = ry(XA) - 0.42 - FL; K.box('glassW', 0.08, h - 0.3, ZF - ZB - 0.4, XA, FL + h / 2, 0); for (let z = ZB; z <= ZF + 0.01; z += 2.3) K.box('dark', 0.2, h, 0.12, XA, FL + h / 2, z); K.box('dark', 0.2, 0.12, ZF - ZB, XA, FL + 2.5, 0); K.box('dark', 0.2, 0.14, ZF - ZB, XA, FL + h - 0.07, 0); }
  frame(0.2, 3.4, FL + 0.05, FL + 2.6, ZF - 0.05, 2); K.box('timber', 3.2, ry(3.4) - 0.42 - FL - 2.66, 0.3, 1.8, FL + 2.66 + (ry(3.4) - 0.42 - FL - 2.66) / 2, ZF);
  frame(9.6, 12.4, FL + 1.0, FL + 2.1, ZF + 0.12, 2);
  /* the tall gable: a second roof curving up the other way, timber-framed glass to the street */
  { const ga = 3.0, gb = 13.4, z0 = -3.4, z1 = 3.4, gy = (x) => { const t = Math.min(1, Math.max(0, (x - ga) / (gb - ga))); return FL + 3.6 + 7.4 * (1 - Math.pow(1 - t, 1.9)); };
    for (let x = ga; x < gb - 0.01; x += 0.8) { const lo = ry(x + 0.4) - 0.3, h = gy(x) - lo; if (h > 0.05) K.box('timber', 0.8, h, 0.26, x + 0.4, lo + h / 2, z0); }
    { const lo = ry(gb) - 0.3, h = gy(gb) - lo; K.box('glassW', 0.08, h - 0.2, z1 - z0 - 0.3, gb, lo + h / 2, 0); for (let z = z0; z <= z1 + 0.01; z += 1.7) K.box('timber', 0.3, h, 0.2, gb, lo + h / 2, z); for (const y of [lo + 0.1, lo + h * 0.5, lo + h - 0.08]) K.box('timber', 0.3, 0.2, z1 - z0, gb, y, 0); }
    const sh = new THREE.Shape(); sh.moveTo(ga, ry(ga) - 0.2); for (let x = ga; x <= gb + 0.01; x += 0.8) sh.lineTo(x, ry(x) - 0.2); for (let x = gb; x >= ga - 0.01; x -= 0.4) sh.lineTo(x, gy(x));  sh.closePath();
    const gl = new THREE.Mesh(new THREE.ShapeGeometry(sh), M.glassW); gl.position.z = z1; G.add(gl);
    for (let x = ga + 2.6; x <= gb + 0.01; x += 2.6) K.bar('timber', V(x, ry(x) - 0.2, z1 + 0.05), V(x, gy(x), z1 + 0.05), 0.22, 0.2);
    for (const f of [0.5]) { const pts = []; for (let x = ga + 2.6; x <= gb + 0.01; x += 1.3) pts.push(V(x, ry(x) - 0.2 + (gy(x) - ry(x) + 0.2) * f, z1 + 0.05)); for (let k = 0; k + 1 < pts.length; k++) K.bar('timber', pts[k], pts[k + 1], 0.2, 0.18); }
    const NG = 14; for (let k = 0; k < NG; k++) { const xa = ga - 0.9 + (gb - ga + 1.8) * k / NG, xb = ga - 0.9 + (gb - ga + 1.8) * (k + 1) / NG + 0.02, a = V(xa, gy(xa), 0), b = V(xb, gy(xb), 0);
      K.bar('timber', a, b, z1 - z0 + 1.5, 0.14); K.bar('seam', a.clone().setY(a.y + 0.2), b.clone().setY(b.y + 0.2), z1 - z0 + 1.9, 0.14);
      for (const z of [z0 - 0.75, z1 + 0.75]) K.bar('timber', a.clone().setZ(z), b.clone().setZ(z), 0.14, 0.46); } }
  /* the deck: boards on steel legs, a steel balustrade, tables */
  const DX0 = -17.4, DX1 = XA - 0.3, DZ0 = -5.6, DZ1 = 7.4;
  K.box('timber', DX1 - DX0, 0.14, DZ1 - DZ0, (DX0 + DX1) / 2, FL - 0.07, (DZ0 + DZ1) / 2); K.box('timber', XB - XA + 0.6, 0.14, DZ1 - ZF - 0.3, (XA + XB) / 2, FL - 0.07, (DZ1 + ZF + 0.3) / 2);
  for (const z of [DZ0, DZ1]) K.box('dark', DX1 - DX0, 0.3, 0.14, (DX0 + DX1) / 2, FL - 0.29, z); K.box('dark', 0.14, 0.3, DZ1 - DZ0, DX0, FL - 0.29, (DZ0 + DZ1) / 2);
  for (let x = DX0 + 0.6; x < DX1; x += 2.9) for (const z of [DZ0 + 0.5, 0.9, DZ1 - 0.5]) K.box('dark', 0.16, FL - Y - 0.14, 0.16, x, (FL - 0.14 + Y) / 2, z);
  K.rail(V(DX0, FL, DZ0), V(DX1, FL, DZ0)); K.rail(V(DX0, FL, DZ0), V(DX0, FL, DZ1)); K.rail(V(DX0, FL, DZ1), V(-3.2, FL, DZ1)); K.rail(V(6.4, FL, DZ1), V(XB + 0.3, FL, DZ1)); K.rail(V(XB + 0.3, FL, DZ1), V(XB + 0.3, FL, ZF + 0.2));
  for (let [tx, tz] of [[-14.6, 4.6], [-11, 1.2], [-14.4, -2.6], [-10.6, 5.2], [9.5, 6.1]]) {
    tx *= SX; const top = new THREE.CylinderGeometry(0.55, 0.55, 0.05, 40); top.translate(tx, FL + 0.74, tz); KT.add('timber', top);
    const leg = new THREE.CylinderGeometry(0.04, 0.04, 0.72, 12); leg.translate(tx, FL + 0.36, tz); KT.add('dark', leg); const ft = new THREE.CylinderGeometry(0.26, 0.28, 0.03, 28); ft.translate(tx, FL + 0.015, tz); KT.add('dark', ft);
    for (const an of [0.6, 2.7, 4.6]) { const sx = tx + Math.cos(an) * 0.95, sz = tz + Math.sin(an) * 0.95, st = new THREE.CylinderGeometry(0.2, 0.2, 0.05, 24); st.translate(sx, FL + 0.46, sz); KT.add('timber', st); const sl = new THREE.CylinderGeometry(0.03, 0.03, 0.45, 10); sl.translate(sx, FL + 0.225, sz); KT.add('dark', sl); }
  }
  /* wide timber steps down to the plaza: two flights and a landing */
  { const n = Math.round((FL - Y) / 0.18), rz = 0.32, half = Math.ceil(n / 2); let z = DZ1 + 0.1;
    for (let i = 1; i <= n; i++) { const top = FL - i * (FL - Y) / n, wide = i > half ? 12.4 : 8.4, cx = i > half ? 3.4 : 1.6, d = i === half ? 1.7 : rz;
      if (top - Y > 0.02) { K.box('timber', wide, top - Y, d, cx, Y + (top - Y) / 2, z + d / 2); } z += d; }
    K.rail(V(-2.7, FL, DZ1), V(-2.7, Y + (FL - Y) / 2, DZ1 + half * rz + 0.4), 0.95); }
  /* planters of dark steel either side, and the name on a low boarded wall by the steps */
  K.box('dark', 7.5, 0.7, 2.2, 14.6, Y + 0.35, 9.4); K.box('soil', 7.3, 0.04, 2.0, 14.6, Y + 0.71, 9.4); K.box('dark', 5.2, 0.6, 2.0, -18.6, Y + 0.3, 12.6); K.box('soil', 5.0, 0.04, 1.8, -18.6, Y + 0.61, 12.6);
  K.box('timber', 3.6, 1.5, 0.3, -5.0, Y + 0.75, DZ1 + 0.3);
  const s = sign('Understand', 1.9, 0.32, env, 500); s.material.color.set(0x1a1410); s.position.set(-5.0 * SX, Y + 0.95, DZ1 + 0.47); G0.add(s); { const pl = boxM(2.9, 0.62, 0.04); pl.translate(-5.0, Y + 0.95, DZ1 + 0.45); K.add('cream', pl); }
  K.done(G); KT.done(G0);
  return { x: -1 * SX, y: FL + 2.4, z: 0 };
}

/* ================= Build: stacked steel modules, a crane still on the roof, a phone on the front ================= */
async function phoneCanvas(manager) {
  const W = 512, H = 1108, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const work = (window.MC && MC.WORK || []).slice(11, 14), ver = '?v=' + (window.MC && MC.V || 1), imgs = await Promise.all(work.map(w => loadImg(w.img + ver, manager)));
  const F = (w, px) => w + ' ' + px + 'px "Helvetica Neue", Helvetica, Arial, sans-serif';
  const shot = (im, x, y, w, h) => { if (!im) { g.fillStyle = '#d9d7d1'; g.fillRect(x, y, w, h); return; } const s = Math.max(w / im.width, h / im.height); g.drawImage(im, (im.width - w / s) / 2, 0, w / s, h / s, x, y, w, h); };
  g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle';
  g.fillStyle = '#111317'; g.font = F(600, 22); g.fillText('9:41', 40, 44); g.fillRect(190, 26, 132, 34);
  g.font = F(300, 54); g.fillText('Phone first.', 36, 132); g.font = F(400, 21); g.fillStyle = '#5a5e66'; g.fillText('Then every other screen.', 38, 184);
  const blocks = ['Hero', 'Gallery', 'Text']; let y = 226;
  blocks.forEach((b, i) => { g.fillStyle = '#fff'; g.fillRect(28, y, W - 56, 236); shot(imgs[i], 40, y + 12, W - 80, 168); g.fillStyle = '#111317'; g.font = F(500, 22); g.fillText(b + ' block', 44, y + 208); g.fillStyle = '#9aa0aa'; g.font = F(400, 18); g.textAlign = 'right'; g.fillText('0' + (i + 1), W - 44, y + 208); g.textAlign = 'left'; y += 252; });
  g.fillStyle = '#111317'; g.fillRect(28, y + 6, W - 56, 76); g.fillStyle = '#f3f1ec'; g.font = F(500, 24); g.textAlign = 'center'; g.fillText('Button block', W / 2, y + 45); g.textAlign = 'left';
  g.fillStyle = '#111317'; g.fillRect(W / 2 - 70, H - 22, 140, 6);
  return cv;
}
async function build(env, manager, M, G) {
  const K = kit(M), Y = 0.45, yb = Y + 5.5, CH = 2.9, CL = 12.2, CW = 4.88;
  K.box('granite', 34, 0.45, 24, 0, 0.225, 0); for (let i = 0; i < 2; i++) K.box('granite', 34.8 + i * 0.8, 0.15 * (2 - i), 0.4, 0, 0.075 * (2 - i), 12.2 + i * 0.4);
  /* ground floor: a glazed workshop under a brushed steel fascia */
  K.box('lobby', 20, 4.4, 11, 0, Y + 2.2, 0);
  for (let x = -10; x <= 10.01; x += 5) for (const z of [-5.5, 5.5]) K.box('wall', 0.5, 4.4, 0.5, x, Y + 2.2, z);
  for (let x = -8.75; x < 10; x += 1.25) if (Math.abs(x % 5) > 0.1) for (const z of [-5.52, 5.52]) K.box('dark', 0.06, 4.4, 0.1, x, Y + 2.2, z);
  for (let z = -4.2; z < 5; z += 1.4) for (const x of [-10.02, 10.02]) K.box('dark', 0.1, 4.4, 0.06, x, Y + 2.2, z);
  K.box('alu', 21, 1.1, 12, 0, Y + 4.95, 0); K.box('dark', 21.3, 0.12, 12.3, 0, Y + 4.4, 0);
  const s = sign('Build', 4.2, 0.82, env, 500); s.position.set(3.2, Y + 4.95, 6.02); G.add(s);

  /* one module: corrugated steel skin, the corner posts and rails of a real box, and a glazed cut-out on the long side */
  const module = (key, cx, lvl, cz, turn, glazed = true) => {
    const L = [], bx = (k, w, h, d, x, y, z) => { const b = boxM(w, h, d); b.translate(x, y, z); L.push([k, b]); };
    bx(key, CL - 0.16, CH - 0.16, CW - 0.16, 0, CH / 2, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx('dark', 0.2, CH, 0.2, sx * (CL / 2 - 0.1), CH / 2, sz * (CW / 2 - 0.1));
    for (const y of [0.09, CH - 0.09]) { for (const sz of [-1, 1]) bx('dark', CL, 0.18, 0.18, 0, y, sz * (CW / 2 - 0.09)); for (const sx of [-1, 1]) bx('dark', 0.18, 0.18, CW, sx * (CL / 2 - 0.09), y, 0); }
    if (glazed) {
      const gw = CL - 4.4, gh = CH - 0.75, z = CW / 2 - 0.06;
      bx('glassD', gw, gh, 0.08, 0, CH / 2, z); bx('dark', gw + 0.24, 0.12, 0.2, 0, CH / 2 + gh / 2 + 0.06, z); bx('dark', gw + 0.24, 0.12, 0.2, 0, CH / 2 - gh / 2 - 0.06, z);
      for (let i = 0; i <= 4; i++) bx('dark', i % 4 ? 0.07 : 0.12, gh, 0.2, -gw / 2 + i * gw / 4, CH / 2, z);
      bx('glassD', 0.08, gh, CW - 1.6, CL / 2 - 0.06, CH / 2, 0); for (const sz of [-1, 0, 1]) bx('dark', 0.2, gh, 0.08, CL / 2 - 0.06, CH / 2, sz * (CW / 2 - 0.8));
    }
    const m = new THREE.Matrix4().makeRotationY(turn ? -Math.PI / 2 : 0).setPosition(cx, yb + lvl * CH, cz);
    for (const [k, g] of L) { g.applyMatrix4(m); K.add(k, g); }
  };
  module('cTeal', -4.4, 0, 0.4, 0); module('cGrey', 6.6, 0, -1.2, 1);
  module('cOrange', 2.6, 1, 2.7, 0); module('cChar', -7.6, 1, -1.2, 1);
  module('cChar', -1.4, 2, 0.2, 0); module('cGrey', 7.2, 2, -1.8, 1, false);
  module('cChar', 1.6, 3, -0.6, 0);
  const top = yb + 4 * CH;
  /* decks and balustrades where a module steps back from the one below */
  const deck = (x0, x1, y, z0, z1) => { K.box('dark', x1 - x0, 0.14, z1 - z0, (x0 + x1) / 2, y - 0.07, (z0 + z1) / 2); K.rail(V(x0, y, z1), V(x1, y, z1)); K.rail(V(x0, y, z0), V(x0, y, z1)); K.rail(V(x1, y, z0), V(x1, y, z1)); };
  deck(-3.5, 8.7, yb + CH, 5.14, 6.7); deck(-10.5, 1.7, yb + CH, 2.84, 4.4);
  K.rail(V(-3.5, yb + 2 * CH, 5.1), V(8.7, yb + 2 * CH, 5.1)); K.rail(V(-7.5, yb + 3 * CH, 2.6), V(4.7, yb + 3 * CH, 2.6));
  /* a pergola of boards over the roof of the left module */
  { const px = -7.6, y0 = yb + 2 * CH, y1 = y0 + 2.7; for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box('dark', 0.12, 2.7, 0.12, px + sx * 2.2, y0 + 1.35, -1.2 + sz * 5.6);
    for (const sx of [-1, 1]) K.box('dark', 0.12, 0.16, 11.4, px + sx * 2.2, y1, -1.2); for (let z = -6.6; z <= 4.3; z += 0.55) K.box('timber', 4.9, 0.05, 0.16, px, y1 + 0.11, z);
    K.rail(V(px - 2.3, y0, 4.8), V(px + 2.3, y0, 4.8)); K.rail(V(px - 2.3, y0, -6.9), V(px - 2.3, y0, 4.8)); }
  /* the stair: a steel dog-leg up the right-hand side */
  { const xa = 13.6, xb = 14.9, zf = 3.6, zb = -3.6, lv = [Y, yb, yb + CH, yb + 2 * CH, yb + 3 * CH];
    for (const x of [12.9, 15.6]) for (const z of [zb - 1.25, zf + 1.25]) K.box('dark', 0.16, lv[4] + 1.1 - Y, 0.16, x, (lv[4] + 1.1 + Y) / 2, z);
    for (let i = 0; i < 4; i++) {
      const x = i % 2 ? xb : xa, z0 = i % 2 ? zb : zf, z1 = i % 2 ? zf : zb, a = V(x, lv[i], z0), b = V(x, lv[i + 1], z1), n = Math.round((lv[i + 1] - lv[i]) / 0.18), sg = Math.sign(z1);
      for (const o of [-0.6, 0.6]) { K.bar('dark', a.clone().setX(x + o), b.clone().setX(x + o), 0.05, 0.24); K.bar('dark', a.clone().setX(x + o).setY(a.y + 1), b.clone().setX(x + o).setY(b.y + 1), 0.045); }
      for (let t = 1; t < n; t++) { const p = a.clone().lerp(b, t / n); K.box('alu', 1.14, 0.04, 0.27, p.x, p.y, p.z); }
      K.box('alu', 2.75, 0.06, 1.25, 14.25, lv[i + 1] - 0.03, z1 + sg * 0.62); K.rail(V(12.9, lv[i + 1], z1 + sg * 1.25), V(15.6, lv[i + 1], z1 + sg * 1.25));
      K.box('alu', 2.2, 0.06, 1.2, 12.2, lv[i + 1] - 0.03, z1 + sg * 0.62);
    } }
  /* the tower crane: lattice mast, jib with its tie bars, counterweight, hook */
  { const cxm = 4.2, czm = -1.4, h = 12.6, a = 0.7, yel = 'yellow', legs = [[-a, -a], [a, -a], [a, a], [-a, a]];
    for (const [x, z] of legs) K.box(yel, 0.14, h, 0.14, cxm + x, top + h / 2, czm + z);
    for (let n = 0; n * 1.4 <= h + 0.01; n++) for (let i = 0; i < 4; i++) { const y = n * 1.4, p = legs[i], q = legs[(i + 1) % 4], lo = n % 2 ? q : p, hi = n % 2 ? p : q;
      K.bar(yel, V(cxm + p[0], top + y, czm + p[1]), V(cxm + q[0], top + y, czm + q[1]), 0.07);
      if (y + 1.4 <= h + 0.01) K.bar(yel, V(cxm + lo[0], top + y, czm + lo[1]), V(cxm + hi[0], top + y + 1.4, czm + hi[1]), 0.05); }
    const jy = top + h + 0.5, dir = V(-0.93, 0, 0.37).normalize(), side = V(-dir.z, 0, dir.x), base = V(cxm, jy, czm);
    K.box('dark', 1.9, 0.5, 1.9, cxm, jy - 0.25, czm);
    const at = (d, sdo, up) => base.clone().addScaledVector(dir, d).addScaledVector(side, sdo).setY(jy + up);
    const JL = 21, CJ = 7;
    for (const sd of [-0.55, 0.55]) K.bar(yel, at(-CJ, sd, 0.1), at(JL, sd * 0.6, 0.1), 0.11);
    K.bar(yel, at(0, 0, 1.25), at(JL, 0, 0.5), 0.11);
    for (let d = 0; d < JL - 0.5; d += 1.5) { const f = d / JL, f2 = (d + 1.5) / JL, w0 = 0.55 * (1 - 0.4 * f), w1 = 0.55 * (1 - 0.4 * f2), um = 1.25 - 0.75 * (f + f2) / 2, mid = at(d + 0.75, 0, um);
      K.bar(yel, at(d, -w0, 0.1), mid, 0.045); K.bar(yel, mid, at(d + 1.5, -w1, 0.1), 0.045);
      K.bar(yel, at(d, w0, 0.1), mid, 0.045); K.bar(yel, mid, at(d + 1.5, w1, 0.1), 0.045); K.bar(yel, at(d, -w0, 0.1), at(d, w0, 0.1), 0.04); }
    const apex = at(0, 0, 4.4); for (const sd of [-0.5, 0.5]) { K.bar(yel, at(-0.6, sd, 0.1), apex, 0.1); K.bar(yel, at(0.6, sd, 0.1), apex, 0.1); }
    K.bar('dark', apex, at(JL * 0.62, 0, 0.95), 0.035); K.bar('dark', apex, at(-CJ + 0.6, 0, 0.3), 0.035);
    const cw = at(-CJ + 1.1, 0, -0.55); K.box('wall', 1.5, 1.2, 1.5, cw.x, cw.y, cw.z);
    const cab = at(1.3, 1.05, -0.75); K.box('yellow', 1.3, 1.5, 1.3, cab.x, cab.y, cab.z); K.box('glassD', 1.34, 0.8, 1.0, cab.x, cab.y + 0.2, cab.z);
    const tr = at(13, 0, 0); K.box('dark', 0.7, 0.2, 0.9, tr.x, tr.y - 0.05, tr.z); K.bar('dark', tr, V(tr.x, tr.y - 6.4, tr.z), 0.03); K.box('yellow', 0.42, 0.55, 0.3, tr.x, tr.y - 6.6, tr.z); }
  /* the phone on the front */
  { const px = -8.3, py = yb + 0.5 + 5.3, pz = 6.75;
    const body = new THREE.Mesh(new RoundedBoxGeometry(5.1, 10.6, 0.46, 6, 0.22), new THREE.MeshPhysicalMaterial({ color: 0x0a0b0d, metalness: 0.9, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 })); body.position.set(px, py, pz); body.castShadow = true; G.add(body);
    const t = new THREE.CanvasTexture(await phoneCanvas(manager)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(4.62, 10.0), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.62, roughness: 0.12, metalness: 0 })); scr.position.set(px, py, pz + 0.235); G.add(scr);
    for (const y of [py - 3.6, py + 3.6]) K.bar('dark', V(px, y, pz - 0.2), V(px, y, 2.6), 0.14); }
  K.done(G);
  return { x: 0, y: yb + 6.5, z: 0 };
}

/* ================= Go-Live: a white tower winding up to a launch ================= */
function ribbonGeometry(R0, R1, y0, y1, a0, turns, wide, thick) {
  const NT = 260, NP = 20, pos = [], uv = [], idx = []; let arc = 0, last = null;
  for (let i = 0; i <= NT; i++) {
    const s = i / NT, e = s * s * (3 - 2 * s), y = y0 + (y1 - y0) * s, a = a0 + turns * TAU * e, R = R0 + (R1 - R0) * Math.pow(s, 0.8);
    const c = V(R * Math.cos(a), y, R * Math.sin(a)), tp = Math.min(1, s * 7) * Math.min(1, (1 - s) * 5), w = wide * (0.25 + 0.75 * tp), th = thick * (0.3 + 0.7 * tp);
    if (last) arc += c.distanceTo(last); last = c;
    for (let j = 0; j <= NP; j++) { const ph = TAU * j / NP; pos.push(c.x + Math.cos(a) * th * Math.cos(ph), c.y + w * Math.sin(ph), c.z + Math.sin(a) * th * Math.cos(ph)); uv.push(arc / 3, j / NP * 2); }
  }
  for (let i = 0; i < NT; i++) for (let j = 0; j < NP; j++) { const a = i * (NP + 1) + j, c = a + NP + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function goLive(env, M, G) {
  const K = kit(M), Y = 0.3, white2 = M.white.clone(); white2.side = THREE.DoubleSide;
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true; G.add(m); return m; };
  add(new THREE.CylinderGeometry(36, 36.6, Y, 96), M.granite, 0, Y / 2, 0);
  /* a glazed hall under a flared white canopy */
  add(new THREE.CylinderGeometry(19, 19, 5.2, 96, 1, true), M.glassPlain, 0, Y + 2.6, 0);
  for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, m = boxM(0.1, 5.2, 0.1); m.rotateY(-a); m.translate(Math.cos(a) * 19.03, Y + 2.6, Math.sin(a) * 19.03); K.add('dark', m); }
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; const c = new THREE.CylinderGeometry(0.42, 0.42, 5.2, 24); c.translate(Math.cos(a) * 24.5, Y + 2.6, Math.sin(a) * 24.5); K.add('white', c); }
  const prof = [[0.01, 8.4], [15.5, 8.4], [19, 7.9], [23.5, 6.9], [27.5, 6.1], [30.2, 5.75], [31, 5.5], [30.2, 5.25], [26, 5.2], [18.8, 5.2]].map(p => new THREE.Vector2(p[0], p[1] + Y));
  add(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(60), 128), white2);
  /* floors: white plates that shrink and turn as they climb, glass set back between them */
  const N = 21, FH = 3.5, y0 = Y + 8.4; let Rt = 0, yt = 0;
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1), R = 14.5 * (1 - 0.6 * Math.pow(f, 1.25)), y = y0 + i * FH, tw = i * 0.17;
    const drum = new THREE.CylinderGeometry(R, R, FH - 0.5, 72, 1, true); drum.scale(1.14, 1, 0.9); drum.rotateY(tw); drum.translate(0, y + (FH - 0.5) / 2, 0); K.add('glassPlain', drum);
    const plate = new THREE.CylinderGeometry(R + 1.7, R + 1.3, 0.5, 96); plate.scale(1.14, 1, 0.9); plate.rotateY(tw); plate.translate(0, y + FH - 0.25, 0); K.add('white', plate);
    for (let j = 0; j < 20; j++) { const a = j / 20 * TAU, m = boxM(0.09, FH - 0.5, 0.09); m.translate(Math.cos(a) * (R + 0.02) * 1.14, y + (FH - 0.5) / 2, Math.sin(a) * (R + 0.02) * 0.9); m.rotateY(tw); K.add('dark', m); }
    Rt = R; yt = y + FH;
  }
  /* three ribbons sweeping up around it */
  for (let k = 0; k < 3; k++) add(ribbonGeometry(27, Rt + 1.4, Y + 5.4, yt + 3, k * TAU / 3 + 0.5, 1.12, 2.6, 0.75), white2);
  /* the launch: an ogive in white with three fins, standing in a steel collar */
  const og = [[Rt + 0.9, 0], [Rt + 1.3, 3], [Rt + 1.2, 8], [Rt * 0.9, 14], [Rt * 0.55, 20], [Rt * 0.22, 25], [0.02, 28.5]].map(p => new THREE.Vector2(p[0], p[1]));
  add(new THREE.LatheGeometry(new THREE.SplineCurve(og).getPoints(70), 96), white2, 0, yt, 0);
  add(new THREE.CylinderGeometry(Rt + 1.6, Rt + 1.6, 0.7, 96), M.alu, 0, yt + 0.35, 0);
  for (let k = 0; k < 3; k++) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(4.6, -1.2); sh.lineTo(5.2, 3.5); sh.quadraticCurveTo(2.2, 9, 0, 13.5); sh.closePath();
    const fin = new THREE.ExtrudeGeometry(sh, { depth: 0.36, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3, curveSegments: 20 }); fin.translate(Rt + 0.6, 1.2, -0.18); fin.rotateY(k * TAU / 3 + 0.9);
    add(fin, M.white, 0, yt, 0); }
  K.box('alu', 0.16, 9, 0.16, 0, yt + 28.5 + 4.2, 0);
  const s = sign('Go-Live', 11, 2.1, env, 300); s.position.set(0, Y + 6.6, 29.6); s.rotation.x = -0.5; G.add(s);
  K.done(G);
  return { x: 0, y: 46, z: 0 };
}

export async function buildLandmarks(env, manager, mats) {
  const M = Object.assign({}, mats);
  const cont = (v) => env.pbr('container_side', 2.6, { map: env.tex('container_side_' + v + '_diff.jpg', true, 2.6) });
  M.cTeal = cont('teal'); M.cOrange = cont('orange'); M.cChar = cont('char'); M.cGrey = cont('grey');
  M.white = env.pbr('white_plaster_02', 3, { metalness: 0, map: null, color: 0xf1efea }); /* the scan's relief and roughness, painted white */
  M.seam = env.pbr('box_profile_metal_sheet', 2.4); M.seam.color.set(0x55585c);
  M.cedar = env.pbr('brown_planks_09', 2.2, { metalness: 0 }); M.cedar.color.setRGB(1.75, 1.0, 0.52); for (const k of ['map', 'normalMap', 'aoMap']) { M.cedar[k].rotation = Math.PI / 2; M.cedar[k].repeat.set(1 / 1.6, 1 / 1.6); }
  M.glassW = new THREE.MeshStandardMaterial({ color: 0x4a443e, metalness: 1, roughness: 0.08, emissive: 0x7a4418, emissiveIntensity: 0.3, envMapIntensity: 1.1 }); /* glass with a warm room behind it */
  M.soil = new THREE.MeshStandardMaterial({ color: 0x2a2520, roughness: 1 }); M.cream = new THREE.MeshStandardMaterial({ color: 0xd9b98a, roughness: 0.7 });
  M.yellow = new THREE.MeshStandardMaterial({ color: 0xd8a013, metalness: 0.35, roughness: 0.5 });
  M.glassPlain = new THREE.MeshStandardMaterial({ color: 0x8fa3b3, metalness: 1, roughness: 0.07, envMapIntensity: 1.2 });
  const looks = {}, made = { understand: (G) => understand(env, M, G), build: (G) => build(env, manager, M, G), 'go-live': (G) => goLive(env, M, G) };
  for (const s of SITE.STOPS) {
    if (!s.lm || !made[s.id]) continue;
    const G = new THREE.Group(); G.position.set(s.lm.x, 0.15, s.lm.z); G.rotation.y = s.lm.rot; env.scene.add(G);
    const L = await made[s.id](G), c = Math.cos(s.lm.rot), sn = Math.sin(s.lm.rot);
    looks[s.id] = { x: s.lm.x + L.x * c + L.z * sn, y: L.y, z: s.lm.z - L.x * sn + L.z * c };
  }
  return looks;
}
