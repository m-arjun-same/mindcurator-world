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

  const st = { kind: null, x: bikeHome.x, z: bikeHome.z, y: 0.15, th: bikeHome.th, v: 0, steer: 0, lean: 0 };
  let pin = null;
  const groundY = (x, z) => { const g = places.ground(x, z, 1); return g === g && g < 3 ? g : roadSD(x, z) > 0 ? 0.15 : 0; };
  function hint(foot) {
    if (st.kind) return Math.abs(st.v) < 1.2 ? 'Get off · B for the bell' : '';
    if (!foot.active || foot.mode !== 'walk') return '';
    return Math.hypot(foot.st.x - st.x, foot.st.z - st.z) < 2.1 ? 'Ride the bicycle' : '';
  }
  function tryAct(foot) {
    if (st.kind) {
      if (Math.abs(st.v) > 1.2) return true;   /* not at speed */
      st.kind = null; st.v = 0; foot.pin = null; pin = null;
      foot.st.x = st.x + Math.cos(st.th) * 0.75; foot.st.z = st.z - Math.sin(st.th) * 0.75;
      foot.st.g = foot.st.y = groundY(foot.st.x, foot.st.z); foot.look.dist = 3.4;
      return true;
    }
    if (!foot.active || foot.mode !== 'walk') return false;
    if (Math.hypot(foot.st.x - st.x, foot.st.z - st.z) > 2.1) return false;
    st.kind = 'bike'; st.v = 0; audio();
    pin = foot.pin = { x: st.x, z: st.z, th: st.th, y: st.y + 0.98, speed: 0, seated: true, legs: 1, sink: 0.5, cam: 5.4 };
    foot.look.dist = 5.4; foot.look.pitch = 0.2;
    return true;
  }
  addEventListener('keydown', (e) => { if (e.code === 'KeyB' && st.kind === 'bike' && !e.repeat) bell(); });
  function update(dt, o) {
    const night = o.night || 0;
    if (!st.kind) { bike.pose(0, 0.35, 0.07, night, dt); return; }
    const inp = o.input;
    const pedal = inp.gas > 0 ? 2.3 * (1 - Math.max(st.v, 0) / 9.2) * inp.gas : 0;
    let acc = pedal - st.v * 0.055 - Math.sign(st.v) * 0.12;
    if (inp.brake > 0) acc -= (st.v > 0.3 ? 5.2 : 1.6) * inp.brake;
    st.v = clamp(st.v + acc * dt, -1.6, 9.2);
    if (Math.abs(st.v) < 0.04 && !inp.gas) st.v = 0;
    const steerLim = 0.62 / (1 + Math.abs(st.v) * 0.16);
    st.steer = damp(st.steer, inp.steer * steerLim, 7, dt);
    const yaw = st.v / 1.04 * Math.tan(st.steer);
    st.th += yaw * dt;
    st.x += Math.sin(st.th) * st.v * dt; st.z += Math.cos(st.th) * st.v * dt;
    const q = { x: st.x, z: st.z }; if (solids.resolve(q, 0.38)) { st.x = q.x; st.z = q.z; st.v *= 0.55; }
    const rr = Math.hypot(st.x, st.z); if (rr > 345) { st.x *= 345 / rr; st.z *= 345 / rr; st.v *= 0.6; }
    st.y = damp(st.y, groundY(st.x, st.z), 10, dt);
    st.lean = damp(st.lean, clamp(yaw * st.v * 0.045, -0.42, 0.42) + (Math.abs(st.v) < 0.4 ? Math.sin(performance.now() * 0.004) * 0.02 : 0), 6, dt);
    bike.group.position.set(st.x, st.y, st.z); bike.group.rotation.y = st.th;
    bike.pose(st.v, st.steer, st.lean, night, dt);
    const foot = o.foot, sx = st.x - Math.sin(st.th) * 0.3, sz = st.z - Math.cos(st.th) * 0.3;
    pin.x = sx; pin.z = sz; pin.th = st.th; pin.y = st.y + 0.98; pin.speed = Math.abs(st.v) * 0.55;
    foot.st.x = sx; foot.st.z = sz; foot.st.th = st.th; foot.st.g = foot.st.y = pin.y;
    let dy = st.th + Math.PI - foot.look.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    foot.look.yaw += dy * Math.min(1, dt * 2.4);
  }
  return { group: root, hint, tryAct, update, st,
    get active() { return !!st.kind; }, get label() { return 'Bicycle'; },
    get speed() { return Math.abs(st.v) * 3.6; }, get alt() { return 0; } };
}
