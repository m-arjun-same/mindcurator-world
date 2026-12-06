/* Mind Curator World — everything on the page side: the blueprint loader, the start screen, the HUD,
   the panel that opens from a building, the plan (map) and the plain page. It never touches three.js. */
import { SITE } from './city.js';

const $ = (id) => document.getElementById(id), S = SITE;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const C = MC.CONFIG, WA = 'https://wa.me/' + C.WHATSAPP, MAIL = 'mailto:' + C.EMAIL, IG = 'https://www.instagram.com/' + C.INSTAGRAM + '/';
const V = '?v=' + (MC.V || 1);

/* ---------- the plan: one drawing used by the loader and by the map ---------- */
/* paths are lists of [x, z] in metres; `t` 0..1 draws them progressively like a pen */
function planPaths() {
  const P = [], arc = (r, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([Math.cos(a) * r, Math.sin(a) * r]); } return o; };
  P.push({ p: arc(S.R_IN, 0, Math.PI * 2, 80), w: 1 }, { p: arc(7.6, 0, Math.PI * 2, 60), w: 0.6 });
  const R = S.R_OUT, A = S.A, a = Math.asin(A / R), f = Math.asin(S.F / R);
  P.push({ p: arc(R, a, Math.PI / 2 - a, 20), w: 1 }, { p: arc(R, Math.PI / 2 + a, Math.PI - a, 20), w: 1 }, { p: arc(R, Math.PI + a, Math.PI * 1.5 - f, 20), w: 1 }, { p: arc(R, Math.PI * 1.5 + f, Math.PI * 2 - a, 20), w: 1 });
  for (const s of [-1, 1]) { P.push({ p: [[s * A, R * Math.cos(a)], [s * A, 170]], w: 1 }, { p: [[R * Math.cos(a), s * A], [170, s * A]], w: 1 }, { p: [[-R * Math.cos(a), s * A], [-170, s * A]], w: 1 }, { p: [[s * S.F, -R * Math.cos(f)], [s * S.F, S.FORE_END]], w: 1 }); }
  P.push({ p: [[-S.F, S.FORE_END], [S.F, S.FORE_END]], w: 1 }, { p: arc(S.BAY.r, 0, Math.PI * 2, 40).map(q => [q[0], q[1] + S.BAY.z]), w: 0.6 });
  for (const s of [0]) P.push({ p: [[0, 30], [0, 170]], w: 0.4, dash: [6, 8] }, { p: [[30, 0], [170, 0]], w: 0.4, dash: [6, 8] }, { p: [[-30, 0], [-170, 0]], w: 0.4, dash: [6, 8] });
  const cz = S.STUDIO.z, o = (l) => l.map(q => [q[0], cz + q[1]]);
  P.push({ p: [[-42, -60], [42, -60], [42, -142], [-42, -142], [-42, -60]], w: 0.6 });
  P.push({ p: o([[-23, 18], [23, 18], [26, -16], [-25, -17], [-23, 18]]), w: 1.4 }, { p: o([[-23, 18], [-33, 6], [-24, -6]]), w: 1 }, { p: o([[23, 18], [34, 2], [25, -10]]), w: 1 });
  P.push({ p: o([[-14, 10], [-31, 3], [-16, -12]]), w: 0.8 }, { p: o([[7, 10], [28, -2], [22, -10]]), w: 0.8 }, { p: o([[-14.5, 11.4], [6.5, 11.4]]), w: 2.2 }, { p: o([[-9, 1], [-23, 18]]), w: 0.4 }, { p: o([[-9, 1], [23, 18]]), w: 0.4 }, { p: o([[-9, 1], [26, -16]]), w: 0.4 }, { p: o([[-9, 1], [-25, -17]]), w: 0.4 });
  return P;
}
const PLAN = planPaths();
function drawPlan(g, w, h, t, o) {
  o = o || {}; const dpr = o.dpr || 1, port = h > w;
  const scale = Math.min(w / (port ? 150 : 370), h / 300), cx = w / 2 + (o.dx || 0), cy = h / 2 + 28 * scale;
  const X = (x) => cx + x * scale, Y = (z) => cy + z * scale;
  g.clearRect(0, 0, w, h);
  /* drafting grid */
  g.strokeStyle = 'rgba(255,255,255,0.045)'; g.lineWidth = dpr; g.beginPath();
  for (let x = -400; x <= 400; x += 20) { g.moveTo(X(x), 0); g.lineTo(X(x), h); } for (let z = -400; z <= 400; z += 20) { g.moveTo(0, Y(z)); g.lineTo(w, Y(z)); } g.stroke();
  g.lineCap = 'round'; g.lineJoin = 'round';
  const n = PLAN.length;
  PLAN.forEach((pa, i) => {
    const a = i / n * 0.72, k = Math.max(0, Math.min(1, (t - a) / 0.28)); if (k <= 0) return;
    const p = pa.p; let len = 0; const seg = []; for (let j = 1; j < p.length; j++) { const l = Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]); seg.push(l); len += l; }
    let left = len * k; g.beginPath(); g.moveTo(X(p[0][0]), Y(p[0][1]));
    for (let j = 1; j < p.length && left > 0; j++) { const f = Math.min(1, left / seg[j - 1]); g.lineTo(X(p[j - 1][0] + (p[j][0] - p[j - 1][0]) * f), Y(p[j - 1][1] + (p[j][1] - p[j - 1][1]) * f)); left -= seg[j - 1]; }
    g.setLineDash(pa.dash ? pa.dash.map(d => d * dpr) : []); g.strokeStyle = 'rgba(236,240,246,' + (pa.w >= 1 ? 0.9 : 0.5) + ')'; g.lineWidth = Math.max(1, pa.w * 1.1) * dpr; g.stroke();
  });
  g.setLineDash([]);
  /* dimensions and notes, set in the drafting hand */
  const note = Math.max(0, Math.min(1, (t - 0.55) / 0.3)); if (note > 0) {
    g.globalAlpha = note; g.fillStyle = 'rgba(236,240,246,0.72)'; g.strokeStyle = 'rgba(236,240,246,0.5)'; g.lineWidth = dpr; g.font = (10.5 * dpr) + 'px ui-monospace, "SF Mono", Menlo, Consolas, monospace'; g.textBaseline = 'middle';
    const dim = (x1, z1, x2, z2, label, off) => { g.beginPath(); g.moveTo(X(x1), Y(z1)); g.lineTo(X(x2), Y(z2)); const tx = 4 * dpr; g.moveTo(X(x1) - tx, Y(z1) + tx); g.lineTo(X(x1) + tx, Y(z1) - tx); g.moveTo(X(x2) - tx, Y(z2) + tx); g.lineTo(X(x2) + tx, Y(z2) - tx); g.stroke(); g.fillText(label, (X(x1) + X(x2)) / 2 + (off ? off[0] : 6) * dpr, (Y(z1) + Y(z2)) / 2 + (off ? off[1] : -9) * dpr); };
    dim(-S.R_OUT, 34, S.R_OUT, 34, '\u00d8 46.0', [-18, 11]); dim(48, -81, 48, -115, '34.0', [8, 0]); dim(-23, -148, 23, -148, '46.0', [-12, 11]);
    g.fillText('MIND CURATOR STUDIO', X(-23), Y(-166)); g.fillText('H 74.6', X(-23), Y(-166) + 14 * dpr);
    g.fillText('TURNTABLE BAY', X(8), Y(S.BAY.z)); g.fillText('STILL POOL', X(-11), Y(0));
    /* north point */
    const nx = X(port ? 52 : 120), ny = Y(port ? -150 : -130); g.beginPath(); g.moveTo(nx, ny + 14 * dpr); g.lineTo(nx, ny - 14 * dpr); g.lineTo(nx - 4 * dpr, ny - 6 * dpr); g.stroke(); g.fillText('N', nx - 3.5 * dpr, ny - 24 * dpr);
    g.globalAlpha = 1;
  }
  if (o.car) { const c = o.car; g.save(); g.translate(X(c.x), Y(c.z)); g.rotate(-c.th + Math.PI); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -9 * dpr); g.lineTo(5.5 * dpr, 7 * dpr); g.lineTo(0, 3.5 * dpr); g.lineTo(-5.5 * dpr, 7 * dpr); g.closePath(); g.fill(); g.restore(); }
}

export function createUI() {
  const body = document.body, bp = $('bp'), bg = bp.getContext('2d');
  let shown = 0, target = 0, revealed = false, bpOn = true;
  function sizeBp() { const d = Math.min(2, devicePixelRatio || 1); bp.width = innerWidth * d; bp.height = innerHeight * d; return d; }
  let bd = sizeBp(); addEventListener('resize', () => { bd = sizeBp(); });
  /* the loader runs on its own clock so it keeps drawing while the scene is being built */
  let lt = performance.now();
  (function loop() {
    if (!bpOn) return;
    const now = performance.now(), dt = Math.min(0.25, (now - lt) / 1000); lt = now;
    shown += (target - shown) * (1 - Math.exp(-dt * 3.2)) + (target > shown ? dt * 0.12 : 0); if (shown > target) shown = target;
    drawPlan(bg, bp.width, bp.height, shown, { dpr: bd });
    $('ldn').textContent = String(Math.round(shown * 100)).padStart(3, '0');
    requestAnimationFrame(loop);
  })();
  const api = {};
  api.progress = (p, what) => { target = Math.max(target, Math.min(1, p)); if (what) $('ldw').textContent = what; };
  api.shown = () => shown;
  /* the drawing gives way to the built thing */
  api.reveal = () => new Promise((res) => {
    if (revealed) return res(); revealed = true; target = 1;
    const wait = () => { if (shown < 0.985) return setTimeout(wait, 60); body.classList.add('is-revealing'); setTimeout(() => { body.classList.remove('is-loading', 'is-revealing'); bpOn = false; $('loader').hidden = true; res(); }, 1500); };
    wait();
  });

  /* ---------- start: hold to start ---------- */
  api.start = (onGo, onPage) => {
    const el = $('start'), ig = $('ignite'), bar = $('ignbar'); el.hidden = false; requestAnimationFrame(() => el.classList.add('on'));
    let hold = 0, down = false, done = false, last = performance.now();
    const tick = (now) => { if (done) return; const dt = (now - last) / 1000; last = now; hold = Math.max(0, Math.min(1, hold + (down ? dt / 0.9 : -dt / 0.35))); bar.style.transform = 'scaleX(' + hold + ')'; ig.classList.toggle('held', down);
      if (hold >= 1) { done = true; el.classList.remove('on'); el.classList.add('gone'); setTimeout(() => { el.hidden = true; }, 900); onGo(); return; } requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    const press = (e) => { down = true; if (e && e.cancelable) e.preventDefault(); }, lift = () => { down = false; };
    ig.addEventListener('pointerdown', press); addEventListener('pointerup', lift); addEventListener('pointercancel', lift); ig.addEventListener('contextmenu', (e) => e.preventDefault());
    const kd = (e) => { if (done || !$('page').hidden) return; if (e.code === 'Space' || e.code === 'Enter') { down = true; e.preventDefault(); } }, ku = (e) => { if (e.code === 'Space' || e.code === 'Enter') down = false; };
    addEventListener('keydown', kd); addEventListener('keyup', ku);
    $('aspage').addEventListener('click', onPage);
    api.skipStart = () => { hold = 1; down = true; };
  };

  /* ---------- HUD ---------- */
  api.hud = (on) => { $('hud').hidden = !on; if (on) requestAnimationFrame(() => $('hud').classList.add('on')); };
  let lastD = '', lastS = '';
  api.readout = (dist, kmh, near, docked) => {
    const d = docked ? 'Docked' : dist < 8 ? 'Stop in the bay' : (dist >= 100 ? Math.round(dist / 10) * 10 : Math.round(dist)) + ' m';
    if (d !== lastD) { $('nxd').textContent = d; lastD = d; }
    const s = String(Math.round(kmh)); if (s !== lastS) { $('spd').textContent = s; lastS = s; }
    $('hud').classList.toggle('near', near > 0.45 && !docked);
  };

  /* ---------- the panel a building opens ---------- */
  function studioHTML() {
    const w = (MC.WORK || []).slice(0, 6);
    return '<p class="kick">Stop 0 \u00b7 the studio</p><h2>Mind Curator Studio</h2>' +
      '<p class="lead">' + esc(MC.FACTS[0]) + ' ' + esc(MC.FACTS[1]) + '</p>' +
      '<ul class="facts">' + MC.FACTS.slice(2).map(f => '<li>' + esc(f) + '</li>').join('') + '</ul>' +
      '<h3>The eight steps</h3><ol class="steps">' + MC.STEPS.map((s, i) => '<li><b>' + String(i + 1).padStart(2, '0') + '</b><span>' + esc(s.full) + '<i>' + esc(s.nick) + '</i></span></li>').join('') + '</ol>' +
      '<p class="note">Each step gets its own landmark on these streets. They are being built now.</p>' +
      '<h3>Live work</h3><div class="work">' + w.map(x => '<a href="' + esc(x.url) + '" target="_blank" rel="noopener"><img loading="lazy" src="' + esc(x.img) + V + '" alt="Screenshot of ' + esc(x.title) + '" width="960" height="600"><span>' + esc(x.title) + '</span></a>').join('') + '</div>' +
      '<div class="cta"><a class="btn" href="' + WA + '" target="_blank" rel="noopener">WhatsApp ' + esc(C.PHONE_LABEL) + '</a><a class="btn ghost" href="' + MAIL + '">Email</a><a class="btn ghost" href="' + IG + '" target="_blank" rel="noopener">Instagram</a></div>';
  }
  api.openDock = (onClose) => { const el = $('dock'); $('dockin').innerHTML = studioHTML(); $('dockin').scrollTop = 0; el.hidden = false; requestAnimationFrame(() => el.classList.add('on')); $('dockx').onclick = onClose; };
  api.closeDock = () => { const el = $('dock'); el.classList.remove('on'); setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 600); };

  /* ---------- plan on demand ---------- */
  const mc = $('mapc'), mg = mc.getContext('2d'); let mapOn = false, mapCar = null;
  api.map = (on, car) => { mapOn = on; mapCar = car; $('map').hidden = !on; if (on) { const d = Math.min(2, devicePixelRatio || 1); mc.width = innerWidth * d; mc.height = innerHeight * d; drawPlan(mg, mc.width, mc.height, 1, { dpr: d, car }); } };
  api.mapOpen = () => mapOn;

  /* ---------- the plain page ---------- */
  function pageHTML() {
    const pk = MC.PACKAGES.map(p => '<li><h4>' + esc(p.name) + '</h4>' + (C.SHOW_PRICES && p.inr ? '<p class="price">' + esc(p.inr) + ' <span>' + esc(p.usd) + '</span></p>' : p.quote ? '<p class="price">' + esc(p.quote) + '</p>' : '') + '<p>' + esc(p.sub) + '</p><p>' + esc(p.l) + ' \u00b7 ' + esc(p.r) + '</p></li>').join('');
    return '<div class="pg"><button class="lnk" id="pgback" type="button">\u2190 Back to the drive</button>' +
      '<p class="kick">Mind Curator Studio \u00b7 Hyderabad</p><h1>How a website gets made.</h1><p class="lead">' + MC.FACTS.map(esc).join(' ') + '</p>' +
      '<h2>The eight steps</h2>' + MC.STEPS.map((s, i) => '<section><p class="kick">' + String(i + 1).padStart(2, '0') + ' \u00b7 ' + esc(s.nick) + '</p><h3>' + esc(s.full) + '</h3>' + s.about.map(a => '<p>' + esc(a) + '</p>').join('') + '</section>').join('') +
      '<h2>Packages</h2><ul class="pk">' + pk + '</ul><p>' + esc(MC.CARE) + '</p>' +
      '<h2>The four documents</h2><ol class="docs">' + MC.DOCS.map((d, i) => '<li><b>' + esc(d.name) + '</b> ' + esc(MC.DOCTEXT[i]) + '</li>').join('') + '</ol>' +
      '<h2>Live work</h2><div class="work wide">' + (MC.WORK || []).map(x => '<a href="' + esc(x.url) + '" target="_blank" rel="noopener"><img loading="lazy" src="' + esc(x.img) + V + '" alt="Screenshot of ' + esc(x.title) + '" width="960" height="600"><span>' + esc(x.title) + '</span></a>').join('') + '</div>' +
      '<h2>Contact</h2><div class="cta"><a class="btn" href="' + WA + '" target="_blank" rel="noopener">WhatsApp ' + esc(C.PHONE_LABEL) + '</a><a class="btn ghost" href="' + MAIL + '">' + esc(C.EMAIL) + '</a><a class="btn ghost" href="' + IG + '" target="_blank" rel="noopener">@' + esc(C.INSTAGRAM) + '</a></div></div>';
  }
  api.page = (on, canReturn) => { const el = $('page'); if (on) { el.innerHTML = pageHTML(); el.hidden = false; el.scrollTop = 0; const b = $('pgback'); if (canReturn === false) b.hidden = true; else b.onclick = () => api.page(false); el.focus(); } else el.hidden = true; body.classList.toggle('paged', on); };
  api.pageOpen = () => !$('page').hidden;
  api.fail = (msg) => { body.classList.remove('is-loading'); bpOn = false; $('loader').hidden = true; api.page(true, false); };

  /* ---------- input: keys, and three slim touch controls ---------- */
  api.bindInput = (input, h) => {
    const keys = {};
    const apply = () => { input.steer = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0); input.gas = keys.KeyW || keys.ArrowUp ? 1 : 0; input.brake = keys.KeyS || keys.ArrowDown || keys.Space ? 1 : 0; };
    addEventListener('keydown', (e) => { if (api.pageOpen()) { if (e.code === 'Escape') api.page(false); return; } if (e.code === 'KeyM') { h.map(); return; } if (e.code === 'Escape') { h.esc(); return; } if (e.code === 'KeyE') { h.open(); return; } if (/^(Key[WASD]|Arrow|Space)/.test(e.code)) { keys[e.code] = 1; apply(); e.preventDefault(); } });
    addEventListener('keyup', (e) => { keys[e.code] = 0; apply(); });
    addEventListener('blur', () => { for (const k in keys) keys[k] = 0; apply(); });
    if (matchMedia('(pointer:coarse)').matches) {
      $('touch').hidden = false; body.classList.add('touch');
      const st = $('tsteer'), kn = $('tknob'); let sid = null;
      const mv = (e) => { const r = st.getBoundingClientRect(), k = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2 - 14))); input.steer = -k; kn.style.transform = 'translateX(' + k * (r.width / 2 - 14) + 'px)'; };
      st.addEventListener('pointerdown', (e) => { sid = e.pointerId; st.setPointerCapture(sid); mv(e); e.preventDefault(); }); st.addEventListener('pointermove', (e) => { if (e.pointerId === sid) mv(e); });
      const end = (e) => { if (e.pointerId === sid) { sid = null; input.steer = 0; kn.style.transform = ''; } }; st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
      const hold = (id, key) => { const b = $(id); b.addEventListener('pointerdown', (e) => { input[key] = 1; b.classList.add('on'); b.setPointerCapture(e.pointerId); e.preventDefault(); }); const up = () => { input[key] = 0; b.classList.remove('on'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', (e) => e.preventDefault()); };
      hold('tgas', 'gas'); hold('tbrake', 'brake');
    }
    $('hmap').onclick = h.map; $('hpage').onclick = h.page; $('map').onclick = h.map; $('nx').onclick = h.open;
  };
  return api;
}
