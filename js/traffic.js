/* Mind Curator World — traffic: signal heads at the three roundabout entries.
   Adapted from Slop New York's street signals and procedural car materials (MIT, mrdoob), rebuilt
   for our left-hand roundabout in WebGL. No ambient cars drive around (Jai, 2026-12-13); the only
   moving cars are the CEO car and taxi. Paint, glass, tyre tread and plates are procedural canvas
   textures; nothing is downloaded. */
import * as THREE from 'three';
import { merge as mergeGeometries } from './env.js?v=221roadclear1';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { solids } from './solids.js?v=221roadclear1';
import { ARMS, signalState } from './traffic-logic.js?v=221roadclear1';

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

/* ---------- the system: cycling signals only. No extra cars anywhere (Jai,
   2026-12-14): the only vehicles in the world are the CEO car, the taxi, the
   motorcycle, the bicycle and the helicopter. ---------- */
export function createTraffic(env, q) {
  const T = textures(env), root = new THREE.Group(); env.scene.add(root);
  const signals = buildSignals(env, T, root);
  let clock = 4;   // start part-way into the cycle so the first green is not always south
  function update(dt, o) {
    clock += dt;
    signals.set(clock, o && o.night || 0);
  }
  update(0.016, { night: 0 });
  return { group: root, update, parked: [], get clock() { return clock; }, state: () => [] };
}
