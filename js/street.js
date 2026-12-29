/* Mind Curator World — the street in front of every landmark: a stone forecourt between the kerb and the plot, trees in
   stone-edged pits, benches, bollards along the kerb either side of the bay, planted beds down the sides, and street trees
   along the pavements between the lamps. */
import * as THREE from 'three';
import { SITE } from './city.js?v=225plana2';
import { kit, V, tree, shrubs, bench, bollard, rnd } from './kit.js?v=225plana2';
import { solids } from './solids.js?v=225plana2';
import { cityLots } from './blocks.js?v=225plana2';
import { inNatureZone } from './nature-logic.js?v=225plana2';
import { nearPad } from './shell-logic.js?v=225plana2';
import { PLAN, planRoadSD, plotHalf } from './plan-a-logic.js?v=225plana2';

export function buildStreet(env, M) {
  const S = SITE, Y = 0.15, root = new THREE.Group(); env.scene.add(root);
  /* trees away from the stops are gathered by the 75 m square they stand in, not into one mesh for the whole city: what is
     behind the camera or out of the sun's shadow window is then not drawn at all */
  const TK = new Map(), treeKit = (x, z) => { const k = Math.floor(x / 75) + ',' + Math.floor(z / 75); let t = TK.get(k); if (!t) TK.set(k, t = kit(M)); return t; };
  /* every tree planted here goes through plant(): nothing within 18 m of the helipad centre (world coords wx/wz,
     which differ from x/z only for the back-lawn trees planted in a forecourt's local frame) */
  const treeSpots = [], removedTrees = [];
  const plant = (K, x, y, z, h, seed, lite = 0, wx = x, wz = z) => { if (nearPad(wx, wz)) { removedTrees.push([wx, wz]); return false; } tree(K, x, y, z, h, seed, lite); treeSpots.push([wx, wz]); return true; };
  for (const s of S.STOPS) {
    if (!s.lm) continue;
    const G = new THREE.Group(); G.position.set(s.lm.x, Y, s.lm.z); G.rotation.y = s.lm.rot; root.add(G); s.fore = G; s.seatsOut = [];
    const K = kit(M), w = s.w, d = s.d, zf = d / 2, zk = zf + 5, R = rnd(Math.round(s.lm.x * 13 + s.lm.z) + w);
    /* forecourt: plain stone slabs (v191: too many lines) */
    K.box('paving', w + 10, 0.03, 4.2, 0, 0.015, zf + 2.5);
    /* a tree each side in a pit with a stone kerb and low planting, a bench beside it */
    for (const sx of [-1, 1]) { const x = sx * (w / 2 + 2.6), z = zf + 2.5;
      const wx = s.lm.x + Math.cos(s.lm.rot) * x + Math.sin(s.lm.rot) * z, wz = s.lm.z - Math.sin(s.lm.rot) * x + Math.cos(s.lm.rot) * z;
      if (nearPad(wx, wz)) { removedTrees.push([wx, wz]); continue; }   /* no tree pit or bench in the helipad clear zone */
      for (const [bw, bd, bx, bz] of [[2.2, 0.16, 0, 1.02], [2.2, 0.16, 0, -1.02], [0.16, 1.88, 1.02, 0], [0.16, 1.88, -1.02, 0]]) K.box('granite', bw, 0.2, bd, x + bx, 0.1, z + bz);
      K.box('soil', 1.88, 0.06, 1.88, x, 0.05, z); shrubs(K, x - 0.85, z - 0.85, x + 0.85, z + 0.85, 0.06, Math.round(R() * 99), 0.35); plant(K, x, 0.06, z, 6.5 + R() * 2.5, Math.round(R() * 999), 0, wx, wz);
      bench(K, x - sx * 3.2, 0, z + 0.6, 2, 0, 'oak'); for (const o of [-0.5, 0.5]) s.seatsOut.push([x - sx * 3.2 + o, 0, z + 0.6, 0]); }
    /* bollards along the kerb, left open where the bay is */
    for (let x = -w / 2 - 4; x <= w / 2 + 4.01; x += 2.4) if (Math.abs(x) > 5.2) bollard(K, x, 0, zk - 0.7, 0.85);
    /* planted beds down both sides of the plot */
    for (const sx of [-1, 1]) { const x = sx * (w / 2 + 2.2); K.rbox('planter', 1.7, 0.4, d - 1, x, 0.2, 0, 0.035); K.box('soil', 1.5, 0.03, d - 1.2, x, 0.405, 0); shrubs(K, x - 0.7, -d / 2 + 0.6, x + 0.7, d / 2 - 0.6, 0.4, Math.round(R() * 99) + 3, 0.7); }
    K.done(G);
  }
  /* street trees along both boulevard pavements, clear of plots/junctions/doors */
  { const K = kit(M), R = rnd(77), lowTier = env.q && env.q.tier === 0, gap = lowTier ? 34 : 17;
    const busy = (x, z) => S.ALL.some((s) => { const h = plotHalf(s);
      return Math.abs(x - s.lm.x) < h.hx + 6 && Math.abs(z - s.lm.z) < h.hz + 6; });
    for (const bx of [PLAN.westX, PLAN.eastX]) for (const sd of [-1, 1])
      for (let z = PLAN.zMin + 14; z < PLAN.zMax - 8; z += gap) {
        const x = bx + sd * (S.A + 2.4), zz = z + (sd > 0 ? gap / 2 : 0);
        if (busy(x, zz) || nearPad(x, zz) || inNatureZone(x, zz, 2) || planRoadSD(x, zz) < 1) continue;
        if (PLAN.ew.some((s) => Math.abs(zz - s.z) < 11)) continue;
        K.box('soil', 1.5, 0.04, 1.5, x, Y + 0.005, zz);
        for (const [bw, bd, bx2, bz] of [[1.8, 0.14, 0, 0.82], [1.8, 0.14, 0, -0.82], [0.14, 1.5, 0.82, 0], [0.14, 1.5, -0.82, 0]])
          K.box('granite', bw, 0.1, bd, x + bx2, Y + 0.05, zz + bz);
        if (plant(treeKit(x, zz), x, Y, zz, 6 + R() * 3, Math.round(R() * 9999))) solids.circle(x, zz, 0.2);
      }
    K.done(root);
  }
  /* park centre-west + home/helipad grounds: mown lawn PBR, stone path, sparse trees.
     (Play kit/jogging ring live in js/citylife.js on the same park rect.) */
  { const LM = Object.assign({}, M, { lawn: lawnMat(env), tuft: tuftMat(env), edging: new THREE.MeshStandardMaterial({ color: 0x3b3229, roughness: 1, metalness: 0, envMapIntensity: 0.3 }) });
    const K = kit(LM), R = rnd(909), lowTier = env.q && env.q.tier === 0;
    const lawnBox = (KK, w, h, d, x, yc, z, far) => { const e = 0.11; KK.box('edging', w, Math.max(0.012, h - 0.024), d, x, yc - 0.012, z); KK.box('lawn', w - 2 * e, h, d - 2 * e, x, yc, z);
      if (!(far && lowTier)) KK.add('tuft', tufts(x, yc + h / 2, z, w - 2 * e, d - 2 * e, Math.round(x * 37 + z), far ? 0.8 : 0.45)); };
    const P = PLAN.park, pw = P.x1 - P.x0, pd = P.z1 - P.z0;
    K.box('granite', pw + 0.4, 0.11, pd + 0.4, P.x, Y + 0.055, P.z);
    lawnBox(K, pw, 0.14, pd, P.x, Y + 0.07, P.z);
    /* v225 park paths/pond/playground drawn by citylife + nature */
    for (let i = 0; i < (lowTier ? 8 : 16); i++) {
      const tx = P.x0 + 6 + R() * (pw - 12), tz = P.z0 + 6 + R() * (pd - 12);
      if (Math.hypot((tx + 152) / 21, (tz + 20) / 15) < 1) continue;   /* pond */
      if (Math.hypot((tx + 126) / 23, (tz - 14) / 15) < 1) continue;   /* track/playground */
      if (Math.abs(tz - 2) < 3) continue;                              /* main path */
      if (plant(treeKit(tx, tz), tx, Y + 0.14, tz, 7 + R() * 4, Math.round(R() * 9999), lowTier ? 1 : 0)) solids.circle(tx, tz, 0.22);
    }
    /* rear lawn behind each landmark plot (local frame of its forecourt group) */
    for (const s of S.STOPS) { if (!s.fore) continue; const K2 = kit(LM), w = s.w, d = s.d;
      lawnBox(K2, w + 9, 0.05, 10, 0, 0.025, -d / 2 - 5.8);
      const n = lowTier ? 2 : 4;
      for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n, z = -d / 2 - 5.8;
        const wx = s.lm.x + Math.cos(s.lm.rot) * x + Math.sin(s.lm.rot) * z, wz = s.lm.z - Math.sin(s.lm.rot) * x + Math.cos(s.lm.rot) * z;
        if (planRoadSD(wx, wz) < 2 || nearPad(wx, wz)) continue;
        if (plant(K2, x, 0.04, z, 6.5 + R() * 4, Math.round(R() * 9999), 1, wx, wz)) solids.circle(wx, wz, 0.22); }
      K2.done(s.fore); }
    K.done(root); for (const t2 of TK.values()) t2.done(root);
  }
  root.userData.treeSpots = treeSpots; root.userData.removedTrees = removedTrees;
  return root;
}

/* grass: a scan of real turf (Poly Haven "Leafy Grass", its fallen leaves recoloured to thatch), 2.2 m to a tile, with the
   slow light and dark patches every scanned surface gets, so a lawn is not one even carpet. Fetched after the start. */
/* the fringe of a lawn: upright cards of long grass blades, cut out, set along its four edges and leaning outward */
let _tuft = null;
function tuftMat(env) { if (_tuft) return _tuft;
  const W = 256, H = 64, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = rnd(41);
  for (let i = 0; i < 170; i++) { const x = R() * W, h = H * (0.3 + R() * R() * 0.68), lean = (R() - 0.5) * 16, w = 2.2 + R() * 2.6; g.fillStyle = 'hsl(' + (76 + R() * 22) + ',' + (34 + R() * 14) + '%,' + (17 + R() * 12) + '%)' /* v206 tufts deepen with the lawn */;
    for (const dx of [0, W, -W]) { g.beginPath(); g.moveTo(x + dx - w / 2, H); g.quadraticCurveTo(x + dx - w * 0.2 + lean * 0.35, H - h * 0.6, x + dx + lean, H - h); g.quadraticCurveTo(x + dx + w * 0.3 + lean * 0.35, H - h * 0.6, x + dx + w / 2, H); g.fill(); } }
  const im = g.getImageData(0, 0, W, H), px = im.data; for (let i = 0; i < px.length; i += 4) if (px[i + 3] < 10) { px[i] = 74; px[i + 1] = 98; px[i + 2] = 44; }
  const t = new THREE.DataTexture(new Uint8Array(px.buffer), W, H, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = env.aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  _tuft = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 1, metalness: 0, envMapIntensity: 0.3 });
  /* lit like the turf it stands in (its normals point up) on both faces */
  _tuft.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n\tnormal *= faceDirection;\n#endif'); };
  return _tuft; }
function tufts(cx, y, cz, w, d, seed, gap) {
  const R = rnd(seed), pos = [], nor = [], uv = [];
  for (const [ox, oz, dx, dz, len] of [[-w / 2, -d / 2, 1, 0, w], [w / 2, -d / 2, 0, 1, d], [w / 2, d / 2, -1, 0, w], [-w / 2, d / 2, 0, -1, d]]) {
    const nx = dz, nz = -dx;   /* outward */
    for (let t = R() * gap; t < len; t += gap * (0.6 + R() * 0.8)) { const cw = 0.26 + R() * 0.3, h = 0.07 + R() * 0.1, inn = -0.01 - R() * 0.05, out = 0.02 + R() * 0.07, yaw = (R() - 0.5) * 0.7, u0 = R(), u1 = u0 + cw / 0.9;
      const ax = dx * Math.cos(yaw) + nx * Math.sin(yaw), az = dz * Math.cos(yaw) + nz * Math.sin(yaw), bx = cx + ox + dx * t + nx * inn, bz = cz + oz + dz * t + nz * inn;
      const P = [[bx - ax * cw / 2, y - 0.01, bz - az * cw / 2, u0, 1], [bx + ax * cw / 2, y - 0.01, bz + az * cw / 2, u1, 1], [bx + ax * cw / 2 + nx * out, y + h, bz + az * cw / 2 + nz * out, u1, 0], [bx - ax * cw / 2 + nx * out, y + h, bz - az * cw / 2 + nz * out, u0, 0]];
      for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(P[i][0], P[i][1], P[i][2]); nor.push(0, 1, 0); uv.push(P[i][3], P[i][4]); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; }
let _lawn = null;
function lawnMat(env) { if (_lawn) return _lawn;
  _lawn = env.weather(new THREE.MeshStandardMaterial({ map: env.tex('leafy_grass_diff.jpg', true, 2.2), normalMap: env.tex('leafy_grass_nor.jpg', false, 2.2), normalScale: new THREE.Vector2(1.5, 1.5), color: 0x7f9c58 /* v206 deeper, less mint */, roughness: 0.95, metalness: 0, envMapIntensity: 0.3 }));
  /* a lawn is never one green: lusher and drier patches metres across, finer mottling within them, and the faint bands a mower leaves */
  { const base = _lawn.onBeforeCompile; _lawn.onBeforeCompile = (sh, r) => { base(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n\t{ float lp = mcwV( vMcwW.xz * 0.9 + 11.0 ), lq = mcwV( vMcwW.xz * 0.075 + 4.0 ), band = smoothstep( 0.46, 0.54, abs( fract( vMcwW.x / 2.6 ) - 0.5 ) * 2.0 );\n\tdiffuseColor.rgb *= mix( vec3( 1.02, 0.98, 0.72 ), vec3( 0.72, 0.92, 0.78 ), smoothstep( 0.25, 0.75, lq ) ) * ( 0.9 + 0.2 * lp ) * ( 0.965 + 0.07 * band ); }'); }; _lawn.customProgramCacheKey = () => 'mcw-lawn'; }
  return _lawn; }
