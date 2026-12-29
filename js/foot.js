/* Mind Curator World — on foot. Stop the car, step out, walk to a building, go in, climb its stairs, sit down, look round,
   come back and drive off. What is solid comes from the buildings themselves (places.js): floors on any storey, steps and
   ramps, walls, rails and furniture; lamps, street trees and the car are in solids.js. The camera follows behind the person
   and is turned by dragging; the same damped camera the car uses is handed the new target, so the change from car to person
   and back is one smooth move. */
import * as THREE from 'three';
import { lifts } from './lift.js?v=221roadclear1';
import { solids } from './solids.js?v=221roadclear1';
import { places } from './places.js?v=221roadclear1';
import { roadSD } from './city.js?v=221roadclear1';
import { natureGroundAt, waterAt } from './nature-logic.js?v=221roadclear1';
import { jumpStep as jumpArc, swimState, SWIM } from './physics-logic.js?v=221roadclear1';
import { createCharacter } from './character.js?v=221roadclear1';

const WALK = 1.75, RUN = 4.6, R = 0.28, EYE = 1.5;
const SKATE = 4.4, SKATE_IN = 2.2;   /* the client on his board (who.skate): about two and a half times a walk out of doors, half that under a roof */
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const ring = (n, r) => { const a = []; for (let i = 0; i < n; i++) a.push([Math.cos(i / n * Math.PI * 2) * r, Math.sin(i / n * Math.PI * 2) * r]); return a; };
const RIM = ring(10, R), CORE = ring(6, 0.14);

export async function createFoot(env, drive, car) {
  const who = await createCharacter(env); who.group.visible = false; env.scene.add(who.group);
  /* v209: CEO jump (Space, a simple arc; the client's own jump in jumpStep
     below is untouched) and swimming in lake/river/sea (waterAt). Splash
     rings ride at the waterline while he swims. */
  const ceoJ = { y: 0, v: 0, air: false }; let swim = false, swimWater = null, swimOff = 0, swimLean = 0, footT = 0;
  const splashes = [];
  for (let i = 0; i < 3; i++) { const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 28),
    new THREE.MeshBasicMaterial({ color: 0xdff2f4, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.renderOrder = 5; ring.visible = false; env.scene.add(ring); splashes.push(ring); }
  addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat && active && mode === 'walk' && !pin && !who.client &&
    !/INPUT|TEXTAREA/.test(e.target.tagName || '')) input.jump = true; });
  const st = { x: 0, y: 0, z: 0, g: 0, th: 0, v: 0, run: false, pace: 0 }, input = { mx: 0, my: 0, run: false }, look = { yaw: 0, pitch: 0.2, dist: 3.4 };
  const ext = { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 58, k: 3, aim: { x: 0, z: 0 } };
  const carBox = solids.box(0, 0, 1.02, 2.45, 0); carBox.off = true;
  let ride = null, active = false, hint = '', mode = 'walk', T = 0, D = 1, seated = '', chair = null, roofY = 0, stair = 0; const from = { x: 0, z: 0, th: 0 };
  const SEAT = { side: 0.38, back: 0.15, h: 0.45 };   /* where the driver sits in our car: metres left of centre, behind centre, hip height */
  const sun = Math.atan2(-env.sunDir.x, -env.sunDir.z), sunLen = Math.min(1.1, Math.hypot(env.sunDir.x, env.sunDir.z) / Math.max(0.2, env.sunDir.y));

  const baseY = (x, z) => { const n = natureGroundAt(x, z); return n != null ? n : roadSD(x, z) > 0 ? 0.15 : 0; };
  /* can a body stand at (x, z) coming from the floor at height y? returns that floor's height, or NaN */
  function stand(x, z, y) {
    const g = places.ground(x, z, y); if (g !== g) return NaN;
    if (lifts.blocked(x, g, z)) return NaN;
    if (places.hit(x, z, g, 2)) return NaN;
    for (const c of CORE) if (places.hit(x + c[0], z + c[1], g, 1)) return NaN;
    for (const c of RIM) if (places.hit(x + c[0], z + c[1], g, 0)) return NaN;
    return g;
  }
  const doorSide = (s) => { const f = drive.st.th; return { x: drive.st.x + s * -Math.cos(f) * 1.55 + Math.sin(f) * 0.25, z: drive.st.z + s * Math.sin(f) * 1.55 + Math.cos(f) * 0.25 }; };
  const free = (q) => { const c = { x: q.x, z: q.z }; solids.resolve(c, R); return Math.hypot(c.x - q.x, c.z - q.z) < 0.05 && (!places.at(q.x, q.z) || !places.ready(q.x, q.z) || stand(q.x, q.z, baseY(q.x, q.z)) === stand(q.x, q.z, baseY(q.x, q.z))); };

  /* the driver's seat; the spot beside the open door where the clips start and end; and the spot behind the door's swing where he
     stands, turned to the car, with his right hand on the door's trailing edge to open it or push it shut */
  const local = (lx, lz) => { const f = drive.st.th; return { x: drive.st.x + Math.cos(f) * lx + Math.sin(f) * lz, z: drive.st.z - Math.sin(f) * lx + Math.cos(f) * lz }; };
  const seat = () => local(SEAT.side, -SEAT.back);
  const beside = () => local(SEAT.side + who.side, -SEAT.back);
  const atDoor = () => local(SEAT.side + who.side - 0.07, -SEAT.back - 0.57);
  const TURN = -0.35, CLIP = 1.5;
  /* someone else has the wheel (chauf: company.js says so): then the door that is his is the passenger's. pass: he is sitting in that seat.
     psit: 0..1, how far he is down in it during the move. The sitting pose has his hips SITB behind where he stands. */
  let chauf = false, pass = false, psit = 0; const SITB = 0.47;
  const seat2 = () => local(-SEAT.side, -SEAT.back + SITB), beside2 = () => local(-SEAT.side - 1.04, -SEAT.back), atDoor2 = () => local(-SEAT.side - 1.09, -SEAT.back - 0.57);
  const sinkIn = () => Math.max(0, 0.59 * who.height / 1.78 - SEAT.h - 0.08);
  /* a short script of moves: each { t, on?(), run?(k) } is played in turn; the last one hands control back */
  let seq = null, si = 0;
  function runSeq(list) { seq = list; si = 0; T = D = list[0].t; if (list[0].on) list[0].on(); mode = 'seq'; st.v = 0; }
  const slide = (to, th) => { from.x = st.x; from.z = st.z; from.th = st.th; return (k) => { const e = k * k * (3 - 2 * k); let d = th - from.th; d = Math.atan2(Math.sin(d), Math.cos(d)); st.x = from.x + (to.x - from.x) * e; st.z = from.z + (to.z - from.z) * e; st.th = from.th + d * e; st.pace = Math.hypot(to.x - from.x, to.z - from.z) / (D || 1); }; };
  function canExit() { return !active && Math.abs(drive.st.v) < 0.6 && !drive.spinning && mode !== 'seq'; }
  const sm = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  /* getting out: the car is switched off and held, the door swings open, he climbs out, steps back clear of it and pushes it shut */
  let waitBody = false;
  function exit() {
    if (!canExit()) return false;
    if (pass) return exitPass();
    /* nobody gets out of a car before he is there to be seen: if his model is still on its way, the door waits for it */
    if (who.load && !who.here) { if (!waitBody) { waitBody = true; who.load().then(() => { waitBody = false; exit(); }); } return true; }
    drive.park(true); carBox.off = false; solids.setBox(carBox, drive.st.x, drive.st.z, drive.st.th);
    const real = who.side > 0.3 && free(beside()) && free(atDoor());
    const q = real ? beside() : (() => { let a = doorSide(1); if (!free(a)) { const b = doorSide(-1); if (free(b)) a = b; else solids.resolve(a, R); } return a; })();
    st.x = q.x; st.z = q.z; st.g = st.y = baseY(q.x, q.z); st.th = drive.st.th; st.v = 0; look.yaw = drive.st.th + Math.PI - 0.5; look.pitch = 0.16; chair = null;
    active = true; who.group.visible = true; who.blob.visible = true; ext.k = 2.2; drive.cam.ext = ext; mode = 'walk';
    if (real) { let run; runSeq([
      { t: who.dur('alight', CLIP), on() { who.play('alight', CLIP); seated = 'alight'; }, run(k) { car.door(Math.min(1, k * D / 0.38)); } },
      { t: 0.5, on() { seated = ''; run = slide(atDoor(), drive.st.th + TURN); }, run(k) { run(k); } },
      { t: 0.8, on() { st.pace = 0; who.play('door', 2.0); }, run(k) { car.door(1 - sm(k * 0.8 / 0.46)); } }]); }
    place(0); return true;
  }
  function nearDoor() { const a = chauf ? beside2() : beside(), b = chauf ? atDoor2() : atDoor(); return Math.abs(st.g - baseY(st.x, st.z)) < 0.3 && Math.min(Math.hypot(st.x - a.x, st.z - a.z), Math.hypot(st.x - b.x, st.z - b.z)) < 1.6; }
  /* F gets him in from anywhere beside the car, not only from the driver's door. As it was (to v171) the key answered within 1.6 m of the spot by that door and
     nowhere else: beside the front wheel, at either bumper and all along the passenger's side it did nothing and showed nothing (qa: c61/car.mjs). Now it
     answers within a metre and a half of the car's body all round, and he walks round the nearer end of it to his door. */
  const CARW = 1.02, CARL = 2.45, REACH = 1.5;
  const carLocal = () => { const f = drive.st.th, dx = st.x - drive.st.x, dz = st.z - drive.st.z; return { x: dx * Math.cos(f) - dz * Math.sin(f), z: dx * Math.sin(f) + dz * Math.cos(f) }; };
  const carGap = () => { const c = carLocal(); return Math.hypot(Math.max(0, Math.abs(c.x) - CARW), Math.max(0, Math.abs(c.z) - CARL)); };
  /* the corners to walk by on the way to the driver's door: none from his own side, one from either end, two from the far side; null if one of them is not clear ground */
  function wayRound() { const c = carLocal(), X = SEAT.side + who.side + 0.25, Z = CARL + 0.6, pts = [];
    if (c.x < 0.9 || Math.abs(c.z) > CARL + 0.15) { const e = c.z > 0.6 ? 1 : -1; if (c.x < -CARW && Math.abs(c.z) < CARL + R) pts.push(local(Math.min(c.x, -CARW - 0.45), e * Z)); if (c.x < X - 0.1) pts.push(local(X, e * Z)); }
    for (const q of pts) if (!free(q)) return null; return pts; }
  function nearCar() { if (nearDoor()) return true; if (chauf || !active || Math.abs(st.g - baseY(st.x, st.z)) >= 0.3 || carGap() > REACH) return false; return !!wayRound(); }
  const walkTo = (pts) => { let run; return pts.map((q) => ({ t: 0.3, on() { const d = Math.hypot(q.x - st.x, q.z - st.z); T = D = Math.max(0.3, d / 1.9); run = slide(q, Math.atan2(q.x - st.x, q.z - st.z)); }, run(k) { run(k); } })); };
  /* getting in: he steps to the door, pulls it open, sits in, pulls it shut; only then is the car his to drive */
  function enter() {
    if (!active || mode !== 'walk' || !nearCar()) return false;
    if (chauf) { let run; psit = 0; runSeq([
      { t: 0.4, on() { run = slide(atDoor2(), drive.st.th - TURN); }, run(k) { run(k); } },
      { t: 0.95, on() { st.pace = 0; who.play('door', 2.0); }, run(k) { car.door2(sm((k * 0.95 - 0.38) / 0.5)); } },
      { t: 0.5, on() { run = slide(beside2(), drive.st.th + Math.PI / 2); }, run(k) { run(k); } },
      { t: 1.3, on() { st.pace = 0; run = slide(seat2(), drive.st.th); }, run(k) { run(Math.min(1, k * 1.15)); st.pace = 0; psit = sm(k * 1.6); } },
      { t: 0.4, run(k) { car.door2(1 - k); }, on() {} },
      { t: 0.01, on() { seatPass(); } }]);
      return true; }
    if (!(who.side > 0.3)) { seatIn(); return true; }
    runSeq(walkTo(wayRound() || []).concat(boardSteps()));
    return true;
  }
  function boardSteps() { let run; return [
      { t: 0.4, on() { run = slide(atDoor(), drive.st.th + TURN); }, run(k) { run(k); } },
      { t: 0.95, on() { st.pace = 0; who.play('door', 2.0); }, run(k) { car.door(sm((k * 0.95 - 0.38) / 0.5)); } },
      { t: 0.4, on() { run = slide(beside(), drive.st.th); }, run(k) { run(k); } },
      { t: who.dur('board', CLIP), on() { st.pace = 0; who.play('board', CLIP); seated = 'board'; } },
      { t: 0.36, run(k) { car.door(1 - k); }, on() {} },
      { t: 0.01, on() { seated = ''; seatIn(); } }]; }
  /* whoever was driving him has got out so that he can drive: he gets out of the passenger's door, walks round the back of the car and gets in
     at the wheel, of his own accord (he said he would drive: he is not made to walk it step by step) */
  function takeWheel() { if (!pass || mode === 'seq' || Math.abs(drive.st.v) > 0.3) return false; chauf = false;
    if (!(who.side > 0.3)) { pass = false; psit = 0; seatIn(); return true; }
    let run; const f = () => drive.st.th, a = () => local(-SEAT.side - 1.15, -2.95), b = () => local(SEAT.side + who.side + 0.1, -2.95), sp = 1.45, d0 = atDoor2(), len = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
    return exitPass([
      { t: Math.max(0.4, len(d0, a()) / sp), on() { run = slide(a(), f() + Math.PI); }, run(k) { run(k); } },
      { t: Math.max(0.4, len(a(), b()) / sp), on() { run = slide(b(), f() + Math.PI / 2); }, run(k) { run(k); } },
      { t: Math.max(0.4, (len(b(), atDoor()) - 0.5) / sp), on() { const q = atDoor(), c = local(SEAT.side + who.side + 0.1, -SEAT.back - 1.1); run = slide(c, f()); }, run(k) { run(k); } }].concat(boardSteps())); }
  function seatPass() { active = false; mode = 'walk'; seq = null; pass = true; psit = 1; carBox.off = true; car.door2(0); drive.cam.ext = null; drive.cam.t = 0; who.group.visible = true; who.blob.visible = false; }
  /* out of the passenger's seat: the same, the other way about */
  function exitPass(more) { drive.park(true); carBox.off = false; solids.setBox(carBox, drive.st.x, drive.st.z, drive.st.th); const q = seat2(); pass = false; psit = 1;
    st.x = q.x; st.z = q.z; st.g = st.y = baseY(q.x, q.z); st.th = drive.st.th; st.v = 0; look.yaw = drive.st.th + Math.PI + 0.5; look.pitch = 0.16; chair = null;
    active = true; who.group.visible = true; who.blob.visible = true; ext.k = 2.2; drive.cam.ext = ext; let run;
    const b = beside2(), ok = free(b); if (!ok) { const a = doorSide(1); solids.resolve(a, R); b.x = a.x; b.z = a.z; }
    runSeq([
      { t: 0.45, on() {}, run(k) { car.door2(sm(k)); } },
      { t: 1.2, on() { st.g = st.y = baseY(b.x, b.z); run = slide(b, drive.st.th + Math.PI / 2); }, run(k) { run(k); st.pace = 0; psit = 1 - sm(k * 1.5); } },
      { t: 0.5, on() { psit = 0; run = slide(ok ? atDoor2() : b, drive.st.th - TURN); }, run(k) { run(k); } },
      { t: 0.7, on() { st.pace = 0; who.play('door', 2.0); }, run(k) { car.door2(1 - sm(k * 0.7 / 0.46)); } }].concat(more || []));
    place(0); return true; }
  function seatIn() { swim = false; swimOff = 0; ceoJ.air = false; ceoJ.y = 0; active = false; mode = 'walk'; seq = null; who.group.visible = false; who.blob.visible = false; carBox.off = true; car.door(0); drive.cam.ext = null; drive.cam.t = 0; drive.park(false); }
  /* sitting: walk up to a seat; the same key sits him down and stands him up */
  function sit() { const s = places.seat(st.x, st.g, st.z); if (!s || mode !== 'walk') return false; chair = s; mode = 'tosit'; T = D = 0.4; from.x = st.x; from.z = st.z; from.th = st.th; from.yaw = look.yaw; from.pitch = look.pitch; st.v = 0; return true; }
  function rise() { if (mode !== 'sat') return false; const d = who.play('stand', 1.3); mode = 'rise'; T = D = d || 0.3; return true; }
  /* standing up from a chair pushed in at a table leaves him where no body fits: step to the nearest spot on the same floor where one does */
  function clear() { if (stand(st.x, st.z, st.g) === stand(st.x, st.z, st.g)) return;
    for (let r = 0.15; r <= 1.8; r += 0.15) for (let i = 0; i < 16; i++) { const a = st.th + Math.PI + i * Math.PI / 8 * (i % 2 ? 1 : -1), x = st.x + Math.sin(a) * r, z = st.z + Math.cos(a) * r, g = stand(x, z, st.g); if (g === g && Math.abs(g - st.g) < 0.3) { st.x = x; st.z = z; st.g = g; return; } } }
  /* F: out of the car when it is nearly still; on foot: sit, stand, or back into the car */
  /* held to a spot by something he has stepped onto or taken up (a treadmill, weights): { x, z, th, speed, run }. He does not walk
     off by the stick; his legs go at `speed` as if he did. Whatever pinned him lets him go. */
  let pin = null;
  function act() { if (pin) return false; if (!active) return exit(); if (mode === 'sat') return rise(); if (mode !== 'walk') return false; if (places.seat(st.x, st.g, st.z)) return sit(); { const n = lifts.near(st.x, st.g, st.z); if (n) { ride = n.L; mode = 'lift'; st.v = 0; return ride.board(n.i, st, look); } } return enter(); }

  const fp = { yaw: 0, pitch: 0.3 }, _eye = new THREE.Vector3(), _es = new THREE.Vector3(), _wl = new THREE.Vector3(), _wr = new THREE.Vector3(), _wh = [_wl, _wr]; let fpOn = false;
  const q = { x: 0, z: 0 }; let skOn = false, skM = 0, skTop = SKATE, skBrake = false, skHit = false;
  /* the client on his feet (who.afoot): he walks, the board in his hand, and rides it when asked (bd; the Skateboard button, js/client/pad.js).
     jp: a jump. ph 1 he sinks, 2 he is in the air (y, v: how high, how fast), 3 he lands; kind 'foot', or a trick on the board. Only his
     height changes: where he is on the ground, and what stops him there, are the walker's as ever, so a jump goes through nothing */
  let bd = false, skTrick = ''; const jp = { ph: 0, t: 0, y: 0, v: 0, T: 1, kind: '' };
  const legs = () => !!(who.skate && who.motion && who.afoot);
  function jumpStep(dt, mo, sk) {
    const J = mo.JUMPS, want = !!input.jump, tr = input.trick || ''; input.jump = false; input.trick = '';
    if (jp.ph === 0) {
      if (!(want || tr) || stair > 0.5) return;
      if (sk) { const s0 = mo.out.state; if (s0 === 'ride' || s0 === 'push' || s0 === 'manual') { jp.kind = J[tr] ? tr : 'ollie'; jp.ph = 2; jp.t = 0; jp.y = 0; jp.v = J[jp.kind].up; skTrick = jp.kind; } }
      else if (want && !mo.out.hold && mo.out.onfoot > 0.9) { jp.kind = 'foot'; jp.ph = 1; jp.t = 0; jp.y = 0; }
    } else if (jp.ph === 1) { jp.t += dt; if (jp.t >= J.foot.pre) { jp.ph = 2; jp.t = 0; jp.y = 0; jp.v = J.foot.up; jp.T = 2 * J.foot.up / mo.G; } }
    else if (jp.ph === 2) { jp.t += dt; jp.v -= mo.G * dt; jp.y += jp.v * dt;
      const top = roofY ? Math.max(0, roofY - st.y - 2.0) : 9; if (jp.y > top) { jp.y = top; if (jp.v > 0) jp.v = 0; }   /* under a ceiling he goes no higher than his head allows */
      if (jp.y <= 0 && jp.v <= 0) { jp.y = 0; jp.v = 0; jp.t = 0; jp.ph = jp.kind === 'foot' ? 3 : 0; } }
    else { jp.t += dt; if (jp.t >= J.foot.post) jp.ph = 0; }
  }
  /* (the client) the stick as he is to follow it. A tap of the key is a step: let go in under TAP seconds, what it asked for is his for the rest of them.
     As it was, a tap of a tenth of a second moved him 6 cm, which is nothing to the eye (v170; qa: client-real-foot-test-v171.mjs). The CEO's is the stick as it is. */
  let ix = 0, iy = 0; const tp = { on: false, t: 0, mx: 0, my: 0, left: 0 }, TAP = 0.45;
  function stick(dt) { ix = input.mx; iy = input.my; if (!legs()) return;
    if (Math.hypot(ix, iy) > 0.05) { if (!tp.on) { tp.on = true; tp.t = 0; } tp.t += dt; tp.mx = ix; tp.my = iy; tp.left = Math.max(0, TAP - tp.t); }
    else { tp.on = false; if (tp.left > 0) { tp.left -= dt; ix = tp.mx; iy = tp.my; } } }
  function step(dt) {
    /* the way to go: the stick is read against where the camera is looking */
    const mo = who.skate && who.motion ? who.motion : null, lg = !!mo && !!who.afoot, sk = !!mo && (lg ? !!mo.out.ride : stair < 0.5), held0 = lg && (mo.out.hold || jp.ph === 1 || jp.ph === 3); skOn = lg ? bd && stair < 0.5 : sk; skM = held0 ? 0 : Math.min(1, Math.hypot(ix, iy));   /* the client walks, and rides when he has asked to and the ground is level; putting the board down or picking it up he stands where he is */
    if (lg) jumpStep(dt, mo, sk);
    /* v209 swim state from the water under him (only when his floor is down
       at the waterline, never from the bridge deck); CEO jump arc */
    swimWater = waterAt(st.x, st.z);
    swim = swimState(swim, swimWater && st.g < swimWater.y + 0.35 ? swimWater : null);
    if (!who.client) { const want = !!input.jump; input.jump = false;
      jumpArc(ceoJ, want && stair < 0.5 && !swim, dt); }
    const m = held0 ? 0 : Math.min(1, Math.hypot(ix, iy)), run = input.run && m > 0.5 && stair < 0.5 && !sk && !swim, sp = (sk ? (skTop = roofY ? SKATE_IN : SKATE) * m : (run ? RUN : WALK) * m * (1 - 0.3 * stair)) * (swim ? SWIM.speed : 1);   /* v209: swimming is slower */
    const fx = -Math.sin(look.yaw), fz = -Math.cos(look.yaw), rx = -fz, rz = fx;      /* forward = away from the camera */
    let dx = 0, dz = 0; const wasB = skBrake; skBrake = false;
    if (m > 0.05) { dx = (fx * iy + rx * ix) / m; dz = (fz * iy + rz * ix) / m; let d = Math.atan2(dx, dz) - st.th; d = Math.atan2(Math.sin(d), Math.cos(d));
      if (!sk) st.th += d * Math.min(1, dt * 11);
      else if (wasB ? Math.abs(d) > 1.5 && st.v > 0.5 : Math.abs(d) > 2.1 && st.v > 1.5) skBrake = true;                       /* the stick pulled back against the way he rolls: he brakes, and turns once he is slow */
      else { const w = mo.turnRate(st.v) * dt; st.th += Math.max(-w, Math.min(w, d * Math.min(1, dt * 8))); } }   /* a board turns in an arc: tight when slow, wide when fast */
    if (sk) { st.v = mo.roll(st.v, dt, sp, mo.out, m > 0.05, skBrake); st.run = false; dx = Math.sin(st.th); dz = Math.cos(st.th); }   /* it gains speed with each kick (js/client/motion.js), goes the way it points, and rolls on when the stick is let go */
    else { st.v = damp(st.v, sp, 10, dt); st.run = run; }
    if (st.v > 0.02 && (m > 0.05 || sk)) {
      const ds = st.v * dt; q.x = st.x + dx * ds; q.z = st.z + dz * ds; solids.resolve(q, R);
      /* a rise taller than a step is a wall: slide along it one axis at a time, or stay put */
      let g = stand(q.x, q.z, st.g), nx = q.x, nz = q.z;
      if (g !== g) { g = stand(q.x, st.z, st.g); nx = q.x; nz = st.z; if (g !== g) { g = stand(st.x, q.z, st.g); nx = st.x; nz = q.z; } }
      const ox = st.x, oz = st.z;
      if (g === g && Math.abs(nx) < 400 && Math.abs(nz) < 400) { st.x = nx; st.z = nz; st.g = g; } else st.v *= 0.6;
      if (sk && ds > 1e-4 && Math.hypot(st.x - ox, st.z - oz) < ds * 0.3) { if (st.v > 2) skHit = true; st.v *= 0.5; }   /* the board has run into something: it does not grind on at speed */
    } else { q.x = st.x; q.z = st.z; if (solids.resolve(q, R)) { const g = stand(q.x, q.z, st.g); if (g === g) { st.x = q.x; st.z = q.z; st.g = g; } } }
    stair = damp(stair, Math.abs(st.g - st.y) > 0.05 ? 1 : 0, 6, dt);
    st.y = damp(st.y, st.g, 13, dt);
  }
  function place(dt) {
    const sitting = mode === 'sit' || mode === 'sat' || mode === 'rise';
    let carK = null;
    if (seated) { /* the move itself carries him between the seat and the road; the seat in our car is lower than the one the move was made for */
      const q = seat(), k = Math.max(0, Math.min(1, T / D)), s = seated === 'alight' ? k : 1 - k; carK = s; const sink = (who.afoot ? sinkIn() : Math.max(0, 0.59 * who.height / 1.78 - SEAT.h)) * s * s;
      who.group.position.set(q.x, st.y - sink, q.z); who.group.rotation.y = drive.st.th; st.th = drive.st.th;
    } else if (mode === 'lie') { who.group.rotation.order = 'YXZ'; who.group.position.set(bed.x, bed.y, bed.z); who.group.rotation.set(-Math.PI / 2 * bed.k, bed.th, 0); }
    else { const bob = swim ? Math.sin(footT * 2.2) * 0.05 : 0;
      swimOff = damp(swimOff, swim && swimWater ? swimWater.y - SWIM.sink - st.y + bob : 0, 5, dt || 0.016);
      swimLean = damp(swimLean, swim ? 0.32 : 0, 5, dt || 0.016);
      who.group.position.set(st.x, st.y - (mode === 'seq' ? psit * sinkIn() : pin ? pin.sink || 0 : 0) + (mode === 'walk' && jp.ph === 2 ? jp.y : 0) + ceoJ.y + (mode === 'walk' ? swimOff : 0), st.z);
      who.group.rotation.y = st.th; who.group.rotation.x = mode === 'walk' ? swimLean : 0;
      splashes.forEach((ring, i) => { ring.visible = swim && mode === 'walk';
        if (ring.visible) { const u = (footT * 0.55 + i / 3) % 1;
          ring.position.set(st.x, swimWater.y + 0.03, st.z); ring.scale.setScalar(0.7 + u * 2.4);
          ring.material.opacity = (1 - u) * (st.v > 0.15 ? 0.55 : 0.3); } }); }
    const ws = { speed: mode === 'walk' ? (pin ? pin.speed || 0 : st.v) : (mode === 'seq' && !seated) || mode === 'lift' ? (st.pace || 0) : 0, run: mode === 'walk' && (pin ? !!pin.run : st.run), seated: mode === 'sit' || mode === 'sat' || (mode === 'seq' && psit > 0.35) || !!(pin && pin.seated), legs: mode === 'seq' ? psit * 1.2 : pin ? pin.legs || 0 : 0 };
    if (who.skate && who.afoot) { const off = mode !== 'walk' || !!pin || stair > 0.5; if (off) { bd = false; jp.ph = 0; jp.y = 0; }
      ws.skate = !off && bd; ws.now = off; ws.stick = off ? 0 : skM; ws.brake = skBrake; ws.hit = skHit; skHit = false; ws.th = st.th; ws.top = skTop; ws.roof = roofY > 0;
      ws.seat = carK != null ? (carK > 0.45 ? 'drive' : '') : ws.seated ? 'sit' : ''; if (pin && pin.seated) ws.seat = 'sit'; ws.car = carK;
      ws.jump = jp.ph && jp.kind === 'foot' ? (jp.ph === 1 ? 0.33 * jp.t / who.motion.JUMPS.foot.pre : jp.ph === 2 ? 0.33 + 0.42 * Math.min(1, jp.t / jp.T) : 0.75 + 0.25 * Math.min(1, jp.t / who.motion.JUMPS.foot.post)) : null;
      ws.trick = skTrick; skTrick = ''; ws.air = jp.ph === 2; ws.jy = jp.ph === 2 ? jp.y : 0; ws.manual = !!input.manual; ws.more = moreNow; }
    else if (who.skate) { ws.skate = mode === 'walk' && !pin && skOn; ws.stick = mode === 'walk' && !pin ? skM : 0; ws.push = skM > 0.05; ws.brake = skBrake; ws.hit = skHit; skHit = false; ws.th = st.th; ws.top = skTop; ws.roof = roofY > 0; }
    who.update(dt, ws);
    /* seated: through his own eyes. The view sits where his eyes are and looks where he faces, a little down, so the table, the plate
       and his hands are what he sees; dragging looks round within what a neck allows. His head is behind the lens, never in it. */
    if (mode === 'sat' || mode === 'sit') {
      roofY = places.roof(st.x, st.z, st.y); who.group.visible = true; who.blob.material.opacity = 0;
      const e = who.eye ? who.eye(_eye) : null, fx = Math.sin(st.th), fz = Math.cos(st.th);
      if (!e) _eye.set(st.x - fx * 0.4, st.y + 1.14, st.z - fz * 0.4);
      if (mode === 'sit' && !fpOn) { fpOn = true; fp.yaw = 0; fp.pitch = 0.5; _es.copy(_eye); }
      _es.lerp(_eye, 1 - Math.exp(-8 * dt));                                   /* the small sway of sitting is eased out of the view */
      const yaw = st.th + fp.yaw, cp = Math.cos(fp.pitch);
      ext.p.set(_es.x + fx * 0.11, _es.y + 0.075, _es.z + fz * 0.11);
      ext.l.set(ext.p.x + Math.sin(yaw) * cp * 3, ext.p.y - Math.sin(fp.pitch) * 3, ext.p.z + Math.cos(yaw) * cp * 3);
      ext.fov = innerHeight > innerWidth ? 76 : 64; ext.k = damp(ext.k, mode === 'sat' ? 14 : 5, 4, dt); ext.aim.x = st.x; ext.aim.z = st.z; return;
    }
    if (fpOn) { fpOn = false; ext.k = 3; }
    /* the camera: behind and above, pulled in where a wall or a ceiling is in the way */
    /* (the client is seen whole, his feet and the board under them with ground to spare: the view is from a little further back and aimed lower. As it was, a
       person's feet came 6% of the picture above its bottom edge out of doors and below it under a roof; qa: client-camera-test-v168.mjs) */
    const cl = !!who.client && mode !== 'sat' && mode !== 'sit';
    const back = sitting ? 0.45 : 0, hx = st.x - Math.sin(st.th) * back, hy = st.y + swimOff * 0.6 + (mode === 'sat' || mode === 'sit' ? 1.2 : cl ? EYE - 0.25 : EYE), hz = st.z - Math.cos(st.th) * back; roofY = places.roof(st.x, st.z, st.y);
    { const b = who.blob, k = roofY ? 0 : 1, p = who.group.position; b.position.set(p.x - Math.sin(st.th) * back + Math.sin(sun) * 0.34 * sunLen * k, st.y + 0.025, p.z - Math.cos(st.th) * back + Math.cos(sun) * 0.34 * sunLen * k); b.rotation.y = sun; b.scale.set(0.8, 1, 0.8 + 0.75 * sunLen * k); b.material.opacity = seated || pin ? 0 : roofY ? 1 : 0.7; }
    const far = pin && pin.cam ? pin.cam : look.dist + (cl ? 0.5 : 0), want = pin && pin.fly ? far : mode === 'lift' && look.cap ? Math.min(far, look.cap) : roofY ? Math.min(far, 2.7) : far, cp = Math.cos(look.pitch), sx = Math.sin(look.yaw) * cp, sy = Math.sin(look.pitch), sz = Math.cos(look.yaw) * cp;
    let d = want;
    for (let i = 1; i <= 12; i++) { const k = want * i / 12, x = hx + sx * k, y = hy + sy * k + 0.2, z = hz + sz * k; if (solids.blocked(x, z, 0.2) || places.solid(x, y, z) || places.solid(x, y - 0.25, z) || places.solid(x, y + 0.2, z)) { d = Math.max(0.45, want * (i - 1.5) / 12); break; } }
    /* squeezed against a wall: look through his eyes rather than at the back of his head */
    if (d < 0.9) d = 0.05; who.group.visible = d >= 0.9 || !!window.__mcwShow;
    const cx = hx + sx * d, cz = hz + sz * d; let cy = hy + sy * d + 0.25; const gy = places.ground(cx, cz, st.g);
    cy = Math.max((gy === gy ? gy : st.y) + 0.3, cy); if (roofY) cy = Math.min(roofY - 0.25, cy);
    ext.p.set(cx, cy, cz); ext.l.set(hx - sx * 2, hy + 0.1 - sy * 0.6 - (cl ? 0.35 : 0), hz - sz * 2); ext.fov = innerHeight > innerWidth ? 70 : 58;
    ext.k = damp(ext.k, 16, 1.6, dt); ext.aim.x = st.x; ext.aim.z = st.z;
  }
  /* (the client) more: this is time made up within the same picture (js/main.js). A jump or a trick is given no more than SHOW seconds (a tenth) of itself to a picture, so that
     where pictures come one a second it is still seen: as it was (v171) the whole of a jump went by between two pictures (qa: c61/acts.mjs) */
  let spent = 0, moreNow = false; const SHOW = 0.1;
  function update(dt, more) {
    footT += dt;
    if (!more) spent = 0; else if (jp.ph && spent >= SHOW - 1e-6) return; spent += dt; moreNow = !!more;
    places.update(dt, active ? st : { x: drive.st.x, y: 0, z: drive.st.z }, active);
    if (!active) { hint = canExit() && drive.speed < 4 ? 'out' : '';
      /* in the car he is there to be seen through the glass: at the wheel, or beside whoever drives him */
      const real = who.side > 0.3 && (!!who.real || !!who.afoot); car.see(real, 'me');
      if (real) { const q = pass ? seat2() : local(SEAT.side, -SEAT.back + SITB); who.group.visible = true; who.blob.visible = false; who.group.position.set(q.x, -sinkIn(), q.z); who.group.rotation.y = drive.st.th; st.x = q.x; st.z = q.z; st.th = drive.st.th; const ws = { speed: 0, run: false, seated: true, legs: 1.2 };
        /* the client: at the wheel his hands are on it, at a quarter to three */
        if (who.afoot) { ws.now = true; ws.seat = pass ? 'sit' : 'drive'; ws.th = st.th; ws.roof = false; if (!pass) { const a = local(SEAT.side + 0.165, 0.47), b = local(SEAT.side - 0.165, 0.47); _wl.set(a.x, 0.93, a.z); _wr.set(b.x, 0.93, b.z); ws.wheel = _wh; } bd = false; jp.ph = 0; }
        who.update(dt, ws); }
      return; }
    car.see(false, 'me');
    lifts.update(dt);
    solids.setBox(carBox, drive.st.x, drive.st.z, drive.st.th);
    if (mode === 'lie') { st.v = 0; bed.k = Math.min(1, bed.k + dt * 1.4); }
    else if (mode === 'walk' && pin) { const k = Math.min(1, dt * 6); st.v = 0; st.run = false; st.x += (pin.x - st.x) * k; st.z += (pin.z - st.z) * k; let d = pin.th - st.th; d = Math.atan2(Math.sin(d), Math.cos(d)); st.th += d * k; if (pin.y != null) { st.g = pin.y; st.y = damp(st.y, st.g, 13, dt); } }
    else if (mode === 'walk') { stick(dt); const n = Math.max(1, Math.round(dt / (1 / 120))); for (let i = 0; i < n; i++) step(dt / n); }
    else if (mode === 'lift') { if (ride.step(dt) === 'done') { mode = 'walk'; ride = null; look.cap = 0; st.pace = 0; } }
    else if (mode === 'seq') { T -= dt; st.v = 0; const c = seq[si]; if (c.run) c.run(1 - Math.max(0, T / D));
      if (T <= 0) { if (seated) { const b = beside(); st.x = b.x; st.z = b.z; st.th = drive.st.th; if (seated === 'alight') seated = ''; } si++; if (!seq) return; if (si >= seq.length) { seq = null; mode = 'walk'; st.pace = 0; } else { T = D = seq[si].t; if (seq[si].on) seq[si].on(); if (!active) return; } } }
    else { T -= dt; st.v = 0;
      if (mode === 'tosit') { const k = sm(1 - Math.max(0, T / D)); let d = chair.th - from.th; d = Math.atan2(Math.sin(d), Math.cos(d)); st.x = from.x + (chair.x - from.x) * k; st.z = from.z + (chair.z - from.z) * k; st.th = from.th + d * k; st.g = chair.y;
        { let e = chair.th + Math.PI - from.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); look.yaw = from.yaw + e * k; look.pitch = from.pitch + (0.1 - from.pitch) * k; }   /* the view swings round behind him, to look where he looks: into the room */ st.y = damp(st.y, st.g, 13, dt);
        if (T <= 0) { const dd = who.play('sit', 1.3); mode = 'sit'; T = D = dd || 0.3; } }
      else if (T <= 0) { if (mode === 'sit') mode = 'sat'; else if (mode !== 'sat') { if (mode === 'rise') clear(); mode = 'walk'; } } }
    /* a soft seat gives under him: he sinks into it as he sits and comes up out of it as he stands */
    if (chair && chair.drop && (mode === 'sit' || mode === 'sat' || mode === 'rise')) { const k = mode === 'sat' ? 1 : mode === 'sit' ? 1 - Math.max(0, T / D) : Math.max(0, T / D); st.g = st.y = chair.y - chair.drop * k; }
    place(dt);
    hint = mode === 'sat' ? 'stand' : mode !== 'walk' || pin ? '' : swim ? 'Swimming' : places.seat(st.x, st.g, st.z) ? 'sit' : lifts.near(st.x, st.g, st.z) ? 'lift' : nearCar() ? 'in' : '';
  }
  /* lying down (a bed): feet at (x, y, z), head the other way from th; the view stays where he stood. wake() stands him back there */
  const bed = { x: 0, y: 0, z: 0, th: 0, k: 0 };
  function lie(x, y, z, th) { if (!active || mode !== 'walk') return false; bed.x = x; bed.y = y; bed.z = z; bed.th = th; bed.k = 0; mode = 'lie'; st.v = 0; return true; }
  function wake() { if (mode !== 'lie') return false; mode = 'walk'; who.group.rotation.set(0, st.th, 0); return true; }
  return {
    get pin() { return pin; }, set pin(v) { pin = v || null; }, lie, wake, st, input, look, act, exit, enter, update, sit, rise, stand,
    takeWheel, /* the client's board: asked for or not; whether it can be asked for here; what he is doing on it */ get board() { return bd; }, set board(v) { bd = !!v && legs() && active && mode === 'walk' && !pin && stair < 0.5; }, get canBoard() { return legs() && active && mode === 'walk' && !pin && stair < 0.5; }, get jumping() { return jp.ph || (ceoJ.air ? 2 : 0); }, get swimming() { return swim; }, /* what he is in the middle of, by name (the ?dbg line) */ get doing() { return jp.ph ? (jp.kind === 'foot' ? 'jump' : jp.kind === 'kick' ? 'kickflip' : jp.kind === 'shuv' ? 'shove-it' : jp.kind) : mode === 'seq' ? 'car' : ''; }, /* how far he is from the car's body, in metres */ get carGap() { return carGap(); }, get active() { return active; }, get pass() { return pass; }, get chauf() { return chauf; }, set chauf(v) { chauf = !!v; }, get firstPerson() { return fpOn; }, get mode() { return mode; }, get chair() { return mode === 'sat' ? chair : null; }, who, get hint() { return hint; }, get inside() { return active && roofY > 0; }, get where() { return active ? places.name(st.x, st.z) : ''; },
    /* dragging turns the view */
    turn(dx, dy) { if (fpOn) { fp.yaw = Math.max(-1.25, Math.min(1.25, fp.yaw - dx * 0.0045)); fp.pitch = Math.max(-0.5, Math.min(0.85, fp.pitch + dy * 0.0036)); return; } look.yaw -= dx * 0.0052; look.pitch = Math.max(-0.35, Math.min(1.15, look.pitch + dy * 0.004)); },
    /* put him somewhere (for the checks): on the floor nearest height y, or the lowest floor he can stand on */
    teleport(x, z, th, y) { st.x = x; st.z = z; let g = NaN; if (y != null) g = places.ground(x, z, y); else for (let h = baseY(x, z); h < 12 && g !== g; h += 0.3) g = stand(x, z, h); st.g = st.y = g === g ? g : (y == null ? baseY(x, z) : y); if (th != null) { st.th = th; look.yaw = th + Math.PI; } }
  };
}
