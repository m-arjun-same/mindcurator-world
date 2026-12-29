/* v210/v211 footpaths — a DIFFERENT design per location (Jai correction, references are
   per-location, not combined everywhere):
   Studio Avenue = ref1 granite + tactile + hedges + staked trees;
   Build/cafe/park streets (E arm) = ref2 brick band + groundcover pits + benches;
   junctions = ref3 brick corner plazas; lake boardwalk + beach promenade in nature.js;
   residential W/S arms = plain concrete slabs (existing pavers, nothing added). */
import * as THREE from 'three';
import { FOOTPATH, FOOTPATH_BAND, FOOTPATH_DESIGNS, FOOTPATH_TOP, FOOTPATH_ZONES } from './footpath-logic.js?v=220perf1';
import { solids } from './solids.js?v=220perf1';
import { places } from './places.js?v=220perf1';
import { kit, tree } from './kit.js?v=220perf1';
import { inNatureZone } from './nature-logic.js?v=220perf1';
import { nearPad } from './shell-logic.js?v=220perf1';

const Y = 0.15;
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
let _s = 210; const R = () => { _s = (_s * 1664525 + 1013904223) >>> 0; return _s / 4294967296; };

function leafHedgeTex(env) {
  return env.canvasTex(canvas(256, 256, (g, N) => {
    g.fillStyle = '#1d3313'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 2600; i++) { const x = R() * N, y = R() * N, l = 4 + R() * 7;
      g.save(); g.translate(x, y); g.rotate(R() * 6.283);
      g.fillStyle = 'hsl(' + (88 + R() * 26) + ',' + (34 + R() * 22) + '%,' + (16 + R() * 17) + '%)';
      g.beginPath(); g.ellipse(0, 0, l, l * 0.42, 0, 0, 6.283); g.fill(); g.restore(); }
  }), true, 1, 1);
}
function brickTex(env, dark) {
  return env.canvasTex(canvas(256, 256, (g, W, H) => {
    g.fillStyle = dark ? '#5a3a30' : '#8a5a44'; g.fillRect(0, 0, W, H);
    const bw = 62, bh = 30;
    for (let r = 0; r < H / bh; r++) for (let q = -1; q < W / bw + 1; q++) {
      const x = q * bw + (r % 2) * bw / 2, y = r * bh, k = 0.88 + R() * 0.24;
      g.fillStyle = 'rgb(' + Math.round((dark ? 122 : 156) * k) + ',' + Math.round((dark ? 74 : 96) * k) + ',' + Math.round((dark ? 58 : 70) * k) + ')';
      g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      for (let i = 0; i < 26; i++) { g.fillStyle = R() < 0.5 ? 'rgba(60,32,24,0.18)' : 'rgba(230,190,160,0.14)'; g.fillRect(x + R() * bw, y + R() * bh, 1.6, 1.6); }
    }
  }), true, 1, 1);
}
function tactileTex(env) {
  return env.canvasTex(canvas(128, 256, (g, W, H) => {
    g.fillStyle = '#d9ae1e'; g.fillRect(0, 0, W, H);   /* v215 yellow-grey tactile, clearly visible on granite */
    for (let y = 0; y < H; y += 32) {
      g.fillStyle = '#8a6d14'; g.fillRect(6, y + 6, W - 12, 16);
      g.fillStyle = '#e8c84a'; g.fillRect(6, y + 6, W - 12, 6);
      g.fillStyle = '#6e5a20'; g.fillRect(0, y, W, 3);
    }
    g.fillStyle = '#6e5a20'; g.fillRect(0, 0, 4, H); g.fillRect(W - 4, 0, 4, H);
  }), true, 1, 1);
}
function blueSignTex(env, arm) {
  const t = env.canvasTex(canvas(512, 170, (g, W, H) => {
    g.fillStyle = '#1450a0'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(5, 5, W - 10, H - 10);
    g.fillStyle = '#fff'; g.font = '700 52px Arial, sans-serif'; g.textBaseline = 'middle';
    g.fillText({ S: 'Studio  ↑', E: 'Lake · Beach  →', W: '←  Roundabout' }[arm], 28, H / 2 - 34);
    g.font = '400 40px Arial, sans-serif'; g.fillText('Mind Curator City', 28, H / 2 + 38);
  }), true, 1, 1); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function stopTex(env) {
  const t = env.canvasTex(canvas(256, 256, (g, W, H) => {
    g.clearRect(0, 0, W, H); g.fillStyle = '#c0271d';
    g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8;
      const x = W / 2 + Math.cos(a) * 118, y = H / 2 + Math.sin(a) * 118; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath(); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 7; g.stroke();
    g.fillStyle = '#fff'; g.font = '700 74px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('STOP', W / 2, H / 2 + 4);
  }), true, 1, 1); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}


/* v214 proper PBR set per zone: procedural colour + normal (from height) + roughness,
   drawn at real scale (tileM metres per tile), anisotropy = tier max via env.canvasTex.
   Noise is clear grain/joints, subtle — not TV static. */
function pbrMat(env, tileM, draw, rough = 0.92) {
  const N = 512, col = canvas(N, N, () => {}), hgt = canvas(N, N, () => {});
  draw(col.getContext('2d'), hgt.getContext('2d'), N);
  const hd = hgt.getContext('2d').getImageData(0, 0, N, N).data;
  const nrm = canvas(N, N, () => {}), rgh = canvas(N, N, () => {});
  const ng = nrm.getContext('2d'), rg = rgh.getContext('2d');
  const ni = ng.createImageData(N, N), ri = rg.createImageData(N, N), H = (x, y) => hd[(((y + N) % N) * N + ((x + N) % N)) * 4] / 255;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (H(x - 1, y) - H(x + 1, y)) * 2.2, dy = (H(x, y - 1) - H(x, y + 1)) * 2.2, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
    ni.data[i] = (dx / l * 0.5 + 0.5) * 255; ni.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; ni.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; ni.data[i + 3] = 255;
    const r = 245 - H(x, y) * 38; ri.data[i] = ri.data[i + 1] = ri.data[i + 2] = r; ri.data[i + 3] = 255;
  }
  ng.putImageData(ni, 0, 0); rg.putImageData(ri, 0, 0);
  const rep = 1 / tileM;
  return new THREE.MeshStandardMaterial({ map: env.canvasTex(col, true, rep, rep),
    normalMap: env.canvasTex(nrm, false, rep, rep), normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: env.canvasTex(rgh, false, rep, rep), roughness: rough, metalness: 0,
    envMapIntensity: 0.2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
}
const slabDraw = (base, joint, speckDark, speckLight, cols, rows) => (g, h, N) => {
  g.fillStyle = joint; g.fillRect(0, 0, N, N); h.fillStyle = '#3a3a3a'; h.fillRect(0, 0, N, N);
  const sw = N / cols, sh = N / rows, rgb = [1, 3, 5].map((i) => parseInt(base.slice(i, i + 2), 16));
  for (let r = 0; r < rows; r++) for (let q = -1; q <= cols; q++) {
    const x = q * sw + (r % 2) * sw / 2, y = r * sh, k = 0.94 + R() * 0.12;
    g.fillStyle = 'rgb(' + rgb.map((v) => Math.round(v * k)).join(',') + ')'; g.fillRect(x + 5, y + 5, sw - 10, sh - 10); /* v219 clear joints */
    h.fillStyle = '#c8c8c8'; h.fillRect(x + 5, y + 5, sw - 10, sh - 10);
  }
  for (let i = 0; i < 9000; i++) { const x = R() * N, y = R() * N;
    g.fillStyle = R() < 0.55 ? speckDark : speckLight; g.fillRect(x, y, 1.7, 1.7);
    h.fillStyle = R() < 0.5 ? 'rgba(90,90,90,0.5)' : 'rgba(230,230,230,0.5)'; h.fillRect(x, y, 1.7, 1.7); }
};
const brickDraw = (dark) => (g, h, N) => {
  g.fillStyle = dark ? '#4c382e' : '#5d4636'; g.fillRect(0, 0, N, N);
  h.fillStyle = '#2e2e2e'; h.fillRect(0, 0, N, N);
  const bw = 128, bh = 42;   /* 0.6 x 0.2 m pavers on a 2.4 m tile */
  for (let r = 0; r < N / bh; r++) for (let q = -1; q < N / bw + 1; q++) {
    const x = q * bw + (r % 2) * bw / 2, y = r * bh, k = 0.86 + R() * 0.28;
    const base = dark ? [95, 58, 46] : [126, 63, 42]; /* #7e3f2a red-brown courses */
    g.fillStyle = 'rgb(' + base.map((v) => Math.round(v * k)).join(',') + ')'; g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
    h.fillStyle = '#d2d2d2'; h.fillRect(x + 3, y + 3, bw - 6, bh - 6);
    for (let i = 0; i < 90; i++) { g.fillStyle = R() < 0.5 ? 'rgba(46,24,16,0.20)' : 'rgba(238,196,160,0.15)';
      g.fillRect(x + R() * bw, y + R() * bh, 1.8, 1.8); }
  }
};

export function buildFootpath(env, streetRoot, M) {
  const F = FOOTPATH, low = env.q && env.q.tier === 0, g = new THREE.Group(); env.scene.add(g);
  const hedgeMat = new THREE.MeshStandardMaterial({ map: leafHedgeTex(env), alphaTest: 0.32, alphaToCoverage: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.35 });
  const brickMat = pbrMat(env, 2.4, brickDraw(false));                 /* E arm red-brown brick */
  const darkBrickMat = pbrMat(env, 2.4, brickDraw(true));              /* junction dark brick */
  const graniteMat = pbrMat(env, 3.6, slabDraw('#6f7270', '#43464a', 'rgba(28,30,30,0.45)', 'rgba(205,208,200,0.34)', 2, 4), 0.9); /* v219 mid-grey granite, clear speckle/joints */
  const beigeMat = pbrMat(env, 3.6, slabDraw('#86704f', '#554636', 'rgba(52,42,30,0.32)', 'rgba(222,206,178,0.24)', 2, 4));
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x77685a, roughness: 0.85, metalness: 0, envMapIntensity: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x9a7a56, roughness: 0.85, metalness: 0 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x6a6e73, roughness: 0.45, metalness: 0.8 });
  const hedgeBoxes = [], stakeAt = [];
  const hedge = (x, z, sx, sz, h) => { hedgeBoxes.push([x, z, sx, sz, h]); solids.box(x, z, sx / 2, sz / 2); };
  const flatQuad = (mat, pts, uvs, y) => {
    const pos = [], uv = [], nor = [];
    for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(pts[i][0], y, pts[i][1]); uv.push(uvs[i][0], uvs[i][1]); nor.push(0, 1, 0); }
    for (let i = 0; i < 6; i += 3) { const ax = pos[i * 3 + 3] - pos[i * 3], az = pos[i * 3 + 5] - pos[i * 3 + 2], bx = pos[i * 3 + 6] - pos[i * 3], bz = pos[i * 3 + 8] - pos[i * 3 + 2];
      if (az * bx - ax * bz < 0) for (const [arr, k] of [[pos, 3], [uv, 2]]) for (let j = 0; j < k; j++) { const t = arr[(i + 1) * k + j]; arr[(i + 1) * k + j] = arr[(i + 2) * k + j]; arr[(i + 2) * k + j] = t; } }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; g.add(m); return m;
  };
  /* slatted bench, sit-able: seats registered in places.extra, facing given by th */
  const benchSeats = [];
  const bench = (x, z, th, len = 2.1) => {
    const grp = new THREE.Group(); grp.position.set(x, Y, z); grp.rotation.y = th; g.add(grp);
    for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(len, 0.045, 0.09), woodMat);
      s.position.set(0, 0.45, -0.2 + i * 0.105); s.castShadow = s.receiveShadow = true; grp.add(s); }
    for (const o of [-len / 2 + 0.25, len / 2 - 0.25]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.45, 0.46), steelMat);
      leg.position.set(o, 0.225, 0); leg.castShadow = true; grp.add(leg); }
    solids.box(x, z, Math.abs(Math.cos(th)) * len / 2 + 0.25, Math.abs(Math.sin(th)) * len / 2 + 0.25);
    for (const o of [-0.5, 0.5]) benchSeats.push({ x: x + Math.cos(th) * o + Math.sin(th) * 0.55, y: Y, z: z - Math.sin(th) * o + Math.cos(th) * 0.55, th, k: 'bench' });
  };

  /* ===== Ref1: Studio Avenue (both sides of the forecourt approach) ===== */
  { const K = M ? kit(M) : null;
    for (const sx of [-1, 1]) {
      const cx = sx * 8.3;
      flatQuad(graniteMat, [[sx * 4.7, -57.5], [sx * 11.5, -57.5], [sx * 11.5, -16], [sx * 4.7, -16]],
        [[0, 0], [6.8 / 3.6, 0], [6.8 / 3.6, 41.5 / 3.6], [0, 41.5 / 3.6]], FOOTPATH_TOP.quadY); /* v219 granite plaza+footpath, top surface above forecourt slabs */
      flatQuad(new THREE.MeshStandardMaterial({ map: tactileTex(env), roughness: 0.85, envMapIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
        [[sx * FOOTPATH_TOP.tactileRoadEdge[0], -56], [sx * FOOTPATH_TOP.tactileRoadEdge[1], -56], [sx * FOOTPATH_TOP.tactileRoadEdge[1], -17], [sx * FOOTPATH_TOP.tactileRoadEdge[0], -17]],
        [[0, 0], [1, 0], [1, 39], [0, 39]], FOOTPATH_TOP.quadY + 0.01);              /* v219 yellow tactile along road edge, visible */
      for (let z = -54; z < -28; z += 4) {
        hedge(cx - sx * 1.65, z + 2, 0.6, 3.9, 0.55);                              /* low hedge, road side */
        hedge(cx + sx * 1.7, z + 2, 0.7, 3.9, 1.15);                               /* tall hedge, lawn side */
      }
      for (let i = 0; i < 4; i++) { const z = -50 + i * 7.5, x = cx + sx * 1.7;
        if (K) tree(K, x, Y, z, 6.5, 2100 + i * 7 + (sx > 0 ? 3 : 0));
        hedgeBoxes.push([x, z, F.pit, F.pit, F.pitH]); stakeAt.push([x, z]); solids.circle(x, z, 0.22); }
    }
    if (K) K.done(g);
  }

  /* ===== Ref2: Build/cafe/park street (E arm): brick band + pits + benches ===== */
  { /* v214 FULL footpath surface per arm (kerb to plot edge), not a band on white base:
       E = red-brown brick, W/S = warm beige concrete. Split meshes by arm/zone. */
    const ARMF = { E: (a, c) => [a, c], W: (a, c) => [-a, -c], S: (a, c) => [-c, a] };
    const [c0, c1] = FOOTPATH_BAND;
    for (const [arm, f] of Object.entries(ARMF)) {
      const mat = arm === 'E' ? brickMat : beigeMat, tile = arm === 'E' ? 2.4 : 3.6;
      for (const sd of [-1, 1]) for (let a0 = 23; a0 < 342; a0 += 16) {
        const a1 = Math.min(342, a0 + 16), mid = f(a0 + 8, sd * (c0 + c1) / 2);
        if (inNatureZone(mid[0], mid[1], 3) || nearPad(mid[0], mid[1])) continue;
        flatQuad(mat, [f(a0, sd * c0), f(a1, sd * c0), f(a1, sd * c1), f(a0, sd * c1)],
          [[a0 / tile, sd * c0 / tile], [a1 / tile, sd * c0 / tile], [a1 / tile, sd * c1 / tile], [a0 / tile, sd * c1 / tile]], FOOTPATH_TOP.quadY); /* v219 above forecourt box top 0.18: zone colour is the top surface */
      }
    }
    const spots = (streetRoot && streetRoot.userData.treeSpots || []).filter(([x, z]) => Math.abs(Math.abs(z) - F.treeAcross) < 0.7 && x > 26);
    spots.forEach(([x, z], i) => {
      hedgeBoxes.push([x, z, F.pit, F.pit, F.pitH]);                               /* square groundcover pit */
      if (i % 2 === 0 && !nearPad(x + 3.6, z)) bench(x + 3.6, Math.sign(z) * F.benchAcross, z > 0 ? Math.PI : 0);
    });
  }

  /* ===== Ref3: junction corner plazas (4 ring corners) ===== */
  for (const [cx, cz] of F.corners) {
    const sx = Math.sign(cx), sz = Math.sign(cz);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(F.cornerR, 40, 0, Math.PI), darkBrickMat);
    disc.rotation.x = -Math.PI / 2; disc.rotation.z = Math.atan2(sz, sx) - Math.PI / 2;
    disc.position.set(cx, FOOTPATH_TOP.quadY, cz); disc.receiveShadow = true; g.add(disc);
    const border = new THREE.Mesh(new THREE.RingGeometry(F.cornerR, F.cornerR + 0.55, 40, 1, 0, Math.PI), stoneMat);
    border.rotation.x = -Math.PI / 2; border.rotation.z = disc.rotation.z;
    border.position.set(cx, FOOTPATH_TOP.quadY - 0.002, cz); border.receiveShadow = true; g.add(border);
    /* curved slatted bench following the plaza arc */
    for (let i = 0; i < 7; i++) { const a = Math.atan2(sz, sx) + (i - 3) * 0.17;
      const x = cx + Math.cos(a) * (F.cornerR - 1.1), z = cz + Math.sin(a) * (F.cornerR - 1.1);
      bench(x, z, Math.atan2(-Math.cos(a), -Math.sin(a)), 1.05); }
    /* raised planter with shrubs */
    const px = cx + sx * 3.4, pz = cz + sz * 3.4;
    const planter = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.62, 2.2), stoneMat);
    planter.position.set(px, Y + 0.31, pz); planter.rotation.y = sx * sz > 0 ? Math.PI / 4 : -Math.PI / 4;
    planter.castShadow = planter.receiveShadow = true; g.add(planter);
    hedgeBoxes.push([px, pz, 4.3, 1.9, 0.95]); solids.box(px, pz, 2.3, 1.1, planter.rotation.y);
    /* stop sign at the road edge */
    const stopX = sx * 8.1, stopZ = cz;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.7, 8), steelMat);
    pole.position.set(stopX, Y + 1.35, stopZ); pole.castShadow = true; g.add(pole);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.78),
      new THREE.MeshStandardMaterial({ map: stopTex(env), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5 }));
    sign.position.set(stopX, Y + 2.55, stopZ); sign.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(sign);
    solids.circle(stopX, stopZ, 0.14);
    /* warm street lamp */
    const lampX = cx - sx * 1.5, lampZ = cz + sz * 4.6;
    const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 4.8, 10), steelMat);
    lp.position.set(lampX, Y + 2.4, lampZ); lp.castShadow = true; g.add(lp);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.25, 0.75) }));
    head.position.set(lampX, Y + 4.85, lampZ); g.add(head); solids.circle(lampX, lampZ, 0.14);
    /* green cafe umbrellas along the footpath edge */
    for (let i = 0; i < 2; i++) {
      const ux = cx + sx * (5.6 + i * 3.4), uz = cz - sz * 1.2;
      const up = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.5, 8), steelMat);
      up.position.set(ux, Y + 1.25, uz); up.castShadow = true; g.add(up);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.55, 10),
        new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.85, side: THREE.DoubleSide }));
      canopy.position.set(ux, Y + 2.55, uz); canopy.castShadow = true; g.add(canopy);
      const table = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 18), stoneMat);
      table.position.set(ux, Y + 0.74, uz); table.castShadow = true; g.add(table);
      solids.circle(ux, uz, 0.16);
    }
  }

  /* hedges + pits: one InstancedMesh; stakes instanced tripods */
  { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), hedgeMat, hedgeBoxes.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
    hedgeBoxes.forEach(([x, z, sx, sz, h], i) => {
      m4.compose(new THREE.Vector3(x, Y + h / 2, z), q, new THREE.Vector3(sx, h, sz));
      im.setMatrixAt(i, m4); im.setColorAt(i, col.setHSL(0.26, 0.25, 0.42 + ((i * 37) % 10) / 90));
    });
    im.castShadow = im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; g.add(im); }
  if (stakeAt.length) {
    const stake = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.045, 1.9, 6),
      new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.9 }), stakeAt.length * F.stakesPerTree);
    const m4 = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
    stakeAt.forEach(([x, z], i) => { for (let k = 0; k < F.stakesPerTree; k++) {
      const a = k / F.stakesPerTree * Math.PI * 2 + 0.5;
      const foot = new THREE.Vector3(x + Math.cos(a) * 0.85, Y, z + Math.sin(a) * 0.85);
      const top = new THREE.Vector3(x, Y + 1.55, z), mid = foot.clone().add(top).multiplyScalar(0.5);
      m4.compose(mid, new THREE.Quaternion().setFromUnitVectors(up, top.sub(foot).normalize()), new THREE.Vector3(1, 1, 1));
      stake.setMatrixAt(i * F.stakesPerTree + k, m4); } });
    stake.castShadow = true; stake.instanceMatrix.needsUpdate = true; g.add(stake);
  }
  for (const s of benchSeats) places.extra.push(s);

  /* blue direction signs at junctions (all arms) */
  const ARMS = [['S', (a, c) => [-c, a]], ['E', (a, c) => [a, c]], ['W', (a, c) => [-a, -c]]];
  for (const [arm, f] of ARMS) {
    const mat = new THREE.MeshStandardMaterial({ map: blueSignTex(env, arm), roughness: 0.5, metalness: 0.1, envMapIntensity: 0.5 });
    for (const a of F.signsAlong) {
      const p = f(a, F.kerbHedge.across + 0.55);
      if (nearPad(p[0], p[1]) || inNatureZone(p[0], p[1], 2)) continue;
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.86, 0.06), mat);
      board.position.set(p[0], Y + 2.9, p[1]); board.rotation.y = arm === 'S' ? Math.PI / 2 : 0;
      board.castShadow = true; g.add(board);
      for (const o of [-0.9, 0.9]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.9, 8), steelMat);
        const pp = arm === 'S' ? [p[0], p[1] + o] : [p[0] + o, p[1]];
        post.position.set(pp[0], Y + 1.45, pp[1]); post.castShadow = true; g.add(post); }
      solids.circle(p[0], p[1], 0.18);
    }
  }
  g.userData.footpath = { designs: FOOTPATH_DESIGNS, zones: FOOTPATH_ZONES, hedges: hedgeBoxes.length, benches: benchSeats.length / 2, corners: F.corners.length };
  return g;
}
