import assert from 'node:assert'; import fs from 'node:fs';
const ceo = fs.readFileSync(new URL('../js/ceo.js', import.meta.url), 'utf8');
const city = fs.readFileSync(new URL('../js/city.js', import.meta.url), 'utf8');
const ui = fs.readFileSync(new URL('../js/ui.js', import.meta.url), 'utf8');
const main = fs.readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
for (const s of ['ENTRANCE','GARAGE','MEETING','MEDIA','GOLF','GYM','POOL','CEO ROOM','LIFT'])
  assert(ceo.includes(s), 'missing room ' + s);
assert(ceo.includes("places.add({ id: 'ceo-office'"), 'place registered');
assert(city.includes('CEO Office driveway'), 'driveway in roadSD');
assert(ui.includes('CEO OFFICE'), 'map label');
assert(main.includes('buildCEO(env)'), 'built in main');
console.log('ceo ok');

const shell = fs.readFileSync(new URL('../js/shell.js', import.meta.url), 'utf8');
const drive = fs.readFileSync(new URL('../js/drive.js', import.meta.url), 'utf8');
assert(ui.includes('CEO Office footprint') && ui.includes('CEO entrance pin'), 'map footprint + pin');
assert(ui.includes('return S.STOPS.length'), 'CEO footprint tappable on full map');
assert(shell.includes("dests[k].id === 'ceo-office'") && shell.includes('setDestination'), 'map tap sets CEO beacon');
assert(drive.includes('setDestination(d)'), 'drive destination route');
console.log('ceo map ok');
