/* Mind Curator World — the gym on the roof of the Residences in use (js/in/gym.js is the room and what is in it).
   He uses it only when he says so: steps onto a treadmill, starts it, changes its speed, stops it, steps off; takes a pair
   of dumbbells from the rack, lifts, puts them back. Residents whose day (js/npc/days.js) has them here walk or jog on a
   belt, lift in front of the mirror, stretch on a mat and drink at the cooler; their moves are made by hand on the same
   rig as everything else they do. Called from js/npc/at/flats.js, which owns the tick. */
import * as THREE from 'three';
import { CANCEL, armTo, holdIn } from '../people.js?v=221roadclear1';
import { brain, caption, bar, speak as aloud, mind, noAnswer } from '../brain.js?v=221roadclear1';
import { GY, ROOF } from '../../flats.js?v=221roadclear1';
import { GYM } from '../../in/gym.js?v=221roadclear1';
import { days, FLATS } from '../days.js?v=221roadclear1';
import { tags } from '../tags.js?v=221roadclear1';

const V = THREE.Vector3, PI = Math.PI, UP = new V(0, 1, 0);
const SPEEDS = [[1.3, 'a walk'], [2.3, 'a jog'], [3.3, 'a run']];
const sm = (k) => k * k * (3 - 2 * k), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* one curl of the arm, 0 (hanging) .. 1 (up) over a cycle of T seconds starting at t = 0 */
const curl = (t, T) => { const u = (t % T) / T; return u < 0.34 ? sm(u / 0.34) : u < 0.42 ? 1 : u < 0.86 ? 1 - sm((u - 0.42) / 0.44) : 0; };

export function gymLife({ host, G, place, people, player, life, day, foot, cardOf, run, alive }) {
  const y0 = GY.y, pl = new V(), eye = new V(), _a = new V(), _b = new V(), _f = new V(), _r = new V(), _p = new V(), _pole = new V(), _w = new V();
  const gym = () => (place.it && place.it.gym) || null;
  const hostYaw = (() => { const e = new THREE.Euler(); host.updateWorldMatrix(true, false); e.setFromQuaternion(host.getWorldQuaternion(new THREE.Quaternion()), 'YXZ'); return e.y; })();
  const world = (x, y, z) => host.localToWorld(_w.set(x, y, z));
  const pinAt = (x, z, th, y, speed) => { const w = world(x, y == null ? y0 : y, z); return { x: w.x, z: w.z, y: w.y, th: th + hostYaw, speed: speed || 0, run: false }; };
  const HOLD = () => ({ obj: null, grip: 'wrap', r: 0.02, mid: 0, tilt: -1.3, curl: 1 });
  let t = 0, msg = 0;

  /* ---------------- he ---------------- */
  let me = null;   /* { kind: 'mill', m, lvl, off } | { kind: 'lift', st: 'to' | 'take' | 'back' | 'hold' | 'put', lifting, t, k, w } */
  const inGym = () => player.on && pl.y > ROOF - 0.3 && pl.x > GY.x0 && pl.x < GY.x1 && pl.z > GY.z0 && pl.z < GY.z1;
  const millNear = () => { const g = gym(); if (!g || !inGym()) return null; for (const m of g.mills) if (!m.user && Math.abs(pl.z - m.z) < 0.5 && pl.x > m.x - 1.8 && pl.x < m.x + 0.5) return m; return null; };
  const rackNear = () => { const g = gym(); if (!g || !inGym() || g.pairs[0].busy) return false; return Math.abs(pl.x - GYM.lift[0][0]) < 0.9 && pl.z < GYM.rack.z + 1.9; };
  function stepOn(m) { m.user = 'you'; me = { kind: 'mill', m, lvl: 0, off: 0 }; foot.pin = pinAt(m.x - 0.05, m.z, PI / 2, m.y); }
  function stepOff() { const m = me.m; m.want = 0; me.off = 1.1; const p = pinAt(m.x - 1.5, m.z, -PI / 2, y0, 0.9); foot.pin = p; }
  function take() { const g = gym(); g.pairs[0].busy = 'you'; me = { kind: 'lift', st: 'to', lifting: false, t: 0, k: 0, w: 0, it: { R: HOLD(), L: HOLD() } }; foot.pin = pinAt(GYM.lift[0][0], GYM.rack.z + 0.72, PI, y0, 0.9); }
  function meTick(dt) { const g = gym(); if (!me) return; if (!g || !player.on) { letGo(); return; }
    if (me.kind === 'mill') { const m = me.m, p = foot.pin;
      if (me.off > 0) { me.off -= dt; if (me.off <= 0) { foot.pin = null; m.user = null; me = null; } return; }
      if (p) { p.speed = m.v; p.run = m.v > 2.7; } return; }
    /* the dumbbells */
    const L = me, rig = player.rig, th = foot.st.th, hk = (foot.who.height || 1.77) / 1.77, pair = g.pairs[0]; L.t += dt;
    const at = Math.hypot(pl.x - GYM.lift[0][0], pl.z - (L.st === 'to' || L.st === 'take' || L.st === 'put' ? GYM.rack.z + 0.72 : GYM.lift[0][1]));
    if (L.st === 'to' && at < 0.08) { L.st = 'take'; L.t = 0; foot.pin.speed = 0; }
    else if (L.st === 'take' && L.t > 0.9) { L.st = 'back'; L.t = 0; foot.pin = pinAt(GYM.lift[0][0], GYM.lift[0][1], PI, y0, 0.7); }
    else if (L.st === 'back' && at < 0.08) { L.st = 'hold'; L.t = 0; foot.pin.speed = 0; }
    else if (L.st === 'put' && at < 0.08 && !L.down) { L.down = true; L.t = 0; foot.pin.speed = 0; }
    else if (L.st === 'put' && L.down && L.t > 0.9) { for (const d of pair) d.home(); pair.busy = null; foot.pin = null; me = null; return; }
    const holding = L.st === 'back' || L.st === 'hold' || (L.st === 'take' && L.t > 0.55) || (L.st === 'put' && !(L.down && L.t > 0.5));
    L.w = clamp(L.w + (L.st === 'to' ? -dt * 3 : dt * 3), 0, 1); L.k = clamp(L.k + (L.lifting && L.st === 'hold' ? dt : -dt) * 2, 0, 1);
    if (!rig) { if (holding) pair.forEach((d, i) => { const w = world(pl.x + (i ? 0.26 : -0.26), y0 + 0.78, pl.z - 0.05); host.worldToLocal(w); d.m.position.copy(w); d.m.rotation.set(PI / 2, 0, 0); }); else pair.forEach((d) => d.home()); return; }
    _f.set(Math.sin(th), 0, Math.cos(th)); _r.set(-Math.cos(th), 0, Math.sin(th));
    L.pw = clamp((L.pw || 0) + (L.press ? dt : -dt) * 2.5, 0, 1);
    { const cp = L.pw > 0 ? curl(L.t, 3.4) * L.k : 0; L.c = cp; if (cp > 0.92 && !L.top) { L.top = true; L.reps = (L.reps || 0) + 1; onRep(L.reps); } else if (cp < 0.3) L.top = false; }
    const reachK = L.st === 'take' ? sm(clamp(L.t / 0.5, 0, 1)) * (1 - sm(clamp((L.t - 0.6) / 0.3, 0, 1))) : L.st === 'put' && L.down ? sm(clamp(L.t / 0.45, 0, 1)) * (1 - sm(clamp((L.t - 0.55) / 0.35, 0, 1))) : 0;
    ['R', 'L'].forEach((side, i) => { const q = side === 'R' ? 1 : -1, d = pair[i ? 0 : 1], it = L.it[side];
      const c = (L.lifting || L.k > 0) && !L.press ? curl(L.t + (i ? 1.55 : 0), 3.1) * L.k : 0, a = -1.36 + c * 2.4;
      _p.copy(player.w).addScaledVector(_r, q * 0.215).addScaledVector(UP, 1.085 * hk).addScaledVector(_f, -0.04);                                   /* the elbow, kept by the ribs */
      _p.addScaledVector(_f, Math.cos(a) * 0.3 * hk).addScaledVector(UP, Math.sin(a) * 0.3 * hk).addScaledVector(_r, -q * 0.03 * c);
      /* pressing overhead (someone spotting him): the dumbbells at the shoulders, elbows out, and straight up */
      if (L.pw > 0) { _a.copy(player.w).addScaledVector(_r, q * (0.37 - 0.13 * L.c)).addScaledVector(UP, (1.46 + 0.5 * L.c) * hk).addScaledVector(_f, 0.05); _p.lerp(_a, sm(L.pw)); }
      if (reachK > 0) { world(d.rest.x, d.rest.y + 0.03, d.rest.z + 0.05); _p.lerp(_w, reachK); }
      _pole.set(0, -1, 0).addScaledVector(_f, -0.55).addScaledVector(_r, q * (0.25 + 1.3 * sm(L.pw))); armTo(rig, side, _p, _pole, L.w);
      if (holding) { rig[side][1].getWorldPosition(_a); rig[side][2].getWorldPosition(_b); _b.sub(_a).normalize(); it.tilt = Math.asin(clamp(_b.y, -1, 1)); it.obj = d.m; holdIn(rig, side, it, th, 1); } else { it.obj = null; holdIn(rig, side, it, th, L.w * 0.6); d.home(); } });
  }
  function letGo() { spotOff(true); const g = gym(); if (me && me.kind === 'mill') { me.m.want = 0; me.m.user = null; } if (me && me.kind === 'lift' && g) { for (const d of g.pairs[0]) d.home(); g.pairs[0].busy = null; } me = null; foot.pin = null; }

  /* ---------------- the man who keeps the gym: he spots whoever asks him ---------------- */
  const TR = { name: 'Arjun', model: 'street-man-33', height: 1.78, age: 29 }, POST = [5.9, -1.2], NUM = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
  let tr = null, trBusy = false, trM = null;
  const trOpen = () => { const h = day && day.hour != null ? day.hour : 12; return h >= 6 && h < 21.5; };
  const trSay = async (text) => { const P = tr && tr.P; if (!P) return; bar.line(TR.name, text); P.loop = 'talk'; try { await aloud(TR.name, text, false); } finally { if (tr && tr.P === P && P.loop === 'talk') P.loop = 'idle'; } };
  function onRep(n) { if (!tr || tr.st !== 'spot') return; if (n % 8 === 0) trSay('That is ' + n + ', sir. Strong. Rest when you like.'); else caption(TR.name, NUM[(n - 1) % 12] + '.', 1.5); }
  function spotOn() { const L = me, P = tr && tr.P; if (!P || !L || L.kind !== 'lift') return false; L.spot = true; L.press = true; L.lifting = false; L.reps = 0; tr.st = 'come';
    run(async () => { P.halt(); P.look = null; trSay('Of course, sir. I am right behind you.'); await P.go([[GYM.lift[0][0] + 0.95, y0, GYM.lift[0][1] + 1.0], [GYM.lift[0][0], y0, GYM.lift[0][1] + 0.58]], 1.1); await P.turn(PI); if (tr && tr.P === P && me && me.spot) tr.st = 'spot'; }); return true; }
  function spotOff(quiet) { if (me && me.kind === 'lift') { me.spot = false; me.press = false; me.lifting = false; } const P = tr && tr.P; if (!P || tr.st === 'post' || tr.st === 'back') return; tr.st = 'back';
    run(async () => { P.halt(); P.drop('R'); P.drop('L'); P.hand.R.rate = P.hand.L.rate = 0; if (!quiet) trSay('Good work, sir.'); await P.go([[POST[0], y0, POST[1]]], 1.0); await P.turn(-PI / 2); if (tr && tr.P === P) tr.st = 'post'; }); }
  const trHear = { name: TR.name, hear: (text) => { const P = tr && tr.P; if (trBusy || !P) return; trBusy = true; trM = trM || mind({ body: { model: TR.model, woman: false, height: TR.height, age: TR.age }, name: TR.name, age: TR.age, job: 'you look after the gym on the roof of the Residences: you keep it in order, and you spot people when they lift', place: 'the gym on the roof of the Residences', nature: 'Fit, patient, encouraging without shouting.',
      facts: ['The gym has three treadmills, a rack of dumbbells under the mirror, two benches, mats, kettlebells and a water cooler.', 'When someone presses dumbbells overhead you stand right behind them with your hands under their elbows and count.'], spots: {}, gestures: [P.has('Wave') && 'wave', P.has('Point') && 'point'].filter(Boolean),
      actions: { spot_him: 'stand behind him and spot him while he presses the dumbbells overhead (he must have the dumbbells in his hands)', stand_back: 'step back to where you usually stand', stay: 'carry on as you are' } });
    if (tr.st === 'post') P.look = eye; caption(TR.name, '\u2026', 8);
    trM.think({ time: day ? day.time : '', you_are: tr.st === 'spot' ? 'standing right behind him, spotting him' : 'standing in the gym, keeping an eye on things', he_is: me && me.kind === 'lift' ? 'holding a pair of dumbbells in front of the mirror' : me && me.kind === 'mill' ? 'on a treadmill' : 'standing in the gym, his hands empty', happening: 'He says to you: "' + String(text).replace(/"/g, "'") + '"' }).then((d) => { if (!alive() || !tr || tr.P !== P) return; if (!d) { caption('', noAnswer(), brain.badKey ? 7 : 3); return; }
      if (d.action === 'spot_him' && me && me.kind === 'lift' && me.st === 'hold' && !me.spot) spotOn(); else if (d.action === 'stand_back' && me && me.spot) spotOff(true); if (d.say) return trSay(d.say); }).catch(() => {}).then(() => { trBusy = false; if (tr && tr.P === P && tr.st === 'post') P.look = null; }); } };
  /* what a trainer wears, painted over the street clothes this body came in: a blue track top where the jacket was, a plain pale
     tee where the striped shirt was, dark track trousers with a pale stripe down the side where the jeans were */
  /* a track suit on the same body: the whole outfit taken to one deep blue, its folds and seams kept (the lights and darks of the cloth), so he no longer stands in the gym in a jacket */
  function kit(d) { for (let i = 0; i < d.length; i += 4) { const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, k = 0.35 + l * 1.5; d[i] = Math.min(255, 30 * k); d[i + 1] = Math.min(255, 66 * k); d[i + 2] = Math.min(255, 112 * k); } }
  function trUpdate(up, g) { if (up && g && trOpen() && !tr) { const t0 = tr = { P: null, st: 'post' }; people.spawn({ model: TR.model, host: G, height: TR.height, dress: kit, dressMat: { roughness: 0.62 } }).then((P) => { if (!alive() || tr !== t0) { P.dispose(); return; } t0.P = P; P.place(POST[0], y0, POST[1], -PI / 2); }).catch(() => { if (tr === t0) tr = null; }); }
    else if (tr && (!up || !trOpen()) && !(me && me.spot)) { if (tr.P) tr.P.dispose(); tr = null; } }
  function trTick(dt) { const P = tr && tr.P; if (!P) return;
    if (tr.st === 'spot' && me && me.spot) { const c = me.c || 0; P.hand.R.rate = P.hand.L.rate = 14; if (player.rig) { for (const side of ['R', 'L']) { player.rig[side][1].getWorldPosition(_a); _a.y -= 0.05; G.worldToLocal(_a); P.reach(side, _a.x, _a.y, _a.z); } }   /* a hand cupped under each of his elbows, following them up and down */
      else { P.carry('R', 0.31 - 0.1 * c, 1.27 + 0.47 * c, 0.5); P.carry('L', -0.31 + 0.1 * c, 1.27 + 0.47 * c, 0.5); } }
    else if (tr.st === 'spot') spotOff(true);
    P.tick(dt); tags.body(TR.name, P, G, { role: 'Trainer', who: trHear, where: 'in the gym on the roof of the Residences' });
    if (brain.on && inGym()) { const d = Math.hypot(P.pos.x - pl.x, P.pos.z - pl.z); if (d < 3.4) { world(P.pos.x, y0, P.pos.z); bar.offer(trHear, d, _w.x, _w.z); } } }

  /* ---------------- the residents ---------------- */
  const who = {};   /* name -> { n, P, gen, busy, m } */
  const here = (name) => { const a = days.at(name); return a.s === 'out' && a.o && a.o[2] === 'gym'; };
  const say = async (r, text) => { r.P.loop = 'talk'; try { await aloud(r.f.name, text, !!r.f.woman); } finally { if (r.P) r.P.loop = 'idle'; } };
  const freeMill = (pref) => { const g = gym(); for (const i of pref) if (!g.mills[i].user) return g.mills[i]; return null; };
  /* on a belt: step on, the belt comes up to speed, he walks or jogs for a while, slows it, steps off */
  async function onMill(r, m, v, secs) { const P = r.P; m.user = r.f.name; try {
      await P.go([[m.x - 1.3, y0, m.z], [m.x - 0.05, m.y, m.z]], 0.8); await P.turn(PI / 2); P.reach('R', m.x + 0.82, m.y + 0.98, m.z - 0.1); await P.wait(0.9); P.drop('R'); m.want = v; r.mill = m;
      for (let w = 0; w < secs && r.stay(); w += 4) await P.wait(4); P.reach('R', m.x + 0.82, m.y + 0.98, m.z - 0.1); await P.wait(0.7); m.want = 0; P.drop('R'); await P.until(() => m.v < 0.25, 8); r.mill = null; P.belt = 0; await P.wait(0.8);
      P._keep = true; await P.go([[m.x - 1.3, y0, m.z]], 0.7, true); } finally { m.user = null; m.want = 0; r.mill = null; if (r.P) r.P.belt = 0; } }
  /* the dumbbells: to the rack, a pair in the hands, back a step to face the mirror, sets of curls with a rest between */
  async function lift(r, sets) { const P = r.P, g = gym(), pair = g.pairs[1], [x, z] = GYM.lift[1]; if (pair.busy) return; pair.busy = r.f.name; try {
      await P.go([[x, y0, z], [x, y0, GYM.rack.z + 0.72]]); await P.turn(PI); P.bend = 0.35; pair.forEach((d, i) => P.reach(i ? 'R' : 'L', d.rest.x, d.rest.y + 0.03, d.rest.z + 0.05)); await P.wait(0.9);
      r.dumb = { pair, t: 0, k: 0, on: false }; pair.forEach((d, i) => P.hold(i ? 'R' : 'L', d.m, HOLD())); P.bend = 0; r.dumbTick(0); await P.wait(0.5); await P.go([[x, y0, z]], 0.6, true); await P.turn(PI);
      for (let s = 0; s < sets && r.stay(); s++) { r.dumb.on = true; r.dumb.t = 0; await P.wait(3.3 * (5 + (s % 2)) - 0.4); r.dumb.on = false; await P.wait(5 + Math.random() * 4); }
      await P.go([[x, y0, GYM.rack.z + 0.72]], 0.7); await P.turn(PI); P.bend = 0.35; pair.forEach((d, i) => P.reach(i ? 'R' : 'L', d.rest.x, d.rest.y + 0.03, d.rest.z + 0.05)); await P.wait(0.9);
    } finally { r.dumb = null; if (r.P) { r.P.hold('R', null); r.P.hold('L', null); r.P.drop('R'); r.P.drop('L'); r.P.bend = 0; } pair.forEach((d) => d.home()); pair.busy = null; } await P.wait(0.5); await P.go([[x, y0, z]], 0.8, true); }
  /* on a mat: arms overhead, a lean to each side, a slow fold forward, and up again */
  async function stretch(r, i, rounds) { const P = r.P, [x, z] = GYM.mats[i]; try { await P.go([[x, y0, z - 1.3], [x, y0 + 0.02, z]]); await P.turn(0);
      for (let n = 0; n < rounds && r.stay(); n++) { P.hand.R.rate = P.hand.L.rate = 2.6;
        P.carry('R', 0.16, 2.02, 0.06); P.carry('L', -0.16, 2.02, 0.06); await P.wait(4.5);
        P.carry('R', -0.22, 1.98, 0.02); P.carry('L', -0.42, 0.95, 0.05); await P.wait(4); P.carry('L', 0.22, 1.98, 0.02); P.carry('R', 0.42, 0.95, 0.05); await P.wait(4);
        P.bend = 1.25; P.carry('R', 0.14, 0.5, 0.42); P.carry('L', -0.14, 0.5, 0.42); await P.wait(6); P.bend = 0; P.drop('R'); P.drop('L'); await P.wait(3 + Math.random() * 2); }
    } finally { if (r.P) { r.P.bend = 0; r.P.drop('R'); r.P.drop('L'); r.P.hand.R.rate = r.P.hand.L.rate = 0; } } }
  /* a cup of water at the cooler */
  async function drink(r) { const P = r.P, [x, z] = GYM.cooler; await P.go([[x + 0.1, y0, z + 1.4], [x, y0, z + 0.62]]); await P.turn(PI); P.reach('R', x + 0.045, y0 + 0.74, z + 0.2); await P.wait(2.2); P.hold('R', null, { grip: 'wrap', r: 0.03, curl: 0.8 });
    try { for (let n = 0; n < 2; n++) { P.mouth(_a); P.reach('R', _a.x + 0.05, _a.y - 0.03, _a.z + 0.02); await P.wait(1.6); P.carry('R', 0.2, 1.1, 0.25); await P.wait(1.8); } } finally { if (r.P) { r.P.hold('R', null); r.P.drop('R'); } } await P.wait(0.4); }
  const PLAN = { 'Mr Iyer': async (r) => { const m = freeMill([2, 1, 0]); if (m) await onMill(r, m, 1.05, 70 + Math.random() * 30); await drink(r); await stretch(r, 2, 1); },
    default: async (r, k) => { if (k % 3 === 0) await stretch(r, 0, 1); else if (k % 3 === 1) { await lift(r, 3); await drink(r); } else { const m = freeMill([0, 1, 2]); if (m) await onMill(r, m, 2.4, 60 + Math.random() * 30); } } };
  async function session(r) { const P = r.P; let k = r.n % 3;
    while (r.ok() && here(r.f.name)) { await (PLAN[r.f.name] || PLAN.default)(r, k++); await P.wait(1); }
    if (!r.ok()) return; P.look = null; await P.go([[3.5, y0, -0.5], [2.2, ROOF, -0.5], [-0.35, ROOF, -0.2], [-0.8, ROOF, -1.5]]); drop(r); }
  function drop(r) { r.gen++; if (r.P) { r.P.dispose(); r.P = null; } r.spawned = false; r.dumb = null; r.mill = null; }
  function make(n) { const f = FLATS[n], r = who[f.name] = { n: +n, f, P: null, gen: 0, spawned: false, busy: false, dumb: null, mill: null };
    r.ok = () => alive() && !!r.P; r.stay = () => r.ok() && here(f.name); const g0 = () => r.gen;
    r.dumbTick = (dt) => { const D = r.dumb, P = r.P; if (!D || !P) return; D.t += dt; D.k = clamp(D.k + (D.on ? dt : -dt) * 2, 0, 1);
      ['R', 'L'].forEach((side, i) => { const q = side === 'R' ? 1 : -1, c = curl(D.t + (i ? 1.65 : 0), 3.3) * D.k, a = -1.36 + c * 2.4, it = P.held[side]; P.hand[side].rate = 14;
        P.carry(side, q * (0.215 - 0.03 * c), 1.085 * P.height / 1.77 + Math.sin(a) * 0.3, -0.04 + Math.cos(a) * 0.3);
        if (it) { P.rig[side][1].getWorldPosition(_a); P.rig[side][2].getWorldPosition(_b); _b.sub(_a).normalize(); it.tilt = Math.asin(clamp(_b.y, -1, 1)); } }); };
    r.hear = { name: f.name, hear: (text) => { if (r.busy || !r.P) return; const c = cardOf(r.n); if (!c) return; r.busy = true; r.m = r.m || mind(Object.assign({}, c, { place: 'the gym on the roof of the Residences, where you live', nature: 'You are in the middle of your exercise, in a good mood, a little out of breath; glad of a word.' })); r.P.look = eye; caption(f.name, '\u2026', 8);
      r.m.think({ time: day ? day.time : '', you_are: days.now(f.name) + ' Just now you are exercising in the gym on the roof.', happening: 'Someone in the gym says to you: "' + String(text).replace(/"/g, "'") + '"' }).then((d) => { if (!alive() || !r.P) return; if (!d || !d.say) { caption('', noAnswer(), brain.badKey ? 7 : 3); return; } bar.line(f.name, d.say); return say(r, d.say); }).catch(() => {}).then(() => { r.busy = false; if (r.P) r.P.look = null; }); } };
    return r; }
  function update() { const up = player.on && pl.y > ROOF - 1.7, g = gym(); trUpdate(up, g);
    for (const n in FLATS) { const f = FLATS[n]; if (!f.out.some((o) => o[2] === 'gym')) continue; const r = who[f.name] || make(n), on = up && g && here(f.name);
      if (on && !r.spawned) { r.spawned = true; const gen = ++r.gen; people.spawn({ model: f.model, host: G, height: f.height }).then((P) => { if (!alive() || gen !== r.gen) { P.dispose(); return; } r.P = P; if (inGym()) { P.place(-0.8, ROOF, -1.5, 0); run(async () => { await P.go([[-0.35, ROOF, -0.2], [2.2, ROOF, -0.5], [3.5, y0, -0.5]], 1.0); await session(r); }); } else { P.place(3.6 + (r.n % 2) * 0.8, y0, -0.5 + (r.n % 3) * 0.7, PI / 2); run(() => session(r)); } }).catch(() => { r.spawned = false; }); }
      else if (r.P && !up) drop(r); } }

  let scan = 0;
  return {
    get busy() { return !!me; },
    tick(dt, p) { t += dt; pl.copy(p); eye.set(pl.x, pl.y + 1.55, pl.z); if (msg > 0) msg -= dt; scan -= dt; if (scan <= 0) { scan = 0.8; update(); }
      for (const name in who) { const r = who[name], P = r.P; if (!P) continue; P.belt = r.mill ? r.mill.v : 0; if (r.dumb) r.dumbTick(dt); P.tick(dt);
        if (brain.on && inGym() && !me) { const d = Math.hypot(P.pos.x - pl.x, P.pos.z - pl.z); if (d < 3.2) { world(P.pos.x, y0, P.pos.z); bar.offer(r.hear, d, _w.x, _w.z); } } }
      meTick(dt); trTick(dt); },
    hint() { if (me) return me.kind === 'mill' ? (me.off > 0 ? '' : 'Step off the treadmill') : me.st === 'hold' ? 'Put the dumbbells back' : ''; if (millNear()) return 'Step on the treadmill'; if (rackNear()) return 'Pick up the dumbbells'; return ''; },
    alts() { if (!me) return []; if (me.kind === 'mill') { if (me.off > 0) return []; const m = me.m, out = [{ key: 'Q', label: m.want > 0 ? 'Stop the treadmill' : 'Start the treadmill', run: () => { if (m.want > 0) m.want = 0; else { me.lvl = 0; m.want = SPEEDS[0][0]; } } }];
        if (m.want > 0) { const nx = (me.lvl + 1) % SPEEDS.length; out.push({ key: 'R', label: 'Speed: ' + SPEEDS[nx][1], run: () => { me.lvl = nx; m.want = SPEEDS[nx][0]; } }); } return out; }
      if (me.st === 'hold') { const o = [{ key: 'Q', label: me.lifting ? (me.press ? 'Stop pressing' : 'Stop lifting') : me.press ? 'Press overhead' : 'Lift', run: () => { me.lifting = !me.lifting; if (me.lifting) me.t = 0; } }];
        if (tr && tr.P && (tr.st === 'post' || me.spot)) o.push({ key: 'R', label: me.spot ? 'Tell ' + TR.name + ' that will do' : 'Ask ' + TR.name + ' to spot you', run: () => { if (me.spot) spotOff(); else spotOn(); } }); return o; } return []; },
    act() { if (me) { if (me.kind === 'mill') { if (me.off > 0) return true; stepOff(); return true; } if (me.st === 'hold') { spotOff(); me.lifting = false; me.st = 'put'; me.down = false; foot.pin = pinAt(GYM.lift[0][0], GYM.rack.z + 0.72, PI, y0, 0.7); } return true; }
      const m = millNear(); if (m) { stepOn(m); return true; } if (rackNear()) { take(); return true; } return false; },
    dbg: { who, get me() { return me; }, get tr() { return tr; } },
    dispose() { letGo(); if (tr) { if (tr.P) tr.P.dispose(); tr = null; } for (const name in who) drop(who[name]); }
  };
}
