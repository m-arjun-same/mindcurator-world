/* Sample D screens regression: bright minimal language everywhere, per-building
   tones, website images on screens, no dark glass/arc/icon-rail leftovers. */
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const kit = readFileSync('js/kit.js', 'utf8'), inkit = readFileSync('js/inkit.js', 'utf8'), led = readFileSync('js/led.js', 'utf8');
for (const slug of ['studio','understand','free-sample','quote','papers','build','approval','showroom','packages','go-live','handover','after-care','contact'])
  assert(kit.includes(slug + ':') || kit.includes("'" + slug + "':"), 'tone missing ' + slug);
assert(kit.includes("bg: '#faf5ea'") && kit.includes("bg: '#f2f7ef'"), 'building tones differ');
assert(!inkit.includes('glassPanel') && !inkit.includes('arcGauge') && !inkit.includes('iconRail'), 'old dark language gone');
assert(inkit.includes('PICK YOUR BUILD') && inkit.includes('statCards') && inkit.includes('toneFor'), 'Sample D board');
assert(kit.includes('View live site') && kit.includes('LIVE WEBSITE'), 'website image on screen');
assert(led.includes("g.fillStyle = '#f7f5f0'") && !led.includes("'#0d1d30'"), 'LED reels bright');
for (const f of ['js/in/understand.js','js/in/papers.js','js/in/after-care.js','js/in/showroom.js'])
  assert(readFileSync(f, 'utf8').includes('tone:'), 'tone wired ' + f);
console.log('screens.test ok');
