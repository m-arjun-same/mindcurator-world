/* FARM HOUSE — rebuilt exact to Jai's reference (image-105e6100) by Kai, 2026-12-25.
   Skills: reference_exact_rebuild (forensic spec + side-by-side diff), level_design
   (true-scale blockout, dress last), threejs materials/lighting, verify_before_done.
   Measured spec: tall narrow house, height ~1.55x width. Ground white volume,
   entrance LEFT recessed timber door + 4 steps, full-height warm glass RIGHT.
   Middle vertical-timber volume set back under one big sloped roof plane with
   timber underside overhanging front-left; white balcony slab left.
   Upper white CURVED balcony front, shaded open terrace behind, lattice screen
   RIGHT attached to volume. Top steep timber gable LEFT, white flat volume RIGHT.
   Site: slatted white fence + gate opening at path, low planter wall left,
   big tree left clear of facade, tree right, fields right/back, road front.
   South plot (-54,152), local +z front faces east road. No interiors yet. */
import * as THREE from 'three';
import { kit, materials, plaque, leafBlob } from './kit.js?v=285';
import { places } from './places.js?v=285';
import { lawnMat } from './street.js?v=285';
export const FARM_AT = { x: -54, z: 152, w: 34, d: 26 };
export function buildFarm(env) {
  const M0 = materials(env), std = (o) => new THREE.MeshStandardMaterial(o);
  const M = Object.assign({}, M0, {
    white: std({ color: 0xcbbfa6, roughness: .94, envMapIntensity: .12 }), /* v281 blowout */
    white2: std({ color: 0xdcd2bc, roughness: .95, envMapIntensity: .28 }),
    fenceM: std({ color: 0xe3dac6, roughness: .95 }),
    timberD: std({ color: 0x6e4f33, roughness: .82 }),
    roofTop: std({ color: 0x4c3d33, roughness: .9, envMapIntensity: .25 }),
    glass: std({ color: 0x5d7d84, roughness: .05, metalness: 0, transparent: true, opacity: .55, envMapIntensity: 1.25, emissive: 0xffc98a, emissiveIntensity: .04, depthWrite: false }),
    innerWarm: std({ color: 0x4e3a26, roughness: .95, emissive: 0xff9a3c, emissiveIntensity: .38 }),
    innerDark: std({ color: 0x4a3a2c, roughness: .95, emissive: 0xff8a30, emissiveIntensity: .22 }),
    dark: std({ color: 0x2b2d30, roughness: .45, metalness: .5 }),
    grass: lawnMat(env), field: lawnMat(env) /* v282 one lawn */, /* v281 no mint */
    field2: std({ color: 0x496b38, roughness: 1 }), soil: std({ color: 0x6b5138, roughness: 1 }),
    path: std({ color: 0xd9d2c2, roughness: .95 }),
    lit: std({ color: 0xffd9a0, emissive: 0xffb45e, emissiveIntensity: 1.7 })
  });
  const G = new THREE.Group(); G.position.set(FARM_AT.x, 0, FARM_AT.z); G.rotation.y = Math.PI / 2; env.scene.add(G);
  const K = kit(M);
  const B = (k, w, h, d, x, y, z) => K.box(k, w, h, d, x, y, z);
  const RB = (k, w, h, d, x, y, z, r = .07) => K.rbox(k, w, h, d, x, y, z, r);
  /* extruded profile in x/y, depth along z (gables, curved balcony front) */
  const slab = (k, pts, depth, z) => { const sh = new THREE.Shape();
    pts.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); g.translate(0, 0, z); return K.add(k, g); };
  /* one sloped roof plane: top skin + timber underside + fascia, seated on walls */
  const slopeRoof = (x, y, z, w, d, rise) => { const len = Math.hypot(d, rise), a = Math.atan2(rise, d);
    const top = new THREE.BoxGeometry(w, .42, len + .8); top.rotateX(a); top.translate(x, y + rise / 2, z); K.add('roofTop', top);
    const under = new THREE.BoxGeometry(w - .15, .1, len + .55); under.rotateX(a); under.translate(x, y + rise / 2 - .17, z); K.add('cedar', under);
    B('timberD', w, .34, .18, x, y - .05, z + d / 2 + .32); };
  /* pitched gable roof, ridge along z */
  const gableRoof = (x, y, z, w, d, h) => { for (const s of [-1, 1]) {
      const g = new THREE.BoxGeometry(Math.hypot(w / 2, h) + .7, .24, d + .9);
      g.rotateZ(-s * Math.atan2(h, w / 2)); g.translate(x + s * w / 4, y + h / 2, z); K.add('roofTop', g);
      const u = new THREE.BoxGeometry(Math.hypot(w / 2, h) + .45, .09, d + .65);
      u.rotateZ(-s * Math.atan2(h, w / 2)); u.translate(x + s * w / 4, y + h / 2 - .16, z); K.add('cedar', u);
      B('timberD', .18, .34, d + .9, x + s * (w / 2 + .3), y - .06, z); }
    B('timberD', .4, .22, d + .95, x, y + h + .05, z);
    slab('cedar', [[x - w / 2 + .1, y - .05], [x + w / 2 - .1, y - .05], [x, y + h - .15]], .16, z + d / 2 - .22);
    slab('cedar', [[x - w / 2 + .1, y - .05], [x + w / 2 - .1, y - .05], [x, y + h - .15]], .16, z - d / 2 + .06); };
  const rail = (x0, x1, y, z) => { B('dark', x1 - x0, .06, .06, (x0 + x1) / 2, y + 1.0, z);
    for (let x = x0; x <= x1 + .01; x += 1.05) B('dark', .05, 1.0, .05, x, y + .5, z); };
  const glassWall = (x, y, z, w, h, warm = 'innerWarm') => {
    B(warm, w, h, .1, x, y, z - .14); B('glass', w, h, .07, x, y, z);
    const n = Math.max(2, Math.round(w / 2.4));
    for (let i = 0; i <= n; i++) B('dark', .11, h, .12, x - w / 2 + w * i / n, y, z + .02);
    B('dark', w + .1, .14, .12, x, y + h / 2, z + .02); B('dark', w + .1, .14, .12, x, y - h / 2, z + .02); };
  const battens = (x0, x1, y, h, z) => { for (let x = x0; x <= x1 + .01; x += .58) B('timberD', .07, h, .06, x, y, z); };

  /* ---------- site: lawn, fields right/back, path, slatted fence + gate ---------- */
  B('grass', 62, .14, 56, 0, .07, 0); B('asphalt', 7, .16, 30, -5, .15, 14); B('soil', 8.2, .13, 30, -5, .12, 14); /* v284 dirt/asphalt drive to gate, not flat green road */
  for (let i = 0; i < 7; i++) B(i % 2 ? 'field' : 'field2', 56, .1, 3.6, 2, .15, -32 - i * 3.8);
  for (let i = 0; i < 6; i++) { B(i % 2 ? 'field' : 'field2', 3.4, .12, 46, 27 + i * 3.6, .16, -2);
    B('soil', .4, .13, 46, 28.9 + i * 3.6, .17, -2); }
  for (let i = 0; i < 8; i++) B('path', 3.2, .12, 1.8, -5, .17, 13 + i * 2.15);
  B('path', 20, .12, 3.0, 1, .16, 12.2);
  const slatFence = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / .42);
    for (let i = 0; i <= n; i++) B('fenceM', .16, 1.25, .07, x0 + (x1 - x0) * i / n, .76, z0 + (z1 - z0) * i / n);
    B('white2', len, .12, .24, (x0 + x1) / 2, .2, (z0 + z1) / 2); };
  /* front fence with gate gap at path x=-5; side fence right like reference */
  const fenceRun = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), horiz = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    if (horiz) slatFence(x0, z0, x1, z1); else { const n = Math.round(len / .42);
      for (let i = 0; i <= n; i++) B('fenceM', .07, 1.25, .16, x0, .76, z0 + (z1 - z0) * i / n);
      B('white2', .24, .12, len, x0, .2, (z0 + z1) / 2); } };
  fenceRun(-22, 27, -7.4, 27); fenceRun(-2.6, 27, 22, 27);
  fenceRun(22, 27, 22, -16); fenceRun(-22, 27, -22, -16);
  B('white', .9, 1.45, .9, -7.7, .86, 27); B('white', .9, 1.45, .9, -2.3, .86, 27);
  B('lit', .2, .2, .2, -7.7, 1.72, 27); B('lit', .2, .2, .2, -2.3, 1.72, 27);
  const gateLeaf = (hx, dir) => { const part = (w, h, d, ox, y) => { const g = new THREE.BoxGeometry(w, h, d);
      g.translate(dir * ox, 0, 0); g.rotateY(dir * 1.05); g.translate(hx, y, 27); K.add('timberD', g); };
    part(2.1, .11, .07, 1.05, 1.22); part(2.1, .11, .07, 1.05, .4);
    for (let i = 0; i < 6; i++) part(.1, 1.05, .06, .2 + i * .36, .81); };
  gateLeaf(-7.2, 1); gateLeaf(-2.8, -1);

  /* ---------- GROUND white volume: entrance left, glass living right ---------- */
  RB('white', 21, 3.9, 14.5, 0, 2.1, 0, .1);
  B('white2', 18.5, .35, 14.5, 0, .32, 0);
  /* recessed entrance left: dark reveal, timber door, warm light, canopy, steps */
  B('innerDark', 3.4, 3.3, .12, -5, 2.0, 7.02);
  B('cedar', 1.6, 2.9, .16, -5.6, 1.95, 7.12); battens(-6.25, -4.95, 1.95, 2.85, 7.22);
  B('dark', .07, .75, .07, -4.95, 1.95, 7.26); B('lit', .16, .3, .1, -3.85, 2.6, 7.14);
  B('white', 5.6, .32, 3.2, -5, 3.95, 8.2);
  for (let i = 0; i < 4; i++) B('limestone', 4.4, .17, .82, -5, .62 - i * .15, 8.35 + i * .78);
  glassWall(4.2, 2.05, 7.06, 9.2, 3.1);
  B('lit', 8.2, .08, .06, 4.2, 3.32, 6.9);
  B('timberD', 3.6, .7, .5, 2.8, 1.0, 6.75); RB('white2', 2.4, .55, .8, 6.2, .95, 6.7, .12);
  /* low curved planter wall left, one banana plant (sparse rule) */
  const planter = new THREE.CylinderGeometry(2.5, 2.5, 1.15, 24, 1, false, 0, Math.PI);
  planter.rotateY(Math.PI / 2); planter.translate(-11.2, .72, 8.6); K.add('white', planter);
  K.add('leaf', leafBlob(-11.2, 2.15, 8.6, 1.55, 1.15, 1.35, 42, 17, .42));

  /* ---------- MIDDLE timber volume set back, big sloped roof, balcony left ---------- */
  RB('cedar', 19, 3.6, 13, .4, 5.85, -1.2, .08);
  battens(-7.6, 8.4, 5.85, 3.5, 5.1);
  glassWall(4.6, 5.9, 5.16, 7.4, 2.5);
  B('white', 8.6, .4, 4.4, -4.6, 4.22, 6.6);           /* balcony slab left */
  B('white2', 8.6, .55, .22, -4.6, 4.62, 8.68);        /* planter edge */
  K.add('leaf', leafBlob(-6.8, 5.15, 8.55, 1.5, .5, .55, 30, 31, .3));
  K.add('leaf', leafBlob(-2.6, 5.12, 8.55, 1.3, .48, .5, 28, 47, .3));
  rail(-8.7, -.6, 4.42, 8.55);
  slopeRoof(-1.2, 7.55, .6, 23.5, 17, 3.6);          /* signature sloped plane */

  /* ---------- UPPER white curved balcony, shaded terrace, lattice right ---------- */
  B('white', .7, 2.1, 10.5, -6.2, 8.65, -2.2); B('white', .7, 2.1, 10.5, 8.6, 8.65, -2.2); B('white', 15.8, .5, 12.2, 1.2, 9.55, -2.4);
  RB('white', 18, 3.5, 12, 1.2, 11.15, -2.6, .12);
  /* curved balcony slab + curved front parapet (reference signature) */
  const curveSlab = new THREE.CylinderGeometry(8.6, 8.6, .42, 40, 1, false, -1.05, 2.1);
  curveSlab.scale(1.08, 1, .62); curveSlab.translate(.6, 9.62, -.6); K.add('white', curveSlab);
  const parapet = new THREE.CylinderGeometry(8.6, 8.6, 1.05, 40, 1, true, -1.05, 2.1);
  parapet.scale(1.08, 1, .62); parapet.translate(.6, 10.32, -.6);
  const pm = new THREE.Mesh(parapet, std({ color: 0xe9e2d2, roughness: .94, side: THREE.DoubleSide }));
  pm.castShadow = pm.receiveShadow = true; pm.userData.ghost = true; G.add(pm);
  glassWall(-1.6, 11.2, 3.22, 8.6, 2.7, 'innerDark');  /* shaded terrace glass */
  B('lit', .5, .5, .5, 2.8, 11.9, 3.0);                /* pendant hint */
  /* hanging plants on curved edge only */
  for (const [hx, hz] of [[-4.6, 2.55], [-1.2, 3.05], [2.4, 2.9]])
    K.add('leaf', leafBlob(hx, 10.15, hz, 1.05, .85, .5, 34, hx * 13, .36));
  /* lattice screen right, attached to volume face, framed */
  B('innerDark', 4.9, 3.1, .1, 6.9, 11.25, 3.2);
  B('white2', .2, 3.3, .18, 4.42, 11.25, 3.3); B('white2', .2, 3.3, .18, 9.38, 11.25, 3.3);
  B('white2', 5.15, .2, .18, 6.9, 12.86, 3.3); B('white2', 5.15, .2, .18, 6.9, 9.64, 3.3);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
    B('white2', .72, .1, .1, 4.95 + i * .8, 10.05 + j * .6, 3.34);
    B('white2', .1, .6, .1, 4.95 + i * .8, 10.05 + j * .6, 3.34); }

  /* ---------- TOP timber gable left + white flat volume right ---------- */
  RB('cedar', 10.5, 4.4, 11, -2.6, 15.1, -3.2, .08);
  battens(-7.7, 2.5, 15.1, 4.3, 2.36);
  glassWall(-2.6, 15.0, 2.42, 5.6, 2.6, 'innerDark');
  gableRoof(-2.6, 17.32, -3.2, 11.4, 11.6, 2.9);
  RB('white', 8.5, 3.9, 10.5, 5.6, 14.85, -3.6, .1);
  B('white2', 9.6, .38, 11.6, 5.6, 16.98, -3.6);
  glassWall(5.6, 14.9, 1.72, 5.2, 2.3, 'innerDark');
  rail(1.8, 9.4, 17.17, 1.9);

  /* side windows + trees: big left clear of facade, one right */
  for (const [x, y, z] of [[-9.06, 2.1, 1], [9.06, 5.9, -2], [-7.86, 15.1, -3]]) B('glass', .12, 1.8, 2.7, x, y, z);
  const tree = (x, z, s) => { B('soil', 2.0 * s, .14, 2.0 * s, x, .17, z);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.17 * s, .27 * s, 5.2 * s, 9), M.timberD);
    t.position.set(x, 2.6 * s, z); t.castShadow = true; t.userData.ghost = true; G.add(t);
    K.add('leaf', leafBlob(x, 6.6 * s, z, 2.7 * s, 2.5 * s, 2.7 * s, 80, x * 7 + z, .5));
    K.add('leaf', leafBlob(x + 1.4 * s, 5.4 * s, z + .6, 1.8 * s, 1.6 * s, 1.8 * s, 56, x * 3, .45)); };
  tree(-16.5, 13, 1.35); tree(17.5, 15, 1.05);
  const sign = plaque(env, 'FARM HOUSE', 3.4, .58, { bg: '#f7f3e8', fg: '#1f2124', edge: 0x6e5236, border: '#6e5236', glow: .1, size: .62, weight: 800 });
  sign.position.set(-8.15, 3.15, 7.12); sign.userData.ghost = true; G.add(sign);
  K.done(G);
  places.add({ id: 'farm-house', name: 'Farm House', box: { x0: FARM_AT.x - 42, x1: FARM_AT.x + 34, z0: FARM_AT.z - 34, z1: FARM_AT.z + 34 }, roots: [G], yMax: 24 });
  return { group: G, at: FARM_AT };
}
