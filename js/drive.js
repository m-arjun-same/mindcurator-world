/* Mind Curator World — driving: the car's motion, the cameras, the route line and docking at a bay. */
import * as THREE from 'three';
import { SITE, roadSD } from './city.js';

const S = SITE, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

/* the way to the Studio: up the south street in the left lane, clockwise round the island, into the forecourt */
function routePoints() {
  const P = [], r = (S.R_IN + S.R_OUT) / 2 + 2.2;
  for (let z = S.START.z; z > S.R_OUT + 10; z -= 6) P.push(new THREE.Vector3(S.START.x, 0, z));
  for (let i = 0; i <= 16; i++) { const a = 0.34 + (Math.PI - 0.68) * i / 16; P.push(new THREE.Vector3(-r * Math.sin(a), 0, r * Math.cos(a))); }
  P.push(new THREE.Vector3(-1.2, 0, -S.R_OUT - 6), new THREE.Vector3(0, 0, -S.R_OUT - 14), new THREE.Vector3(0, 0, S.BAY.z + 3.4));
  return new THREE.CatmullRomCurve3(P, false, 'centripetal').getSpacedPoints(260);
}

export function createDrive(env, car, city, studio) {
  const st = { x: S.START.x, z: S.START.z, th: S.START.th, v: 0, steer: 0, spin: 0, pitch: 0, roll: 0, heave: 0, brake: false, lights: false };
  const input = { steer: 0, gas: 0, brake: 0 };
  const cam = { mode: 'orbit', t: 0, pos: new THREE.Vector3(0, 6, 120), look: new THREE.Vector3(0, 20, -60), fov: 50, free: null };
  const pts = routePoints(), total = (pts.length - 1) * pts[0].distanceTo(pts[1]);
  let prog = 0, dockT = 0, docked = false, dockSpin = 0, baseTh = 0, near = 0, clock = 0;

  /* ---- route line on the road ---- */
  const ribbon = (() => {
    const n = pts.length, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [], w = 0.11;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, n - 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w, nz = dx / l * w;
      pos.set([pts[i].x + nx, 0.02, pts[i].z + nz, pts[i].x - nx, 0.02, pts[i].z - nz], i * 6); uv.set([i / (n - 1), 0, i / (n - 1), 1], i * 4);
      if (i < n - 1) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
      uniforms: { uT: { value: 0 }, uP: { value: 0 }, uLen: { value: total }, uOn: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uT, uP, uLen, uOn; varying vec2 vUv;\nvoid main(){ float d = (vUv.x - uP) * uLen; float ahead = smoothstep(2.0, 7.0, d) * (1.0 - smoothstep(60.0, 130.0, d));\n float pulse = 0.55 + 0.45 * smoothstep(0.0, 0.5, fract(d / 9.0 - uT * 0.55));\n float edge = 1.0 - smoothstep(0.55, 1.0, abs(vUv.y - 0.5) * 2.0);\n gl_FragColor = vec4(vec3(1.9, 2.0, 2.15), ahead * pulse * edge * 0.8 * uOn);\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n}'
    });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 2; env.scene.add(mesh); return m;
  })();

  function place() {
    car.group.position.set(st.x, 0, st.z); car.group.rotation.y = st.th;
    car.pose({ lights: st.lights, brake: st.brake, steer: st.steer, spin: st.spin, pitch: st.pitch, roll: st.roll, heave: st.heave }, 1 / 60);
  }

  function step(dt, driving) {
    const gas = driving && !docked ? input.gas : 0, brk = driving && !docked ? input.brake : 0, sIn = driving && !docked ? input.steer : 0;
    /* longitudinal: throttle forward, brake, then reverse once stopped */
    let acc = 0; st.brake = false;
    if (gas > 0) acc += (st.v >= -0.2 ? 7.2 * (1 - Math.min(1, st.v / 31)) : 13) * gas;
    if (brk > 0) { if (st.v > 0.4) { acc -= 14 * brk; st.brake = true; } else acc -= 4.2 * brk * (1 - Math.min(1, -st.v / 8)); }
    acc -= st.v * 0.045 + Math.sign(st.v) * (Math.abs(st.v) > 0.05 ? 0.35 : 0);
    if (!driving || docked) { acc = -st.v * 4; st.brake = Math.abs(st.v) > 0.3; }
    /* settle into the bay: ease off as the car reaches the middle with no throttle held */
    const bx = st.x - S.BAY.x, bz = st.z - S.BAY.z, bd = Math.hypot(bx, bz);
    if (driving && !docked && bd < 7 && gas < 0.1 && st.v > 0.2) { const ahead = -(Math.sin(st.th) * bx + Math.cos(st.th) * bz); if (ahead > 0.25 && Math.abs(bx) < 1.6) { acc = -(st.v * st.v) / (2 * ahead) - 0.15; st.brake = true; } }
    const v0 = st.v; st.v += acc * dt; if (v0 * st.v < 0 && gas === 0 && brk === 0) st.v = 0; if (Math.abs(st.v) < 0.03 && gas === 0 && brk === 0) st.v = 0;
    /* steering: quick at parking speed, calm at speed */
    const lim = 0.56 / (1 + Math.abs(st.v) * 0.085); st.steer = damp(st.steer, sIn * lim, 7, dt);
    const yaw = st.v / 2.86 * Math.tan(st.steer);
    st.th += yaw * dt; st.x += Math.sin(st.th) * st.v * dt; st.z += Math.cos(st.th) * st.v * dt;
    /* kerbs: keep the car on the carriageway */
    const M = 1.05, d = roadSD(st.x, st.z);
    if (d > -M) {
      const e = 0.2, gx = (roadSD(st.x + e, st.z) - roadSD(st.x - e, st.z)) / (2 * e), gz = (roadSD(st.x, st.z + e) - roadSD(st.x, st.z - e)) / (2 * e), gl = Math.hypot(gx, gz) || 1;
      const push = d + M; st.x -= gx / gl * push; st.z -= gz / gl * push;
      const into = (Math.sin(st.th) * gx + Math.cos(st.th) * gz) / gl * Math.sign(st.v || 1);
      if (into > 0) { st.v *= 1 - Math.min(1, into * 6 * dt); st.th -= Math.sign(Math.sin(st.th) * gz - Math.cos(st.th) * gx) * into * 1.6 * dt * Math.sign(st.v || 1); }
    }
    st.spin += st.v * dt / car.wheelR;
    st.pitch = damp(st.pitch, THREE.MathUtils.clamp(acc * 0.0035, -0.03, 0.03), 6, dt);
    st.roll = damp(st.roll, THREE.MathUtils.clamp(-yaw * st.v * 0.0045, -0.045, 0.045), 6, dt);
    st.heave = 0;

    /* progress along the route and distance still to go */
    let best = 1e9, bi = 0; const i0 = Math.max(0, Math.round(prog * (pts.length - 1)) - 30), i1 = Math.min(pts.length - 1, i0 + 90);
    for (let i = i0; i <= i1; i++) { const q = pts[i], dd = (q.x - st.x) ** 2 + (q.z - st.z) ** 2; if (dd < best) { best = dd; bi = i; } }
    if (best > 900) { for (let i = 0; i < pts.length; i++) { const q = pts[i], dd = (q.x - st.x) ** 2 + (q.z - st.z) ** 2; if (dd < best) { best = dd; bi = i; } } }
    prog = bi / (pts.length - 1);

    /* docking: stop in the bay and the turntable takes over */
    const inBay = Math.abs(bx) < 1.25 && Math.abs(bz) < 2.2;
    near = THREE.MathUtils.clamp(1 - (bd - 1.2) / 16, 0, 1);
    if (!docked) { dockT = inBay && Math.abs(st.v) < 0.5 && driving ? dockT + dt : 0; if (dockT > 0.45) dock(); }
    else {
      dockSpin = Math.min(1, dockSpin + dt / 7); const e = dockSpin * dockSpin * (3 - 2 * dockSpin);
      st.th = baseTh + Math.PI * e; st.x = damp(st.x, S.BAY.x, 3, dt); st.z = damp(st.z, S.BAY.z, 3, dt); st.v = 0;
      city.bayGroup.rotation.y = Math.PI * e;
    }
    city.setBay(docked ? 1 : inBay ? 1 : near * 0.8, docked, clock);
  }
  let onDock = null, onLeave = null;
  function dock() { if (docked) return; docked = true; dockSpin = 0; baseTh = st.th; st.x = st.x; cam.mode = 'dock'; cam.t = 0; onDock && onDock(); }
  function leave() { if (!docked) return; docked = false; dockT = -1.2; city.bayGroup.rotation.y = 0; cam.mode = 'chase'; cam.t = 0; onLeave && onLeave(); }
  /* silent fallback: E or a tap opens the stop from close by without parking exactly */
  function canOpen() { return !docked && near > 0.45; }
  function forceDock() { if (!canOpen()) return; st.x = S.BAY.x; st.z = S.BAY.z; st.v = 0; st.th = Math.PI; dock(); }

  const _p = new THREE.Vector3(), _l = new THREE.Vector3(), portrait = () => innerHeight > innerWidth;
  function camera(dt) {
    cam.t += dt; const c = env.camera; let fov = 50, k = 5;
    if (cam.free) { c.position.set(cam.free[0], cam.free[1], cam.free[2]); c.lookAt(cam.free[3], cam.free[4], cam.free[5]); if (c.fov !== cam.free[6]) { c.fov = cam.free[6] || 50; c.updateProjectionMatrix(); } return; }
    if (cam.mode === 'orbit') {
      /* slow arc in front of the parked car, the monolith standing behind it */
      const p = portrait(), a = Math.sin(clock * 0.11) * 0.42 - (p ? 0.1 : 0.42), r = p ? 12.5 : 10.5;
      _p.set(st.x + Math.sin(a) * r, 1.15 + 0.5 * Math.sin(clock * 0.07 + 1), st.z + Math.cos(a) * r);
      _l.set(st.x - (p ? 0 : 4.4), p ? 4.2 : 3.6, st.z - 16); fov = p ? 62 : 46; k = 2;
    } else if (cam.mode === 'dock') {
      const p = portrait();
      _p.set(p ? 6 : -15, p ? 2.2 : 2.6, S.BAY.z + (p ? 13 : 17));
      _l.copy(studio.screenCenter); _l.x += p ? 0 : 20; _l.y += p ? -30 : -8; fov = p ? 78 : 60; k = 1.7;
    } else {
      const sp = Math.abs(st.v), back = 6.6 + sp * 0.05, f = Math.sin(st.th), g = Math.cos(st.th);
      _p.set(st.x - f * back, 2.25 + sp * 0.012, st.z - g * back);
      _l.set(st.x + f * 4, 1.25 + (portrait() ? 1.2 : 0.6), st.z + g * 4); fov = (portrait() ? 64 : 52) + Math.min(8, sp * 0.3); k = 4.2;
    }
    if (cam.t < 0.02 && cam.mode === 'orbit') { cam.pos.copy(_p); cam.look.copy(_l); }
    cam.pos.x = damp(cam.pos.x, _p.x, k, dt); cam.pos.y = damp(cam.pos.y, _p.y, k, dt); cam.pos.z = damp(cam.pos.z, _p.z, k, dt);
    cam.look.x = damp(cam.look.x, _l.x, k * 1.4, dt); cam.look.y = damp(cam.look.y, _l.y, k * 1.4, dt); cam.look.z = damp(cam.look.z, _l.z, k * 1.4, dt);
    cam.fov = damp(cam.fov, fov, 2.5, dt);
    c.position.copy(cam.pos); c.lookAt(cam.look); if (Math.abs(c.fov - cam.fov) > 0.01) { c.fov = cam.fov; c.updateProjectionMatrix(); }
  }

  function update(dt, driving) {
    clock += dt; const n = Math.max(1, Math.min(6, Math.round(dt / (1 / 120)))); for (let i = 0; i < n; i++) step(dt / n, driving);
    place(); camera(dt);
    ribbon.uniforms.uT.value = clock; ribbon.uniforms.uP.value = prog; ribbon.uniforms.uOn.value = damp(ribbon.uniforms.uOn.value, driving && !docked && prog < 0.985 ? 1 : 0, 3, dt);
    studio.wake(docked, dt);
    env.aimSun(st.x * 0.5, (st.z + S.STUDIO.z * 0.6) * 0.5);
  }
  place();
  return {
    st, input, cam, update, dock, leave, forceDock, canOpen,
    get docked() { return docked; }, get near() { return near; }, get remaining() { return Math.max(0, (1 - prog) * total); }, get speed() { return Math.abs(st.v) * 3.6; },
    on(a, b) { onDock = a; onLeave = b; }, setLights(v) { st.lights = v; }, setMode(m) { cam.mode = m; cam.t = 0; },
    teleport(x, z, th) { st.x = x; st.z = z; st.th = th; st.v = 0; prog = 0; place(); }
  };
}
