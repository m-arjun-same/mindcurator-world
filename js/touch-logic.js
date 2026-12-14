/* Pure mobile driving-control logic, shared by js/ui.js and qa/touch.test.mjs.
   Steering is proportional: drag position across the wheel maps to -1..1
   (input.steer sign matches the keyboard: positive = left, negative = right).
   Keyboard and touch merge so either can drive; touch pedals are press-and-hold. */
export const clampSteer = (k) => Math.max(-1, Math.min(1, k || 0));
export function steerFromDrag(clientX, centreX, radius) {
  if (!radius) return 0;
  return -clampSteer((clientX - centreX) / radius);
}
export function mergeDriveInput(keys, touch) {
  const k = keys || {}, t = touch || {};
  const keySteer = (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0);
  return {
    steer: clampSteer(keySteer || t.steer || 0),
    gas: (k.KeyW || k.ArrowUp || t.gas) ? 1 : 0,
    brake: (k.KeyS || k.ArrowDown || k.Space || t.brake) ? 1 : 0,
  };
}
export const PEDAL_LABELS = {
  car: ['Accelerator', 'Brake · Reverse'], bike: ['Pedal', 'Brake'],
  moto: ['Throttle', 'Brake'], heli: ['Forward', 'Back'],
};
