/* Mind Curator World — traffic: signal heads at the three roundabout entries and the cars that obey them.
   Adapted from Slop New York's street signals, IDM traffic and pooled local simulation (MIT, mrdoob),
   rebuilt for our left-hand roundabout in WebGL. Paint, glass, tyre tread and plates are procedural
   canvas textures; nothing is downloaded. */
import * as THREE from 'three';
import { merge as mergeGeometries } from './env.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { solids } from './solids.js';
import { ARMS, signalState, idm, buildLoop, samplePath, distToStop } from './traffic-logic.js';

const ARM_TH = { S: 0, E: Math.PI / 2, W: -Math.PI / 2 };   // local +z = outbound, local x = -across
function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };

/* ---------- shared procedural textures ---------- */
function textures(env) {
  const R = rnd(1750);
  const tread = env.canvasTex(canvas(128, 64, (x, W, H) => {
    x.fillStyle = '#101012'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#1d1d20'; for (let i = 0; i < 8; i++) { x.save(); x.translate(i * 16 + 8, H / 2); x.rotate(0.5); x.fillRect(-3, -H / 2, 6, H); x.restore(); }
    x.fillStyle = 'rgba(0,0,0,0.85)'; x.fillRect(0, H * 0.3, W, 3); x.fillRect(0, H * 0.68, W, 3);
    for (let i = 0; i < 500; i++) { x.fillStyle = 'rgba(90,88,84,' + R() * 0.16 + ')'; x.fillRect(R() * W, R() * H, 1.5, 1.5); }
  }), true, 6, 1);
  const hub = env.canvasTex(canvas(256, 256, (x, W, H) => {
    const cx = W / 2, cy = H / 2, gr = x.createRadialGradient(cx, cy, 8, cx, cy, 126);
    gr.addColorStop(0, '#3a3d42'); gr.addColorStop(0.75, '#17181b'); gr.addColorStop(1, '#0c0d0f');
    x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, 127, 0, 7); x.fill();
    x.fillStyle = '#b9bec6';
    for (let i = 0; i < 5; i++) { x.save(); x.translate(cx, cy); x.rotate(i / 5 * Math.PI * 2);
      x.beginPath(); x.moveTo(-13, -18); x.lineTo(13, -18); x.lineTo(8, -112); x.lineTo(-8, -112); x.closePath(); x.fill(); x.restore(); }
    x.beginPath(); x.arc(cx, cy, 30, 0, 7); x.fillStyle = '#8f959e'; x.fill();
    x.beginPath(); x.arc(cx, cy, 15, 0, 7); x.fillStyle = '#2b2e33'; x.fill();
    x.strokeStyle = '#c9ced6'; x.lineWidth = 7; x.beginPath(); x.arc(cx, cy, 118, 0, 7); x.stroke();
  }), true, 1, 1);
  hub.wrapS = hub.wrapT = THREE.ClampToEdgeWrapping;
  const flake = env.canvasTex(canvas(256, 256, (x, W, H) => {
    x.fillStyle = '#808080'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) { const t = 96 + Math.round(R() * 64); x.fillStyle = 'rgb(' + t + ',' + t + ',' + t + ')'; x.fillRect(R() * W, R() * H, 1.3, 1.3); }
  }), false, 3, 3);
  const plate = (text) => { const t = env.canvasTex(canvas(512, 128, (x, W, H) => {
      x.fillStyle = '#eceee9'; x.fillRect(0, 0, W, H); x.strokeStyle = '#14161a'; x.lineWidth = 6; x.strokeRect(8, 8, W - 16, H - 16);
      x.fillStyle = '#1b3a8f'; x.fillRect(14, 14, 52, H - 28); x.fillStyle = '#fff'; x.font = '700 34px Arial'; x.textAlign = 'center'; x.fillText('IND', 40, 78);
      x.fillStyle = '#14161a'; x.font = '700 58px "Helvetica Neue", Arial, sans-serif'; x.fillText(text, 292, 84, 400);
    }), true, 1, 1); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
  const glow = env.canvasTex(canvas(128, 128, (x, W, H) => {
    const gr = x.createRadialGradient(64, 64, 2, 64, 64, 62);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.42)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
  }), true, 1, 1);
  glow.wrapS = glow.wrapT = THREE.ClampToEdgeWrapping;
  const shadow = env.canvasTex(canvas(128, 128, (x, W, H) => {
    const gr = x.createRadialGradient(64, 64, 6, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,0.72)'); gr.addColorStop(0.62, 'rgba(0,0,0,0.46)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
  }), true, 1, 1);
  shadow.wrapS = shadow.wrapT = THREE.ClampToEdgeWrapping;
  return { tread, hub, flake, plate, glow, shadow };
}

/* ---------- one ambient car: extruded profile body, glass cabin, detailed wheels and lenses ---------- */
const PAINTS = [0xd8d9db, 0x8f979f, 0x22262c, 0x7a1f1f, 0x1f3f6e, 0x2e5d4b, 0xb8b0a2, 0x4a4f57, 0x93392a, 0x274156, 0xc7c9cc, 0x5c4632];
const PLATES = ['TS 09 MC 1742', 'TS 07 AB 2210', 'AP 31 CD 9081', 'TS 09 EF 5517', 'KA 05 GH 3345', 'TS 08 JK 7782'];
function profileGeo(pts, width, bevel) {
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) { const p = pts[i], q = pts[i - 1]; sh.quadraticCurveTo(q[0], q[1], (q[0] + p[0]) / 2, (q[1] + p[1]) / 2); }
  sh.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.9, bevelSegments: 3, curveSegments: 10 });
  g.rotateY(Math.PI / 2); g.translate(-(width - bevel * 2) / 2 - bevel, 0, 0);   // length -> z (front +z is profile -x), width -> x
  g.scale(1, 1, -1); g.computeVertexNormals();
  return g;
}
function buildAmbientCar(env, T, kind, color, plateText) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.25, roughness: 0.34, roughnessMap: T.flake, clearcoat: 0.9, clearcoatRoughness: 0.06, envMapIntensity: 1.1 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0a1218, metalness: 0.3, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.4 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.6, metalness: 0.3 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xb9bec6, roughness: 0.2, metalness: 1 });
  const tall = kind === 'suv' ? 0.22 : kind === 'van' ? 0.34 : 0, len = kind === 'hatch' ? 0.88 : 1;
  const lower = profileGeo([[-2.28, 0.3], [-2.32, 0.58], [-2.14, 0.76], [-1.3, 0.84], [0.9, 0.84], [1.75, 0.78], [2.2, 0.62], [2.32, 0.46], [2.28, 0.3]], 1.84, 0.09);
  const shell = new THREE.Mesh(lower, paint); shell.castShadow = true; shell.scale.z = len; body.add(shell);
  const cabinPts = kind === 'van' ? [[-1.95, 0.8], [-1.9, 1.62], [-0.4, 1.68], [0.75, 1.62], [1.25, 0.84]]
    : kind === 'suv' ? [[-1.75, 0.8], [-1.55, 1.5], [-0.3, 1.58], [0.55, 1.5], [1.1, 0.84]]
    : kind === 'hatch' ? [[-1.55, 0.8], [-1.25, 1.34], [-0.2, 1.42], [0.5, 1.36], [1.05, 0.84]]
    : [[-1.45, 0.8], [-1.05, 1.34], [-0.15, 1.43], [0.55, 1.36], [1.12, 0.84]];
  const cabin = new THREE.Mesh(profileGeo(cabinPts, 1.62, 0.08), glass); cabin.castShadow = true; cabin.scale.z = len; body.add(cabin);
  const roofY = (kind === 'van' ? 1.68 : kind === 'suv' ? 1.58 : 1.43);
  const roof = new THREE.Mesh(new RoundedBoxGeometry(1.34, 0.055, (kind === 'van' ? 2.5 : kind === 'suv' ? 2.1 : 1.55) * len, 2, 0.025), paint);
  roof.position.set(0, roofY + 0.01, (kind === 'van' ? -0.55 : -0.28) * len); roof.castShadow = true; body.add(roof);
  if (kind === 'suv' || kind === 'van') for (const sx of [-0.55, 0.55]) { const rail = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.045, 1.9 * len, 2, 0.02), chrome); rail.position.set(sx, roofY + 0.07, -0.3 * len); body.add(rail); }
  /* grille, bumpers, crease, handles, mirrors */
  const grille = new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.2, 0.06, 2, 0.03), trim); grille.position.set(0, 0.55, 2.3 * len); body.add(grille);
  for (const z of [2.31, -2.31]) { const b = new THREE.Mesh(new RoundedBoxGeometry(1.78, 0.17, 0.09, 2, 0.04), trim); b.position.set(0, 0.34, z * len); body.add(b); }
  for (const sx of [-1, 1]) {
    const crease = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.028, 3.1 * len), chrome); crease.position.set(sx * 0.925, 0.72, -0.1); body.add(crease);
    for (const z of [-0.55, 0.45]) { const h = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.035, 0.2, 2, 0.015), trim); h.position.set(sx * 0.93, 0.88, z * len); body.add(h); }
    const mir = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 12), paint); mir.scale.set(0.55, 0.5, 1.05); mir.position.set(sx * 0.99, 1.02 + tall * 0.5, 0.82 * len); mir.castShadow = true; body.add(mir);
    const arch = new THREE.Mesh(new THREE.CircleGeometry(0.43, 28), new THREE.MeshBasicMaterial({ color: 0x060607 }));
    for (const z of [1.43, -1.43]) { const a = arch.clone(); a.position.set(sx * 0.918, 0.36, z * len); a.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; body.add(a); }
  }
  /* lenses: headlights with DRL blades, full-width tail bar */
  const headMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.32, 0.34, 0.36) });
  const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 0.02, 0.02) });
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.13, 0.07, 2, 0.03), headMat); hl.position.set(sx * 0.6, 0.7, 2.3 * len); hl.rotation.y = sx * -0.18; body.add(hl);
    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.11, 0.06, 2, 0.03), tailMat); tl.position.set(sx * 0.58, 0.74, -2.31 * len); body.add(tl);
  }
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.045, 0.04), tailMat); tailBar.position.set(0, 0.74, -2.32 * len); body.add(tailBar);
  const plateMat = new THREE.MeshStandardMaterial({ map: T.plate(plateText), roughness: 0.45, metalness: 0 });
  for (const [z, ry] of [[2.36, 0], [-2.36, Math.PI]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.13), plateMat); p.position.set(0, 0.47, z * len); p.rotation.y = ry; body.add(p); }
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.16, 14), chrome);
  exhaust.rotation.x = Math.PI / 2; exhaust.position.set(-0.62, 0.24, -2.34 * len); body.add(exhaust);
  /* wheels: treaded tyres, alloy faces */
  const tyreSide = new THREE.MeshStandardMaterial({ map: T.tread, roughness: 0.92, metalness: 0 });
  const hubMat = new THREE.MeshStandardMaterial({ map: T.hub, roughness: 0.32, metalness: 0.85 });
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 36); wheelGeo.rotateZ(Math.PI / 2);
  const wheels = [];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const steer = new THREE.Group(); steer.position.set(sx * 0.82, 0.34, sz * 1.43 * len); g.add(steer);
    const spin = new THREE.Group(); steer.add(spin);
    const w = new THREE.Mesh(wheelGeo, [tyreSide, hubMat, hubMat]); w.castShadow = true; spin.add(w);
    wheels.push({ steer, spin, front: sz > 0 });
  }
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 5.5 * len), new THREE.MeshBasicMaterial({ map: T.shadow, transparent: true, depthWrite: false, opacity: 0.78, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; g.add(sh);
  const glows = [];
  for (const sx of [-1, 1]) for (const [z, col, sc] of [[2.42, 0xcfe0ff, 0.85], [-2.42, 0xff2a1e, 0.55]]) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: col, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.position.set(sx * 0.6, 0.7, z * len); sp.scale.setScalar(sc); body.add(sp); glows.push(sp);
  }
  let spin = 0;
  return { group: g, headMat, tailMat, glows,
    pose(v, steer, brake, night, dt) {
      spin += v * dt / 0.34;
      for (const w of wheels) { if (w.front) w.steer.rotation.y = steer; w.spin.rotation.x = spin; }
      body.rotation.z = THREE.MathUtils.clamp(-steer * v * 0.006, -0.035, 0.035);
      body.rotation.x = THREE.MathUtils.clamp((brake ? 0.012 : 0) - v * 0.0004, -0.01, 0.02);
      headMat.color.setRGB(0.32, 0.34, 0.36).lerp(new THREE.Color(3.4, 3.5, 3.8), night);
      tailMat.color.setRGB(0.3, 0.02, 0.02).lerp(brake ? new THREE.Color(4.6, 0.14, 0.09) : new THREE.Color(1.7, 0.05, 0.04), Math.max(night, brake ? 0.9 : 0));
      for (const s of glows) s.material.opacity = night * 0.75;
    } };
}

/* ---------- signal heads ---------- */
function pedTexture(env, walk) {
  const t = env.canvasTex(canvas(128, 160, (x, W, H) => {
    x.fillStyle = '#0b0b0d'; x.fillRect(0, 0, W, H);
    x.strokeStyle = x.fillStyle = walk ? '#39e07a' : '#ff4030'; x.lineWidth = 11; x.lineCap = 'round';
    x.beginPath(); x.arc(64, 34, 13, 0, 7); x.fill();
    x.beginPath(); x.moveTo(64, 50); x.lineTo(64, 92); x.stroke();
    x.beginPath(); x.moveTo(64, 62); x.lineTo(walk ? 38 : 44, 84); x.moveTo(64, 62); x.lineTo(walk ? 92 : 84, 80); x.stroke();
    x.beginPath(); x.moveTo(64, 92); x.lineTo(walk ? 40 : 50, 132); x.moveTo(64, 92); x.lineTo(walk ? 90 : 78, 132); x.stroke();
  }), true, 1, 1);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
function buildSignals(env, T, root) {
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c1e21, roughness: 0.48, metalness: 0.85 });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xd8a41c, roughness: 0.5, metalness: 0.4 });
  const heads = {};
  for (const arm of ARMS) {
    const G = new THREE.Group(); G.rotation.y = ARM_TH[arm]; root.add(G);
    const parts = [];
    const add = (geo, x, y, z, rz = 0, rx = 0) => { geo.rotateX(rx); geo.rotateZ(rz); geo.translate(x, y, z); parts.push(geo); };
    /* main pole on the entry-side pavement, arm over the entry lane, head facing approaching traffic */
    add(new THREE.CylinderGeometry(0.07, 0.1, 5.9, 14), -7.3, 3.1, 31);
    add(new THREE.CylinderGeometry(0.16, 0.2, 0.55, 14), -7.3, 0.42, 31);
    add(new THREE.CylinderGeometry(0.045, 0.045, 4.5, 10), -5.1, 5.95, 31, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 8), -3.0, 5.68, 31);
    /* far-side repeater pole across the road */
    add(new THREE.CylinderGeometry(0.06, 0.09, 4.4, 14), 7.3, 2.35, 26.5);
    add(new THREE.CylinderGeometry(0.15, 0.19, 0.5, 14), 7.3, 0.4, 26.5);
    const frame = new THREE.Mesh(mergeGeometries(parts), dark); frame.castShadow = true; G.add(frame);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.34, 14), yellow); band.position.set(-7.3, 1.5, 31); G.add(band);
    const lenses = [], glows = [];
    const head = (x, y, z, s) => {
      const box = new THREE.Mesh(new RoundedBoxGeometry(0.42 * s, 1.12 * s, 0.34 * s, 2, 0.05 * s), dark);
      box.position.set(x, y, z); box.castShadow = true; G.add(box);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.56 * s, 1.26 * s, 0.03), yellow); back.position.set(x, y, z - 0.19 * s); G.add(back);
      const cols = [[0xff2d1e, 0.36], [0xffb020, 0], [0x2ee06a, -0.36]];
      const set = cols.map(([col, dy]) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.125 * s, 0.022 * s, 8, 24), dark);
        rim.position.set(x, y + dy * s, z + 0.18 * s); G.add(rim);
        const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.145 * s, 0.155 * s, 0.24 * s, 18, 1, true, 0, Math.PI), dark);
        visor.rotation.x = Math.PI / 2; visor.rotation.z = Math.PI; visor.position.set(x, y + dy * s + 0.02, z + 0.26 * s); G.add(visor);
        const mat = new THREE.MeshBasicMaterial({ color: 0x141414 });
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.115 * s, 28), mat);
        lens.position.set(x, y + dy * s, z + 0.185 * s); G.add(lens);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: col, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
        sp.position.set(x, y + dy * s, z + 0.3 * s); sp.scale.setScalar(0.85 * s); G.add(sp); glows.push(sp);
        return { mat, col: new THREE.Color(col), glow: sp };
      });
      lenses.push(set);
    };
    head(-3.0, 4.85, 31, 1.15);
    head(7.3, 3.6, 26.5, 0.95);
    /* pedestrian signal on the main pole, facing the crossing's pavement */
    const pedBox = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.46, 0.22, 2, 0.04), dark);
    pedBox.position.set(-7.05, 2.65, 31); pedBox.rotation.y = -Math.PI / 2; G.add(pedBox);
    const pedMats = [pedTexture(env, false), pedTexture(env, true)].map((map) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.12 }));
    const pedFaces = pedMats.map((m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.38), m); p.position.set(-7.22, 2.65, 31); p.rotation.y = -Math.PI / 2; G.add(p); return p; });
    /* solids for the poles, in world space */
    const wp = (lx, lz) => { const th = ARM_TH[arm]; return [lx * Math.cos(th) + lz * Math.sin(th), -lx * Math.sin(th) + lz * Math.cos(th)]; };
    for (const [lx, lz] of [[-7.3, 31], [7.3, 26.5]]) { const p = wp(lx, lz); solids.circle(p[0], p[1], 0.16); }
    heads[arm] = { lenses, pedMats, pedFaces };
  }
  const DIM = new THREE.Color(0.09, 0.09, 0.09);
  return { set(t, night) {
    for (const arm of ARMS) {
      const st = signalState(t, arm), h = heads[arm];
      const on = st.phase === 'red' ? 0 : st.phase === 'amber' ? 1 : 2;
      for (const set of h.lenses) set.forEach((l, i) => {
        const k = i === on ? 2.6 + night * 1.6 : 0;
        l.mat.color.copy(DIM).lerp(l.col, i === on ? 1 : 0.12).multiplyScalar(i === on ? k / 2.2 : 1);
        l.glow.material.opacity = i === on ? 0.34 + night * 0.5 : 0;
      });
      h.pedMats[0].opacity = st.ped ? 0.1 : 1; h.pedMats[1].opacity = st.ped ? 1 : 0.08;
    }
  } };
}

/* ---------- the system ---------- */
export function createTraffic(env, q) {
  const T = textures(env), root = new THREE.Group(); env.scene.add(root);
  const signals = buildSignals(env, T, root);
  const tier = q ? q.tier : 1;
  const kinds = ['sedan', 'hatch', 'suv', 'sedan', 'van', 'sedan', 'hatch', 'suv'];
  const loops = [['S', 'E'], ['E', 'W'], ['W', 'S'], ['S', 'W'], ['W', 'E'], ['E', 'S']].map(([a, b]) => buildLoop(a, b));
  const nMove = tier === 2 ? 14 : tier === 1 ? 10 : 6;
  const cars = [];
  const perLoop = loops.map((_, li) => Math.floor(nMove / loops.length) + (li < nMove % loops.length ? 1 : 0));
  for (let i = 0; i < nMove; i++) {
    const path = loops[i % loops.length], slot = Math.floor(i / loops.length);
    const car = buildAmbientCar(env, T, kinds[i % kinds.length], PAINTS[i % PAINTS.length], PLATES[i % PLATES.length]);
    root.add(car.group);
    cars.push({ car, path, s: path.total * (slot + 0.5) / perLoop[i % loops.length] + (i % loops.length) * 53, v: 6, x: 0, z: 0, th: 0, brake: false });
  }
  /* parked cars along the entry-side kerb, clear of crossings and bays */
  const parkedAt = [['S', 74], ['E', 96], ['W', 118], ['S', 168], ['E', 196], ['W', 222], ['S', 262], ['E', 288]];
  const nPark = tier === 2 ? 8 : tier === 1 ? 6 : 4;
  parkedAt.slice(0, nPark).forEach(([arm, a], i) => {
    const car = buildAmbientCar(env, T, kinds[(i + 3) % kinds.length], PAINTS[(i + 5) % PAINTS.length], PLATES[(i + 2) % PLATES.length]);
    const f = { S: (a, c) => [-c, a], E: (a, c) => [a, c], W: (a, c) => [-a, -c] }[arm];
    const p = f(a, 5.35), th = ARM_TH[arm] + Math.PI;   // facing the entry direction
    car.group.position.set(p[0], 0, p[1]); car.group.rotation.y = th;
    car.pose(0, i % 3 === 0 ? 0.32 : 0, false, 0, 0.016);
    root.add(car.group); solids.box(p[0], p[1], 0.98, 2.4, th);
  });
  let clock = 4;   // start part-way into the cycle so the first green is not always south
  function update(dt, o) {
    clock += dt;
    const night = o && o.night || 0;
    signals.set(clock, night);
    /* place first, so leader checks use current positions */
    for (const c of cars) { const p = samplePath(c.path, c.s); c.x = p.x; c.z = p.z; c.tx = p.tx; c.tz = p.tz; c.lim = p.lim; }
    for (const c of cars) {
      let gap = null, dv = 0;
      const consider = (x, z, vx, vz, len) => {
        const rx = x - c.x, rz = z - c.z, ahead = rx * c.tx + rz * c.tz, lat = Math.abs(rx * c.tz - rz * c.tx);
        if (ahead > 0 && ahead < 26 && lat < 1.3) { const g2 = ahead - len; if (gap == null || g2 < gap) { gap = g2; dv = c.v - (vx * c.tx + vz * c.tz); } }
      };
      for (const o2 of cars) if (o2 !== c) consider(o2.x, o2.z, o2.tx * o2.v, o2.tz * o2.v, 4.7);
      if (o && o.car) consider(o.car.x, o.car.z, Math.sin(o.car.th) * (o.car.v || 0), Math.cos(o.car.th) * (o.car.v || 0), 4.8);
      if (o && o.foot) consider(o.foot.x, o.foot.z, 0, 0, 2.6);
      const aheadLim = samplePath(c.path, c.s + Math.max(6, c.v * 1.4)).lim;
      let v0 = Math.min(c.lim, aheadLim + 1.5);
      const stop = distToStop(c.path, c.s);
      if (stop) {
        const st = signalState(clock, stop.arm);
        const mustStop = st.phase === 'red' || (st.phase === 'amber' && stop.d > c.v * c.v / 7 + 2.5);
        if (mustStop && stop.d > -2) { const g2 = Math.max(stop.d - 2.4, 0.2); if (gap == null || g2 < gap) { gap = g2; dv = c.v; } }
      }
      const acc = idm(c.v, v0, gap, dv);
      c.brake = acc < -0.7;
      c.v = Math.max(0, c.v + acc * dt);
      if (gap != null && gap < 1.2 && dv > 0) c.v = Math.min(c.v, Math.max(0, c.v - dv));
      c.s += c.v * dt;
      const p = samplePath(c.path, c.s), p2 = samplePath(c.path, c.s + 3.2);
      const th = Math.atan2(p.tx, p.tz), th2 = Math.atan2(p2.tx, p2.tz);
      let dth = th2 - th; dth = Math.atan2(Math.sin(dth), Math.cos(dth));
      c.th = th; c.x = p.x; c.z = p.z;
      c.car.group.position.set(p.x, 0, p.z); c.car.group.rotation.y = th;
      c.car.pose(c.v, THREE.MathUtils.clamp(dth * 1.15, -0.55, 0.55), c.brake, night, dt);
    }
  }
  update(0.016, { night: 0 });
  return { group: root, update, cars, get clock() { return clock; },
    state: () => cars.map((c) => ({ x: +c.x.toFixed(1), z: +c.z.toFixed(1), v: +c.v.toFixed(1) })) };
}
