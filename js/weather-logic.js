/* Mind Curator World — v209 weather, pure state machine (no three.js,
   no DOM): clear -> rain -> (toggle off, ground wet) rainbow 60 s ->
   clear. js/weather.js draws it; qa/physics.test.mjs asserts the cycle.
   rain/wet/rainbow are 0..1 strengths the picture lerps from. */

const approach = (v, t, rate, dt) => v + Math.max(-rate * dt, Math.min(rate * dt, t - v));

export function createWeather() {
  return { phase: 'clear', rain: 0, wet: 0, rainbow: 0, t: 0 };
}
/* R key. Returns the new phase. Turning rain off over wet ground in
   daylight leaves a rainbow; toggling during it brings the rain back. */
export function toggleRain(w) {
  if (w.phase === 'rain') { w.phase = w.wet > 0.3 ? 'rainbow' : 'clear'; w.t = 60; }
  else w.phase = 'rain';
  return w.phase;
}
export function stepWeather(w, dt) {
  if (w.phase === 'rain') {
    w.rain = approach(w.rain, 1, 0.55, dt);
    w.wet = approach(w.wet, 1, 0.16, dt);
    w.rainbow = approach(w.rainbow, 0, 0.8, dt);
  } else if (w.phase === 'rainbow') {
    w.t -= dt;
    w.rain = approach(w.rain, 0, 0.7, dt);
    w.wet = approach(w.wet, 0.25, 0.012, dt);          /* puddles linger, slowly drying */
    const fade = Math.min(1, (60 - w.t) / 4, Math.max(0, w.t) / 8);
    w.rainbow = approach(w.rainbow, Math.max(0, fade), 0.5, dt);
    if (w.t <= 0) { w.phase = 'clear'; w.rainbow = 0; }
  } else {
    w.rain = approach(w.rain, 0, 0.7, dt);
    w.wet = approach(w.wet, 0, 0.02, dt);
    w.rainbow = approach(w.rainbow, 0, 0.8, dt);
  }
  return w;
}
/* how thick the air is: rain closes the fog in; wet clear air is a
   little hazy. js/weather.js maps this onto scene.fog near/far. */
export const fogFactor = (w) => Math.min(1, w.rain * 0.92 + w.wet * 0.12);

export const WEATHER_FEATURES = { rainbowSeconds: 60, toggle: 'R', phases: ['clear', 'rain', 'rainbow'] };
