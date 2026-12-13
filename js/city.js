/* Mind Curator World — the ground the city stands on: asphalt, kerbed paving, the roundabout, road paint,
   street lighting and the surrounding buildings. Flat site, real-world metres, world-space UVs so the
   photo textures keep their true scale everywhere. */
import * as THREE from 'three';
import { merge as mergeGeometries } from './env.js?v=189';
import { buildBlocks } from './blocks.js?v=189';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { boxM, materials } from './kit.js?v=189';
import { solids } from './solids.js?v=189';
export { boxM };

export const SITE = {
  R_IN: 12, R_OUT: 23, A: 6.5, F: 4.6, FAR: 1300, FILLET: 7,
  BAY: { x: 0, z: -52, r: 3.7 }, FORE_END: -57.2,
  STUDIO: { x: 0, z: -98 }, START: { x: -3.25, z: 86, th: Math.PI }
  ,
  /* the stops, in the order of the journey. arm: which street; along: distance from the centre; lat: offset to the left of the outbound lane's kerb side */
  STOPS: []
};
/* the stops, in the order of the journey. Every bay is on the left kerb of the outbound lane and its landmark stands behind that pavement.
   arm: which street; along: distance of the bay from the centre; w, d: the landmark's plot (along the street, away from it); step: index in MC.STEPS, or a named side place */
const ARM = { W: { u: [-1, 0], th: -Math.PI / 2, rot: Math.PI }, E: { u: [1, 0], th: Math.PI / 2, rot: 0 }, S: { u: [0, 1], th: 0, rot: -Math.PI / 2 } };
function stop(id, name, step, arm, along, w, d, o) {
  const A = ARM[arm], u = A.u, l = [u[1], -u[0]], back = SITE.A + 5 + d / 2, s = { id, name, step, arm, along, lat: 4.9, th: A.th, x: u[0] * along + l[0] * 4.9, z: u[1] * along + l[1] * 4.9, w, d,
    lm: { x: u[0] * along + l[0] * back, z: u[1] * along + l[1] * back, rot: A.rot } };
  return Object.assign(s, o || {});
}
SITE.STOPS = [
  { id: 'studio', name: 'Studio', step: -1, x: 0, z: -52, th: Math.PI, arm: 'N', along: 52, lat: 0, turn: true, quiet: true },
  stop('understand', 'Understand', 0, 'W', 80, 34, 26),
  stop('free-sample', 'Free Sample', 1, 'W', 138, 36, 26),
  stop('quote', 'Quote', 2, 'W', 198, 44, 30),
  stop('papers', 'Papers', 'papers', 'W', 254, 32, 20),
  stop('build', 'Build', 3, 'E', 80, 36, 26),
  /* Approval is a gate over the street: you park just short of it and drive on through */
  stop('approval', 'Approval', 4, 'E', 124, 16, 40, { lm: { x: 150, z: 0, rot: -Math.PI / 2 }, gate: true }),
  stop('showroom', 'Showroom', 'showroom', 'E', 206, 48, 22),
  stop('packages', 'Packages', 'packages', 'E', 268, 42, 30),
  stop('go-live', 'Go-Live', 5, 'S', 110, 74, 74),
  stop('handover', 'Handover', 6, 'S', 196, 52, 30),
  stop('after-care', 'After-Care', 7, 'S', 258, 42, 28),
  stop('contact', 'Contact', 'contact', 'S', 310, 26, 20)
];
/* only the places whose building is finished are open; the rest join as they are built */
SITE.OPEN = ['studio', 'understand', 'free-sample', 'quote', 'papers', 'build', 'approval', 'showroom', 'packages', 'go-live', 'handover', 'after-care', 'contact'];
SITE.ALL = SITE.STOPS; SITE.STOPS = SITE.STOPS.filter(s => SITE.OPEN.includes(s.id));
const S = SITE, KERB = 0.15;

/* ---------- where the car may be: signed distance to the edge of the carriageway (negative = on the road) ---------- */
function sdBox(px, pz, cx, cz, hx, hz) { const dx = Math.abs(px - cx) - hx, dz = Math.abs(pz - cz) - hz; return Math.min(Math.max(dx, dz), 0) + Math.hypot(Math.max(dx, 0), Math.max(dz, 0)); }
export function roadSD(x, z) {
  const r = Math.hypot(x, z);
  let d = Math.max(S.R_IN - r, r - S.R_OUT);
  const L = 400, m = S.R_OUT - 3;
  d = Math.min(d, sdBox(x, z, 0, m + L / 2, S.A, L / 2));            // south arm
  d = Math.min(d, sdBox(x, z, m + L / 2, 0, L / 2, S.A));            // east arm
  d = Math.min(d, sdBox(x, z, -m - L / 2, 0, L / 2, S.A));           // west arm
  d = Math.min(d, sdBox(x, z, 0, (-m + S.FORE_END) / 2, S.F, (S.FORE_END + m) / -2)); // forecourt
  return d;
}

/* ---------- outline of one quadrant block, first-quadrant coordinates (u = |x|, w = |z|) ---------- */
function quadPts(av, ah) {
  const R = S.R_OUT, r = S.FILLET, P = [], N = 14;
  const c1 = { u: av + r, w: Math.sqrt((R + r) ** 2 - (av + r) ** 2) }, c2 = { u: Math.sqrt((R + r) ** 2 - (ah + r) ** 2), w: ah + r };
  P.push([av, S.FAR]);
  const t1 = Math.PI + Math.atan2(c1.w, c1.u);
  for (let i = 0; i <= N; i++) { const a = Math.PI + (t1 - Math.PI) * i / N; P.push([c1.u + r * Math.cos(a), c1.w + r * Math.sin(a)]); }
  const a1 = Math.atan2(c1.w, c1.u), a2 = Math.atan2(c2.w, c2.u), M = 40;
  for (let i = 1; i < M; i++) { const a = a1 + (a2 - a1) * i / M; P.push([R * Math.cos(a), R * Math.sin(a)]); }
  const t2 = Math.PI + Math.atan2(c2.w, c2.u);
  for (let i = 0; i <= N; i++) { const a = t2 + (Math.PI * 1.5 - t2) * i / N; P.push([c2.u + r * Math.cos(a), c2.w + r * Math.sin(a)]); }
  P.push([S.FAR, ah]);
  return P;
}
function slab(pts, h, mats) {
  const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(sh, { depth: h - 0.025, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 2, curveSegments: 24 });
  g.rotateX(Math.PI / 2); g.translate(0, h - 0.025, 0);
  const m = new THREE.Mesh(g, mats); m.receiveShadow = true; return m;
}

/* ---------- small geometry helpers ---------- */
function strip(out, x1, z1, x2, z2, w) { /* flat painted quad between two points */
  const dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz), nx = -dz / l * w / 2, nz = dx / l * w / 2;
  out.push(x1 + nx, z1 + nz, x1 - nx, z1 - nz, x2 - nx, z2 - nz, x1 + nx, z1 + nz, x2 - nx, z2 - nz, x2 + nx, z2 + nz);
}
function paintGeo(q, y) {
  const n = q.length / 2, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), nor = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = q[i * 2]; pos[i * 3 + 1] = y; pos[i * 3 + 2] = q[i * 2 + 1]; uv[i * 2] = q[i * 2]; uv[i * 2 + 1] = q[i * 2 + 1]; nor[i * 3 + 1] = 1; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  /* keep the faces pointing up whichever way the strip was drawn */
  for (let i = 0; i < n; i += 3) {
    const ax = pos[i * 3 + 3] - pos[i * 3], az = pos[i * 3 + 5] - pos[i * 3 + 2], bx = pos[i * 3 + 6] - pos[i * 3], bz = pos[i * 3 + 8] - pos[i * 3 + 2];
    if (az * bx - ax * bz < 0) for (const a of [pos, uv]) { const k = a === pos ? 3 : 2; for (let c = 0; c < k; c++) { const t = a[(i + 1) * k + c]; a[(i + 1) * k + c] = a[(i + 2) * k + c]; a[(i + 2) * k + c] = t; } }
  }
  return g;
}
/* ---------- the line where pavement meets road. Along every kerb: a row of kerbstones with their joints on the pavement's edge,
   a concrete channel at the foot of the kerb, and the dirt that gathers beside it, thinning out into the lane. Three thin strips
   that follow the outline of the paving, two draw calls for the whole city. ---------- */
function kerbLine(env, g, outlines) {
  const R = rnd(606), top = { pos: [], uv: [] }, gut = { pos: [], uv: [] };
  const quad = (o, a, b, na, nb, d0, d1, y, u0, u1) => { const P = [[a[0] + na[0] * d0, a[1] + na[1] * d0, u0, 0], [b[0] + nb[0] * d0, b[1] + nb[1] * d0, u1, 0], [b[0] + nb[0] * d1, b[1] + nb[1] * d1, u1, 1], [a[0] + na[0] * d1, a[1] + na[1] * d1, u0, 1]];
    for (const i of [0, 1, 2, 0, 2, 3]) { o.pos.push(P[i][0], y, P[i][1]); o.uv.push(P[i][2], P[i][3]); } };
  for (const O of outlines) {
    /* the outline, cut into steps of 4 m at most, each point with the way out towards the road (none where no road runs beside it) */
    const pts = []; for (let i = 0; i < O.length; i++) { const a = O[i], b = O[(i + 1) % O.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 4)); for (let j = 0; j < n; j++) pts.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); }
    const N = pts.length, nor = pts.map((p, i) => { if (Math.hypot(p[0], p[1]) > 345) return null; const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N]; let nx = -(b[1] - a[1]), nz = b[0] - a[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      if (roadSD(p[0] + nx * 0.7, p[1] + nz * 0.7) < -0.3) return [nx, nz]; if (roadSD(p[0] - nx * 0.7, p[1] - nz * 0.7) < -0.3) return [-nx, -nz]; return null; });
    let u = 0; for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = pts[i], b = pts[j], na = nor[i], nb = nor[j]; if (!na || !nb) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      quad(top, a, b, na, nb, -0.035, -0.24, KERB + 0.003, u, u + l); quad(gut, a, b, na, nb, 0.0, 1.25, 0.008, u, u + l); u += l; }
  }
  const geo = (o, flip) => { const gm = new THREE.BufferGeometry(), n = o.pos.length / 3, nr = new Float32Array(n * 3); for (let i = 0; i < n; i++) nr[i * 3 + 1] = 1;
    /* faces up, whichever way the outline ran */
    for (let i = 0; i < n; i += 3) { const p = o.pos, ax = p[i * 3 + 3] - p[i * 3], az = p[i * 3 + 5] - p[i * 3 + 2], bx = p[i * 3 + 6] - p[i * 3], bz = p[i * 3 + 8] - p[i * 3 + 2];
      if (az * bx - ax * bz < 0) { for (let c = 0; c < 3; c++) { const t = p[(i + 1) * 3 + c]; p[(i + 1) * 3 + c] = p[(i + 2) * 3 + c]; p[(i + 2) * 3 + c] = t; } for (let c = 0; c < 2; c++) { const t = o.uv[(i + 1) * 2 + c]; o.uv[(i + 1) * 2 + c] = o.uv[(i + 2) * 2 + c]; o.uv[(i + 2) * 2 + c] = t; } } }
    gm.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3)); gm.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); gm.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2)); return gm; };
  /* kerbstones: pale granite, 0.9 m long, a dark joint between each, a worn arris on the road side */
  { const W = 1024, H = 64, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#b3b1ab'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 8; i++) { const t = 150 + Math.round(R() * 34); x.fillStyle = 'rgb(' + t + ',' + (t - 1) + ',' + (t - 5) + ')'; x.fillRect(i * 128 + 2, 0, 124, H); }
    for (let i = 0; i < 5200; i++) { const t = R(); x.fillStyle = t < 0.5 ? 'rgba(60,58,56,0.20)' : 'rgba(235,232,226,0.22)'; x.fillRect(R() * W, R() * H, 1 + R() * 2, 1 + R() * 1.6); }
    const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(40,36,30,0.34)'); gr.addColorStop(0.22, 'rgba(40,36,30,0.06)'); gr.addColorStop(0.8, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(30,28,24,0.4)'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(38,34,30,0.85)'; for (let i = 0; i < 8; i++) x.fillRect(i * 128 - 1.5, 0, 3, H);
    const t = env.canvasTex(c, true, 1 / 7.2, 1); const m = new THREE.Mesh(geo(top), new THREE.MeshStandardMaterial({ map: t, roughness: 0.82, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.receiveShadow = true; g.add(m); }
  /* channel and dirt: across the strip (v) 0 is the kerb's foot. The first 0.3 m is the cast channel, with a dark wet line in its
     corner; beyond it silt and dust lie in drifts, thick at the channel and gone by 1.2 m */
  { const W = 1024, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), ch = Math.round(H * 0.3 / 1.25);
    x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(140,138,131,0.88)'; x.fillRect(0, 0, W, ch);
    for (let i = 0; i < 2600; i++) { x.fillStyle = R() < 0.5 ? 'rgba(52,50,46,0.22)' : 'rgba(190,186,176,0.2)'; x.fillRect(R() * W, R() * ch, 1 + R() * 3, 1 + R() * 1.5); }
    x.fillStyle = 'rgba(30,27,23,0.75)'; for (let i = 0; i < 4; i++) x.fillRect(i * 256 - 1, 0, 2, ch);                       /* joints of the channel, 3 m apart */
    { const gr = x.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, 'rgba(22,19,15,0.45)'); gr.addColorStop(0.35, 'rgba(30,26,20,0.16)'); gr.addColorStop(1, 'rgba(30,26,20,0.05)'); x.fillStyle = gr; x.fillRect(0, 0, W, ch); }
    for (let i = 0; i < 150; i++) { const cx = R() * W, w = 30 + R() * 150, d = ch + (H - ch) * (0.12 + Math.pow(R(), 1.6) * 0.8), a = 0.04 + R() * 0.12, gr = x.createRadialGradient(cx, ch, 0, cx, ch, w);
      gr.addColorStop(0, 'rgba(44,38,30,' + a + ')'); gr.addColorStop(1, 'rgba(44,38,30,0)'); x.save(); x.beginPath(); x.rect(0, ch, W, H - ch); x.clip(); x.translate(0, ch); x.scale(1, (d - ch) / w); x.translate(0, -ch); x.fillStyle = gr; x.fillRect(cx - w, ch, 2 * w, w); if (cx < w) { x.translate(W, 0); x.fillRect(cx - w, ch, 2 * w, w); } else if (cx > W - w) { x.translate(-W, 0); x.fillRect(cx - w, ch, 2 * w, w); } x.restore(); }
    { const gr = x.createLinearGradient(0, ch, 0, ch + 14); gr.addColorStop(0, 'rgba(34,30,24,0.42)'); gr.addColorStop(1, 'rgba(34,30,24,0)'); x.fillStyle = gr; x.fillRect(0, ch, W, 14); }
    const t = env.canvasTex(c, true, 1 / 12, 1); t.wrapT = THREE.ClampToEdgeWrapping;
    const m = new THREE.Mesh(geo(gut), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.receiveShadow = true; m.renderOrder = 1; g.add(m); }
}
function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* ---------- the road's history, laid over the asphalt and under the paint (after Slop New York's road-paint
   idea: the surface tells where traffic actually runs). Tyre-polish wear along every wheel track, repair
   patches, tar seams and manholes — three merged meshes, procedural canvas textures, no downloads. ---------- */
function roadWear(env, g) {
  const R = rnd(1740), A = S.A, R0 = S.R_OUT;
  const arms = [(a, c) => [-c, a], (a, c) => [a, c], (a, c) => [-a, -c]];   // (along, across) -> world; across -3.25 = outbound lane, +3.25 = entry lane
  const mk = () => ({ pos: [], uv: [] });
  const quad = (o, p, uvs) => { for (const i of [0, 1, 2, 0, 2, 3]) { o.pos.push(p[i][0], 0, p[i][1]); o.uv.push(uvs[i][0], uvs[i][1]); } };
  const geo = (o, y) => { const n = o.pos.length / 3, nor = new Float32Array(n * 3), pos = o.pos;
    for (let i = 0; i < n; i++) { pos[i * 3 + 1] = y; nor[i * 3 + 1] = 1; }
    for (let i = 0; i < n; i += 3) { const ax = pos[i * 3 + 3] - pos[i * 3], az = pos[i * 3 + 5] - pos[i * 3 + 2], bx = pos[i * 3 + 6] - pos[i * 3], bz = pos[i * 3 + 8] - pos[i * 3 + 2];
      if (az * bx - ax * bz < 0) { for (let c = 0; c < 3; c++) { const t = pos[(i + 1) * 3 + c]; pos[(i + 1) * 3 + c] = pos[(i + 2) * 3 + c]; pos[(i + 2) * 3 + c] = t; } for (let c = 0; c < 2; c++) { const t = o.uv[(i + 1) * 2 + c]; o.uv[(i + 1) * 2 + c] = o.uv[(i + 2) * 2 + c]; o.uv[(i + 2) * 2 + c] = t; } } }
    const gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gm.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); gm.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2)); return gm; };
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };

  /* tyre polish: a soft dark band with streaks, feathered at both edges */
  const wearTex = env.canvasTex(canvas(256, 64, (x, W, H) => {
    x.clearRect(0, 0, W, H);
    const base = x.createLinearGradient(0, 0, 0, H); base.addColorStop(0, 'rgba(13,13,16,0)'); base.addColorStop(0.22, 'rgba(13,13,16,0.05)'); base.addColorStop(0.5, 'rgba(10,10,13,0.08)'); base.addColorStop(0.78, 'rgba(13,13,16,0.05)') /* v189: tyre arcs heavily toned down per live proof */; base.addColorStop(1, 'rgba(13,13,16,0)');
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 1400; i++) { const v = R(), a = Math.sin(v * Math.PI); x.fillStyle = 'rgba(8,8,10,' + (0.015 + 0.045 * a * R()) + ')';
      x.fillRect(R() * W, v * H, 14 + R() * 80, 1 + R() * 2.6); }
    for (let i = 0; i < 500; i++) { const v = R(); x.fillStyle = 'rgba(165,167,172,' + (0.02 + 0.05 * Math.sin(v * Math.PI) * R()) + ')';
      x.fillRect(R() * W, v * H, 2 + R() * 9, 1 + R() * 1.6); }
  }), true, 1, 1);
  const wear = mk();
  const band = (p1, p2, w, u0) => { const dx = p2[0] - p1[0], dz = p2[1] - p1[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2;
    quad(wear, [[p1[0] + nx, p1[1] + nz], [p2[0] + nx, p2[1] + nz], [p2[0] - nx, p2[1] - nz], [p1[0] - nx, p1[1] - nz]],
      [[u0, 0], [u0 + l / 9, 0], [u0 + l / 9, 1], [u0, 1]]); };
  for (const f of arms) for (const lane of [-3.25, 3.25]) for (const off of [-0.82, 0.82])
    for (let a = R0 + 2; a < 328; a += 16) { const wob = Math.sin(a * 0.05 + lane) * 0.06;
      band(f(a, lane + off + wob), f(Math.min(a + 16.4, 330), lane + off + Math.sin((a + 16) * 0.05 + lane) * 0.06), 0.88, a / 9); }
  for (const off of [-0.82, 0.82]) band([off, -23], [off, -54], 0.88, 0);                       // the Studio forecourt
  for (const r of [16.9, 18.88, 20.52]) for (let i = 0; i < 72; i++) { const a0 = i / 72 * Math.PI * 2, a1 = (i + 1.04) / 72 * Math.PI * 2;
    band([Math.cos(a0) * r, Math.sin(a0) * r], [Math.cos(a1) * r, Math.sin(a1) * r], 0.88, i * 0.24); }   // round the island
  const wearMesh = new THREE.Mesh(geo(wear, 0.006), new THREE.MeshStandardMaterial({ map: wearTex, transparent: true, depthWrite: false, roughness: 0.62, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  wearMesh.receiveShadow = true; wearMesh.renderOrder = 1; g.add(wearMesh);

  /* repair patches: darker, finer asphalt with a tarred, feathered edge */
  const patchTex = env.canvasTex(canvas(256, 256, (x, W, H) => {
    x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(30,32,36,0.52)';
    x.beginPath(); x.roundRect(10, 10, W - 20, H - 20, 26); x.fill();
    for (let i = 0; i < 7000; i++) { const t = R(); x.fillStyle = t < 0.5 ? 'rgba(8,8,10,0.35)' : 'rgba(120,122,128,0.20)'; x.fillRect(14 + R() * (W - 28), 14 + R() * (H - 28), 1.4, 1.4); }
    x.strokeStyle = 'rgba(18,19,22,0.42)'; x.lineWidth = 6; x.beginPath(); x.roundRect(12, 12, W - 24, H - 24, 24); x.stroke();
    const gr = x.createRadialGradient(W / 2, H / 2, W * 0.32, W / 2, H / 2, W * 0.52);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = gr; x.fillRect(0, 0, W, H);
  }), true, 1, 1);
  patchTex.wrapS = patchTex.wrapT = THREE.ClampToEdgeWrapping;
  const patches = mk(), seams = mk();
  for (let i = 0; i < 16; i++) { const f = arms[i % 3], a = 36 + R() * 288, c = (R() * 2 - 1) * 4.6, w = 1.6 + R() * 3.4, d = 1.3 + R() * 2.4, rot = (R() - 0.5) * 0.24, cs = Math.cos(rot), sn = Math.sin(rot);
    const corner = (da, dc) => f(a + da * cs - dc * sn, c + da * sn + dc * cs);
    quad(patches, [corner(-w / 2, -d / 2), corner(w / 2, -d / 2), corner(w / 2, d / 2), corner(-w / 2, d / 2)], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  for (const [a, c, w, d] of [[79, 3.0, 5.2, 3.6], [104, 3.4, 4.8, 3.4]]) {
    const f = arms[0], corner = (da, dc) => f(a + da, c + dc);
    quad(patches, [corner(-w / 2, -d / 2), corner(w / 2, -d / 2), corner(w / 2, d / 2), corner(-w / 2, d / 2)], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  /* tar seams and cracks: thin dark lines wandering across the lanes */
  for (let i = 0; i < 18; i++) { const f = arms[i % 3]; let a = 34 + R() * 292, c = (R() * 2 - 1) * 5.4; const da = (R() - 0.3) * 1.6, dc = (R() < 0.5 ? -1 : 1) * (0.8 + R() * 1.4);
    for (let s = 0; s < 4; s++) { const a2 = a + da + (R() - 0.5) * 0.5, c2 = Math.max(-6.1, Math.min(6.1, c + dc));
      const p1 = f(a, c), p2 = f(a2, c2), dx = p2[0] - p1[0], dz = p2[1] - p1[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * 0.08, nz = dx / l * 0.08;
      quad(seams, [[p1[0] + nx, p1[1] + nz], [p2[0] + nx, p2[1] + nz], [p2[0] - nx, p2[1] - nz], [p1[0] - nx, p1[1] - nz]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      a = a2; c = c2; } }
  const patchMesh = new THREE.Mesh(geo(patches, 0.008), new THREE.MeshStandardMaterial({ map: patchTex, transparent: true, depthWrite: false, roughness: 0.8, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  patchMesh.receiveShadow = true; patchMesh.renderOrder = 1; g.add(patchMesh);
  const seamMesh = new THREE.Mesh(geo(seams, 0.009), new THREE.MeshStandardMaterial({ color: 0x1c1e21, transparent: true, opacity: 0.42, depthWrite: false, roughness: 0.55, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  seamMesh.receiveShadow = true; seamMesh.renderOrder = 1; g.add(seamMesh);

  /* manholes: cast-iron covers near the channel, ringed and bolted */
  const holeTex = env.canvasTex(canvas(256, 256, (x, W, H) => {
    x.clearRect(0, 0, W, H); const cx = W / 2, cy = H / 2;
    x.fillStyle = 'rgba(42,44,47,0.84)'; x.beginPath(); x.arc(cx, cy, 118, 0, 7); x.fill();
    for (let i = 0; i < 5200; i++) { const t = R() * 6.283, r = Math.sqrt(R()) * 112; x.fillStyle = R() < 0.5 ? 'rgba(12,12,14,0.4)' : 'rgba(140,142,148,0.20)';
      x.fillRect(cx + Math.cos(t) * r, cy + Math.sin(t) * r, 1.6, 1.6); }
    for (const r of [112, 92, 58]) { x.strokeStyle = 'rgba(16,16,18,0.85)'; x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke();
      x.strokeStyle = 'rgba(150,152,158,0.28)'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, r - 4, 0, 7); x.stroke(); }
    x.fillStyle = 'rgba(18,18,20,0.9)'; for (let i = 0; i < 8; i++) { const t = i / 8 * 6.283; x.beginPath(); x.arc(cx + Math.cos(t) * 102, cy + Math.sin(t) * 102, 6, 0, 7); x.fill(); }
    x.fillRect(cx - 34, cy - 5, 68, 10);
  }), true, 1, 1);
  holeTex.wrapS = holeTex.wrapT = THREE.ClampToEdgeWrapping;
  const holes = mk();
  for (const f of arms) for (let a = 44; a < 326; a += 58 + R() * 30) { const c = (R() < 0.5 ? -1 : 1) * (4.7 + R() * 1.1), r = 0.54;
    quad(holes, [f(a - r, c - r), f(a + r, c - r), f(a + r, c + r), f(a - r, c + r)], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  for (const [a, c] of [[90, 5.0]]) { const f = arms[0], r = 0.56;
    quad(holes, [f(a - r, c - r), f(a + r, c - r), f(a + r, c + r), f(a - r, c + r)], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  const holeMesh = new THREE.Mesh(geo(holes, 0.01), new THREE.MeshStandardMaterial({ map: holeTex, transparent: true, depthWrite: false, roughness: 0.52, metalness: 0.55, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  holeMesh.receiveShadow = true; holeMesh.renderOrder = 1; g.add(holeMesh);
}

export function buildCity(env) {
  const g = new THREE.Group(), tick = [];
  const LIB = materials(env), pavers = LIB.pavers, granite = LIB.granite;
  const kerbMat = env.pbr('concrete_wall_008', 2.2, { metalness: 0 }); kerbMat.color.set(0xcac7be);

  /* ---- the NEW carriageway (v184): the old photo-asphalt sheet is gone. The road is built as its own
     surface — ring, three arms and the Studio forecourt — in a procedural asphalt (aggregate, oil,
     cracks and paving joints baked in, 8 m tile, world-space UVs), after Slop New York's generated
     road surface. Beyond the kerbs the far ground is plain earth, not road. ---- */
  {
    const R = rnd(1840);
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
    x.fillStyle = '#303338' /* v189: upstream albedo rendered light grey under our 3.4 sun + env in live proof; darkened so Midday reads dark charcoal like Jai's reference */; x.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 120; i++) { const gx = R() * 1024, gy = R() * 1024, r = 40 + R() * 190, dark = R() < 0.55;
      const gr = x.createRadialGradient(gx, gy, 0, gx, gy, r);
      gr.addColorStop(0, dark ? 'rgba(16,18,21,0.09)' : 'rgba(92,96,102,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = gr; x.fillRect(gx - r, gy - r, r * 2, r * 2); }
    for (let i = 0; i < 150000; i++) { const t = R();   /* fine dense aggregate, ~8 mm a pixel on the 8 m tile */
      x.fillStyle = t < 0.42 ? 'rgba(20,22,25,0.36)' : t < 0.82 ? 'rgba(72,75,80,0.30)' : 'rgba(112,115,120,0.22)';
      x.fillRect(R() * 1024, R() * 1024, 1, 1); }
    for (let i = 0; i < 6; i++) { let px = R() * 1024, py = R() * 1024; x.strokeStyle = 'rgba(16,17,20,0.30)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 6; k++) { px += (R() - 0.5) * 130; py += (R() - 0.5) * 130; x.lineTo(px, py); } x.stroke(); }
    for (let i = 0; i < 5; i++) { const gx = R() * 1024, gy = R() * 1024, r = 22 + R() * 60;
      const gr = x.createRadialGradient(gx, gy, 0, gx, gy, r);
      gr.addColorStop(0, 'rgba(12,13,16,0.20)'); gr.addColorStop(1, 'rgba(8,8,11,0)'); x.fillStyle = gr; x.fillRect(gx - r, gy - r, r * 2, r * 2); }
    x.fillStyle = 'rgba(20,21,24,0.16)'; x.fillRect(0, 0, 1024, 2); x.fillRect(0, 0, 2, 1024);
    const tex = env.canvasTex(c, true, 1, 1);
    const mat = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.22, roughness: 0.84, metalness: 0, envMapIntensity: 0.32 /* v189: less env sheen washing the asphalt pale at Midday */ });
    const pos = [], uv = [], nor = [];
    const quad = (pts, y) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(pts[i][0], y, pts[i][1]); uv.push(pts[i][0] / 8, pts[i][1] / 8); nor.push(0, 1, 0); } };
    const rect = (x0, z0, x1, z1, y) => quad([[x0, z1], [x1, z1], [x1, z0], [x0, z0]], y);
    rect(-S.A, 16, S.A, 345, 0.002);                 /* south arm */
    rect(16, -S.A, 345, S.A, 0.002);                 /* east arm */
    rect(-345, -S.A, -16, S.A, 0.002);               /* west arm */
    rect(-S.F, S.FORE_END, S.F, -16, 0.002);         /* Studio forecourt */
    for (let i = 0; i < 128; i++) { const a0 = i / 128 * Math.PI * 2, a1 = (i + 1) / 128 * Math.PI * 2;
      quad([[Math.cos(a0) * S.R_IN, Math.sin(a0) * S.R_IN], [Math.cos(a1) * S.R_IN, Math.sin(a1) * S.R_IN],
            [Math.cos(a1) * S.R_OUT, Math.sin(a1) * S.R_OUT], [Math.cos(a0) * S.R_OUT, Math.sin(a0) * S.R_OUT]], 0); }
    const gm = new THREE.BufferGeometry();
    gm.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gm.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    gm.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    const road = new THREE.Mesh(gm, mat); road.receiveShadow = true; g.add(road);
    const far = new THREE.Mesh(new THREE.PlaneGeometry(S.FAR * 2, S.FAR * 2),
      new THREE.MeshStandardMaterial({ color: 0x39402f, roughness: 1, metalness: 0 }));
    far.rotation.x = -Math.PI / 2; far.position.y = -0.03; far.receiveShadow = true; g.add(far);
  }

  /* ---- kerbed paving blocks ---- */
  const outlines = [];
  const south = (sx) => { const q = quadPts(S.A, S.A).map(p => [sx * p[0], p[1]]); q.push([sx * S.FAR, S.FAR]); outlines.push(q); return q; };
  g.add(slab(south(1), KERB, [pavers, kerbMat]), slab(south(-1), KERB, [pavers, kerbMat]));
  { /* the north half is one block wrapping the forecourt */
    const q = quadPts(S.F, S.A), ne = q.map(p => [p[0], -p[1]]), nw = q.map(p => [-p[0], -p[1]]);
    const pts = ne.slice(1).reverse(); pts.push([S.F, S.FORE_END + 1.2]);
    for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; pts.push([S.F * Math.cos(a), S.FORE_END + 1.2 - Math.sin(a) * 1.2]); } // gently rounded head of the forecourt
    pts.push([-S.F, S.FORE_END + 1.2]); nw.slice(1).forEach(p => pts.push(p));
    pts.push([-S.FAR, -S.FAR], [S.FAR, -S.FAR]);
    g.add(slab(pts, KERB, [pavers, kerbMat])); outlines.push(pts);
  }
  kerbLine(env, g, outlines);

  /* ---- the roundabout island: granite ring around a still, dark pool ---- */
  {
    const c = []; for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2; c.push([Math.cos(a) * S.R_IN, Math.sin(a) * S.R_IN]); }
    g.add(slab(c, 0.22, [granite, kerbMat]));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(7.6, 0.16, 12, 120), new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.35, metalness: 0.9 }));
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.3; rim.castShadow = true; g.add(rim);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(7.55, 96), new THREE.MeshPhysicalMaterial({ color: 0x0b1216, roughness: 0.03, metalness: 0.55, envMapIntensity: 1.25 }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = 0.36; g.add(pool);
  }

  roadWear(env, g);

  /* ---- road paint ---- */
  {
    const q = [], y = 0.012, A = S.A, R0 = S.R_OUT;
    const tri = (p1, p2, p3) => q.push(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]);
    const arm = (f) => { /* f maps (along, across) to world x,z; across -3.25 = outbound lane, +3.25 = entry lane */
      for (let a = R0 + 12; a < 330; a += 12) { const p1 = f(a, 0), p2 = f(a + 3, 0); strip(q, p1[0], p1[1], p2[0], p2[1], 0.13); }   // centre dashes: upstream 0.13 wide, 3 m dash / 9 m gap
      for (const s of [-1, 1]) { const p1 = f(R0 + 9.5, s * (A - 0.45)), p2 = f(330, s * (A - 0.45)); strip(q, p1[0], p1[1], p2[0], p2[1], 0.13); } // edge lines
      for (let c = -A + 0.6; c <= A - 0.55; c += 1.2) { const p1 = f(R0 + 6.2, c), p2 = f(R0 + 8.4, c); strip(q, p1[0], p1[1], p2[0], p2[1], 0.6); } // continental crossing: 0.6 bars, 0.6 gaps, 2.2 deep (upstream period 1.2, duty 0.5)
      { const p1 = f(R0 + 10.4, 0.35), p2 = f(R0 + 10.4, A - 0.5); strip(q, p1[0], p1[1], p2[0], p2[1], 0.45); }   // stop line (upstream stop bar 0.45), entry lane (signals stand here)
      for (let c = -A + 0.5; c < -0.2; c += 0.9) { const p1 = f(R0 + 3.6, c), p2 = f(R0 + 3.6, c + 0.5); strip(q, p1[0], p1[1], p2[0], p2[1], 0.3); } // give-way dashes, exit side
      /* yield triangle on the entry lane, apex towards the island */
      { const a = R0 + 14.6, c = 3.25, pts = [f(a - 1.05, c), f(a + 0.85, c - 0.8), f(a + 0.85, c + 0.8)];
        for (let i = 0; i < 3; i++) { const p1 = pts[i], p2 = pts[(i + 1) % 3]; strip(q, p1[0], p1[1], p2[0], p2[1], 0.22); } }
      /* direction arrows in both lanes, repeated down the street */
      const arrow = (a, c, dir) => { const p1 = f(a - dir * 2.1, c), p2 = f(a + dir * 0.6, c); strip(q, p1[0], p1[1], p2[0], p2[1], 0.42);
        tri(f(a + dir * 2.2, c), f(a + dir * 0.55, c - 0.85), f(a + dir * 0.55, c + 0.85)); };
      for (const a of [52, 84, 126, 216, 296]) arrow(a, -3.25, 1);
      for (const a of [44, 64, 96, 158, 248]) arrow(a, 3.25, -1);
    };
    arm((a, c) => [-c, a]); arm((a, c) => [a, c]); arm((a, c) => [-a, -c]);
    const ring = (r, w, dash, gap) => { const n = Math.round(Math.PI * 2 * r / (dash + gap)); for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = a0 + dash / r, k = 4; for (let j = 0; j < k; j++) { const b0 = a0 + (a1 - a0) * j / k, b1 = a0 + (a1 - a0) * (j + 1) / k; strip(q, Math.cos(b0) * r, Math.sin(b0) * r, Math.cos(b1) * r, Math.sin(b1) * r, w); } } };
    ring(S.R_IN + 0.55, 0.12, 1.2, 0.0001); ring((S.R_IN + S.R_OUT) / 2, 0.12, 2, 4);
    const paint = new THREE.MeshStandardMaterial({ color: 0xe6e2d6 /* upstream road-paint WHITE */, emissive: 0x35352f, emissiveIntensity: 0.55 /* keep zebra contrast through shadow bands */, roughness: 0.55, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const m = new THREE.Mesh(paintGeo(q, y), paint); m.receiveShadow = true; g.add(m);
  }

  /* ---- parking bays, one per stop. You dock by parking: the bay is drawn in light and fills as the car rolls in.
     The Studio's bay sits on a steel turntable, because its forecourt is a dead end. ---- */
  const steel = new THREE.MeshStandardMaterial({ color: 0x8a8d92, roughness: 0.34, metalness: 1 });
  function makeBay(stop) {
    const bay = new THREE.Group(); bay.position.set(stop.x, 0, stop.z); bay.rotation.y = stop.th - Math.PI; g.add(bay);
    if (stop.turn) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(S.BAY.r, S.BAY.r, 0.04, 96), steel); disc.position.y = 0.012; disc.receiveShadow = true; bay.add(disc);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(S.BAY.r + 0.05, 0.035, 8, 120), new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.4, metalness: 1 })); lip.rotation.x = Math.PI / 2; lip.position.y = 0.03; bay.add(lip);
    }
    const y = stop.turn ? 0.04 : 0.016, off = { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 };
    const lineMat = new THREE.MeshBasicMaterial(Object.assign({ color: new THREE.Color(1, 1, 1), transparent: true, opacity: 0.35 }, off));
    const o = [], hw = 1.38, hl = 2.75, w = 0.045;
    strip(o, -hw, -hl, hw, -hl, w); strip(o, -hw, hl, -hw + 0.7, hl, w); strip(o, hw - 0.7, hl, hw, hl, w); strip(o, -hw, -hl, -hw, hl, w); strip(o, hw, -hl, hw, hl, w);
    bay.add(new THREE.Mesh(paintGeo(o, y), lineMat));
    const bars = [];
    for (let i = 0; i < 14; i++) {
      const bm = new THREE.MeshBasicMaterial(Object.assign({ color: new THREE.Color(1, 1, 1), transparent: true, opacity: 0 }, off));
      const a = [], z = hl - 0.28 - i * (2 * hl - 0.56) / 13; strip(a, -hw + 0.22, z, hw - 0.22, z, 0.05);
      bay.add(new THREE.Mesh(paintGeo(a, y), bm)); bars.push(bm);
    }
    let fillNow = 0;
    /* fill 0..1 as the car arrives, lit when docked */
    function set(fill, docked, t) {
      fillNow += (fill - fillNow) * 0.12;
      lineMat.opacity = 0.3 + 0.5 * fillNow + (docked ? 0.2 : 0); lineMat.color.setScalar(1 + 1.6 * fillNow);
      for (let i = 0; i < bars.length; i++) { const k = THREE.MathUtils.clamp(fillNow * bars.length - i, 0, 1); bars[i].opacity = k * (docked ? 0.55 + 0.25 * Math.sin(t * 2 - i * 0.5) : 0.85); bars[i].color.setScalar(1 + 1.4 * k); }
    }
    return { group: bay, set };
  }
  const bays = S.STOPS.map(makeBay);

  /* ---- stainless bollards closing the head of the forecourt ---- */
  {
    const steel = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.22, metalness: 1 });
    const bg = new THREE.CylinderGeometry(0.075, 0.075, 0.95, 20); bg.translate(0, 0.475 + KERB, 0);
    const pts = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; pts.push([(S.F + 0.6) * Math.cos(a), S.FORE_END + 0.9 - Math.sin(a) * 1.9]); }
    for (let z = -30; z > S.FORE_END + 2; z -= 3) pts.push([S.F + 0.6, z], [-S.F - 0.6, z]);
    const im = new THREE.InstancedMesh(bg, steel, pts.length), d = new THREE.Object3D();
    pts.forEach((p, i) => { d.position.set(p[0], 0, p[1]); d.updateMatrix(); im.setMatrixAt(i, d.matrix); solids.circle(p[0], p[1], 0.09); });
    im.castShadow = true; g.add(im);
  }

  /* ---- street lighting: slim tapered columns with a flat LED head ---- */
  {
    const col = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.45, metalness: 0.9 });
    const pole = new THREE.CylinderGeometry(0.06, 0.11, 9, 16); pole.translate(0, 4.5 + KERB, 0);
    const armG = new THREE.CylinderGeometry(0.045, 0.05, 2.4, 12); armG.rotateZ(Math.PI / 2); armG.translate(1.15, 9 + KERB - 0.05, 0);
    const head = new RoundedBoxGeometry(1.1, 0.09, 0.34, 3, 0.04); head.translate(2.1, 9 + KERB - 0.06, 0);
    const base = new THREE.CylinderGeometry(0.16, 0.18, 0.5, 16); base.translate(0, 0.25 + KERB, 0);
    const lamp = mergeGeometries([pole, armG, head, base]);
    const led = new THREE.PlaneGeometry(0.95, 0.24); led.rotateX(Math.PI / 2); led.translate(2.1, 9 + KERB - 0.11, 0);
    const spots = [];
    /* the lamps stand turn about on the two pavements, one every seventeen metres, so their light overlaps along the road */
    for (let a0 = S.R_OUT + 16; a0 < 330; a0 += 34) for (const s of [-1, 1]) { const a = a0 + (s < 0 ? 17 : 0);
      spots.push([s * (S.A + 1.1), a, s > 0 ? Math.PI : 0], [a, s * (S.A + 1.1), s > 0 ? Math.PI / 2 : -Math.PI / 2], [-a, s * (S.A + 1.1), s > 0 ? Math.PI / 2 : -Math.PI / 2]);
    }
    /* the lamp that stood in front of the first slab of Papers, seen from the street, stands eight metres nearer the centre */
    for (const p of spots) if (Math.abs(p[0] + 243) < 1 && Math.abs(p[1] - (S.A + 1.1)) < 1) p[0] += 8;
    const im = new THREE.InstancedMesh(lamp, col, spots.length), il = new THREE.InstancedMesh(led, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.45, 1.3) }), spots.length), d = new THREE.Object3D();
    spots.forEach((p, i) => { solids.circle(p[0], p[1], 0.14); d.position.set(p[0], 0, p[1]); d.rotation.y = p[2]; d.updateMatrix(); im.setMatrixAt(i, d.matrix); il.setMatrixAt(i, d.matrix); });
    im.castShadow = true; g.add(im, il);
  }

  /* ---- the surrounding city: glazed office blocks on stone bases ---- */
  buildBlocks(env, g, LIB, KERB);

  return { group: g, tick, bays, mats: LIB };
}
