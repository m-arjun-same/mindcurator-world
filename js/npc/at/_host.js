/* Mind Curator World — the people of a place, the common part. Every place has someone who runs it: he or she stands by
   the door, sees you come in, greets you, and on your word walks you round, stopping to point at each thing and say what
   it is (the words are that step's own, from js/data.js, spoken from assets/voice/<id>.mp3). Some places also have
   people at work: seated at a desk, typing on a laptop made here, looking up when you come near.
   cfg = { id, fy, room: [x0, x1, z0, z1], manager: { model, name, post: [x, z], door: [x, z], height },
           stops: [{ key, path: [[x, z]...], at: [x, z], lookY }], desks: [{ model, chair: [x, z], face, top, height }] } */
import * as THREE from 'three';
import { CANCEL } from '../people.js';
import { FULL } from '../life.js';

const V = THREE.Vector3;

export async function hostScene({ env, host, place, people, voice, player, solids }, cfg) {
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
  const M = got[0], staff = got.slice(1), ring = solids.circle(0, 0, 0.3); M.blocked = near; M.wall = (x, z) => { host.localToWorld(_w.set(x, fy + 0.6, z)); return !!(place.vox && (place.vox.solid(_w.x, _w.y, _w.z) || place.vox.solid(_w.x, _w.y - 0.35, _w.z))); }; M.place(POST[0], fy, POST[2], doorYaw);
  const dM = () => Math.hypot(M.pos.x - pl.x, M.pos.z - pl.z), face = () => M.turn([pl.x, pl.z]);
  const speak = async (key) => { M.loop = Math.random() < 0.5 ? 'talk2' : 'talk'; M.talking = true; const ok = await voice.say(ID, 'manager', key, mc.name || 'Manager'); M.talking = false; M.loop = 'idle'; return ok; };
  const home = async () => { M.look = null; await M.go((cfg.back || []).map((p) => [p[0], fy, p[1]]).concat([POST])); await M.turn(doorYaw); };
  let greeted = false, tourAsk = false, touring = false;
  run(async () => { for (;;) {
    M.look = null; await M.until(inRoom); await M.wait(0.5); M.look = eye; await face(); M.once('Wave'); await speak('hello'); greeted = true;
    tourAsk = false; let gone = 0; await M.until(() => { gone = inRoom() ? 0 : gone + 1; return tourAsk || gone > 240; });
    if (!tourAsk) { greeted = false; await home(); continue; }
    touring = true; let ok = true;
    for (const s of cfg.stops) { M.look = null; if (s.path.length) await M.go(s.path.map((p) => [p[0], fy, p[1]])); M.look = eye; await face();
      if (!(await M.until(() => dM() < (cfg.far || 7) && inRoom(), 9))) { await speak('wait'); if (!(await M.until(() => dM() < (cfg.far || 7) && inRoom(), 25))) { ok = false; break; } }
      M.look = new V(s.at[0], fy + (s.lookY || 1.6), s.at[1]); await M.turn(Math.atan2(s.at[0] - M.pos.x, s.at[1] - M.pos.z) + 0.5); M.once('Point'); await M.wait(0.9); M.look = eye; await speak(s.key); await M.wait(0.4); }
    touring = false; tourAsk = false; if (ok) await speak('bye'); await home();
    await M.until(() => !inRoom() || dM() > 5); greeted = false; await M.wait(4); } });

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
    return { P, d, tick(dt) { if (this.off) { if (this.shut) { lid.rotation.x += (1.56 - lid.rotation.x) * Math.min(1, (dt || 0.016) * 3.5); pane.visible = lid.rotation.x < 0.9; } return; } const a = t * 7 + ph, burst = Math.sin(t * 0.6 + ph) > -0.5 ? 1 : 0;   /* runs of typing, a pause to read */
      P.held.R.tap = P.held.L.tap = burst;
      P.reach('R', kR[0] + r[0] * 0.03 * Math.sin(a * 0.31) * burst, d.top + 0.034 + 0.006 * Math.max(0, Math.sin(a)) * burst, kR[1] + r[1] * 0.03 * Math.sin(a * 0.31) * burst);
      P.reach('L', kL[0] + r[0] * 0.03 * Math.sin(a * 0.27 + 1) * burst, d.top + 0.034 + 0.006 * Math.max(0, Math.sin(a + 2.1)) * burst, kL[1] + r[1] * 0.03 * Math.sin(a * 0.27 + 1) * burst); } }; };
  const typists = staff.map((P, i) => typist(P, desks[i]));
  /* closing time with the visitor still in the building: each of them shuts the laptop, gets up, and goes; by the door if the
     way to it is clear, otherwise once the visitor is looking elsewhere. Nobody vanishes while watched. */
  let left = false; const _n = new V();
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

  const can = () => greeted && !touring && !tourAsk && !M.talking && inRoom() && dM() < (cfg.ask || 3.2);
  return { dbg: { M, staff, G },
    tick(dt) { t += dt; pl.copy(player.w); host.worldToLocal(pl); eye.set(pl.x, pl.y + (player.seated ? 1.2 : 1.55), pl.z); M.tick(dt); if (later.length) wake(); if (!left && day && !day.work && typists.length) { left = true; typists.forEach(leave); } for (const s of typists) { s.tick(dt); s.P.tick(dt); }
      _w.copy(M.pos); host.localToWorld(_w); ring.x = _w.x; ring.z = _w.z; if (voice.busy) voice.volume(1.25 - dM() / 9); },
    hint: () => can() ? 'Take the tour' : '', act() { if (!can()) return false; tourAsk = true; return true; },
    dispose() { alive = false; voice.stop(); solids.remove([ring]); for (const p of got) p.dispose(); for (const o of own) o.dispose(); host.remove(G); } };
}
