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
  return { done, stage: done.length >= TOUR_STEPS.length ? 'go' : stage };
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
