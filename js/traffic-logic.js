/* Mind Curator World — signal timing, pure and testable in Node (after Slop New York's street
   signals, Plan A boulevard junctions: west/east/cross phases, one green at a time). No ambient
   traffic drives around (Jai, 2026-12-13), so this is signals only. */

export const ARMS = ['W', 'E', 'X'];

/* one arm green at a time: green 9 s, amber 2.5 s, all-red 1.5 s, then the next arm */
export const SLOT = 13, GREEN = 9, AMBER = 2.5;
export function signalState(t, arm) {
  const i = ARMS.indexOf(arm), cyc = SLOT * ARMS.length;
  const lt = ((t % cyc) + cyc) % cyc, slot = Math.floor(lt / SLOT), ph = lt - slot * SLOT;
  const phase = slot !== i ? 'red' : ph < GREEN ? 'green' : ph < GREEN + AMBER ? 'amber' : 'red';
  return { phase, ped: phase === 'red', left: phase === 'green' ? GREEN - ph : phase === 'amber' ? GREEN + AMBER - ph : 0 };
}
/* v208: the same cycle as one pure phase lookup, for the pedestrian heads
   at the arm-middle zebras (js/citylife.js) to stay in step with the
   junction signals: signalPhase(t, arm) is that arm's phase at time t,
   and pedestrians walk exactly while their arm's traffic is held at red */
export function signalPhase(t, arm = 'W') { return signalState(t, arm === 'west' ? 'W' : arm === 'east' ? 'E' : arm).phase; }
export function pedWalk(t, arm = 'W') { return signalPhase(t, arm) === 'red'; }
