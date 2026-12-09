/* Mind Curator World — a person, body and mind together. Given a body (people.js) and a few words about who they are,
   this makes them behave as someone would:
   - reflexes that need no thought and no model: they give way the moment the visitor walks into them, never rest in a
     doorway or a narrow passage, keep an arm's length when spoken to, turn to whoever speaks, glance about when alone;
   - a mind (brain.js) that is asked what to do whenever something happens: spoken to, brushed past, the visitor comes,
     goes, lags behind, a walk ends, nothing has happened for a while. What it answers is an intention that lasts until it
     changes its mind: stay, go somewhere, lead the visitor somewhere, follow the visitor wherever they go, come closer,
     step back, step aside, go back to work. The body does the walking.
   Following is done on the visitor's own footsteps (so doors, stairs and other floors need no map); going back retraces
   their own. Places with a name are reached along the ways their owner gives (o.route).

   o = { id, show, woman, card (see brain.mind), P, host, pl, eye, player, spots: { key: { p: [x, z], y?, at: [x, z], lookY, what } },
         route(fromKey, toKey) -> [[x, z] | [x, y, z]...] | null, home: key, walk: bool, quiet: bool (never speaks first),
         here(): is the visitor within their place, ring: the solid circle that stands for them, extra: { name: { say, run(target) } },
         see(): more for the mind to know just now, gestures: { wave: 'Wave', point: 'Point' }, talkLoops: bool }
   All positions are in the metres of P's host. */
import * as THREE from 'three';
import { tags } from './tags.js';
import { brain, mind, speak as aloud, caption, bar, noAnswer } from './brain.js';
import { lifts } from '../lift.js';

const V = THREE.Vector3, _a = new V(), _b = new V();
const REMEMBER = new Map();   /* what was said with each of them earlier in this visit to the city */
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ACTS = {
  stay: 'stand where you are',
  go_to: 'walk to target',
  lead_visitor: 'walk the visitor to target, waiting if they lag',
  follow_visitor: 'walk with the visitor wherever they go',
  come_closer: 'walk up to the visitor',
  back_off: 'step back',
  step_aside: 'get out of their way',
  go_back_to_work: 'return to your usual place',
  sit_down: 'take the free seat nearest the visitor (when asked to sit, or to sit with them)',
  stand_up: 'get up from your seat'
};

export function embody(o) {
  const P = o.P, host = o.host, pl = o.pl, eye = o.eye, player = o.player, spots = o.spots || {}, places = window.MCW && MCW.places;
  const canWalk = o.walk !== false, G = o.gestures || { wave: 'Wave', point: 'Point' };
  const acts = {}; if (canWalk) for (const k in ACTS) { if ((k === 'go_to' || k === 'lead_visitor') && !Object.keys(spots).length) continue; if ((k === 'sit_down' || k === 'stand_up') && !(o.seats && P.has('Sit down') && P.has('Stand up') && P.has('Sit idle'))) continue; acts[k] = ACTS[k]; } else acts.stay = 'carry on where you are';
  for (const k in o.extra || {}) acts[k] = o.extra[k].say;
  const card = Object.assign({}, o.card, { spots: Object.fromEntries(Object.keys(spots).map((k) => [k, spots[k].what])), gestures: Object.keys(G).filter((g) => P.has(G[g])).concat(P.has('Talk with gestures') ? ['talk_with_hands'] : []), actions: acts });
  let m = null, alive = true, t = 0, mode = 'stay', cur = o.home || null, gen = 0, thinking = false, lastSaid = -99, lastHeard = -99, spoke = false, quietT = 0, idleN = 0, idleT = 12 + Math.random() * 10;
  let own = [], trail = [], lagT = 0, rest = null, target = null, yieldT = 0, sorryT = -99, bumpT = -99, nearT = -99, wasNear = false, wasHere = false, goneT = 0, checkT = 0, glanceT = 4, sessionOn = false, failed = false, said = false;
  const ev = [], notes = []; let lastCall = -99, urgent = false;

  /* ---- the ground under them: all through the world's own floor and wall tests, so any floor of any place will do ---- */
  const toW = (x, y, z, out) => host.localToWorld(out.set(x, y, z));
  const yAt = (x, z, y) => { if (!places) return y; toW(x, y, z, _a); const wy = _a.y; let g = places.ground(_a.x, _a.z, wy); if (g !== g) g = places.ground(_a.x, _a.z, wy + 0.4); if (g !== g) g = places.ground(_a.x, _a.z, wy - 0.4); return g === g ? y + (g - wy) : NaN; };
  const free = (x, z, y) => { if (!places) return true; toW(x, y, z, _a); const g = places.ground(_a.x, _a.z, _a.y); if (g !== g) return false; if (lifts.blocked(_a.x, g, _a.z)) return false; return !places.hit(_a.x, _a.z, g, 1); };
  /* room for a whole body, not only the middle of one */
  const clear = (x, z, y) => { if (!places) return true; toW(x, y, z, _a); const wx = _a.x, wy = _a.y, wz = _a.z; if (lifts.blocked(wx, wy, wz) || places.hit(wx, wz, wy, 1)) return false; return !(places.hit(wx + 0.26, wz, wy, 1) || places.hit(wx - 0.26, wz, wy, 1) || places.hit(wx, wz + 0.26, wy, 1) || places.hit(wx, wz - 0.26, wy, 1)); };
  const lineClear = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.2)); for (let i = 1; i < n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[2] + (b[2] - a[2]) * i / n, g = yAt(x, z, a[1]); if (g !== g || Math.abs(g - a[1]) > 0.05 || !clear(x, z, g)) return false; } return true; };
  /* a way over the floor from one point to another, found on the spot: across rooms, through doors, up and down stairs.
     Steps of 0.3 m, each with a floor under it and room for a body; the nearest first (A*). null if there is none within reach. */
  function find(ax, ay, az, bx, by, bz, max = 7000) {
    if (!places) return [[bx, by, bz]];
    const S = 0.3, key = (i, j, y) => i + ',' + j + ',' + Math.round(y / 1.4), open = [], seen = new Map(), DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1];
    const push = (n) => { open.push(n); let c = open.length - 1; while (c > 0) { const q = (c - 1) >> 1; if (open[q].f <= open[c].f) break; const x = open[q]; open[q] = open[c]; open[c] = x; c = q; } };
    const pop = () => { const top = open[0], last = open.pop(); if (open.length) { open[0] = last; let c = 0; for (;;) { const a = c * 2 + 1, b = a + 1; let m = c; if (a < open.length && open[a].f < open[m].f) m = a; if (b < open.length && open[b].f < open[m].f) m = b; if (m === c) break; const x = open[m]; open[m] = open[c]; open[c] = x; c = m; } } return top; };
    const h = (x, y, z) => (Math.hypot(bx - x, bz - z) + Math.abs(by - y) * 1.5) * 1.4;
    const i0 = Math.round(ax / S), j0 = Math.round(az / S); push({ i: i0, j: j0, x: ax, y: ay, z: az, g: 0, f: h(ax, ay, az), from: null }); seen.set(key(i0, j0, ay), 0);
    let best = null;
    for (let n = 0; n < max && open.length; n++) { const c = pop(); if (Math.hypot(c.x - bx, c.z - bz) < 0.45 && Math.abs(c.y - by) < 0.9) { best = c; break; }
      for (let d = 0; d < 8; d++) { const i = c.i + DI[d], j = c.j + DJ[d], x = i * S, z = j * S, y = yAt(x, z, c.y); if (y !== y || Math.abs(y - c.y) > 0.4) continue;
        const g = c.g + (d < 4 ? S : S * 1.414) + Math.abs(y - c.y), k = key(i, j, y), was = seen.get(k); if (was != null && was <= g) continue; if (!clear(x, z, y)) continue; seen.set(k, g); push({ i, j, x, y, z, g, f: g + h(x, y, z), from: c }); } }
    if (!best) return null; const pts = []; for (let c = best; c; c = c.from) pts.unshift([c.x, c.y, c.z]); pts.push([bx, pts[pts.length - 1][1], bz]);
    const out = []; let a = 0; while (a < pts.length - 1) { let b = Math.min(pts.length - 1, a + 16); while (b > a + 1 && !(Math.abs(pts[b][1] - pts[a][1]) < 0.05 && lineClear(pts[a], pts[b]))) b--; out.push(pts[b]); a = b; }
    return out; }
  const toL = (v) => { host.worldToLocal(_b.copy(v)); return [_b.x, _b.y, _b.z]; };
  /* (o.lift may be a function: someone out in the city uses whichever lift is nearest) */
  const myLift = () => (typeof o.lift === 'function' ? o.lift() : o.lift ? lifts.list.find((L) => L.name === o.lift) : lifts.list[0]) || null;
  const lineFree = (ax, az, bx, bz, y) => { const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25)); let yy = y; for (let i = 1; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (!free(x, z, yy)) return false; const g = yAt(x, z, yy); if (g === g) yy = g; } return true; };
  /* a way given as corners becomes steps with the floor's height under each */
  const dense = (pts) => { const out = []; let x = P.pos.x, z = P.pos.z, y = P.pos.y; for (const p of pts) { const bx = p[0], bz = p.length > 2 ? p[2] : p[1], n = Math.max(1, Math.ceil(Math.hypot(bx - x, bz - z) / 0.2)); for (let i = 1; i <= n; i++) { const qx = x + (bx - x) * i / n, qz = z + (bz - z) * i / n, g = yAt(qx, qz, y); if (g === g) y = g; out.push([qx, y, qz]); } x = bx; z = bz; } return out; };
  const dP = () => Math.hypot(P.pos.x - pl.x, P.pos.z - pl.z), sameFloor = () => Math.abs(P.pos.y - pl.y) < 1.0;
  const here = () => (o.here ? o.here() : player.on);
  P.wall = (x, z) => !free(x, z, P.pos.y);
  /* someone standing in the way of where they are walking: after a moment they say excuse me and edge past, as people do */
  let passT = 0; { const was = P.blocked; if (was) P.blocked = (x, z) => (t < passT ? false : was(x, z)); }
  const still = () => !P._path && !P._nudge && P.v < 0.15;

  /* their own steps, remembered so they can find the way back; a loop walked is forgotten */
  function pushOwn(p) { for (let i = 0; i < own.length - 2; i++) if (Math.hypot(own[i][0] - p[0], own[i][2] - p[2]) < 0.5 && Math.abs(own[i][1] - p[1]) < 0.3) { own.length = i + 1; return; } own.push(p); }
  /* ---- walking ---- */
  /* a way may have a lift ride in it ({ hop: [lift, from floor, to floor] }): walked leg by leg; plan = what is left after the leg under way */
  let later = null, plan = null, inLift = false, aboard = null, liftJob = false, seat = null, seatFrom = null, catchT = 0;
  function walk(pts, speed, done) { const g = ++gen; if (!pts.length) { if (done) done(); return; } P.look = null; const legs = []; let leg = []; for (const p of pts) { if (p.hop) { legs.push(leg, p); leg = []; } else leg.push(p); } legs.push(leg);
    (async () => { for (let i = 0; i < legs.length; i++) { const L = legs[i]; plan = legs.slice(i + 1).flat(); if (L.hop) { if (!(await ride(L.hop[0], L.hop[1], L.hop[2], g))) return; } else if (L.length) await P.go(L, speed); if (!alive || g !== gen) return; } plan = null; if (done) done(); })().catch(() => {}); }
  function stop() { gen++; if (!inLift && (P._path || P._wait.length)) P.halt(); rest = null; plan = null; }
  const doorYaw = (L) => { const a = toL(L.inside(1)), b = toL(L.spot(L.at)); return Math.atan2(b[0] - a[0], b[2] - a[2]); };
  /* into the car that stands open at this floor; true once he is in it */
  async function stepIn(L, i, fast) { inLift = true; const a = toL(L.spot(i)), q = toL(L.inside(1)), bl = P.blocked; P.blocked = null; try { await P.go([[a[0], a[1], a[2]], [q[0], a[1], q[2]]], fast ? 2.3 : P.pace * 1.1); } finally { P.blocked = bl; } aboard = L; P.turn(doorYaw(L)).catch(() => {}); return true; }
  async function stepOut(L) { if (lifts.riding === L) { await P.until(() => lifts.riding !== L || L.ph === 'out', 240); await P.wait(0.6); } aboard = null; const i = L.at, a = toL(L.spot(i)), b = toL(L.beside(i, -1)); P.place(P.pos.x, a[1], P.pos.z); const bl = P.blocked; P.blocked = null; try { await P.go([[a[0], a[1], a[2]], [b[0], a[1], b[2]]], P.pace * 1.1); } finally { P.blocked = bl; } inLift = false; }
  /* a lift ride of his own, or with the visitor when he is leading them: he calls it, steps in, (waits for them, presses the floor,) rides, steps out */
  async function ride(L, from, to, g) {
    const lead = mode === 'lead';
    try {
      for (let n = 0; n < 3; n++) { await P.until(() => lifts.riding !== L, 90); if (await L.send(from)) break; if (n === 2) throw 0; }
      if (G.point && P.has(G.point)) P.once(G.point).catch(() => {});
      await stepIn(L, from);
      if (lead) {
        P.look = eye; if (t - lastSaid > 4) voice('After you. In you come.', true);
        const came = await P.until(() => lifts.riding === L && L.ph === 'pick', 40);
        if (!came) { await stepOut(L); L.release(); mode = 'stay'; trackOwn(); ev.push('You held the lift for the visitor but they did not step in; you have come back out of it.'); urgent = true; return false; }
        await P.wait(1.1); if (lifts.riding === L && L.ph === 'pick') { if (G.point && P.has(G.point)) P.once(G.point).catch(() => {}); L.pick(to); }
        await P.until(() => lifts.riding !== L || L.ph === 'out', 180); await stepOut(L);
      } else { await L.send(to); await stepOut(L); L.release(); }
      if (L.at !== to) { mode = 'stay'; trackOwn(); ev.push('The lift stopped on another floor than you meant (' + (L.floors[L.at].name || L.floors[L.at].label) + ').'); urgent = true; return false; }
      return alive && g === gen;
    } catch (e) { if (aboard || inLift) { try { await L.send(aboard ? L.at : from); await stepOut(L); } catch (x) {} } L.release(); inLift = false; aboard = null; return false; }
  }
  /* the visitor is on another floor and there is no way on foot: by lift to their floor */
  async function chase(L) { const fr = L.floorAt(toW(P.pos.x, P.pos.y, P.pos.z, _a).y), to = L.floorAt(player.w.y), a = toL(L.spot(fr)); if (fr === to || Math.abs(a[1] - P.pos.y) > 0.9 || Math.abs(L.floors[to].y - player.w.y) > 0.9) return;
    liftJob = true; gen++; P.halt();
    try { const w = find(P.pos.x, P.pos.y, P.pos.z, a[0], a[1], a[2], 9000); if (!w) return; await P.go(w, 2.0); for (let n = 0; n < 3; n++) { await P.until(() => lifts.riding !== L, 120); if (await L.send(fr)) break; if (n === 2) return; }
      await stepIn(L, fr); await L.send(to); await stepOut(L); L.release(); const q = toL(L.spot(L.at)); own.push([q[0], q[1], q[2], { L, from: fr, to: L.at }]); }
    catch (e) { if (aboard) { try { await L.send(L.at); await stepOut(L); } catch (x) {} } L.release(); }
    finally { liftJob = false; inLift = false; aboard = null; trail = []; catchT = t + 1; } }
  /* the visitor, whom he is walking with, takes the lift: he steps in beside them if he can reach it before the doors close;
     if not he waits by the doors, takes the next one to the floor they got out at, and finds them again */
  async function liftWith(L) {
    liftJob = true; gen++; P.halt(); trail = []; const bf = L.ph === 'come' && L.call >= 0 ? L.call : L.floorAt(player.w.y); let df = bf;
    try {
      const a = toL(L.spot(bf)); if (Math.abs(a[1] - P.pos.y) > 0.9) return;
      const w = find(P.pos.x, P.pos.y, P.pos.z, a[0], a[1], a[2], 3000); await P.go(w || [[a[0], a[1], a[2]]], 2.1);
      await P.until(() => lifts.riding !== L || L.carOpen > 0.9 || L.ph === 'close' || L.ph === 'travel', 14);
      const open = lifts.riding === L && L.at === bf && (L.ph === 'open' || L.ph === 'in' || L.ph === 'pick' || (L.ph === 'close' && L.carOpen > 0.55));
      if (open) { await stepIn(L, bf, true); await P.until(() => lifts.riding !== L || L.ph === 'out', 240); df = L.at; await P.wait(0.5); await stepOut(L); }
      else if (lifts.riding === L) { const b = toL(L.beside(bf, 1)); inLift = true; await P.go([[b[0], a[1], b[2]]]); P.turn([a[0], a[2]]).catch(() => {}); if (t - lastSaid > 3) voice('I will take the next one.', true);
        await P.until(() => lifts.riding !== L, 300); df = L.at; if (df !== bf) { for (let n = 0; n < 3; n++) { if (await L.send(bf)) break; await P.until(() => lifts.riding !== L, 120); } await stepIn(L, bf); await L.send(df); await stepOut(L); L.release(); } inLift = false;
        notes.push('The visitor took the lift before you could get in; you took the next one and caught up with them.'); }
      if (df !== bf) { let back = -1; for (let i = own.length - 1; i >= 0; i--) if (own[i][3] && own[i][3].L === L && own[i][3].from === df) { back = i; break; }
        if (back >= 0) own.length = back; else { const q = toL(L.spot(df)); own.push([q[0], q[1], q[2], { L, from: bf, to: df }]); } }
    } catch (e) { if (aboard) { try { await P.until(() => lifts.riding !== L, 240); await stepOut(L); } catch (x) {} } L.release(); }
    finally { liftJob = false; inLift = false; aboard = null; trail = []; catchT = 0; }
  }
  const trackOwn = () => { const l = own[own.length - 1]; if (!l || Math.hypot(l[0] - P.pos.x, l[2] - P.pos.z) > 0.45 || Math.abs(l[1] - P.pos.y) > 0.25) pushOwn([P.pos.x, P.pos.y, P.pos.z]); if (own.length > 600) own.splice(0, own.length - 600); };
  /* back along their own steps to the last place with a name, then on by the known ways */
  /* a way found on the spot to a place with a name: over the floor, by the stairs, or by the lift to another floor */
  function pathTo(key) { const s = spots[key]; if (!s) return null; const ty = s.y == null ? P.pos.y : s.y, L = myLift();
    if (L && Math.abs(ty - P.pos.y) > 1.2) { const fr = L.floorAt(toW(P.pos.x, P.pos.y, P.pos.z, _a).y), to = s.lift != null ? s.lift : L.floorAt(toW(s.p[0], ty, s.p[1], _a).y), a = toL(L.spot(fr)), b = toL(L.spot(to));
      if (fr !== to && Math.abs(a[1] - P.pos.y) < 0.9 && Math.abs(b[1] - ty) < 0.9) { const w1 = find(P.pos.x, P.pos.y, P.pos.z, a[0], a[1], a[2], 14000), w2 = Math.hypot(b[0] - s.p[0], b[2] - s.p[1]) < 2.2 ? [] : find(b[0], b[1], b[2], s.p[0], ty, s.p[1], 14000); if (w1 && w2) return w1.concat([{ hop: [L, fr, to] }], w2); } }
    return find(P.pos.x, P.pos.y, P.pos.z, s.p[0], ty, s.p[1], 12000); }
  function wayTo(key) { const back = []; for (const p of own.slice(0, -1).reverse()) { if (p[3]) { const q = toL(p[3].L.spot(p[3].from)); back.push([p[0], p[1], p[2]], { hop: [p[3].L, p[3].to, p[3].from] }, [q[0], q[1], q[2]]); } else back.push(p); }
    const base = cur || o.home; let more = []; if (key !== base && o.route) { const r = o.route(base, key); if (!r) return null; more = r; }
    if (base && spots[base] && (back.length || key === base)) back.push([spots[base].p[0], spots[base].y == null ? (back.length ? back[back.length - 1][1] : P.pos.y) : spots[base].y, spots[base].p[1]]);
    const tail = []; if (more.length) { let x = back.length ? back[back.length - 1][0] : P.pos.x, z = back.length ? back[back.length - 1][2] : P.pos.z, y = back.length ? back[back.length - 1][1] : P.pos.y; for (const p of more) { const bx = p[0], bz = p.length > 2 ? p[2] : p[1], n = Math.max(1, Math.ceil(Math.hypot(bx - x, bz - z) / 0.2)); for (let i = 1; i <= n; i++) { const qx = x + (bx - x) * i / n, qz = z + (bz - z) * i / n, g = p.length > 2 && i === n ? p[1] : yAt(qx, qz, y); if (g === g) y = g; tail.push([qx, y, qz]); } x = bx; z = bz; } }
    return back.concat(tail); }
  function arrive(key, led) { cur = key; own = []; mode = 'stay'; rest = null; const s = spots[key]; if (s && s.at) { P.look = new V(s.at[0], (s.y == null ? P.pos.y : s.y) + (s.lookY || 1.5), s.at[1]); P.turn(Math.atan2(s.at[0] - P.pos.x, s.at[1] - P.pos.z) + 0.45).catch(() => {}); }
    if (key === o.home && target === '#home') { P.look = null; if (o.onHome) o.onHome(); target = null; return; } target = null;
    urgent = !!led; ev.push('You have arrived at ' + key + (led ? (dP() < 4 && sameFloor() ? '; the visitor is with you.' : '; the visitor has not come along.') : '.')); }
  function goTo(key, led) { const w = wayTo(key) || pathTo(key); if (!w) return false; mode = led ? 'lead' : 'goto'; target = key; lagT = 0; walk(w, led ? P.pace * 1.05 : P.pace, () => arrive(key, led)); return true; }
  function goHome() { if (!o.home) { mode = 'stay'; return; } if (cur === o.home && !own.length && still()) { mode = 'stay'; if (o.onHome) o.onHome(); return; } if (P.seated) { standUp().then(() => { if (alive) goHome(); }); return; } const w = wayTo(o.home) || pathTo(o.home); if (!w) { mode = 'stay'; return; } mode = 'home'; target = '#home'; walk(w, P.pace, () => arrive(o.home, false)); }
  /* ---- a seat: the free one nearest the visitor; he walks to it, turns, sits; up again before anything that needs legs ---- */
  async function sitDown() { const all = (o.seats ? o.seats() : []).map((s) => { const q = toL(_a.set(s.x, s.y, s.z)), f = toL(_a.set(s.x + Math.sin(s.th), s.y, s.z + Math.cos(s.th))); return { s, x: q[0], y: q[1], z: q[2], th: Math.atan2(f[0] - q[0], f[2] - q[2]) }; }).filter((c) => Math.abs(c.y - pl.y) < 0.6 && Math.abs(c.y - P.pos.y) < 0.9 && Math.hypot(c.x - pl.x, c.z - pl.z) > (o.sitBy ? 0.08 : 0.45) && Math.hypot(c.x - pl.x, c.z - pl.z) < 4.5 && !(o.taken && o.taken(c.x, c.z)));
    /* the visitor's own table first: the seat across it from them (its front is hardly a step from theirs), then the one beside them */
    { const sb = o.sitBy ? o.sitBy() : null, r = sb ? toL(_a.set(sb.x, sb.y, sb.z)).slice() : [pl.x, pl.y, pl.z]; all.sort((a, b) => Math.hypot(a.x - r[0], a.z - r[2]) - Math.hypot(b.x - r[0], b.z - r[2])); }
    for (const c of all.slice(0, 4)) { let w = null; for (const r of [0.45, 0.7, 0.95, 1.2]) { let bd = 1e9; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; if (!clear(x, z, c.y) || Math.abs(yAt(x, z, c.y) - c.y) > 0.05 || Math.hypot(x - pl.x, z - pl.z) < 0.6) continue; const f = find(P.pos.x, P.pos.y, P.pos.z, x, c.y, z, 2500); if (f && f.length < bd) { bd = f.length; w = f; } } if (w) break; } if (!w) continue; c.from = w[w.length - 1]; w.push([c.x, c.y, c.z]); stop(); mode = 'sit'; const g = gen; trackOwn(); pushOwn([c.x, c.y, c.z]);
      try { const last = w.pop(); await P.go(w, P.pace); if (g !== gen) return; { /* the last step is into the seat itself: a sofa is solid to the walker */ const wl = P.wall, bl = P.blocked; P.wall = null; P.blocked = null; try { await P.go([last], P.pace * 0.8); } finally { P.wall = wl; P.blocked = bl; } } if (g !== gen) return; await P.turn(c.th); if (g !== gen) return; P.seated = true; seat = c.s; seatFrom = c.from; if (o.seatUse) o.seatUse(c.s, true); P.look = eye; if (c.s && c.s.drop) { sunk = c.s.drop; P.pos.y -= sunk; }   /* a soft seat gives under them too */ await P.once('Sit down'); } catch (e) {} return; }
    ev.push('There is no free seat near the visitor that you can get to.'); }
  let sunk = 0;
  async function standUp() { if (!P.seated) return; P.seated = false; if (sunk) { P.pos.y += sunk; sunk = 0; } try { await P.once('Stand up'); if (seatFrom) { const wl = P.wall, bl = P.blocked; P.wall = null; P.blocked = null; try { await P.go([seatFrom], P.pace); } finally { P.wall = wl; P.blocked = bl; } } } catch (e) {} if (seat && o.seatUse) o.seatUse(seat, false); seat = null; seatFrom = null; if (mode === 'sit') mode = 'stay'; }
  /* a clear spot about d from the visitor, tried on the side they are already on first */
  function spotBy(d, spread) { const ax = P.pos.x - pl.x, az = P.pos.z - pl.z, base = Math.atan2(ax, az); for (const da of spread) { const x = pl.x + Math.sin(base + da) * d, z = pl.z + Math.cos(base + da) * d; if (free(x, z, P.pos.y) && lineFree(P.pos.x, P.pos.z, x, z, P.pos.y)) return [x, z]; } return null; }

  /* ---- reflex: out of the way, at once ---- */
  function giveWay(why) {
    if (!canWalk || P.seated || t < yieldT) return false;
    /* to one side of the line the visitor walks on; whichever side is free, the nearer one first */
    const hx = Math.sin(player.th || 0), hz = Math.cos(player.th || 0), rx = P.pos.x - pl.x, rz = P.pos.z - pl.z, side = rx * hz - rz * hx >= 0 ? 1 : -1;
    for (const [sd, far, fwd] of [[side, 0.95, 0.15], [-side, 0.95, 0.15], [side, 0.7, 0.5], [-side, 0.7, 0.5], [side, 1.3, 0], [-side, 1.3, 0], [0, 0, 1.2]]) {
      const x = pl.x + hz * sd * far + hx * (Math.max(0.2, rx * hx + rz * hz) + fwd), z = pl.z - hx * sd * far + hz * (Math.max(0.2, rx * hx + rz * hz) + fwd);
      if (!free(x, z, P.pos.y) || !lineFree(P.pos.x, P.pos.z, x, z, P.pos.y)) continue;
      const keep = P._path ? P._path.map((p) => [p.x, p.y, p.z]) : null; if (!P._path && mode !== 'follow') trackOwn();
      P.nudge(x, z, Math.atan2(pl.x - x, pl.z - z)); yieldT = t + 1.0; if (o.ring) { o.ring.off = true; ringT = t + 1.6; }
      if (!keep && mode !== 'follow') { pushOwn([x, P.pos.y, z]); }
      if (t - sorryT > 14 && Math.random() < 0.6 && !thinking && t - lastSaid > 3) { sorryT = t; const line = why === 'pass' ? ['Sorry, go ahead.', 'After you.', 'Oh, excuse me.'][Math.floor(Math.random() * 3)] : ['Oh, sorry.', 'Excuse me.'][Math.floor(Math.random() * 2)]; voice(line, true); }
      if (t - bumpT > 20) { bumpT = t; notes.push(why === 'pass' ? 'The visitor walked right up against you to get past; you stepped out of their way.' : 'You were standing in the way; you moved aside.'); }
      return true; }
    /* nowhere to step: at least stop being solid, as people squeeze past each other */
    if (o.ring) { o.ring.off = true; ringT = t + 1.6; } yieldT = t + 0.6; return false;
  }
  let ringT = 0, coming = false;
  /* is this a doorway or a passage, where nobody should stand about? two walls opposite each other within a step */
  /* an opening in a wall: something solid on both sides within w, and the wall thin (open again a metre before and behind it); a passage under 1.6 m wide counts whatever its length */
  const tall = (x, z, y) => { if (!places) return false; toW(x, y, z, _a); const wx = _a.x, wy = _a.y, wz = _a.z; return places.solid(wx, wy + 1.7, wz) && places.solid(wx, wy + 1.0, wz) && places.solid(wx, wy + 0.3, wz); };
  const gap = (x, z, y) => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4, ax = Math.sin(a), az = Math.cos(a); for (const w of [0.55, 0.8, 1.15, 1.5]) { if (!tall(x + ax * w, z + az * w, y) || !tall(x - ax * w, z - az * w, y)) continue; if (w <= 0.8) return true; let n = 0; for (const e of [1, -1]) for (const sd of [1, -1]) if (!tall(x + ax * w * e + az * sd, z + az * w * e - ax * sd, y)) n++; if (n >= 3) return true; break; } } return false; };
  const steps = (x, z, y) => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, g = yAt(x + Math.sin(a) * 0.7, z + Math.cos(a) * 0.7, y); if (g === g && Math.abs(g - y) > 0.12) return true; } return false; };
  const landing = (x, z, y) => { toW(x, y, z, _a); const wx = _a.x, wy = _a.y, wz = _a.z; for (const L of lifts.list) if (L.floorNear(wx, wy, wz) >= 0) return true; return false; };
  const narrow = (x, z, y) => gap(x, z, y) || gap(x + 0.45, z, y) || gap(x - 0.45, z, y) || gap(x, z + 0.45, y) || gap(x, z - 0.45, y) || steps(x, z, y) || landing(x, z, y);
  const atSpot = () => { for (const k in spots) { const q = spots[k]; if (Math.hypot(q.p[0] - P.pos.x, q.p[1] - P.pos.z) < 0.5 && (q.y == null || Math.abs(q.y - P.pos.y) < 0.6)) return true; } return false; };
  /* the nearest good place to stand instead; walking with the visitor, the one nearest them (through the door after them, not back the way they came) */
  /* walking with the visitor: a good place to stand near them (up the rest of the stair, through the door after them), and the way to it */
  function besideVisitor() { let best = null, bd = 1e9; for (const r of [1.3, 1.9, 2.5]) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = pl.x + Math.sin(a) * r, z = pl.z + Math.cos(a) * r, g = yAt(x, z, pl.y); if (g !== g || Math.abs(g - pl.y) > 0.05 || !clear(x, z, g) || narrow(x, z, g)) continue; const sc = Math.hypot(x - P.pos.x, z - P.pos.z) + Math.abs(g - P.pos.y) * 2; if (sc < bd) { bd = sc; best = [x, g, z]; } }
    return best ? find(P.pos.x, P.pos.y, P.pos.z, best[0], best[1], best[2], 5000) : null; }
  function clearOf() { let best = null, bd = 1e9; for (const r of [1.1, 1.7, 2.3, 3.0]) { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.atan2(P.pos.x - pl.x, P.pos.z - pl.z), x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r, dp = Math.hypot(x - pl.x, z - pl.z); if (dp > 1.0 && free(x, z, P.pos.y) && lineFree(P.pos.x, P.pos.z, x, z, P.pos.y) && !narrow(x, z, P.pos.y)) { const sc = mode === 'follow' ? dp + r * 0.3 : r; if (sc < bd) { bd = sc; best = [x, z]; } } } if (best && mode !== 'follow') break; } return best; }

  /* ---- speaking ---- */
  function voice(text, aside) { lastSaid = t; said = true; bar.line(o.show, text); const was = P.loop; if (o.talkLoops !== false && P.has('Talk') && !P.seated && (was === 'idle' || was === 'talk' || was === 'talk2')) P.loop = Math.random() < 0.5 && P.has('Talk with gestures') ? 'talk2' : 'talk'; P.talking = true;
    return aloud(o.show, text, !!o.woman).then(() => { P.talking = false; if (P.loop === 'talk' || P.loop === 'talk2') P.loop = 'idle'; lastSaid = t; }); }

  /* ---- the mind ---- */
  const doing = () => (P.seated ? 'sitting down' : aboard ? 'in the lift' : mode === 'sit' ? 'walking to a seat' : mode === 'follow' ? 'following the visitor' : mode === 'lead' ? 'leading the visitor to ' + target : mode === 'goto' ? 'walking to ' + target : mode === 'home' ? 'walking back to your usual place' : o.doing ? o.doing() : 'standing');
  const whereAmI = () => (cur && !own.length ? 'at ' + cur : cur && own.length < 8 ? 'near ' + cur : o.where ? o.where() : 'away from your usual place');
  async function think() {
    if (thinking || !ev.length) return; thinking = true; urgent = false; lastCall = t; const what = (notes.length ? '(Before this: ' + notes.splice(0).slice(-3).join(' ') + ') ' : '') + ev.splice(0).join(' '), asked = /says to you/.test(what);
    try {
      if (!m) { m = mind(card); }
      const mem = REMEMBER.get(o.id), u = Object.assign({ time: o.time ? o.time() : '', you_are: doing() + ', ' + whereAmI(), visitor: here() || mode === 'follow' ? { metres_away: +dP().toFixed(1), same_floor: sameFloor(), is: player.seated ? 'sitting' : player.v > 0.3 ? 'walking' : 'standing' } : 'not here' }, o.see ? o.see() : {}, mem && !spoke ? { earlier_today_with_this_visitor: mem } : {}, { happening: what });
      if (asked) { /* at once, before any answer comes: eyes on them, a turn of the shoulders, the dots under the name */ P.look = eye; if (canWalk && still() && !P.seated) P.turn([pl.x, pl.z]).catch(() => {}); caption(o.show, '\u2026', 8); }
      let d = await m.think(u, asked); if (!alive) return;
      for (let n = 0; !d && n < (asked ? 8 : 1) && (brain.why === 'cap' || brain.why === 'bad' || brain.why === 'limit' || brain.why === 'off'); n++) { /* too many at once, or told to wait: a breath, then again */ const w0 = t; while (alive && (t - w0 < (brain.why === 'bad' ? 0.5 : 2) || (!brain.room(asked) && brain.on && t - w0 < 70))) { if (asked && brain.wait > 1.5) caption(o.show, '\u2026 one moment (' + Math.ceil(brain.wait) + ' s)', 3); await new Promise((r) => setTimeout(r, 250)); } if (!alive || !brain.on) break; if (asked) caption(o.show, '\u2026', 8); d = await m.think(u, asked); }
      if (!alive) return;
      if (!d) { if (brain.why === 'error' || brain.why === 'key' || !brain.on) failed = true; if (asked) caption('', noAnswer(), brain.badKey ? 7 : 3); return; }
      spoke = true; idleN = asked ? 0 : idleN; apply(d);
    } finally { thinking = false; }
  }
  function apply(d) {
    if (d.gesture && G[d.gesture] && !P.seated) P.once(G[d.gesture]).catch(() => {});
    const a = d.action;
    if (a && o.extra && o.extra[a]) o.extra[a].run(d.target);
    else if (a === 'sit_down' && acts.sit_down) { if (!P.seated && mode !== 'sit') sitDown().catch(() => {}); }
    else if (a === 'stand_up') standUp();
    else if (a && canWalk && P.seated && a !== 'stay') { standUp().then(() => { if (alive) apply({ action: a, target: d.target, keep: true }); }); }
    else if (a && canWalk && (inLift || liftJob)) { /* in or at the lift: that is seen through first, then this */ if (a !== 'follow_visitor') later = { action: a, target: d.target, keep: true }; }
    else if (a && canWalk) {
      if (a === 'stay') { stop(); if (mode === 'follow') trackOwn(); mode = 'stay'; }
      else if (a === 'follow_visitor') { if (mode !== 'follow') { stop(); mode = 'follow'; trail = [[pl.x, pl.y, pl.z]]; if (!lineFree(P.pos.x, P.pos.z, pl.x, pl.z, P.pos.y) && Math.abs(P.pos.y - pl.y) < 0.5) { /* not in plain sight of each other: by the known ways as near as they go, then straight */ } } }
      else if (a === 'go_to' || a === 'lead_visitor') { if (d.target) { stop(); if (!goTo(d.target, a === 'lead_visitor')) ev.push('You do not know the way to ' + d.target + ' from here.'); } }
      else if (a === 'come_closer') { stop(); const s = spotBy(1.35, [0, 0.5, -0.5, 1, -1]); if (s && dP() > 1.6) { mode = 'stay'; trackOwn(); pushOwn([s[0], P.pos.y, s[1]]); walk(dense([s]), P.pace, () => { P.look = eye; P.turn([pl.x, pl.z]).catch(() => {}); }); } }
      else if (a === 'back_off') { stop(); const s = spotBy(Math.max(2.2, dP() + 1), [0, 0.4, -0.4, 0.9, -0.9]); if (s) { mode = 'stay'; trackOwn(); pushOwn([s[0], P.pos.y, s[1]]); P.go(dense([s]), 0.9, true).then(() => {}, () => {}); } }
      else if (a === 'step_aside') { yieldT = 0; giveWay('ask'); }
      else if (a === 'go_back_to_work') { stop(); goHome(); }
    }
    const f = d.face || (d.say ? 'visitor' : null);
    if (f === 'visitor') { P.look = eye; if (canWalk && still() && !P.seated && mode !== 'follow') P.turn([pl.x, pl.z]).catch(() => {}); }
    else if (f && spots[f] && spots[f].at) { const s = spots[f]; P.look = new V(s.at[0], (s.y == null ? P.pos.y : s.y) + (s.lookY || 1.5), s.at[1]); if (canWalk && still() && !P.seated) P.turn(Math.atan2(s.at[0] - P.pos.x, s.at[1] - P.pos.z) + (d.gesture === 'point' ? 0.45 : 0)).catch(() => {}); }
    if (d.say) voice(d.say); else if (!d.keep) caption('', '', 0.01);
  }

  const api = {
    get mode() { return mode; }, get cur() { return cur; }, get thinking() { return thinking; }, get minded() { return sessionOn; }, get failed() { return failed; }, ev, show: o.show, name: o.show,
    /* the visitor's words reach them */
    hear(text) { lastHeard = t; idleN = 0; if (!brain.on || brain.badKey) { caption('', noAnswer(), brain.badKey ? 7 : 3); return; } /* spoken to while his mind was quiet (a key just put right, a pause over): it wakes */ if (!sessionOn && brain.ready) api.begin(); urgent = true; if (o.onHear) o.onHear(text); ev.push('The visitor says to you: "' + String(text).replace(/"/g, "'") + '"'); },
    tell(what) { ev.push(what); urgent = true; }, note(what) { notes.push(what); },
    /* a visit begins: from now until end() the mind is asked. first: what has just happened, or nothing for those who never speak first */
    begin(first) { urgent = true; sessionOn = true; failed = false; said = false; spoke = false; idleN = 0; idleT = 45 + Math.random() * 25; wasHere = true; goneT = 0; ev.length = 0; if (first) ev.push(first); },
    end() { if (!sessionOn) return; sessionOn = false; const l = bar.lines.filter((x) => x.me || x.name.toLowerCase() === o.show.toLowerCase()).slice(-6).map((x) => (x.me ? 'Visitor: ' : 'You: ') + x.text).join(' | '); if (l && said) REMEMBER.set(o.id, l.slice(0, 700)); if (m) m.forget(); ev.length = 0; },
    goHome, giveWay, stop() { stop(); if (mode !== 'sit') mode = 'stay'; },
    /* of their own accord, with no thought spent: go with the visitor; take the seat nearest them; get up */
    follow() { if (P.seated) { standUp().then(() => { if (alive) api.follow(); }); return; } if (mode !== 'follow') { stop(); mode = 'follow'; trail = [[pl.x, pl.y, pl.z]]; } },
    sit() { if (!acts.sit_down || P.seated || mode === 'sit') return; sitDown().catch(() => {}); }, stand() { return standUp(); },
    /* called by name: they turn to him and walk over, then stand with him (no thought spent) */
    come() { lastHeard = t; P.look = eye; if (!canWalk) { return 'Yes?'; } if (P.seated) { standUp().then(() => { if (alive) api.come(); }); return 'Coming.'; } if (mode === 'follow') return 'Right here.';
      if (dP() < 1.9 && sameFloor()) { if (still()) P.turn([pl.x, pl.z]).catch(() => {}); return 'Yes?'; }
      const w = besideVisitor(); if (w && w.length) { stop(); mode = 'stay'; trackOwn(); for (const q of w) pushOwn(q); trail = []; P.go(w, P.pace * 1.2).then(() => { if (alive) { P.look = eye; P.turn([pl.x, pl.z]).catch(() => {}); } }, () => {}); return 'Coming.'; }
      coming = true; stop(); mode = 'follow'; trail = [[pl.x, pl.y, pl.z]]; return 'Coming.'; },
    tick(dt) {
      if (!alive) return; t += dt;
      if (coming && (mode !== 'follow' || (dP() < 3.4 && sameFloor() && still()))) { if (mode === 'follow') { stop(); trackOwn(); mode = 'stay'; P.look = eye; P.turn([pl.x, pl.z]).catch(() => {}); } coming = false; }
      tags.body(o.show, P, o.host, { role: o.role != null ? o.role : /manager/i.test(card.job || '') ? 'Manager' : /reception/i.test(card.job || '') ? 'Reception' : '', who: api, come: api.come, where: o.whereTag });
      if (o.ring && ringT && t > ringT && (dP() > 0.62 || !sameFloor())) { o.ring.off = false; ringT = 0; }
      const d = dP(), sf = sameFloor(), on = player.on;
      /* reflexes */
      if (later && !inLift && !liftJob) { const d0 = later; later = null; apply(d0); }
      if (aboard && !P._path) { const q = toL(aboard.inside(1)); P.pos.set(q[0], q[1], q[2]); }
      if (canWalk && on && sf && !P.seated && !player.seated && !inLift) {
        if (d < 0.7 || (d < 0.95 && player.v > 0.5 && (P.pos.x - pl.x) * Math.sin(player.th || 0) + (P.pos.z - pl.z) * Math.cos(player.th || 0) > d * 0.55)) { if (!P._nudge) giveWay('pass'); }
        checkT -= dt; if (checkT <= 0) { checkT = 0.5; if (still() && mode !== 'home' && mode !== 'sit' && !inLift && !liftJob && d < 8 && !atSpot() && narrow(P.pos.x, P.pos.z, P.pos.y)) { const w = mode === 'follow' ? besideVisitor() : null; if (w) { trackOwn(); for (const q of w) pushOwn(q); trail = []; P.go(w, P.pace).then(() => {}, () => {}); } const s = w ? null : clearOf(); if (s) { trackOwn(); pushOwn([s[0], P.pos.y, s[1]]); P.go(dense([s]), P.pace).then(() => {}, () => {});  } } }
        /* an arm's length when face to face and talking */
        if (still() && d < 1.05 && d >= 0.7 && t - lastHeard < 12 && player.v < 0.2 && t > yieldT) { const s = spotBy(1.4, [0, 0.5, -0.5, 1, -1]); if (s) { trackOwn(); pushOwn([s[0], P.pos.y, s[1]]); P.nudge(s[0], s[1], Math.atan2(pl.x - s[0], pl.z - s[1])); yieldT = t + 2; } }
      }
      /* the people who work here keep clear of each other as well: standing where a colleague has come to work, he takes a step
         off to the side that is free (o.others: those colleagues) */
      if (o.others && canWalk && !P.seated && !inLift && !aboard && !P._path && !P._nudge && t > yieldT) for (const Q of o.others()) { if (!Q || !Q.pos || Math.abs(Q.pos.y - P.pos.y) > 0.6) continue; const ax = P.pos.x - Q.pos.x, az = P.pos.z - Q.pos.z, dq = Math.hypot(ax, az); if (dq > 0.95) continue;
        const base = dq > 0.05 ? Math.atan2(ax, az) : P.th + Math.PI; let done = false; for (const far of [1.15, 1.5]) { for (const da of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2]) { const x = Q.pos.x + Math.sin(base + da) * far, z = Q.pos.z + Math.cos(base + da) * far; if (!free(x, z, P.pos.y) || !lineFree(P.pos.x, P.pos.z, x, z, P.pos.y) || (on && sf && Math.hypot(x - pl.x, z - pl.z) < 0.8)) continue; if (mode !== 'follow') { trackOwn(); pushOwn([x, P.pos.y, z]); } P.nudge(x, z, P.th); done = true; break; } if (done) break; } yieldT = t + 1.5; break; }
      if (P._path && (P._stuck || 0) > 1.4 && t > passT && mode !== 'follow' && !inLift) { passT = t + 2.5; P._stuck = 0; if (o.ring) { o.ring.off = true; ringT = t + 2.6; } if (t - sorryT > 10 && !thinking && t - lastSaid > 3) { sorryT = t; voice('Excuse me.', true); } }
      /* the visitor's footsteps, while going with them */
      if (mode === 'follow' && on && !liftJob && lifts.riding && (lifts.riding.ph === 'come' || lifts.riding.ph === 'open' || lifts.riding.ph === 'in' || lifts.riding.ph === 'pick') && d < 9 && sf) liftWith(lifts.riding).catch((e) => console.error(e));
      if (mode === 'follow' && on && !liftJob && player.mode !== 'lift') {
        /* out of sight and no footsteps to go by (they went on ahead, or he came by the next lift): a way to them is found */
        if (!P._path && !trail.length || (!P._path && trail.length < 2 && d > 2.6 && t > catchT)) { catchT = t + 2; if (d > 2.6 || !sf) { const w = find(P.pos.x, P.pos.y, P.pos.z, pl.x, pl.y, pl.z, 9000); if (w && w.length > 1) { w.pop(); for (const q of w) pushOwn(q); P._path = w.map((q) => new V(q[0], q[1], q[2])); P._speed = 2.0; P._keep = false; } else if (!w) { catchT = t + 6; if (Math.abs(pl.y - P.pos.y) > 1.2) { const L = myLift(); if (L && lifts.riding !== L) chase(L).catch((e) => console.error(e)); } } } trail = [[pl.x, pl.y, pl.z]]; }
        const l = trail[trail.length - 1]; if (!l || Math.hypot(l[0] - pl.x, l[2] - pl.z) > 0.4 || Math.abs(l[1] - pl.y) > 0.3) { trail.push([pl.x, pl.y, pl.z]); }
        /* hand over each footstep once the visitor is more than an arm's length past it */
        while (trail.length && (Math.hypot(trail[0][0] - pl.x, trail[0][2] - pl.z) > 1.35 || Math.abs(trail[0][1] - pl.y) > 0.8 || trail.length > 4)) { const p = trail.shift(); if (!P._path) { P._path = []; P._speed = P.pace; P._keep = false; if (P._res) { const r = P._res; P._res = null; r[1](new Error('x')); } } P._path.push(new V(p[0], p[1], p[2])); pushOwn(p); }
        if (P._path) { let left = 0, q = P.pos; for (const p of P._path) { left += Math.hypot(p.x - q.x, p.z - q.z); q = p; } P._speed = Math.max(P.pace * 0.9, Math.min(2.5, Math.max(player.v, left > 3 ? 2.2 : 0) + (left > 2 ? 0.5 : 0.1))); if (P._path.length > 80) { /* left far behind: the middle of the way is let go of */ P._path.splice(0, P._path.length - 80); } }
        else if (t - lastHeard > 1.5 && still()) { P.look = eye; }
        if (own.length > 600) own.splice(0, own.length - 600);
      }
      /* leading: not too far ahead */
      if (mode === 'lead' && on && !inLift) {
        const d3 = Math.hypot(d, P.pos.y - pl.y);
        if (P._path && !rest && d3 > 6) { lagT += dt; if (lagT > 0.6) { rest = P._path.map((p) => [p.x, p.y, p.z]).concat(plan || []); gen++; P.halt(); P.look = eye; P.turn([pl.x, pl.z]).catch(() => {}); if (G.wave && P.has(G.wave) && Math.random() < 0.5) P.once(G.wave).catch(() => {}); lagT = 0; } }
        else if (rest) { lagT += dt; if (d3 < 3.6) { const r = rest, key = target; rest = null; lagT = 0; walk(r, P.pace * 1.05, () => arrive(key, true)); } else if (lagT > 22) { rest = null; mode = 'stay'; trackOwn(); ev.push('You were leading the visitor to ' + target + ' but they have not followed; you have stopped on the way.'); } }
        else lagT = 0;
      }
      if (!canWalk || mode === 'stay') { if (canWalk && !P._path && !P._nudge) trackOwn(); }
      /* a refused key: the talk line still comes up beside him, to say why nobody answers */
      if (!sessionOn && brain.badKey && on && sf && d < 2.6) { toW(P.pos.x, P.pos.y, P.pos.z, _a); bar.offer(api, d, _a.x, _a.z); }
      /* what the mind should hear of */
      if (sessionOn) {
        const h = here() || mode === 'follow';
        if (h !== wasHere) { wasHere = h; if (!h) { goneT = t; notes.push('The visitor walked out.'); } else if (t - goneT > 45 && !o.quiet) { ev.push('The visitor has come back in.'); urgent = true; } else notes.push('The visitor came back in.'); }
        if (brain.idle && !o.quiet && h && !ev.length && !thinking && t - lastSaid > idleT && t - lastHeard > idleT && t - lastCall > idleT && idleN < 1 && still() && mode === 'stay') { idleN++; idleT = 50 + Math.random() * 30; ev.push('Nothing has happened for a little while. Do something of your own if you feel like it, or just carry on; there is no need to speak.'); }
        if (ev.length && !thinking && brain.on && !failed && (urgent || t - lastCall > 12) && (brain.room(/says to you/.test(ev.join(' '))) || /says to you/.test(ev.join(' ')))) think().catch((e) => console.error(e));
        if (brain.on && on && sf && (brain.badKey ? d < 2.6 : d < 4.2 && h)) { const b = P.seated ? 0.55 : 0; toW(P.pos.x - Math.sin(P.th) * b, P.pos.y, P.pos.z - Math.cos(P.th) * b, _a); bar.offer(api, d, _a.x, _a.z); }
      }
      /* alone, or between thoughts: a glance about, never a statue */
      glanceT -= dt; if (glanceT <= 0 && still() && !P.talking && !thinking) { glanceT = 4 + Math.random() * 7; const r = Math.random(), ks = Object.keys(spots);
        if (on && sf && d < 5 && r < 0.6) P.look = eye; else if (ks.length && r < 0.85) { const s = spots[ks[Math.floor(Math.random() * ks.length)]]; if (s.at) P.look = new V(s.at[0], (s.y == null ? P.pos.y : s.y) + (s.lookY || 1.5), s.at[1]); } else P.look = null; }
    },
    dispose() { alive = false; api.end(); if (o.ring) o.ring.off = false; if (seat && o.seatUse) o.seatUse(seat, false); const L = myLift(); if (L && (inLift || aboard)) L.release(); },
    spots, find, clear, dbg: { gap, steps, landing, clear, free, yAt, narrow, sitDown, besideVisitor, pl }, bad: () => narrow(P.pos.x, P.pos.z, P.pos.y), get seated() { return P.seated; }, get inLift() { return inLift || liftJob; }
  };
  return api;
}
