/* Mind Curator World — Free Sample: a slim board-marked concrete core with a clear glass vitrine cantilevered off it,
   and one of the studio's real sites hung inside like an exhibit. */
import { makeLift } from '../lift.js?v=221roadclear1';
import { THREE, V, kit, plaque, workScreen, tree, shrubs, bikeRack, bollard, lamp, rnd } from '../kit.js?v=221roadclear1';
import { swingDoors } from '../inkit.js?v=221roadclear1';
const doors = [];
/* it has an inside (js/in/free-sample.js): a lobby in the foot of the core, a stair, and the glass vitrine walked round in the air */
export const inside = { yMax: 12, tick(dt, who, onFoot) { for (const d of doors) d.tick(dt, who, onFoot); } };
/* for the inside: ground floor, the upper floor (the vitrine's), the core's inner faces, where the stair well ends, the room's ceiling */
export const RM = { Y: 0.08, Y1: 4.03, x0: -5.2, x1: 0.2, z0: -5.9, z1: -0.3, sx: -2.9, C: 7.4, BX1: 7.2, BZ0: -5.4, BZ1: 3.3, door: -0.65, LIFT: { x: -0.62, z: -5.05, x0: -1.4, z1: -4.25 } };

/* board-marked concrete, drawn in code: boards 20 cm tall running along u, a pour joint every 4 m, tie holes */
function boardCanvas(seed, bump) {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = rnd(seed), rows = 20, bh = N / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * bh, l = bump ? 130 + R() * 30 : 92 + R() * 20;
    g.fillStyle = bump ? `rgb(${l},${l},${l})` : `rgb(${l + 2},${l},${l - 3})`; g.fillRect(0, y, N, bh + 1);
    /* boards butt-jointed along the row, each a slightly different tone */
    let x = R() * 300; while (x < N) { const w = 260 + R() * 420, d = (R() - 0.5) * 14; g.fillStyle = d > 0 ? `rgba(255,255,255,${d / 160})` : `rgba(0,0,0,${-d / 110})`; g.fillRect(x, y, w, bh); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x, y + 1, 2, bh - 1); x += w; }
    /* the grain the timber left in the concrete */
    for (let i = 0; i < 46; i++) { const yy = y + 2 + R() * (bh - 4), x0 = R() * N, w = 80 + R() * 500; g.fillStyle = R() < 0.5 ? `rgba(0,0,0,${0.05 + R() * 0.13})` : `rgba(255,255,255,${0.03 + R() * 0.07})`; g.fillRect(x0, yy, w, 1 + (R() < 0.2 ? 1 : 0)); if (x0 + w > N) g.fillRect(0, yy, x0 + w - N, 1); }
    g.fillStyle = bump ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.5)'; g.fillRect(0, y, N, 2.5);
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(0, y + 2.5, N, 1.5);
  }
  if (!bump) for (let i = 0; i < 26; i++) { const x = R() * N, y = R() * N, w = 30 + R() * 90, h = 120 + R() * 380, gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, `rgba(0,0,0,${0.05 + R() * 0.1})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); }
  g.fillStyle = bump ? '#000' : 'rgba(0,0,0,0.6)'; g.fillRect(0, 0, N, 5);
  for (let i = 0; i < 3; i++) for (const yy of [N * 0.25, N * 0.75]) { g.fillStyle = bump ? '#000' : 'rgba(8,8,8,0.9)'; g.beginPath(); g.arc(N * (i + 0.5) / 3, yy, 7, 0, 6.3); g.fill(); }
  return c;
}

/* mottled stone or concrete in a neutral grey, drawn in code. slabs = [rows, minLen, maxLen] (in px) lays it as coursed paving */
function stoneCanvas(seed, base, spread, slabs) {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = rnd(seed);
  g.fillStyle = `rgb(${base},${base},${base + 2})`; g.fillRect(0, 0, N, N);
  if (slabs) { const [rows, a, b] = slabs, h = N / rows; for (let r = 0; r < rows; r++) { let x = -R() * b; while (x < N) { const w = a + R() * (b - a), l = base + (R() - 0.5) * spread * 2.2; g.fillStyle = `rgb(${l},${l},${l + 2})`; g.fillRect(x, r * h, w, h); x += w; } } }
  for (let i = 0; i < 260; i++) { const x = R() * N, y = R() * N, r = 30 + R() * 150, gr = g.createRadialGradient(x, y, 0, x, y, r), d = R() < 0.5; gr.addColorStop(0, d ? `rgba(0,0,0,${0.02 + R() * 0.05 * spread / 10})` : `rgba(255,255,255,${0.015 + R() * 0.04 * spread / 10})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr;
    for (const ox of [0, N, -N]) for (const oy of [0, N, -N]) if (x + ox > -r && x + ox < N + r && y + oy > -r && y + oy < N + r) { g.setTransform(1, 0, 0, 1, ox, oy); g.fillRect(x - r, y - r, 2 * r, 2 * r); } }
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 26000; i++) { g.fillStyle = R() < 0.55 ? `rgba(0,0,0,${0.04 + R() * 0.1})` : `rgba(255,255,255,${0.03 + R() * 0.08})`; g.fillRect(R() * N, R() * N, 1 + R() * 1.6, 1 + R() * 1.6); }
  if (slabs) { const [rows, a, b] = slabs, h = N / rows, R2 = rnd(seed); g.fillStyle = 'rgba(0,0,0,0.5)'; for (let r = 0; r < rows; r++) { g.fillRect(0, r * h, N, 2); let x = -R2() * b; while (x < N) { const w = a + R2() * (b - a); R2(); g.fillRect(x, r * h, 2, h); x += w; } } }
  return c;
}

export const plot = { w: 36, d: 26 };
export default async function ({ env, manager, M }, G) {
  const mk = (rot, tint) => { const t = env.canvasTex(boardCanvas(5, false), true, 0.25), b = env.canvasTex(boardCanvas(5, true), false, 0.25); if (rot) { t.rotation = b.rotation = Math.PI / 2; }
    /* the sides turned from the sun stood near black: matt concrete under an open sky is lit by the whole of it. A fill of sky light,
       strongest on faces that see most sky, fading with the daylight (so it does not glow after dark) */
    const m = new THREE.MeshStandardMaterial({ map: t, bumpMap: b, bumpScale: 1.4, color: tint, roughness: 0.93, metalness: 0 }), u = { value: 0.32 };
    m.onBeforeCompile = (sh) => { sh.uniforms.uSkyFill = u;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSkyFill;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * vec3( 0.86, 0.93, 1.06 ) * uSkyFill;'); };
    m.onBeforeRender = (r, scene) => { u.value = 0.32 * Math.min(1, (scene.environmentIntensity == null ? 0.85 : scene.environmentIntensity) / 0.85); };
    m.customProgramCacheKey = () => 'mcw-fs-fill';
    return m; };
  const stone = (seed, base, spread, size, slabs, rough = 0.88) => new THREE.MeshStandardMaterial({ map: env.canvasTex(stoneCanvas(seed, base, spread, slabs), true, 1 / size), roughness: rough, metalness: 0 });
  const smooth = stone(11, 84, 10, 5), dstone = stone(23, 50, 7, 4, null, 0.7), gpave = stone(31, 108, 7, 3.6, [8, 170, 340], 0.8), gpaveD = stone(37, 82, 6, 3.6, [8, 170, 340], 0.8);
  M = Object.assign({}, M, { board: mk(false, 0xbcbcbc), boardD: mk(false, 0x9c9c9e), boardV: mk(true, 0xb6b6b6),   /* (a third lighter: the core stood near black in daylight, its boards and pour joints lost; the concept's is a mid charcoal) */ smooth, dstone, gpave, gpaveD,
    joint: new THREE.MeshStandardMaterial({ color: 0x1d1d1f, roughness: 0.9 }) });
  M.gDoor = new THREE.MeshStandardMaterial({ color: 0x9fb0b8, metalness: 1, roughness: 0.05, transparent: true, opacity: 0.28, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide });
  M.oakN = (M.limestone || M.granite).clone(); M.oakN.color = new THREE.Color(0xd4d0c8); M.oakN.envMapIntensity = 0.3;   /* pale stone: the oak came out orange however it was tinted */                      /* natural oak, not orange */
  M.inF = new THREE.MeshStandardMaterial({ color: 0x5a5c5e, roughness: 0.3, metalness: 0.1, envMapIntensity: 0.5 });
  M.inC = new THREE.MeshStandardMaterial({ color: 0x9a9b9c, roughness: 0.9 });
  const K = kit(M), KS = kit(M);
  doors.length = 0;
  /* a wall with holes: axis 'z' = a wall in the plane z = c from p0 to p1 in x; axis 'x' = in the plane x = c from p0 to p1 in z. holes: [a, b, ya, yb] */
  const wallH = (k, axis, p0, p1, y0, y1, c, t, holes) => { const ps = [p0, p1], ys = [y0, y1]; for (const h of holes) { ps.push(h[0], h[1]); ys.push(h[2], h[3]); }
    const u = (a) => [...new Set(a)].sort((m, n) => m - n), P = u(ps), Yv = u(ys);
    for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < Yv.length - 1; j++) { const pm = (P[i] + P[i + 1]) / 2, ym = (Yv[j] + Yv[j + 1]) / 2; if (holes.some((h) => pm > h[0] && pm < h[1] && ym > h[2] && ym < h[3])) continue;
      const w = P[i + 1] - P[i], hh = Yv[j + 1] - Yv[j]; axis === 'z' ? K.box(k, w, hh, t, pm, ym, c) : K.box(k, t, hh, w, c, ym, pm); } };

  /* ---------- ground ---------- */
  K.box('gpave', 36, 0.05, 26, 0, 0.025, 0);
  for (const z of [4.2, 9.6]) K.box('gpaveD', 36, 0.012, 0.45, 0, 0.057, z);
  K.box('gpaveD', 13, 0.012, 9, 1, 0.057, -1);                                    /* a darker apron under the cantilever */

  /* ---------- the core ---------- */
  const TH = 27, SM = 11.2, x0 = -5.5, x1 = 0.5, zb = -6.2;
  /* main shaft: smooth concrete up to the top of the vitrine, board-marked above */
  /* its foot is hollow: a lobby at the ground, a room at the vitrine's level, the door in the front, openings out into the glass */
  const DX = RM.door, DW = 1.4, DH = 2.5, UO = [-3.3, -1.7, 4.0, 6.4], RO = [-3.9, -2.25, 4.0, 6.4], WT = 0.3;
  wallH('smooth', 'z', x0, x1, 0, RM.C + 0.1, -WT / 2, WT, [[DX - DW / 2, DX + DW / 2, 0, DH], UO]);
  wallH('smooth', 'x', zb, 0, 0, RM.C + 0.1, x1 - WT / 2, WT, [RO]);
  K.box('smooth', x1 - x0, RM.C + 0.1, WT, (x0 + x1) / 2, (RM.C + 0.1) / 2, zb + WT / 2); K.box('smooth', WT, RM.C + 0.1, -zb, x0 + WT / 2, (RM.C + 0.1) / 2, zb / 2);
  K.box('smooth', x1 - x0, SM - RM.C - 0.1, -zb, (x0 + x1) / 2, (SM + RM.C + 0.1) / 2, zb / 2);
  /* the door: glass leaves in a dark steel frame under a thin canopy; dark reveals to the openings above */
  for (const sx of [-1, 1]) K.box('black', 0.06, DH, WT + 0.04, DX + sx * (DW / 2 - 0.03), DH / 2, -WT / 2); K.box('black', DW, 0.06, WT + 0.04, DX, DH - 0.03, -WT / 2);
  K.box('black', DW + 0.5, 0.08, 0.9, DX, DH + 0.12, 0.42);
  doors.push(swingDoors(G, { x: DX, y: RM.Y, z: -WT / 2, w: DW - 0.14, h: DH - 0.14, ry: 0, frame: M.black, glass: M.gDoor, pull: M.brass }));
  /* floors and ceilings indoors, the landing and the upper floor round the stair well */
  KS.box('inF', RM.x1 - RM.x0, 0.03, RM.z1 - RM.z0, (RM.x0 + RM.x1) / 2, RM.Y - 0.015, (RM.z0 + RM.z1) / 2);
  /* the upper floor, with a hole in the back corner for the lift */
  { const LF = RM.LIFT; KS.box('inC', LF.x0 - RM.sx, 0.2, RM.z1 - RM.z0, (RM.sx + LF.x0) / 2, RM.Y1 - 0.1, (RM.z0 + RM.z1) / 2); KS.box('inC', RM.x1 - LF.x0, 0.2, RM.z1 - LF.z1, (LF.x0 + RM.x1) / 2, RM.Y1 - 0.1, (LF.z1 + RM.z1) / 2);
    /* the lift core: one more pour of the same smooth concrete, a bronze reveal round each doorway (js/lift.js draws the car and the doors) */
    for (const [ya, yb] of [[RM.Y, RM.Y1 - 0.2], [RM.Y1, RM.C]]) { KS.box('smooth', 0.12, yb - ya, LF.z1 - RM.z0 + 0.12, LF.x0 - 0.06, (ya + yb) / 2, (RM.z0 + LF.z1) / 2 + 0.06); KS.box('smooth', RM.x1 - LF.x0 + 0.12, yb - ya - 2.62, 0.12, (LF.x0 + RM.x1) / 2 - 0.06, (ya + 2.62 + yb) / 2, LF.z1 + 0.1);
      KS.box('bronze', RM.x1 - LF.x0 + 0.12, 0.04, 0.16, (LF.x0 + RM.x1) / 2 - 0.06, ya + 2.64, LF.z1 + 0.12); }
    makeLift(G, { x: LF.x, z: LF.z, ry: 0, w: 1.4, d: 1.6, dw: 0.9, floors: [{ y: RM.Y, label: 'G', name: 'Lobby' }, { y: RM.Y1, label: '1', name: 'The sample in the glass' }], name: 'free-sample' }); } KS.box('inC', RM.sx - RM.x0, 0.2, 1.5, (RM.x0 + RM.sx) / 2, RM.Y1 - 0.1, RM.z1 - 0.75);
  KS.box('inC', RM.x1 - RM.x0, 0.06, RM.z1 - RM.z0, (RM.x0 + RM.x1) / 2, RM.C + 0.03, (RM.z0 + RM.z1) / 2);
  KS.box('oakN', 1.1, 0.03, WT + 0.1, (UO[0] + UO[1]) / 2 + 0.25, RM.Y1 - 0.015, -WT / 2, 'x'); KS.box('oakN', WT + 0.1, 0.03, RO[1] - RO[0], x1 - WT / 2, RM.Y1 - 0.015, (RO[0] + RO[1]) / 2, 'x');
  K.box('board', x1 - x0, TH - SM, -zb, (x0 + x1) / 2, (TH + SM) / 2, zb / 2);
  K.box('joint', x1 - x0 + 0.03, 0.05, -zb + 0.03, (x0 + x1) / 2, SM, zb / 2);       /* shadow gap where the two pours meet */
  /* panel joints and tie holes in the smooth concrete */
  for (const y of [3.68, 7.4]) { K.box('joint', x1 - x0 + 0.016, 0.022, 0.02, (x0 + x1) / 2, y, 0.004); K.box('joint', 0.02, 0.022, -zb + 0.016, x1 + 0.004, y, zb / 2); }
  for (let x = x0 + 2; x < x1 - 0.5; x += 2) K.box('joint', 0.022, SM, 0.02, x, SM / 2, 0.004);   /* at -3.5 and -1.5: the door and the opening above sit between them */
  for (let z = -2.05; z > zb + 0.5; z -= 2.05) K.box('joint', 0.02, SM, 0.022, x1 + 0.004, SM / 2, z);
  for (let x = x0 + 0.5; x < x1; x += 1) for (const y of [0.9, 2.8, 4.6, 6.3, 8.1, 9.8]) { if ((y < 3 && Math.abs(x - DX) < 0.9) || (y > 4 && y < 6.5 && x > UO[0] && x < UO[1])) continue; const c = new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10); c.rotateX(Math.PI / 2); c.translate(x, y, 0.004); K.add('joint', c); }
  /* panels of vertical boards set into the horizontal ones, as the formwork was patched */
  for (const [x, y, w, h] of [[-3.6, 20.5, 2.6, 5.2], [-1.2, 14.2, 2.4, 3.4], [-4.3, 12.6, 1.6, 2.6]]) K.box('boardV', w, h, 0.05, x, y, 0.0);
  for (const [z, y, w, h] of [[-2, 17.5, 2.6, 4.6], [-4.4, 23, 2.2, 3.6]]) K.box('boardV', 0.05, h, w, x1, y, z);
  /* the left pier: darker, a little proud and a little taller, with a glazed slot between it and the shaft */
  const px0 = -9.4, px1 = -6.6, PH = TH + 1.2;
  K.box('boardD', px1 - px0, PH, 6.6, (px0 + px1) / 2, PH / 2, -2.8);
  for (const [y, w, h] of [[8, 1.5, 3], [18, 1.8, 4.2]]) K.box('boardV', w, h, 0.05, -8.2, y, 0.5);
  K.box('glassDark', px1 - x0 + 1.1, TH - 2.9, 0.1, (px1 + x0) / 2, 2.9 + (TH - 2.9) / 2, -0.9);
  K.box('boardD', 1.1, TH, 4.6, (px1 + x0) / 2, TH / 2, -3.6);
  for (let y = 5.6; y < TH; y += 2.7) K.box('black', 1.1, 0.07, 0.14, (px1 + x0) / 2, y, -0.86);
  /* copings */
  K.box('dark', x1 - x0 + 0.06, 0.1, -zb + 0.06, (x0 + x1) / 2, TH + 0.05, zb / 2); K.box('dark', px1 - px0 + 0.06, 0.1, 6.66, (px0 + px1) / 2, PH + 0.05, -2.8);
  /* the door in the slot: bronze leaf, dark reveal, a slim canopy */
  { const dx = (px1 + x0) / 2; K.box('black', 1.1, 2.9, 0.3, dx, 1.45, -0.75); K.rbox('bronze', 0.98, 2.42, 0.07, dx, 1.21, -0.56, 0.01);
    K.box('brass', 0.035, 0.9, 0.05, dx + 0.36, 1.25, -0.5); K.box('black', 1.9, 0.14, 1.5, dx - 0.35, 2.78, 0.1); K.box('dstone', 1.5, 0.06, 1.2, dx, 0.03 + 0.05, 0); }
  const pq = plaque(env, 'Free Sample', 2.3, 0.72, { bg: '#5d432a', fg: '#f3e6cf', edge: 0x3a2a1a, metal: 0.7, rough: 0.4, glow: 0.3, size: 0.5 }); pq.position.set(-3.95, 1.75, 0.075); G.add(pq);

  /* ---------- a vitrine: clear glass on a thin concrete tray, bronze at every edge ---------- */
  const F = 0.11;
  const vitrine = (ax0, ax1, az0, az1, y0, y1, solid, divX, divZ) => {
    /* solid = [sx0, sx1, sz0, sz1]: the part of the rectangle taken up by the core */
    const [sx0, sx1, sz0, sz1] = solid, ym = (y0 + y1) / 2, h = y1 - y0;
    const rects = [];                                                        /* the L in plan, as rectangles outside the core */
    if (az1 > sz1) rects.push([ax0, ax1, sz1, az1]); if (ax1 > sx1) rects.push([sx1, ax1, az0, Math.min(sz1, az1)]); if (ax0 < sx0) rects.push([ax0, sx0, az0, Math.min(sz1, az1)]);
    for (const [a, b, c, d] of rects) {
      K.box('smooth', b - a, 0.3, d - c, (a + b) / 2, y0 - 0.15, (c + d) / 2);                     /* tray */
      K.box('glassClear', b - a - 0.04, 0.03, d - c - 0.04, (a + b) / 2, y1 - 0.03, (c + d) / 2);   /* glass lid */
    }
    /* walls: only where the edge is outside the core */
    const wallX = (z, a, b) => { K.box('glassClear', b - a, h, 0.035, (a + b) / 2, ym, z); for (const y of [y0 + F / 2, y1 - F / 2]) K.box('bronze', b - a + F, F, F, (a + b) / 2, y, z); K.box('bronze', b - a + 0.1, 0.05, 0.16, (a + b) / 2, y0 - 0.32, z - Math.sign(z - (az0 + az1) / 2) * 0.03); };
    const wallZ = (x, a, b) => { K.box('glassClear', 0.035, h, b - a, x, ym, (a + b) / 2); for (const y of [y0 + F / 2, y1 - F / 2]) K.box('bronze', F, F, b - a + F, x, y, (a + b) / 2); K.box('bronze', 0.16, 0.05, b - a + 0.1, x - Math.sign(x - (ax0 + ax1) / 2) * 0.03, y0 - 0.32, (a + b) / 2); };
    const post = (x, z, t = F) => K.box('bronze', t, h, t, x, ym, z);
    if (az1 > sz1) { wallX(az1, ax0, ax1); post(ax0, az1); post(ax1, az1); for (const x of divX || []) { post(x, az1, 0.05); K.box('bronze', 0.05, 0.05, az1 - sz1, x, y1 - 0.03, (az1 + sz1) / 2); } }
    if (ax1 > sx1) { wallZ(ax1, az0, az1); post(ax1, az0); wallX(az0, sx1, ax1); for (const z of divZ || []) { post(ax1, z, 0.05); K.box('bronze', ax1 - sx1, 0.05, 0.05, (ax1 + sx1) / 2, y1 - 0.03, z); } } else if (az1 > sz1) wallZ(ax1, sz1, az1);
    if (ax0 < sx0) { wallZ(ax0, az0, az1); post(ax0, az0); wallX(az0, ax0, sx0); for (const z of divZ || []) post(ax0, z, 0.05); } else if (az1 > sz1) wallZ(ax0, sz1, az1);
    /* patch fittings at the glass joints */
    for (const x of divX || []) for (const y of [y0 + 0.9, y1 - 0.9]) K.box('alu', 0.2, 0.2, 0.07, x, y, az1 - 0.05);
  };
  const BY0 = 4.0, BY1 = 11.0, BX0 = -4.4, BX1 = 7.2, BZ0 = -5.4, BZ1 = 3.3;
  vitrine(BX0, BX1, BZ0, BZ1, BY0, BY1, [-99, x1, -99, 0], [0.2], [-1.2]);
  /* inside: a concrete canopy slab off the core, the screen hung under it on rods */
  K.box('smooth', BX1 - BX0 - 0.9, 0.34, BZ1 - 0.5, (BX0 + BX1) / 2 + 0.1, 10.32, (BZ1 - 0.4) / 2);
  K.box('smooth', BX1 - x1 - 0.5, 0.34, -BZ0 - 0.4, (BX1 + x1) / 2 - 0.1, 10.32, (BZ0 + 0.4) / 2 + 0.01);
  K.box('lit', BX1 - BX0 - 1.6, 0.02, 0.1, (BX0 + BX1) / 2, 10.14, 2.5);                                   /* a wash light over the exhibit */
  const SW = 8.6, SHh = 5.375, sx = 1.4, sy = 7.15, sz = 1.9;
  const scr = await workScreen(env, manager, 7, SW, SHh, { px: 2048, glow: 1.0, caption: false }); scr.position.set(sx, sy, sz + 0.075); G.add(scr);
  K.box('black', SW + 0.12, SHh + 0.12, 0.14, sx, sy, sz);
  for (const s of [-1, 1]) { K.box('alu', 0.03, 10.15 - sy - SHh / 2, 0.03, sx + s * (SW / 2 - 0.6), (10.15 + sy + SHh / 2) / 2, sz); K.box('alu', 0.03, sy - SHh / 2 - BY0, 0.03, sx + s * (SW / 2 - 0.6), (sy - SHh / 2 + BY0) / 2, sz); }
  K.box('oakN', BX1 - BX0 - 0.3, 0.03, BZ1 - 0.3, (BX0 + BX1) / 2, BY0 + 0.015, BZ1 / 2, 'x');                /* pale floor inside */
  K.box('oakN', BX1 - x1 - 0.3, 0.03, -BZ0 - 0.2, (BX1 + x1) / 2, BY0 + 0.016, BZ0 / 2, 'x');

  /* the second, smaller vitrine on the far side of the pier */
  vitrine(-13.6, px0 + 0.3, -5.6, -0.6, 4.5, 9.1, [px0, 99, -99, 99], null, [-3.1]);
  K.box('smooth', 3.4, 0.28, 4.2, -11.6, 8.5, -3.1);
  K.box('lit', 0.02, 2.2, 3, px0 - 0.02, 6.6, -3.1);

  /* ---------- plaza ---------- */
  /* the long dark stone bench with its low step */
  K.rbox('dstone', 9, 0.82, 1.9, 13.2, 0.05 + 0.41, 1.6, 0.02); K.box('joint', 9.02, 0.03, 1.92, 13.2, 0.07, 1.6);
  K.rbox('dstone', 6.4, 0.2, 1.1, 12.4, 0.05 + 0.1, 3.1, 0.015);
  /* planting bed, front left: stone kerb, grasses */
  { const a = -17.6, b = -10.6, c = 7.6, d = 11.6; K.box('dstone', b - a, 0.2, d - c, (a + b) / 2, 0.15, (c + d) / 2); K.box('soil', b - a - 0.3, 0.03, d - c - 0.3, (a + b) / 2, 0.262, (c + d) / 2); shrubs(K, a + 0.2, c + 0.2, b - 0.2, d - 0.2, 0.26, 4, 0.75); }
  { const a = 9, b = 17.4, c = -11.5, d = -8; K.box('dstone', b - a, 0.2, d - c, (a + b) / 2, 0.15, (c + d) / 2); K.box('soil', b - a - 0.3, 0.03, d - c - 0.3, (a + b) / 2, 0.262, (c + d) / 2); shrubs(K, a + 0.2, c + 0.2, b - 0.2, d - 0.2, 0.26, 9, 0.7); tree(K, 13, 0.26, -9.8, 6.5, 3); }
  tree(K, -15.6, 0.05, 2.2, 6.5, 8); tree(K, -14.2, 0.26, 9.6, 5, 5);
  bikeRack(K, -13.5, 0.05, 4.6, 4); lamp(K, -17, 0.05, 6, 5.5, 0); lamp(K, 16.8, 0.05, -4, 5.5, Math.PI);
  for (const x of [8.2, 10.2]) bollard(K, x, 0.05, 11.6, 0.85);
  K.done(G);
  for (const m of KS.done(G)) { m.castShadow = false; m.receiveShadow = false; }
  return { x: 1, y: 7, z: 1 };
}
