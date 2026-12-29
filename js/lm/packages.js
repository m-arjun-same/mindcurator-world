/* Mind Curator World — Packages: three cubes of rising size on one granite plinth — pale timber, brushed bronze, dark glass */
import { THREE, TAU, V, boxM, metreUV, kit, plaque, tree, planter, bollard, lamp, rnd, calm } from '../kit.js?v=221roadclear1';
import { swingDoors } from '../inkit.js?v=221roadclear1';

export const plot = { w: 42, d: 30 };
const doors = [];
/* each cube is a room for one package (js/in/packages.js); the doors swing for whoever walks up */
export const inside = { yMax: 9, tick(dt, who, onFoot) { for (const d of doors) d.tick(dt, who, onFoot); } };
/* the three rooms for the inside: floor level, then for each its inner walls and the underside of its ceiling */
const Y_ = 0.83;
export const RM = { F: Y_ + 0.05,
  T: { x0: -15.35, x1: -9.05, z0: 3.95, z1: 10.25, c: Y_ + 3.3, door: [-12.2, 10.25] },
  B: { x0: -8.3, x1: 1.1, z0: 0.2, z1: 9.6, c: Y_ + 4.2, door: [1.1, 4.9] },
  G: { x0: 1.8, x1: 15.2, z0: -13.9, z1: -0.5, c: Y_ + 6.9, door: [15.2, -10.5] } };

/* brushed bronze: fine vertical brushing over a slow cloudy patina */
function bronzeCanvas() {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = rnd(4127);
  g.fillStyle = '#7b6649'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 46; i++) { const x = R() * N, y = R() * N, r = 110 + R() * 160, dark = R() < 0.6;
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      gr.addColorStop(0, dark ? 'rgba(70,48,24,0.05)' : 'rgba(214,180,124,0.03)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } }
  for (let x = 0; x < N; x++) { const a = (R() - 0.5) * 0.06; g.fillStyle = a > 0 ? 'rgba(232,200,150,' + a + ')' : 'rgba(40,26,12,' + (-a) + ')'; g.fillRect(x, 0, 1, N); }
  for (let i = 0; i < 900; i++) { const x = R() * N, y = R() * N, l = 30 + R() * 160; g.fillStyle = R() < 0.5 ? 'rgba(240,214,170,0.035)' : 'rgba(30,20,10,0.04)'; g.fillRect(x, y, 1, l); if (y + l > N) g.fillRect(x, 0, 1, y + l - N); }
  return c;
}

/* pale spruce: straight grain along V, a few small knots */
function timberCanvas() {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = rnd(555);
  g.fillStyle = '#d3b58c'; g.fillRect(0, 0, N, N);   /* pale spruce, as the concept's small cube: it read as tan against the bronze */
  for (let x = 0; x < N; x++) { const a = (R() - 0.5) * 0.2; g.fillStyle = a > 0 ? 'rgba(246,232,208,' + a + ')' : 'rgba(150,112,72,' + (-a) + ')'; g.fillRect(x, 0, 1, N); }
  for (let i = 0; i < 70; i++) { const x = R() * N, w = 2 + R() * 9; g.fillStyle = 'rgba(190,150,104,' + (0.05 + R() * 0.1) + ')'; g.fillRect(x, 0, w, N); }
  for (let i = 0; i < 5; i++) { const x = R() * N, y = R() * N; g.fillStyle = 'rgba(120,78,40,0.5)'; g.beginPath(); g.ellipse(x, y, 4, 7, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(150,104,56,0.3)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 8, 16, 0, 0, TAU); g.stroke(); }
  return c;
}

export default async function ({ env, manager, M: M0 }, G) {
  const paneN = M0.glassD.normalMap.clone(); paneN.repeat.set(1 / (4 * 1.75), 1 / (4 * 3.5)); paneN.needsUpdate = true;
  const M = Object.assign({}, M0, {
    pBronze: new THREE.MeshStandardMaterial({ map: env.canvasTex(bronzeCanvas(), true, 1 / 3.7), color: 0xe4d4b8, metalness: 0.78, roughness: 0.5, envMapIntensity: 1.0 }),
    pGlass: new THREE.MeshStandardMaterial({ color: 0x585a5c, metalness: 1, roughness: 0.04, envMapIntensity: 1.25, normalMap: paneN, normalScale: new THREE.Vector2(0.3, 0.3) }),
    pGranD: (() => { const m = M0.granite.clone(); m.color.set(0x9a9ca2); return m; })(),
    pTimber: new THREE.MeshStandardMaterial({ map: env.canvasTex(timberCanvas(), true, 1 / 1.3, 1 / 2.6), color: 0xf6ead8, roughness: 0.74, metalness: 0 }),
    pGranL: (() => { const m = M0.granite.clone(); m.color.setRGB(1.25, 1.26, 1.3); return m; })(),
    pTimberD: new THREE.MeshStandardMaterial({ map: env.canvasTex(timberCanvas(), true, 1 / 1.3, 1 / 2.6), color: 0x7d6548, roughness: 0.85, metalness: 0 }),
    pCore: new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: 0.9, metalness: 0 }),
    /* the glass seen from inside: a dark tint you look out through; the doors' clear glass */
    pTint: new THREE.MeshStandardMaterial({ color: 0x20262a, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.42, envMapIntensity: 0.6, depthWrite: false }),
    pDoorG: new THREE.MeshStandardMaterial({ color: 0x9fb0b8, metalness: 1, roughness: 0.05, transparent: true, opacity: 0.28, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide }),
    /* the rooms' linings, floors and ceilings */
    pLinT: (() => { const m = calm(M0.oak.clone()); m.color.set(0xa9bcc4); m.envMapIntensity = 0.3; return m; })(),
    pFlT: (() => { const m = calm(M0.oak.clone()); m.color.set(0x9aa3a4); m.envMapIntensity = 0.3; return m; })(),
    pLinB: new THREE.MeshStandardMaterial({ color: 0x2c2a28, roughness: 0.92 }),
    pFlB: (() => { const m = calm(M0.oak.clone()); m.color.set(0x5f5a54); m.envMapIntensity = 0.3; return m; })(),
    pFlG: new THREE.MeshStandardMaterial({ color: 0x3c3e41, roughness: 0.2, metalness: 0.2, envMapIntensity: 0.55 }),
    pCeil: new THREE.MeshStandardMaterial({ color: 0x151617, roughness: 0.95 })
  });
  const K = kit(M), KS = kit(M) /* the rooms' own floors, linings and ceilings: out of the sun */, R = rnd(77), Y = Y_;
  doors.length = 0;
  /* a room's shell: floor, ceiling and four lined walls, the one with the door left open for it. r from RM; side: which wall the door is in ('z1' front, 'x1' right); dw: opening width, dh: its height */
  const shell = (r, kw, kf, side, dw, dh, grain, kc = 'pCeil') => {
    const mx = (r.x0 + r.x1) / 2, mz = (r.z0 + r.z1) / 2, lx = r.x1 - r.x0, lz = r.z1 - r.z0, F = RM.F, h = r.c - F;
    KS.box(kf, lx + 0.5, 0.1, lz + 0.5, mx, F - 0.05, mz, grain); KS.box(kc, lx + 0.5, 0.1, lz + 0.5, mx, r.c + 0.05, mz, grain);
    if (!kw) return;
    const wz = (z, op) => { if (!op) return KS.box(kw, lx, h, 0.06, mx, F + h / 2, z, 'y'); const a = r.door[0] - dw / 2, b = r.door[0] + dw / 2; KS.box(kw, a - r.x0, h, 0.06, (r.x0 + a) / 2, F + h / 2, z, 'y'); KS.box(kw, r.x1 - b, h, 0.06, (b + r.x1) / 2, F + h / 2, z, 'y'); KS.box(kw, dw, h - dh, 0.06, r.door[0], F + dh + (h - dh) / 2, z, 'y'); };
    const wx = (x, op) => { if (!op) return KS.box(kw, 0.06, h, lz, x, F + h / 2, mz, 'y'); const a = r.door[1] - dw / 2, b = r.door[1] + dw / 2; KS.box(kw, 0.06, h, a - r.z0, x, F + h / 2, (r.z0 + a) / 2, 'y'); KS.box(kw, 0.06, h, r.z1 - b, x, F + h / 2, (b + r.z1) / 2, 'y'); KS.box(kw, 0.06, h - dh, dw, x, F + dh + (h - dh) / 2, r.door[1], 'y'); };
    wz(r.z0 - 0.03); wz(r.z1 + 0.03, side === 'z1'); wx(r.x0 - 0.03); wx(r.x1 + 0.03, side === 'x1');
  };

  /* ---------- the plinth: dark granite body, lighter flamed top, wide steps along the front and down the right side ---------- */
  K.box('pGranD', 36, 0.8, 27.3, -1, 0.4, -1.05); K.box('pGranL', 35.9, 0.03, 27.2, -1, 0.815, -1.05);
  const TR = 0.44;
  for (let i = 0; i < 4; i++) {
    const h = 0.16 * (i + 1), o = TR * (3 - i) + TR / 2;
    K.box('pGranL', 23, h, TR, -3.5, h / 2, 12.6 + o);                 /* front flight */
    K.box('pGranL', TR, h, 22.6, 17 + o, h / 2, -2.4);             /* side flight */
  }
  K.box('pGranD', 4.2, 0.86, 2.3, -17.1, 0.43, 13.6);                  /* the block that ends the steps on the left */
  K.box('pGranD', 11.2, 0.86, 6.0, 13.6, 0.43, 11.9);                  /* the corner block that carries the sign */
  K.box('pGranD', 2.2, 0.86, 0.9, 18.0, 0.43, -14.2);
  const sg = plaque(env, 'Packages', 2.5, 0.72, { bg: '#6a5034', fg: '#f3e8d2', edge: 0x4a3823, metal: 0.7, rough: 0.4, glow: 0.3, depth: 0.12, size: 0.5 });
  sg.position.set(11.0, 0.86 + 0.42, 14.6); G.add(sg);
  K.box('bronze', 2.3, 0.06, 0.2, 11.0, 0.89, 14.55);

  /* a cube helper: everything is placed on one of the four faces (0 front +z, 1 right +x, 2 back, 3 left), then turned and moved */
  const cube = (cx, cz, s, turn) => {
    const base = new THREE.Matrix4().makeRotationY(turn).setPosition(cx, Y, cz);
    const put = (k, g, f) => { if (f != null) g.applyMatrix4(new THREE.Matrix4().makeRotationY(f * Math.PI / 2)); g.applyMatrix4(base); K.add(k, g); return g; };
    /* w along the face, h up, t thick; u = position along the face, y = centre height, out = distance of the centre outside the face plane */
    const fb = (f, k, w, h, t, u, y, out, grain) => { const b = boxM(w, h, t, grain); b.translate(u, y, s / 2 + out); return put(k, b, f); };
    const bx = (k, w, h, d, x, y, z, grain) => { const b = boxM(w, h, d, grain); b.translate(x, y, z); return put(k, b); };
    return { fb, bx, put };
  };

  /* ---------- 1. the glass cube: 14 m, dark curtain wall in a fine bronze grid ---------- */
  { const s = 14, H = 17.5 /* (49th) the tallest of the three by a clear storey and a half, as the concept has it: the room inside keeps its ceiling, the glass runs on above it */, C = cube(8.5, -7.2, s, 0), bay = 1.75, fl = 3.5;
    /* the panes: mirror-dark from the street, a tint to look out through from the room. The portal is left open in face 1 */
    const pu = 3.3, pw = 2.9, ph = 3.5, pd = 0.5, hin = RM.G.c - Y;
    const pane = (f, u0, u1, y0, y1) => { const g = metreUV(new THREE.PlaneGeometry(u1 - u0, y1 - y0)); g.translate((u0 + u1) / 2, (y0 + y1) / 2, s / 2); C.put('pGlass', g, f);
      if (y0 < hin) { const q = new THREE.PlaneGeometry(u1 - u0, Math.min(y1, hin) - y0); q.rotateY(Math.PI); q.translate((u0 + u1) / 2, (y0 + Math.min(y1, hin)) / 2, s / 2 - 0.02); C.put('pTint', q, f); } };
    for (const f of [0, 2, 3]) pane(f, -s / 2, s / 2, 0, H);
    pane(1, -s / 2, pu - pw / 2, 0, H); pane(1, pu + pw / 2, s / 2, 0, H); pane(1, pu - pw / 2, pu + pw / 2, ph, H);
    { const g = metreUV(new THREE.PlaneGeometry(s, s)); g.rotateX(-Math.PI / 2); g.translate(0, H, 0); C.put('pGlass', g); }
    for (let f = 0; f < 4; f++) {
      for (let i = 0; i <= 8; i++) { const u = -s / 2 + i * bay, edge = i === 0 || i === 8; if (edge) continue; const y0 = f === 1 && i === 6 ? 3.5 : 0; C.fb(f, 'bronze', i === 4 ? 0.075 : 0.055, H - y0, 0.07, u, (H + y0) / 2, 0.035); }   /* the one in the doorway stops over the portal */
      for (let j = 0; j <= 5; j++) C.fb(f, 'bronze', s, j % 5 ? 0.06 : 0.12, 0.08, 0, j === 0 ? 0.06 : j === 5 ? H - 0.06 : j * fl, 0.04);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) C.bx('bronze', 0.1, H, 0.1, sx * (s / 2 + 0.02), H / 2, sz * (s / 2 + 0.02));
    C.bx('bronze', s + 0.2, 0.1, s + 0.2, 0, H + 0.05, 0);
    /* the bronze entrance portal on the right-hand face, towards the back: a pair of tall bronze-framed doors between fixed bronze cheeks */
    const dw = 1.8, dh = 2.7, ck = (pw - 0.16 - dw) / 2;
    C.fb(1, 'pBronze', 0.16, ph, pd, pu - pw / 2, ph / 2, pd / 2 - 0.1); C.fb(1, 'pBronze', 0.16, ph, pd, pu + pw / 2, ph / 2, pd / 2 - 0.1);
    C.fb(1, 'pBronze', pw + 0.16, 0.16, pd, pu, ph, pd / 2 - 0.1);
    for (const sg of [-1, 1]) C.fb(1, 'pBronze', ck, ph - 0.08, 0.08, pu + sg * (dw / 2 + ck / 2), (ph - 0.08) / 2, 0.0, 'y');
    C.fb(1, 'pBronze', dw, ph - 0.08 - dh, 0.08, pu, dh + (ph - 0.08 - dh) / 2, 0.0);
    C.fb(1, 'granite', pw + 0.6, 0.04, 1.3, pu, 0.02, 0.65);
    doors.push(swingDoors(G, { x: 8.5 + s / 2, y: RM.F, z: -7.2 - pu, w: dw - 0.04, h: dh - 0.06, ry: Math.PI / 2, frame: M.pBronze, glass: M.pDoorG, pull: M.brass }));
    shell(RM.G, null, 'pFlG');
  }

  /* ---------- 2. the bronze cube: 10 m, brushed panels with fine shadow joints, narrow slot windows ---------- */
  { const s = 10, C = cube(-3.6, 4.9, s, 0), cols = 8, rows = 3, pw = s / cols, ph = s / rows, J = 0.022, T = 0.05;
    /* slots: [face, column, row, height fraction from top of the panel (1 = full panel), bottom offset] */
    const slots = { '0:0:2': [0.34, 0.25, 2.5], '1:6:2': [0.34, 0.3, 2.5], '0:6:0': [0.4, 0.05, 2.9], '3:2:2': [0.34, 0.3, 2.5], '1:1:0': [0.4, 0.05, 2.7] };
    const panel = (f, w, h, u, y) => { const b = boxM(w, h, T, 'y'), uv = b.attributes.uv, ou = R() * 9, ov = R() * 9; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + ou, uv.getY(i) + ov); b.translate(u, y, s / 2 + T / 2); C.put('pBronze', b, f); };
    for (let f = 0; f < 4; f++) for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const u = -s / 2 + (c + 0.5) * pw, y = (r + 0.5) * ph, sl = slots[f + ':' + c + ':' + r], w = pw - J, h = ph - J;
      if (f === 1 && r === 0 && (c === 3 || c === 4)) continue;      /* the doorway */
      if (!sl) { panel(f, w, h, u, y); continue; }
      const [sw, sb, sh] = sl, y0 = y - h / 2, x0 = u - w / 2;          /* a slot sw wide at the left of the panel, from sb up for sh */
      panel(f, w - sw - 0.1, h, x0 + sw + 0.1 + (w - sw - 0.1) / 2, y); panel(f, 0.1, h, x0 + 0.05, y);
      if (sb > 0.02) panel(f, sw, sb, x0 + 0.1 + sw / 2, y0 + sb / 2);
      if (h - sb - sh > 0.02) panel(f, sw, h - sb - sh, x0 + 0.1 + sw / 2, y0 + sb + sh + (h - sb - sh) / 2);
      C.fb(f, 'glassDark', sw, sh, 0.02, x0 + 0.1 + sw / 2, y0 + sb + sh / 2, -0.06);
      for (const e of [0, 1]) C.fb(f, 'bronze', 0.025, sh, 0.12, x0 + 0.1 + e * sw, y0 + sb + sh / 2, -0.01);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) C.bx('pBronze', 0.11, s, 0.11, sx * (s / 2 + 0.0), s / 2, sz * (s / 2 + 0.0), 'y');
    C.bx('bronze', s + 0.14, 0.07, s + 0.14, 0, s + 0.035, 0);
    /* the doorway in the right-hand face: bronze cheeks and a panel over, a deep dark reveal, glass doors in bronze frames */
    { const dw = 1.7, dh = 2.6, ck = pw - dw / 2 - J / 2;
      for (const sg of [-1, 1]) panel(1, ck, ph - J, sg * (dw / 2 + ck / 2), ph / 2);
      panel(1, dw, ph - J - dh, 0, dh + (ph - J - dh) / 2);
      for (const sg of [-1, 1]) C.fb(1, 'bronze', 0.05, dh, 0.36, sg * (dw / 2 + 0.025), dh / 2, -0.15);
      C.fb(1, 'bronze', dw + 0.1, 0.05, 0.36, 0, dh + 0.025, -0.15); C.fb(1, 'granite', dw + 0.5, 0.04, 0.9, 0, 0.02, 0.4);
      doors.push(swingDoors(G, { x: -3.6 + s / 2 - 0.2, y: RM.F, z: 4.9, w: dw - 0.04, h: dh - 0.04, ry: Math.PI / 2, frame: M.bronze, glass: M.pDoorG, pull: M.brass })); }
    C.bx('pCore', s - 0.2, 0.1, s - 0.2, 0, s - 0.3, 0);
    shell(RM.B, 'pLinB', 'pFlB', 'x1', 1.7, 2.6, 'x');
  }

  /* ---------- 3. the timber cube: 7 m, two storeys, a frame of flat boards filled with slatted screens, boards and openings ---------- */
  { const s = 7, H = 6.9, C = cube(-12.2, 7.1, s, 0), T = 'pTimber', F = 0.34, st = (H - 0.12) / 2;
    C.bx('pCore', s - 0.5, 3.2, s - 0.5, 0, H - 1.7, 0);                 /* the closed upper storey behind its screens */
    const DW = 1.4, DH = 2.3;
    C.bx(T, s + 0.1, 0.1, s + 0.1, 0, H + 0.13, 0, 'x');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) C.bx(T, F, H, F, sx * (s / 2 - F / 2), H / 2 + 0.12, sz * (s / 2 - F / 2), 'y');
    /* per face, per storey (0 ground, 1 upper), three bays: S slats, B boards, O opening, W boards with a square window, D door */
    const plan = [[['S', 'R', 'B'], ['W', 'S', 'S']], [['B', 'S', 'B'], ['O', 'S', 'S']], [['S', 'B', 'S'], ['S', 'S', 'B']], [['B', 'S', 'S'], ['S', 'W', 'S']]];
    for (let f = 0; f < 4; f++) {
      for (const y of [0.12 + F / 2, 0.12 + st, H + 0.12 - F / 2 + 0.0]) {
        if (f === 0 && y < 1) { const l = (s - 2 * F - DW) / 2; for (const sg of [-1, 1]) C.fb(f, T, l, F, 0.3, sg * (DW / 2 + l / 2), y, -0.16, 'x'); continue; }   /* the sill beam stops at the door */
        C.fb(f, T, s - 2 * F, y > 1 && y < H - 1 ? 0.42 : F, 0.3, 0, y, -0.16, 'x'); }
      const bw = (s - 2 * F) / 3;
      for (let lv = 0; lv < 2; lv++) for (let b = 0; b < 3; b++) {
        const kind = plan[f][lv][b], u = -s / 2 + F + (b + 0.5) * bw, y0 = lv ? 0.12 + st + 0.21 : 0.12 + F, y1 = lv ? H + 0.12 - F : 0.12 + st - 0.21, h = y1 - y0, yc = (y0 + y1) / 2;
        if (b) C.fb(f, T, 0.12, h, 0.24, u - bw / 2, yc, -0.14, 'y');
        if (kind === 'S') { const n = Math.floor((bw - 0.14) / 0.15); for (let i = 0; i < n; i++) C.fb(f, T, 0.07, h, 0.1, u - (n - 1) * 0.075 + i * 0.15, yc, -0.06, 'y'); C.fb(f, T, bw - 0.12, 0.08, 0.05, u, yc + h * 0.18, -0.13, 'x'); C.fb(f, 'pTimberD', bw, h, 0.03, u, yc, -0.3, 'y'); }
        else if (kind === 'R') { /* the real door: boards beside and over it, a pair of glazed leaves in black steel */
          const side = (bw - 0.12 - DW) / 2, top = 0.05 + DH;
          for (const sg of [-1, 1]) { C.fb(f, T, side, y1 - 0.05, 0.045, u + sg * (DW / 2 + side / 2), (y1 + 0.05) / 2, -0.06, 'y'); C.fb(f, T, 0.06, DH, 0.3, u + sg * (DW / 2 + 0.03), 0.05 + DH / 2, -0.2, 'y'); }
          C.fb(f, T, DW, y1 - top, 0.045, u, (y1 + top) / 2, -0.06, 'y'); C.fb(f, T, DW + 0.12, 0.06, 0.3, u, top + 0.03, -0.2, 'x');
          doors.push(swingDoors(G, { x: -12.2 + u, y: RM.F, z: 7.1 + s / 2 - 0.2, w: DW - 0.04, h: DH - 0.04, ry: 0, frame: M.black, glass: M.pDoorG, pull: M.alu })); }
        else if (kind === 'B') { const n = 6, w = (bw - 0.12) / n; for (let i = 0; i < n; i++) C.fb(f, T, w - 0.012, h, 0.045, u - (bw - 0.12) / 2 + (i + 0.5) * w, yc, -0.06 - (i % 2) * 0.004, 'y'); }
        else if (kind === 'W') { const ww = 1.05, wy = yc + 0.35, side = (bw - 0.12 - ww) / 2;
          for (const sgn of [-1, 1]) C.fb(f, T, side, h, 0.045, u + sgn * (ww / 2 + side / 2), yc, -0.06, 'y');
          C.fb(f, T, ww, y1 - wy - ww / 2, 0.045, u, (y1 + wy + ww / 2) / 2, -0.06, 'y'); C.fb(f, T, ww, wy - ww / 2 - y0, 0.045, u, (y0 + wy - ww / 2) / 2, -0.06, 'y');
          C.fb(f, 'glassDark', ww, ww, 0.02, u, wy, -0.2); for (const sgn of [-1, 1]) { C.fb(f, T, 0.05, ww, 0.2, u + sgn * (ww / 2 - 0.025), wy, -0.12, 'y'); C.fb(f, T, ww, 0.05, 0.2, u, wy + sgn * (ww / 2 - 0.025), -0.12, 'x'); } }
        else { /* O, D: a dark glazed opening set back in the frame */
          C.fb(f, 'pTimberD', bw - 0.12, h, 0.03, u, yc, -0.3, 'y'); C.fb(f, 'glassDark', 0.95, kind === 'D' ? 2.2 : h - 0.9, 0.02, u + 0.3, kind === 'D' ? y0 + 1.1 : yc - 0.1, -0.27);
          for (const e of [-1, 1]) C.fb(f, T, 0.05, kind === 'D' ? 2.2 : h - 0.9, 0.08, u + 0.3 + e * 0.5, kind === 'D' ? y0 + 1.1 : yc - 0.1, -0.24, 'y'); }
      }
    }
    shell(RM.T, 'pLinT', 'pFlT', 'z1', DW, DH, 'x', 'pLinT');
  }

  /* ---------- the ground around it ---------- */
  planter(K, -20.1, 0, 10.5, 1.5, 3.0, 0.6, 5, 'wall', 5.5);
  tree(K, -20.1, 0, 2.5, 6.5, 9); K.box('dark', 1.3, 0.03, 1.3, -20.1, 0.015, 2.5);
  lamp(K, -20.2, 0, 14.3, 5.2, 0); for (const x of [-18.4, -16.6]) bollard(K, x, 0, 14.6, 0.95);
  K.done(G);
  for (const m of KS.done(G)) { m.castShadow = false; m.receiveShadow = false; }
  return { x: 1, y: 6, z: 0 };
}
