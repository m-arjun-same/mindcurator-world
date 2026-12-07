/* Mind Curator World — Approval: a monumental square gate the road passes through.
   Basalt masonry feet, riveted weathering-steel plates above, a glazed office inside the top beam, a green line round every opening. */
import { THREE, TAU, V, boxM, kit, plaque, leafBlob, shrubs, bollard, bikeRack, rnd } from '../kit.js';

export const overRoad = true;
export const plot = { w: 40, d: 16 };

const XI = 7.85, XO = 12.4, ZD = 4, H = 21.5, YO = 12.8, YB = 6.8;      /* leg inner / outer x, half depth, height, opening top, basalt top */
const GX = 10.3, GY0 = 15.1, GY1 = 19.5;                                  /* the glazed room in the beam */

export default async function ({ env, manager, M }, G) {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const tint = (r, g, b) => { const m = env.pbr('rusty_metal_04', 6.5, { metalness: 0.35 }); m.color.setRGB(r, g, b); return m; };
  const big = (c) => { const m = env.pbr('rock_wall_08', 4.6, { metalness: 0 }); m.color.set(c); return m; };
  M = Object.assign({}, M, {
    cA: tint(1.25, 0.78, 0.5), cB: tint(0.95, 0.58, 0.38), cC: tint(0.58, 0.38, 0.28), cJ: tint(0.2, 0.14, 0.12),
    rivet: std({ color: 0x2c1e19, metalness: 0.7, roughness: 0.5 }),
    green: std({ color: 0x031a0a, emissive: 0x00b836, emissiveIntensity: 1.6, roughness: 0.4 }),
    basalt: big(0x8a8a90), basaltD: big(0x66666c),
    screenG: std({ color: 0x0a1410, emissive: 0x9fffd0, emissiveIntensity: 0.9 }),
    ceil: std({ color: 0x3e3a36, roughness: 0.9, emissive: 0xffb070, emissiveIntensity: 0.06 }), desk: std({ color: 0xf2f0ea, roughness: 0.5 })
  });
  const K = kit(M), R = rnd(4127);
  const pick = () => { const r = R(); return r < 0.5 ? 'cA' : r < 0.82 ? 'cB' : 'cC'; };

  /* a box lying on a face: f = 'z' | 'x' | 'y', s = which way the face looks, c = the face plane, (u, v) = centre in the plane */
  const onFace = (k, f, s, c, u, v, w, h, t, lift = 0) => {
    const n = c + s * (lift + t / 2);
    if (f === 'z') K.box(k, w, h, t, u, v, n); else if (f === 'x') K.box(k, t, h, w, n, v, u); else K.box(k, w, t, h, u, n, v);
  };
  const rivet = (f, s, c, u, v, lift) => {
    const g = new THREE.CylinderGeometry(0.05, 0.068, 0.05, 6);
    if (f === 'z') { g.rotateX(Math.PI / 2); g.translate(u, v, c + s * (lift + 0.015)); } else if (f === 'x') { g.rotateZ(Math.PI / 2); g.translate(c + s * (lift + 0.015), v, u); } else g.translate(u, c + s * (lift + 0.015), v);
    K.add('rivet', g);
  };
  /* one plate with its bolts */
  const plate = (f, s, c, u0, u1, v0, v1, t, k, lift = 0) => {
    const w = u1 - u0 - 0.05, h = v1 - v0 - 0.05, u = (u0 + u1) / 2, v = (v0 + v1) / 2;
    if (w < 0.15 || h < 0.15) return;
    onFace(k || pick(), f, s, c, u, v, w, h, t, lift);
    const iu = Math.min(0.14, w / 3), iv = Math.min(0.14, h / 3), us = [u0 + 0.025 + iu, u1 - 0.025 - iu], vs = [v0 + 0.025 + iv, v1 - 0.025 - iv];
    for (const a of us) for (const b of vs) rivet(f, s, c, a, b, lift + t);
    if (w > 1.7) for (const b of vs) rivet(f, s, c, u, b, lift + t);
    if (h > 1.7) for (const a of us) rivet(f, s, c, a, v, lift + t);
  };
  /* tile a rectangle of a face with plates of uneven width and thickness */
  const plates = (f, s, c, u0, u1, v0, v1, cw, ch) => {
    const nr = Math.max(1, Math.round((v1 - v0) / ch)), rh = (v1 - v0) / nr;
    for (let r = 0; r < nr; r++) { let u = u0;
      while (u < u1 - 0.01) { let w = cw * (0.62 + R() * 0.76); if (u1 - (u + w) < cw * 0.45) w = u1 - u;
        plate(f, s, c, u, u + w, v0 + r * rh, v0 + (r + 1) * rh, 0.035 + R() * 0.06); u += w; } }
  };
  /* a thicker patch plate bolted over the others */
  const patch = (f, s, c, u, v, w, h) => plate(f, s, c, u - w / 2, u + w / 2, v - h / 2, v + h / 2, 0.05, R() < 0.6 ? 'cC' : 'cB', 0.1);

  /* rough masonry: blocks of uneven size standing proud of a face */
  const rough = (f, s, c, u0, u1, v0, v1) => { const n = Math.round((u1 - u0) * (v1 - v0) * 1.5);
    for (let i = 0; i < n; i++) { const w = 0.45 + R() * 0.8, h = 0.28 + R() * 0.42, u = u0 + w / 2 + R() * (u1 - u0 - w), v = v0 + h / 2 + R() * (v1 - v0 - h);
      onFace(R() < 0.6 ? 'basalt' : 'basaltD', f, s, c, u, v, w, h, 0.04 + R() * 0.11); } };

  /* ---------- ground: kerbs, a stone apron under the legs, the cobbled threshold in the carriageway ---------- */
  for (const s of [-1, 1]) {
    K.box('granite', 0.36, 0.19, 16, s * 6.69, -0.075, 0);
    K.box('paving', 12.6, 0.03, 16, s * 13.1, 0.015, 0);
    K.box('granite', 0.5, 0.04, 16, s * 7.05, 0.02, 0);
  }
  K.box('cobble', 13.0, 0.016, 11, 0, -0.142, 0);
  for (const z of [-5.6, 5.6]) K.box('granite', 13.0, 0.02, 0.3, 0, -0.14, z);

  /* ---------- the two legs ---------- */
  for (const s of [-1, 1]) {
    const cx = s * (XI + XO) / 2, w = XO - XI;
    /* basalt foot, rough: coursed blocks standing proud of the face */
    K.box('basalt', w - 0.14, YB, 2 * ZD, s * (XI + 0.14 + XO) / 2, YB / 2, 0);
    K.box('basaltD', w + 0.2, 0.35, 2 * ZD + 0.3, cx + s * 0.1, 0.175, 0);
    for (const fz of [-1, 1]) rough('z', fz, fz * ZD, s > 0 ? XI + 0.16 : -XO, s > 0 ? XO : -XI - 0.16, 0.36, YB - 0.05);
    rough('x', s, s * XO, -ZD, ZD, 0.36, YB - 0.05);
    /* steel above the stone */
    K.box('cJ', w, YO - YB, 2 * ZD, cx, (YO + YB) / 2, 0);
    for (const fz of [-1, 1]) {
      /* front and back: plates of uneven size */
      const flip = (a, b, fn) => s > 0 ? fn(a, b) : fn(-b, -a);
      flip(XI, XO, (a, b) => plates('z', fz, fz * ZD, a, b, YB, YO, 1.9, 2.4));
      /* plates that hang down over the masonry, as if added later */
      flip(XI, XO, (a, b) => { plate('z', fz, fz * ZD, s > 0 ? b - 2.3 : a, s > 0 ? b : a + 2.3, YB - 2.6, YB, 0.06, 'cB', 0.16); plate('z', fz, fz * ZD, s > 0 ? a : b - 1.5, s > 0 ? a + 1.5 : b, YB - 1.1, YB, 0.05, 'cA', 0.16); });
      patch('z', fz, fz * ZD, s * (XO - 1.15), YB + 1.3, 2.2, 2.9); patch('z', fz, fz * ZD, s * (XI + 1.5), YB + 3.6, 1.7, 1.6);
    }
    plates('x', s, s * XO, -ZD, ZD, YB, H, 2.2, 2.7);
    /* the steel lining of the passage, from the road up */
    K.box('cJ', 0.14, YO, 2 * ZD, s * (XI + 0.07), YO / 2, 0);
    plates('x', -s, s * XI, -ZD, ZD, 0.05, YO - 0.12, 2.7, 4.2);
    K.box('black', 0.05, 1.5, 0.95, s * (XI - 0.125), 3.3, 1.2 * s); K.box('black', 0.05, 0.7, 0.5, s * (XI - 0.125), 6.2, -0.6);
  }

  /* ---------- the beam: steel box with the room cut through it ---------- */
  K.box('cJ', 2 * XO, GY0 - YO, 2 * ZD, 0, (GY0 + YO) / 2, 0);
  K.box('cJ', 2 * XO, H - GY1, 2 * ZD, 0, (H + GY1) / 2, 0);
  for (const s of [-1, 1]) K.box('cJ', XO - GX, GY1 - GY0, 2 * ZD, s * (XO + GX) / 2, (GY0 + GY1) / 2, 0);
  for (const fz of [-1, 1]) {
    const c = fz * ZD;
    plates('z', fz, c, -XO, XO, YO, GY0, 2.5, 1.15);
    plates('z', fz, c, -XO, XO, GY1, H, 3.3, 2.0);
    plates('z', fz, c, GX, XO, GY0, GY1, 2.1, 2.2); plates('z', fz, c, -XO, -GX, GY0, GY1, 2.1, 2.2);
    for (const s of [-1, 1]) { patch('z', fz, c, s * (XO - 1.0), H - 1.0, 1.9, 1.9); patch('z', fz, c, s * (XO - 1.0), GY0 - 0.9, 1.9, 2.4); patch('z', fz, c, s * (XI - 0.4), YO + 0.5, 1.5, 1.9); }
    patch('z', fz, c, -6.2, H - 0.95, 3.6, 1.7); patch('z', fz, c, 4.9, H - 0.95, 3.4, 1.7); patch('z', fz, c, -3.3, YO + 1.35, 1.3, 1.5); patch('z', fz, c, 5.1, YO + 1.4, 1.5, 1.5);
  }
  /* soffit over the road and the roof */
  { const nx = 6, wx = 2 * XI / nx; for (let i = 0; i < nx; i++) for (const z of [-ZD, 0]) plate('y', -1, YO, -XI + i * wx, -XI + (i + 1) * wx, z, z + ZD, 0.05 + R() * 0.04); }
  K.box('cC', 2 * XO + 0.16, 0.14, 2 * ZD + 0.16, 0, H + 0.07, 0);

  /* ---------- the glazed room ---------- */
  { const ih = GY1 - GY0, zg = ZD - 0.45;
    K.box('oak', 2 * GX, 0.05, 2 * zg, 0, GY0 + 0.03, 0, 'x'); K.box('ceil', 2 * GX, 0.08, 2 * zg, 0, GY1 - 0.05, 0);
    for (const s of [-1, 1]) K.box('ceil', 0.06, ih, 2 * zg, s * (GX - 0.04), GY0 + ih / 2, 0);
    for (const fz of [-1, 1]) { const z = fz * zg;
      K.box('glassClear', 2 * GX - 0.1, ih - 0.1, 0.03, 0, GY0 + ih / 2, z);
      for (let i = 0; i <= 6; i++) K.box('black', i % 6 ? 0.09 : 0.14, ih, 0.16, -GX + 0.07 + i * (2 * GX - 0.14) / 6, GY0 + ih / 2, z);
      for (const y of [GY0 + 0.08, GY1 - 0.08]) K.box('black', 2 * GX, 0.16, 0.16, 0, y, z);
      /* reveal sill and head in dark steel */
      K.box('cC', 2 * GX, 0.05, 0.42, 0, GY0 + 0.03, fz * (ZD - 0.2)); }
    /* ceiling lights: long warm lines and pendants */
    for (const z of [-2.2, 0, 2.2]) for (let x = -8.4; x <= 8.5; x += 4.2) K.box('lit', 2.6, 0.03, 0.12, x, GY1 - 0.105, z);
    for (const x of [-6.9, -1.7, 1.7, 6.9]) { K.box('black', 0.012, 1.25, 0.012, x, GY1 - 0.7, 1.3); K.box('lit', 0.07, 0.75, 0.07, x, GY1 - 1.7, 1.3); }
    for (const x of [-8.6, 8.6]) { K.box('black', 0.012, 0.8, 0.012, x, GY1 - 0.5, -0.8); K.cyl('lit', 0.22, 0.3, 0.3, x, GY1 - 1.05, -0.8, 14); }
    /* desks, chairs, monitors */
    const fy = GY0 + 0.055;
    for (let i = 0; i < 5; i++) { const x = -8.2 + i * 4.1, z = (i % 2 ? -0.5 : 0.5);
      K.box('desk', 2.3, 0.04, 0.95, x, fy + 0.74, z); for (const sx of [-1, 1]) K.box('black', 0.05, 0.72, 0.8, x + sx * 1.05, fy + 0.36, z);
      K.box('black', 0.62, 0.38, 0.03, x - 0.45, fy + 1.1, z - 0.12); K.box('black', 0.05, 0.16, 0.05, x - 0.45, fy + 0.84, z - 0.14);
      K.box('black', 0.62, 0.38, 0.03, x + 0.45, fy + 1.1, z - 0.12); K.box('black', 0.05, 0.16, 0.05, x + 0.45, fy + 0.84, z - 0.14);
      for (const sx of [-0.5, 0.55]) { const cx = x + sx, cz = z + 0.85;
        K.rbox('dark', 0.48, 0.07, 0.46, cx, fy + 0.47, cz, 0.03); K.rbox('dark', 0.44, 0.52, 0.05, cx, fy + 0.85, cz + 0.22, 0.02); K.cyl('alu', 0.025, 0.025, 0.42, cx, fy + 0.23, cz, 8); K.cyl('alu', 0.24, 0.26, 0.03, cx, fy + 0.02, cz, 10); } }
    /* a long cabinet at the back and spiky plants along the front glass */
    K.box('oak', 6, 0.9, 0.5, 5.2, fy + 0.45, -2.9, 'x'); K.box('oak', 4.4, 0.9, 0.5, -6.4, fy + 0.45, -2.9, 'x');
    for (const x of [-7.9, -3.4, 0.6, 3.9]) { K.cyl('desk', 0.26, 0.2, 0.5, x, fy + 0.25, 2.75, 14); K.add('leaf', leafBlob(x, fy + 0.95, 2.75, 0.42, 0.5, 0.42, 26, Math.round(x * 31) + 99, 0.22)); }
  }

  /* ---------- the green line: round the opening (front and back) and round the glass ---------- */
  for (const fz of [-1, 1]) { const z = fz * (ZD + 0.1), t = 0.06;
    for (const s of [-1, 1]) { K.box('green', t, YO - 0.05, t, s * (XI - 0.05), (YO - 0.05) / 2 + 0.03, z); K.box('green', t, GY1 - GY0, t, s * (GX - 0.05), (GY0 + GY1) / 2, z); }
    K.box('green', 2 * XI, t, t, 0, YO - 0.07, z);
    for (const y of [GY0 + 0.05, GY1 - 0.05]) K.box('green', 2 * GX, t, t, 0, y, z); }

  /* ---------- the name plate, centred on the beam under the glass ---------- */
  for (const fz of [-1, 1]) { const p = plaque(env, 'Approval', 3.9, 1.0, { bg: '#3b3f44', fg: '#f3f1ea', edge: 0x202226, size: 0.5, metal: 0.5, rough: 0.4, glow: 0.3, depth: 0.1 });
    p.position.set(0, YO + 1.15, fz * (ZD + 0.26)); if (fz < 0) p.rotation.y = Math.PI; G.add(p); }

  /* ---------- the basalt side wall ---------- */
  { const x0 = 14.3, wt = 1.3, hw = 9.2, cx = x0 + wt / 2;
    K.box('basalt', wt, hw, 16, cx, hw / 2, 0); K.box('basaltD', wt + 0.14, 0.24, 16.1, cx, hw + 0.12, 0); K.box('basaltD', wt + 0.2, 0.3, 16.1, cx, 0.15, 0);
    rough('x', -1, x0, -8, 8, 0.3, hw - 0.05); rough('z', 1, 8, x0, x0 + wt, 0.3, hw - 0.05); rough('z', -1, -8, x0, x0 + wt, 0.3, hw - 0.05); }

  /* ---------- street furniture ---------- */
  for (const z of [5.2, 6.6, 8.0]) bollard(K, 7.45, 0.04, z, 1.0);
  for (const z of [-5.2, -6.6, -8.0]) bollard(K, 7.45, 0.04, z, 1.0);
  for (const z of [4.7, 5.9, 7.6]) K.cyl('black', 0.065, 0.065, 1.0, -7.45, 0.54, z, 14);
  /* the parking meter */
  { const x = -9.3, z = 5.6; K.rbox('dark', 0.42, 1.7, 0.34, x, 0.89, z, 0.04); K.rbox('black', 0.46, 0.1, 0.38, x, 1.78, z, 0.03);
    K.box('screenG', 0.26, 0.2, 0.02, x, 1.42, z + 0.175); K.box('alu', 0.26, 0.3, 0.02, x, 1.0, z + 0.175); K.cyl('green', 0.06, 0.06, 0.02, x, 1.84, z, 12); }
  /* a bicycle leaning on a post */
  { const bx = -11.0, bz = 5.2, m = new THREE.Matrix4().makeRotationZ(0.09).setPosition(bx, 0.04, bz), put = (k, g) => { g.applyMatrix4(m); K.add(k, g); };
    for (const wx of [-0.52, 0.52]) { put('black', new THREE.TorusGeometry(0.34, 0.022, 8, 28).translate(wx, 0.36, 0)); put('alu', new THREE.TorusGeometry(0.31, 0.008, 6, 28).translate(wx, 0.36, 0)); }
    const b = (a, c, t = 0.028) => { const g = boxM(t, t, a.distanceTo(c)); g.lookAt(c.clone().sub(a)); g.translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2); put('black', g); };
    const rear = V(-0.52, 0.36, 0), front = V(0.52, 0.36, 0), bb = V(-0.08, 0.34, 0), seat = V(-0.2, 0.86, 0), head = V(0.36, 0.84, 0);
    b(rear, bb); b(bb, seat); b(rear, seat, 0.02); b(seat, head); b(bb, head); b(head, front); b(seat, V(-0.23, 0.98, 0)); b(head, V(0.34, 1.0, 0));
    put('black', boxM(0.24, 0.04, 0.12).translate(-0.25, 1.0, 0)); put('black', boxM(0.03, 0.03, 0.46).translate(0.36, 1.0, 0));
    K.cyl('black', 0.05, 0.05, 1.0, bx + 0.1, 0.54, bz - 0.22, 12); }
  /* planting beds in low basalt walls, and cycle hoops, on the open side */
  for (const [x, z, w, d, sd] of [[-15.6, 2.6, 4.6, 2.0, 3], [-16.6, -3.4, 3.4, 2.2, 5], [-14.2, 6.6, 2.6, 1.6, 8]]) {
    K.box('basaltD', w, 0.6, d, x, 0.33, z); K.box('soil', w - 0.3, 0.04, d - 0.3, x, 0.64, z); shrubs(K, x - w / 2 + 0.2, z - d / 2 + 0.2, x + w / 2 - 0.2, z + d / 2 - 0.2, 0.64, sd, 0.75); }
  bikeRack(K, -17.6, 0.03, 6.4, 3, 0);
  /* concrete planters seen through the gate */
  for (const s of [-1, 1]) { K.box('wall', 1.7, 0.75, 1.0, s * 8.3, 0.4, -7.2); K.box('soil', 1.5, 0.04, 0.8, s * 8.3, 0.78, -7.2); shrubs(K, s * 8.3 - 0.7, -7.6, s * 8.3 + 0.7, -6.8, 0.78, 11 + s, 0.8); }

  K.done(G);
  return { x: 0, y: 9.5, z: 0 };
}
