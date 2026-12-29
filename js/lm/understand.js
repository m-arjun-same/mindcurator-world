/* Mind Curator World — Understand: a cedar pavilion under one long sweeping roof. A raised deck to sit and talk on,
   a glazed room beneath it, a second roof curving up over the reading room, wide timber steps down to the cobbles. */
import { THREE, TAU, V, boxM, metreUV, kit, plaque, planter, shrubs, bikeRack, bench, lamp, tree, rnd } from '../kit.js?v=221roadclear1';
import { swingDoors } from '../inkit.js?v=221roadclear1';

const doors = [];
/* it has an inside (js/in/understand.js); the doors swing for whoever walks up */
export const inside = { yMax: 15, tick(dt, who, onFoot) { for (const d of doors) d.tick(dt, who, onFoot); } };

export const plot = { w: 34, d: 26 };

/* ---- curved timber: surfaces swept along a profile in the x-y plane, spanning z0..z1 ---- */
function offset(pts, d) { /* move a profile along its upward normal by d */
  return pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty); return [p[0] - ty / l * d, p[1] + tx / l * d]; });
}
function arc(pts) { const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return s; }
/* one face following the profile. up = true faces along the upward normal. UV: u across (z), v along the sweep, so grain follows the curve */
function ribbon(pts, z0, z1, up, alongU) {
  const s = arc(pts), pos = [], nor = [], uv = [], idx = [];
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty), sg = up ? 1 : -1;
    for (const z of [z0, z1]) { pos.push(p[0], p[1], z); nor.push(-ty / l * sg, tx / l * sg, 0); if (alongU) uv.push(s[i], z); else uv.push(z, s[i]); } });
  for (let i = 0; i + 1 < pts.length; i++) { const a = i * 2; if (up) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g.toNonIndexed();
}
/* the edge strip between two profiles at one z (a fascia). face = +1 looks toward +z */
function strip(lo, hi, z, face) {
  const s = arc(lo), pos = [], nor = [], uv = [], idx = [];
  lo.forEach((p, i) => { const q = hi[i], h = Math.hypot(q[0] - p[0], q[1] - p[1]); pos.push(p[0], p[1], z, q[0], q[1], z); nor.push(0, 0, face, 0, 0, face); uv.push(0, s[i], h, s[i]); });
  for (let i = 0; i + 1 < lo.length; i++) { const a = i * 2; if (face > 0) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g.toNonIndexed();
}
/* a solid curved member: profile is its underside, th thick, from z0 to z1. Adds every face to kit K under key k (top under kTop). */
function curved(K, k, pts, th, z0, z1, kTop) {
  const hi = offset(pts, th); K.add(k, ribbon(pts, z0, z1, false)); K.add(kTop || k, ribbon(hi, z0, z1, true)); K.add(k, strip(pts, hi, z1, 1)); K.add(k, strip(pts, hi, z0, -1));
  for (const [i, sg] of [[0, -1], [pts.length - 1, 1]]) { /* end caps */
    const p = pts[i], q = hi[i], g = new THREE.BufferGeometry(), a = [p[0], p[1], z0], b = [p[0], p[1], z1], c = [q[0], q[1], z1], d = [q[0], q[1], z0];
    const v = sg > 0 ? [a, c, b, a, d, c] : [a, b, c, a, c, d]; g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(v.map(e => [e[1], e[2]]).flat(), 2)); g.computeVertexNormals(); K.add(k, g); }
}
/* a flat wall panel in the x-y plane (boards upright), cut to any outline, t thick, front face at z */
function panel(K, k, outline, z, t) {
  const sh = new THREE.Shape(); outline.forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]))); sh.closePath();
  const g = metreUV(new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 1 })); g.translate(0, 0, z - t); K.add(k, g);
}
/* what you glimpse through a window: a warm room, lamps, shelves. Used as the glow of the glass. */
function roomTexture(env) {
  const W = 512, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = rnd(41);
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2a1a0e'); bg.addColorStop(0.55, '#5a3414'); bg.addColorStop(1, '#1c120a'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) { const x = R() * W, y = 200 + R() * 260, w = 60 + R() * 120, h = 50 + R() * 120, r = g.createRadialGradient(x, y, 4, x, y, Math.max(w, h)); r.addColorStop(0, 'rgba(' + Math.round(120 + R() * 60) + ',' + Math.round(70 + R() * 30) + ',30,0.5)'); r.addColorStop(1, 'rgba(60,30,10,0)'); g.fillStyle = r; g.fillRect(x - w, y - h, w * 2, h * 2); }
  for (let i = 0; i < 5; i++) { const x = (i + 0.5) * W / 5 + (R() - 0.5) * 30, y = 70 + R() * 60, r = g.createRadialGradient(x, y, 1, x, y, 70); r.addColorStop(0, 'rgba(255,220,160,1)'); r.addColorStop(0.1, 'rgba(255,175,95,0.7)'); r.addColorStop(1, 'rgba(255,140,60,0)'); g.fillStyle = r; g.fillRect(x - 70, y - 70, 140, 140); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 9, 1 / 4.2); t.anisotropy = env.aniso; return t;
}

export default async function ({ env, M }, G) {
  const room = roomTexture(env);
  M = Object.assign({}, M, {
    /* (the cedar was a saturated orange all over: it is silvered a little, as cedar is after a season outdoors) */
    cedar: (() => { const m = env.pbr('japanese_cedar_planks', 1.7, { metalness: 0 }); m.color.set(0xd9d2c8); return env.grade(m, 0.5); })(),
    clad: (() => { const m = env.pbr('japanese_cedar_planks', 1.0, { metalness: 0 }); m.color.set(0xd2cbc0); return env.grade(m, 0.5); })(),                                   /* narrow upright cedar boards */
    glu: (() => { const m = env.pbr('japanese_cedar_planks', 2.6, { metalness: 0 }); m.color.set(0xdcd5ca); return env.grade(m, 0.55); })(), /* big glulam members: wide, calm grain */
    step: (() => { const m = env.pbr('oak_wood_planks', 1.8, { metalness: 0 }); for (const k of ['map', 'normalMap', 'aoMap']) if (m[k]) m[k].rotation = Math.PI / 2; m.color.set(0xa89684); return env.grade(m, 0.45); })(),   /* (the steps were the one ungraded timber: a bright orange-red flight under a brown house; now weathered boards like the cladding) */
    winUp: new THREE.MeshStandardMaterial({ color: 0x15171a, metalness: 1, roughness: 0.05, envMapIntensity: 1.25, emissive: 0xffffff, emissiveMap: room, emissiveIntensity: 0.6 }),
    win: new THREE.MeshStandardMaterial({ color: 0xd6c9b4, metalness: 0.9, roughness: 0.04, transparent: true, opacity: 0.2, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide }),   /* clear glass: the room behind it is real */
    winLow: new THREE.MeshStandardMaterial({ color: 0x101214, metalness: 1, roughness: 0.05, envMapIntensity: 1.3, emissive: 0xffffff, emissiveMap: room, emissiveIntensity: 0.4 })
  });
  const K = kit(M), Y = 0.06, FL = Y + 3.0;
  const ZB = -9.0, ZW = -1.5, ZP = 0.5, ZD = 2.0;                 /* back wall, main front wall, front of the projecting room, front edge of the deck */
  const XL = -12, XC = -6.1, XG = -2.6, XP = 3.1, XR = 12.6;       /* deck end, corner posts, end of glazing, projecting room, right end */
  K.box('cobble', plot.w, Y, plot.d, 0, Y / 2, 0);

  /* ---- the long roof: underside height along x ---- */
  const ry = (x) => FL + 2.35 + 7.2 * Math.pow(Math.max(0, (12.6 - x) / 24.6), 1.8);
  const RX0 = -12.4, RX1 = 13.2, RZ0 = -9.9, RZ1 = 3.3, NS = 72, prof = []; for (let i = 0; i <= NS; i++) { const x = RX0 + (RX1 - RX0) * i / NS; prof.push([x, ry(x)]); }
  /* rafters under the boards, then the boards, then two thick glulam layers stepping out, a shadow gap, and the metal roof */
  for (let z = RZ0 + 0.75; z < RZ1 - 0.3; z += 1.17) curved(K, 'glu', offset(prof, -0.36), 0.36, z - 0.075, z + 0.075);
  curved(K, 'cedar', prof, 0.06, RZ0 + 0.25, RZ1 - 0.25);
  curved(K, 'glu', offset(prof, 0.06), 0.24, RZ0 + 0.12, RZ1 - 0.12);
  curved(K, 'black', offset(prof, 0.30), 0.05, RZ0 + 0.2, RZ1 - 0.2);
  curved(K, 'glu', offset(prof, 0.35), 0.26, RZ0, RZ1);
  curved(K, 'seam', offset(prof, 0.61), 0.05, RZ0 - 0.06, RZ1 + 0.06);
  /* purlin ends showing under the front edge, as the layers of a real timber roof do */
  for (let x = RX0 + 0.6; x < RX1; x += 0.9) { const a = ry(x), b = ry(x + 0.16); K.bar('glu', V(x + 0.08, (a + b) / 2 - 0.12, RZ1 - 1.1), V(x + 0.08, (a + b) / 2 - 0.12, RZ1 - 0.3), 0.14, 0.2); }
  /* the raking props under the tip */
  for (const z of [ZD - 0.5, -6.6]) { K.bar('glu', V(-8.5, FL, z), V(-9.5, ry(-9.5) - 0.36, z), 0.3, 0.26); K.box('dark', 0.5, 0.06, 0.5, -8.5, FL + 0.03, z); }
  /* posts at the corner of the glazing */
  for (const z of [ZD - 0.5, ZW]) K.box('glu', 0.26, ry(XC) - 0.36 - FL, 0.26, XC, FL + (ry(XC) - 0.36 - FL) / 2, z, 'y');

  /* ---- walls on the deck level ---- */
  const top = (x) => ry(x) + 0.02, cut = (xa, xb, base, z, t, k = 'clad') => { const o = [[xa, base], [xb, base]]; for (let x = xb; x > xa + 0.001; x -= 0.5) o.push([x, top(x)]); o.push([xa, top(xa)]); panel(K, k, o, z, t); };
  /* main front wall: cedar either side of the door */
  cut(XG, -1.15, FL, ZW, 0.3); cut(0.75, XP, FL, ZW, 0.3); cut(-1.15, 0.75, FL + 2.5, ZW, 0.3);
  for (const x of [-1.15, 0.75]) K.box('glu', 0.09, 2.5, 0.3, x, FL + 1.25, ZW - 0.15, 'y'); K.box('glu', 1.99, 0.1, 0.3, -0.2, FL + 2.45, ZW - 0.15, 'x');
  { const d = swingDoors(G, { x: -0.2, y: FL, z: ZW - 0.15, w: 1.8, h: 2.38, frame: M.glu, glass: M.win, pull: M.brass }); doors.push(d); }
  /* the tall glazing at the deck corner, front and side, in timber frames */
  { const ya = FL, glazing = (pa, pb, n) => { const d = pb.clone().sub(pa), len = d.length(), ux = d.x / len, uz = d.z / len;
      for (let i = 0; i < n; i++) { const fa = i / n, fb = (i + 1) / n, xa = pa.x + d.x * fa, xb = pa.x + d.x * fb, xm = (xa + xb) / 2, zm = pa.z + d.z * (fa + fb) / 2, h = top((pa.x + d.x * fb + pa.x + d.x * fa) / 2) - 0.1 - ya;
        const g = boxM(len / n, h, 0.05); g.rotateY(-Math.atan2(uz, ux)); g.translate(xm, ya + h / 2, zm); K.add('win', g); }
      for (let i = 0; i <= n; i++) { const p = pa.clone().lerp(pb, i / n), h = top(p.x) - ya; K.box('glu', 0.12, h, 0.16, p.x, ya + h / 2, p.z, 'y'); }
      for (const y of [ya + 0.08, ya + 2.5]) K.bar('glu', pa.clone().setY(y), pb.clone().setY(y), 0.17, 0.12); };
    glazing(V(XC, 0, ZW), V(XG, 0, ZW), 3); glazing(V(XC, 0, ZB), V(XC, 0, ZW), 5); }
  /* the projecting room at the low end: front, both ends, a small window */
  cut(XP, XR, FL - 0.3, ZP, 0.3);
  { const h = top(XP) - FL; K.box('clad', 0.3, h, ZP - ZW, XP + 0.15, FL + h / 2, (ZP + ZW) / 2 - 0.15, 'y'); const hr = top(XR) - FL + 0.3; K.box('clad', 0.3, hr, ZP - ZB, XR - 0.15, FL - 0.3 + hr / 2, (ZP + ZB) / 2, 'y'); }
  K.box('win', 1.5, 1.05, 0.06, 7.6, FL + 1.45, ZP + 0.02); for (const [w, h, x, y] of [[1.74, 0.12, 7.6, FL + 2.03], [1.74, 0.12, 7.6, FL + 0.87], [0.12, 1.28, 6.79, FL + 1.45], [0.12, 1.28, 8.41, FL + 1.45]]) K.box('glu', w, h, 0.1, x, y, ZP + 0.04, h > w ? 'y' : 'x');
  cut(XC, XR, FL - 0.3, ZB + 0.3, 0.3);   /* back wall */

  /* ---- the second roof, curving up over the reading room, glazed to the street ---- */
  { const ga = 2.2, gb = 9.9, z0 = -6.2, z1 = ZP, HT = FL + 9.8, gy = (x) => { const t = Math.min(1, Math.max(0, (x - ga) / (gb - ga))); return ry(ga) + 0.5 + (HT - ry(ga) - 0.5) * (1 - Math.pow(1 - t, 2.1)); };
    const gp = []; for (let i = 0; i <= 40; i++) { const x = ga - 0.5 + (gb + 0.7 - ga + 0.5) * i / 40; gp.push([x, gy(x)]); }
    for (let z = z0 - 0.2; z < z1 + 0.7; z += 1.1) curved(K, 'glu', offset(gp, -0.3), 0.3, z - 0.07, z + 0.07);
    curved(K, 'cedar', gp, 0.06, z0 - 0.5, z1 + 0.75); curved(K, 'glu', offset(gp, 0.06), 0.24, z0 - 0.62, z1 + 0.87); curved(K, 'black', offset(gp, 0.3), 0.05, z0 - 0.55, z1 + 0.8);
    curved(K, 'glu', offset(gp, 0.35), 0.24, z0 - 0.75, z1 + 1.0); curved(K, 'seam', offset(gp, 0.59), 0.05, z0 - 0.8, z1 + 1.05);
    const base = (x) => ry(x) + 0.6, ol = (xa, xb) => { const o = []; for (let x = xa; x < xb + 0.001; x += 0.3) o.push([x, base(x)]); o.push([xb, base(xb)]); for (let x = xb; x > xa - 0.001; x -= 0.3) o.push([x, gy(x) + 0.02]); return o; };
    /* street face: boards at the low corner, glass in a timber frame, a boarded pier at the tall end */
    panel(K, 'clad', ol(ga + 0.3, 4.8), z1, 0.26); panel(K, 'clad', ol(9.1, gb), z1, 0.26); panel(K, 'winUp', ol(4.8, 9.1), z1 - 0.1, 0.05);
    for (const x of [4.8, 6.8, 9.1]) K.box('glu', 0.2, gy(x) - base(x), 0.24, x, (gy(x) + base(x)) / 2, z1 - 0.06, 'y');
    K.bar('glu', V(6.8, FL + 5.3, z1 - 0.06), V(9.1, FL + 5.3, z1 - 0.06), 0.24, 0.16); K.bar('glu', V(4.8, base(4.8) + 0.08, z1 - 0.06), V(9.1, base(9.1) + 0.08, z1 - 0.06), 0.24, 0.16);
    K.bar('glu', V(7.95, base(7.95), z1 - 0.06), V(7.95, FL + 5.3, z1 - 0.06), 0.2, 0.1);
    /* the tall end and the back */
    { const lo = base(gb), h = gy(gb) - lo; K.box('clad', 0.26, h, z1 - z0, gb - 0.13, lo + h / 2, (z0 + z1) / 2, 'y'); K.box('winUp', 0.05, h * 0.5, 2.6, gb + 0.01, lo + h * 0.6, -2.6); for (const z of [-3.95, -2.6, -1.25]) K.box('glu', 0.1, h * 0.5 + 0.2, 0.12, gb + 0.04, lo + h * 0.6, z, 'y'); for (const y of [lo + h * 0.35, lo + h * 0.85]) K.box('glu', 0.1, 0.12, 2.82, gb + 0.04, y, -2.6, 'z'); }
    panel(K, 'clad', ol(ga + 0.3, gb), z0 + 0.26, 0.26); }

  /* ---- the deck: boards on a deep timber edge, steel legs, a glass balustrade, tables ---- */
  const DZ0 = -7.2;
  K.box('deck', XG - XL, 0.1, ZD - DZ0, (XL + XG) / 2, FL - 0.05, (ZD + DZ0) / 2, 'x'); K.box('deck', XR - XG, 0.1, ZD - ZW + 0.2, (XR + XG) / 2, FL - 0.05, (ZD + ZW - 0.2) / 2, 'x');
  K.box('glu', XG - XL + 0.1, 0.5, 0.16, (XL + XG) / 2, FL - 0.3, ZD + 0.03, 'x'); K.box('glu', 0.16, 0.5, ZD - DZ0 + 0.1, XL - 0.03, FL - 0.3, (ZD + DZ0) / 2, 'z'); K.box('glu', XC - XL, 0.5, 0.16, (XL + XC) / 2, FL - 0.3, DZ0 - 0.03, 'x');
  for (let x = XL + 1; x < XG; x += 1.2) K.box('black', 0.1, 0.3, ZD - DZ0 - 0.3, x, FL - 0.25, (ZD + DZ0) / 2);
  for (const [x, z] of [[XL + 0.5, ZD - 0.4], [XL + 0.5, -2.6], [XL + 0.5, DZ0 + 0.4], [-8.6, ZD - 0.4], [-8.6, DZ0 + 0.4], [-4.6, ZD - 0.4]]) { K.box('black', 0.16, FL - 0.55 - Y, 0.16, x, Y + (FL - 0.55 - Y) / 2, z); K.box('black', 0.36, 0.03, 0.36, x, Y + 0.015, z); }
  K.rail(V(XL + 0.05, FL, ZD - 0.05), V(XG - 0.4, FL, ZD - 0.05), 1.05, 'black'); K.rail(V(XL + 0.05, FL, DZ0 + 0.05), V(XL + 0.05, FL, ZD - 0.05), 1.05, 'black'); K.rail(V(XL + 0.05, FL, DZ0 + 0.05), V(XC, FL, DZ0 + 0.05), 1.05, 'black');
  { const R = rnd(5); for (const [tx, tz] of [[-10.3, 0.5], [-7.9, -0.3], [-10.2, -3.4], [-4.3, 0.6], [-9.6, -6.0]]) {
      K.cyl('oak', 0.5, 0.5, 0.045, tx, FL + 0.74, tz, 36); K.cyl('black', 0.035, 0.035, 0.72, tx, FL + 0.36, tz, 10); K.cyl('black', 0.24, 0.26, 0.025, tx, FL + 0.012, tz, 24);
      for (let c = 0; c < 3; c++) { const an = R() * TAU, sx = tx + Math.cos(an) * 0.85, sz = tz + Math.sin(an) * 0.85, bx = sx + Math.cos(an) * 0.2, bz = sz + Math.sin(an) * 0.2;
        K.cyl('oak', 0.2, 0.2, 0.04, sx, FL + 0.46, sz, 20); for (let l = 0; l < 3; l++) { const la = an + l * TAU / 3; K.bar('black', V(sx, FL + 0.44, sz), V(sx + Math.cos(la) * 0.2, FL, sz + Math.sin(la) * 0.2), 0.022); }
        K.bar('black', V(bx, FL + 0.46, bz), V(bx + Math.cos(an) * 0.04, FL + 0.84, bz + Math.sin(an) * 0.04), 0.022); const bk = boxM(0.34, 0.14, 0.02); bk.rotateY(-an + Math.PI / 2); bk.translate(bx + Math.cos(an) * 0.04, FL + 0.8, bz + Math.sin(an) * 0.04); K.add('oak', bk); } } }

  /* ---- under the deck: the open glazed room, and the dark stone base under the house ---- */
  { const xa = -8.4, xb = -4.75, za = -6.4, zb = 1.3, h = FL - 0.55 - Y, y = Y + h / 2;
    K.box('winLow', xb - xa, h, 0.05, (xa + xb) / 2, y, zb); K.box('winLow', 0.05, h, zb - za, xa, y, (za + zb) / 2); K.box('winLow', xb - xa, h, 0.05, (xa + xb) / 2, y, za);
    for (let x = xa; x <= xb + 0.01; x += (xb - xa) / 3) K.box('black', 0.07, h, 0.09, x, y, zb + 0.01); for (let z = za; z <= zb + 0.01; z += (zb - za) / 6) K.box('black', 0.09, h, 0.07, xa - 0.01, y, z);
    K.box('black', xb - xa + 0.1, 0.1, 0.1, (xa + xb) / 2, Y + h - 0.05, zb + 0.01); K.box('black', 0.1, 0.1, zb - za + 0.1, xa - 0.01, Y + h - 0.05, (za + zb) / 2); K.box('black', xb - xa + 0.1, 0.12, 0.1, (xa + xb) / 2, Y + 0.06, zb + 0.01); }
  K.box('basalt', XR - XC + 0.2 + 1.3, FL - 0.4 - Y, ZW - ZB - 0.3, (XR + XC) / 2 + 0.65, Y + (FL - 0.4 - Y) / 2, (ZW + ZB) / 2); K.box('basalt', XR - XP, FL - 0.35 - Y, ZP - ZW + 0.3, (XR + XP) / 2, Y + (FL - 0.35 - Y) / 2, (ZP + ZW) / 2 - 0.25);
  K.box('basalt', XP + 4.75, FL - 0.4 - Y, 2.6, (XP - 4.75) / 2, Y + (FL - 0.4 - Y) / 2, ZW + 1.2);

  /* ---- the steps: an upper flight from the deck to a broad landing, then a wide lower flight to the cobbles ---- */
  const SXA = -2.4, NU = 10, NL = 8, RISE = (FL - Y) / (NU + NL), TU = 0.32, TL = 0.44, LAND = 1.9; let z = ZD;
  { const xb = 5.2; for (let i = 1; i <= NU; i++) { const t = FL - i * RISE; K.box('step', xb - SXA, RISE + 0.02, TU + 0.04, (SXA + xb) / 2, t + RISE / 2 - 0.01, z + TU / 2, 'x'); K.box('black', xb - SXA - 0.1, t - Y - 0.02, TU, (SXA + xb) / 2, Y + (t - Y - 0.02) / 2, z + TU / 2 - 0.03); z += TU; }
    const ly = FL - NU * RISE, lxb = 9.6; K.box('step', lxb - SXA, 0.12, LAND + 0.04, (SXA + lxb) / 2, ly - 0.06, z + LAND / 2 - 0.02 + 0.0, 'x'); K.box('step', lxb - xb, 0.12, NU * TU, (lxb + xb) / 2, ly - 0.06, z - NU * TU / 2, 'x'); K.box('black', lxb - SXA - 0.1, ly - 0.12 - Y, LAND + NU * TU - 0.2, (SXA + lxb) / 2, Y + (ly - 0.12 - Y) / 2, z + (LAND - NU * TU) / 2);
    z += LAND - TL; const lx0 = -2.3, lx1 = 11.6; for (let i = 0; i < NL; i++) { const t = ly - i * RISE, zz = z + i * TL; K.box('step', lx1 - lx0, RISE + 0.02, TL + 0.04 + (i === 0 ? 0 : 0), (lx0 + lx1) / 2, t - RISE / 2 - 0.01 + 0.0, zz + TL / 2, 'x'); if (t - RISE - Y > 0.03) K.box('black', lx1 - lx0 - 0.1, t - RISE - Y, TL, (lx0 + lx1) / 2, Y + (t - RISE - Y) / 2, zz + TL / 2 - 0.03); }
    K.rail(V(SXA + 0.05, FL, ZD), V(SXA + 0.05, ly, ZD + NU * TU), 0.95, 'black'); K.rail(V(SXA + 0.05, ly, ZD + NU * TU), V(SXA + 0.05, ly, ZD + NU * TU + 1.2), 0.95, 'black'); }
  /* the name, on a boarded box where the steps begin */
  { const bx = -3.75, bw = 2.5, bh = 1.75, bz = ZD + 1.5; K.box('clad', bw, bh, 1.5, bx, Y + bh / 2, bz, 'y'); K.box('glu', bw + 0.08, 0.07, 1.58, bx, Y + bh + 0.035, bz, 'x');
    const s = plaque(env, 'Understand', 2.0, 0.66, { bg: '#e2bf8c', fg: '#2a1d12', edge: 0x2a1d12, size: 0.5, glow: 0.12, rough: 0.7, metal: 0 }); s.position.set(bx, Y + 1.12, bz + 0.76 + 0.06); G.add(s); }

  /* ---- the ground around it ---- */
  planter(K, -13.6, Y, 10.9, 4.2, 1.6, 0.5, 3, 'planter'); planter(K, 13.6, Y, 3.4, 5.6, 2.6, 0.75, 8, 'planter'); planter(K, 14.6, Y, 9.6, 3.2, 1.6, 0.5, 12, 'planter');
  bikeRack(K, -11.4, Y, 5.0, 5, 0); bench(K, 10.2, Y, 11.2, 2.2, 0, 'oak'); lamp(K, -15.6, Y, 6.4, 5.2, 0); tree(K, -14.8, Y, -9.5, 7.5, 4); tree(K, 15.2, Y, -8.5, 6.5, 9);
  K.box('granite', plot.w, 0.02, 0.5, 0, Y + 0.011, plot.d / 2 - 0.25);
  bench(K, -11.35, FL, -4.9, 2.2, Math.PI / 2, 'oak');
  K.done(G);
  return { x: 0, y: FL + 2.2, z: 0, seats: [[10.2 - 0.5, Y, 11.2, 0], [10.2 + 0.5, Y, 11.2, 0], [-11.35, FL, -4.9 - 0.5, Math.PI / 2], [-11.35, FL, -4.9 + 0.5, Math.PI / 2]] };
}
