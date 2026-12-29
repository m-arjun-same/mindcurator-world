/* Pure guided-journey logic, shared by js/tour.js and qa/tour.test.mjs.
   The order is the studio process order, matching SITE.STOPS in js/city.js:
   every building visited one by one, in procedure. Only the current step
   completes on arrival, so the journey always points at one clear next place. */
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
export const cleanDone = (done) => {
  const ids = new Set(TOUR_STEPS.map((s) => s.id));
  const out = [];
  for (const id of Array.isArray(done) ? done : []) if (ids.has(id) && !out.includes(id)) out.push(id);
  /* progress is a prefix of the journey: anything past a gap does not count yet */
  const prefix = [];
  for (const s of TOUR_STEPS) { if (!out.includes(s.id)) break; prefix.push(s.id); }
  return prefix;
};
export const currentStep = (done) => {
  const d = cleanDone(done);
  return d.length >= TOUR_STEPS.length ? null : TOUR_STEPS[d.length];
};
export const currentIndex = (done) => {
  const d = cleanDone(done);
  return d.length >= TOUR_STEPS.length ? -1 : d.length;
};
/* arriving at the current step completes it and advances; arriving anywhere
   else (free roam, teleporting ahead) changes nothing */
export function arrive(done, id) {
  const d = cleanDone(done), cur = currentStep(d);
  if (!cur || cur.id !== id) return { done: d, advanced: false, complete: !cur };
  const next = d.concat(id);
  return { done: next, advanced: true, complete: next.length >= TOUR_STEPS.length };
}
export const isComplete = (done) => cleanDone(done).length >= TOUR_STEPS.length;
