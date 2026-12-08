/* Mind Curator World — what is done at home (js/in/home.js, same local metres). No one else lives here: it is the
   player's own. At the kitchen run: make a coffee at the machine, cook a burger on the griddle, carry it to the table and
   finish it, leave the cup or plate in the sink. In the bathroom: wash your hands at the basin, stand under the shower
   (behind its frosted screen, in a cloud of steam, dressed as he is). In the bedroom: lie down and sleep, which brings
   the morning. Everything here is made in code. */
import * as THREE from 'three';
import { armTo } from '../people.js';
import { SPOT } from '../../in/home.js';
import { menu as cards } from '../menu.js';

const PI = Math.PI, V = THREE.Vector3;

export default async function ({ env, host, food, player, life, foot, day }) {
  const G = new THREE.Group(); G.userData.ghost = true; host.add(G);
  const fy = SPOT.fy, TOP = SPOT.counter, pl = new V(), _v = new V(), _w = new V(), _pole = new V(), own = [];
  let t = 0, alive = true;
  const near = (p, r) => player.on && Math.abs(pl.y - fy) < 0.6 && Math.hypot(pl.x - p[0], pl.z - p[1]) < r;
  const toWorld = (x, y, z) => host.localToWorld(_w.set(x, y, z));
  host.updateWorldMatrix(true, false); const yaw = new THREE.Euler().setFromQuaternion(host.getWorldQuaternion(new THREE.Quaternion()), 'YXZ').y;

  /* ---- the kitchen: a small machine and a griddle on the top ---- */
  const esp = food ? food.espresso() : null, grill = food ? food.grill() : null, made = [esp, grill].filter(Boolean), things = [], junk = [];
  if (esp) { esp.group.position.set(SPOT.coffee[0], TOP, SPOT.coffee[1] + 0.02); esp.group.scale.setScalar(0.78); G.add(esp.group); }
  if (grill) { grill.group.position.set(SPOT.hob[0], TOP + 0.01, SPOT.hob[1] + 0.02); grill.group.scale.setScalar(0.72); G.add(grill.group); }
  const spot = (m, p) => { m.group.updateWorldMatrix(true, false); _v.copy(p); m.group.localToWorld(_v); return G.worldToLocal(_v.clone()); };
  const atRun = (x, r = 0.75) => player.on && Math.abs(pl.y - fy) < 0.6 && pl.z < -2.7 && pl.z > -3.75 && Math.abs(pl.x - x) < r;
  let job = null, ready = null;   /* job: what is being made; ready: what waits on the top to be taken */
  function makeCoffee() { const cup = food.cup('coffee'); things.push(cup); cup.setLevel(0); G.add(cup.group); const s = spot(esp, esp.cupSpot); cup.group.position.copy(s); esp.brew(cup, 6); job = { kind: 'coffee', m: esp, done() { ready = { kind: 'coffee', main: cup, fd: null, x: SPOT.coffee[0] }; } }; }
  function cookBurger() { grill.cook(7); job = { kind: 'burger', m: grill, done() { grill.take(); const plate = food.plate(0.22), bg = food.burger(); things.push(plate, bg); G.add(plate.group); plate.group.position.set(SPOT.hob[0] + 0.52, TOP + 0.02, SPOT.hob[1] + 0.12); plate.group.add(bg.group); bg.group.position.set(0, plate.top, 0); ready = { kind: 'burger', main: plate, fd: bg, x: SPOT.hob[0] + 0.3 }; } }; }

  /* ---- water: the basin's tap, the shower ---- */
  const mWater = new THREE.MeshStandardMaterial({ color: 0xdfeef2, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.5, envMapIntensity: 1.5 }); own.push(mWater);
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0035, 1, 8), mWater); own.push(stream.geometry);
  { const y1 = SPOT.basinTop + 0.207, y0 = SPOT.basinTop + 0.012; stream.scale.y = y1 - y0; stream.position.set(SPOT.tap[0], (y0 + y1) / 2, SPOT.tap[1] - 0.1); stream.visible = false; G.add(stream); }
  const S = SPOT.shower, NS = 760, sv = [];
  for (let i = 0; i < NS; i++) { const a = Math.random() * PI * 2, r = Math.sqrt(Math.random()) * 0.17; sv.push({ dx: Math.cos(a) * r, dz: Math.sin(a) * r, y: Math.random() * 2, v: 4.2 + Math.random() * 1.6, len: 0.1 + Math.random() * 0.16, w: 0.6 + Math.random() * 0.9 }); }
  /* water, not sticks: every drop is a short soft streak, see-through and faded at both ends, turned to the eye; hundreds of them, spreading as they fall */
  const dropT = (() => { const c = document.createElement('canvas'); c.width = 16; c.height = 64; const g = c.getContext('2d'), im = g.createImageData(16, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 16; x++) { const u = 1 - Math.abs(x - 7.5) / 7.5, v = Math.sin(PI * y / 63), i = (y * 16 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = 255 * Math.pow(u, 1.5) * Math.pow(v, 0.8); } g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; })(); own.push(dropT);
  const drops = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.02, 1), new THREE.MeshBasicMaterial({ map: dropT, color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide }), NS); drops.frustumCulled = false; drops.visible = false; drops.renderOrder = 3; G.add(drops); own.push(drops.geometry, drops.material);
  const _dm = new THREE.Matrix4(), _dq = new THREE.Quaternion(), _ds = new V(), _dp = new V(), _up = new V(0, 1, 0), _cam = new V();
  /* where it lands it breaks: fine drops thrown off his head and shoulders, and up off the tray */
  const NP = 150, pp = new Float32Array(NP * 3).fill(-99), pv = []; for (let i = 0; i < NP; i++) pv.push({ x: 0, y: 0, z: 0, life: 0 }); let pn = 0;
  const splashG = new THREE.BufferGeometry(); splashG.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const dotT = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); own.push(t); return t; })();   /* round soft drops, not squares */
  const splash = new THREE.Points(splashG, new THREE.PointsMaterial({ map: dotT, color: 0xf2f9fc, size: 0.03, sizeAttenuation: true, transparent: true, opacity: 0.8, depthWrite: false })); splash.frustumCulled = false; splash.visible = false; splash.renderOrder = 3; G.add(splash); own.push(splashG, splash.material);
  function burst(x, y, z, k) { const i = pn; pn = (pn + 1) % NP; const a = Math.random() * PI * 2, sp = (0.25 + Math.random() * 0.75) * k, q = pv[i]; q.x = Math.cos(a) * sp; q.z = Math.sin(a) * sp; q.y = 0.35 + Math.random() * 0.9 * k; q.life = 0.22 + Math.random() * 0.25; pp[i * 3] = x; pp[i * 3 + 1] = y; pp[i * 3 + 2] = z; }
  /* the tray under it runs wet: a thin shining film that comes with the water and dries off after */
  const film = new THREE.Mesh(new THREE.CircleGeometry(0.52, 28), new THREE.MeshStandardMaterial({ color: 0x8fa2a8, roughness: 0.03, metalness: 0.2, transparent: true, opacity: 0, depthWrite: false, envMapIntensity: 1.6 })); film.rotation.x = -PI / 2; film.position.set(S.head[0], fy + 0.047, S.head[2]); film.visible = false; G.add(film); own.push(film.geometry, film.material);
  const steamT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })(); own.push(steamT);
  const puffs = []; for (let i = 0; i < 26; i++) { const m = new THREE.SpriteMaterial({ map: steamT, transparent: true, opacity: 0, depthWrite: false }); own.push(m); const s = new THREE.Sprite(m); s.visible = false; G.add(s); puffs.push({ s, m, k: i / 26 }); }
  const spray = []; for (let i = 0; i < 7; i++) { const m = new THREE.SpriteMaterial({ map: steamT, transparent: true, opacity: 0, depthWrite: false }); own.push(m); const s = new THREE.Sprite(m); s.visible = false; G.add(s); spray.push({ s, m }); }
  let shower = 0, showerOn = false, steam = 0, wash = 0;
  const inShower = () => player.on && Math.abs(pl.y - fy) < 0.6 && pl.x > S.x0 + 0.1 && pl.x < S.x1 && pl.z > S.z0 && pl.z < S.z1 - 0.1;
  /* the tray is too small a place for the walker to find his own way about in, so he is stepped in under the head and stepped out again:
     from the open front, and back to it when the water stops, when he turns it off, or as soon as he presses to walk */
  const OUT = [(S.x0 + S.x1) / 2 + 0.05, S.z1 + 0.22], byShower = () => player.on && Math.abs(pl.y - fy) < 0.6 && pl.x > S.x0 + 0.1 && pl.x < S.x1 + 0.2 && pl.z >= S.z1 - 0.1 && pl.z < S.z1 + 0.75;
  function stepOut() { showerOn = false; const p = toWorld(OUT[0], fy, OUT[1]); foot.st.x = p.x; foot.st.z = p.z; foot.st.v = 0; }
  function tickWater(dt) {
    if (inShower() && foot.mode === 'walk') { /* the water runs until he turns it off or walks out: it never stops by itself */ if (!showerOn || Math.abs(foot.input.mx) > 0.3 || Math.abs(foot.input.my) > 0.3) stepOut(); }
    else if (showerOn) showerOn = false;
    steam += ((showerOn ? 1 : 0) - steam) * Math.min(1, dt * (showerOn ? 0.9 : 0.2));
    drops.visible = showerOn; splash.visible = showerOn || steam > 0.05; film.visible = steam > 0.02; film.material.opacity = Math.min(0.5, steam * 0.6);
    { const [hx, hy, hz] = S.head; spray.forEach((p, i) => { p.s.visible = showerOn; if (!showerOn) return; const f = i / 6, y = i === 6 ? fy + 0.12 : hy - 0.12 - f * 1.5, sc = i === 6 ? 0.95 : 0.3 + f * 0.42; p.s.position.set(hx + Math.sin(t * 3 + i) * 0.01, y, hz); p.s.scale.set(sc, i === 6 ? 0.3 : 0.5, 1); p.m.opacity = (i === 6 ? 0.3 : 0.06) * Math.min(1, steam * 3 + 0.4); }); }
    if (showerOn) { const [hx, hy, hz] = S.head, y0 = fy + 0.05, under = player.on && inShower(), hd = under ? fy + 1.72 : -1;
      if (under && foot.who && foot.who.soak) foot.who.soak(dt);
      /* every streak turned about its own length to face the eye */
      G.worldToLocal(_cam.copy(env.camera.position)); _dq.setFromAxisAngle(_up, Math.atan2(_cam.x - hx, _cam.z - hz));
      for (let i = 0; i < NS; i++) { const d = sv[i]; d.y += d.v * dt; const k = 1 + d.y * 0.55, x = hx + d.dx * k, z = hz + d.dz * k, r = hd > 0 ? Math.hypot(x - pl.x, z - pl.z) : 9;
        /* it ends on his head, on his shoulders, or on the tray */
        const end = r < 0.1 ? hy - hd : r < 0.23 ? hy - hd + 0.27 : hy - y0;
        if (d.y > end) { if (Math.random() < (end < hy - y0 - 0.1 ? 0.5 : 0.16)) burst(x, hy - end + 0.01, z, end < hy - y0 - 0.1 ? 1 : 0.55); d.y = Math.random() * 0.12; }
        _dm.compose(_dp.set(x, hy - 0.01 - d.y, z), _dq, _ds.set(d.w * (0.8 + d.y * 0.25), d.len * (0.6 + Math.min(1, d.y * 1.6)), 1)); drops.setMatrixAt(i, _dm); }
      drops.instanceMatrix.needsUpdate = true; }
    if (splash.visible) { for (let i = 0; i < NP; i++) { const q = pv[i]; if (q.life <= 0) continue; q.life -= dt; if (q.life <= 0) { pp[i * 3 + 1] = -99; continue; } q.y -= 6.5 * dt; pp[i * 3] += q.x * dt; pp[i * 3 + 1] += q.y * dt; pp[i * 3 + 2] += q.z * dt; } splashG.attributes.position.needsUpdate = true; }
    for (const p of puffs) { const on = steam > 0.02; p.s.visible = on; if (!on) continue; p.k = (p.k + dt * 0.11) % 1; const a = p.k * 40 + puffs.indexOf(p) * 2.4;
      p.s.position.set((S.x0 + S.x1) / 2 + Math.sin(a) * 0.4 - p.k * 0.7, fy + 0.4 + p.k * 2.2, (S.z0 + S.z1) / 2 + Math.cos(a * 0.7) * 0.4 + p.k * 0.7); const sc = 0.6 + p.k * 1.5; p.s.scale.set(sc, sc, 1); p.m.opacity = 0.28 * steam * Math.sin(p.k * PI); }
    /* hands under the tap: the wrists turn over one another */
    stream.visible = wash > 0;
    if (wash > 0) { /* the tap runs until he turns it off or steps away */ wash += dt; if (!near(SPOT.wash, 0.5)) wash = 0; const rig = player.rig; stream.scale.x = stream.scale.z = 1 + 0.25 * Math.sin(t * 31);
      if (rig) { const th = player.th, f = [Math.sin(th), Math.cos(th)], r = [-Math.cos(th), Math.sin(th)], k = Math.min(1, wash * 2.5), a = t * 6.5;
        for (const [side, q] of [['R', 1], ['L', -1]]) { toWorld(SPOT.tap[0] + q * (0.035 + 0.02 * Math.sin(a + q)), SPOT.basinTop + 0.1 + 0.018 * Math.cos(a + q * 1.3), SPOT.tap[1] - 0.1 + 0.02 * Math.sin(a * 0.5 + q));
          _pole.set(0, -1, 0); _pole.x += r[0] * q * 0.35 - f[0] * 0.3; _pole.z += r[1] * q * 0.35 - f[1] * 0.3; armTo(rig, side, _w, _pole, k); } } }
  }

  /* ---- sleep: he lies down, the room goes dark, it is morning ---- */
  const veil = document.createElement('div'); veil.style.cssText = 'position:fixed;inset:0;background:#05060a;opacity:0;pointer-events:none;transition:opacity 1.6s ease;z-index:40;display:flex;align-items:center;justify-content:center;color:#d9d5cc;font:300 15px/1 "Helvetica Neue",Helvetica,Arial,sans-serif;letter-spacing:.3em;text-transform:uppercase'; document.body.appendChild(veil);
  let sleep = null;   /* { t, ph } */
  function goSleep() { const b = SPOT.bed, p = toWorld(b.foot[0] + 0.14, b.top + 0.1, b.foot[1]); if (!foot.lie(p.x, p.y, p.z, -PI / 2 + yaw)) return false; foot.look.yaw = yaw + 0.5; foot.look.pitch = 0.5; sleep = { t: 0, ph: 0 }; return true; }
  const _hip = new V(), _hd = new V(), _lat = new V();
  function tickSleep(dt) { const s = sleep; s.t += dt;
    /* lying, his hands come to rest on his stomach, not held out as when he stood */
    { const rig = player.rig; if (rig && s.ph < 3) { rig.B.Hips.getWorldPosition(_hip); rig.B.Head.getWorldPosition(_hd); _hd.sub(_hip); _hd.y = 0; _hd.normalize(); _lat.set(_hd.z, 0, -_hd.x); const k = Math.min(1, s.t / 1.3);
        for (const [side, q] of [['R', 1], ['L', -1]]) { _w.copy(_hip).addScaledVector(_hd, 0.2 + q * 0.03).addScaledVector(_lat, q * 0.05); _w.y += 0.13; _pole.copy(_lat).multiplyScalar(q).addScaledVector(_hd, -0.2); _pole.y = -0.3; armTo(rig, side, _w, _pole, k); } } }
    if (s.ph === 0 && s.t > 2.2) { s.ph = 1; veil.textContent = ''; veil.style.opacity = '1'; }
    else if (s.ph === 1 && s.t > 4.4) { s.ph = 2; if (day) { day.set(7); veil.textContent = 'Morning  \u00b7  ' + day.time; } }
    else if (s.ph === 2 && s.t > 6.0) { s.ph = 3; veil.style.opacity = '0'; }
    else if (s.ph === 3 && s.t > 7.8) { foot.wake(); foot.st.th = yaw + PI; sleep = null; } }

  /* he steps up to a fixture: as near the spot as he can stand and still walk away from (never into the fixture's own edge, where he would be held fast) */
  function stepTo(lx, lz, th) { const cx = pl.x, cz = pl.z; for (let k = 0; k <= 1.0001; k += 0.04) { const p = toWorld(lx + (cx - lx) * k, fy, lz + (cz - lz) * k), g = foot.stand(p.x, p.z, p.y); if (g === g) { foot.st.x = p.x; foot.st.z = p.z; if (th != null) foot.st.th = th; return true; } } if (th != null) foot.st.th = th; return false; }
  const what = () => {
    if (!player.on || Math.abs(pl.y - fy) > 0.6) return null; const c = life.carry;
    if (food) {
      if (ready && !c && atRun(ready.x, 0.9)) return ['take', ready.kind === 'coffee' ? 'Take the coffee' : 'Take the burger'];
      if (c && atRun(SPOT.sink[0], 0.8)) return ['sink', c.kind === 'coffee' ? 'Leave the cup in the sink' : 'Leave the plate in the sink'];
      if (!c && !job && !ready && (atRun(SPOT.coffee[0], 0.7) || atRun(SPOT.hob[0], 0.7))) return ['menu', 'Choose what to make']; }
    if (c) {   /* something in his hand: it can be set down by the basin or on the bedside table */
      const w = c.kind === 'coffee' ? 'Put the cup down' : 'Put the plate down';
      if (near(SPOT.wash, 0.75)) return ['down', w, [SPOT.basin[0] + 0.36, SPOT.basinTop + 0.004, SPOT.basin[1] + 0.02]];
      if (near(SPOT.bed.side, 1.0)) return ['down', w, SPOT.bedside]; }
    if (!c) {
      if (near(SPOT.wash, 0.75)) return wash > 0 ? ['wash', 'Turn the tap off'] : ['wash', 'Wash your hands'];
      if (inShower()) return ['shower', 'Turn the shower off and step out'];
      if (byShower()) return ['shower', 'Take a shower'];
      if (near(SPOT.bed.side, 1.0) || near([SPOT.bed.foot[0] - 0.5, SPOT.bed.foot[1]], 0.9) || near([SPOT.bed.side[0], SPOT.bed.head[1] * 2 - SPOT.bed.side[1]], 1.0)) return ['sleep', day && day.night > 0.5 ? 'Sleep until morning' : 'Lie down and rest']; }
    return null; };

  return {
    dbg: { G, esp, grill, get job() { return job; }, get ready() { return ready; }, get sleep() { return sleep; } },
    tick(dt) { t += dt; pl.copy(player.w); host.worldToLocal(pl);
      for (const m of made) m.tick(dt);
      if (job && !job.m.busy) { const j = job; job = null; j.done(); }
      for (let i = junk.length - 1; i >= 0; i--) { const j = junk[i]; j.t -= dt; if (j.t <= 0) { for (const o of j.objs) if (o.parent) o.parent.remove(o); junk.splice(i, 1); } }
      tickWater(dt); if (sleep) tickSleep(dt); },
    hint() { const w = what(); return w ? w[1] : ''; },
    act() { const w = what(); if (!w) return false; const k = w[0];
      if (k === 'menu') cards.open({ title: 'In your kitchen', note: 'Choose one and it is made here on the worktop.', items: [{ key: 'coffee', name: 'Coffee', line: 'From the machine' }, { key: 'burger', name: 'Burger', line: 'Cooked on the griddle' }], pick(x) { if (!alive || job || ready || life.carry) return; if (x === 'coffee') makeCoffee(); else cookBurger(); } });
      else if (k === 'take') { const r = ready; ready = null; const N = 5; if (r.fd) G.attach(r.fd.group);
        life.give({ kind: r.kind, main: r.main.group, food: r.fd ? r.fd.group : null, plateTop: r.fd ? r.main.top : 0, n: N, bite: (left) => { if (r.kind === 'coffee') r.main.setLevel(left / N); else { r.fd.setEaten(1 - left / N); if (left <= 0) r.fd.group.visible = false; } } }); }
      else if (k === 'sink') { /* what he leaves in the sink stays in the sink (it used to vanish after a few seconds): cups side by side, plates one on another; only when there is no more room does the oldest go */
        const it = life.takeBack(), cup = it.kind === 'coffee', mine = junk.filter((j) => j.sink), n = mine.filter((j) => j.cup === cup).length;
        if (mine.length >= 4) mine[0].t = 0;
        const sx = SPOT.sink[0] + (cup ? 0.1 - (n % 2) * 0.09 : -0.07), sy = TOP + 0.03 + (cup ? 0 : n * 0.014), sz = SPOT.sink[1] + (cup ? (n > 1 ? 0.07 : -0.03) : 0);
        it.main.position.set(sx, sy, sz); it.main.rotation.set(0, n * 1.3, 0); if (it.food) { it.food.position.set(sx, sy + (it.plateTop || 0.012), sz); it.food.rotation.set(0, 0, 0); } junk.push({ t: 1e9, sink: true, cup, objs: [it.main, it.food].filter(Boolean) }); }
      else if (k === 'down') { const it = life.takeBack(), p = w[2]; it.main.position.set(p[0], p[1], p[2]); it.main.rotation.set(0, 0, 0); if (it.food) { it.food.position.set(p[0], p[1] + (it.plateTop || 0.012), p[2]); it.food.rotation.set(0, 0, 0); } { const old = junk.filter((j) => j.set); if (old.length >= 3) old[0].t = 0; } junk.push({ t: 1e9, set: true, objs: [it.main, it.food].filter(Boolean) }); }
      else if (k === 'wash') { if (wash > 0) wash = 0; else { stepTo(SPOT.wash[0], SPOT.wash[1], yaw); wash = 0.001; } }
      else if (k === 'shower') { if (inShower()) stepOut(); else { showerOn = true; shower = 14; /* he steps under the head, facing the way out */ const p = toWorld(S.head[0], fy, S.head[2] + 0.02); foot.st.x = p.x; foot.st.z = p.z; foot.st.v = 0; foot.st.th = yaw; } }
      else if (k === 'sleep') return goSleep();
      return true; },
    dispose() { alive = false; cards.close(); if (sleep) { foot.wake(); sleep = null; } veil.remove(); if (food) food.dispose(); for (const o of own) o.dispose(); host.remove(G); }
  };
}
