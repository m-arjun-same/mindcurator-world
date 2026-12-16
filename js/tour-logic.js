/* Pure guided-journey logic, shared by js/tour.js and qa/tour.test.mjs.
   The order is the studio process order, matching SITE.STOPS in js/city.js:
   every building visited one by one, in procedure.
   Strict gates per step (Jai, 2026-12-14): arriving is not enough. The
   visitor must (1) go to the building, (2) go INTO it, (3) speak with its
   manager — only then does the step complete and the next building open.
   Free roam stays free; it just does not advance the journey out of order. */
export const TOUR_STEPS = [
  { id: 'studio', name: 'Studio', task: 'Start here — meet the studio and see how a website gets made.' },
  { id: 'understand', name: 'Understand', task: 'First conversation: tell us about your business and what the site must do.' },
  { id: 'free-sample', name: 'Free Sample', task: 'See a free sample of your site before you commit to anything.' },
  { id: 'quote', name: 'Quote', task: 'Get the written quote and agreement — everything in writing.' },
  { id: 'papers', name: 'Papers', task: 'Read the four documents that protect both sides.' },
  { id: 'build', name: 'Build', task: 'Watch your site being built, mobile-first.' },
  { id: 'approval', name: 'Approval', task: 'Review the build and ask for your revision rounds.' },
  { id: 'showroom', name: 'Showroom', task: 'Browse live websites the studio has shipped.' },
  { id: 'packages', name: 'Packages', task: 'Compare the three package sizes and the care plan.' },
  { id: 'go-live', name: 'Go-Live', task: 'Invoice settled, site launched — launch day.' },
  { id: 'handover', name: 'Handover', task: 'The site, files and access are handed over. It is yours.' },
  { id: 'after-care', name: 'After-Care', task: 'Optional after-care, only if you want it.' },
  { id: 'contact', name: 'Contact', task: 'Finish here — talk to the studio and start your project.' },
];
/* the three gates of one step, in order */
export const STAGES = ['go', 'enter', 'speak'];
export const cleanDone = (done) => {
  const ids = new Set(TOUR_STEPS.map((s) => s.id));
  const out = [];
  for (const id of Array.isArray(done) ? done : []) if (ids.has(id) && !out.includes(id)) out.push(id);
  /* progress is a prefix of the journey: anything past a gap does not count yet */
  const prefix = [];
  for (const s of TOUR_STEPS) { if (!out.includes(s.id)) break; prefix.push(s.id); }
  return prefix;
};
/* saved progress: { done: [...], stage }. The v196 save was a bare done
   array (arrival completed a step); it migrates with its done kept and the
   current step back at its first gate, so every step from here is strict. */
export function cleanState(raw) {
  if (Array.isArray(raw)) return { done: cleanDone(raw), stage: 'go' };
  const done = cleanDone(raw && raw.done);
  const stage = raw && STAGES.includes(raw.stage) ? raw.stage : 'go';
  const out = { done, stage: done.length >= TOUR_STEPS.length ? 'go' : stage };
  /* a manager explanation in progress, kept across reloads so it can always
     be finished or skipped; only valid at the speak gate of its own step */
  const t = raw && raw.talk, cur = done.length < TOUR_STEPS.length ? TOUR_STEPS[done.length] : null;
  if (out.stage === 'speak' && cur && t && t.id === cur.id && Number.isFinite(t.startedAt)) {
    out.talk = { id: t.id, startedAt: t.startedAt,
      cap: Math.min(40, Math.max(8, +t.cap || talkCap(t.id))),
      parts: Math.min(4, Math.max(1, Math.round(+t.parts || 4))) };
  }
  return out;
}
/* journey-mode manager talk is short by design (Jai, 2026-12-15: Step 1 took
   too long): Studio about 28 s, every other building about 38 s, hard-capped
   by the objective card even if voice, brain or the manager's path stalls */
export const talkCap = (id) => (id === 'studio' ? 28 : 38);
export function startTalk(state, id, now, parts, capOverride) {
  const s = cleanState(state), cur = currentStep(s);
  if (!cur || cur.id !== id || s.stage !== 'speak') return { state: s, started: false };
  if (s.talk && s.talk.id === id) return { state: s, started: true };
  return { state: { done: s.done, stage: 'speak',
    talk: { id, startedAt: now, cap: capOverride ? Math.min(40, Math.max(8, capOverride)) : talkCap(id), parts: Math.min(4, Math.max(1, Math.round(parts || 4))) } },
    started: true };
}
export function talkStatus(state, now) {
  const s = cleanState(state); if (!s.talk) return null;
  const elapsed = Math.max(0, (now - s.talk.startedAt) / 1000);
  const part = Math.min(s.talk.parts, 1 + Math.floor(elapsed / s.talk.cap * s.talk.parts));
  return { id: s.talk.id, elapsed, cap: s.talk.cap, parts: s.talk.parts, part,
    remaining: Math.max(0, Math.ceil(s.talk.cap - elapsed)), done: elapsed >= s.talk.cap };
}
/* finish/skip a started explanation, or let its cap finish it. A greeting
   alone (no started talk) completes nothing. Advances exactly once: the
   talk record is cleared with the step. */
export function finishTalk(state, id, now, force) {
  const s = cleanState(state), st = talkStatus(s, now);
  if (!st || st.id !== id || (!force && !st.done))
    return { state: s, advanced: false, stageChanged: false, complete: isComplete(s) };
  return gate(s, 'speak', id);
}
export const currentStep = (state) => {
  const d = cleanState(state).done;
  return d.length >= TOUR_STEPS.length ? null : TOUR_STEPS[d.length];
};
export const currentIndex = (state) => {
  const d = cleanState(state).done;
  return d.length >= TOUR_STEPS.length ? -1 : d.length;
};
export const isComplete = (state) => cleanState(state).done.length >= TOUR_STEPS.length;
/* one gate event for one building: 'reach' (arrived at it), 'enter' (went
   inside it), 'speak' (spoke with its manager, interaction completed).
   Only the current step's next gate opens; anything else — arriving,
   entering or speaking anywhere else, or speaking before entering —
   changes nothing. Entering implies reaching, so a teleport straight
   inside still passes gates 1 and 2 in order. */
export function gate(state, kind, id) {
  const s = cleanState(state), cur = currentStep(s);
  const no = { state: s, advanced: false, stageChanged: false, complete: !cur };
  if (!cur || cur.id !== id) return no;
  if (kind === 'reach') {
    if (s.stage !== 'go') return no;
    return { state: { done: s.done, stage: 'enter' }, advanced: false, stageChanged: true, complete: false };
  }
  if (kind === 'enter') {
    if (s.stage === 'speak') return no;
    return { state: { done: s.done, stage: 'speak' }, advanced: false, stageChanged: true, complete: false };
  }
  if (kind === 'speak') {
    if (s.stage !== 'speak') return no;   /* must be inside first */
    const done = s.done.concat(id);
    return { state: { done, stage: 'go' }, advanced: true, stageChanged: true,
      complete: done.length >= TOUR_STEPS.length };
  }
  return no;
}

/* ---- Auto Tour (Client only): pure phase machine. Manual is the default;
   auto is never persisted, so a reload always resumes in Manual.
   Proper procedure per building (Jai, 2026-12-16): get the car, drive on
   the roads to its parking bay, park, get out, enter, speak with the
   manager, exit, walk back to the car, drive to the next building. ---- */
export const AUTO_PHASES = ['getcar', 'drive', 'park', 'enter', 'manager', 'speak', 'exit', 'return', 'done'];
export const createAuto = () => ({ on: false, phase: 'getcar', stepId: null, stuck: 0, recoveries: 0 });
export function autoEvent(auto, ev) {
  const a = { ...createAuto(), ...(auto || {}) };
  if (ev === 'start') return { ...a, on: true, phase: 'getcar', stuck: 0, recoveries: 0 };
  if (ev === 'cancel' || ev === 'manual-input' || ev === 'reload') return { ...a, on: false, phase: 'getcar', stuck: 0 };
  if (!a.on) return a;
  if (ev === 'in-car') return { ...a, phase: 'drive', stuck: 0 };
  if (ev === 'at-parking') return { ...a, phase: 'park' };
  if (ev === 'parked') return { ...a, phase: 'enter', stuck: 0 };
  if (ev === 'inside') return { ...a, phase: 'manager' };
  if (ev === 'at-manager') return { ...a, phase: 'speak' };
  if (ev === 'step-done') return { ...a, phase: 'exit', stuck: 0 };
  if (ev === 'exited') return a.stepId === 'contact'
    ? { ...a, on: false, phase: 'done', stuck: 0 }
    : { ...a, phase: 'return', stuck: 0 };
  if (ev === 'stuck') return { ...a, stuck: a.stuck + 1, recoveries: a.recoveries + 1 };
  if (ev === 'moving') return { ...a, stuck: 0 };
  return a;
}
/* pure-pursuit driving for the Auto Tour car legs: steer towards a route
   point ahead, speed capped by the turn and by distance to the bay */
export function autoDriveInput(car, tx, tz, distEnd) {
  const dx = tx - car.x, dz = tz - car.z;
  const want = Math.atan2(dx, dz);
  let err = want - car.th; err = Math.atan2(Math.sin(err), Math.cos(err));
  const steer = Math.max(-1, Math.min(1, err * 1.5));
  let targetSpeed = distEnd < 13 ? Math.max(0.7, distEnd * 0.32) : distEnd < 25 ? 6 : 11;
  if (Math.abs(err) > 0.7) targetSpeed = Math.min(targetSpeed, 4);
  if (Math.abs(err) > 1.2) targetSpeed = Math.min(targetSpeed, 2);
  const v = car.v || 0;
  const gas = v < targetSpeed - 0.3 ? Math.min(1, (targetSpeed - v) / 4 + 0.25) : 0;
  const brake = v > targetSpeed + 0.5 ? Math.min(1, (v - targetSpeed) / 5 + 0.2) : 0;
  return { steer, gas, brake, targetSpeed, err };
}
export const AUTO_TALK_CAP = 15;   /* seconds per building in Auto Tour */
