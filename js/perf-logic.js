/* v220 performance: pure decisions so qa/perf.test.mjs asserts the same numbers.
   Why it lagged: high tier 4096 shadow over 300 m + GTAO 12 samples + composer
   MSAA4 half-float, phone mid DPR 1.75, shadow pass redrawn every frame, and
   v206-219 nature/animals/citylife/weather animating at any distance. */
export const PERF = {
  dprCap: { phone: 1.5, laptop: 1.5 },
  shadow: { high: 2048, mid: 2048, low: 1024, highSpan: 100, midSpan: 85, lowSpan: 70 },
  composerSamples: 2, gtaoSamples: 8,
  shadowEvery: 2,                 /* shadow map redrawn every 2nd frame outdoors */
  natureAnimM: 150, natureFoamM: 260, animalM: 110, flagM: 130, papersM: 110,
  groupCullM: 560,                /* whole nature/citylife/animals groups off beyond this (drone exempt) */
  watchdog: { slowFps: 30, slowSecs: 1.2, recoverFps: 55, recoverSecs: 8 }
};
/* distance gate with hysteresis so things do not flicker at the boundary */
export function nearGate(was, dist, radius) { return was ? dist < radius * 1.15 : dist < radius; }
/* FPS watchdog: returns 'down' | 'up' | null. state {slow, fast, level} mutated. */
export function watchdogStep(st, dt, fps) {
  const W = PERF.watchdog;
  if (fps < W.slowFps) { st.slow += dt; st.fast = 0; } else if (fps > W.recoverFps) { st.fast += dt; st.slow = Math.max(0, st.slow - dt * 2); }
  else { st.slow = Math.max(0, st.slow - dt); st.fast = 0; }
  if (st.slow > W.slowSecs) { st.slow = 0; st.level++; return 'down'; }
  if (st.fast > W.recoverSecs && st.level > 0) { st.fast = 0; st.level--; return 'up'; }
  return null;
}
