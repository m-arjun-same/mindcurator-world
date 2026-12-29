/* Mind Curator World — Approval: a monumental square gate the road passes through.
   Basalt masonry feet, riveted weathering-steel plates above, a glazed office inside the top beam, a green line round every opening. */
import { THREE, TAU, V, boxM, kit, plaque, leafBlob, shrubs, bollard, bikeRack, rnd, calm } from '../kit.js?v=221roadclear1';
import { makeLift } from '../lift.js?v=221roadclear1';
import { swingDoors } from '../inkit.js?v=221roadclear1';

export const overRoad = true;
export const plot = { w: 40, d: 16 };

const XI = 7.85, XO = 12.4, ZD = 4, H = 21.5, YO = 12.8, YB = 6.8;      /* leg inner / outer x, half depth, height, opening top, basalt top */
const GX = 10.3, GY0 = 15.1, GY1 = 19.5;                                  /* the glazed room in the beam */

/* the stair in the left leg and the room in the beam (read by js/in/approval.js): the shaft's inner faces, the two lanes, the floors */
export const RM = { xa: -XO + 0.25, xb: -XI - 0.25, za: -ZD + 0.25, zb: ZD - 0.25, Y: 0.06, T: GY0 + 0.055, C: GY1 - 0.09, LA: -11.15, LB: -9.1, zs: 2.4, N: 6, gx: GX - 0.07, zg: ZD - 0.45, DX: -11.15,
  /* the lift in the right leg: its middle, the lobby at its foot (x from..to, z from..to, ceiling), the lobby's street door */
  LX: 11.3, LZ: -2.4, bx0: XI + 0.4, bx1: 10.25, bz0: -3.6, bz1: ZD - 0.25, BC: 3.0, DX2: 9.25 };
const doors = [];
export const inside = { yMax: 22, tick(dt, who, onFoot) { for (const d of doors) d.tick(dt, who, onFoot); } };

export default async function ({ env, manager, M }, G) {
  doors.length = 0; let holed = null;
  const std = (o) => new THREE.MeshStandardMaterial(o);
  /* weathering steel is a deep brown with darker sheets among it, not a bright orange speckle: tones pulled down, the scan drawn larger,
     and each plate (2.4 m by 1.6 m) a shade of its own with an open joint */
  const tint = (r, g, b) => { const m = env.pbr('rusty_metal_04', 9, { metalness: 0.35 }); m.color.setRGB(r * 0.68, g * 0.66, b * 0.7); env.grade(m, 0.8); env.panelize(m, 2.4, 1.6, { tone: 0.26, sheen: 0.2, joint: 0.014 }); return m; };
  const big = (c) => { const m = env.pbr('rock_wall_08', 4.6, { metalness: 0 }); m.color.set(c); return m; };
  M = Object.assign({}, M, {
    cA: tint(1.25, 0.78, 0.5), cB: tint(0.95, 0.58, 0.38), cC: tint(0.58, 0.38, 0.28), cJ: tint(0.2, 0.14, 0.12),
    rivet: std({ color: 0x2c1e19, metalness: 0.7, roughness: 0.5 }),
    green: std({ color: 0x031a0a, emissive: 0x00b836, emissiveIntensity: 1.6, roughness: 0.4 }),
    basalt: big(0x8a8a90), basaltD: big(0x66666c),
    screenG: std({ color: 0x0a1410, emissive: 0x9fffd0, emissiveIntensity: 0.9 }),
    ceil: std({ color: 0x3e3a36, roughness: 0.9, emissive: 0xffb070, emissiveIntensity: 0.06 }), desk: std({ color: 0xf2f0ea, roughness: 0.5 }),
    mon: std({ color: 0x0c1014, emissive: 0x6f8f9a, emissiveIntensity: 0.35, roughness: 0.3 }),
    oakR: (() => { const m = calm(M.oak.clone()); m.color.set(0xa3abac); m.envMapIntensity = 0.35; return m; })(),
    shaft: (() => { const m = M.concreteD.clone(); m.color.set(0x8d8f92); m.envMapIntensity = 0.3; return m; })(),
    gDoor: std({ color: 0x9fb0b8, metalness: 1, roughness: 0.05, transparent: true, opacity: 0.28, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide })
  });
  const K = kit(M), KS = kit(M) /* floors indoors: no sun shadow */, KF = kit(M) /* furniture: walked round */, R = rnd(4127);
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
  const rough = (f, s, c, u0, u1, v0, v1, sk) => { const n = Math.round((u1 - u0) * (v1 - v0) * 1.5);
    for (let i = 0; i < n; i++) { const w = 0.45 + R() * 0.8, h = 0.28 + R() * 0.42, u = u0 + w / 2 + R() * (u1 - u0 - w), v = v0 + h / 2 + R() * (v1 - v0 - h), k = R() < 0.6 ? 'basalt' : 'basaltD', t = 0.04 + R() * 0.11;
      if (sk && u + w / 2 > sk[0] && u - w / 2 < sk[1] && v - h / 2 < sk[2]) continue;
      onFace(k, f, s, c, u, v, w, h, t); } };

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
    const DW = 1.6, DH = 2.56, dx0 = RM.DX - DW / 2, dx1 = RM.DX + DW / 2;
    if (s > 0) {
      /* the right leg holds the lift: a shaft from the ground to the room, and at its foot a small stone lobby with its own street door */
      const B = (k, x0, x1, y0, y1, z0, z1) => K.box(k, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      const x0 = XI + 0.14, hx0 = RM.LX - 0.9, hx1 = RM.LX + 0.9, hz0 = RM.LZ - 0.95, hz1 = RM.LZ + 0.95, yc = RM.BC, d0 = RM.DX2 - DW / 2, d1 = RM.DX2 + DW / 2;
      holed = (k, a, b, y0, y1) => { B(k, a, hx0, y0, y1, -ZD, ZD); B(k, hx1, b, y0, y1, -ZD, ZD); B(k, hx0, hx1, y0, y1, -ZD, hz0); B(k, hx0, hx1, y0, y1, hz1, ZD); };
      holed('basalt', x0, XO, yc, YB);
      B('basalt', x0, RM.bx0, 0, yc, -ZD, ZD); B('basalt', RM.bx0, RM.bx1, 0, yc, -ZD, RM.bz0);
      B('basalt', RM.bx0, d0, 0, yc, RM.bz1, ZD); B('basalt', d1, XO, 0, yc, RM.bz1, ZD); B('basalt', d0, d1, DH, yc, RM.bz1, ZD);
      B('basalt', RM.bx1, hx0, 0, yc, -ZD, RM.LZ - 0.55); B('basalt', RM.bx1, hx0, 0, yc, RM.LZ + 0.55, RM.bz1); B('basalt', RM.bx1, hx0, 2.15, yc, RM.LZ - 0.55, RM.LZ + 0.55);
      B('basalt', hx0, hx1, 0, yc, -ZD, hz0); B('basalt', hx0, hx1, 0, yc, hz1, RM.bz1); B('basalt', hx1, XO, 0, yc, -ZD, RM.bz1);
      K.box('basaltD', w + 0.2, 0.35, 0.3, cx + 0.1, 0.175, -ZD); K.box('basaltD', 0.35, 0.35, 2 * ZD + 0.3, XO + 0.075, 0.175, 0); K.box('basaltD', 0.35, 0.35, 2 * ZD + 0.3, XI + 0.075, 0.175, 0);
      K.box('basaltD', d0 - XI + 0.1, 0.35, 0.3, (d0 + XI - 0.1) / 2, 0.175, ZD); K.box('basaltD', XO + 0.1 - d1, 0.35, 0.3, (XO + 0.1 + d1) / 2, 0.175, ZD);
      /* the lobby: concrete floor and ceiling, lined on two sides; the wall the lift is in stays stone */
      KS.box('shaft', RM.bx1 - RM.bx0, 0.06, RM.bz1 - RM.bz0, (RM.bx0 + RM.bx1) / 2, 0.03, (RM.bz0 + RM.bz1) / 2); KS.box('shaft', RM.bx1 - RM.bx0, 0.04, RM.bz1 - RM.bz0, (RM.bx0 + RM.bx1) / 2, yc - 0.02, (RM.bz0 + RM.bz1) / 2);
      K.box('shaft', 0.02, yc, RM.bz1 - RM.bz0, RM.bx0 + 0.01, yc / 2, (RM.bz0 + RM.bz1) / 2); K.box('shaft', RM.bx1 - RM.bx0, yc, 0.02, (RM.bx0 + RM.bx1) / 2, yc / 2, RM.bz0 + 0.01);
      /* its door: the same black steel portal as the stair's, the green line round it */
      for (const sx of [-1, 1]) K.box('black', 0.1, DH, 0.34, RM.DX2 + sx * (DW / 2 - 0.05), DH / 2, ZD - 0.11);
      K.box('black', DW, 0.1, 0.34, RM.DX2, DH - 0.05, ZD - 0.11); K.box('black', DW + 0.5, 0.06, 0.7, RM.DX2, DH + 0.03, ZD + 0.3); K.box('lit', DW - 0.3, 0.02, 0.4, RM.DX2, DH - 0.005, ZD + 0.34);
      for (const sx of [-1, 1]) K.box('green', 0.04, DH, 0.04, RM.DX2 + sx * (DW / 2 + 0.03), DH / 2, ZD + 0.17); K.box('green', DW + 0.1, 0.04, 0.04, RM.DX2, DH + 0.08, ZD + 0.17);
      K.box('granite', DW + 0.6, 0.05, 0.8, RM.DX2, 0.035, ZD + 0.35);
      doors.push(swingDoors(G, { x: RM.DX2, y: 0.06, z: ZD - 0.12, w: DW - 0.2, h: DH - 0.16, ry: 0, frame: M.black, glass: M.gDoor, pull: M.alu }));
      makeLift(G, { x: RM.LX, z: RM.LZ, ry: -Math.PI / 2, floors: [{ y: 0.06, label: 'G', name: 'Street' }, { y: RM.T, label: '6', name: 'Viewing room' }], name: 'approval' });
    }
    else {
      /* the left leg is hollow: a stair climbs inside it to the room in the beam. Four walls of stone below and steel above, lined with concrete */
      const shell = (k, y0, y1, door) => { const h = y1 - y0, cy = (y0 + y1) / 2, x0 = -XO, x1 = -XI - 0.14;
        K.box(k, 0.25, h, 2 * ZD, x0 + 0.125, cy, 0); K.box(k, 0.11, h, 2 * ZD - 0.5, x1 - 0.055, cy, 0); K.box(k, x1 - x0, h, 0.25, (x0 + x1) / 2, cy, -ZD + 0.125);
        if (!door) K.box(k, x1 - x0, h, 0.25, (x0 + x1) / 2, cy, ZD - 0.125);
        else { K.box(k, dx0 - x0, h, 0.25, (x0 + dx0) / 2, cy, ZD - 0.125); K.box(k, x1 - dx1, h, 0.25, (dx1 + x1) / 2, cy, ZD - 0.125); K.box(k, DW, y1 - DH, 0.25, RM.DX, (y1 + DH) / 2, ZD - 0.125); } };
      shell('basalt', 0, YB, true); shell('cJ', YB, YO); shell('cJ', YO, GY0); K.box('cJ', 0.14, GY0 - YO, 2 * ZD, -XI - 0.07, (GY0 + YO) / 2, 0);
      for (const sx of [-1, 1]) K.box('basaltD', 0.35, 0.35, 2 * ZD + 0.3, sx > 0 ? -XI - 0.075 : -XO - 0.075, 0.175, 0);
      K.box('basaltD', w + 0.2, 0.35, 0.3, cx - 0.1, 0.175, -ZD); K.box('basaltD', dx0 + XO + 0.1, 0.35, 0.3, (dx0 - XO - 0.1) / 2, 0.175, ZD); K.box('basaltD', -XI - dx1, 0.35, 0.3, (dx1 - XI) / 2, 0.175, ZD);
      /* the lining, and the floor */
      const ya = 0.02, yb = GY0 - 0.02, lh = yb - ya, ly = (ya + yb) / 2;
      K.box('shaft', 0.02, lh, RM.zb - RM.za, RM.xa + 0.01, ly, 0); K.box('shaft', 0.02, lh, RM.zb - RM.za, RM.xb - 0.01, ly, 0); K.box('shaft', RM.xb - RM.xa, lh, 0.02, (RM.xa + RM.xb) / 2, ly, RM.za + 0.01);
      K.box('shaft', dx0 - RM.xa, lh, 0.02, (RM.xa + dx0) / 2, ly, RM.zb - 0.01); K.box('shaft', RM.xb - dx1, lh, 0.02, (dx1 + RM.xb) / 2, ly, RM.zb - 0.01); K.box('shaft', DW, yb - DH, 0.02, RM.DX, (yb + DH) / 2, RM.zb - 0.01);
      KS.box('shaft', RM.xb - RM.xa, 0.06, RM.zb - RM.za, (RM.xa + RM.xb) / 2, 0.03, 0);
      /* the door: a black steel portal let into the stone, two glass leaves, the green line round it */
      for (const sx of [-1, 1]) K.box('black', 0.1, DH, 0.34, RM.DX + sx * (DW / 2 - 0.05), DH / 2, ZD - 0.11);
      K.box('black', DW, 0.1, 0.34, RM.DX, DH - 0.05, ZD - 0.11); K.box('black', DW + 0.5, 0.06, 0.7, RM.DX, DH + 0.03, ZD + 0.3); K.box('lit', DW - 0.3, 0.02, 0.4, RM.DX, DH - 0.005, ZD + 0.34);
      for (const sx of [-1, 1]) K.box('green', 0.04, DH, 0.04, RM.DX + sx * (DW / 2 + 0.03), DH / 2, ZD + 0.17); K.box('green', DW + 0.1, 0.04, 0.04, RM.DX, DH + 0.08, ZD + 0.17);
      K.box('granite', DW + 0.6, 0.05, 0.8, RM.DX, 0.035, ZD + 0.35);
      doors.push(swingDoors(G, { x: RM.DX, y: 0.06, z: ZD - 0.12, w: DW - 0.2, h: DH - 0.16, ry: 0, frame: M.black, glass: M.gDoor, pull: M.alu }));
    }
    for (const fz of [-1, 1]) rough('z', fz, fz * ZD, s > 0 ? XI + 0.16 : -XO, s > 0 ? XO : -XI - 0.16, 0.36, YB - 0.05, fz < 0 ? null : s < 0 ? [dx0 - 0.25, dx1 + 0.25, DH + 0.3] : [RM.DX2 - DW / 2 - 0.25, RM.DX2 + DW / 2 + 0.25, DH + 0.3]);
    rough('x', s, s * XO, -ZD, ZD, 0.36, YB - 0.05);
    /* steel above the stone */
    if (s > 0) holed('cJ', XI, XO, YB, YO);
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
  holed('cJ', -XI, XO, YO, GY0);      /* the left end of it is the head of the stair shaft */
  K.box('cJ', 2 * XO, H - GY1, 2 * ZD, 0, (H + GY1) / 2, 0);
  K.box('cJ', XO - GX, GY1 - GY0, 2 * ZD, -(XO + GX) / 2, (GY0 + GY1) / 2, 0); holed('cJ', GX, XO, GY0, GY1);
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
    /* the floor, open over the stair that comes up at the left end; a rail round the opening */
    KS.box('oakR', GX + 8.0, 0.05, 2 * zg, (GX - 8.0) / 2, GY0 + 0.03, 0, 'x'); KS.box('oakR', GX - 8.0, 0.05, zg - RM.zs, (-GX - 8.0) / 2, GY0 + 0.03, (zg + RM.zs) / 2, 'x');
    K.box('black', 0.08, GY0 + 0.055 - YO, 2 * zg, -8.0, (GY0 + 0.055 + YO) / 2 - 0.03, 0); K.rail(V(-7.96, GY0 + 0.055, -zg + 0.1), V(-7.96, GY0 + 0.055, RM.zs - 0.55), 1.05, 'black');
    K.box('ceil', 2 * GX, 0.08, 2 * zg, 0, GY1 - 0.05, 0);
    K.box('ceil', 0.06, ih, 2 * zg, -(GX - 0.04), GY0 + ih / 2, 0);
    { const x = GX - 0.04, a = RM.LZ - 0.55, b = RM.LZ + 0.55, dt = RM.T + 2.15;            /* the far wall, open where the lift's doors are */
      K.box('ceil', 0.06, ih, a + zg, x, GY0 + ih / 2, (a - zg) / 2); K.box('ceil', 0.06, ih, zg - b, x, GY0 + ih / 2, (zg + b) / 2); K.box('ceil', 0.06, GY1 - dt, b - a, x, (GY1 + dt) / 2, RM.LZ); }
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
    /* desks and monitors along the back, a long cabinet behind them, plants at the front glass (the chairs and sofas come with the inside) */
    const fy = GY0 + 0.055;
    for (const x of [-3.4, 0.8, 5.0]) { const z = -1.5;
      KF.box('desk', 2.3, 0.04, 0.95, x, fy + 0.74, z); for (const sx of [-1, 1]) KF.box('black', 0.05, 0.72, 0.8, x + sx * 1.05, fy + 0.36, z);
      for (const sx of [-0.45, 0.45]) { KF.box('black', 0.62, 0.38, 0.03, x + sx, fy + 1.1, z - 0.12); KF.box('black', 0.05, 0.16, 0.05, x + sx, fy + 0.84, z - 0.14); KF.box('mon', 0.56, 0.32, 0.005, x + sx, fy + 1.1, z - 0.102); } }
    KF.box('oakR', 5.0, 0.9, 0.5, 5.4, fy + 0.45, -2.95, 'x'); KF.box('oakR', 3.6, 0.9, 0.5, -5.4, fy + 0.45, -2.95, 'x'); KF.box('black', 5.04, 0.02, 0.54, 5.4, fy + 0.91, -2.95); KF.box('black', 3.64, 0.02, 0.54, -5.4, fy + 0.91, -2.95);
    for (const x of [-0.6, 4.6, 9.7]) { KF.cyl('desk', 0.2, 0.16, 0.45, x, fy + 0.225, 3.22, 14); K.add('leaf', leafBlob(x, fy + 0.78, 3.22, 0.27, 0.36, 0.27, 26, Math.round(x * 31) + 99, 0.22)); }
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
  for (const z of [4.7, 5.9, 7.6]) K.cyl('alu', 0.065, 0.065, 1.0, -7.45, 0.54, z, 14);
  /* the parking meter */
  { const x = -9.3, z = 5.6; K.rbox('dark', 0.42, 1.7, 0.34, x, 0.89, z, 0.04); K.rbox('black', 0.46, 0.1, 0.38, x, 1.78, z, 0.03);
    K.box('screenG', 0.26, 0.2, 0.02, x, 1.42, z + 0.175); K.box('alu', 0.26, 0.3, 0.02, x, 1.0, z + 0.175); K.cyl('green', 0.06, 0.06, 0.02, x, 1.84, z, 12); }
  /* a bicycle leaning on a post */
  { const bx = -13.9, bz = 5.0, m = new THREE.Matrix4().makeRotationZ(0.09).setPosition(bx, 0.04, bz), put = (k, g) => { g.applyMatrix4(m); K.add(k, g); };
    for (const wx of [-0.52, 0.52]) { put('black', new THREE.TorusGeometry(0.34, 0.022, 8, 28).translate(wx, 0.36, 0)); put('alu', new THREE.TorusGeometry(0.31, 0.008, 6, 28).translate(wx, 0.36, 0)); }
    const b = (a, c, t = 0.028) => { const g = boxM(t, t, a.distanceTo(c)); g.lookAt(c.clone().sub(a)); g.translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2); put('black', g); };
    const rear = V(-0.52, 0.36, 0), front = V(0.52, 0.36, 0), bb = V(-0.08, 0.34, 0), seat = V(-0.2, 0.86, 0), head = V(0.36, 0.84, 0);
    b(rear, bb); b(bb, seat); b(rear, seat, 0.02); b(seat, head); b(bb, head); b(head, front); b(seat, V(-0.23, 0.98, 0)); b(head, V(0.34, 1.0, 0));
    put('black', boxM(0.24, 0.04, 0.12).translate(-0.25, 1.0, 0)); put('black', boxM(0.03, 0.03, 0.46).translate(0.36, 1.0, 0));
    K.cyl('alu', 0.05, 0.05, 1.0, bx + 0.1, 0.54, bz - 0.22, 12); }
  /* planting beds in low basalt walls, and cycle hoops, on the open side */
  for (const [x, z, w, d, sd] of [[-15.6, 2.6, 4.6, 2.0, 3], [-16.6, -3.4, 3.4, 2.2, 5], [-14.2, 6.6, 2.6, 1.6, 8]]) {
    K.box('basaltD', w, 0.6, d, x, 0.33, z); K.box('soil', w - 0.3, 0.04, d - 0.3, x, 0.64, z); shrubs(K, x - w / 2 + 0.2, z - d / 2 + 0.2, x + w / 2 - 0.2, z + d / 2 - 0.2, 0.64, sd, 0.75); }
  bikeRack(K, -17.6, 0.03, 6.4, 3, 0);
  /* concrete planters seen through the gate */
  for (const s of [-1, 1]) { K.box('wall', 1.7, 0.75, 1.0, s * 8.3, 0.4, -7.2); K.box('soil', 1.5, 0.04, 0.8, s * 8.3, 0.78, -7.2); shrubs(K, s * 8.3 - 0.7, -7.6, s * 8.3 + 0.7, -6.8, 0.78, 11 + s, 0.8); }

  K.done(G);
  for (const m of KS.done(G)) { m.castShadow = false; m.receiveShadow = false; }
  for (const m of KF.done(G)) { m.castShadow = false; m.userData.block = true; }
  return { x: 0, y: 9.5, z: 0 };
}
