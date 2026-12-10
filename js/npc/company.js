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

const V = THREE.Vector3;

export function createCompany(env, ctx) {       /* ctx: { people, player, places, solids, foot, drive, day } */
  const G = new THREE.Group(); G.userData.ghost = true; env.scene.add(G);
  const { people, player, places, solids, drive, car } = ctx, pl = new V(), eye = new V(), _n = new V();
  /* the car, in its own metres: x to the driver's side, z ahead. The passenger's seat, the spot beside it with the door open, and the spot
     behind the door's swing where they wait for it */
  const local = (lx, lz) => { const f = drive.st.th; return { x: drive.st.x + Math.cos(f) * lx + Math.sin(f) * lz, z: drive.st.z - Math.sin(f) * lx + Math.cos(f) * lz }; };
  const SEATP = [-0.38, -0.15], BESIDE = [-1.42, -0.15], WAIT = [-1.5, -0.95], sm = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  const kerb = (x, z) => { const g = places.ground(x, z, 0.3); return g === g ? g : 0; };
  let C = null, going = [], busy = false, t = 0;

  const seats = () => { const out = []; /* indoors with him, a seat indoors; out on a terrace with him, one out there: never the nearest chair through a pane of glass */
    const inn = !!ctx.foot.inside; for (const p of places.list) if (p.want) for (const s of (inn ? p.seats : p.seatsOut)) out.push(s); return out; };
  /* a seat taken is no longer one he can sit on, and is given back when they get up (if the room it stood in is still there) */
  const seatUse = (s, on) => {
    if (on) { for (const p of places.list) for (const k of ['seats', 'seatsOut']) if (p[k].indexOf(s) >= 0) { p[k] = p[k].filter((x) => x !== s); s._of = [p, k, p.it]; return; } return; }
    const of = s._of; if (!of) return; s._of = null; const [p, k, it] = of; if ((k === 'seatsOut' || p.it === it) && p[k].indexOf(s) < 0) p[k].push(s); };
  const seen = (P) => { if (!P.root.visible) return false; P.rig.B.Head.getWorldPosition(_n); if (_n.distanceTo(env.camera.position) > 45) return false; _n.project(env.camera); return _n.z > -1 && _n.z < 1 && Math.abs(_n.x) < 1.1 && Math.abs(_n.y) < 1.2; };

  /* ---- an errand: he has asked for a coffee (a burger, a pizza). They go to where it is to be had, make or order it, carry it back to
     wherever he is by then and give it to him. Each step is the body's; what is said about it is the mind's, which is told how it went. ---- */
  async function errand(c, what) {
    const { P, E, host } = c, kind = /burger/i.test(what || '') ? 'burger' : /pizza/i.test(what || '') ? 'pizza' : /coffee|espresso|drink/i.test(what || 'coffee') ? 'coffee' : null;
    if (c.job) return; if (!kind) { E.cannot('you do not know of anywhere to get "' + what + '"; what can be had is coffee, burger or pizza.'); return; }
    const sc = ctx.scene && ctx.scene(), src = sc && sc.errand ? sc.errand(kind) : null;
    if (!src) { E.cannot('there is nowhere to get a ' + kind + ' in the place he is in now. ' + (kind === 'pizza' ? 'Pizza is' : 'A ' + kind + ' is') + ' to be had at the cafe in the Build building' + (kind === 'pizza' ? '' : ' and in the kitchen of his home') + ', and you cannot yet go that far on your own and back.'); return; }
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
      E.tell('You have just brought him the ' + kind + ' he asked for, from ' + src.where + ', and given it to him.');
    } catch (e) { if (c.job === job) c.job = null; }
  }
  function make(o, P, host) {
    const ring = solids.circle(P.pos.x, P.pos.z, 0.28);
    const card = Object.assign({}, o.card, { rule: 'You have said yes to him and are out with him as his company, and you are enjoying it. You go back to where you were when he says you may go, or says goodbye.' });
    const c = { o, P, host, ring, E: null, t: 0, satT: 0, upT: 0, warned: false, car: null, ct: 0, lastLift: null };
    P.blocked = (x, z) => player.on && Math.hypot(x - pl.x, z - pl.z) < 0.55;
    c.E = embody({ id: o.id, show: o.name, woman: !!o.woman, card, P, host, pl, eye, player, ring, lift: () => lifts.riding || c.lastLift, seats, seatUse, here: () => true, time: () => (ctx.day ? ctx.day.time : ''),
      where: () => 'out in the city with the visitor', doing: () => (c.car ? 'riding beside the visitor in their car' : c.watching ? 'sitting with the visitor, watching the television with them' : c.eat ? 'sitting with the visitor, having ' + (c.eat.what || 'a coffee') + ' with them' : P.seated ? 'sitting with the visitor' : 'standing with the visitor'),
      see: () => ({ you_are_out_with_this_person: 'as their company, by your own choice' }),
      errand: () => (c.job ? c.job.say : ''),
      extra: { fetch: { say: 'go and get him something to eat or drink and bring it to him, wherever he is by then: target is coffee, burger or pizza', run: (what) => { errand(c, what); } },
        go_home: { say: 'say goodbye and go back to where you were (only when they have told you that you may go, or have said goodbye)', run: () => { setTimeout(() => api.release(), 2500); } } } });
    c.E.begin(); c.E.follow();
    return c;
  }

  function unserve(c) { const e = c.eat; if (!e) return; c.eat = null; e.pin(0, 0); e.tick(0.016); c.P.drop('R'); c.P.drop('L'); if (c.onUp) c.onUp(); c.onUp = null; }
  /* they go home: by a way found over the ground if there is one near, otherwise a few steps off; gone once out of sight, or there */
  function leave(c, say) {
    const { P, E, o } = c; unserve(c); if (c.car) { if (c.car !== 'ride' && !ctx.foot.active) drive.park(false); car.door2(0); if (c.car === 'ride') { const q = local(-1.6, -1.2); P.seated = false; P.place(q.x, kerb(q.x, q.z), q.z, drive.st.th + Math.PI); } c.car = null; P.show(true); }
    const to = o.back ? o.back() : null; let way = null;
    if (say) { bar.line(o.name, say); aloud(o.name, say, !!o.woman); }
    const start = () => {
      if (to && Math.hypot(to.x - P.pos.x, to.z - P.pos.z) < 45) way = E.find(P.pos.x, P.pos.y, P.pos.z, to.x, to.y, to.z, 16000);
      if (!way) { /* away from him, as far as the ground is clear */ const a = Math.atan2(P.pos.x - pl.x, P.pos.z - pl.z); way = []; for (let k = 1; k <= 30; k++) { const x = P.pos.x + Math.sin(a) * k * 0.5, z = P.pos.z + Math.cos(a) * k * 0.5; if (!E.clear(x, z, P.pos.y) || solids.blocked(x, z, 0.3)) break; way.push([x, P.pos.y, z]); } }
      E.dispose(); solids.remove([c.ring]); P.look = null; P.loop = 'idle';
      const g = { P, o, t: 0, there: false }; going.push(g); if (way.length) P.go(way, P.pace).then(() => { g.there = true; }, () => { g.there = true; }); else g.there = true; };
    if (P.seated) { P.seated = false; P.once('Stand up').then(start, start); } else { E.stop(); start(); }
  }
  function done(g) { going.splice(going.indexOf(g), 1); g.P.dispose(); if (g.o.onBack) g.o.onBack(); }

  const api = {
    get who() { return C ? C.o : null; }, get body() { return C ? C.P : null; }, get mind() { return C ? C.E : null; }, get busy() { return busy; },
    /* is this one out with him (or still on the way home)? the place they belong to keeps their post empty meanwhile */
    has(id) { return !!(C && C.o.id === id) || going.some((g) => g.o.id === id) || busy === id; },
    /* the one beside him in the car just now */
    get riding() { return C && C.car ? C : null; },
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
        C = make(o, P, host); return true;
      } catch (e) { console.error(e); return false; } finally { busy = false; }
    },
    /* he lets them go (or they have stayed their while) */
    release(say) { if (!C) return false; const c = C; C = null; leave(c, say); return true; },
    update(dt) {
      t += dt; pl.copy(player.w); eye.set(pl.x, pl.y + (player.seated ? 1.2 : 1.55), pl.z);
      for (const g of going.slice()) { g.t += dt; g.P.tick(dt); if ((g.there && (!seen(g.P) || g.t > 40)) || (g.t > 6 && !seen(g.P)) || g.t > 120) done(g); }
      const c = C; if (!c) return; const { P, E, o } = c; c.t += dt; if (lifts.riding) c.lastLift = lifts.riding;
      /* ---- the car: he gets in, so do they, by the other door; he gets out, so do they ---- */
      const inCar = !ctx.foot.active;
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
        else { car.door2(0); c.sat = false; c.car = 'ride'; P.show(false); drive.park(false); return; }
        P.tick(dt); return; }
      if (c.car === 'ride') { const s = local(SEATP[0], SEATP[1]); P.pos.x = s.x; P.pos.z = s.z; if (!inCar) { c.car = 'out'; c.ct = 0; const b = local(BESIDE[0], BESIDE[1]); c.clear = !solids.blocked(b.x, b.z, 0.3) && E.clear(b.x, b.z, kerb(b.x, b.z)) && Math.hypot(b.x - player.w.x, b.z - player.w.z) > 1.1; } return; }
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
