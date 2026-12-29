/* Mind Curator World — the other ways to travel, adapted from Slop New York's person/cab/cycle/helicopter
   entities: a bicycle, a motorcycle and a helicopter, each persistent where he leaves it, mounted and
   left with F like the car. He is pinned to the seat (foot.pin) so his body, camera and the NPC world
   keep working; sounds are procedural Web Audio, no files. */
import * as THREE from 'three';
import { solids } from './solids.js?v=221roadclear1';
import { places } from './places.js?v=221roadclear1';
import { roadSD } from './city.js?v=221roadclear1';
import { natureGroundAt } from './nature-logic.js?v=221roadclear1';
import { stepSpeed } from './rides-logic.js?v=221roadclear1';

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
function audio() { if (window.MCW && MCW.muted) { if (AC && AC.state === 'running') AC.suspend(); return null; }
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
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


/* ---------- helicopter ---------- */
function buildHelicopter(env) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const paint = new THREE.MeshPhysicalMaterial({ color: 0xe8e9eb, metalness: 0.25, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.06, envMapIntensity: 1.15 });
  const accent = new THREE.MeshPhysicalMaterial({ color: 0xb3231b, metalness: 0.25, roughness: 0.32, clearcoat: 0.9, envMapIntensity: 1.1 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x0a141c, metalness: 0.3, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.5, metalness: 0.7 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.18, metalness: 1 });
  const cabin = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), paint);
  cabin.scale.set(0.92, 0.82, 1.55); cabin.position.set(0, 1.28, 0.25); cabin.castShadow = true; body.add(cabin);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), glass);
  canopy.scale.set(0.8, 0.68, 1.05); canopy.position.set(0, 1.38, 0.78); body.add(canopy);
  const stripe = new THREE.Mesh(new THREE.SphereGeometry(1.005, 40, 12), accent);
  stripe.scale.set(0.93, 0.3, 1.56); stripe.position.set(0, 1.02, 0.25); body.add(stripe);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.34, 1.5), dark); deck.position.set(0, 2.02, -0.15); deck.castShadow = true; body.add(deck);
  for (const sx of [-0.3, 0.3]) { const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.5, 18), dark);
    intake.rotation.x = Math.PI / 2; intake.position.set(sx, 2.08, 0.28); body.add(intake);
    const exh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.42, 16), chrome);
    exh.rotation.x = Math.PI / 2 + 0.25; exh.position.set(sx * 1.5, 2.0, -0.72); body.add(exh); }
  /* tail boom, fin, stabiliser, tail rotor */
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.3, 3.6, 20), paint);
  boom.rotation.x = Math.PI / 2 - 0.045; boom.position.set(0, 1.52, -2.85); boom.castShadow = true; body.add(boom);
  const boomStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 20), accent);
  boomStripe.rotation.x = Math.PI / 2 - 0.045; boomStripe.position.set(0, 1.6, -4.05); body.add(boomStripe);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.95, 0.55), accent);
  fin.position.set(0, 1.95, -4.62); fin.rotation.x = -0.18; fin.castShadow = true; body.add(fin);
  const stab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.34), paint); stab.position.set(0, 1.62, -3.9); body.add(stab);
  const tailRotor = new THREE.Group(); tailRotor.position.set(0.14, 1.98, -4.62); body.add(tailRotor);
  for (let i = 0; i < 4; i++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.92, 0.09), dark);
    bl.rotation.x = i / 4 * Math.PI * 2; tailRotor.add(bl); }
  const tailHub = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), chrome); tailRotor.add(tailHub);
  /* main rotor: mast, hub, four blades and the blur disc they become at speed */
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.42, 14), dark); mast.position.set(0, 2.36, -0.1); body.add(mast);
  const rotor = new THREE.Group(); rotor.position.set(0, 2.58, -0.1); body.add(rotor);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), dark); hub.scale.y = 0.62; rotor.add(hub);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x1d1f23, roughness: 0.45, metalness: 0.6, transparent: true, opacity: 0.96 });
  for (let i = 0; i < 4; i++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.025, 0.3), bladeMat);
    bl.position.x = 2.72; const holder = new THREE.Group(); holder.rotation.y = i / 4 * Math.PI * 2; holder.add(bl); rotor.add(holder);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.31), accent); tip.position.x = 5.2; holder.add(tip); }
  const blur = new THREE.Mesh(new THREE.CircleGeometry(5.45, 64),
    new THREE.MeshBasicMaterial({ color: 0x2a2c30, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
  blur.rotation.x = -Math.PI / 2; blur.position.y = 0.012; rotor.add(blur);
  /* skids */
  for (const sx of [-0.78, 0.78]) {
    body.add(tube([sx, 0.16, 1.35], [sx, 0.16, -1.05], 0.045, dark), tube([sx, 0.16, 1.35], [sx, 0.42, 1.72], 0.04, dark));
    body.add(tube([sx, 0.16, 0.75], [sx * 0.62, 0.72, 0.55], 0.035, dark), tube([sx, 0.16, -0.7], [sx * 0.62, 0.72, -0.55], 0.035, dark));
  }
  /* searchlight, nav lights, registration */
  const search = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 12), dark); search.position.set(0.42, 0.62, 1.28); body.add(search);
  const searchLens = new THREE.Mesh(new THREE.CircleGeometry(0.085, 20), new THREE.MeshBasicMaterial({ color: 0x2c2e30 }));
  searchLens.position.set(0.42, 0.6, 1.39); body.add(searchLens);
  const navMats = [];
  for (const [x, y, z, col] of [[-0.95, 1.25, 0.5, 0xff2a1e], [0.95, 1.25, 0.5, 0x2ee06a], [0, 2.5, -4.66, 0xffffff]]) {
    const m = new THREE.MeshBasicMaterial({ color: col }); navMats.push({ m, col: new THREE.Color(col) });
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), m); s.position.set(x, y, z); body.add(s); }
  const regC = document.createElement('canvas'); regC.width = 512; regC.height = 96;
  { const c = regC.getContext('2d'); c.clearRect(0, 0, 512, 96); c.fillStyle = '#22262c';
    c.font = '700 56px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.fillText('MC-HELI', 256, 66); }
  const regT = new THREE.CanvasTexture(regC); regT.colorSpace = THREE.SRGBColorSpace; regT.anisotropy = env.aniso;
  const regMat = new THREE.MeshStandardMaterial({ map: regT, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.28), regMat);
    p.position.set(sx * 0.9, 1.32, -0.55); p.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; body.add(p); }
  let rotorA = 0;
  return { group: g, body,
    pose(spool, pitch, roll, night, dt, t) {
      rotorA += dt * (2 + spool * 34);
      rotor.rotation.y = rotorA; tailRotor.rotation.x = rotorA * 4.6;
      bladeMat.opacity = 0.96 - spool * 0.72; blur.material.opacity = spool * 0.16;
      body.rotation.x = pitch; body.rotation.z = roll;
      searchLens.material.color.setRGB(0.17, 0.18, 0.19).lerp(new THREE.Color(3.8, 3.7, 3.3), night);
      navMats.forEach((n, i) => { const on = i < 2 ? 0.6 + night * 2 : (Math.sin(t * 5.2) > 0.72 ? 4 : 0.15);
        n.m.color.copy(n.col).multiplyScalar(on); });
    } };
}
let rotorNodes = null;
function rotorSound(on, spool) { const ac = audio(); if (!ac) return;
  if (on && !rotorNodes) {
    const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.03 * w) / 1.03; d[i] = last * 3.2; }
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
    const gn = ac.createGain(); gn.gain.value = 0;
    const lfo = ac.createOscillator(), lfoG = ac.createGain(); lfo.frequency.value = 11; lfoG.gain.value = 0;
    lfo.connect(lfoG).connect(gn.gain);
    src.connect(f).connect(gn).connect(ac.destination); src.start(); lfo.start();
    rotorNodes = { gn, lfoG, f }; }
  if (rotorNodes) { const t = ac.currentTime, base = on ? 0.015 + spool * 0.075 : 0;
    rotorNodes.gn.gain.setTargetAtTime(base, t, 0.12);
    rotorNodes.lfoG.gain.setTargetAtTime(base * 0.55, t, 0.12);
    rotorNodes.f.frequency.setTargetAtTime(320 + spool * 520, t, 0.15); } }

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

  /* the helipad on the lawn east of the Studio approach, and the helicopter on it */
  const PAD = { x: 30, z: -40.5, y: 0.19, r: 7 };
  { const padTexC = document.createElement('canvas'); padTexC.width = padTexC.height = 512;
    const c = padTexC.getContext('2d'); c.fillStyle = '#3c3f44'; c.beginPath(); c.arc(256, 256, 256, 0, 7); c.fill();
    for (let i = 0; i < 9000; i++) { const t = Math.random(); c.fillStyle = t < 0.5 ? 'rgba(18,19,22,0.3)' : 'rgba(150,152,158,0.16)';
      c.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
    c.strokeStyle = '#e8c832'; c.lineWidth = 13; c.beginPath(); c.arc(256, 256, 228, 0, 7); c.stroke();
    c.strokeStyle = '#f2f2ee'; c.lineWidth = 7; c.beginPath(); c.arc(256, 256, 196, 0, 7); c.stroke();
    c.fillStyle = '#f2f2ee'; c.font = '800 230px "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('H', 256, 266);
    const padTex = new THREE.CanvasTexture(padTexC); padTex.colorSpace = THREE.SRGBColorSpace; padTex.anisotropy = env.aniso;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(PAD.r, PAD.r + 0.25, 0.09, 56),
      [new THREE.MeshStandardMaterial({ color: 0x55585e, roughness: 0.85 }),
       new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.82 }),
       new THREE.MeshStandardMaterial({ color: 0x3c3f44, roughness: 0.9 })]);
    pad.position.set(PAD.x, PAD.y - 0.045, PAD.z); pad.receiveShadow = true; root.add(pad); }
  const padLights = [];
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2;
    const m = new THREE.MeshBasicMaterial({ color: 0x2c2a1c }); padLights.push(m);
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), m);
    s2.position.set(PAD.x + Math.cos(a) * (PAD.r - 0.25), PAD.y + 0.05, PAD.z + Math.sin(a) * (PAD.r - 0.25)); root.add(s2); }
  const sock = new THREE.Group(); sock.position.set(PAD.x + 11.5, 0.15, PAD.z - 6)  /* v203: clear of the rotor disc (r 5.45) + margin, still visible at the pad edge */; root.add(sock);
  { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 4.6, 12),
      new THREE.MeshStandardMaterial({ color: 0xd8d9db, roughness: 0.4, metalness: 0.8 }));
    pole.position.y = 2.3; pole.castShadow = true; sock.add(pole); solids.circle(PAD.x + 11.5, PAD.z - 6, 0.12); }
  const sockCone = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.3, 1.7, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xe86a1c, roughness: 0.8, side: THREE.DoubleSide }));
  sockCone.rotation.z = Math.PI / 2 - 0.16; sockCone.position.set(0.92, 4.42, 0); sock.add(sockCone);
  const heli = buildHelicopter(env);
  const heliHome = { x: PAD.x, z: PAD.z, th: Math.PI * 0.75 };
  heli.group.position.set(heliHome.x, PAD.y, heliHome.z); heli.group.rotation.y = heliHome.th; root.add(heli.group);
  const wash = new THREE.Mesh(new THREE.RingGeometry(2.2, 5.6, 48),
    new THREE.MeshBasicMaterial({ color: 0xd8d2c4, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  wash.rotation.x = -Math.PI / 2; root.add(wash);
  /* v209 rotor wash: expanding dust rings + grass tufts round the pad that
     bend away from a low helicopter (reeds bend too, js/nature.js) */
  const washRings = [];
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48),
    new THREE.MeshBasicMaterial({ color: 0xe2dccb, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    r.rotation.x = -Math.PI / 2; r.renderOrder = 3; root.add(r); washRings.push(r); }
  const washState = { x: PAD.x, z: PAD.z, strength: 0 };
  const tuftN = env.q && env.q.tier === 0 ? 80 : 160, tuftData = [];
  const tufts = new THREE.InstancedMesh(new THREE.ConeGeometry(0.17, 0.58, 6),
    new THREE.MeshStandardMaterial({ color: 0x4d7038, roughness: 1 }), tuftN);
  { const d = new THREE.Object3D(); let seed = 20909;
    const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < tuftN; i++) { const a = R() * Math.PI * 2, rr = PAD.r + 0.7 + R() * 6.5;
      const x = PAD.x + Math.cos(a) * rr, z = PAD.z + Math.sin(a) * rr, sc = 0.7 + R() * 0.9;
      tuftData.push({ x, z, sc, ph: R() * 6.3 });
      d.position.set(x, 0.15 + 0.26 * sc, z); d.rotation.set(0, R() * 3, 0); d.scale.set(sc, sc, sc);
      d.updateMatrix(); tufts.setMatrixAt(i, d.matrix); } }
  root.add(tufts);
  let tuftsBent = false;
  function bendTufts() {
    const on = washState.strength > 0.02; if (!on && !tuftsBent) return;
    const d = new THREE.Object3D();
    tuftData.forEach((t, i) => { const dx = t.x - washState.x, dz = t.z - washState.z, dist = Math.hypot(dx, dz);
      const b = on && dist < 17 ? washState.strength * 1.05 * (1 - dist / 17) : 0;
      d.position.set(t.x, 0.15 + 0.26 * t.sc * (1 - b * 0.35), t.z);
      d.rotation.set(dz / (dist || 1) * b, t.ph, -dx / (dist || 1) * b);
      d.scale.set(t.sc, t.sc * (1 - b * 0.3), t.sc); d.updateMatrix(); tufts.setMatrixAt(i, d.matrix); });
    tufts.instanceMatrix.needsUpdate = true; tuftsBent = on;
  }

  const SPEC = {
    bike: { label: 'Bicycle', hint: 'Ride the bicycle', off: 'Get off \u00b7 B for the bell',
      drive: { speed: 9.2, reverseSpeed: 1.6, acceleration: 2.6, powerSpeed: 6, rolling: 0.1, drag: 0.004, coast: 0.45, brake: 6 }, wheelbase: 1.04,
      steerLim: (v) => 0.62 / (1 + Math.abs(v) * 0.16), leanK: 0.045, leanMax: 0.42, seatY: 0.98, seatBack: 0.3, cam: 5.4, radius: 0.38 },
    moto: { label: 'Motorcycle', hint: 'Ride the motorcycle', off: 'Get off \u00b7 B for the horn',
      drive: { speed: 34, reverseSpeed: 3, acceleration: 6.5, powerSpeed: 16, rolling: 0.18, drag: 0.0012, coast: 0.6, brake: 9 }, wheelbase: 1.36,
      steerLim: (v) => 0.55 / (1 + Math.abs(v) * 0.055), leanK: 0.028, leanMax: 0.62, seatY: 0.94, seatBack: 0.42, cam: 6.4, radius: 0.42 },
    heli: { label: 'Helicopter', hint: 'Fly the helicopter', off: 'Get out \u00b7 Shift up, C down', seatY: 1.32, seatBack: -0.35, cam: 13 }
  };
  const rides = {
    bike: { model: bike, x: bikeHome.x, z: bikeHome.z, y: 0.15, th: bikeHome.th, v: 0, steer: 0, lean: 0.07 },
    moto: { model: moto, x: motoHome.x, z: motoHome.z, y: 0, th: motoHome.th, v: 0, steer: 0.3, lean: 0.12 },
    heli: { model: heli, x: heliHome.x, z: heliHome.z, y: PAD.y, th: heliHome.th, v: 0, vx: 0, vz: 0, vy: 0, steer: 0, lean: 0, spool: 0, air: false }
  };
  let active = null, pin = null, clock = 0;
  const groundY = (x, z) => { const n = natureGroundAt(x, z); if (n != null) return n; const g = places.ground(x, z, 1); return g === g && g < 3 ? g : roadSD(x, z) > 0 ? 0.15 : 0; };
  const near = (foot) => { let best = null, bd = 2.2;
    if (Math.hypot(foot.st.x - rides.heli.x, foot.st.z - rides.heli.z) < 4.6 && Math.abs(foot.st.y - rides.heli.y) < 2.5) return 'heli';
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
      if (Math.abs(r.v) > 1.2 || (active === 'heli' && r.air)) return true;   /* not at speed, not in the air */
      if (active === 'heli') rotorSound(false, 0);
      if (active === 'moto') { engine(false, 0, 0); solids.setBox(motoSolid, r.x, r.z, r.th); motoSolid.off = false; }
      active = null; r.v = 0; foot.pin = null; pin = null;
      foot.st.x = r.x + Math.cos(r.th) * 0.8; foot.st.z = r.z - Math.sin(r.th) * 0.8;
      foot.st.g = foot.st.y = groundY(foot.st.x, foot.st.z); foot.look.dist = 3.4;
      return true;
    }
    if (!foot.active || foot.mode !== 'walk') return false;
    const k = near(foot); if (!k) return false;
    return mount(k, foot);
  }
  /* get on a named ride wherever it stands (the mode bar brings him to it first, js/shell.js) */
  function mount(k, foot) {
    if (active || !foot.active || foot.mode !== 'walk' || !rides[k]) return false;
    active = k; const r = rides[k], sp = SPEC[k]; r.v = 0; audio();
    if (k === 'moto') motoSolid.off = true;
    pin = foot.pin = { x: r.x, z: r.z, th: r.th, y: r.y + sp.seatY, speed: 0, seated: true, legs: 1, sink: 0.5, cam: sp.cam, fly: k === 'heli' };
    foot.look.dist = sp.cam; foot.look.pitch = 0.2;
    return true;
  }
  const heliKeys = {};
  addEventListener('keydown', (e) => { heliKeys[e.code] = 1;
    if (e.code === 'KeyB' && !e.repeat) { if (active === 'bike') bell(); else if (active === 'moto') horn(); } });
  addEventListener('keyup', (e) => { heliKeys[e.code] = 0; });
  function surfaceY(x, z, y) {
    if (Math.hypot(x - PAD.x, z - PAD.z) < PAD.r) return PAD.y;
    const n = natureGroundAt(x, z); if (n != null && n <= y + 0.4) return n;
    const g = places.ground(x, z, y);
    if (g === g) return g;
    return roadSD(x, z) > 0 ? 0.15 : 0;
  }
  function updateHeli(dt, o, night) {
    const r = rides.heli, inp = o.input, foot = o.foot;
    r.spool = damp(r.spool, 1, 0.55, dt);
    const up = o.shift ? 1 : 0, down = (heliKeys.KeyC || o.down) ? 1 : 0;
    const surf = surfaceY(r.x, r.z, r.y);
    if (!r.air && r.spool > 0.72 && up) r.air = true;
    if (r.air) {
      const vyT = up ? 4.6 : down ? -3.4 : 0;
      r.vy = damp(r.vy, vyT, 1.6, dt);
      r.th += inp.steer * 0.85 * dt * (r.spool);
      const f = [Math.sin(r.th), Math.cos(r.th)], side = [Math.cos(r.th), -Math.sin(r.th)];
      const strafe = (heliKeys.KeyQ ? 1 : 0) - (heliKeys.KeyE ? 1 : 0);
      const ax = f[0] * (inp.gas * 7.5 - inp.brake * 5.5) + side[0] * strafe * 4.5 - r.vx * 0.16;
      const az = f[1] * (inp.gas * 7.5 - inp.brake * 5.5) + side[1] * strafe * 4.5 - r.vz * 0.16;
      r.vx = clamp(r.vx + ax * dt, -34, 34); r.vz = clamp(r.vz + az * dt, -34, 34);
      const nx = r.x + r.vx * dt, nz = r.z + r.vz * dt;
      /* buildings are solid: the nose and tail may not pass through them */
      const nose = [nx + f[0] * 2.2, nz + f[1] * 2.2], tail = [nx - f[0] * 4.4, nz - f[1] * 4.4];
      if (places.solid(nose[0], r.y + 1.4, nose[1]) || places.solid(tail[0], r.y + 1.6, tail[1]) || places.solid(nx, r.y + 1.2, nz)) {
        r.vx *= 0.4; r.vz *= 0.4;
      } else { r.x = nx; r.z = nz; }
      const rr = Math.hypot(r.x, r.z); if (rr > 430) { r.x *= 430 / rr; r.z *= 430 / rr; r.vx *= 0.7; r.vz *= 0.7; }
      r.y += r.vy * dt;
      if (r.y > 145) { r.y = 145; r.vy = Math.min(r.vy, 0); }
      const s2 = surfaceY(r.x, r.z, r.y);
      if (r.y <= s2 + 0.02 && r.vy <= 0.4) {
        r.y = s2; r.vy = 0;
        if (Math.hypot(r.vx, r.vz) < 2.2 && !up) { r.air = false; r.vx = 0; r.vz = 0; }
        else { r.vx *= 0.92; r.vz *= 0.92; }
      }
    } else { r.y = surf; r.vx = 0; r.vz = 0; r.vy = 0; }
    r.v = Math.hypot(r.vx, r.vz);
    const f = [Math.sin(r.th), Math.cos(r.th)], side = [Math.cos(r.th), -Math.sin(r.th)];
    const pitch = clamp((r.vx * f[0] + r.vz * f[1]) * 0.011 + inp.gas * 0.05, -0.3, 0.34);
    const roll = clamp(-(r.vx * side[0] + r.vz * side[1]) * 0.012 - inp.steer * 0.06, -0.34, 0.34);
    heli.group.position.set(r.x, r.y, r.z); heli.group.rotation.y = r.th;
    heli.pose(r.spool, r.air ? pitch : 0, r.air ? roll : 0, night, dt, clock);
    rotorSound(true, r.spool);
    const hgt = Math.max(r.y - surf, 0);
    wash.position.set(r.x, surf + 0.06, r.z);
    wash.scale.setScalar(1 + hgt * 0.22 + Math.sin(clock * 7) * 0.06);
    wash.material.opacity = r.air && hgt < 14 ? (1 - hgt / 14) * 0.2 * r.spool : 0;
    washState.x = r.x; washState.z = r.z;
    washState.strength = r.spool > 0.3 && hgt < 15 ? r.spool * (1 - hgt / 15) : 0;
    washRings.forEach((ring, i) => { const u = (clock * 0.7 + i / 3) % 1;
      ring.position.set(r.x, surf + 0.07 + i * 0.012, r.z);
      ring.scale.setScalar(2.5 + u * (9 + hgt * 0.5));
      ring.material.opacity = washState.strength * (1 - u) * 0.34; });
    bendTufts();
    const sx = r.x + Math.sin(r.th) * 0.35, sz = r.z + Math.cos(r.th) * 0.35;
    pin.x = sx; pin.z = sz; pin.th = r.th; pin.y = r.y + 1.32; pin.speed = 0;
    foot.st.x = sx; foot.st.z = sz; foot.st.th = r.th; foot.st.g = foot.st.y = pin.y;
    let dy = r.th + Math.PI - foot.look.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    foot.look.yaw += dy * Math.min(1, dt * 2.0);
    foot.look.pitch = damp(foot.look.pitch, 0.34, 1.2, dt);
  }
  function update(dt, o) {
    clock += dt;
    const night = o.night || 0;
    if (active !== 'bike') bike.pose(0, 0.35, 0.07, night, dt);
    if (active !== 'moto') moto.pose(0, rides.moto.steer, rides.moto.lean, night, false, dt, clock);
    for (const m of padLights) m.color.setRGB(0.17, 0.16, 0.11).lerp(new THREE.Color(2.6, 2.1, 0.7), night);
    sock.rotation.y = Math.sin(clock * 0.13) * 0.9 + 0.6;
    sockCone.rotation.z = Math.PI / 2 - 0.16 - (active === 'heli' ? rides.heli.spool * 0.35 : 0) + Math.sin(clock * 2.7) * 0.05;
    if (active !== 'heli') { const h = rides.heli; h.spool = damp(h.spool, 0, 0.7, dt);
      heli.pose(h.spool, 0, 0, night, dt, clock); wash.material.opacity = 0;
      washState.strength = 0; for (const ring of washRings) ring.material.opacity = 0; bendTufts(); }
    if (!active) return;
    if (active === 'heli') { updateHeli(dt, o, night); return; }
    const r = rides[active], sp = SPEC[active], inp = o.input;
    r.v = stepSpeed(sp.drive, r.v, inp.gas - inp.brake, dt);   /* Slop New York driveSpeed, ported (MIT) */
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
  /* put a ride somewhere (brought beside him, or carried with a teleport); never while he is on it */
  function place(k, x, z, th, y, air) {
    const r = rides[k]; if (!r || active === k) return false;
    r.x = x; r.z = z; r.th = th; r.v = 0;
    r.y = y != null ? y : k === 'heli' ? surfaceY(x, z, r.y) : groundY(x, z);
    if (k === 'heli') { r.vx = 0; r.vz = 0; r.vy = 0; r.air = !!air; }
    r.model.group.position.set(r.x, r.y, r.z); r.model.group.rotation.y = r.th;
    if (k === 'moto') solids.setBox(motoSolid, r.x, r.z, r.th);
    return true;
  }
  /* carry the ride he is on to a teleport destination, keeping him seated on it */
  function moveActive(x, z, th, y, air) {
    if (!active) return false;
    const k = active; active = null;
    const ok = place(k, x, z, th, y, air);
    active = k;
    if (ok && pin) { const r = rides[k]; pin.x = r.x; pin.z = r.z; pin.th = r.th; pin.y = r.y + SPEC[k].seatY; }
    return ok;
  }
  return { group: root, hint, tryAct, update, mount, place, moveActive, get wash() { return washState; },
    dismount: (foot) => active ? tryAct(foot) : false,
    pos: (k) => { const r = rides[k]; return { x: r.x, z: r.z, y: r.y, th: r.th, v: r.v, air: !!r.air }; },
    get pad() { return { x: PAD.x, z: PAD.z, y: PAD.y }; },
    get st() { return active ? rides[active] : rides.bike; },
    get active() { return !!active; }, get kind() { return active; },
    get label() { return active ? SPEC[active].label : ''; },
    get speed() { return active ? Math.abs(rides[active].v) * 3.6 : 0; },
    get alt() { return active === 'heli' ? Math.max(rides.heli.y - 0.2, 0) : 0; } };
}
