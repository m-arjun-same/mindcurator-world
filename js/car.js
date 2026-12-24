/* Mind Curator World — the car. One modern fastback, modelled in code as a single smooth lofted skin
   (about 30k triangles) with clear-coated paint, a dark glass canopy, alloy wheels, LED headlights and working tail lights.
   Local axes: +z forward, +y up, +x left-to-right across the car. Origin on the ground under the centre. */
import * as THREE from 'three';
import { merge as mergeGeometries } from './env.js?v=237';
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
const Z0 = -2.36, Z1 = 2.36, WB = 1.43, WR = 0.34, TRACK = 0.815, ARCH = 0.405;
const K = (a) => curve(a);
const hw = K([[-2.40, 0.30], [-2.36, 0.56], [-2.26, 0.80], [-1.9, 0.905], [-1.3, 0.95], [-0.5, 0.96], [0.3, 0.96], [0.95, 0.95], [1.5, 0.93], [2.0, 0.875], [2.26, 0.77], [2.36, 0.56], [2.40, 0.30]]);
const yf = K([[-2.40, 0.50], [-2.36, 0.44], [-2.26, 0.31], [-1.9, 0.23], [-1.3, 0.20], [-0.5, 0.19], [0.3, 0.19], [0.95, 0.20], [1.5, 0.21], [2.0, 0.24], [2.26, 0.30], [2.36, 0.40], [2.40, 0.47]]);
const yb = K([[-2.40, 0.74], [-2.36, 0.83], [-2.26, 0.93], [-1.9, 0.985], [-1.3, 0.99], [-0.5, 0.965], [0.3, 0.935], [0.95, 0.905], [1.5, 0.845], [2.0, 0.765], [2.26, 0.70], [2.36, 0.63], [2.40, 0.57]]);
const yr = K([[-2.40, 0.76], [-2.36, 0.86], [-2.26, 0.985], [-1.95, 1.05], [-1.3, 1.25], [-0.55, 1.405], [0.2, 1.40], [0.62, 1.22], [1.0, 1.0], [1.5, 0.925], [2.0, 0.83], [2.26, 0.75], [2.36, 0.665], [2.40, 0.59]]);
const rw = K([[-2.40, 0.2], [-2.36, 0.42], [-2.26, 0.62], [-1.9, 0.66], [-1.3, 0.61], [-0.5, 0.59], [0.3, 0.60], [0.95, 0.72], [1.5, 0.72], [2.0, 0.68], [2.26, 0.58], [2.36, 0.42], [2.40, 0.2]]);

/* right half of one cross-section, from the bottom centre round to the top centre */
const DOOR = { z0: -0.5, z1: 0.9, open: 1.12 };
const SPAN = 6, CTRL = 10, HALF = (CTRL - 1) * SPAN + 1, BELT_J = 5 * SPAN;   // control point 5 is the belt line
function section(z) {
  const w = hw(z), f = yf(z), b = Math.max(yb(z), f + 0.12), r = Math.max(yr(z), b + 0.02), tw = Math.min(rw(z), w * 0.9), re = b + (r - b) * 0.9;
  const c = [[0, f], [w * 0.74, f], [w * 0.965, f + 0.11], [w, (f + b) * 0.5 + 0.04], [w * 0.988, b - 0.05], [w * 0.945, b], [tw + (w * 0.945 - tw) * 0.2, b + (re - b) * 0.78], [tw, re], [tw * 0.5, r - 0.008 - (r - re) * 0.2], [0, r]];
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
  const NS = 150, ring = (HALF - 1) * 2, pos = [], inArch = [], zs = [];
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
      pos.push(x, y, zz); inArch.push(hit);
    }
  }
  const paint = [], glass = [], trim = [], dPaint = [], dGlass = [], pPaint = [], pGlass = [];
  const ZG0 = -1.93, ZG1 = 0.99;
  for (let s = 0; s < NS; s++) for (let j = 0; j < ring; j++) {
    const a = s * ring + j, b = s * ring + (j + 1) % ring, c = (s + 1) * ring + (j + 1) % ring, d = (s + 1) * ring + j;
    if (inArch[a] && inArch[b] && inArch[c] && inArch[d]) continue;
    const k = Math.min(j < HALF ? j : ring - j, (j + 1) % ring < HALF ? (j + 1) % ring : ring - (j + 1) % ring), zm = (zs[s] + zs[s + 1]) / 2;
    const isGlass = k >= BELT_J + 1 && zm > ZG0 && zm < ZG1, low = k < SPAN + 2 || zm > Z1 - 0.03 || zm < Z0 + 0.03;
    /* the driver's door: the left flank from the sill to the roof rail, between the pillars. It is its own panel, hung on a hinge. */
    const isDoor = j + 1 < HALF && k >= SPAN + 2 && k < 7 * SPAN && zm > DOOR.z0 && zm < DOOR.z1;
    /* and the passenger's, the same panel on the other flank */
    const isDoor2 = j >= ring - HALF + 1 && k >= SPAN + 2 && k < 7 * SPAN && zm > DOOR.z0 && zm < DOOR.z1;
    (isDoor ? (isGlass ? dGlass : dPaint) : isDoor2 ? (isGlass ? pGlass : pPaint) : isGlass ? glass : low ? trim : paint).push(a, b, c, a, c, d);
  }
  /* close the two ends */
  for (const s of [0, NS]) { const ci = pos.length / 3; let cy = 0; for (let j = 0; j < ring; j++) cy += pos[(s * ring + j) * 3 + 1]; pos.push(0, cy / ring, zs[s]); inArch.push(0); for (let j = 0; j < ring; j++) { const a = s * ring + j, b = s * ring + (j + 1) % ring; if (s === 0) trim.push(ci, b, a); else trim.push(ci, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(paint.concat(glass, trim)); g.addGroup(0, paint.length, 0); g.addGroup(paint.length, glass.length, 1); g.addGroup(paint.length + glass.length, trim.length, 2);
  /* shade the whole skin as one surface first, so the door's edges carry the same normals as the body beside them */
  const all = new THREE.BufferGeometry(); all.setAttribute('position', g.attributes.position); all.setIndex(paint.concat(glass, trim, dPaint, dGlass, pPaint, pGlass)); all.computeVertexNormals(); g.setAttribute('normal', all.attributes.normal);
  const door = new THREE.BufferGeometry(); door.setAttribute('position', g.attributes.position); door.setAttribute('normal', g.attributes.normal);
  door.setIndex(dPaint.concat(dGlass)); door.addGroup(0, dPaint.length, 0); door.addGroup(dPaint.length, dGlass.length, 1);
  const door2 = new THREE.BufferGeometry(); door2.setAttribute('position', g.attributes.position); door2.setAttribute('normal', g.attributes.normal);
  door2.setIndex(pPaint.concat(pGlass)); door2.addGroup(0, pPaint.length, 0); door2.addGroup(pPaint.length, pGlass.length, 1);
  /* the lining of the cabin: the shell from inside, without its glass, so that whoever sits in the car is seen through the windows */
  const tub = new THREE.BufferGeometry(); tub.setAttribute('position', g.attributes.position); tub.setAttribute('normal', g.attributes.normal); tub.setIndex(paint.concat(trim, dPaint, pPaint));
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
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(all, false, 'centripetal'), 96, radius, 8, false);
}

function wheelGeometry() {
  const lathe = (pts, seg) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); g.rotateZ(-Math.PI / 2); return g; };
  const prof = [[0.232, -0.118], [0.262, -0.126], [0.3, -0.128], [0.322, -0.118], [0.335, -0.098], [0.34, -0.07], [0.34, 0.07], [0.335, 0.098], [0.322, 0.118], [0.3, 0.128], [0.262, 0.126], [0.232, 0.118]];
  const smooth = new THREE.SplineCurve(prof.map(p => new THREE.Vector2(p[0], p[1]))).getPoints(40).map(p => [p.x, p.y]);
  const tyre = lathe(smooth, 64);
  const barrel = lathe([[0.232, -0.12], [0.222, -0.105], [0.214, 0.06], [0.224, 0.112], [0.236, 0.12]], 64);
  const rimParts = [barrel];
  const hub = new THREE.CylinderGeometry(0.058, 0.066, 0.05, 32); hub.rotateZ(-Math.PI / 2); hub.translate(0.1, 0, 0); rimParts.push(hub);
  for (let i = 0; i < 5; i++) for (const o of [-0.16, 0.16]) {
    const sp = new RoundedBoxGeometry(0.022, 0.2, 0.026, 2, 0.008); sp.translate(0.092, 0.128, 0); sp.rotateX(o * 0.9); sp.rotateX(i / 5 * Math.PI * 2); rimParts.push(sp);
  }
  const lip = new THREE.TorusGeometry(0.229, 0.009, 8, 64); lip.rotateY(Math.PI / 2); lip.translate(0.118, 0, 0); rimParts.push(lip);
  const disc = new THREE.CylinderGeometry(0.168, 0.168, 0.022, 48); disc.rotateZ(-Math.PI / 2); disc.translate(0.02, 0, 0);
  const prep = (g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; };
  return { tyre: prep(tyre), rim: mergeGeometries(rimParts.map(prep), false), disc: prep(disc) };
}

export function buildCar(env, opts = {}) {
  const car = new THREE.Group(), body = new THREE.Group(); car.add(body);
  const paint = new THREE.MeshPhysicalMaterial({ color: opts.color != null ? opts.color : 0x10151d, metalness: 0.9, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 0.22, iridescenceIOR: 1.3, envMapIntensity: 1.3 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x05090e, metalness: 0.2, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.015, envMapIntensity: 1.6 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x08090a, metalness: 0.2, roughness: 0.55 });
  const geo = bodyGeometry(), skin = new THREE.Mesh(geo.body, [paint, glass, trim]); skin.castShadow = true; body.add(skin);
  /* the driver's door, hinged at its front edge, with a lined inner face */
  const hinge = new THREE.Group(), HP = new THREE.Vector3(hw(DOOR.z1) * 0.985, 0.6, DOOR.z1); hinge.position.copy(HP); body.add(hinge);
  const lining = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.7, metalness: 0, side: THREE.BackSide });
  { const d = new THREE.Mesh(geo.door, [paint, glass]); d.position.copy(HP).negate(); d.castShadow = true; hinge.add(d);
    const di = new THREE.Mesh(geo.door, [lining, lining]); di.position.copy(d.position); hinge.add(di); }
  const hinge2 = new THREE.Group(), HP2 = new THREE.Vector3(-HP.x, HP.y, HP.z); hinge2.position.copy(HP2); body.add(hinge2);
  { const d = new THREE.Mesh(geo.door2, [paint, glass]); d.position.copy(HP2).negate(); d.castShadow = true; hinge2.add(d);
    const di = new THREE.Mesh(geo.door2, [lining, lining]); di.position.copy(d.position); hinge2.add(di); }
  /* the cabin, seen only while the door is open: the inside of the shell, two seats, the wheel and the dash */
  const cabin = new THREE.Group(); cabin.visible = false; body.add(cabin);
  { const tub = new THREE.Mesh(geo.tub, lining); tub.scale.setScalar(0.985); tub.position.y = 0.011; cabin.add(tub);
    const hide = new THREE.MeshStandardMaterial({ color: 0x2a2623, roughness: 0.62, metalness: 0 }), parts = [];
    for (const sx of [0.38, -0.38]) { const a = new RoundedBoxGeometry(0.5, 0.16, 0.52, 3, 0.05); a.translate(sx, 0.4, -0.12); parts.push(a);
      const b = new RoundedBoxGeometry(0.48, 0.66, 0.13, 3, 0.05); b.rotateX(-0.22); b.translate(sx, 0.76, -0.47); parts.push(b);
      const h = new RoundedBoxGeometry(0.26, 0.2, 0.1, 3, 0.04); h.rotateX(-0.22); h.translate(sx, 1.16, -0.56); parts.push(h); }
    { const c = new RoundedBoxGeometry(0.2, 0.22, 1.0, 3, 0.04); c.translate(0, 0.36, 0.05); parts.push(c); const d = new RoundedBoxGeometry(1.7, 0.3, 0.34, 3, 0.08); d.translate(0, 0.82, 0.74); parts.push(d); }
    const sm = new THREE.Mesh(mergeGeometries(parts.map((q) => (q.index ? q.toNonIndexed() : q)), false), hide); cabin.add(sm);
    const wh = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.017, 10, 40), trim); wh.position.set(0.38, 0.9, 0.5); wh.rotation.x = -0.42; cabin.add(wh);
    /* premium cabin: Sample D dash screen, orange ambient strip, stitched seats, rear bench */
    const sc2 = document.createElement('canvas'); sc2.width = 512; sc2.height = 288; { const c = sc2.getContext('2d');
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, 512, 288); c.fillStyle = '#ff6a00'; c.fillRect(36, 34, 120, 10);
      c.fillStyle = '#111111'; c.font = '700 54px Helvetica, Arial, sans-serif'; c.fillText('Mind Curator', 36, 112);
      c.fillStyle = '#d8d8d8'; for (let i = 0; i < 3; i++) c.fillRect(36, 150 + i * 42, 300 - i * 60, 18);
      c.fillStyle = '#ff6a00'; c.beginPath(); c.arc(430, 190, 44, 0, 7); c.fill(); }
    const st3 = new THREE.CanvasTexture(sc2); st3.colorSpace = THREE.SRGBColorSpace; st3.anisotropy = env.aniso;
    const scr = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.36, 0.02, 2, 0.01),
      [trim, trim, trim, trim, trim, new THREE.MeshBasicMaterial({ map: st3 })]);
    scr.position.set(0, 1.0, 0.62); scr.rotation.x = -0.16; scr.rotation.y = Math.PI; cabin.add(scr);
    const amb = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.014, 0.014), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.75, 0.08) }));
    amb.position.set(0, 0.9, 0.56); cabin.add(amb);
    const stitch = new THREE.MeshStandardMaterial({ color: 0xc98a4b, roughness: 0.7 });
    for (const sx of [0.38, -0.38]) for (const o of [-0.16, 0.16]) {
      const ln = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.56, 0.012), stitch);
      ln.position.set(sx + o, 0.78, -0.395); ln.rotation.x = -0.22; cabin.add(ln); }
    const bench = new THREE.Mesh(new RoundedBoxGeometry(1.25, 0.16, 0.5, 3, 0.05), hide); bench.position.set(0, 0.42, -1.05); cabin.add(bench);
    const benchB = new THREE.Mesh(new RoundedBoxGeometry(1.25, 0.6, 0.13, 3, 0.05), hide); benchB.position.set(0, 0.78, -1.32); benchB.rotation.x = -0.2; cabin.add(benchB);
    const hub2 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 20), trim);
    hub2.position.set(0.38, 0.9, 0.5); hub2.rotation.x = Math.PI / 2 - 0.42; cabin.add(hub2);
    for (const a of [0.5, 2.6, 4.7]) { const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.015), trim);
      sp2.position.set(0.38 + Math.sin(a) * 0.085, 0.9 + Math.cos(a) * 0.085, 0.5); sp2.rotation.z = -a; sp2.rotation.x = -0.42; cabin.add(sp2); } }
  let doorK = 0, door2K = 0, seen = false;
  /* someone sits in the car: the glass lets the eye through to them (still dark, as tinted glass is) and the cabin is drawn */
  const seers = new Set();
  function see(on, who = 'x') { if (on) seers.add(who); else seers.delete(who); on = seers.size > 0; if (on === seen) return; seen = on; glass.transparent = on; glass.opacity = on ? 0.5 : 1; glass.depthWrite = !on; glass.needsUpdate = true; cabin.visible = seen || doorK > 0.002 || door2K > 0.002; }
  function door2(k) { door2K = Math.max(0, Math.min(1, k)); const e = door2K * door2K * (3 - 2 * door2K); if (opts.lambo) { hinge2.rotation.z = 1.18 * e; hinge2.rotation.y = .28 * e; } else hinge2.rotation.y = DOOR.open * e; cabin.visible = seen || doorK > 0.002 || door2K > 0.002; }
  /* 0 shut .. 1 wide open */
  function door(k) { doorK = Math.max(0, Math.min(1, k)); const e = doorK * doorK * (3 - 2 * doorK); if (opts.lambo) { hinge.rotation.z = -1.18 * e; hinge.rotation.y = -.28 * e; } else hinge.rotation.y = -DOOR.open * e; cabin.visible = seen || doorK > 0.002 || door2K > 0.002; }

  /* what you would glimpse through the arches: a dark floor pan and the arch liners */
  const pan = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 4.2), trim); pan.position.y = 0.34; body.add(pan);
  /* brightwork: a fine line under the glass */
  const chrome = new THREE.MeshStandardMaterial({ color: 0x9da2a8, metalness: 1, roughness: 0.18 });
  const beltLine = (z0, z1) => { const pts = [], n = Math.max(6, Math.round((z1 - z0) * 21)); for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, s = section(z)[BELT_J + 1]; pts.push(new THREE.Vector3(s[0] + 0.004, s[1] + 0.002, z)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, 0.007, 6, false); };
  { const t2 = beltLine(-1.9, 0.96); t2.scale(-1, 1, 1); const m2 = new THREE.Mesh(t2, chrome.clone()); m2.material.side = THREE.BackSide;
    body.add(new THREE.Mesh(beltLine(-1.9, DOOR.z0), chrome), new THREE.Mesh(beltLine(DOOR.z1, 0.96), chrome), m2); }

  /* lights: a full-width white blade at the nose; at the tail only two
     separate, subtle tail-light pods (below) — no strip across the rear */
  const headMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.26, 0.28) });
  const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.22, 0.01, 0.01) });
  body.add(new THREE.Mesh(wrapLine(1.86, 2.385, 0.672, 34, 0.013, 0.006), headMat));
  /* number plates and the lower intake blade */
  const pc = document.createElement('canvas'); pc.width = 512; pc.height = 128; { const c = pc.getContext('2d'); c.fillStyle = '#e9e9e4'; c.fillRect(0, 0, 512, 128); c.strokeStyle = '#15171a'; c.lineWidth = 5; c.strokeRect(7, 7, 498, 114); c.fillStyle = '#15171a'; c.font = '600 62px "Helvetica Neue", Helvetica, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(opts.plate || 'MIND CURATOR', 256, 68, 460); }
  const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = env.aniso;
  const plate = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.5, metalness: 0 });
  const p1 = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.11, 0.012, 2, 0.005), plate); p1.position.set(0, 0.52, 2.402); body.add(p1);
  const p2 = p1.clone(); p2.position.set(0, 0.6, -2.402); body.add(p2);

  /* door mirrors */
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 16), paint); m.scale.set(0.62, 0.52, 1.15); m.position.set(s * (hw(0.78) + 0.07), 1.0, 0.78); m.castShadow = true; const host = s > 0 ? hinge : body; if (s > 0) m.position.sub(HP); host.add(m);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.12, 8), trim); st.rotation.z = s * 1.2; st.position.set(s * (hw(0.78) + 0.0), 0.965, 0.78); if (s > 0) st.position.sub(HP); host.add(st); }
  { const b = new THREE.Mesh(beltLine(DOOR.z0, DOOR.z1), chrome); b.position.copy(HP).negate(); hinge.add(b); }

  /* premium exterior details: segmented LED pods, intake, diffuser, spoiler,
     flush handles, chrome skirt lines, shark fin, charge port, B-pillars */
  const accent = new THREE.MeshStandardMaterial({ color: 0xff6a00, roughness: 0.4, metalness: 0.2, emissive: 0x903c00, emissiveIntensity: 0.35 });
  const RB = (w, h, d, r = 0.01) => new RoundedBoxGeometry(w, h, d, 2, r);
  for (const sx of [-1, 1]) {
    const pod = new THREE.Mesh(RB(0.54, 0.085, 0.06, 0.03), headMat);
    pod.position.set(sx * 0.56, 0.68, 2.29); pod.rotation.y = -sx * 0.38; body.add(pod);
    for (let i = 0; i < 3; i++) { const tick = new THREE.Mesh(RB(0.035, 0.1, 0.02, 0.008), trim);
      tick.position.set(sx * (0.42 + i * 0.15), 0.68, 2.335 - i * 0.045); tick.rotation.y = -sx * 0.38; body.add(tick); }
    const tp = new THREE.Mesh(RB(0.44, 0.055, 0.045, 0.02), tailMat);
    tp.position.set(sx * 0.58, 0.875, -2.3); tp.rotation.y = sx * 0.36; body.add(tp);
    const bp = new THREE.Mesh(RB(0.02, 0.44, 0.075, 0.008), trim);
    bp.position.set(sx * 0.735, 1.16, -0.08); bp.rotation.z = -sx * 0.16; body.add(bp);
    const skirt = (z0, z1) => { const pts = []; for (let i = 0; i <= 8; i++) { const z = z0 + (z1 - z0) * i / 8;
      pts.push(new THREE.Vector3(sx * (hw(z) + 0.004), 0.27, z)); }
      return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.011, 6, false), chrome); };
    body.add(skirt(0.98, 1.78), skirt(-1.78, -0.58));
    const hd = new THREE.Mesh(RB(0.018, 0.024, 0.19, 0.008), chrome);
    hd.position.set(sx * 0.958, 0.885, -0.28); if (sx > 0) { hd.position.sub(HP); hinge.add(hd); } else body.add(hd);
  }
  { const intake = new THREE.Mesh(RB(1.28, 0.17, 0.05, 0.03), trim);
    intake.position.set(0, 0.35, 2.35); intake.rotation.x = 0.18; body.add(intake);
    for (let i = -2; i <= 2; i++) { const fin = new THREE.Mesh(RB(0.025, 0.13, 0.03, 0.008), chrome);
      fin.position.set(i * 0.24, 0.35, 2.375); fin.rotation.x = 0.18; body.add(fin); }
    const diff = new THREE.Mesh(RB(1.32, 0.15, 0.07, 0.03), trim);
    diff.position.set(0, 0.31, -2.33); diff.rotation.x = -0.15; body.add(diff);
    for (let i = -2; i <= 2; i++) { const fin = new THREE.Mesh(RB(0.02, 0.12, 0.09, 0.006), trim);
      fin.position.set(i * 0.26, 0.3, -2.36); body.add(fin); }
    const lip2 = new THREE.Mesh(RB(1.18, 0.032, 0.17, 0.012), paint);
    lip2.position.set(0, 0.995, -2.16); lip2.rotation.x = -0.16; lip2.castShadow = true; body.add(lip2);
    const fin2 = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 12), paint);
    fin2.scale.set(0.45, 1, 1.9); fin2.position.set(0, 1.45, -0.92); body.add(fin2);
    const port = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.009, 8, 24), chrome);
    port.position.set(0.952, 0.79, -1.52); port.rotation.y = Math.PI / 2; body.add(port); }

  if (opts.lambo) { body.scale.set(1.07, .88, 1.03);
    for (const sx of [-1, 1]) { /* Y-shaped LED headlights + side intakes */
      const y1 = new THREE.Mesh(RB(.07,.34,.05,.02), headMat); y1.position.set(sx*.58,.66,2.34); y1.rotation.z=sx*.5; body.add(y1);
      const y2 = new THREE.Mesh(RB(.07,.3,.05,.02), headMat); y2.position.set(sx*.72,.62,2.3); y2.rotation.z=-sx*.55; body.add(y2);
      const intake2 = new THREE.Mesh(RB(.08,.42,1.05,.03), trim); intake2.position.set(sx*.99,.62,-.95); body.add(intake2);
      const wingPost = new THREE.Mesh(RB(.07,.42,.12,.02), trim); wingPost.position.set(sx*.62,1.02,-2.18); body.add(wingPost); }
    const wing = new THREE.Mesh(RB(1.95,.06,.48,.02), trim); wing.position.set(0,1.26,-2.24); wing.rotation.x=-.12; wing.castShadow=true; body.add(wing);
    const splitter = new THREE.Mesh(RB(1.9,.07,.5,.02), trim); splitter.position.set(0,.2,2.32); body.add(splitter);
    const diffuser = new THREE.Mesh(RB(1.75,.24,.12,.03), trim); diffuser.position.set(0,.3,-2.42); body.add(diffuser);
    for (const sx of [-.28,.28]) { const ex = new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.18,18), chrome); ex.rotation.x=Math.PI/2; ex.position.set(sx,.42,-2.48); body.add(ex); } }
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
      p.position.set(sx * 0.968, 0.66, -0.12); p.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; body.add(p); }
    const sc = document.createElement('canvas'); sc.width = 512; sc.height = 160;
    { const c = sc.getContext('2d'); c.fillStyle = '#fff6d8'; c.fillRect(0, 0, 512, 160);
      c.strokeStyle = '#15161a'; c.lineWidth = 10; c.strokeRect(8, 8, 496, 144);
      c.fillStyle = '#15161a'; c.font = '800 92px "Helvetica Neue", Helvetica, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('TAXI', 256, 86); }
    const st2 = new THREE.CanvasTexture(sc); st2.colorSpace = THREE.SRGBColorSpace; st2.anisotropy = env.aniso;
    signMat = new THREE.MeshBasicMaterial({ map: st2 });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.26, 0.34),
      [trim, trim, trim, trim, signMat, signMat]);
    sign.position.set(0, 1.56, -0.28); sign.castShadow = true; body.add(sign);
    for (const sx of [-0.24, 0.24]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.08), trim); post.position.set(sx, 1.4, -0.28); body.add(post); }
  }

  /* wheels */
  const wg = wheelGeometry();
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.88, metalness: 0 });
  const alloy = new THREE.MeshStandardMaterial({ color: opts.lambo ? 0x17181c : 0x9299a2, roughness: 0.17, metalness: 1 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x5a5d61, roughness: 0.4, metalness: 1 });
  const liner = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.95, metalness: 0, side: THREE.BackSide });
  const wheels = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const steer = new THREE.Group(); steer.position.set(sx * TRACK, WR, sz * WB); car.add(steer);
    const flip = new THREE.Group(); flip.rotation.y = sx > 0 ? 0 : Math.PI; steer.add(flip);
    const spin = new THREE.Group(); flip.add(spin);
    const t = new THREE.Mesh(wg.tyre, rubber); t.castShadow = true; spin.add(t, new THREE.Mesh(wg.rim, alloy), new THREE.Mesh(wg.disc, iron));
    const cal = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.15, 0.08, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xff6a00, roughness: 0.45, metalness: 0.2 }));
    cal.position.set(0.045, 0.1, 0.12); flip.add(cal);
    const lg = new THREE.CylinderGeometry(ARCH - 0.004, ARCH - 0.004, 0.36, 40, 1, true, 0, Math.PI); lg.rotateZ(Math.PI / 2);
    const l = new THREE.Mesh(lg, liner); l.position.set(sx * (TRACK - 0.07), WR, sz * WB); body.add(l);
    wheels.push({ steer, spin, front: sz > 0, dir: sx });
  }

  /* soft contact shadow, so the car sits on the road even where the shadow map is coarse */
  { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), gr = c.createRadialGradient(64, 64, 6, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 5.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, opacity: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.022; car.add(sh); }

  const HEAD_ON = new THREE.Color(3.2, 3.3, 3.6), HEAD_OFF = new THREE.Color(0.25, 0.26, 0.28), TAIL_RUN = new THREE.Color(0.8, 0.03, 0.02), TAIL_BRAKE = new THREE.Color(2.4, 0.08, 0.05), TAIL_OFF = new THREE.Color(0.22, 0.01, 0.01);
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
  return { group: car, pose, door, door2, see, get doorOpen() { return doorK; }, length: Z1 - Z0, wheelR: WR };
}
