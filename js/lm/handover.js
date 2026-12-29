/* Mind Curator World — Handover: two volumes reaching toward each other across a plaza.
   Left: dark bronze, tall textured panels, upper storeys cantilevered. Right: pale limestone with deep punched windows,
   its upper part cantilevered over a chamfered soffit. One slender glass bridge with a timber soffit joins them. */
import { swingDoors } from '../inkit.js?v=221roadclear1';
import { makeLift } from '../lift.js?v=221roadclear1';
import { THREE, V, metreUV, kit, plaque, roomGlass, tree, shrubs, planter, bench, bikeRack, lamp, rnd, calm } from '../kit.js?v=221roadclear1';

export const plot = { w: 52, d: 30 };

const SH = 3.7, NS = 7, H = SH * NS, YC = SH * 4;          /* storey, storeys, height, underside of the cantilevers */
const AX0 = -25, AX1 = -9.5, AT = -2.6;                    /* bronze: outer left, plaza face, cantilever tip */
const BX0 = 9.5, BX1 = 25, BT = 3.4;                       /* limestone: plaza face, outer right, cantilever tip */
const Z0 = -13, Z1 = 9;                                    /* back and front faces of both */

/* both volumes are walked into (js/in/handover.js): a lobby at the ground, a stair of two flights, a hall on the third floor,
   and the bridge between the two halls. All in |x| so one drawing serves both sides. */
export const RM = { SH, Y: 0.1, Y1: SH, Y2: 2 * SH + 0.03, C0: SH - 0.2, C2: 3 * SH - 0.2, z0: -10, z1: 3, zB: 6.4, xo: 18.7, xiA: 10.0, xiB: 10.4, xgB: 12.1,
  LA: 17.85, LB: 16.15, xs: 15.3, xm: 17.0, zs: -3.2, zt: -8.6, BZ: [-8, -5], DZ: 1.0, DW: 2.0, DH: 2.7, LIFT: { x: 14.1, z: -9.05, x0: 13.05, x1: 15.15, z1: -8.2 } };
const doors = [];
export const inside = { yMax: 11.4, tick(dt, who, onFoot) { for (const d of doors) d.tick(dt, who, onFoot); } };

export default async function ({ env, manager, M }, G) {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const bzN = env.tex('rusty_metal_04_nor.jpg', false, 2.2), lime = env.pbr('stone_tile_wall', 5.6, { metalness: 0 });
  const bzc = (c, ro) => std({ color: c, metalness: 0.9, roughness: ro, normalMap: bzN, normalScale: new THREE.Vector2(1.6, 1.6), envMapIntensity: 1.1 });
  lime.color.setRGB(1.5, 1.42, 1.27);
  const soff = M.white.clone(); soff.color.set(0xe4dccd);
  M = Object.assign({}, M, {
    bzA: bzc(0x5a4c3f, 0.4), bzB: bzc(0x463b32, 0.46), bzC: bzc(0x342d27, 0.54) /* (a third lighter and smoother: from the street the bronze was one flat dark brown, its tall panels and their three tones lost) */, bzD: std({ color: 0x141211, metalness: 0.9, roughness: 0.45 }),
    lime, soff, frame: std({ color: 0x4a4d50, metalness: 0.8, roughness: 0.4 }),
    gDoor: std({ color: 0x9fb0b8, metalness: 1, roughness: 0.05, transparent: true, opacity: 0.28, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide }),
    oakR: (() => { const m = calm(M.oak.clone()); m.color.set(0xa3abac); m.envMapIntensity = 0.35; return m; })(),
    floorA: (() => { const m = M.granite.clone(); m.color.set(0x8c8e90); m.envMapIntensity = 0.5; return m; })(),
    floorB: (() => { const m = M.stone.clone(); m.color.set(0xb4bac4); m.envMapIntensity = 0.5; return m; })(),
    wallA: (() => { const m = M.wall.clone(); m.color.set(0xc4bcae); m.envMapIntensity = 0.3; return m; })(),
    wallB: (() => { const m = M.white.clone(); m.color.set(0xe9e5dc); m.envMapIntensity = 0.3; return m; })(),
    ceilA: std({ color: 0x5a524a, roughness: 0.9 }), ceilB: std({ color: 0xefece6, roughness: 0.95 }),
    winG: roomGlass(env, { bay: 1.4, fl: SH, seed: 21, warm: 0.5, glow: 0.3, lit: 0.6, color: 0x39454a, env: 1.2 })
  });
  const K = kit(M), KS = kit(M) /* floors, walls and ceilings indoors: out of the sun */, R = rnd(9081);
  const bx = (kt, k, x0, x1, y0, y1, z0, z1) => kt.box(k, Math.abs(x1 - x0), y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const pickOf = (a) => a[Math.floor(R() * a.length) % a.length];
  /* a box with texture coordinates taken from where it stands, so stone coursing runs unbroken from piece to piece */
  const wbox = (k, w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return K.add(k, metreUV(g)); };
  /* a box lying against a face: f = 'z' | 'x', s = the way the face looks, c = plane it sits on, growing outward by t */
  const onFace = (k, f, s, c, u, v, w, h, t, fn = wbox) => { const n = c + s * t / 2; if (f === 'z') fn(k, w, h, t, u, v, n); else fn(k, t, h, w, n, v, u); };

  /* ================= ground ================= */
  K.box('paving', 52, 0.04, 30, 0, 0.02, 0);
  K.box('granite', BX0 - AX1 - 0.6, 0.03, 30, 0, 0.055, 0);
  for (const z of [-9, -3, 3, 9]) K.box('pavers', BX0 - AX1 - 0.6, 0.012, 0.5, 0, 0.076, z);

  /* ================= the bronze volume ================= */
  { const a = AX0 + 0.3, b = AX1 - 0.3, za = Z0 + 0.3, zb = Z1 - 0.3, xo = -RM.xo - 0.1, xs = -RM.xs + 0.1, g = 'glassDark', rz0 = RM.z0 - 0.1, rz1 = RM.z1 + 0.1, rzs = RM.zs + 0.1;   /* the dark glass core, left open where the rooms are */
    bx(K, g, a, xo, 0, H, za, zb); bx(K, g, xo, b, 0, H, za, rz0); bx(K, g, xo, b, 0, H, rz1, zb); bx(K, g, xo, b, 3 * SH, H, rz0, rz1);
    bx(K, g, xs, b, SH, 2 * SH, rz0, rz1); bx(K, g, xo, xs, SH, 2 * SH, rzs, rz1);
    const d0 = RM.DZ - RM.DW / 2, d1 = RM.DZ + RM.DW / 2;
    bx(K, g, b - 0.04, b, 0, SH, RM.z0, d0); bx(K, g, b - 0.04, b, 0, SH, d1, RM.z1); bx(K, g, b - 0.04, b, RM.DH, SH, d0, d1);
    bx(K, g, b - 0.04, b, 2 * SH, 3 * SH, RM.z0, RM.BZ[0]); bx(K, g, b - 0.04, b, 2 * SH, 3 * SH, RM.BZ[1], RM.z1); }
  K.box('glassDark', AT - AX1 + 0.2, H - YC - 0.2, Z1 - Z0 - 0.6, (AT + AX1) / 2 - 0.4, (H + YC) / 2 + 0.1, (Z0 + Z1) / 2);
  /* tall vertical panels of uneven width and depth, a ledge at every floor, narrow slots of glass between */
  const bronze = (f, s, o, u0, u1, y0, y1, gaps) => {
    const c = o - s * 0.3;
    for (let fy = y0; fy < y1 - 0.1; fy += SH) {
      const ground = fy < 0.1, gp = gaps && gaps[Math.round(fy / SH)];
      for (const [ua, ub] of gp ? [[u0, gp[0]], [gp[1], u1]] : [[u0, u1]]) { onFace('bzD', f, s, c, (ua + ub) / 2, fy + 0.08, ub - ua, 0.16, 0.36, K.box); run(ua, ub, fy, ground); }
    }
    function run(u0, u1, fy, ground) { let u = u0, lastSlot = true;
      while (u < u1 - 0.02) {
        let w = pickOf([0.55, 0.8, 0.8, 1.1, 1.1, 1.45]); if (u1 - (u + w) < 0.5) w = u1 - u;
        const slot = !lastSlot && R() < (ground ? 0.3 : 0.24) && u1 - u > 1 && u - u0 > 0.5;
        if (slot) { w = ground ? 0.9 : pickOf([0.32, 0.4, 0.5]); onFace('bzD', f, s, c, u + w / 2, fy + SH - 0.2, w, 0.4, 0.1, K.box); if (!ground) onFace('bzD', f, s, c, u + w / 2, fy + 0.5, w, 0.7, 0.1, K.box); }
        else { const t = 0.2 + pickOf([0, 0, 0.1, 0.1, 0.22]), k = pickOf(['bzA', 'bzA', 'bzB', 'bzB', 'bzC']);
          const two = !ground && fy + 2 * SH <= y1 + 0.01 && R() < 0.0; onFace(k, f, s, c, u + w / 2, fy + 0.16 + (SH - 0.16) / 2, w - 0.035, SH - 0.16, t); }
        lastSlot = slot; u += w;
      }
    }
    onFace('bzD', f, s, c, (u0 + u1) / 2, y1 + 0.1, u1 - u0 + 0.1, 0.2, 0.4, K.box);
  };
  bronze('z', 1, Z1, AX0, AX1, 0, YC); bronze('z', 1, Z1, AX0, AT, YC, H);
  bronze('z', -1, Z0, AX0, AX1, 0, YC); bronze('z', -1, Z0, AX0, AT, YC, H);
  bronze('x', 1, AX1, Z0, Z1, 0, YC, { 0: [RM.DZ - RM.DW / 2, RM.DZ + RM.DW / 2], 2: RM.BZ }); bronze('x', 1, AT, Z0, Z1, YC, H);
  bronze('x', -1, AX0, Z0, Z1, 0, H);
  /* the soffit of the cantilever: dark bronze sheets with open joints, and a crisp edge */
  { const nx = 4, nz = 8, wx = (AT - AX1) / nx, wz = (Z1 - Z0) / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) wbox(R() < 0.5 ? 'bzC' : 'bzB', wx - 0.04, 0.12, wz - 0.04, AX1 + (i + 0.5) * wx, YC + 0.02, Z0 + (j + 0.5) * wz);
    K.box('bzD', AT - AX1, 0.1, Z1 - Z0 - 0.1, (AT + AX1) / 2, YC + 0.13, (Z0 + Z1) / 2); }
  K.box('bzD', AT - AX0 - 0.5, 0.12, Z1 - Z0 - 0.5, (AT + AX0) / 2, H + 0.06, (Z0 + Z1) / 2);

  /* ================= the limestone volume ================= */
  { const a = BX0 + 0.8, b = BX1 - 0.8, za = Z0 + 0.8, zb = Z1 - 0.8, xo = RM.xo + 0.1, xs = RM.xs - 0.1, g = 'winG', rz0 = RM.z0 - 0.1, rz1 = RM.z1 + 0.1, rzs = RM.zs + 0.1;        /* the lit core behind the windows, left open where the rooms are */
    bx(K, g, xo, b, SH, H, za, zb); bx(K, g, a, xo, SH, H, za, rz0); bx(K, g, a, xo, SH, H, rz1, zb); bx(K, g, a, xo, 3 * SH, H, rz0, rz1);
    bx(K, g, a, xs, SH, 2 * SH, rz0, rz1); bx(K, g, xs, xo, SH, 2 * SH, rzs, rz1);
    bx(K, g, a - 0.03, a + 0.01, 2 * SH, 3 * SH, rz0, RM.BZ[0]); bx(K, g, a - 0.03, a + 0.01, 2 * SH, 3 * SH, RM.BZ[1], rz1); }
  K.box('winG', BX0 - BT, H - YC, Z1 - Z0 - 1.6, (BT + BX0) / 2 + 0.5, (H + YC) / 2, (Z0 + Z1) / 2);
  bx(K, 'lobby', RM.xo + 0.1, BX1 - 0.45, 0, SH, Z0 + 0.45, RM.zB); bx(K, 'lobby', RM.xgB, RM.xo + 0.1, 0, SH, Z0 + 0.45, RM.z0 - 0.1);
  bx(K, 'glassClear', RM.xgB - 0.02, RM.xgB + 0.02, 0, SH - 0.2, RM.z0, RM.zB);
  /* a band of wall with openings cut in it; each opening gets a recessed dark frame (the glass is the core behind) */
  const T = 0.85;
  const wall = (f, s, o, u0, u1, y0, y1, opens, framed = true) => {
    const c = o - s * T, pc = (a, b, lo, hi) => { if (b - a > 0.01 && hi - lo > 0.01) onFace('lime', f, s, c, (a + b) / 2, (lo + hi) / 2, b - a, hi - lo, T); };
    let u = u0;
    for (const p of opens) { pc(u, p.a, y0, y1); pc(p.a, p.b, y0, p.lo); pc(p.a, p.b, p.hi, y1); u = p.b;
      if (framed && !p.bare) { const fr = (uu, vv, w, h) => onFace('frame', f, s, c, uu, vv, w, h, 0.13, K.box), mw = p.b - p.a, mh = p.hi - p.lo, mu = (p.a + p.b) / 2, mv = (p.lo + p.hi) / 2;
        fr(p.a + 0.035, mv, 0.07, mh); fr(p.b - 0.035, mv, 0.07, mh); fr(mu, p.lo + 0.035, mw, 0.07); fr(mu, p.hi - 0.035, mw, 0.07);
        if (mw > 1.8) fr(p.a + mw * (R() < 0.5 ? 0.36 : 0.5), mv, 0.06, mh);
        onFace('lime', f, s, c, mu, p.lo - 0.04, mw + 0.02, 0.08, T + 0.05); } }
    pc(u, u1, y0, y1);
  };
  const windows = (u0, u1, fy, keepOut) => { const o = []; let u = u0 + 0.9 + R() * 1.3;
    while (u < u1 - 1.9) { const w = pickOf([1.1, 1.2, 2.6, 2.9, 3.2, 3.2]); if (u + w > u1 - 0.9) break;
      if (!keepOut || u + w < keepOut[0] || u > keepOut[1]) o.push({ a: u, b: u + w, lo: fy + 0.6, hi: fy + 3.3 }); u += w + 0.9 + R() * 1.5; }
    return o; };
  const limeWall = (f, s, o, u0, u1, i0, i1, special) => { for (let i = i0; i < i1; i++) { const sp = special && special(i); wall(f, s, o, u0, u1, i * SH, (i + 1) * SH, sp || windows(u0, u1, i * SH)); } };
  const BZ = [-8, -5];                                                                /* where the bridge lands (z) */
  /* front: entrance recesses on the ground floor */
  limeWall('z', 1, Z1, BX0, BX1, 0, 4, (i) => i === 0 ? [{ a: 12.2, b: 18.6, lo: 0, hi: 3.25, bare: 1 }, { a: 21.2, b: 24.2, lo: 0, hi: 3.25, bare: 1 }] : null);
  limeWall('z', 1, Z1, BT, BX1, 4, NS);
  limeWall('z', -1, Z0, BX0, BX1, 0, 4); limeWall('z', -1, Z0, BT, BX1, 4, NS);
  limeWall('x', 1, BX1, Z0, Z1, 0, NS);
  /* plaza side: a colonnade at the ground, the bridge door on the third floor, a blank band where the soffit springs */
  limeWall('x', -1, BX0, Z0, Z1, 0, 4, (i) => {
    if (i === 0) { const o = []; for (let z = Z0 + 1.2; z < Z1 - 3; z += 3.5) o.push({ a: z, b: z + 2.5, lo: 0, hi: 3.2, bare: 1 }); return o; }
    if (i === 2) { const o = windows(Z0, Z1, i * SH, [BZ[0] - 1, BZ[1] + 1]); o.push({ a: BZ[0], b: BZ[1], lo: i * SH, hi: i * SH + 3.4, bare: 1 }); return o.sort((p, q) => p.a - q.a); }
    if (i === 3) return [];
    return null; });
  limeWall('x', -1, BT, Z0, Z1, 4, NS);
  /* the chamfered soffit: deep at the root, a thin edge at the tip */
  { const sh = new THREE.Shape(); sh.moveTo(BT, YC - 0.45); sh.lineTo(BX0 + 0.02, YC - 2.5); sh.lineTo(BX0 + 0.02, YC + 0.02); sh.lineTo(BT, YC + 0.02); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: Z1 - Z0, bevelEnabled: false }); g.translate(0, 0, Z0); K.add('soff', metreUV(g)); }
  /* coping and roof */
  wbox('lime', BX1 - BT + 0.16, 0.22, Z1 - Z0 + 0.16, (BT + BX1) / 2, H + 0.11, (Z0 + Z1) / 2);
  /* ground floor: timber-lined entrance recess, plain soffit to the colonnade, glazing frames and doors */
  K.box('timber', BX1 - BX0 - 1.0, 0.08, 2.1, (BX0 + BX1) / 2, 3.29, Z1 - T - 1.05, 'z');
  for (const x of [12.9, 17.9]) K.box('timber', 1.4, 3.25, 0.06, x, 1.625, Z1 - 2.55, 'y');
  K.box('timber', 3.6, 0.3, 0.06, 15.4, 3.1, Z1 - 2.55, 'y');
  K.box('soff', 2.1, 0.08, Z1 - Z0 - 3.2, BX0 + T + 1.05, 3.24, (Z0 + Z1) / 2 - 1.1);
  { const zf = Z1 - 2.5; for (const x of [14.05, 16.75]) K.box('glassClear', 0.9, 2.9, 0.03, x, 1.45, zf + 0.06);
    doors.push(swingDoors(G, { x: 15.4, y: RM.Y, z: zf + 0.08, w: 1.72, h: 2.76, ry: 0, frame: M.frame, glass: M.gDoor, pull: M.alu }));
    for (const x of [13.6, 14.5, 16.3, 17.2]) K.box('frame', 0.07, 2.9, 0.1, x, 1.45, zf + 0.1);
    K.box('frame', 3.7, 0.1, 0.1, 15.4, 2.9, zf + 0.1);
    for (let z = Z0 + 1; z < Z1 - 3; z += 1.75) K.box('frame', 0.1, SH, 0.07, BX0 + 2.6, SH / 2, z);
    for (let x = 21.4; x < 24.3; x += 0.9) K.box('frame', 0.07, 3.2, 0.1, x, 1.6, zf + 0.1);
    for (const x of [13.2, 15.4, 17.6, 22.7]) K.box('lit', 0.5, 0.02, 0.5, x, 3.24, Z1 - 1.4); }
  K.box('dark', 6.9, 0.14, 1.3, 15.4, 3.42, Z1 + 0.6); K.box('timber', 6.8, 0.05, 1.2, 15.4, 3.33, Z1 + 0.6, 'z');
  { const p = plaque(env, 'Handover', 2.8, 0.8, { bg: '#3b322a', fg: '#f4efe6', edge: 0x1c1815, size: 0.52, glow: 0.3 }); p.position.set(10.9, 1.95, Z1 + 0.07); G.add(p); }

  /* ================= the bridge: clear glass, slim frame, warm timber underneath ================= */
  { const y = 2 * SH, x0 = AX1 - 0.25, x1 = BX0 + 0.25, L = x1 - x0, cx = (x0 + x1) / 2, zc = (BZ[0] + BZ[1]) / 2, w = BZ[1] - BZ[0], h = 3.5;
    K.box('steelW', L, 0.5, w, cx, y - 0.25, zc); K.box('cedar', L, 0.07, w + 0.3, cx, y - 0.53, zc, 'z');
    for (const z of BZ) { K.box('dark', L, 0.34, 0.07, cx, y - 0.13, z); K.box('glassClear', L, h, 0.03, cx, y + h / 2, z); K.box('alu', L, 0.09, 0.09, cx, y + h, z); K.box('alu', L, 0.07, 0.08, cx, y + 0.035, z); }
    const n = 9; for (let i = 0; i <= n; i++) { const x = x0 + 0.3 + i * (L - 0.6) / n; for (const z of BZ) K.box('alu', 0.07, h, 0.08, x, y + h / 2, z); K.box('alu', 0.07, 0.09, w, x, y + h, zc); }
    K.box('glassClear', L, 0.03, w, cx, y + h + 0.06, zc); K.box('alu', L, 0.06, 0.06, cx, y + h + 0.03, zc);
    K.box('oakR', L, 0.03, w - 0.2, cx, y + 0.015, zc, 'x'); }

  /* ================= the rooms: shells, floors, ceilings (what is in them comes with js/in/handover.js) ================= */
  for (const s of [-1, 1]) { const B = s > 0, wk = B ? 'wallB' : 'wallA', ck = B ? 'ceilB' : 'ceilA', xi = B ? RM.xiB : RM.xiA, xg = B ? RM.xgB : RM.xiA, zf = B ? RM.zB : RM.z1, xo = RM.xo, t = 0.08;
    const X = (kt, k, x0, x1, y0, y1, z0, z1) => bx(kt, k, s * x0, s * x1, y0, y1, z0, z1), top = RM.C2 + 0.2;
    /* floors: ground, the landing of the stair, the hall with its opening over the second flight */
    /* the limestone volume has a lift in its back corner beside the stair: a hole for it through the lobby ceiling and the hall floor */
    const LF = RM.LIFT, holed = (k, x0, x1, y0, y1, z0, z1) => { if (!B) return X(KS, k, x0, x1, y0, y1, z0, z1); X(KS, k, x0, LF.x0, y0, y1, z0, z1); X(KS, k, LF.x0, LF.x1, y0, y1, LF.z1, z1); X(KS, k, LF.x1, x1, y0, y1, z0, z1); };
    X(KS, B ? 'floorB' : 'floorA', xg - (B ? 0 : 0.5), xo, 0.02, RM.Y, RM.z0, zf + (B ? 0.2 : 0));
    const hf = B ? 'oakR' : 'floorA';
    holed(hf, xi, RM.xs, RM.Y2 - 0.2, RM.Y2, RM.z0, RM.z1); X(KS, hf, RM.xm, xo, RM.Y2 - 0.2, RM.Y2, RM.z0, RM.z1);
    X(KS, hf, RM.xs, RM.xm, RM.Y2 - 0.2, RM.Y2, RM.z0, RM.zt); X(KS, hf, RM.xs, RM.xm, RM.Y2 - 0.2, RM.Y2, RM.zs, RM.z1);
    X(KS, hf, 9.7, xi, RM.Y2 - 0.2, RM.Y2, RM.BZ[0] + 0.06, RM.BZ[1] - 0.06);
    /* ceilings */
    holed(ck, xg, RM.xs, RM.C0, SH, RM.z0, zf); X(KS, ck, RM.xs, xo, RM.C0, SH, RM.zs, zf); X(KS, ck, xi, xo, RM.C2, top, RM.z0, RM.z1);
    /* walls: back, outer, front; the shaft through the second floor; the plaza side */
    X(KS, wk, xg, xo, 0, top, RM.z0 - t, RM.z0); X(KS, wk, xi, xg, 2 * SH, top, RM.z0 - t, RM.z0); X(KS, wk, xo, xo + t, 0, top, RM.z0, zf);
    if (!B) X(KS, wk, xg, xo, 0, SH, zf, zf + t);
    X(KS, wk, xi, xo, 2 * SH, top, RM.z1, RM.z1 + t); if (B) X(KS, wk, xg, xo, SH, 2 * SH, RM.z1, RM.z1 + t);
    X(KS, wk, RM.xs - t, RM.xs, SH, 2 * SH - 0.2, RM.z0, RM.zs); X(KS, wk, RM.xs, xo, SH, 2 * SH - 0.2, RM.zs, RM.zs + t);
    X(KS, wk, xi - t, xi, 2 * SH, top, RM.z0, RM.BZ[0]); X(KS, wk, xi - t, xi, 2 * SH, top, RM.BZ[1], RM.z1);
    if (!B) { const d0 = RM.DZ - RM.DW / 2, d1 = RM.DZ + RM.DW / 2; X(KS, wk, xi - t, xi, 0, SH, RM.z0, d0); X(KS, wk, xi - t, xi, 0, SH, d1, RM.z1); X(KS, wk, xi - t, xi, RM.DH, SH, d0, d1); }
    /* the lift core: lined in the grey oak of the hall floor, boards upright, a dark shadow gap at floor and ceiling (js/lift.js draws the car and the doors) */
    if (B) { for (const [ya, yb] of [[RM.Y, RM.C0], [RM.Y2, RM.C2]]) { for (const x of [LF.x0 - 0.04, LF.x1 + 0.04]) KS.box('oakR', 0.08, yb - ya - 0.1, LF.z1 - RM.z0 + 0.1, x, (ya + yb) / 2, (RM.z0 + LF.z1) / 2 + 0.05, 'y');
        KS.box('oakR', LF.x1 - LF.x0 + 0.16, yb - ya - 2.62 - 0.05, 0.08, LF.x, (ya + 2.62 + yb - 0.05) / 2, LF.z1 + 0.1, 'y'); KS.box('black', LF.x1 - LF.x0 + 0.2, 0.05, 0.12, LF.x, yb - 0.025, LF.z1 + 0.09); for (const x of [LF.x0 - 0.04, LF.x1 + 0.04]) KS.box('black', 0.1, 0.05, LF.z1 - RM.z0 + 0.12, x, ya + 0.025, (RM.z0 + LF.z1) / 2 + 0.05); }
      makeLift(G, { x: LF.x, z: LF.z, ry: 0, w: 1.6, d: 1.7, floors: [{ y: RM.Y, label: 'G', name: 'Lobby' }, { y: RM.Y2, label: '2', name: 'The hall and the bridge' }], name: 'handover' }); }
    /* rails round the opening in the hall floor */
    const ry = RM.Y2; K.rail(V(s * RM.xs, ry, RM.zt), V(s * RM.xs, ry, RM.zs - 0.15), 1.05, 'black'); K.rail(V(s * RM.xm, ry, RM.zt), V(s * RM.xm, ry, RM.zs - 0.15), 1.05, 'black'); K.rail(V(s * RM.xs, ry, RM.zt), V(s * RM.xm, ry, RM.zt), 1.05, 'black');
    /* a dark portal where the bridge lands */
    for (const z of RM.BZ) X(K, 'frame', 9.76, xi, 2 * SH, 2 * SH + 3.5, z - 0.05, z + 0.05); X(K, 'frame', 9.76, xi, 2 * SH + 3.4, 2 * SH + 3.5, RM.BZ[0], RM.BZ[1]);
  }
  /* the door of the bronze volume, on the plaza: a deep bronze portal, glass leaves, a light over it */
  { const d0 = RM.DZ - RM.DW / 2, d1 = RM.DZ + RM.DW / 2, x = AX1;
    for (const z of [d0 + 0.06, d1 - 0.06]) bx(K, 'bzD', x - 0.5, x + 0.12, 0, RM.DH, z - 0.06, z + 0.06);
    bx(K, 'bzD', x - 0.5, x + 0.12, RM.DH - 0.1, RM.DH, d0, d1); bx(K, 'bzB', x - 0.34, x - 0.05, RM.DH, SH, d0, d1); bx(K, 'bzD', x - 0.3, x + 0.7, RM.DH, RM.DH + 0.07, d0 - 0.2, d1 + 0.2);
    bx(K, 'lit', x + 0.1, x + 0.5, RM.DH - 0.02, RM.DH, d0 + 0.3, d1 - 0.3); bx(K, 'granite', x - 0.5, x + 0.8, 0.02, 0.09, d0 - 0.2, d1 + 0.2);
    doors.push(swingDoors(G, { x: x - 0.22, y: RM.Y, z: RM.DZ, w: RM.DW - 0.26, h: RM.DH - 0.2, ry: Math.PI / 2, frame: M.bzD, glass: M.gDoor, pull: M.alu })); }

  /* ================= the plaza ================= */
  const bed = (x, z, w, d, sd, th = 0) => { K.box('wall', w, 0.5, d, x, 0.32, z); K.box('soil', w - 0.3, 0.04, d - 0.3, x, 0.58, z); shrubs(K, x - w / 2 + 0.2, z - d / 2 + 0.2, x + w / 2 - 0.2, z + d / 2 - 0.2, 0.58, sd, 0.7); if (th) tree(K, x, 0.58, z, th, sd); };
  bed(1.2, 3.2, 5.2, 2.4, 3, 5); bed(-3.6, -2.6, 3.4, 1.8, 5); bed(4.6, -10.6, 4.2, 2.0, 7); bed(-4.6, 8.2, 2.6, 1.5, 9);
  /* block benches with timber tops */
  for (const [x, z, l, r] of [[-3.2, 4.6, 2.4, 0], [4.4, 0.6, 2.2, Math.PI / 2], [-1.2, -5.2, 2.4, 0]]) { const a = r ? 0.6 : l, b = r ? l : 0.6; K.rbox('wall', a, 0.4, b, x, 0.28, z, 0.03); K.box('oak', a - 0.08, 0.04, b - 0.08, x, 0.5, z, r ? 'z' : 'x'); }
  bench(K, 6.6, 0.07, -5.4, 2, Math.PI / 2);
  bikeRack(K, -5.6, 0.07, 12.4, 3, 0);
  for (let x = -7.5; x <= 7.6; x += 3) K.cyl('alu', 0.07, 0.07, 0.95, x, 0.55, 13.6, 14);
  K.cyl('alu', 0.07, 0.07, 0.95, 20.2, 0.52, 11.4, 14);
  lamp(K, -7.4, 0.07, -1.2, 5.2, 0); lamp(K, 7.2, 0.07, 6.2, 5.2, Math.PI);
  tree(K, -7.0, 0.07, 4.2, 5, 21); tree(K, 6.6, 0.07, -1.6, 5.5, 23);
  /* planting along the foot of the bronze volume, and a bed at the limestone corner */
  for (const [x, w, sd, th] of [[-21.8, 5.2, 31, 4.2], [-15.6, 5.6, 33, 0], [-11.2, 2.2, 35, 3.6]]) planter(K, x, 0.04, Z1 + 1.3, w, 1.3, 0.5, sd, 'bzD', th);
  bed(22.6, 12.6, 3.6, 2.2, 41);

  for (const m of KS.done(G)) { m.castShadow = false; m.receiveShadow = false; }
  K.done(G);
  return { x: 0, y: 11, z: 0 };
}
