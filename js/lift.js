/* Mind Curator World — lifts. A building asks for one with makeLift(host, { x, z, ry, floors: [{ y, label, name }] }) in its own metres:
   the car stands in its shaft with the doorway facing ry. What is drawn here: the car (brushed steel, a mirror on the back wall,
   dark lower panels, a handrail, a lit ceiling, a button panel, a floor indicator), its own doors, and at every floor a steel front
   with sliding landing doors, a call button and an indicator. The building draws the shaft walls and leaves the doorway open.
   On foot: at a landing the key calls the lift; the car comes, the doors open, he walks in and turns round; a panel of floor
   buttons comes up (tap one, or type its number, or arrows and Enter); the doors close, the car travels with him in it, the doors
   open, he walks out. While he is in the lift it carries him, so there is nothing to fall through; the shaft itself cannot be
   walked into (blocked), whatever the doors are doing. */
import * as THREE from 'three';
import { fuse } from './env.js?v=221roadclear1';

const list = [], _v = new THREE.Vector3(), _w = new THREE.Vector3();
let MAT = null, ui = null, riding = null;
const sm = (k) => k * k * (3 - 2 * k), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function mats() {
  if (MAT) return MAT;
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#b9bcc0'; g.fillRect(0, 0, 256, 256);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1400; i++) { const v = 150 + r() * 90 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 4) + ',0.22)'; g.fillRect(r() * 256, r() * 256, 1, 30 + r() * 120); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const std = (o) => new THREE.MeshStandardMaterial(o);
  MAT = { tex: t,
    steel: std({ map: t, color: 0xd4d7da, metalness: 0.9, roughness: 0.34, envMapIntensity: 0.9, emissive: 0x23262a, emissiveIntensity: 0.5 }),
    front: std({ map: t, color: 0x8f949a, metalness: 0.9, roughness: 0.4, envMapIntensity: 0.8 }),
    dark: std({ color: 0x191b1f, metalness: 0.7, roughness: 0.42, emissive: 0x0b0c0e, emissiveIntensity: 0.6 }),
    mirror: std({ color: 0xe9eef1, metalness: 1, roughness: 0.03, envMapIntensity: 1.25, emissive: 0x30353a, emissiveIntensity: 0.55 }),
    floor: std({ color: 0x2c2e31, roughness: 0.55, metalness: 0.2, emissive: 0x101113, emissiveIntensity: 0.6 }),
    glass: std({ color: 0xcfe0e6, metalness: 0.9, roughness: 0.04, transparent: true, opacity: 0.2, envMapIntensity: 1.5, depthWrite: false }),
    lit: new THREE.MeshBasicMaterial({ color: 0xfff3dd }), glowB: new THREE.MeshBasicMaterial({ color: 0xffb65c }), btn: std({ color: 0xc8ccd0, metalness: 1, roughness: 0.25, emissive: 0x2a2c2f, emissiveIntensity: 0.6 }) };
  return MAT;
}
const box = (G, m, w, h, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); G.add(o); return o; };

/* the floor picker: the lift's own button panel, brought up on the glass */
function panel() {
  if (ui) return ui;
  const st = document.createElement('style');
  st.textContent = '#liftp{position:fixed;right:max(18px,env(safe-area-inset-right));top:50%;transform:translateY(-50%);z-index:60;padding:14px 14px 12px;border-radius:10px;background:linear-gradient(180deg,#2a2c30,#17181b);border:1px solid #4a4d52;box-shadow:0 18px 50px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.08);color:#e9e6df;font:500 12px/1.2 Inter,system-ui,sans-serif;max-height:86vh;overflow:auto;-webkit-user-select:none;user-select:none}' +
    '#liftp[hidden]{display:none}#liftp .scr{background:#07080a;border:1px solid #3a3d42;border-radius:5px;padding:7px 10px;margin-bottom:11px;display:flex;align-items:baseline;gap:9px;min-width:150px}#liftp .scr b{font:600 22px/1 ui-monospace,Menlo,monospace;color:#ffb65c;min-width:1.6em}#liftp .scr span{color:#9aa0a8;font-size:11px;letter-spacing:.04em}' +
    '#liftp .g{display:grid;grid-template-columns:repeat(var(--c,1),1fr);gap:8px}#liftp button{all:unset;box-sizing:border-box;cursor:pointer;height:42px;min-width:42px;padding:0 6px;border-radius:21px;text-align:center;font:600 14px/42px ui-monospace,Menlo,monospace;color:#1a1b1e;background:radial-gradient(circle at 35% 30%,#f2f3f4,#a9adb2 70%);box-shadow:0 2px 0 #0b0b0c,inset 0 0 0 2px #6d7177}' +
    '#liftp button.on{box-shadow:0 2px 0 #0b0b0c,inset 0 0 0 2px #ffb65c,0 0 14px rgba(255,182,92,.7)}#liftp button.here{color:#8a8d92;background:radial-gradient(circle at 35% 30%,#5a5d62,#35373b 70%)}#liftp .k{margin-top:10px;color:#80868e;font-size:10.5px;letter-spacing:.05em;text-align:center}' +
    '@media (max-width:640px){#liftp{right:50%;top:auto;bottom:max(96px,calc(env(safe-area-inset-bottom) + 96px));transform:translateX(50%)}#liftp .k{display:none}}';
  document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'liftp'; el.hidden = true; el.innerHTML = '<div class="scr"><b></b><span></span></div><div class="g"></div><div class="k">TAP A FLOOR · OR TYPE ITS NUMBER</div>'; document.body.appendChild(el);
  for (const ev of ['pointerdown', 'touchstart', 'mousedown', 'click']) el.addEventListener(ev, (e) => e.stopPropagation());
  let buf = '', bt = 0, sel = 0;
  const mark = () => { if (!riding) return; [...el.querySelectorAll('button')].forEach((b) => b.classList.toggle('on', +b.dataset.i === sel)); };
  addEventListener('keydown', (e) => { if (!riding || riding.ph !== 'pick') return; const L = riding, n = L.floors.length;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') { sel = Math.min(n - 1, sel + 1); mark(); } else if (e.code === 'ArrowDown' || e.code === 'KeyS') { sel = Math.max(0, sel - 1); mark(); }
    else if (e.code === 'Enter' || e.code === 'Space') L.pick(sel);
    else if (/^(Digit|Numpad)\d$/.test(e.code) || e.code === 'KeyG') { const now = performance.now(); buf = (now - bt < 700 ? buf : '') + (e.code === 'KeyG' ? 'G' : e.code.slice(-1)); bt = now; const want = buf;
      const hit = () => L.floors.findIndex((f) => String(f.label).toUpperCase() === want || (want === '0' && String(f.label).toUpperCase() === 'G'));
      const more = L.floors.some((f) => String(f.label).length > want.length && String(f.label).startsWith(want));
      if (hit() >= 0 && !more) { L.pick(hit()); buf = ''; } else if (hit() >= 0) { sel = hit(); mark(); setTimeout(() => { if (riding === L && L.ph === 'pick' && buf === want) { L.pick(hit()); buf = ''; } }, 720); } }
    else return; e.preventDefault(); e.stopPropagation(); }, true);
  ui = { el, show(L) { const g = el.querySelector('.g'), n = L.floors.length; el.style.setProperty('--c', n > 8 ? 3 : n > 4 ? 2 : 1); g.innerHTML = '';
      const order = L.floors.map((f, i) => i).reverse();           /* the top floor at the top */
      for (const i of order) { const b = document.createElement('button'); b.textContent = L.floors[i].label; b.dataset.i = i; if (i === L.at) b.classList.add('here'); b.title = L.floors[i].name || ''; b.addEventListener('click', () => L.pick(i)); g.appendChild(b); }
      sel = L.at; mark(); ui.set(L); el.hidden = false; },
    set(L) { const f = L.floors[L.shown] || {}; el.querySelector('.scr b').textContent = (L.dir > 0 ? '▲' : L.dir < 0 ? '▼' : '') + f.label; el.querySelector('.scr span').textContent = f.name || ''; },
    hide() { el.hidden = true; } };
  return ui;
}

export function makeLift(host, o) {
  const M = mats(), W = o.w || 1.8, D = o.d || 1.9, DW = o.dw || 1.0, DH = o.dh || 2.1, CH = 2.32, floors = o.floors, zf = D / 2;
  const G = new THREE.Group(); G.position.set(o.x, 0, o.z); G.rotation.y = o.ry || 0; G.userData.ghost = true; host.add(G);
  const L = { floors, G, at: o.start || 0, shown: o.start || 0, dir: 0, y: floors[o.start || 0].y, ph: '', open: floors.map(() => 0), carOpen: 0, name: o.name || 'lift' };
  /* the indicator: one small screen, shown over every landing door and inside the car */
  const ic = document.createElement('canvas'); ic.width = 128; ic.height = 64; const ig = ic.getContext('2d'), it = new THREE.CanvasTexture(ic); it.colorSpace = THREE.SRGBColorSpace;
  const im = new THREE.MeshBasicMaterial({ map: it });
  const show = () => { ig.fillStyle = '#050608'; ig.fillRect(0, 0, 128, 64); ig.fillStyle = '#ffb65c'; ig.font = '600 40px ui-monospace, Menlo, monospace'; ig.textAlign = 'center'; ig.textBaseline = 'middle'; ig.fillText((L.dir > 0 ? '▲ ' : L.dir < 0 ? '▼ ' : '') + floors[L.shown].label, 64, 34); it.needsUpdate = true; if (riding === L && ui) ui.set(L); };
  show();
  /* ---- the landings ---- */
  const land = floors.map((f) => { const g = new THREE.Group(); g.position.y = f.y; G.add(g); const side = (W + 0.5 - DW) / 2, z = zf + 0.13;
    for (const s of [-1, 1]) { box(g, M.front, side, DH + 0.5, 0.06, s * (DW / 2 + side / 2), (DH + 0.5) / 2, z); box(g, M.dark, 0.05, DH, 0.16, s * (DW / 2 + 0.025), DH / 2, z - 0.04); }
    box(g, M.front, DW, 0.5, 0.06, 0, DH + 0.25, z); box(g, M.dark, DW + 0.1, 0.05, 0.16, 0, DH + 0.025, z - 0.04); box(g, M.dark, DW, 0.02, 0.3, 0, 0.011, zf);
    const ind = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.18), im); ind.position.set(0, DH + 0.26, z + 0.035); g.add(ind); box(g, M.dark, 0.42, 0.24, 0.02, 0, DH + 0.26, z + 0.022);
    box(g, M.dark, 0.11, 0.26, 0.015, DW / 2 + 0.3, 1.12, z + 0.035); const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 20).rotateX(Math.PI / 2), M.btn); dot.position.set(DW / 2 + 0.3, 1.12, z + 0.046); g.add(dot);
    const a = box(g, M.steel, DW / 2, DH, 0.035, -DW / 4, DH / 2, zf + 0.06), b = box(g, M.steel, DW / 2, DH, 0.035, DW / 4, DH / 2, zf + 0.06);
    return { g, a, b, dot }; });
  /* ---- the car ---- */
  const car = new THREE.Group(); G.add(car); const w = W - 0.16, d = D - 0.16, hw = w / 2, hd = d / 2;
  box(car, M.floor, w, 0.05, d, 0, -0.025, 0); box(car, M.steel, w, 0.05, d, 0, CH + 0.025, 0); box(car, M.lit, w - 0.5, 0.012, d - 0.5, 0, CH - 0.006, 0); box(car, M.dark, w - 0.36, 0.03, d - 0.36, 0, CH - 0.016, 0).scale.set(1, 1, 1);
  box(car, M.lit, w - 0.5, 0.012, d - 0.5, 0, CH - 0.04, 0);
  /* o.glass: a panoramic car for a glazed shaft: steel to the handrail, glass above it between slim corner posts, so whoever rides is seen from the street */
  const GL = !!o.glass, DADO = 0.98, wall = (ww, dd, x, z) => { if (!GL) return box(car, M.steel, ww, CH, dd, x, CH / 2, z); box(car, M.steel, ww, DADO, dd, x, DADO / 2, z); box(car, M.dark, ww, 0.05, dd + 0.02, x, DADO + 0.025, z); box(car, M.steel, ww, 0.16, dd, x, CH - 0.08, z); return box(car, M.glass, Math.max(0.012, ww - 0.1), CH - DADO - 0.21, Math.max(0.012, dd - 0.1), x, (DADO + 0.05 + CH - 0.16) / 2, z); };
  if (GL) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(car, M.dark, 0.06, CH, 0.06, sx * hw, CH / 2, sz * hd); box(car, M.dark, w + 0.06, 0.14, d + 0.06, 0, -0.12, 0); box(car, M.dark, w + 0.06, 0.1, d + 0.06, 0, CH + 0.1, 0); box(car, M.btn, 0.5, 0.18, 0.3, 0, CH + 0.24, 0); }
  wall(w, GL ? 0.02 : 0.04, 0, -hd); if (!GL) box(car, M.mirror, w - 0.3, 1.25, 0.012, 0, 1.62, -hd + 0.027); box(car, M.dark, w - 0.04, 0.86, 0.016, 0, 0.47, -hd + 0.03);
  for (const s of [-1, 1]) { wall(GL ? 0.02 : 0.04, d, s * hw, 0); box(car, M.dark, 0.016, 0.86, d - 0.04, s * (hw - 0.03), 0.47, 0); if (!GL) for (const q of [-1, 0, 1]) box(car, M.dark, 0.006, CH - 0.95, 0.012, s * (hw - 0.023), 0.9 + (CH - 0.95) / 2, q * d / 3.2);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, d - 0.35, 12).rotateX(Math.PI / 2), M.btn); rail.position.set(s * (hw - 0.085), 0.95, 0); car.add(rail);
    const fr = (w - DW) / 2; box(car, M.steel, fr, CH, 0.04, s * (DW / 2 + fr / 2), CH / 2, hd); }
  { const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, w - 0.35, 12).rotateZ(Math.PI / 2), M.btn); rail.position.set(0, 0.95, -hd + 0.085); car.add(rail); }
  box(car, M.steel, DW, CH - DH, 0.04, 0, DH + (CH - DH) / 2, hd); const ind = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), im); ind.rotation.y = Math.PI; ind.position.set(0, DH + (CH - DH) / 2, hd - 0.03); car.add(ind);
  /* the button panel, beside the door on the right as he faces it */
  { const px = -(DW / 2 + (w - DW) / 4), n = floors.length, cols = n > 8 ? 2 : 1, rows = Math.ceil(n / cols), ph = Math.min(1.0, 0.2 + rows * 0.075); box(car, M.dark, Math.min(0.26, (w - DW) / 2 - 0.04), ph, 0.012, px, 1.25, hd - 0.027);
    L.btns = floors.map((f, i) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 16).rotateX(Math.PI / 2), M.btn); b.position.set(px + (cols > 1 ? ((i % 2) - 0.5) * 0.085 : 0), 1.25 - ph / 2 + 0.1 + Math.floor(i / cols) * ((ph - 0.2) / Math.max(1, rows - 1)), hd - 0.036); car.add(b); return b; }); }
  const ca = box(car, M.steel, DW / 2, DH, 0.03, -DW / 4, DH / 2, hd + 0.03), cb = box(car, M.steel, DW / 2, DH, 0.03, DW / 4, DH / 2, hd + 0.03);
  G.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } });
  /* the still parts drawn as few: the landings' frames and plates as one mesh a material, the car's shell likewise. What moves or changes
     stays its own: the door leaves, the call buttons, the car's buttons (a 13-floor lift was some 190 meshes, each a draw call of its own) */
  { const own = new Set([car, ca, cb].concat(L.btns)); for (const l of land) own.add(l.a).add(l.b).add(l.dot); fuse(G, (o) => own.has(o)); own.delete(car); fuse(car, (o) => own.has(o)); }

  const toW = (x, y, z, v = _v) => G.localToWorld(v.set(x, y, z));
  const place = () => { car.position.y = L.y; const k = sm(L.carOpen) * DW / 2 * 0.96; ca.position.x = -DW / 4 - k; cb.position.x = DW / 4 + k; land.forEach((l, i) => { const q = sm(L.open[i]) * DW / 2 * 0.96; l.a.position.x = -DW / 4 - q; l.b.position.x = DW / 4 + q; l.dot.material = L.call === i ? M.glowB : M.btn; }); L.btns.forEach((b, i) => { b.material = L.dest === i ? M.glowB : M.btn; }); };
  place();
  /* world-side answers */
  L.spot = (i, v = _v) => toW(0, floors[i].y, zf + 1.15, v);
  L.yaw = () => { G.updateWorldMatrix(true, false); const a = toW(0, 0, 0, _v).clone(), b = toW(0, 0, 1, _w); return Math.atan2(b.x - a.x, b.z - a.z); };
  L.inShaft = (x, y, z) => { if (y < floors[0].y - 1 || y > floors[floors.length - 1].y + 2.6) return false; G.updateWorldMatrix(true, false); G.worldToLocal(_v.set(x, y, z)); return Math.abs(_v.x) < W / 2 + 0.3 && _v.z > -D / 2 - 0.3 && _v.z < zf + 0.38; };
  L.floorNear = (x, y, z) => { for (let i = 0; i < floors.length; i++) { if (Math.abs(y - floors[i].y) > 0.7) continue; const p = L.spot(i); if (Math.hypot(p.x - x, p.z - z) < 1.5) return i; } return -1; };
  /* ---- a ride: board(i, st, look) starts it, step(dt) runs it and says 'done' at the end; pick(i) chooses the floor ---- */
  let T = 0, D0 = 1, y0 = 0, from = null, st = null, look = null, to = null;
  const go = (ph, t) => { L.ph = ph; T = D0 = t; };
  L.board = (i, s, lk) => { if (auto) { const r = auto.res; auto = null; if (r) r(false); } L.shut = 0; st = s; look = lk; riding = L; L.call = i; L.dest = -1; y0 = L.y; L.to = i; const dist = Math.abs(floors[i].y - L.y); if (dist > 0.01) { L.dir = Math.sign(floors[i].y - L.y); go('come', clamp(dist / 4, 0.8, 4)); } else go('open', 0.8); show(); return true; };
  L.pick = (i) => { if (riding !== L || L.ph !== 'pick' || !(i >= 0 && i < floors.length)) return false; panel().hide(); L.dest = i; if (i === L.at) { from = { x: st.x, z: st.z }; to = L.spot(i).clone(); go('out', 1.5); } else go('close', 0.8); return true; };
  const slide = (k, facing) => { st.x = from.x + (to.x - from.x) * k; st.z = from.z + (to.z - from.z) * k; st.pace = k < 1 ? 1.2 : 0; let dth = facing - st.th; dth = Math.atan2(Math.sin(dth), Math.cos(dth)); st.th += dth * Math.min(1, k * 1.6 + 0.06); };
  L.step = (dt) => { T -= dt; const k = clamp(1 - T / D0, 0, 1), yw = L.yaw(); st.v = 0; st.pace = 0;
    if (L.ph === 'come') { L.y = y0 + (floors[L.to].y - y0) * sm(k); const n = floors.reduce((b, f, j) => Math.abs(f.y - L.y) < Math.abs(floors[b].y - L.y) ? j : b, 0); if (n !== L.shown) { L.shown = n; show(); } if (k >= 1) { L.at = L.to; L.dir = 0; show(); go('open', 0.8); } }
    else if (L.ph === 'open') { L.carOpen = L.open[L.at] = L.dest < 0 ? Math.max(k, L.carOpen) : k; if (k >= 1) { L.call = -1; if (L.dest < 0) { from = { x: st.x, z: st.z }; to = toW(0, floors[L.at].y, 0.12).clone(); go('in', 1.7); } else { from = { x: st.x, z: st.z }; to = L.spot(L.at).clone(); go('out', 1.5); } } }
    else if (L.ph === 'in') { slide(sm(clamp(k / 0.75, 0, 1)), k < 0.7 ? yw + Math.PI : yw); if (k > 0.7) { let e = yw + Math.PI - look.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); look.yaw += e * Math.min(1, dt * 6); look.pitch += (0.06 - look.pitch) * Math.min(1, dt * 6); }
      if (k >= 1) { st.th = yw; look.yaw = yw + Math.PI; L.ph = 'pick'; panel().show(L); } }
    else if (L.ph === 'pick') { /* waiting for a floor */ }
    else if (L.ph === 'close') { L.carOpen = L.open[L.at] = 1 - k; if (k >= 1) { y0 = L.y; L.to = L.dest; L.dir = Math.sign(floors[L.to].y - L.y); show(); go('travel', clamp(Math.abs(floors[L.to].y - L.y) / 3.2, 1.6, 8)); } }
    else if (L.ph === 'travel') { L.y = y0 + (floors[L.to].y - y0) * sm(k); const n = floors.reduce((b, f, j) => Math.abs(f.y - L.y) < Math.abs(floors[b].y - L.y) ? j : b, 0); if (n !== L.shown) { L.shown = n; show(); } if (k >= 1) { L.at = L.to; L.shown = L.at; L.dir = 0; show(); go('open', 0.8); } }
    else if (L.ph === 'out') { slide(sm(k), yw); if (k >= 1) { st.pace = 0; L.ph = ''; L.dest = -1; L.shut = 0.9; riding = null; place(); st.y = st.g = floors[L.at].y; return 'done'; } }
    if (L.ph !== 'out' || true) { st.y = st.g = L.ph === 'out' || L.ph === 'come' || (L.ph === 'open' && L.dest < 0) || L.ph === 'in' ? floors[L.ph === 'come' ? L.call : L.at].y : L.y; }
    look.cap = L.ph === 'pick' || L.ph === 'close' || L.ph === 'travel' || (L.ph === 'open' && L.dest >= 0) ? 0.8 : 0;
    place(); return ''; };
  /* someone of the building using it without the visitor: send(i) brings the car to floor i and holds it there, doors open,
     until release(); resolves true when it stands open (false if the visitor took the lift meanwhile). While it is held the
     visitor can step in as usual. inside(k): where a second and third person stand in the car; beside(i, s): out of the doorway at a landing. */
  let auto = null;
  L.send = (i) => new Promise((res) => { if (riding === L) return res(false); if (auto && auto.res) auto.res(false); auto = { to: i, ph: 'start', t: 0, res }; });
  L.release = () => { if (auto) { const r = auto.res; auto = null; if (r) r(false); if (riding !== L) L.shut = 0.9; } };
  L.inside = (k, v = _v) => toW(k ? -0.5 : 0.5, L.y, -0.36, v);
  L.beside = (i, s, v = _v) => toW(s * 1.3, floors[i].y, zf + 1.3, v);
  L.floorAt = (y) => floors.reduce((b, f, j) => Math.abs(f.y - y) < Math.abs(floors[b].y - y) ? j : b, 0);
  Object.defineProperty(L, 'busy', { get: () => !!auto && auto.ph !== 'hold' });
  Object.defineProperty(L, 'held', { get: () => !!auto && auto.ph === 'hold' });
  /* the doors close behind him once he has stepped out */
  L.idle = (dt) => { if (auto && riding !== L) { const a = auto;
      if (a.ph === 'start') { L.shut = 0; a.ph = a.to === L.at ? 'open' : L.carOpen > 0.02 ? 'close' : 'go'; }
      if (a.ph === 'close') { L.carOpen = L.open[L.at] = Math.max(0, L.carOpen - dt / 0.8); if (L.carOpen <= 0) a.ph = 'go'; }
      else if (a.ph === 'go') { a.t = 0; a.y0 = L.y; a.d = clamp(Math.abs(floors[a.to].y - L.y) / 3.2, 1.6, 8); L.dir = Math.sign(floors[a.to].y - L.y); show(); a.ph = 'travel'; }
      else if (a.ph === 'travel') { a.t += dt; const k = clamp(a.t / a.d, 0, 1); L.y = a.y0 + (floors[a.to].y - a.y0) * sm(k); const n = L.floorAt(L.y); if (n !== L.shown) { L.shown = n; show(); } if (k >= 1) { L.at = a.to; L.shown = L.at; L.dir = 0; show(); a.ph = 'open'; } }
      else if (a.ph === 'open') { L.carOpen = L.open[L.at] = Math.min(1, L.carOpen + dt / 0.8); if (L.carOpen >= 1) { a.ph = 'hold'; const r = a.res; a.res = null; if (r) r(true); } }
      place(); return; }
    if (L.shut > 0 && riding !== L) { L.shut -= dt; const k = clamp(L.shut / 0.9, 0, 1); L.carOpen = L.open[L.at] = k; place(); } };
  L.dispose = () => { host.remove(G); const i = list.indexOf(L); if (i >= 0) list.splice(i, 1); it.dispose(); G.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); };
  list.push(L); return L;
}

export const lifts = {
  list,
  /* is this spot inside a lift shaft? (never walked into; the lift carries him) */
  blocked(x, y, z) { for (const L of list) if (L.inShaft(x, y, z)) return true; return false; },
  /* the lift whose landing he is standing at: { L, i } */
  near(x, y, z) { for (const L of list) { if (L.busy) continue; const i = L.floorNear(x, y, z); if (i >= 0) return { L, i }; } return null; },
  update(dt) { for (const L of list) L.idle(dt); },
  get riding() { return riding; }
};
