/* Mind Curator World — the people of a place, the common part. Every place has someone who runs it: he or she stands by
   the door, sees you come in, greets you, and on your word walks you round, stopping to point at each thing and say what
   it is (the words are that step's own, from js/data.js, spoken from assets/voice/<id>.mp3). Some places also have
   people at work: seated at a desk, typing on a laptop made here, looking up when you come near.
   cfg = { id, fy, room: [x0, x1, z0, z1], manager: { model, name, post: [x, z], door: [x, z], height },
           stops: [{ key, path: [[x, z]...], at: [x, z], lookY }], desks: [{ model, chair: [x, z], face, top, height }] } */
import { tags } from '../tags.js';
import * as THREE from 'three';
import { CANCEL } from '../people.js';
import { FULL } from '../life.js';
import { brain, caption, bar, speak as aloud, mind, noAnswer } from '../brain.js';
import { embody } from '../mindbody.js';
import { lifts } from '../../lift.js';
import { days } from '../days.js';

const V = THREE.Vector3;

/* who runs each place: a first name each, so they can be spoken to as people */
const HER = ['Ananya', 'Kavya', 'Nisha', 'Farah', 'Aditi', 'Lakshmi', 'Priya', 'Meenal', 'Sunita', 'Divya', 'Rekha', 'Pooja', 'Anjali'], HIM = ['Rohan', 'Suresh', 'Imran', 'Karthik', 'Naveen', 'Arun', 'Sanjay', 'Manoj', 'Rahul', 'Vivek', 'Ajay', 'Nikhil', 'Harish'];
const ORDER = ['studio', 'understand', 'free-sample', 'quote', 'approval', 'showroom', 'packages', 'go-live', 'handover', 'after-care', 'papers', 'contact'];
const DESK_HER = ['Asha', 'Ritu', 'Tara', 'Zoya', 'Neha', 'Isha'], DESK_HIM = ['Dev', 'Sameer', 'Varun', 'Kiran', 'Amit', 'Yash'];

export async function hostScene({ env, host, place, people, voice, player, solids, life, day: clock }, cfg) {
  const fy = cfg.fy, ID = cfg.id, R = cfg.room, G = new THREE.Group(); G.userData.ghost = true; host.add(G);
  const pl = new V(), eye = new V(), _w = new V(), _v = new V(); let alive = true, t = 0;
  const own = [];
  const run = (f) => f().catch((e) => { if (e !== CANCEL) { console.error(e); (window.MCW && MCW.errors || []).push(ID + ' life: ' + (e && e.message || e)); } });
  const inRoom = () => player.on && pl.x > R[0] && pl.x < R[1] && pl.z > R[2] && pl.z < R[3] && Math.abs(pl.y - fy) < 0.7;
  const near = (x, z) => player.on && Math.abs(pl.y - fy) < 0.7 && Math.hypot(x - pl.x, z - pl.z) < 0.55;
  const mc = cfg.manager, POST = [mc.post[0], fy, mc.post[1]], doorYaw = Math.atan2(mc.door[0] - POST[0], mc.door[1] - POST[2]);

  /* a desk on another floor (d.far) gets its person when the visitor starts up towards it, not before */
  /* after hours the desks are empty: the people who work at them have gone home; whoever runs the place is still here */
  const day = window.MCW && MCW.day, allDesks = FULL && !(day && !day.work) ? (cfg.desks || []) : [], desks = allDesks.filter((d) => !d.far), later = allDesks.filter((d) => d.far);
  const got = await Promise.all([people.spawn({ model: mc.model, host: G, height: mc.height || 1.76 })].concat(desks.map((d) => people.spawn({ model: d.model, host: G, height: d.height || 1.7 }))));
  if (!alive) { for (const p of got) p.dispose(); return { tick() {}, hint: () => '', act: () => false, dispose() {} }; }
  const M = got[0], staff = got.slice(1), ring = solids.circle(0, 0, 0.3); M.blocked = near; M.wall = (x, z) => { host.localToWorld(_w.set(x, M.pos.y + 0.6, z)); return !!(place.vox && (place.vox.solid(_w.x, _w.y, _w.z) || place.vox.solid(_w.x, _w.y - 0.35, _w.z))); }; M.place(POST[0], fy, POST[2], doorYaw);
  const dM = () => Math.hypot(M.pos.x - pl.x, M.pos.z - pl.z), face = () => M.turn([pl.x, pl.z]);
  const speak = async (key) => { M.loop = Math.random() < 0.5 ? 'talk2' : 'talk'; M.talking = true; const ok = await voice.say(ID, 'manager', key, mc.name || 'Manager'); M.talking = false; M.loop = 'idle'; return ok; };
  const home = async () => { M.look = null; await M.go((cfg.back || []).map((p) => [p[0], fy, p[1]]).concat([POST])); await M.turn(doorYaw); };
  let greeted = false, tourAsk = false, touring = false, scripted = false, awayT = 0, after = false;
  /* with no mind to ask: the recorded greeting, and the recorded tour on your word */
  async function script() { scripted = true; try {
    M.look = null; await M.wait(0.5); M.look = eye; await face(); M.once('Wave'); await speak('hello'); greeted = true;
    tourAsk = false; let gone = 0; await M.until(() => { gone = inRoom() ? 0 : gone + 1; return tourAsk || gone > 240; });
    if (!tourAsk) { greeted = false; await home(); return; }
    touring = true; let ok = true;
    for (const s of cfg.stops) { M.look = null; if (s.path.length) await M.go(s.path.map((p) => [p[0], fy, p[1]])); M.look = eye; await face();
      if (!(await M.until(() => dM() < (cfg.far || 7) && inRoom(), 9))) { await speak('wait'); if (!(await M.until(() => dM() < (cfg.far || 7) && inRoom(), 25))) { ok = false; break; } }
      M.look = new V(s.at[0], fy + (s.lookY || 1.6), s.at[1]); await M.turn(Math.atan2(s.at[0] - M.pos.x, s.at[1] - M.pos.z) + 0.5); M.once('Point'); await M.wait(0.9); M.look = eye; await speak(s.key); await M.wait(0.4); }
    touring = false; tourAsk = false; if (ok) await speak('bye'); await home();
    await M.until(() => !inRoom() || dM() > 5); await M.wait(4); } finally { scripted = false; greeted = false; touring = false; tourAsk = false; } }

  /* ---- a mind and a body of their own (js/npc/mindbody.js): told who they are and what is true of this step; the rest is theirs.
     The places they know are the door and the stops of the recorded tour, joined by the same clear lines, either way. ---- */
  const WOMAN = /woman/.test(mc.model), RECEP = mc.name === 'Reception', NAME = (WOMAN ? HER : HIM)[Math.max(0, ORDER.indexOf(ID))], said = voice.lines ? voice.lines(ID, 'manager') : {};
  const KEYS = ['first_stop', 'second_stop', 'third_stop', 'fourth_stop', 'fifth_stop', 'sixth_stop'], nodes = [{ k: 'entrance', p: [POST[0], POST[2]], seg: [] }];
  const SP = { entrance: { p: [POST[0], POST[2]], y: fy, at: mc.door, lookY: 1.5, what: 'your usual place by the door' } };
  cfg.stops.forEach((s, i) => { const p = s.path.length ? s.path[s.path.length - 1] : nodes[i].p, k = KEYS[i]; if (!k) return; nodes.push({ k, p, seg: s.path }); SP[k] = { p, y: fy, at: s.at, lookY: s.lookY || 1.6, what: (said[s.key] || 'a part of this step').slice(0, 80) }; });
  /* the other floors the lift goes to, and the floor a colleague works on up the stair: places with a name too */
  const LIFT = lifts.list.find((L) => L.name === ID);
  if (LIFT) LIFT.floors.forEach((f, i) => { const q = host.worldToLocal(LIFT.beside(i, -1).clone()); if (Math.abs(q.y - fy) < 0.8) return; SP['floor_' + String(f.label).toLowerCase()] = { p: [q.x, q.z], y: q.y, lift: i, what: (f.name || 'floor ' + f.label) + ' (by lift)' }; });
  (cfg.desks || []).forEach((d) => { if (d.far && d.fy != null && !SP.upstairs) SP.upstairs = { p: [d.chair[0] + Math.sin(d.face) * 1.6, d.chair[1] + Math.cos(d.face) * 1.6], y: d.fy, what: 'the upper floor, where a colleague works' }; });
  for (const r of cfg.rooms || []) SP[r.key] = { p: r.p, y: r.y == null ? fy : r.y, at: r.at, lookY: r.lookY, what: r.what };
  /* what is in this building that he could mean, for whoever is with him to choose from: the way out, the desk by the door, and what is
     shown at each stop of the tour (the same list every building already had for its manager; now anyone's eyes have it) */
  { const has = new Set((place.things || []).map((q) => q.k)), add = (k, x, y, z, what) => { if (has.has(k)) return; has.add(k); host.localToWorld(_w.set(x, y, z)); place.things.push({ k, x: _w.x, y: _w.y, z: _w.z, what }); };
    if (!place.things) place.things = []; add('door', mc.door[0], fy, mc.door[1], 'the door out to the street'); add('reception', POST[0], fy, POST[2], 'where ' + NAME + ', who runs this building, stands by the door');
    for (const k in SP) { const q = SP[k]; if (k === 'entrance' || q.lift != null || !q.at) continue; add(k, q.at[0], q.y == null ? fy : q.y, q.at[1], String(q.what || k).slice(0, 60)); }
    (cfg.desks || []).forEach((d, i) => { const k = 'desk' + (i ? i + 1 : ''); has.delete(k); add(k, d.chair[0] + Math.sin(d.face) * 1.5, d.fy == null ? fy : d.fy, d.chair[1] + Math.cos(d.face) * 1.5, d.stand ? 'the counter where a colleague works' : 'the desk where a colleague works'); }); }
  const seatUse = (s0, on) => { place.seats = place.seats.filter((x) => x !== s0); if (!on) place.seats.push(s0); };
  const route = (from, to) => { const a = nodes.findIndex((n) => n.k === from), b = nodes.findIndex((n) => n.k === to), out = []; if (a < 0 || b < 0) return null;
    if (b > a) { for (let k = a + 1; k <= b; k++) for (const q of nodes[k].seg) out.push(q); } else for (let k = a; k > b; k--) { const sg = nodes[k].seg; for (let n = sg.length - 2; n >= 0; n--) out.push(sg[n]); out.push(nodes[k - 1].p); } return out; };
  const CARD = (() => { const S = window.MC && MC.STEPS || [], n = S.findIndex((x) => x.slug === ID), st = S[n] || {}, F = window.MC && MC.FACTS || [], age = (mc.model.match(/-(\d\d)$/) || [])[1];
    return { name: NAME, age: age ? +age : 0, job: RECEP ? 'the receptionist' : 'the manager', place: 'the ' + (st.name || place.name || ID) + ' building' + (n >= 0 ? ' (step ' + (n + 1) + ' of ' + S.length + ': ' + st.full + ')' : ''),
      nature: 'You are friendly and unhurried, and good at putting people at ease.',
      facts: F.concat(days.who(NAME) && days.works(NAME) === ID ? days.facts(NAME) : [], (st.about || []).map((x) => String(x).slice(0, 200)), S.length ? ['The steps in order: ' + S.map((x) => x.name).join(', ') + '; each has its own building in this city.'] : [],
        [ID === 'contact' ? 'What a project costs is talked about once the visitor gets in touch with the studio in one of the ways shown here.' : 'To start a project or to ask what one costs, the visitor should go to the Contact building.']) }; })();
  const E = embody({ id: ID + '.manager', role: 'Manager', whereTag: 'at the ' + (place.name || ID) + ' building', show: NAME, woman: WOMAN, card: CARD, P: M, host, pl, eye, player, spots: SP, route, home: 'entrance', ring, lift: LIFT ? ID : '-', seats: () => place.seats, seatUse, time: () => (clock ? clock.time : ''),
    here: () => player.on && Math.hypot(pl.x - POST[0], pl.z - POST[2]) < Math.max(16, (R[1] - R[0]) * 0.8), onHome: () => { M.turn(doorYaw).catch(() => {}); } , extra: { drive_to: { say: 'leave your post and drive him in his own car to the place named in target, one of: ' + life.company.placesText + ' (you take the wheel, he sits beside you)', run: (w) => { life.company.pend('drive_to', w); handOver(); } }, fetch: { say: 'leave your post, go and get him something to eat or drink and bring it to him, then come back to your post: target is coffee, burger or pizza', run: (w) => { life.company.pend('fetch', w); handOver(); } } } });
  /* asked along, and gone further than the building reaches (or the visitor has got into the car): from here on he is the visitor's
     company (js/npc/company.js), in the world's own metres, and his post stands empty until he is back */
  const CID = ID + '.manager', hostYaw = (() => { host.updateWorldMatrix(true, false); return new THREE.Euler().setFromQuaternion(host.getWorldQuaternion(new THREE.Quaternion()), 'YXZ').y; })(), postW = host.localToWorld(new V(POST[0], POST[1], POST[2]));
  let wasOut = false, outT = 0;
  function handOver() { const w = host.localToWorld(new V(M.pos.x, M.pos.y, M.pos.z)), th = M.th + hostYaw; E.stop(); E.end(); awayT = 0; outT = 0;
    life.company.take({ id: CID, name: NAME, woman: WOMAN, model: mc.model, height: mc.height || 1.76, card: CARD, at: { x: w.x, y: w.y, z: w.z, th }, back: () => postW, stay: 900 }); }
  function managerTick(dt) {
    if (E.minded) { const h = player.on && Math.hypot(pl.x - POST[0], pl.z - POST[2]) < 48; awayT = inRoom() || (h && (E.mode === 'follow' || E.mode === 'lead' || E.inLift || (Math.abs(M.pos.y - pl.y) < 1.2 && dM() < 9))) ? 0 : awayT + dt;
      /* asked along, and he has walked out of the door with him following: from the street on he is his company (he need not be 48 m off first) */
      outT = E.mode === 'follow' && player.on && !player.inside && !E.inLift && Math.abs(pl.y - fy) < 1.2 && !inRoom() ? outT + dt : 0;
      if (E.mode === 'follow' && !E.inLift && (!h || outT > 1.5)) { handOver(); return; }
      if (E.failed || !brain.on || brain.badKey || awayT > 20) { after = (E.failed || !brain.on) && !brain.badKey;   /* (a refused key: he never got a word out, so the recorded welcome is still owed) */ E.end(); E.goHome(); } return; }
    if (scripted) return;
    if (after) { if (!inRoom()) after = false; return; }
    if (inRoom() && E.mode === 'stay') { if (brain.ready) { awayT = 0; E.begin('A visitor has just walked in through the door.'); } else if (Math.hypot(M.pos.x - POST[0], M.pos.z - POST[2]) < 0.3) run(script); else E.goHome(); }
  }

  /* the people at work: seated, a laptop in front of them, the hands on its keys */
  const mDark = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.45, metalness: 0.6 }), mKeys = new THREE.MeshStandardMaterial({ color: 0x121316, roughness: 0.8 });
  const page = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#16181c'; g.fillRect(0, 0, 256, 14);
    g.fillStyle = '#c9a36a'; g.fillRect(14, 30, 70, 8); g.fillStyle = '#23262b'; g.fillRect(14, 46, 120, 12); g.fillRect(14, 62, 92, 12); g.fillStyle = '#9a9ea6'; for (let i = 0; i < 4; i++) g.fillRect(14, 86 + i * 9, 110 - i * 13, 4);
    g.fillStyle = '#cfc8ba'; g.fillRect(150, 30, 92, 62); g.fillStyle = '#8f9aa3'; g.fillRect(150, 30, 92, 26); g.fillStyle = '#23262b'; g.fillRect(14, 130, 44, 14); for (let i = 0; i < 3; i++) { g.fillStyle = '#dedad1'; g.fillRect(150 + i * 32, 104, 28, 40); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; })();
  const mLit = new THREE.MeshBasicMaterial({ map: page, color: 0xd9dde4, toneMapped: false }); own.push(mDark, mKeys, mLit, page);
  const gBase = new THREE.BoxGeometry(0.33, 0.014, 0.23), gKeys = new THREE.BoxGeometry(0.28, 0.003, 0.11), gLid = new THREE.BoxGeometry(0.33, 0.21, 0.008), gPane = new THREE.PlaneGeometry(0.305, 0.185); own.push(gBase, gKeys, gLid, gPane);
  const typist = (P, d) => { const f = [Math.sin(d.face), Math.cos(d.face)], r = [-Math.cos(d.face), Math.sin(d.face)], at = (a, b) => [d.chair[0] + f[0] * b + r[0] * a, d.chair[1] + f[1] * b + r[1] * a];
    const dy = d.fy == null ? fy : d.fy; P.seated = !d.stand; P.place(d.chair[0] + f[0] * (d.stand ? 0 : 0.55), dy, d.chair[1] + f[1] * (d.stand ? 0 : 0.55), d.face); P.hold('R', null, { grip: 'keys' }); P.hold('L', null, { grip: 'keys' });
    const sw = host.localToWorld(_v.set(P.pos.x, dy, P.pos.z)); if (place.seats) place.seats = place.seats.filter((s) => Math.hypot(s.x - sw.x, s.z - sw.z) > 0.35);
    const lap = new THREE.Group(), c = at(0, d.reach || 0.47); lap.position.set(c[0], d.top, c[1]); lap.rotation.y = d.face + Math.PI; G.add(lap);
    const base = new THREE.Mesh(gBase, mDark); base.position.y = 0.007; lap.add(base); const keys = new THREE.Mesh(gKeys, mKeys); keys.position.set(0, 0.0155, -0.03); lap.add(keys);
    const lid = new THREE.Group(); lid.position.set(0, 0.014, -0.115); lid.rotation.x = -0.3; lap.add(lid); const lm = new THREE.Mesh(gLid, mDark); lm.position.y = 0.105; lid.add(lm); const pane = new THREE.Mesh(gPane, mLit); pane.position.set(0, 0.105, 0.0045); lid.add(pane);
    const kR = at(0.085, (d.reach || 0.47) - 0.05), kL = at(-0.085, (d.reach || 0.47) - 0.05), ph = Math.random() * 9;
    run(async () => { for (;;) { await P.wait(3 + Math.random() * 5); P.look = Math.abs(pl.y - dy) < 1 && Math.hypot(P.pos.x - pl.x, P.pos.z - pl.z) < (d.see || 2.6) && Math.random() < 0.6 ? eye : new V(c[0], d.top + 0.12, c[1]); } });
    P.look = new V(c[0], d.top + 0.12, c[1]);
    return { P, d, tick(dt) { if (this.off) { if (this.shut) { lid.rotation.x += (1.56 - lid.rotation.x) * Math.min(1, (dt || 0.016) * 3.5); pane.visible = lid.rotation.x < 0.9; } return; } const a = t * 7 + ph, burst = !this.pause && Math.sin(t * 0.6 + ph) > -0.5 ? 1 : 0;   /* runs of typing, a pause to read */
      P.held.R.tap = P.held.L.tap = burst;
      P.reach('R', kR[0] + r[0] * 0.03 * Math.sin(a * 0.31) * burst, d.top + 0.034 + 0.006 * Math.max(0, Math.sin(a)) * burst, kR[1] + r[1] * 0.03 * Math.sin(a * 0.31) * burst);
      P.reach('L', kL[0] + r[0] * 0.03 * Math.sin(a * 0.27 + 1) * burst, d.top + 0.034 + 0.006 * Math.max(0, Math.sin(a + 2.1)) * burst, kL[1] + r[1] * 0.03 * Math.sin(a * 0.27 + 1) * burst); } }; };
  const typists = staff.map((P, i) => typist(P, desks[i]));
  /* closing time with the visitor still in the building: each of them shuts the laptop, gets up, and goes; by the door if the
     way to it is clear, otherwise once the visitor is looking elsewhere. Nobody vanishes while watched. */
  let left = false; const _n = new V(); const _bw = new V();
  const seen = (P) => { if (!env || !env.camera || !player.on) return false; P.rig.B.Head.getWorldPosition(_n); if (_n.distanceTo(env.camera.position) > 28) return false; _n.project(env.camera); return _n.z > -1 && _n.z < 1 && Math.abs(_n.x) < 1.15 && Math.abs(_n.y) < 1.25; };
  const clear = (ax, az, bx, bz, k0) => { const dx = bx - ax, dz = bz - az, n = Math.hypot(dx, dz); for (let k = k0; k < n - 0.3; k += 0.25) if (M.wall(ax + dx * k / n, az + dz * k / n)) return false; return true; };
  /* a way from where he stands to the door: straight, or round the end of his desk by one of a ring of points about him */
  const wayOut = (P) => { const x = P.pos.x, z = P.pos.z, D = mc.door; if (clear(x, z, D[0], D[1], 0.5)) return [[D[0], P.pos.y, D[1]]];
    for (const r of [1.2, 1.8, 2.6]) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, mx = x + Math.sin(a) * r, mz = z + Math.cos(a) * r; if (!M.wall(mx, mz) && clear(x, z, mx, mz, 0.5) && clear(mx, mz, D[0], D[1], 0)) return [[mx, P.pos.y, mz], [D[0], P.pos.y, D[1]]]; }
    return null; };
  const leave = (s) => run(async () => { const P = s.P; await P.wait(Math.random() * 6); s.off = true; P.look = null; P.drop('R'); P.drop('L'); P.hold('R', null); P.hold('L', null); await P.wait(0.5); s.shut = true; await P.wait(1.2);
    if (P.seated) { P.seated = false; await P.once('Stand up'); } P.loop = 'idle';
    const same = Math.abs((s.d.fy == null ? fy : s.d.fy) - fy) < 0.5;
    for (let i = 0; i < 600 && seen(P); i++) { if (i === 1 && same) { const w = wayOut(P); if (w) { await P.go(w); break; } } await P.wait(0.5); }
    P.dispose(); });
  const wake = () => { for (const d of later) if (!d.asked && !left && !(day && !day.work) && player.on && (pl.y > (d.fy == null ? fy : d.fy) - d.far || t > 14)) {   /* or once the ground floor has settled: fetched quietly, so nobody appears from nowhere on the stair */ d.asked = true;
    people.spawn({ model: d.model, host: G, height: d.height || 1.7 }).then((P) => { if (!alive) { P.dispose(); return; } got.push(P); staff.push(P); typists.push(typist(P, d)); }).catch((e) => { if (e !== CANCEL) console.error(e); }); } };

  /* the people at the desks answer when spoken to (never first): they stay where they are, and stop typing while they talk */
  const deskCard = (s, i) => { const w = /woman/.test(s.d.model), age = (s.d.model.match(/-(\d\d)$/) || [])[1], S = window.MC && MC.STEPS || [], st = S.find((x) => x.slug === ID) || {};
    const dn = days.desk(ID, allDesks.indexOf(s.d)); return { name: dn || (w ? DESK_HER : DESK_HIM)[(i + ID.length) % 6], age: age ? +age : 0, job: 'one of the people who work at a desk', place: 'the ' + (st.name || place.name || ID) + ' building', nature: 'You like your work and take pride in it.',
      facts: (window.MC && MC.FACTS || []).concat((st.about || []).map((x) => String(x).slice(0, 200)), days.facts(dn), ['You are working on a client website at your laptop. ' + NAME + ' runs this building and shows visitors round.', 'For what a project costs, the visitor should go to the Contact building.']), spots: {}, gestures: [], actions: { stay: 'carry on at your desk' }, rule: '' }; };
  function deskTalk() { typists.forEach((s, i) => { if (s.off) return; const P = s.P; if (!s.who) { const c = deskCard(s, i); s.who = { name: c.name, hear: (text) => { if (s.busy) return; s.busy = true; s.heard = t; s.m = s.m || mind(c); P.look = eye; s.pause = true; caption(c.name, '\u2026', 8);
      s.m.think({ time: clock ? clock.time : '', you_are: 'sitting at your desk, working', happening: 'The visitor, standing by your desk, says to you: "' + String(text).replace(/"/g, "'") + '"' }).then((d) => { if (!alive) return; if (!d || !d.say) { caption('', noAnswer(), brain.badKey ? 7 : 3); return; } bar.line(c.name, d.say); P.talking = true; return aloud(c.name, d.say, /woman/.test(s.d.model)).then(() => { P.talking = false; }); }).catch(() => {}).then(() => { s.busy = false; s.pause = false; }); } }; }
    tags.body(s.who.name, P, host, { role: 'Team', who: s.who, where: 'at a desk in the ' + (place.name || ID) + ' building' }); });
    if (!brain.on || !player.on) return; typists.forEach((s, i) => { if (s.off) return; const P = s.P, dy = s.d.fy == null ? fy : s.d.fy; if (Math.abs(pl.y - dy) > 1) return; const d = Math.hypot(P.pos.x - pl.x, P.pos.z - pl.z); if (d > 2.6) { if (s.m && s.heard && t - s.heard > 40) { s.m.forget(); s.heard = 0; } return; }
    host.localToWorld(_bw.set(P.pos.x, P.pos.y, P.pos.z)); bar.offer(s.who, d + 0.6, _bw.x, _bw.z); }); }
  const can = () => greeted && !touring && !tourAsk && !M.talking && inRoom() && dM() < (cfg.ask || 3.2);
  return { dbg: { M, staff, G, E, typists },
    tick(dt) { t += dt; pl.copy(player.w); host.worldToLocal(pl); eye.set(pl.x, pl.y + (player.seated ? 1.2 : 1.55), pl.z);
      { const o = life.company.has(CID); if (o !== wasOut) { wasOut = o; M.show(!o); ring.off = o; if (!o) { M.look = null; M.loop = 'idle'; M.place(POST[0], fy, POST[2], doorYaw); after = true; } } if (!o) { managerTick(dt); if (!life.company.has(CID)) { E.tick(dt); M.tick(dt); } } } if (later.length) wake(); if (!left && day && !day.work && typists.length) { left = true; typists.forEach(leave); } for (const s of typists) { s.tick(dt); s.P.tick(dt); }
      if (!wasOut) { _w.copy(M.pos); host.localToWorld(_w); ring.x = _w.x; ring.z = _w.z; } deskTalk(); if (voice.busy) voice.volume(1.25 - dM() / 9); },
    hint: () => !wasOut && can() ? 'Take the tour' : '', act() { if (!can()) return false; tourAsk = true; return true; },
    dispose() { if (alive && E.mode === 'follow' && !life.company.has(CID)) handOver(); alive = false; E.dispose(); voice.stop(); solids.remove([ring]); for (const p of got) p.dispose(); for (const o of own) o.dispose(); host.remove(G); } };
}
