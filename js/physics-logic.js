/* Mind Curator World — v209 physics/biology, pure (no three.js, no DOM):
   car braking/grip/suspension over the v206 speed breakers, the walker's
   jump arc and swim state. js/drive.js and js/foot.js run these numbers;
   qa/physics.test.mjs asserts them in Node. All metres, seconds, m/s. */

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- braking: a real decel curve, not a switch ----------
   Strong bite at town speed (~0.85 g), easing as speed climbs (fade +
   the tyres' limit), so stopping distance grows faster than v^2. */
export const brakeDecel = (v) => 8.4 - 2.4 * Math.abs(v) / (Math.abs(v) + 16);
/* metres to stop from v under brakeDecel: integral of u / decel(u) */
export function brakeDistance(v) {
  v = Math.abs(v); if (v < 0.01) return 0;
  const n = 240, h = v / n; let s = 0;
  for (let i = 0; i <= n; i++) { const u = i * h, w = i === 0 || i === n ? 1 : i % 2 ? 4 : 2; s += w * u / brakeDecel(u); }
  return s * h / 3;
}

/* ---------- tyre grip: steering calms with speed, yaw is grip-capped,
   and the velocity direction lags the nose a little (slight drift) ---------- */
export const steerLimit = (v) => 0.58 / (1 + Math.abs(v) * 0.09);
export const gripYaw = (v, steer) => {
  const yaw = v / 2.86 * Math.tan(steer), cap = 8.2 / Math.max(Math.abs(v), 1);
  return clamp(yaw, -cap, cap);
};
export const driftTarget = (v, yaw) => Math.abs(v) < 6 ? 0 : clamp(-yaw * Math.abs(v) * 0.0022, -0.07, 0.07);

/* ---------- speed breakers (v206 positions: along 60/185/290 on each arm,
   0.9 m wide, 55 mm crown, across the carriageway) ---------- */
export const BREAKERS = [60, 185, 290];
export function breakerHeight(x, z) {
  /* arm terms as js/city.js lays them: S along=z, E along=x, W along=-x */
  for (const [along, across] of [[z, -x], [x, z], [-x, -z]]) {
    if (Math.abs(across) > 6.05) continue;
    for (const b of BREAKERS) {
      const d = along - b; if (Math.abs(d) >= 0.45) continue;
      return 0.055 * Math.pow(Math.sin(Math.PI * (d + 0.45) / 0.9), 0.8);
    }
  }
  return 0;
}

/* ---------- suspension: body heave/pitch/roll as spring-dampers ----------
   s = { heave, heaveV, pitch, pitchV, roll, rollV } (mutated, returned)
   inp = { acc, lat, bump, bumpPitch }: longitudinal accel (nose rises
   under power, dives under braking: pitch < 0 is nose-up here, as
   drive.js place() has it), lateral accel yaw*v (body rolls out of
   the corner), mean breaker height under the axles and its pitch. */
export function suspensionStep(s, inp, dt) {
  const tH = inp.bump * 0.9, tP = clamp(-inp.acc * 0.0042, -0.04, 0.045) + inp.bumpPitch,
    tR = clamp(-inp.lat * 0.005, -0.055, 0.055);
  const spring = (x, v, t, k, c) => [x + v * dt, v + (k * (t - x) - c * v) * dt];
  [s.heave, s.heaveV] = spring(s.heave, s.heaveV, tH, 88, 11);
  [s.pitch, s.pitchV] = spring(s.pitch, s.pitchV, tP, 62, 10);
  [s.roll, s.rollV] = spring(s.roll, s.rollV, tR, 62, 10);
  return s;
}
export const newSuspension = () => ({ heave: 0, heaveV: 0, pitch: 0, pitchV: 0, roll: 0, rollV: 0 });

/* ---------- jump: one clean arc, lands back on the ground ---------- */
export const JUMP = { up: 3.6, g: 9.8 };
export function jumpStep(s, want, dt) {
  if (!s.air) { if (want) { s.air = true; s.y = 0; s.v = JUMP.up; } return s; }
  s.v -= JUMP.g * dt; s.y += s.v * dt;
  if (s.y <= 0 && s.v <= 0) { s.y = 0; s.v = 0; s.air = false; s.landed = true; }
  return s;
}

/* ---------- swimming: hysteresis so the shore does not flicker.
   Deep enough (chest) he swims: slower, body at the waterline. ---------- */
export const SWIM = { enter: 0.85, exit: 0.55, speed: 0.42, sink: 1.02 };
export function swimState(was, water) {
  if (!water) return false;
  return was ? water.depth > SWIM.exit : water.depth > SWIM.enter;
}

export const PHYSICS_FEATURES = {
  brakeDecelLow: +brakeDecel(5).toFixed(2), brakeDecelHigh: +brakeDecel(30).toFixed(2),
  brakeDist30kmh: +brakeDistance(30 / 3.6).toFixed(1), brakeDist100kmh: +brakeDistance(100 / 3.6).toFixed(1),
  breakers: BREAKERS.length * 3, jumpHeight: +(JUMP.up * JUMP.up / (2 * JUMP.g)).toFixed(2),
  swimSpeedFactor: SWIM.speed
};
