/* Mind Curator World — Packages: three cubes of rising size on one granite plinth — pale timber, brushed bronze, dark glass */
import { THREE, TAU, V, boxM, kit, plaque, tree, planter, bollard, lamp, rnd } from '../kit.js';

export const plot = { w: 42, d: 30 };

/* brushed bronze: fine vertical brushing over a slow cloudy patina */
function bronzeCanvas() {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = rnd(4127);
  g.fillStyle = '#8a6a42'; g.fillRect(0, 0, N, N);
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
  g.fillStyle = '#c8a67e'; g.fillRect(0, 0, N, N);
  for (let x = 0; x < N; x++) { const a = (R() - 0.5) * 0.2; g.fillStyle = a > 0 ? 'rgba(246,232,208,' + a + ')' : 'rgba(150,112,72,' + (-a) + ')'; g.fillRect(x, 0, 1, N); }
  for (let i = 0; i < 70; i++) { const x = R() * N, w = 2 + R() * 9; g.fillStyle = 'rgba(176,128,72,' + (0.05 + R() * 0.12) + ')'; g.fillRect(x, 0, w, N); }
  for (let i = 0; i < 5; i++) { const x = R() * N, y = R() * N; g.fillStyle = 'rgba(120,78,40,0.5)'; g.beginPath(); g.ellipse(x, y, 4, 7, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(150,104,56,0.3)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 8, 16, 0, 0, TAU); g.stroke(); }
  return c;
}

export default async function ({ env, manager, M: M0 }, G) {
  const paneN = M0.glassD.normalMap.clone(); paneN.repeat.set(1 / (4 * 1.75), 1 / (4 * 3.5)); paneN.needsUpdate = true;
  const M = Object.assign({}, M0, {
    pBronze: new THREE.MeshStandardMaterial({ map: env.canvasTex(bronzeCanvas(), true, 1 / 3.7), color: 0xe6d2b0, metalness: 0.62, roughness: 0.55, envMapIntensity: 1.0 }),
    pGlass: new THREE.MeshStandardMaterial({ color: 0x585a5c, metalness: 1, roughness: 0.04, envMapIntensity: 1.25, normalMap: paneN, normalScale: new THREE.Vector2(0.3, 0.3) }),
    pGranD: (() => { const m = M0.granite.clone(); m.color.set(0x9a9ca2); return m; })(),
    pTimber: new THREE.MeshStandardMaterial({ map: env.canvasTex(timberCanvas(), true, 1 / 1.3, 1 / 2.6), color: 0xf4e2c8, roughness: 0.74, metalness: 0 }),
    pGranL: (() => { const m = M0.granite.clone(); m.color.setRGB(1.25, 1.26, 1.3); return m; })(),
    pTimberD: new THREE.MeshStandardMaterial({ map: env.canvasTex(timberCanvas(), true, 1 / 1.3, 1 / 2.6), color: 0x7d6548, roughness: 0.85, metalness: 0 }),
    pCore: new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: 0.9, metalness: 0 })
  });
  const K = kit(M), R = rnd(77), Y = 0.83;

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
  { const s = 14, C = cube(8.5, -7.2, s, 0), bay = 1.75, fl = 3.5;
    C.bx('pGlass', s, s, s, 0, s / 2, 0);
    for (let f = 0; f < 4; f++) {
      for (let i = 0; i <= 8; i++) { const u = -s / 2 + i * bay, edge = i === 0 || i === 8; if (!edge) C.fb(f, 'bronze', i === 4 ? 0.075 : 0.055, s, 0.07, u, s / 2, 0.035); }
      for (let j = 0; j <= 4; j++) C.fb(f, 'bronze', s, j % 4 ? 0.06 : 0.12, 0.08, 0, j === 0 ? 0.06 : j === 4 ? s - 0.06 : j * fl, 0.04);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) C.bx('bronze', 0.1, s, 0.1, sx * (s / 2 + 0.02), s / 2, sz * (s / 2 + 0.02));
    C.bx('bronze', s + 0.2, 0.1, s + 0.2, 0, s + 0.05, 0);
    C.bx('pCore', s - 0.3, 0.3, s - 0.3, 0, -0.1, 0);
    /* the bronze entrance portal on the right-hand face, towards the back */
    const pu = 3.3, pw = 2.9, ph = 3.5, pd = 0.7;
    C.fb(1, 'pBronze', 0.16, ph, pd, pu - pw / 2, ph / 2, pd / 2); C.fb(1, 'pBronze', 0.16, ph, pd, pu + pw / 2, ph / 2, pd / 2);
    C.fb(1, 'pBronze', pw + 0.16, 0.16, pd, pu, ph, pd / 2); C.fb(1, 'pBronze', pw, ph, 0.06, pu, ph / 2, 0.1);
    C.fb(1, 'glassDark', pw - 1.0, ph - 0.7, 0.05, pu, (ph - 0.7) / 2 + 0.05, 0.16); C.fb(1, 'bronze', 0.04, ph - 0.7, 0.07, pu, (ph - 0.7) / 2 + 0.05, 0.17);
    for (const d of [-0.12, 0.12]) C.fb(1, 'brass', 0.035, 1.3, 0.05, pu + d, 1.25, 0.24);
    C.fb(1, 'granite', pw + 0.6, 0.04, 1.3, pu, 0.02, 0.65);
  }

  /* ---------- 2. the bronze cube: 10 m, brushed panels with fine shadow joints, narrow slot windows ---------- */
  { const s = 10, C = cube(-0.6, 2.6, s, -0.16), cols = 8, rows = 3, pw = s / cols, ph = s / rows, J = 0.022, T = 0.05;
    C.bx('pCore', s - 0.02, s - 0.02, s - 0.02, 0, s / 2, 0);
    /* slots: [face, column, row, height fraction from top of the panel (1 = full panel), bottom offset] */
    const slots = { '0:0:2': [0.34, 0.25, 2.5], '1:6:2': [0.34, 0.3, 2.5], '0:6:0': [0.4, 0.05, 2.9], '3:2:2': [0.34, 0.3, 2.5], '1:1:0': [0.4, 0.05, 2.7] };
    const panel = (f, w, h, u, y) => { const b = boxM(w, h, T, 'y'), uv = b.attributes.uv, ou = R() * 9, ov = R() * 9; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + ou, uv.getY(i) + ov); b.translate(u, y, s / 2 + T / 2); C.put('pBronze', b, f); };
    for (let f = 0; f < 4; f++) for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const u = -s / 2 + (c + 0.5) * pw, y = (r + 0.5) * ph, sl = slots[f + ':' + c + ':' + r], w = pw - J, h = ph - J;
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
    C.bx('pCore', s - 0.3, 0.2, s - 0.3, 0, -0.08, 0);
  }

  /* ---------- 3. the timber cube: 7 m, two storeys, a frame of flat boards filled with slatted screens, boards and openings ---------- */
  { const s = 7, H = 6.9, C = cube(-7.9, 7.7, s, -0.34), T = 'pTimber', F = 0.34, st = (H - 0.12) / 2;
    C.bx('pCore', s - 0.5, H - 0.1, s - 0.5, 0, H / 2 + 0.1, 0); C.bx('pCore', s - 0.4, 0.22, s - 0.4, 0, 0.0, 0);
    C.bx(T, s + 0.1, 0.1, s + 0.1, 0, H + 0.13, 0, 'x');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) C.bx(T, F, H, F, sx * (s / 2 - F / 2), H / 2 + 0.12, sz * (s / 2 - F / 2), 'y');
    /* per face, per storey (0 ground, 1 upper), three bays: S slats, B boards, O opening, W boards with a square window, D door */
    const plan = [[['S', 'O', 'B'], ['W', 'S', 'S']], [['B', 'S', 'D'], ['O', 'S', 'S']], [['S', 'B', 'S'], ['S', 'S', 'B']], [['B', 'S', 'S'], ['S', 'W', 'S']]];
    for (let f = 0; f < 4; f++) {
      for (const y of [0.12 + F / 2, 0.12 + st, H + 0.12 - F / 2 + 0.0]) C.fb(f, T, s - 2 * F, y > 1 && y < H - 1 ? 0.42 : F, 0.3, 0, y, -0.16, 'x');
      const bw = (s - 2 * F) / 3;
      for (let lv = 0; lv < 2; lv++) for (let b = 0; b < 3; b++) {
        const kind = plan[f][lv][b], u = -s / 2 + F + (b + 0.5) * bw, y0 = lv ? 0.12 + st + 0.21 : 0.12 + F, y1 = lv ? H + 0.12 - F : 0.12 + st - 0.21, h = y1 - y0, yc = (y0 + y1) / 2;
        if (b) C.fb(f, T, 0.12, h, 0.24, u - bw / 2, yc, -0.14, 'y');
        if (kind === 'S') { const n = Math.floor((bw - 0.14) / 0.15); for (let i = 0; i < n; i++) C.fb(f, T, 0.07, h, 0.1, u - (n - 1) * 0.075 + i * 0.15, yc, -0.06, 'y'); C.fb(f, T, bw - 0.12, 0.08, 0.05, u, yc + h * 0.18, -0.13, 'x'); C.fb(f, 'pTimberD', bw, h, 0.03, u, yc, -0.3, 'y'); }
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
  }

  /* ---------- the ground around it ---------- */
  planter(K, -20.1, 0, 10.5, 1.5, 3.0, 0.6, 5, 'wall', 5.5);
  tree(K, -20.1, 0, 2.5, 6.5, 9); K.box('dark', 1.3, 0.03, 1.3, -20.1, 0.015, 2.5);
  lamp(K, -20.2, 0, 14.3, 5.2, 0); for (const x of [-18.4, -16.6]) bollard(K, x, 0, 14.6, 0.95);
  K.done(G);
  return { x: 1, y: 6, z: 0 };
}
