/* CEO BUILDING — Phase 1 shell, exact stacked cutaway layout from Jai's reference image.
   Own three.js code. Local: origin centre, +z south/front (open cutaway face, as in the image).
   104 x 56 m at world (-112,-78), left/west of MindCurator Studio; floors .2 / 5 / 9.8 / 14.6, roof 19.4.
   Ground ENTRANCE|BILLIARDS|GARAGE|AQUARIUM; L1 MEETING|MEDIA|GOLF;
   L2 STUDIO LOUNGE|GYM under glass-bottom POOL; top CEO ROOM + pool terrace. */
import * as THREE from 'three';
import { kit, materials, plaque, leafBlob } from './kit.js?v=241';
import { places, plotBox, seatsOf } from './places.js?v=241';
import { makeLift } from './lift.js?v=241';
export const CEO_AT = { x: -112, z: -78, w: 104, d: 56 };
const F = [0.2, 5.0, 9.8, 14.6], ROOF = 19.4, HW = 52, HD = 28;
export function buildCEO(env) {
  const M0 = materials(env), std = (o) => new THREE.MeshStandardMaterial(o);
  const M = Object.assign({}, M0, {
    stone: M0.limestone, stoneD: M0.concreteD,
    walnut: M0.timber, walnutD: std({ color: 0x332016, roughness: .68 }),
    bronze: std({ color: 0xb0814e, metalness: .85, roughness: .3 }), black: std({ color: 0x16171b, roughness: .42, metalness: .4 }),
    cream: std({ color: 0xe7dcc8, roughness: .92 }), taupe: std({ color: 0x9a8872, roughness: .95 }),
    leather: std({ color: 0x7c4a2c, roughness: .55 }), leatherD: std({ color: 0x3e2c22, roughness: .6 }),
    rug: std({ color: 0xa89478, roughness: 1 }), rugD: std({ color: 0x2b2723, roughness: 1 }),
    marble: M0.stone, floor: M0.deck,
    floorD: M0.granite, green: std({ color: 0x3d6b34, roughness: 1 }),
    felt: std({ color: 0x1d6b45, roughness: .95 }), turf: std({ color: 0x4d9a45, roughness: 1 }),
    glass: M0.glassClear,
    water: std({ color: 0x27b6c8, transparent: true, opacity: .66, roughness: .06, metalness: .1, emissive: 0x0a5566, emissiveIntensity: .7 }),
    lit: std({ color: 0xffd9a0, emissive: 0xffb45e, emissiveIntensity: 2.4 }), flame: std({ color: 0xff8a2a, emissive: 0xff6a00, emissiveIntensity: 3 }),
    white: std({ color: 0xf2eee6, roughness: .5, metalness: .3 }), stoneL: M0.limestone, bronzeD: std({ color: 0x4a3420, roughness: .38, metalness: .75 }),
    glowWarm: std({ color: 0xffc98a, emissive: 0xff9a3e, emissiveIntensity: 1.15, roughness: .8 }), curtain: std({ color: 0x8a6f52, roughness: .96 }), red: std({ color: 0xb01818, roughness: .3, metalness: .55 }),
    silver: std({ color: 0xc9ced6, roughness: .22, metalness: .9 }), yellow: std({ color: 0xf5c400, roughness: .22, metalness: .45 }), carGlass: std({ color: 0x070b10, roughness: .05, metalness: .85 }), tyre: std({ color: 0x0a0a0b, roughness: .92 })
  });
  const G = new THREE.Group(); G.position.set(CEO_AT.x, 0, CEO_AT.z); env.scene.add(G);
  const K = kit(M), seats = [], dyn = [];
  const B = (k, w, h, d, x, y, z) => K.box(k, w, h, d, x, y, z);
  const RB = (k, w, h, d, x, y, z, r = .05) => K.rbox(k, w, h, d, x, y, z, r);
  const CY = (k, r, h, x, y, z, s = 20) => K.cyl(k, r, r, h, x, y, z, s);
  const CYA = (k, r, h, x, y, z, axis, seg = 20) => { const g = new THREE.CylinderGeometry(r, r, h, seg); if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); return K.add(k, g); };
  const RBR = (k, w, h, d, x, y, z, ry, r = .05) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateY(ry); g.translate(x, y, z); return K.add(k, g); };
  const sign = (t, x, y, z, ry = 0, w = 5, h = 1.18, size = .6) => { const p = plaque(env, t, w, h, { bg: '#171008', fg: '#ffe9c4', edge: 0x2a1c0e, border: '#b0814e', glow: .95, size, weight: 750 }); p.position.set(x, y, z); p.rotation.y = ry; p.userData.ghost = true; G.add(p); };
  /* painted scene screens: aquarium, media mountain, golf course */
  const scene = (kind, x, y, z, w, h) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
    if (kind === 'aqua') { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#0d7cae'); gr.addColorStop(1, '#04304e'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 110; i++) { g.fillStyle = ['#ffb35e', '#ff7a9a', '#7ae0ff', '#e8f4ff'][i % 4]; g.beginPath(); g.ellipse((i * 173) % 1024, 50 + (i * 97) % 320, 12 + (i % 5) * 4, 5 + (i % 3) * 2, 0, 0, 7); g.fill(); }
      g.fillStyle = '#9db8c8'; g.beginPath(); g.ellipse(700, 150, 95, 22, -.12, 0, 7); g.fill(); g.beginPath(); g.moveTo(790, 150); g.lineTo(855, 112); g.lineTo(850, 188); g.fill();
      for (let i = 0; i < 34; i++) { g.fillStyle = ['#e88a6a', '#c86aa8', '#5aa87a', '#d8b46a'][i % 4]; g.beginPath(); g.arc((i * 211) % 1024, 468 + (i % 4) * 9, 22 + (i % 6) * 7, 0, 7); g.fill(); } }
    else if (kind === 'golf') { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#bfe0f2'); gr.addColorStop(.42, '#7ab86a'); gr.addColorStop(1, '#3d8a3a'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
      g.fillStyle = '#2d6b34'; for (let i = 0; i < 26; i++) { const x = i * 42 + 8; g.beginPath(); g.moveTo(x, 230); g.lineTo(x + 16, 120 + (i % 5) * 18); g.lineTo(x + 32, 230); g.fill(); }
      g.fillStyle = '#8fd07a'; g.beginPath(); g.ellipse(512, 430, 430, 105, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(636, 330, 4, 62); g.beginPath(); g.moveTo(640, 330); g.lineTo(678, 342); g.lineTo(640, 354); g.fill(); }
    else { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#cfe4f4'); gr.addColorStop(.55, '#8aa8c4'); gr.addColorStop(1, '#4a5a6a'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
      const peak = (x, w2, h2, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x - w2, 430); g.lineTo(x, 430 - h2); g.lineTo(x + w2, 430); g.fill();
        g.fillStyle = '#f4f8fc'; g.beginPath(); g.moveTo(x - w2 * .22, 430 - h2 * .78); g.lineTo(x, 430 - h2); g.lineTo(x + w2 * .22, 430 - h2 * .78); g.lineTo(x + w2 * .08, 430 - h2 * .7); g.lineTo(x - w2 * .08, 430 - h2 * .7); g.fill(); };
      peak(240, 300, 330, '#5a708a'); peak(560, 360, 390, '#46586e'); peak(850, 280, 300, '#5f7692');
      g.fillStyle = '#7aa8c8'; g.fillRect(0, 430, 1024, 82); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso;
    const grp = new THREE.Group(); grp.position.set(x, y, z); grp.userData.ghost = true;
    const fr = new THREE.Mesh(new THREE.BoxGeometry(w + .2, h + .2, .12), M.black);
    const fc = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); fc.position.z = .07;
    grp.add(fr, fc); G.add(grp); };
  const chair = (x, y, z, ry, k = 'leatherD') => { const c = Math.cos(ry), s = Math.sin(ry), L = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    let p = L(0, 0); RBR(k, .74, .16, .7, p[0], y + .48, p[1], ry); p = L(0, -.37); RBR(k, .72, .88, .15, p[0], y + .96, p[1], ry);
    CY('black', .05, .42, x, y + .21, z, 10); CY('black', .34, .05, x, y + .03, z, 18); seats.push([x, y, z, ry]); };
  const sofa = (x, y, z, ry, w = 4.2, k = 'cream') => { const c = Math.cos(ry), s = Math.sin(ry), L = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    let p = L(0, 0); RBR(k, w, .55, 1.1, p[0], y + .42, p[1], ry); p = L(0, -.5); RBR(k, w, .98, .28, p[0], y + .8, p[1], ry);
    for (const e of [-1, 1]) { p = L(e * (w / 2 - .18), 0); RBR(k, .36, .74, 1.1, p[0], y + .62, p[1], ry); }
    const n = Math.max(2, Math.round(w / 1.5));
    for (let i = 0; i < n; i++) { p = L((i - (n - 1) / 2) * (w - .8) / n, .1); RBR(i % 2 ? 'taupe' : k, (w - .9) / n, .18, .84, p[0], y + .72, p[1], ry); seats.push([p[0], y, p[1], ry]); } };
  const table = (x, y, z, w, d, k = 'walnutD') => { RB(k, w, .11, d, x, y + .75, z, .04); for (const a of [-1, 1]) for (const b of [-1, 1]) B('black', .1, .72, .1, x + a * (w / 2 - .3), y + .36, z + b * (d / 2 - .3)); };
  let plantSeed = 7; const plant = (x, y, z, s = 1) => { CY('stoneD', .34 * s, .58 * s, x, y + .29 * s, z, 14); CY('walnutD', .05 * s, .85 * s, x, y + .95 * s, z, 8);
    K.add('leaf', leafBlob(x, y + 1.55 * s, z, .78 * s, .72 * s, .78 * s, 42, plantSeed += 13, .34 * s)); };
  const shelf = (x, y, z, w = 4.6) => { for (let i = 0; i < 4; i++) B('walnutD', w, .09, .46, x, y + .35 + i * .66, z);
    for (let i = 0; i < Math.floor(w / .17); i++) B(i % 3 ? 'taupe' : 'bronze', .1, .4, .32, x - w / 2 + .3 + i * .17, y + .62 + (i % 4) * .66, z);
    B('walnutD', .09, 2.7, .48, x - w / 2, y + 1.35, z); B('walnutD', .09, 2.7, .48, x + w / 2, y + 1.35, z); B('lit', w, .04, .04, x, y + 2.78, z + .2); };
  /* low wedge supercar, nose +z: extruded side profiles (not slabs), glass cabin,
     attached wing, Y lights, wheels turned with the car so nothing clips sideways */
  const supercar = (x, y, z, ry, k) => { const c = Math.cos(ry), s = Math.sin(ry), L = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    const put = (kk, g, dx, dy, dz) => { g.rotateY(ry); const p = L(dx, dz); g.translate(p[0], y + dy, p[1]); K.add(kk, g); };
    const part = (kk, w, h, d, dx, dy, dz, rx = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); put(kk, g, dx, dy, dz); };
    const profile = (kk, pts, w) => { const sh = new THREE.Shape(); pts.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: w - .12, bevelEnabled: true, bevelThickness: .06, bevelSize: .055, bevelSegments: 2 });
      g.translate(0, 0, -(w - .12) / 2); g.rotateY(-Math.PI / 2); put(kk, g, 0, 0, 0); };
    /* wedge body: pointed low nose, rising haunches, cut tail */
    profile(k, [[2.58,.30],[2.42,.50],[1.85,.64],[.95,.76],[-.55,.85],[-1.95,.93],[-2.48,.88],[-2.56,.52],[-2.28,.25],[1.95,.17],[2.42,.20]], 1.94);
    /* glass cabin set into the body, painted roof blade over it */
    profile('carGlass', [[1.08,.74],[.28,1.17],[-.72,1.21],[-1.62,.90],[-1.92,.82],[.75,.72]], 1.44);
    part(k, 1.18, .07, 1.15, 0, 1.205, -.28, .035);
    for (const a of [-1, 1]) {
      part('black', .07, .34, 1.02, a * .985, .58, -.92, 0, a * .1);          /* side intake */
      part('black', .035, .035, 1.28, a * 1.0, .72, .18);                    /* door shut line */
      part('black', .04, .05, .3, a * 1.0, .8, -.38);                        /* handle */
      part('black', .2, .09, .3, a * 1.08, .94, .72);                        /* mirror */
      part('black', .16, .12, 3.7, a * .94, .2, -.05);                       /* skirt */
      /* Y headlight: stem + two arms, on the nose face */
      part('lit', .07, .3, .05, a * .6, .55, 2.5, -.18, a * .18);
      part('lit', .07, .26, .05, a * .74, .62, 2.43, -.18, -a * .62);
      part('lit', .07, .22, .05, a * .47, .64, 2.5, -.18, a * .72);
      /* Y tail light */
      part('red', .07, .24, .05, a * .62, .72, -2.54, .1, -a * .2);
      part('red', .07, .22, .05, a * .76, .78, -2.52, .1, a * .62);
      part('red', .07, .2, .05, a * .49, .79, -2.54, .1, -a * .72);
      /* wing posts land on the rear deck */
      part('black', .09, .36, .14, a * .58, .98, -2.3, .12);
      part('black', .05, .3, .46, a * .96, 1.1, -2.42, -.1);                 /* endplate */
      const ex = new THREE.CylinderGeometry(.075, .075, .2, 18); ex.rotateX(Math.PI / 2); put('silver', ex, a * .3, .38, -2.56);
    }
    part('black', 1.96, .06, .44, 0, 1.14, -2.42, -.1);                      /* wing, on its posts */
    part('black', 1.86, .09, .42, 0, .2, 2.48, .06);                         /* splitter */
    part('black', 1.7, .2, .14, 0, .3, -2.52);                               /* diffuser */
    for (let i = -2; i <= 2; i++) part('black', .07, .26, .3, i * .32, .3, -2.56);   /* diffuser fins */
    part('black', 1.5, .3, .1, 0, .42, 2.52, -.12);                          /* front intake */
    for (let i = 0; i < 4; i++) part('black', 1.05, .035, .16, 0, .94 - i * .015, -1.78 - i * .2, .1);  /* rear deck louvers */
    for (const a of [-1, 1]) { part(k, .16, .2, 1.15, a * .98, .78, 1.58, 0, a * .22); part(k, .18, .24, 1.3, a * .98, .82, -1.58, 0, a * .22);  /* fender haunches */
      part('black', .06, .42, .72, a * 1.0, .5, -.35, 0, a * .3); }          /* side blade */
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const arch = new THREE.CylinderGeometry(.44, .44, .1, 28); arch.rotateZ(Math.PI / 2); put('black', arch, a * .9, .37, b * 1.58);
      const tyre = new THREE.CylinderGeometry(.365, .365, .3, 32); tyre.rotateZ(Math.PI / 2); put('tyre', tyre, a * .86, .365, b * 1.58);
      const rim = new THREE.CylinderGeometry(.235, .235, .32, 28); rim.rotateZ(Math.PI / 2); put('black', rim, a * .86, .365, b * 1.58);
      for (let i = 0; i < 5; i++) { const sp = new THREE.BoxGeometry(.34, .4, .065); sp.rotateX(i / 5 * Math.PI * 2); put('silver', sp, a * .86, .365, b * 1.58); }
      const hub = new THREE.CylinderGeometry(.07, .07, .35, 18); hub.rotateZ(Math.PI / 2); put('silver', hub, a * .86, .365, b * 1.58);
      part('yellow', .1, .2, .12, a * .92, .5, b * 1.58 - .18);              /* brake caliper */
    } };
  /* ---- grounds: huge plot, entrance court + turntable west, driveway south, garage ramp ---- */
  B('stoneD', 126, .18, 78, 0, .02, 8); B('floorD', 112, .08, 13, 0, .08, 36);
  /* driveway centred on the ENTRANCE (x=-43), running south to the west road */
  B('floorD', 13, .08, 52, -43, .08, 66);
  B('stone', 19, .1, 19, -43, .1, 42);                          /* paved apron round the turntable */
  /* proper circular turntable disc in front of the entrance doors */
  CY('bronze', 7.7, .14, -43, .18, 42, 64);
  CY('floorD', 7.35, .2, -43, .22, 42, 64);
  { const ring = new THREE.TorusGeometry(6.75, .07, 10, 72); ring.rotateX(Math.PI / 2); ring.translate(-43, .33, 42); K.add('lit', ring);
    const ring2 = new THREE.TorusGeometry(3.4, .045, 8, 56); ring2.rotateX(Math.PI / 2); ring2.translate(-43, .325, 42); K.add('bronze', ring2); }
  for (let i = 0; i < 12; i++) RBR('bronze', .09, .025, 6.4, -43 + Math.sin(i / 12 * Math.PI * 2) * 3.55, .325, 42 + Math.cos(i / 12 * Math.PI * 2) * 3.55, i / 12 * Math.PI * 2);
  CY('bronze', .55, .07, -43, .34, 42, 28);
  supercar(-43, .32, 42, .45, 'yellow');                        /* Lambo centred on the disc */
  for (let i = 0; i < 7; i++) B('floorD', 31, .16 + i * .02, 1.9, 4, .06 + i * .015, 42.5 - i * 1.9);  /* wide garage ramp, open mouth */
  for (const x of [-10.6, 18.6]) B('lit', .14, .05, 13.5, x, .2, 36);   /* ramp guide lights */
  for (const x of [-11.8, 19.8]) { B('stoneD', .9, 1.5, 14, x, .75, 37); B('lit', .09, .09, 13.6, x, 1.54, 37); }  /* ramp retaining walls */
  sign('GARAGE', 19.8, 2.05, 44.2, 0, 4.5, .7);   /* ramp sign on retaining wall, mouth stays open */
  for (let x = -52; x <= 52; x += 8) B('bronzeD', .07, .025, 12.4, x, .145, 36);      /* forecourt stone joints */
  /* aquarium lounge terrace in front, lower right as reference, steps down south */
  B('stone', 27, .55, 13, 39, .28, 38); B('marble', 27.4, .12, 13.4, 39, .6, 38); B('lit', 27.4, .06, .06, 39, .42, 44.75);
  for (let i = 0; i < 4; i++) B('stone', 10, .16, 1.15, 39, .5 - i * .15, 45.3 + i * 1.15);
  sofa(39, .66, 41.5, Math.PI, 8); sofa(28.5, .66, 36, Math.PI / 2, 5.5, 'taupe'); sofa(49.5, .66, 36, -Math.PI / 2, 5.5, 'taupe');
  table(39, .66, 37.5, 3.4, 1.6, 'marble'); plant(27, .66, 43, 1.15); plant(51, .66, 43, 1.15);
  for (const x of [-58, 58]) { CY('bronze', .14, .5, x, .35, 30.8, 10); const u = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 10), M.lit); u.position.set(x, .68, 30.8); u.userData.ghost = true; G.add(u); }
  /* no plants/lamps blocking entrance, garage mouth or aquarium front */

  /* ---- stacked slabs, staggered like the image, LED edge, dark fascia ---- */
  const stairHole = { x0: -35, x1: -13, z0: 1, z1: 21 };
  const slab = (y, x0, x1, z1, holes) => { let out = [[x0, x1, -HD - 1.5, z1]];
    for (const h of holes) { const next = [];
      for (const r of out) { if (h.x1 <= r[0] || h.x0 >= r[1] || h.z1 <= r[2] || h.z0 >= r[3]) { next.push(r); continue; }
        if (h.x0 > r[0]) next.push([r[0], h.x0, r[2], r[3]]); if (h.x1 < r[1]) next.push([h.x1, r[1], r[2], r[3]]);
        if (h.z0 > r[2]) next.push([Math.max(r[0], h.x0), Math.min(r[1], h.x1), r[2], h.z0]);
        if (h.z1 < r[3]) next.push([Math.max(r[0], h.x0), Math.min(r[1], h.x1), h.z1, r[3]]); }
      out = next; }
    for (const r of out) { const w = r[1] - r[0], d = r[3] - r[2]; if (w < .2 || d < .2) continue;
      B('floor', w, .42, d, (r[0] + r[1]) / 2, y - .21, (r[2] + r[3]) / 2); }
    B('stoneD', x1 - x0 + .5, .95, .42, (x0 + x1) / 2, y - .28, z1 + .08);              /* thick travertine fascia */
    B('bronzeD', x1 - x0 + .55, .16, .46, (x0 + x1) / 2, y - .72, z1 + .1);
    B('lit', x1 - x0 + .5, .08, .08, (x0 + x1) / 2, y - .86, z1 + .16); B('lit', x1 - x0 + .5, .05, .05, (x0 + x1) / 2, y + .16, z1 + .3);
    B('stoneD', .42, .95, z1 + HD + 2, x0 - .06, y - .28, (z1 - HD - 1.5) / 2); B('stoneD', .42, .95, z1 + HD + 2, x1 + .06, y - .28, (z1 - HD - 1.5) / 2);
    B('lit', .08, .08, z1 + HD + 2, x0 - .16, y - .86, (z1 - HD - 1.5) / 2); B('lit', .08, .08, z1 + HD + 2, x1 + .16, y - .86, (z1 - HD - 1.5) / 2);
    for (const cx of [x0, x1]) RBR('stoneL', 3.4, .95, .5, cx, y - .28, z1 + .02, cx === x0 ? .6 : -.6);  /* angled corner caps */ };
  slab(F[0], -54, 54, 30.5, []); slab(F[1], -56, 52, 32.5, [stairHole]); slab(F[2], -52, 56, 30.5, [stairHole]);
  slab(F[3], -56, 56, 32.5, [stairHole, { x0: 21, x1: 53, z0: -21, z1: 13 }]);   /* pool glass bottom over gym */
  /* roof slab over CEO room only, big overhang like the image */
  B('stoneD', 76, .5, 62, -19, ROOF, 0); B('black', 76.4, .34, 62.4, -19, ROOF - .42, 0); B('lit', 76.4, .07, .07, -19, ROOF - .62, 31.25);
  B('walnut', 72, .12, 58, -19, ROOF - .66, 0);

  /* ---- shell per floor: walnut slat back wall, stone side walls, open cutaway front ---- */
  for (let i = 0; i < 4; i++) { const y = F[i], h = 4.55;
    B('walnutD', 2 * HW, h, .4, 0, y + h / 2, -HD);
    for (let x = -50; x <= 50; x += 4) B('walnut', .34, h, .18, x, y + h / 2, -HD + .32);
    B('lit', 2 * HW - 2, .06, .06, 0, y + h - .25, -HD + .55);
    B('stone', .4, h, 2 * HD, -HW, y + h / 2, 0); B('stone', .4, h, 2 * HD, HW, y + h / 2, 0);
    for (let z = -24; z <= 24; z += 8) { B('bronze', .14, h, .3, -HW + .28, y + h / 2, z); B('bronze', .14, h, .3, HW - .28, y + h / 2, z); }
    /* slim front columns at zone divisions only — front stays open like the cutaway image */
    for (const x of [-HW, -34, -12, 26, HW]) { B('stoneL', 1.15, h, 1.15, x, y + h / 2, HD - .55); B('bronze', .12, h, .12, x, y + h / 2, HD + .08);
      K.bar('bronzeD', new THREE.Vector3(x, y + .25, HD - .55), new THREE.Vector3(x, y + h - .35, HD + 1.7), .17); }  /* piers + slab braces */
    B('lit', 2 * HW - 2, .06, .06, 0, y + h - .3, HD - 1.2);
    for (let x = -44; x <= 44; x += 16) { B('glowWarm', 5.5, 3.1, .08, x, y + 2.1, -HD + .52); B('curtain', 1.1, 3.4, .14, x - 3.6, y + 2.15, -HD + .58); B('curtain', 1.1, 3.4, .14, x + 3.6, y + 2.15, -HD + .58); }
    for (const x of [-HW, HW]) { B('stoneL', 1.5, h, 1.5, x, y + h / 2, HD - .6); B('bronze', .14, h, .14, x, y + h / 2, HD + .22); }
    B('walnutD', 2 * HW, .55, .5, 0, y + h - .1, HD - .4); B('lit', 2 * HW - 2, .06, .06, 0, y + h - .42, HD - .12);
  }
  /* zone partitions: walnut with wide openings, alternating ends */
  const part = (x, y, gapZ) => { const seg = (a, b) => { if (b - a > .2) B('walnut', .3, 4.55, b - a, x, y + 2.27, (a + b) / 2); };
    seg(-HD, gapZ - 3.5); seg(gapZ + 3.5, HD); B('walnut', .3, 1.15, 7, x, y + 3.97, gapZ); };
  part(-34, F[0], 18); part(-12, F[0], -16); part(26, F[0], 16);
  part(-12, F[1], 16); part(26, F[1], -14);
  part(0, F[2], 16); part(14, F[3], -18);
  /* fascia signs exactly as the image: mounted proud of each slab fascia (never under
     the slab overhang, where the proof showed them clipped), full plate clear of the slab */
  sign('BILLIARDS', -23, F[1] - .28, 33.25, 0, 15.5, 1.65, .8); sign('GARAGE', 7, F[1] - .28, 32.97, 0, 9, 1.35); sign('AQUARIUM', 39, F[1] - .28, 32.97, 0, 13, 1.35);
  sign('MEETING', -28, F[2] - .28, 30.97, 0, 12, 1.35); sign('MEDIA', 7, F[2] - .28, 30.97, 0, 9, 1.35); sign('GOLF', 39, F[2] - .28, 30.97, 0, 8, 1.35);
  sign('STUDIO LOUNGE', -26, F[3] - .28, 33.25, 0, 17.5, 1.65, .8); sign('GYM', 28, F[3] - .28, 32.97, 0, 7, 1.35);
  sign('CEO ROOM', -20, ROOF - .45, 31.42, 0, 12, 1.35); sign('POOL', 37, F[3] + .75, 33.0, 0, 8, 1.1);
  /* entrance: glass doors, canopy on bronze columns */
  B('glass', 5.7, 4.2, .1, -47.9, F[0] + 2.1, HD - .4); B('glass', 5.7, 4.2, .1, -38.1, F[0] + 2.1, HD - .4);
  B('glass', 4.2, 1.05, .1, -43, F[0] + 3.68, HD - .4); B('bronzeD', 15.2, .22, .3, -43, F[0] + 4.28, HD - .35); B('bronzeD', 15.2, .18, .3, -43, F[0] + .12, HD - .35);  /* glazed lobby, open centre doors */
  for (let x = -49; x <= -37; x += 3) B('bronzeD', .18, 4.2, .22, x, F[0] + 2.1, HD - .3);
  for (const x of [-44.2, -41.8]) CY('bronze', .045, 1.5, x, F[0] + 1.55, HD - .05, 10);   /* door pulls */
  for (const x of [-51.2, -34.8]) { B('stoneL', 1.7, 4.55, 1.7, x, F[0] + 2.27, HD - .5); B('lit', .09, 4.2, .09, x, F[0] + 2.2, HD + .42); }
  B('stoneD', 19.5, .62, 8.2, -43, F[0] + 3.95, HD + 3.6); B('marble', 19.9, .14, 8.6, -43, F[0] + 4.32, HD + 3.6);
  B('lit', 19.5, .08, .08, -43, F[0] + 3.6, HD + 7.65); sign('ENTRANCE', -43, F[0] + 3.95, HD + 7.92, 0, 11, 1.05);
  for (const x of [-51.5, -34.5]) CY('bronze', .2, 3.65, x, F[0] + 1.82, HD + 7.2, 16);
  for (let i = 0; i < 3; i++) B('stone', 15 - i * 1.4, .17, 1.1, -43, F[0] + .02 + i * .13, HD + 5.6 - i * 1.05);  /* entrance steps */
  /* sculpture terrace over the entrance, as reference */
  RB('marble', 5.6, .95, 1.5, -43, F[1] + .48, 24, .06); CY('black', .55, .8, -43, F[1] + 1.35, 24, 20);
  { const sc = new THREE.Mesh(new THREE.TorusKnotGeometry(.62, .15, 90, 14), M.bronze); sc.position.set(-43, F[1] + 2.45, 24); sc.castShadow = true; sc.userData.ghost = true; G.add(sc); }
  plant(-50.5, F[1], 25, 1.3); plant(-35.5, F[1], 25, 1.3);
  /* glass balustrades on upper front edges, gaps at stair */
  for (const [y, z] of [[F[1], 32.1], [F[2], 30.1], [F[3], 32.1]]) {
    B('glass', 20, 1.05, .07, -45, y + .55, z); B('glass', 66, 1.05, .07, 20, y + .55, z);
    B('bronze', 20, .07, .12, -45, y + 1.12, z); B('bronze', 66, .07, .12, 20, y + 1.12, z); }

  /* ---- curved illuminated staircase, same arc every level ---- */
  const stair = (y0, y1) => { const n = 16, cx = -24, cz = 9, r = 9;
    for (let i = 0; i < n; i++) { const a = Math.PI - (i / (n - 1)) * Math.PI, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      RBR('marble', 3.6, .2, 2.2, x, y0 + (y1 - y0) * (i + .5) / n, z, -a + Math.PI / 2);
      RBR('lit', 3.2, .045, .1, x, y0 + (y1 - y0) * (i + .5) / n - .13, z + 1.0, -a + Math.PI / 2); }
    for (let i = 0; i <= 10; i++) { const a = Math.PI - i / 10 * Math.PI;
      for (const rr of [r - 1.8, r + 1.8]) { const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
        B('glass', .07, 1.05, .07, x, y0 + (y1 - y0) * i / 10 + .85, z); } }
    /* solid stone stringer under the outer edge + bronze handrail: no floating treads */
    for (let i = 0; i < n; i++) { const a = Math.PI - (i / (n - 1)) * Math.PI, yy = y0 + (y1 - y0) * (i + .5) / n;
      RBR('stoneD', .5, Math.max(.5, yy - y0), 2.3, cx + Math.cos(a) * (r + 1.85), y0 + (yy - y0) / 2, cz + Math.sin(a) * (r + 1.85), -a + Math.PI / 2);
      RBR('walnutD', .42, .34, 2.3, cx + Math.cos(a) * (r - 1.85), yy - .3, cz + Math.sin(a) * (r - 1.85), -a + Math.PI / 2); }
    for (let i = 0; i < 12; i++) { const a0 = Math.PI - i / 12 * Math.PI, a1 = Math.PI - (i + 1) / 12 * Math.PI;
      for (const rr of [r - 1.8, r + 1.8]) K.bar('bronze',
        new THREE.Vector3(cx + Math.cos(a0) * rr, y0 + (y1 - y0) * i / 12 + 1.38, cz + Math.sin(a0) * rr),
        new THREE.Vector3(cx + Math.cos(a1) * rr, y0 + (y1 - y0) * (i + 1) / 12 + 1.38, cz + Math.sin(a1) * rr), .075); }
    for (const a of [Math.PI, 0]) CY('stoneL', .42, y1 - y0 + 1.2, cx + Math.cos(a) * (r + 1.85), y0 + (y1 - y0) / 2 + .4, cz + Math.sin(a) * (r + 1.85), 18);
    B('marble', 5.5, .24, 4.6, cx - r - 1.2, y0 + .12, cz); B('marble', 5.5, .24, 4.6, cx + r + 1.2, y1 - .12, cz); };
  stair(F[0], F[1]); stair(F[1], F[2]); stair(F[2], F[3]);
  /* lift core north-centre, real rideable lift */
  B('stoneD', 4.6, 18.6, .4, -6, 9.5, -23.6); B('stoneD', .4, 18.6, 4.6, -8.2, 9.5, -21.4); B('stoneD', .4, 18.6, 4.6, -3.8, 9.5, -21.4);
  makeLift(G, { x: -6, z: -21.4, ry: 0, w: 2.4, d: 2.6, dw: 1.3, glass: true, name: 'ceo-office',
    floors: [{ y: F[0], label: 'G', name: 'Entrance · Garage' }, { y: F[1], label: '1', name: 'Meeting · Media · Golf' },
      { y: F[2], label: '2', name: 'Studio Lounge · Gym' }, { y: F[3], label: '3', name: 'CEO Room · Pool' }] });
  for (const y of F) sign('LIFT', -6, y + 3.1, -18.9, 0, 1.8, .6);

  /* ================= GROUND anchors ================= */
  const y0 = F[0];
  RB('marble', 6.4, 1.12, 1.2, -43, y0 + .56, 12, .08); B('bronze', 6.6, .08, 1.35, -43, y0 + 1.16, 12);
  B('rug', 15, .05, 17, -43, y0 + .03, 8); sofa(-48, y0, -2, Math.PI / 2, 5); sofa(-38, y0, -2, -Math.PI / 2, 5, 'taupe');
  table(-43, y0, -2, 2.8, 1.4, 'marble'); plant(-50.5, y0, 24, 1.3); plant(-35.5, y0, 24, 1.3);
  CY('black', .8, 1.1, -43, y0 + .55, -14, 24);
  { const sc = new THREE.Mesh(new THREE.TorusKnotGeometry(.72, .17, 90, 14), M.bronze); sc.position.set(-43, y0 + 2.1, -14); sc.castShadow = true; sc.userData.ghost = true; G.add(sc); }
  { const ch = new THREE.Group(); ch.position.set(-43, y0 + 4.1, 14); ch.userData.ghost = true; G.add(ch);
    for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, s = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), M.lit);
      s.position.set(Math.cos(a) * (1.1 + (i % 3) * .42), Math.sin(i * 2.3) * .3, Math.sin(a) * (1.1 + (i % 3) * .42)); ch.add(s); } }
  shelf(-43, y0, -27.2, 9);
  /* entrance detail: marble floor inlay, wall panels, concierge, art, seating */
  B('marble', 17, .04, 40, -43, y0 + .05, 2); B('bronze', 17.4, .03, .3, -43, y0 + .08, 21); B('bronze', .3, .03, 40, -51.4, y0 + .08, 2); B('bronze', .3, .03, 40, -34.6, y0 + .08, 2);
  for (const x of [-50.8, -35.2]) for (let z = -20; z <= 16; z += 9) { B('walnut', .16, 3.6, 5.5, x, y0 + 2, z); B('lit', .06, 3.4, .06, x + (x < -43 ? .14 : -.14), y0 + 2, z - 2.6); }
  RB('walnutD', 5.2, .12, 1.1, -43, y0 + 1.22, 12, .03); B('black', 1.1, .62, .07, -45, y0 + 1.62, 11.8); B('glowWarm', .95, .5, .04, -45, y0 + 1.62, 11.86);
  chair(-43, y0, 9.8, 0, 'leather'); sign('CEO OFFICE', -43, y0 + 3.55, -26.6, 0, 9);
  for (const x of [-48.5, -37.5]) { B('bronzeD', 2.6, 3.2, .14, x, y0 + 2.2, -27.35); B('glowWarm', 2.25, 2.85, .08, x, y0 + 2.2, -27.26); }
  sofa(-43, y0, -20, 0, 6.5, 'taupe'); table(-43, y0, -16.5, 3.2, 1.5, 'marble'); plant(-50.5, y0, -24, 1.25); plant(-35.5, y0, -24, 1.25);
  /* billiards centre-left: two green tables, pendants, bar shelves */
  B('rugD', 19, .05, 34, -23, y0 + .03, 0);
  for (const z of [-9, 7]) { RB('walnutD', 6.1, .78, 3.4, -23, y0 + .5, z, .06); B('felt', 5.4, .1, 2.7, -23, y0 + .93, z);
    for (const a of [-1, 1]) { B('walnut', 6.1, .22, .34, -23, y0 + .98, z + a * 1.52); B('walnut', .34, .22, 3.4, -23 + a * 2.88, y0 + .98, z); }
    for (const a of [-1, 0, 1]) for (const b of [-1, 1]) CY('black', .17, .12, -23 + a * 2.68, y0 + 1.0, z + b * 1.32, 16);   /* pockets */
    for (const a of [-1, 1]) for (const b of [-1, 1]) RB('walnutD', .42, .62, .42, -23 + a * 2.6, y0 + .31, z + b * 1.35, .05);
    let bi = 0; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) { const bx = -21.6 + r * .24, bz = z + (i - r / 2) * .27;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(.115, 16, 12), [M.white, M.red, M.yellow, M.black][bi++ % 4]);
      ball.position.set(bx, y0 + 1.09, bz); ball.castShadow = true; ball.userData.ghost = true; G.add(ball); }
    const cue = new THREE.Mesh(new THREE.SphereGeometry(.115, 16, 12), M.white); cue.position.set(-24.9, y0 + 1.09, z); cue.userData.ghost = true; G.add(cue);
    B('black', 4.8, .14, .6, -23, y0 + 2.95, z); B('lit', 4.6, .05, .42, -23, y0 + 2.86, z);
    for (const a of [-1.8, 0, 1.8]) CY('bronze', .035, 1.45, -23 + a, y0 + 3.7, z, 8); }
  sofa(-23, y0, 19, Math.PI, 6, 'leather'); shelf(-23, y0, -27.2, 12);
  /* bar counter + stools + bottle wall + fireplace + cue rack, as reference */
  RB('marble', 12, 1.12, 1.25, -23, y0 + .56, -21.5, .06); B('bronze', 12.2, .08, 1.45, -23, y0 + 1.16, -21.5); B('lit', 12, .06, .06, -23, y0 + .18, -20.8);
  for (let i = 0; i < 6; i++) { const x = -27.8 + i * 1.95; CY('leather', .34, .14, x, y0 + .82, -19.6, 18); CY('bronze', .05, .78, x, y0 + .4, -19.6, 10); CY('black', .3, .05, x, y0 + .03, -19.6, 18); seats.push([x, y0, -19.6, Math.PI]); }
  for (let i = 0; i < 26; i++) CY(i % 3 ? 'bronze' : 'glowWarm', .075, .42, -28.6 + i * .45, y0 + 1.75 + (i % 3) * .62, -26.9, 10);
  B('stoneD', 5.5, 2.6, .5, -31.8, y0 + 1.3, 14); B('black', 4.4, 1.15, .3, -31.8, y0 + .75, 14.25);
  for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.12, .6, 8), M.flame);
    f.position.set(-33.6 + i * .45, y0 + .62, 14.45); f.userData.ghost = true; G.add(f); dyn.push((t) => { f.scale.y = .85 + Math.sin(t * 7 + i * 1.9) * .22; }); }
  B('walnutD', .18, 2.2, 2.6, -13.2, y0 + 1.5, -9);
  for (let i = 0; i < 6; i++) { const c = new THREE.CylinderGeometry(.028, .04, 2.5, 8); c.rotateZ(.16); c.translate(-13.45, y0 + 1.45, -10 + i * .42); K.add('walnut', c); }
  chair(-17, y0, 19, Math.PI, 'leather'); chair(-29, y0, 19, Math.PI, 'leather'); table(-23, y0, 16.2, 3.4, 1.5, 'marble');
  /* garage centre: 4 supercars black white red silver, polished floor, brass lines */
  B('floorD', 37, .07, 52, 7, y0 + .04, 0);
  for (let i = 0; i < 5; i++) B('bronze', .09, .02, 48, -8 + i * 7.6, y0 + .09, 0);
  supercar(-5, y0, 10, 0, 'black'); supercar(3.4, y0, 10, 0, 'white'); supercar(11.8, y0, 10, 0, 'red'); supercar(20.2, y0, 10, 0, 'silver');
  for (let i = 0; i < 8; i++) B('lit', .09, 3.6, .09, -9 + i * 4.6, y0 + 2, -27.4);
  /* garage detail: ceiling light strips, wall art, cabinets, charge posts, bay numbers */
  for (const x of [-5, 3.4, 11.8, 20.2]) { B('black', 2.6, .12, 13, x, y0 + 4.32, 10); B('lit', 2.3, .06, 12.6, x, y0 + 4.24, 10);
    B('bronze', 6.8, .025, .12, x, y0 + .1, 14.6); B('bronze', 6.8, .025, .12, x, y0 + .1, 5.4); }
  for (const x of [-5, 3.4, 11.8, 20.2]) { B('bronzeD', 4.6, 2.5, .14, x, y0 + 2.3, -27.45); B('glowWarm', 4.25, 2.15, .08, x, y0 + 2.3, -27.36); }
  for (let i = 0; i < 5; i++) { RB('black', 3.2, 1.15, .8, -8 + i * 7.6, y0 + .58, -24.5, .04); B('bronze', 3.2, .06, .06, -8 + i * 7.6, y0 + 1.18, -24.05); }
  for (const x of [-9.2, -.8, 7.6, 16, 24.4]) { RB('stoneD', .55, 1.35, .45, x, y0 + .68, 17.5, .05); B('lit', .3, .42, .05, x, y0 + 1.05, 17.76); }
  for (let x = -8; x <= 22; x += 6) B('bronzeD', .16, 4.4, .18, x, y0 + 2.2, 26.85);  /* open garage mouth to ramp */
  /* aquarium lounge right: reef wall north, L sofas south */
  scene('aqua', 39, y0 + 2.4, -27.55, 24.5, 4.25); B('lit', 24.9, .07, .07, 39, y0 + .2, -27.28); B('lit', 24.9, .07, .07, 39, y0 + 4.6, -27.28);
  B('bronzeD', 25.2, .34, .5, 39, y0 + .17, -27.4); B('bronzeD', 25.2, .3, .5, 39, y0 + 4.72, -27.4);
  for (const x of [26.6, 51.4]) B('bronzeD', .4, 4.8, .5, x, y0 + 2.4, -27.4);
  B('water', 24.5, 4.25, 4.6, 39, y0 + 2.4, -25.1); B('glass', 24.5, 4.25, .09, 39, y0 + 2.4, -22.75);
  B('glass', .09, 4.25, 4.6, 26.8, y0 + 2.4, -25.1); B('glass', .09, 4.25, 4.6, 51.2, y0 + 2.4, -25.1);
  B('bronzeD', 25.2, .34, 5.2, 39, y0 + .17, -25.1); B('bronzeD', 25.2, .3, 5.2, 39, y0 + 4.72, -25.1);
  for (let i = 0; i < 14; i++) { const coral = new THREE.Mesh(new THREE.ConeGeometry(.3 + (i % 3) * .14, .9 + (i % 4) * .3, 7), [M.red, M.bronze, M.taupe][i % 3]);
    coral.position.set(28.6 + i * 1.62, y0 + .75, -24.4 - (i % 3) * .9); coral.userData.ghost = true; G.add(coral); }  /* volumetric reef tank */
  /* live fish in front of the reef wall */
  for (let i = 0; i < 16; i++) { const fm = [M.yellow, M.white, M.bronze][i % 3];
    const fish = new THREE.Mesh(new THREE.ConeGeometry(.16, .85, 10), fm); fish.rotation.z = -Math.PI / 2; fish.userData.ghost = true; G.add(fish);
    const ph = i * 1.37, rad = 8.5 + (i % 4) * .8, hh = y0 + 1.4 + (i % 5) * .62, sp = .16 + (i % 3) * .045;
    dyn.push((t) => { const a = ph + t * sp; fish.position.set(39 + Math.sin(a) * rad, hh + Math.sin(t * 1.3 + ph) * .16, -25.1 + Math.cos(a) * 1.55);
      fish.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI; }); }
  for (let i = 0; i < 12; i++) { const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(.42 + (i % 4) * .16, 0), i % 3 ? M.stoneD : M.taupe);
    rock.position.set(28.5 + i * 1.95, y0 + .34, -24.6 - (i % 3) * .8); rock.castShadow = true; rock.userData.ghost = true; G.add(rock); }
  B('rug', 22, .05, 20, 39, y0 + .03, 8);
  sofa(39, y0, 16, Math.PI, 8); sofa(30.5, y0, 8, Math.PI / 2, 6, 'taupe'); sofa(47.5, y0, 8, -Math.PI / 2, 6, 'taupe');
  table(39, y0, 10.5, 3.6, 1.7, 'marble'); plant(28.5, y0, 24, 1.3); plant(49.5, y0, 24, 1.3);
  chair(33, y0, 20, Math.PI, 'leather'); chair(45, y0, 20, Math.PI, 'leather');
  B('lit', 20, .06, .06, 39, y0 + 4.35, 18); for (const x of [31, 39, 47]) CY('bronze', .04, .9, x, y0 + 3.9, 18, 8);

  /* ================= LEVEL 1 anchors ================= */
  const y1 = F[1];
  B('rug', 34, .05, 30, -31, y1 + .03, -8); table(-28, y1, -10, 15, 3.4, 'walnut');
  for (let i = 0; i < 6; i++) { chair(-34.2 + i * 2.5, y1, -12.6, 0); chair(-34.2 + i * 2.5, y1, -7.4, Math.PI); }
  chair(-36.6, y1, -10, Math.PI / 2); chair(-19.4, y1, -10, -Math.PI / 2);
  scene('mountain', -28, y1 + 2.5, -27.55, 13, 3.4); shelf(-46, y1, -27.2, 10); plant(-50.5, y1, 22, 1.25);
  scene('mountain', 7, y1 + 2.55, -27.55, 22, 4.0); B('black', 22, .5, 1.1, 7, y1 + .28, -26.4); B('lit', 21, .05, .05, 7, y1 + .56, -25.8);
  B('rugD', 32, .05, 34, 7, y1 + .03, 2);
  sofa(7, y1, 6, Math.PI, 9, 'leatherD'); sofa(7, y1, 14, Math.PI, 7.5, 'taupe');
  sofa(-4, y1, -2, Math.PI / 2, 6, 'leatherD'); sofa(18, y1, -2, -Math.PI / 2, 6, 'leatherD');
  table(7, y1, -1, 4.4, 1.9, 'black');
  scene('golf', 39, y1 + 2.55, -27.55, 23, 4.0);
  B('turf', 23, .08, 36, 39, y1 + .04, 2); B('rugD', 23, .05, 12, 39, y1 + .03, 21);
  CY('white', .09, .18, 39, y1 + .16, 8, 12); B('white', .04, 1.5, .04, 44, y1 + .83, -12);
  chair(33, y1, 20, Math.PI, 'taupe'); chair(45, y1, 20, Math.PI, 'taupe'); sofa(39, y1, 24.5, Math.PI, 6, 'taupe');


  /* L1 detail: meeting laptops/pendants/credenza, media bar/speakers/fireplace, golf mat/clubs/net */
  for (let i = 0; i < 6; i++) for (const zz of [-11.3, -8.7]) { const x = -34.2 + i * 2.5;
    B('black', .85, .05, .58, x, y1 + .84, zz); B('glowWarm', .8, .52, .04, x, y1 + 1.12, zz + (zz < -10 ? -.28 : .28)); }
  for (const x of [-34, -28, -22]) { CY('bronze', .035, 1.25, x, y1 + 3.9, -10, 8);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(.34, 18, 14), M.lit); orb.position.set(x, y1 + 3.15, -10); orb.userData.ghost = true; G.add(orb); }
  RB('walnutD', 13, .95, 1.1, -28, y1 + .48, -24.5, .05); B('bronze', 13, .06, .06, -28, y1 + .98, -23.9);
  B('stoneD', .5, 3.4, 7, -50.9, y1 + 1.7, -10); B('black', .3, 1.2, 5.6, -50.55, y1 + .8, -10);
  for (let i = 0; i < 8; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.12, .58, 8), M.flame);
    f.position.set(-50.35, y1 + .66, -12.4 + i * .68); f.userData.ghost = true; G.add(f); dyn.push((t) => { f.scale.y = .85 + Math.sin(t * 7 + i * 2.1) * .22; }); }
  chair(-46, y1, -4, Math.PI / 2, 'leather'); chair(-46, y1, -16, Math.PI / 2, 'leather'); plant(-14.5, y1, -24, 1.3); plant(-50.5, y1, 8, 1.25);
  shelf(-7.5, y1, -27.2, 7); for (let i = 0; i < 12; i++) CY(i % 3 ? 'bronze' : 'glowWarm', .07, .4, -10.2 + i * .48, y1 + 1.8 + (i % 3) * .62, -26.9, 10);
  for (const x of [-4.5, 18.5]) { RB('black', 1.25, 3.1, 1.1, x, y1 + 1.55, -25.2, .06);
    for (let i = 0; i < 3; i++) CYA('taupe', .4, .13, x, y1 + .75 + i * .95, -24.58, 'z', 24); }
  B('black', 15, 1.0, .45, 7, y1 + .55, -26.1);
  for (let i = 0; i < 12; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.11, .5, 8), M.flame);
    f.position.set(1 + i * 1.08, y1 + .62, -25.82); f.userData.ghost = true; G.add(f); dyn.push((t) => { f.scale.y = .85 + Math.sin(t * 7.5 + i * 1.6) * .24; }); }
  for (const x of [-6, 20]) { table(x, y1, 6, 1.5, 1.5, 'marble'); plant(x, y1, 20, 1.2); }
  B('turf', 7.5, .1, 5.5, 39, y1 + .12, 13); B('white', 7.5, .03, .16, 39, y1 + .19, 10.4);
  for (let i = 0; i < 7; i++) B(i % 2 ? 'turf' : 'green', 23, .025, 2.4, 39, y1 + .1, -16 + i * 4.8);   /* mowing stripes */
  CY('black', .16, .1, 44, y1 + .14, -12, 16);
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.11, 14, 10), M.white);
    b.position.set(36.8 + (i % 3) * .5, y1 + .28, 14.6 + Math.floor(i / 3) * .5); b.userData.ghost = true; G.add(b); }
  CY('leatherD', .42, 1.25, 30.5, y1 + .63, 16, 16);
  for (let i = 0; i < 6; i++) { const c = new THREE.CylinderGeometry(.025, .035, 1.9, 8); c.rotateZ(.14 + i * .03); c.translate(30.5, y1 + 1.55, 15.7 + i * .13); K.add('silver', c);
    B('black', .12, .18, .3, 30.25 - i * .05, y1 + 2.45, 15.7 + i * .13); }
  for (const x of [27.2, 50.8]) B('bronzeD', .28, 4.5, .28, x, y1 + 2.25, -24.5);
  B('bronzeD', 23.9, .28, .28, 39, y1 + 4.5, -24.5); B('glass', 23.5, 4.2, .05, 39, y1 + 2.4, -24.45);  /* simulator net frame */
  sofa(39, y1, 18.5, Math.PI, 5.5, 'leather'); table(39, y1, 21.8, 2.6, 1.3, 'marble');

  /* ================= LEVEL 2 anchors ================= */
  const y2 = F[2];
  B('rugD', 48, .05, 40, -26, y2 + .03, 0);
  RB('walnutD', 11, .95, 2.0, -40, y2 + .55, -14, .07); RB('black', 10.4, .2, 1.7, -40, y2 + 1.1, -14, .04);
  chair(-40, y2, -11.2, Math.PI, 'black');
  for (const x of [-50, -30]) { RB('black', 1.5, 3.4, 1.3, x, y2 + 1.7, -19, .06);
    for (let i = 0; i < 3; i++) CYA('taupe', .44, .14, x, y2 + .8 + i * 1.05, -18.28, 'z', 26); }
  shelf(-12, y2, -27.2, 12);
  sofa(-14, y2, 2, Math.PI, 8); sofa(-22, y2, -6, Math.PI / 2, 6, 'taupe'); sofa(-6, y2, -6, -Math.PI / 2, 6, 'taupe');
  table(-14, y2, -2.5, 4, 1.8, 'marble'); plant(-14, y2, -16, 1.7);
  /* gym right under glass pool */
  B('floorD', 53, .07, 52, 27.5, y2 + .04, 0);
  for (let i = 0; i < 6; i++) { const x = 7 + i * 7.6; B('black', 1.15, .3, 2.7, x, y2 + .34, 17); B('black', .85, 1.35, .2, x, y2 + .9, 18.25); B('glass', .72, .6, .06, x, y2 + 1.25, 18.12); }
  for (let r = 0; r < 2; r++) { B('black', 20, .14, .8, 16, y2 + .55 + r * .55, 6 - r * 1.1);
    for (let i = 0; i < 10; i++) CYA('black', .24, .16, 7.5 + i * 1.9, y2 + .72 + r * .55, 6 - r * 1.1, 'z', 16); }
  for (let i = 0; i < 6; i++) { const x = 7 + i * 7.6; B('black', .6, .45, 1.9, x, y2 + .32, -2); }
  for (let i = 0; i < 5; i++) { const x = 9 + i * 9.5; B('black', .2, 2.9, .2, x, y2 + 1.45, -13); B('black', .2, 2.9, .2, x, y2 + 1.45, -18);
    B('black', .14, .14, 5.2, x, y2 + 2.85, -15.5); }
  B('glass', 44, 3.2, .1, 28, y2 + 2.2, -27.3); B('lit', 44, .07, .07, 28, y2 + 3.85, -27.15); plant(52.5, y2, 24, 1.2);

  /* ================= TOP anchors: CEO ROOM + POOL ================= */
  const y3 = F[3];
  B('floorD', 66, .06, 52, -20, y3 + .03, 0); B('rug', 40, .05, 26, -23, y3 + .07, 2);
  for (const x of [-50, -32]) { RB('black', 1.6, 3.6, 1.4, x, y3 + 1.8, -18, .06);
    for (let i = 0; i < 3; i++) CYA('taupe', .48, .15, x, y3 + .85 + i * 1.12, -17.22, 'z', 26); }
  RB('walnutD', 12, .95, 2.1, -41, y3 + .55, -12, .07); RB('black', 11.4, .2, 1.8, -41, y3 + 1.1, -12, .04);
  chair(-41, y3, -9, Math.PI, 'black'); shelf(-41, y3, -27.2, 10);
  sofa(-19, y3, 6, Math.PI, 9); sofa(-19, y3, 16, Math.PI, 7, 'taupe'); table(-19, y3, 11, 4.2, 1.9, 'marble');
  CY('stoneL', 2.75, 4.55, 2, y3 + 2.27, -12, 36); CY('bronze', 2.82, .22, 2, y3 + 4.35, -12, 36); CY('bronze', 2.82, .18, 2, y3 + .95, -12, 36); CY('black', 2.9, .35, 2, y3 + .18, -12, 36);
  const flames = [];
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, f = new THREE.Mesh(new THREE.ConeGeometry(.13, .62, 8), M.flame);
    f.position.set(2 + Math.cos(a) * 1.55, y3 + .68, -12 + Math.sin(a) * 1.55); f.userData.ghost = true; G.add(f); flames.push(f); }
  dyn.push((t) => flames.forEach((f, i) => { f.scale.y = .82 + Math.sin(t * 7 + i * 1.7) * .24; }));
  CY('glass', 2.25, 1.15, 2, y3 + .95, -12, 36);
  shelf(-8, y3, -27.2, 9); shelf(10, y3, -27.2, 7);
  RB('marble', 8.4, 1.05, 2.7, 0, y3 + .58, -20, .45); B('lit', 9, .06, 3.3, 0, y3 + .06, -20);
  chair(0, y3, -22.8, 0, 'leather'); plant(-51.5, y3, 22, 1.35); plant(11.5, y3, 22, 1.35);
  /* pool terrace right: glass-bottom pool over gym, loungers */
  B('water', 31, .8, 33, 37, y3 + .15, -4); B('glass', 31, 2.1, .14, 37, y3 + .15, 12.55); B('glass', .14, 2.1, 33, 52.55, y3 + .15, -4); B('water', 30.6, .1, 32.6, 37, y3 + .6, -4); B('lit', 31, .07, .07, 37, y3 - .85, 12.68);
  B('stone', 32, .3, 2.2, 37, y3 + .62, 13.6); B('stone', 2.2, .3, 35, 53.2, y3 + .62, -4); B('lit', 31, .06, .06, 37, y3 + .82, 12.62);
  for (let i = 0; i < 4; i++) { const x = 19 + i * 6.4; RB('cream', 1.0, .3, 2.4, x, y3 + .3, 20, .08); RB('cream', 1.0, .55, .8, x, y3 + .55, 18.9, .08);
    seats.push([x, y3, 20, Math.PI]); }
  sofa(37, y3, 24.5, Math.PI, 7, 'taupe'); plant(16.5, y3, -24, 1.3); plant(50.5, y3, 24, 1.3);
  dyn.push((t) => { M.water.emissiveIntensity = .58 + Math.sin(t * 1.8) * .16; });


  /* L2 detail: studio console/screens/guitar, lounge fireplace, gym equipment, pool glass bottom over gym */
  for (let i = 0; i < 18; i++) B(i % 3 ? 'bronze' : 'lit', .34, .05, .09, -44.6 + i * .55, y2 + 1.24, -13.6);
  for (const x of [-43.5, -40, -36.5]) { B('black', 2.3, 1.25, .09, x, y2 + 1.95, -15.1); B('glowWarm', 2.05, 1.02, .05, x, y2 + 1.95, -15.03); }
  for (const x of [-46.5, -33.5]) { RB('black', .95, 1.15, .85, x, y2 + 1.65, -15.6, .05); CYA('taupe', .3, .12, x, y2 + 1.5, -15.12, 'z', 22); CYA('taupe', .17, .12, x, y2 + 1.98, -15.12, 'z', 18); }
  { const gt = new THREE.Group(); gt.position.set(-26, y2 + 1.35, -26.7); gt.rotation.z = .22; gt.userData.ghost = true; G.add(gt);
    const body = new THREE.Mesh(new THREE.SphereGeometry(.62, 20, 14), M.leather); body.scale.set(1, 1.25, .32); gt.add(body);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(.13, 1.55, .09), M.walnutD); neck.position.y = 1.25; gt.add(neck); }
  B('stoneD', 6.5, 3.2, .5, -14, y2 + 1.6, -26.9); B('black', 5.2, 1.15, .3, -14, y2 + .72, -26.6);
  for (let i = 0; i < 10; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.12, .56, 8), M.flame);
    f.position.set(-16.2 + i * .48, y2 + .6, -26.38); f.userData.ghost = true; G.add(f); dyn.push((t) => { f.scale.y = .85 + Math.sin(t * 7 + i * 1.8) * .22; }); }
  for (const x of [-38, -14]) { CY('bronze', .035, 1.2, x, y2 + 3.95, 2, 8);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(.4, 18, 14), M.lit); orb.position.set(x, y2 + 3.2, 2); orb.userData.ghost = true; G.add(orb); }
  chair(-30, y2, 12, Math.PI, 'leather'); chair(-6, y2, 12, Math.PI, 'leather'); table(-18, y2, 12, 3.2, 1.5, 'marble');
  /* treadmills: belt, rails, screen; dumbbell pairs; benches with barbells; bikes; mirror wall */
  for (let i = 0; i < 6; i++) { const x = 7 + i * 7.6;
    B('black', 1.05, .1, 2.5, x, y2 + .52, 16.8); B('stoneD', .82, .04, 2.2, x, y2 + .59, 16.8);
    for (const a of [-1, 1]) K.bar('silver', new THREE.Vector3(x + a * .52, y2 + .55, 18.1), new THREE.Vector3(x + a * .52, y2 + 1.32, 17.35), .055);
    B('glowWarm', .66, .44, .04, x, y2 + 1.28, 18.04); }
  for (let r = 0; r < 2; r++) for (let i = 0; i < 10; i++) { const x = 7.5 + i * 1.9, z = 6 - r * 1.1;
    CYA('black', .2 - r * .03, .13, x - .26, y2 + .72 + r * .55, z, 'x', 16); CYA('black', .2 - r * .03, .13, x + .26, y2 + .72 + r * .55, z, 'x', 16);
    CYA('silver', .035, .52, x, y2 + .72 + r * .55, z, 'x', 10); }
  for (let i = 0; i < 6; i++) { const x = 7 + i * 7.6;
    RB('leatherD', .62, .16, 1.95, x, y2 + .58, -2, .04);
    for (const a of [-1, 1]) B('black', .14, 1.05, .14, x + a * .78, y2 + .53, -2.75);
    CYA('silver', .04, 2.3, x, y2 + 1.12, -2.75, 'x', 12);
    for (const a of [-1, 1]) CYA('black', .34, .16, x + a * .95, y2 + 1.12, -2.75, 'x', 24); }
  for (let i = 0; i < 5; i++) { const x = 9 + i * 9.5;
    CYA('silver', .04, 2.2, x, y2 + 1.62, -15.5, 'x', 12);
    for (const a of [-1, 1]) CYA('black', .42, .18, x + a * .92, y2 + 1.62, -15.5, 'x', 26);
    B('black', 1.7, .14, .7, x, y2 + .18, -15.5); }
  for (let i = 0; i < 5; i++) { const x = 34 + i * 4.6;
    const w1 = new THREE.TorusGeometry(.42, .05, 8, 26); w1.rotateY(Math.PI / 2); w1.translate(x, y2 + .44, 8.6); K.add('black', w1);
    const w2 = new THREE.TorusGeometry(.42, .05, 8, 26); w2.rotateY(Math.PI / 2); w2.translate(x, y2 + .44, 6.9); K.add('black', w2);
    K.bar('black', new THREE.Vector3(x, y2 + .44, 8.6), new THREE.Vector3(x, y2 + 1.05, 7.7), .07);
    K.bar('black', new THREE.Vector3(x, y2 + .44, 6.9), new THREE.Vector3(x, y2 + 1.12, 7.35), .07);
    RB('leatherD', .34, .1, .55, x, y2 + 1.16, 7.3, .04); B('glowWarm', .5, .36, .04, x, y2 + 1.32, 8.35); }
  for (let x = 8; x <= 48; x += 8) B('bronze', .14, 3.2, .14, x, y2 + 2.2, -27.05);   /* mirror mullions */
  B('rugD', 16, .04, 10, 42, y2 + .12, 17); for (let i = 0; i < 4; i++) RB(i % 2 ? 'taupe' : 'leather', 3.4, .09, 1.15, 36.5 + i * 3.9, y2 + .18, 17, .04);  /* yoga mats */
  plant(3.5, y2, 24, 1.2); plant(52.5, y2, -24, 1.2);
  /* glass pool bottom seen from gym: glass panel + caustic light strips in slab opening */
  B('glass', 31.5, .14, 33.5, 37, F[3] - .18, -4); B('water', 31, .3, 33, 37, F[3] - .02, -4);
  for (let i = 0; i < 7; i++) B('lit', 29, .045, .3, 37, F[3] - .3, -18 + i * 4.7);
  for (const x of [21.2, 52.8]) B('bronzeD', .5, .7, 34, x, F[3] - .3, -4);
  for (const z of [-20.8, 12.8]) B('bronzeD', 32, .7, .5, 37, F[3] - .3, z);

  /* TOP detail: console/screens, curved lounge, oval desk, pool steps/lanes/waterfall, terrace */
  for (let i = 0; i < 20; i++) B(i % 3 ? 'bronze' : 'lit', .38, .05, .09, -46.2 + i * .55, y3 + 1.24, -11.6);
  for (const x of [-45, -41, -37]) { B('black', 2.5, 1.35, .09, x, y3 + 2.0, -13.15); B('glowWarm', 2.25, 1.12, .05, x, y3 + 2.0, -13.07); }
  for (const x of [-48.5, -33.5]) { RB('black', 1.0, 1.2, .9, x, y3 + 1.7, -13.7, .05); CYA('taupe', .32, .12, x, y3 + 1.55, -13.2, 'z', 22); CYA('taupe', .18, .12, x, y3 + 2.05, -13.2, 'z', 18); }
  for (const x of [-50, -32]) for (let i = 0; i < 3; i++) CY('bronze', .34, .05, x, y3 + .85 + i * 1.12, -16.48, 26);
  sofa(-27.5, y3, 11, Math.PI / 2, 7, 'taupe'); sofa(-10.5, y3, 11, -Math.PI / 2, 7, 'taupe'); chair(-19, y3, 20.5, Math.PI, 'leather');
  for (const x of [-30, -8]) { table(x, y3, 18, 1.5, 1.5, 'marble'); CY('bronze', .04, 1.5, x, y3 + .75, 21.5, 10);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(.3, 18, 14), M.lit); orb.position.set(x, y3 + 1.68, 21.5); orb.userData.ghost = true; G.add(orb); }
  { const ring = new THREE.TorusGeometry(1.55, .055, 10, 48); ring.translate(-41, y3 + 3.1, -26.9); K.add('lit', ring);
    const ring2 = new THREE.TorusGeometry(1.05, .045, 10, 40); ring2.translate(-36.8, y3 + 3.1, -26.9); K.add('bronze', ring2); }  /* neon rings over console */
  RB('black', 3.4, .14, 1.5, 0, y3 + 1.2, -20, .04); B('black', 1.15, .68, .07, -1.8, y3 + 1.62, -20.4); B('glowWarm', 1.0, .54, .04, -1.8, y3 + 1.62, -20.34);
  chair(-3.4, y3, -20, Math.PI / 2, 'leather'); chair(3.4, y3, -20, -Math.PI / 2, 'leather');
  plant(-51.5, y3, -24, 1.3); plant(12.5, y3, -24, 1.3);
  /* pool: glass all sides, steps, lane lines, waterfall edge, deck */
  B('glass', .14, 2.1, 33, 21.45, y3 + .15, -4); B('glass', 31, 2.1, .14, 37, y3 + .15, -20.55);
  for (let i = 0; i < 4; i++) B('stoneL', 7, .22, 1.5, 26, y3 + .48 - i * .24, 9.5 - i * 1.5);   /* pool steps */
  for (let i = 0; i < 4; i++) B('white', .16, .03, 27, 29 + i * 5.4, y3 + .67, -6);           /* lane lines */
  B('water', 31, 1.7, .1, 37, y3 - .35, 12.72); B('lit', 31, .06, .06, 37, y3 + .55, 12.78);  /* waterfall face */
  B('stone', 34, .24, 3.4, 37, y3 + .12, 15.2); B('stone', 3.4, .24, 36, 54.6, y3 + .12, -4);
  for (let i = 0; i < 3; i++) { const x = 24 + i * 7; table(x, y3, 20, 1.4, 1.4, 'marble');
    const um = new THREE.Mesh(new THREE.ConeGeometry(1.85, .55, 22), M.cream); um.position.set(x, y3 + 2.75, 20); um.castShadow = true; um.userData.ghost = true; G.add(um);
    CY('bronze', .045, 2.5, x, y3 + 1.25, 20, 10); }
  sofa(48, y3, 20, -Math.PI / 2, 6, 'taupe'); chair(18, y3, 24.5, Math.PI, 'leather'); plant(54.5, y3, 12, 1.25);

  K.done(G);
  places.add({ id: 'ceo-office', name: 'CEO Office', box: plotBox(CEO_AT.x, CEO_AT.z, 116, 84, 0, 14, 6), roots: [G], yMax: 22,
    seatsOut: seatsOf(seats, G), tick: () => { const t = performance.now() / 1000; for (const f of dyn) f(t); } });
  return { group: G, at: CEO_AT, seats: seats.length };
}
