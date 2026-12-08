/* Mind Curator World — the people of Build's cafe (the ground floor of js/in/build.js, same local metres).
   The manager stands by the door. He sees you come in, greets you, and on your word walks you round: the step on the
   wall, the live site on the screen, the counter, and the way up. Behind the counter someone takes your order and makes
   it: coffee at the machine, a burger on the grill, pizza in the oven; it is set on the counter for you to take, carry
   to a seat and finish. Two people sit at the long table, one with a coffee, one with a burger. */
import * as THREE from 'three';
import { CANCEL } from '../people.js';
import { FULL } from '../life.js';
import { HOLD, sipper, muncher, palmAt } from '../acts.js';
import { LV } from '../../lm/build.js';
import { brain, mind, speak as aloud, caption, bar, hush } from '../brain.js';
import { embody } from '../mindbody.js';

const PI = Math.PI, V = THREE.Vector3;
const WHO = { manager: 'manager-m', worker: 'cafe-worker-woman-26', a: 'street-man-33', b: 'street-man-68' };

export default async function ({ env, host, place, people, voice, food, player, life, q, solids, day, foot }) {
  const fy = LV.Y0 + 0.04, G = new THREE.Group(); G.userData.ghost = true; host.add(G);
  const ID = 'build', TOP = fy + 1.09, BAR = fy + 0.918, TABLE = fy + 0.775, AX = 2.06;   /* counter top, back bar top, table top, the aisle behind the counter */
  const pl = new V(), eye = new V(), _v = new V(), _w = new V(); let alive = true, t = 0;
  /* the two small tables at the glass, named so that what is carried to them is set down on them (see life.js) */
  place.tops = [[-4.25, 2.2], [1.45, 2.2]].map(([x, z]) => { const w = host.localToWorld(new V(x, fy, z)); return { x: w.x, z: w.z, r: 0.42, h: 0.762 }; });
  const run = (f) => f().catch((e) => { if (e !== CANCEL) { console.error(e); (window.MCW && MCW.errors || []).push('build life: ' + (e && e.message || e)); } });
  const inRoom = () => player.on && pl.x > -5.5 && pl.x < 2.9 && pl.z > -4.2 && pl.z < 3.25 && Math.abs(pl.y - fy) < 0.7;
  const dist = (P) => Math.hypot(P.pos.x - pl.x, P.pos.z - pl.z);
  const near = (x, z) => player.on && Math.abs(pl.y - fy) < 0.7 && Math.hypot(x - pl.x, z - pl.z) < 0.55;
  const say = (P, who, key, name) => { P.talking = true; return voice.say(ID, who, key, name).then((ok) => { P.talking = false; return ok; }); };

  /* until the counter and the others are finished: the manager alone, his greeting and his tour */
  async function managerOnly() {
    const M = await people.spawn({ model: WHO.manager, host: G, height: 1.78 }); if (!alive) { M.dispose(); return { tick() {}, hint: () => '', act: () => false, dispose() {} }; }
    const ring = solids.circle(0, 0, 0.3); M.blocked = near; const POST = [-0.25, fy, 1.6], door = Math.atan2(-1.39 - POST[0], 3.3 - POST[2]); M.place(POST[0], fy, POST[2], door);
    let greeted = false, tourAsk = false, touring = false; const dM = () => Math.hypot(M.pos.x - pl.x, M.pos.z - pl.z), face = () => M.turn([pl.x, pl.z]);
    const speak = async (key) => { M.loop = Math.random() < 0.5 ? 'talk2' : 'talk'; const ok = await voice.say(ID, 'manager', key, 'Manager'); M.loop = 'idle'; return ok; };
    const home = async () => { M.look = null; await M.go(M.pos.z < 1.0 ? [[0.35, fy, M.pos.z], [0.35, fy, 1.45], POST] : [POST]); await M.turn(door); };
    const STOPS = [{ key: 't1', path: [[0.35, fy, 1.5], [0.35, fy, -1.55], [-1.75, fy, -1.75]], at: [-3.55, -4.2], lookY: 2.0 }, { key: 't2', path: [[-0.75, fy, -2.45]], at: [-0.45, -4.2], lookY: 2.0 },
      /* t3 (the counter) joins when ordering does */ { key: 't4', path: [[0.35, fy, -1.55], [0.35, fy, 1.45], [POST[0], fy, POST[2]]], at: [2.9, 3.6], lookY: 2.2 }];
    run(async () => { for (;;) {
      M.look = null; await M.until(inRoom); await M.wait(0.5); M.look = eye; await face(); M.once('Wave'); await speak('hello'); greeted = true;
      { const d = dM(); if (d > 2.3) { const k = (d - 1.7) / d; await M.go([[Math.max(-3.0, Math.min(0.5, M.pos.x + (pl.x - M.pos.x) * k)), fy, Math.max(1.3, Math.min(1.85, M.pos.z + (pl.z - M.pos.z) * k))]]); await face(); } }
      tourAsk = false; let gone = 0; await M.until(() => { gone = inRoom() ? 0 : gone + 1; return tourAsk || gone > 240; });
      if (!tourAsk) { greeted = false; await home(); continue; }
      touring = true; let ok = true;
      for (const s of STOPS) { M.look = null; await M.go(s.path); M.look = eye; await face();
        if (!(await M.until(() => dM() < 4.2 && inRoom(), 9))) { await speak('wait'); if (!(await M.until(() => dM() < 4.2 && inRoom(), 25))) { ok = false; break; } }
        M.look = new V(s.at[0], fy + s.lookY, s.at[1]); await M.turn(Math.atan2(s.at[0] - M.pos.x, s.at[1] - M.pos.z) + 0.5); M.once('Point'); await M.wait(0.9); M.look = eye; await speak(s.key); await M.wait(0.4); }
      touring = false; tourAsk = false; if (!ok) await home(); else await speak('bye');
      M.look = null; await M.turn(door); await M.until(() => !inRoom()); greeted = false; await M.wait(4); } });
    const can = () => greeted && !touring && !tourAsk && inRoom() && dM() < 2.4;
    return { tick(dt) { pl.copy(player.w); host.worldToLocal(pl); eye.set(pl.x, pl.y + (player.seated ? 1.2 : 1.55), pl.z); M.tick(dt); _w.copy(M.pos); host.localToWorld(_w); ring.x = _w.x; ring.z = _w.z; if (voice.busy) voice.volume(1.25 - dM() / 9); },
      hint: () => can() ? 'Take the tour' : '', act() { if (!can()) return false; tourAsk = true; return true; },
      dispose() { alive = false; voice.stop(); solids.remove([ring]); M.dispose(); host.remove(G); } };
  }

  /* ---- the working side: machine, grill and oven on the back bar, the menu over them ---- */
  if (!FULL) return managerOnly();
  const esp = food.espresso(), grill = food.grill(), oven = food.oven(); const made = [esp, grill, oven];
  const setM = (m, z, s = 1) => { m.group.position.set(2.705, BAR, z); m.group.rotation.y = -PI / 2; m.group.scale.setScalar(s); G.add(m.group); };
  setM(esp, -3.2, 0.92); setM(grill, -2.2, 0.9); setM(oven, -1.2, 0.86);
  const spot = (m, p) => { m.group.updateWorldMatrix(true, false); _v.copy(p); m.group.localToWorld(_v); return G.worldToLocal(_v.clone()); };
  const menu = (() => { const c = document.createElement('canvas'); c.width = 1536; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#16171a'; g.fillRect(0, 0, 1536, 256);
    const F = (w, px) => w + ' ' + px + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    [['COFFEE', 'Made to order at the machine'], ['BURGER', 'Seared on the grill'], ['PIZZA', 'Baked in the stone oven']].forEach(([a, b], i) => { const x = 256 + i * 512; g.fillStyle = '#f2f0ea'; g.font = F(300, 84); g.fillText(a, x, 104); g.fillStyle = '#c9a36a'; g.font = F(400, 30); g.fillText(b, x, 186); if (i) { g.fillStyle = '#3a3c42'; g.fillRect(i * 512 - 1, 50, 2, 156); } });
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = env.aniso || 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.5), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.9 })); m.rotation.y = -PI / 2; m.position.set(2.918, fy + 2.62, -2.2); G.add(m);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.56, 3.06), new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.6 })); fr.position.set(2.938, fy + 2.62, -2.2); G.add(fr);
    return { dispose() { tex.dispose(); m.geometry.dispose(); m.material.dispose(); fr.geometry.dispose(); fr.material.dispose(); } }; })();
  /* where you stand to order each thing, and where it is set down for you */
  const ZONES = [{ kind: 'coffee', z0: -3.7, z1: -2.7, pick: -3.05, label: 'Order a coffee', m: esp, mz: -3.2 }, { kind: 'burger', z0: -2.7, z1: -1.72, pick: -1.82, label: 'Order a burger', m: grill, mz: -2.2 }, { kind: 'pizza', z0: -1.72, z1: -0.9, pick: -1.22, label: 'Order pizza', m: oven, mz: -1.2 }];
  const zone = () => { if (!player.on || Math.abs(pl.y - fy) > 0.7 || pl.x < 0.1 || pl.x > 1.2) return null; for (const z of ZONES) if (pl.z >= z.z0 && pl.z < z.z1) return z; return null; };
  let order = null, ready = null, greeted = false, hiSaid = false; const junk = [];

  /* ---- the people ---- */
  const few = q && q.tier === 0 && !/[?&]people=all/.test(location.search);
  const [M, W, A, B] = await Promise.all([people.spawn({ model: WHO.manager, host: G, height: 1.78 }), people.spawn({ model: WHO.worker, host: G, height: 1.64 }), people.spawn({ model: WHO.a, host: G, height: 1.76 }), few ? null : people.spawn({ model: WHO.b, host: G, height: 1.7 })]);
  const all = [M, W, A, B].filter(Boolean);
  if (!alive) { all.forEach((p) => p.dispose()); return { tick() {}, hint: () => '', act: () => false, dispose() {} }; }
  const rings = all.map((p) => ({ p, c: solids.circle(0, 0, 0.3) }));
  { const _ww = new V(), wall = (x, z) => { host.localToWorld(_ww.set(x, fy + 0.6, z)); return !!(place.vox && (place.vox.solid(_ww.x, _ww.y, _ww.z) || place.vox.solid(_ww.x, _ww.y - 0.35, _ww.z))); }; M.wall = wall; }
  for (const p of all) p.blocked = near;
  const POST = [-0.25, fy, 1.6];
  M.place(POST[0], fy, POST[2], Math.atan2(-1.39 - POST[0], 3.3 - POST[2])); W.place(AX, fy, -1.9, -PI / 2);

  /* the two at the long table: seated, hands on the table, a cup and a plate in front of them */
  function seat(P, sx, sz, face) { P.seated = true; P.place(sx + Math.sin(face) * 0.55, fy, sz + Math.cos(face) * 0.55, face);
    const sw = host.localToWorld(_v.set(P.pos.x, fy, P.pos.z)); place.seats = place.seats.filter((s) => Math.hypot(s.x - sw.x, s.z - sw.z) > 0.35);
    const f = [Math.sin(face), Math.cos(face)], r = [-Math.cos(face), Math.sin(face)], at = (a, b) => [sx + f[0] * b + r[0] * a, sz + f[1] * b + r[1] * a];   /* a to his right, b ahead of the chair */
    const R = at(0.17, 0.36), L = at(-0.17, 0.34); P.rest = () => { P.reach('R', R[0], TABLE + 0.018, R[1]); P.reach('L', L[0], TABLE + 0.018, L[1]); }; P.rest(); P.at = at; return P; }
  seat(A, -2.35, -0.7, 0); if (B) seat(B, -1.05, 0.8, PI);
  const things = [];
  function eater(P, kind) {
    if (kind === 'coffee') { const cup = food.cup('coffee'); G.add(cup.group); things.push(cup); const c = P.at(0.2, 0.5); return sipper(P, cup, [c[0], TABLE, c[1]]); }
    const plate = food.plate(0.22), bg = food.burger(); G.add(plate.group); G.add(bg.group); things.push(plate, bg); const c = P.at(0, 0.5); plate.group.position.set(c[0], TABLE, c[1]);
    return muncher(P, bg, [c[0], TABLE + plate.top, c[1]]);
  }
  const eats = [eater(A, 'coffee')]; if (B) eats.push(eater(B, 'burger'));
  /* they look about: at each other, at you if you come close, at nothing */
  const gaze = (P, other) => run(async () => { for (;;) { await P.wait(3 + Math.random() * 5); const r = Math.random();
    if (dist(P) < 2.6 && r < 0.6) P.look = eye; else if (other && r < 0.75) P.look = new V(other.pos.x - Math.sin(other.th) * 0.5, fy + 1.2, other.pos.z - Math.cos(other.th) * 0.5); else P.look = null; } });
  gaze(A, B); if (B) gaze(B, A);

  /* ---- the manager ---- */
  let tourAsk = false, touring = false;
  M.pace = 1.3;
  const face = (P) => P.turn([pl.x, pl.z]), eyes = (P) => { P.look = eye; };
  const STOPS = [
    { key: 't1', path: [[0.35, fy, 1.5], [0.35, fy, -1.55], [-1.75, fy, -1.75]], at: [-3.55, -4.2], lookY: 2.0 },
    { key: 't2', path: [[-0.75, fy, -2.45]], at: [-0.45, -4.2], lookY: 2.0 },
    { key: 't3', path: [[0.4, fy, -1.5]], at: [1.45, -1.9], lookY: 1.6 },
    { key: 't4', path: [[0.35, fy, 1.45], [POST[0], fy, POST[2]]], at: [2.9, 3.6], lookY: 2.2 }];
  async function speak(key) { M.loop = Math.random() < 0.5 ? 'talk2' : 'talk'; const ok = await say(M, 'manager', key, 'Manager'); M.loop = 'idle'; return ok; }
  /* ---- his own mind and body (js/npc/mindbody.js): told who he is and what he knows; what he does with it is his ---- */
  /* the ways of the building, as corners he can walk between: the cafe, out of its door, along the front, up the steel stair, into each room */
  const NODES = { post: [POST[0], POST[2]], aisle_s: [0.35, 1.45], aisle_m: [0.35, 0.1], aisle_n: [0.35, -1.55], panel: [-1.75, -1.75], screen: [-0.75, -2.45], counter: [0.4, -1.5],
    door_in: [-1.39, 2.4], door_out: [-1.39, 4.7], foot: [7.65, 5.2], f1a: [7.65, -2.2], f1b: [6.45, -2.2], land1: [6.45, 3], r1a: [2.91, 2.6], phone: [2.91, 0.8],
    f2a: [7.65, 3], f2b: [7.65, -2.2], f2c: [6.45, -2.2], land2: [6.45, 3], r2a: [5.0, 3.4], r2b: [2.05, 3.4], work: [2.05, 1.6],
    f3a: [7.65, 3], f3b: [7.65, -2.2], f3c: [6.45, -2.2], land3: [6.45, 3], r3a: [4.8, 3.1], r3b: [4.8, 1.8], every: [2.7, 1.85] };
  const LINKS = 'post-aisle_s aisle_s-aisle_m aisle_m-aisle_n aisle_n-panel aisle_n-screen panel-screen aisle_n-counter post-door_in aisle_s-door_in door_in-door_out door_out-foot foot-f1a f1a-f1b f1b-land1 land1-r1a r1a-phone land1-f2a f2a-f2b f2b-f2c f2c-land2 land2-r2a r2a-r2b r2b-work land2-f3a f3a-f3b f3b-f3c f3c-land3 land3-r3a r3a-r3b r3b-every'.split(' ').map((s) => s.split('-'));
  const SP = {
    entrance: { n: 'post', at: [-1.39, 3.3], lookY: 1.5, what: 'your usual place by the cafe door' },
    build_panel: { n: 'panel', at: [-3.55, -4.2], lookY: 2.0, what: 'cafe wall panel explaining the mobile-first build' },
    website_screen: { n: 'screen', at: [-0.45, -4.2], lookY: 2.0, what: 'cafe screen playing a live site the studio built' },
    counter: { n: 'counter', at: [1.45, -1.9], lookY: 1.6, what: 'the cafe counter, where Meera cooks' },
    long_table: { n: 'aisle_m', at: [-1.7, 0.05], lookY: 1.0, what: 'the long table for guests' },
    phone_room: { n: 'phone', at: [2.9, -1.6], lookY: 1.5, what: 'upstairs, first room: five studio sites at phone size' },
    workroom: { n: 'work', at: [2.6, -1.6], lookY: 1.4, what: 'upstairs, second room: the long desk with three screens' },
    every_screen_room: { n: 'every', at: [0, -1.2], lookY: 1.5, what: 'upstairs, top room: one site at three screen sizes, sofas, the terrace' } };
  for (const k in SP) { SP[k].p = NODES[SP[k].n]; if (!/room/.test(k)) SP[k].y = fy; }
  const route = (from, to) => { const a = SP[from] && SP[from].n, b = SP[to] && SP[to].n; if (!a || !b) return null; if (a === b) return [];
    const prev = { [a]: null }, q = [a]; while (q.length) { const c = q.shift(); if (c === b) break; for (const [x, y] of LINKS) { const n = x === c ? y : y === c ? x : null; if (n && !(n in prev)) { prev[n] = c; q.push(n); } } }
    if (!(b in prev)) return null; const out = []; for (let c = b; c !== a; c = prev[c]) out.unshift(NODES[c]); return out; };
  const CARD = (() => { const st = (window.MC && MC.STEPS || []).find((x) => x.slug === 'build') || {}, F = window.MC && MC.FACTS || [];
    return { name: 'Vikram', age: 41, job: 'the manager', place: 'the Build building (step 4 of the studio\'s 8: ' + (st.full || 'Mobile-first build') + ')',
      nature: 'You are easy-going and observant, with a dry sense of humour; you like your coffee strong and you like people.',
      facts: F.concat(st.about || [], st.stops && st.stops.length ? ['A website from the studio is: ' + st.stops.join(', ') + '.'] : [], ['The eight steps in order: ' + (MC.STEPS || []).map((x) => x.name).join(', ') + '.', 'The ground floor of this building is a cafe: coffee, burgers and pizza are made to order at the counter by your colleague Meera. Guests are not charged.', 'Upstairs, by the steel stair outside the cafe door, are three container rooms and a terrace.', 'To start a project or to ask what one costs, the visitor should go to the Contact building.']) }; })();
  const E = embody({ id: 'build.manager', show: 'Vikram', card: CARD, P: M, host, pl, eye, player, spots: SP, route, home: 'entrance', ring: rings[0].c, lift: '-', seats: () => place.seats, seatUse: (s0, on) => { place.seats = place.seats.filter((x) => x !== s0); if (!on) place.seats.push(s0); }, time: () => (day ? day.time : ''),
    here: () => player.on && Math.hypot(pl.x - POST[0], pl.z - POST[2]) < 16, where: () => (M.pos.y > fy + 9 ? 'upstairs on the top level' : M.pos.y > fy + 6 ? 'upstairs on the second level' : M.pos.y > fy + 3 ? 'upstairs on the first level' : M.pos.y > fy + 0.6 ? 'on the outside stair' : Math.abs(M.pos.x + 1.3) < 4.2 && M.pos.z < 3.3 && M.pos.z > -4.2 ? 'in the cafe, away from your usual place' : 'outside the building, on the forecourt'), onHome: () => { M.turn(Math.atan2(-1.39 - POST[0], 3.3 - POST[2])).catch(() => {}); } });
  /* with no mind to ask (no key, brains off, a refusal) he is as he was recorded: the greeting, and the tour if you ask for it */
  let scripted = false, awayT = 0, after = false;
  async function script() {
    scripted = true; try {
      M.look = null; await M.wait(0.5);
      eyes(M); await face(M); M.once('Wave'); await speak('hello'); greeted = true;
      /* a step or two towards you, staying in the clear floor by the door */
      { const d = dist(M); if (d > 2.3) { const k = (d - 1.7) / d, x = Math.max(-3.0, Math.min(0.5, M.pos.x + (pl.x - M.pos.x) * k)), z = Math.max(1.3, Math.min(1.85, M.pos.z + (pl.z - M.pos.z) * k)); await M.go([[x, fy, z]]); await face(M); } }
      tourAsk = false; let gone = 0;
      await M.until(() => { gone = inRoom() ? 0 : gone + 1; return tourAsk || gone > 240; });
      if (!tourAsk) { await home(); return; }
      touring = true; let ok = true;
      for (const s of STOPS) {
        M.look = null; await M.go(s.path); eyes(M); await face(M);
        if (!(await M.until(() => dist(M) < 4.2 && inRoom(), 9))) { await speak('wait'); if (!(await M.until(() => dist(M) < 4.2 && inRoom(), 25))) { ok = false; break; } }
        M.look = new V(s.at[0], fy + s.lookY, s.at[1]); await M.turn(Math.atan2(s.at[0] - M.pos.x, s.at[1] - M.pos.z) + 0.5); M.once('Point'); await M.wait(0.9); eyes(M);
        await speak(s.key); await M.wait(0.4);
      }
      touring = false; tourAsk = false; if (!ok) await home();
      M.look = null; await M.turn(Math.atan2(-1.39 - POST[0], 3.3 - POST[2])); await M.until(() => !inRoom()); await M.wait(4);
    } finally { scripted = false; greeted = false; touring = false; tourAsk = false; }
  }
  /* which of the two he is, moment to moment */
  function managerTick(dt) {
    if (E.minded) {
      const h = (player.on && Math.hypot(pl.x - POST[0], pl.z - POST[2]) < 16) || false; awayT = h ? 0 : awayT + dt;
      if (E.mode === 'follow' && (!player.on || Math.hypot(pl.x - POST[0], pl.z - POST[2]) > 34)) { E.stop(); awayT = 99; }
      if (E.failed || !brain.on || awayT > 20) { after = E.failed || !brain.on; E.end(); E.goHome(); }
      return; }
    if (scripted) return;
    if (after) { if (!inRoom()) after = false; return; }   /* his mind went quiet part-way: he does not greet twice */
    if (inRoom() && E.mode === 'stay') { if (brain.ready) { awayT = 0; E.begin('A visitor has just walked in through the cafe entrance.'); } else if (Math.hypot(M.pos.x - POST[0], M.pos.z - POST[2]) < 0.3) run(script); else E.goHome(); }
  }
  async function home() { M.look = null; const back = M.pos.z < 1.0 ? [[0.35, fy, M.pos.z], [0.35, fy, 1.45], POST] : [POST]; await M.go(back); await M.turn(Math.atan2(-1.39 - POST[0], 3.3 - POST[2])); }

  /* ---- behind the counter ---- */
  const carryPos = [0.2, 1.02, 0.3];
  const _pm = new V();
  async function setDown(obj, x, y, z, spec) { palmAt(W, 'R', spec, x, y, z, _pm); W.reach('R', _pm.x, _pm.y, _pm.z); await W.until(() => W.hand.R.near, 1.2); W.hold('R', null); obj.position.set(x, y, z); obj.rotation.set(0, W.th + 0.5, 0); await W.wait(0.25); W.drop('R'); }
  async function pickUp(obj, spec) { palmAt(W, 'R', spec, obj.position.x, obj.position.y, obj.position.z, _pm); W.reach('R', _pm.x, _pm.y, _pm.z); await W.until(() => W.hand.R.near, 1.2); await W.wait(0.15); W.hold('R', obj, spec); W.carry('R', carryPos[0], carryPos[1], carryPos[2]); await W.wait(0.6); }
  /* ---- her own mind: she is told she runs the counter and what is going on; what she says, and whether she starts making something
     the visitor has asked for in words, is hers to decide. With no mind she says her recorded lines. ---- */
  const WCARD = { name: 'Meera', age: 26, job: 'the one who makes the coffee, the burgers and the pizza behind the counter', place: 'the cafe on the ground floor of the Build building', nature: 'You are quick, cheerful and proud of your coffee.',
    facts: (window.MC && MC.FACTS || []).concat(['You make three things to order: coffee at the espresso machine, burgers seared on the grill, pizza baked in the stone oven. Nothing else is on the menu.', 'Nothing here is charged for: visitors are the studio\'s guests.', 'When something is ready you set it on the counter for the visitor to take; they may sit at any table.', 'The manager by the entrance shows visitors round the building; for what a website costs, people go to the Contact building.', 'You stay behind the counter.']),
    spots: {}, gestures: [], actions: { make_coffee: 'start making a coffee for the visitor', make_burger: 'start making a burger', make_pizza: 'start making a pizza' }, rule: 'You stay behind the counter. Start making something only when the visitor has asked for it.' };
  let wm = null, wBusy = false; const wmind = () => (wm = wm || mind(WCARD));
  const wNow = () => ({ time: day ? day.time : '', you_are: order ? 'making a ' + order.kind : 'behind the counter, free', on_the_counter_waiting: ready ? 'a ' + ready.kind + ' for the visitor' : 'nothing', visitor_is_holding: life.carry ? life.carry.kind : 'nothing' });
  /* a line of her own for this moment, or her recorded one */
  async function wsay(key, happening) {
    if (brain.ready && !wBusy) { wBusy = true; try { const d = await wmind().think(Object.assign(wNow(), { happening: happening + ' (Nothing to start now: "action" is null.)' })); if (!alive) return false; if (d && d.say) { W.talking = true; await aloud('Meera', d.say, true); W.talking = false; return true; } if (d) return true; } finally { wBusy = false; } }
    return say(W, 'worker', key, 'Counter'); }
  async function wAnswer(text) {
    if (wBusy) return; wBusy = true;
    try { const u = Object.assign(wNow(), { happening: 'The visitor at the counter says to you: "' + text.replace(/"/g, "'") + '"' + (order || ready || life.carry ? ' (You cannot start another order just now.)' : '') });
      let d = await wmind().think(u); if (!d && brain.why === 'cap') { await W.wait(6); d = await wmind().think(u); }
      if (!alive) return; if (!d) { caption('', 'No answer just now.', 3); return; }
      eyes(W); if (d.say) { bar.line('Meera', d.say); W.talking = true; const was = W.loop; if (!order) W.loop = 'talk'; await aloud('Meera', d.say, true); if (!order) W.loop = was === 'talk' ? 'idle' : was; W.talking = false; }
      if (d.action && !order && !ready && !life.carry) { const z = ZONES.find((x) => 'make_' + x.kind === d.action); if (z) { order = z; order.told = true; } }
    } finally { wBusy = false; } }
  const WB = { name: 'Meera', hear: (x) => { eyes(W); caption('Meera', '\u2026', 8); run(() => wAnswer(x)); } };
  const atCounter = () => player.on && Math.abs(pl.y - fy) < 0.7 && pl.x > -0.2 && pl.x < 1.3 && pl.z > -3.9 && pl.z < -0.7;
  async function worker() {
    for (;;) {
      W.look = null; await W.until(() => !!order || (!hiSaid && !!zone() && !voice.busy));
      if (!order) { hiSaid = true; eyes(W); await W.turn(-PI / 2); await wsay('hi', 'A visitor has just come up to the counter.'); continue; }
      const z = order, kind = z.kind; eyes(W); if (!z.told) { W.loop = 'talk'; await wsay(kind, 'The visitor has ordered a ' + kind + ' at the counter. You are about to make it.'); W.loop = 'idle'; } z.told = false; W.look = null;
      await W.go([[AX, fy, z.mz]]); await W.turn(PI / 2);
      let main, fd = null, spec;
      if (kind === 'coffee') {
        const cup = food.cup('coffee'); things.push(cup); cup.setLevel(0); G.add(cup.group); main = cup; spec = HOLD.cup;
        /* a cup from the shelf, under the spout, and the shot is pulled */
        cup.group.position.set(2.79, fy + 1.555, -3.02); await pickUp(cup.group, spec); const s = spot(esp, esp.cupSpot); await setDown(cup.group, s.x, s.y, s.z, spec);
        W.look = s.clone(); esp.brew(cup, 6.5); W.reach('L', s.x, s.y + 0.22, s.z + 0.2); await W.wait(1.2); W.reach('L', s.x - 0.1, s.y + 0.02, s.z + 0.3); W.reach('R', s.x - 0.13, s.y + 0.03, s.z - 0.02); await W.until(() => !esp.busy, 14); W.drop('L'); W.drop('R'); await W.wait(0.4);
        await pickUp(cup.group, spec);
      } else {
        const m = z.m, s = spot(m, m.spot), plate = food.plate(0.22); things.push(plate); G.add(plate.group); plate.group.position.set(2.6, BAR, z.mz + 0.45); main = plate; spec = HOLD.plate;
        W.look = s.clone(); W.reach('R', s.x - 0.12, s.y + 0.16, s.z); await W.wait(0.9); kind === 'burger' ? m.cook(7) : m.bake(8); await W.wait(0.6); W.drop('R');
        /* he tends it while it cooks */
        for (let i = 0; m.busy && i < 6; i++) { await W.wait(1.6); if (!m.busy) break; W.reach('R', s.x - 0.1, s.y + 0.14, s.z + (i % 2 ? 0.06 : -0.06)); await W.wait(0.8); W.drop('R'); }
        await W.until(() => !m.busy, 14); W.reach('R', s.x - 0.08, s.y + 0.1, s.z); await W.wait(0.7); m.take();
        fd = kind === 'burger' ? food.burger() : food.pizzaSlice(); things.push(fd); plate.group.add(fd.group); fd.group.position.set(0, plate.top, 0); if (kind === 'pizza') fd.group.rotation.y = PI / 2;
        W.reach('R', plate.group.position.x, BAR + 0.1, plate.group.position.z); await W.wait(0.6); W.drop('R'); await W.wait(0.3);
        await pickUp(plate.group, spec);
      }
      W.look = null; await W.turn(-PI / 2); await W.go([[1.99, fy, z.pick]]); await W.turn(-PI / 2); eyes(W);
      await setDown(main.group, 1.43, TOP, z.pick, spec);
      ready = { kind, main, fd, z: z.pick }; order = null; await wsay('ready', 'You have just set the finished ' + kind + ' on the counter for the visitor.');
      await W.wait(0.6); W.look = null; await W.go([[AX, fy, Math.max(-3.0, Math.min(-1.4, z.pick))]]); await W.turn(-PI / 2);
    }
  }
  run(worker);

  return {
    dbg: { M, W, A, B, eats, esp, grill, oven, G, E, get ev() { return E.ev; }, get minded() { return E.minded; } },
    tick(dt) {
      t += dt; pl.copy(player.w); host.worldToLocal(pl); eye.set(pl.x, pl.y + (player.seated ? 1.2 : 1.55), pl.z);
      for (const e of eats) e.tick(dt);
      for (const p of all) p.tick(dt);
      for (const r of rings) { _w.copy(r.p.pos); host.localToWorld(_w); r.c.x = _w.x; r.c.z = _w.z; r.c.off = r.p.seated; }
      for (const m of made) m.tick(dt);
      for (let i = junk.length - 1; i >= 0; i--) { const j = junk[i]; j.t -= dt; if (j.t <= 0) { for (const o of j.objs) if (o.parent) o.parent.remove(o); junk.splice(i, 1); } }
      /* the one speaking is heard less from further off */
      if (voice.busy) { const P = voice.who === 'manager' ? M : W; voice.volume(1.25 - dist(P) / 9); }
      managerTick(dt); E.tick(dt);
      if (brain.ready && atCounter() && !player.seated) bar.offer(WB, Math.hypot(W.pos.x - pl.x, W.pos.z - pl.z) - 0.8);
    },
    hint() {
      const c = life.carry, z = zone();
      if (ready && !c && player.on && pl.x > 0.1 && pl.x < 1.25 && Math.abs(pl.z - ready.z) < 1.1) return ready.kind === 'coffee' ? 'Take the coffee' : ready.kind === 'burger' ? 'Take the burger' : 'Take the pizza';
      if (c && z) return c.kind === 'coffee' ? 'Hand back the cup' : 'Hand back the plate';
      if (!c && !order && !ready && z) return z.label;
      if (greeted && !touring && !tourAsk && inRoom() && dist(M) < 2.4) return 'Take the tour';
      return '';
    },
    act() {
      const c = life.carry, z = zone();
      if (ready && !c && player.on && pl.x > 0.1 && pl.x < 1.25 && Math.abs(pl.z - ready.z) < 1.1) { const r = ready; ready = null; const N = r.kind === 'coffee' ? 5 : 5;
        if (r.fd) { G.attach(r.fd.group); }
        life.give({ kind: r.kind, main: r.main.group, food: r.fd ? r.fd.group : null, plateTop: r.fd ? r.main.top : 0, n: N, bite: (left) => { if (r.kind === 'coffee') r.main.setLevel(left / N); else { r.fd.setEaten(1 - left / N); if (left <= 0) r.fd.group.visible = false; } } }); return true; }
      if (c && z) { const it = life.takeBack(); it.main.position.set(1.36, TOP, z.pick + 0.3); it.main.rotation.set(0, 0, 0); if (it.food) { it.food.position.set(1.36, TOP + (it.plateTop || 0.012), z.pick + 0.3); it.food.rotation.set(0, 0, 0); } junk.push({ t: 5, objs: [it.main, it.food].filter(Boolean) }); return true; }
      if (!c && !order && !ready && z) { order = z; return true; }
      if (greeted && !touring && !tourAsk && inRoom() && dist(M) < 2.4) { tourAsk = true; return true; }
      return false;
    },
    dispose() { alive = false; E.dispose(); hush(); place.tops = null; voice.stop(); food.dispose(); for (const r of rings) solids.remove([r.c]); for (const p of all) p.dispose(); menu.dispose(); host.remove(G); }
  };
}
