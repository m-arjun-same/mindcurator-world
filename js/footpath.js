/* v210 footpaths to Jai's reference photo: granite slabs (kit pavers), continuous ribbed
   tactile strip, hedge rows both sides, trees in square hedge pits with tripod stakes,
   blue direction signs. Instanced hedges/pits/stakes, merged tactile quads. */
import * as THREE from 'three';
import { FOOTPATH, footpathSegments } from './footpath-logic.js?v=210foot1';
import { solids } from './solids.js?v=210foot1';
import { inNatureZone } from './nature-logic.js?v=210foot1';
import { nearPad } from './shell-logic.js?v=210foot1';

const ARMS = [['S', (a, c) => [-c, a]], ['E', (a, c) => [a, c]], ['W', (a, c) => [-a, -c]]];
const Y = 0.15;

function leafHedgeTex(env) {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'); let s = 210; const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  g.fillStyle = '#1d3313'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 2600; i++) { /* alpha-cut leaf clusters over a dark heart */
    const x = R() * N, y = R() * N, l = 4 + R() * 7, a = R() * 6.283;
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = 'hsl(' + (88 + R() * 26) + ',' + (34 + R() * 22) + '%,' + (16 + R() * 17) + '%)';
    g.beginPath(); g.ellipse(0, 0, l, l * 0.42, 0, 0, 6.283); g.fill(); g.restore();
  }
  const t = env.canvasTex(c, true, 1, 1); return t;
}
function tactileTex(env) {
  const W = 128, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#bdbdb8'; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 32) { /* ribbed bars across the strip, one tile joint per metre */
    g.fillStyle = '#a9a9a4'; g.fillRect(6, y + 4, W - 12, 15);
    g.fillStyle = '#d4d4cf'; g.fillRect(6, y + 4, W - 12, 5);
    g.fillStyle = '#8f8f8a'; g.fillRect(0, y, W, 3);
  }
  g.fillStyle = '#8f8f8a'; g.fillRect(0, 0, 3, H); g.fillRect(W - 3, 0, 3, H);
  return env.canvasTex(c, true, 1, 1);
}
function blueSignTex(env, arm) {
  const W = 512, H = 170, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#1450a0'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(5, 5, W - 10, H - 10);
  g.fillStyle = '#fff'; g.font = '700 52px Arial, sans-serif'; g.textBaseline = 'middle';
  const dest = { S: 'Studio  ↑', E: 'Lake · Beach  →', W: '←  Roundabout' }[arm];
  g.fillText(dest, 28, H / 2 - 34);
  g.font = '400 40px Arial, sans-serif'; g.fillText('Mind Curator City', 28, H / 2 + 38);
  const t = env.canvasTex(c, true, 1, 1); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

export function buildFootpath(env, streetRoot) {
  const F = FOOTPATH, low = env.q && env.q.tier === 0, g = new THREE.Group(); env.scene.add(g);
  const hedgeMat = new THREE.MeshStandardMaterial({ map: leafHedgeTex(env), alphaTest: 0.32, alphaToCoverage: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.35 });
  const hedges = [], tact = { pos: [], uv: [] };
  const quad = (p, u) => { for (const i of [0, 1, 2, 0, 2, 3]) { tact.pos.push(p[i][0], Y + 0.012, p[i][1]); tact.uv.push(u[i][0], u[i][1]); } };

  for (const [arm, f] of ARMS) for (const sd of [-1, 1]) {
    for (const [a0, a1] of footpathSegments(arm, sd, low)) {
      const am = (a0 + a1) / 2, len = a1 - a0;
      for (const H of [F.kerbHedge, F.tallHedge]) {
        const p = f(am, sd * H.across);
        if (nearPad(p[0], p[1]) || inNatureZone(p[0], p[1], 2)) continue;
        hedges.push({ x: p[0], z: p[1], len, w: H.w, h: H.h, arm });
        if (arm === 'S') solids.box(p[0], p[1], H.w / 2, len / 2); else solids.box(p[0], p[1], len / 2, H.w / 2);
      }
      const c0 = sd * (F.tactile.across - F.tactile.w / 2), c1 = sd * (F.tactile.across + F.tactile.w / 2);
      const pm = f(am, sd * F.tactile.across);
      if (!nearPad(pm[0], pm[1]) && !inNatureZone(pm[0], pm[1], 2))
        quad([f(a0, c0), f(a1, c0), f(a1, c1), f(a0, c1)], [[0, a0], [0, a1], [1, a1], [1, a0]]);
    }
  }
  /* hedges: one InstancedMesh of leaf-textured boxes, slight per-instance tone shift */
  { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), hedgeMat, hedges.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
    hedges.forEach((h, i) => {
      const sx = h.arm === 'S' ? h.w : h.len, sz = h.arm === 'S' ? h.len : h.w;
      m4.compose(new THREE.Vector3(h.x, Y + h.h / 2, h.z), q, new THREE.Vector3(sx, h.h, sz));
      im.setMatrixAt(i, m4); im.setColorAt(i, col.setHSL(0.26, 0.25, 0.42 + ((i * 37) % 10) / 90));
    });
    im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.needsUpdate = true; g.add(im); }
  /* tactile strip: merged ribbed quads, breaks already cut by the segment gaps */
  { const n = tact.pos.length / 3, nor = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) nor[i * 3 + 1] = 1;
    for (let i = 0; i < n; i += 3) { const p = tact.pos, ax = p[i * 3 + 3] - p[i * 3], az = p[i * 3 + 5] - p[i * 3 + 2], bx = p[i * 3 + 6] - p[i * 3], bz = p[i * 3 + 8] - p[i * 3 + 2];
      if (az * bx - ax * bz < 0) for (const [arr, k] of [[tact.pos, 3], [tact.uv, 2]]) for (let j = 0; j < k; j++) { const t = arr[(i + 1) * k + j]; arr[(i + 1) * k + j] = arr[(i + 2) * k + j]; arr[(i + 2) * k + j] = t; } }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(tact.pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(tact.uv, 2));
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tactileTex(env), roughness: 0.85, metalness: 0, envMapIntensity: 0.45, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    m.receiveShadow = true; g.add(m); }

  /* footpath trees: square hedge pit + wooden tripod stakes, from street.js tree spots */
  const spots = (streetRoot && streetRoot.userData.treeSpots || []).filter(([x, z]) => {
    const ax = Math.abs(x), az = Math.abs(z);
    return (Math.abs(ax - F.treeAcross) < 0.7 && az > 26) || (Math.abs(az - F.treeAcross) < 0.7 && ax > 26);
  });
  if (spots.length) {
    const pit = new THREE.InstancedMesh(new THREE.BoxGeometry(F.pit, F.pitH, F.pit), hedgeMat, spots.length);
    const stake = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.045, 1.9, 6),
      new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.9, metalness: 0 }), spots.length * F.stakesPerTree);
    const m4 = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
    spots.forEach(([x, z], i) => {
      m4.makeTranslation(x, Y + F.pitH / 2, z); pit.setMatrixAt(i, m4);
      for (let k = 0; k < F.stakesPerTree; k++) {
        const a = k / F.stakesPerTree * Math.PI * 2 + 0.5;
        const foot = new THREE.Vector3(x + Math.cos(a) * 0.85, Y, z + Math.sin(a) * 0.85);
        const top = new THREE.Vector3(x, Y + 1.55, z), mid = foot.clone().add(top).multiplyScalar(0.5);
        const dir = top.clone().sub(foot).normalize();
        m4.compose(mid, new THREE.Quaternion().setFromUnitVectors(up, dir), new THREE.Vector3(1, 1, 1));
        stake.setMatrixAt(i * F.stakesPerTree + k, m4);
      }
    });
    pit.castShadow = pit.receiveShadow = true; stake.castShadow = true;
    pit.instanceMatrix.needsUpdate = stake.instanceMatrix.needsUpdate = true; g.add(pit, stake);
  }

  /* blue direction signs at junctions, kerb side, facing the road */
  const postMat = new THREE.MeshStandardMaterial({ color: 0x6a6e73, roughness: 0.45, metalness: 0.8 });
  for (const [arm, f] of ARMS) {
    const mat = new THREE.MeshStandardMaterial({ map: blueSignTex(env, arm), roughness: 0.5, metalness: 0.1, envMapIntensity: 0.5 });
    for (const a of F.signsAlong) {
      const p = f(a, F.kerbHedge.across + 0.55);
      if (nearPad(p[0], p[1]) || inNatureZone(p[0], p[1], 2)) continue;
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.86, 0.06), mat);
      board.position.set(p[0], Y + 2.9, p[1]);
      board.rotation.y = arm === 'S' ? Math.PI / 2 : 0;
      board.castShadow = true; g.add(board);
      for (const o of [-0.9, 0.9]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.9, 8), postMat);
        const pp = arm === 'S' ? [p[0], p[1] + o] : [p[0] + o, p[1]];
        post.position.set(pp[0], Y + 1.45, pp[1]); post.castShadow = true; g.add(post);
      }
      solids.circle(p[0], p[1], 0.18);
    }
  }
  g.userData.footpath = { hedges: hedges.length, treePits: spots.length, signs: F.signsAlong.length * 3 };
  return g;
}
