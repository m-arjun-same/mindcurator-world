/* Mind Curator World — the other ways to travel, adapted from Slop New York's person/cab/cycle/helicopter
   entities: a bicycle, a motorcycle and a helicopter, each persistent where he leaves it, mounted and
   left with F like the car. He is pinned to the seat (foot.pin) so his body, camera and the NPC world
   keep working; sounds are procedural Web Audio, no files. */
import * as THREE from 'three';
import { solids } from './solids.js';
import { places } from './places.js';
import { roadSD } from './city.js';

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const clamp = THREE.MathUtils.clamp;
function tube(a, b, r, mat) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 10), mat);
  m.position.copy(A).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  m.castShadow = true; return m;
}
let AC = null;
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (AC.state === 'suspended') AC.resume(); return AC; }
function bell() { const ac = audio(); if (!ac) return;
  for (const t0 of [0, 0.16]) for (const [f, g] of [[2093, 0.12], [2637, 0.07], [3520, 0.04]]) {
    const o = ac.createOscillator(), gn = ac.createGain(); o.frequency.value = f; o.type = 'sine';
    gn.gain.setValueAtTime(g, ac.currentTime + t0); gn.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t0 + 0.7);
    o.connect(gn).connect(ac.destination); o.start(ac.currentTime + t0); o.stop(ac.currentTime + t0 + 0.75); } }

let engineNodes = null;
function engine(on, rpm, load) { const ac = audio(); if (!ac) return;
  if (on && !engineNodes) { const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), gn = ac.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 700; gn.gain.value = 0;
    o.connect(f); o2.connect(f); f.connect(gn).connect(ac.destination); o.start(); o2.start();
    engineNodes = { o, o2, f, gn }; }
  if (engineNodes) { const t = ac.currentTime;
    engineNodes.o.frequency.setTargetAtTime(55 + rpm * 9, t, 0.05);
    engineNodes.o2.frequency.setTargetAtTime(28 + rpm * 4.5, t, 0.05);
    engineNodes.f.frequency.setTargetAtTime(500 + rpm * 90 + load * 700, t, 0.08);
    engineNodes.gn.gain.setTargetAtTime(on ? 0.028 + load * 0.05 : 0, t, 0.09); } }
function horn() { const ac = audio(); if (!ac) return;
  for (const f of [370, 466]) { const o = ac.createOscillator(), gn = ac.createGain(); o.type = 'triangle'; o.frequency.value = f;
    gn.gain.setValueAtTime(0.09, ac.currentTime); gn.gain.setValueAtTime(0.09, ac.currentTime + 0.32);
    gn.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.42);
    o.connect(gn).connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.45); } }

/* ---------- bicycle ---------- */
function buildBicycle(env, color) {
  const g = new THREE.Group(), lean = new THREE.Group(); g.add(lean);
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.35, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.08, envMapIntensity: 1.1 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.55, metalness: 0.6 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.18, metalness: 1 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x4a3421, roughness: 0.75, metalness: 0 });
  const R = 0.34, F = [0, R, 0.52], B = [0, R, -0.52], BB = [0, 0.3, -0.08], ST = [0, 0.92, -0.3], HT = [0, 0.98, 0.4];
  for (const [a, b, r] of [[BB, ST, 0.021], [ST, HT, 0.02], [HT, BB, 0.024], [BB, B, 0.013], [ST, B, 0.011], [HT, F, 0.015]])
    lean.add(tube(a, b, r, paint));
  lean.add(tube([0, 0.92, -0.3], [0, 1.0, -0.33], 0.014, chrome));                       // seat post
  const saddle = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 12), leather);
  saddle.scale.set(0.72, 0.32, 1.45); saddle.position.set(0, 1.03, -0.34); saddle.castShadow = true; lean.add(saddle);
  lean.add(tube(HT, [0, 1.08, 0.36], 0.014, chrome));                                    // stem
  const bar = tube([-0.27, 1.09, 0.33], [0.27, 1.09, 0.33], 0.013, chrome); lean.add(bar);
  for (const sx of [-1, 1]) { const grip = tube([sx * 0.2, 1.09, 0.33], [sx * 0.29, 1.09, 0.3], 0.019, leather); lean.add(grip);
    const bellM = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 10), chrome); bellM.scale.y = 0.62; bellM.position.set(sx * 0.13, 1.12, 0.34); lean.add(bellM); }
  /* wheels: tyre torus, spoke disc, hub; the front one steers with the fork */
  const spokeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.clearRect(0, 0, 256, 256); x.strokeStyle = 'rgba(205,210,218,0.9)'; x.lineWidth = 2;
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(a) * 122, 128 + Math.sin(a) * 122); x.stroke(); }
    x.strokeStyle = 'rgba(160,165,172,1)'; x.lineWidth = 7; x.beginPath(); x.arc(128, 128, 121, 0, 7); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso; return t; })();
  const tyreMat = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.9, metalness: 0 });
  const spokeMat = new THREE.MeshStandardMaterial({ map: spokeTex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, roughness: 0.35, metalness: 0.8 });
  const wheels = [];
  for (const [pos, front] of [[F, true], [B, false]]) {
    const steerG = new THREE.Group(); steerG.position.set(...pos); lean.add(steerG);
    const spin = new THREE.Group(); steerG.add(spin);
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(R - 0.028, 0.03, 14, 48), tyreMat);
    tyre.rotation.y = Math.PI / 2; tyre.castShadow = true; spin.add(tyre);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(R - 0.035, 40), spokeMat);
    disc.rotation.y = Math.PI / 2; spin.add(disc);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.09, 14), chrome);
    hub.rotation.z = Math.PI / 2; spin.add(hub);
    const guard = new THREE.Mesh(new THREE.TorusGeometry(R + 0.015, 0.012, 8, 32, Math.PI * 0.85), paint);
    guard.rotation.y = Math.PI / 2; guard.rotation.x = front ? -0.5 : 0.9; steerG.add(guard);
    wheels.push({ steerG, spin, front });
  }
  /* cranks, chainring, pedals, chain */
  const crank = new THREE.Group(); crank.position.set(...BB); lean.add(crank);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.012, 8, 36), dark); ring.rotation.y = Math.PI / 2; ring.position.x = 0.045; crank.add(ring);
  for (const s of [1, -1]) { const arm = tube([s * 0.07, 0, 0], [s * 0.09, s * 0.17, 0], 0.012, chrome); crank.add(arm);
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.11), dark); pedal.position.set(s * 0.11, s * 0.19, 0); crank.add(pedal); }
  lean.add(tube([0.045, 0.4, -0.1], [0.045, 0.37, -0.5], 0.006, dark), tube([0.045, 0.2, -0.06], [0.045, 0.31, -0.5], 0.006, dark));
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.07, 16), chrome);
  lamp.rotation.x = Math.PI / 2; lamp.position.set(0, 0.92, 0.52); lean.add(lamp);
  const lampLens = new THREE.Mesh(new THREE.CircleGeometry(0.032, 18), new THREE.MeshBasicMaterial({ color: 0x2c2e30 }));
  lampLens.position.set(0, 0.92, 0.56); lean.add(lampLens);
  const rack = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.42), chrome); rack.position.set(0, 0.76, -0.52); lean.add(rack);
  let spin = 0, pedalA = 0;
  return { group: g, lean,
    pose(v, steer, leanA, night, dt) {
      spin += v * dt / R; pedalA += v * dt * 1.9;
      for (const w of wheels) { w.spin.rotation.x = spin; if (w.front) w.steerG.rotation.y = steer; }
      crank.rotation.x = pedalA;
      lean.rotation.z = leanA;
      lampLens.material.color.setRGB(0.17, 0.18, 0.19).lerp(new THREE.Color(3.2, 3.1, 2.7), night);
    } };
}


/* ---------- motorcycle ---------- */
function buildMotorcycle(env, color) {
  const g = new THREE.Group(), lean = new THREE.Group(); g.add(lean);
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.3, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.5, metalness: 0.7 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.16, metalness: 1 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.92, metalness: 0 });
  const R = 0.315, F = [0, R, 0.68], B = [0, R, -0.68];
  const wheels = [];
  for (const [pos, front] of [[F, true], [B, false]]) {
    const steerG = new THREE.Group(); steerG.position.set(...pos); lean.add(steerG);
    const spin = new THREE.Group(); steerG.add(spin);
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(R - 0.055, 0.062, 16, 52), rubber);
    tyre.rotation.y = Math.PI / 2; tyre.castShadow = true; spin.add(tyre);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 36), chrome);
    disc.rotation.z = Math.PI / 2; spin.add(disc);
    for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.46, 0.07), dark);
      sp.rotation.x = i / 5 * Math.PI * 2; spin.add(sp); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 16), dark);
    hub.rotation.z = Math.PI / 2; spin.add(hub);
    const guard = new THREE.Mesh(new THREE.TorusGeometry(R + 0.02, 0.028, 8, 36, Math.PI * 0.72), paint);
    guard.rotation.y = Math.PI / 2; guard.rotation.x = front ? -0.35 : 0.75; guard.scale.x = 1; steerG.add(guard);
    wheels.push({ steerG, spin, front });
  }
  /* forks, swingarm, frame, engine */
  for (const sx of [-0.07, 0.07]) {
    lean.add(tube([sx, R, 0.68], [sx, 1.02, 0.42], 0.026, chrome));
    lean.add(tube([sx, 0.34, -0.68], [sx, 0.42, -0.05], 0.03, dark));
    lean.add(tube([sx, 0.78, -0.62], [sx, 0.45, -0.08], 0.018, paint));
  }
  const engine = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.52), dark); engine.position.set(0, 0.4, 0.02); engine.castShadow = true; lean.add(engine);
  for (let i = 0; i < 5; i++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.018, 0.44), dark); fin.position.set(0, 0.3 + i * 0.07, 0.05); lean.add(fin); }
  lean.add(tube([0, 0.62, 0.34], [0, 0.86, -0.28], 0.035, paint), tube([0, 0.86, -0.28], [0, 0.5, -0.02], 0.03, paint));
  /* tank, seat, tail */
  const tank = new THREE.Mesh(new THREE.SphereGeometry(0.5, 36, 24), paint);
  tank.scale.set(0.42, 0.34, 0.92); tank.position.set(0, 0.84, 0.08); tank.castShadow = true; lean.add(tank);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 20), chrome); cap.position.set(0, 1.0, 0.14); lean.add(cap);
  const seat = new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 18), new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.8 }));
  seat.scale.set(0.34, 0.13, 0.78); seat.position.set(0, 0.86, -0.48); seat.castShadow = true; lean.add(seat);
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 18), paint);
  tail.scale.set(0.3, 0.16, 0.55); tail.position.set(0, 0.88, -0.78); lean.add(tail);
  /* bars, mirrors, headlight, indicators */
  lean.add(tube([-0.3, 1.06, 0.34], [0.3, 1.06, 0.34], 0.016, chrome));
  for (const sx of [-1, 1]) {
    lean.add(tube([sx * 0.2, 1.06, 0.34], [sx * 0.31, 1.06, 0.3], 0.021, rubber));
    lean.add(tube([sx * 0.22, 1.07, 0.34], [sx * 0.3, 1.2, 0.3], 0.008, dark));
    const mir = new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 12), dark);
    mir.scale.set(1.15, 0.72, 0.32); mir.position.set(sx * 0.32, 1.22, 0.3); lean.add(mir);
  }
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.14, 24), dark);
  bucket.rotation.x = Math.PI / 2; bucket.position.set(0, 0.94, 0.52); lean.add(bucket);
  const headLens = new THREE.Mesh(new THREE.CircleGeometry(0.098, 28), new THREE.MeshBasicMaterial({ color: 0x2c2e30 }));
  headLens.position.set(0, 0.94, 0.595); lean.add(headLens);
  const tailLens = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.055, 0.04), new THREE.MeshBasicMaterial({ color: 0x330404 }));
  tailLens.position.set(0, 0.9, -1.02); lean.add(tailLens);
  const indMat = new THREE.MeshBasicMaterial({ color: 0x3a2408 });
  for (const sx of [-1, 1]) for (const z of [0.5, -0.92]) {
    const ind = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10), indMat);
    ind.scale.set(1, 0.8, 1.3); ind.position.set(sx * 0.24, z > 0 ? 0.9 : 0.84, z); lean.add(ind); }
  /* exhaust: header sweeping back to a chrome muffler */
  lean.add(tube([0.12, 0.42, 0.3], [0.17, 0.26, 0.05], 0.032, chrome), tube([0.17, 0.26, 0.05], [0.18, 0.3, -0.45], 0.036, chrome));
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.52, 22), chrome);
  muffler.rotation.x = Math.PI / 2 - 0.1; muffler.position.set(0.19, 0.36, -0.68); muffler.castShadow = true; lean.add(muffler);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.09), new THREE.MeshStandardMaterial({ color: 0xeceee9, roughness: 0.5 }));
  plate.position.set(0, 0.72, -1.0); plate.rotation.y = Math.PI; plate.rotation.x = 0.25; lean.add(plate);
  let spin = 0;
  return { group: g, lean,
    pose(v, steer, leanA, night, brake, dt, t) {
      spin += v * dt / R;
      for (const w of wheels) { w.spin.rotation.x = spin; if (w.front) w.steerG.rotation.y = steer; }
      lean.rotation.z = leanA;
      headLens.material.color.setRGB(0.17, 0.18, 0.19).lerp(new THREE.Color(3.6, 3.6, 3.9), Math.max(night, 0.55));
      tailLens.material.color.setRGB(0.2, 0.02, 0.02).lerp(brake ? new THREE.Color(4.6, 0.14, 0.09) : new THREE.Color(1.8, 0.05, 0.04), Math.max(night, brake ? 0.95 : 0.4));
      const blink = Math.abs(steer) > 0.14 && Math.sin(t * 9) > 0;
      indMat.color.setRGB(0.23, 0.14, 0.03).lerp(new THREE.Color(3.4, 1.7, 0.25), blink ? 1 : 0);
    } };
}

export function createRides(env) {
  const root = new THREE.Group(); env.scene.add(root);
  const bike = buildBicycle(env, 0x1f6e5a);
  const bikeHome = { x: -3.55, z: -36, th: 0 };
  bike.group.position.set(bikeHome.x, 0.15, bikeHome.z); root.add(bike.group);
  const spare = buildBicycle(env, 0x8c2f26);
  spare.group.position.set(-4.15, 0.15, -36.4); spare.group.rotation.y = 0.06; spare.pose(0, 0.4, 0.1, 0, 0.016); root.add(spare.group);
  /* the stand: three hoops on the Studio forecourt */
  const hoopMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.3, metalness: 1 });
  for (let i = 0; i < 3; i++) { const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 10, 28, Math.PI), hoopMat);
    hoop.position.set(-3.55 - i * 0.62, 0.15, -36.9); hoop.castShadow = true; root.add(hoop); solids.circle(-3.55 - i * 0.62, -36.9, 0.12); }
  solids.box(spare.group.position.x, spare.group.position.z, 0.3, 0.85, 0.06);

  const moto = buildMotorcycle(env, 0xb3231b);
  const motoHome = { x: 5.3, z: 57.5, th: Math.PI };   // at the kerb by the taxi, on its stand
  moto.group.position.set(motoHome.x, 0, motoHome.z); moto.group.rotation.y = motoHome.th;
  moto.pose(0, 0.3, 0.12, 0, false, 0.016, 0); root.add(moto.group);
  const motoSolid = solids.box(motoHome.x, motoHome.z, 0.42, 1.05, motoHome.th);

  const SPEC = {
    bike: { label: 'Bicycle', hint: 'Ride the bicycle', off: 'Get off \u00b7 B for the bell', top: 9.2, rev: 1.6,
      power: (v) => 2.3 * (1 - Math.max(v, 0) / 9.2), brake: 5.2, drag: 0.055, wheelbase: 1.04,
      steerLim: (v) => 0.62 / (1 + Math.abs(v) * 0.16), leanK: 0.045, leanMax: 0.42, seatY: 0.98, seatBack: 0.3, cam: 5.4, radius: 0.38 },
    moto: { label: 'Motorcycle', hint: 'Ride the motorcycle', off: 'Get off \u00b7 B for the horn', top: 34, rev: 3,
      power: (v) => Math.min(7.4, 165 / (Math.abs(v) + 13)) * (1 - Math.max(v, 0) / 38), brake: 9.5, drag: 0.02, wheelbase: 1.36,
      steerLim: (v) => 0.55 / (1 + Math.abs(v) * 0.055), leanK: 0.028, leanMax: 0.62, seatY: 0.94, seatBack: 0.42, cam: 6.4, radius: 0.42 }
  };
  const rides = {
    bike: { model: bike, x: bikeHome.x, z: bikeHome.z, y: 0.15, th: bikeHome.th, v: 0, steer: 0, lean: 0.07 },
    moto: { model: moto, x: motoHome.x, z: motoHome.z, y: 0, th: motoHome.th, v: 0, steer: 0.3, lean: 0.12 }
  };
  let active = null, pin = null, clock = 0;
  const groundY = (x, z) => { const g = places.ground(x, z, 1); return g === g && g < 3 ? g : roadSD(x, z) > 0 ? 0.15 : 0; };
  const near = (foot) => { let best = null, bd = 2.2;
    for (const [k, r] of Object.entries(rides)) { const d = Math.hypot(foot.st.x - r.x, foot.st.z - r.z); if (d < bd) { bd = d; best = k; } }
    return best; };
  function hint(foot) {
    if (active) return Math.abs(rides[active].v) < 1.2 ? SPEC[active].off : '';
    if (!foot.active || foot.mode !== 'walk') return '';
    const k = near(foot); return k ? SPEC[k].hint : '';
  }
  function tryAct(foot) {
    if (active) {
      const r = rides[active];
      if (Math.abs(r.v) > 1.2) return true;   /* not at speed */
      if (active === 'moto') { engine(false, 0, 0); solids.setBox(motoSolid, r.x, r.z, r.th); motoSolid.off = false; }
      active = null; r.v = 0; foot.pin = null; pin = null;
      foot.st.x = r.x + Math.cos(r.th) * 0.8; foot.st.z = r.z - Math.sin(r.th) * 0.8;
      foot.st.g = foot.st.y = groundY(foot.st.x, foot.st.z); foot.look.dist = 3.4;
      return true;
    }
    if (!foot.active || foot.mode !== 'walk') return false;
    const k = near(foot); if (!k) return false;
    active = k; const r = rides[k], sp = SPEC[k]; r.v = 0; audio();
    if (k === 'moto') motoSolid.off = true;
    pin = foot.pin = { x: r.x, z: r.z, th: r.th, y: r.y + sp.seatY, speed: 0, seated: true, legs: 1, sink: 0.5, cam: sp.cam };
    foot.look.dist = sp.cam; foot.look.pitch = 0.2;
    return true;
  }
  addEventListener('keydown', (e) => { if (e.code === 'KeyB' && !e.repeat) { if (active === 'bike') bell(); else if (active === 'moto') horn(); } });
  function update(dt, o) {
    clock += dt;
    const night = o.night || 0;
    if (active !== 'bike') bike.pose(0, 0.35, 0.07, night, dt);
    if (active !== 'moto') moto.pose(0, rides.moto.steer, rides.moto.lean, night, false, dt, clock);
    if (!active) return;
    const r = rides[active], sp = SPEC[active], inp = o.input;
    let acc = (inp.gas > 0 ? sp.power(r.v) * inp.gas : 0) - r.v * sp.drag - Math.sign(r.v) * 0.1;
    if (inp.brake > 0) acc -= (r.v > 0.3 ? sp.brake : 2.2) * inp.brake;
    r.v = clamp(r.v + acc * dt, -sp.rev, sp.top);
    if (Math.abs(r.v) < 0.04 && !inp.gas) r.v = 0;
    r.steer = damp(r.steer, inp.steer * sp.steerLim(r.v), 7, dt);
    const yaw = r.v / sp.wheelbase * Math.tan(r.steer);
    r.th += yaw * dt;
    r.x += Math.sin(r.th) * r.v * dt; r.z += Math.cos(r.th) * r.v * dt;
    const q = { x: r.x, z: r.z }; if (solids.resolve(q, sp.radius)) { r.x = q.x; r.z = q.z; r.v *= 0.55; }
    const rr = Math.hypot(r.x, r.z); if (rr > 345) { r.x *= 345 / rr; r.z *= 345 / rr; r.v *= 0.6; }
    r.y = damp(r.y, groundY(r.x, r.z), 10, dt);
    r.lean = damp(r.lean, clamp(yaw * r.v * sp.leanK, -sp.leanMax, sp.leanMax) +
      (Math.abs(r.v) < 0.4 ? Math.sin(clock * 4) * 0.015 : 0), 6, dt);
    r.model.group.position.set(r.x, r.y, r.z); r.model.group.rotation.y = r.th;
    if (active === 'bike') bike.pose(r.v, r.steer, r.lean, night, dt);
    else { moto.pose(r.v, r.steer, r.lean, night, inp.brake > 0.2 && r.v > 0.5, dt, clock);
      engine(true, Math.abs(r.v) * 0.55 + inp.gas * 6, inp.gas); }
    const foot = o.foot, sx = r.x - Math.sin(r.th) * sp.seatBack, sz = r.z - Math.cos(r.th) * sp.seatBack;
    pin.x = sx; pin.z = sz; pin.th = r.th; pin.y = r.y + sp.seatY; pin.speed = Math.abs(r.v) * 0.55;
    foot.st.x = sx; foot.st.z = sz; foot.st.th = r.th; foot.st.g = foot.st.y = pin.y;
    let dy = r.th + Math.PI - foot.look.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    foot.look.yaw += dy * Math.min(1, dt * 2.4);
  }
  return { group: root, hint, tryAct, update,
    get st() { return active ? rides[active] : rides.bike; },
    get active() { return !!active; }, get kind() { return active; },
    get label() { return active ? SPEC[active].label : ''; },
    get speed() { return active ? Math.abs(rides[active].v) * 3.6 : 0; }, get alt() { return 0; } };
}
