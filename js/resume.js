/* Mind Curator World — picking up where you left off. What matters about the visit is kept in this browser (localStorage,
   one small versioned record): where the car stands, whether you were on foot and where (which floor), the time of day,
   which places you have been to, and what you were carrying. A reload puts you back there, standing, not at the start.
   "Start again" (on the start screen and on the plan) or ?fresh in the address forgets it. Nothing leaves the browser. */
const KEY = 'mcw.save.v1', VER = 1, r2 = (v) => Math.round(v * 100) / 100;
export function createResume({ drive, foot, day, life, places, lifts, vehicles }) {
  let saved = null, on = false, acc = 0, hold = null, veil = null, how = null;
  try { if (/[?&]fresh\b/.test(location.search)) localStorage.removeItem(KEY); else saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
  if (saved && (saved.v !== VER || !Array.isArray(saved.car) || saved.car.some((n) => typeof n !== 'number' || n !== n))) saved = null;
  /* v227: Plan A moved every place — a save from the old map (or corrupt:
     out-of-world / non-finite / bad hour) is forgotten, never restored */
  if (saved) { const fin = (a) => Array.isArray(a) && a.every((n) => typeof n === 'number' && isFinite(n));
    const inWorld = (x, z) => Math.abs(x) <= 420 && Math.abs(z) <= 420;
    if (!inWorld(saved.car[0], saved.car[1]) || (saved.me && (!fin(saved.me) || !inWorld(saved.me[0], saved.me[2]) || saved.me[1] < -2 || saved.me[1] > 90))
      || (saved.hour != null && !(saved.hour >= 0 && saved.hour <= 24))) { saved = null; try { localStorage.removeItem(KEY); } catch (e) {} } }
  function snap() {
    const s = drive.st, f = foot.st, c = life.carry, o = { v: VER, at: Date.now(), car: [r2(s.x), r2(s.z), r2(s.th)], foot: false, me: null, inside: false, hour: r2(day.hour), visited: drive.visited.map((b) => (b ? 1 : 0)), target: drive.stops.indexOf(drive.target), carry: null, wear: (foot.who && foot.who.outfit) || null, veh: vehicles ? vehicles.snap(drive) : null };
    if (foot.active && foot.mode !== 'in' && foot.mode !== 'out') { o.foot = true; o.inside = !!foot.inside; let x = f.x, y = f.g, z = f.z;
      /* in a lift: the landing of the floor it is nearest */
      const L = lifts.riding; if (L && L.floorAt && L.spot) { const p = L.spot(L.floorAt(f.y)); if (p) { x = p.x; y = p.y; z = p.z; } }
      o.me = [r2(x), r2(y), r2(z), r2(f.th)];
      if (c && life.scene && c.eat) o.carry = { kind: c.kind, left: c.eat.left, place: life.sceneId }; }
    return o;
  }
  let wait = false;   /* (the client) he is still to be put where he was: what is kept is not written over meanwhile */
  function save() { if (!on || hold || wait) return; try { localStorage.setItem(KEY, JSON.stringify(snap())); } catch (e) {} }
  function clear() { on = false; saved = null; try { localStorage.removeItem(KEY); } catch (e) {} }
  /* can he walk away from (x, z) on the floor at y? Steps of a quarter metre over ground he can stand on must get him a metre and a half off:
     a spot shut in by a screen, a fixture or a wall does not count as somewhere to be put */
  function roomy(x, z, y) {
    if (foot.stand(x, z, y) !== foot.stand(x, z, y)) return false;
    const S = 0.25, seen = new Set(['0,0']), q = [[0, 0, y]]; let n = 0;
    while (q.length && n++ < 500) { const [i, j, h] = q.shift(); if (Math.hypot(i, j) * S >= 1.5) return true;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + di) + ',' + (j + dj); if (seen.has(k)) continue; seen.add(k); const g = foot.stand(x + (i + di) * S, z + (j + dj) * S, h); if (g === g && Math.abs(g - h) < 0.3) q.push([i + di, j + dj, g]); } }
    return false;
  }
  /* the nearest spot to (x, z) on that floor that he can stand on and walk away from, or null */
  function footing(x, y, z, far = 4) { if (roomy(x, z, y)) return [x, z]; for (let r = 0.3; r <= far; r += 0.3) { const n = Math.max(8, Math.round(r * 12)); for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, g = foot.stand(px, pz, y); if (g === g && Math.abs(g - y) < 0.4 && roomy(px, pz, g)) return [px, pz]; } } return null; }
  /* shut in: he has pressed to move for three seconds, gone nowhere, and where he stands has no way out. He is put on the nearest spot that has. */
  let boxT = 0, bx = 0, bz = 0;
  function unbox(dt) { const f = foot.st, pressing = foot.active && foot.mode === 'walk' && (Math.abs(foot.input.mx) > 0.3 || Math.abs(foot.input.my) > 0.3);
    if (!pressing || Math.hypot(f.x - bx, f.z - bz) > 0.35) { boxT = 0; bx = f.x; bz = f.z; return; }
    boxT += dt; if (boxT < 3) return; boxT = 0;
    if (roomy(f.x, f.z, f.g)) return; const q = footing(f.x, f.g, f.z, 5); if (q) { foot.teleport(q[0], q[1], null, f.g); bx = q[0]; bz = q[1]; } }
  function put() { const m = saved.me; foot.teleport(m[0], m[2], m[3], m[1]); foot.st.v = 0; }
  function begin() {
    const s = saved; on = true; if (!s) return false;
    try {
      if (vehicles && s.veh) vehicles.restore(s.veh, drive); drive.teleport(s.car[0], s.car[1], s.car[2]); if (Array.isArray(s.visited)) s.visited.forEach((b, i) => { if (i < drive.visited.length) drive.visited[i] = !!b; });
      if (s.target >= 0 && s.target < drive.stops.length && drive.setTarget) drive.setTarget(s.target);
      if (typeof s.hour === 'number' && day.set) day.set(s.hour);
      if (s.wear && foot.who && foot.who.wear) { const w = foot.who; (w.loaded || (w.load ? w.load() : Promise.resolve())).then(() => w.wear(s.wear)); }   /* what he had on */
      /* (the client) his body may still be on its way when the drive begins. Asked to get out then, the door waits for him (js/foot.js) and he was
         put where he had stood before he was out of the car at all: held there, and then got out beside the car in the middle of it (v170).
         Now it waits for him to be there, and is done only if the car has not been driven off meanwhile. */
      const w = foot.who, late = !!(s.foot && s.me && w && w.load && !w.here);
      if (late) { wait = true; setTimeout(() => { wait = false; }, 160000); } if (late) Promise.resolve(w.load()).then(() => { wait = false; try { if (!foot.active && !foot.pass && Math.hypot(drive.st.x - s.car[0], drive.st.z - s.car[1]) < 0.5) afoot(s); } catch (e) { console.error(e); } }, () => { wait = false; });
      else if (s.foot && s.me) afoot(s);
    } catch (e) { console.error(e); (window.MCW && MCW.errors || []).push('resume: ' + (e && e.message || e)); }
    return true;
  }
  function afoot(s) {
    try {
      if (foot.exit()) {
        for (let i = 0; i < 900 && foot.mode !== 'walk'; i++) foot.update(1 / 30);
        const car = [foot.st.x, foot.st.z]; put(); if (s.carry) life.pending = s.carry;
        /* the place he was in is fetched as he arrives: he is held where he stood, behind a veil, until its floor is there */
        hold = { t: 0, ok: 0, n: 0, at: performance.now(), car }; veil = document.createElement('div'); veil.textContent = 'Back where you left off';
        veil.style.cssText = 'position:fixed;inset:0;z-index:45;background:#0b0c10;display:flex;align-items:center;justify-content:center;color:#d9d5cc;font:300 13px/1 "Helvetica Neue",Helvetica,Arial,sans-serif;letter-spacing:.3em;text-transform:uppercase;transition:opacity .7s ease;pointer-events:none'; document.body.appendChild(veil);
      }
    } catch (e) { console.error(e); (window.MCW && MCW.errors || []).push('resume: ' + (e && e.message || e)); }
    return true;
  }
  function tick(dt) {
    if (hold) { const m = saved.me; hold.t += dt; put();
      const g = places.ground(m[0], m[2], m[1]), there = g === g && Math.abs(g - m[1]) < 0.35, ready = !saved.inside || places.list.some((q) => q.want && q.it && !q.loading && q.vox && q.vox.ready);   /* the place is there and has been read for what is solid in it */
      if (there && ready) hold.ok++; else hold.ok = 0;
      how = { there, ready, n: hold.n, t: +hold.t.toFixed(1), g, places: places.list.filter((q) => q.want).map((q) => q.id + ':' + (q.it ? 'in' : '-') + (q.loading ? 'L' : '') + (q.vox ? (q.vox.ready ? 'V' : 'v') : '')).join(',') };
      hold.n++; const late = hold.t > 20 && hold.n > 240;   /* counted in frames drawn, not by the clock: a slow machine is given its time */
      if (hold.ok > 12 || late) {
        /* never into a shut-in spot: where he stood if he can walk away from it, else the nearest spot that he can, else back beside the car */
        const q = there ? footing(m[0], m[1], m[2]) : null;
        how = { there, ready, late, n: hold.ok, ms: Math.round(performance.now() - hold.at), g, spot: q, stand: foot.stand(m[0], m[2], m[1]) };
        if (q) foot.teleport(q[0], q[1], m[3], m[1]); else { foot.teleport(hold.car[0], hold.car[1], null); life.pending = null; }
        hold = null; const v = veil; veil = null; if (v) { v.style.opacity = '0'; setTimeout(() => v.remove(), 800); } }
      return; }
    unbox(dt);
    acc += dt; if (acc > 2) { acc = 0; save(); }
  }
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  /* the start screen says so when there is somewhere to go back to; the plan carries "Start again" too */
  function again(b) { if (b.dataset.sure) { clear(); location.replace(location.pathname + location.search.replace(/([?&])fresh\b=?[^&]*/, '$1').replace(/[?&]$/, '')); return; } b.dataset.sure = '1'; b.textContent = 'Start again from the beginning? Tap once more'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Start again'; }, 20000); }   /* (20 s to tap again: it was 4, too short where the page is slow to answer) */
  function mount() {
    const go = document.querySelector('#start .st-go'), ig = document.querySelector('#ignite span');
    if (saved && go && ig) { ig.textContent = 'Hold to continue'; document.getElementById('ignite').setAttribute('aria-label', 'Hold to continue where you left off');
      const b = document.createElement('button'); b.className = 'lnk'; b.type = 'button'; b.id = 'again'; b.textContent = 'Start again'; b.onclick = () => { clear(); ig.textContent = 'Hold to start'; b.remove(); }; go.appendChild(b); }
    const map = document.getElementById('map'); if (map) { const b = document.createElement('button'); b.className = 'lnk'; b.type = 'button'; b.id = 'mapagain'; b.textContent = 'Start again'; b.style.cssText = 'position:absolute;right:32px;top:26px;z-index:2'; b.onclick = (e) => { e.stopPropagation(); again(b); }; map.appendChild(b); }
  }
  return { get saved() { return saved; }, begin, tick, save, clear, snap, mount, get holding() { return !!hold; }, get how() { return how; }, roomy, footing };
}
