/* Mind Curator World — the people of Build's cafe (the ground floor of js/in/build.js, same local metres).
   The manager stands by the door. He sees you come in, greets you, and on your word walks you round: the step on the
   wall, the live site on the screen, the counter, and the way up. Behind the counter someone takes your order and makes
   it: coffee at the machine, a burger on the grill, pizza in the oven; you choose from the menu at the counter; sit
   down and it is brought to your table (or take it from the counter yourself). What you leave on a table she clears and wipes. Two people sit at the long table, one with a coffee, one with a burger. */
import { tags } from '../tags.js?v=221';
import * as THREE from 'three';
import { CANCEL, palmOf } from '../people.js?v=221';
import { FULL } from '../life.js?v=221';
import { HOLD, sipper, muncher, palmAt } from '../acts.js?v=221';
import { LV } from '../../lm/build.js?v=221';
import { brain, mind, speak as aloud, caption, bar, hush, noAnswer } from '../brain.js?v=221';
import { embody } from '../mindbody.js?v=221';
import { team } from '../../team.js?v=221';
import { menu as cards } from '../menu.js?v=221';
import { days } from '../days.js?v=221';
import { managerTalk, managerTour } from '../../tour-logic.js?v=221';

const PI = Math.PI, V = THREE.Vector3;
const WHO = { manager: 'manager-m', worker: 'cafe-worker-woman-26', a: 'street-man-33', b: 'street-man-68' };

export default async function ({ env, host, place, people, voice, food, player, life, q, solids, day, foot }) {
  const fy = LV.Y0 + 0.04, G = new THREE.Group(); G.userData.ghost = true; host.add(G);
  const ID = 'build', TOP = fy + 1.09, BAR = fy + 0.918, TABLE = fy + 0.775, AX = 2.06;   /* counter top, back bar top, table top, the aisle behind the counter */
  const pl = new V(), eye = new V(), _v = new V(), _w = new V(); let alive = true, t = 0;
  const hostYaw = (() => { host.updateWorldMatrix(true, false); return new THREE.Euler().setFromQuaternion(host.getWorldQuaternion(new THREE.Quaternion()), 'YXZ').y; })();
  /* the two small tables at the glass, named so that what is carried to them is set down on them (see life.js) */
  place.tops = [[-4.25, 2.2], [1.45, 2.2]].map(([x, z]) => { const w = host.localToWorld(new V(x, fy, z)); return { x: w.x, z: w.z, r: 0.42, h: 0.762 }; });
  const run = (f) => f().catch((e) => { if (e !== CANCEL) { console.error(e); (window.MCW && MCW.errors || []).push('build life: ' + (e && e.message || e)); } });
  const inRoom = () => player.on && pl.x > -5.5 && pl.x < 2.9 && pl.z > -4.2 && pl.z < 3.25 && Math.abs(pl.y - fy) < 0.7;
  const dist = (P) => Math.hypot(P.pos.x - pl.x, P.pos.z - pl.z);
  const near = (x, z) => player.on && Math.abs(pl.y - fy) < 0.7 && Math.hypot(x - pl.x, z - pl.z) < 0.55;
  const say = (P, who, key, name) => { P.talking = true; return voice.say(ID, who, key, name).then((ok) => { P.talking = false; return ok; }); };

  /* Auto manager tour (shared day/night/simple): greet, lead to three
     real stops, point with highlight, explain sentence by sentence.
     job.target = client stand + screen for js/tour.js camera/follow. */
  const hl = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 40),
    new THREE.MeshBasicMaterial({ color: 0xf26a1b, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
  hl.visible = false; hl.renderOrder = 15; G.add(hl);
  const worldPt = (x, y, z) => { const w = host.localToWorld(new V(x, y, z)); return { x: w.x, y: w.y, z: w.z }; };
  function runManagerTour(P, name, stops, isCurrent, onDone) {
    const data = managerTour(ID), lines = managerTalk(ID);
    const job = { stop: 0, phase: 'greet', part: 1, t01: 0, target: null };
    const sayLine = async (line) => {
      for (const sent of line.match(/[^.!?]+[.!?]/g) || [line]) {
        if (!isCurrent(job)) return false;
        bar.line(name, sent.trim()); P.loop = 'talk'; P.talking = true;
        const secs = Math.min(5.2, Math.max(3.4, sent.length / 12));
        await Promise.race([aloud(name, sent.trim(), false),
          new Promise((r) => setTimeout(r, secs * 1000))]);
        hush(); P.talking = false; P.loop = 'idle';
        await new Promise((r) => setTimeout(r, 250));
      }
      return isCurrent(job);
    };
    run(async () => {
      try {
        P.look = eye; await P.turn([pl.x, pl.z]).catch(() => {}); P.once('Wave').catch(() => {});
        job.target = { stand: worldPt(pl.x, fy, pl.z), screen: worldPt(-1.39, fy + 1.6, 3.3), path: [] };
        if (!(await sayLine(lines[0]))) return;
        for (let i = 0; i < 3; i++) {
          if (!isCurrent(job)) return;
          const st = stops[i], d = data[i];
          job.stop = i + 1; job.part = i + 2; job.phase = 'walk';
          job.target = { stand: worldPt(d.client[0], fy, d.client[1]),
            screen: worldPt(st.at[0], fy + st.lookY, st.at[1]), title: d.title,
            path: st.path.map((q) => worldPt(q[0], fy, q[2])) };
          bar.line(name, 'Please come with me. Stop ' + (i + 1) + ' of 3: ' + d.title + '.');
          P.look = null;
          await Promise.race([P.go(st.path), new Promise((r) => setTimeout(r, 20000))]);
          if (!isCurrent(job)) return;
          await P.until(() => Math.hypot(pl.x - d.client[0], pl.z - d.client[1]) < 1.6, 14).catch(() => {});
          if (!isCurrent(job)) return;
          job.phase = 'explain';
          hl.position.set(st.at[0], fy + st.lookY, st.at[1]);
          hl.lookAt(host.localToWorld(new V(d.client[0], fy + 1.5, d.client[1])));
          hl.visible = true;
          P.look = new V(st.at[0], fy + st.lookY, st.at[1]);
          await P.turn(Math.atan2(st.at[0] - P.pos.x, st.at[1] - P.pos.z) + 0.45).catch(() => {});
          P.once('Point').catch(() => {});
          await new Promise((r) => setTimeout(r, 700));
          P.look = eye;
          if (!(await sayLine(d.line))) return;
          hl.visible = false;
          await new Promise((r) => setTimeout(r, 350));
        }
        if (isCurrent(job)) { job.phase = 'done'; onDone(job); }
      } catch (e) { hl.visible = false; if (isCurrent(job)) onDone(job); }
    });
    return job;
  }
  /* until the counter and the others are finished: the manager alone, his greeting and his tour */
  async function managerOnly() {
    const M = await people.spawn({ model: WHO.manager, host: G, height: 1.78 }); if (!alive) { M.dispose(); return { tick() {}, hint: () => '', act: () => false, dispose() {} }; }
    const ring = solids.circle(0, 0, 0.3); M.blocked = near; const POST = [-0.25, fy, 1.6], door = Math.atan2(-1.39 - POST[0], 3.3 - POST[2]); M.place(POST[0], fy, POST[2], door);
    let greeted = false, tourAsk = false, touring = false, tourDone = false, quick = null, gen = 0, tourJob = null; const dM = () => Math.hypot(M.pos.x - pl.x, M.pos.z - pl.z), face = () => M.turn([pl.x, pl.z]);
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
      touring = false; tourAsk = false; if (!ok) await home(); else { tourDone = true; await speak('bye'); }
      M.look = null; await M.turn(door); await M.until(() => !inRoom()); greeted = false; await M.wait(4); } });
    const can = () => greeted && !touring && !tourAsk && inRoom() && dM() < 2.4;
    const canQuick = () => !quick && !touring && inRoom() && dM() < 6;
    function finishQuick() { gen++; quick = null; tourJob = null; hl.visible = false; touring = false; tourAsk = false; voice.hush && voice.hush(); hush(); M.talking = false; M.loop = 'idle'; M.halt && M.halt(); tourDone = true; return true; }
    function speakTour() { if (!canQuick() || tourJob) return false; const g = ++gen;
      voice.hush && voice.hush(); hush(); M.halt && M.halt(); touring = true; tourAsk = false; greeted = true;
      tourJob = runManagerTour(M, 'Vikram', STOPS.slice(0, 3), (j) => g === gen && tourJob === j,
        () => { tourJob = null; touring = false; tourDone = true; run(async () => { await home().catch(() => {}); }); });
      return true; }
    function speakQuick(auto) { if (!canQuick()) return false; const g = ++gen, job = quick = { part: 0 }; voice.hush && voice.hush(); hush(); M.halt && M.halt(); touring = false; tourAsk = false; greeted = true;
      const lines = managerTalk(ID);
      const each = (line) => auto ? Math.min(5.4, Math.max(4.2, line.length / 11)) : Math.min(6.4, Math.max(5, line.length / 9.5));
      run(async () => { try { M.look = eye; await face().catch(() => {}); for (let i = 0; i < lines.length; i++) { if (g !== gen || quick !== job) return; job.part = i + 1; bar.line('Vikram', lines[i]); M.loop = 'talk'; M.talking = true;
        await Promise.race([aloud('Vikram', lines[i], false), new Promise((r) => setTimeout(r, each(lines[i]) * 1000))]); hush(); M.talking = false; M.loop = 'idle'; if (g !== gen || quick !== job) return; await new Promise((r) => setTimeout(r, 300)); }
        if (g === gen && quick === job) { quick = null; tourDone = true; } } catch (e) { if (quick === job) { quick = null; tourDone = true; } } }); return true; }
    return { tick(dt) { pl.copy(player.w); host.worldToLocal(pl); if (!inRoom()) tourDone = false; eye.set(pl.x, pl.y + (player.seated ? 1.2 : 1.55), pl.z); M.tick(dt); _w.copy(M.pos); host.localToWorld(_w); ring.x = _w.x; ring.z = _w.z; if (voice.busy) voice.volume(1.25 - dM() / 9); },
      managerInfo() { const w = host.localToWorld(new V(M.pos.x, M.pos.y, M.pos.z));
        return { id: ID, name: 'Vikram', x: w.x, y: w.y, z: w.z, dist: dM(), canSpeak: can() || canQuick(), parts: 4, busy: touring || !!quick, spoke: tourDone, speakQuick, speakTour, finish: finishQuick,
          tourState: tourJob ? { stop: tourJob.stop, phase: tourJob.phase, part: tourJob.part, t01: tourJob.t01, target: tourJob.target } : null,
          speak() { if (!can()) return false; tourAsk = true; return true; } }; },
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
    const sw = host.localToWorld(_v.set(P.pos.x, fy, P.pos.z)); P._chairs = (P._chairs || []).concat(place.seats.filter((s) => Math.hypot(s.x - sw.x, s.z - sw.z) <= 0.35)); place.seats = place.seats.filter((s) => Math.hypot(s.x - sw.x, s.z - sw.z) > 0.35);
    const f = [Math.sin(face), Math.cos(face)], r = [-Math.cos(face), Math.sin(face)], at = (a, b) => [sx + f[0] * b + r[0] * a, sz + f[1] * b + r[1] * a];   /* a to his right, b ahead of the chair */
    /* hands at rest lie on the table, palms down, fingers eased: not held up like claws */
    const R = at(0.19, 0.4), L = at(-0.19, 0.39);   /* well onto the table: at 0.3 the fingers hung off its edge */ P.rest = () => { P.reach('R', R[0], TABLE + 0.02, R[1]); P.reach('L', L[0], TABLE + 0.02, L[1]); P.hold('R', null, HOLD.rest); P.hold('L', null, HOLD.rest); }; P.rest(); P.at = at; return P; }
  seat(A, -2.35, -0.7, 0); if (B) seat(B, -1.05, 0.8, PI);
  const things = [];
  function eater(P, kind) {
    if (kind === 'coffee') { const cup = food.cup('coffee'); G.add(cup.group); things.push(cup); const c = P.at(0.02, 0.55); /* the cup stands clear of both hands, in the middle, a reach away */ const e = sipper(P, cup, [c[0], TABLE, c[1]]); e.main = cup.group; e.kind = 'coffee'; return e; }
    const plate = food.plate(0.22), bg = food.burger(); G.add(plate.group); G.add(bg.group); things.push(plate, bg); const c = P.at(0, 0.5); plate.group.position.set(c[0], TABLE, c[1]);
    const e = muncher(P, bg, [c[0], TABLE + plate.top, c[1]]); e.main = plate.group; e.food = bg.group; e.kind = 'burger'; return e;
  }
  const eats = [eater(A, 'coffee')]; if (B) eats.push(eater(B, 'burger'));
  /* they look about: at each other, at you if you come close, at nothing */
  const gaze = (P, other) => run(async () => { for (;;) { await P.wait(3 + Math.random() * 5); const r = Math.random();
    if (dist(P) < 2.6 && r < 0.6) P.look = eye; else if (other && r < 0.75) P.look = new V(other.pos.x - Math.sin(other.th) * 0.5, fy + 1.2, other.pos.z - Math.cos(other.th) * 0.5); else P.look = null; } });
  gaze(A, B); if (B) gaze(B, A);

  /* the two at the table are people too: guests, not staff. Spoken to, they answer (never first), and stay where they sit. */
  const guests = [{ P: A, name: 'Kabir', age: 33, has: 'a coffee', id: 'build.kabir', model: WHO.a, height: 1.76, at: [-2.35, -0.7, 0] }, B && { P: B, name: 'Mr Iyer', age: 68, has: 'a burger', id: 'build.iyer', model: WHO.b, height: 1.7, at: [-1.05, 0.8, PI] }].filter(Boolean);
  for (const g of guests) { const P = g.P; g.card = { body: { model: g.model, woman: false, height: g.height, tint: null, age: g.age }, name: g.name, age: g.age, job: 'a guest having ' + g.has + ' at the long table (you do not work for the studio)', place: 'the cafe on the ground floor of the Build building', nature: 'You are relaxed, friendly and in no hurry.',
      facts: ['This cafe is on the ground floor of the Build building of Mind Curator Studio, a web studio in Hyderabad, India; each building in this small city is one step of how they make a website.', 'Meera behind the counter makes coffee, burgers and pizza to order; guests are not charged.', 'Vikram, the manager by the door, shows visitors round; for what a website costs, people go to the Contact building.', 'You are only a guest: you know the cafe, not the studio\'s business.'].concat(days.facts(g.name)), spots: {}, gestures: [], actions: { stay: 'carry on at the table', follow_visitor: 'get up and go along with this person, wherever they are going (when they invite you: to sit with them, for a walk, a drive, to their home, to see something)' }, rule: '' };
    g.who = { name: g.name, hear: (text) => { if (g.busy) return; g.busy = true; g.m = g.m || mind(g.card); P.look = eye; caption(g.name, '\u2026', 8);
      g.m.think({ time: day ? day.time : '', you_are: 'sitting at the long table with ' + g.has, happening: 'He, ' + (player.seated ? 'sitting at your table' : 'standing by your table') + ', says to you: "' + String(text).replace(/"/g, "'") + '"' }).then((d) => { if (!alive) return; if (!d || !d.say) { caption('', noAnswer(), brain.badKey ? 7 : 3); return; } bar.line(g.name, d.say); P.talking = true; return aloud(g.name, d.say, false).then(() => { P.talking = false; if (alive && d.action === 'follow_visitor') return comeAlong(g); }); }).catch(() => {}).then(() => { g.busy = false; }); } }; }
  /* called by name: he gets up and comes over (and is his company from then on); if the visitor already has company, he answers from his seat */
  for (const g of guests) g.come = () => { if (g.out || g.gone) return; g.P.look = eye; if (life.company.who || dist(g.P) < 2.2) return 'Yes, sir?'; g.visit = { t: 0, n: bar.lines.length }; run(() => comeAlong(g)); return 'Coming, sir.'; };
  /* invited along: what he has is put down, he gets up from the table, and from there he is the visitor's company; his cup or plate stays where it is, and so does his seat, until he is back */
  /* a guest he took on earlier is at their post now, not at this table (one taken on just now finishes their coffee here first) */
  for (const g of guests) g.works = team.has(g.name);
  async function comeAlong(g) { const P = g.P, e = eats[guests.indexOf(g)]; if (g.out || life.company.has(g.id)) return; g.out = true; e.pin(0, 0); e.tick(0.016); P.drop('R'); P.drop('L'); P.look = eye; await P.wait(0.3); P.seated = false; if (P.has('Stand up')) await P.once('Stand up'); if (!alive) return;
    const w = host.localToWorld(new V(P.pos.x, P.pos.y, P.pos.z)), seatW = host.localToWorld(new V(g.at[0] + Math.sin(g.at[2]) * 1.3, fy, g.at[1] + Math.cos(g.at[2]) * 1.3)); g.m && g.m.forget && g.m.forget();
    await life.company.take({ id: g.id, name: g.name, model: g.model, height: g.height, card: Object.assign({}, g.card, { job: 'a guest who was having ' + g.has + ' at the cafe in the Build building (you do not work for the studio)', actions: {}, rule: '' }), at: { x: w.x, y: w.y, z: w.z, th: P.th + hostYaw }, back: () => seatW }); }
  /* called over by name, he has come to talk, not to stay: when the talk is over (nothing said to him for a while, or someone else called) he goes back to his seat.
     Asked along meanwhile ("come with me", "sit with me", a coffee, a walk), he is company like anyone invited. */
  const ALONG = /\b(come with|come along|sit with|sit down|join me|follow|let'?s|walk with|drive|with me|stay)\b/i;
  function visits(dt) { for (const g of guests) { const v = g.visit; if (!v) continue; if (!life.company.has(g.id)) { if (v.t > 3 && !g.out) g.visit = null; v.t += dt; continue; } v.t += dt;
      for (; v.n < bar.lines.length; v.n++) { const l = bar.lines[v.n]; if (l.me) { v.q = 0; if (ALONG.test(l.text)) { g.visit = null; break; } } else if (l.name === g.name) v.q = 0; }
      if (!g.visit) continue; v.q = (v.q || 0) + dt; const other = bar.pinned && bar.pinned !== g.name.toLowerCase();
      if (v.t > 6 && (v.q > 28 || other) && !player.seated) { g.visit = null; life.company.release(other ? 'I will leave you to it.' : 'Well, I will get back to my ' + (g.has === 'a coffee' ? 'coffee' : 'lunch') + '. Good to talk.'); } } }
  function guestsOut() { for (const g of guests) { const o = life.company.has(g.id) || g.works || !days.there(g.name, 'build'); if (o === !!g.gone) continue; g.gone = o; g.P.show(!o); const i = guests.indexOf(g); let e = eats[i]; if (o) { e.pin(0, 0); e.tick(0.016); /* what they were having is left on the table, and Meera clears it like anything else left */ if (e.main) { left.push({ main: e.main, food: e.food || null, kind: e.kind, bar: false, t: 0 }); e.main = null; }  /* their chair is anyone's while they are away */ for (const c of g.P._chairs || []) if (place.seats.indexOf(c) < 0) place.seats.push(c); g.P._chairs = []; } else { g.out = false; seat(g.P, g.at[0], g.at[1], g.at[2]); if (!e.main) e = eats[i] = eater(g.P, i ? 'burger' : 'coffee'); e.pin(null); } } }
  const _gw = new V();
  function guestTalk() { if (!brain.on || !player.on || Math.abs(pl.y - fy) > 0.7) return; for (const g of guests) { if (g.gone || g.out) continue; const P = g.P, x = P.pos.x - Math.sin(P.th) * 0.55, z = P.pos.z - Math.cos(P.th) * 0.55, d = Math.hypot(x - pl.x + (player.seated ? Math.sin(player.th - hostYaw) * 0.55 : 0), z - pl.z + (player.seated ? Math.cos(player.th - hostYaw) * 0.55 : 0)); if (d > 2.4) continue; host.localToWorld(_gw.set(x, fy, z)); bar.offer(g.who, d + 0.2, _gw.x, _gw.z); } }

  /* ---- the manager ---- */
  let tourAsk = false, touring = false, tourDone = false, quick = null, gen = 0, tourJob = null;   /* a finished tour this visit: the journey's speak gate */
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
      facts: F.concat(st.about || [], st.stops && st.stops.length ? ['A website from the studio is: ' + st.stops.join(', ') + '.'] : [], ['The eight steps in order: ' + (MC.STEPS || []).map((x) => x.name).join(', ') + '.', 'The ground floor of this building is a cafe: coffee, burgers and pizza are made to order at the counter by your colleague Meera. Guests are not charged.', 'Upstairs, by the steel stair outside the cafe door, are three container rooms and a terrace.', 'To start a project or to ask what one costs, the visitor should go to the Contact building.']).concat(days.facts('Vikram')) }; })();
  const E = embody({ id: 'build.manager', role: 'Manager', whereTag: 'at the Build building', show: 'Vikram', card: CARD, P: M, host, pl, eye, player, spots: SP, route, others: () => [W], home: 'entrance', ring: rings[0].c, lift: '-', seats: () => place.seats, seatUse: (s0, on) => { place.seats = place.seats.filter((x) => x !== s0); if (!on) place.seats.push(s0); }, time: () => (day ? day.time : ''), extra: { drive_to: { say: 'leave your post and drive him in his own car to the place named in target, one of: ' + life.company.placesText + ' (you take the wheel, he sits beside you)', run: (w) => { life.company.pend('drive_to', w); handOver(); } }, fetch: { say: 'leave your post, go and get him something to eat or drink and bring it to him, then come back to your post: target is coffee, burger or pizza', run: (w) => { life.company.pend('fetch', w); handOver(); } } },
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
      touring = false; tourAsk = false; if (!ok) await home(); else tourDone = true;
      M.look = null; await M.turn(Math.atan2(-1.39 - POST[0], 3.3 - POST[2])); await M.until(() => !inRoom()); await M.wait(4);
    } finally { scripted = false; greeted = false; touring = false; tourAsk = false; }
  }
  /* which of the two he is, moment to moment */
  const postW = host.localToWorld(new V(POST[0], POST[1], POST[2])); let wasOut = false, outT = 0;
  function handOver() { const w = host.localToWorld(new V(M.pos.x, M.pos.y, M.pos.z)); E.stop(); E.end(); awayT = 0; outT = 0;
    life.company.take({ id: 'build.manager', name: 'Vikram', model: WHO.manager, height: 1.78, card: CARD, at: { x: w.x, y: w.y, z: w.z, th: M.th + hostYaw }, back: () => postW, stay: 900 }); }
  function managerTick(dt) {
    { const o = life.company.has('build.manager'); if (o !== wasOut) { wasOut = o; M.show(!o); if (!o) { M.look = null; M.loop = 'idle'; M.place(POST[0], fy, POST[2], Math.atan2(-1.39 - POST[0], 3.3 - POST[2])); after = true; } } if (o) return; }
    if (E.minded) {
      const h = (player.on && Math.hypot(pl.x - POST[0], pl.z - POST[2]) < 16) || false; awayT = h ? 0 : awayT + dt;
      /* asked along, and he has walked out of the door with him following: from the street on he is his company */
      outT = E.mode === 'follow' && player.on && !player.inside && Math.abs(pl.y - fy) < 1.2 && !inRoom() ? outT + dt : 0;
      if (E.mode === 'follow' && (!player.on || outT > 1.5 || Math.hypot(pl.x - POST[0], pl.z - POST[2]) > 34)) { handOver(); return; }
      if (E.failed || !brain.on || brain.badKey || awayT > 20) { after = (E.failed || !brain.on) && !brain.badKey;   /* (a refused key: he never got a word out, so the recorded welcome is still owed) */ E.end(); E.goHome(); }
      return; }
    if (scripted) return;
    if (after) { if (!inRoom()) after = false; return; }   /* his mind went quiet part-way: he does not greet twice */
    if (inRoom() && E.mode === 'stay') { if (brain.ready) { awayT = 0; E.begin('A visitor has just walked in through the cafe entrance.'); } else if (Math.hypot(M.pos.x - POST[0], M.pos.z - POST[2]) < 0.3) run(script); else E.goHome(); }
  }
  async function home() { M.look = null; const back = M.pos.z < 1.0 ? [[0.35, fy, M.pos.z], [0.35, fy, 1.45], POST] : [POST]; await M.go(back); await M.turn(Math.atan2(-1.39 - POST[0], 3.3 - POST[2])); }

  /* ---- behind the counter ---- */
  const carryPos = [0.2, 1.02, 0.3];
  const _pm = new V();
  /* she bends to what is further off than an arm's length, as anyone does over a table */
  const lean = (x, z) => { W.bend = Math.max(0, Math.min(0.8, (Math.hypot(x - W.pos.x, z - W.pos.z) - 0.32) * 1.5)); };
  async function setDown(obj, x, y, z, spec) { lean(x, z); palmAt(W, 'R', spec, x, y, z, _pm); W.reach('R', _pm.x, _pm.y, _pm.z); await W.until(() => W.hand.R.near, 1.2); W.hold('R', null); obj.position.set(x, y, z); obj.rotation.set(0, W.th + 0.5, 0); await W.wait(0.25); W.bend = 0; W.drop('R'); }
  async function pickUp(obj, spec, stay) { lean(obj.position.x, obj.position.z); palmAt(W, 'R', spec, obj.position.x, obj.position.y, obj.position.z, _pm); W.reach('R', _pm.x, _pm.y, _pm.z); await W.until(() => W.hand.R.near, 1.2); await W.wait(0.15); W.hold('R', obj, spec); if (!stay) W.bend = 0; W.carry('R', carryPos[0], carryPos[1], carryPos[2]); await W.wait(0.6); }
  /* ---- her own mind: she is told she runs the counter and what is going on; what she says, and whether she starts making something
     the visitor has asked for in words, is hers to decide. With no mind she says her recorded lines. ---- */
  const WCARD = { name: 'Meera', age: 26, job: 'the one who makes the coffee, the burgers and the pizza behind the counter', place: 'the cafe on the ground floor of the Build building', nature: 'You are quick, cheerful and proud of your coffee.',
    facts: (window.MC && MC.FACTS || []).concat(['You make three things to order: coffee at the espresso machine, burgers seared on the grill, pizza baked in the stone oven. Nothing else is on the menu.', 'Nothing here is charged for: visitors are the studio\'s guests.', 'Visitors choose from the menu at the counter. If they have sat down you carry it to their table; otherwise you set it on the counter for them to take.', 'Nobody hands plates or cups back: they are left on the table and you clear them and wipe the table.', 'The manager by the entrance shows visitors round the building; for what a website costs, people go to the Contact building.', 'You work behind the counter. If the visitor calls you by name from across the room you come round to them for a moment, then go back.']).concat(days.facts('Meera')),
    spots: {}, gestures: [], actions: { make_coffee: 'start making a coffee for the visitor', make_burger: 'start making a burger', make_pizza: 'start making a pizza' }, rule: 'Start making something only when the visitor has asked for it.' };
  let wm = null, wBusy = false; const wmind = () => (wm = wm || mind(WCARD));
  const wNow = () => ({ time: day ? day.time : '', you_are: order ? 'making a ' + order.kind : 'behind the counter, free', on_the_counter_waiting: ready ? 'a ' + ready.kind + ' for the visitor' : 'nothing', visitor_is_holding: life.carry ? life.carry.kind : 'nothing' });
  /* a line of her own for this moment, or her recorded one */
  async function wsay(key, happening) {
    if (brain.ready && !wBusy) { wBusy = true; try { const d = await wmind().think(Object.assign(wNow(), { happening: happening + ' (Nothing to start now: "action" is null.)' })); if (!alive) return false; if (d && d.say) { W.talking = true; await aloud('Meera', d.say, true); W.talking = false; return true; } if (d) return true; } finally { wBusy = false; } }
    return say(W, 'worker', key, 'Counter'); }
  async function wAnswer(text) {
    if (wBusy) return; wBusy = true;
    try { const u = Object.assign(wNow(), { happening: 'The visitor' + (visiting ? ', who called you over by name and by whom you are now standing,' : atCounter() ? ' at the counter' : ', calling across the cafe to you behind the counter,') + ' says to you: "' + text.replace(/"/g, "'") + '"' + (order || ready || life.carry ? ' (You cannot start another order just now.)' : '') });
      let d = await wmind().think(u); if (!d && brain.why === 'cap') { await W.wait(6); d = await wmind().think(u); }
      if (!alive) return; if (!d) { caption('', noAnswer(), brain.badKey ? 7 : 3); return; }
      eyes(W); if (d.say) { bar.line('Meera', d.say); W.talking = true; const was = W.loop; if (!order) W.loop = 'talk'; await aloud('Meera', d.say, true); if (!order) W.loop = was === 'talk' ? 'idle' : was; W.talking = false; }
      if (d.action && !order && !ready && !life.carry) { const z = ZONES.find((x) => 'make_' + x.kind === d.action); if (z) { order = z; order.told = true; } }
    } finally { wBusy = false; } }
  const WB = { name: 'Meera', hear: (x) => { eyes(W); caption('Meera', '\u2026', 8); run(() => wAnswer(x)); } };
  /* called by name: if he is at the counter she turns to him; otherwise, when her hands are free, she comes round the counter to him, stays while they talk, and goes back */
  let called = false, visiting = false;
  const wCome = () => { eyes(W); if (visiting) return 'Yes, sir?'; if (atCounter() || Math.abs(pl.y - fy) > 0.7) return 'Yes, sir? I am right here.'; called = true; return order ? 'One moment, sir, I will be right with you.' : 'Coming, sir.'; };
  async function visit() { called = false; const way = standBy(pl.x, pl.z, true, [1.25, 1.45, 1.05, 1.7]); if (!way) { caption('Meera', 'I can hear you from here.', 3); return; }
    visiting = true; try { await W.go(outFrom().concat(way)); if (!alive) return; await W.turn(Math.atan2(pl.x - W.pos.x, pl.z - W.pos.z)); W.look = eye;
      let far = 0; await W.until(() => { far = Math.hypot(W.pos.x - pl.x, W.pos.z - pl.z) > 4.5 || Math.abs(pl.y - fy) > 0.7 ? far + 1 : 0; return !!order || bringable() || far > 240 || bar.pinned !== 'meera'; }, 120); } finally { visiting = false; }
    called = false; await backBehind(); }
  const atCounter = () => player.on && Math.abs(pl.y - fy) < 0.7 && pl.x > -0.2 && pl.x < 1.3 && pl.z > -3.9 && pl.z < -0.7;

  /* ---- out on the floor: what was ordered goes to the table of whoever has sat down; what is left behind is cleared and the table wiped ---- */
  const OUT = [[AX, fy, 0.8], [0.7, fy, 0.9]], left = [], N = 5; let satT = 0, wasSat = false;
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.15, 6, 1, 5), new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 1 })); cloth.visible = false; G.add(cloth);
  const seatedHere = () => player.seated && inRoom();
  const hand = (r, n = N) => life.give({ kind: r.kind, main: r.main.group, food: r.fd ? r.fd.group : null, plateTop: r.fd ? r.main.top : 0, n, bite: (lf) => { if (r.kind === 'coffee') r.main.setLevel(lf / N); else { r.fd.setEaten(1 - lf / N); if (lf <= 0) r.fd.group.visible = false; } } });
  /* somewhere to stand within reach of (x, z), clear of the visitor, and the way to it from the end of the counter */
  function standBy(x, z, far, rs) { let best = null; for (const r of rs || (far ? [0.6, 0.75, 0.9, 1.05, 1.2] : [0.6, 0.75, 0.9])) { for (let i = 0; i < 8; i++) { const a = i * PI / 4, sx = x + Math.sin(a) * r, sz = z + Math.cos(a) * r; if (Math.hypot(sx - pl.x, sz - pl.z) < 0.55 || !E.clear(sx, sz, fy)) continue; const f = E.find(OUT[1][0], fy, OUT[1][2], sx, fy, sz, 2500); if (f && (!best || f.length < best.length)) best = f; } if (best) return best; } return null; }
  /* the last step up to a table: as near to (x, z) as the floor allows, on the line she is already on */
  async function closer(x, z) { const dx = W.pos.x - x, dz = W.pos.z - z, d = Math.hypot(dx, dz); if (d < 0.62) return; for (const r of [0.5, 0.58, 0.66, 0.74]) { if (r >= d - 0.05) break; const sx = x + dx / d * r, sz = z + dz / d * r; if (Math.hypot(sx - pl.x, sz - pl.z) < 0.55 || !E.clear(sx, sz, fy)) continue; await W.go([[sx, fy, sz]]); return; } }
  const outFrom = () => (W.pos.x > 1.75 ? [[AX, fy, W.pos.z], OUT[0], OUT[1]] : []);
  async function backBehind() { W.look = null; W.bend = 0; cloth.visible = false; if (W.pos.x < 1.75) { const f = E.find(W.pos.x, fy, W.pos.z, OUT[1][0], fy, OUT[1][2], 2500) || [OUT[1]]; await W.go(f.concat([OUT[0], [AX, fy, -1.0]])); } await W.turn(-PI / 2); }
  /* she has it in her hand: round the counter to his table, set down in front of him. false if there is no way (then it goes on the counter) */
  async function toTable(r, spec) {
    const tb = life.table(r.kind); if (!tb) return false; const q = host.worldToLocal(_w.set(tb.x, tb.tab != null ? tb.tab : player.w.y + 0.62, tb.z)).clone(), way = standBy(q.x, q.z); if (!way) return false;
    await W.go(outFrom().concat(way)); await closer(q.x, q.z); if (!alive) return true;
    if (!seatedHere()) { /* he has got up meanwhile: back to the counter with it */ await backBehind(); await W.go([[1.99, fy, -1.9]]); await W.turn(-PI / 2); await setDown(r.main.group, 1.43, TOP, -1.9, spec); ready = { kind: r.kind, main: r.main, fd: r.fd, z: -1.9 }; return true; }
    const t2 = life.table(r.kind), p = t2 ? host.worldToLocal(_w.set(t2.x, t2.tab != null ? t2.tab : player.w.y + 0.62, t2.z)).clone() : q;
    await W.turn(Math.atan2(p.x - W.pos.x, p.z - W.pos.z)); eyes(W); await setDown(r.main.group, p.x, p.y, p.z, spec);
    if (r.fd) G.attach(r.fd.group); hand(r); await wsay('ready', 'You have just carried the ' + r.kind + ' to the visitor\'s table and set it down in front of them.'); await W.wait(0.5); return true;
  }
  const bringable = () => !!ready && !ready.co && !life.carry && satT > 1.2;
  async function bring() { const r = ready, spec = r.kind === 'coffee' ? HOLD.cup : HOLD.plate; await W.go([[1.99, fy, r.z]]); await W.turn(-PI / 2); if (ready !== r) return; ready = null; await pickUp(r.main.group, spec);
    if (!(seatedHere() && await toTable(r, spec))) { await setDown(r.main.group, 1.43, TOP, r.z, spec); ready = r; satT = -20; return; } await backBehind(); }
  /* what is left: on a table (she goes out for it and wipes) or on the counter (she takes it from her side) */
  const clearable = () => left.find((x) => x.t > (x.bar ? 2.5 : 6) && (x.bar || Math.hypot(x.main.position.x - pl.x, x.main.position.z - pl.z) > 1.7 || !inRoom()));
  async function clearUp(x) {
    const spec = x.kind === 'coffee' ? HOLD.cup : HOLD.plate, p = x.main.position;
    if (x.bar) { await W.go([[1.99, fy, p.z]]); await W.turn(-PI / 2); }
    else { const way = standBy(p.x, p.z); if (!way) { x.t = -30; return; } await W.go(outFrom().concat(way)); await closer(p.x, p.z); await W.turn(Math.atan2(p.x - W.pos.x, p.z - W.pos.z)); }
    if (x.food && x.food.parent !== x.main) x.main.attach(x.food);
    W.look = p.clone(); const tx = p.x, ty = p.y, tz = p.z; await pickUp(x.main, spec, !x.bar);
    if (!x.bar) { /* a cloth over where it stood: she bends to it, and the cloth is under her hand (it goes where the hand really is, never by itself) */
      lean(tx, tz); W.reach('L', tx, ty + 0.05, tz); await W.until(() => W.hand.L.near, 1.0); await W.wait(0.3);
      for (let i = 0; i < 16; i++) { const a = i * 0.5, cx = tx + Math.sin(a) * 0.13, cz = tz + Math.cos(a * 0.8) * 0.1; W.reach('L', cx, ty + 0.05, cz); for (let n = 0; n < 4; n++) { await W.wait(0.045); palmOf(W.rig, 'L', _pm); G.worldToLocal(_pm); if (Math.hypot(_pm.x - tx, _pm.z - tz) < 0.34 && Math.abs(_pm.y - ty) < 0.16) { cloth.visible = true; cloth.position.set(_pm.x, ty + 0.007, _pm.z); cloth.rotation.y = W.th + a * 0.2; } else cloth.visible = false; } }
      cloth.visible = false; W.bend = 0; W.drop('L'); await W.wait(0.35); }
    left.splice(left.indexOf(x), 1); await backBehind();
    /* onto the back bar, out of the way; then it is gone to the wash */
    await W.go([[AX, fy, -0.55]]); await W.turn(PI / 2); await setDown(x.main, 2.6, BAR, -0.55, spec); junk.push({ t: 4, objs: [x.main] }); await W.wait(0.3); await W.turn(-PI / 2);
  }
  /* he leaves what he has where it stands on the table in front of him */
  function leaveOnTable() { const c = life.carry; if (!c || c.tab == null) return false; const it = life.takeBack(), m = it.main; m.getWorldPosition(_w); if (it.kind === 'coffee') { const tb = life.table('coffee'); if (tb) { _w.x = tb.x; _w.z = tb.z; } } _w.y = c.tab + 0.002; m.parent.worldToLocal(_w); m.position.copy(_w); m.rotation.set(0, m.rotation.y, 0);
    if (it.food) { if (it.food.visible) { it.food.position.copy(m.position); it.food.position.y += it.plateTop || 0.012; it.food.rotation.set(0, it.food.rotation.y, 0); } m.attach(it.food); }
    left.push({ main: m, food: it.food, kind: it.kind, bar: false, t: 0 }); return true; }
  function leaveOnBar() { const it = life.takeBack(), z = Math.max(-3.3, Math.min(-0.2, pl.z)), m = it.main; m.position.set(1.34, TOP, z); m.rotation.set(0, 0, 0); if (it.food) { it.food.position.set(1.34, TOP + (it.plateTop || 0.012), z); it.food.rotation.set(0, 0, 0); m.attach(it.food); } left.push({ main: m, food: it.food, kind: it.kind, bar: true, t: 0 }); }
  const CARDS = [{ key: 'coffee', name: 'Coffee', line: 'Made to order at the machine' }, { key: 'burger', name: 'Burger', line: 'Seared on the grill' }, { key: 'pizza', name: 'Pizza', line: 'Baked in the stone oven' }];
  const atBar = () => player.on && Math.abs(pl.y - fy) < 0.7 && pl.x > 0.1 && pl.x < 1.25 && pl.z > -3.9 && pl.z < -0.6;
  let myCards = false;
  function openMenu() { myCards = true; cards.open({ closed() { myCards = false; }, title: 'Today at the counter', note: 'Choose one and Meera makes it. Take a seat and she brings it to your table.', items: CARDS, pick(k) { if (!alive || order || ready || life.carry) return; order = ZONES.find((z) => z.kind === k); lastKind = k; } }); }
  let lastKind = 'coffee', ambientAt = 40, ambientI = 0; const ambientDue = () => mIn && inRoom() && t > ambientAt && !order && !ready && !guestWants();
  /* whoever has come in with the visitor and sat down at a table is a guest too: she makes them a coffee and carries it over, and they drink it as they like */
  const guestWants = () => { const g = life.company.guest; if (!g) return null; const q = host.worldToLocal(_w.set(g.x, g.y, g.z)).clone(); return q.x > -5.5 && q.x < 1.3 && q.z > -4.2 && q.z < 3.3 && Math.abs(q.y - fy - 0.74) < 0.3 ? { g, q } : null; };
  async function makeCoffee() { await W.go([[AX, fy, -3.2]]); await W.turn(PI / 2); const cup = food.cup('coffee'); things.push(cup); cup.setLevel(0); G.add(cup.group);
    cup.group.position.set(2.79, fy + 1.555, -3.02); await pickUp(cup.group, HOLD.cup); const s = spot(esp, esp.cupSpot); await setDown(cup.group, s.x, s.y, s.z, HOLD.cup);
    W.look = s.clone(); esp.brew(cup, 6.5); W.reach('L', s.x, s.y + 0.22, s.z + 0.2); await W.wait(1.2); W.reach('L', s.x - 0.1, s.y + 0.02, s.z + 0.3); W.reach('R', s.x - 0.13, s.y + 0.03, s.z - 0.02); await W.until(() => !esp.busy, 14); W.drop('L'); W.drop('R'); await W.wait(0.4);
    await pickUp(cup.group, HOLD.cup); W.look = null; await W.turn(-PI / 2); return cup; }
  /* a burger for them, when he is eating too: seared on the grill like any other, on a plate */
  async function makeBurger() { const z = ZONES[1], m = z.m; await W.go([[AX, fy, z.mz]]); await W.turn(PI / 2); const s = spot(m, m.spot), plate = food.plate(0.22); things.push(plate); G.add(plate.group); plate.group.position.set(2.6, BAR, z.mz + 0.45);
    W.look = s.clone(); W.reach('R', s.x - 0.12, s.y + 0.16, s.z); await W.wait(0.9); m.cook(7); await W.wait(0.6); W.drop('R');
    for (let i = 0; m.busy && i < 6; i++) { await W.wait(1.6); if (!m.busy) break; W.reach('R', s.x - 0.1, s.y + 0.14, s.z + (i % 2 ? 0.06 : -0.06)); await W.wait(0.8); W.drop('R'); }
    await W.until(() => !m.busy, 14); W.reach('R', s.x - 0.08, s.y + 0.1, s.z); await W.wait(0.7); m.take();
    const fd = food.burger(); things.push(fd); plate.group.add(fd.group); fd.group.position.set(0, plate.top, 0);
    W.reach('R', plate.group.position.x, BAR + 0.1, plate.group.position.z); await W.wait(0.6); W.drop('R'); await W.wait(0.3); await pickUp(plate.group, HOLD.plate); W.look = null; await W.turn(-PI / 2); return { plate, fd }; }
  /* what they get is what he is having: a coffee with his coffee, a burger when he has ordered something to eat */
  async function serveGuest() { { const w0 = guestWants(); if (!w0 || !standBy(w0.q.x, w0.q.z, true)) { life.company.skip(); return; } }
    const eats2 = lastKind !== 'coffee' || (life.carry && life.carry.kind !== 'coffee'), made = eats2 ? await makeBurger() : null, cup = made ? null : await makeCoffee(), main = made ? made.plate.group : cup.group, spec = made ? HOLD.plate : HOLD.cup, kind = made ? 'burger' : 'coffee';
    let w = guestWants(), way = w && standBy(w.q.x, w.q.z, true);
    if (!way) { /* they have got up, or there is no way to them: it waits on the back bar and goes to the wash */ await W.go([[AX, fy, -0.55]]); await W.turn(PI / 2); await setDown(main, 2.6, BAR, -0.55, spec); junk.push({ t: 4, objs: [main] }); await W.turn(-PI / 2); return; }
    await W.go(outFrom().concat(way)); await closer(w.q.x, w.q.z); if (!alive) return; w = guestWants() || w;
    await W.turn(Math.atan2(w.q.x - W.pos.x, w.q.z - W.pos.z)); W.look = w.q.clone(); await setDown(main, w.q.x, w.q.y, w.q.z, spec);
    const g = life.company.guest; if (g && g.P === w.g.P) { env.scene.attach(main); guestCups.push(main); let eat;
      if (made) { const fdg = made.fd.group; env.scene.attach(fdg); guestCups.push(fdg); eat = muncher(g.P, made.fd, [main.position.x, main.position.y + made.plate.top, main.position.z]); eat.what = 'a burger';
        life.company.serve(eat, () => { if (!alive) return; G.attach(main); G.attach(fdg); for (const x of [main, fdg]) guestCups.splice(guestCups.indexOf(x), 1); left.push({ main, food: fdg, kind, bar: false, t: 0 }); }); }
      else { eat = sipper(g.P, cup, [main.position.x, main.position.y, main.position.z]); eat.what = 'a coffee';
        life.company.serve(eat, () => { if (!alive) return; G.attach(main); guestCups.splice(guestCups.indexOf(main), 1); left.push({ main, food: null, kind, bar: false, t: 0 }); }); } }
    else left.push({ main, food: made ? made.fd.group : null, kind, bar: false, t: 0 });
    await W.wait(0.5); await backBehind(); }
  const guestCups = [];
  async function worker() {
    for (;;) {
      W.look = null; await W.until(() => !!order || called || bringable() || !!clearable() || !!guestWants() || ambientDue() || (!hiSaid && !!zone() && !voice.busy));
      if (!order && called) { await visit(); continue; }
      if (!order && !bringable() && guestWants()) { await serveGuest(); continue; }
      if (!order && bringable()) { await bring(); continue; }
      if (!order && clearable()) { await clearUp(clearable()); continue; }
      if (!order && ambientDue()) { ambientAt = t + 95; const z = ZONES[ambientI++ % 3]; z.ambient = true; order = z; }
      if (!order) { hiSaid = true; eyes(W); await W.turn(-PI / 2); await wsay('hi', 'A visitor has just come up to the counter.'); continue; }
      const z = order, kind = z.kind, forCo = !!z.forCo; z.forCo = false; eyes(W); if (!z.told) { W.loop = 'talk'; await wsay(kind, 'The visitor has ordered a ' + kind + ' at the counter. You are about to make it.'); W.loop = 'idle'; } z.told = false; W.look = null;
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
      W.look = null; await W.turn(-PI / 2);
      if (!forCo && seatedHere() && await toTable({ kind, main, fd }, spec)) { order = null; await backBehind(); continue; }
      await W.go([[1.99, fy, z.pick]]); await W.turn(-PI / 2); eyes(W);
      await setDown(main.group, 1.43, TOP, z.pick, spec);
      ready = { kind, main, fd, z: z.pick, co: forCo }; order = null; if (z.ambient) { z.ambient = false; left.push({ main: main.group, food: fd ? fd.group : null, kind, bar: true, t: -25 }); ready = null; } else if (!forCo) await wsay('ready', 'You have just set the finished ' + kind + ' on the counter for the visitor.');
      await W.wait(0.6); W.look = null; await W.go([[AX, fy, Math.max(-3.0, Math.min(-1.4, z.pick))]]); await W.turn(-PI / 2);
    }
  }
  run(worker);
  /* after a reload: what he was holding here is in his hand again, as far eaten or drunk as it was */
  if (life.pending && life.pending.place === ID && !life.carry) { const pc = life.pending, kind = pc.kind, lf = Math.max(0, Math.min(N, pc.left | 0)); life.pending = null; let main, fd = null;
    if (kind === 'coffee') { main = food.cup('coffee'); things.push(main); G.add(main.group); main.setLevel(lf / N); }
    else { main = food.plate(0.22); things.push(main); G.add(main.group); fd = kind === 'burger' ? food.burger() : food.pizzaSlice(); things.push(fd); G.add(fd.group); fd.setEaten(1 - lf / N); if (lf <= 0) fd.group.visible = false; }
    main.group.position.set(pl.x, fy + 1, pl.z); hand({ kind, main, fd }, lf); }

  /* the hours they keep (js/npc/days.js): before and after, Vikram and Meera are at home, not here. Whoever is still with him in the room stays until he has gone. */
  let vIn = true, mIn = true;
  /* the night: from six in the evening till eight in the morning Raghav keeps the door. The founder may come at any hour, and is met. */
  const NP = [0.55, fy, 1.75], nk = { name: 'Raghav', P: null, busy: false, gen: 0, ring: null, m: null };
  nk.card = { body: { model: 'office-staff-man-45', woman: false, height: 1.74, tint: null, age: 45 }, name: 'Raghav', age: 45, job: 'night manager of the Build building of Mind Curator Studio: you keep the door and look after the place from six in the evening until eight in the morning', place: 'by the door of the cafe on the ground floor of the Build building, at night',
    nature: 'You are calm, courteous and wide awake. The founder of the studio is your boss and comes when he likes, at any hour: you are glad to see him and have time for him.',
    facts: (window.MC && MC.FACTS || []).concat(days.facts('Raghav'), ['Vikram manages this building by day, eight to six; Meera runs the cafe counter from nine in the morning to nine at night. Out of their hours they are at home at the Residences across the road; if the founder wants either of them he only has to call them by name from here, and they come over.', 'Upstairs are three container rooms, reached by the steel stair or the lift. Nothing has happened tonight: it has been quiet.']), spots: {}, gestures: [], actions: { stay: 'stay at your post by the door' }, rule: 'You stay at your post. Answer what he asks truthfully from what is listed here.' };
  nk.who = { name: 'Raghav', hear: (text) => { const P = nk.P; if (nk.busy || !P) return; nk.busy = true; nk.m = nk.m || mind(nk.card); P.look = eye; caption('Raghav', '\u2026', 8);
    nk.m.think({ time: day ? day.time : '', you_are: days.now('Raghav') || 'on duty by the door', happening: 'The founder, standing ' + (dist(P) < 3 ? 'by you' : 'across the room') + ', says to you: "' + String(text).replace(/"/g, "'") + '"' }).then((d) => { if (!alive || nk.P !== P) return; if (!d || !d.say) { caption('', noAnswer(), brain.badKey ? 7 : 3); return; } bar.line('Raghav', d.say); P.talking = true; P.loop = 'talk'; return aloud('Raghav', d.say, false).then(() => { P.talking = false; P.loop = 'idle'; nk.spoke = true; }); }).catch(() => {}).then(() => { nk.busy = false; }); } };
  const nkGreet = () => { const h = day ? day.hour : 20, shut = !days.there('Meera', 'build'); return (h >= 4 && h < 12 ? 'Good morning, sir.' : h >= 12 && h < 22 ? 'Good evening, sir.' : 'Sir. You are up late.') + ' All quiet here.' + (shut ? ' The counter is shut till nine, but call Meera if you want her and she will come over.' : ''); };
  function nightOn() { const g = ++nk.gen; nk.busy = true; nk.spoke = false; people.spawn({ model: 'office-staff-man-45', host: G, height: 1.74 }).then((P) => { if (!alive || g !== nk.gen) { P.dispose(); return; } nk.P = P; nk.busy = false; nk.ring = solids.circle(0, 0, 0.3); P.blocked = near;
      const door = Math.atan2(-1.39 - NP[0], 3.3 - NP[2]); P.place(NP[0], fy, NP[2], door);
      run(async () => { for (;;) { P.look = null; await P.until(inRoom); await P.wait(0.5); P.look = eye; await P.turn([pl.x, pl.z]); const line = nkGreet(); bar.line('Raghav', line); P.talking = true; P.loop = 'talk'; try { await aloud('Raghav', line, false); } finally { P.talking = false; P.loop = 'idle'; }
        await P.until(() => !inRoom()); P.look = null; await P.turn(door); await P.wait(6); } }); }).catch(() => { nk.busy = false; }); }
  function nightOff() { nk.gen++; nk.leaving = false; if (nk.ring) { solids.remove([nk.ring]); nk.ring = null; } if (nk.P) { nk.P.dispose(); nk.P = null; } nk.busy = false; }
  function night(dt) { const on = days.there('Raghav', 'build') && !team.has('Raghav'); if (on && !nk.P && !nk.busy) nightOn(); else if (!on && nk.P && !nk.leaving) { if (!inRoom()) nightOff(); else { nk.leaving = true; const P = nk.P, g = ++nk.gen; P.halt(); P.look = null; run(async () => { await P.go([[-1.0, fy, 2.6], [-1.39, fy, 3.9]]); }).then(() => { nk.leaving = false; if (g === nk.gen) nightOff(); }); } }   /* his shift over while you are here: he walks out by the door */
    const P = nk.P; if (!P) return; P.tick(dt); _w.copy(P.pos); host.localToWorld(_w); if (nk.ring) { nk.ring.x = _w.x; nk.ring.z = _w.z; }
    tags.body('Raghav', P, host, { role: 'Night manager', who: nk.who, where: 'by the door at Build' });
    if ((brain.ready || brain.badKey) && inRoom() && dist(P) < 3.2) bar.offer(nk.who, dist(P), _w.x, _w.z); }
  function hours() { const v = days.there('Vikram', 'build') || life.company.has('build.manager'), m = days.there('Meera', 'build'), seen = inRoom() && t > 1.5;
    if (v !== vIn && (v || !seen)) { vIn = v; M.show(v); } if (m !== mIn && (m || !seen)) { mIn = m; W.show(m); } }

  const canQuick = () => !quick && !touring && vIn && !life.company.has('build.manager') && inRoom() && dist(M) < 6;
  function finishQuick() { gen++; quick = null; tourJob = null; hl.visible = false; touring = false; tourAsk = false; voice.hush && voice.hush(); hush(); M.talking = false; M.loop = 'idle'; M.halt && M.halt(); E.end(); E.stop(); tourDone = true; after = true; return true; }
  function speakTour() { if (!canQuick() || tourJob) return false; const g = ++gen;
    E.end(); E.stop(); voice.hush && voice.hush(); hush(); M.halt && M.halt(); touring = true; tourAsk = false; greeted = true;
    tourJob = runManagerTour(M, 'Vikram', STOPS.slice(0, 3), (j) => g === gen && tourJob === j,
      () => { tourJob = null; touring = false; tourDone = true; after = true; run(async () => { await home().catch(() => {}); }); });
    return true; }
  function speakQuick(auto) { if (!canQuick()) return false; const g = ++gen, job = quick = { part: 0 }; E.end(); E.stop(); voice.hush && voice.hush(); hush(); M.halt && M.halt(); touring = false; tourAsk = false; greeted = true;
    const lines = managerTalk(ID);
    const each = (line) => auto ? Math.min(5.4, Math.max(4.2, line.length / 11)) : Math.min(6.4, Math.max(5, line.length / 9.5));
    run(async () => { try { eyes(M); await face(M).catch(() => {}); for (let i = 0; i < lines.length; i++) { if (g !== gen || quick !== job) return; job.part = i + 1; eyes(M); bar.line('Vikram', lines[i]); M.loop = 'talk'; M.talking = true;
      await Promise.race([aloud('Vikram', lines[i], false), new Promise((r) => setTimeout(r, each(lines[i]) * 1000))]); hush(); M.talking = false; M.loop = 'idle'; if (g !== gen || quick !== job) return; await new Promise((r) => setTimeout(r, 300)); }
      if (g === gen && quick === job) { quick = null; tourDone = true; after = true; } } catch (e) { if (quick === job) { quick = null; tourDone = true; } } }); return true; }
  function speakQuickNight(auto) { const P = nk.P; if (!P || nk.quick || !inRoom() || dist(P) >= 6) return false; const job = nk.quick = { part: 0 }; nk.busy = true; hush();
    const lines = managerTalk(ID);
    const each = (line) => auto ? Math.min(5.4, Math.max(4.2, line.length / 11)) : Math.min(6.4, Math.max(5, line.length / 9.5));
    run(async () => { try { P.look = eye; await P.turn([pl.x, pl.z]).catch(() => {}); for (let i = 0; i < lines.length; i++) { if (nk.quick !== job || nk.P !== P) return; job.part = i + 1; bar.line('Raghav', lines[i]); P.loop = 'talk'; P.talking = true;
      await Promise.race([aloud('Raghav', lines[i], false), new Promise((r) => setTimeout(r, each(lines[i]) * 1000))]); hush(); P.talking = false; P.loop = 'idle'; if (nk.quick !== job) return; await new Promise((r) => setTimeout(r, 300)); }
      if (nk.quick === job) { nk.quick = null; nk.busy = false; nk.spoke = true; } } catch (e) { if (nk.quick === job) { nk.quick = null; nk.busy = false; nk.spoke = true; } } }); return true; }
  function finishNight() { nk.quick = null; nk.tourJob = null; hl.visible = false; nk.busy = false; hush(); if (nk.P) { nk.P.talking = false; nk.P.loop = 'idle'; nk.P.halt && nk.P.halt(); } nk.spoke = true; return true; }
  function speakTourNight() { const P = nk.P; if (!P || nk.quick || nk.tourJob || !inRoom() || dist(P) >= 6) return false;
    nk.busy = true; hush(); P.halt && P.halt();
    nk.tourJob = runManagerTour(P, 'Raghav', STOPS.slice(0, 3), (j) => nk.tourJob === j && nk.P === P,
      () => { nk.tourJob = null; nk.busy = false; nk.spoke = true; });
    return true; }
  return {
    dbg: { nk, M, W, A, B, guests, eats, esp, grill, oven, G, E, get wiping() { return cloth.visible; }, get ev() { return E.ev; }, get minded() { return E.minded; }, get left() { return left; }, get ready() { return ready; }, get order() { return order; }, set kind(k) { lastKind = k; } },
    tick(dt) {
      t += dt; pl.copy(player.w); host.worldToLocal(pl); if (!inRoom()) tourDone = false; eye.set(pl.x, pl.y + (player.seated ? 1.2 : 1.55), pl.z);
      guestsOut(); hours(); night(dt); visits(dt);
      for (const e of eats) e.tick(dt);
      for (const p of all) if (p.root.visible) p.tick(dt);
      for (const r of rings) { _w.copy(r.p.pos); host.localToWorld(_w); r.c.x = _w.x; r.c.z = _w.z; r.c.off = r.p.seated || !r.p.root.visible; }
      for (const m of made) m.tick(dt);
      for (let i = junk.length - 1; i >= 0; i--) { const j = junk[i]; j.t -= dt; if (j.t <= 0) { for (const o of j.objs) if (o.parent) o.parent.remove(o); junk.splice(i, 1); } }
      /* the one speaking is heard less from further off */
      if (voice.busy) { const P = voice.who === 'manager' ? M : W; voice.volume(1.25 - dist(P) / 9); }
      if (vIn) { managerTick(dt); if (!life.company.has('build.manager')) E.tick(dt); }
      satT = seatedHere() || satT < 0 ? satT + dt : 0; for (const x of left) x.t += dt;
      /* getting up from a finished plate or an empty cup, he leaves it on the table */
      if (wasSat && !player.seated && life.carry && life.carry.tab != null && life.carry.eat.left <= 0) leaveOnTable(); wasSat = player.seated;
      if (myCards && cards.isOpen && !atBar()) cards.close();
      if (mIn && (brain.ready || brain.badKey) && ((atCounter() && !player.seated) || visiting)) { host.localToWorld(_gw.set(W.pos.x, fy, W.pos.z)); bar.offer(WB, Math.hypot(W.pos.x - pl.x, W.pos.z - pl.z) - 0.8, _gw.x, _gw.z); }
      guestTalk(); for (const g of guests) if (!g.gone && !g.out) tags.body(g.name, g.P, host, { role: 'Guest', who: g.who, come: g.come, where: 'in the cafe at Build' });
      if (mIn) tags.body('Meera', W, host, { role: 'Cafe', amid: true, who: WB, come: wCome, where: 'behind the counter in the cafe at Build' });
    },
    /* someone sent by him for a coffee, a burger or a pizza: they order at the counter, Meera makes it and sets it there, they carry it off */
    errand(kind) { const z = ZONES.find((x) => x.kind === kind); if (!z || !mIn || !alive) return null; const w = (x, zz) => host.localToWorld(new THREE.Vector3(x, fy, zz));
      return { where: 'the counter of the cafe at Build', at: w(0.9, z.pick), face: w(1.8, z.pick), asks: 'One ' + kind + ' for the boss, please, Meera.', busy: () => !!(order || ready),
        start() { if (order || ready || !alive) return false; order = z; z.told = true; z.forCo = true; lastKind = kind; return true; }, gone: () => !alive,
        ready() { return ready && ready.co ? { obj: ready.main.group, spec: ready.kind === 'coffee' ? HOLD.cup : HOLD.plate } : null; },
        take() { const r = ready; ready = null; return r; }, hand(r) { if (r.fd) G.attach(r.fd.group); hand(r); } }; },
    /* the guided journey's manager gate (js/tour.js): Vikram by day, Raghav the night manager after hours */
    managerInfo() {
      if (!vIn && nk.P) { const w = host.localToWorld(new V(nk.P.pos.x, nk.P.pos.y, nk.P.pos.z));
        return { id: ID, name: 'Raghav', x: w.x, y: w.y, z: w.z, dist: dist(nk.P), parts: 4,
          canSpeak: inRoom() && dist(nk.P) < 6 && !nk.quick, busy: nk.busy || !!nk.quick, spoke: !!nk.spoke,
          speakQuick: speakQuickNight, speakTour: speakTourNight, finish: finishNight,
          tourState: nk.tourJob ? { stop: nk.tourJob.stop, phase: nk.tourJob.phase, part: nk.tourJob.part, t01: nk.tourJob.t01, target: nk.tourJob.target } : null,
          speak() { if (!inRoom() || dist(nk.P) >= 6 || nk.busy) return false;
            nk.who.hear('Hello Raghav, please tell me about this building and what happens here.'); return true; } }; }
      if (!vIn || life.company.has('build.manager')) return null;
      const w = host.localToWorld(new V(M.pos.x, M.pos.y, M.pos.z));
      const canTour = vIn && greeted && !touring && !tourAsk && inRoom() && dist(M) < 2.4;
      return { id: ID, name: 'Vikram', x: w.x, y: w.y, z: w.z, dist: dist(M), parts: 4,
        canSpeak: inRoom() && (canQuick() || canTour || (brain.ready && dist(M) < 6)),
        busy: touring || !!quick || E.thinking || !!M.talking,
        spoke: tourDone, speakQuick, speakTour, finish: finishQuick,
        tourState: tourJob ? { stop: tourJob.stop, phase: tourJob.phase, part: tourJob.part, t01: tourJob.t01, target: tourJob.target } : null,
        speak() { if (canTour) { tourAsk = true; return true; }
          if (brain.ready && inRoom() && dist(M) < 6) { E.hear('Hello Vikram, please show me round this building and tell me what happens here.'); return true; } return false; } };
    },
    alts() { const c = life.carry; return c && player.seated && c.tab != null && inRoom() ? [{ key: 'Q', label: c.kind === 'coffee' ? 'Leave the cup on the table' : 'Leave the plate on the table', run: leaveOnTable }] : []; },
    hint() {
      const c = life.carry, z = zone();
      if (ready && !c && player.on && pl.x > 0.1 && pl.x < 1.25 && Math.abs(pl.z - ready.z) < 1.1) return ready.kind === 'coffee' ? 'Take the coffee' : ready.kind === 'burger' ? 'Take the burger' : 'Take the pizza';
      if (c && atBar()) return c.kind === 'coffee' ? 'Leave the cup on the counter' : 'Leave the plate on the counter';
      if (!c && !order && !ready && atBar()) return mIn ? 'See the menu' : 'Counter shut: call Meera by name';
      if (vIn && greeted && !touring && !tourAsk && inRoom() && dist(M) < 2.4) return 'Take the tour';
      return '';
    },
    act() {
      const c = life.carry, z = zone();
      if (ready && !c && player.on && pl.x > 0.1 && pl.x < 1.25 && Math.abs(pl.z - ready.z) < 1.1) { const r = ready; ready = null; if (r.fd) G.attach(r.fd.group); hand(r); return true; }
      if (c && atBar()) { leaveOnBar(); return true; }
      if (mIn && !c && !order && !ready && atBar()) { openMenu(); return true; }
      if (greeted && !touring && !tourAsk && inRoom() && dist(M) < 2.4) { tourAsk = true; return true; }
      return false;
    },
    dispose() { nightOff(); if (alive && E.mode === 'follow' && !life.company.has('build.manager')) handOver(); alive = false; if (guestCups.length) { life.company.unserve(); for (const c of guestCups) env.scene.remove(c); } E.dispose(); hush(); place.tops = null; voice.stop(); food.dispose(); for (const r of rings) solids.remove([r.c]); for (const p of all) p.dispose(); cards.close(); cloth.geometry.dispose(); cloth.material.dispose(); menu.dispose(); host.remove(G); }
  };
}
