/* Pure pose maths for the coded Client (js/client/coded.js), shared with qa.
   Approach adapted from Slop New York's coded pedestrians (mrdoob/slop-newyork,
   MIT): a joint hierarchy posed entirely in code, footsteps from phase. */
export const clamp01 = (v) => Math.max(0, Math.min(1, v || 0));
/* one gait cycle: legs opposite, knees only bend backwards, arms counter-swing */
export function gait(phase, runK) {
  const amp = 0.55 + 0.45 * runK, s = Math.sin(phase), c = Math.cos(phase);
  return {
    thighL: s * amp, thighR: -s * amp,
    kneeL: Math.max(0, -c) * (0.7 + 0.9 * runK) + 0.06,
    kneeR: Math.max(0, c) * (0.7 + 0.9 * runK) + 0.06,
    armL: -s * amp * 0.75, armR: s * amp * 0.75,
    bob: Math.abs(Math.cos(phase)) * (0.025 + 0.045 * runK),
    lean: 0.04 + 0.16 * runK,
  };
}
export const stridePhase = (speed, dt) => dt * Math.max(0, speed) / 0.78 * Math.PI;
