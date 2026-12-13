/* Mind Curator World — everything on the page side: the blueprint loader, the start screen, the HUD,
   the panel that opens from a building, the plan (map) and the plain page. It never touches three.js. */
import { SITE } from './city.js?v=183';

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
  for (const s of [-1, 1]) { P.push({ p: [[s * A, R * Math.cos(a)], [s * A, 335]], w: 1 }, { p: [[R * Math.cos(a), s * A], [335, s * A]], w: 1 }, { p: [[-R * Math.cos(a), s * A], [-335, s * A]], w: 1 }, { p: [[s * S.F, -R * Math.cos(f)], [s * S.F, S.FORE_END]], w: 1 }); }
  P.push({ p: [[-S.F, S.FORE_END], [S.F, S.FORE_END]], w: 1 }, { p: arc(S.BAY.r, 0, Math.PI * 2, 40).map(q => [q[0], q[1] + S.BAY.z]), w: 0.6 });
  for (const s of [0]) P.push({ p: [[0, 30], [0, 335]], w: 0.4, dash: [6, 8] }, { p: [[30, 0], [335, 0]], w: 0.4, dash: [6, 8] }, { p: [[-30, 0], [-335, 0]], w: 0.4, dash: [6, 8] });
  const cz = S.STUDIO.z, o = (l) => l.map(q => [q[0], cz + q[1]]);
  P.push({ p: [[-42, -60], [42, -60], [42, -142], [-42, -142], [-42, -60]], w: 0.6 });
  P.push({ p: o([[-23, 18], [23, 18], [26, -16], [-25, -17], [-23, 18]]), w: 1.4 }, { p: o([[-23, 18], [-33, 6], [-24, -6]]), w: 1 }, { p: o([[23, 18], [34, 2], [25, -10]]), w: 1 });
  P.push({ p: o([[-14, 10], [-31, 3], [-16, -12]]), w: 0.8 }, { p: o([[7, 10], [28, -2], [22, -10]]), w: 0.8 }, { p: o([[-14.5, 11.4], [6.5, 11.4]]), w: 2.2 }, { p: o([[-9, 1], [-23, 18]]), w: 0.4 }, { p: o([[-9, 1], [23, 18]]), w: 0.4 }, { p: o([[-9, 1], [26, -16]]), w: 0.4 }, { p: o([[-9, 1], [-25, -17]]), w: 0.4 });
  return P;
}
const PLAN = planPaths();
function drawPlan(g, w, h, t, o) {
  o = o || {}; const dpr = o.dpr || 1, port = h > w;
  const scale = Math.min(w / 716, h / (port ? 600 : 590)), cx = w / 2 + (o.dx || 0), cy = h / 2 - 80 * scale, fine = scale / dpr > 1.25;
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
    if (fine) { dim(-S.R_OUT, 34, S.R_OUT, 34, '\u00d8 46.0', [-18, 11]); dim(48, -81, 48, -115, '34.0', [8, 0]); dim(-23, -148, 23, -148, '46.0', [-12, 11]);
    g.fillText('MIND CURATOR STUDIO', X(-23), Y(-166)); g.fillText('H 74.6', X(-23), Y(-166) + 14 * dpr);
    g.fillText('TURNTABLE BAY', X(8), Y(S.BAY.z)); g.fillText('STILL POOL', X(-11), Y(0)); }
    else g.fillText('STUDIO', X(-23), Y(-158));
    /* north point */
    const nx = X(port ? 250 : 300), ny = Y(port ? -120 : -110); g.beginPath(); g.moveTo(nx, ny + 14 * dpr); g.lineTo(nx, ny - 14 * dpr); g.lineTo(nx - 4 * dpr, ny - 6 * dpr); g.stroke(); g.fillText('N', nx - 3.5 * dpr, ny - 24 * dpr);
    g.globalAlpha = 1;
  }
  /* the stops: each landmark's plot, its name, and the next one picked out */
  if (note > 0) {
    g.globalAlpha = note; g.font = (10.5 * dpr) + 'px ui-monospace, "SF Mono", Menlo, Consolas, monospace'; g.textBaseline = 'middle';
    S.STOPS.forEach((s, i) => {
      const a = anchor(s), px = X(a.x), py = Y(a.z), next = o.target === i, seen = o.visited && o.visited[i];
      if (s.lm) { const ew = s.arm === 'S' ? s.d : s.w, ed = s.arm === 'S' ? s.w : s.d, name = s.name.toUpperCase(), tw = g.measureText(name).width;
        g.lineWidth = dpr; g.strokeStyle = 'rgba(236,240,246,0.75)'; g.strokeRect(px - ew / 2 * scale, py - ed / 2 * scale, ew * scale, ed * scale); g.beginPath(); g.moveTo(px - ew / 2 * scale, py - ed / 2 * scale); g.lineTo(px + ew / 2 * scale, py + ed / 2 * scale); g.globalAlpha = note * 0.35; g.stroke(); g.globalAlpha = note;
        g.fillStyle = 'rgba(236,240,246,' + (next ? 1 : 0.72) + ')';
        if (s.arm === 'S') g.fillText(name, px + ew / 2 * scale + 6 * dpr, py);                                   /* beside the plot */
        else { const k = S.STOPS.filter(q => q.arm === s.arm && q.lm).indexOf(s), dir = s.arm === 'W' ? 1 : -1, row = (k % 2) * 13 * dpr, edge = s.gate ? -dir * (ed / 2 * scale) : dir * (ed / 2 * scale);
          g.fillText(name, Math.max(4 * dpr, Math.min(w - tw - 4 * dpr, px - tw / 2)), py + edge + dir * (11 * dpr + row) * (s.gate ? -1 : 1)); } }
      if (next) { g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py, 4.5 * dpr, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5 * dpr; g.beginPath(); g.arc(px, py, 10 * dpr, 0, 7); g.stroke(); }
      else if (seen) { g.fillStyle = 'rgba(236,240,246,0.6)'; g.beginPath(); g.arc(px, py, 2.5 * dpr, 0, 7); g.fill(); }
    });
    g.globalAlpha = 1;
  }
  if (o.car) { const c = o.car; g.save(); g.translate(X(c.x), Y(c.z)); g.rotate(-c.th + Math.PI); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -9 * dpr); g.lineTo(5.5 * dpr, 7 * dpr); g.lineTo(0, 3.5 * dpr); g.lineTo(-5.5 * dpr, 7 * dpr); g.closePath(); g.fill(); g.restore(); }
  return { cx, cy, scale };
}
const anchor = (s) => s.lm || S.STUDIO;

/* ---------- the minimap: north up, centred on the car. Roads as they are built, landmarks as plots, the next stop lit ---------- */
function drawMini(g, px, dpr, car, target, visited, t) {
  const span = 210, sc = px / span, INK = '236,240,246';
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px, px);
  g.save(); g.translate(px / 2, px / 2); g.scale(sc, sc); g.translate(-car.x, -car.z);
  g.lineCap = 'butt'; g.strokeStyle = 'rgba(' + INK + ',0.34)';
  const line = (x1, z1, x2, z2, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x1, z1); g.lineTo(x2, z2); g.stroke(); };
  line(0, 19, 0, 420, S.A * 2); line(19, 0, 420, 0, S.A * 2); line(-19, 0, -420, 0, S.A * 2); line(0, -19, 0, S.FORE_END, S.F * 2);
  g.lineWidth = S.R_OUT - S.R_IN; g.beginPath(); g.arc(0, 0, (S.R_IN + S.R_OUT) / 2, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(' + INK + ',0.6)'; g.setLineDash([3, 6]); line(0, 30, 0, 420, 0.5); line(30, 0, 420, 0, 0.5); line(-30, 0, -420, 0, 0.5); g.setLineDash([]);
  g.fillStyle = 'rgba(' + INK + ',0.1)'; g.beginPath(); g.arc(0, 0, 7.6, 0, 7); g.fill();
  S.STOPS.forEach((s, i) => {
    const a = anchor(s), on = target === i; g.fillStyle = 'rgba(' + INK + ',' + (on ? 0.95 : 0.55) + ')';
    if (s.lm) { const ew = s.arm === 'S' ? s.d : s.w, ed = s.arm === 'S' ? s.w : s.d; g.fillRect(a.x - ew / 2, a.z - ed / 2, ew, ed); }
    else { g.beginPath(); g.moveTo(-23, a.z + 18); g.lineTo(23, a.z + 18); g.lineTo(34, a.z + 2); g.lineTo(26, a.z - 16); g.lineTo(-25, a.z - 17); g.lineTo(-33, a.z + 6); g.closePath(); g.fill(); }
    g.fillStyle = 'rgba(' + INK + ',' + (on ? 1 : 0.5) + ')'; g.save(); g.translate(s.x, s.z); g.rotate(-s.th); g.fillRect(-1.4, -2.8, 2.8, 5.6); g.restore();
  });
  g.restore();
  /* labels and the pointer to the next stop, in screen space so the type stays crisp */
  g.font = '500 ' + (8.5 * dpr) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center';
  const m = 9 * dpr;
  S.STOPS.forEach((s, i) => {
    const a = anchor(s), x = px / 2 + (a.x - car.x) * sc, y = px / 2 + (a.z - car.z) * sc, on = target === i, inside = x > m && x < px - m && y > m && y < px - m;
    if (inside) { g.fillStyle = on ? '#0a0b0d' : 'rgba(' + INK + ',0.85)'; if (on || px > 130 * dpr) g.fillText(s.name.toUpperCase(), x, y + (s.lm ? 0 : 0), 60 * dpr);
      if (on) { g.strokeStyle = 'rgba(255,255,255,' + (0.9 - 0.9 * ((t * 0.7) % 1)) + ')'; g.lineWidth = 1.2 * dpr; g.beginPath(); g.arc(x, y, (16 + 14 * ((t * 0.7) % 1)) * sc, 0, 7); g.stroke(); } }
    else if (on) { /* off the map: a mark on the edge in its direction */
      const dx = x - px / 2, dy = y - px / 2, k = (px / 2 - m) / Math.max(Math.abs(dx), Math.abs(dy)), ex = px / 2 + dx * k, ey = px / 2 + dy * k, an = Math.atan2(dy, dx);
      g.save(); g.translate(ex, ey); g.rotate(an); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(5 * dpr, 0); g.lineTo(-4 * dpr, -4.5 * dpr); g.lineTo(-4 * dpr, 4.5 * dpr); g.closePath(); g.fill(); g.restore();
    }
  });
  /* the car */
  g.save(); g.translate(px / 2, px / 2); g.rotate(-car.th + Math.PI); g.fillStyle = '#fff'; g.strokeStyle = 'rgba(10,11,13,0.9)'; g.lineWidth = 1.5 * dpr;
  g.beginPath(); g.moveTo(0, -7 * dpr); g.lineTo(4.6 * dpr, 5.5 * dpr); g.lineTo(0, 2.8 * dpr); g.lineTo(-4.6 * dpr, 5.5 * dpr); g.closePath(); g.stroke(); g.fill(); g.restore();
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
    let hold = 0, down = false, done = false, last = performance.now(), gateT = 0, armed = false;
    const tick = (now) => { if (done) return; const dt = (now - last) / 1000; last = now; hold = Math.max(0, Math.min(1, hold + (down ? dt / 0.9 : -dt / 0.35))); bar.style.transform = 'scaleX(' + hold + ')'; ig.classList.toggle('held', down);
      /* (held through once, it is enough: "One moment" then waits by itself and starts when the world is ready, or after 20 s. Before v170 the
         finger had to stay down the whole of the wait, or the bar ran back and the 20 s were never reached) */
      if ((hold >= 1 || armed) && api.gate && !api.gate() && (gateT = gateT || now) && now - gateT < 20000) { armed = true; hold = 1; ig.classList.add('wait'); const sp = ig.querySelector('span'); if (sp && sp.textContent !== 'One moment\u2026') { sp.dataset.was = sp.textContent; sp.textContent = 'One moment\u2026'; } requestAnimationFrame(tick); return; }
      if (hold >= 1 || armed) { done = true; el.classList.remove('on'); el.classList.add('gone'); setTimeout(() => { el.hidden = true; }, 900); onGo(); return; } requestAnimationFrame(tick); };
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
  let lastN = '';
  api.readout = (name, dist, kmh, near, docked, how) => {
    if (dist === 'foot') { const key = 'foot:' + name + ':' + (how || ''); if (key !== lastN) { $('nxn').textContent = name || how || 'On foot'; $('nxk').textContent = name ? 'At' : ''; lastN = key; } if (lastD !== '') { $('nxd').textContent = ''; lastD = ''; } if (lastS !== '0') { $('spd').textContent = '0'; lastS = '0'; }   /* the car's last speed is not left standing while he walks */ $('hud').classList.remove('near'); return; }
    if (name !== lastN) { $('nxn').textContent = name || 'Free drive'; $('nxk').textContent = name ? 'Next' : 'All stops seen'; lastN = name; }
    const d = how ? how : !name ? '' : docked ? 'Docked' : dist < 8 ? 'Stop in the bay' : (dist >= 100 ? Math.round(dist / 10) * 10 : Math.round(dist)) + ' m';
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
      '<p class="note">' + (S.STOPS.length >= 13 ? 'Every step has its own landmark on these streets, with the showroom, the packages, the papers and the contact pavilion beside them.' : 'Open now: ' + S.STOPS.slice(1).map(q => q.name).join(', ') + '. The other places open as they are built.') + '</p>' +
      '<h3>Live work</h3><div class="work">' + w.map(x => '<a href="' + esc(x.url) + '" target="_blank" rel="noopener"><img loading="lazy" src="' + esc(x.img) + V + '" alt="Screenshot of ' + esc(x.title) + '" width="960" height="600"><span>' + esc(x.title) + '</span></a>').join('') + '</div>' +
      '<div class="cta"><a class="btn" href="' + WA + '" target="_blank" rel="noopener">WhatsApp ' + esc(C.PHONE_LABEL) + '</a><a class="btn ghost" href="' + MAIL + '">Email</a><a class="btn ghost" href="' + IG + '" target="_blank" rel="noopener">Instagram</a></div>';
  }
  function stepHTML(stop) {
    const s = MC.STEPS[stop.step], w = (MC.WORK || []).slice(stop.step * 3 % 30, stop.step * 3 % 30 + 4);
    return '<p class="kick">Step ' + String(stop.step + 1).padStart(2, '0') + ' of 08 \u00b7 ' + esc(s.nick) + '</p><h2>' + esc(s.full) + '</h2>' +
      '<p class="lead">' + esc(s.about[0]) + '</p>' + s.about.slice(1).map(a => '<p class="more">' + esc(a) + '</p>').join('') +
      '<ul class="chips">' + s.stops.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
      (s.papers ? '<h3>' + esc(s.papersTitle || 'Papers') + '</h3><ul class="facts">' + s.papers.map(p => '<li><b>' + esc(p.name) + '</b> ' + esc(p.text) + '</li>').join('') + '</ul>' : '') +
      '<h3>Live work</h3><p class="note">' + esc(s.storiesIntro || '') + '</p><div class="work">' + w.map(x => '<a href="' + esc(x.url) + '" target="_blank" rel="noopener"><img loading="lazy" src="' + esc(x.img) + V + '" alt="Screenshot of ' + esc(x.title) + '" width="960" height="600"><span>' + esc(x.title) + '</span></a>').join('') + '</div>' +
      '<div class="cta"><a class="btn" href="' + WA + '" target="_blank" rel="noopener">WhatsApp ' + esc(C.PHONE_LABEL) + '</a><a class="btn ghost" href="' + MAIL + '">Email</a></div>';
  }
  /* the places that are not one of the eight steps */
  const workGrid = (w) => '<div class="work">' + w.map(x => '<a href="' + esc(x.url) + '" target="_blank" rel="noopener"><img loading="lazy" src="' + esc(x.img) + V + '" alt="Screenshot of ' + esc(x.title) + '" width="960" height="600"><span>' + esc(x.title) + '</span></a>').join('') + '</div>';
  const CTA = '<div class="cta"><a class="btn" href="' + WA + '" target="_blank" rel="noopener">WhatsApp ' + esc(C.PHONE_LABEL) + '</a><a class="btn ghost" href="' + MAIL + '">Email</a><a class="btn ghost" href="' + IG + '" target="_blank" rel="noopener">Instagram</a></div>';
  function sideHTML(stop) {
    if (stop.step === 'showroom') return '<p class="kick">The showroom</p><h2>Live work</h2><p class="lead">Live websites from the studio. Open any of them and see the work for yourself.</p>' + workGrid(MC.WORK || []) + CTA;
    if (stop.step === 'packages') return '<p class="kick">Packages</p><h2>Three sizes, and a care plan</h2><p class="lead">' + esc(MC.FACTS[1]) + '</p>' +
      '<ul class="facts">' + MC.PACKAGES.map(p => '<li><b>' + esc(p.name) + (C.SHOW_PRICES && p.inr ? ' \u00b7 ' + esc(p.inr) + ' / ' + esc(p.usd) : p.quote ? ' \u00b7 ' + esc(p.quote) : '') + '</b> ' + esc(p.sub) + '. ' + esc(p.l) + ', ' + esc(p.r).toLowerCase() + '.</li>').join('') + '</ul><p class="note">' + esc(MC.CARE) + '</p>' + CTA;
    if (stop.step === 'papers') return '<p class="kick">Papers</p><h2>Four documents</h2><p class="lead">' + esc(MC.FACTS[4]) + '</p>' +
      '<ol class="steps">' + MC.DOCS.map((d, i) => '<li><b>' + String(d.n).padStart(2, '0') + '</b><span>' + esc(d.name) + '<i>' + esc(MC.DOCTEXT[i]) + '</i></span></li>').join('') + '</ol>' +
      '<h3>Two ways to work</h3><ul class="facts">' + MC.PATHS.map(p => '<li><b>' + esc(p.name) + '</b> ' + esc(p.text) + '</li>').join('') + '</ul>' + CTA;
    return '<p class="kick">Contact</p><h2>Talk to the studio</h2><p class="lead">' + esc(MC.FACTS[0]) + ' ' + esc(MC.FACTS[2]) + '</p>' +
      '<ul class="facts"><li><b>WhatsApp</b> ' + esc(C.PHONE_LABEL) + '</li><li><b>Email</b> ' + esc(C.EMAIL) + '</li><li><b>Instagram</b> @' + esc(C.INSTAGRAM) + '</li></ul>' + CTA;
  }
  api.openDock = (stop, onClose) => { const el = $('dock'); $('dockin').innerHTML = typeof stop.step === 'string' ? sideHTML(stop) : stop.step < 0 ? studioHTML() : stepHTML(stop); $('dockin').scrollTop = 0; el.hidden = false; void el.offsetWidth; el.classList.add('on'); $('dockx').onclick = onClose; };
  api.closeDock = () => { const el = $('dock'); el.classList.remove('on'); setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 600); };

  /* ---------- plan on demand ---------- */
  const mc = $('mapc'), mg = mc.getContext('2d'); let mapOn = false, mapCar = null;
  let mapT = null, mapD = 1;
  api.map = (on, car, info) => { mapOn = on; mapCar = car; $('map').hidden = !on; document.body.classList.toggle('mapped', on); if (on) { mapD = Math.min(2, devicePixelRatio || 1); mc.width = innerWidth * mapD; mc.height = innerHeight * mapD; mapT = drawPlan(mg, mc.width, mc.height, 1, Object.assign({ dpr: mapD, car }, info || {})); } };
  /* which stop a tap on the plan lands on, or -1 */
  api.mapPick = (e) => { if (!mapT) return -1; const x = (e.clientX * mapD - mapT.cx) / mapT.scale, z = (e.clientY * mapD - mapT.cy) / mapT.scale; let k = -1, best = 40;
    S.STOPS.forEach((s, i) => { const a = anchor(s), d = Math.hypot(a.x - x, a.z - z); if (d < best) { best = d; k = i; } }); return k; };
  /* the minimap in the corner, redrawn about twelve times a second */
  const mini = $('mini'), mng = mini.getContext('2d'); let miniAt = 0, miniPx = 0;
  api.mini = (car, target, visited, now) => {
    if (now - miniAt < 80) return; miniAt = now;
    const d = Math.min(2, devicePixelRatio || 1), px = Math.round(mini.clientWidth * d); if (!px) return;
    if (px !== miniPx) { mini.width = mini.height = miniPx = px; }
    drawMini(mng, px, d, car, target, visited, now / 1000);
  };
  /* the small prompt for stepping out of the car and getting back in */
  let lastF = null;
  /* the other things he can do just now, each on its own key: [{ key: 'E', label: 'Take a bite' }] */
  let lastA = '';
  api.alts = (list, run) => { const k = (list || []).map((a) => a.key + a.label).join('|'); if (k === lastA) return; lastA = k; const el = $('alts'); el.innerHTML = '';
    for (const a of list || []) { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<kbd>' + esc(a.key) + '</kbd><span>' + esc(a.label) + '</span>'; b.onclick = () => run(a.key); el.appendChild(b); } };
  /* the line of keys at the bottom left says what the keys do now: it said "to drive" while he stood on foot (v170) */
  let keysOn = null; const keysEl = document.querySelector('#hud .hd-keys'), keysCar = keysEl ? keysEl.innerHTML : '';
  api.foot = (on, hint) => { body.classList.toggle('onfoot', on); if (keysEl && on !== keysOn) { keysOn = on; keysEl.innerHTML = on ? 'W A S D to walk<span> \u00b7 shift to run \u00b7 F at the car to get in \u00b7 M for the plan</span>' : keysCar; } const k = hint || ''; if (k === lastF) return; lastF = k; const b = $('fact'); b.hidden = !k; if (k) $('factt').textContent = { out: 'Step out', in: 'Get in', sit: 'Sit', stand: 'Stand up', lift: 'Call lift' }[k] || k; };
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
    const walk = api.walk = { mx: 0, my: 0, run: false };
    const apply = api.applyKeys = () => { walk.mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); walk.my = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); walk.run = !!(keys.ShiftLeft || keys.ShiftRight); input.steer = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0); input.gas = keys.KeyW || keys.ArrowUp ? 1 : 0; input.brake = keys.KeyS || keys.ArrowDown || keys.Space ? 1 : 0; };
    addEventListener('keydown', (e) => { if (api.pageOpen()) { if (e.code === 'Escape') api.page(false); return; } if (e.code === 'KeyM') { h.map(); return; } if (e.code === 'Escape') { h.esc(); return; } if (e.code === 'KeyE') { if (!e.repeat) h.open(); return; } if (e.code === 'KeyQ' || e.code === 'KeyR') { if (!e.repeat) h.alt(e.code.slice(3)); return; } if (e.code === 'KeyF') { if (!e.repeat) h.act(); return; } if (/^(Key[WASD]|Arrow|Space|Shift)/.test(e.code)) { keys[e.code] = 1; apply(); if (walk.mx || walk.my) { walk.lx = walk.mx; walk.ly = walk.my; walk.lat = 1; } e.preventDefault(); } });
    addEventListener('keyup', (e) => { keys[e.code] = 0; apply(); });
    addEventListener('blur', () => { for (const k in keys) keys[k] = 0; apply(); });
    /* dragging on the view turns the camera when on foot */
    { const gl = $('gl'); let id = null, px = 0, py = 0;
      gl.addEventListener('pointerdown', (e) => { if (!body.classList.contains('onfoot')) return; id = e.pointerId; px = e.clientX; py = e.clientY; try { gl.setPointerCapture(id); } catch (_) {} });
      gl.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; h.look(e.clientX - px, e.clientY - py); px = e.clientX; py = e.clientY; });
      const up = (e) => { if (e.pointerId === id) id = null; }; gl.addEventListener('pointerup', up); gl.addEventListener('pointercancel', up); }
    $('fact').onclick = () => h.act();
    if (matchMedia('(pointer:coarse)').matches) {
      /* the thumb stick for walking: push past three quarters to run */
      { const sk = $('tstick'), nb = $('tnub'); let id = null;
        const mv = (e) => { const r = sk.getBoundingClientRect(), R = r.width / 2 - 18; let x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2); const l = Math.hypot(x, y) || 1, k = Math.min(1, l / R); x = x / l * k; y = y / l * k; walk.mx = x; walk.my = -y; walk.run = k > 0.78; nb.style.transform = 'translate(' + x * R + 'px,' + y * R + 'px)'; };
        sk.addEventListener('pointerdown', (e) => { id = e.pointerId; sk.setPointerCapture(id); mv(e); e.preventDefault(); }); sk.addEventListener('pointermove', (e) => { if (e.pointerId === id) mv(e); });
        const end = (e) => { if (e.pointerId === id) { id = null; walk.mx = walk.my = 0; walk.run = false; nb.style.transform = ''; } }; sk.addEventListener('pointerup', end); sk.addEventListener('pointercancel', end); }
      $('touch').hidden = false; body.classList.add('touch');
      const st = $('tsteer'), kn = $('tknob'); let sid = null;
      const mv = (e) => { const r = st.getBoundingClientRect(), k = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2 - 14))); input.steer = -k; kn.style.transform = 'translateX(' + k * (r.width / 2 - 14) + 'px)'; };
      st.addEventListener('pointerdown', (e) => { sid = e.pointerId; st.setPointerCapture(sid); mv(e); e.preventDefault(); }); st.addEventListener('pointermove', (e) => { if (e.pointerId === sid) mv(e); });
      const end = (e) => { if (e.pointerId === sid) { sid = null; input.steer = 0; kn.style.transform = ''; } }; st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
      const hold = (id, key) => { const b = $(id); b.addEventListener('pointerdown', (e) => { input[key] = 1; b.classList.add('on'); b.setPointerCapture(e.pointerId); e.preventDefault(); }); const up = () => { input[key] = 0; b.classList.remove('on'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', (e) => e.preventDefault()); };
      hold('tgas', 'gas'); hold('tbrake', 'brake');
    }
    $('hmap').onclick = h.map; $('hpage').onclick = h.page; $('map').onclick = h.mapTap; $('nx').onclick = h.open; $('minib').onclick = h.map;
  };
  return api;
}
