import assert from 'node:assert'; import fs from 'node:fs';
const ceo = fs.readFileSync(new URL('../js/ceo.js', import.meta.url), 'utf8');
const city = fs.readFileSync(new URL('../js/city.js', import.meta.url), 'utf8');
const ui = fs.readFileSync(new URL('../js/ui.js', import.meta.url), 'utf8');
const main = fs.readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
for (const s of ['ENTRANCE','RECEPTION','CEO STUDIO','CEO ROOM','MEETING ROOM','LOUNGE','GYM','MEDIA ROOM','GOLF SIMULATOR','BILLIARDS','SUPERCAR GARAGE','AQUARIUM LOUNGE','POOL TERRACE','LIFT'])
  assert(ceo.includes(s), 'missing room ' + s);
assert(ceo.includes("places.add({ id: 'ceo-office'"), 'place registered');
assert(city.includes('CEO Office driveway'), 'driveway in roadSD');
assert(ui.includes('CEO OFFICE'), 'map label');
assert(main.includes('buildCEO(env)'), 'built in main');
console.log('ceo ok');
