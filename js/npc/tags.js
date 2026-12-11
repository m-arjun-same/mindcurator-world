/* Mind Curator World — a name over everyone's head. Whoever shows a person says so each frame (tags.body / tags.at); here
   the names are drawn as small labels that face the screen, fade with distance and are hidden when a wall stands between.
   The same list is who can be called by name (js/npc/brain.js: bar.route): each entry may bring `who` (the one who hears)
   and `come` (walk over to him, a reflex that asks no mind anything).
   The label of the one he is talking with is lit, and says whether they are listening, thinking or speaking. */
import * as THREE from 'three';

const SHOW = 25, FULL = 11;
const _v = new THREE.Vector3(), _c = new THREE.Vector3();
const now = new Map(), els = new Map(), state = new Map(), seen = new Map();
let root = null, probe = null, lit = '', seq = 0, mainT = 0;
const key = (n) => String(n || '').toLowerCase();

function mount() {
  const st = document.createElement('style');
  st.textContent = '#tags{position:fixed;inset:0;pointer-events:none;z-index:6;overflow:hidden}' +
    '#tags .tg{position:absolute;left:0;top:0;transform:translate(-50%,-100%);white-space:nowrap;text-align:center;font:500 12px/1.25 "Helvetica Neue",Helvetica,Arial,sans-serif;letter-spacing:.02em;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.85),0 0 6px rgba(0,0,0,.55);will-change:transform,opacity}' +
    '#tags .tg i{font-style:normal;font-weight:400;color:rgba(255,255,255,.72);margin-left:.45em;font-size:11px}' +
    '#tags .tg u{display:none;text-decoration:none;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#e9c98a;margin-top:1px}' +
    '#tags .tg.on{padding:3px 9px 4px;border-radius:3px;background:rgba(18,19,22,.78);box-shadow:0 0 0 1px rgba(233,201,138,.6);text-shadow:none}' +
    '#tags .tg.on b{color:#e9c98a;font-weight:600}#tags .tg b{font-weight:600}#tags .tg.st u{display:block}' +
    '@media (max-width:520px){#tags .tg{font-size:11px}#tags .tg i{font-size:10px}}';
  document.head.appendChild(st); root = document.createElement('div'); root.id = 'tags'; root.setAttribute('aria-hidden', 'true'); document.body.appendChild(root);
}

export const tags = {
  /* someone is here this frame. o: { role, who: { name, hear }, come(): bool|void, where: 'in the cafe' } */
  at(name, x, y, z, o) { if (!name) return; const e = now.get(key(name)) || {}; e.name = name; e.x = x; e.y = y; e.z = z; e.o = o || {}; e.f = seq; now.set(key(name), e); },
  /* the same for a body P standing in `host`'s metres */
  body(name, P, host, o) { if (!P || !P.root || !P.root.visible || !P.root.parent) return; _v.set(P.pos.x, P.pos.y + (P.seated ? 1.36 : (P.height || 1.72) + 0.07), P.pos.z); if (P.seated) { _v.x -= Math.sin(P.th) * 0.5; _v.z -= Math.cos(P.th) * 0.5; } host.localToWorld(_v); if (P.seated) (o = o || {}).sat = true; tags.at(name, _v.x, _v.y, _v.z, o); },
  /* whoever is called that and here just now: { name, x, y, z, o } or null */
  find(name) { const e = now.get(key(name)); return e && e.f >= seq - 90 ? e : null; },
  /* every name in sight or earshot just now, nearest first: [{ name, role, d }] */
  near(px, pz, max = 60) { const out = []; for (const e of now.values()) { if (e.f < seq - 1) continue; const d = Math.hypot(e.x - px, e.z - pz); if (d <= max) out.push({ name: e.name, role: e.o.role || '', d, can: !!e.o.come || !!e.o.who }); } return out.sort((a, b) => a.d - b.d); },
  /* everyone here this frame: [{ name, x, y, z, o }] */
  all() { const out = []; for (const e of now.values()) if (e.f >= seq - 1) out.push(e); return out; },
  /* where someone was last seen (for "too far to hear you") */
  last(name) { return seen.get(key(name)) || null; }, know(name, where) { seen.set(key(name), { name, where }); },
  names() { const s = new Set(); for (const e of now.values()) s.add(e.name); for (const e of seen.values()) s.add(e.name); return Array.from(s); },
  /* 'thinking' | 'speaking' | 'listening' | '' for the one of that name */
  state(name, s, sec) { if (!s) state.delete(key(name)); else { /* one voice at a time: whoever was marked as speaking stops being so the moment another begins */
      if (s === 'speaking') for (const [k, v] of state) if (v.s === 'speaking' && k !== key(name)) state.delete(k);
      state.set(key(name), { s, until: performance.now() + (sec || 8) * 1000 }); } },
  light(name) { lit = key(name); }, get lit() { return lit; },
  set probe(f) { probe = f; },
  /* a new round of the world begins: whoever does not say they are here in it is gone */
  step() { seq++; },
  /* drawn just before the picture is (main.js); where nothing draws pictures by itself, at the end of the round instead */
  late(camera, on) { if (performance.now() - mainT > 250) tags.tick(camera, on, true); },
  /* once a frame, after everyone has said where they are */
  tick(camera, on, late) {
    if (!late) mainT = performance.now();
    if (!root) mount(); const W = innerWidth, H = innerHeight, t = performance.now(); camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert(); camera.getWorldPosition(_c);
    for (const [k, e] of now) { let el = els.get(k);
      const d = Math.hypot(e.x - _c.x, e.y - _c.y, e.z - _c.z); let vis = on && e.f >= seq - 1 && d < SHOW && d > 0.5;
      if (vis) { _v.set(e.x, e.y, e.z).project(camera); vis = _v.z > -1 && _v.z < 1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05; }
      if (vis && (e.y - _c.y > 1.6 || e.y - _c.y < -3.4)) vis = false;   /* on another floor */
      if (vis && probe) { /* a wall between: looked for on the way from the eye to the head, a few times a second each. A wall is what stands from the floor to over a head: tables, lamps and counters hide nobody */
        if (e.pt == null || t > e.pt) { e.pt = t + 180 + Math.random() * 120; let hid = false; const n = Math.max(3, Math.min(40, Math.ceil(d / 0.22))), b = e.y - (e.o.sat ? 1.3 : 1.82); for (let i = 1; i < n && !hid; i++) { const f = i / n; if (d * f < 0.5) continue; if (d * (1 - f) < (e.o.sat || e.o.amid ? 2.3 : 0.9)) break;   /* what stands round someone seated or at a counter (their chair, table, machines: o.amid) is not a wall; someone standing free is hidden by a wall right up to them */ const x = _c.x + (e.x - _c.x) * f, z = _c.z + (e.z - _c.z) * f; hid = probe(x, b + 0.35, z) && probe(x, b + 1.0, z) && probe(x, b + 1.65, z); } e.hid = hid; } if (e.hid) vis = false; }
      if (e.o && e.o.where) seen.set(k, { name: e.name, where: e.o.where });
      if (!vis) { if (el && el.style.display !== 'none') el.style.display = 'none'; if (e.f < seq - 600) { now.delete(k); if (el) { el.remove(); els.delete(k); } } continue; }
      if (!el) { el = document.createElement('div'); el.className = 'tg'; el.innerHTML = '<b></b><i></i><u></u>'; root.appendChild(el); els.set(k, el); el._n = el.firstChild; el._r = el.children[1]; el._s = el.children[2]; }
      if (el._name !== e.name) { el._name = e.name; el._n.textContent = e.name; } const role = e.o.role || ''; if (el._role !== role) { el._role = role; el._r.textContent = role ? '\u00b7 ' + role : ''; el._r.style.display = role ? '' : 'none'; }
      const st = state.get(k), s = st && t < st.until ? st.s : '', isOn = lit === k; if (el._on !== isOn) { el._on = isOn; el.classList.toggle('on', isOn); } if (el._st !== s) { el._st = s; el._s.textContent = s; el.classList.toggle('st', !!s); }
      el.style.display = ''; el.style.opacity = isOn ? '1' : String(Math.max(0, Math.min(1, (SHOW - d) / (SHOW - FULL))).toFixed(2));
      el.style.transform = 'translate(' + ((_v.x * 0.5 + 0.5) * W).toFixed(1) + 'px,' + ((-_v.y * 0.5 + 0.5) * H).toFixed(1) + 'px) translate(-50%,-100%)'; }
  }
};
if (typeof window !== 'undefined') window.MCWtags = tags;
