/* v217 drone view: pure state (qa/drone.test.mjs runs this in Node).
   Camera orbits a target: yaw/pitch/dist. Enter saves nothing here — the
   player never moves while droning, so exit returns exactly to the
   previous mode/position by construction. */
export const DRONE_LIMITS = { distMin: 18, distMax: 1350, pitchMin: 0.12, pitchMax: 1.45, yMin: 4, yMax: 620 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* Whole World frames Plan A: mountain/lake west, city centre, beach/sea east
   (x -380..320, z -260..220); portrait phones pull further back. */
export function wholeWorld(aspect = 1.6) {
  const fit = clamp(aspect / 1.5, 0.55, 1);
  return { id: 'world', name: 'Whole World', x: -25, z: -15, y: 0, dist: Math.round(960 / fit), pitch: 1.02, yaw: 0.6 };
}
export function dronePlaces(stops, extra = {}) {
  const out = [wholeWorld(extra.aspect)];
  for (const s of stops) {
    const p = s.lm || { x: -80, z: -125 };
    out.push(s.id === 'papers'
      ? { id: s.id, name: s.name, x: p.x, z: p.z, y: 6, dist: 88, pitch: 0.42, yaw: -Math.PI / 2 } /* front-on from west boulevard: portals face east */
      : { id: s.id, name: s.name, x: p.x, z: p.z, y: 8, dist: 105, pitch: 0.62, yaw: 0.7 });
  }
  out.push(
    { id: 'lake', name: 'Lake', x: -205, z: -135, y: 0, dist: 150, pitch: 0.55, yaw: 0.6 },
    { id: 'mountain', name: 'Mountain', x: -300, z: -185, y: 18, dist: 190, pitch: 0.5, yaw: 0.7 },
    { id: 'beach', name: 'Beach', x: 168, z: -80, y: 0, dist: 150, pitch: 0.5, yaw: -0.5 },
    { id: 'marina', name: 'Marina', x: 172, z: 85, y: 0, dist: 145, pitch: 0.55, yaw: -0.6 },
    { id: 'bridge', name: 'Bridge', x: -110, z: -205, y: 2, dist: 120, pitch: 0.6, yaw: 0.8 },
    { id: 'park', name: 'Park', x: -140, z: 0, y: 0, dist: 110, pitch: 0.65, yaw: 0.7 },
    { id: 'helipad', name: 'Helipad', x: 145, z: 165, y: 0, dist: 75, pitch: 0.65, yaw: 0.7 },
    { id: 'home', name: 'Home', x: -205, z: 35, y: 4, dist: 80, pitch: 0.62, yaw: 0.7 }
  );
  return out;
}
export function createDroneState(places) {
  return { active: false, index: 0, places,
    cam: { x: 0, z: 0, y: 0, dist: 200, pitch: 0.7, yaw: 0.6 },
    fly: null };
}
const snap = (st, p) => { st.cam = { x: p.x, z: p.z, y: p.y || 0, dist: p.dist, pitch: p.pitch, yaw: p.yaw }; };
export function droneEnter(st, index = 0) {
  st.active = true; st.index = clamp(index, 0, st.places.length - 1);
  snap(st, st.places[st.index]); st.fly = null; return st;
}
export function droneExit(st) { st.active = false; st.fly = null; return st; }
export function droneFlyTo(st, index) {
  if (!st.active) return st;
  st.index = ((index % st.places.length) + st.places.length) % st.places.length;
  const p = st.places[st.index];
  st.fly = { t: 0, dur: 1.6, from: { ...st.cam },
    to: { x: p.x, z: p.z, y: p.y || 0, dist: p.dist, pitch: p.pitch, yaw: p.yaw } };
  return st;
}
export const droneNext = (st) => droneFlyTo(st, st.index + 1);
export const dronePrev = (st) => droneFlyTo(st, st.index - 1);
const ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
/* input: {mx,my pan -1..1, up -1..1, zoom factor, dyaw, dpitch, fast} */
export function droneStep(st, dt, input = {}) {
  if (!st.active) return st;
  const c = st.cam;
  if (st.fly) {
    st.fly.t += dt / st.fly.dur;
    const k = ease(clamp(st.fly.t, 0, 1)), a = st.fly.from, b = st.fly.to;
    for (const key of ['x', 'z', 'y', 'dist', 'pitch']) c[key] = a[key] + (b[key] - a[key]) * k;
    let dy = b.yaw - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    c.yaw = a.yaw + dy * k;
    if (st.fly.t >= 1) st.fly = null;
    return st;
  }
  const sp = (input.fast ? 3.2 : 1) * Math.max(24, c.dist * 0.55) * dt;
  const sy = Math.sin(c.yaw), cy = Math.cos(c.yaw);
  c.x += ((input.mx || 0) * cy - (input.my || 0) * sy) * sp;
  c.z += (-(input.mx || 0) * sy - (input.my || 0) * cy) * sp;
  c.y = clamp(c.y + (input.up || 0) * sp * 0.7, 0, DRONE_LIMITS.yMax);
  c.yaw += input.dyaw || 0;
  c.pitch = clamp(c.pitch + (input.dpitch || 0), DRONE_LIMITS.pitchMin, DRONE_LIMITS.pitchMax);
  if (input.zoom) c.dist = clamp(c.dist * input.zoom, DRONE_LIMITS.distMin, DRONE_LIMITS.distMax);
  c.x = clamp(c.x, -520, 520); c.z = clamp(c.z, -520, 520);
  return st;
}
export function droneCameraPos(st) {
  const c = st.cam, cp = Math.cos(c.pitch);
  return { x: c.x + Math.sin(c.yaw) * cp * c.dist,
    y: Math.max(DRONE_LIMITS.yMin, c.y + Math.sin(c.pitch) * c.dist),
    z: c.z + Math.cos(c.yaw) * cp * c.dist,
    tx: c.x, ty: c.y, tz: c.z };
}
