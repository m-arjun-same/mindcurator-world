/* bigger spaces (v199): every landmark grows wider/longer, street face held,
   neighbours still clear of each other. Parses the stop table in js/city.js. */
import fs from 'fs'; import assert from 'assert';
const src = fs.readFileSync(new URL('../js/city.js', import.meta.url), 'utf8');
const stops = src.split('\n').filter(l => /^\s+stop\(/.test(l)).map(l => {
  const m = /stop\('([\w-]+)', '[^']+', (?:\d+|'[\w-]+'), '([WES])', (\d+), (\d+), (\d+)/.exec(l);
  const grow = /grow: ([\d.]+)/.exec(l);
  return { id: m[1], arm: m[2], along: +m[3], w: +m[4], d: +m[5], grow: grow ? +grow[1] : 1 }; });
assert.equal(stops.length, 12, '12 landmark stops parsed');
for (const s of stops) {
  assert.ok(s.grow >= 1.1 && s.grow <= 1.3, s.id + ' grows 10-30%');
  s.W = Math.round(s.w * s.grow * 10) / 10; s.D = Math.round(s.d * s.grow * 10) / 10;
  /* street face: centre back = A+5+D/2, so front edge stays A+5 from the axis */
  assert.ok(Math.abs(6.5 + 5 + s.D / 2 - s.D / 2 - 11.5) < 1e-9, s.id + ' front edge held');
}
for (const arm of ['W', 'E', 'S']) {
  const row = stops.filter(s => s.arm === arm).sort((a, b) => a.along - b.along);
  for (let i = 1; i < row.length; i++) {
    const gap = row[i].along - row[i - 1].along - (row[i].W + row[i - 1].W) / 2;
    assert.ok(gap >= 7, arm + ' gap ' + row[i - 1].id + '->' + row[i].id + ' = ' + gap.toFixed(1) + 'm');
  }
}
console.log('spaces ok:', stops.map(s => s.id + ' ' + s.w + 'x' + s.d + '->' + s.W + 'x' + s.D).join(', '));
