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
import { embody } from './mindbody.js?v=224plana1';
import { lifts } from '../lift.js?v=224plana1';
import { speak as aloud, bar } from './brain.js?v=224plana1';
import { HOLD } from './acts.js?v=224plana1';
import { roadSD } from '../city.js?v=224plana1';
import { tags } from './tags.js?v=224plana1';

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
     then down the boulevard in the left lane and along the street of the place, to its bay. The same car, the same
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
    const inn = !!ctx.foot.inside; for (const p of places.list) if (p.want) for (const s of (inn ? p.seats : p.seatsOut)) out.push(s); if (!inn) for (const s of places.extra) out.push(s); return out; };
  /* a seat taken is no longer one he can sit on, and is given back when they get up (if the room it stood in is still there) */
  const seatUse = (s, on) => {
    if (on) { for (const p of places.list) for (const k of ['seats', 'seatsOut']) if (p[k].indexOf(s) >= 0) { p[k] = p[k].filter((x) => x !== s); s._of = [p, k, p.it]; return; } { const i = places.extra.indexOf(s); if (i >= 0) { places.extra.splice(i, 1); s._of = 'x'; } } return; }
    const of = s._of; if (!of) return; s._of = null; if (of === 'x') { if (s.live !== false && places.extra.indexOf(s) < 0) places.extra.push(s); return; } const [p, k, it] = of; if ((k === 'seatsOut' || p.it === it) && p[k].indexOf(s) < 0) p[k].push(s); };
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
    if (c.item) { E.cannot('you already have a ' + c.item.kind + ' in your hand: give it to him or put it down first.'); return; }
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
      P.hold('R', it.obj, it.spec); P.carry('R', 0.2, 1.02, 0.3); job.have = got; c.item = { kind, src, got, obj: it.obj, spec: it.spec }; job.say = 'carrying his ' + kind + ' to him'; await P.wait(0.7);
      /* back to him, wherever he has got to */
      if (!(await upTo(c, on))) { if (on()) fail('you could not get back to him with the ' + kind + ': you still have it in your hand.'); return; }
      for (let n = 0; n < 60 && on() && ctx.carry && ctx.carry(); n++) { if (n === 0) E.tell('You have his ' + kind + ', but he has something in his hand already: you are holding it for him until his hand is free.'); await P.wait(1); }
      if (!on()) return; if (!handOver(c)) return fail('his hand is still full: you are holding his ' + kind + ' for him.');
      job.have = null; c.job = null;
      E.tell('You have just brought him the ' + kind + ' he asked for, from ' + src.where + ', and given it to him.'); backToPost(c);
    } catch (e) { if (c.job === job) c.job = null; }
  }
  /* ---- the same errand when what he wants is not to be had where he is: they go to the nearest place that has it (the cafe at Build, his
     own kitchen), on foot, and come back with it to wherever he is by then. The way there and the making are out of his sight, so they are
     not played: the person walks off, is really gone for as long as the walk and the making take, and walks back in with it in hand. What
     they carry belongs to no room, so it outlasts the room he was in when he asked. ---- */
  const FAR = [{ id: 'build', where: 'the cafe at Build', has: ['coffee', 'burger', 'pizza'] }, { id: 'home', where: 'the kitchen of his home', has: ['coffee', 'burger'] }];
  const _f = new THREE.Vector3(), _w = new THREE.Vector3(), _c = new THREE.Vector3();
  /* ---- the pavements, as a net of points a walker keeps to: down both sides of the three streets (a point every 2.5 m, clear of lamps,
     trees and walls), round the corners of the blocks where two streets meet, and straight over the road here and there, which costs more
     than keeping to the pavement. Someone sent across the city walks this, so they are never in the carriageway but to cross it. ---- */
  let NET = null;
  function net() { if (NET) return NET; const N = [], rows = [], ARMS = [{ o: [-40, -190], u: [0, 1], len: 380 }, { o: [55, -190], u: [0, 1], len: 380 }, { o: [-165, 180], u: [1, 0], len: 325 }];
    const ok = (a, b) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5); for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (roadSD(x, z) < 0.4 || solids.blocked(x, z, 0.3)) return false; } return true; };
    const link = (a, b, k) => { const d = Math.hypot(a.x - b.x, a.z - b.z) * (k || 1); a.e.push([b, d]); b.e.push([a, d]); };
    for (let ai = 0; ai < 3; ai++) for (const side of [-1, 1]) { const A = ARMS[ai], u = A.u, l = [u[1], -u[0]], row = []; let last = null;
      for (let a = 5; a <= A.len - 5; a += 2.5) { let q = null; for (const lat of [9.8, 10.4, 9.0, 11.0, 8.2]) { const x = A.o[0] + u[0] * a + l[0] * lat * side, z = A.o[1] + u[1] * a + l[1] * lat * side; if (roadSD(x, z) > 1.2 && !solids.blocked(x, z, 0.8)) { q = { x, z, e: [], ai, side, i: row.length }; break; } }
        row.push(q); if (q) { N.push(q); if (last && q.i - last.i <= 3 && ok(last, q)) link(last, q); last = q; } }
      rows.push(row); }
    /* round the corner of a block, from the end of one street's pavement to the end of the next */
    for (let r = 0; r < rows.length; r++) for (let q = r + 1; q < rows.length; q++) { for (const a of rows[r]) { if (!a) continue; for (const b of rows[q]) { if (b && a.ai !== b.ai && Math.hypot(a.x - b.x, a.z - b.z) < 26 && ok(a, b)) link(a, b); } } }
    /* over the road, every twenty metres or so */
    for (let r = 0; r < rows.length; r += 2) for (let i = 2; i < rows[r].length; i += 8) { const a = rows[r][i], b = rows[r + 1][i]; if (a && b) link(a, b, 2.5); }
    return (NET = N); }
  const nodeAt = (x, z, max = 1e9, pass) => { let best = null, bd = max; for (const n of net()) { const d = Math.hypot(n.x - x, n.z - z); if (d < bd && (!pass || pass(n, d))) { bd = d; best = n; } } return best; };
  /* the way along the net from one point of it to the one nearest a spot in the city (as near as the pavements go) */
  function along(from, x, z) { const N = net(), D = new Map([[from, 0]]), prev = new Map(), open = [from], done = new Set();
    while (open.length) { let k = 0; for (let i = 1; i < open.length; i++) if (D.get(open[i]) < D.get(open[k])) k = i; const n = open.splice(k, 1)[0]; if (done.has(n)) continue; done.add(n); for (const [m, d] of n.e) { const g = D.get(n) + d; if (!D.has(m) || g < D.get(m)) { D.set(m, g); prev.set(m, n); open.push(m); } } }
    let goal = from, bd = Math.hypot(from.x - x, from.z - z); for (const n of done) { const d = Math.hypot(n.x - x, n.z - z); if (d < bd - 0.01) { bd = d; goal = n; } }
    const way = []; for (let n = goal; n && n !== from; n = prev.get(n)) way.unshift(n); return way; }
  /* could he see someone standing at this spot of the world (as far as the camera goes: walls are not counted, so this errs towards "yes")? */
  const inView = (x, y, z) => { _c.set(x, y + 1.5, z); if (_c.distanceTo(env.camera.position) > 45) return false; _c.project(env.camera); return _c.z > -1 && _c.z < 1 && Math.abs(_c.x) < 1.15 && Math.abs(_c.y) < 1.25; };
  const wp = (P, host) => host.localToWorld(_w.copy(P.pos));
  /* along the pavements, a stretch at a time; stop(n) is asked at each point reached. 'ok' at the end, 'stop' when stop() said so, else why not */
  async function walkNet(c, way, on, stop, name) { const { P, E } = c; let k = 0;
    const lane = (n) => n.ai * 2 + (n.side > 0 ? 1 : 0);
    while (k < way.length && on()) { let j = k; if (!k || lane(way[k - 1]) === lane(way[k])) { j = Math.min(way.length - 1, k + 4); while (j > k && lane(way[j]) !== lane(way[k])) j--; }
      const n = way[j]; let r = await E.to({ x: n.x, y: 0.15, z: n.z }, { name, exact: true, max: 12000 }); if (!on()) return 'cancel';
      if (r !== 'ok') { if (r === 'cancel') { await P.wait(0.5); if (!on()) return 'cancel'; r = await E.to({ x: n.x, y: 0.15, z: n.z }, { name, exact: true, max: 12000 }); if (!on()) return 'cancel'; } if (r !== 'ok') return r; }
      k = j + 1; if (stop && stop(n)) return 'stop'; }
    return on() ? 'ok' : 'cancel'; }
  /* up to him with what they carry, from the front where he can see it if there is room there, to an easy arm's reach (about 1.2 m); then the hand goes out */
  async function upTo(c, on) { const { P, E, host } = c, inH = (v) => host.worldToLocal(_n.copy(v)), near = () => Math.hypot(P.pos.x - inH(pl).x, P.pos.z - _n.z) < 1.75 && Math.abs(P.pos.y - _n.y) < 0.9;
    for (let n = 0; n < 40 && on(); n++) { const fx = pl.x + Math.sin(player.th) * 1.2, fz = pl.z + Math.cos(player.th) * 1.2, front = E.clear(inH(_f.set(fx, pl.y, fz)).x, _n.z, _n.y) && !solids.blocked(fx, fz, 0.3), tg = front ? _f.set(fx, pl.y, fz) : pl; if (near() && (!front || Math.hypot(P.pos.x - inH(tg).x, P.pos.z - _n.z) < 0.5)) break;
      const r = await E.to(tg, { name: 'him', faceHim: true, exact: front, max: 12000 }); if (r === 'ok' && near()) break; if (r !== 'ok' && on()) { if (near()) break; await P.until(() => !on() || near(), r === 'cancel' ? 20 : 3); } }
    if (!on()) return false; if (!near()) return false;
    { const q = inH(pl); await P.turn([q.x, q.z]); const d = Math.hypot(q.x - P.pos.x, q.z - P.pos.z) || 1; P.reach('R', P.pos.x + (q.x - P.pos.x) / d * Math.min(0.55, d - 0.3), P.pos.y + (player.seated ? 0.85 : 1.1), P.pos.z + (q.z - P.pos.z) / d * Math.min(0.55, d - 0.3)); await P.wait(0.8); }
    return on(); }
  /* what they carry passes into his hand */
  function handOver(c) { const it = c.item, P = c.P; if (!it) return false; if (it.src && it.src.gone()) { c.item = null; P.hold('R', null); P.drop('R'); return false; } if (ctx.carry && ctx.carry()) return false; P.hold('R', null); P.drop('R'); c.item = null;
    if (it.src) { it.src.hand(it.got); return true; }
    const { kind, main, food } = it, N = 5; if (food && food.group.parent === main.group) { main.group.remove(food.group); G.add(food.group); }   /* in his hands the food is its own thing on the plate, not part of it */
    ctx.give({ free: true, kind, main: main.group, food: food ? food.group : null, plateTop: food ? main.top : 0, n: N, bite: (left) => { if (kind === 'coffee') main.setLevel(left / N); else { food.setEaten(1 - left / N); if (left <= 0) food.group.visible = false; } } }); return true; }
  /* somewhere to put a cup or a plate down: the nearest flat top between knee and chest (a table, a counter, a desk, a sill) with room to
     stand beside it. Found by looking: where something stands on the floor near them, straight down onto it from above. */
  const ray = new THREE.Raycaster(), DOWN = new V(0, -1, 0), _nm = new V();
  function surface(c, at) { const { P, E, host } = c, me = wp(P, host).clone(), w = at ? new V(at.x, me.y, at.z) : me, cand = [];
    for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) { const x = w.x + i * 0.25, z = w.z + j * 0.25, d = Math.hypot(i, j) * 0.25; if (d > 2.6 || (!at && d < 0.3)) continue; if (!places.hit(x, z, w.y, 1)) continue; cand.push({ x, z, d }); }
    cand.sort((a, b) => a.d - b.d); const roots = []; for (const p of places.list) if (p.it && p.it.group) roots.push(p.it.group); const sc = ctx.scene && ctx.scene(); if (sc && sc.group) roots.push(sc.group); if (!roots.length) return null;
    let n = 0; for (const q of cand) { if (++n > 60) break; ray.set(_c.set(q.x, w.y + 1.45, q.z), DOWN); ray.far = 1.1; let hit = null; for (const r of roots) { const hs = ray.intersectObject(r, true); for (const h of hs) { if (h.object.isSkinnedMesh || !h.face) continue; if (!hit || h.distance < hit.distance) hit = h; break; } }
      if (!hit) continue; _nm.copy(hit.face.normal).transformDirection(hit.object.matrixWorld); const top = hit.point.y - w.y; if (_nm.y < 0.92 || top < 0.42 || top > 1.15) continue;
      /* room on it for the thing (a hand's breadth all round is as flat), and a place to stand within reach */
      let flat = true; for (const [dx, dz] of [[0.09, 0], [-0.09, 0], [0, 0.09], [0, -0.09]]) { ray.set(_c.set(q.x + dx, w.y + 1.45, q.z + dz), DOWN); let h2 = null; for (const r of roots) { const hs = ray.intersectObject(r, true).filter((h) => !h.object.isSkinnedMesh); if (hs.length && (!h2 || hs[0].distance < h2.distance)) h2 = hs[0]; } if (!h2 || Math.abs(h2.point.y - hit.point.y) > 0.015) { flat = false; break; } }
      if (!flat) continue; let st = null, sd = 1e9; for (let a = 0; a < 16; a++) for (const r of [0.55, 0.75]) { const x = q.x + Math.sin(a * Math.PI / 8) * r, z = q.z + Math.cos(a * Math.PI / 8) * r; host.worldToLocal(_n.set(x, w.y, z)); if (!E.clear(_n.x, _n.z, _n.y)) continue; const d = Math.hypot(x - me.x, z - me.z); if (d < sd) { sd = d; st = { x, y: w.y, z }; } }
      if (st) return { x: q.x, y: hit.point.y, z: q.z, st }; }
    return null; }
  /* they set down what they carry on the nearest table or counter and leave it there, as anyone would */
  const left = [];   /* what has been set down and left: it can be picked up again */
  async function putDown(c, target) { const { P, E, host } = c, it = c.item; if (!it) { E.cannot('you have nothing in your hand.'); return; }
    let at = null, nm = 'the nearest table'; if (target && !/^(nearest|here|it|table)$/i.test(String(target).trim())) { const M = E.mean(target); if (!M || M.person) { E.cannot('there is nothing called "' + target + '" here to put the ' + it.kind + ' on.'); return; } host.localToWorld(_n.set(M.x, M.y, M.z)); at = { x: _n.x, y: _n.y, z: _n.z }; nm = M.name || target;
      if (Math.hypot(at.x - wp(P, host).x, at.z - _w.z) > 2.4) { const r0 = await E.to(at, { name: nm, max: 14000 }); if (c.item !== it) return; if (r0 !== 'ok') { if (r0 !== 'cancel') E.cannot('you could not get to ' + nm + ': the ' + it.kind + ' is still in your hand.'); return; } } }
    const s = surface(c, at); if (!s) { if (at) { E.cannot('there is no flat top at ' + nm + ' to put the ' + it.kind + ' down on: you still have it in your hand.'); return; } E.cannot('there is no table or counter within a few steps to put the ' + it.kind + ' down on: you still have it in your hand.'); return; }
    const r = await E.to(s.st, { name: nm, exact: true }); if (c.item !== it) return; if (r !== 'ok') { E.cannot('you could not get to ' + nm + ' to put the ' + it.kind + ' down: you still have it in your hand.'); return; }
    host.worldToLocal(_n.set(s.x, s.y, s.z)); const q = _n.clone(); await P.turn([q.x, q.z]); P.reach('R', q.x, q.y + 0.06, q.z); await P.wait(0.9); if (c.item !== it) return;
    P.hold('R', null); P.drop('R'); c.item = null; const obj = it.obj; if (obj.parent) { obj.parent.updateWorldMatrix(true, false); obj.position.copy(obj.parent.worldToLocal(_c.set(s.x, s.y + 0.002, s.z))); obj.rotation.set(0, obj.rotation.y, 0); obj.updateMatrixWorld(true); }
    if (it.src && it.src.leave) it.src.leave(it.got); left.push({ it, x: s.x, y: s.y, z: s.z, st: s.st, on: nm }); if (left.length > 6) left.shift(); E.tell('You have put the ' + it.kind + ' down on ' + nm + ' and left it there.'); E.follow(); }
  /* what lies where it was put down, for whoever is with him to see: label -> what and where */
  function lying(c) { const out = {}, w = wp(c.P, c.host), n = {}; c.lying = {}; for (const L of left) { if (!L.it.obj.parent || !L.it.obj.visible || (L.it.src && L.it.src.gone())) continue; const d = Math.hypot(L.x - w.x, L.z - w.z); if (d > 30 || Math.abs(L.y - w.y) > 2.5) continue; n[L.it.kind] = (n[L.it.kind] || 0) + 1; const id = L.it.kind + (n[L.it.kind] > 1 ? n[L.it.kind] : ''); out[id] = 'the ' + L.it.kind + ' left on ' + L.on + ', ' + d.toFixed(1) + ' m from you'; c.lying[id] = L; } return out; }
  async function pickUp(c, target) { const { P, E, host } = c; if (c.item) { E.cannot('your hand is full with the ' + c.item.kind + ': give it or put it down first.'); return; } lying(c); const k = String(target || '').trim().toLowerCase(), L = c.lying[k] || Object.values(c.lying).find((q) => k.indexOf(q.it.kind) >= 0) || (/^(it|that|)$/.test(k) ? Object.values(c.lying)[0] : null);
    if (!L) { E.cannot('there is nothing called "' + target + '" lying here for you to pick up.'); return; } if (P.seated) await E.stand();
    const r = await E.to(L.st, { name: 'the ' + L.it.kind, exact: true, max: 14000 }); if (c.item || left.indexOf(L) < 0) return; if (r !== 'ok') { if (r !== 'cancel') E.cannot('you could not get to the ' + L.it.kind + '.'); return; }
    host.worldToLocal(_n.set(L.x, L.y, L.z)); const q = _n.clone(); await P.turn([q.x, q.z]); P.reach('R', q.x, q.y + 0.06, q.z); await P.wait(0.9); if (c.item || left.indexOf(L) < 0) return;
    left.splice(left.indexOf(L), 1); P.hold('R', L.it.obj, L.it.spec); P.carry('R', 0.2, 1.02, 0.3); c.item = L.it; await P.wait(0.5); E.tell('You have picked up the ' + L.it.kind + ' from ' + L.on + ': it is in your hand.'); E.follow(); }
  async function farErrand(c, kind) {
    const { P, E, host } = c; let best = null;
    for (const f of FAR) { if (f.has.indexOf(kind) < 0) continue; const p = places.list.find((q) => q.id === f.id); if (!p || !p.box) continue; const x = (p.box.x0 + p.box.x1) / 2, z = (p.box.z0 + p.box.z1) / 2, d = Math.hypot(x - pl.x, z - pl.z); if (!best || d < best.d) best = { f, x, z, d }; }
    if (!best || !ctx.food || !ctx.give) { E.cannot('you know of nowhere to get a ' + kind + '.'); return; }
    if (c.item) { E.cannot('you already have a ' + c.item.kind + ' in your hand: give it to him or put it down first.'); return; }
    const BRISK = 2.2, there = Math.max(25, best.d) / BRISK, mins = Math.max(1, Math.round((2 * there + 35) / 60));
    const job = c.job = { kind, far: true, say: 'gone on foot to ' + best.f.where + ' (' + Math.round(best.d) + ' m off) to get him a ' + kind + ': about ' + mins + ' minute' + (mins > 1 ? 's' : '') + ' there and back' }, on = () => C === c && c.job === job;
    const inH = (v) => host.worldToLocal(_n.copy(v));
    const fail = (why) => { if (c.job === job) c.job = null; c.away = false; P.show(true); c.ring.off = false; if (C === c) { E.cannot(why); E.follow(); } };
    const paved = () => { const w = wp(P, host); return w.y < 0.6 && roadSD(w.x, w.z) > 0.6; }, unseen = () => !seen(P) && Math.hypot(wp(P, host).x - pl.x, _w.z - pl.z) > 25;
    E.tell('You are setting off on foot to ' + best.f.where + ', ' + Math.round(best.d) + ' m away, for his ' + kind + '. It will take you about ' + mins + ' minute' + (mins > 1 ? 's' : '') + ' there and back.');
    try {
      if (P.seated) await E.stand(); if (!on()) return;
      /* out to the pavement (by the door, if they are indoors), then along the pavements towards it, in his sight for as long as he can
         see them: they are let go of only on a pavement, and only once he cannot see them */
      const t0 = t; let w = wp(P, host).clone(), n0 = nodeAt(w.x, w.z, 60), r = 'no';
      for (let k = 0; k < 4 && n0 && on(); k++) { r = await E.to({ x: n0.x, y: 0.15, z: n0.z }, { name: best.f.where, exact: true, max: 16000 }); if (r === 'ok' || !on()) break; if (r === 'cancel') { await P.wait(0.4); continue; } const bad = n0; n0 = nodeAt(w.x, w.z, 60, (n) => n !== bad && Math.hypot(n.x - bad.x, n.z - bad.z) > 4); }
      if (!on()) return;
      if (r === 'ok') { const way = along(n0, best.x, best.z); if (!unseen()) r = await walkNet(c, way, on, () => unseen() && paved(), best.f.where); if (!on()) return; }
      else { /* no way out to a pavement was found from here: a few steps towards it, as far as the ground is clear */ for (const step of [9, 5]) { const dx = best.x - w.x, dz = best.z - w.z, l = Math.hypot(dx, dz) || 1, x = w.x + dx / l * step, z = w.z + dz / l * step; if (roadSD(x, z) < 0.6 && w.y < 0.6) continue; r = await E.to({ x, y: w.y, z }, { name: best.f.where, max: 9000 }); if (r === 'ok' || !on()) break; } if (!on()) return; }
      /* at the end of the way and still in his sight: they wait there on the pavement (at the place itself: they have arrived) until he looks away */
      await P.until(() => !on() || (unseen() || !seen(P)), 45); if (!on()) return;
      /* still in his sight after that: they walk on along the pavement rather than vanish before his eyes, twice more at most */
      for (let k = 0; k < 2 && on() && seen(P) && !unseen(); k++) { const w2 = wp(P, host).clone(), n2 = nodeAt(w2.x, w2.z, 60, (n) => Math.hypot(n.x - pl.x, n.z - pl.z) > Math.hypot(w2.x - pl.x, w2.z - pl.z) + 8); if (!n2) break; await E.to({ x: n2.x, y: 0.15, z: n2.z }, { name: best.f.where, exact: true, max: 9000 }); if (!on()) return; await P.until(() => !on() || (unseen() || !seen(P)), 20); if (!on()) return; }
      if (!paved() && wp(P, host).y < 0.6) { const n = nodeAt(_w.x, _w.z, 30); if (n) { await E.to({ x: n.x, y: 0.15, z: n.z }, { name: best.f.where, exact: true }); if (!on()) return; } }
      c.gone = wp(P, host).clone(); c.away = true; P.show(false); c.ring.off = true; job.t0 = t; job.T = Math.max(20, 2 * there + 35 - (t - t0));
      const fd = await ctx.food(); await P.until(() => !on() || t - job.t0 > job.T, job.T + 30); if (!on()) return;
      let main, food = null;
      if (kind === 'coffee') { main = fd.cup('coffee'); main.setLevel(1); } else { main = fd.plate(0.22); food = kind === 'burger' ? fd.burger() : fd.pizzaSlice(); main.group.add(food.group); food.group.position.set(0, main.top, 0); if (kind === 'pizza') food.group.rotation.y = Math.PI / 2; }
      G.add(main.group); job.obj = main.group; c.item = { kind, main, food, obj: main.group, spec: kind === 'coffee' ? HOLD.cup : HOLD.plate };
      /* back: on a pavement near him where he cannot see them appear (round a corner of his view or behind him), and in along the pavements.
         Only when no pavement is near (he is deep indoors or far out) at a clear spot behind him instead */
      { const q = inH(pl).clone(), indoors = !!(ctx.foot && ctx.foot.inside) || pl.y > 0.6; let at = null, way = null;
        const n1 = nodeAt(pl.x, pl.z, 90, (n, d) => d > 16 && !inView(n.x, 0.15, n.z) && !solids.blocked(n.x, n.z, 0.4));
        if (n1) { const hq = host.worldToLocal(_n.set(n1.x, 0.15, n1.z)).clone(); at = [hq.x, hq.y, hq.z]; way = along(n1, pl.x, pl.z); }
        if (!at) for (const r of [9, 7, 5, 3.5, 2.2]) { for (let i = 0; i < 12 && !at; i++) { const a = player.th + Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.5, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r; host.localToWorld(_c.set(x, q.y, z)); if (!indoors && roadSD(_c.x, _c.z) < 0.6) continue; if (E.clear(x, z, q.y) && E.find(x, q.y, z, q.x, q.y, q.z, 3000)) at = [x, q.y, z]; } if (at) break; }
        if (!at) at = [q.x + 1.2, q.y, q.z]; P.place(at[0], at[1], at[2], Math.atan2(q.x - at[0], q.z - at[2]));
        c.away = false; P.show(true); c.ring.off = false; P.hold('R', main.group, kind === 'coffee' ? HOLD.cup : HOLD.plate); P.carry('R', 0.2, 1.02, 0.3); job.have = true; job.say = 'back from ' + best.f.where + ', carrying his ' + kind + ' to him';
        if (way && way.length) { await walkNet(c, way, on, () => Math.hypot(wp(P, host).x - pl.x, _w.z - pl.z) < 9, 'him'); if (!on()) return; } }
      if (!(await upTo(c, on))) { if (on()) fail('you are back with the ' + kind + ' but could not get to where he is: you still have it in your hand.'); return; }
      for (let n = 0; n < 60 && on() && ctx.carry && ctx.carry(); n++) { if (n === 0) E.tell('You are back with his ' + kind + ', but he has something in his hand already: you are holding it for him until his hand is free.'); await P.wait(1); }
      if (!on()) return; if (!handOver(c)) return fail('his hand is still full: you are holding his ' + kind + ' for him.');
      job.have = false; job.obj = null; c.job = null;
      E.tell('You have just brought him the ' + kind + ' he asked for, all the way from ' + best.f.where + ', and given it to him.'); E.follow(); backToPost(c);
    } catch (e) { if (c.job === job) { c.job = null; c.away = false; } }
  }
  function make(o, P, host) {
    const ring = solids.circle(P.pos.x, P.pos.z, 0.28);
    const card = Object.assign({}, o.card, { rule: 'You have said yes to him and are out with him as his company, and you are enjoying it. You go back to where you were when he says you may go, or says goodbye.' });
    const c = { o, P, host, ring, E: null, t: 0, satT: 0, upT: 0, warned: false, car: null, ct: 0, lastLift: null };
    P.blocked = (x, z) => player.on && Math.hypot(x - pl.x, z - pl.z) < 0.55;
    c.E = embody({ id: o.id, show: o.name, woman: !!o.woman, card, P, host, pl, eye, player, ring, beside: (x, z) => !ctx.foot.inside && !c.car && (x == null ? roadSD(pl.x, pl.z) > 0.6 : roadSD(x, z) > 0.5 && !solids.blocked(x, z, 0.3)), lift: () => lifts.riding || c.lastLift, seats, seatUse, here: () => true, time: () => (ctx.day ? ctx.day.time : ''),
      where: () => 'out in the city with the visitor', doing: () => (c.away ? 'away from him, ' + (c.job ? c.job.say : 'on an errand') : c.drv && c.car ? (c.car === 'wheel' ? (c.drv.done ? 'at the wheel of his car, parked at ' + c.drv.name + ', where you have just driven him' : c.drv.hold ? 'at the wheel of his car, stopped at the roadside on the way to ' + c.drv.name : ctx.foot.pass ? 'at the wheel of his car, driving him to ' + c.drv.name : 'at the wheel of his car, waiting for him to get into the seat beside you, to drive him to ' + c.drv.name) : c.car === 'dout' ? 'getting out of his car' : 'on your way to the driver\'s seat of his car, to drive him to ' + c.drv.name) : c.car ? 'riding beside the visitor in their car' : c.watching ? 'sitting with the visitor, watching the television with them' : c.eat ? 'sitting with the visitor, having ' + (c.eat.what || 'a coffee') + ' with them' : P.seated ? 'sitting with the visitor' : 'standing with the visitor'),
      errand: () => (c.job ? c.job.say : ''),
      see: () => ({ you_are_out_with_this_person: 'as their company, by your own choice', in_your_hand: c.item ? 'the ' + c.item.kind + ' you fetched for him' : 'nothing', lying_where_it_was_put_down: lying(c), things_you_can_work: (() => { const fx = ctx.fixtures ? ctx.fixtures() : {}, o = {}; for (const k in fx) o[k] = fx[k].what(); return o; })(), his_car: Math.round(Math.hypot(P.pos.x - drive.st.x, P.pos.z - drive.st.z)) + ' m from you; you can drive it', places_to_drive_to: placeNames() }),
      extra: { drive_to: { say: 'drive him in his car to the place named in target (one of places_to_drive_to): you take the wheel, he sits beside you', run: (where) => { chauffeur(c, where); } },
        stop_car: { say: 'at the wheel: pull up and stop the car where it is', run: () => { if (c.drv && c.car === 'wheel') { c.drv.hold = true; c.drv.told = false; if (!drive.auto) { drive.auto = { steer: 0, gas: 0, brake: 0 }; drive.park(false); } } else c.E.cannot('you are not driving.'); } },
        give_wheel: { say: 'at the wheel: stop, and get out of the driver\'s seat. target: "he drives" when he wants the wheel himself (you get out and he takes your seat), "nobody" when he does not want to go after all', run: (who) => { if (c.drv && (c.car === 'wheel' || c.car === 'dto' || c.car === 'din')) { c.drv.quit = true; c.drv.swap = !/nobody|no one|none/i.test(who || ''); } else c.E.cannot('you are not at the wheel.'); } },
        fetch: { say: 'go and get him something to eat or drink and bring it to him, wherever he is by then: target is coffee, burger or pizza', run: (what) => { errand(c, what); } },
        drop_errand: { say: 'give up the errand you are on and come back to him (only when he tells you to forget it)', run: () => { const j = c.job; if (!j) { c.E.cannot('you are not on an errand.'); return; } c.job = null; if (c.away) { c.away = false; c.P.show(true); c.ring.off = false; }
          if (c.item) c.E.tell('You have given up the errand, but the ' + c.item.kind + ' is still in your hand. It is yours to choose: hand it to him if he wants it after all (give), put it down on a table or counter near by (put_down), or keep hold of it.'); c.E.follow(); } },
        give: { say: 'hand him what you are carrying', run: async () => { const it = c.item; if (!it) { c.E.cannot('you have nothing in your hand to give him.'); return; } const on = () => C === c && c.item === it && !c.job; if (!(await upTo(c, on))) { if (on()) c.E.cannot('you could not get to him.'); return; } if (handOver(c)) { c.E.tell('You have handed him the ' + it.kind + '.'); c.E.follow(); } else c.E.cannot('his hand is full: you still have the ' + it.kind + '.'); } },
        call_person: { say: 'go over to the person named in target (one of people), tell them he wants them, and come back to him: they will come to him', run: async (name) => { const e = tags.find(name); if (!e || e.name === c.o.name) { c.E.cannot('there is nobody called "' + name + '" near enough for you to see.'); return; }
          const j = c.call = {}, on = () => C === c && c.call === j; if (c.P.seated) await c.E.stand(); if (!on()) return; let r = 'ok'; if (Math.hypot(e.x - wp(c.P, c.host).x, e.z - _w.z) > 2.2) r = await c.E.to({ x: e.x, y: e.y - (e.o && e.o.sat ? 1.36 : 1.79), z: e.z }, { name: e.name, max: 12000 }); if (!on()) return; c.call = null;
          if (r !== 'ok' && r !== 'cancel') { c.E.cannot('you could not get over to ' + e.name + '.'); c.E.follow(); return; } if (r === 'cancel') return;
          { const q = c.host.worldToLocal(_n.set(e.x, e.y, e.z)); await c.P.turn([q.x, q.z]); if (c.P.has('Talk')) c.P.once('Talk').catch(() => {}); const line = e.name + ', sir is asking for you.'; bar.line(c.o.name, line); aloud(c.o.name, line, !!c.o.woman); await c.P.wait(1.8); }
          const a = e.o && e.o.come ? e.o.come() : null; if (!a) { c.E.cannot(e.name + ' cannot leave where they are.'); c.E.follow(); return; }
          bar.line(e.name, a); c.E.tell('You went over to ' + e.name + ' and told them he wants them: they are on their way to him. You are walking back to him.'); c.E.follow(); } },
        put_down: { say: 'put what you are carrying down and leave it there: with no target, on the nearest table or counter; with target one of things, you take it over to that and put it down on it', run: (on) => { putDown(c, on).catch((e) => console.error(e)); } },
        use: { say: 'go to the thing named in target (one of things_you_can_work) and work it: switch it on or off', run: async (what) => { const fx = ctx.fixtures ? ctx.fixtures() : {}, k = String(what || '').trim().toLowerCase(), f = fx[k]; if (!f) { c.E.cannot('there is nothing called "' + what + '" here that you can work.'); return; } const M = c.E.mean(k); if (!M) { c.E.cannot('you cannot see the ' + k + ' from here.'); return; }
          const j = c.using = {}, on = () => C === c && c.using === j; if (c.P.seated) await c.E.stand(); if (!on()) return; c.host.localToWorld(_n.set(M.x, M.y, M.z)); const w = _n.clone(), r = await c.E.to(w, { name: M.name, max: 14000 }); if (!on()) return; c.using = null; if (r !== 'ok') { if (r !== 'cancel') c.E.cannot('you could not get to ' + M.name + '.'); return; }
          await c.P.turn([M.x, M.z]); c.P.reach('R', M.x, M.y + 1.25, M.z); await c.P.wait(0.8); c.P.drop('R'); if (!on() && c.using) return; c.E.tell('You worked it: ' + f.use() + '.'); c.E.follow(); } },
        pick_up: { say: 'go and pick up the thing named in target (one of lying_where_it_was_put_down)', run: (what) => { pickUp(c, what).catch((e) => console.error(e)); } },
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
      const clr = E.clear.bind(E), g = { P, o, t: 0, there: false, held, E0: (x, z, y) => { try { return clr(x, z, y); } catch (e) { return false; } } }; going.push(g); if (way.length) P.go(way, P.pace).then(() => { g.there = true; }, () => { g.there = true; }); else g.there = true; };
    if (P.seated) { P.seated = false; P.once('Stand up').then(start, start); } else { E.stop(); start(); }
  }
  function done(g) { going.splice(going.indexOf(g), 1); if (g.held && g.held.parent) g.held.parent.remove(g.held);   /* what they were carrying went with them */ g.P.dispose(); if (g.o.onBack) g.o.onBack(); }

  const api = {
    get away() { return !!(C && C.away); }, get job() { return C && C.job ? C.job.say || C.job.kind : null; }, get who() { return C ? C.o : null; }, get item() { return C ? C.item : null; }, get body() { return C ? C.P : null; }, get mind() { return C ? C.E : null; }, get busy() { return busy; },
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
      for (const g of going.slice()) { g.t += dt; g.P.tick(dt);
        /* at the end of their way and he is still looking: they are not taken out of the world in front of him. They walk on, away from
           him, as far as the ground is clear, and go only once he cannot see them (or, at the very last, after four minutes) */
        if (g.there && seen(g.P) && g.t < 240) { const P = g.P, a = Math.atan2(P.pos.x - pl.x, P.pos.z - pl.z) + (g.n = (g.n || 0) + 1) % 3 * 0.7 - 0.7, way = []; for (let k = 1; k <= 30; k++) { const x = P.pos.x + Math.sin(a) * k * 0.5, z = P.pos.z + Math.cos(a) * k * 0.5; if (!g.E0(x, z, P.pos.y) || solids.blocked(x, z, 0.3)) break; way.push([x, P.pos.y, z]); }
          if (way.length > 3) { g.there = false; P.go(way, P.pace).then(() => { g.there = true; }, () => { g.there = true; }); } else if (g.t > 40 && !g.w) { g.w = 1; } }
        if ((g.there && !seen(g.P)) || (g.t > 6 && !seen(g.P)) || g.t > 240) done(g); }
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
          else { car.door(0); c.up = false; c.car = null; const swap = d.swap && ctx.foot.pass; c.drv = null; ctx.foot.chauf = false; car.see(false, 'npc'); c.ring.off = false; P.loop = 'idle';
            /* he is taking the wheel: he comes round the back of the car to this door, so they go round the front to the kerb and out of his way */
            if (swap && ctx.foot.takeWheel()) { const w = [local(BESIDED[0] + 0.25, 1.4), local(BESIDED[0] + 0.2, 3.1), local(-1.7, 3.1), local(-2.3, 1.2)].map((q) => [q.x, kerb(q.x, q.z), q.z]); E.stop(); P.go(w, P.pace * 1.15).then(() => { if (C === c) { E.tell('You have got out, and he has come round to the driver\'s seat: the car is his to drive.'); E.follow(); } }, () => { if (C === c) E.follow(); }); return; }
            E.follow(); return; }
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
