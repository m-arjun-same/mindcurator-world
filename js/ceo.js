/* CEO BUILDING — exact stacked-slab layout from Jai's reference image, own three.js code.
   Local: origin centre, +z south/front. 112 x 56 m, floors .2 / 5 / 9.8 / 14.6, roof 19.4.
   Ground ENTRANCE|billiards|GARAGE|aquarium lounge; L1 MEETING|MEDIA|GOLF;
   L2 studio lounge|GYM; top CEO ROOM + glass-bottom POOL over the gym. */
import * as THREE from 'three';
import { kit, materials, plaque, tree } from './kit.js?v=232';
import { places, plotBox, seatsOf } from './places.js?v=232';
import { makeLift } from './lift.js?v=232';
export const CEO_AT = { x: 80, z: -82, w: 112, d: 56 };
const F = [0.2, 5.0, 9.8, 14.6], ROOF = 19.4, HW = 56, HD = 28;
export function buildCEO(env) {
  const M0 = materials(env), std = (o) => new THREE.MeshStandardMaterial(o);
  const M = Object.assign({}, M0, {
    stone: std({ color: 0xb9a58c, roughness: .58 }), stoneD: std({ color: 0x6f5f4e, roughness: .72 }),
    walnut: std({ color: 0x5a3a24, roughness: .6 }), walnutD: std({ color: 0x332016, roughness: .68 }),
    bronze: std({ color: 0xb0814e, metalness: .85, roughness: .3 }), black: std({ color: 0x16171b, roughness: .42, metalness: .4 }),
    cream: std({ color: 0xe7dcc8, roughness: .92 }), taupe: std({ color: 0x9a8872, roughness: .95 }),
    leather: std({ color: 0x7c4a2c, roughness: .55 }), leatherD: std({ color: 0x3e2c22, roughness: .6 }),
    rug: std({ color: 0xa89478, roughness: 1 }), rugD: std({ color: 0x2b2723, roughness: 1 }),
    marble: std({ color: 0xcabfa9, roughness: .26, metalness: .06 }), floor: std({ color: 0x8d7a64, roughness: .24, metalness: .1 }),
    floorD: std({ color: 0x2a2724, roughness: .16, metalness: .3 }), green: std({ color: 0x3d6b34, roughness: 1 }),
    felt: std({ color: 0x1d6b45, roughness: .95 }), turf: std({ color: 0x4d9a45, roughness: 1 }),
    glass: std({ color: 0xa8c8d4, transparent: true, opacity: .18, roughness: .05, metalness: .8, side: THREE.DoubleSide, depthWrite: false }),
    water: std({ color: 0x27b6c8, transparent: true, opacity: .66, roughness: .06, metalness: .1, emissive: 0x0a5566, emissiveIntensity: .7 }),
    lit: std({ color: 0xffd9a0, emissive: 0xffb45e, emissiveIntensity: 2.4 }), flame: std({ color: 0xff8a2a, emissive: 0xff6a00, emissiveIntensity: 3 }),
    white: std({ color: 0xf2eee6, roughness: .5, metalness: .3 }), red: std({ color: 0xb01818, roughness: .3, metalness: .55 }),
    silver: std({ color: 0xc9ced6, roughness: .22, metalness: .9 }), yellow: std({ color: 0xf5c400, roughness: .28, metalness: .5 }),
    skin: std({ color: 0xc89878, roughness: .75 }), suit: std({ color: 0x23262e, roughness: .8 }), dress: std({ color: 0x6b2d3a, roughness: .8 })
  });
  const G = new THREE.Group(); G.position.set(CEO_AT.x, 0, CEO_AT.z); env.scene.add(G);
  const K = kit(M), seats = [], dyn = [];
  const B = (k, w, h, d, x, y, z) => K.box(k, w, h, d, x, y, z);
  const RB = (k, w, h, d, x, y, z, r = .05) => K.rbox(k, w, h, d, x, y, z, r);
  const CY = (k, r, h, x, y, z, s = 20) => K.cyl(k, r, r, h, x, y, z, s);
  const CYA = (k, r, h, x, y, z, axis, seg = 20) => { const g = new THREE.CylinderGeometry(r, r, h, seg); if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); return K.add(k, g); };
  const RBR = (k, w, h, d, x, y, z, ry, r = .05) => Math.abs(Math.sin(ry)) > .7 ? RB(k, d, h, w, x, y, z, r) : RB(k, w, h, d, x, y, z, r);
  const sign = (t, x, y, z, ry = 0, w = 5) => { const p = plaque(env, t, w, .66, { bg: '#1d1610', fg: '#f6ead2', edge: 0x14100c, glow: .4, size: .52 }); p.position.set(x, y, z); p.rotation.y = ry; p.userData.ghost = true; G.add(p); };
  /* painted scene screens: mountain media wall, golf course, aquarium */
  const scene = (kind, x, y, z, w, h) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
    if (kind === 'aqua') { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#0d7cae'); gr.addColorStop(1, '#04304e'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 110; i++) { g.fillStyle = ['#ffb35e', '#ff7a9a', '#7ae0ff', '#e8f4ff'][i % 4]; g.beginPath(); g.ellipse(Math.random() * 1024, 50 + Math.random() * 320, 12 + Math.random() * 20, 5 + Math.random() * 7, 0, 0, 7); g.fill(); }
      g.fillStyle = '#9db8c8'; g.beginPath(); g.ellipse(700, 150, 95, 22, -.12, 0, 7); g.fill(); g.beginPath(); g.moveTo(790, 150); g.lineTo(855, 112); g.lineTo(850, 188); g.fill();
      for (let i = 0; i < 34; i++) { g.fillStyle = ['#e88a6a', '#c86aa8', '#5aa87a', '#d8b46a'][i % 4]; g.beginPath(); g.arc(Math.random() * 1024, 468 + Math.random() * 36, 22 + Math.random() * 46, 0, 7); g.fill(); } }
    else if (kind === 'golf') { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#bfe0f2'); gr.addColorStop(.42, '#7ab86a'); gr.addColorStop(1, '#3d8a3a'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
      g.fillStyle = '#2d6b34'; for (let i = 0; i < 26; i++) { const x = i * 42 + 8; g.beginPath(); g.moveTo(x, 230); g.lineTo(x + 16, 120 + (i % 5) * 18); g.lineTo(x + 32, 230); g.fill(); }
      g.fillStyle = '#8fd07a'; g.beginPath(); g.ellipse(512, 430, 430, 105, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(636, 330, 4, 62); g.beginPath(); g.moveTo(640, 330); g.lineTo(678, 342); g.lineTo(640, 354); g.fill(); }
    else { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#cfe4f4'); gr.addColorStop(.55, '#8aa8c4'); gr.addColorStop(1, '#4a5a6a'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
      const peak = (x, w2, h2, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x - w2, 430); g.lineTo(x, 430 - h2); g.lineTo(x + w2, 430); g.fill();
        g.fillStyle = '#f4f8fc'; g.beginPath(); g.moveTo(x - w2 * .22, 430 - h2 * .78); g.lineTo(x, 430 - h2); g.lineTo(x + w2 * .22, 430 - h2 * .78); g.lineTo(x + w2 * .08, 430 - h2 * .7); g.lineTo(x - w2 * .08, 430 - h2 * .7); g.fill(); };
      peak(240, 300, 330, '#5a708a'); peak(560, 360, 390, '#46586e'); peak(850, 280, 300, '#5f7692');
      g.fillStyle = '#7aa8c8'; g.fillRect(0, 430, 1024, 82); g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 40; i++) g.fillRect(Math.random() * 1024, 438 + Math.random() * 62, 26 + Math.random() * 50, 2); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso;
    const grp = new THREE.Group(); grp.position.set(x, y, z); grp.userData.ghost = true;
    const fr = new THREE.Mesh(new THREE.BoxGeometry(w + .2, h + .2, .12), M.black);
    const fc = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); fc.position.z = .07;
    grp.add(fr, fc); G.add(grp); };
  const chair = (x, y, z, ry, k = 'leatherD') => { const c = Math.cos(ry), s = Math.sin(ry), L = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    let p = L(0, 0); RB(k, .74, .16, .7, p[0], y + .48, p[1], .06); p = L(0, -.37); RBR(k, .72, .88, .15, p[0], y + .96, p[1], ry, .06);
    CY('black', .05, .42, x, y + .21, z, 10); CY('black', .34, .05, x, y + .03, z, 18); seats.push([x, y, z, ry]); };
  const sofa = (x, y, z, ry, w = 4.2, k = 'cream') => { const c = Math.cos(ry), s = Math.sin(ry), L = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    let p = L(0, 0); RBR(k, w, .55, 1.1, p[0], y + .42, p[1], ry, .1); p = L(0, -.5); RBR(k, w, .98, .28, p[0], y + .8, p[1], ry, .1);
    for (const e of [-1, 1]) { p = L(e * (w / 2 - .18), 0); RBR(k, .36, .74, 1.1, p[0], y + .62, p[1], ry, .1); }
    const n = Math.max(2, Math.round(w / 1.5));
    for (let i = 0; i < n; i++) { p = L((i - (n - 1) / 2) * (w - .8) / n, .1); RBR(i % 2 ? 'taupe' : k, (w - .9) / n, .18, .84, p[0], y + .72, p[1], ry, .07); seats.push([p[0], y, p[1], ry]); } };
  const table = (x, y, z, w, d, k = 'walnutD') => { RB(k, w, .11, d, x, y + .75, z, .04); for (const a of [-1, 1]) for (const b of [-1, 1]) B('black', .1, .72, .1, x + a * (w / 2 - .3), y + .36, z + b * (d / 2 - .3)); };
  const person = (x, y, z, ry, k = 'suit') => { const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.userData.ghost = true;
    const add = (geo, m, px, py, pz) => { const q = new THREE.Mesh(geo, m); q.position.set(px, py, pz); q.castShadow = true; grp.add(q); return q; };
    add(new THREE.CapsuleGeometry(.21, .72, 4, 12), M[k], 0, 1.02, 0); add(new THREE.SphereGeometry(.16, 18, 14), M.skin, 0, 1.68, 0);
    add(new THREE.SphereGeometry(.165, 18, 10, 0, Math.PI * 2, 0, 1.25), M.black, 0, 1.72, 0);
    for (const e of [-1, 1]) { const a = add(new THREE.CapsuleGeometry(.055, .48, 3, 8), M[k], e * .3, 1.08, .04); a.rotation.z = e * .18;
      add(new THREE.CapsuleGeometry(.075, .55, 3, 8), M.black, e * .11, .42, 0); }
    G.add(grp); dyn.push((t) => { grp.position.y = y + Math.sin(t * 1.6 + x) * .012; grp.rotation.y = ry + Math.sin(t * .45 + z) * .08; }); };
  const plant = (x, y, z, s = 1) => { CY('black', .32 * s, .58 * s, x, y + .29 * s, z, 14); const g = new THREE.Mesh(new THREE.IcosahedronGeometry(.68 * s, 1), M.green); g.position.set(x, y + 1.25 * s, z); g.castShadow = true; g.userData.ghost = true; G.add(g); };
  const shelf = (x, y, z, w = 4.6) => { for (let i = 0; i < 4; i++) B('walnutD', w, .09, .46, x, y + .35 + i * .66, z);
    for (let i = 0; i < Math.floor(w / .17); i++) B(i % 3 ? 'taupe' : 'bronze', .1, .4, .32, x - w / 2 + .3 + i * .17, y + .62 + (i % 4) * .66, z);
    B('walnutD', .09, 2.7, .48, x - w / 2, y + 1.35, z); B('walnutD', .09, 2.7, .48, x + w / 2, y + 1.35, z); B('lit', w, .04, .04, x, y + 2.78, z + .2); };
  const supercar = (x, y, z, ry, k) => { const c = Math.cos(ry), s = Math.sin(ry), L = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    let p = L(0, 0); RBR(k, 2.0, .44, 4.8, p[0], y + .44, p[1], ry, .17);
    p = L(0, 1.55); RBR(k, 1.86, .3, 1.5, p[0], y + .36, p[1], ry, .13);
    p = L(0, -.3); RBR('black', 1.58, .44, 2.15, p[0], y + .8, p[1], ry, .19);
    p = L(0, -2.32); RBR('black', 1.9, .07, .44, p[0], y + .86, p[1], ry, .03);
    p = L(0, 2.32); RBR('black', 1.9, .16, .3, p[0], y + .24, p[1], ry, .04);
    for (const a of [-1, 1]) { p = L(a * .62, 2.38); B('lit', .5, .09, .06, p[0], y + .52, p[1]);
      for (const b of [-1, 1]) { p = L(a * .9, b * 1.52); CYA('black', .37, .3, p[0], y + .37, p[1], 'x', 24); CYA('silver', .2, .32, p[0], y + .37, p[1], 'x', 18); } } };

  /* ---- grounds: huge plot, west turntable court + driveway, garage ramp south ---- */
  B('stoneD', 132, .18, 74, 0, .02, 6); B('floorD', 118, .08, 12, 0, .08, 34);
  B('floorD', 15, .08, 46, -40, .08, 62);                       /* driveway to east road */
  CY('floorD', 8.2, .16, -40, .14, 40, 56); CY('lit', 8.45, .05, -40, .1, 40, 56);
  supercar(-40, .22, 40, .5, 'yellow');
  for (let i = 0; i < 6; i++) B('floorD', 24, .14 + i * .02, 1.7, 7, .06 + i * .015, 39.5 - i * 1.7);  /* garage ramp steps */
  for (const x of [-58, 58]) { tree(K, x, .1, 34, 7, x > 0 ? 91 : 89); tree(K, x, .1, -30, 7.5, x > 0 ? 95 : 93); }
  for (const x of [-52, -28, 34, 52]) plant(x, .1, 31.5, 1.35);

  /* ---- stacked slabs: each floor plate protrudes, LED edge, dark fascia ---- */
  const stairHole = { x0: -37, x1: -15, z0: 3, z1: 23 };
  const slab = (y, holes) => { const rects = [[-HW - 2, HW + 2, -HD - 1.5, HD + 2.5]];
    let out = rects;
    for (const h of holes) { const next = [];
      for (const r of out) { if (h.x1 <= r[0] || h.x0 >= r[1] || h.z1 <= r[2] || h.z0 >= r[3]) { next.push(r); continue; }
        if (h.x0 > r[0]) next.push([r[0], h.x0, r[2], r[3]]); if (h.x1 < r[1]) next.push([h.x1, r[1], r[2], r[3]]);
        if (h.z0 > r[2]) next.push([Math.max(r[0], h.x0), Math.min(r[1], h.x1), r[2], h.z0]);
        if (h.z1 < r[3]) next.push([Math.max(r[0], h.x0), Math.min(r[1], h.x1), h.z1, r[3]]); }
      out = next; }
    for (const r of out) { const w = r[1] - r[0], d = r[3] - r[2]; if (w < .2 || d < .2) continue;
      B('floor', w, .42, d, (r[0] + r[1]) / 2, y - .21, (r[2] + r[3]) / 2); }
    B('black', 2 * HW + 4.4, .5, .35, 0, y - .25, HD + 2.55); B('lit', 2 * HW + 4.4, .07, .07, 0, y - .52, HD + 2.62);
    B('black', .35, .5, 2 * HD + 4.4, -HW - 2.05, y - .25, .5); B('black', .35, .5, 2 * HD + 4.4, HW + 2.05, y - .25, .5);
    B('lit', .07, .07, 2 * HD + 4.4, -HW - 2.12, y - .52, .5); B('lit', .07, .07, 2 * HD + 4.4, HW + 2.12, y - .52, .5); };
  slab(F[0], []); slab(F[1], [stairHole]); slab(F[2], [stairHole]);
  slab(F[3], [stairHole, { x0: 23, x1: 55, z0: -21, z1: 13 }]);   /* pool glass bottom over gym */
  /* roof slab over CEO room only, big overhang like the image */
  B('stoneD', 78, .5, 62, -20, ROOF, 0); B('black', 78.4, .34, 62.4, -20, ROOF - .42, 0); B('lit', 78.4, .07, .07, -20, ROOF - .62, 31.25);
  B('walnut', 74, .12, 58, -20, ROOF - .66, 0);

  /* ---- shell per floor: walnut north wall, glass south/east/west, bronze fins ---- */
  for (let i = 0; i < 4; i++) { const y = F[i], h = 4.55;
    B('walnutD', 2 * HW, h, .4, 0, y + h / 2, -HD);
    for (let x = -52; x <= 52; x += 4) B('walnut', .34, h, .18, x, y + h / 2, -HD + .32);
    B('lit', 2 * HW - 2, .06, .06, 0, y + h - .25, -HD + .55);
    /* south glass, with ground openings: entrance doors + open garage front */
    if (i === 0) { B('glass', 13, h, .12, -49.5, y + h / 2, HD); B('glass', 7, h, .12, -39.5, y + h / 2, HD);
      B('glass', 8, 1.5, .12, -46, y + h - .75, HD);
      B('glass', 22, h, .12, -24.5, y + h / 2, HD); B('glass', 28, h, .12, 42, y + h / 2, HD);
      B('glass', 42, 1.1, .12, 7, y + h - .55, HD); }
    else B('glass', 2 * HW, h, .12, 0, y + h / 2, HD);
    B('glass', .12, h, 2 * HD, -HW, y + h / 2, 0); B('glass', .12, h, 2 * HD, HW, y + h / 2, 0);
    for (let x = -56; x <= 56; x += 8) { B('black', .26, h, .34, x, y + h / 2, HD); B('bronze', .1, h, .1, x + 4, y + h / 2, HD + .22); }
    for (let z = -24; z <= 24; z += 8) { B('black', .34, h, .26, -HW, y + h / 2, z); B('black', .34, h, .26, HW, y + h / 2, z); }
    B('lit', 2 * HW - 2, .06, .06, 0, y + h - .25, HD - .5);
  }
  /* zone partitions: walnut/glass with wide openings, alternating ends */
  const part = (x, y, gapZ) => { const seg = (a, b) => { if (b - a > .2) { B('walnut', .3, 4.55, b - a, x, y + 2.27, (a + b) / 2); B('glass', .1, 3.4, b - a, x + .22, y + 2.1, (a + b) / 2); } };
    seg(-HD, gapZ - 3.5); seg(gapZ + 3.5, HD); B('walnut', .3, 1.15, 7, x, y + 3.97, gapZ); };
  part(-35.5, F[0], 18); part(-13.5, F[0], -16); part(28.5, F[0], 16);
  part(-13.5, F[1], 16); part(28.5, F[1], -14);
  part(0.5, F[2], 16); part(14.5, F[3], -18);
  /* fascia signs exactly as the image */
  sign('ENTRANCE', -46, F[0] + 4.15, HD + 2.9, 0, 6.5); sign('GARAGE', 7, F[0] + 4.15, HD + 2.9, 0, 6);
  sign('MEETING', -26, F[1] - .25, HD + 2.85, 0, 6.5); sign('MEDIA', 7, F[1] - .25, HD + 2.85, 0, 5.5); sign('GOLF', 42, F[1] - .25, HD + 2.85, 0, 5);
  sign('GYM', 28, F[2] - .25, HD + 2.85, 0, 4.6);
  sign('CEO ROOM', -28, F[3] - .25, HD + 2.85, 0, 7); sign('POOL', 39, F[3] - .25, HD + 2.85, 0, 5);
  sign('CEO ROOM', -46, ROOF - .42, 31.35, 0, 6.5);
  /* entrance canopy */
  B('black', 17, .3, 6.5, -46, F[0] + 3.7, HD + 3.4); B('lit', 17, .06, .06, -46, F[0] + 3.52, HD + 6.6);
  for (const x of [-53.5, -38.5]) CY('bronze', .17, 3.7, x, F[0] + 1.85, HD + 6.2, 14);

  /* ---- curved illuminated staircase, same arc every level ---- */
  const stair = (y0, y1) => { const n = 16, cx = -26, cz = 9, r = 9;
    for (let i = 0; i < n; i++) { const a = Math.PI - (i / (n - 1)) * Math.PI, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      B('marble', 3.4, .2, 3.4, x, y0 + (y1 - y0) * (i + .5) / n, z);
      B('lit', 3.0, .045, .1, x, y0 + (y1 - y0) * (i + .5) / n - .13, z + 1.55); }
    for (let i = 0; i <= 10; i++) { const a = Math.PI - i / 10 * Math.PI;
      for (const rr of [r - 1.8, r + 1.8]) { const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
        B('glass', .07, 1.05, .07, x, y0 + (y1 - y0) * i / 10 + .85, z); } }
    B('glass', 20, 1.05, .07, -26, y1 + .55, 2.6); B('bronze', 20, .07, .12, -26, y1 + 1.12, 2.6); };
  stair(F[0], F[1]); stair(F[1], F[2]); stair(F[2], F[3]);
  /* lift core north-centre, real rideable lift */
  B('stoneD', 4.6, 18.6, .4, -8, 9.5, -23.6); B('stoneD', .4, 18.6, 4.6, -10.2, 9.5, -21.4); B('stoneD', .4, 18.6, 4.6, -5.8, 9.5, -21.4);
  makeLift(G, { x: -8, z: -21.4, ry: 0, w: 2.4, d: 2.6, dw: 1.3, glass: true, name: 'ceo-office',
    floors: [{ y: F[0], label: 'G', name: 'Entrance · Garage' }, { y: F[1], label: '1', name: 'Meeting · Media · Golf' },
      { y: F[2], label: '2', name: 'Studio Lounge · Gym' }, { y: F[3], label: '3', name: 'CEO Room · Pool' }] });
  for (const y of F) sign('LIFT', -8, y + 3.1, -18.9, 0, 1.8);

  /* ================= GROUND ================= */
  const y0 = F[0];
  /* entrance hall: reception desk, sculpture, chandelier, sofas */
  RB('marble', 6.4, 1.12, 1.2, -46, y0 + .56, 12, .08); B('bronze', 6.6, .08, 1.35, -46, y0 + 1.16, 12);
  person(-47.6, y0, 10.6, 0, 'dress'); person(-44.4, y0, 10.6, 0);
  B('rug', 15, .05, 17, -46, y0 + .03, 8); sofa(-51, y0, -2, Math.PI / 2, 5); sofa(-41, y0, -2, -Math.PI / 2, 5, 'taupe');
  table(-46, y0, -2, 2.8, 1.4, 'marble'); plant(-53.5, y0, 24, 1.3); plant(-38.5, y0, 24, 1.3);
  CY('black', .8, 1.1, -46, y0 + .55, -14, 24);
  { const sc = new THREE.Mesh(new THREE.TorusKnotGeometry(.72, .17, 90, 14), M.bronze); sc.position.set(-46, y0 + 2.1, -14); sc.castShadow = true; sc.userData.ghost = true; G.add(sc);
    dyn.push((t) => { sc.rotation.y = t * .25; }); }
  { const ch = new THREE.Group(); ch.position.set(-46, y0 + 4.1, 14); ch.userData.ghost = true; G.add(ch);
    for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, s = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), M.lit);
      s.position.set(Math.cos(a) * (1.1 + (i % 3) * .42), Math.sin(i * 2.3) * .3, Math.sin(a) * (1.1 + (i % 3) * .42)); ch.add(s); } }
  shelf(-46, y0, -27.2, 9);
  /* billiards centre-left: two green tables, pendants, bar shelves, fireplace */
  B('rugD', 19, .05, 34, -24.5, y0 + .03, 0);
  for (const z of [-9, 7]) { RB('walnutD', 5.9, .74, 3.2, -24.5, y0 + .5, z, .06); B('felt', 5.35, .09, 2.65, -24.5, y0 + .91, z);
    for (let i = 0; i < 10; i++) CY(i ? 'white' : 'red', .08, .16, -26.4 + (i % 5) * .95, y0 + 1.03, z - .55 + Math.floor(i / 5) * 1.1, 12);
    B('black', 4.6, .12, .55, -24.5, y0 + 2.85, z); B('lit', 4.4, .045, .38, -24.5, y0 + 2.77, z); }
  sofa(-24.5, y0, 19, Math.PI, 6, 'leather'); table(-24.5, y0, 15.8, 3, 1.3, 'marble');
  shelf(-24.5, y0, -27.2, 12); person(-20, y0, 1, -Math.PI / 2, 'dress');
  B('marble', 7, 3.2, .35, -33.8, y0 + 1.8, -18); B('black', 6, .7, .3, -33.8, y0 + .45, -17.8);
  /* garage centre: 4 supercars black white red silver, polished floor, brass lines */
  B('floorD', 41, .07, 52, 7.5, y0 + .04, 0);
  for (let i = 0; i < 5; i++) B('bronze', .09, .02, 48, -9 + i * 8.2, y0 + .09, 0);
  supercar(-7, y0, 4, 0, 'black'); supercar(2.5, y0, 4, 0, 'white'); supercar(12, y0, 4, 0, 'red'); supercar(21.5, y0, 4, 0, 'silver');
  for (let i = 0; i < 8; i++) B('lit', .09, 3.6, .09, -11 + i * 5.4, y0 + 2, -27.4);
  shelf(7.5, y0, -27.2, 16); person(25.5, y0, 14, Math.PI);
  /* aquarium lounge right: reef wall north, L sofas south */
  scene('aqua', 42, y0 + 2.35, -27.55, 24, 4.1); B('lit', 24.4, .06, .06, 42, y0 + .22, -27.3);
  B('rug', 22, .05, 20, 42, y0 + .03, 8);
  sofa(42, y0, 16, Math.PI, 8); sofa(33.5, y0, 8, Math.PI / 2, 6, 'taupe'); sofa(50.5, y0, 8, -Math.PI / 2, 6, 'taupe');
  table(42, y0, 10.5, 3.6, 1.7, 'marble'); CY('marble', 1.15, .1, 42, y0 + .5, 3, 32); CY('black', .3, .48, 42, y0 + .24, 3, 18);
  plant(31.5, y0, 24, 1.3); plant(52.5, y0, 24, 1.3); person(38, y0, -8, Math.PI, 'dress');

  /* ================= LEVEL 1 ================= */
  const y1 = F[1];
  /* meeting: long table + 12 chairs west/centre, screen north */
  B('rug', 34, .05, 30, -33, y1 + .03, -8); table(-30, y1, -10, 15, 3.4, 'walnut');
  for (let i = 0; i < 6; i++) { chair(-36.2 + i * 2.5, y1, -12.6, 0); chair(-36.2 + i * 2.5, y1, -7.4, Math.PI); }
  chair(-38.6, y1, -10, Math.PI / 2); chair(-21.4, y1, -10, -Math.PI / 2);
  scene('mountain', -30, y1 + 2.5, -27.55, 13, 3.4); person(-30, y1, -16.5, 0);
  shelf(-48, y1, -27.2, 10); sofa(-48, y1, -6, Math.PI / 2, 6, 'taupe'); plant(-52.5, y1, 22, 1.25);
  { const ch = new THREE.Group(); ch.position.set(-30, y1 + 4.15, -10); ch.userData.ghost = true; G.add(ch);
    for (let i = 0; i < 26; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), M.lit);
      s.position.set(-4 + i * .32, Math.sin(i * 1.9) * .22, Math.cos(i * 1.9) * .5); ch.add(s); } }
  /* media centre: mountain screen, sectional sofas, bar shelves */
  scene('mountain', 7.5, y1 + 2.55, -27.55, 24, 4.0); B('black', 24, .5, 1.1, 7.5, y1 + .28, -26.4); B('lit', 23, .05, .05, 7.5, y1 + .56, -25.8);
  B('rugD', 34, .05, 34, 7.5, y1 + .03, 2);
  sofa(7.5, y1, 6, Math.PI, 9, 'leatherD'); sofa(7.5, y1, 14, Math.PI, 7.5, 'taupe');
  sofa(-4, y1, -2, Math.PI / 2, 6, 'leatherD'); sofa(19, y1, -2, -Math.PI / 2, 6, 'leatherD');
  table(7.5, y1, -1, 4.4, 1.9, 'black'); shelf(-10.5, y1, -20, 5); person(16, y1, 20, Math.PI, 'dress');
  /* golf right: turf, course screen, clubs, chairs */
  scene('golf', 42, y1 + 2.55, -27.55, 24, 4.0);
  B('turf', 24, .08, 36, 42, y1 + .04, 2); B('rugD', 24, .05, 12, 42, y1 + .03, 21);
  CY('white', .09, .18, 42, y1 + .16, 8, 12); B('white', .04, 1.5, .04, 47, y1 + .83, -12);
  for (let i = 0; i < 6; i++) CY('silver', .028, 1.15, 32.5, y1 + .58, -16 + i * .2, 8);
  CY('leatherD', .34, 1.0, 32.5, y1 + .5, -15.4, 16);
  chair(36, y1, 20, Math.PI, 'taupe'); chair(48, y1, 20, Math.PI, 'taupe'); sofa(42, y1, 24.5, Math.PI, 6, 'taupe');
  person(42, y1, 12, Math.PI);

  /* ================= LEVEL 2 ================= */
  const y2 = F[2];
  /* studio lounge left: console, speakers, guitar, balcony sofa lounge */
  B('rugD', 48, .05, 40, -28, y2 + .03, 0);
  RB('walnutD', 11, .95, 2.0, -42, y2 + .55, -14, .07); RB('black', 10.4, .2, 1.7, -42, y2 + 1.1, -14, .04);
  for (let i = 0; i < 36; i++) CY('silver', .04, .08, -46.4 + (i % 12) * .8, y2 + 1.24, -14.45 + Math.floor(i / 12) * .45, 8);
  chair(-42, y2, -11.2, Math.PI, 'black'); person(-38.5, y2, -10.8, Math.PI);
  for (const x of [-52, -32]) { RB('black', 1.5, 3.4, 1.3, x, y2 + 1.7, -19, .06);
    for (let i = 0; i < 3; i++) CYA('taupe', .44, .14, x, y2 + .8 + i * 1.05, -18.28, 'z', 26); }
  for (const x of [-47.5, -36.5]) { RB('black', 1.05, 1.05, .95, x, y2 + 1.95, -19.5, .05); CYA('taupe', .36, .14, x, y2 + 2.05, -18.96, 'z', 24); }
  for (let i = 0; i < 16; i++) B('walnut', .2, 4.2, .2, -54 + i * .55, y2 + 2.1, -24); 
  for (let i = 0; i < 16; i++) B('walnut', .2, 4.2, .2, -38.5 + i * .55, y2 + 2.1, -24);
  shelf(-14, y2, -27.2, 12);
  sofa(-16, y2, 2, Math.PI, 8); sofa(-24, y2, -6, Math.PI / 2, 6, 'taupe'); sofa(-8, y2, -6, -Math.PI / 2, 6, 'taupe');
  table(-16, y2, -2.5, 4, 1.8, 'marble'); plant(-16, y2, -16, 1.7); person(-12, y2, 8, Math.PI, 'dress');
  B('glass', 52, 1.05, .07, -28, y2 + .55, 26.8); B('bronze', 52, .07, .12, -28, y2 + 1.12, 26.8);
  { const gt = new THREE.Group(); gt.position.set(-30.5, y2 + .8, -20); gt.rotation.z = .16; gt.userData.ghost = true; G.add(gt);
    const bd = new THREE.Mesh(new THREE.SphereGeometry(.46, 18, 14), M.leather); bd.scale.set(.85, 1.15, .34); gt.add(bd);
    const nk = new THREE.Mesh(new THREE.BoxGeometry(.1, 1.15, .07), M.walnutD); nk.position.set(.18, .8, 0); nk.rotation.z = -.22; gt.add(nk); }
  /* gym right under glass pool: treadmills, dumbbell racks, benches, rigs, bikes */
  B('floorD', 53, .07, 52, 28.5, y2 + .04, 0);
  for (let i = 0; i < 6; i++) { const x = 8 + i * 7.6; B('black', 1.15, .3, 2.7, x, y2 + .34, 17); B('black', .85, 1.35, .2, x, y2 + .9, 18.25); B('glass', .72, .6, .06, x, y2 + 1.25, 18.12); }
  for (let r = 0; r < 2; r++) { B('black', 20, .14, .8, 17, y2 + .55 + r * .55, 6 - r * 1.1);
    for (let i = 0; i < 10; i++) { CYA('black', .24, .16, 8.5 + i * 1.9, y2 + .72 + r * .55, 6 - r * 1.1, 'z', 16); } }
  for (let i = 0; i < 6; i++) { const x = 8 + i * 7.6; B('black', .6, .45, 1.9, x, y2 + .32, -2);
    CYA('black', .32, .13, x - .52, y2 + .68, -2.8, 'x', 18); CYA('black', .32, .13, x + .52, y2 + .68, -2.8, 'x', 18); }
  for (let i = 0; i < 5; i++) { const x = 10 + i * 9.5; B('black', .2, 2.9, .2, x, y2 + 1.45, -13); B('black', .2, 2.9, .2, x, y2 + 1.45, -18);
    B('black', .14, .14, 5.2, x, y2 + 2.85, -15.5); CYA('black', .46, .15, x - .75, y2 + .55, -15.5, 'x', 20); CYA('black', .46, .15, x + .75, y2 + .55, -15.5, 'x', 20); }
  for (let i = 0; i < 5; i++) { const x = 34 + i * 4.6; B('black', .55, .9, 1.5, x, y2 + .55, 8); CYA('black', .42, .12, x, y2 + .42, 8.75, 'x', 20); B('black', .7, .09, .4, x, y2 + 1.12, 7.5); }
  scene('mountain', 28.5, y2 + 2.7, -27.55, 20, 3.2); person(44, y2, -6, Math.PI); plant(53.5, y2, 24, 1.2);

  /* ================= TOP: CEO ROOM + POOL ================= */
  const y3 = F[3];
  B('floorD', 68, .06, 52, -21, y3 + .03, 0); B('rug', 40, .05, 26, -24, y3 + .07, 2);
  /* studio left: tower speakers, console, slat wall */
  for (const x of [-52, -34]) { RB('black', 1.6, 3.6, 1.4, x, y3 + 1.8, -18, .06);
    for (let i = 0; i < 3; i++) CYA('taupe', .48, .15, x, y3 + .85 + i * 1.12, -17.22, 'z', 26); }
  RB('walnutD', 12, .95, 2.1, -43, y3 + .55, -12, .07); RB('black', 11.4, .2, 1.8, -43, y3 + 1.1, -12, .04);
  for (let i = 0; i < 36; i++) CY('silver', .04, .08, -47.8 + (i % 12) * .88, y3 + 1.24, -12.45 + Math.floor(i / 12) * .45, 8);
  chair(-43, y3, -9, Math.PI, 'black');
  for (let i = 0; i < 18; i++) { B('walnut', .22, 4.3, .2, -55 + i * .6, y3 + 2.15, -25); B('walnut', .22, 4.3, .2, -31 + i * .6, y3 + 2.15, -25); }
  shelf(-43, y3, -27.2, 10);
  /* lounge centre + round fireplace + shelves + oval desk */
  sofa(-20, y3, 6, Math.PI, 9); sofa(-20, y3, 16, Math.PI, 7, 'taupe'); table(-20, y3, 11, 4.2, 1.9, 'marble');
  CY('stone', 2.6, 4.5, 2, y3 + 2.25, -12, 36); CY('black', 2.9, .35, 2, y3 + .18, -12, 36);
  const flames = [];
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, f = new THREE.Mesh(new THREE.ConeGeometry(.13, .62, 8), M.flame);
    f.position.set(2 + Math.cos(a) * 1.55, y3 + .68, -12 + Math.sin(a) * 1.55); f.userData.ghost = true; G.add(f); flames.push(f); }
  dyn.push((t) => flames.forEach((f, i) => { f.scale.y = .82 + Math.sin(t * 7 + i * 1.7) * .24; }));
  CY('glass', 2.25, 1.15, 2, y3 + .95, -12, 36);
  shelf(-8, y3, -27.2, 9); shelf(10, y3, -27.2, 7);
  { RB('marble', 8.4, 1.05, 2.7, 0, y3 + .58, -20, .45); B('walnutD', 7.4, .74, 2.2, 0, y3 + .44, -20); B('lit', 9, .06, 3.3, 0, y3 + .06, -20); }
  chair(0, y3, -22.8, 0, 'leather'); person(3, y3, -22.6, 0);
  CY('black', 1.7, .12, -12, y3 + .74, -12, 36); CY('black', .6, .7, -12, y3 + .37, -12, 24);
  chair(-15.4, y3, -12, Math.PI / 2); chair(-8.6, y3, -12, -Math.PI / 2); chair(-12, y3, -8.6, Math.PI); chair(-12, y3, -15.4, 0);
  plant(-53.5, y3, 22, 1.35); plant(11.5, y3, 22, 1.35); person(-26, y3, -4, Math.PI, 'dress');
  /* pool terrace right: glass-bottom pool over gym, loungers, umbrellas */
  B('water', 31, .8, 33, 39, y3 + .15, -4); B('glass', 31, 1.5, .12, 39, y3 + .45, 12.55); B('glass', .12, 1.5, 33, 54.55, y3 + .45, -4);
  B('stone', 32, .3, 2.2, 39, y3 + .62, 13.6); B('stone', 2.2, .3, 35, 55.2, y3 + .62, -4); B('lit', 31, .06, .06, 39, y3 + .82, 12.62);
  for (let i = 0; i < 4; i++) { const x = 20 + i * 6.4; RB('cream', 1.0, .3, 2.4, x, y3 + .3, 20, .08); RB('cream', 1.0, .55, .8, x, y3 + .55, 18.9, .08);
    seats.push([x, y3, 20, Math.PI]); }
  for (let i = 0; i < 3; i++) { const x = 23 + i * 9; CY('bronze', .06, 2.6, x, y3 + 1.3, 23.5, 10); CY('cream', 1.7, .09, x, y3 + 2.72, 23.5, 28); }
  sofa(39, y3, 24.5, Math.PI, 7, 'taupe'); plant(17.5, y3, -24, 1.3); plant(52.5, y3, 24, 1.3);
  dyn.push((t) => { M.water.emissiveIntensity = .58 + Math.sin(t * 1.8) * .16; });
  /* ---- detail pass: ceiling coffers/LED, mirrors, bottles, laptops, art, pool caustics ---- */
  for (const y of F) for (const x of [-46, -24, 7, 42]) { B('walnutD', 15, .12, 1.1, x, y + 4.42, -8); B('walnutD', 15, .12, 1.1, x, y + 4.42, 10);
    B('lit', 14.6, .045, .09, x, y + 4.34, -8); B('lit', 14.6, .045, .09, x, y + 4.34, 10); }
  for (let i = 0; i < 24; i++) CY(i % 3 ? 'bronze' : 'green', .07, .42, -29.5 + i * .44, y0 + 2.2, -26.9, 8);
  for (let i = 0; i < 18; i++) CY(i % 3 ? 'bronze' : 'red', .07, .42, -13.2 + i * .44, y1 + 2.2, -26.9, 8);
  for (let i = 0; i < 6; i++) { RB('black', .62, .05, .44, -35 + i * 2.5, y1 + .85, -10.8, .02); B('glass', .58, .4, .03, -35 + i * 2.5, y1 + 1.05, -11.02); }
  for (const x of [-8, 23]) { RB('black', .8, 1.5, .7, x, y1 + .95, -25.6, .04); CYA('taupe', .28, .1, x, y1 + 1.2, -25.2, 'z', 20); }
  for (let i = 0; i < 8; i++) CY('white', .07, .14, 38 + (i % 4) * 2.2, y1 + .15, 2 + Math.floor(i / 4) * 3, 10);
  B('glass', 44, 3.1, .08, 28.5, y2 + 2.15, -26.9); for (let i = 0; i < 7; i++) B('bronze', .09, 3.1, .09, 8 + i * 6.8, y2 + 2.15, -26.8);
  for (let i = 0; i < 10; i++) B('lit', 2.6, .035, .12, 27 + (i % 5) * 5.6, y3 - .28, -16 + Math.floor(i / 5) * 18);
  for (const [x, y, z] of [[-46, y0, -20], [-24, y1, 24], [42, y1, 24], [-46, y2, 20], [-20, y3, 22]]) plant(x, y, z, 1.15);
  for (const x of [-12, 7, 26]) { B('black', 4.6, 2.6, .12, x, y0 + 2.5, -27.55); B('bronze', 4.2, 2.2, .06, x, y0 + 2.5, -27.46); }
  sofa(42, y0, -14, Math.PI, 7, 'taupe'); table(42, y0, -18.5, 3.4, 1.5, 'marble');
  for (let i = 0; i < 5; i++) { RB('cream', .95, .28, 2.3, 20 + i * 6.4, y3 + .3, -23.5, .08); seats.push([20 + i * 6.4, y3, -23.5, 0]); }

  /* ---- exact-image finishing: interior signs, neon rings, cues, fish, pool steps ---- */
  sign('BILLIARDS', -24.5, y0 + 3.6, 26.5, Math.PI, 5.5); sign('AQUARIUM', 42, y0 + 3.6, 26.5, Math.PI, 5.5);
  sign('MEETING', -30, y1 + 3.6, 26.5, Math.PI, 5.5); sign('MEDIA', 7.5, y1 + 3.6, 26.5, Math.PI, 4.6); sign('GOLF', 42, y1 + 3.6, 26.5, Math.PI, 4.2);
  sign('STUDIO LOUNGE', -28, y2 + 3.6, 26.5, Math.PI, 6.5); sign('GYM', 28.5, y2 + 3.6, 26.5, Math.PI, 4.2);
  sign('CEO STUDIO', -43, y3 + 3.6, 26.5, Math.PI, 6); sign('POOL', 39, y3 + 3.6, 26.5, Math.PI, 4.2);
  for (const [x, r] of [[-47, 1.05], [-43, 1.35], [-39, 1.05]]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, .045, 10, 48), M.lit);
    ring.position.set(x, y3 + 2.75, -26.4); ring.userData.ghost = true; G.add(ring); }
  for (const z of [-9, 7]) for (const dx of [-1.6, 1.6]) { const cue = CY('walnut', .028, 2.6, -24.5 + dx, y0 + 1.12, z, 8); }
  for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.11, .5, 8), M.flame);
    f.position.set(-36 + i * .72, y0 + .72, -17.55); f.userData.ghost = true; G.add(f); flames.push(f); }
  for (let i = 0; i < 5; i++) { chair(-29 + i * 2.2, y0, -23.6, 0, 'leather'); }
  const fish = [];
  for (let i = 0; i < 22; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.14, 10, 8), [M.yellow, M.red, M.silver, M.lit][i % 4]);
    f.scale.set(1.9, .75, .5); f.position.set(32 + (i * 3.7) % 20, y0 + 1.2 + (i % 5) * .55, -26.9); f.userData.ghost = true; G.add(f); fish.push(f); }
  dyn.push((t) => fish.forEach((f, i) => { f.position.x = 42 + Math.sin(t * .22 + i * 1.7) * 9.5; f.rotation.y = Math.cos(t * .22 + i * 1.7) > 0 ? 0 : Math.PI; }));
  for (const x of [-8, 23]) { RB('black', .9, 2.2, .8, x, y1 + 1.1, -25.2, .05); CYA('taupe', .32, .14, x, y1 + 1.55, -24.75, 'z', 22); CYA('taupe', .2, .14, x, y1 + .7, -24.75, 'z', 18); }
  B('black', .16, .16, 2.2, 42, y1 + .12, 14); CY('white', .09, .18, 42, y1 + .16, 14.9, 12);
  person(18, y2, 12, Math.PI, 'dress'); person(-46, y3, -6, Math.PI);
  for (let i = 0; i < 4; i++) B('stone', 5, .18, 1.1, 27, y3 + .5 - i * .17, 10.5 - i * 1.05);
  for (let i = 0; i < 3; i++) B('white', .14, .03, 27, 32 + i * 7, y3 + .58, -4);
  for (const x of [-7, 2.5, 12, 21.5]) { B('red', 1.55, .08, .06, x, y0 + .62, 1.62); B('black', .34, .12, .7, x - 1.05, y0 + .72, 4.9); B('black', .34, .12, .7, x + 1.05, y0 + .72, 4.9); }

  K.done(G);
  places.add({ id: 'ceo-office', name: 'CEO Office', box: plotBox(CEO_AT.x, CEO_AT.z, 124, 84, 0, 0, 0), roots: [G], yMax: 22,
    seatsOut: seatsOf(seats, G), tick: (dt, who, onFoot) => { const t = performance.now() / 1000; for (const f of dyn) f(t); } });
  return { group: G, at: CEO_AT, seats: seats.length };
}
