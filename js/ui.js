/* Mind Curator World — everything on the page side: the blueprint loader, the start screen, the HUD,
   the panel that opens from a building and the plan (map). Canvas world only, no page/reader mode. It never touches three.js. */
import { SITE } from './city.js?v=291';
import { labelVisible } from './shell-logic.js?v=291';
import { steerFromDrag, mergeDriveInput, PEDAL_LABELS, joystickVector } from './touch-logic.js?v=291';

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
  const scale = Math.min(w / 1080, h / (port ? 980 : 900)), cx = w / 2 + (o.dx || 0), cy = h / 2 - 30 * scale, fine = scale / dpr > 1.25; /* v291 new map: nature fits */
  const X = (x) => cx + x * scale, Y = (z) => cy + z * scale;
  g.clearRect(0, 0, w, h);
  /* drafting grid */
  g.strokeStyle = 'rgba(20,22,26,0.05)'; g.lineWidth = dpr; g.beginPath();
  for (let x = -400; x <= 400; x += 20) { g.moveTo(X(x), 0); g.lineTo(X(x), h); } for (let z = -400; z <= 400; z += 20) { g.moveTo(0, Y(z)); g.lineTo(w, Y(z)); } g.stroke();
  g.lineCap = 'round'; g.lineJoin = 'round';
  /* v291 NEW MAP nature layer: snow mountains, lake + waterfalls NW, river + bridge E, forest, fountain */
  (() => {
    const a = Math.max(0, Math.min(1, t / 0.5)); if (a <= 0) return; g.globalAlpha = a;
    const rnd = (sd => () => (sd = (sd * 16807) % 2147483647) / 2147483647)(20261229);
    /* meadow wash */
    g.fillStyle = 'rgba(120,180,105,0.16)'; g.beginPath(); g.arc(X(0), Y(0), 560 * scale, 0, 7); g.fill();
    /* mountain ring */
    for (let i = 0; i < 56; i++) {
      const ang = i / 56 * Math.PI * 2 + rnd() * 0.06, dist = 500 + rnd() * 130, mh = (46 + rnd() * 58) * scale, mw = (34 + rnd() * 30) * scale;
      const px = X(Math.cos(ang) * dist), py = Y(Math.sin(ang) * dist);
      g.fillStyle = 'rgba(110,125,140,0.5)'; g.strokeStyle = 'rgba(20,22,26,0.45)'; g.lineWidth = dpr;
      g.beginPath(); g.moveTo(px - mw, py + mh * 0.4); g.lineTo(px, py - mh * 0.6); g.lineTo(px + mw, py + mh * 0.4); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.moveTo(px - mw * 0.3, py - mh * 0.3); g.lineTo(px, py - mh * 0.6); g.lineTo(px + mw * 0.3, py - mh * 0.3); g.closePath(); g.fill();
    }
    /* lake + waterfalls NW */
    g.fillStyle = 'rgba(20,160,195,0.75)'; g.strokeStyle = 'rgba(10,110,145,0.9)'; g.lineWidth = 1.4 * dpr;
    g.beginPath(); g.ellipse(X(-335), Y(-295), 148 * scale, 97 * scale, 0, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(140,220,245,0.95)'; g.lineWidth = 2.4 * dpr;
    for (const fx of [-438, -398, -322, -268]) { g.beginPath(); g.moveTo(X(fx), Y(-415)); g.lineTo(X(fx + 8), Y(-345)); g.stroke(); }
    g.fillStyle = 'rgba(20,22,26,0.72)'; g.font = (10.5 * dpr) + 'px ui-monospace, monospace'; g.textBaseline = 'middle';
    g.fillText('LAKE', X(-360), Y(-295)); g.fillText('WATERFALLS', X(-455), Y(-438));
    /* river east + bridge */
    g.strokeStyle = 'rgba(20,160,195,0.8)'; g.lineWidth = 34 * scale; g.beginPath();
    for (let z = -520; z <= 520; z += 40) { const x = 438 + Math.sin(z / 150) * 34; z === -520 ? g.moveTo(X(x), Y(z)) : g.lineTo(X(x), Y(z)); }
    g.stroke();
    g.fillStyle = 'rgba(20,22,26,0.72)'; g.fillText('RIVER', X(462), Y(240));
    g.strokeStyle = 'rgba(20,22,26,0.85)'; g.lineWidth = 3 * dpr;
    g.beginPath(); g.moveTo(X(378), Y(-8)); g.lineTo(X(498), Y(-8)); g.moveTo(X(378), Y(8)); g.lineTo(X(498), Y(8)); g.stroke();
    g.fillText('BRIDGE', X(408), Y(-26));
    /* forest dots, off roads */
    g.fillStyle = 'rgba(35,105,55,0.55)';
    for (let i = 0; i < 520; i++) {
      const ang = rnd() * Math.PI * 2, d = 70 + Math.pow(rnd(), 0.72) * 430, x = Math.cos(ang) * d, z = Math.sin(ang) * d;
      if (Math.abs(x) < 26 || Math.abs(z) < 26) continue;
      if (Math.hypot((x + 335) / 1.25, (z + 295) / 0.82) < 140) continue;
      if (Math.abs(x - (438 + Math.sin(z / 150) * 34)) < 48) continue;
      g.beginPath(); g.arc(X(x), Y(z), Math.max(1.2 * dpr, 3.2 * scale), 0, 7); g.fill();
    }
    /* fountain pond centre */
    g.fillStyle = 'rgba(20,160,195,0.85)'; g.beginPath(); g.arc(X(0), Y(0), 10.6 * scale, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.6 * dpr; g.beginPath(); g.arc(X(0), Y(0), 6 * scale, 0, 7); g.stroke();
    g.globalAlpha = 1;
  })();
  const n = PLAN.length;
  PLAN.forEach((pa, i) => {
    const a = i / n * 0.72, k = Math.max(0, Math.min(1, (t - a) / 0.28)); if (k <= 0) return;
    const p = pa.p; let len = 0; const seg = []; for (let j = 1; j < p.length; j++) { const l = Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]); seg.push(l); len += l; }
    let left = len * k; g.beginPath(); g.moveTo(X(p[0][0]), Y(p[0][1]));
    for (let j = 1; j < p.length && left > 0; j++) { const f = Math.min(1, left / seg[j - 1]); g.lineTo(X(p[j - 1][0] + (p[j][0] - p[j - 1][0]) * f), Y(p[j - 1][1] + (p[j][1] - p[j - 1][1]) * f)); left -= seg[j - 1]; }
    g.setLineDash(pa.dash ? pa.dash.map(d => d * dpr) : []); g.strokeStyle = pa.dash ? 'rgba(242,106,27,0.75)' : 'rgba(20,22,26,' + (pa.w >= 1 ? 0.85 : 0.4) + ')'; g.lineWidth = Math.max(1, pa.w * 1.1) * dpr; g.stroke();
  });
  g.setLineDash([]);
  /* dimensions and notes, set in the drafting hand */
  const note = Math.max(0, Math.min(1, (t - 0.55) / 0.3)); if (note > 0) {
    g.globalAlpha = note; g.fillStyle = 'rgba(20,22,26,0.72)'; g.strokeStyle = 'rgba(242,106,27,0.65)'; g.lineWidth = dpr; g.font = (10.5 * dpr) + 'px ui-monospace, "SF Mono", Menlo, Consolas, monospace'; g.textBaseline = 'middle';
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
        g.lineWidth = dpr; g.strokeStyle = 'rgba(20,22,26,0.55)'; g.strokeRect(px - ew / 2 * scale, py - ed / 2 * scale, ew * scale, ed * scale); g.beginPath(); g.moveTo(px - ew / 2 * scale, py - ed / 2 * scale); g.lineTo(px + ew / 2 * scale, py + ed / 2 * scale); g.globalAlpha = note * 0.35; g.stroke(); g.globalAlpha = note;
        g.fillStyle = next ? '#f26a1b' : 'rgba(20,22,26,0.78)';
        if (s.arm === 'S') g.fillText(name, px + ew / 2 * scale + 6 * dpr, py);                                   /* beside the plot */
        else { const k = S.STOPS.filter(q => q.arm === s.arm && q.lm).indexOf(s), dir = s.arm === 'W' ? 1 : -1, row = (k % 2) * 13 * dpr, edge = s.gate ? -dir * (ed / 2 * scale) : dir * (ed / 2 * scale);
          g.fillText(name, Math.max(4 * dpr, Math.min(w - tw - 4 * dpr, px - tw / 2)), py + edge + dir * (11 * dpr + row) * (s.gate ? -1 : 1)); } }
      /* parking pad + journey number */
      if (s.lm && !s.gate) { g.strokeStyle = 'rgba(20,22,26,0.4)'; g.lineWidth = dpr;
        const pw = 26 * scale, ph = 11 * scale;
        g.strokeRect(px - pw / 2, py + (s.arm === 'S' ? 0 : 14 * scale), pw, ph);
        for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(px - pw / 2 + k * pw / 6, py + (s.arm === 'S' ? 0 : 14 * scale)); g.lineTo(px - pw / 2 + k * pw / 6, py + (s.arm === 'S' ? 0 : 14 * scale) + ph); g.stroke(); } }
      g.fillStyle = '#0b5fa5'; g.beginPath(); g.arc(px, py - 16 * scale, 8.5 * dpr, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 1.6 * dpr; g.stroke();
      g.fillStyle = '#fff'; g.font = 'bold ' + (10 * dpr) + 'px system-ui, sans-serif'; g.textAlign = 'center';
      g.fillText(String(i + 1), px, py - 16 * scale + 0.5 * dpr); g.textAlign = 'left';
      g.font = (10.5 * dpr) + 'px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
      if (next) { g.fillStyle = '#f26a1b'; g.beginPath(); g.arc(px, py, 4.5 * dpr, 0, 7); g.fill(); g.strokeStyle = '#f26a1b'; g.lineWidth = 1.5 * dpr; g.beginPath(); g.arc(px, py, 10 * dpr, 0, 7); g.stroke(); }
      else if (seen) { g.fillStyle = 'rgba(20,22,26,0.5)'; g.beginPath(); g.arc(px, py, 2.5 * dpr, 0, 7); g.fill(); }
    });
    g.globalAlpha = 1;
  }
  if (o.car) { const c = o.car; g.save(); g.translate(X(c.x), Y(c.z)); g.rotate(-c.th + Math.PI); g.fillStyle = '#f26a1b'; g.beginPath(); g.moveTo(0, -9 * dpr); g.lineTo(5.5 * dpr, 7 * dpr); g.lineTo(0, 3.5 * dpr); g.lineTo(-5.5 * dpr, 7 * dpr); g.closePath(); g.fill(); g.restore(); }
  return { cx, cy, scale };
}
const anchor = (s) => s.lm || S.STUDIO;
const targetPoint = (target) => target && typeof target === 'object' ? target : (target >= 0 && S.STOPS[target] ? anchor(S.STOPS[target]) : null);

/* ---------- the map, Sample D bright minimal: warm white ground, soft green lawns,
   white roads with grey edges and an orange route, white building cards with black labels. One cached static layer of the whole
   site is drawn once; each redraw blits the window onto it and adds labels, the destination
   marker and the player arrow with its view cone. The full map (M) is the same drawing fitted
   to the screen. North is up: +z (Launch Road) is down the page. ---------- */
const MW = { x0: -360, x1: 360, z0: -200, z1: 360, sc: 2 };
let mapLayer = null;
function radarLayer() {
  if (mapLayer) return mapLayer;
  const c = document.createElement('canvas');
  c.width = (MW.x1 - MW.x0) * MW.sc; c.height = (MW.z1 - MW.z0) * MW.sc;
  const g = c.getContext('2d');
  g.setTransform(MW.sc, 0, 0, MW.sc, -MW.x0 * MW.sc, -MW.z0 * MW.sc);
  g.fillStyle = '#f3f0e7'; g.fillRect(MW.x0, MW.z0, MW.x1 - MW.x0, MW.z1 - MW.z0);
  /* lawns: the grounds behind the plots, the Studio garden, the roundabout island */
  g.fillStyle = 'rgba(148,190,140,0.55)';
  const lawn = (x, z, w, d) => g.fillRect(x - w / 2, z - d / 2, w, d);
  lawn(0, -101, 92, 90); lawn(-58, -21.5, 26, 22); lawn(30, -40.5, 30, 30);
  lawn(182, 27, 318, 30); lawn(182, -27, 318, 30); lawn(-182, 27, 318, 30); lawn(-182, -27, 318, 30);
  lawn(27, 182, 30, 318); lawn(-27, 182, 30, 318);
  g.beginPath(); g.arc(0, 0, S.R_IN, 0, 7); g.fill();
  /* roads: a pale edge under a darker carriageway */
  const road = (draw, w) => {
    g.lineCap = 'butt';
    g.strokeStyle = 'rgba(120,116,104,0.5)'; g.lineWidth = w + 0.8; g.beginPath(); draw(); g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = w; g.beginPath(); draw(); g.stroke();
  };
  road(() => { g.moveTo(16, 0); g.lineTo(400, 0); }, S.A * 2);
  road(() => { g.moveTo(-16, 0); g.lineTo(-400, 0); }, S.A * 2);
  road(() => { g.moveTo(0, 16); g.lineTo(0, 400); }, S.A * 2);
  road(() => { g.moveTo(0, -14); g.lineTo(0, S.FORE_END); }, S.F * 2);
  road(() => { g.arc(0, 0, (S.R_IN + S.R_OUT) / 2, 0, 7); }, S.R_OUT - S.R_IN);
  road(() => { g.moveTo(-155, 0); g.lineTo(-155, -38); }, 13); /* CEO driveway */
  g.strokeStyle = 'rgba(242,106,27,0.55)'; g.lineWidth = 0.35; g.setLineDash([3, 9]);
  for (const [x1, z1, x2, z2] of [[30, 0, 400, 0], [-30, 0, -400, 0], [0, 30, 0, 400], [0, -24, 0, -54]]) {
    g.beginPath(); g.moveTo(x1, z1); g.lineTo(x2, z2); g.stroke();
  }
  g.setLineDash([]);
  /* footprints */
  g.fillStyle = '#ffffff'; g.strokeStyle = 'rgba(20,22,26,0.45)'; g.lineWidth = 0.5;
  S.STOPS.forEach((s) => {
    const a = anchor(s);
    if (s.lm) { const ew = s.arm === 'S' ? s.d : s.w, ed = s.arm === 'S' ? s.w : s.d;
      g.beginPath(); g.rect(a.x - ew / 2, a.z - ed / 2, ew, ed); g.fill(); g.stroke(); }
    else { g.beginPath(); g.moveTo(-23, a.z + 18); g.lineTo(23, a.z + 18); g.lineTo(34, a.z + 2);
      g.lineTo(26, a.z - 16); g.lineTo(-25, a.z - 17); g.lineTo(-33, a.z + 6); g.closePath(); g.fill(); g.stroke(); }
  });
  g.beginPath(); g.rect(-58 - 9, -21.5 - 7, 18, 14); g.fill(); g.stroke();          /* Home */
  g.beginPath(); g.rect(-112 - 52, -78 - 28, 104, 56); g.fill(); g.stroke();          /* CEO Office */
  g.fillStyle = 'rgba(134,196,92,0.65)'; g.fillRect(-96, 118, 64, 68);               /* farm fields */
  g.fillStyle = '#ffffff'; g.beginPath(); g.rect(-54 - 13, 152 - 9, 26, 18); g.fill(); g.stroke(); /* Farm House */
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(30, -40.5, 7, 0, 7); g.fill();
  g.strokeStyle = '#f26a1b'; g.lineWidth = 0.6; g.beginPath(); g.arc(30, -40.5, 6.4, 0, 7); g.stroke();
  mapLayer = c; return c;
}
const ROAD_LABELS = [[128, -9.5, 'SHOWROOM STREET'], [-128, -9.5, "MAKER'S ROW"], [10.5, 158, 'LAUNCH ROAD'],
  [8.5, -38, 'STUDIO AVENUE'], [14.5, 14.5, 'RING ROAD']];
function radarLabels(g, X, Y, span, target, dpr, full) {
  const drawn = [];
  const put = (text, x, y, strong) => {
    if (!full && drawn.some((q) => Math.abs(q[0] - x) < 44 * dpr && Math.abs(q[1] - y) < 13 * dpr)) return;
    drawn.push([x, y]);
    g.font = (strong ? '700 ' : '600 ') + ((full ? 13 : 9.5) * dpr) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 3 * dpr; g.strokeStyle = 'rgba(255,255,255,0.92)'; g.strokeText(text, x, y);
    g.fillStyle = strong ? '#e85d0c' : '#23262b'; g.fillText(text, x, y);
  };
  if (full || labelVisible(span, 'road')) for (const [x, z, name] of ROAD_LABELS) put(name, X(x), Y(z), false);
  if (full || labelVisible(span, 'place')) S.STOPS.forEach((s, i) => {
    const a = anchor(s); put(s.name.toUpperCase(), X(a.x), Y(a.z), target === i);
  });
  if (full || labelVisible(span, 'place')) { put('HOME', X(-58), Y(-21.5), false); put('HELIPAD', X(30), Y(-52), false); put('CEO OFFICE', X(-112), Y(-78), true); put('FARM HOUSE', X(-54), Y(152), true); }
}
function radarArrow(g, x, y, th, dpr) {
  g.save(); g.translate(x, y); g.rotate(-th + Math.PI);
  const cone = g.createRadialGradient(0, 0, 2 * dpr, 0, 0, 34 * dpr);
  cone.addColorStop(0, 'rgba(242,106,27,0.32)'); cone.addColorStop(1, 'rgba(242,106,27,0)');
  g.fillStyle = cone; g.beginPath(); g.moveTo(0, 0);
  g.arc(0, 0, 34 * dpr, -Math.PI / 2 - 0.42, -Math.PI / 2 + 0.42); g.closePath(); g.fill();
  g.fillStyle = '#f26a1b'; g.strokeStyle = '#ffffff'; g.lineWidth = 1.6 * dpr;
  g.beginPath(); g.moveTo(0, -8 * dpr); g.lineTo(5 * dpr, 6 * dpr); g.lineTo(0, 3 * dpr); g.lineTo(-5 * dpr, 6 * dpr);
  g.closePath(); g.fill(); g.stroke(); g.restore();
}
function drawMini(g, px, dpr, car, target, visited, t, span) {
  const layer = radarLayer(), sc = px / span;
  const X = (x) => px / 2 + (x - car.x) * sc, Y = (z) => px / 2 + (z - car.z) * sc;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px, px);
  g.fillStyle = '#f3f0e7'; g.fillRect(0, 0, px, px);
  g.drawImage(layer, (car.x - span / 2 - MW.x0) * MW.sc, (car.z - span / 2 - MW.z0) * MW.sc,
    span * MW.sc, span * MW.sc, 0, 0, px, px);
  /* the destination: a pulsing ring on it, or a pointer on the edge towards it */
  const tp = targetPoint(target);
  if (tp) {
    const a = tp, x = X(a.x), y = Y(a.z), m = 11 * dpr;
    if (x > m && x < px - m && y > m && y < px - m) {
      g.strokeStyle = 'rgba(242,106,27,' + (0.95 - 0.8 * ((t * 0.7) % 1)) + ')'; g.lineWidth = 1.6 * dpr;
      g.beginPath(); g.arc(x, y, (7 + 11 * ((t * 0.7) % 1)) * dpr, 0, 7); g.stroke();
      g.fillStyle = '#f26a1b'; g.beginPath(); g.arc(x, y, 3.4 * dpr, 0, 7); g.fill();
    } else {
      const dx = x - px / 2, dy = y - px / 2, k = (px / 2 - m) / Math.max(Math.abs(dx), Math.abs(dy));
      g.save(); g.translate(px / 2 + dx * k, px / 2 + dy * k); g.rotate(Math.atan2(dy, dx));
      g.fillStyle = '#f26a1b'; g.beginPath(); g.moveTo(6 * dpr, 0); g.lineTo(-4.5 * dpr, -5 * dpr); g.lineTo(-4.5 * dpr, 5 * dpr);
      g.closePath(); g.fill(); g.restore();
    }
  }
  if (tp) { const a = tp;
    g.strokeStyle = 'rgba(242,106,27,0.85)'; g.lineWidth = 2 * dpr; g.setLineDash([5 * dpr, 4 * dpr]);
    g.beginPath(); g.moveTo(px / 2, px / 2); g.lineTo(X(a.x), Y(a.z)); g.stroke(); g.setLineDash([]); }
  radarLabels(g, X, Y, span, target, dpr, false);
  g.font = '700 ' + (11 * dpr) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif';
  g.textAlign = 'left'; g.textBaseline = 'top';
  g.lineWidth = 3 * dpr; g.strokeStyle = 'rgba(255,255,255,0.92)'; g.strokeText('N', 7 * dpr, 5 * dpr);
  g.fillStyle = '#14161a'; g.fillText('N', 7 * dpr, 5 * dpr);
  radarArrow(g, px / 2, px / 2, car.th || 0, dpr);
}
/* the full map: the same radar drawing, the whole site fitted to the screen */
function drawMapRadar(g, w, h, dpr, car, info) {
  const scale = Math.min(w / 700, h / 580), cx = w / 2, cy = h / 2 - 74 * scale;
  const X = (x) => cx + x * scale, Y = (z) => cy + z * scale;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
  g.fillStyle = '#f7f5f0'; g.fillRect(0, 0, w, h);
  g.drawImage(radarLayer(), X(MW.x0), Y(MW.z0), (MW.x1 - MW.x0) * scale, (MW.z1 - MW.z0) * scale);
  const target = info && info.target != null ? info.target : -1, tp = targetPoint(target);
  if (tp) {
    const a = tp;
    g.strokeStyle = '#f26a1b'; g.lineWidth = 2.4 * dpr;
    g.beginPath(); g.arc(X(a.x), Y(a.z), 13 * dpr, 0, 7); g.stroke();
    g.fillStyle = '#f26a1b'; g.beginPath(); g.arc(X(a.x), Y(a.z), 4 * dpr, 0, 7); g.fill();
  }
  if (car && tp) { const a = tp;
    g.strokeStyle = 'rgba(242,106,27,0.9)'; g.lineWidth = 2.6 * dpr; g.setLineDash([8 * dpr, 6 * dpr]);
    g.beginPath(); g.moveTo(X(car.x), Y(car.z)); g.lineTo(X(a.x), Y(a.z)); g.stroke(); g.setLineDash([]); }
  radarLabels(g, X, Y, 0, target, dpr, true);
  g.font = '700 ' + (13 * dpr) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif';
  g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = '#14161a';
  g.fillText('N \u2191', 18 * dpr, 14 * dpr);
  g.font = '700 ' + (30 * dpr) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.fillText('MAP', 18 * dpr, 40 * dpr);
  g.fillStyle = '#f26a1b'; g.fillRect(19 * dpr, 78 * dpr, 54 * dpr, 4 * dpr);
  if (car) radarArrow(g, X(car.x), Y(car.z), car.th || 0, dpr);
  return { cx, cy, scale };
}

export function createUI() {
  const body = document.body, bp = $('bp'), bg = bp.getContext('2d');
  let shown = 0, target = 0, revealed = false, bpOn = true;
  function sizeBp() { const d = Math.min(matchMedia('(pointer:coarse)').matches ? 1.25 : 1.5, devicePixelRatio || 1); bp.width = innerWidth * d; bp.height = innerHeight * d; return d; }   /* capped: full-DPR blueprint redraws flashed and cost frames on phones */
  let bd = sizeBp(); addEventListener('resize', () => { bd = sizeBp(); });
  /* the loader runs on its own clock so it keeps drawing while the scene is being built */
  let lt = performance.now(), lastDraw = 0, lastShown = -1;
  (function loop() {
    if (!bpOn) return;
    const now = performance.now(), dt = Math.min(0.25, (now - lt) / 1000); lt = now;
    shown += (target - shown) * (1 - Math.exp(-dt * 2.4)) + (target > shown ? dt * 0.08 : 0); if (shown > target) shown = target;
    /* calm loader: redraw at most 30x/s and only while progress actually moves — no flashing lights */
    if (now - lastDraw > 33 && Math.abs(shown - lastShown) > 0.0008) {
      lastDraw = now; lastShown = shown;
      drawPlan(bg, bp.width, bp.height, shown, { dpr: bd });
      $('ldn').textContent = String(Math.round(shown * 100)).padStart(3, '0');
    }
    requestAnimationFrame(loop);
  })();
  const api = {};
  api.progress = (p, what) => { target = Math.max(target, Math.min(1, p)); if (what) $('ldw').textContent = what; };
  api.shown = () => shown;
  /* the drawing gives way to the built thing */
  api.reveal = () => new Promise((res) => {
    if (revealed) return res(); revealed = true; target = 1;
    const tEnd = performance.now() + 4000; const wait = () => { if (shown < 0.985 && performance.now() < tEnd) return setTimeout(wait, 60); body.classList.add('is-revealing'); setTimeout(() => { body.classList.remove('is-loading', 'is-revealing'); bpOn = false; $('loader').hidden = true; res(); }, 1500); };
    wait();
  });

  /* ---------- start: one tap, Enter World ---------- */
  api.start = (onGo) => {
    const el = $('start'), ig = $('ignite'), bar = $('ignbar'); el.hidden = false; requestAnimationFrame(() => el.classList.add('on'));
    let hold = 0, down = false, done = false, last = performance.now(), gateT = 0, armed = false;
    const tick = (now) => { if (done) return; const dt = (now - last) / 1000; last = now; hold = Math.max(0, Math.min(1, hold + (down ? dt / 0.9 : -dt / 0.35))); bar.style.transform = 'scaleX(' + hold + ')'; ig.classList.toggle('held', down);
      /* (held through once, it is enough: "One moment" then waits by itself and starts when the world is ready, or after 20 s. Before v170 the
         finger had to stay down the whole of the wait, or the bar ran back and the 20 s were never reached) */
      if ((hold >= 1 || armed) && api.gate && !api.gate() && (gateT = gateT || now) && now - gateT < 20000) { armed = true; hold = 1; ig.classList.add('wait'); const sp = ig.querySelector('span'); if (sp && sp.textContent !== 'One moment\u2026') { sp.dataset.was = sp.textContent; sp.textContent = 'One moment\u2026'; } requestAnimationFrame(tick); return; }
      if (hold >= 1 || armed) { done = true; el.classList.remove('on'); el.classList.add('gone'); setTimeout(() => { el.hidden = true; }, 900); onGo(); return; } requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    const press = (e) => { down = true; hold = 1; if (e && e.cancelable) e.preventDefault(); }, lift = () => { down = false; };
    ig.addEventListener('pointerdown', press); addEventListener('pointerup', lift); addEventListener('pointercancel', lift); ig.addEventListener('contextmenu', (e) => e.preventDefault());
    const kd = (e) => { if (done) return; if (e.code === 'Space' || e.code === 'Enter') { down = true; hold = 1; e.preventDefault(); } }, ku = (e) => { if (e.code === 'Space' || e.code === 'Enter') down = false; };
    addEventListener('keydown', kd); addEventListener('keyup', ku);
    api.skipStart = () => { hold = 1; down = true; };
  };

  /* ---------- HUD ---------- */
  api.hud = (on) => { $('hud').hidden = !on; if (on) requestAnimationFrame(() => $('hud').classList.add('on')); };
  let lastD = '', lastS = '';
  let lastN = '';
  api.readout = (name, dist, kmh, near, docked, how, steer = 0) => { const nd = $('needle'), dw = $('dwheel'); if (nd) nd.style.transform = 'rotate(' + (-82 + Math.min(180, Math.abs(kmh || 0)) / 180 * 164) + 'deg)'; if (dw) dw.style.transform = 'rotate(' + (-(steer || 0) * 115) + 'deg)';
    if (dist === 'foot') { const key = 'foot:' + name + ':' + (how || ''); if (key !== lastN) { $('nxn').textContent = name || how || 'On foot'; $('nxk').textContent = name ? 'At' : ''; lastN = key; } if (lastD !== '') { $('nxd').textContent = ''; lastD = ''; } if (lastS !== '0') { $('spd').textContent = '0'; lastS = '0'; }   /* the car's last speed is not left standing while he walks */ $('hud').classList.remove('near'); return; }
    if (name !== lastN) { $('nxn').textContent = name || 'Free drive'; $('nxk').textContent = name ? 'Next' : 'All stops seen'; lastN = name; }
    const d = how ? how : !name ? '' : docked ? 'Docked' : dist < 8 ? 'Stop in the bay' : (dist >= 100 ? Math.round(dist / 10) * 10 : Math.round(dist)) + ' m';
    if (d !== lastD) { $('nxd').textContent = d; lastD = d; }
    const s = String(Math.round(kmh)); if (s !== lastS) { $('spd').textContent = s; lastS = s; }
    $('hud').classList.toggle('near', near > 0.45 && !docked);
  };

  const workCard = (x) => { const inner = '<img loading="lazy" src="' + esc(x.img) + V + '" alt="Screenshot of ' + esc(x.title) + '" width="960" height="600"><span>' + esc(x.title) + '</span>';
    return x.live ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + inner + '</a>' : '<span class="card">' + inner + '</span>'; };
  /* ---------- the panel a building opens ---------- */
  function studioHTML() {
    const w = (MC.WORK || []).slice(0, 6);
    return '<p class="kick">Stop 0 \u00b7 the studio</p><h2>Mind Curator Studio</h2>' +
      '<p class="lead">' + esc(MC.FACTS[0]) + ' ' + esc(MC.FACTS[1]) + '</p>' +
      '<ul class="facts">' + MC.FACTS.slice(2).map(f => '<li>' + esc(f) + '</li>').join('') + '</ul>' +
      '<h3>The eight steps</h3><ol class="steps">' + MC.STEPS.map((s, i) => '<li><b>' + String(i + 1).padStart(2, '0') + '</b><span>' + esc(s.full) + '<i>' + esc(s.nick) + '</i></span></li>').join('') + '</ol>' +
      '<p class="note">' + (S.STOPS.length >= 13 ? 'Every step has its own landmark on these streets, with the showroom, the packages, the papers and the contact pavilion beside them.' : 'Open now: ' + S.STOPS.slice(1).map(q => q.name).join(', ') + '. The other places open as they are built.') + '</p>' +
      '<h3>Live work</h3><div class="work">' + w.map(workCard).join('') + '</div>' +
      '<div class="cta"><a class="btn" href="' + WA + '" target="_blank" rel="noopener">WhatsApp ' + esc(C.PHONE_LABEL) + '</a><a class="btn ghost" href="' + MAIL + '">Email</a><a class="btn ghost" href="' + IG + '" target="_blank" rel="noopener">Instagram</a></div>';
  }
  function stepHTML(stop) {
    const s = MC.STEPS[stop.step], w = (MC.WORK || []).slice(stop.step * 3 % 30, stop.step * 3 % 30 + 4);
    return '<p class="kick">Step ' + String(stop.step + 1).padStart(2, '0') + ' of 08 \u00b7 ' + esc(s.nick) + '</p><h2>' + esc(s.full) + '</h2>' +
      '<p class="lead">' + esc(s.about[0]) + '</p>' + s.about.slice(1).map(a => '<p class="more">' + esc(a) + '</p>').join('') +
      '<ul class="chips">' + s.stops.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
      (s.papers ? '<h3>' + esc(s.papersTitle || 'Papers') + '</h3><ul class="facts">' + s.papers.map(p => '<li><b>' + esc(p.name) + '</b> ' + esc(p.text) + '</li>').join('') + '</ul>' : '') +
      '<h3>Live work</h3><p class="note">' + esc(s.storiesIntro || '') + '</p><div class="work">' + w.map(workCard).join('') + '</div>' +
      '<div class="cta"><a class="btn" href="' + WA + '" target="_blank" rel="noopener">WhatsApp ' + esc(C.PHONE_LABEL) + '</a><a class="btn ghost" href="' + MAIL + '">Email</a></div>';
  }
  /* the places that are not one of the eight steps */
  const workGrid = (w) => '<div class="work">' + w.map(workCard).join('') + '</div>';
  const CTA = '<div class="cta"><a class="btn" href="' + WA + '" target="_blank" rel="noopener">WhatsApp ' + esc(C.PHONE_LABEL) + '</a><a class="btn ghost" href="' + MAIL + '">Email</a><a class="btn ghost" href="' + IG + '" target="_blank" rel="noopener">Instagram</a></div>';
  function sideHTML(stop) {
    if (stop.step === 'showroom') return '<p class="kick">The showroom</p><h2>Live work</h2><p class="lead">Websites from the studio. The ones still live open in a new tab.</p>' + workGrid(MC.WORK || []) + CTA;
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
  api.map = (on, car, info) => { mapOn = on; mapCar = car; $('map').hidden = !on; document.body.classList.toggle('mapped', on); if (on) { mapD = Math.min(2, devicePixelRatio || 1); mc.width = innerWidth * mapD; mc.height = innerHeight * mapD; mapT = drawMapRadar(mg, mc.width, mc.height, mapD, car, info || {}); } };
  /* which stop a tap on the plan lands on, or -1 */
  api.mapPick = (e) => { if (!mapT) return -1; const x = (e.clientX * mapD - mapT.cx) / mapT.scale, z = (e.clientY * mapD - mapT.cy) / mapT.scale; let k = -1, best = 40;
    S.STOPS.forEach((s, i) => { const a = anchor(s), d = Math.hypot(a.x - x, a.z - z); if (d < best) { best = d; k = i; } }); return k; };
  /* a tap on the full map as world metres (Shift-click teleports there) */
  api.mapPoint = (e) => mapT ? { x: (e.clientX * mapD - mapT.cx) / mapT.scale, z: (e.clientY * mapD - mapT.cy) / mapT.scale } : null;
  /* the minimap in the corner, redrawn about twelve times a second; its span eases between
     the close view on foot and the wide one flying (js/shell-logic.js zoomSpan) */
  const mini = $('mini'), mng = mini.getContext('2d'); let miniAt = 0, miniPx = 0, miniSpan = 210;
  api.mini = (car, target, visited, now, opts) => {
    if (now - miniAt < 80) return; miniAt = now;
    const d = Math.min(2, devicePixelRatio || 1), px = Math.round(mini.clientWidth * d); if (!px) return;
    if (px !== miniPx) { mini.width = mini.height = miniPx = px; }
    const want = (opts && opts.span) || 210;
    miniSpan += (want - miniSpan) * 0.12;
    drawMini(mng, px, d, car, target, visited, now / 1000, miniSpan);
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

  api.fail = (msg) => { body.classList.remove('is-loading', 'is-revealing'); bpOn = false; $('loader').hidden = true;
    const el = $('start'); el.hidden = false; el.classList.add('on');
    const sp = document.querySelector('#ignite span'); if (sp) sp.textContent = 'Tap to reload';
    const ig = $('ignite'); ig.setAttribute('aria-label', 'Tap to reload');
    ig.onclick = () => location.reload();
    const cp = el.querySelector('.st-copy p'); if (cp) cp.textContent = 'The world could not start on this device. Tap to reload.'; };

  /* ---------- input: keys, and three slim touch controls ---------- */
  api.bindInput = (input, h) => {
    const keys = {};
    const walk = api.walk = { mx: 0, my: 0, run: false };
    const touch = api.touchDrive = { steer: 0, gas: 0, brake: 0, up: 0, down: 0 };
    const apply = api.applyKeys = () => { walk.mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); walk.my = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); walk.run = !!(keys.ShiftLeft || keys.ShiftRight) || !!touch.up; walk.brake = !!keys.Space; const m = mergeDriveInput(keys, touch); input.steer = m.steer; input.gas = m.gas; input.brake = m.brake; };
    addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '') && e.code !== 'Escape') return; if (e.code === 'KeyM') { h.map(); return; } if (e.code === 'Escape') { h.esc(); return; } if (e.code === 'KeyE') { if (!e.repeat) h.open(); return; } if (e.code === 'KeyQ' || e.code === 'KeyR') { if (!e.repeat) h.alt(e.code.slice(3)); return; } if (e.code === 'KeyF') { if (!e.repeat) h.act(); return; } if (/^(Key[WASD]|Arrow|Space|Shift)/.test(e.code)) { keys[e.code] = 1; apply(); if (walk.mx || walk.my) { walk.lx = walk.mx; walk.ly = walk.my; walk.lat = 1; } e.preventDefault(); } });
    addEventListener('keyup', (e) => { keys[e.code] = 0; apply(); });
    addEventListener('blur', () => { for (const k in keys) keys[k] = 0; apply(); });
    /* On foot: a touch on the left movement area spawns the floating walking
       joystick under the thumb; a drag elsewhere (right side) turns the camera.
       Separate pointerIds, so both work together multi-touch. Buttons/HUD are
       their own elements above the canvas, so they never spawn the stick. */
    { const gl = $('gl'), sk = $('tstick'), nb = $('tnub');
      const coarse = matchMedia('(pointer:coarse)').matches;
      let camId = null, px = 0, py = 0, joyId = null, jx = 0, jy = 0;
      const joyMove = (e) => { const R = sk.offsetWidth / 2 - 14;
        const v = joystickVector(e.clientX - jx, e.clientY - jy, R);
        walk.mx = v.mx; walk.my = v.my; walk.run = v.run;
        nb.style.transform = 'translate(' + (v.mx * R) + 'px,' + (-v.my * R) + 'px)'; };
      const joyEnd = () => { joyId = null; walk.mx = walk.my = 0; walk.run = false;
        nb.style.transform = ''; sk.classList.remove('on'); sk.style.left = sk.style.top = sk.style.bottom = ''; };
      gl.addEventListener('pointerdown', (e) => { if (!body.classList.contains('onfoot') || body.classList.contains('driving')) return;
        if (coarse && e.pointerType !== 'mouse' && joyId === null && e.clientX < innerWidth * 0.45 && e.clientY > 84) {
          joyId = e.pointerId; const half = sk.offsetWidth / 2 || 56;
          jx = Math.max(half + 6, Math.min(innerWidth - half - 6, e.clientX));
          jy = Math.max(half + 6, Math.min(innerHeight - half - 6, e.clientY));
          sk.style.left = (jx - half) + 'px'; sk.style.top = (jy - half) + 'px'; sk.style.bottom = 'auto';
          sk.classList.add('on'); joyMove(e);
        } else if (camId === null) { camId = e.pointerId; px = e.clientX; py = e.clientY; }
        try { gl.setPointerCapture(e.pointerId); } catch (_) {} });
      gl.addEventListener('pointermove', (e) => {
        if (e.pointerId === joyId) joyMove(e);
        else if (e.pointerId === camId) { h.look(e.clientX - px, e.clientY - py); px = e.clientX; py = e.clientY; } });
      const up = (e) => { if (e.pointerId === joyId) joyEnd(); if (e.pointerId === camId) camId = null; };
      gl.addEventListener('pointerup', up); gl.addEventListener('pointercancel', up);
      addEventListener('blur', () => { if (joyId !== null) joyEnd(); camId = null; }); }
    $('fact').onclick = () => h.act();
    if (matchMedia('(pointer:coarse)').matches) {
      /* walking stick is floating now: spawned by canvas touches, see above */
      $('touch').hidden = false; body.classList.add('touch');
      /* proper mobile driving: proportional steering wheel (drag, springs back to centre)
         plus large press-and-hold accelerator and brake pedals; each control tracks its
         own pointerId so steering and pedals work together multi-touch */
      const wh = $('twheel'), rim = $('twheelrim'); let sid = null;
      const mv = (e) => { const r = wh.getBoundingClientRect();
        touch.steer = steerFromDrag(e.clientX, r.left + r.width / 2, r.width / 2 - 10);
        rim.style.transform = 'rotate(' + (-touch.steer * 115) + 'deg)';
        wh.classList.toggle('l', touch.steer > 0.08); wh.classList.toggle('r', touch.steer < -0.08); apply(); };
      wh.addEventListener('pointerdown', (e) => { sid = e.pointerId; wh.setPointerCapture(sid); wh.classList.add('on'); mv(e); e.preventDefault(); });
      wh.addEventListener('pointermove', (e) => { if (e.pointerId === sid) mv(e); });
      const wend = (e) => { if (e.pointerId === sid) { sid = null; touch.steer = 0; rim.style.transform = ''; wh.classList.remove('on', 'l', 'r'); apply(); } };
      wh.addEventListener('pointerup', wend); wh.addEventListener('pointercancel', wend);
      const hold = (id, key) => { const b = $(id); let pid = null;
        b.addEventListener('pointerdown', (e) => { pid = e.pointerId; touch[key] = 1; b.classList.add('on'); b.setPointerCapture(pid); apply(); e.preventDefault(); });
        const up = (e) => { if (e.pointerId !== pid) return; pid = null; touch[key] = 0; b.classList.remove('on'); apply(); };
        b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', (e) => e.preventDefault()); };
      hold('tgas', 'gas'); hold('tbrake', 'brake'); hold('tup', 'up'); hold('tdown', 'down');
      /* which vehicle the pedals belong to: labels + heli Up/Down; hidden on foot */
      let tmode = undefined;
      api.touchMode = (kind) => { if (kind === tmode) return; tmode = kind;
        body.classList.toggle('driving', !!kind); body.classList.toggle('flying', kind === 'heli');
        if (kind && PEDAL_LABELS[kind]) { $('tgas').querySelector('span').textContent = PEDAL_LABELS[kind][0];
          $('tbrake').querySelector('span').textContent = PEDAL_LABELS[kind][1]; }
        if (!kind) { touch.steer = touch.gas = touch.brake = touch.up = touch.down = 0; apply(); } };
    }
    $('hmap').onclick = h.map; $('map').onclick = h.mapTap; $('nx').onclick = h.open; $('minib').onclick = h.map;
  };
  return api;
}
