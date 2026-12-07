/* Mind Curator World — on foot. Stop the car, step out, walk to the building, go in, look round, come back and drive off.
   The camera follows behind the person and is turned by dragging; the same damped camera the car uses is handed the new
   target, so the change from car to person and back is one smooth move. */
import * as THREE from 'three';
import { SITE, roadSD } from './city.js';
import { solids } from './solids.js';
import { createCharacter } from './character.js';

const WALK = 1.75, RUN = 4.6, R = 0.32, STEP = 0.36, EYE = 1.5;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export async function createFoot(env, drive, studio, car) {
  const who = await createCharacter(env); who.group.visible = false; env.scene.add(who.group);
  const st = { x: 0, y: 0, z: 0, th: 0, v: 0, run: false }, input = { mx: 0, my: 0, run: false }, look = { yaw: 0, pitch: 0.2, dist: 3.4 };
  const ext = { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 58, k: 3, aim: { x: 0, z: 0 } };
  const carBox = solids.box(0, 0, 1.02, 2.45, 0); carBox.off = true;
  let active = false, t = 0, hint = '', mode = 'walk', T = 0, D = 1, doorDone = false, seated = ''; const from = { x: 0, z: 0, th: 0 };
  const SEAT = { side: 0.38, back: 0.15, h: 0.45 };   /* where the driver sits in our car: metres left of centre, behind centre, hip height */
  const P = SITE.STUDIO, PL = studio.floor;

  /* the height of the ground under a point: road, pavement, and the Studio's plinth with its two steps */
  function ground(x, z) {
    const lx = x - P.x, lz = z - P.z;
    if (Math.abs(lx) < 42 && lz > -44 && lz < 38) return PL;
    if (Math.abs(lx) < 42.45 && lz >= 38 && lz < 38.45) return 0.45;
    if (Math.abs(lx) < 42.9 && lz >= 38.45 && lz < 38.9) return 0.3;
    return roadSD(x, z) > 0 ? 0.15 : 0;
  }
  const doorSide = (s) => { const f = drive.st.th; return { x: drive.st.x + s * -Math.cos(f) * 1.55 + Math.sin(f) * 0.25, z: drive.st.z + s * Math.sin(f) * 1.55 + Math.cos(f) * 0.25 }; };
  const free = (q) => { const c = { x: q.x, z: q.z }; solids.resolve(c, R); return Math.hypot(c.x - q.x, c.z - q.z) < 0.05; };

  /* the driver's seat, the spot beside the open door where the clips start and end, and a pace further back, clear of the door's swing */
  const seat = () => { const f = drive.st.th; return { x: drive.st.x + Math.cos(f) * SEAT.side - Math.sin(f) * SEAT.back, z: drive.st.z - Math.sin(f) * SEAT.side - Math.cos(f) * SEAT.back }; };
  const beside = (back = 0) => { const f = drive.st.th, q = seat(); return { x: q.x + Math.cos(f) * who.side - Math.sin(f) * back, z: q.z - Math.sin(f) * who.side - Math.cos(f) * back }; };
  const BACK = 0.42, CLIP = 1.5;
  /* a short script of moves: each { t, on?(), run?(k) } is played in turn; the last one hands control back */
  let seq = null, si = 0;
  function runSeq(list) { seq = list; si = 0; T = D = list[0].t; if (list[0].on) list[0].on(); mode = 'seq'; st.v = 0; }
  const slide = (to, th) => { from.x = st.x; from.z = st.z; from.th = st.th; return (k) => { const e = k * k * (3 - 2 * k); let d = th - from.th; d = Math.atan2(Math.sin(d), Math.cos(d)); st.x = from.x + (to.x - from.x) * e; st.z = from.z + (to.z - from.z) * e; st.th = from.th + d * e; st.pace = Math.hypot(to.x - from.x, to.z - from.z) / (D || 1); }; };
  function canExit() { return !active && Math.abs(drive.st.v) < 0.6 && !drive.spinning && mode !== 'seq'; }
  /* getting out: the car is switched off and held, the door swings open, he climbs out, steps back and pushes it shut */
  function exit() {
    if (!canExit()) return false;
    drive.park(true); carBox.off = false; solids.setBox(carBox, drive.st.x, drive.st.z, drive.st.th);
    const real = who.side > 0.3 && free(beside()) && free(beside(BACK));
    const q = real ? beside() : (() => { let a = doorSide(1); if (!free(a)) { const b = doorSide(-1); if (free(b)) a = b; else solids.resolve(a, R); } return a; })();
    st.x = q.x; st.z = q.z; st.y = ground(q.x, q.z); st.th = drive.st.th; st.v = 0; look.yaw = drive.st.th + Math.PI - 0.5; look.pitch = 0.16;
    active = true; t = 0; who.group.visible = true; ext.k = 2.2; drive.cam.ext = ext; mode = 'walk';
    if (real) { let run; runSeq([
      { t: who.dur('alight', CLIP), on() { who.play('alight', CLIP); seated = 'alight'; }, run(k) { car.door(Math.min(1, k * D / 0.38)); } },
      { t: 0.32, on() { seated = ''; run = slide(beside(BACK), drive.st.th + 0.5); }, run(k) { run(k); } },
      { t: 0.42, on() { st.pace = 0; who.play('door', 2.6); }, run(k) { car.door(1 - Math.max(0, (k - 0.25) / 0.75)); } }]); }
    place(0); return true;
  }
  function nearCar() { const a = beside(), b = beside(BACK); return Math.min(Math.hypot(st.x - a.x, st.z - a.z), Math.hypot(st.x - b.x, st.z - b.z)) < 1.6; }
  /* getting in: he steps to the door, opens it, sits in, pulls it shut; only then is the car his to drive */
  function enter() {
    if (!active || mode !== 'walk' || !nearCar()) return false;
    if (!(who.side > 0.3)) { seatIn(); return true; }
    let run; runSeq([
      { t: 0.34, on() { run = slide(beside(BACK), drive.st.th + 0.5); }, run(k) { run(k); } },
      { t: 0.42, on() { st.pace = 0; who.play('door', 2.6); }, run(k) { car.door(Math.max(0, (k - 0.2) / 0.8)); } },
      { t: 0.24, on() { run = slide(beside(), drive.st.th); }, run(k) { run(k); } },
      { t: who.dur('board', CLIP), on() { st.pace = 0; who.play('board', CLIP); seated = 'board'; } },
      { t: 0.36, run(k) { car.door(1 - k); }, on() {} },
      { t: 0.01, on() { seated = ''; seatIn(); } }]);
    return true;
  }
  function seatIn() { active = false; mode = 'walk'; seq = null; who.group.visible = false; carBox.off = true; car.door(0); drive.cam.ext = null; drive.cam.t = 0; studio.lit = false; drive.park(false); }
  /* F: out of the car when it is nearly still, back in when standing by its door */
  function act() { return active ? enter() : exit(); }

  const q = { x: 0, z: 0 };
  function step(dt) {
    /* the way to go: the stick is read against where the camera is looking */
    const m = Math.min(1, Math.hypot(input.mx, input.my)), run = input.run && m > 0.5, sp = (run ? RUN : WALK) * m;
    const fx = -Math.sin(look.yaw), fz = -Math.cos(look.yaw), rx = -fz, rz = fx;      /* forward = away from the camera */
    let dx = 0, dz = 0;
    if (m > 0.05) { dx = (fx * input.my + rx * input.mx) / m; dz = (fz * input.my + rz * input.mx) / m; let d = Math.atan2(dx, dz) - st.th; d = Math.atan2(Math.sin(d), Math.cos(d)); st.th += d * Math.min(1, dt * 11); }
    st.v = damp(st.v, sp, 10, dt); st.run = run;
    if (st.v > 0.02 && m > 0.05) {
      q.x = st.x + dx * st.v * dt; q.z = st.z + dz * st.v * dt; solids.resolve(q, R);
      /* a rise taller than a step is a wall: slide along it one axis at a time, or stay put */
      const ok = (x, z) => ground(x, z) - st.y <= STEP && Math.abs(x) < 400 && Math.abs(z) < 400;
      if (ok(q.x, q.z)) { st.x = q.x; st.z = q.z; } else if (ok(q.x, st.z)) st.x = q.x; else if (ok(st.x, q.z)) st.z = q.z;
    } else { q.x = st.x; q.z = st.z; if (solids.resolve(q, R)) { st.x = q.x; st.z = q.z; } }
    st.y = damp(st.y, ground(st.x, st.z), 16, dt);
  }
  const _t = new THREE.Vector3();
  function place(dt) {
    if (seated) { /* the move itself carries him between the seat and the road; the seat in our car is lower than the one the move was made for */
      const q = seat(), k = Math.max(0, Math.min(1, T / D)), sit = seated === 'alight' ? k : 1 - k, sink = Math.max(0, 0.59 * who.height / 1.78 - SEAT.h) * sit * sit;
      who.group.position.set(q.x, ground(st.x, st.z) - sink, q.z); who.group.rotation.y = drive.st.th; st.th = drive.st.th;
    } else { who.group.position.set(st.x, st.y, st.z); who.group.rotation.y = st.th; } who.update(dt, { speed: mode === 'walk' ? st.v : mode === 'seq' && !seated ? (st.pace || 0) : 0, run: mode === 'walk' && st.run });
    /* the camera: behind and above, pulled in where a wall or a ceiling is in the way */
    const roof = studio.roof(st.x, st.z), want = roof ? Math.min(look.dist, 2.7) : look.dist, cp = Math.cos(look.pitch), sx = Math.sin(look.yaw) * cp, sy = Math.sin(look.pitch), sz = Math.cos(look.yaw) * cp;
    const hx = st.x, hy = st.y + EYE, hz = st.z; let d = want;
    for (let i = 1; i <= 10; i++) { const k = want * i / 10, x = hx + sx * k, z = hz + sz * k; if (solids.blocked(x, z, 0.22) || (!roof && studio.roof(x, z)) ) { d = Math.max(0.5, want * (i - 1) / 10); break; } }
    let cy = hy + sy * d + 0.25; const top = roof ? PL + roof - 0.3 : 1e9; cy = Math.min(top, Math.max(ground(hx + sx * d, hz + sz * d) + 0.3, cy));
    ext.p.set(hx + sx * d, cy, hz + sz * d); ext.l.set(hx - sx * 2, hy + 0.1 - sy * 0.6, hz - sz * 2); ext.fov = innerHeight > innerWidth ? 70 : 58;
    ext.k = damp(ext.k, 16, 1.6, dt); ext.aim.x = st.x; ext.aim.z = st.z;
  }
  function update(dt) {
    if (!active) { hint = canExit() && drive.speed < 4 ? 'out' : ''; studio.interior(false); studio.door(false, dt); return; }
    t += dt; solids.setBox(carBox, drive.st.x, drive.st.z, drive.st.th);
    if (mode === 'walk') { const n = Math.max(1, Math.round(dt / (1 / 120))); for (let i = 0; i < n; i++) step(dt / n); }
    else if (mode === 'seq') { T -= dt; st.v = 0; const c = seq[si]; if (c.run) c.run(1 - Math.max(0, T / D));
      if (T <= 0) { if (seated) { const b = beside(); st.x = b.x; st.z = b.z; st.th = drive.st.th; if (seated === 'alight') seated = ''; } si++; if (!seq) return; if (si >= seq.length) { seq = null; mode = 'walk'; st.pace = 0; } else { T = D = seq[si].t; if (seq[si].on) seq[si].on(); if (!active) return; } } }
    else { T -= dt; st.v = 0; if (T <= 0) mode = 'walk'; }
    place(dt);
    /* the Studio: build the lobby as he comes near, open the doors when he is at them or inside */
    const dd = Math.hypot(st.x - studio.doorAt.x, st.z - studio.doorAt.z), inside = studio.roof(st.x, st.z) > 0;
    studio.interior(dd < 46 || inside); studio.lit = inside; studio.door(dd < 5.5 || inside, dt);
    /* arriving at the doors from outside he reaches for them once */
    if (inside) doorDone = true; else if (dd > 9) doorDone = false;
    else if (!doorDone && mode === 'walk' && dd < 3.2 && studio.ready) { doorDone = true; const d = who.play('door'); if (d > 0) { mode = 'door'; D = T = Math.min(d, 1.3); st.v = 0; } }
    hint = mode === 'walk' && nearCar() ? 'in' : '';
  }
  return {
    st, input, look, act, exit, enter, update, ground,
    get active() { return active; }, get mode() { return mode; }, who, get hint() { return hint; }, get inside() { return active && studio.roof(st.x, st.z) > 0; },
    /* dragging turns the view */
    turn(dx, dy) { look.yaw -= dx * 0.0052; look.pitch = Math.max(-0.35, Math.min(1.15, look.pitch + dy * 0.004)); },
    teleport(x, z, th) { st.x = x; st.z = z; st.y = ground(x, z); if (th != null) { st.th = th; look.yaw = th + Math.PI; } }
  };
}
