/* v209 physics/biology/science: car suspension over the v206 breakers,
   realistic braking, tyre grip/drift, CEO jump, swimming, wind sway,
   rotor wash, animals, rain/puddles/wet road/fog/rainbow, rust +
   caustics. Pure logic imported directly; visual modules read as source. */
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { brakeDecel, brakeDistance, steerLimit, gripYaw, driftTarget, breakerHeight,
  suspensionStep, newSuspension, jumpStep, swimState, SWIM, PHYSICS_FEATURES } from '../js/physics-logic.js';
import { waterAt, LAKE, RIVER, SEA } from '../js/nature-logic.js';
import { createWeather, toggleRain, stepWeather, fogFactor } from '../js/weather-logic.js';

const root = new URL('../', import.meta.url);
const src = (p) => readFileSync(new URL(p, root), 'utf8');
const drive = src('js/drive.js'), foot = src('js/foot.js'), kit = src('js/kit.js'),
  rides = src('js/rides.js'), nature = src('js/nature.js'), animals = src('js/animals.js'),
  weather = src('js/weather.js'), main = src('js/main.js'), city = src('js/city.js'),
  citylife = src('js/citylife.js'), index = src('index.html');

/* braking: decel curve eases with speed, distance monotonic + superlinear */
assert.ok(brakeDecel(5) > brakeDecel(30), 'decel curve fades with speed');
let prev = -1;
for (const v of [0, 3, 8.33, 14, 22, 30, 36]) {
  const d = brakeDistance(v);
  assert.ok(d > prev, 'brake distance monotonic at ' + v); prev = d;
}
assert.ok(brakeDistance(30) > 4 * brakeDistance(15), 'stopping grows faster than v^2');
assert.ok(brakeDistance(100 / 3.6) > 45 && brakeDistance(100 / 3.6) < 75,
  '100 km/h stop is realistic: ' + brakeDistance(100 / 3.6).toFixed(1) + ' m');
assert.ok(brakeDistance(30 / 3.6) < 7, '30 km/h stop short: ' + brakeDistance(30 / 3.6).toFixed(1));
assert.ok(drive.includes('brakeDecel(st.v)'), 'drive brakes on the curve');

/* grip: less lock at speed, yaw capped, slight drift only when fast */
assert.ok(steerLimit(25) < steerLimit(5) * 0.55, 'steering calms at speed');
assert.ok(Math.abs(gripYaw(30, 0.5)) <= 8.2 / 30 + 1e-9, 'yaw grip-capped');
assert.equal(driftTarget(4, 0.5), 0, 'no drift at town speed');
assert.ok(Math.abs(driftTarget(24, gripYaw(24, 0.2))) > 0.01, 'slight drift fast');
assert.ok(drive.includes('gripYaw') && drive.includes('driftTarget'), 'drive uses grip/drift');

/* breakers at the v206 positions on all three arms, nowhere else */
for (const [x, z] of [[-3.25, 60], [3.25, 185], [-185, -3.25], [290, 3.25]])
  assert.ok(breakerHeight(x, z) > 0.04, 'breaker crown at ' + x + ',' + z);
assert.equal(breakerHeight(0, 0), 0, 'no breaker on the roundabout');
assert.equal(breakerHeight(-3.25, 100), 0, 'no breaker between positions');
assert.equal(breakerHeight(-12, 60), 0, 'no breaker on the footpath');

/* suspension: bounce over a breaker, pitch under braking, then settles */
{
  const s = newSuspension(); let peak = 0;
  for (let i = 0; i < 360; i++) {                    /* drive over the S-arm breaker at 8 m/s, axles sampled */
    const z = 56 + i / 120 * 8;
    const bumpF = breakerHeight(-3.25, z + 1.45), bumpR = breakerHeight(-3.25, z - 1.45);
    suspensionStep(s, { acc: 0, lat: 0, bump: (bumpF + bumpR) / 2 * 2.02,
      bumpPitch: Math.atan2(bumpR - bumpF, 2.9) * 2.02 }, 1 / 120);
    peak = Math.max(peak, Math.abs(s.heave), Math.abs(s.pitch));
  }
  assert.ok(peak > 0.015, 'body bounces over the breaker: ' + peak.toFixed(3));
  assert.ok(Math.abs(s.heave) < 0.002 && Math.abs(s.pitch) < 0.002, 'suspension settles');
  const b = newSuspension();
  for (let i = 0; i < 240; i++) suspensionStep(b, { acc: -7, lat: 0, bump: 0, bumpPitch: 0 }, 1 / 120);
  assert.ok(b.pitch > 0.015, 'nose dives under braking (pitch>0 = nose down)');
  const a = newSuspension();
  for (let i = 0; i < 240; i++) suspensionStep(a, { acc: 5, lat: 6, bump: 0, bumpPitch: 0 }, 1 / 120);
  assert.ok(a.pitch < -0.01, 'nose rises under power');
  assert.ok(a.roll < -0.015, 'body rolls out of the corner');
  assert.ok(drive.includes('breakerHeight') && drive.includes('suspensionStep'), 'drive runs suspension');
}

/* jump arc: rises, peaks near v^2/2g, lands back on the ground */
{
  const s = { y: 0, v: 0, air: false }; let peak = 0, t = 0;
  jumpStep(s, true, 1 / 120);
  while (s.air && t < 3) { jumpStep(s, false, 1 / 120); peak = Math.max(peak, s.y); t += 1 / 120; }
  assert.ok(peak > 0.55 && peak < 0.8, 'jump height ' + peak.toFixed(2));
  assert.equal(s.y, 0, 'lands on the ground');
  assert.ok(t > 0.55 && t < 0.95, 'airtime ' + t.toFixed(2));
  assert.ok(foot.includes('ceoJ') && foot.includes("'Space'"), 'CEO jumps with Space');
  assert.ok(foot.includes('jumpStep(dt, mo, sk)'), 'client jump untouched');
}

/* water + swimming: lake/river/sea deep, shore shallow, land dry */
assert.equal(waterAt(LAKE.x, LAKE.z).kind, 'lake');
assert.ok(waterAt(LAKE.x, LAKE.z).depth > SWIM.enter, 'lake centre swimmable');
assert.equal(waterAt(RIVER.x, -262).kind, 'river');
assert.ok(waterAt(RIVER.x, -262).depth > SWIM.enter, 'river centre swimmable');
assert.equal(waterAt(-205, SEA.z - 24).kind, 'sea');
assert.ok(waterAt(-205, SEA.z - 24).depth > SWIM.enter, 'sea swimmable');
assert.equal(waterAt(0, 60), null, 'city street is dry');
assert.equal(waterAt(-112, -132), null, 'fountain plaza is not swimmable');
assert.ok(waterAt(LAKE.x + LAKE.r - 3, LAKE.z).depth < SWIM.enter, 'shore is a wade');
assert.equal(swimState(false, waterAt(LAKE.x, LAKE.z)), true, 'enters swim deep');
assert.equal(swimState(true, { depth: 0.7 }), true, 'hysteresis holds swim');
assert.equal(swimState(true, { depth: 0.4 }), false, 'exits at the shore');
assert.equal(swimState(true, null), false, 'exits on land');
assert.ok(SWIM.speed < 0.6, 'swimming slower than walking');
for (const word of ['waterAt', 'Swimming', 'splashes', 'SWIM.speed'])
  assert.ok(foot.includes(word), 'foot swim: ' + word);

/* weather cycle: clear -> rain -> rainbow 60 s -> clear */
{
  const w = createWeather();
  assert.equal(w.phase, 'clear');
  assert.equal(toggleRain(w), 'rain');
  for (let i = 0; i < 600; i++) stepWeather(w, 0.1);
  assert.ok(w.rain > 0.95 && w.wet > 0.9, 'rain + wet saturate');
  assert.ok(fogFactor(w) > 0.85, 'fog closes in while raining');
  assert.equal(toggleRain(w), 'rainbow', 'rain off over wet ground: rainbow');
  for (let i = 0; i < 100; i++) stepWeather(w, 0.1);
  assert.ok(w.rainbow > 0.7 && w.rain < 0.05, 'rainbow shows, rain gone');
  for (let i = 0; i < 550; i++) stepWeather(w, 0.1);
  assert.equal(w.phase, 'clear', 'rainbow ends after ~60 s');
  assert.equal(w.rainbow, 0);
  const dry = createWeather(); toggleRain(dry); toggleRain(dry);
  assert.equal(dry.phase, 'clear', 'brief shower, dry ground: no rainbow');
  for (const word of ['puddles', 'rainbow', 'mists', 'flags', 'caustic', 'scene.fog.near', 'roughness'])
    assert.ok(weather.toLowerCase().includes(word), 'weather builds ' + word);
  assert.ok(main.includes('weather.toggle') && main.includes("'Rainbow'"), 'R toggles rain with flash');
  assert.ok(main.includes('city.roadMat') && city.includes('roadMat'), 'wet road reaches carriageway');
}

/* wind: shader sway on the leaf material, clock from main, flags cloth */
assert.ok(kit.includes('windify') && kit.includes('uWindT'), 'leaf wind shader');
assert.ok(kit.includes('[0, 0.035, 0.05][TIER]'), 'wind tier-gated');
assert.ok(main.includes('WIND.uTime.value += dt'), 'wind clock ticked');
assert.ok(nature.includes('windify(M.leaf') && nature.includes('windify(M.reed'), 'forest + reeds sway');
assert.ok(weather.includes('flag(186.4') && weather.includes('flag(-44.5'), 'flags petrol + park');

/* rotor wash: rings, pad tufts bend, reeds bend via nature tick */
for (const word of ['washRings', 'bendTufts', 'washState'])
  assert.ok(rides.includes(word), 'rides wash: ' + word);
assert.ok(nature.includes('wash.strength') && nature.includes('reedBent'), 'reeds bend in wash');
assert.ok(main.includes('rides.wash'), 'wash passed to nature');

/* animals: dogs/cats/butterflies/pigeons, motion blended */
for (const word of ['dogs', 'cats', 'pigeons', 'InstancedBufferGeometry', 'aOff', 'peck', 'tail.rotation.z'])
  assert.ok(animals.includes(word), 'animals: ' + word);
assert.ok(main.includes('buildAnimals(env)') && main.includes('animals.tick'), 'animals built + ticked');

/* weathering rust + caustics */
assert.ok(nature.includes('0x9a6a48'), 'bridge rails rusted');
assert.ok(citylife.includes('M.corten'), 'petrol canopy corten edges');
assert.ok(city.includes('rust bloom'), 'manhole rust');
assert.ok(weather.includes('caustic(new THREE.CircleGeometry(7.4'), 'pool caustics');
assert.ok(weather.includes('RingGeometry(45, 54.6'), 'lake shore caustics');

assert.ok(PHYSICS_FEATURES.breakers === 9, 'nine breakers');
assert.ok(index.includes('MC.V = 221'), 'MC.V=209');
assert.ok(index.includes("MC.PIN = '221roadclear1'"), 'pin 221roadclear1');
console.log('physics ok: brake 30km/h ' + PHYSICS_FEATURES.brakeDist30kmh + ' m, 100km/h ' +
  PHYSICS_FEATURES.brakeDist100kmh + ' m, jump ' + PHYSICS_FEATURES.jumpHeight +
  ' m, swim x' + SWIM.speed + ', rain->rainbow cycle, animals/wind/wash/rust/caustics wired');
