/* CEO OFFICE — big multi-room headquarters (approved Final v2 sample), own three.js code.
   Local: origin centre, +z south entrance/driveway, floors y .2 / 4.6 / 9.0, roof pool 13.4. */
import * as THREE from 'three';
import { kit, materials, plaque, tree } from './kit.js?v=228';
import { places, plotBox, seatsOf } from './places.js?v=228';
export const CEO_AT = { x: 58, z: -62, w: 68, d: 48 };
const F = [0.2, 4.6, 9.0], ROOF = 13.4;
export function buildCEO(env) {
  const M0 = materials(env), std = (o) => new THREE.MeshStandardMaterial(o);
  const M = Object.assign({}, M0, {
    stone: std({ color: 0xd8c9b4, roughness: .55 }), stoneD: std({ color: 0x8a7a66, roughness: .7 }),
    walnut: std({ color: 0x5a3d28, roughness: .62 }), walnutD: std({ color: 0x38251a, roughness: .7 }),
    bronze: std({ color: 0xa87c4f, metalness: .85, roughness: .32 }), black: std({ color: 0x17181c, roughness: .45, metalness: .35 }),
    cream: std({ color: 0xe9e0d0, roughness: .9 }), taupe: std({ color: 0xa89880, roughness: .95 }),
    leather: std({ color: 0x8a4f2c, roughness: .55 }), leatherD: std({ color: 0x4a3226, roughness: .6 }),
    rug: std({ color: 0xb8a88e, roughness: 1 }), rugD: std({ color: 0x2a2724, roughness: 1 }),
    marble: std({ color: 0xcfc4b4, roughness: .28, metalness: .05 }), floor: std({ color: 0xe4dac8, roughness: .22, metalness: .08 }),
    floorD: std({ color: 0x24262a, roughness: .18, metalness: .25 }), green: std({ color: 0x3f7a3a, roughness: 1 }),
    felt: std({ color: 0x1e6b4a, roughness: .95 }), turf: std({ color: 0x4d9a45, roughness: 1 }),
    glass: std({ color: 0x9fc4d4, transparent: true, opacity: .24, roughness: .06, metalness: .8, side: THREE.DoubleSide, depthWrite: false }),
    water: std({ color: 0x2fb8c8, transparent: true, opacity: .72, roughness: .08, metalness: .1, emissive: 0x0a4a58, emissiveIntensity: .55 }),
    lit: std({ color: 0xffd9a0, emissive: 0xffb45e, emissiveIntensity: 2.2 }), flame: std({ color: 0xff8a2a, emissive: 0xff6a00, emissiveIntensity: 3 }),
    white: std({ color: 0xf5f1e8, roughness: .8 }), red: std({ color: 0xb02020, roughness: .35, metalness: .5 }),
    silver: std({ color: 0xc8ccd2, roughness: .25, metalness: .9 }), yellow: std({ color: 0xf2c200, roughness: .3, metalness: .55 }),
    skin: std({ color: 0xc89878, roughness: .75 }), suit: std({ color: 0x23262e, roughness: .8 }), dress: std({ color: 0x6b2d3a, roughness: .8 })
  });
  const G = new THREE.Group(); G.position.set(CEO_AT.x, 0.15, CEO_AT.z); env.scene.add(G);
  const K = kit(M), seats = [], dyn = [];
  const B = (k, w, h, d, x, y, z) => K.box(k, w, h, d, x, y, z);
  const RB = (k, w, h, d, x, y, z, r = .05) => K.rbox(k, w, h, d, x, y, z, r);
  const CY = (k, r, h, x, y, z, s = 20) => K.cyl(k, r, r, h, x, y, z, s);
  /* kit returns geometry, not meshes: rotate the geometry before placing it, never .rotation on the return */
  const CYA = (k, r, h, x, y, z, axis, seg = 20) => { const g = new THREE.CylinderGeometry(r, r, h, seg); if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); return K.add(k, g); };
  const RBR = (k, w, h, d, x, y, z, ry, r = .05) => Math.abs(Math.sin(ry)) > .7 ? RB(k, d, h, w, x, y, z, r) : RB(k, w, h, d, x, y, z, r);
  const sign = (t, x, y, z, ry = 0, w = 4.6) => { const p = plaque(env, t, w, .62, { bg: '#211a14', fg: '#f4e8d4', edge: 0x171310, glow: .35, size: .5 }); p.position.set(x, y, z); p.rotation.y = ry; p.userData.ghost = true; G.add(p); };
  const screen = (title, sub, x, y, z, ry, w = 5.2, h = 2.9, hue = '#123a4a') => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 576; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 1024, 576); gr.addColorStop(0, hue); gr.addColorStop(1, '#0c141c'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 576);
    g.fillStyle = '#f26a1b'; g.fillRect(64, 64, 150, 12); g.fillStyle = '#fff'; g.font = '700 84px Helvetica,Arial'; g.fillText(title, 64, 190, 900);
    g.font = '400 42px Helvetica,Arial'; g.fillStyle = 'rgba(255,255,255,.82)'; g.fillText(sub, 64, 270, 900);
    g.fillStyle = 'rgba(255,255,255,.16)'; for (let i = 0; i < 3; i++) g.fillRect(64, 350 + i * 62, 620 - i * 130, 30);
    g.beginPath(); g.arc(850, 430, 86, 0, 7); g.fillStyle = 'rgba(242,106,27,.85)'; g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso;
    const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.userData.ghost = true;
    const fr = new THREE.Mesh(new THREE.BoxGeometry(w + .16, h + .16, .1), M.black); const fc = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
    fc.position.z = .06; grp.add(fr, fc); G.add(grp); return grp;
  };
  const chair = (x, y, z, ry, k = 'leather') => { const c = Math.cos(ry), s = Math.sin(ry), L = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    let p = L(0, 0); RB(k, .72, .16, .68, p[0], y + .48, p[1], .06); p = L(0, -.36); RBR(k, .7, .85, .15, p[0], y + .95, p[1], ry, .06);
    CY('black', .05, .42, x, y + .21, z, 10); CY('black', .34, .05, x, y + .03, z, 18); seats.push([x, y, z, ry]); };
  const sofa = (x, y, z, ry, w = 3.4, k = 'cream') => { const c = Math.cos(ry), s = Math.sin(ry), L = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    let p = L(0, 0); RB(k, w, .55, 1.05, p[0], y + .42, p[1], .1); p = L(0, -.48); RB(k, w, .95, .28, p[0], y + .78, p[1], .1);
    for (const e of [-1, 1]) { p = L(e * (w / 2 - .18), 0); RB(k, .36, .72, 1.05, p[0], y + .62, p[1], .1); }
    for (let i = -1; i <= 1; i++) { p = L(i * w / 3.4, .08); RB(i ? 'taupe' : 'leatherD', w / 3.8, .18, .82, p[0], y + .72, p[1], .07); seats.push([p[0], y, p[1], ry]); } };
  const table = (x, y, z, w, d, k = 'walnutD') => { RB(k, w, .1, d, x, y + .74, z, .04); for (const a of [-1, 1]) for (const b of [-1, 1]) B('black', .09, .7, .09, x + a * (w / 2 - .25), y + .35, z + b * (d / 2 - .25)); };
  const person = (x, y, z, ry, k = 'suit') => { const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; grp.userData.ghost = true;
    const add = (geo, m, px, py, pz) => { const q = new THREE.Mesh(geo, m); q.position.set(px, py, pz); q.castShadow = true; grp.add(q); return q; };
    add(new THREE.CapsuleGeometry(.21, .72, 4, 12), M[k], 0, 1.02, 0); add(new THREE.SphereGeometry(.16, 18, 14), M.skin, 0, 1.68, 0);
    add(new THREE.SphereGeometry(.165, 18, 10, 0, Math.PI * 2, 0, 1.25), M.black, 0, 1.72, 0);
    for (const e of [-1, 1]) { const a = add(new THREE.CapsuleGeometry(.055, .48, 3, 8), M[k], e * .3, 1.08, .04); a.rotation.z = e * .18;
      const l = add(new THREE.CapsuleGeometry(.075, .55, 3, 8), M.black, e * .11, .42, 0); }
    G.add(grp); dyn.push((t) => { grp.position.y = y + Math.sin(t * 1.6 + x) * .012; grp.rotation.y = ry + Math.sin(t * .45 + z) * .08; }); return grp; };
  const plant = (x, y, z, s = 1) => { CY('black', .3 * s, .55 * s, x, y + .28 * s, z, 14); const g = new THREE.Mesh(new THREE.IcosahedronGeometry(.62 * s, 1), M.green); g.position.set(x, y + 1.15 * s, z); g.castShadow = true; G.add(g); };
  const shelf = (x, y, z, ry) => { const c = Math.cos(ry), s = Math.sin(ry); for (let i = 0; i < 4; i++) { const p = [x + 0 * c + 0 * s, z]; B('walnutD', 2.4, .08, .42, x, y + .35 + i * .62, z); }
    for (let i = 0; i < 14; i++) B(i % 3 ? 'taupe' : 'bronze', .09, .38, .3, x - 1 + i * .15, y + .62 + (i % 4) * .62, z); B('walnutD', .08, 2.5, .44, x - 1.24, y + 1.25, z); B('walnutD', .08, 2.5, .44, x + 1.24, y + 1.25, z); };
  const supercar = (x, y, z, ry, k) => { const c = Math.cos(ry), s = Math.sin(ry), L = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    let p = L(0, 0); RBR(k, 1.95, .42, 4.65, p[0], y + .42, p[1], ry, .16);
    p = L(0, -.25); RBR('black', 1.55, .42, 2.1, p[0], y + .78, p[1], ry, .18);
    p = L(0, -2.25); RBR('black', 1.85, .07, .42, p[0], y + .82, p[1], ry, .03);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { p = L(a * .88, b * 1.48); CYA('black', .36, .28, p[0], y + .36, p[1], 'x', 24); } };

  /* grounds, driveway, turntable */
  B('stoneD', 76, .18, 58, 0, .02, 2); B('floorD', 13, .1, 42, 0, .08, 42);
  CY('black', 6.4, .14, 0, .14, 31, 48); CY('bronze', 6.55, .05, 0, .1, 31, 48);
  for (const x of [-24, -14, 14, 24]) plant(x, .12, 27, 1.25);
  tree(K, -29, .1, 18, 6.5, 71); tree(K, 29, .1, 18, 6.5, 73); tree(K, -29, .1, -18, 7, 75); tree(K, 29, .1, -18, 7, 77);

  /* shell: slabs with central stair opening x[-4,4] z[-8,8] on upper floors */
  const slab = (y, hole = true) => { if (!hole) { B('floor', 64, .34, 44, 0, y - .17, 0); return; }
    B('floor', 28, .34, 44, -18, y - .17, 0); B('floor', 28, .34, 44, 18, y - .17, 0);
    B('floor', 8, .34, 14, 0, y - .17, -15); B('floor', 8, .34, 14, 0, y - .17, 15); };
  slab(F[0], false); slab(F[1]); slab(F[2]); B('stoneD', 66, .45, 46, 0, ROOF + .1, 0);
  for (let i = 0; i < 3; i++) { const y = F[i], h = 4.4;
    B('walnutD', 64, h, .35, 0, y + h / 2, -22);                       /* north solid */
    B('stone', .35, h, 44, -32, y + h / 2, 0); B('stone', .35, h, 44, 32, y + h / 2, 0);
    /* south glass with entrance gap on ground */
    if (i === 0) { B('glass', 27, h, .12, -18.5, y + h / 2, 22); B('glass', 27, h, .12, 18.5, y + h / 2, 22); B('glass', 10, 1.2, .12, 0, y + 3.8, 22); }
    else B('glass', 64, h, .12, 0, y + h / 2, 22);
    for (let x = -30; x <= 30; x += 6) B('black', .22, h, .3, x, y + h / 2, 22);
    for (let x = -28; x <= 28; x += 7) { B('walnut', .5, h, .55, x, y + h / 2, 22.35); B('bronze', .12, h, .12, x + 3.5, y + h / 2, 22.45); }
    B('lit', 63, .07, .07, 0, y + h - .18, 21.7);
  }
  B('stone', 68, .7, 48, 0, ROOF + .65, 0); B('black', 68, .35, 48, 0, ROOF + 1.15, 0);
  sign('CEO OFFICE', 0, 12.35, 22.75, 0, 13); sign('MIND CURATOR STUDIO', 0, 3.95, 22.75, 0, 9);
  B('black', 18, .28, 5.5, 0, 3.55, 24.2); for (const x of [-8, 8]) CY('bronze', .16, 3.5, x, 1.75, 26.4, 14);
  /* interior partitions with wide door gaps */
  const partX = (x, y, z0, z1, gap) => { const seg = (a, b) => { if (b - a > .1) B('stone', .24, 4.1, b - a, x, y + 2.05, (a + b) / 2); };
    seg(z0, gap[0]); seg(gap[1], z1); B('stone', .24, 1.15, gap[1] - gap[0], x, y + 3.52, (gap[0] + gap[1]) / 2); };
  const partZ = (z, y, x0, x1, gap) => { const seg = (a, b) => { if (b - a > .1) B('stone', b - a, 4.1, .24, (a + b) / 2, y + 2.05, z); };
    seg(x0, gap[0]); seg(gap[1], x1); B('stone', gap[1] - gap[0], 1.15, .24, (gap[0] + gap[1]) / 2, y + 3.52, z); };
  for (const y of F) { partX(-11, y, -22, 22, [2, 5]); partX(11, y, -22, 22, [-5, -2]); partZ(-7, y, -32, -11, [-23, -20]); partZ(-7, y, 11, 32, [20, 23]); partZ(8, y, -32, -11, [-23, -20]); partZ(8, y, 11, 32, [20, 23]); }
  /* stairs: two flights per level in central opening + glass rails; lift shaft east of stair */
  const flight = (y0, y1) => { const n = 16; for (let i = 0; i < n; i++) { const t = i / (n - 1);
      if (i < 8) B('marble', 3.2, .18, .92, -2.1, y0 + (y1 - y0) * t * .52, 7 - i * .92);
      else B('marble', 3.2, .18, .92, 2.1, y0 + (y1 - y0) * (.52 + t * .48), -1 + (i - 8) * .92); }
    B('marble', 7.4, .2, 2.2, 0, y0 + (y1 - y0) * .52, -1.2);
    for (const x of [-3.85, -.35, .35, 3.85]) B('glass', .06, 1, 15, x, y0 + (y1 - y0) / 2 + .55, 0);
    for (let i = 0; i < 10; i++) B('lit', 3.1, .04, .06, i < 5 ? -2.1 : 2.1, y0 + .25 + i * (y1 - y0) / 10, 7 - (i % 5) * 1.45 - (i < 5 ? 0 : 7)); };
  flight(F[0], F[1]); flight(F[1], F[2]); flight(F[2], ROOF);
  B('black', 3.6, 13.2, 3.6, 7.5, 6.8, 12); B('glass', 3.2, 12.8, .1, 7.5, 6.8, 13.85);
  const liftCab = new THREE.Group(); liftCab.userData.ghost = true; G.add(liftCab);
  { const cab = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.7, 2.7), M.bronze); cab.position.y = 1.45; liftCab.add(cab);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.2, .06), M.glass); gl.position.set(0, 1.45, 1.38); liftCab.add(gl); liftCab.position.set(7.5, F[0], 12); }
  dyn.push((t) => { const cyc = (t % 18) / 18, tri = cyc < .5 ? cyc * 2 : 2 - cyc * 2, e = tri * tri * (3 - 2 * tri); liftCab.position.y = F[0] + e * (F[2] - F[0]); });
  for (const y of F) sign('LIFT', 7.5, y + 3.25, 13.95, 0, 1.7);

  /* GROUND entrance/reception/lounge */
  sign('ENTRANCE', -7.5, F[0] + 3.4, 21.55, Math.PI, 5); sign('RECEPTION', 0, F[0] + 3.15, 12.6, 0, 5);
  RB('marble', 7.5, 1.12, 1.15, 0, F[0] + .56, 13.5, .08); B('bronze', 7.7, .08, 1.3, 0, F[0] + 1.16, 13.5);
  person(-1.6, F[0], 12.35, 0, 'dress'); person(1.8, F[0], 12.35, 0, 'suit');
  B('rug', 15, .05, 9, 0, F[0] + .03, 15.5); sofa(-5.5, F[0], 17.5, Math.PI, 4.4); sofa(5.5, F[0], 17.5, Math.PI, 4.4, 'taupe');
  table(0, F[0], 17.2, 2.6, 1.2, 'marble'); plant(-9.5, F[0], 20, 1.2); plant(9.5, F[0], 20, 1.2);
  { const ch = new THREE.Group(); ch.position.set(0, F[0] + 7.6, 14); ch.userData.ghost = true; G.add(ch);
    for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, s = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), M.lit);
      s.position.set(Math.cos(a) * (1.4 + (i % 3) * .45), Math.sin(i * 2.4) * .35, Math.sin(a) * (1.4 + (i % 3) * .45)); ch.add(s); }
    dyn.push((t) => { ch.rotation.y = t * .12; }); }
  /* meeting east ground */
  sign('MEETING ROOM', 21.5, F[0] + 3.4, 7.55, Math.PI, 6); table(21.5, F[0], 0, 4.2, 11, 'walnut');
  for (let i = 0; i < 5; i++) { chair(18.7, F[0], -4.4 + i * 2.2, Math.PI / 2); chair(24.3, F[0], -4.4 + i * 2.2, -Math.PI / 2); }
  chair(21.5, F[0], -6.2, 0); screen('MEETING', 'Mind Curator Studio · board room', 21.5, F[0] + 2.25, -6.72, 0, 7.5, 3.2);
  person(21.5, F[0], -5.4, 0); B('rug', 10, .05, 13, 21.5, F[0] + .03, 0);
  /* lounge west ground + aquarium north centre */
  sign('LOUNGE', -21.5, F[0] + 3.4, 7.55, Math.PI, 4.5); sofa(-21.5, F[0], 2.5, Math.PI, 5); sofa(-26.5, F[0], -1, Math.PI / 2, 4, 'taupe'); sofa(-16.5, F[0], -1, -Math.PI / 2, 4, 'taupe');
  table(-21.5, F[0], -.5, 3, 1.5, 'marble'); person(-19, F[0], 4.5, Math.PI, 'dress');
  sign('AQUARIUM LOUNGE', 0, F[0] + 3.55, -13.2, 0, 6.5);
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#0a6a9a'); gr.addColorStop(1, '#042a4a'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 90; i++) { g.fillStyle = ['#ffb35e', '#ff7a9a', '#7ae0ff', '#d8f0ff'][i % 4]; const x = Math.random() * 1024, y = 60 + Math.random() * 330;
      g.beginPath(); g.ellipse(x, y, 16 + Math.random() * 18, 6 + Math.random() * 7, 0, 0, 7); g.fill(); }
    for (let i = 0; i < 26; i++) { g.fillStyle = ['#e88a6a', '#c86aa8', '#6ab88a'][i % 3]; g.beginPath(); g.arc(Math.random() * 1024, 470 + Math.random() * 30, 24 + Math.random() * 42, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const aq = new THREE.Mesh(new THREE.PlaneGeometry(17, 3.5), new THREE.MeshBasicMaterial({ map: t })); aq.position.set(0, F[0] + 2.05, -21.72); aq.userData.ghost = true; G.add(aq);
    B('black', 17.5, .25, .3, 0, F[0] + 3.95, -21.7); B('black', 17.5, .3, .3, 0, F[0] + .18, -21.7); }
  sofa(0, F[0], -15.5, Math.PI, 6, 'taupe'); table(0, F[0], -17.4, 3.2, 1.4, 'marble');
  /* billiards west-north, garage east-north */
  sign('BILLIARDS', -21.5, F[0] + 3.4, -7.55, 0, 5);
  for (const x of [-25.5, -17.5]) { RB('walnutD', 3.1, .72, 5.8, x, F[0] + .48, -14.5, .06); B('felt', 2.65, .08, 5.3, x, F[0] + .88, -14.5);
    for (let i = 0; i < 9; i++) CY(i ? 'white' : 'red', .075, .15, x - .7 + (i % 3) * .7, F[0] + .99, -16.4 + Math.floor(i / 3) * .75, 12);
    B('black', 2.8, .1, .5, x, F[0] + 2.75, -14.5); B('lit', 2.6, .04, .34, x, F[0] + 2.68, -14.5); }
  sign('SUPERCAR GARAGE', 21.5, F[0] + 3.4, -7.55, 0, 7); B('floorD', 19, .06, 13, 21.5, F[0] + .04, -14.5);
  supercar(16.5, F[0], -14.5, 0, 'black'); supercar(21.5, F[0], -14.5, 0, 'silver'); supercar(26.5, F[0], -14.5, 0, 'red');
  for (let i = 0; i < 6; i++) B('lit', .08, 3.4, .08, 13 + i * 3.4, F[0] + 1.9, -21.55);

  /* LEVEL 1 CEO Studio west */
  const y1 = F[1]; sign('CEO STUDIO', -21.5, y1 + 3.45, 7.55, Math.PI, 6);
  B('rugD', 15, .05, 11, -21.5, y1 + .03, 0); B('cream', 7.5, .05, 4.2, -21.5, y1 + .07, 0);
  RB('cream', 8.6, .18, 1.7, -21.5, y1 + .92, -3.4, .06); B('walnutD', 8.2, .82, 1.35, -21.5, y1 + .45, -3.4);
  for (const x of [-24.2, -18.8]) { RB('black', 2.1, .22, 1.05, x, y1 + 1.1, -3.4, .04);
    for (let i = 0; i < 18; i++) CY('silver', .035, .07, x - .85 + (i % 6) * .34, y1 + 1.24, -3.68 + Math.floor(i / 6) * .28, 8); }
  chair(-21.5, y1, -1.55, Math.PI, 'black'); person(-19.2, y1, -1.2, Math.PI);
  for (const x of [-29.5, -13.5]) { RB('cream', 1.15, 3.15, 1.05, x, y1 + 1.58, -5.2, .06);
    for (let i = 0; i < 3; i++) CYA('black', .36, .12, x, y1 + .75 + i * .92, -4.62, 'z', 24); }
  for (const x of [-25.8, -17.2]) { RB('cream', .95, .95, .85, x, y1 + 1.85, -5.5, .05); CYA('black', .32, .12, x, y1 + 1.95, -5.02, 'z', 24); }
  for (let i = 0; i < 12; i++) { B('walnut', .16, 3.7, .18, -30.8 + i * .42, y1 + 1.95, -6.65); B('walnut', .16, 3.7, .18, -16.2 + i * .42, y1 + 1.95, -6.65); }
  { const neon = new THREE.Group(); neon.position.set(-21.5, y1 + 2.55, -6.78); neon.userData.ghost = true; G.add(neon);
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.58, .035, 10, 48), M.lit); r.position.x = (i - 1) * .82; neon.add(r); } }
  CY('silver', .05, 1.75, -29.8, y1 + .88, 3.8, 10); CY('silver', .48, .12, -29.8, y1 + 1.82, 3.8, 24);
  { const gt = new THREE.Group(); gt.position.set(-13.8, y1 + .75, 3.6); gt.rotation.z = .18; gt.userData.ghost = true; G.add(gt);
    const bd = new THREE.Mesh(new THREE.SphereGeometry(.42, 18, 14), M.silver); bd.scale.set(.85, 1.15, .32); gt.add(bd);
    const nk = new THREE.Mesh(new THREE.BoxGeometry(.09, 1.05, .06), M.walnutD); nk.position.set(.16, .72, 0); nk.rotation.z = -.22; gt.add(nk); }
  /* media east L1, golf east-north L1 */
  sign('MEDIA ROOM', 21.5, y1 + 3.45, 7.55, Math.PI, 6); screen('MEDIA', 'Cinema · presentations · live work', 21.5, y1 + 2.2, -6.72, 0, 9.5, 3.4, '#1a2a5a');
  sofa(21.5, y1, 1.5, Math.PI, 6, 'leatherD'); sofa(21.5, y1, 5.2, Math.PI, 5, 'taupe'); table(21.5, y1, -1.4, 3.4, 1.4, 'black');
  sign('GOLF SIMULATOR', 21.5, y1 + 3.45, -7.55, 0, 7); screen('GOLF', 'Simulator · 18 holes', 21.5, y1 + 2.2, -21.72, 0, 10, 3.5, '#1d5a2a');
  B('turf', 11, .07, 9, 21.5, y1 + .04, -15.5); CY('white', .09, .18, 21.5, y1 + .16, -14.5, 12);
  for (let i = 0; i < 5; i++) CY('silver', .025, 1.05, 16.8, y1 + .55, -18 + i * .16, 8);
  chair(27.5, y1, -12, -Math.PI / 2); chair(15.5, y1, -12, Math.PI / 2);
  /* mezzanine lounge centre L1 */
  sofa(0, y1, 15.5, Math.PI, 5.5); table(0, y1, 12.8, 3, 1.3, 'marble'); person(3.6, y1, 14, Math.PI, 'dress');
  B('glass', 19, 1.05, .06, 0, y1 + .55, 8.4); B('bronze', 19, .07, .12, 0, y1 + 1.12, 8.4);

  /* LEVEL 2 CEO Luxury west/centre */
  const y2 = F[2]; sign('CEO ROOM', -16, y2 + 3.5, 7.55, Math.PI, 6);
  B('rug', 24, .05, 15, -14, y2 + .03, 0); B('floorD', 30, .04, 17, -15, y2 + .015, 0);
  { const desk = RB('marble', 7.6, 1.02, 2.5, -21, y2 + .55, -1, .42); B('walnutD', 6.8, .72, 2.05, -21, y2 + .42, -1); B('lit', 8.1, .06, 3, -21, y2 + .06, -1); }
  chair(-21, y2, -3.25, 0); person(-18.4, y2, -3.1, 0);
  B('marble', 8.5, 3.7, .35, -21, y2 + 1.95, -6.72); B('black', 7.6, .75, .28, -21, y2 + .48, -6.5);
  const flames = [];
  for (let i = 0; i < 18; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.11, .55, 8), M.flame); f.position.set(-24.4 + i * .4, y2 + .62, -6.42); f.userData.ghost = true; G.add(f); flames.push(f); }
  dyn.push((t) => flames.forEach((f, i) => { f.scale.y = .82 + Math.sin(t * 7 + i * 1.7) * .22; }));
  shelf(-28.6, y2, -6.35, 0); shelf(-13.4, y2, -6.35, 0);
  CY('black', 1.55, .12, -6, y2 + .72, 1.5, 36); CY('black', .55, .68, -6, y2 + .36, 1.5, 24);
  chair(-9.2, y2, 1.5, Math.PI / 2); chair(-2.8, y2, 1.5, -Math.PI / 2); chair(-6, y2, 4.7, Math.PI); chair(-6, y2, -1.7, 0);
  for (let i = 0; i < 8; i++) B('walnut', 3.4, .08, 15, -29 + i * 3.55, y2 + 4.18, 0);
  /* gym east L2 under pool */
  sign('GYM', 21.5, y2 + 3.5, 7.55, Math.PI, 3.6); B('floorD', 19, .06, 27, 21.5, y2 + .04, 0);
  for (let i = 0; i < 4; i++) { const x = 15.5 + i * 4; B('black', 1.05, .28, 2.5, x, y2 + .32, 4.5); B('black', .8, 1.25, .18, x, y2 + .85, 5.65); B('glass', .68, .55, .06, x, y2 + 1.18, 5.52); }
  for (let i = 0; i < 6; i++) { const x = 14.5 + i * 2.8; B('black', .55, .42, 1.7, x, y2 + .3, -1.5);
    CYA('black', .3, .12, x - .48, y2 + .62, -2.25, 'x', 18); CYA('black', .3, .12, x + .48, y2 + .62, -2.25, 'x', 18); }
  for (let i = 0; i < 5; i++) { const x = 15 + i * 3.2; B('black', .18, 2.5, .18, x, y2 + 1.25, -6); B('black', 2.2, .12, .12, x, y2 + 2.35, -6);
    CYA('black', .42, .14, x - 1.05, y2 + 2.05, -6, 'x', 20); CYA('black', .42, .14, x + 1.05, y2 + 2.05, -6, 'x', 20); }
  person(24, y2, 1.8, Math.PI, 'suit'); screen('GYM', 'Train · recover · repeat', 21.5, y2 + 2.35, -6.72, 0, 7, 2.8, '#123a2a');
  /* roof pool terrace east + lounge west */
  sign('POOL TERRACE', 18, ROOF + 2.6, 20.8, Math.PI, 7);
  B('stone', 30, .25, 18, 16, ROOF + .45, 8); B('water', 24, .55, 11, 18, ROOF + .82, 7); B('glass', 24, 1, .1, 18, ROOF + .85, 12.55);
  for (let i = 0; i < 5; i++) { RB('cream', .85, .28, 2.1, 8 + i * 4.6, ROOF + .72, 15.6, .08); CY('bronze', .05, 2.3, 8 + i * 4.6, ROOF + 1.7, 16.8, 10); CY('cream', 1.25, .08, 8 + i * 4.6, ROOF + 2.9, 16.8, 24); }
  sofa(-18, ROOF + .35, 8, Math.PI, 6); table(-18, ROOF + .35, 4.8, 3.2, 1.4, 'marble'); plant(-28, ROOF + .35, 14, 1.3); plant(-8, ROOF + .35, 14, 1.3);
  B('glass', 62, 1.05, .06, 0, ROOF + .9, 21.6); B('bronze', 62, .07, .12, 0, ROOF + 1.46, 21.6);
  const waterMeshes = []; G.traverse((o) => { if (o.material === M.water) waterMeshes.push(o); });
  dyn.push((t) => { M.water.emissiveIntensity = .45 + Math.sin(t * 1.8) * .14; });

  K.done(G);
  places.add({ id: 'ceo-office', name: 'CEO Office', box: plotBox(CEO_AT.x, CEO_AT.z, 76, 88, 0, 2, 2), roots: [G], yMax: 17,
    seatsOut: seatsOf(seats, G), tick: (dt, who, onFoot) => { const t = performance.now() / 1000; for (const f of dyn) f(t); } });
  return { group: G, at: CEO_AT, seats: seats.length };
}
