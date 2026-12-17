/* Mind Curator World — the parts every interior is furnished from: seats a person can sit on, tables, stairs he can climb,
   doors that open for him, and the studio's words drawn for a wall. Everything is added to a kit K (kit.js) in the place's own
   metres; each seat is also pushed to `seats` as [x, floor y, z, facing] so the controller can find it.
   Sizes follow the person: seat tops 0.44-0.47 m above the floor, risers no more than 0.18 m, treads no less than 0.28 m. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { metreUV, V, screen, roundSeg, calm, toneFor } from './kit.js?v=218';

export const FONT = (w, px) => w + ' ' + px + 'px "Helvetica Neue", Helvetica, Arial, sans-serif';

/* woven cloth for sofas and chairs (51st): one small shared weave, drawn once, laid over a fabric's own colour so upholstery
   stops reading as smooth plastic. UVs are in metres, so 9 repeats = a thread every 3 mm or so, seen as a soft grain. */
let _weave = null;
export function cloth(m) {
  if (!_weave) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#e4e2de'; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 4) for (let x = 0; x < 128; x += 4) { const o = ((x + y) / 4) & 1, n = ((x * 73 + y * 151) % 17) / 17; g.fillStyle = o ? 'rgba(255,255,255,' + (0.16 + n * 0.16) + ')' : 'rgba(30,30,30,' + (0.12 + n * 0.16) + ')'; g.fillRect(x, y, o ? 4 : 3, o ? 3 : 4); }
    for (let i = 0; i < 260; i++) { g.fillStyle = i % 3 ? 'rgba(255,255,255,0.18)' : 'rgba(20,20,20,0.2)'; g.fillRect((i * 197) % 128, (i * 89) % 128, 2, 1); }
    _weave = new THREE.CanvasTexture(c); _weave.colorSpace = THREE.SRGBColorSpace; _weave.wrapS = _weave.wrapT = THREE.RepeatWrapping; _weave.repeat.set(9, 9); _weave.anisotropy = 4; }
  m.map = _weave; m.roughness = 1; return m;
}

export function furniture(K, seats, keys = {}) {
  const k = Object.assign({ fabric: 'felt', base: 'black', wood: 'oak', leg: 'black', hide: 'felt' }, keys);
  /* what stands here that he could mean (a sofa, a table), kept beside the seats for whoever is with him to choose from: [kind, x, y, z, what]
     in the room's own metres, at the spot to stand by it */
  const TH = seats.things || (seats.things = []), thing = (kind, x, y, z, what) => { if (TH.length < 40) TH.push([kind, x, y, z, what]); };
  const put = (list, x, y, z, face) => { const m = new THREE.Matrix4().makeRotationY(face).setPosition(x, y, z); for (const [key, q] of list) { q.applyMatrix4(m); K.add(key, q); } };
  /* (an edge rounded by under 1.2 cm is a plain box: a chair leg was 588 triangles for a rounding nobody can see) */
  const rb = (w, h, d, px, py, pz, r) => { const rr = r ? Math.min(r, w / 2.01, h / 2.01, d / 2.01) : 0, m = metreUV(rr > 0.012 ? new RoundedBoxGeometry(w, h, d, roundSeg(rr), rr) : new THREE.BoxGeometry(w, h, d)); m.translate(px, py, pz); return m; };
  const at = (x, z, face, t, f = 0.02) => [x + Math.cos(face) * t + Math.sin(face) * f, z - Math.sin(face) * t + Math.cos(face) * f];
  return {
    /* an upholstered sofa l long; face: the way a sitter looks (0 = +z) */
    sofa(x, y, z, l, face = 0) { const g = []; thing('sofa', x + Math.sin(face) * 1.0, y, z + Math.cos(face) * 1.0, l > 2.2 ? 'a long sofa' : 'a sofa');
      if (k.fine) {   /* a made sofa: a slim frame on short oak legs, square arms, loose seat and back cushions with a seam between, two scatter cushions */
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.push([k.wood, rb(0.05, 0.13, 0.05, sx * (l / 2 - 0.09), 0.065, -0.02 + sz * 0.37)]);
        g.push([k.fabric, rb(l, 0.13, 0.88, 0, 0.195, -0.02, 0.025)], [k.fabric, rb(l - 0.3, 0.52, 0.13, 0, 0.5, -0.395, 0.03)]);
        for (const sx of [-1, 1]) g.push([k.fabric, rb(0.16, 0.4, 0.88, sx * (l / 2 - 0.08), 0.44, -0.02, 0.035)]);
        const n = Math.max(1, Math.round((l - 0.34) / 0.85)), cw = (l - 0.34) / n;
        for (let i = 0; i < n; i++) { const c = -(l - 0.34) / 2 + (i + 0.5) * cw; g.push([k.fabric, rb(cw - 0.016, 0.14, 0.66, c, 0.335, 0.075, 0.04)]); const bk = rb(cw - 0.03, 0.4, 0.15, 0, 0, 0, 0.055); bk.rotateX(-0.2); bk.translate(c, 0.63, -0.25); g.push([k.fabric, bk]); const p = at(x, z, face, c); seats.push([p[0], y, p[1], face, 0.03, 'sofa']); }   /* (a soft, low seat: whoever sits sinks 3 cm into it) */
        for (const sx of [-1, 1]) { const cu = rb(0.4, 0.4, 0.11, 0, 0, 0, 0.05); cu.rotateX(-0.3); cu.rotateY(sx * 0.5); cu.rotateZ(sx * 0.12); cu.translate(sx * (l / 2 - 0.36), 0.6, -0.13); g.push([k.accent || k.fabric, cu]); }
        put(g, x, y, z, face); return; }
      g.push([k.base, rb(l - 0.1, 0.1, 0.8, 0, 0.05, -0.02)], [k.fabric, rb(l, 0.2, 0.9, 0, 0.2, -0.02, 0.05)]); for (const sx of [-1, 1]) g.push([k.fabric, rb(0.2, 0.36, 0.9, sx * (l / 2 - 0.1), 0.46, -0.02, 0.07)]);
      const n = Math.max(1, Math.round((l - 0.4) / 0.85)), cw = (l - 0.4) / n;
      for (let i = 0; i < n; i++) { const c = -(l - 0.4) / 2 + (i + 0.5) * cw; g.push([k.fabric, rb(cw - 0.02, 0.16, 0.66, c, 0.36, 0.08, 0.06)]); const bk = rb(cw - 0.02, 0.5, 0.2, 0, 0, 0, 0.08); bk.rotateX(-0.16); bk.translate(c, 0.66, -0.36); g.push([k.fabric, bk]); const p = at(x, z, face, c); seats.push([p[0], y, p[1], face, 0, 'sofa']); }
      put(g, x, y, z, face); },
    /* an armchair */
    chair(x, y, z, face = 0) {
      if (k.fine) { const g = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.push([k.wood, rb(0.05, 0.13, 0.05, sx * 0.33, 0.065, sz * 0.33)]);
        g.push([k.fabric, rb(0.8, 0.13, 0.8, 0, 0.195, 0, 0.025)], [k.fabric, rb(0.56, 0.5, 0.12, 0, 0.49, -0.34, 0.03)], [k.fabric, rb(0.5, 0.14, 0.6, 0, 0.335, 0.07, 0.04)]);
        for (const sx of [-1, 1]) g.push([k.fabric, rb(0.14, 0.38, 0.8, sx * 0.33, 0.43, 0, 0.035)]);
        const bk = rb(0.49, 0.4, 0.14, 0, 0, 0, 0.055); bk.rotateX(-0.2); bk.translate(0, 0.63, -0.21); g.push([k.fabric, bk]); put(g, x, y, z, face); const p = at(x, z, face, 0, 0.04); seats.push([p[0], y, p[1], face, 0.03, 'armchair']); return; }
      const g = [[k.base, rb(0.7, 0.1, 0.7, 0, 0.05, 0)], [k.fabric, rb(0.78, 0.2, 0.8, 0, 0.2, 0, 0.05)], [k.fabric, rb(0.5, 0.16, 0.6, 0, 0.36, 0.06, 0.06)]]; for (const sx of [-1, 1]) g.push([k.fabric, rb(0.14, 0.34, 0.8, sx * 0.32, 0.45, 0, 0.06)]);
      const bk = rb(0.5, 0.5, 0.18, 0, 0, 0, 0.07); bk.rotateX(-0.16); bk.translate(0, 0.66, -0.3); g.push([k.fabric, bk]); put(g, x, y, z, face); const p = at(x, z, face, 0, 0.04); seats.push([p[0], y, p[1], face, 0, 'armchair']); },
    /* a slab bench on two blade legs, l long, sat on from the side `face` looks to */
    bench(x, y, z, l, face = 0) { const g = [[k.wood, rb(l, 0.07, 0.56, 0, 0.425, 0, 0.02)]]; for (const t of [-l / 2 + 0.35, l / 2 - 0.35]) g.push([k.leg, rb(0.05, 0.39, 0.46, t, 0.195, 0)]); put(g, x, y, z, face);
      const n = Math.max(1, Math.floor((l - 0.4) / 0.9)); for (let i = 0; i < n; i++) { const p = at(x, z, face, (i - (n - 1) / 2) * 0.9, 0); seats.push([p[0], y, p[1], face, 0, 'bench']); } },
    /* a round stool on a steel stem */
    stool(x, y, z, face = 0) { const L = (pts, key, seg = 28) => { const g = new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg); g.translate(x, y, z); K.add(key, g); };
      L([[0.001, 0.4], [0.165, 0.4], [0.188, 0.408], [0.198, 0.426], [0.198, 0.446], [0.186, 0.464], [0.15, 0.472], [0.001, 0.474]], k.hide);            /* a padded seat with a rolled edge */
      L([[0.001, 0.37], [0.075, 0.372], [0.085, 0.385], [0.16, 0.398], [0.001, 0.4]], k.leg, 20);                                                   /* the pan under it */
      L([[0.001, 0], [0.19, 0], [0.2, 0.008], [0.192, 0.018], [0.09, 0.03], [0.04, 0.06], [0.03, 0.09], [0.027, 0.37], [0.001, 0.37]], k.leg, 24);    /* a trumpet foot running into the stem */
      seats.push([x, y, z, face, 0, 'stool']); },
    /* a dining chair: seat, four legs, a back */
    seat(x, y, z, face = 0) { const g = [[k.wood, rb(0.41, 0.055, 0.41, 0, 0.405, 0)], [k.hide, rb(0.45, 0.05, 0.45, 0, 0.455, 0.005, 0.022)]];   /* the frame under the seat, and a pad on it */
      for (const sx of [-1, 1]) { g.push([k.leg, rb(0.038, 0.4, 0.038, sx * 0.185, 0.2, 0.185, 0.006)], [k.leg, rb(0.038, 0.44, 0.038, sx * 0.185, 0.22, -0.185, 0.006)], [k.leg, rb(0.02, 0.022, 0.34, sx * 0.185, 0.16, 0, 0.004)]);
        const post = rb(0.036, 0.47, 0.034, 0, 0, 0, 0.006); post.rotateX(-0.15); post.translate(sx * 0.185, 0.665, -0.222); g.push([k.leg, post]); }
      for (const [h, yy, zz, w] of [[0.15, 0.8, -0.243, 0.4], [0.045, 0.62, -0.214, 0.34]]) { const r = rb(w, h, 0.024, 0, 0, 0, 0.01); r.rotateX(-0.15); r.translate(0, yy, zz); g.push([k.wood, r]); }
      put(g, x, y, z, face); seats.push([x, y, z, face, 0, 'chair']); },
    /* a low table, and a table at working height on blade legs */
    low(x, y, z, w, d) { thing('low_table', x, y, z + d / 2 + 0.45, 'a low table'); K.rbox(k.wood, w, 0.05, d, x, y + 0.36, z, 0.02); K.box(k.leg, Math.max(0.1, w - 0.3), 0.33, 0.05, x, y + 0.17, z); },
    table(x, y, z, w, d, h = 0.74) { thing(h > 0.95 ? 'counter' : 'table', x + (w >= d ? 0 : w / 2 + 0.5), y, z + (w >= d ? d / 2 + 0.5 : 0), h > 0.95 ? 'a standing-height counter' : w > 2 || d > 2 ? 'a long table' : 'a table'); K.rbox(k.wood, w, 0.05, d, x, y + h - 0.025, z, 0.02); const ax = w >= d; for (const t of [-1, 1]) K.box(k.leg, ax ? 0.05 : w - 0.3, h - 0.05, ax ? d - 0.3 : 0.05, x + (ax ? t * (w / 2 - 0.3) : 0), y + (h - 0.05) / 2, z + (ax ? 0 : t * (d / 2 - 0.3))); },
    /* a straight flight from a (foot, at the first riser) to b (the edge of the upper floor), w wide, running along x or z. Treads of
       `tread` on two steel strings; rail: -1, 0, 1 = a balustrade on the left, none, the right (seen going up), 2 = both */
    stair(a, b, w, o = {}) { const tr = o.tread || k.wood, sk = o.steel || k.leg, dy = b.y - a.y, n = Math.max(2, Math.ceil(dy / 0.175)), rise = dy / n, ax = Math.abs(b.x - a.x) > Math.abs(b.z - a.z), run = ax ? b.x - a.x : b.z - a.z, go = run / (n - 1), s = Math.sign(run);
      for (let i = 1; i < n; i++) { const t = (i - 0.5) * go, y = a.y + i * rise; K.box(tr, ax ? Math.abs(go) + 0.03 : w - 0.1, 0.05, ax ? w - 0.1 : Math.abs(go) + 0.03, a.x + (ax ? t : 0), y - 0.025, a.z + (ax ? 0 : t), ax ? 'z' : 'x'); if (!o.open) K.box(sk, ax ? 0.012 : w - 0.16, rise - 0.05, ax ? w - 0.16 : 0.012, a.x + (ax ? t + go / 2 - s * 0.01 : 0), y - 0.05 - (rise - 0.05) / 2, a.z + (ax ? 0 : t + go / 2 - s * 0.01)); }
      const side = (q) => (ax ? [0, q * w / 2] : [q * w / 2, 0]);
      for (const q of [-1, 1]) { const d = side(q * 0.96); K.bar(sk, V(a.x + d[0], a.y - 0.17, a.z + d[1]), V(b.x + d[0], b.y - 0.17, b.z + d[1]), 0.06, 0.32); }
      const rl = o.rail == null ? 2 : o.rail, left = ax ? -s : s;   /* which side is the climber's left */
      for (const q of [-1, 1]) { const isLeft = q === left; if (!(rl === 2 || (rl === -1 && isLeft) || (rl === 1 && !isLeft))) continue; const d = side(q * 0.96); K.rail(V(a.x + d[0], a.y, a.z + d[1]), V(b.x + d[0], b.y, b.z + d[1]), 1.02, sk); }
      return { n, rise, go: Math.abs(go) }; }
  };
}

/* a pair of glazed doors that swing inwards for whoever walks up. Built straight into group G (not the kit) because they move.
   o: { x, y, z: the middle of the threshold, w, h, ry: turn of the doorway (0 = the door looks along +z), frame: material, glass: material }
   returns { tick(dt, who, onFoot) } — call it from the place's tick with who in world metres */
export function swingDoors(G, o) {
  const root = new THREE.Group(); root.position.set(o.x, o.y, o.z); root.rotation.y = o.ry || 0; root.userData.ghost = true; G.add(root);
  const lw = o.w / 2, leaves = [];
  for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * lw, 0, 0); root.add(piv);
    const fr = []; const b = (w, h, d, x, y) => { const g = metreUV(new THREE.BoxGeometry(w, h, d)); g.translate(x, y, 0); fr.push(g); };
    b(0.07, o.h, 0.05, -s * 0.035, o.h / 2); b(0.07, o.h, 0.05, -s * (lw - 0.035), o.h / 2); b(lw, 0.08, 0.05, -s * lw / 2, o.h - 0.04); b(lw, 0.16, 0.05, -s * lw / 2, 0.08);
    const samePull = !o.pull || o.pull === o.frame; if (samePull) { const g = metreUV(new THREE.BoxGeometry(0.025, 0.5, 0.06)); g.translate(-s * (lw - 0.1), 1.05, 0.05); fr.push(g); }   /* the pull is of the frame's metal: drawn with it */
    const pos = []; for (const g of fr) pos.push(...(g.index ? g.toNonIndexed() : g).attributes.position.array); const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.computeVertexNormals(); metreUV(fg);
    const fm = new THREE.Mesh(fg, o.frame); fm.castShadow = true; piv.add(fm);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(lw - 0.12, o.h - 0.26), o.glass); gl.position.set(-s * lw / 2, o.h / 2 + 0.04, 0); gl.renderOrder = 3; piv.add(gl);
    if (!samePull) { const pull = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.5, 0.06), o.pull); pull.position.set(-s * (lw - 0.1), 1.05, 0.05); piv.add(pull); }
    leaves.push([piv, s]); }
  let open = 0; const p = new THREE.Vector3();
  return { root, tick(dt, who, onFoot) { root.getWorldPosition(p); const near = onFoot && Math.hypot(who.x - p.x, who.z - p.z) < 3.4 && Math.abs((who.y || 0) - p.y) < 2.5; open += ((near ? 1 : 0) - open) * Math.min(1, dt * 4); const e = open * open * (3 - 2 * open); for (const [piv, s] of leaves) piv.rotation.y = s * e * 1.45; } };
}


/* ---- screen design language: Sample D bright minimal (Jai's pick), toned per
   building so the screen suits its background. White premium face, huge black
   title, orange rule/buttons, clean cards. board()/note() are proper screens. ---- */
function panel(g, W, H, T) {
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, T.card); bg.addColorStop(0.55, T.bg); bg.addColorStop(1, T.bg);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
}
function card(g, x, y, w, h, T, u) {
  g.save(); g.shadowColor = 'rgba(20,16,10,0.14)'; g.shadowBlur = 2.6 * u; g.shadowOffsetY = u;
  g.fillStyle = T.card; g.beginPath(); g.roundRect(x, y, w, h, 2.6 * u); g.fill(); g.restore();
  g.strokeStyle = T.line; g.lineWidth = Math.max(1, u * 0.25);
  g.beginPath(); g.roundRect(x, y, w, h, 2.6 * u); g.stroke();
}
function pill(g, x, cy, label, T, u, filled) {
  g.font = FONT(700, 4.3 * u); const w = g.measureText(label).width + 10 * u, h = 9 * u;
  if (filled) { g.fillStyle = T.accent; g.beginPath(); g.roundRect(x, cy - h / 2, w, h, h / 2); g.fill(); g.fillStyle = '#ffffff'; }
  else { g.strokeStyle = T.line; g.lineWidth = Math.max(1.2, u * 0.3); g.beginPath(); g.roundRect(x, cy - h / 2, w, h, h / 2); g.stroke(); g.fillStyle = T.ink; }
  g.textBaseline = 'middle'; g.fillText(label, x + 5 * u, cy + 1); g.textBaseline = 'alphabetic';
  return w;
}
function wrapLines(g, t, mw, max) {
  const out = []; let line = '';
  for (const wd of String(t || '').split(' ')) { const tt = line ? line + ' ' + wd : wd;
    if (g.measureText(tt).width > mw && line) { out.push(line); line = wd; if (out.length >= max) return out; } else line = tt; }
  if (line && out.length < max) out.push(line); return out;
}
/* kicker with orange dot, huge title, orange rule: the Sample D header.
   Returns y below the rule. */
function header(g, x, xw, u, T, kick, title, sub) {
  let y = 15 * u;
  g.fillStyle = T.accent; g.beginPath(); g.arc(x + 1.1 * u, y - 1.6 * u, 1.1 * u, 0, 7); g.fill();
  g.font = FONT(700, 4.4 * u); g.fillStyle = T.dim; g.fillText(kick, x + 4 * u, y, xw - 4 * u); y += 5 * u;
  let ts = 17 * u; g.font = FONT(700, ts);
  while (g.measureText(title).width > xw && ts > 7 * u) { ts *= 0.92; g.font = FONT(700, ts); }
  g.fillStyle = T.ink; y += ts * 0.92; g.fillText(title, x - 0.4 * u, y, xw); y += 4.5 * u;
  if (sub) { g.font = FONT(500, 5.4 * u); g.fillStyle = T.dim;
    for (const ln of wrapLines(g, sub, xw, 2)) { y += 7 * u; g.fillText(ln, x, y, xw); } y += 2 * u; }
  y += 3.5 * u; g.fillStyle = T.accent; g.fillRect(x, y, xw * 0.3, Math.max(2, u * 0.7));
  g.fillStyle = T.line; g.fillRect(x + xw * 0.3, y, xw * 0.7, Math.max(1.2, u * 0.3));
  return y + 6 * u;
}
function statCards(g, x, y, w, u, stats, T) {
  const gap = 3 * u, cw = (w - gap * (stats.length - 1)) / stats.length, ch = 20 * u;
  stats.forEach(([num, label], i) => { const sx = x + i * (cw + gap); card(g, sx, y, cw, ch, T, u);
    g.fillStyle = T.accent; g.beginPath(); g.arc(sx + 4.6 * u, y + 5.4 * u, 1.15 * u, 0, 7); g.fill();
    g.fillStyle = T.ink; g.font = FONT(700, 10 * u); g.fillText(num, sx + 4 * u, y + 14.6 * u, cw - 7 * u);
    g.fillStyle = T.dim; g.font = FONT(600, 3.5 * u); g.fillText(label.toUpperCase(), sx + 4.2 * u, y + 18.2 * u, cw - 7 * u); });
  return y + ch;
}

/* a wall screen of the studio's own words. kind: 'step' (one of MC.STEPS by index i), 'packages', 'contact', 'facts'. w x h metres. */
export function board(env, kind, w, h, o = {}) {
  const MC = window.MC || {}, C = MC.CONFIG || {}, steps = MC.STEPS || [], sites = (MC.WORK || []).length || 39;
  const slug = o.tone || (kind === 'step' ? (steps[o.i] || {}).slug : kind === 'facts' ? 'studio' : kind);
  const T = toneFor(slug);
  return screen(env, w, h, (g, W, H) => { const u = Math.min(H, W * 0.82) / 100;
    panel(g, W, H, T); g.textBaseline = 'alphabetic';
    const x = Math.max(6.5 * u, W * 0.055), xw = W - 2 * x;
    if (kind === 'step') { const s = steps[o.i] || {}, i = o.i || 0;
      let y = header(g, x, xw, u, T, 'STEP ' + String(i + 1).padStart(2, '0') + ' / ' + steps.length + (s.nick ? '  \u00b7  ' + s.nick.toUpperCase() : ''), (s.name || '').toUpperCase(), s.full || '');
      const about = (s.about || []).filter(Boolean);
      if (about.length && y < H - 48 * u) { const ch = Math.min(30 * u, H - 46 * u - y);
        if (ch > 13 * u) { card(g, x, y, xw, ch, T, u); g.font = FONT(500, 5.2 * u); g.fillStyle = T.ink;
          let ty = y + 8.5 * u; for (const a of about) { for (const ln of wrapLines(g, a, xw - 9 * u, 2)) { if (ty > y + ch - 3 * u) break; g.fillText(ln, x + 4.5 * u, ty, xw - 9 * u); ty += 7 * u; } ty += 1.5 * u; }
          y += ch + 4 * u; } }
      if (y < H - 34 * u) y = statCards(g, x, y, xw, u,
        [[String(sites), 'live websites'], [String(steps.length), 'steps'], [String((MC.DOCS || []).length || 4), 'documents']], T) + 5 * u;
      let cx = x; const cy = Math.min(H - 8 * u, y + 4.5 * u);
      cx += pill(g, cx, cy, 'Step ' + (i + 1) + ' of ' + steps.length + ' \u2192', T, u, true) + 3 * u;
      for (const c of (s.stops || []).slice(0, 3)) { g.font = FONT(700, 4.3 * u);
        if (cx + g.measureText(c).width + 10 * u > W - x) break; cx += pill(g, cx, cy, c, T, u, false) + 3 * u; } }
    else if (kind === 'packages') { const pk = MC.PACKAGES || [];
      let y = header(g, x, xw, u, T, 'PACKAGES  \u00b7  FREE SAMPLE FIRST', 'PICK YOUR BUILD', '');
      const rh = (H - y - 6 * u) / Math.max(1, pk.length);
      pk.forEach((p, i) => { const ry = y + i * rh; card(g, x, ry, xw, rh - 2.4 * u, T, u);
        g.fillStyle = T.accent; g.font = FONT(700, Math.min(9 * u, rh * 0.42)); g.fillText(String(i + 1).padStart(2, '0'), x + 4 * u, ry + rh * 0.6);
        g.fillStyle = T.ink; g.font = FONT(700, Math.min(7.5 * u, rh * 0.34)); g.fillText(p.name, x + 15 * u, ry + rh * 0.44, xw * 0.52);
        g.fillStyle = T.dim; g.font = FONT(500, Math.min(4.4 * u, rh * 0.2)); g.fillText([p.sub, p.l, p.r].filter(Boolean).join('  \u00b7  '), x + 15 * u, ry + rh * 0.74, xw * 0.6);
        const price = C.SHOW_PRICES && p.inr ? p.inr : (p.quote || '');
        if (price) { g.font = FONT(700, 4.3 * u); const pw = g.measureText(price).width + 10 * u;
          pill(g, x + xw - pw - 3.5 * u, ry + (rh - 2.4 * u) / 2, price, T, u, true); } }); }
    else if (kind === 'contact') {
      let y = header(g, x, xw, u, T, 'START WITH A FREE SAMPLE', 'TALK TO THE STUDIO', '');
      for (const [kk, v] of [['WhatsApp', C.PHONE_LABEL], ['Email', C.EMAIL], ['Instagram', C.INSTAGRAM ? '@' + C.INSTAGRAM : '']]) { if (!v || y > H - 40 * u) continue;
        card(g, x, y, xw, 15 * u, T, u);
        g.fillStyle = T.accent; g.beginPath(); g.arc(x + 5.5 * u, y + 7.5 * u, 1.5 * u, 0, 7); g.fill();
        g.fillStyle = T.dim; g.font = FONT(700, 3.6 * u); g.fillText(kk.toUpperCase(), x + 10 * u, y + 6 * u);
        g.fillStyle = T.ink; g.font = FONT(700, 6.2 * u); g.fillText(v, x + 10 * u, y + 12.4 * u, xw - 14 * u); y += 18 * u; }
      if (y < H - 26 * u) statCards(g, x, y + 2 * u, xw, u,
        [[String(sites), 'live websites'], ['0', 'paid upfront'], ['7-day', 'handover support']], T); }
    else { const f = (MC.FACTS || []).slice(o.from || 0, (o.from || 0) + (o.n || 6));
      let y = header(g, x, xw, u, T, 'MIND CURATOR STUDIO  \u00b7  HYDERABAD', 'STUDIO FACTS', '');
      const rh = (H - y - 6 * u) / Math.max(1, f.length);
      f.forEach((t, i) => { const ry = y + i * rh; card(g, x, ry, xw, rh - 2.2 * u, T, u);
        g.fillStyle = T.accent; g.font = FONT(700, Math.min(8 * u, rh * 0.4));
        g.fillText(String((o.from || 0) + i + 1).padStart(2, '0'), x + 4 * u, ry + rh * 0.62);
        g.fillStyle = T.ink; g.font = FONT(500, Math.min(5.4 * u, rh * 0.3));
        let ty = ry + rh * 0.4; for (const ln of wrapLines(g, t, xw - 20 * u, 2)) { g.fillText(ln, x + 15 * u, ty, xw - 20 * u); ty += Math.min(7 * u, rh * 0.36); } }); }
  }, { px: o.px || 1600, glow: o.glow == null ? 0.64 : o.glow, tone: slug });
}

/* a house plant in a pot: a rosette of stalked leaves, the inner ones upright, the outer ones arching over; (x, y, z) is the middle of the pot's rim */
export function potPlant(K, x, y, z, s, seed, n = 15) {
  let q = seed * 7919 + 13; const R = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; };
  K.cyl('soil', 0.27 * s, 0.27 * s, 0.004, x, y - 0.006, z, 14);
  for (let i = 0; i < n; i++) { const f = i / (n - 1), tilt = 0.12 + f * 1.05 + (R() - 0.5) * 0.2, yaw = i * 2.39996 + R() * 0.5, L = s * (0.55 - f * 0.22 + R() * 0.12), lw = s * (0.2 + R() * 0.07), ll = s * (0.38 + R() * 0.14);
    const st = new THREE.CylinderGeometry(0.02 * s, 0.028 * s, L, 5); st.translate(0, L / 2, 0);
    /* a leaf: a thin blade, pointed at the tip and drawn in at the stalk, folded a little along a sunk midrib, its edges
       lifted and gently waved, the whole of it arching over and twisting a little: no two alike */
    const lf = new THREE.SphereGeometry(1, 14, 12); lf.scale(lw, ll, 0.006 * s + 0.002);
    { const p = lf.attributes.position, tw = (R() - 0.5) * 0.5, wv = 0.012 * s * (0.5 + R()), ph = R() * 6, arch = 0.1 + R() * 0.1;
      for (let j = 0; j < p.count; j++) { const u = p.getY(j) / ll, v = p.getX(j) / lw, av = Math.abs(v);
        let px = p.getX(j) * (1 - 0.42 * Math.max(0, u) - 0.25 * Math.max(0, -u) * Math.max(0, -u)), pz = p.getZ(j);
        pz += 0.13 * s * av * (0.55 + 0.45 * av) - 0.014 * s * Math.exp(-(v * v) / 0.012) + wv * av * Math.sin(u * 5 + ph) - arch * s * (u + 1) * (u + 1);
        const c = Math.cos(tw * (u + 1) * 0.5), sn = Math.sin(tw * (u + 1) * 0.5); p.setX(j, px * c - pz * sn); p.setZ(j, px * sn + pz * c); }
      lf.computeVertexNormals(); }
    lf.translate(0, ll * 0.9, 0); lf.rotateX(-(0.25 + f * 0.5 + R() * 0.2)); lf.translate(0, L, 0);
    for (const g of [st, lf]) { g.rotateX(-tilt); g.rotateY(yaw); g.translate(x + (R() - 0.5) * 0.02 * s, y - 0.01, z + (R() - 0.5) * 0.02 * s); }
    K.add('plant', st); K.add(!K.has || !K.has('plant3') ? (i % 3 === 1 ? 'plant2' : 'plant') : ['plant', 'plant2', 'plant3', 'plant', 'plant3'][(i + seed) % 5], lf); }
}
/* a plant standing on the floor in a tall pot of key k: (x, y, z) is the floor under it, h the height of the pot, s the spread of the leaves */
export function floorPlant(K, x, y, z, h = 0.42, s = 0.62, seed = 1, k = 'pot') { K.cyl(k, 0.17, 0.12, h, x, y + h / 2, z, 20); K.cyl(k, 0.185, 0.185, 0.02, x, y + h - 0.01, z, 20); potPlant(K, x, y + h + 0.005, z, s, seed, 19); }
/* a flat-woven rug drawn here: a field of fine weft lines, a darker border, one thin stripe inside it. Returns a material for
   rugPlane; mk keeps it for the room to throw away. */
export function wovenMat(env, mk, field = '#8d8a84', border = '#5a5650', stripe = '#cfc8b8', glow = 0) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); g.fillStyle = field; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 3) { g.fillStyle = y % 6 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.09)'; g.fillRect(0, y, 512, 2); }
  for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.03)'; g.fillRect((i * 193) % 512, (i * 71) % 512, 1, 3); }
  g.fillStyle = border; g.fillRect(0, 0, 512, 22); g.fillRect(0, 490, 512, 22); g.fillRect(0, 0, 22, 512); g.fillRect(490, 0, 22, 512);
  g.fillStyle = stripe; g.fillRect(32, 32, 448, 3); g.fillRect(32, 477, 448, 3); g.fillRect(32, 32, 3, 448); g.fillRect(477, 32, 3, 448);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso || 4;
  const m = mk(new THREE.MeshStandardMaterial({ map: t, roughness: 1, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glow })); m.userData.tex = t; return m; }
/* lay it: w along x, d along z, its top at y */
export function rugPlane(K, k, x, y, z, w, d) { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); g.translate(x, y + 0.012, z); K.add(k, g); }
/* a sideboard against a wall: a long oak case on a recessed plinth, doors with shadow gaps; face: the way its doors look. Its top is at y + 0.72 */
export function sideboard(K, k, x, y, z, w, face = 0, d = 0.45) { const ax = Math.abs(Math.sin(face)) > 0.5, n = Math.max(2, Math.round(w / 0.62)), dw = w / n, B = (kk, lw, h, dd, t, yy, f) => { const c = Math.cos(face), sn = Math.sin(face); K.box(kk, ax ? dd : lw, h, ax ? lw : dd, x + c * t + sn * f, y + yy, z - sn * t + c * f, ax ? 'z' : 'x'); };
  B('gap', w - 0.1, 0.08, d - 0.08, 0, 0.04, 0); B(k, w, 0.6, d, 0, 0.39, 0); B(k, w + 0.03, 0.03, d + 0.03, 0, 0.705, 0);
  for (let i = 0; i < n; i++) { B(k, dw - 0.012, 0.57, 0.02, -w / 2 + dw * (i + 0.5), 0.39, d / 2 + 0.004); B('steel', 0.012, 0.16, 0.012, -w / 2 + dw * (i + 0.5) + (i % 2 ? -1 : 1) * (dw / 2 - 0.05), 0.5, d / 2 + 0.02); } }
/* a table lamp: a turned base, a drum shade lit from within; (x, y, z) is where it stands */
/* the wall over a work desk: a cork pinboard in a slim frame with a few sheets pinned to it, and (o.shelf) a short shelf above
   with a stack of books and a box file. x, z: on the wall; y: the floor; ry: the way the wall looks into the room (as framed()).
   o: { w, h: the board, at: its middle above the floor, frame, cork, wood: material keys, shelf: metres above the floor or 0 } */
export function workWall(K, L, x, y, z, ry, o = {}) {
  const nx = Math.sin(ry), nz = Math.cos(ry), ax = Math.cos(ry), az = -Math.sin(ry), alongX = Math.abs(nz) > 0.5, w = o.w || 0.9, h = o.h || 0.6, at = o.at || 1.45, fr = o.frame || 'steel', ck = o.cork || 'cork', wd = o.wood || 'birch';
  const B = (k, a, hh, d, u, v, n, g) => K.box(k, alongX ? a : d, hh, alongX ? d : a, x + ax * u + nx * n, y + v, z + az * u + nz * n, g);
  B(fr, w + 0.05, h + 0.05, 0.024, 0, at, 0.012); B(ck, w, h, 0.02, 0, at, 0.02);
  const sheets = [[-0.3, 0.1, 0.15, 0.21, 'paper'], [-0.1, -0.06, 0.21, 0.15, 'paper'], [0.13, 0.11, 0.15, 0.21, 'paper'], [0.32, -0.08, 0.13, 0.18, 'paper'], [0.3, 0.17, 0.1, 0.07, 'gap'], [-0.33, -0.17, 0.12, 0.08, 'paper']];
  for (const [u, v, sw, sh, k] of sheets) B(k, sw * w / 0.9, sh * h / 0.6, 0.004, u * w / 0.9, at + v * h / 0.6, 0.032);
  if (o.shelf) { const sy = o.shelf; B(wd, w + 0.1, 0.03, 0.2, 0, sy, 0.1, alongX ? 'x' : 'z'); for (const u of [-w / 2 + 0.06, w / 2 - 0.06]) B(fr, 0.02, 0.12, 0.16, u, sy - 0.075, 0.08);
    L.books(x + ax * (-w / 4) + nx * 0.1, y + sy + 0.015, z + az * (-w / 4) + nz * 0.1, 4, 7); B('gap', 0.08, 0.26, 0.18, w / 4, sy + 0.145, 0.1); B('paper', 0.08, 0.24, 0.18, w / 4 + 0.085, sy + 0.135, 0.1); }
}
export function tableLamp(K, x, y, z, k = 'steel') { K.cyl(k, 0.06, 0.07, 0.02, x, y + 0.01, z, 16); K.cyl(k, 0.012, 0.012, 0.26, x, y + 0.15, z, 8); K.cyl('shade', 0.085, 0.11, 0.16, x, y + 0.34, z, 20); K.cyl('lamp', 0.07, 0.07, 0.004, x, y + 0.262, z, 14); }
/* a floor lamp: a thin stem on a disc, a drum shade */
export function floorLamp(K, x, y, z, k = 'steel') { K.cyl(k, 0.15, 0.15, 0.02, x, y + 0.01, z, 18); K.cyl(k, 0.012, 0.012, 1.45, x, y + 0.74, z, 8); K.cyl('shade', 0.13, 0.17, 0.26, x, y + 1.56, z, 24); K.cyl('lamp', 0.11, 0.11, 0.004, x, y + 1.432, z, 16); }
/* a glass carafe of water and n tumblers on a small tray */
export function carafe(K, x, y, z, n = 4) { K.box('steel', 0.42, 0.012, 0.26, x, y + 0.006, z); K.cyl('glassClear', 0.04, 0.05, 0.2, x - 0.12, y + 0.112, z, 16); K.cyl('glassClear', 0.022, 0.03, 0.06, x - 0.12, y + 0.24, z, 12);
  for (let i = 0; i < n; i++) K.cyl('glassClear', 0.03, 0.026, 0.085, x + 0.0 + (i % 2) * 0.09, y + 0.055, z - 0.06 + (i >> 1) * 0.11, 12); }
/* ---------- what every furnished room shares ---------- */
/* the materials rooms are made from, on top of the shared library. extra({ std, tint, mk, M0 }) may add more; everything made is kept in `own` to be thrown away with the room */
/* a material for a room the sun cannot reach: it takes the room's own light and none from the sun, so no ragged patch of
   daylight can leak through a wall at the edge of the sun's shadow */
export function noSun(m) { if (!m || !m.isMeshStandardMaterial || m.userData.noSun) return m; m.userData.noSun = true; const base = m.userData.calm ? m.onBeforeCompile : null, key = m.userData.calm ? '-calm' + m.userData.calm : '';
  m.onBeforeCompile = (sh, r) => { if (base) base(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= 0.0;')); };
  m.customProgramCacheKey = () => 'nosun' + key; m.needsUpdate = true; return m; }

export function roomMats(M0, extra) {
  const own = [], mk = (m) => { own.push(m); return m; }, std = (o) => mk(new THREE.MeshStandardMaterial(o));
  const woods = [M0.oak, M0.cedar, M0.deck, M0.timber], tint = (m, c, e, q) => { const k = m.clone(); k.color.set(c); if (e != null) k.envMapIntensity = e; Object.assign(k, q || {}); if (woods.includes(m)) calm(k); return mk(k); };
  const M = Object.assign({}, M0, {
    ply: tint(M0.oak, 0x8f9a9c, 0.3), birch: tint(M0.oak, 0xb4c0c4, 0.3), top: tint(M0.granite, 0x3a3b3e, 0.5, { roughness: 0.35, roughnessMap: null }),
    felt: cloth(std({ color: 0x5d6064, roughness: 0.96 })), hide: std({ color: 0x7a6250, roughness: 0.72 }), rug: std({ color: 0x4c4a47, roughness: 1 }), rugL: std({ color: 0x6a6660, roughness: 1 }),
    steel: tint(M0.black, 0x17181b, 0.25), gap: std({ color: 0x0c0c0d, roughness: 1 }), cup: std({ color: 0xe9e6df, roughness: 0.5 }), paper: std({ color: 0xe6e2d8, roughness: 0.8 }), cork: std({ color: 0x9a7650, roughness: 0.96 }),
    shade: std({ color: 0x1a1a1b, emissive: 0xffd2a0, emissiveIntensity: 0.5, roughness: 0.6 }), plant: std({ color: 0x2f5a2c, roughness: 0.66, envMapIntensity: 0.35 }), plant2: std({ color: 0x4f7d38, roughness: 0.62, envMapIntensity: 0.35 }), plant3: std({ color: 0x3f6b2a, roughness: 0.7, envMapIntensity: 0.3 }), pot: std({ color: 0xb9735a, roughness: 0.85 }), lamp: mk(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 1.9, 1.4) }))
  });
  if (extra) Object.assign(M, extra({ std, tint, mk, M0 }));
  M.steelC = M.steel;   /* the same steel, for what hangs from a ceiling (see fittings) */
  return { M, own, std, tint, mk };
}
/* light and pictures: things hung on walls, pendants, spots, and the soft pools their light leaves. K needs 'steel', 'shade', 'lamp', 'gap'. */
export function fittings(env, K, G, mk) {
  const PI = Math.PI;
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,214,170,1)'); r.addColorStop(0.5, 'rgba(255,200,150,0.35)'); r.addColorStop(1, 'rgba(255,190,140,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const glowM = mk(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.2, toneMapped: false }));
  const lights = new THREE.Group(); lights.userData.ghost = true; lights.userData.fuse = true;   /* its pools and washes are one mesh once the room stands (js/places.js) */ G.add(lights);
  /* what hangs from a ceiling is not in anyone's way, and must not be read as furniture: a thing to walk round is taken as solid for a metre and a half
     above it, which from a ceiling reaches up through the slab and stood as an unseen block on the floor above (Go-Live floor 8, ahead of the lift) */
  const CK = K.has('steelC') ? 'steelC' : 'steel';
  const hang = (s, x, y, z, ry) => { s.position.set(x, y, z); s.rotation.y = ry || 0; s.userData.ghost = true; G.add(s); return s; };
  return {
    hang,
    /* a picture on a wall in a thin black frame; ry: the way it faces */
    framed(s, w, h, x, y, z, ry = 0, k = 'steel') { const nx = Math.sin(ry), nz = Math.cos(ry); hang(s, x + nx * 0.045, y, z + nz * 0.045, ry);   /* screen 25 mm proud of the frame's face (was 10): at grazing angles the two flickered against each other */ Math.abs(nz) > 0.5 ? K.box(k, w + 0.08, h + 0.08, 0.04, x, y, z) : K.box(k, 0.04, h + 0.08, w + 0.08, x, y, z); return s; },
    pool(x, y, z, w, d) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), glowM); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.renderOrder = 2; lights.add(m); },
    wash(x, y, z, w, h, ry) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glowM); m.rotation.y = ry || 0; m.position.set(x, y, z); m.renderOrder = 2; lights.add(m); },
    /* a pendant: a spun shade on a cord with a lit disc inside */
    pendant(x, yTop, z, drop, r = 0.17) { K.cyl(CK, 0.006, 0.006, drop, x, yTop - drop / 2, z, 6); K.cyl('shade', 0.05, r, 0.2, x, yTop - drop - 0.1, z, 24); K.cyl('lamp', r * 0.8, r * 0.8, 0.01, x, yTop - drop - 0.195, z, 20); },
    /* a spot on a ceiling track */
    spot(x, y, z) { K.cyl(CK, 0.045, 0.045, 0.14, x, y - 0.1, z, 14); K.cyl('lamp', 0.036, 0.036, 0.01, x, y - 0.172, z, 12); },
    /* words on a wall */
    text(w, h, draw, o) { return screen(env, w, h, draw, Object.assign({ px: 1200, glow: 0.7 }, o || {})); },
    /* a wall of boards with shadow gaps on the plane z (facing +z, or -z with flip) between x0 and x1 */
    panelled(k, x0, x1, ya, yb, z, pw = 1.05, flip = 1) { const n = Math.max(1, Math.round((x1 - x0) / pw)), w = (x1 - x0) / n; K.box('gap', x1 - x0, yb - ya, 0.01, (x0 + x1) / 2, (ya + yb) / 2, z); for (let i = 0; i < n; i++) K.box(k, w - 0.014, yb - ya - 0.014, 0.03, x0 + w * (i + 0.5), (ya + yb) / 2, z + flip * 0.018, 'y'); },
    /* the same on a wall that runs along z, at x (facing +x, or -x with flip) */
    panelledZ(k, z0, z1, ya, yb, x, pw = 1.05, flip = 1) { const n = Math.max(1, Math.round((z1 - z0) / pw)), w = (z1 - z0) / n; K.box('gap', 0.01, yb - ya, z1 - z0, x, (ya + yb) / 2, (z0 + z1) / 2); for (let i = 0; i < n; i++) K.box(k, 0.03, yb - ya - 0.014, w - 0.014, x + flip * 0.018, (ya + yb) / 2, z0 + w * (i + 0.5), 'y'); },
    /* a stack of books lying on a table */
    books(x, y, z, n = 3, seed = 1) { let h = 0; for (let i = 0; i < n; i++) { const t = 0.025 + ((seed * 7 + i * 3) % 4) * 0.008, w = 0.3 - ((seed + i) % 3) * 0.03; K.box(i % 2 ? 'gap' : 'paper', w, t, w * 0.72, x + ((i * 5 + seed) % 3 - 1) * 0.012, y + h + t / 2, z); h += t; } return h; },
    dispose() { glowTex.dispose(); }
  };
}
/* everything in a room's kit is furniture and fittings: walked round, never stood on; rugs and lamps are not in the way at all */
export function settle(K, G, ghost = /^(lamp|rug|rugL|shade|weave)$/) { const out = K.done(G); for (const m of out) { m.castShadow = false; m.receiveShadow = false; if (ghost.test(m.userData.k) || /^(plant|plant2|plant3|soil|steelC)$/.test(m.userData.k) /* leaves are brushed past: only the pot stands in the way */) m.userData.ghost = true; else m.userData.block = true; } return out; }
/* an interior's result: the group, its seats, and how to throw it away */
export function room(G, seats, own, fit, more) { return Object.assign({ group: G, seats, dispose() { G.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material && x.material.emissiveMap && x.material.emissiveMap.isCanvasTexture) { x.material.emissiveMap.dispose(); x.material.dispose(); } }); if (fit) fit.dispose(); own.forEach((m) => m.dispose()); } }, more || {}); }
/* a glass screen of words for a wall or a stele: o = { k: small orange line, t: the title (string or lines), body: a paragraph, list: short lines with an orange tick } */
export function note(env, w, h, o = {}) {
  const T = toneFor(o.tone);
  return screen(env, w, h, (g, W, H) => { const u = Math.min(H, W * 0.85) / 100;
    panel(g, W, H, T); g.textBaseline = 'alphabetic';
    const x = Math.max(6.5 * u, W * 0.06), xw = W - 2 * x; let y = 15 * u;
    if (o.k) { g.fillStyle = T.accent; g.beginPath(); g.arc(x + 1.1 * u, y - 1.6 * u, 1.1 * u, 0, 7); g.fill();
      g.font = FONT(700, 4.4 * u); g.fillStyle = T.dim; g.fillText(String(o.k).toUpperCase(), x + 4 * u, y, xw - 4 * u); y += 6 * u; }
    const tl = [].concat(o.t || []); let ts = o.ts || (tl.length > 2 ? 11.5 : 16);
    g.font = FONT(700, ts * u);
    for (const t of tl) while (g.measureText(String(t).toUpperCase()).width > xw && ts > 6) { ts *= 0.92; g.font = FONT(700, ts * u); }
    g.fillStyle = T.ink;
    for (const t of tl) { y += ts * u * 1.08; g.fillText(String(t).toUpperCase(), x - 0.4 * u, y, xw); }
    y += 5 * u; g.fillStyle = T.accent; g.fillRect(x, y, xw * 0.3, Math.max(2, u * 0.7));
    g.fillStyle = T.line; g.fillRect(x + xw * 0.3, y, xw * 0.7, Math.max(1.2, u * 0.3)); y += 8 * u;
    const body = [].concat(o.body || []).filter(Boolean);
    if (body.length && y < H - 30 * u) { g.font = FONT(500, (o.bs || 5.2) * u);
      const lines = []; for (const b of body) lines.push(...wrapLines(g, b, xw - 9 * u, 3));
      const ch = Math.min(lines.length * 7.2 * u + 7 * u, H - 16 * u - y);
      if (ch > 12 * u) { card(g, x, y, xw, ch, T, u); g.fillStyle = T.ink; let ty = y + 8 * u;
        for (const ln of lines) { if (ty > y + ch - 3 * u) break; g.fillText(ln, x + 4.5 * u, ty, xw - 9 * u); ty += 7.2 * u; }
        y += ch + 5 * u; } }
    const ls = o.ls || 6.2;
    for (const t of o.list || []) { if (y > H - 18 * u) break;
      card(g, x, y - ls * u * 0.95, xw, ls * u * 1.5, T, u);
      g.strokeStyle = T.accent; g.lineWidth = Math.max(1.8, u * 0.55); g.lineCap = 'round';
      g.beginPath(); g.moveTo(x + 4 * u, y - ls * u * 0.18); g.lineTo(x + 5.8 * u, y + ls * u * 0.12); g.lineTo(x + 8.6 * u, y - ls * u * 0.55); g.stroke();
      g.fillStyle = T.ink; g.font = FONT(600, ls * 0.82 * u); g.fillText(t, x + 12 * u, y + ls * u * 0.12, xw - 16 * u); y += ls * u * 1.85; }
    g.fillStyle = T.dim; g.font = FONT(700, 3.7 * u);
    g.fillText('MIND CURATOR STUDIO \u00b7 HYDERABAD', x, H - 6 * u, xw);
    g.fillStyle = T.accent; g.beginPath(); g.arc(W - x - 1.4 * u, H - 7.2 * u, 1.4 * u, 0, 7); g.fill();
  }, { px: o.px || 1500, glow: o.glow == null ? 0.64 : o.glow, tone: o.tone });
}

/* a tall interior taken apart by storey, so only the storeys a person can see are drawn. meshes: what settle() gave (in G's own
   metres), cuts: the heights where one storey ends and the next begins. Returns one group per storey, lowest first; a hidden
   storey stays solid underfoot (userData.solid, js/vox.js). */
export function storeys(meshes, G, cuts) {
  const groups = []; for (let i = 0; i <= cuts.length; i++) { const g = new THREE.Group(); g.userData.solid = true; G.add(g); groups.push(g); }
  for (const m of meshes) { const g0 = m.geometry, pos = g0.attributes.position; if (g0.index || m.parent !== G) continue;
    const nt = pos.count / 3, band = new Uint8Array(nt), cnt = new Array(groups.length).fill(0);
    for (let t = 0; t < nt; t++) { const y = (pos.getY(t * 3) + pos.getY(t * 3 + 1) + pos.getY(t * 3 + 2)) / 3; let b = 0; while (b < cuts.length && y >= cuts[b]) b++; band[t] = b; cnt[b]++; }
    for (let b = 0; b < groups.length; b++) { if (!cnt[b]) continue; const g = new THREE.BufferGeometry();
      for (const k in g0.attributes) { const a = g0.attributes[k], sz = a.itemSize, src = a.array, dst = new src.constructor(cnt[b] * 3 * sz); let o = 0;
        for (let t = 0; t < nt; t++) if (band[t] === b) { dst.set(src.subarray(t * 3 * sz, (t + 1) * 3 * sz), o); o += 3 * sz; }
        g.setAttribute(k, new THREE.BufferAttribute(dst, sz, a.normalized)); }
      const n = new THREE.Mesh(g, m.material); n.castShadow = m.castShadow; n.receiveShadow = m.receiveShadow; Object.assign(n.userData, m.userData); groups[b].add(n); }
    G.remove(m); g0.dispose(); }
  return groups;
}
