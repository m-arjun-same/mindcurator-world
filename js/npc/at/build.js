/* Mind Curator World — the people of Build's cafe (the ground floor of js/in/build.js, same local metres).
   The manager stands by the door. He sees you come in, greets you, and on your word walks you round: the step on the
   wall, the live site on the screen, the counter, and the way up. Behind the counter someone takes your order and makes
   it: coffee at the machine, a burger on the grill, pizza in the oven; it is set on the counter for you to take, carry
   to a seat and finish. Two people sit at the long table, one with a coffee, one with a burger. */
import * as THREE from 'three';
import { CANCEL } from '../people.js';
import { mouthfuls, FULL } from '../life.js';
import { LV } from '../../lm/build.js';

const PI = Math.PI, V = THREE.Vector3;
const WHO = { manager: 'manager-m', worker: 'cafe-worker-woman-26', a: 'street-man-33', b: 'street-man-68' };

export default async function ({ env, host, place, people, voice, food, player, life, q, solids }) {
  const fy = LV.Y0 + 0.04, G = new THREE.Group(); G.userData.ghost = true; host.add(G);
  const ID = 'build', TOP = fy + 1.09, BAR = fy + 0.918, TABLE = fy + 0.775, AX = 2.06;   /* counter top, back bar top, table top, the aisle behind the counter */
  const pl = new V(), eye = new V(), _v = new V(), _w = new V(); let alive = true, t = 0;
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
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.5), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.9 })); m.rotation.y = -PI / 2; m.position.set(2.925, fy + 2.62, -2.2); G.add(m);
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
    const mouth = new V(), rest = new V(), p = new V();
    if (kind === 'coffee') { const cup = food.cup('coffee'); G.add(cup.group); things.push(cup); cup.setLevel(0.85); const c = P.at(0.27, 0.52); cup.group.position.set(c[0], TABLE, c[1]); cup.group.rotation.y = P.th + 1.2; const N = 7;
      rest.set(c[0], TABLE + 0.045, c[1]);
      return mouthfuls({ n: N, every: [8, 15], first: 3 + Math.random() * 5, hold: 1.0, can: () => true, bite: (left) => cup.setLevel(0.85 * left / N),
        hand(k, tilt) { if (k < 0.02) { if (P.held.R) { P.hold('R', null); cup.group.position.set(c[0], TABLE, c[1]); cup.group.rotation.set(0, P.th + 1.2, 0); P.rest(); } return; }
          P.mouth(mouth); p.copy(rest).lerp(mouth, k); p.y += Math.sin(k * PI) * 0.05; P.reach('R', p.x, p.y, p.z); if (!P.held.R && P.hand.R.w > 0.9) P.hold('R', cup.group, { lift: -0.035, yaw: 1.2 }); if (P.held.R) P.held.R.tilt = tilt * 0.9; } }); }
    const plate = food.plate(0.22), bg = food.burger(); G.add(plate.group); G.add(bg.group); things.push(plate, bg); const c = P.at(0, 0.5); plate.group.position.set(c[0], TABLE, c[1]); const N = 6;
    const down = () => { bg.group.position.set(c[0], TABLE + plate.top, c[1]); bg.group.rotation.set(0, P.th, 0); }; down(); rest.set(c[0], TABLE + plate.top + 0.05, c[1]);
    return mouthfuls({ n: N, every: [9, 16], first: 5 + Math.random() * 5, hold: 0.7, can: () => true, bite: (left) => { bg.setEaten(1 - left / N); if (left <= 0) bg.group.visible = false; },
      hand(k, tilt) { if (k < 0.02) { if (P.held.R) { P.hold('R', null); down(); P.rest(); } return; }
        P.mouth(mouth); p.copy(rest).lerp(mouth, k); p.y += Math.sin(k * PI) * 0.05; P.reach('R', p.x, p.y, p.z); if (!P.held.R && P.hand.R.w > 0.9) P.hold('R', bg.group, { lift: -0.03 }); if (P.held.R) P.held.R.tilt = tilt * 0.7; } });
  }
  const eats = [eater(A, 'coffee')]; if (B) eats.push(eater(B, 'burger'));
  /* they look about: at each other, at you if you come close, at nothing */
  const gaze = (P, other) => run(async () => { for (;;) { await P.wait(3 + Math.random() * 5); const r = Math.random();
    if (dist(P) < 2.6 && r < 0.6) P.look = eye; else if (other && r < 0.75) P.look = new V(other.pos.x - Math.sin(other.th) * 0.5, fy + 1.2, other.pos.z - Math.cos(other.th) * 0.5); else P.look = null; } });
  gaze(A, B); if (B) gaze(B, A);

  /* ---- the manager ---- */
  let tourAsk = false, touring = false;
  const face = (P) => P.turn([pl.x, pl.z]), eyes = (P) => { P.look = eye; };
  const STOPS = [
    { key: 't1', path: [[0.35, fy, 1.5], [0.35, fy, -1.55], [-1.75, fy, -1.75]], at: [-3.55, -4.2], lookY: 2.0 },
    { key: 't2', path: [[-0.75, fy, -2.45]], at: [-0.45, -4.2], lookY: 2.0 },
    { key: 't3', path: [[0.4, fy, -1.5]], at: [1.45, -1.9], lookY: 1.6 },
    { key: 't4', path: [[0.35, fy, 1.45], [POST[0], fy, POST[2]]], at: [2.9, 3.6], lookY: 2.2 }];
  async function speak(key) { M.loop = Math.random() < 0.5 ? 'talk2' : 'talk'; const ok = await say(M, 'manager', key, 'Manager'); M.loop = 'idle'; return ok; }
  async function manager() {
    for (;;) {
      M.look = null; await M.until(inRoom); await M.wait(0.5);
      eyes(M); await face(M); M.once('Wave'); await speak('hello'); greeted = true;
      /* a step or two towards you, staying in the clear floor by the door */
      { const d = dist(M); if (d > 2.3) { const k = (d - 1.7) / d, x = Math.max(-3.0, Math.min(0.5, M.pos.x + (pl.x - M.pos.x) * k)), z = Math.max(1.3, Math.min(1.85, M.pos.z + (pl.z - M.pos.z) * k)); await M.go([[x, fy, z]]); await face(M); } }
      tourAsk = false; let gone = 0;
      await M.until(() => { gone = inRoom() ? 0 : gone + 1; return tourAsk || gone > 240; });
      if (!tourAsk) { await home(); continue; }
      touring = true; let ok = true;
      for (const s of STOPS) {
        M.look = null; await M.go(s.path); eyes(M); await face(M);
        if (!(await M.until(() => dist(M) < 4.2 && inRoom(), 9))) { await speak('wait'); if (!(await M.until(() => dist(M) < 4.2 && inRoom(), 25))) { ok = false; break; } }
        M.look = new V(s.at[0], fy + s.lookY, s.at[1]); await M.turn(Math.atan2(s.at[0] - M.pos.x, s.at[1] - M.pos.z) + 0.5); M.once('Point'); await M.wait(0.9); eyes(M);
        await speak(s.key); await M.wait(0.4);
      }
      touring = false; tourAsk = false; if (!ok) await home();
      M.look = null; await M.turn(Math.atan2(-1.39 - POST[0], 3.3 - POST[2])); await M.until(() => !inRoom()); await M.wait(4);
    }
  }
  async function home() { M.look = null; const back = M.pos.z < 1.0 ? [[0.35, fy, M.pos.z], [0.35, fy, 1.45], POST] : [POST]; await M.go(back); await M.turn(Math.atan2(-1.39 - POST[0], 3.3 - POST[2])); }
  run(manager);

  /* ---- behind the counter ---- */
  const carryPos = [0.2, 1.02, 0.3];
  async function setDown(obj, x, y, z) { W.reach('R', x, y + 0.05, z); await W.wait(0.75); W.hold('R', null); obj.position.set(x, y, z); obj.rotation.set(0, 0, 0); await W.wait(0.2); W.drop('R'); }
  async function pickUp(obj, lift) { W.reach('R', obj.position.x, obj.position.y + 0.05, obj.position.z); await W.wait(0.75); W.hold('R', obj, { lift }); W.carry('R', carryPos[0], carryPos[1], carryPos[2]); await W.wait(0.5); }
  async function worker() {
    for (;;) {
      W.look = null; await W.until(() => !!order || (!hiSaid && !!zone() && !voice.busy));
      if (!order) { hiSaid = true; eyes(W); await W.turn(-PI / 2); await say(W, 'worker', 'hi', 'Counter'); continue; }
      const z = order, kind = z.kind; eyes(W); W.loop = 'talk'; await say(W, 'worker', kind, 'Counter'); W.loop = 'idle'; W.look = null;
      await W.go([[AX, fy, z.mz]]); await W.turn(PI / 2);
      let main, fd = null, lift;
      if (kind === 'coffee') {
        const cup = food.cup('coffee'); things.push(cup); cup.setLevel(0); G.add(cup.group); main = cup; lift = -0.035;
        /* a cup from the shelf, under the spout, and the shot is pulled */
        cup.group.position.set(2.79, fy + 1.555, -3.02); await pickUp(cup.group, lift); const s = spot(esp, esp.cupSpot); await setDown(cup.group, s.x, s.y, s.z);
        W.look = s.clone(); esp.brew(cup, 6.5); W.reach('L', s.x, s.y + 0.22, s.z + 0.2); await W.wait(1.2); W.drop('L'); await W.until(() => !esp.busy, 14); await W.wait(0.4);
        await pickUp(cup.group, lift);
      } else {
        const m = z.m, s = spot(m, m.spot), plate = food.plate(0.22); things.push(plate); G.add(plate.group); plate.group.position.set(2.6, BAR, z.mz + 0.45); main = plate; lift = 0.0;
        W.look = s.clone(); W.reach('R', s.x - 0.12, s.y + 0.16, s.z); await W.wait(0.9); kind === 'burger' ? m.cook(7) : m.bake(8); await W.wait(0.6); W.drop('R');
        /* he tends it while it cooks */
        for (let i = 0; m.busy && i < 6; i++) { await W.wait(1.6); if (!m.busy) break; W.reach('R', s.x - 0.1, s.y + 0.14, s.z + (i % 2 ? 0.06 : -0.06)); await W.wait(0.8); W.drop('R'); }
        await W.until(() => !m.busy, 14); W.reach('R', s.x - 0.08, s.y + 0.1, s.z); await W.wait(0.7); m.take();
        fd = kind === 'burger' ? food.burger() : food.pizzaSlice(); things.push(fd); plate.group.add(fd.group); fd.group.position.set(0, plate.top, 0); if (kind === 'pizza') fd.group.rotation.y = PI / 2;
        W.reach('R', plate.group.position.x, BAR + 0.1, plate.group.position.z); await W.wait(0.6); W.drop('R'); await W.wait(0.3);
        await pickUp(plate.group, lift);
      }
      W.look = null; await W.turn(-PI / 2); await W.go([[1.99, fy, z.pick]]); await W.turn(-PI / 2); eyes(W);
      await setDown(main.group, 1.43, TOP, z.pick); if (kind === 'coffee') main.group.rotation.y = 0.9;
      ready = { kind, main, fd, z: z.pick }; order = null; await say(W, 'worker', 'ready', 'Counter');
      await W.wait(0.6); W.look = null; await W.go([[AX, fy, Math.max(-3.0, Math.min(-1.4, z.pick))]]); await W.turn(-PI / 2);
    }
  }
  run(worker);

  return {
    tick(dt) {
      t += dt; pl.copy(player.w); host.worldToLocal(pl); eye.set(pl.x, pl.y + (player.seated ? 1.2 : 1.55), pl.z);
      for (const e of eats) e.tick(dt);
      for (const p of all) p.tick(dt);
      for (const r of rings) { _w.copy(r.p.pos); host.localToWorld(_w); r.c.x = _w.x; r.c.z = _w.z; r.c.off = r.p.seated; }
      for (const m of made) m.tick(dt);
      for (let i = junk.length - 1; i >= 0; i--) { const j = junk[i]; j.t -= dt; if (j.t <= 0) { for (const o of j.objs) if (o.parent) o.parent.remove(o); junk.splice(i, 1); } }
      /* the one speaking is heard less from further off */
      if (voice.busy) { const P = voice.who === 'manager' ? M : W; voice.volume(1.25 - dist(P) / 9); }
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
    dispose() { alive = false; voice.stop(); food.dispose(); for (const r of rings) solids.remove([r.c]); for (const p of all) p.dispose(); menu.dispose(); host.remove(G); }
  };
}
