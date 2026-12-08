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
import { brain, mind, speak as aloud, caption, bar } from './brain.js';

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
  go_back_to_work: 'return to your usual place'
};

export function embody(o) {
  const P = o.P, host = o.host, pl = o.pl, eye = o.eye, player = o.player, spots = o.spots || {}, places = window.MCW && MCW.places;
  const canWalk = o.walk !== false, G = o.gestures || { wave: 'Wave', point: 'Point' };
  const acts = {}; if (canWalk) for (const k in ACTS) { if ((k === 'go_to' || k === 'lead_visitor') && !Object.keys(spots).length) continue; acts[k] = ACTS[k]; } else acts.stay = 'carry on where you are';
  for (const k in o.extra || {}) acts[k] = o.extra[k].say;
  const card = Object.assign({}, o.card, { spots: Object.fromEntries(Object.keys(spots).map((k) => [k, spots[k].what])), gestures: Object.keys(G).filter((g) => P.has(G[g])).concat(P.has('Talk with gestures') ? ['talk_with_hands'] : []), actions: acts });
  let m = null, alive = true, t = 0, mode = 'stay', cur = o.home || null, gen = 0, thinking = false, lastSaid = -99, lastHeard = -99, spoke = false, quietT = 0, idleN = 0, idleT = 12 + Math.random() * 10;
  let own = [], trail = [], lagT = 0, rest = null, target = null, yieldT = 0, sorryT = -99, bumpT = -99, nearT = -99, wasNear = false, wasHere = false, goneT = 0, checkT = 0, glanceT = 4, sessionOn = false, failed = false, said = false;
  const ev = [], notes = []; let lastCall = -99, urgent = false;

  /* ---- the ground under them: all through the world's own floor and wall tests, so any floor of any place will do ---- */
  const toW = (x, y, z, out) => host.localToWorld(out.set(x, y, z));
  const yAt = (x, z, y) => { if (!places) return y; toW(x, y, z, _a); const wy = _a.y; let g = places.ground(_a.x, _a.z, wy); if (g !== g) g = places.ground(_a.x, _a.z, wy + 0.4); if (g !== g) g = places.ground(_a.x, _a.z, wy - 0.4); return g === g ? y + (g - wy) : NaN; };
  const free = (x, z, y) => { if (!places) return true; toW(x, y, z, _a); const g = places.ground(_a.x, _a.z, _a.y); if (g !== g) return false; return !places.hit(_a.x, _a.z, g, 1); };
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
  function walk(pts, speed, done) { const g = ++gen; if (!pts.length) { if (done) done(); return; } P.look = null; P.go(pts, speed).then(() => { if (alive && g === gen && done) done(); }, () => {}); }
  function stop() { gen++; if (P._path) P.halt(); rest = null; }
  const trackOwn = () => { const l = own[own.length - 1]; if (!l || Math.hypot(l[0] - P.pos.x, l[2] - P.pos.z) > 0.45 || Math.abs(l[1] - P.pos.y) > 0.25) pushOwn([P.pos.x, P.pos.y, P.pos.z]); if (own.length > 600) own.splice(0, own.length - 600); };
  /* back along their own steps to the last place with a name, then on by the known ways */
  function wayTo(key) { const back = own.slice(0, -1).reverse(), base = cur || o.home; let more = []; if (key !== base && o.route) { const r = o.route(base, key); if (!r) return null; more = r; }
    if (base && spots[base] && (back.length || key === base)) back.push([spots[base].p[0], spots[base].y == null ? (back.length ? back[back.length - 1][1] : P.pos.y) : spots[base].y, spots[base].p[1]]);
    const tail = []; if (more.length) { let x = back.length ? back[back.length - 1][0] : P.pos.x, z = back.length ? back[back.length - 1][2] : P.pos.z, y = back.length ? back[back.length - 1][1] : P.pos.y; for (const p of more) { const bx = p[0], bz = p.length > 2 ? p[2] : p[1], n = Math.max(1, Math.ceil(Math.hypot(bx - x, bz - z) / 0.2)); for (let i = 1; i <= n; i++) { const qx = x + (bx - x) * i / n, qz = z + (bz - z) * i / n, g = p.length > 2 && i === n ? p[1] : yAt(qx, qz, y); if (g === g) y = g; tail.push([qx, y, qz]); } x = bx; z = bz; } }
    return back.concat(tail); }
  function arrive(key, led) { cur = key; own = []; mode = 'stay'; rest = null; const s = spots[key]; if (s && s.at) { P.look = new V(s.at[0], (s.y == null ? P.pos.y : s.y) + (s.lookY || 1.5), s.at[1]); P.turn(Math.atan2(s.at[0] - P.pos.x, s.at[1] - P.pos.z) + 0.45).catch(() => {}); }
    if (key === o.home && target === '#home') { P.look = null; if (o.onHome) o.onHome(); target = null; return; } target = null;
    urgent = !!led; ev.push('You have arrived at ' + key + (led ? (dP() < 4 && sameFloor() ? '; the visitor is with you.' : '; the visitor has not come along.') : '.')); }
  function goTo(key, led) { const w = wayTo(key); if (!w) return false; mode = led ? 'lead' : 'goto'; target = key; lagT = 0; walk(w, led ? P.pace * 1.05 : P.pace, () => arrive(key, led)); return true; }
  function goHome() { if (!o.home) { mode = 'stay'; return; } if (cur === o.home && !own.length && still()) { mode = 'stay'; if (o.onHome) o.onHome(); return; } const w = wayTo(o.home); mode = 'home'; target = '#home'; walk(w || [], P.pace, () => arrive(o.home, false)); }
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
  let ringT = 0;
  /* is this a doorway or a passage, where nobody should stand about? two walls opposite each other within a step */
  const narrow = (x, z, y) => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4, sx = Math.sin(a) * 0.8, sz = Math.cos(a) * 0.8; if (!free(x + sx, z + sz, y) && !free(x - sx, z - sz, y)) return true; } return false; };
  function clearOf() { for (const r of [1.1, 1.7, 2.3]) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.atan2(P.pos.x - pl.x, P.pos.z - pl.z), x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r; if (free(x, z, P.pos.y) && !narrow(x, z, P.pos.y) && lineFree(P.pos.x, P.pos.z, x, z, P.pos.y) && Math.hypot(x - pl.x, z - pl.z) > 1.0) return [x, z]; } return null; }

  /* ---- speaking ---- */
  function voice(text, aside) { lastSaid = t; said = true; bar.line(o.show, text); const was = P.loop; if (o.talkLoops !== false && P.has('Talk') && !P.seated && (was === 'idle' || was === 'talk' || was === 'talk2')) P.loop = Math.random() < 0.5 && P.has('Talk with gestures') ? 'talk2' : 'talk'; P.talking = true;
    return aloud(o.show, text, !!o.woman).then(() => { P.talking = false; if (P.loop === 'talk' || P.loop === 'talk2') P.loop = 'idle'; lastSaid = t; }); }

  /* ---- the mind ---- */
  const doing = () => (mode === 'follow' ? 'following the visitor' : mode === 'lead' ? 'leading the visitor to ' + target : mode === 'goto' ? 'walking to ' + target : mode === 'home' ? 'walking back to your usual place' : o.doing ? o.doing() : 'standing');
  const whereAmI = () => (cur && !own.length ? 'at ' + cur : cur && own.length < 8 ? 'near ' + cur : o.where ? o.where() : 'away from your usual place');
  async function think() {
    if (thinking || !ev.length) return; thinking = true; urgent = false; lastCall = t; const what = (notes.length ? '(Before this: ' + notes.splice(0).slice(-3).join(' ') + ') ' : '') + ev.splice(0).join(' '), asked = /says to you/.test(what);
    try {
      if (!m) { m = mind(card); }
      const mem = REMEMBER.get(o.id), u = Object.assign({ time: o.time ? o.time() : '', you_are: doing() + ', ' + whereAmI(), visitor: here() || mode === 'follow' ? { metres_away: +dP().toFixed(1), same_floor: sameFloor(), is: player.seated ? 'sitting' : player.v > 0.3 ? 'walking' : 'standing' } : 'not here' }, o.see ? o.see() : {}, mem && !spoke ? { earlier_today_with_this_visitor: mem } : {}, { happening: what });
      if (asked) { /* at once, before any answer comes: eyes on them, a turn of the shoulders, the dots under the name */ P.look = eye; if (canWalk && still() && !P.seated) P.turn([pl.x, pl.z]).catch(() => {}); caption(o.show, '\u2026', 8); }
      let d = await m.think(u); if (!alive) return;
      for (let n = 0; !d && n < (asked ? 8 : 1) && (brain.why === 'cap' || brain.why === 'bad' || brain.why === 'limit' || brain.why === 'off'); n++) { /* too many at once, or told to wait: a breath, then again */ const w0 = t; while (alive && (t - w0 < (brain.why === 'bad' ? 0.5 : 4) || (!brain.ready && brain.on && t - w0 < 70))) await new Promise((r) => setTimeout(r, 250)); if (!alive || !brain.on) break; if (asked) caption(o.show, '\u2026', 8); d = await m.think(u); }
      if (!alive) return;
      if (!d) { if (brain.why === 'error' || !brain.on) failed = true; if (asked) caption('', 'No answer just now.', 3); return; }
      spoke = true; idleN = asked ? 0 : idleN; apply(d);
    } finally { thinking = false; }
  }
  function apply(d) {
    if (d.gesture && G[d.gesture] && !P.seated) P.once(G[d.gesture]).catch(() => {});
    const a = d.action;
    if (a && o.extra && o.extra[a]) o.extra[a].run(d.target);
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
    if (d.say) voice(d.say); else caption('', '', 0.01);
  }

  const api = {
    get mode() { return mode; }, get cur() { return cur; }, get thinking() { return thinking; }, get minded() { return sessionOn; }, get failed() { return failed; }, ev, show: o.show, name: o.show,
    /* the visitor's words reach them */
    hear(text) { lastHeard = t; idleN = 0; if (!brain.on) { caption('', 'No answer just now.', 3); return; } urgent = true; if (o.onHear) o.onHear(text); ev.push('The visitor says to you: "' + String(text).replace(/"/g, "'") + '"'); },
    tell(what) { ev.push(what); urgent = true; }, note(what) { notes.push(what); },
    /* a visit begins: from now until end() the mind is asked. first: what has just happened, or nothing for those who never speak first */
    begin(first) { urgent = true; sessionOn = true; failed = false; said = false; spoke = false; idleN = 0; idleT = 45 + Math.random() * 25; wasHere = true; goneT = 0; ev.length = 0; if (first) ev.push(first); },
    end() { if (!sessionOn) return; sessionOn = false; const l = bar.lines.filter((x) => x.me || x.name.toLowerCase() === o.show.toLowerCase()).slice(-6).map((x) => (x.me ? 'Visitor: ' : 'You: ') + x.text).join(' | '); if (l && said) REMEMBER.set(o.id, l.slice(0, 700)); if (m) m.forget(); ev.length = 0; },
    goHome, giveWay, stop() { stop(); mode = 'stay'; },
    tick(dt) {
      if (!alive) return; t += dt;
      if (o.ring && ringT && t > ringT && (dP() > 0.62 || !sameFloor())) { o.ring.off = false; ringT = 0; }
      const d = dP(), sf = sameFloor(), on = player.on;
      /* reflexes */
      if (canWalk && on && sf && !P.seated && !player.seated) {
        if (d < 0.7 || (d < 0.95 && player.v > 0.5 && (P.pos.x - pl.x) * Math.sin(player.th || 0) + (P.pos.z - pl.z) * Math.cos(player.th || 0) > d * 0.55)) { if (!P._nudge) giveWay('pass'); }
        checkT -= dt; if (checkT <= 0) { checkT = 0.5; if (still() && mode !== 'home' && d < 6 && narrow(P.pos.x, P.pos.z, P.pos.y)) { const s = clearOf(); if (s) { trackOwn(); pushOwn([s[0], P.pos.y, s[1]]); P.go(dense([s]), P.pace).then(() => {}, () => {});  } } }
        /* an arm's length when face to face and talking */
        if (still() && d < 1.05 && d >= 0.7 && t - lastHeard < 12 && player.v < 0.2 && t > yieldT) { const s = spotBy(1.4, [0, 0.5, -0.5, 1, -1]); if (s) { trackOwn(); pushOwn([s[0], P.pos.y, s[1]]); P.nudge(s[0], s[1], Math.atan2(pl.x - s[0], pl.z - s[1])); yieldT = t + 2; } }
      }
      if (P._path && (P._stuck || 0) > 1.4 && t > passT && mode !== 'follow') { passT = t + 2.5; P._stuck = 0; if (o.ring) { o.ring.off = true; ringT = t + 2.6; } if (t - sorryT > 10 && !thinking && t - lastSaid > 3) { sorryT = t; voice('Excuse me.', true); } }
      /* the visitor's footsteps, while going with them */
      if (mode === 'follow' && on) {
        const l = trail[trail.length - 1]; if (!l || Math.hypot(l[0] - pl.x, l[2] - pl.z) > 0.4 || Math.abs(l[1] - pl.y) > 0.3) { trail.push([pl.x, pl.y, pl.z]); }
        /* hand over each footstep once the visitor is more than an arm's length past it */
        while (trail.length && (Math.hypot(trail[0][0] - pl.x, trail[0][2] - pl.z) > 1.35 || Math.abs(trail[0][1] - pl.y) > 0.8 || trail.length > 4)) { const p = trail.shift(); if (!P._path) { P._path = []; P._speed = P.pace; P._keep = false; if (P._res) { const r = P._res; P._res = null; r[1](new Error('x')); } } P._path.push(new V(p[0], p[1], p[2])); pushOwn(p); }
        if (P._path) { let left = 0, q = P.pos; for (const p of P._path) { left += Math.hypot(p.x - q.x, p.z - q.z); q = p; } P._speed = Math.max(P.pace * 0.9, Math.min(2.5, Math.max(player.v, left > 3 ? 2.2 : 0) + (left > 2 ? 0.5 : 0.1))); if (P._path.length > 80) { /* left far behind: the middle of the way is let go of */ P._path.splice(0, P._path.length - 80); } }
        else if (t - lastHeard > 1.5 && still()) { P.look = eye; }
        if (own.length > 600) own.splice(0, own.length - 600);
      }
      /* leading: not too far ahead */
      if (mode === 'lead' && on) {
        const d3 = Math.hypot(d, P.pos.y - pl.y);
        if (P._path && !rest && d3 > 6) { lagT += dt; if (lagT > 0.6) { rest = P._path.map((p) => [p.x, p.y, p.z]); gen++; P.halt(); P.look = eye; P.turn([pl.x, pl.z]).catch(() => {}); if (G.wave && P.has(G.wave) && Math.random() < 0.5) P.once(G.wave).catch(() => {}); lagT = 0; } }
        else if (rest) { lagT += dt; if (d3 < 3.6) { const r = rest, key = target; rest = null; lagT = 0; walk(r, P.pace * 1.05, () => arrive(key, true)); } else if (lagT > 22) { rest = null; mode = 'stay'; trackOwn(); ev.push('You were leading the visitor to ' + target + ' but they have not followed; you have stopped on the way.'); } }
        else lagT = 0;
      }
      if (!canWalk || mode === 'stay') { if (canWalk && !P._path && !P._nudge) trackOwn(); }
      /* what the mind should hear of */
      if (sessionOn) {
        const h = here() || mode === 'follow';
        if (h !== wasHere) { wasHere = h; if (!h) { goneT = t; notes.push('The visitor walked out.'); } else if (t - goneT > 45 && !o.quiet) { ev.push('The visitor has come back in.'); urgent = true; } else notes.push('The visitor came back in.'); }
        if (!o.quiet && h && !ev.length && !thinking && t - lastSaid > idleT && t - lastHeard > idleT && t - lastCall > idleT && idleN < 1 && still() && mode === 'stay') { idleN++; idleT = 50 + Math.random() * 30; ev.push('Nothing has happened for a little while. Do something of your own if you feel like it, or just carry on; there is no need to speak.'); }
        if (ev.length && !thinking && brain.on && !failed && (urgent || t - lastCall > 12)) think().catch((e) => console.error(e));
        if (brain.on && on && sf && d < 4.2 && h) bar.offer(api, d);
      }
      /* alone, or between thoughts: a glance about, never a statue */
      glanceT -= dt; if (glanceT <= 0 && still() && !P.talking && !thinking) { glanceT = 4 + Math.random() * 7; const r = Math.random(), ks = Object.keys(spots);
        if (on && sf && d < 5 && r < 0.6) P.look = eye; else if (ks.length && r < 0.85) { const s = spots[ks[Math.floor(Math.random() * ks.length)]]; if (s.at) P.look = new V(s.at[0], (s.y == null ? P.pos.y : s.y) + (s.lookY || 1.5), s.at[1]); } else P.look = null; }
    },
    dispose() { alive = false; api.end(); if (o.ring) o.ring.off = false; }
  };
  return api;
}
