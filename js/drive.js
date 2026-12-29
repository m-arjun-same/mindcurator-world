/* Mind Curator World — driving: the car's motion, the cameras, the route line and docking at a bay. */
import * as THREE from 'three';
import { SITE, roadSD } from './city.js?v=221roadclear1';
import { natureGroundAt } from './nature-logic.js?v=221roadclear1';
import { brakeDecel, steerLimit, gripYaw, driftTarget, breakerHeight, suspensionStep, newSuspension } from './physics-logic.js?v=221roadclear1';

const S = SITE, TAU = Math.PI * 2, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

/* the four streets as seen from the roundabout. u = outbound direction, a = its angle on the ring (0 south, growing clockwise through west) */
const ARMS = { S: { u: [0, 1], a: 0 }, W: { u: [-1, 0], a: Math.PI / 2 }, N: { u: [0, -1], a: Math.PI }, E: { u: [1, 0], a: Math.PI * 1.5 } };
const RING = (S.R_IN + S.R_OUT) / 2 + 2.2, LANE = 3.25;
const lanePt = (arm, along, off) => { const u = ARMS[arm].u; return new THREE.Vector3(u[0] * along + u[1] * off, 0, u[1] * along - u[0] * off); }; // off > 0 = left of outbound
const ringPt = (a) => new THREE.Vector3(-RING * Math.sin(a), 0, RING * Math.cos(a));
const laneOff = (arm) => (arm === 'N' ? 1.3 : LANE);

/* the way from where the car is to a stop: down the street in the left lane, clockwise round the island, out along the stop's street */
function routeTo(stop, x, z) {
  const P = [new THREE.Vector3(x, 0, z)], r = Math.hypot(x, z);
  let a0;
  if (r > S.R_OUT + 3) {
    const arm = Math.abs(x) > Math.abs(z) ? (x > 0 ? 'E' : 'W') : (z > 0 ? 'S' : 'N'), u = ARMS[arm].u, along = x * u[0] + z * u[1], side = x * u[1] - z * u[0];
    if (arm === stop.arm && along < stop.along - 4 && (side > -0.5 || arm === 'N')) { /* already on the way out towards it */
      for (let d = along + 6; d < stop.along - 5; d += 8) P.push(lanePt(arm, d, laneOff(arm)));
      P.push(new THREE.Vector3(stop.x, 0, stop.z)); return P;
    }
    const off = laneOff(arm); for (let d = along - 6; d > S.R_OUT + 8; d -= 8) P.push(lanePt(arm, d, -off));
    a0 = ARMS[arm].a + Math.asin(off / RING) + 0.12;
  } else a0 = Math.atan2(-x, z) + 0.25;
  const off = laneOff(stop.arm); let a1 = ARMS[stop.arm].a - Math.asin(off / RING) - 0.12;
  while (a1 < a0 + 0.2) a1 += TAU;
  const n = Math.max(2, Math.round((a1 - a0) / 0.2)); for (let i = 0; i <= n; i++) P.push(ringPt(a0 + (a1 - a0) * i / n));
  for (let d = S.R_OUT + 8; d < stop.along - 5; d += 8) P.push(lanePt(stop.arm, d, off));
  P.push(new THREE.Vector3(stop.x, 0, stop.z));
  return P;
}

export function createDrive(env, car, city, looks) {
  const st = { x: S.START.x, z: S.START.z, y: 0, th: S.START.th, v: 0, steer: 0, spin: 0, pitch: 0, roll: 0, heave: 0, slip: 0, brake: false, lights: false };
  const susp = newSuspension();   /* v209 body spring-dampers (physics-logic) */
  const inputHis = { steer: 0, gas: 0, brake: 0 }, input = inputHis;
  const cam = { mode: 'orbit', t: 0, pos: new THREE.Vector3(0, 6, 120), look: new THREE.Vector3(0, 20, -60), fov: 50, free: null, ext: null };
  const stops = S.STOPS, visited = stops.map(() => false), nears = stops.map(() => 0);
  let leaving = false, target = 0, at = -1, dockT = 0, dockSpin = 0, baseTh = 0, clock = 0, strayT = 0;
  /* parked: the engine is off and the car is held exactly where it is. locked: nobody is at the wheel, so nothing can start it. */
  let parked = false, locked = false, gasS = 0, brkS = 0;   /* smoothed pedals: the car answers like a car, not a switch */
  /* someone other than him is at the wheel (company.js): auto = { steer, gas, brake } is then what drives the car, and what he presses is not */
  let auto = null;

  /* ---- route line on the road: one strip, re-laid whenever the destination changes ---- */
  const NP = 420, rpos = new Float32Array(NP * 6), ruv = new Float32Array(NP * 4), ridx = [];
  for (let i = 0; i < NP - 1; i++) ridx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rpos, 3)); rg.setAttribute('uv', new THREE.BufferAttribute(ruv, 2)); rg.setIndex(ridx);
  const ribbon = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
    uniforms: { uT: { value: 0 }, uP: { value: 0 }, uLen: { value: 1 }, uOn: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uT, uP, uLen, uOn; varying vec2 vUv;\nvoid main(){ float d = (vUv.x - uP) * uLen; float ahead = smoothstep(2.0, 7.0, d) * (1.0 - smoothstep(60.0, 130.0, d));\n float pulse = 0.55 + 0.45 * smoothstep(0.0, 0.5, fract(d / 9.0 - uT * 0.55));\n float edge = 1.0 - smoothstep(0.55, 1.0, abs(vUv.y - 0.5) * 2.0);\n gl_FragColor = vec4(vec3(1.9, 2.0, 2.15), ahead * pulse * edge * 0.8 * uOn);\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n}'
  });
  { const m = new THREE.Mesh(rg, ribbon); m.frustumCulled = false; m.renderOrder = 2; env.scene.add(m); }
  let pts = [], total = 1, prog = 0;
  function layRoute() {
    if (target < 0) { pts = []; total = 1; rg.setDrawRange(0, 0); return; }
    const raw = routeTo(stops[target], st.x, st.z), curve = new THREE.CatmullRomCurve3(raw, false, 'centripetal');
    const len = curve.getLength(), n = Math.min(NP, Math.max(8, Math.round(len / 1.2)));
    pts = curve.getSpacedPoints(n - 1); total = len; prog = 0; const w = 0.11;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, n - 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w, nz = dx / l * w;
      rpos.set([pts[i].x + nx, 0.02, pts[i].z + nz, pts[i].x - nx, 0.02, pts[i].z - nz], i * 6); ruv.set([i / (n - 1), 0, i / (n - 1), 1], i * 4);
    }
    rg.attributes.position.needsUpdate = true; rg.attributes.uv.needsUpdate = true; rg.setDrawRange(0, (n - 1) * 6); ribbon.uniforms.uLen.value = total;
  }

  /* v207: the car rides the nature ground too — loop road, beach spur and the bridge arch.
     Height and slope come from nature-logic, sampled at the axles; city streets stay y 0. */
  const groundY = (x, z) => { const n = natureGroundAt(x, z); return n != null ? n : 0; };
  function place() {
    st.y = groundY(st.x, st.z);
    const fx = Math.sin(st.th), fz = Math.cos(st.th);
    const slope = Math.atan2(groundY(st.x + fx * 1.45, st.z + fz * 1.45) - groundY(st.x - fx * 1.45, st.z - fz * 1.45), 2.9);
    car.group.position.set(st.x, st.y, st.z); car.group.rotation.y = st.th;
    car.pose({ lights: st.lights, brake: st.brake, steer: st.steer, spin: st.spin, pitch: st.pitch - slope, roll: st.roll, heave: st.heave }, 1 / 60);
  }
  const docked = () => at >= 0;

  function step(dt, driving) {
    const input = auto || inputHis; if (auto) driving = true;
    if (parked) {
      /* it starts only when the driver, seated, first touches the throttle (or reverse) */
      if (!locked && driving && (input.gas > 0 || input.brake > 0)) { parked = false; st.lights = true; }
      else { st.v = 0; st.brake = false; st.steer = damp(st.steer, 0, 7, dt); st.slip = damp(st.slip, 0, 6, dt); suspensionStep(susp, { acc: 0, lat: 0, bump: 0, bumpPitch: 0 }, dt); st.pitch = susp.pitch; st.roll = susp.roll; st.heave = susp.heave; for (let i = 0; i < stops.length; i++) city.bays[i].set(at === i ? 1 : 0, at === i, clock); return; }
    }
    const live = driving && !docked();
    gasS = damp(gasS, live ? input.gas : 0, 9, dt); brkS = damp(brkS, live ? input.brake : 0, 14, dt);
    const gas = gasS, brk = brkS, sIn = live ? input.steer : 0;
    /* longitudinal: power-limited throttle (strong off the line, easing towards the top), firm brakes,
       then reverse once stopped. After Slop New York's cab: 36 m/s top, grip-limited cornering below. */
    let acc = 0; st.brake = false;
    if (gas > 0.01) acc += (st.v >= -0.2 ? Math.min(7.6, 190 / (Math.abs(st.v) + 14)) * (1 - Math.min(1, Math.max(st.v, 0) / 36)) : 13) * gas;
    if (brk > 0.01) { if (st.v > 0.4) { acc -= brakeDecel(st.v) * brk; st.brake = brk > 0.25; }   /* v209 realistic decel curve: longer stops from speed */ else acc -= 4.2 * brk * (1 - Math.min(1, -st.v / 8)); }
    acc -= st.v * 0.045 + Math.sign(st.v) * (Math.abs(st.v) > 0.05 ? 0.35 : 0);
    if (!live) { acc = -st.v * 4; st.brake = Math.abs(st.v) > 0.3; }
    /* each bay: how near, whether the car is inside it, and a gentle hand on the brake when rolling in with the foot off */
    const fx = Math.sin(st.th), fz = Math.cos(st.th); let inside = -1;
    for (let i = 0; i < stops.length; i++) {
      const b = stops[i], bx = st.x - b.x, bz = st.z - b.z, bd = Math.hypot(bx, bz), ax = Math.sin(b.th), az = Math.cos(b.th);
      const along = bx * ax + bz * az, across = bx * az - bz * ax;
      nears[i] = THREE.MathUtils.clamp(1 - (bd - 1.2) / 16, 0, 1);
      if (Math.abs(across) < 1.3 && Math.abs(along) < 2.3) inside = i;
      if (live && bd < 7 && gas < 0.1 && st.v > 0.2) { const ahead = -(fx * bx + fz * bz), side = Math.abs(fx * bz - fz * bx); if (ahead > 0.25 && side < 1.6) { acc = -(st.v * st.v) / (2 * ahead) - 0.15; st.brake = true; } }
    }
    const v0 = st.v; st.v += acc * dt; if (v0 * st.v < 0 && gas === 0 && brk === 0) st.v = 0; if (Math.abs(st.v) < 0.03 && gas === 0 && brk === 0) st.v = 0;
    /* steering: quick at parking speed, calm at speed, and the tyres' grip caps how fast the nose can swing */
    st.steer = damp(st.steer, sIn * steerLimit(st.v), sIn ? 8 : 10, dt);   /* v209: less lock at speed */
    const yaw = gripYaw(st.v, st.steer);                                   /* v209: tyres cap the yaw */
    st.th += yaw * dt;
    st.slip = damp(st.slip, driftTarget(st.v, yaw), 3.5, dt);               /* v209: slight drift, velocity lags the nose */
    st.x += Math.sin(st.th + st.slip) * st.v * dt; st.z += Math.cos(st.th + st.slip) * st.v * dt;
    /* kerbs: keep the car on the carriageway */
    const M = 1.05, d = roadSD(st.x, st.z);
    if (d > -M) {
      const e = 0.2, gx = (roadSD(st.x + e, st.z) - roadSD(st.x - e, st.z)) / (2 * e), gz = (roadSD(st.x, st.z + e) - roadSD(st.x, st.z - e)) / (2 * e), gl = Math.hypot(gx, gz) || 1;
      const push = d + M; st.x -= gx / gl * push; st.z -= gz / gl * push;
      const into = (Math.sin(st.th) * gx + Math.cos(st.th) * gz) / gl * Math.sign(st.v || 1);
      if (into > 0) { st.v *= 1 - Math.min(1, into * 6 * dt); st.th -= Math.sign(Math.sin(st.th) * gz - Math.cos(st.th) * gx) * into * 1.6 * dt * Math.sign(st.v || 1); }
    }
    st.spin += st.v * dt / car.wheelR;
    /* v209 suspension: accel/brake pitch, corner roll, and the bounce over
       the v206 speed breakers sampled at each axle (front first, then rear) */
    { const bfx = Math.sin(st.th), bfz = Math.cos(st.th);
      const bumpF = breakerHeight(st.x + bfx * 1.45, st.z + bfz * 1.45), bumpR = breakerHeight(st.x - bfx * 1.45, st.z - bfz * 1.45);
      const amp = Math.min(2.6, 0.9 + Math.abs(st.v) * 0.14);
      suspensionStep(susp, { acc, lat: yaw * st.v, bump: (bumpF + bumpR) / 2 * amp, bumpPitch: Math.atan2(bumpR - bumpF, 2.9) * amp }, dt);
      st.pitch = susp.pitch; st.roll = susp.roll; st.heave = susp.heave; }

    /* progress along the route */
    if (pts.length) {
      let best = 1e9, bi = 0; const i0 = Math.max(0, Math.round(prog * (pts.length - 1)) - 20), i1 = Math.min(pts.length - 1, i0 + 70);
      for (let i = i0; i <= i1; i++) { const q = pts[i], dd = (q.x - st.x) ** 2 + (q.z - st.z) ** 2; if (dd < best) { best = dd; bi = i; } }
      prog = bi / (pts.length - 1);
      /* off the line for a while (a wrong turn): lay it again from here */
      strayT = best > 150 ? strayT + dt : 0; if (strayT > 1.2 && live) { strayT = 0; layRoute(); }
    }

    /* docking: stop in a bay and it opens. The Studio's turntable then turns the car to face the way out. */
    if (!docked()) { dockT = inside >= 0 && Math.abs(st.v) < 0.5 && driving && !auto ? dockT + dt : Math.min(dockT, 0); if (dockT > 0.45) dock(inside); }
    else {
      const b = stops[at]; st.x = damp(st.x, b.x, 3, dt); st.z = damp(st.z, b.z, 3, dt); st.v = 0;
      if (b.turn) { dockSpin = Math.min(1, dockSpin + dt / (leaving ? 2.4 : 5)); const e = dockSpin * dockSpin * (3 - 2 * dockSpin); st.th = baseTh + Math.PI * e; city.bays[at].group.rotation.y = b.th - Math.PI + Math.PI * e; }
      if (leaving && (!b.turn || dockSpin >= 1)) finish();
    }
    for (let i = 0; i < stops.length; i++) city.bays[i].set(at === i || inside === i ? 1 : nears[i] * 0.8, at === i, clock);
  }
  let onDock = null, onLeave = null;
  function dock(i) { if (docked()) return; at = i; visited[i] = true; dockSpin = 0; baseTh = st.th; cam.mode = stops[i].quiet ? 'chase' : 'dock'; cam.t = 0; onDock && onDock(stops[i]); }
  /* leaving: the panel closes at once; if the turntable is still turning it finishes its half turn first, quickly */
  function leave() { if (!docked() || leaving) return; leaving = true; cam.mode = 'chase'; cam.t = 0; onLeave && onLeave(); if (!stops[at].turn || dockSpin >= 1) finish(); }
  function finish() {
    const b = stops[at]; if (b.turn) { city.bays[at].group.rotation.y = b.th - Math.PI; st.th = baseTh + Math.PI; }
    leaving = false; at = -1; dockT = -1.5; target = visited.indexOf(false); layRoute();
  }
  /* silent fallback: E or a tap opens the nearest stop from close by without parking exactly */
  function nearest() { let k = -1; for (let i = 0; i < stops.length; i++) if (nears[i] > 0.45 && (k < 0 || nears[i] > nears[k])) k = i; return k; }
  function forceDock() { const k = nearest(); if (docked() || k < 0) return; const b = stops[k]; st.x = b.x; st.z = b.z; st.v = 0; st.th = b.th; dock(k); }

  const _p = new THREE.Vector3(), _l = new THREE.Vector3(), _r = new THREE.Vector3(), portrait = () => innerHeight > innerWidth;
  function camera(dt) {
    cam.t += dt; const c = env.camera; let fov = 50, k = 5;
    if (cam.free) { c.position.set(cam.free[0], cam.free[1], cam.free[2]); c.lookAt(cam.free[3], cam.free[4], cam.free[5]); if (c.fov !== cam.free[6]) { c.fov = cam.free[6] || 50; c.updateProjectionMatrix(); } return; }
    const p = portrait();
    if (cam.ext) { _p.copy(cam.ext.p); _l.copy(cam.ext.l); fov = cam.ext.fov; k = cam.ext.k; }   /* someone else is directing: the person on foot */
    else if (cam.mode === 'orbit') {
      /* slow arc behind the parked car, the monolith standing at the end of the street */
      const a = Math.sin(clock * 0.11) * 0.42 - (p ? 0.1 : 0.42), r = p ? 12.5 : 10.5;
      _p.set(st.x + Math.sin(a) * r, 1.15 + 0.5 * Math.sin(clock * 0.07 + 1), st.z + Math.cos(a) * r);
      _l.set(st.x - (p ? 0 : 4.4), p ? 4.2 : 3.6, st.z - 16); fov = p ? 62 : 46; k = 2;
    } else if (cam.mode === 'dock' && docked() && !leaving) {
      /* stand back from the bay and look up at the building; the panel takes the right (or the bottom on a phone), so the building is framed in what is left */
      const b = stops[at], L = looks[b.id], dx = L.x - b.x, dz = L.z - b.z, dist = Math.hypot(dx, dz) || 1, ux = dx / dist, uz = dz / dist;
      _p.set(b.x - ux * 13 + uz * (p ? -5 : 9), p ? 2.0 : 2.4, b.z - uz * 13 - ux * (p ? -5 : 9));
      _l.set(L.x, L.y, L.z); const dd = _l.distanceTo(_p);
      _r.set(_l.x - _p.x, 0, _l.z - _p.z).normalize(); const rx = -_r.z, rz = _r.x;
      if (p) _l.y -= dd * 0.42; else { _l.x += rx * dd * 0.3; _l.z += rz * dd * 0.3; _l.y -= dd * 0.05; }
      fov = p ? 78 : 60; k = 1.7;
    } else {
      const sp = Math.abs(st.v), back = 6.6 + sp * 0.07, f = Math.sin(st.th), g = Math.cos(st.th);
      /* the camera leans into the turn and looks where the car is heading, not only where it points */
      const lat = st.steer * sp * 0.16;
      _p.set(st.x - f * back - g * lat, st.y + 2.25 + sp * 0.014, st.z - g * back + f * lat);
      _l.set(st.x + f * (4 + sp * 0.22) + g * lat * 1.6, st.y + 1.25 + (p ? 1.2 : 0.6), st.z + g * (4 + sp * 0.22) - f * lat * 1.6);
      fov = (p ? 64 : 52) + Math.min(9, sp * 0.32); k = 4.2;
    }
    if (cam.t < 0.02 && cam.mode === 'orbit') { cam.pos.copy(_p); cam.look.copy(_l); }
    cam.pos.x = damp(cam.pos.x, _p.x, k, dt); cam.pos.y = damp(cam.pos.y, _p.y, k, dt); cam.pos.z = damp(cam.pos.z, _p.z, k, dt);
    if (cam.ext) k /= 1.4;
    cam.look.x = damp(cam.look.x, _l.x, k * 1.4, dt); cam.look.y = damp(cam.look.y, _l.y, k * 1.4, dt); cam.look.z = damp(cam.look.z, _l.z, k * 1.4, dt);
    cam.fov = damp(cam.fov, fov, 2.5, dt);
    c.position.copy(cam.pos); c.lookAt(cam.look); if (Math.abs(c.fov - cam.fov) > 0.01) { c.fov = cam.fov; c.updateProjectionMatrix(); }
  }

  function update(dt, driving) {
    clock += dt; const n = Math.max(1, Math.min(6, Math.round(dt / (1 / 120)))); for (let i = 0; i < n; i++) step(dt / n, driving);
    place(); camera(dt);
    ribbon.uniforms.uT.value = clock; ribbon.uniforms.uP.value = prog; ribbon.uniforms.uOn.value = damp(ribbon.uniforms.uOn.value, driving && !docked() && target >= 0 && prog < 0.985 ? 1 : 0, 3, dt);
    /* the sun's shadow map follows the car, leaning towards what is ahead */
    if (cam.ext) env.aimSun(cam.ext.aim.x, cam.ext.aim.z);
    else if (docked()) { const b = stops[at], L = looks[b.id]; env.aimSun((b.x + L.x) / 2, (b.z + L.z) / 2); } else env.aimSun(st.x + Math.sin(st.th) * 40, st.z + Math.cos(st.th) * 40);
  }
  layRoute(); place();
  return {
    st, input, cam, update, dock, leave, forceDock, stops, visited,
    get docked() { return docked(); }, get spinning() { return docked() && stops[at].turn && dockSpin < 1; }, get at() { return at; }, get near() { const k = nearest(); return k < 0 ? 0 : nears[k]; },
    get target() { return target < 0 ? null : stops[target]; }, get remaining() { return target < 0 ? 0 : Math.max(0, (1 - prog) * total); }, get speed() { return Math.abs(st.v) * 3.6; },
    on(a, b) { onDock = a; onLeave = b; }, setLights(v) { st.lights = v; }, setMode(m) { cam.mode = m; cam.t = 0; },
    /* switch off and hold still; lock = no one at the wheel */
    park(lock) { parked = true; locked = !!lock; st.v = 0; st.lights = false; st.brake = false; }, get parked() { return parked; }, get locked() { return locked; },
    setTarget(i) { target = i; layRoute(); }, get auto() { return auto; }, set auto(v) { auto = v || null; }, routeTo,
    /* the line laid on the road to the stop being driven to, as points, and how far along it the car is (0..1) */
    get line() { return pts; }, get prog() { return prog; }, teleport(x, z, th) { st.x = x; st.z = z; st.th = th; st.v = 0; layRoute(); place(); },
    /* leave a dock without the drive-off turn (a teleport or mode switch takes him elsewhere) */
    undock() { at = -1; leaving = false; dockT = -1.5; cam.mode = 'chase'; cam.t = 0; }
  };
}
