/* Mind Curator World — inside Build: four rooms up a steel stair, each one a part of "phone first, then every screen".
   Ground: the workshop cafe behind the shopfront: a service counter, a long shared table, a corner to sit, the step on the wall.
   Level 1 (dark module): the phone room: five of the studio's sites at phone size on the back wall, a bench to try them at.
   Level 2 (orange module): the workroom: a long desk with three screens, the five things every build is, a table to talk at.
   Level 3 (dark module): every screen: one site at three sizes, two sofas, a seat at the glass; doors to the deck and the terrace.
   Outside: tables on the level-2 balcony and under the pergola. Same local metres as js/lm/build.js (whose x is drawn at SX). */
import * as THREE from 'three';
import { kit, V, screen, workScreen, workImg, workItems, cover } from '../kit.js?v=217';
import { furniture, board, FONT, cloth } from '../inkit.js?v=217';
import { SX, LV } from '../lm/build.js?v=217';
import { ledScreen } from '../led.js?v=217';

export default async function ({ env, manager, M: M0 }, host) {
  const G = new THREE.Group(), seats = [], own = [];
  const mk = (m) => { own.push(m); return m; }, std = (o) => mk(new THREE.MeshStandardMaterial(o));
  const tint = (m, c, e, q) => { const k = m.clone(); k.color.set(c); k.envMapIntensity = e; Object.assign(k, q || {}); return mk(k); };
  const M = Object.assign({}, M0, {
    ply: tint(M0.oak, 0x8f9a9c, 0.3), birch: tint(M0.oak, 0xb4c0c4, 0.3), top: tint(M0.granite, 0x3a3b3e, 0.5, { roughness: 0.35, roughnessMap: null }),
    felt: cloth(std({ color: 0x5d6064, roughness: 0.96 })), hide: std({ color: 0x7a6250, roughness: 0.72 }), rug: std({ color: 0x4c4a47, roughness: 1 }), rugL: std({ color: 0x6a6660, roughness: 1 }),
    steel: tint(M0.black, 0x17181b, 0.25), gap: std({ color: 0x0c0c0d, roughness: 1 }), cup: std({ color: 0xe9e6df, roughness: 0.5 }),
    shade: std({ color: 0x1a1a1b, emissive: 0xffd2a0, emissiveIntensity: 0.9, roughness: 0.6 }), lamp: mk(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 1.9, 1.4) }))
  });
  const K = kit(M), F = furniture(K, seats, { fabric: 'felt', base: 'steel', wood: 'birch', leg: 'steel', hide: 'hide' });
  const X = (p) => p * SX, Y0 = LV.Y0, y1 = LV.y1, y2 = y1 + LV.H, y3 = y2 + LV.H, PI = Math.PI;
  const hang = (s, x, y, z, ry) => { s.position.set(x, y, z); s.rotation.y = ry || 0; s.userData.ghost = true; G.add(s); return s; };
  /* a picture on a wall with its black frame: n = the way it faces as [nx, nz] */
  const framed = (s, w, h, x, y, z, ry) => { const nx = Math.sin(ry), nz = Math.cos(ry); hang(s, x + nx * 0.03, y, z + nz * 0.03, ry); Math.abs(nz) > 0.5 ? K.box('steel', w + 0.08, h + 0.08, 0.04, x, y, z) : K.box('steel', 0.04, h + 0.08, w + 0.08, x, y, z); };
  /* light that falls: a soft pool laid on a floor or table, a scallop washed down a wall */
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,214,170,1)'); r.addColorStop(0.5, 'rgba(255,200,150,0.35)'); r.addColorStop(1, 'rgba(255,190,140,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const glowM = mk(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.2, toneMapped: false }));
  const lights = new THREE.Group(); lights.userData.ghost = true; lights.userData.fuse = true;   /* its pools and washes are one mesh once the room stands (js/places.js) */ G.add(lights);
  const pool = (x, y, z, w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), glowM); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.renderOrder = 2; lights.add(m); };
  const wash = (x, y, z, w, h, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glowM); m.rotation.y = ry || 0; m.position.set(x, y, z); m.renderOrder = 2; lights.add(m); };
  /* a pendant: a spun shade on a cord with a lit disc inside */
  const pendant = (x, yTop, z, drop, r = 0.17) => { K.cyl('steel', 0.006, 0.006, drop, x, yTop - drop / 2, z, 6); K.cyl('shade', 0.05, r, 0.2, x, yTop - drop - 0.1, z, 24); K.cyl('lamp', r * 0.8, r * 0.8, 0.01, x, yTop - drop - 0.195, z, 20); };
  /* a spot on a ceiling track */
  const spot = (x, y, z) => { K.cyl('steel', 0.045, 0.045, 0.14, x, y - 0.1, z, 14); K.cyl('lamp', 0.036, 0.036, 0.01, x, y - 0.172, z, 12); };
  const skirtX = (x0, x1, y, z) => K.box('steel', x1 - x0, 0.09, 0.016, (x0 + x1) / 2, y + 0.045, z), skirtZ = (z0, z1, y, x) => K.box('steel', 0.016, 0.09, z1 - z0, x, y + 0.045, (z0 + z1) / 2);
  /* a wall of boards with shadow gaps, on the plane z = c (facing +z) between x0 and x1 */
  const panelled = (k, x0, x1, ya, yb, z, pw = 1.05) => { const n = Math.max(1, Math.round((x1 - x0) / pw)), w = (x1 - x0) / n; K.box('gap', x1 - x0, yb - ya, 0.01, (x0 + x1) / 2, (ya + yb) / 2, z);
    for (let i = 0; i < n; i++) K.box(k, w - 0.014, yb - ya - 0.014, 0.03, x0 + w * (i + 0.5), (ya + yb) / 2, z + 0.018, 'y'); K.box('steel', x1 - x0, 0.025, 0.05, (x0 + x1) / 2, yb + 0.012, z + 0.02); };
  const MC = window.MC || {}, S = (MC.STEPS || [])[3] || {}, work = workItems();
  const text = (w, h, draw, o) => screen(env, w, h, draw, Object.assign({ px: 1200, glow: 0.7 }, o || {}));

  /* ================= ground: the workshop cafe (x -5.49..2.95, z -4.2..3.3, floor 0.49, ceiling 4.65) ================= */
  { const fy = Y0 + 0.04, cy = y1 - 0.33, xl = X(-6.7), xr = X(3.6), zb = -4.2;
    /* the back wall: birch boards to door height, the step on them, a line of the five words above, concrete over */
    panelled('birch', xl + 0.02, 0.95, fy + 0.09, fy + 2.6, zb + 0.012); skirtX(xl, 0.95, fy, zb + 0.05); skirtZ(zb, 0.1, fy, xl + 0.01); skirtZ(zb, 3.05, fy, xr - 0.01);
    framed(board(env, 'step', 3.0, 1.5, { tone: 'build', i: 3 }), 3.0, 1.5, -3.55, fy + 1.5, zb + 0.07, 0);
    hang(ledScreen(env, { name: 'build-cafe', w: 2.0, h: 1.125, src: 'assets/video/kapiloka-coffee.mp4', range: 8, bezel: 0.05 }), -0.45, fy + 1.5, zb + 0.17, 0);
    hang(text(6.2, 0.34, (g, W, H) => { g.fillStyle = (() => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#16324e'); gr.addColorStop(0.55, '#0d1d30'); gr.addColorStop(1, '#2b1c0e'); return gr; })(); g.fillRect(0, 0, W, H); g.fillStyle = '#ff7d1f'; g.fillRect(0, 0, W * 0.34, Math.max(2, H * 0.008)); g.fillStyle = '#f2f0ea'; g.font = FONT(400, H * 0.36); g.textBaseline = 'middle'; const st = S.stops || []; st.forEach((t, i) => { g.textAlign = 'center'; g.fillText(t.toUpperCase(), W * (i + 0.5) / st.length, H / 2); }); g.fillStyle = '#ff7d1f'; for (let i = 1; i < st.length; i++) g.fillRect(W * i / st.length - 1, H * 0.3, 2, H * 0.4); }, { px: 2048, glow: 0.6 }), -2.25, fy + 3.0, zb + 0.03, 0);
    /* a track of spots washing the boards */
    K.box('steel', 6.2, 0.03, 0.04, -2.25, cy - 0.015, zb + 1.0); for (let x = -5.0; x <= 0.6; x += 1.1) { spot(x, cy - 0.03, zb + 1.0); wash(x, fy + 1.9, zb + 0.06, 1.5, 2.6, 0); }
    /* steel beams under the slab, running front to back */
    for (const x of [-4.6, -2.9, -1.2, 0.5, 2.2]) { K.box('steel', 0.1, 0.2, 7.4, x, cy - 0.1, -0.45); K.box('steel', 0.2, 0.012, 7.4, x, cy - 0.206, -0.45); }

    /* the corner to sit: a sofa on the left wall, two chairs across a low table, a rug, the facts over the sofa */
    K.box('rug', 3.3, 0.014, 2.9, -3.75, fy + 0.007, -2.8);
    F.sofa(-4.95, fy, -2.8, 2.3, PI / 2); F.chair(-2.75, fy, -3.35, -PI / 2); F.chair(-2.75, fy, -2.25, -PI / 2); F.low(-3.85, fy, -2.8, 0.7, 1.3);
    framed(board(env, 'facts', 2.3, 1.25, { tone: 'build', from: 1, n: 3, px: 1100 }), 2.3, 1.25, xl + 0.05, fy + 1.95, -2.8, PI / 2);
    pendant(-3.85, cy, -2.8, 1.75, 0.26); pool(-3.85, fy + 0.4, -2.8, 2.2, 2.2);

    /* the counter: birch front on a black plinth, a dark stone top, the working side against the service core */
    { const cx = 1.45, z0 = -3.5, z1 = 0.3;
      K.box('steel', 0.56, 0.1, z1 - z0 - 0.04, cx, fy + 0.05, (z0 + z1) / 2); K.box('gap', 0.6, 0.94, z1 - z0, cx, fy + 0.57, (z0 + z1) / 2);
      for (let z = z0 + 0.06; z < z1; z += 0.12) K.box('birch', 0.03, 0.92, 0.09, cx - 0.31, fy + 0.57, z + 0.045, 'y');
      K.rbox('top', 0.74, 0.05, z1 - z0 + 0.1, cx - 0.03, fy + 1.065, (z0 + z1) / 2, 0.012); K.box('birch', 0.6, 0.94, 0.03, cx, fy + 0.57, z1 + 0.015, 'y');
      /* on it: the machine, cups, a glass case */
      /* the machine, the grill and the oven stand on the back bar: they are made with the people who work them (js/npc/at/build.js) */
      for (let i = 0; i < 6; i++) K.cyl('cup', 0.04, 0.03, 0.07, cx + 0.14 - (i % 2) * 0.1, fy + 1.125, z0 + 1.25 + Math.floor(i / 2) * 0.11, 12);
      K.box('glassClear', 0.4, 0.3, 0.9, cx - 0.05, fy + 1.24, -0.55); K.box('steel', 0.42, 0.012, 0.92, cx - 0.05, fy + 1.396, -0.55);
      /* the back bar on the core wall: a low cupboard, two shelves on steel brackets */
      const bx = xr - 0.24; K.box('ply', 0.44, 0.88, 3.7, bx, fy + 0.44, -2.1, 'z'); K.box('top', 0.48, 0.035, 3.74, bx - 0.01, fy + 0.9, -2.1); K.box('steel', 0.4, 0.08, 3.66, bx, fy + 0.04, -2.1);
      for (const y of [1.5, 1.95]) { K.box('birch', 0.26, 0.035, 3.5, xr - 0.15, fy + y, -2.1, 'z'); for (const z of [-3.6, -2.1, -0.6]) K.box('steel', 0.24, 0.1, 0.012, xr - 0.14, fy + y - 0.06, z); }
      for (let i = 0; i < 9; i++) { K.cyl('cup', 0.04, 0.03, 0.07, xr - 0.16, fy + 1.555, -3.5 + i * 0.16, 12); K.cyl('steel', 0.035, 0.035, 0.22, xr - 0.16, fy + 2.08, -1.9 + i * 0.17, 12); }
      for (const z of [-2.9, -1.6, -0.3]) { pendant(cx - 0.05, cy, z, 1.95, 0.13); pool(cx - 0.05, fy + 1.1, z, 0.9, 0.9); }
      skirtX(1.2, xr, fy, zb + 0.05); }

    /* the long shared table: six chairs, three shades */
    F.table(-1.7, fy, 0.05, 2.5, 0.92);
    for (const x of [-2.35, -1.05]) { F.seat(x, fy, -0.7, 0); F.seat(x, fy, 0.8, PI); }
    for (const x of [-2.5, -1.7, -0.9]) pendant(x, cy, 0.05, 2.0, 0.2);
    pool(-1.7, fy + 0.76, 0.05, 3.0, 1.5);
    K.box('rugL', 3.2, 0.012, 2.5, -1.7, fy + 0.006, 0.05);
    /* two small tables at the glass */
    for (const x of [-4.25, 1.45]) { K.rbox('birch', 0.7, 0.04, 0.7, x, fy + 0.74, 2.2, 0.015); K.cyl('steel', 0.03, 0.03, 0.72, x, fy + 0.36, 2.2, 10); K.cyl('steel', 0.22, 0.22, 0.02, x, fy + 0.01, 2.2, 18); F.seat(x - 0.66, fy, 2.2, PI / 2); F.seat(x + 0.66, fy, 2.2, -PI / 2); pool(x, fy + 0.765, 2.2, 1.1, 1.1); }
  }

  /* ================= level 1: the phone room (x 1.14..5.60, z -4.03..1.43) ================= */
  { const fy = y1 + 0.176, cy = y1 + 3.1, x0 = X(1.39), x1 = X(6.83), zb = -4.03, cx = (x0 + x1) / 2;
    /* five phones on the back wall, each one of the studio's live sites, on a rail with a shelf under */
    K.box('gap', x1 - x0 - 0.5, 1.5, 0.02, cx, fy + 1.5, zb + 0.03); K.box('birch', x1 - x0 - 0.5, 0.04, 0.26, cx, fy + 0.86, zb + 0.15, 'x'); for (const x of [x0 + 0.6, cx, x1 - 0.6]) K.box('steel', 0.012, 0.14, 0.22, x, fy + 0.78, zb + 0.13);
    const ims = await Promise.all([0, 1, 2, 3, 4].map((i) => workImg(i + 2, manager)));
    ims.forEach((im, i) => { const x = cx + (i - 2) * 0.78, it = work[(i + 2) % Math.max(1, work.length)];
      K.rbox('steel', 0.5, 1.02, 0.035, x, fy + 1.55, zb + 0.06, 0.05);
      hang(screen(env, 0.44, 0.95, (g, W, H) => { g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, W, H); cover(g, im, 0, H * 0.06, W, H * 0.8); g.fillStyle = '#111317'; g.font = FONT(600, H * 0.026); g.textBaseline = 'middle'; g.fillText('9:41', W * 0.08, H * 0.03); g.font = FONT(500, H * 0.034); g.fillText(it ? it.title : '', W * 0.07, H * 0.905, W * 0.86); g.fillStyle = '#8d939d'; g.fillRect(W * 0.36, H * 0.965, W * 0.28, H * 0.008); }, { px: 420, glow: 0.8 }), x, fy + 1.55, zb + 0.082, 0);
      spot(x, cy - 0.02, zb + 0.9); });
    K.box('steel', x1 - x0 - 0.8, 0.03, 0.04, cx, cy - 0.015, zb + 0.9); wash(cx, fy + 1.6, zb + 0.09, x1 - x0, 2.6, 0);
    /* the headline on the left wall */
    framed(text(2.7, 1.5, (g, W, H) => { const u = H / 100; g.fillStyle = (() => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#16324e'); gr.addColorStop(0.55, '#0d1d30'); gr.addColorStop(1, '#2b1c0e'); return gr; })(); g.fillRect(0, 0, W, H); g.fillStyle = '#ff7d1f'; g.fillRect(0, 0, W * 0.34, Math.max(2, H * 0.008)); g.fillStyle = '#ff7d1f'; g.font = FONT(400, 5 * u); g.fillText('STEP 04  ·  ' + (S.nick || '').toUpperCase(), 7 * u, 13 * u); g.fillStyle = '#f2f0ea'; g.font = FONT(300, 15.5 * u); (S.headline || []).forEach((t, i) => g.fillText(t, 6.4 * u, 31 * u + i * 15.4 * u, W - 13 * u)); }), 2.7, 1.5, x0 + 0.03, fy + 1.5, -1.6, PI / 2);
    /* a bench to try them at: a long table, a bench either side, three phones on stands */
    K.box('rug', 3.0, 0.014, 2.5, cx + 0.3, fy + 0.007, -1.35);
    F.table(cx + 0.3, fy, -1.35, 2.4, 0.8); F.bench(cx + 0.3, fy, -2.1, 2.2, 0); F.bench(cx + 0.3, fy, -0.6, 2.2, PI);
    for (const dx of [-0.75, 0, 0.75]) { const g = new THREE.BoxGeometry(0.075, 0.155, 0.009); g.rotateX(-0.35); g.translate(cx + 0.3 + dx, fy + 0.82, -1.35); K.add('steel', g); K.box('birch', 0.1, 0.02, 0.08, cx + 0.3 + dx, fy + 0.75, -1.37); }
    for (const dx of [-0.6, 0.6]) pendant(cx + 0.3 + dx, cy, -1.35, 0.85, 0.2); pool(cx + 0.3, fy + 0.76, -1.35, 2.8, 1.3);
    /* a seat in the side window */
    F.bench(x1 - 0.42, fy, 0.1, 1.7, -PI / 2);
    skirtX(x0, x1, fy, zb + 0.02); skirtZ(zb, 1.4, fy, x0 + 0.02);
  }

  /* ================= level 2: the workroom (x -0.84..5.27, z -3.03..2.63) ================= */
  { const fy = y2 + 0.176, cy = y2 + 3.1, x0 = X(-1.03), x1 = X(6.43), zb = -3.03;
    /* a long desk on the back wall: three screens of live work, three chairs, a shelf over */
    const dx0 = 0.25, dx1 = 4.75, dm = (dx0 + dx1) / 2;
    K.rbox('birch', dx1 - dx0, 0.04, 0.72, dm, fy + 0.73, zb + 0.4, 0.012); for (const x of [dx0 + 0.05, dm, dx1 - 0.05]) K.box('steel', 0.04, 0.71, 0.6, x, fy + 0.355, zb + 0.38);
    K.box('birch', dx1 - dx0, 0.035, 0.24, dm, fy + 1.75, zb + 0.15, 'x'); K.box('lamp', dx1 - dx0 - 0.2, 0.012, 0.02, dm, fy + 1.728, zb + 0.24); wash(dm, fy + 1.25, zb + 0.05, dx1 - dx0 + 0.6, 1.3, 0);
    for (let i = 0; i < 3; i++) { const x = dx0 + 0.75 + i * 1.5; hang(await workScreen(env, manager, 6 + i, 0.72, 0.43, { tone: 'build', px: 640, caption: false }), x, fy + 1.1, zb + 0.34, 0);
      K.box('steel', 0.75, 0.46, 0.02, x, fy + 1.1, zb + 0.325); K.box('steel', 0.05, 0.3, 0.03, x, fy + 0.9, zb + 0.3); K.box('steel', 0.24, 0.012, 0.16, x, fy + 0.756, zb + 0.3); K.box('gap', 0.42, 0.012, 0.14, x, fy + 0.756, zb + 0.6);
      F.seat(x, fy, zb + 1.05, PI); }
    for (let i = 0; i < 7; i++) K.box(i % 3 ? 'gap' : 'birch', 0.035 + (i % 2) * 0.02, 0.24, 0.17, dx0 + 0.3 + i * 0.06, fy + 1.89, zb + 0.14);
    /* the five things on the left wall */
    framed(text(2.9, 1.35, (g, W, H) => { const u = H / 100, st = S.stops || []; g.fillStyle = '#eeece6'; g.fillRect(0, 0, W, H); g.fillStyle = '#5a5e66'; g.font = FONT(500, 4.6 * u); g.fillText((S.aboutHead || ''), 6 * u, 12 * u, W - 12 * u);
      st.forEach((t, i) => { const y = 27 * u + i * 14.2 * u; g.fillStyle = '#cfccc4'; g.fillRect(6 * u, y - 9.4 * u, W - 12 * u, Math.max(1, 0.3 * u)); g.fillStyle = '#b08a4e'; g.font = FONT(400, 4.6 * u); g.fillText('0' + (i + 1), 6 * u, y); g.fillStyle = '#111317'; g.font = FONT(300, 10 * u); g.fillText(t, 20 * u, y + 0.6 * u); }); }), 2.9, 1.35, x0 + 0.03, fy + 1.5, -0.6, PI / 2);
    /* a table to talk at, a rug under it */
    K.box('rugL', 2.3, 0.014, 2.6, 0.45, fy + 0.007, 0.35);
    F.table(0.45, fy, 0.35, 0.8, 1.7); for (const z of [-0.1, 0.8]) { F.seat(-0.22, fy, z, PI / 2); F.seat(1.12, fy, z, -PI / 2); }
    pendant(0.45, cy, 0.35, 0.95, 0.28); pool(0.45, fy + 0.76, 0.35, 1.6, 2.2);
    /* two chairs at the side window */
    F.chair(4.55, fy, -0.75, 0); F.chair(4.55, fy, 0.95, PI); F.low(4.55, fy, 0.1, 0.6, 0.6); pool(4.55, fy + 0.4, 0.1, 1.4, 1.4);
    skirtX(x0, x1, fy, zb + 0.02); skirtZ(zb, 2.6, fy, x0 + 0.02);
  }

  /* ================= level 3: every screen (x -2.32..1.83, z -3.43..3.43) ================= */
  { const fy = y3 + 0.176, cy = y3 + 3.1, x0 = X(-2.83), x1 = X(2.23), zb = -3.43, cx = (x0 + x1) / 2;
    /* one site at three sizes on the back wall */
    const im = await workImg(0, manager), it = work[0];
    const dev = (w, h, x, y, r) => { K.rbox('steel', w + 0.05, h + 0.05, 0.03, x, y, zb + 0.05, r); hang(screen(env, w, h, (g, W, H) => { g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, W, H); cover(g, im, 0, 0, W, H); }, { px: Math.round(700 * w), glow: 0.8 }), x, y, zb + 0.068, 0); };
    K.box('gap', x1 - x0 - 0.4, 1.7, 0.02, cx, fy + 1.45, zb + 0.03);
    dev(1.72, 0.97, cx - 0.72, fy + 1.55, 0.02); dev(0.56, 0.75, cx + 0.72, fy + 1.44, 0.03); dev(0.27, 0.58, cx + 1.33, fy + 1.355, 0.035);
    hang(text(3.2, 0.2, (g, W, H) => { g.fillStyle = '#0c0c0d'; g.fillRect(0, 0, W, H); g.fillStyle = '#f2f0ea'; g.font = FONT(400, H * 0.5); g.textBaseline = 'middle'; g.fillText((it ? it.title : '') + '  ·  one site, every screen', 0, H / 2, W); }, { px: 1400, glow: 0.6 }), cx - 0.02, fy + 0.82, zb + 0.045, 0);
    K.box('steel', x1 - x0 - 0.8, 0.03, 0.04, cx, cy - 0.015, zb + 0.8); for (const dx of [-1.2, -0.3, 0.72, 1.33]) spot(cx + dx, cy - 0.02, zb + 0.8); wash(cx, fy + 1.6, zb + 0.09, x1 - x0, 2.6, 0);
    /* two sofas across a low table */
    K.box('rug', 3.0, 0.014, 2.6, cx, fy + 0.007, -1.75);
    F.sofa(x0 + 0.62, fy, -1.9, 1.9, PI / 2); F.sofa(x1 - 0.62, fy, -1.9, 1.9, -PI / 2); F.low(cx, fy, -1.9, 0.5, 1.1);
    pendant(cx, cy, -1.9, 0.8, 0.3); pool(cx, fy + 0.4, -1.9, 2.4, 2.4);
    /* what the step says, between the two doors on the right wall */
    framed(text(1.5, 1.1, (g, W, H) => { const u = H / 100; g.fillStyle = (() => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#16324e'); gr.addColorStop(0.55, '#0d1d30'); gr.addColorStop(1, '#2b1c0e'); return gr; })(); g.fillRect(0, 0, W, H); g.fillStyle = '#ff7d1f'; g.fillRect(0, 0, W * 0.34, Math.max(2, H * 0.008)); g.fillStyle = '#f2f0ea'; g.font = FONT(300, 8.4 * u); const words = ((S.about || [])[0] || '').split(' '); let line = '', y = 20 * u; for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > W - 16 * u && line) { g.fillText(line, 8 * u, y); y += 12 * u; line = w; } else line = t; } g.fillText(line, 8 * u, y); }, { px: 900 }), 1.5, 1.1, x1 - 0.03, fy + 1.5, 0.0, -PI / 2);
    /* a bench at the front glass, looking out over the street */
    F.bench(cx, fy, 2.75, 2.4, 0);
    skirtX(x0, x1, fy, zb + 0.02);
  }

  /* ================= outside: the level-2 balcony and the pergola terrace ================= */
  { const fy = y2 + 0.03;
    for (const x of [-0.15, 4.0]) { K.rbox('birch', 0.7, 0.04, 0.7, x, fy + 0.74, 4.3, 0.015); K.cyl('steel', 0.03, 0.03, 0.72, x, fy + 0.36, 4.3, 10); K.cyl('steel', 0.22, 0.22, 0.02, x, fy + 0.01, 4.3, 18); F.seat(x - 0.66, fy, 4.3, PI / 2); F.seat(x + 0.66, fy, 4.3, -PI / 2); } }
  { const fy = y3 + 0.04;
    F.table(-5.2, fy, 0.7, 1.7, 0.85); for (const x of [-5.65, -4.75]) { F.seat(x, fy, -0.02, 0); F.seat(x, fy, 1.42, PI); }
    F.bench(-5.3, fy, -1.55, 2.2, 0); }

  /* everything in here is furniture and fittings: walked round, never stood on; rugs and lamps are not in the way at all */
  for (const m of K.done(G)) { m.castShadow = false; m.receiveShadow = false; if (/^(lamp|rug|rugL)$/.test(m.userData.k)) m.userData.ghost = true; else m.userData.block = true; }
  const things = [['window', -1.7, Y0 + 0.04, 2.55, 'the shopfront window'], ['counter', 0.95, Y0 + 0.04, -1.6, 'the service counter'], ['table', -1.7, Y0 + 0.04, 0.05, 'the long shared table']];
  return { group: G, seats, things, dispose() { G.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material && x.material.emissiveMap && x.material.emissiveMap.isCanvasTexture) { x.material.emissiveMap.dispose(); x.material.dispose(); } }); glowTex.dispose(); own.forEach((m) => m.dispose()); } };
}
