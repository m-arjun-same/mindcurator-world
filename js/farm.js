/* FARM HOUSE — Step 1 shell only, from Jai's approved sample + reference.
   South green side west of Launch Road at (-54,152), front (+z local) faces east road.
   White stacked volumes, timber cladding, pitched roofs, balconies, lattice screen,
   glass ground floor, entrance steps, fence/path/fields. No interiors yet (Step 2). */
import * as THREE from 'three';
import { kit, materials, plaque, leafBlob } from './kit.js?v=241';
import { places } from './places.js?v=241';
export const FARM_AT = { x: -54, z: 152, w: 34, d: 26 };
export function buildFarm(env) {
  const M0 = materials(env), std = (o) => new THREE.MeshStandardMaterial(o);
  const M = Object.assign({}, M0, {
    white: std({ color: 0xf4f1ea, roughness: .88 }), white2: std({ color: 0xe9e4d8, roughness: .92 }),
    timber: M0.cedar, timberD: std({ color: 0x7a5a3c, roughness: .8 }),
    roof: std({ color: 0x8a6a4a, roughness: .85 }), stone: M0.limestone,
    glass: M0.glassClear, dark: std({ color: 0x2a2c2e, roughness: .5, metalness: .4 }),
    grass: std({ color: 0x6fae4e, roughness: 1 }), field: std({ color: 0x86c45c, roughness: 1 }),
    field2: std({ color: 0x5d9c42, roughness: 1 }), soil: std({ color: 0x6b5138, roughness: 1 }),
    path: std({ color: 0xd8d2c4, roughness: .95 }), lit: std({ color: 0xffd9a0, emissive: 0xffb45e, emissiveIntensity: 1.6 })
  });
  const G = new THREE.Group(); G.position.set(FARM_AT.x, 0, FARM_AT.z); G.rotation.y = Math.PI / 2; env.scene.add(G);
  const K = kit(M);
  const B = (k, w, h, d, x, y, z) => K.box(k, w, h, d, x, y, z);
  const RB = (k, w, h, d, x, y, z, r = .06) => K.rbox(k, w, h, d, x, y, z, r);
  const slab = (k, pts, depth, z) => { const sh = new THREE.Shape(); pts.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); g.translate(0, 0, z); return K.add(k, g); };
  const roof = (x, y, z, w, d, h, k = 'roof') => { /* pitched roof, ridge along z */
    for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(Math.hypot(w / 2, h) + .7, .18, d + .8);
      g.rotateZ(s * Math.atan2(h, w / 2)); g.translate(x + s * w / 4, y + h / 2, z); K.add(k, g); }
    slab('timber', [[x - w / 2, y], [x + w / 2, y], [x, y + h]], .24, z + d / 2 - .12);
    slab('timber', [[x - w / 2, y], [x + w / 2, y], [x, y + h]], .24, z - d / 2 - .12); };
  const rail = (x0, x1, y, z) => { B('dark', x1 - x0, .06, .06, (x0 + x1) / 2, y + 1.02, z);
    for (let x = x0; x <= x1; x += 1.1) B('dark', .05, 1.02, .05, x, y + .51, z); };

  /* ---- plot: lawn, farm fields behind/sides (sparse), stone path, fence + gate ---- */
  B('grass', 64, .14, 58, 0, .07, 2);
  for (let i = 0; i < 6; i++) B(i % 2 ? 'field' : 'field2', 58, .1, 3.4, 0, .16, -34 - i * 3.6); /* field rows behind */
  for (let i = 0; i < 5; i++) B(i % 2 ? 'field2' : 'field', 3.2, .1, 44, -36 - i * 3.4, .16, 0);
  for (let i = 0; i < 7; i++) B('path', 3.4, .12, 1.7, -6, .18, 15.5 + i * 2.1); /* path to gate */
  B('path', 22, .12, 3.2, 2, .17, 14.6);
  /* white fence along front with gate gap at path, side fences */
  const fence = (x0, z0, x1, z1) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.35));
    for (let i = 0; i <= n; i++) B('white2', .12, 1.15, .12, x0 + (x1 - x0) * i / n, .72, z0 + (z1 - z0) * i / n);
    const len = Math.hypot(x1 - x0, z1 - z0), g = new THREE.BoxGeometry(len, .09, .05);
    g.rotateY(-Math.atan2(z1 - z0, x1 - x0)); g.translate((x0 + x1) / 2, 1.18, (z0 + z1) / 2); K.add('white2', g); };
  fence(-24, 29, -8.2, 29); fence(-3.8, 29, 24, 29); fence(-24, 29, -24, -18); fence(24, 29, 24, -18);
  B('white', 1.1, 1.5, 1.1, -8.6, .9, 29); B('white', 1.1, 1.5, 1.1, -3.4, .9, 29); /* gate pillars */
  B('lit', .22, .22, .22, -8.6, 1.78, 29); B('lit', .22, .22, .22, -3.4, 1.78, 29);

  /* ---- house shell: 3 stacked levels like sample ---- */
  /* ground: white volume, glass front right, timber door left, entrance steps */
  RB('white', 26, 3.6, 18, 0, 2.05, 0, .12);
  B('glass', 13, 2.9, .16, 4.5, 1.95, 9.05);
  for (let i = 0; i <= 4; i++) B('dark', .12, 2.9, .2, -1.8 + i * 3.15, 1.95, 9.08);
  B('timberD', 1.7, 2.7, .18, -6, 1.85, 9.06); B('dark', .07, .7, .07, -5.35, 1.8, 9.2);
  B('white2', 5.4, .35, 3.4, -6, 3.95, 10.2); /* entrance canopy */
  for (let i = 0; i < 4; i++) B('stone', 4.6, .18, .85, -6, .55 - i * .14, 10.1 + i * .8);
  B('white', 7, 1.15, 3.2, -11.5, .72, 10.4); /* curved-look planter wall left (sparse: one plant) */
  /* level 2: timber-clad volume + white balcony left, pitched roof over left part */
  RB('timber', 22, 3.4, 16, 1, 5.55, -1, .1);
  for (let x = -9.4; x <= 11.4; x += .62) B('timberD', .07, 3.3, .06, x, 5.55, 7.04); /* cladding battens */
  B('glass', 8, 2.2, .14, 6.5, 5.6, 7.06);
  RB('white', 10, .5, 4.6, -6, 4.05, 8.6, .18); rail(-10.8, -1.2, 4.3, 10.75);
  roof(-5, 7.25, 1, 15, 17, 3.1);
  /* level 3: white curved balcony + lattice screen right, timber gable behind */
  RB('white', 20, 3.3, 15, 2, 8.9, -2.5, .14);
  RB('white', 15, .55, 5.2, 1.5, 7.45, 6.4, .22); rail(-5.8, 8.8, 7.72, 8.85);
  B('glass', 9, 2.4, .14, -1, 8.95, 5.06);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { /* lattice screen */
    B('white2', .72, .09, .1, 8.6 + i * .82, 7.9 + j * .72, 5.1); B('white2', .09, .72, .1, 8.6 + i * .82, 7.9 + j * .72, 5.1); }
  /* top: tall timber gable volume + white block + flat cap, as sample */
  RB('timber', 13, 5.2, 13, -2, 13.1, -3.5, .1);
  for (let x = -8.2; x <= 4.2; x += .62) B('timberD', .07, 5.0, .06, x, 13.1, 3.04);
  roof(-2, 15.7, -3.5, 14.5, 14, 3.6);
  RB('white', 11, 4.6, 12, 7.5, 12.8, -4.5, .12);
  B('white2', 12.4, .4, 13.4, 7.5, 15.3, -4.5);
  B('glass', 5, 2.0, .14, 7.5, 12.9, 1.56);
  /* side windows, sparse trees (2 only, clear of path/front) */
  for (const [x, y, z] of [[-13.05, 2, 2], [13.05, 5.6, -2], [-8.55, 13, -3]]) B('glass', .14, 1.7, 2.6, x, y, z);
  const tree = (x, z, s) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(.16 * s, .24 * s, 3.4 * s, 8), M.timberD);
    t.position.set(x, 1.7 * s, z); t.castShadow = true; t.userData.ghost = true; G.add(t);
    K.add('leaf', leafBlob(x, 4.6 * s, z, 2.1 * s, 1.9 * s, 2.1 * s, 60, x * 7 + z, .5)); };
  tree(-19, 16, 1.25); tree(19.5, 18, 1.05);
  K.add('leaf', leafBlob(-11.5, 1.75, 10.4, 1.15, .8, 1.0, 36, 91, .3));
  const sign = plaque(env, 'FARM HOUSE', 3.6, .62, { bg: '#f4f1ea', fg: '#2a2c2e', edge: 0x8a6a4a, border: '#8a6a4a', glow: .25, size: .58, weight: 750 });
  sign.position.set(3.5, 3.35, 9.18); sign.userData.ghost = true; G.add(sign);
  K.done(G);
  /* door opening: glass/door are shell; interior Step 2. Collision via vox on whole group. */
  places.add({ id: 'farm-house', name: 'Farm House', box: { x0: FARM_AT.x - 42, x1: FARM_AT.x + 34, z0: FARM_AT.z - 34, z1: FARM_AT.z + 34 }, roots: [G], yMax: 22 });
  return { group: G, at: FARM_AT };
}
