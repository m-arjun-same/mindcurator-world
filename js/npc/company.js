/* Mind Curator World — company. Whoever has said yes to coming along with him (a manager, someone at a cafe table, someone
   in the street) leaves the place they belonged to and walks with him through the city: on his own footsteps, through
   doors, by the lifts, into his car beside him, to a seat when he sits. One person at a time: he talks with one person at
   a time, and a second invitation lets the first go back.
   The place they came from gives them up with take(o) and gets them back through o.onBack() when they have gone home:
   after he tells them they may go, or after a natural while (o.stay seconds).
   Their body stands in the world's own metres here, so the same mind and body (mindbody.js) that walks a manager round
   his building walks them anywhere.

   o = { id, name, woman, model, height, tint, card (who they are: name, age, job, place, nature, facts),
         at: { x, y, z, th } in the world, P?: a body already standing in the world (then host: its group),
         back?: () => { x, y, z } | null  where they go home to, onBack?(): they are home (or out of sight on the way),
         stay?: seconds before they say they must get back (none: they stay until told) } */
import * as THREE from 'three';
import { embody } from './mindbody.js';
import { lifts } from '../lift.js';
import { speak as aloud, bar } from './brain.js';
import { HOLD } from './acts.js';

const V = THREE.Vector3;

export function createCompany(env, ctx) {       /* ctx: { people, player, places, solids, foot, drive, day } */
  const G = new THREE.Group(); G.userData.ghost = true; env.scene.add(G);
  const { people, player, places, solids, drive, car } = ctx, pl = new V(), eye = new V(), _n = new V();
  /* the car, in its own metres: x to the driver's side, z ahead. The passenger's seat, the spot beside it with the door open, and the spot
     behind the door's swing where they wait for it */
  const local = (lx, lz) => { const f = drive.st.th; return { x: drive.st.x + Math.cos(f) * lx + Math.sin(f) * lz, z: drive.st.z - Math.sin(f) * lx + Math.cos(f) * lz }; };
  const SEATP = [-0.38, -0.15], BESIDE = [-1.42, -0.15], WAIT = [-1.5, -0.95], sm = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  const kerb = (x, z) => { const g = places.ground(x, z, 0.3); return g === g ? g : 0; };
  let C = null, going = [], busy = false, t = 0, pending = null;
  /* the driver's seat (the sitting pose has the hips half a metre behind where the body stands, so the body stands that far ahead of the
     seat), the spot beside it with the door open, where they wait for the door, and the rim of the wheel for the two hands */
  const SEATD = [0.38, -0.15], BESIDED = [1.42, -0.15], WAITD = [1.5, -0.95], SITF = 0.5, SINK = 0.05;
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
  const stopFor = (name) => { const n = norm(name).replace(/^the/, '').replace(/(building|office|place)$/, ''); if (!n) return -1; let k = drive.stops.findIndex((b) => norm(b.id) === n || norm(b.name) === n); if (k < 0) k = drive.stops.findIndex((b) => n.indexOf(norm(b.name)) >= 0 || norm(b.name).indexOf(n) >= 0); return k; };
  const placeNames = () => drive.stops.map((b) => b.name).join(', ');

  /* ---- at the wheel: he has asked to be driven somewhere. They walk to the driver's door, get in and wait for him to take the other seat;
     then down the street in the left lane, round the island and out along the street of the place, to its bay. The same car, the same
     road and kerbs as when he drives: what they give it is a steer, a throttle and a brake. ---- */
  function chauffeur(c, where) {
    const k = stopFor(where), { P, E } = c;
    if (k < 0) { E.cannot('you know of no place called "' + where + '". The places with a parking bay are: ' + placeNames() + '.'); return; }
    if (c.drv && (c.car === 'wheel' || c.car === 'dto' || c.car === 'din')) { c.drv.k = k; c.drv.name = drive.stops[k].name; c.drv.hold = false; c.drv.done = false; c.drv.go = false; return; }
    if (!ctx.foot.active && !ctx.foot.pass) { E.cannot('he is in the driver\'s seat himself. He would have to get out and take the other seat before you can drive.'); return; }
    if (c.car) { E.cannot('you are in the middle of getting in or out of the car.'); return; }
    if (c.job) { E.cannot('you are still on an errand for him (' + c.job.say + ').'); return; }
    if (Math.hypot(P.pos.x - drive.st.x, P.pos.z - drive.st.z) > 220) { E.cannot('his car is too far from here to walk to.'); return; }
    const begin = () => { if (C !== c || c.car) return; unserve(c); E.stop(); drive.park(true); ctx.foot.chauf = true; c.drv = { k, name: drive.stops[k].name, hold: false, done: false, go: false, aim: 0 }; c.car = 'dto'; c.ct = 0;
      const w = local(WAITD[0], WAITD[1]), y = kerb(w.x, w.z), way = Math.hypot(w.x - P.pos.x, w.z - P.pos.z) < 2.5 ? null : E.find(P.pos.x, P.pos.y, P.pos.z, w.x, y, w.z, 16000);
      P.look = null; const bl = P.blocked; P.blocked = null; const then = () => { P.blocked = bl; if (C === c && c.car === 'dto') { c.car = 'din'; c.ct = 0; } }; c.far = !way && Math.hypot(w.x - P.pos.x, w.z - P.pos.z) >= 2.5; P.go(way || [[w.x, y, w.z]], 1.9).then(then, then); };
    if (P.seated) E.stand().then(begin); else begin();
  }
  /* what their hands and feet do with the car, each frame: follow the line laid on the road */
  function steerCar(c, dt) {
    const d = c.drv, st = drive.st, a = drive.auto, b = drive.stops[d.k], L = drive.line; a.steer = 0; a.gas = 0; a.brake = 0;
    const left = Math.hypot(b.x - st.x, b.z - st.z);
    if (d.hold) { if (Math.abs(st.v) > 0.15) a.brake = st.v > 0 ? 1 : 0, a.gas = st.v < 0 ? 0.5 : 0; else { drive.auto = null; drive.park(true); if (!d.told) { d.told = true; c.E.tell('You have stopped the car where he asked, ' + Math.round(left) + ' m short of ' + d.name + '.'); } } return; }
    if (!L || L.length < 2) return;
    /* the point on the line a few car lengths ahead (further at speed) */
    const i0 = Math.round(drive.prog * (L.length - 1)), look = 5.5 + Math.abs(st.v) * 0.7; let i = i0, acc = 0; while (i < L.length - 1 && acc < look) { acc += Math.hypot(L[i + 1].x - L[i].x, L[i + 1].z - L[i].z); i++; }
    const q = L[i], err = Math.atan2(Math.sin(Math.atan2(q.x - st.x, q.z - st.z) - st.th), Math.cos(Math.atan2(q.x - st.x, q.z - st.z) - st.th));
    /* how sharply the line turns ahead: slow for it */
    let j = i, acc2 = 0; while (j < L.length - 1 && acc2 < 14) { acc2 += Math.hypot(L[j + 1].x - L[j].x, L[j + 1].z - L[j].z); j++; }
    const h1 = Math.atan2(L[Math.min(i0 + 1, L.length - 1)].x - L[i0].x, L[Math.min(i0 + 1, L.length - 1)].z - L[i0].z), h2 = Math.atan2(L[j].x - L[Math.max(j - 1, 0)].x, L[j].z - L[Math.max(j - 1, 0)].z), bend = Math.abs(Math.atan2(Math.sin(h2 - h1), Math.cos(h2 - h1)));
    const lim = 0.56 / (1 + Math.abs(st.v) * 0.085);
    if (Math.abs(err) > 1.75 && left > 9 || d.back > 0) { /* the way is behind: back round, the wheel hard over the other way, then forward again */
      d.back = d.back > 0 ? d.back - dt : 2.2; if (Math.abs(err) < 0.9) d.back = 0;
      a.steer = -Math.sign(err || 1); if (st.v > 0.3) a.brake = 1; else a.brake = 0.75; if (st.v < -2.6) a.brake = 0; return; }
    let want = Math.min(9.5, 3.2 + 6.3 * Math.max(0, 1 - bend / 0.9) * Math.max(0, 1 - Math.abs(err) / 0.7));
    /* the bay: off the throttle and onto the brake so as to stop in it */
    const togo = left; if (togo < 34) want = Math.min(want, Math.max(0.9, Math.sqrt(2 * 1.6 * Math.max(0, togo - 1.2))));
    a.steer = Math.max(-1, Math.min(1, err / lim * 1.15));
    if (st.v < want - 0.3) a.gas = Math.min(1, (want - st.v) * 0.5 + 0.15); else if (st.v > want + 0.5) a.brake = Math.min(1, (st.v - want) * 0.35);
    d.t = (d.t || 0) + dt; if (st.v < 0.25 && d.t > 4) { d.stuck = (d.stuck || 0) + dt; } else d.stuck = 0;
    if (togo < 2.4 || (drive.prog > 0.985 && togo < 6)) { a.gas = 0; a.brake = 1; if (Math.abs(st.v) < 0.2) { drive.auto = null; drive.park(true); d.done = true; d.go = false; c.E.tell('You have driven him to ' + d.name + ' and stopped the car at its parking bay.'); } }
    else if (d.stuck > 9) { d.stuck = 0; d.hold = true; d.told = true; c.E.cannot('the car is stuck against something and will not go on; you have stopped ' + Math.round(left) + ' m short of ' + d.name + '.'); }
  }

  const seats = () => { const out = []; /* indoors with him, a seat indoors; out on a terrace with him, one out there: never the nearest chair through a pane of glass */
    const inn = !!ctx.foot.inside; for (const p of places.list) if (p.want) for (const s of (inn ? p.seats : p.seatsOut)) out.push(s); return out; };
  /* a seat taken is no longer one he can sit on, and is given back when they get up (if the room it stood in is still there) */
  const seatUse = (s, on) => {
    if (on) { for (const p of places.list) for (const k of ['seats', 'seatsOut']) if (p[k].indexOf(s) >= 0) { p[k] = p[k].filter((x) => x !== s); s._of = [p, k, p.it]; return; } return; }
    const of = s._of; if (!of) return; s._of = null; const [p, k, it] = of; if ((k === 'seatsOut' || p.it === it) && p[k].indexOf(s) < 0) p[k].push(s); };
  const seen = (P) => { if (!P.root.visible) return false; P.rig.B.Head.getWorldPosition(_n); if (_n.distanceTo(env.camera.position) > 45) return false; _n.project(env.camera); return _n.z > -1 && _n.z < 1 && Math.abs(_n.x) < 1.1 && Math.abs(_n.y) < 1.2; };

  /* ---- an errand: he has asked for a coffee (a burger, a pizza). They go to where it is to be had, make or order it, carry it back to
     wherever he is by then and give it to him. Each step is the body's; what is said about it is the mind's, which is told how it went. ---- */
  /* someone who left their post only for this errand goes back to it once it is done */
  function backToPost(c) { if (c.loan !== 'fetch') return; c.loan = null; setTimeout(() => { if (C === c && !c.job && !c.drv) api.release('I will get back to my post now, sir.'); }, 7000); }
  async function errand(c, what) {
    const { P, E, host } = c, kind = /burger/i.test(what || '') ? 'burger' : /pizza/i.test(what || '') ? 'pizza' : /coffee|espresso|drink/i.test(what || 'coffee') ? 'coffee' : null;
    if (c.job) return; if (!kind) { E.cannot('you do not know of anywhere to get "' + what + '"; what can be had is coffee, burger or pizza.'); return; }
    const sc = ctx.scene && ctx.scene(), src = sc && sc.errand ? sc.errand(kind) : null;
    if (!src) return farErrand(c, kind);
    if (ctx.carry && ctx.carry()) { E.cannot('he already has something in his hand.'); return; }
    const job = c.job = { kind, say: 'fetching him a ' + kind + ' from ' + src.where }, on = () => C === c && c.job === job && !src.gone(), inH = (v) => host.worldToLocal(_n.copy(v)), near = () => Math.hypot(P.pos.x - inH(pl).x, P.pos.z - _n.z) < 1.75 && Math.abs(P.pos.y - _n.y) < 0.9;
    const fail = (why) => { if (c.job === job) c.job = null; if (C === c) E.cannot(why); };
    try {
      if (P.seated) await E.stand();
      let r = await E.to(src.at, { name: src.where, exact: true }); if (!on()) return; if (r !== 'ok') return fail(r === 'cancel' ? 'you broke off the errand.' : r);
      { const f = inH(src.face); await P.turn([f.x, f.z]); }
      for (let n = 0; src.busy() && n < 40 && on(); n++) await P.wait(1);
      if (!on()) return; if (!src.start()) return fail(src.where + ' is taken up with something else just now.');
      if (src.asks) { bar.line(c.o.name, src.asks); aloud(c.o.name, src.asks, !!c.o.woman); }
      if (src.self) { const f = inH(src.face); P.reach('R', f.x + (P.pos.x - f.x) * 0.35, P.pos.y + 1.0, f.z + (P.pos.z - f.z) * 0.35); await P.wait(1.4); P.drop('R'); }
      await P.until(() => !on() || !!src.ready(), 90); if (!on()) return;
      const it = src.ready(); if (!it) return fail('the ' + kind + ' never came.');
      { it.obj.getWorldPosition(_n); const q = host.worldToLocal(_n); await P.turn([q.x, q.z]); P.reach('R', q.x, q.y + 0.04, q.z); await P.until(() => P.hand.R.near, 1.5); await P.wait(0.2); }
      const got = src.take(); if (!got) return fail('someone else took the ' + kind + ' first.');
      P.hold('R', it.obj, it.spec); P.carry('R', 0.2, 1.02, 0.3); job.have = got; job.say = 'carrying his ' + kind + ' to him'; await P.wait(0.7);
      /* back to him, wherever he has got to */
      for (let n = 0; n < 40 && on() && !near(); n++) { r = await E.to(pl, { name: 'him', faceHim: true }); if (r !== 'ok' && on() && !near()) await P.until(() => !on() || near(), r === 'cancel' ? 20 : 3); }
      if (!on()) return; if (!near()) return fail('you could not get back to him with the ' + kind + '.');
      { const q = inH(pl); await P.turn([q.x, q.z]); const d = Math.hypot(q.x - P.pos.x, q.z - P.pos.z) || 1; P.reach('R', P.pos.x + (q.x - P.pos.x) / d * Math.min(0.55, d - 0.3), P.pos.y + (player.seated ? 0.85 : 1.1), P.pos.z + (q.z - P.pos.z) / d * Math.min(0.55, d - 0.3)); await P.wait(0.8); }
      if (ctx.carry && ctx.carry()) { /* his hands are full: it is held for him */ return fail('he has something in his hand already, so you are still holding his ' + kind + '.'); }
      P.hold('R', null); P.drop('R'); job.have = null; src.hand(got); c.job = null;
      E.tell('You have just brought him the ' + kind + ' he asked for, from ' + src.where + ', and given it to him.'); backToPost(c);
    } catch (e) { if (c.job === job) c.job = null; }
  }
  /* ---- the same errand when what he wants is not to be had where he is: they go to the nearest place that has it (the cafe at Build, his
     own kitchen), on foot, and come back with it to wherever he is by then. The way there and the making are out of his sight, so they are
     not played: the person walks off, is really gone for as long as the walk and the making take, and walks back in with it in hand. What
     they carry belongs to no room, so it outlasts the room he was in when he asked. ---- */
  const FAR = [{ id: 'build', where: 'the cafe at Build', has: ['coffee', 'burger', 'pizza'] }, { id: 'home', where: 'the kitchen of his home', has: ['coffee', 'burger'] }];
  const _f = new THREE.Vector3();
  async function farErrand(c, kind) {
    const { P, E, host } = c; let best = null;
    for (const f of FAR) { if (f.has.indexOf(kind) < 0) continue; const p = places.list.find((q) => q.id === f.id); if (!p || !p.box) continue; const x = (p.box.x0 + p.box.x1) / 2, z = (p.box.z0 + p.box.z1) / 2, d = Math.hypot(x - pl.x, z - pl.z); if (!best || d < best.d) best = { f, x, z, d }; }
    if (!best || !ctx.food || !ctx.give) { E.cannot('you know of nowhere to get a ' + kind + '.'); return; }
    if (ctx.carry && ctx.carry()) { E.cannot('he already has something in his hand.'); return; }
    const BRISK = 2.2, there = Math.max(25, best.d) / BRISK, mins = Math.max(1, Math.round((2 * there + 35) / 60));
    const job = c.job = { kind, far: true, say: 'gone on foot to ' + best.f.where + ' (' + Math.round(best.d) + ' m off) to get him a ' + kind + ': about ' + mins + ' minute' + (mins > 1 ? 's' : '') + ' there and back' }, on = () => C === c && c.job === job;
    const inH = (v) => host.worldToLocal(_n.copy(v)), near = () => Math.hypot(P.pos.x - inH(pl).x, P.pos.z - _n.z) < 1.75 && Math.abs(P.pos.y - _n.y) < 0.9;
    const fail = (why) => { if (c.job === job) c.job = null; c.away = false; P.show(true); c.ring.off = false; if (C === c) { E.cannot(why); E.follow(); } };
    E.tell('You are setting off on foot to ' + best.f.where + ', ' + Math.round(best.d) + ' m away, for his ' + kind + '. It will take you about ' + mins + ' minute' + (mins > 1 ? 's' : '') + ' there and back.');
    try {
      if (P.seated) await E.stand(); if (!on()) return;
      /* off towards it: out by the door if a way is found, and on until he can no longer see them */
      { let far = 0; for (let leg = 0; leg < 5 && on(); leg++) { const dx = best.x - P.pos.x, dz = best.z - P.pos.z, l = Math.hypot(dx, dz) || 1; if (l < 12) break; let r = 'no';
          for (const step of [16, 9]) { const k = Math.min(step, l) / l, x = P.pos.x + dx * k, z = P.pos.z + dz * k; r = await E.to({ x, y: kerb(x, z), z }, { name: best.f.where, max: 9000 }); if (r === 'ok' || r === 'cancel' || !on()) break; }
          if (!on()) return; far = Math.hypot(P.pos.x - inH(pl).x, P.pos.z - _n.z); if (r !== 'ok' || (leg >= 1 && !seen(P)) || far > 55) break; }
        if (!on()) return; const t0 = t; await P.until(() => !on() || !seen(P) || t - t0 > (far > 30 ? 1 : 6), 8); if (!on()) return; }
      c.gone = { x: P.pos.x, y: P.pos.y, z: P.pos.z }; c.away = true; P.show(false); c.ring.off = true; job.t0 = t; job.T = 2 * there + 35;
      const fd = await ctx.food(); await P.until(() => !on() || t - job.t0 > job.T, job.T + 30); if (!on()) return;
      /* back: at the spot they went out of sight at if he is still about there, otherwise at a clear spot some steps from where he is now */
      let main, food = null;
      if (kind === 'coffee') { main = fd.cup('coffee'); main.setLevel(1); } else { main = fd.plate(0.22); food = kind === 'burger' ? fd.burger() : fd.pizzaSlice(); main.group.add(food.group); food.group.position.set(0, main.top, 0); if (kind === 'pizza') food.group.rotation.y = Math.PI / 2; }
      G.add(main.group); job.obj = main.group;
      { const g0 = c.gone, q = inH(pl).clone(); let at = Math.hypot(g0.x - q.x, g0.z - q.z) < 60 && Math.abs(g0.y - q.y) < 0.9 ? [g0.x, g0.y, g0.z] : null;
        if (!at) for (const r of [9, 7, 5, 3.5, 2.2]) { for (let i = 0; i < 12 && !at; i++) { const a = player.th + Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.5, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r; if (E.clear(x, z, q.y) && E.find(x, q.y, z, q.x, q.y, q.z, 3000)) at = [x, q.y, z]; } if (at) break; }
        if (!at) at = [q.x + 1.2, q.y, q.z]; P.place(at[0], at[1], at[2], Math.atan2(q.x - at[0], q.z - at[2])); }
      c.away = false; P.show(true); c.ring.off = false; P.hold('R', main.group, kind === 'coffee' ? HOLD.cup : HOLD.plate); P.carry('R', 0.2, 1.02, 0.3); job.have = true; job.say = 'back from ' + best.f.where + ', carrying his ' + kind + ' to him';
      /* up to him from the front, where he can see what is brought, if there is room there */
      for (let n = 0; n < 40 && on(); n++) { const fx = pl.x + Math.sin(player.th) * 1.15, fz = pl.z + Math.cos(player.th) * 1.15, front = E.clear(fx, fz, pl.y) && !solids.blocked(fx, fz, 0.3), tg = front ? _f.set(fx, pl.y, fz) : pl; if (near() && (!front || Math.hypot(P.pos.x - inH(tg).x, P.pos.z - _n.z) < 0.5)) break; const r = await E.to(tg, { name: 'him', faceHim: true }); if (r === 'ok' && near()) break; if (r !== 'ok' && on()) { if (near()) break; await P.until(() => !on() || near(), r === 'cancel' ? 20 : 3); } }
      if (!on()) return; if (!near()) return fail('you are back with the ' + kind + ' but could not get to where he is.');
      { const q = inH(pl); await P.turn([q.x, q.z]); const d = Math.hypot(q.x - P.pos.x, q.z - P.pos.z) || 1; P.reach('R', P.pos.x + (q.x - P.pos.x) / d * Math.min(0.55, d - 0.3), P.pos.y + (player.seated ? 0.85 : 1.1), P.pos.z + (q.z - P.pos.z) / d * Math.min(0.55, d - 0.3)); await P.wait(0.8); }
      for (let n = 0; n < 60 && on() && ctx.carry && ctx.carry(); n++) { if (n === 0) E.tell('You are back with his ' + kind + ', but he has something in his hand already: you are holding it for him until his hand is free.'); await P.wait(1); }
      if (!on()) return;
      P.hold('R', null); P.drop('R'); job.have = false; job.obj = null; c.job = null; const N = 5;
      if (food) { main.group.remove(food.group); G.add(food.group); }   /* in his hands the food is its own thing on the plate, not part of it */
      ctx.give({ free: true, kind, main: main.group, food: food ? food.group : null, plateTop: food ? main.top : 0, n: N, bite: (left) => { if (kind === 'coffee') main.setLevel(left / N); else { food.setEaten(1 - left / N); if (left <= 0) food.group.visible = false; } } });
      E.tell('You have just brought him the ' + kind + ' he asked for, all the way from ' + best.f.where + ', and given it to him.'); E.follow(); backToPost(c);
    } catch (e) { if (c.job === job) { c.job = null; c.away = false; } }
  }
  function make(o, P, host) {
    const ring = solids.circle(P.pos.x, P.pos.z, 0.28);
    const card = Object.assign({}, o.card, { rule: 'You have said yes to him and are out with him as his company, and you are enjoying it. You go back to where you were when he says you may go, or says goodbye.' });
    const c = { o, P, host, ring, E: null, t: 0, satT: 0, upT: 0, warned: false, car: null, ct: 0, lastLift: null };
    P.blocked = (x, z) => player.on && Math.hypot(x - pl.x, z - pl.z) < 0.55;
    c.E = embody({ id: o.id, show: o.name, woman: !!o.woman, card, P, host, pl, eye, player, ring, lift: () => lifts.riding || c.lastLift, seats, seatUse, here: () => true, time: () => (ctx.day ? ctx.day.time : ''),
      where: () => 'out in the city with the visitor', doing: () => (c.away ? 'away from him, ' + (c.job ? c.job.say : 'on an errand') : c.drv && c.car ? (c.car === 'wheel' ? (c.drv.done ? 'at the wheel of his car, parked at ' + c.drv.name + ', where you have just driven him' : c.drv.hold ? 'at the wheel of his car, stopped at the roadside on the way to ' + c.drv.name : ctx.foot.pass ? 'at the wheel of his car, driving him to ' + c.drv.name : 'at the wheel of his car, waiting for him to get into the seat beside you, to drive him to ' + c.drv.name) : c.car === 'dout' ? 'getting out of his car' : 'on your way to the driver\'s seat of his car, to drive him to ' + c.drv.name) : c.car ? 'riding beside the visitor in their car' : c.watching ? 'sitting with the visitor, watching the television with them' : c.eat ? 'sitting with the visitor, having ' + (c.eat.what || 'a coffee') + ' with them' : P.seated ? 'sitting with the visitor' : 'standing with the visitor'),
      errand: () => (c.job ? c.job.say : ''),
      see: () => ({ you_are_out_with_this_person: 'as their company, by your own choice', his_car: Math.round(Math.hypot(P.pos.x - drive.st.x, P.pos.z - drive.st.z)) + ' m from you; you can drive it', places_to_drive_to: placeNames() }),
      extra: { drive_to: { say: 'drive him in his car to the place named in target (one of places_to_drive_to): you take the wheel, he sits beside you', run: (where) => { chauffeur(c, where); } },
        stop_car: { say: 'at the wheel: pull up and stop the car where it is', run: () => { if (c.drv && c.car === 'wheel') { c.drv.hold = true; c.drv.told = false; if (!drive.auto) { drive.auto = { steer: 0, gas: 0, brake: 0 }; drive.park(false); } } else c.E.cannot('you are not driving.'); } },
        give_wheel: { say: 'at the wheel: stop, and get out of the driver\'s seat (he wants to drive himself, or not to go after all)', run: () => { if (c.drv && (c.car === 'wheel' || c.car === 'dto' || c.car === 'din')) c.drv.quit = true; else c.E.cannot('you are not at the wheel.'); } },
        fetch: { say: 'go and get him something to eat or drink and bring it to him, wherever he is by then: target is coffee, burger or pizza', run: (what) => { errand(c, what); } },
        drop_errand: { say: 'give up the errand you are on and come back to him (only when he tells you to forget it)', run: () => { const j = c.job; if (!j) { c.E.cannot('you are not on an errand.'); return; } c.job = null; if (c.away) { c.away = false; c.P.show(true); c.ring.off = false; } if (j.obj) { c.P.hold('R', null); c.P.drop('R'); if (j.obj.parent) j.obj.parent.remove(j.obj); } c.E.follow(); } },
        go_home: { say: 'say goodbye and go back to where you were (only when they have told you that you may go, or have said goodbye)', run: () => { setTimeout(() => api.release(), 2500); } } } });
    c.E.begin(); c.E.follow();
    return c;
  }

  function unserve(c) { const e = c.eat; if (!e) return; c.eat = null; e.pin(0, 0); e.tick(0.016); c.P.drop('R'); c.P.drop('L'); if (c.onUp) c.onUp(); c.onUp = null; }
  /* they go home: by a way found over the ground if there is one near, otherwise a few steps off; gone once out of sight, or there */
  function leave(c, say) {
    const { P, E, o } = c; unserve(c); if (c.away) { c.away = false; P.show(true); c.ring.off = false; } const held = c.job && c.job.obj ? c.job.obj : (P.held.R && P.held.R.obj) || null; c.job = null;
    if (c.drv) { drive.auto = null; ctx.foot.chauf = false; car.see(false, 'npc'); car.door(0); if (c.car === 'wheel' || c.car === 'din' || c.car === 'dout') { drive.park(true); const q = local(BESIDED[0] + 0.2, BESIDED[1] - 0.6); P.seated = false; P.drop('L'); P.drop('R'); P.place(q.x, kerb(q.x, q.z), q.z, drive.st.th + Math.PI); } c.drv = null; c.car = null; P.show(true); }
    if (c.car) { if (c.car !== 'ride' && !ctx.foot.active) drive.park(false); car.door2(0); if (c.car === 'ride') { const q = local(-1.6, -1.2); P.seated = false; P.place(q.x, kerb(q.x, q.z), q.z, drive.st.th + Math.PI); } c.car = null; P.show(true); }
    const to = o.back ? o.back() : null; let way = null;
    if (say) { bar.line(o.name, say); aloud(o.name, say, !!o.woman); }
    const start = () => {
      if (to && Math.hypot(to.x - P.pos.x, to.z - P.pos.z) < 45) way = E.find(P.pos.x, P.pos.y, P.pos.z, to.x, to.y, to.z, 16000);
      if (!way) { /* away from him, as far as the ground is clear */ const a = Math.atan2(P.pos.x - pl.x, P.pos.z - pl.z); way = []; for (let k = 1; k <= 30; k++) { const x = P.pos.x + Math.sin(a) * k * 0.5, z = P.pos.z + Math.cos(a) * k * 0.5; if (!E.clear(x, z, P.pos.y) || solids.blocked(x, z, 0.3)) break; way.push([x, P.pos.y, z]); } }
      E.dispose(); solids.remove([c.ring]); P.look = null; P.loop = 'idle';
      const g = { P, o, t: 0, there: false, held }; going.push(g); if (way.length) P.go(way, P.pace).then(() => { g.there = true; }, () => { g.there = true; }); else g.there = true; };
    if (P.seated) { P.seated = false; P.once('Stand up').then(start, start); } else { E.stop(); start(); }
  }
  function done(g) { going.splice(going.indexOf(g), 1); if (g.held && g.held.parent) g.held.parent.remove(g.held);   /* what they were carrying went with them */ g.P.dispose(); if (g.o.onBack) g.o.onBack(); }

  const api = {
    get away() { return !!(C && C.away); }, get job() { return C && C.job ? C.job.say || C.job.kind : null; }, get who() { return C ? C.o : null; }, get body() { return C ? C.P : null; }, get mind() { return C ? C.E : null; }, get busy() { return busy; },
    /* is this one out with him (or still on the way home)? the place they belong to keeps their post empty meanwhile */
    has(id) { return !!(C && C.o.id === id) || going.some((g) => g.o.id === id) || busy === id; },
    /* the one beside him in the car just now */
    get riding() { return C && C.car && !C.drv ? C : null; },
    /* at the wheel for him: { car: where they are with it, name: the place, done, hold } */
    get driving() { return C && C.drv ? { car: C.car, name: C.drv.name, done: C.drv.done, hold: C.drv.hold, go: C.drv.go } : null; },
    get eating() { return C && C.eat ? C.eat : null; },
    /* seated at a table with nothing in front of them: { P, x, y, z, tab } in the world, for whoever serves there; null otherwise */
    get guest() { const c = C; if (!c || !c.P.seated || c.eat || c.car || c.noServe || c.sat0 == null || t - c.sat0 < 3) return null; const P = c.P, x = P.pos.x, z = P.pos.z, g = P.pos.y;
      let named = null; for (const p of places.list) if (p.tops) for (const tp of p.tops) if (Math.hypot(x - tp.x, z - tp.z) < tp.r + 0.25) named = tp;
      const fx = Math.sin(P.th), fz = Math.cos(P.th), at = (d) => places.solid(x + fx * d, g + 0.7, z + fz * d); if (!named && !(at(0.1) && at(0.25))) return null;
      /* (they stand for the walker at the spot in front of their seat, half a metre ahead of where they sit: what is theirs is set down a forearm from their chest, on their side of the table) */
      return { P, name: c.o.name, x: x - fx * 0.1, y: named ? g + named.h : g + 0.742, z: z - fz * 0.1 }; },
    /* nobody can get to them where they sit: they are not asked again at this seat */
    skip() { if (C) C.noServe = true; },
    /* something has been set down for them: eat is theirs to take as they like (acts.js); onUp() when they leave it */
    unserve() { if (C) { C.onUp = null; unserve(C); } },
    serve(eat, onUp) { if (!C) return false; C.eat = eat; C.onUp = onUp; return true; },
    async take(o) {
      if (busy || api.has(o.id)) return false; busy = o.id;
      try {
        if (C) { const c = C; C = null; leave(c, 'I will leave you to it then, sir.'); }
        let P = o.P, host = o.host || G;
        if (!P) { P = await people.spawn({ model: o.model, host: G, height: o.height, tint: o.tint || null }); P.place(o.at.x, o.at.y, o.at.z, o.at.th); P.tick(0.001); }
        pl.copy(player.w); eye.set(pl.x, pl.y + 1.55, pl.z);
        C = make(o, P, host);
        /* they were asked for something that takes them off their post (a drive, an errand): that is what they now do, and when it is done the post has them back */
        if (pending) { const p = pending, c = C; pending = null; c.loan = p.action; if (p.action === 'drive_to') chauffeur(c, p.target); else if (p.action === 'fetch') errand(c, p.target); }
        return true;
      } catch (e) { console.error(e); return false; } finally { busy = false; }
    },
    /* he lets them go (or they have stayed their while) */
    /* someone at a post is asked for a drive or an errand: said before they are handed over (take), carried out once they are his company */
    pend(action, target) { pending = { action, target }; },
    get placesText() { return placeNames(); },
    release(say) { if (!C) return false; const c = C; C = null; leave(c, say); return true; },
    update(dt) {
      t += dt; pl.copy(player.w); eye.set(pl.x, pl.y + (player.seated ? 1.2 : 1.55), pl.z);
      for (const g of going.slice()) { g.t += dt; g.P.tick(dt); if ((g.there && (!seen(g.P) || g.t > 40)) || (g.t > 6 && !seen(g.P)) || g.t > 120) done(g); }
      const c = C; if (!c) return; const { P, E, o } = c; c.t += dt; if (lifts.riding) c.lastLift = lifts.riding;
      /* away on an errand in another building: out of sight; only the clock runs */
      if (c.away) { P.tick(dt); return; }
      /* ---- the car: he gets in, so do they, by the other door; he gets out, so do they ---- */
      P.legs = c.car === 'wheel' || c.car === 'ride' ? 1.2 : 0;
      const inCar = !ctx.foot.active && !ctx.foot.pass;
      /* ---- at the wheel ---- */
      if (c.drv && c.car) { const d = c.drv, th = drive.st.th; E.muse(dt); c.ring.x = P.pos.x; c.ring.z = P.pos.z;
        if (c.car === 'dto') { c.ct += dt; P.tick(dt); if (d.quit) { P.halt(); c.car = null; c.drv = null; ctx.foot.chauf = false; E.follow(); return; }
          if (c.ct > (c.far ? 4 : 40)) { /* no way found on foot, or too long about it: he is not kept waiting */ P.halt(); const q = local(WAITD[0], WAITD[1]); P.place(q.x, kerb(q.x, q.z), q.z, th); c.car = 'din'; c.ct = 0; } return; }
        if (c.car === 'din') { const t0 = c.ct; c.ct += dt; const k = c.ct;
          if (t0 === 0) { c.ring.off = true; c.from = [P.pos.x, P.pos.z, P.th]; c.y0 = P.pos.y; }
          if (k < 0.7) { const b = local(BESIDED[0] + 0.05, BESIDED[1] - 0.55), e = sm(k / 0.5); P.place(c.from[0] + (b.x - c.from[0]) * e, c.y0, c.from[1] + (b.z - c.from[1]) * e, th - 0.35); car.door(sm((k - 0.25) / 0.45)); }
          else if (k < 1.2) { const a = local(BESIDED[0] + 0.05, BESIDED[1] - 0.55), b = local(BESIDED[0], BESIDED[1]), e = sm((k - 0.7) / 0.5); car.door(1); P.place(a.x + (b.x - a.x) * e, c.y0, a.z + (b.z - a.z) * e, th - 0.35 - (Math.PI / 2 - 0.35) * e); }
          else if (k < 2.6) { if (!c.sat) { c.sat = true; P.seated = true; P.once('Sit down').catch(() => {}); } const a = local(BESIDED[0], BESIDED[1]), b = local(SEATD[0], SEATD[1] + SITF), e = sm((k - 1.2) / 1.1), tu = sm((k - 1.5) / 0.9); P.place(a.x + (b.x - a.x) * e, c.y0 + (-SINK - c.y0) * e, a.z + (b.z - a.z) * e, th - Math.PI / 2 * (1 - tu)); }
          else if (k < 3.1) car.door(1 - sm((k - 2.6) / 0.45));
          else { car.door(0); c.sat = false; c.car = 'wheel'; car.see(true, 'npc'); }
          P.tick(dt); return; }
        if (c.car === 'wheel') { const s = local(SEATD[0], SEATD[1] + SITF); P.seated = true; P.loop = 'sit'; P.place(s.x, -SINK, s.z, th); P.look = null;
          /* both hands on the rim; they turn with the wheel */
          { const tw = drive.st.steer * 2.2; for (const [sd, sg] of [['L', 1], ['R', -1]]) { const an = sg * 1.05 + tw, lx = SEATD[0] + Math.sin(an) * 0.17, ly = 0.9 + Math.cos(an) * 0.155, lz = 0.5 - Math.cos(an) * 0.07, w = local(lx, lz); _n.set(w.x, ly, w.z); c.host.worldToLocal(_n); P.reach(sd, _n.x, _n.y, _n.z); } }
          P.tick(dt);
          const out = ctx.foot.active && !ctx.foot.chauf ? true : false;
          if (d.quit || (ctx.foot.active && (d.done || d.wasIn))) { if (Math.abs(drive.st.v) > 0.2) { if (!drive.auto) { drive.auto = { steer: 0, gas: 0, brake: 1 }; drive.park(false); } drive.auto.gas = 0; drive.auto.steer = 0; drive.auto.brake = 1; return; } drive.auto = null; drive.park(true); P.drop('L'); P.drop('R'); c.car = 'dout'; c.ct = 0; return; }
          if (ctx.foot.pass) { d.wasIn = true; if (!d.done && !d.hold && !d.go) { d.go = true; d.t = 0; d.stuck = 0; d.told = false; drive.setTarget(d.k); drive.park(false); drive.auto = { steer: 0, gas: 0, brake: 0 }; }
            if (drive.auto) steerCar(c, dt); }
          else if (drive.auto) { /* he is not in the car: it does not move */ drive.auto = null; drive.park(true); d.go = false; }
          return; }
        if (c.car === 'dout') { const t0 = c.ct; c.ct += dt; const k = c.ct, b = local(BESIDED[0], BESIDED[1]), y = kerb(b.x, b.z);
          if (k < 0.5) car.door(sm(k / 0.45));
          else if (k < 1.9) { if (!c.up) { c.up = true; P.seated = false; P.once('Stand up').catch(() => {}); } const a = local(SEATD[0], SEATD[1] + SITF), e = sm((k - 0.5) / 1.1); P.place(a.x + (b.x - a.x) * e, -SINK + (y + SINK) * e, a.z + (b.z - a.z) * e, th - Math.PI / 2 * sm((k - 0.5) / 0.7)); }
          else if (k < 2.6) { const a = local(BESIDED[0] + 0.05, BESIDED[1] - 0.55), e = sm((k - 1.9) / 0.4); P.place(b.x + (a.x - b.x) * e, y, b.z + (a.z - b.z) * e, th - Math.PI / 2 + (Math.PI / 2 - 0.35) * e); car.door(1 - sm((k - 2.1) / 0.45)); }
          else { car.door(0); c.up = false; c.car = null; c.drv = null; ctx.foot.chauf = false; car.see(false, 'npc'); c.ring.off = false; P.loop = 'idle'; E.follow(); return; }
          P.tick(dt); return; }
      }
      if (!c.car && inCar && !P.seated && !E.inLift && Math.hypot(P.pos.x - drive.st.x, P.pos.z - drive.st.z) < 30 && Math.abs(P.pos.y - kerb(P.pos.x, P.pos.z)) < 0.6) {
        c.car = 'to'; c.ct = 0; E.stop(); drive.park(true); const w = local(WAIT[0], WAIT[1]), y = kerb(w.x, w.z), way = Math.hypot(w.x - P.pos.x, w.z - P.pos.z) < 2.5 ? null : E.find(P.pos.x, P.pos.y, P.pos.z, w.x, y, w.z, 6000);
        P.look = null; const bl = P.blocked; P.blocked = null; const then = () => { P.blocked = bl; if (C === c && c.car === 'to') { c.car = 'in'; c.ct = 0; } }; P.go(way || [[w.x, y, w.z]], 1.9).then(then, then); }
      if (c.car === 'to') { c.ct += dt; P.tick(dt); c.ring.x = P.pos.x; c.ring.z = P.pos.z; if (c.ct > 14 || !inCar) { P.halt(); if (!inCar) { c.car = null; E.follow(); } else { /* too long on the way: he is not kept waiting */ c.car = 'in'; c.ct = 2.6; const q = local(SEATP[0], SEATP[1]); P.place(q.x, P.pos.y, q.z, drive.st.th); } } return; }
      if (c.car === 'in') { const t0 = c.ct; c.ct += dt; const k = c.ct, th = drive.st.th;
        if (t0 === 0) { c.ring.off = true; c.from = [P.pos.x, P.pos.z, P.th]; }
        if (k < 0.7) { /* a step to the door's edge, a hand to it, and it swings */ const b = local(BESIDE[0] - 0.05, BESIDE[1] - 0.55), e = sm(k / 0.5); P.place(c.from[0] + (b.x - c.from[0]) * e, P.pos.y, c.from[1] + (b.z - c.from[1]) * e, th + 0.35); car.door2(sm((k - 0.25) / 0.45)); }
        else if (k < 1.2) { const a = local(BESIDE[0] - 0.05, BESIDE[1] - 0.55), b = local(BESIDE[0], BESIDE[1]), e = sm((k - 0.7) / 0.5); car.door2(1); P.place(a.x + (b.x - a.x) * e, P.pos.y, a.z + (b.z - a.z) * e, th + 0.35 + (Math.PI / 2 - 0.35) * e); }
        else if (k < 2.6) { /* in, backside first, and round to face the road */ if (!c.sat) { c.sat = true; P.seated = true; P.once('Sit down').catch(() => {}); } const a = local(BESIDE[0], BESIDE[1]), b = local(SEATP[0], SEATP[1]), e = sm((k - 1.2) / 1.1); P.place(a.x + (b.x - a.x) * e, drive.st.y != null ? P.pos.y : P.pos.y, a.z + (b.z - a.z) * e, th + Math.PI / 2 * (1 - sm((k - 1.7) / 0.8))); }
        else if (k < 3.1) car.door2(1 - sm((k - 2.6) / 0.45));
        else { car.door2(0); c.sat = false; c.car = 'ride'; car.see(true, 'npc'); drive.park(false); return; }
        P.tick(dt); return; }
      if (c.car === 'ride') { const s = local(SEATP[0], SEATP[1] + SITF); P.seated = true; P.loop = 'sit'; P.place(s.x, -SINK, s.z, drive.st.th); P.tick(dt); if (!inCar) { car.see(false, 'npc'); { const q = local(SEATP[0], SEATP[1]); P.place(q.x, kerb(q.x, q.z), q.z, drive.st.th); } c.car = 'out'; c.ct = 0; const b = local(BESIDE[0], BESIDE[1]); c.clear = !solids.blocked(b.x, b.z, 0.3) && E.clear(b.x, b.z, kerb(b.x, b.z)) && Math.hypot(b.x - player.w.x, b.z - player.w.z) > 1.1; } return; }
      if (c.car === 'out') { const t0 = c.ct; c.ct += dt; const k = c.ct, th = drive.st.th, b = local(BESIDE[0], BESIDE[1]), y = kerb(b.x, b.z);
        if (!c.clear) { /* no room on that side: they come round the back of the car */ const q = local(0, -3.1); P.seated = false; P.place(q.x, kerb(q.x, q.z), q.z, th + Math.PI); P.loop = 'idle'; P.show(true); c.car = null; c.ring.off = false; E.follow(); return; }
        if (k < 1.0) return;   /* (he is getting out himself: a moment) */
        if (t0 < 1.0) { const s = local(SEATP[0], SEATP[1]); P.seated = true; P.loop = 'sit'; P.place(s.x, y, s.z, th); P.show(true); }
        if (k < 1.5) car.door2(sm((k - 1.0) / 0.45));
        else if (k < 2.9) { if (!c.up) { c.up = true; P.seated = false; P.once('Stand up').catch(() => {}); } const a = local(SEATP[0], SEATP[1]), e = sm((k - 1.5) / 1.1); P.place(a.x + (b.x - a.x) * e, y, a.z + (b.z - a.z) * e, th + Math.PI / 2 * sm((k - 1.5) / 0.7)); }
        else if (k < 3.6) { const a = local(BESIDE[0] - 0.05, BESIDE[1] - 0.55), e = sm((k - 2.9) / 0.4); P.place(b.x + (a.x - b.x) * e, y, b.z + (a.z - b.z) * e, th + Math.PI / 2 - (Math.PI / 2 - 0.35) * e); car.door2(1 - sm((k - 3.1) / 0.45)); }
        else { car.door2(0); c.up = false; c.car = null; c.ring.off = false; P.loop = 'idle'; E.follow(); return; }
        P.tick(dt); return; }
      if (!c.car) {
        /* he sits: they take the seat nearest him; he gets up and walks off: so do they */
        /* he sits down, he gets up and walks off: they are told, and it is theirs to choose a seat, or to come along. Only someone whose
           mind cannot be reached just now (no key, a pause) does the plain thing by reflex: the nearest seat, and up again after him */
        if (player.seated && !P.seated && E.mode !== 'sit' && !E.inLift) { c.satT += dt; if (c.satT > 1.0 && Math.hypot(P.pos.x - pl.x, P.pos.z - pl.z) < 7) { c.satT = -1e9; if (E.awake) E.tell('He has sat down.'); else E.sit(); } } else if (!player.seated) c.satT = 0;
        if (P.seated && player.on && !player.seated && (Math.hypot(P.pos.x - pl.x, P.pos.z - pl.z) > 2.6 || Math.abs(P.pos.y - pl.y) > 1)) { c.upT += dt; if (c.upT > 0.6 && !c.toldUp && E.awake) { c.toldUp = true; E.tell('He has got up and is walking away.'); }
          if (c.upT > 0.6 && (!E.awake || (c.upT > 14 && Math.hypot(P.pos.x - pl.x, P.pos.z - pl.z) > 9))) { c.upT = 0; c.toldUp = false; unserve(c); E.stand().then(() => { if (C === c) E.follow(); }); } } else { c.upT = 0; c.toldUp = false; }
        if (P.seated && c.sat0 == null) c.sat0 = t; if (!P.seated) { c.sat0 = null; c.noServe = false; }
        /* seated with a screen playing in the room: they watch it, and look round at him when he speaks */
        { const w = P.seated && ctx.watch ? ctx.watch() : null; if (w && !E.thinking && !P.talking) { c.tv = c.tv || new V(); c.tv.set(w.x, w.y, w.z); P.look = c.tv; c.watching = true; } else if (c.watching) { c.watching = false; P.look = P.seated ? eye : null; } }
        if (c.eat) { if (P.seated) c.eat.tick(dt); else unserve(c); }
        E.tick(dt); P.tick(dt); c.ring.x = P.pos.x; c.ring.z = P.pos.z;
      }
      if (o.stay && c.t > o.stay && !c.warned && player.on && !E.thinking && !P.seated) { c.warned = true; api.release('With your leave, sir, I should get back to my post. Thank you. Call me any time.'); }
    },
    dispose() { }
  };
  return api;
}
