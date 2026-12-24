/* Mind Curator World — the people of a place, the common part. Every place has someone who runs it: he or she stands by
   the door, sees you come in, greets you, and on your word walks you round, stopping to point at each thing and say what
   it is (the words are that step's own, from js/data.js, spoken from assets/voice/<id>.mp3). Some places also have
   people at work: seated at a desk, typing on a laptop made here, looking up when you come near.
   cfg = { id, fy, room: [x0, x1, z0, z1], manager: { model, name, post: [x, z], door: [x, z], height },
           stops: [{ key, path: [[x, z]...], at: [x, z], lookY }], desks: [{ model, chair: [x, z], face, top, height }] } */
import { tags } from '../tags.js?v=234';
import * as THREE from 'three';
import { CANCEL, armTo } from '../people.js?v=234';
import { FULL } from '../life.js?v=234';
import { brain, caption, bar, speak as aloud, mind, noAnswer, hush } from '../brain.js?v=234';
import { embody } from '../mindbody.js?v=234';
import { lifts } from '../../lift.js?v=234';
import { days } from '../days.js?v=234';
import { managerTalk, managerTour } from '../../tour-logic.js?v=234';

const V = THREE.Vector3;

/* who runs each place: a first name each, so they can be spoken to as people */
const HER = ['Ananya', 'Kavya', 'Nisha', 'Farah', 'Aditi', 'Lakshmi', 'Priya', 'Meenal', 'Sunita', 'Divya', 'Rekha', 'Pooja', 'Anjali'], HIM = ['Rohan', 'Suresh', 'Imran', 'Karthik', 'Naveen', 'Arun', 'Sanjay', 'Manoj', 'Rahul', 'Vivek', 'Ajay', 'Nikhil', 'Harish'];
const ORDER = ['studio', 'understand', 'free-sample', 'quote', 'approval', 'showroom', 'packages', 'go-live', 'handover', 'after-care', 'papers', 'contact'];
const DESK_HER = ['Asha', 'Ritu', 'Tara', 'Zoya', 'Neha', 'Isha'], DESK_HIM = ['Dev', 'Sameer', 'Varun', 'Kiran', 'Amit', 'Yash'];

export async function hostScene({ env, host, place, people, voice, player, solids, life, day: clock, foot }, cfg) {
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
  let greeted = false, tourAsk = false, touring = false, scripted = false, awayT = 0, after = false, tourDone = false, quick = null, gen = 0;   /* tourDone: a tour/walk-round finished this visit (the journey's speak gate) */
  /* with no mind to ask: the recorded greeting, and the recorded tour on your word */
  async function script() { const g = ++gen; scripted = true; try {
    M.look = null; await M.wait(0.5); if (g !== gen) return; M.look = eye; await face(); M.once('Wave'); await speak('hello'); if (g !== gen) return; greeted = true;
    tourAsk = false; let gone = 0; await M.until(() => { gone = inRoom() ? 0 : gone + 1; return tourAsk || gone > 240; });
    if (g !== gen) return; if (!tourAsk) { greeted = false; await home(); return; }
    touring = true; let ok = true;
    for (const s of cfg.stops) { M.look = null; if (s.path.length) await M.go(s.path.map((p) => [p[0], fy, p[1]])); M.look = eye; await face();
      if (!(await M.until(() => dM() < (cfg.far || 7) && inRoom(), 9))) { await speak('wait'); if (!(await M.until(() => dM() < (cfg.far || 7) && inRoom(), 25))) { ok = false; break; } }
      M.look = new V(s.at[0], fy + (s.lookY || 1.6), s.at[1]); await M.turn(Math.atan2(s.at[0] - M.pos.x, s.at[1] - M.pos.z) + 0.5); M.once('Point'); await M.wait(0.9); M.look = eye; await speak(s.key); await M.wait(0.4); }
    touring = false; tourAsk = false; if (g !== gen) return; if (ok) { tourDone = true; await speak('bye'); } await home();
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
    if (scripted || insp) return;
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
    run(async () => { for (;;) { await P.wait(3 + Math.random() * 5); if (P._meet) continue; P.look = Math.abs(pl.y - dy) < 1 && Math.hypot(P.pos.x - pl.x, P.pos.z - pl.z) < (d.see || 2.6) && Math.random() < 0.6 ? eye : new V(c[0], d.top + 0.12, c[1]); } });
    P.look = new V(c[0], d.top + 0.12, c[1]);
    return { P, d, wake() { this.shut = false; lid.rotation.x = -0.3; pane.visible = true; }, tick(dt) { if (this.off) { if (this.shut) { lid.rotation.x += (1.56 - lid.rotation.x) * Math.min(1, (dt || 0.016) * 3.5); pane.visible = lid.rotation.x < 0.9; } return; } const a = t * 7 + ph, burst = !this.pause && Math.sin(t * 0.6 + ph) > -0.5 ? 1 : 0;   /* runs of typing, a pause to read */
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
  /* ---- a meeting called to the table: sitting in the building with free seats about him, he calls whoever runs it and the people from
     the desks on that floor by name. They leave what they are doing, come, sit, and speak in turn: each one thing the studio's own
     pages say (js/data.js). No thought is spent unless he speaks to one of them by name; then that one alone answers. On his word,
     or when he gets up and leaves, they go back to their work. The bodies and minds are the ones every building already has. ---- */
  let meet = null;
  /* at a table those called sit across from him before they sit beside him: a seat ahead of him, facing back at him, comes first */
  const seatRank = (q) => { const dx = q.x - player.w.x, dz = q.z - player.w.z, d = Math.hypot(dx, dz) || 1, c = player.chair, th = c ? c.th : 0, ahead = (dx * Math.sin(th) + dz * Math.cos(th)) / d, facing = c ? -Math.cos(q.th - th) : 0; return d - 2.6 * Math.max(0, ahead) * Math.max(0, facing); };
  const freeSeats = () => (place.seats || []).filter((q) => q !== player.chair && Math.abs(q.y - player.w.y) < 0.6 && Math.hypot(q.x - player.w.x, q.z - player.w.z) < 4.6 && Math.hypot(q.x - player.w.x, q.z - player.w.z) > 0.3).sort((a, b) => seatRank(a) - seatRank(b));
  const deskName = (sx) => { const i = typists.indexOf(sx); return days.desk(ID, allDesks.indexOf(sx.d)) || (/woman/.test(sx.d.model) ? DESK_HER : DESK_HIM)[(i + ID.length) % 6]; };
  const team = () => { const out = []; if (!wasOut && !M.seated && !E.inLift && !touring && Math.abs(M.pos.y - pl.y) < 1 && M.has('Sit down') && M.has('Stand up')) out.push({ m: true, name: NAME, P: M, woman: WOMAN });
    typists.forEach((sx) => { if (sx.off || sx.busy || Math.abs((sx.d.fy == null ? fy : sx.d.fy) - pl.y) > 1 || !sx.P.has('Sit down') || !sx.P.has('Stand up')) return; out.push({ s: sx, name: deskName(sx), P: sx.P, woman: /woman/.test(sx.d.model) }); }); return out.slice(0, 3); };
  const canMeet = () => !meet && !insp && player.on && player.seated && inRoom() && !E.thinking && team().length >= 2 && freeSeats().length >= 2;
  const list = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0] || '');
  /* the one who chairs it waits on the clock, not on anybody's body: a body told to walk drops whatever it was waiting for */
  const nap = (sec) => new Promise((r) => setTimeout(r, sec * 1000)), untilT = async (fn, sec) => { for (let k = 0; k < sec * 4; k++) { if (!alive || fn()) return true; await nap(0.25); } return false; };
  function meeting() { if (!canMeet()) return; const T = team(), seats = freeSeats(), who = T.slice(0, Math.min(T.length, seats.length)), job = meet = { stop: false, who, at: 'coming', turn: -1 };
    const S = window.MC && MC.STEPS || [], st = S.find((x) => x.slug === ID) || {}, pool = (st.about || []).concat(window.MC && MC.FACTS || []).map((x) => String(x).slice(0, 220)); let pi = 0;
    const ok = () => alive && !job.stop && !wasOut, speakAs = async (q, text) => { job.turn = who.indexOf(q); for (const o2 of who) if (o2 !== q && o2.P.seated) { const h = new V(q.P.pos.x, q.P.pos.y + (q.P.seated ? 1.15 : 1.55), q.P.pos.z); o2.P.look = h; } q.P.look = eye; bar.line(q.name, text); q.P.loop = 'talk'; q.P.talking = true; try { await aloud(q.name, text, q.woman); } finally { q.P.talking = false; q.P.loop = 'idle'; } };
    if (scripted) M.halt(); if (who[0].m) { E.end(); E.stop(); } voice.hush && voice.hush(); bar.line('You', list(who.map((q) => q.name)) + ', come and sit with me, please.');
    run(async () => { try { await new Promise((r) => setTimeout(r, 0)); if (who[0].m) { scripted = true; touring = false; tourAsk = false; }
        /* each leaves what they were doing and comes to the seat nearest him that is still free */
        who.forEach((q, n) => { q.seat = seats[n]; q.done = false; run(async () => { const P = q.P; await P.wait(0.3 + n * 0.9); if (!ok()) return;
            if (q.s) { const sx = q.s; sx.off = true; P._meet = true; P.look = eye; P.drop('R'); P.drop('L'); P.hold('R', null); P.hold('L', null); await P.wait(0.5); sx.shut = true; await P.wait(0.9); if (P.seated) { P.seated = false; await P.once('Stand up'); } P.loop = 'idle'; q.back = [P.pos.x, P.pos.y, P.pos.z, P.th];
              q.E = embody({ id: ID + '.desk.' + q.name, role: 'Team', whereTag: 'at the table in the ' + (place.name || ID) + ' building', show: q.name, woman: q.woman, card: deskCard(sx, typists.indexOf(sx)), P, host, pl, eye, player, spots: {}, seats: () => place.seats, seatUse, time: () => (clock ? clock.time : ''), here: () => inRoom() }); }
            else { M.look = eye; await face().catch(() => {}); }
            if (!ok()) return; bar.line(q.name, n ? 'Coming, sir.' : 'Right away, sir.'); const why = await (q.m ? E : q.E).sitAt(q.seat); q.done = true; q.sat = !why && P.seated; }); });
        await untilT(() => who.every((q) => q.done) || !ok(), 90); await nap(1.2); if (!ok()) return;
        const sat = who.filter((q) => q.sat); if (sat.length < 2) { bar.line(who[0].name, 'There is not room for all of us to sit here, sir.'); return; }
        job.at = 'round'; await speakAs(sat[0], 'We are all here, sir. Shall we go round, one at a time?'); await nap(0.8);
        for (let n = 0; n < sat.length && ok(); n++) { const q = sat[n], f = pool[pi++ % Math.max(1, pool.length)] || ''; await untilT(() => !sat.some((x) => (x.m ? E : x.E).thinking || (x !== q && x.P.talking)), 30);
          await speakAs(q, (n === 0 ? 'To begin, sir. ' : n === 1 ? 'From my desk, sir. ' : 'And to add to that, sir. ') + f); await nap(1.0); }
        if (!ok()) return; await speakAs(sat[0], 'That is where we stand, sir. Speak to any one of us by name and they will answer.'); job.turn = -1; for (const q of sat) q.P.look = eye;
        job.at = 'open'; await untilT(() => !ok() || !player.seated || !inRoom(), 3600);
      } finally { const was = job.who; job.at = 'over'; if (alive) { if (!wasOut && was[0].P && !job.quiet) bar.line(was[0].name, 'Thank you, sir. Back to work, everyone.');
          await Promise.all(was.map(async (q, n) => { const P = q.P, X = q.m ? E : q.E; try { await P.wait(0.4 + n * 0.7).catch(() => {}); if (q.m) { P.look = null; if (P.seated) await X.stand(); if (!wasOut && !E.minded) E.goHome(); return; }
              if (!X) { if (q.s && q.s.off && !q.back) { /* never got up */ } return; } if (P.seated) await X.stand(); P.look = null;
              if (q.back) { const w = X.find(P.pos.x, P.pos.y, P.pos.z, q.back[0], q.back[1], q.back[2], 6000); const wl = P.wall, bl = P.blocked; P.wall = null; P.blocked = null; try { if (w && w.length) await P.go(w, 1.1); else await P.go([[q.back[0], q.back[1], q.back[2]]], 1.1); await P.turn(q.s.d.face); if (!q.s.d.stand) await P.once('Sit down').catch(() => {}); } catch (e) {} finally { P.wall = wl; P.blocked = bl; } }
            } finally { if (!q.m && q.E) { q.E.dispose(); q.E = null; } if (q.s && alive) { const d = q.s.d, dy = d.fy == null ? fy : d.fy; P.seated = !d.stand; P.place(d.chair[0] + Math.sin(d.face) * (d.stand ? 0 : 0.55), dy, d.chair[1] + Math.cos(d.face) * (d.stand ? 0 : 0.55), d.face); P.hold('R', null, { grip: 'keys' }); P.hold('L', null, { grip: 'keys' }); q.s.wake(); q.s.off = false; P._meet = false; P.loop = 'idle'; } } })); }
        if (was[0].m) { scripted = false; greeted = false; after = true; } meet = null; } }); }
  /* ---- the walk round the building: asked, whoever runs it takes him through it floor by floor, the stops of the ground floor first and
     then up by the lift, pointing at each thing and saying what the studio's own pages (js/data.js) say of this step; a handshake at the
     end. No thought is spent on it: the way is the one they know, the words are the step's own. He walks at the visitor's pace and
     waits; left behind too long, he lets it go. ---- */
  let insp = null, shake = null; const _hs = new V(), _hp = new V();
  const canInsp = () => !insp && !touring && !wasOut && !M.seated && !E.inLift && !E.thinking && player.on && !player.seated && Math.abs(pl.y - M.pos.y) < 0.8 && dM() < (cfg.ask || 3.2) + 0.6;
  const tell = async (text) => { bar.line(NAME, text); M.loop = 'talk'; M.talking = true; try { await aloud(NAME, text, WOMAN); } finally { M.talking = false; M.loop = 'idle'; } };
  function inspect() { if (!canInsp()) return; const S = window.MC && MC.STEPS || [], st = S.find((x) => x.slug === ID) || {}, job = insp = { stop: false, at: '' };
    const lines = (st.about || []).concat(st.stops && st.stops.length ? ['What is dealt with here: ' + st.stops.join(', ') + '.'] : [], (st.papers || []).map((q) => q.name + '. ' + q.text), st.storiesIntro ? [st.storiesIntro] : []).map((x) => String(x).slice(0, 230)); if (!lines.length) for (const x of (window.MC && MC.FACTS || []).slice(0, 4)) lines.push(String(x).slice(0, 230));
    let li = 0; const next = () => (li < lines.length ? lines[li++] : ''), ok = () => alive && !job.stop && !wasOut;
    const with_ = () => Math.hypot(dM(), M.pos.y - pl.y) < 6.5;
    const to = async (key) => { if (E.cur !== key || Math.hypot(M.pos.x - SP[key].p[0], M.pos.z - SP[key].p[1]) > 0.6) { E.firm = true; try { if (!E.lead(key)) return false; await M.until(() => E.mode !== 'lead' && !E.inLift, 600); } finally { E.firm = false; } if (E.cur !== key) return false; } M.look = eye; if (!(await M.until(with_, 30))) return false; return ok(); };
    const keys = KEYS.filter((k) => SP[k]), floors = Object.keys(SP).filter((k) => SP[k].lift != null).sort((a, b) => SP[a].y - SP[b].y);
    /* a tall building is not walked floor by floor to the last: three of its floors, the top among them */
    const up = floors.length > 3 ? [floors[0], floors[Math.floor(floors.length / 2)], floors[floors.length - 1]] : floors;
    if (scripted) M.halt(); E.end(); E.stop(); voice.hush && voice.hush();
    run(async () => { let done = false; try { await new Promise((r) => setTimeout(r, 0)); scripted = true; touring = false; tourAsk = false;
        M.look = eye; await face(); await tell('Of course, sir. Let me walk you round' + (st.name ? ' ' + (/^the /i.test(st.name) ? '' : 'the ') + st.name + ' building' : '') + (st.full ? ': ' + st.full.charAt(0).toLowerCase() + st.full.slice(1) + '.' : '.')); if (!ok()) return;
        for (const k of keys) { job.at = k; if (!(await to(k))) return; const sp = SP[k]; if (sp.at) { M.look = new V(sp.at[0], fy + (sp.lookY || 1.6), sp.at[1]); await M.turn(Math.atan2(sp.at[0] - M.pos.x, sp.at[1] - M.pos.z) + 0.5); M.once('Point').catch(() => {}); await M.wait(0.9); } M.look = eye; const l = next(); if (l) await tell(l); await M.wait(0.5); if (!ok()) return; }
        for (const k of up) { job.at = k; if (!(await to(k))) return; const f = LIFT.floors[SP[k].lift]; M.look = null; await M.turn(M.th + 2.4); M.once('Point').catch(() => {}); await M.wait(0.9); M.look = eye; await tell((f.name ? 'This is the ' + String(f.name).charAt(0).toLowerCase() + String(f.name).slice(1) : 'This is floor ' + f.label) + ', sir.' + (next() ? ' ' + lines[li - 1] : '')); await M.wait(0.5); if (!ok()) return; }
        /* the end of it: up to him, a hand held out, his taken */
        job.at = 'end'; M.look = eye; E.firm = true; /* they come up to him for the hand; they must not step out of his way now */ if (!(await M.until(() => with_() && player.v < 0.2 && !player.seated && Math.abs(pl.y - M.pos.y) < 0.4, 30))) return;
        { const d = dM() || 1, ux = (M.pos.x - pl.x) / d, uz = (M.pos.z - pl.z) / d; if (d > 1.05 || d < 0.8) await M.go([[pl.x + ux * 0.92, M.pos.y, pl.z + uz * 0.92]], 0.9, true).catch(() => {}); await face(); }
        if (!ok() || dM() > 1.5) return;
        { const w = host.localToWorld(_w.set(pl.x, pl.y, pl.z)); if (foot && foot.active) foot.pin = { x: w.x, z: w.z, y: w.y, th: Math.atan2(M.pos.x - pl.x, M.pos.z - pl.z) + hostYaw, speed: 0, run: false }; }
        shake = { t: 0, T: 2.9 }; tell('That is the whole of it, sir. Thank you for walking round with me.').catch(() => {}); await new Promise((r) => { shake.done = r; }); done = true; tourDone = true; await nap(0.8);
      } finally { E.firm = false; if (shake) { const r = shake.done; shake = null; M.drop('R'); if (r) r(); } if (foot && foot.pin && job.at === 'end') foot.pin = null; insp = null;
        if (alive) { if (!done && !wasOut && !job.quiet) { M.look = eye; bar.line(NAME, 'We can go on another time, sir.'); } M.look = null; if (!wasOut && !E.minded) { E.goHome(); await M.until(() => Math.hypot(M.pos.x - POST[0], M.pos.z - POST[2]) < 0.5 && Math.abs(M.pos.y - fy) < 0.5 || wasOut, 240).catch(() => {}); } }
        scripted = false; greeted = false; after = true; } }); }
  function shakeTick(dt) { if (!shake) return; shake.t += dt; if (M._path) M.halt(); /* nothing walks them off while the hand is held */ { /* a hand is only taken at arm's length: they close the last of the gap as the hand comes up */ const d0 = dM(); if (d0 > 0.95 && d0 < 2.6 && !M._path) { const st = Math.min(d0 - 0.92, dt * 1.3); M.pos.x += (pl.x - M.pos.x) / d0 * st; M.pos.z += (pl.z - M.pos.z) / d0 * st; } } const k = Math.max(0, Math.min(1, Math.min(shake.t / 0.55, (shake.T - shake.t) / 0.5))), e = k * k * (3 - 2 * k), d = dM() || 1, ux = (M.pos.x - pl.x) / d, uz = (M.pos.z - pl.z) / d;
    const bob = shake.t > 0.6 && shake.t < shake.T - 0.6 ? Math.sin((shake.t - 0.6) * 12.5) * 0.028 : 0; _hs.set(pl.x + ux * d * 0.5, pl.y + 1.03 + bob, pl.z + uz * d * 0.5);
    if (e > 0.02) M.reach('R', _hs.x - ux * 0.035, _hs.y - (1 - e) * 0.22, _hs.z - uz * 0.035); else M.drop('R');
    if (player.rig && e > 0.02) { host.localToWorld(_hp.copy(_hs)); _hp.y -= (1 - e) * 0.22; const th = foot ? foot.st.th : 0; _w.set(-Math.cos(th) * 0.6, -1, Math.sin(th) * 0.6).addScaledVector(_v.set(Math.sin(th), 0, Math.cos(th)), -0.3); armTo(player.rig, 'R', _hp, _w, e); }
    else if (foot && foot.who && foot.who.hold && e > 0.02) { host.localToWorld(_hp.copy(_hs)); _hp.y -= (1 - e) * 0.22; foot.who.hold(_hp, e); }   /* the client: his own hand comes up to meet it (js/client/client.js) */
    if (shake.t >= shake.T || !alive) { const r = shake.done; shake = null; M.drop('R'); if (foot) foot.pin = null; if (r) r(); } }

  /* journey-mode short explanation: the manager stays by the door and says
     the first sentence of each stop, max four parts, each raced against a
     timer. No walking, no following, no brain wait. The objective card
     caps it too and can finish/skip it at any moment. */
  const quickParts = 4;
  const canQuick = () => !quick && !insp && !touring && !wasOut && inRoom() && dM() < 6;
  function finishQuick() {
    gen++; quick = null; touring = false; tourAsk = false;
    if (insp) { insp.stop = true; insp.quiet = true; }
    voice.hush && voice.hush(); hush(); M.talking = false; M.loop = 'idle'; M.halt && M.halt();
    E.end(); E.stop(); tourDone = true; after = true;
    if (!wasOut) run(async () => { await home().catch(() => {}); });
    return true;
  }
  function speakQuick(auto) {
    if (!canQuick()) return false;
    const g = ++gen, job = quick = { part: 0 };
    E.end(); E.stop(); voice.hush && voice.hush(); hush(); M.halt && M.halt();
    touring = false; tourAsk = false; scripted = false; greeted = true;
    const lines = managerTalk(ID);
    run(async () => {
      try {
        M.look = eye; await face().catch(() => {});
        for (let i = 0; i < lines.length; i++) {
          job.part = i + 1; M.look = eye; M.once('Point').catch(() => {});
          for (const sent of lines[i].match(/[^.!?]+[.!?]/g) || [lines[i]]) {
            if (g !== gen || quick !== job) return;
            bar.line(NAME, sent.trim()); M.loop = 'talk'; M.talking = true;
            const secs = Math.min(7, Math.max(3.6, sent.length / 11));
            await Promise.race([aloud(NAME, sent.trim(), WOMAN), new Promise((r) => setTimeout(r, secs * 1000))]);
            hush(); M.talking = false; M.loop = 'idle';
            await new Promise((r) => setTimeout(r, 400));
          }
        }
        if (g === gen && quick === job) { quick = null; tourDone = true; after = true; }
      } catch (e) { if (quick === job) { quick = null; tourDone = true; } }
    });
    return true;
  }
  /* ---- Auto manager tour: greet, then lead the client to three real
     stops (main screen, work area, benefit/next step), point at the
     screen with a Sample D highlight on it, explain clearly sentence by
     sentence. job.target tells js/tour.js where the client stands and
     what to frame; the objective card owns the cap/skip, so this can
     never stall the journey. ---- */
  let tourJob = null;
  const hl = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 40),
    new THREE.MeshBasicMaterial({ color: 0xf26a1b, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
  hl.visible = false; hl.renderOrder = 15; G.add(hl); own.push(hl.geometry, hl.material);
  const worldPt = (x, y, z) => { const w = host.localToWorld(new V(x, y, z)); return { x: w.x, y: w.y, z: w.z }; };
  function speakTour() {
    if (!canQuick() || tourJob) return false;
    const stops = cfg.stops.slice(0, 3), data = managerTour(ID);
    if (stops.length < 3 || data.length < 3) return false;
    const g = ++gen, job = tourJob = { stop: 0, phase: 'greet', part: 1, t01: 0, target: null };
    E.end(); E.stop(); voice.hush && voice.hush(); hush(); M.halt && M.halt();
    touring = true; tourAsk = false; scripted = false; greeted = true;
    const lines = managerTalk(ID);
    const sayLine = async (line) => {
      for (const sent of line.match(/[^.!?]+[.!?]/g) || [line]) {
        if (g !== gen || tourJob !== job) return false;
        bar.line(NAME, sent.trim()); M.loop = 'talk'; M.talking = true;
        const secs = Math.min(7, Math.max(3.6, sent.length / 11));
        const t0 = Date.now();
        await Promise.race([aloud(NAME, sent.trim(), WOMAN),
          new Promise((r) => setTimeout(r, secs * 1000))]);
        job.t01 = Math.min(1, (Date.now() - t0) / (secs * 1000));
        hush(); M.talking = false; M.loop = 'idle';
        await new Promise((r) => setTimeout(r, 400));
      }
      return g === gen && tourJob === job;
    };
    run(async () => {
      try {
        M.look = eye; await face().catch(() => {}); M.once('Wave').catch(() => {});
        job.target = { stand: worldPt(pl.x, fy, pl.z), screen: worldPt(mc.door[0], fy + 1.6, mc.door[1]), path: [] };
        if (!(await sayLine(lines[0]))) return;
        for (let i = 0; i < 3; i++) {
          if (g !== gen || tourJob !== job) return;
          const st = stops[i], d = data[i];
          job.stop = i + 1; job.part = i + 2; job.phase = 'walk'; job.t01 = 0;
          const standW = worldPt(d.client[0], fy, d.client[1]);
          const screenW = worldPt(st.at[0], fy + (st.lookY || 1.6), st.at[1]);
          job.target = { stand: standW, screen: screenW, title: d.title, bullets: d.bullets,
            path: st.path.map((q) => worldPt(q[0], fy, q[1])) };
          bar.line(NAME, 'Please come with me. Stop ' + (i + 1) + ' of 3: ' + d.title + '.');
          M.look = null;
          if (st.path.length) await Promise.race([M.go(st.path.map((q) => [q[0], fy, q[1]])),
            new Promise((r) => setTimeout(r, 20000))]);
          if (g !== gen || tourJob !== job) return;
          /* wait for the client to arrive beside him, capped */
          await M.until(() => Math.hypot(pl.x - d.client[0], pl.z - d.client[1]) < 1.6, 14).catch(() => {});
          if (g !== gen || tourJob !== job) return;
          job.phase = 'explain';
          hl.position.set(st.at[0], fy + (st.lookY || 1.6), st.at[1]);
          hl.lookAt(host.localToWorld(new V(d.client[0], fy + 1.5, d.client[1])));
          hl.visible = true;
          M.look = new V(st.at[0], fy + (st.lookY || 1.6), st.at[1]);
          await M.turn(Math.atan2(st.at[0] - M.pos.x, st.at[1] - M.pos.z) + 0.45).catch(() => {});
          M.once('Point').catch(() => {});
          await new Promise((r) => setTimeout(r, 700));
          M.look = eye;
          if (!(await sayLine(d.line))) return;
          hl.visible = false;
          await new Promise((r) => setTimeout(r, 350));
        }
        if (g === gen && tourJob === job) { job.phase = 'done'; tourJob = null; touring = false; tourDone = true; after = true;
          run(async () => { await home().catch(() => {}); }); }
      } catch (e) { if (tourJob === job) { tourJob = null; touring = false; tourDone = true; } hl.visible = false; }
    });
    return true;
  }
  function finishTour() {
    if (!tourJob) return finishQuick();
    gen++; tourJob = null; touring = false; hl.visible = false;
    voice.hush && voice.hush(); hush(); M.talking = false; M.loop = 'idle'; M.halt && M.halt();
    E.end(); E.stop(); tourDone = true; after = true;
    if (!wasOut) run(async () => { await home().catch(() => {}); });
    return true;
  }
  return { dbg: { M, staff, G, E, typists, why: () => ({ room: inRoom(), pl: [pl.x, pl.y, pl.z].map((v) => +v.toFixed(2)), team: team().map((q) => q.name), free: freeSeats().length, think: E.thinking, m: [wasOut, M.seated, E.inLift, touring, +M.pos.y.toFixed(2), M.has('Sit down'), M.has('Stand up')], typ: typists.map((sx) => [!!sx.off, !!sx.d.stand, sx.d.fy, sx.P.has('Sit down'), !!sx.busy]), later: later.length }) },
    tick(dt) { t += dt; pl.copy(player.w); host.worldToLocal(pl); if (!inRoom()) tourDone = false; eye.set(pl.x, pl.y + (player.seated ? 1.2 : 1.55), pl.z);
      { const o = life.company.has(CID); if (o !== wasOut) { wasOut = o; M.show(!o); ring.off = o; if (!o) { M.look = null; M.loop = 'idle'; M.place(POST[0], fy, POST[2], doorYaw); after = true; } } if (!o) { managerTick(dt); if (!life.company.has(CID)) { E.tick(dt); M.tick(dt); } } } if (later.length) wake(); if (!left && !meet && day && !day.work && typists.length) { left = true; typists.forEach(leave); } for (const s of typists) { s.tick(dt); s.P.tick(dt); }
      if (meet) for (const q of meet.who) if (q.E) q.E.tick(dt);
      shakeTick(dt); if (hl.visible) { const k = 1 + 0.12 * Math.sin(t * 5); hl.scale.setScalar(k); } if (insp && (wasOut || E.minded)) { insp.stop = true; insp.quiet = true; }
      if (!wasOut) { _w.copy(M.pos); host.localToWorld(_w); ring.x = _w.x; ring.z = _w.z; } deskTalk(); if (voice.busy) voice.volume(1.25 - dM() / 9); },
    /* the guided journey's manager gate (js/tour.js): who runs this building, where he stands in the world,
       whether the visitor can speak with him now, and whether a proper interaction has completed this visit
       (the recorded tour, the walk round, or a spoken exchange with his mind) */
    managerInfo() { if (wasOut) return null; const w = host.localToWorld(new V(M.pos.x, M.pos.y, M.pos.z));
      const canSpeak = inRoom() && (canQuick() || canInsp() || can() || (brain.ready && dM() < 6));
      return { id: ID, name: NAME, x: w.x, y: w.y, z: w.z, dist: dM(), canSpeak, parts: quickParts,
        busy: touring || !!insp || !!quick || E.thinking || !!M.talking,
        spoke: tourDone, speakQuick, speakTour, finish: finishTour,
        tourState: tourJob ? { stop: tourJob.stop, phase: tourJob.phase, part: tourJob.part, t01: tourJob.t01, target: tourJob.target } : null,
        speak() { if (canInsp()) { inspect(); return true; } if (can()) { tourAsk = true; return true; }
          if (brain.ready && inRoom() && dM() < 6) { E.hear('Hello ' + NAME + ', please show me round this building and tell me what happens here.'); return true; } return false; } }; },
    hint: () => !wasOut && can() ? 'Take the tour' : '', act() { if (!can()) return false; tourAsk = true; return true; },
    alts() { if (meet) return meet.at === 'over' ? [] : [{ key: 'R', label: 'End the meeting', run: () => { meet.stop = true; } }]; if (canMeet()) return [{ key: 'R', label: 'Call ' + list(team().slice(0, Math.min(3, freeSeats().length)).map((q) => q.name)) + ' to a meeting', run: meeting }];
      if (insp) return insp.at === 'end' ? [] : [{ key: 'R', label: 'Tell ' + NAME + ' that is enough', run: () => { insp.stop = true; insp.quiet = true; bar.line(NAME, 'As you wish, sir.'); E.stop(); M.halt && M.halt(); } }]; return canInsp() ? [{ key: 'R', label: 'Ask ' + NAME + ' to walk you round the building', run: inspect }] : []; }, get insp() { return insp; }, get meet() { return meet; }, get shake() { return shake; },
    dispose() { if (alive && E.mode === 'follow' && !life.company.has(CID)) handOver(); alive = false; E.dispose(); if (meet) { meet.stop = true; for (const q of meet.who) if (q.E) { q.E.dispose(); q.E = null; } } voice.stop(); solids.remove([ring]); for (const p of got) p.dispose(); for (const o of own) o.dispose(); host.remove(G); } };
}
