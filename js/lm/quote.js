/* Mind Curator World — Quote: folded sheets of white concrete, a letter standing on its edge. Every sheet is ruled with fine
   engraved lines; the fold opens into a tall glass slit where you walk in. */
import { THREE, V, kit, plaque, roomGlass, tree, shrubs, bikeRack, bollard, lamp, rnd } from '../kit.js?v=221roadclear1';

/* white concrete ruled like writing paper: an engraved line every 55 cm, a few faint lines of "writing" between them */
function ruledCanvas(bump) {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = rnd(41), rows = 8, h = N / rows;
  g.fillStyle = bump ? '#b4b4b4' : '#f1f0ec'; g.fillRect(0, 0, N, N);
  if (!bump) { for (let i = 0; i < 180; i++) { const x = R() * N, y = R() * N, r = 40 + R() * 160, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, R() < 0.6 ? `rgba(120,122,128,${0.006 + R() * 0.014})` : `rgba(255,255,255,${0.03 + R() * 0.05})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr;
      for (const ox of [0, N, -N]) for (const oy of [0, N, -N]) if (x + ox > -r && x + ox < N + r && y + oy > -r && y + oy < N + r) { g.setTransform(1, 0, 0, 1, ox, oy); g.fillRect(x - r, y - r, 2 * r, 2 * r); } }
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(90,92,98,${0.03 + R() * 0.06})`; g.fillRect(R() * N, R() * N, 1 + R(), 1 + R()); } }
  for (let r = 0; r < rows; r++) { const y = r * h + h / 2;
    g.fillStyle = bump ? '#000' : 'rgba(84,88,96,0.72)'; g.fillRect(0, y - 1.5, N, 3);
    g.fillStyle = bump ? '#fff' : 'rgba(255,255,255,0.5)'; g.fillRect(0, y + 1.5, N, 1.5);
    /* faint engraved handwriting on some lines */
    if (r % 3 === 1) { g.strokeStyle = bump ? 'rgba(0,0,0,0.16)' : 'rgba(110,114,122,0.1)'; g.lineWidth = 1.5; let x = 60 + R() * 200; const end = 500 + R() * 400; g.beginPath(); g.moveTo(x, y - 14);
      while (x < end) { const w = 6 + R() * 10; if (R() < 0.14) { x += 16; g.moveTo(x, y - 14); continue; } g.quadraticCurveTo(x + w / 2, y - 14 - (R() - 0.3) * 22, x + w, y - 14 + (R() - 0.5) * 5); x += w; } g.stroke(); } }
  return c;
}
/* pale stone paving in coursed slabs */
function paveCanvas(seed, base) {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = rnd(seed), rows = 6, h = N / rows, cuts = [];
  for (let r = 0; r < rows; r++) { let x = -R() * 300; while (x < N) { const w = 200 + R() * 220, l = base + (R() - 0.5) * 14; g.fillStyle = `rgb(${l},${l},${l - 3})`; g.fillRect(x, r * h, w, h); cuts.push([x, r * h]); x += w; } }
  for (let i = 0; i < 16000; i++) { g.fillStyle = R() < 0.6 ? `rgba(60,60,60,${0.03 + R() * 0.07})` : `rgba(255,255,255,${0.04 + R() * 0.08})`; g.fillRect(R() * N, R() * N, 1 + R() * 1.5, 1 + R() * 1.5); }
  g.fillStyle = 'rgba(70,70,72,0.55)'; for (let r = 0; r < rows; r++) g.fillRect(0, r * h, N, 2); for (const [x, y] of cuts) g.fillRect(x, y, 2, h);
  return c;
}

/* ---- folded-plate geometry: flat faces with sharp creases, UVs so the ruled lines stay level ---- */
function Plates() {
  const pos = [], nor = [], uv = [], Y = V(0, 1, 0);
  /* one flat polygon; flipped if needed so it faces away from `inside` */
  const face = (pts, inside) => {
    const n = new THREE.Vector3().subVectors(pts[1], pts[0]).cross(new THREE.Vector3().subVectors(pts[pts.length - 1], pts[0])).normalize();
    const c = pts.reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(1 / pts.length);
    if (n.dot(c.clone().sub(inside)) < 0) { pts = pts.slice().reverse(); n.negate(); }
    const steep = Math.abs(n.y) < 0.9, u = steep ? new THREE.Vector3().crossVectors(Y, n).normalize() : V(1, 0, 0);
    const put = (p, nn) => { pos.push(p.x, p.y, p.z); nor.push(nn.x, nn.y, nn.z); uv.push(p.dot(u), steep ? p.y : p.z); };
    for (let i = 1; i < pts.length - 1; i++) { const a = pts[0], b = pts[i], d = pts[i + 1], tn = pts.length > 3 ? new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize() : n; if (tn.dot(n) < 0) tn.negate(); put(a, tn); put(b, tn); put(d, tn); }
  };
  /* a closed body between a base polygon and a top polygon with the same number of corners */
  const solid = (bot, top) => { const n = bot.length, c = bot.concat(top).reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(1 / (2 * n));
    for (let i = 0; i < n; i++) face([bot[i], bot[(i + 1) % n], top[(i + 1) % n], top[i]], c); face(top.slice(), c); };
  /* a flat sheet with thickness: pts in one plane, pushed out towards `out` by `lift`, th thick */
  const sheet = (pts, out, th = 0.3, lift = 0.05) => { let n = new THREE.Vector3().subVectors(pts[1], pts[0]).cross(new THREE.Vector3().subVectors(pts[2], pts[0])).normalize(); if (n.dot(out) < 0) n.negate();
    const a = pts.map(p => p.clone().addScaledVector(n, lift)), b = pts.map(p => p.clone().addScaledVector(n, lift + th)), c = a.concat(b).reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(1 / (2 * pts.length));
    face(b.slice(), c); face(a.slice(), c); for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; face([a[i], a[j], b[j], b[i]], c); } };
  const geo = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; };
  return { face, solid, sheet, geo };
}
/* a point on the quad a-b-c-d (a,b along the foot; d above a, c above b) */
const onQ = (a, b, c, d, s, t) => a.clone().lerp(b, s).lerp(d.clone().lerp(c, s), t);

import { swingDoors } from '../inkit.js?v=221roadclear1';
const doors = [];
/* it has an inside (js/in/quote.js): the tall room in the fold between the two bodies, behind the glass slit */
export const inside = { yMax: 10, tick(dt, who, onFoot) { for (const d of doors) d.tick(dt, who, onFoot); } };
/* for the inside: floor, ceiling, the back wall's face, the front (the glass slit) */
export const RM = { Y: 0.1, C: 8.2, zb: -5.2, zf: 3.1,
  /* the room's left and right edges at depth z, at the floor (the two bodies' feet) */
  xl(z) { return -3.9 + 0.055 * (3.6 - z); }, xr(z) { return 1.7 + 0.297 * (3.6 - z); } };
export const plot = { w: 44, d: 30 };
export default async function ({ env, manager, M }, G) {
  const ruled = new THREE.MeshStandardMaterial({ map: env.canvasTex(ruledCanvas(false), true, 1 / 4.4), bumpMap: env.canvasTex(ruledCanvas(true), false, 1 / 4.4), bumpScale: 1.6, roughness: 0.82, metalness: 0, color: 0xf4f3f0 });
  const pv = (seed, base) => new THREE.MeshStandardMaterial({ map: env.canvasTex(paveCanvas(seed, base), true, 1 / 4.2), roughness: 0.85, metalness: 0 });
  M = Object.assign({}, M, { slit: roomGlass(env, { bay: 1.3, fl: 3.4, seed: 9, warm: 0.85, glow: 0.42, color: 0x2e363c }), ruled, pale: pv(3, 186), paleD: pv(8, 160), steel: new THREE.MeshStandardMaterial({ color: 0xc9cccf, metalness: 1, roughness: 0.34 }) });
  M.gDoor = new THREE.MeshStandardMaterial({ color: 0x9fb0b8, metalness: 1, roughness: 0.05, transparent: true, opacity: 0.28, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide });
  M.inF = M.granite.clone(); M.inF.color.set(0xa39f98); M.inF.envMapIntensity = 0.5;   /* honed grey stone, not a blank sheet */
  M.inC = new THREE.MeshStandardMaterial({ color: 0xdcdad4, roughness: 0.9 });
  const K = kit(M), KS = kit(M), W = Plates(), GL = Plates();
  doors.length = 0;

  /* ---------- plaza ---------- */
  K.box('pale', 44, 0.06, 30, 0, 0.03, 0);
  K.box('paleD', 44, 0.014, 0.5, 0, 0.066, 11.2); K.box('paleD', 6.4, 0.014, 7.2, 0.1, 0.066, 7.6);       /* a band along the street, a runner to the door */
  const Y0 = 0.06;

  /* ---------- the sheets ---------- */
  /* right body: narrow at the foot, leaning out to the right and forward as it rises; the near crease points at the street */
  const A = [V(1.7, Y0, 3.6), V(4.4, Y0, 6.8), V(8.8, Y0, 3.2), V(4.4, Y0, -5.5)], AT = [V(-0.5, 22.4, 4.4), V(5.6, 24.2, 11), V(19.6, 27.4, 7), V(9.6, 23.6, -8)];
  W.solid(A, AT);
  /* left body: its top runs down from the fold to the left */
  const B = [V(-3.9, Y0, 3.6), V(-10.2, Y0, 6.2), V(-11.4, Y0, -2.2), V(-3.4, Y0, -5.5)], BT = [V(-3.9, 23.2, 4.6), V(-15.2, 17.4, 9.2), V(-16.6, 16.8, -3.4), V(-2.6, 22, -7)];
  W.solid(B, BT);
  /* far-left and far-right leaves: lower, leaning well out */
  W.solid([V(-11, Y0, 1.6), V(-12.8, Y0, 2.8), V(-13.2, Y0, -4.2), V(-11.2, Y0, -5)], [V(-14.6, 13.6, 2.4), V(-20.6, 14.4, 4.4), V(-20.2, 13.8, -5.4), V(-14.8, 13.2, -6.2)]);
  W.solid([V(9.4, Y0, 0.8), V(11.6, Y0, 1.8), V(12.2, Y0, -4.6), V(10, Y0, -5.2)], [V(14, 14.2, 1.6), V(20, 14.8, 3.2), V(19.6, 14.2, -5.8), V(13.6, 13.6, -6.6)]);
  /* a big triangular sheet laid over the left body: foot the full width, apex up at the fold */
  const out = V(-0.3, 0.1, 1);
  { const q = (s, t) => onQ(B[1], B[0], BT[0], BT[1], s, t); W.sheet([q(-0.06, 0), q(0.93, 0), q(0.985, 0.95)], out, 1.0, 0.3);
    W.sheet([q(-0.02, 0.0), q(0.3, 0.0), q(0.03, 0.62)], out, 0.3, 0.5); }
  /* a folded sheet over the right flank, its crease running from the high corner down to the foot */
  { const q = (s, t) => onQ(A[1], A[2], AT[2], AT[1], s, t); W.sheet([q(0.0, 0), q(1.04, 0), q(1.0, 0.72), q(0.0, 0.985)], V(1, 0.1, 1), 0.32, 0.08);
    W.sheet([q(0.55, 0), q(1.1, 0), q(1.06, 0.5)], V(1, 0.1, 1), 0.3, 0.46); }
  { const q = (s, t) => onQ(A[0], A[1], AT[1], AT[0], s, t); W.sheet([q(0.0, 0), q(0.5, 0), q(0.72, 0.6)], V(-0.6, 0.1, 1), 0.26, 0.06); }
  /* the stack of sheet edges at the fold: five leaves fanned like pages */
  for (let i = 0; i < 5; i++) { const xb = -3.7 + i * 0.36, xt = -3.7 + i * 0.5, top = 24.9 - i * 0.6, t = 0.2;
    W.solid([V(xb, Y0, 5.25 - i * 0.12), V(xb + t, Y0, 5.25 - i * 0.12), V(xb + t, Y0, 3.2), V(xb, Y0, 3.2)], [V(xt, top, 6.7 - i * 0.2), V(xt + t, top - 0.25, 6.7 - i * 0.2), V(xt + t, top - 1.6, 3.8), V(xt, top - 1.4, 3.8)]); }
  K.add('ruled', W.geo());

  /* ---------- the glass slit ---------- */
  const g0 = V(-2.0, Y0, 3.2), g1 = V(1.9, Y0, 3.2), g2 = V(-0.1, 21.8, 4.1), g3 = V(-1.6, 21.8, 4.1), gq = (s, t) => onQ(g0, g1, g2, g3, s, t);
  GL.sheet([gq(0, 0.145), gq(1, 0.145), g2, g3], V(0, 0, 1), 0.06, 0); K.add('slit', GL.geo());      /* the slit starts over the doorway */
  K.bar('steel', gq(0.03, 0), gq(0.03, 1), 0.3, 0.22); K.bar('steel', gq(0.97, 0), gq(0.97, 1), 0.3, 0.22);            /* brushed steel jambs */
  K.bar('steel', gq(0.5, 0.145), gq(0.5, 1), 0.07, 0.12);
  for (let t = 0.145; t < 0.99; t += 0.105) K.bar('steel', gq(0.04, t).add(V(0, 0, 0.07)), gq(0.96, t).add(V(0, 0, 0.07)), 0.12, 0.07);
  /* the doorway: a steel portal standing proud of the glass, two glass leaves, a thin canopy */
  { const z = 4.25, w = 2.9, h = 3.05;
    for (const s of [-1, 1]) K.box('steel', 0.2, h, 1.1, s * (w / 2 - 0.1), Y0 + h / 2, z - 0.5);
    K.box('steel', w + 0.5, 0.2, 1.5, 0, Y0 + h + 0.1, z - 0.42); K.box('lit', w - 0.5, 0.02, 0.8, 0, Y0 + h - 0.01, z - 0.5);
    K.box('glassDark', w - 0.4, 0.5, 0.05, 0, Y0 + h - 0.25, z - 0.25); K.box('steel', w - 0.4, 0.07, 0.09, 0, Y0 + h - 0.5, z - 0.23);
    doors.push(swingDoors(G, { x: 0, y: Y0 + 0.04, z: z - 0.25, w: w - 0.44, h: h - 0.56, ry: 0, frame: M.steel, glass: M.gDoor, pull: M.steel }));
    K.box('paleD', w + 0.4, 0.05, 1.6, 0, Y0 + 0.025, z + 0.2); }

  /* ---------- the room in the fold: a back wall of the same stone, a polished floor, a pale ceiling with a slot of light ---------- */
  K.box('ruled', 9.6, RM.C + 0.4, 0.3, 0.5, (RM.C + 0.4) / 2, RM.zb - 0.15);
  KS.box('inF', 9.6, 0.04, RM.zf - RM.zb + 0.4, 0.5, RM.Y - 0.02, (RM.zf + RM.zb) / 2 + 0.2);
  KS.box('inC', 11, 0.1, RM.zf - RM.zb + 1.4, 0.5, RM.C + 0.05, (RM.zf + RM.zb) / 2 + 0.6); KS.box('lit', 0.12, 0.02, RM.zf - RM.zb - 1.5, 0.3, RM.C - 0.012, (RM.zf + RM.zb) / 2);

  /* ---------- the sign: a block of brushed steel on a stone pad ---------- */
  { const x = 4.2, z = 11.9; K.box('pale', 2.9, 0.16, 1.5, x, Y0 + 0.08, z); K.rbox('steel', 1.9, 1.25, 0.62, x, Y0 + 0.16 + 0.625, z, 0.025);
    for (const s of [1, -1]) { const p = plaque(env, 'Quote', 1.7, 1.0, { bg: '#c3c6c9', fg: '#2b2d31', edge: 0xb0b3b6, metal: 0.85, rough: 0.36, glow: 0.12, size: 0.48, depth: 0.02 }); p.position.set(x, Y0 + 0.16 + 0.625, z + s * 0.335); if (s < 0) p.rotation.y = Math.PI; G.add(p); } }

  /* ---------- planting and street furniture ---------- */
  const bed = (a, b, c, d, seed, th) => { K.box('paleD', b - a, 0.18, d - c, (a + b) / 2, Y0 + 0.09, (c + d) / 2); K.box('soil', b - a - 0.3, 0.03, d - c - 0.3, (a + b) / 2, Y0 + 0.19, (c + d) / 2); shrubs(K, a + 0.2, c + 0.2, b - 0.2, d - 0.2, Y0 + 0.19, seed, 0.6); for (const [x, z, h, s] of th || []) tree(K, x, Y0 + 0.19, z, h, s); };
  bed(13.4, 20.6, 8.6, 11.6, 2, [[15, 10, 6.5, 4], [19, 9.8, 7, 9]]);
  bed(-13.6, -9.4, 9.4, 11.4, 6, [[-11.6, 10.4, 6, 7]]);
  bed(-21, -17, 6.5, 10.5, 11, [[-19, 8.5, 6.5, 12]]);
  bed(17.6, 21, -2, 5.6, 13, [[19.4, 3.6, 7.5, 15], [19.4, 0, 6.5, 21]]);
  bikeRack(K, -6.6, Y0, 11.6, 4); bollard(K, -2.6, Y0, 12.4, 1); bollard(K, 11.4, Y0, 12.6, 1);
  lamp(K, -16, Y0, 12.6, 6, 0);
  K.done(G);
  for (const m of KS.done(G)) { m.castShadow = false; m.receiveShadow = false; }
  return { x: 0.5, y: 10, z: 4 };
}
