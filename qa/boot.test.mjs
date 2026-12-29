/* v226 boot: link opens world not page; page always has Enter World. */
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const ui = readFileSync(new URL('../js/ui.js', import.meta.url), 'utf8');
const main = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../css/world.css', import.meta.url), 'utf8');
const idx = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert(ui.includes('id="pgenter"') && ui.includes('Enter World'), 'page has Enter World button');
assert(ui.indexOf('pgenter') < ui.indexOf('pgback'), 'Enter World before back link');
assert(/api\.fail = .*api\.page\(true, false\)/.test(ui), 'fail opens page (with Enter World)');
assert(ui.includes("en.onclick = () => api.enterWorld()"), 'Enter World wired even on fallback page');
assert(ui.includes("q.set('autostart', '1')") && ui.includes("q.set('ceo', '')"), 'enter reloads autostart, CEO default');
assert(main.includes('window.__mcEnter'), 'booted world: Enter starts directly');
assert(main.includes("q.set('q', 'low')") && main.includes('mc-boot-retry'), 'boot crash retries once low tier into world');
assert(main.includes("throw new Error('WebGL2 unavailable')"), 'no-WebGL2 also retries before page');
assert(css.includes('.pg-enter') && css.includes('min-height:64px'), 'big tap target phone+desktop');
// pin asserted in v227 block below
console.log('boot ok');

/* v227 regression: ring ReferenceError in createTour crashed every boot */
const tour = readFileSync(new URL('../js/tour.js', import.meta.url), 'utf8');
const env = readFileSync(new URL('../js/env.js', import.meta.url), 'utf8');
const resume = readFileSync(new URL('../js/resume.js', import.meta.url), 'utf8');
assert(/const ring = new THREE\.Mesh\(/.test(tour), 'tour ring defined (v224 deletion was the boot crash)');
assert(tour.indexOf('const ring') < tour.indexOf('beacon.add(pillar, arrow, ring)'), 'ring defined before use');
assert(main.includes("safe('tour'") && main.includes("safe('drone'") && main.includes("safe('shell'") && main.includes("safe('traffic'") && main.includes("safe('resume'"), 'optional systems isolated from boot');
assert(main.includes('await beat(); await beat();'), 'stage cannot hang on rAF');
assert(main.includes('15000'), 'texture wait capped');
assert(env.includes('sky load timeout') && env.includes('plain sky'), 'sky loads capped with fallback');
assert(ui.includes('performance.now() - t0 < 4000'), 'reveal capped');
assert(resume.includes('inWorld') && resume.includes('420'), 'old-map/corrupt resume forgotten');
assert(idx.includes('bootenter') && idx.includes('25000'), 'loader watchdog Enter World');
assert(idx.includes('MC.V = 228') && idx.includes("MC.PIN = '228open2'"), 'v228 pin');
console.log('boot v227 ok');

/* v228 regression: Plan A gave Studio an lm, landmarks imported missing
   js/lm/studio.js (404) and boot threw into the Enter loop every time */
const lm = readFileSync(new URL('../js/landmarks.js', import.meta.url), 'utf8');
const studio = readFileSync(new URL('../js/studio.js', import.meta.url), 'utf8');
const kit = readFileSync(new URL('../js/kit.js', import.meta.url), 'utf8');
assert(lm.includes("s.id === 'studio'"), 'landmarks skips studio (built by studio.js, no lm/studio.js)');
assert(lm.includes("catch (err)") && lm.includes('landmark '), 'each landmark import/build isolated');
assert(ui.includes('pg-err') && ui.includes('failMsg') && css.includes('.pg-err'), 'fallback page displays the boot error');
assert(main.includes('ui.fail(e && e.message'), 'boot catch passes error to fallback page');
for (const st of ['city','studio','landmarks','street','home','flats','vehicles','drive','foot','day','rides','life','first-frame','reveal'])
  assert(main.includes("safe('" + st + "'"), 'boot stage isolated: ' + st);
assert(main.includes('loopBody') && main.includes("W.errors.push('loop: '"), 'frame loop guarded, canvas keeps drawing');
assert(studio.includes('setTimeout(() => fin(null), 6000)') && kit.includes('setTimeout(() => fin(null), 6000)'), 'work-image loads capped, no Raising-studio hang');
console.log('boot v228 ok');
