/* Mind Curator World — the car (v272 proportions redesign after v271 proof failed: stubby slab, plank wing,
   speckled paint, opaque glass, tucked wheels). Long bonnet, short narrow cabin set back, sculpted haunches,
   smooth clearcoat paint with NO flake/speckle, transparent glass over a visible cabin, flush larger wheels,
   integrated wing/splitter narrower than the body. No downloads, no models.
   Local axes: +z forward, +y up, +x left-to-right across the car. Origin on the ground under the centre. */
import * as THREE from 'three';
import { merge as mergeGeometries } from './env.js?v=291';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* smooth interpolation through keys [[z, value], ...] */
function curve(keys) {
  return (z) => {
    let i = 0; while (i < keys.length - 2 && z > keys[i + 1][0]) i++;
    const k0 = keys[Math.max(i - 1, 0)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(i + 2, keys.length - 1)];
    const t = Math.min(1, Math.max(0, (z - k1[0]) / (k2[0] - k1[0])));
    const m1 = (k2[1] - k0[1]) / (k2[0] - k0[0] || 1) * (k2[0] - k1[0]), m2 = (k3[1] - k1[1]) / (k3[0] - k1[0] || 1) * (k2[0] - k1[0]);
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * k1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * k2[1] + (t3 - t2) * m2;
  };
}
const Z0 = -2.40, Z1 = 2.40, WB = 1.35, WR = 0.35, TRACK = 0.88, ARCH = 0.386;
const K = (a) => curve(a);
const hw = K([[-2.44, 0.34], [-2.40, 0.62], [-2.28, 0.88], [-1.9, 1.0], [-1.35, 1.01], [-0.8, 0.96], [-0.1, 0.925], [0.45, 0.93], [0.95, 0.965], [1.35, 0.99], [1.9, 0.93], [2.28, 0.78], [2.40, 0.58], [2.44, 0.34]]);
const yf = K([[-2.44, 0.46], [-2.40, 0.40], [-2.28, 0.27], [-1.9, 0.19], [-1.2, 0.165], [-0.4, 0.16], [0.4, 0.16], [1.0, 0.165], [1.5, 0.18], [2.0, 0.21], [2.28, 0.27], [2.40, 0.36], [2.44, 0.43]]);
const yb = K([[-2.44, 0.72], [-2.40, 0.85], [-2.28, 0.91], [-1.9, 0.915], [-1.35, 0.90], [-0.8, 0.86], [-0.1, 0.835], [0.45, 0.83], [0.95, 0.815], [1.35, 0.79], [1.9, 0.69], [2.28, 0.61], [2.40, 0.55], [2.44, 0.51]]);
const yr = K([[-2.44, 0.75], [-2.40, 0.87], [-2.28, 0.925], [-1.9, 0.94], [-1.35, 0.99], [-0.8, 1.10], [-0.25, 1.20], [0.25, 1.225], [0.62, 1.16], [0.98, 0.98], [1.35, 0.80], [1.9, 0.70], [2.28, 0.62], [2.40, 0.56], [2.44, 0.52]]);
const rw = K([[-2.44, 0.22], [-2.40, 0.46], [-2.28, 0.68], [-1.9, 0.70], [-1.35, 0.63], [-0.8, 0.60], [-0.1, 0.585], [0.45, 0.59], [0.98, 0.66], [1.35, 0.70], [1.9, 0.65], [2.28, 0.55], [2.40, 0.42], [2.44, 0.22]]);

/* right half of one cross-section, from the bottom centre round to the top centre */
const DOOR = { z0: -0.18, z1: 0.88, open: 1.05 };
const SPAN = 8, CTRL = 10, HALF = (CTRL - 1) * SPAN + 1, BELT_J = 5 * SPAN;   // control point 5 is the belt line
function section(z) {
  const w = hw(z), f = yf(z), b = Math.max(yb(z), f + 0.12), r = Math.max(yr(z), b + 0.02), tw = Math.min(rw(z), w * 0.9), re = b + (r - b) * 0.88;
  const c = [[0, f], [w * 0.70, f], [w * 0.92, f + 0.07], [w * 0.965, f + (b - f) * 0.40], [w, b - 0.06], [w * 0.95, b], [tw + (w * 0.94 - tw) * 0.18, b + (re - b) * 0.75], [tw, re], [tw * 0.58, r - 0.01 - (r - re) * 0.1], [0, r]];
  const out = [];
  for (let i = 0; i < CTRL - 1; i++) {
    const p0 = c[Math.max(i - 1, 0)], p1 = c[i], p2 = c[i + 1], p3 = c[Math.min(i + 2, CTRL - 1)];
    for (let s = 0; s < SPAN; s++) { const t = s / SPAN, t2 = t * t, t3 = t2 * t; out.push([
      0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); }
  }
  out.push(c[CTRL - 1]); out[0][0] = 0; return out;
}

function bodyGeometry() {
  const NS = 190, ring = (HALF - 1) * 2, pos = [], uv = [], inArch = [], zs = [];
  for (let s = 0; s <= NS; s++) {
    /* stations bunch up towards the two ends, where the skin curves fastest */
    const u = s / NS, e = 0.5 - 0.5 * Math.cos(u * Math.PI), z = Z0 - 0.04 + (Z1 - Z0 + 0.08) * (u * 0.55 + e * 0.45); zs.push(z);
    const sec = section(z);
    for (let j = 0; j < ring; j++) {
      const k = j < HALF ? j : ring - j, sg = j < HALF ? 1 : -1; let x = sec[k][0] * sg, y = sec[k][1], zz = z, hit = 0;
      /* wheel arches: pull the skin back to a clean circle around each wheel */
      if (Math.abs(x) > hw(z) * 0.7 && k <= BELT_J) for (const wz of [-WB, WB]) {
        const dz = zz - wz, dy = y - WR, d = Math.hypot(dz, dy);
        if (d < ARCH && Math.abs(dz) < ARCH) { hit = 1; if (dy >= -0.02) { const q = ARCH / (d || 1e-6); zz = wz + dz * q; y = WR + dy * q; } else zz = wz + Math.sign(dz || 1) * ARCH; }
      }
      pos.push(x, y, zz); uv.push((zz + 2.4) * 2.6, j / ring * 7); inArch.push(hit);
    }
  }
  const paint = [], glass = [], trim = [], dPaint = [], dGlass = [], pPaint = [], pGlass = [];
  const ZG0 = -1.18, ZG1 = 1.22;
  for (let s = 0; s < NS; s++) for (let j = 0; j < ring; j++) {
    const a = s * ring + j, b = s * ring + (j + 1) % ring, c = (s + 1) * ring + (j + 1) % ring, d = (s + 1) * ring + j;
    if (inArch[a] && inArch[b] && inArch[c] && inArch[d]) continue;
    const k = Math.min(j < HALF ? j : ring - j, (j + 1) % ring < HALF ? (j + 1) % ring : ring - (j + 1) % ring), zm = (zs[s] + zs[s + 1]) / 2;
    /* a proper car, not a glass bubble: painted roof panel and A/C pillars, glass only where glass is */
    const roofPaint = k >= BELT_J + 17 && zm > -0.52 && zm < 0.78; /* v280 taller rear window */ /* v278: integrated painted roof structure, not a stripe on glass */
    const pillarPaint = k >= BELT_J + 1 && k < BELT_J + 17 && (zm > 0.92 || zm < -1.08);
    const isGlass = k >= BELT_J + 1 && zm > ZG0 && zm < ZG1 && !roofPaint && !pillarPaint, low = k < SPAN + 2 || zm > Z1 - 0.03 || zm < Z0 + 0.03;
    /* the driver's door: the left flank from the sill to the roof rail, between the pillars. It is its own panel, hung on a hinge. */
    const isDoor = j + 1 < HALF && k >= SPAN + 2 && k < 7 * SPAN && zm > DOOR.z0 && zm < DOOR.z1;
    /* and the passenger's, the same panel on the other flank */
    const isDoor2 = j >= ring - HALF + 1 && k >= SPAN + 2 && k < 7 * SPAN && zm > DOOR.z0 && zm < DOOR.z1;
    (isDoor ? (isGlass ? dGlass : dPaint) : isDoor2 ? (isGlass ? pGlass : pPaint) : isGlass ? glass : low ? trim : paint).push(a, b, c, a, c, d);
  }
  /* close the two ends */
  for (const s of [0, NS]) { const ci = pos.length / 3; let cy = 0; for (let j = 0; j < ring; j++) cy += pos[(s * ring + j) * 3 + 1]; pos.push(0, cy / ring, zs[s]); uv.push(0, 0); inArch.push(0); for (let j = 0; j < ring; j++) { const a = s * ring + j, b = s * ring + (j + 1) % ring; if (s === 0) trim.push(ci, b, a); else trim.push(ci, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(paint.concat(glass, trim)); g.addGroup(0, paint.length, 0); g.addGroup(paint.length, glass.length, 1); g.addGroup(paint.length + glass.length, trim.length, 2);
  /* shade the whole skin as one surface first, so the door's edges carry the same normals as the body beside them */
  const all = new THREE.BufferGeometry(); all.setAttribute('position', g.attributes.position); all.setIndex(paint.concat(glass, trim, dPaint, dGlass, pPaint, pGlass)); all.computeVertexNormals(); g.setAttribute('normal', all.attributes.normal);
  const door = new THREE.BufferGeometry(); door.setAttribute('position', g.attributes.position); door.setAttribute('normal', g.attributes.normal); door.setAttribute('uv', g.attributes.uv);
  door.setIndex(dPaint.concat(dGlass)); door.addGroup(0, dPaint.length, 0); door.addGroup(dPaint.length, dGlass.length, 1);
  const door2 = new THREE.BufferGeometry(); door2.setAttribute('position', g.attributes.position); door2.setAttribute('normal', g.attributes.normal); door2.setAttribute('uv', g.attributes.uv);
  door2.setIndex(pPaint.concat(pGlass)); door2.addGroup(0, pPaint.length, 0); door2.addGroup(pPaint.length, pGlass.length, 1);
  /* the lining of the cabin: the shell from inside, without its glass, so that whoever sits in the car is seen through the windows */
  const tub = new THREE.BufferGeometry(); tub.setAttribute('position', g.attributes.position); tub.setAttribute('normal', g.attributes.normal); tub.setAttribute('uv', g.attributes.uv); tub.setIndex(paint.concat(trim, dPaint, pPaint));
  return { body: g, door, door2, all, tub };
}

/* a line drawn round the nose or tail at a given height, hugging the skin */
function wrapLine(zFrom, zTo, height, n, radius, push) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const z = zFrom + (zTo - zFrom) * i / n, sec = section(z); let x = null;
    for (let k = SPAN; k < sec.length - 1; k++) if ((sec[k][1] - height) * (sec[k + 1][1] - height) <= 0 && sec[k][0] > 0.05) { const t = (height - sec[k][1]) / ((sec[k + 1][1] - sec[k][1]) || 1e-6); x = sec[k][0] + (sec[k + 1][0] - sec[k][0]) * t; break; }
    if (x != null) pts.push(new THREE.Vector3(x + push, height, z + Math.sign(zTo) * push * 0.6));
  }
  const all = pts.concat(pts.slice(0, -1).reverse().map(p => new THREE.Vector3(-p.x, p.y, p.z)));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(all, false, 'centripetal'), 72, radius, 6, false);
}

function wheelGeometry() {
  const lathe = (pts, seg) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); g.rotateZ(-Math.PI / 2); return g; };
  const prof = [[0.248, -0.132], [0.284, -0.140], [0.322, -0.138], [0.342, -0.122], [0.350, -0.085], [0.352, -0.04], [0.352, 0.04], [0.350, 0.085], [0.342, 0.122], [0.322, 0.138], [0.284, 0.140], [0.248, 0.132]];
  const smooth = new THREE.SplineCurve(prof.map(p => new THREE.Vector2(p[0], p[1]))).getPoints(40).map(p => [p.x, p.y]);
  const tyre = lathe(smooth, 48);
  const barrel = lathe([[0.252, -0.125], [0.24, -0.11], [0.232, 0.06], [0.244, 0.116], [0.256, 0.124]], 48);
  const rimParts = [barrel];
  const hub = new THREE.CylinderGeometry(0.058, 0.066, 0.05, 32); hub.rotateZ(-Math.PI / 2); hub.translate(0.1, 0, 0); rimParts.push(hub);
  for (let i = 0; i < 5; i++) for (const o of [-0.16, 0.16]) {
    const sp = new RoundedBoxGeometry(0.03, 0.225, 0.04, 2, 0.012); sp.translate(0.098, 0.14, 0); sp.rotateX(o * 0.9); sp.rotateX(i / 5 * Math.PI * 2); rimParts.push(sp);
  }
  const lip = new THREE.TorusGeometry(0.248, 0.011, 8, 48); lip.rotateY(Math.PI / 2); lip.translate(0.122, 0, 0); rimParts.push(lip);
  const disc = new THREE.CylinderGeometry(0.185, 0.185, 0.022, 36); disc.rotateZ(-Math.PI / 2); disc.translate(0.02, 0, 0);
  const prep = (g, keepUv) => { const n = g.index ? g.toNonIndexed() : g; if (!keepUv) n.deleteAttribute('uv'); return n; };
  return { tyre: prep(tyre, true), rim: mergeGeometries(rimParts.map((g) => prep(g)), false), disc: prep(disc, true) };
}


/* ---- procedural PBR textures, canvas only: paint flake, carbon weave, leather grain,
   honeycomb grille, tyre tread/sidewall, drilled brake disc. Colour maps sRGB, data maps linear. ---- */
function carRnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function carTex(env, w, h, draw, srgb, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = env.aniso;
  t.repeat.set(rx, ry); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
function heightNormal(env, w, h, height, strength) {
  return carTex(env, w, h, (g) => { const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4;
      const dx = height((x + 1) % w, y) - height((x + w - 1) % w, y);
      const dy = height(x, (y + 1) % h) - height(x, (y + h - 1) % h);
      const inv = 1 / Math.hypot(dx * strength, dy * strength, 1);
      img.data[i] = (-dx * strength * inv * 0.5 + 0.5) * 255;
      img.data[i + 1] = (dy * strength * inv * 0.5 + 0.5) * 255;
      img.data[i + 2] = inv * 255; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0); }, false);
}
function carTextures(env) {
  const R = carRnd(270);
  const flakeH = new Float32Array(256 * 256);
  for (let i = 0; i < 26000; i++) flakeH[(R() * 256 | 0) * 256 + (R() * 256 | 0)] = 0.4 + R() * 0.6;
  const flakeNor = heightNormal(env, 256, 256, (x, y) => flakeH[y * 256 + x], 1.6);
  const flakeRough = carTex(env, 256, 256, (g, w, h) => { g.fillStyle = '#2e2e2e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = 34 + R() * 46; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(R() * w, R() * h, 1.4, 1.4); } }, false);
  const weave = (x, y) => { const cx = x >> 3, cy = y >> 3, over = (cx + cy) % 2 === 0;
    const u = over ? (x % 8) / 8 : (y % 8) / 8; return Math.sin(u * Math.PI); };
  const carbonMap = carTex(env, 128, 128, (g, w, h) => { const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, v = 14 + weave(x, y) * 34;
      img.data[i] = v; img.data[i + 1] = v + 2; img.data[i + 2] = v + 5; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0); }, true, 6, 2);
  const carbonNor = heightNormal(env, 128, 128, weave, 2.4); carbonNor.repeat.set(6, 2);
  const grain = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return (v - Math.floor(v)) * 0.6
    + Math.sin(x * 0.55) * Math.sin(y * 0.5) * 0.2 + 0.2; };
  const leatherNor = heightNormal(env, 256, 256, grain, 1.1); leatherNor.repeat.set(3, 3);
  const leatherRough = carTex(env, 256, 256, (g, w, h) => { g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12000; i++) { const v = 130 + R() * 60; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(R() * w, R() * h, 1.6, 1.6); } }, false, 3, 3);
  const honey = carTex(env, 256, 128, (g, w, h) => { g.fillStyle = '#0a0b0c'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#3d4249'; g.lineWidth = 3;
    for (let row = 0; row < 8; row++) for (let col = 0; col < 16; col++) {
      const cx = col * 16 + (row % 2 ? 8 : 0), cy = row * 16 + 8;
      g.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6;
        const px = cx + Math.cos(a) * 7.4, py = cy + Math.sin(a) * 7.4; k ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.closePath(); g.stroke(); } }, true, 3, 1);
  const treadH = (x, y) => { const groove = Math.min(Math.abs((x % 32) - 16), 8) / 8;
    const sipe = Math.abs(((x + y * 0.7) % 21) - 10.5) < 1.2 ? 0.25 : 1;
    const band = y > 26 && y < 102 ? 1 : 0.55; return groove * sipe * band; };
  const treadMap = carTex(env, 256, 128, (g, w, h) => { const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4;
      let v = 30 + treadH(x, y) * 26;
      if (y < 14 || y > 114) v += 7;                                   /* sidewall shoulder */
      if ((y === 18 || y === 110) && x % 8 < 5) v += 26;               /* raised sidewall lettering dashes */
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v + 2; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0); }, true, 10, 1);
  const treadNor = heightNormal(env, 256, 128, treadH, 3.2); treadNor.repeat.set(10, 1);
  const discMap = carTex(env, 256, 256, (g, w, h) => { g.fillStyle = '#777c82'; g.fillRect(0, 0, w, h);
    for (let r = 46; r < 124; r += 7) { g.strokeStyle = r % 14 ? '#686d73' : '#878d94'; g.lineWidth = 3;
      g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); }
    g.fillStyle = '#2c2f33';
    for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + ring * 0.35, r = 72 + ring * 20;
      g.beginPath(); g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 4.2, 0, 7); g.fill(); }
    g.fillStyle = '#4a4e54'; g.beginPath(); g.arc(128, 128, 42, 0, 7); g.fill(); }, true);
  return { flakeNor, flakeRough, carbonMap, carbonNor, leatherNor, leatherRough, honey, treadMap, treadNor, discMap };
}

export function buildCar(env, opts = {}) {
  const car = new THREE.Group(), body = new THREE.Group(); car.add(body);
  const TX = carTextures(env);
  /* real car paint is a dielectric base under clearcoat, not bare metal: metalness 0.9 was the mirror-blob look */
  /* smooth paint: v271 proof read as speckled mustard — no flake normal/roughness maps, just clearcoat over colour */
  const paint = new THREE.MeshPhysicalMaterial({ color: opts.color != null ? opts.color : 0x10151d, metalness: 0.0, roughness: 0.32,
    clearcoat: 0.85, clearcoatRoughness: 0.12, envMapIntensity: 0.72, specularIntensity: 0.7 /* v278: no bloom halo / pale flat paint */ });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x707e88, metalness: 0, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.04,
    envMapIntensity: 1.0, specularIntensity: 0.8, transparent: true, opacity: 0.30, depthWrite: false, side: THREE.DoubleSide });
  const trim = new THREE.MeshStandardMaterial({ color: 0x0c0d0f, metalness: 0.25, roughness: 0.52, envMapIntensity: 0.7 });
  const carbon = new THREE.MeshPhysicalMaterial({ color: 0x17181b, metalness: 0.1, roughness: 0.45,
    clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 0.8 }); /* v276: no checker carbon anywhere on the car */
  const geo = bodyGeometry(), skin = new THREE.Mesh(geo.body, [paint, glass, trim]); skin.castShadow = true; body.add(skin);
  /* the driver's door, hinged at its front edge, with a lined inner face */
  const hinge = new THREE.Group(), HP = new THREE.Vector3(hw(DOOR.z1) * 0.985, 0.6, DOOR.z1); hinge.position.copy(HP); body.add(hinge);
  const lining = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.7, metalness: 0, side: THREE.BackSide });
  { const d = new THREE.Mesh(geo.door, [paint, glass]); d.position.copy(HP).negate(); d.castShadow = true; hinge.add(d);
    const di = new THREE.Mesh(geo.door, [lining, lining]); di.position.copy(d.position); hinge.add(di); }
  const hinge2 = new THREE.Group(), HP2 = new THREE.Vector3(-HP.x, HP.y, HP.z); hinge2.position.copy(HP2); body.add(hinge2);
  { const d = new THREE.Mesh(geo.door2, [paint, glass]); d.position.copy(HP2).negate(); d.castShadow = true; hinge2.add(d);
    const di = new THREE.Mesh(geo.door2, [lining, lining]); di.position.copy(d.position); hinge2.add(di); }
  /* the cabin, seen only while the door is open: the inside of the shell, two seats, the wheel and the dash */
  const cabin = new THREE.Group(); cabin.visible = true; body.add(cabin);   /* seen through the glass, as in a real car */
  { const tub = new THREE.Mesh(geo.tub, lining); tub.scale.setScalar(0.985); tub.position.y = 0.011; cabin.add(tub);
    const hide = new THREE.MeshStandardMaterial({ color: 0x4a3a2e, /* v278: tan seat backs read as fender blobs through glass */ roughness: 0.72, metalness: 0, normalMap: TX.leatherNor, normalScale: new THREE.Vector2(0.5, 0.5), roughnessMap: TX.leatherRough }), parts = [];
    for (const sx of [0.38, -0.38]) { const a = new RoundedBoxGeometry(0.5, 0.16, 0.52, 3, 0.05); a.translate(sx, 0.38, 0.16); parts.push(a);
      const b = new RoundedBoxGeometry(0.48, 0.66, 0.13, 3, 0.05); b.rotateX(-0.22); b.translate(sx, 0.72, -0.20); parts.push(b);
      const h = new RoundedBoxGeometry(0.26, 0.16, 0.1, 3, 0.04); h.rotateX(-0.22); h.translate(sx, 1.0, -0.29); parts.push(h); }
    { const c = new RoundedBoxGeometry(0.2, 0.22, 1.0, 3, 0.04); c.translate(0, 0.36, 0.42); parts.push(c); const d = new RoundedBoxGeometry(1.7, 0.3, 0.34, 3, 0.08); d.translate(0, 0.8, 0.92); parts.push(d); }
    const sm = new THREE.Mesh(mergeGeometries(parts.map((q) => (q.index ? q.toNonIndexed() : q)), false), hide); cabin.add(sm);
    const wh = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.017, 10, 40), trim); wh.position.set(0.38, 0.88, 0.72); wh.rotation.x = -0.42; cabin.add(wh);
    /* premium cabin: Sample D dash screen, orange ambient strip, stitched seats, rear bench */
    const sc2 = document.createElement('canvas'); sc2.width = 512; sc2.height = 288; { const c = sc2.getContext('2d');
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, 512, 288); c.fillStyle = '#ff6a00'; c.fillRect(36, 34, 120, 10);
      c.fillStyle = '#111111'; c.font = '700 54px Helvetica, Arial, sans-serif'; c.fillText('Mind Curator', 36, 112);
      c.fillStyle = '#d8d8d8'; for (let i = 0; i < 3; i++) c.fillRect(36, 150 + i * 42, 300 - i * 60, 18);
      c.fillStyle = '#ff6a00'; c.beginPath(); c.arc(430, 190, 44, 0, 7); c.fill(); }
    const st3 = new THREE.CanvasTexture(sc2); st3.colorSpace = THREE.SRGBColorSpace; st3.anisotropy = env.aniso;
    const scr = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.36, 0.02, 2, 0.01),
      [trim, trim, trim, trim, trim, new THREE.MeshBasicMaterial({ map: st3 })]);
    scr.position.set(0, 0.92, 0.78); scr.rotation.x = -0.16; /* v278: screen faces cabin, was windshield sign */ cabin.add(scr);
    const amb = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.014, 0.014), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.75, 0.08) }));
    amb.position.set(0, 0.88, 0.76); cabin.add(amb);
    const stitch = new THREE.MeshStandardMaterial({ color: 0xc98a4b, roughness: 0.7 });
    for (const sx of [0.38, -0.38]) for (const o of [-0.16, 0.16]) {
      const ln = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.56, 0.012), stitch);
      ln.position.set(sx + o, 0.74, -0.125); ln.rotation.x = -0.22; cabin.add(ln); }
    const shelf = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.05, 0.85, 2, 0.02), hide); shelf.position.set(0, 0.92, -0.78); shelf.rotation.x = 0.1; cabin.add(shelf); /* v278: seat backs covered, no open-top read */
    const bench = new THREE.Mesh(new RoundedBoxGeometry(1.25, 0.16, 0.5, 3, 0.05), hide); bench.position.set(0, 0.4, -0.78); cabin.add(bench);
    const benchB = new THREE.Mesh(new RoundedBoxGeometry(1.25, 0.48, 0.13, 3, 0.05), hide); benchB.position.set(0, 0.68, -1.04); benchB.rotation.x = -0.2; cabin.add(benchB);
    for (const sx of [0.38, -0.38]) for (const o of [-0.24, 0.24]) {
      const bol = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.62, 0.16, 3, 0.045), hide);
      bol.position.set(sx + o, 0.74, -0.17); bol.rotation.x = -0.22; bol.rotation.z = o > 0 ? -0.18 : 0.18; cabin.add(bol);
      const bol2 = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.17, 0.5, 3, 0.045), hide);
      bol2.position.set(sx + o, 0.44, 0.16); cabin.add(bol2); }
    for (const vx of [-0.62, -0.2, 0.2, 0.62]) { const vent = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.045, 0.02, 2, 0.01), trim);
      vent.position.set(vx, 0.92, 0.765); vent.rotation.x = -0.16; cabin.add(vent); }
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.3, 12), trim);
    column.position.set(0.38, 0.84, 0.84); column.rotation.x = Math.PI / 2 - 0.42; cabin.add(column);
    const hub2 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 20), trim);
    hub2.position.set(0.38, 0.88, 0.72); hub2.rotation.x = Math.PI / 2 - 0.42; cabin.add(hub2);
    for (const a of [0.5, 2.6, 4.7]) { const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.015), trim);
      sp2.position.set(0.38 + Math.sin(a) * 0.085, 0.88 + Math.cos(a) * 0.085, 0.72); sp2.rotation.z = -a; sp2.rotation.x = -0.42; cabin.add(sp2); } }
  let doorK = 0, door2K = 0, seen = false;
  /* someone sits in the car: the glass lets the eye through to them (still dark, as tinted glass is) and the cabin is drawn */
  const seers = new Set();
  function see(on, who = 'x') { if (on) seers.add(who); else seers.delete(who); on = seers.size > 0; if (on === seen) return; seen = on; glass.opacity = on ? 0.22 : 0.30; glass.needsUpdate = true; }
  function door2(k) { door2K = Math.max(0, Math.min(1, k)); const e = door2K * door2K * (3 - 2 * door2K); if (opts.lambo) { hinge2.rotation.z = 0.92 * e; hinge2.rotation.y = .16 * e; } else hinge2.rotation.y = DOOR.open * e; }
  /* 0 shut .. 1 wide open */
  function door(k) { doorK = Math.max(0, Math.min(1, k)); const e = doorK * doorK * (3 - 2 * doorK); if (opts.lambo) { hinge.rotation.z = -0.92 * e; hinge.rotation.y = -.16 * e; } else hinge.rotation.y = -DOOR.open * e; }

  /* what you would glimpse through the arches: a dark floor pan and the arch liners */
  const pan = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 4.2), trim); pan.position.y = 0.34; body.add(pan);
  /* brightwork: a fine line under the glass */
  const chrome = new THREE.MeshStandardMaterial({ color: 0x9da2a8, metalness: 1, roughness: 0.18 });
  const beltLine = (z0, z1) => { const pts = [], n = Math.max(6, Math.round((z1 - z0) * 21)); for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, s = section(z)[BELT_J + 1]; pts.push(new THREE.Vector3(s[0] + 0.004, s[1] + 0.002, z)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, 0.007, 6, false); };
  { const t2 = beltLine(-1.15, 1.18); t2.scale(-1, 1, 1); const m2 = new THREE.Mesh(t2, chrome.clone()); m2.material.side = THREE.BackSide;
    body.add(new THREE.Mesh(beltLine(-1.3, DOOR.z0), chrome), new THREE.Mesh(beltLine(DOOR.z1, 1.18), chrome), m2); }

  /* lights: a full-width white blade at the nose; at the tail only two
     separate, subtle tail-light pods (below) — no strip across the rear */
  const headMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.58, 0.62) });
  const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.03, 0.03) });
  /* number plates and the lower intake blade */
  const pc = document.createElement('canvas'); pc.width = 512; pc.height = 128; { const c = pc.getContext('2d'); c.fillStyle = '#e9e9e4'; c.fillRect(0, 0, 512, 128); c.strokeStyle = '#15171a'; c.lineWidth = 5; c.strokeRect(7, 7, 498, 114); c.fillStyle = '#15171a'; c.font = '600 62px "Helvetica Neue", Helvetica, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(opts.plate || 'MIND CURATOR', 256, 68, 460); }
  const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = env.aniso;
  const plate = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.5, metalness: 0 });
  const p1 = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.11, 0.012, 2, 0.005), plate); p1.position.set(0, 0.50, 2.41); body.add(p1);
  const p2 = p1.clone(); p2.position.set(0, 0.40, -2.43); p2.rotation.y = Math.PI; body.add(p2); /* v281 rear plate was hidden behind panel, unrotated */

  /* door mirrors: painted housing, glass face, stalk — hung on each door so they travel with it */
  const mirrorGlass = new THREE.MeshPhysicalMaterial({ color: 0x9fb4c0, metalness: 1, roughness: 0.03, envMapIntensity: 1.7 });
  for (const s of [-1, 1]) {
    const host = s > 0 ? hinge : hinge2, hp = s > 0 ? HP : HP2, put = (m) => { m.position.sub(hp); host.add(m); return m; };
    const housing = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.16, 0.30, 3, 0.04), paint); /* v280 readable mirrors */ /* v278: proper mirror, not oval pod */
    housing.position.set(s * (hw(1.02) + 0.09), 0.92, 1.02); housing.rotation.y = s * 0.1; housing.castShadow = true; put(housing);
    const face = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.125, 0.012, 2, 0.02), mirrorGlass);
    face.position.set(s * (hw(1.02) + 0.09), 0.92, 0.925); face.rotation.y = s * 0.1; put(face);
    const stalk = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.035, 0.055, 2, 0.012), trim);
    stalk.position.set(s * (hw(1.02) + 0.015), 0.865, 1.04); stalk.rotation.z = s * 0.32; put(stalk); }
  { const b = new THREE.Mesh(beltLine(DOOR.z0, DOOR.z1), chrome); b.position.copy(HP).negate(); hinge.add(b); }

  /* premium exterior details: segmented LED pods, intake, diffuser, spoiler,
     flush handles, chrome skirt lines, shark fin, charge port, B-pillars */
  const accent = new THREE.MeshStandardMaterial({ color: 0xff6a00, roughness: 0.4, metalness: 0.2, emissive: 0x903c00, emissiveIntensity: 0.35 });
  const RB = (w, h, d, r = 0.01) => new RoundedBoxGeometry(w, h, d, 2, r);
  for (const sx of [-1, 1]) {
    const housing = new THREE.Mesh(RB(0.68, 0.15, 0.07, 0.05), trim);
    housing.position.set(sx * 0.55, 0.60, 2.31); housing.rotation.y = -sx * 0.38; body.add(housing);
    const pod = new THREE.Mesh(RB(0.62, 0.10, 0.04, 0.035), headMat);
    pod.position.set(sx * 0.55, 0.60, 2.345); pod.rotation.y = -sx * 0.38; body.add(pod);
    for (let i = 0; i < 3; i++) { const proj = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.03, 20), headMat);
      proj.rotation.x = Math.PI / 2; proj.rotation.y = -sx * 0.38;
      proj.position.set(sx * (0.38 + i * 0.17), 0.60, 2.36 - i * 0.045); body.add(proj);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.006, 8, 24), chrome);
      ring2.position.copy(proj.position); ring2.rotation.y = -sx * 0.38; body.add(ring2); }
    for (let i = 0; i < 3; i++) { const tick = new THREE.Mesh(RB(0.035, 0.1, 0.02, 0.008), trim);
      tick.position.set(sx * (0.38 + i * 0.17), 0.60, 2.365 - i * 0.045); tick.rotation.y = -sx * 0.38; body.add(tick); }
    const drl = new THREE.Mesh(RB(0.60, 0.022, 0.02, 0.008), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 1.2, 1.25) }));
    drl.position.set(sx * 0.55, 0.665, 2.355); drl.rotation.y = -sx * 0.38; body.add(drl);
    const th = new THREE.Mesh(RB(0.78, 0.15, 0.08, 0.05), trim);
    th.position.set(sx * 0.52, 0.82, -2.32); th.rotation.y = sx * 0.36; body.add(th);
    const tp = new THREE.Mesh(RB(0.72, 0.10, 0.05, 0.035), tailMat);
    tp.position.set(sx * 0.52, 0.82, -2.375); /* v285 proud of housing, both sides equal */ tp.rotation.y = sx * 0.36; body.add(tp);
    for (let i = 0; i < 4; i++) { const lens = new THREE.Mesh(RB(0.11, 0.045, 0.018, 0.008), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.12, 0.08) }) /* v285 all lens segments equal red, no chrome outer */);
      lens.position.set(sx * (0.30 + i * 0.15), 0.835, -2.41 + i * 0.045); lens.rotation.y = sx * 0.36; body.add(lens); }
    for (let i = 0; i < 4; i++) { const seg = new THREE.Mesh(RB(0.018, 0.06, 0.02, 0.006), trim);
      seg.position.set(sx * (0.30 + i * 0.15), 0.82, -2.385 + i * 0.045); seg.rotation.y = sx * 0.36; body.add(seg); }
    const bp = new THREE.Mesh(RB(0.02, 0.36, 0.06, 0.008), trim);
    bp.position.set(sx * 0.66, 1.0, -0.18); bp.rotation.z = -sx * 0.16; body.add(bp);
    const skirt = (z0, z1) => { const pts = []; for (let i = 0; i <= 8; i++) { const z = z0 + (z1 - z0) * i / 8;
      pts.push(new THREE.Vector3(sx * (hw(z) + 0.004), 0.24, z)); }
      return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.011, 6, false), chrome); };
    body.add(skirt(0.98, 1.78), skirt(-1.78, -0.58));
    const hd = new THREE.Mesh(RB(0.018, 0.024, 0.19, 0.008), chrome);
    hd.position.set(sx * 0.94, 0.78, 0.02); if (sx > 0) { hd.position.sub(HP); hinge.add(hd); } else { hd.position.sub(HP2); hinge2.add(hd); }
  }
  { const honeyMat = new THREE.MeshStandardMaterial({ map: TX.honey, roughness: 0.6, metalness: 0.3, envMapIntensity: 0.6 });
    const intake = new THREE.Mesh(RB(1.28, 0.17, 0.05, 0.03), honeyMat);
    intake.position.set(0, 0.32, 2.33); intake.rotation.x = 0.22; body.add(intake);
    const diff = new THREE.Mesh(RB(1.36, 0.16, 0.08, 0.03), carbon);
    diff.position.set(0, 0.30, -2.34); diff.rotation.x = -0.15; body.add(diff);
    for (let i = -2; i <= 2; i++) { const fin = new THREE.Mesh(RB(0.02, 0.12, 0.09, 0.006), trim);
      fin.position.set(i * 0.26, 0.3, -2.36); body.add(fin); }
    /* v276: no spoiler/wing/fin at all — clean rear deck (proof: carbon table) */
    for (const sx of [-1, 1]) { const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.10, 24), chrome);
      ex.rotation.x = Math.PI / 2; ex.position.set(sx * 0.52, 0.32, -2.38); body.add(ex);
      const bore = new THREE.Mesh(new THREE.CircleGeometry(0.027, 24), trim);
      bore.position.set(sx * 0.52, 0.32, -2.432); bore.rotation.y = Math.PI; body.add(bore); }
    const rearPanel = new THREE.Mesh(RB(0.92, 0.14, 0.045, 0.03) /* v285 smaller */, new THREE.MeshStandardMaterial({ map: TX.honey, color: 0xc9ced4, roughness: 0.45, metalness: 0.45, envMapIntensity: 0.9 })); /* v285 lighter, not black slab */
    rearPanel.position.set(0, 0.54, -2.375); rearPanel.rotation.x = 0.1; body.add(rearPanel);
    const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.016, 24), chrome);
    badge.rotation.x = Math.PI / 2; badge.position.set(0, 0.86, -2.36); body.add(badge);
    const port = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.009, 8, 24), chrome);
    port.position.set(0.995, 0.74, -1.62); port.rotation.y = Math.PI / 2; body.add(port); }


  /* shut lines and character lines: the panel gaps a real car shows from ten metres.
     Thin dark tubes hugging the loft; door outlines ride on their hinges. */
  const gapMat = new THREE.MeshStandardMaterial({ color: 0x060708, roughness: 0.85, metalness: 0 });
  const line = (pts, r = 0.006) => new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(16, pts.length * 2), r, 5, false), gapMat);
  const flankPt = (sx, z, k, push = 0.004) => { const sec = section(z)[k]; return new THREE.Vector3(sx * (sec[0] + push), sec[1], z); };
  for (const sx of [-1, 1]) {
    const host = sx > 0 ? hinge : hinge2, hp = sx > 0 ? HP : HP2;
    const doorPts = [];
    for (let k = SPAN + 2; k <= 7 * SPAN; k += 3) doorPts.push(flankPt(sx, DOOR.z1 - 0.012, k));            /* front shut */
    for (let i = 1; i <= 8; i++) doorPts.push(flankPt(sx, DOOR.z1 - (DOOR.z1 - DOOR.z0) * i / 8, 7 * SPAN)); /* top shut */
    for (let k = 7 * SPAN; k >= SPAN + 2; k -= 3) doorPts.push(flankPt(sx, DOOR.z0 + 0.012, k));            /* rear shut */
    for (let i = 1; i < 8; i++) doorPts.push(flankPt(sx, DOOR.z0 + (DOOR.z1 - DOOR.z0) * i / 8, SPAN + 2)); /* sill shut */
    const dl = line(doorPts, 0.0055); dl.position.copy(hp).negate(); host.add(dl);
    /* shoulder crease, front wing to rear haunch, broken at the door so it travels */
    const crease = (z0, z1, onDoor) => { const pts = [];
      for (let i = 0; i <= 14; i++) { const z = z0 + (z1 - z0) * i / 14; pts.push(flankPt(sx, z, BELT_J - 2, 0.005)); }
      const m = line(pts, 0.007); m.material = chrome;
      if (onDoor) { m.position.copy(hp).negate(); host.add(m); } else body.add(m); };
    crease(1.02, 2.05, false); crease(DOOR.z0, DOOR.z1, true); crease(-2.02, -0.62, false);
    /* carbon rocker panel between the arches */
    const rocker = new THREE.Mesh(RB(0.05, 0.13, 1.78, 0.02), carbon);
    rocker.position.set(sx * 0.95, 0.21, 0); body.add(rocker);
    /* door card: armrest + speaker + pull, on the hinge */
    const card = new THREE.Mesh(new RoundedBoxGeometry(0.045, 0.42, 1.24, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.75, metalness: 0, normalMap: TX.leatherNor, normalScale: new THREE.Vector2(0.4, 0.4) }));
    card.position.set(sx * 0.82, 0.62, 0.35); card.position.sub(hp); host.add(card);
    const arm = new THREE.Mesh(RB(0.07, 0.05, 0.72, 0.02), card.material);
    arm.position.set(sx * 0.79, 0.78, 0.30); arm.position.sub(hp); host.add(arm);
  }
  /* bonnet shut lines and front/rear bumper seams */
  for (const sx of [-1, 1]) { const pts = [];
    for (let i = 0; i <= 12; i++) { const z = 1.18 + i / 12 * 1.12, sec = section(z)[6 * SPAN]; /* v278: bonnet shut lines at wings, not grey centre stripe */
      pts.push(new THREE.Vector3(sx * sec[0] * 0.96, sec[1] + 0.004, z)); }
    body.add(line(pts, 0.005)); }
  body.add(new THREE.Mesh(wrapLine(1.7, 2.43, 0.44, 30, 0.005, 0.004), gapMat));
  body.add(new THREE.Mesh(wrapLine(-1.7, -2.43, 0.50, 30, 0.005, 0.004), gapMat));
  /* windscreen header + rear glass frame lines */
  /* v278: windscreen header tube removed - read as sign/stripe */

  if (opts.lambo) { /* no body squash: v271 scale misaligned arches/wheels and flattened the cabin */
    for (const sx of [-1, 1]) { /* sculpted side intake behind the door: recessed scoop with paint slats, not a rectangle */
      const scoop = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 16), trim);
      scoop.scale.set(0.17, 0.3, 0.68); scoop.position.set(sx * 0.96, 0.64, -0.72) /* v282 proud of body hw~0.96, was buried */; /* v281 shaped intake, not oval */ scoop.rotation.x = 0.1; body.add(scoop);
      for (let i = 0; i < 3; i++) { const slat = new THREE.Mesh(RB(0.03, 0.035, 0.62 - i * 0.1, 0.012), paint);
        slat.position.set(sx * 1.02, 0.52 + i * 0.12, -0.74 + i * 0.03); slat.rotation.x = 0.1; body.add(slat); } } }
  /* taxi livery: checker band and lettering down both flanks, a roof sign that lights at night */
  let signMat = null;
  if (opts.taxi) {
    const lc = document.createElement('canvas'); lc.width = 1024; lc.height = 192;
    { const c = lc.getContext('2d'); c.clearRect(0, 0, 1024, 192);
      c.fillStyle = '#15161a'; c.font = '700 58px "Helvetica Neue", Helvetica, Arial, sans-serif'; c.textAlign = 'center';
      c.fillText('MIND CURATOR TAXI', 512, 66, 940);
      c.font = '600 34px "Helvetica Neue", Helvetica, Arial, sans-serif'; c.fillStyle = '#33363d';
      c.fillText('CITY RIDES \u00b7 TS 09 TX 0101', 512, 112, 900);
      for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#15161a' : '#f4f2ea'; c.fillRect(i * 32, 132 + j * 28, 32, 28); } }
    const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = env.aniso;
    const livery = new THREE.MeshStandardMaterial({ map: lt, transparent: true, roughness: 0.4, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.54), livery);
      p.position.set(sx * 0.965, 0.62, -0.12); p.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; body.add(p); }
    const sc = document.createElement('canvas'); sc.width = 512; sc.height = 160;
    { const c = sc.getContext('2d'); c.fillStyle = '#fff6d8'; c.fillRect(0, 0, 512, 160);
      c.strokeStyle = '#15161a'; c.lineWidth = 10; c.strokeRect(8, 8, 496, 144);
      c.fillStyle = '#15161a'; c.font = '800 92px "Helvetica Neue", Helvetica, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('TAXI', 256, 86); }
    const st2 = new THREE.CanvasTexture(sc); st2.colorSpace = THREE.SRGBColorSpace; st2.anisotropy = env.aniso;
    signMat = new THREE.MeshBasicMaterial({ map: st2 });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.26, 0.34),
      [trim, trim, trim, trim, signMat, signMat]);
    sign.position.set(0, 1.40, 0.08); sign.castShadow = true; body.add(sign);
    for (const sx of [-0.24, 0.24]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.08), trim); post.position.set(sx, 1.26, 0.08); body.add(post); }
  }

  /* wheels */
  const wg = wheelGeometry();
  const rubber = new THREE.MeshStandardMaterial({ map: TX.treadMap, normalMap: TX.treadNor, normalScale: new THREE.Vector2(0.16, 0.16), roughness: 0.92, metalness: 0, envMapIntensity: 0.35 });
  const alloy = new THREE.MeshStandardMaterial({ color: opts.lambo ? 0x8b929c : 0x9aa1a9, roughness: 0.28, metalness: 0.95, envMapIntensity: 1.1 });
  const iron = new THREE.MeshStandardMaterial({ map: TX.discMap, roughness: 0.42, metalness: 0.9, envMapIntensity: 0.8 });
  const liner = new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.95, metalness: 0, side: THREE.BackSide });
  const wheels = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const steer = new THREE.Group(); steer.position.set(sx * TRACK, WR, sz * WB); car.add(steer);
    const flip = new THREE.Group(); flip.rotation.y = sx > 0 ? 0 : Math.PI; steer.add(flip);
    const spin = new THREE.Group(); flip.add(spin);
    const t = new THREE.Mesh(wg.tyre, rubber); t.castShadow = true; spin.add(t, new THREE.Mesh(wg.rim, alloy), new THREE.Mesh(wg.disc, iron));
    const cal = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.15, 0.08, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xff6a00, roughness: 0.45, metalness: 0.2 }));
    cal.position.set(0.045, 0.1, 0.12); flip.add(cal);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.014, 24), trim);
    cap.rotation.z = -Math.PI / 2; cap.position.set(0.132, 0, 0); spin.add(cap);
    const sideRing = new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.007, 6, 40), rubber);
    sideRing.rotation.y = Math.PI / 2; sideRing.position.set(0.13, 0, 0); spin.add(sideRing);
    const lg = new THREE.CylinderGeometry(ARCH - 0.004, ARCH - 0.004, 0.36, 40, 1, true, 0, Math.PI); lg.rotateZ(Math.PI / 2);
    const l = new THREE.Mesh(lg, liner); l.position.set(sx * (TRACK - 0.07), WR, sz * WB); body.add(l);
    wheels.push({ steer, spin, front: sz > 0, dir: sx });
  }

  /* soft contact shadow, so the car sits on the road even where the shadow map is coarse */
  { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), gr = c.createRadialGradient(64, 64, 6, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,0.68)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.68)'); gr.addColorStop(0.82, 'rgba(0,0,0,0.3)'); /* v285 alpha .68: v284 trapezoid sank wheels */ gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 5.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, depthTest: false, opacity: 1, toneMapped: false, side: THREE.DoubleSide }));
    sh.name = 'blob-car'; sh.rotation.x = -Math.PI / 2; sh.position.y = 0.04; sh.renderOrder = 3; sh.frustumCulled = false; sh.userData.ghost = true; car.add(sh); car.userData.blob = sh; /* v283: unculled DoubleSide, margin past 2.02x4.8 body */ }

  /* cabin detail only draws near the car (or with someone in it): far away the glass reads on its own */
  if (env.pre) { const _wp = new THREE.Vector3(); env.pre.push((camera) => {
    car.getWorldPosition(_wp); cabin.visible = seen || doorK > 0.002 || door2K > 0.002 || camera.position.distanceTo(_wp) < 34;
    const bl = car.userData.blob; if (bl && env.sun) { const dx = env.sun.position.x - env.sun.target.position.x, dz = env.sun.position.z - env.sun.target.position.z, dl = Math.hypot(dx, dz) || 1, ox = -dx / dl * 0.15, oz = -dz / dl * 0.15, th = car.rotation.y; bl.position.x = Math.cos(th) * ox - Math.sin(th) * oz; bl.position.z = Math.sin(th) * ox + Math.cos(th) * oz; } }); } /* v285 blob centred, 0.15 sun-opposite only */
  const HEAD_ON = new THREE.Color(2.1, 2.2, 2.4), HEAD_OFF = new THREE.Color(0.55, 0.58, 0.62), TAIL_RUN = new THREE.Color(0.55, 0.03, 0.02), TAIL_BRAKE = new THREE.Color(1.6, 0.07, 0.04), TAIL_OFF = new THREE.Color(0.75, 0.05, 0.04) /* v285 equal brighter off-state */;
  let lit = 0;
  /* per frame: lights on/off, brake, steering angle, wheel spin, body pitch and roll */
  function pose(o, dt) {
    lit += ((o.lights ? 1 : 0) - lit) * Math.min(1, dt * 3);
    headMat.color.copy(HEAD_OFF).lerp(HEAD_ON, lit);
    if (signMat) signMat.color.setScalar(0.82 + lit * 1.5);
    tailMat.color.copy(TAIL_OFF).lerp(o.brake ? TAIL_BRAKE : TAIL_RUN, o.brake ? Math.max(lit, 0.85) : lit);
    for (const w of wheels) { if (w.front) w.steer.rotation.y = o.steer; w.spin.rotation.x = o.spin * w.dir; }
    body.rotation.x = o.pitch; body.rotation.z = o.roll; body.position.y = o.heave;
  }
  return { group: car, blob: car.userData.blob, pose, door, door2, see, get doorOpen() { return doorK; }, length: Z1 - Z0, wheelR: WR };
}
