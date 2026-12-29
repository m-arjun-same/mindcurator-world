/* Mind Curator World — v208 city/park (Jai batch 3): bus-stop shelters at
   the painted BUS STOP boxes, a park on the west Studio-approach lawn
   (play area + jogging ring), outdoor cafe seating at the Build cafe
   front, direction/street sign boards, dustbins, an ATM kiosk, vending
   machines, a post box, a small petrol pump on the east arm, pedestrian
   signals at the arm-middle zebras, and warm glow on the existing street
   lamp heads after dark. Everything code-modelled/drawn, no downloads,
   no ambient traffic, no filler towers. Layout/counts live in
   js/citylife-logic.js; built once from main.js, tick(dt, night, who,
   trafficClock) animates swings/seesaw, ped heads and night glow. */
import * as THREE from 'three';
import { solids } from './solids.js?v=221roadclear1';
import { places } from './places.js?v=221roadclear1';
import { kit, bench, planter, tree } from './kit.js?v=221roadclear1';
import { pedWalk } from './traffic-logic.js?v=221roadclear1';
import { BUS_SHELTERS, PARK, CAFE, DIRECTION_SIGNS, STREET_PLATES, DUSTBINS,
  PED_SIGNALS, ATM, VENDING, POST_BOX, PETROL, LAMP_HEADS, CITYLIFE_FEATURES }
  from './citylife-logic.js?v=221roadclear1';
export { CITYLIFE_FEATURES };

const std = (o) => new THREE.MeshStandardMaterial(o);

export function buildCityLife(env, M) {
  const tier = env.q ? env.q.tier : 1, low = tier === 0;
  const g = new THREE.Group(); env.scene.add(g);
  const K = kit(M);   /* shared-material furniture (benches, planters, park trees), merged */
  const anim = { swings: [], seesaw: null, ped: [], lit: [], glow: [], t: 0 };
  const Y = 0.15;     /* footpath top */

  const mat = {
    steel: std({ color: 0x2e3237, roughness: 0.42, metalness: 0.85, envMapIntensity: 0.9 }),
    alu: std({ color: 0xb4b8bc, roughness: 0.35, metalness: 1, envMapIntensity: 1.05 }),
    white: std({ color: 0xf2f0ea, roughness: 0.55, metalness: 0.1, envMapIntensity: 0.6 }),
    orange: std({ color: 0xe86a17, roughness: 0.5, metalness: 0.15, envMapIntensity: 0.6 }),
    teal: std({ color: 0x177e7a, roughness: 0.5, metalness: 0.2, envMapIntensity: 0.6 }),
    red: std({ color: 0xb3231b, roughness: 0.45, metalness: 0.25, envMapIntensity: 0.7 }),
    yellow: std({ color: 0xe0a81c, roughness: 0.5, metalness: 0.2, envMapIntensity: 0.6 }),
    blue: std({ color: 0x2456a6, roughness: 0.5, metalness: 0.2, envMapIntensity: 0.6 }),
    greenBin: std({ color: 0x2e4a38, roughness: 0.6, metalness: 0.5, envMapIntensity: 0.6 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xbdd3dc, roughness: 0.06, metalness: 0.1,
      transparent: true, opacity: 0.3, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide }),
    cream: std({ color: 0xf0e4cc, roughness: 0.85, metalness: 0, envMapIntensity: 0.45, side: THREE.DoubleSide }),
    terra: std({ color: 0xc25e3a, roughness: 0.85, metalness: 0, envMapIntensity: 0.45, side: THREE.DoubleSide })
  };
  const litMat = (color, day, boost) => {
    const m = std({ color: 0x241c14, emissive: color, emissiveIntensity: day, roughness: 0.8, metalness: 0 });
    anim.lit.push({ m, day, boost }); return m;
  };
  mat.lightStrip = litMat(0xffc98a, 0.55, 1.5);

  /* ---------- small helpers ---------- */
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const tex = (c) => { const t = env.canvasTex(c, true, 1, 1); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
  const signTex = (lines, o = {}) => tex(canvas(1024, Math.round(1024 * (o.h || 0.5) / (o.w || 2)), (x, W, H) => {
    x.fillStyle = o.bg || '#14532d'; x.fillRect(0, 0, W, H);
    x.strokeStyle = o.fg || '#ffffff'; x.lineWidth = Math.max(4, H * 0.035); x.strokeRect(x.lineWidth, x.lineWidth, W - 2 * x.lineWidth, H - 2 * x.lineWidth);
    x.fillStyle = o.fg || '#ffffff'; x.textAlign = o.align || 'center'; x.textBaseline = 'middle';
    const n = lines.length, fs = Math.min(H / (n * 1.25), W / (Math.max(...lines.map((l) => l.length)) * 0.62));
    x.font = '700 ' + Math.round(fs) + 'px Arial, sans-serif';
    lines.forEach((l, i) => x.fillText(l, o.align === 'left' ? W * 0.07 : W / 2, H * (i + 0.5) / n, W * 0.9));
  }));
  const signMat = (lines, o = {}) => { const t = signTex(lines, o);
    return std({ map: t, roughness: 0.5, metalness: 0.15, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.16, envMapIntensity: 0.5 }); };
  function box(parent, m, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) {
    const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    q.position.set(x, y, z); q.rotation.order = 'YXZ'; q.rotation.set(rx, ry, rz);
    q.castShadow = true; q.receiveShadow = true; parent.add(q); return q;
  }
  function cyl(parent, m, r0, r1, h, x, y, z, seg = 16, rx = 0, rz = 0) {
    const q = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m);
    q.position.set(x, y, z); q.rotation.set(rx, 0, rz);
    q.castShadow = true; q.receiveShadow = true; parent.add(q); return q;
  }
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function bar(parent, m, a, b, r = 0.035) {
    const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
    const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), m);
    q.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    q.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize());
    q.castShadow = true; parent.add(q); return q;
  }
  const xf = (ox, oz, ry, lx, lz) => [ox + Math.cos(ry) * lx + Math.sin(ry) * lz, oz - Math.sin(ry) * lx + Math.cos(ry) * lz];
  const seat = (x, z, th) => places.extra.push({ x: x + Math.sin(th) * 0.55, y: Y, z: z + Math.cos(th) * 0.55, th, drop: 0, k: 'bench' });
  /* flat ellipse disc / annulus, world UVs */
  function ellipse(cx, cz, rx, rz, m, y, irx = 0, irz = 0) {
    const seg = low ? 64 : 96, pos = [], uv = [], idx = [];
    for (let j = 0; j <= seg; j++) { const t = j / seg * Math.PI * 2, co = Math.cos(t), si = Math.sin(t);
      for (const [ax, az] of [[irx, irz], [rx, rz]]) { const px = cx + co * ax, pz = cz + si * az; pos.push(px, 0, pz); uv.push(px / 3, pz / 3); } }
    for (let j = 0; j < seg; j++) { const a = j * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const nor = new Float32Array(pos.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
    const q = new THREE.Mesh(geo, m); q.position.y = y; q.receiveShadow = true; g.add(q); return q;
  }
  /* a board on a post: face (+z local) turned by ry, optional second face */
  function board(x, z, ry, w, h, topY, faceMat, both = false) {
    const G = new THREE.Group(); G.position.set(x, Y, z); G.rotation.y = ry; g.add(G);
    cyl(G, mat.steel, 0.045, 0.055, topY - Y, 0, (topY - Y) / 2, 0, 12);
    box(G, mat.steel, w + 0.06, h + 0.06, 0.05, 0, topY - h / 2, -0.01);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
    f.position.set(0, topY - h / 2, 0.025); G.add(f);
    if (both) { const b = f.clone(); b.position.z = -0.045; b.rotation.y = Math.PI; G.add(b); }
    solids.circle(x, z, 0.1);
    return G;
  }

  /* ---------- bus-stop shelters at the painted boxes ---------- */
  for (const s of BUS_SHELTERS) {
    const G = new THREE.Group(); G.position.set(s.x, Y, s.z); G.rotation.y = s.ry; g.add(G);
    const L = s.len, D = s.depth;
    box(G, M.paving, L + 0.6, 0.05, D + 0.7, 0, 0.025, 0);                       /* shelter pad */
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      cyl(G, mat.steel, 0.05, 0.05, 2.5, sx * (L / 2 - 0.15), 1.25, sz * (D / 2 - 0.1), 12);
    box(G, mat.steel, L + 0.5, 0.09, D + 0.55, 0, 2.56, 0.08, 0, 0.045);          /* roof, slight fall to the road */
    box(G, mat.teal, L + 0.5, 0.3, 0.06, 0, 2.42, D / 2 + 0.32);                  /* fascia */
    const name = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.27),
      signMat(['BUS STOP'], { w: 2.6, h: 0.27, bg: '#177e7a' }));
    name.position.set(0, 2.42, D / 2 + 0.36); G.add(name);
    box(G, mat.lightStrip, L - 1, 0.035, 0.12, 0, 2.48, 0.1);                     /* under-roof light */
    const back = box(G, mat.glass, L - 0.3, 1.75, 0.03, 0, 1.18, -D / 2 + 0.1); back.castShadow = false;
    for (const sx of [-1, 1]) { const side = box(G, mat.glass, 0.03, 1.75, D - 0.25, sx * (L / 2 - 0.15), 1.18, -0.05); side.castShadow = false; }
    box(G, mat.alu, L - 0.3, 0.06, 0.06, 0, 2.08, -D / 2 + 0.1);
    box(G, mat.alu, L - 0.3, 0.06, 0.06, 0, 0.3, -D / 2 + 0.1);
    /* bench: three timber slats on steel brackets */
    for (let i = 0; i < 3; i++) box(G, M.oak, L - 1.4, 0.045, 0.13, -0.3, 0.46, -0.48 + i * 0.16);
    for (const bx of [-2.2, -0.3, 1.6]) box(G, mat.steel, 0.07, 0.44, 0.42, bx, 0.22, -0.32);
    /* route board inside the east end of the back glass */
    const route = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.3),
      signMat(['BUS', '1  Studio · Lake', '2  Roundabout', '3  Beach', 'every 15 min'],
        { w: 0.95, h: 1.3, bg: '#f4f1e8', fg: '#173a2e', align: 'left' }));
    route.position.set(L / 2 - 0.75, 1.35, -D / 2 + 0.16); G.add(route);
    /* solids: glass back + sides and the bench; the front stays open to walk in */
    const seg = (ax, az, bx, bz) => { const a = xf(s.x, s.z, s.ry, ax, az), b = xf(s.x, s.z, s.ry, bx, bz); solids.seg(a[0], a[1], b[0], b[1], 0.07); };
    seg(-L / 2, -D / 2 + 0.1, L / 2, -D / 2 + 0.1);
    seg(-L / 2 + 0.15, -D / 2, -L / 2 + 0.15, D / 2 - 0.1);
    seg(L / 2 - 0.15, -D / 2, L / 2 - 0.15, D / 2 - 0.1);
    const bc = xf(s.x, s.z, s.ry, -0.3, -0.32);
    solids.box(bc[0], bc[1], (L - 1.4) / 2, 0.24, s.ry);
    for (const o of [-1.5, 0.9]) { const c = xf(s.x, s.z, s.ry, o, -0.32); seat(c[0], c[1], s.ry); }
  }

  /* ---------- the park on the west Studio-approach lawn ---------- */
  {
    const P = PARK, lawnY = 0.29;
    /* jogging ring: red-brown, two lanes, white lane lines */
    const trackTex = env.canvasTex(canvas(256, 256, (x, W, H) => {
      x.fillStyle = '#8a4632'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 9000; i++) { x.fillStyle = i % 2 ? 'rgba(60,28,18,0.25)' : 'rgba(196,120,88,0.22)';
        x.fillRect(Math.random() * W, Math.random() * H, 1.6, 1.6); }
    }), true, 1, 1);
    const T = P.track;
    ellipse(T.x, T.z, T.rx + T.width / 2, T.rz + T.width / 2,
      std({ map: trackTex, roughness: 0.95, metalness: 0, envMapIntensity: 0.35 }), 0.32,
      T.rx - T.width / 2, T.rz - T.width / 2);
    const lineMat = std({ color: 0xf0ece0, roughness: 0.7, metalness: 0 });
    for (const k of [-T.width / 2 + 0.09, 0, T.width / 2 - 0.09])
      ellipse(T.x, T.z, T.rx + k + 0.045, T.rz + k + 0.045, lineMat, 0.327, T.rx + k - 0.045, T.rz + k - 0.045);
    /* soft play surfacing inside the ring */
    ellipse(P.surfacing.x, P.surfacing.z, P.surfacing.rx, P.surfacing.rz,
      std({ color: 0x3d7a72, roughness: 1, metalness: 0, envMapIntensity: 0.3 }), 0.315);
    ellipse(P.surfacing.x, P.surfacing.z, P.surfacing.rx * 0.55, P.surfacing.rz * 0.55,
      std({ color: 0xb4663f, roughness: 1, metalness: 0, envMapIntensity: 0.3 }), 0.318);

    /* swings: A-frame, top bar, two animated seats */
    { const S = P.swings, G = new THREE.Group(); G.position.set(S.x, lawnY, S.z); g.add(G);
      for (const sx of [-1, 1]) { bar(G, mat.blue, [sx * S.len / 2, 0, -0.75], [sx * S.len / 2, 2.35, 0], 0.045);
        bar(G, mat.blue, [sx * S.len / 2, 0, 0.75], [sx * S.len / 2, 2.35, 0], 0.045);
        solids.circle(S.x + sx * S.len / 2, S.z, 0.55); }
      bar(G, mat.blue, [-S.len / 2 - 0.2, 2.35, 0], [S.len / 2 + 0.2, 2.35, 0], 0.05);
      [-1, 1].forEach((sx, i) => { const piv = new THREE.Group(); piv.position.set(sx * 1.05, 2.32, 0); G.add(piv);
        for (const cx of [-0.24, 0.24]) bar(piv, mat.alu, [cx, 0, 0], [cx, -1.62, 0], 0.016);
        box(piv, i ? mat.yellow : mat.red, 0.58, 0.05, 0.3, 0, -1.66, 0);
        anim.swings.push({ piv, ph: i * 1.9 }); }); }

    /* slide: platform, ladder, chute with side rails */
    { const S = P.slide, G = new THREE.Group(); G.position.set(S.x, lawnY, S.z); G.rotation.y = S.ry; g.add(G);
      box(G, mat.teal, 1.25, 0.1, 1.25, 0, 1.52, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(G, mat.steel, 0.04, 0.04, 1.52, sx * 0.52, 0.76, sz * 0.52, 10);
      for (const sx of [-1, 1]) { bar(G, mat.yellow, [sx * 0.58, 1.57, -0.58], [sx * 0.58, 2.25, -0.58], 0.03);
        bar(G, mat.yellow, [sx * 0.58, 2.25, -0.58], [sx * 0.58, 2.25, 0.45], 0.03); }
      bar(G, mat.yellow, [-0.58, 2.25, -0.58], [0.58, 2.25, -0.58], 0.03);
      for (let i = 0; i < 5; i++) box(G, mat.alu, 0.62, 0.045, 0.2, 0, 0.3 + i * 0.3, -0.95 + i * 0.09);
      for (const sx of [-1, 1]) bar(G, mat.steel, [sx * 0.36, 0.1, -1.15], [sx * 0.36, 1.55, -0.62], 0.032);
      const chute = box(G, mat.red, 0.58, 0.07, 3.1, 0, 0.86, 2.0, 0, 0.45);
      chute.castShadow = true;
      for (const sx of [-1, 1]) bar(G, mat.red, [sx * 0.3, 1.62, 0.62], [sx * 0.3, 0.38, 3.45], 0.035);
      solids.box(S.x, S.z, 0.75, 0.75, S.ry);
      const toe = xf(S.x, S.z, S.ry, 0, 2.6); solids.circle(toe[0], toe[1], 0.55); }

    /* seesaw: gentle animated tilt */
    { const S = P.seesaw, G = new THREE.Group(); G.position.set(S.x, lawnY, S.z); g.add(G);
      cyl(G, mat.blue, 0.09, 0.13, 0.62, 0, 0.31, 0, 12);
      box(G, mat.blue, 0.7, 0.1, 0.5, 0, 0.05, 0);
      const piv = new THREE.Group(); piv.position.y = 0.66; G.add(piv);
      box(piv, mat.yellow, S.len, 0.09, 0.34, 0, 0, 0);
      for (const sx of [-1, 1]) { box(piv, sx < 0 ? mat.red : mat.teal, 0.5, 0.06, 0.4, sx * (S.len / 2 - 0.35), 0.08, 0);
        bar(piv, mat.steel, [sx * (S.len / 2 - 0.85), 0.05, -0.16], [sx * (S.len / 2 - 0.85), 0.42, -0.16], 0.025);
        bar(piv, mat.steel, [sx * (S.len / 2 - 0.85), 0.42, -0.16], [sx * (S.len / 2 - 0.85), 0.42, 0.16], 0.025); }
      anim.seesaw = piv;
      solids.box(S.x, S.z, S.len / 2, 0.3, 0); }

    /* climbing frame: a barred dome */
    { const C = P.climbing, G = new THREE.Group(); G.position.set(C.x, lawnY, C.z); g.add(G);
      const levels = [[0.05, C.r], [0.65, C.r * 0.92], [1.2, C.r * 0.72], [1.65, C.r * 0.42], [1.9, 0.12]];
      const N = low ? 8 : 10, pt = (li, i) => { const t = i / N * Math.PI * 2;
        return [Math.cos(t) * levels[li][1], levels[li][0], Math.sin(t) * levels[li][1]]; };
      for (let li = 0; li < levels.length - 1; li++) for (let i = 0; i < N; i++) {
        bar(G, li % 2 ? mat.orange : mat.teal, pt(li, i), pt(li + 1, i), 0.032);
        if (li < 3) bar(G, mat.alu, pt(li + 1, i), pt(li + 1, (i + 1) % N), 0.026); }
      solids.circle(C.x, C.z, C.r * 0.88); }

    /* park benches (visual + solid + registered seats) and corner trees */
    for (const b of P.benches) {
      bench(K, b.x, lawnY, b.z, 2, b.th, 'oak');
      const G = new THREE.Group(); G.position.set(b.x, lawnY, b.z); G.rotation.y = b.th; g.add(G);
      for (const sx of [-1, 1]) bar(G, mat.steel, [sx * 0.82, 0.45, -0.2], [sx * 0.82, 0.92, -0.3], 0.03);
      for (let i = 0; i < 2; i++) box(G, M.oak, 1.9, 0.11, 0.035, 0, 0.68 + i * 0.2, -0.26 - i * 0.045, 0, -0.22);
      solids.box(b.x, b.z, 1.02, 0.3, b.th);
      for (const o of [-0.5, 0.5]) { const c = xf(b.x, b.z, b.th, o, 0); seat(c[0], c[1], b.th); }
    }
    P.trees.forEach((t, i) => { tree(K, t.x, lawnY, t.z, 6.5 + i, 2080 + i * 17, 0); solids.circle(t.x, t.z, 0.22); });
    board(P.sign.x, P.sign.z, P.sign.ry, 1.7, 0.5, 2.1,
      signMat(['Studio Park', 'play · jogging track'], { w: 1.7, h: 0.5, bg: '#14532d' }), true);
  }

  /* ---------- outdoor cafe seating at the Build cafe front ---------- */
  CAFE.tables.forEach((t, ti) => {
    cyl(g, mat.white, 0.56, 0.56, 0.05, t.x, Y + 0.74, t.z, 28);
    cyl(g, mat.steel, 0.035, 0.035, 0.72, t.x, Y + 0.36, t.z, 10);
    cyl(g, mat.steel, 0.27, 0.29, 0.03, t.x, Y + 0.015, t.z, 20);
    cyl(g, mat.steel, 0.028, 0.028, 2.5, t.x, Y + 1.25, t.z, 10);                 /* umbrella pole */
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.38, 0.48, low ? 8 : 12, 1, true),
      ti % 2 ? mat.terra : mat.cream);
    canopy.position.set(t.x, Y + 2.42, t.z); canopy.castShadow = true; g.add(canopy);
    cyl(g, mat.steel, 0.02, 0.02, 0.22, t.x, Y + 2.72, t.z, 8);
    solids.circle(t.x, t.z, 0.14);   /* umbrella pole; the table itself stays ghost so a sitter can slide in */
    /* three chairs a table, the fourth side left open to the forecourt */
    [Math.PI / 2, -Math.PI / 2, ti % 2 ? 0 : Math.PI].forEach((a) => {
      const cx = t.x + Math.sin(a) * 0.88, cz = t.z + Math.cos(a) * 0.88, th = Math.atan2(t.x - cx, t.z - cz);
      const G = new THREE.Group(); G.position.set(cx, Y, cz); G.rotation.y = th; g.add(G);
      box(G, M.oak, 0.44, 0.04, 0.42, 0, 0.46, 0);
      box(G, M.oak, 0.44, 0.36, 0.035, 0, 0.76, -0.2, 0, -0.1);
      for (const sx of [-1, 1]) { box(G, mat.steel, 0.035, 0.46, 0.035, sx * 0.19, 0.23, 0.18);
        box(G, mat.steel, 0.035, 0.92, 0.035, sx * 0.19, 0.46, -0.2); }
      seat(cx, cz, th);
    });
  });
  CAFE.planters.forEach((p, i) => { planter(K, p.x, Y, p.z, 1.5, 0.6, 0.52, 31 + i);
    solids.box(p.x, p.z, 0.78, 0.33, 0); });

  /* ---------- sign boards ---------- */
  for (const s of DIRECTION_SIGNS)
    board(s.x, s.z, s.ry, 2.7, 1.5, 3.3, signMat(s.lines, { w: 2.7, h: 1.5, bg: '#14532d', align: 'left' }));
  for (const s of STREET_PLATES)
    board(s.x, s.z, s.ry, 2.1, 0.42, 2.9, signMat([s.name], { w: 2.1, h: 0.42, bg: '#1d3a5f' }), true);

  /* ---------- dustbins, instanced along the footpaths ---------- */
  { const body = new THREE.CylinderGeometry(0.27, 0.22, 0.74, low ? 12 : 18); body.translate(0, Y + 0.37, 0);
    const rim = new THREE.TorusGeometry(0.27, 0.035, 8, low ? 14 : 22); rim.rotateX(Math.PI / 2); rim.translate(0, Y + 0.74, 0);
    const d = new THREE.Object3D();
    for (const geo of [body, rim]) { const im = new THREE.InstancedMesh(geo, mat.greenBin, DUSTBINS.length);
      DUSTBINS.forEach((b, i) => { d.position.set(b.x, 0, b.z); d.rotation.set(0, 0, 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
      im.castShadow = true; im.receiveShadow = true; g.add(im); }
    for (const b of DUSTBINS) solids.circle(b.x, b.z, 0.3); }

  /* ---------- ATM kiosk, vending machines, post box ---------- */
  { const G = new THREE.Group(); G.position.set(ATM.x, Y, ATM.z); G.rotation.y = ATM.ry; g.add(G);
    box(G, M.paving, 2.6, 0.05, 2.2, 0, 0.025, 0.2);
    box(G, mat.blue, 1.7, 2.45, 1.15, 0, 1.23, 0);
    box(G, mat.steel, 2.1, 0.09, 1.7, 0, 2.58, 0.18, 0, 0.06);
    const head = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.42),
      signMat(['ATM · 24h'], { w: 1.6, h: 0.42, bg: '#f4f1e8', fg: '#173a6e' }));
    head.position.set(0, 2.18, 0.59); G.add(head);
    const screenTex = tex(canvas(512, 640, (x, W, H) => {
      x.fillStyle = '#0e2a4a'; x.fillRect(0, 0, W, H); x.fillStyle = '#7fd0ff'; x.fillRect(36, 36, W - 72, 150);
      x.fillStyle = '#0e2a4a'; x.font = '700 54px Arial'; x.textAlign = 'center'; x.fillText('WELCOME', W / 2, 128);
      x.fillStyle = '#dcefff'; x.font = '600 40px Arial';
      ['Insert card', 'Cash · Balance', 'Mini statement'].forEach((l, i) => x.fillText(l, W / 2, 280 + i * 92));
    }));
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.9),
      std({ map: screenTex, emissive: 0xffffff, emissiveMap: screenTex, emissiveIntensity: 0.75, roughness: 0.35 }));
    scr.position.set(-0.32, 1.35, 0.59); G.add(scr); anim.lit.push({ m: scr.material, day: 0.75, boost: 0.8 });
    box(G, mat.steel, 0.34, 0.5, 0.04, 0.48, 1.42, 0.59);                        /* keypad panel */
    box(G, mat.yellow, 0.3, 0.035, 0.03, 0.48, 1.78, 0.6);                        /* card slot */
    box(G, mat.steel, 0.62, 0.16, 0.04, -0.32, 0.72, 0.59);                       /* cash slot */
    box(G, mat.lightStrip, 1.7, 0.04, 0.1, 0, 2.5, 0.75);
    solids.box(ATM.x, ATM.z, 0.88, 0.62, ATM.ry); }

  VENDING.forEach((v, vi) => {
    const G = new THREE.Group(); G.position.set(v.x, Y, v.z); G.rotation.y = v.ry; g.add(G);
    box(G, vi ? mat.teal : mat.red, 1.05, 1.95, 0.78, 0, 0.98, 0);
    const frontTex = tex(canvas(512, 900, (x, W, H) => {
      x.fillStyle = '#101418'; x.fillRect(0, 0, W, H);
      const cols = ['#e23b2e', '#f2a81c', '#2e9e5b', '#2e6fe2', '#e86ab0', '#7a4fd0'];
      for (let r = 0; r < 4; r++) { x.fillStyle = 'rgba(220,235,245,0.16)'; x.fillRect(28, 70 + r * 168, W - 150, 140);
        for (let c = 0; c < 4; c++) { x.fillStyle = cols[(r * 4 + c + vi) % cols.length];
          x.beginPath(); x.roundRect(48 + c * 82, 92 + r * 168, 58, 104, 10); x.fill();
          x.fillStyle = 'rgba(255,255,255,0.75)'; x.fillRect(48 + c * 82, 92 + r * 168, 58, 26); } }
      x.fillStyle = '#f4f1e8'; x.font = '700 44px Arial'; x.textAlign = 'center';
      x.fillText(vi ? 'SNACKS' : 'DRINKS', W / 2, 52);
      x.fillStyle = '#05070a'; x.fillRect(60, H - 130, W - 220, 84);
    }));
    const front = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.72),
      std({ map: frontTex, emissive: 0xffffff, emissiveMap: frontTex, emissiveIntensity: 0.85, roughness: 0.3 }));
    front.position.set(0, 1.02, 0.4); G.add(front); anim.lit.push({ m: front.material, day: 0.85, boost: 0.9 });
    box(G, mat.steel, 0.16, 0.3, 0.04, 0.42, 1.35, 0.4);
    solids.box(v.x, v.z, 0.56, 0.43, v.ry);
  });

  { const G = new THREE.Group(); G.position.set(POST_BOX.x, Y, POST_BOX.z); g.add(G);
    cyl(G, mat.red, 0.34, 0.36, 1.05, 0, 0.55, 0, 24);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat.red);
    dome.position.y = 1.07; dome.scale.y = 0.72; dome.castShadow = true; G.add(dome);
    cyl(G, mat.steel, 0.38, 0.4, 0.1, 0, 0.05, 0, 24);
    box(G, mat.steel, 0.44, 0.07, 0.05, 0, 0.92, -0.33);                          /* slot, to the road */
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.2),
      signMat(['POST'], { w: 0.44, h: 0.2, bg: '#f4f1e8', fg: '#b3231b' }));
    plate.position.set(0, 0.66, -0.355); plate.rotation.y = Math.PI; G.add(plate);
    solids.circle(POST_BOX.x, POST_BOX.z, 0.42); }

  /* ---------- petrol pump, east arm south edge ---------- */
  { const P = PETROL, G = new THREE.Group(); g.add(G);
    box(G, M.paving, P.w, 0.09, P.d, P.x, Y + 0.0, P.z);                         /* forecourt slab */
    box(G, M.paving, P.driveway.w, 0.05, P.driveway.d, P.driveway.x, 0.145, P.driveway.z); /* driveway apron over kerb */
    for (const sx of [-1, 1]) box(G, mat.white, 0.14, 0.02, P.d - 2, P.x + sx * (P.w / 2 - 0.5), 0.21, P.z);
    /* canopy on four columns, lit underside, orange fascia */
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      cyl(G, mat.steel, 0.14, 0.16, P.canopy.h, P.canopy.x + sx * (P.canopy.w / 2 - 0.7), Y + P.canopy.h / 2, P.canopy.z + sz * (P.canopy.d / 2 - 0.7), 14);
      solids.circle(P.canopy.x + sx * (P.canopy.w / 2 - 0.7), P.canopy.z + sz * (P.canopy.d / 2 - 0.7), 0.2); }
    box(G, mat.white, P.canopy.w, 0.32, P.canopy.d, P.canopy.x, Y + P.canopy.h + 0.16, P.canopy.z);
    box(G, mat.orange, P.canopy.w + 0.06, 0.34, 0.08, P.canopy.x, Y + P.canopy.h + 0.16, P.canopy.z - P.canopy.d / 2 - 0.02);
    /* v209 weathering: corten/rust drip edge under the canopy fascia, rust collars at the column feet */
    for (const sz of [-1, 1]) box(G, M.corten, P.canopy.w + 0.1, 0.09, 0.1, P.canopy.x, Y + P.canopy.h - 0.04, P.canopy.z + sz * (P.canopy.d / 2 + 0.01));
    for (const sx of [-1, 1]) { box(G, M.corten, 0.1, 0.09, P.canopy.d + 0.1, P.canopy.x + sx * (P.canopy.w / 2 + 0.01), Y + P.canopy.h - 0.04, P.canopy.z);
      for (const sz of [-1, 1]) cyl(G, M.corten, 0.21, 0.24, 0.34, P.canopy.x + sx * (P.canopy.w / 2 - 0.7), Y + 0.17, P.canopy.z + sz * (P.canopy.d / 2 - 0.7), 14); }
    const cname = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.32),
      signMat(['MIND CURATOR PETROL'], { w: 4.6, h: 0.32, bg: '#e86a17' }));
    cname.position.set(P.canopy.x, Y + P.canopy.h + 0.16, P.canopy.z - P.canopy.d / 2 - 0.07);
    cname.rotation.y = Math.PI; G.add(cname);
    for (const px of [-4.5, 0, 4.5]) box(G, mat.lightStrip, 2.6, 0.04, 0.5, P.canopy.x + px, Y + P.canopy.h - 0.03, P.canopy.z);
    /* two pumps on an island, screens lit, hoses looped */
    box(G, M.granite, 8.4, 0.14, 1.7, P.x, 0.26, P.canopy.z);
    for (const p of P.pumps) {
      const PG = new THREE.Group(); PG.position.set(p.x, 0.33, p.z); G.add(PG);
      box(PG, mat.white, 0.72, 1.38, 0.52, 0, 0.69, 0);
      box(PG, mat.orange, 0.76, 0.3, 0.56, 0, 1.28, 0);
      const scrTex = tex(canvas(256, 320, (x, W, H) => {
        x.fillStyle = '#0c1c26'; x.fillRect(0, 0, W, H); x.fillStyle = '#9fe8ff';
        x.font = '700 52px Arial'; x.textAlign = 'center'; x.fillText('104.9', W / 2, 96);
        x.font = '600 34px Arial'; x.fillStyle = '#dcefff';
        x.fillText('PETROL', W / 2, 176); x.fillText('DIESEL 92.4', W / 2, 240);
      }));
      for (const sz of [-1, 1]) { const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.62),
          std({ map: scrTex, emissive: 0xffffff, emissiveMap: scrTex, emissiveIntensity: 0.7, roughness: 0.35 }));
        scr.position.set(0, 0.86, sz * 0.27); if (sz < 0) scr.rotation.y = Math.PI; PG.add(scr);
        anim.lit.push({ m: scr.material, day: 0.7, boost: 0.8 }); }
      const hose = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.032, 8, 22, Math.PI * 1.25), mat.steel);
      hose.position.set(0.42, 0.78, 0); hose.rotation.z = -0.5; hose.castShadow = true; PG.add(hose);
      box(PG, mat.steel, 0.09, 0.3, 0.09, 0.44, 1.12, 0.18);
      solids.box(p.x, p.z, 0.45, 0.36, 0); }
    /* small shop at the back of the forecourt */
    box(G, mat.white, P.shop.w, 3.1, P.shop.d, P.shop.x, Y + 1.55, P.shop.z);
    box(G, mat.steel, P.shop.w + 0.5, 0.22, P.shop.d + 0.5, P.shop.x, Y + 3.2, P.shop.z);
    const shopGlass = box(G, mat.glass, P.shop.w - 1.6, 2.1, 0.05, P.shop.x, Y + 1.25, P.shop.z - P.shop.d / 2 - 0.02);
    shopGlass.castShadow = false;
    box(G, mat.lightStrip, P.shop.w - 2, 0.05, 0.08, P.shop.x, Y + 2.42, P.shop.z - P.shop.d / 2 - 0.06);
    const sname = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.55),
      signMat(['PETROL · SHOP · AIR'], { w: 5.4, h: 0.55, bg: '#173a2e' }));
    sname.position.set(P.shop.x, Y + 2.82, P.shop.z - P.shop.d / 2 - 0.04); sname.rotation.y = Math.PI; G.add(sname);
    solids.box(P.shop.x, P.shop.z, P.shop.w / 2, P.shop.d / 2, 0);
    /* price board totem by the footpath */
    const BG = new THREE.Group(); BG.position.set(P.priceBoard.x, Y, P.priceBoard.z); BG.rotation.y = P.priceBoard.ry; g.add(BG);
    cyl(BG, mat.steel, 0.07, 0.09, 3.6, 0, 1.8, 0, 12);
    box(BG, mat.steel, 1.66, 2.3, 0.1, 0, 2.55, 0);
    const priceMat = signMat(['PETROL', '104.9', 'DIESEL', '92.4'], { w: 1.55, h: 2.15, bg: '#10231c' });
    for (const sz of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 2.15), priceMat);
      f.position.set(0, 2.55, sz * 0.06); if (sz < 0) f.rotation.y = Math.PI; BG.add(f); }
    solids.box(P.priceBoard.x, P.priceBoard.z, 0.85, 0.14, P.priceBoard.ry); }

  /* ---------- pedestrian signals at the arm-middle zebras ---------- */
  { const pedTex = (walk) => tex(canvas(128, 160, (x, W, H) => {
      x.fillStyle = '#0b0b0d'; x.fillRect(0, 0, W, H);
      x.strokeStyle = x.fillStyle = walk ? '#39e07a' : '#ff4030'; x.lineWidth = 11; x.lineCap = 'round';
      x.beginPath(); x.arc(64, 34, 13, 0, 7); x.fill();
      x.beginPath(); x.moveTo(64, 50); x.lineTo(64, 92); x.stroke();
      x.beginPath(); x.moveTo(64, 62); x.lineTo(walk ? 38 : 44, 84); x.moveTo(64, 62); x.lineTo(walk ? 92 : 84, 80); x.stroke();
      x.beginPath(); x.moveTo(64, 92); x.lineTo(walk ? 40 : 50, 132); x.moveTo(64, 92); x.lineTo(walk ? 90 : 78, 132); x.stroke();
    }));
    const walkTex = pedTex(true), stopTex = pedTex(false);
    for (const p of PED_SIGNALS) {
      const G = new THREE.Group(); G.position.set(p.x, Y, p.z); G.rotation.y = p.ry; g.add(G);
      cyl(G, mat.steel, 0.05, 0.07, 2.9, 0, 1.45, 0, 12);
      box(G, mat.steel, 0.4, 0.56, 0.24, 0, 2.72, 0);
      box(G, mat.yellow, 0.44, 0.06, 0.3, 0, 3.03, 0.02);
      const mats = [stopTex, walkTex].map((map) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.12 }));
      mats.forEach((m) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.46), m);
        f.position.set(0, 2.72, 0.13); G.add(f); });
      anim.ped.push({ arm: p.arm, mats });
      solids.circle(p.x, p.z, 0.12);
    } }

  /* ---------- warm glow on the existing street lamp heads at night ---------- */
  { const coneGeo = new THREE.ConeGeometry(2.7, 7.6, low ? 12 : 20, 1, true);
    coneGeo.translate(0, -3.8, 0);
    const coneMat = new THREE.MeshBasicMaterial({ color: 0xffc98a, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const cones = new THREE.InstancedMesh(coneGeo, coneMat, LAMP_HEADS.length);
    const d = new THREE.Object3D();
    LAMP_HEADS.forEach((h, i) => { d.position.set(h.x, h.y, h.z); d.rotation.set(0, 0, 0); d.updateMatrix(); cones.setMatrixAt(i, d.matrix); });
    cones.frustumCulled = false; cones.renderOrder = 3; cones.visible = false; g.add(cones);
    anim.glow.push({ m: coneMat, mesh: cones, k: low ? 0.1 : 0.15 });
    if (!low) { const sphGeo = new THREE.SphereGeometry(0.62, 14, 10);
      const sphMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
      const sph = new THREE.InstancedMesh(sphGeo, sphMat, LAMP_HEADS.length);
      LAMP_HEADS.forEach((h, i) => { d.position.set(h.x, h.y - 0.08, h.z); d.updateMatrix(); sph.setMatrixAt(i, d.matrix); });
      sph.frustumCulled = false; sph.renderOrder = 3; sph.visible = false; g.add(sph);
      anim.glow.push({ m: sphMat, mesh: sph, k: 0.32 }); } }

  K.done(g);

  function tick(dt, night = 0, who, trafficClock = 0) {
    anim.t += dt; const t = anim.t, n = Math.max(0, Math.min(1, night || 0));
    if (!who || Math.hypot(who.x + 29, who.z + 40) < 140) for (const s of anim.swings) s.piv.rotation.x = Math.sin(t * 1.35 + s.ph) * 0.3; /* v220 park-only */
    if (anim.seesaw) anim.seesaw.rotation.z = Math.sin(t * 0.65) * 0.065;
    for (const p of anim.ped) { const walk = pedWalk(trafficClock, p.arm);
      p.mats[0].opacity = walk ? 0.1 : 1; p.mats[1].opacity = walk ? 1 : 0.08; }
    for (const l of anim.lit) l.m.emissiveIntensity = l.day + n * l.boost;
    for (const gl of anim.glow) { gl.mesh.visible = n > 0.02; gl.m.opacity = gl.k * n; }
  }
  tick(0, 0, null, 4);
  return { group: g, tick, features: CITYLIFE_FEATURES };
}
