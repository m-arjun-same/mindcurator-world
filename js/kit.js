/* Mind Curator World — the shared building kit: geometry helpers with real-world UVs, the material library,
   signs, screens that show the studio's real work, planting and street furniture. Every landmark is built from this. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { merge } from './env.js?v=287';

export { THREE, RoundedBoxGeometry, merge };
export const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
export function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* A box whose UVs are in metres, so tiled textures keep their true scale. Material groups: 0 sides, 1 top/bottom.
   grain: the axis ('x' | 'y' | 'z') that boards, planks or brushed lines run along. Every wood material in the library has its
   grain along texture V, so a box with grain 'x' shows boards running along x on every face that contains x.
   Without grain: sides get u = horizontal, v = height; top gets u = x, v = z. */
export function boxM(w, h, d, grain) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), x = p.getX(i), y = p.getY(i) + h / 2, z = p.getZ(i);
    if (!grain) { if (ny > 0.5) uv.setXY(i, x, z); else if (nx > 0.5) uv.setXY(i, z, y); else uv.setXY(i, x, y); continue; }
    const c = { x, y, z }, face = nx > 0.5 ? 'x' : ny > 0.5 ? 'y' : 'z', inPlane = ['x', 'y', 'z'].filter(a => a !== face);
    if (face === grain) uv.setXY(i, c[inPlane[0]], c[inPlane[1]]); else uv.setXY(i, c[inPlane.find(a => a !== grain)], c[grain]);
  }
  g.clearGroups(); g.addGroup(0, 12, 0); g.addGroup(12, 12, 1); g.addGroup(24, 12, 0);
  return g;
}
/* a straight member between two points, t wide and t2 deep; its grain runs along its length */
export function beam(a, b, t, t2) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length(), g = boxM(t, t2 || t, len, 'z');
  const m = new THREE.Matrix4().lookAt(a, b, Math.abs(d.y) / len > 0.99 ? V(1, 0, 0) : V(0, 1, 0));
  m.setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); g.applyMatrix4(m); return g;
}
/* UVs in metres for any geometry, projected along the dominant axis of each face normal (for lathes, extrusions, shapes) */
export function metreUV(g, grainY) {
  if (g.index) g = g.toNonIndexed(); if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    if (ny >= nx && ny >= nz) { uv[i * 2] = p.getX(i); uv[i * 2 + 1] = p.getZ(i); } else if (nx >= nz) { uv[i * 2] = p.getZ(i); uv[i * 2 + 1] = p.getY(i); } else { uv[i * 2] = p.getX(i); uv[i * 2 + 1] = p.getY(i); } }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}

/* Collects geometry per material key and turns it into one mesh per material: few draw calls however detailed the building. */
/* how finely a rounded edge is cut: by its radius. An edge of a few centimetres is one bevel under smooth normals (a sixth of the
   triangles of the finest cut, which only a wide soft edge needs) */
export const roundSeg = (r) => (r <= 0.045 ? 1 : r <= 0.09 ? 2 : 3);
export function kit(M) {
  const P = {};
  const add = (k, g) => { if (!M[k] && !(k === 'leaf2' && M.leaf)) throw new Error('kit: no material "' + k + '"'); (P[k] || (P[k] = [])).push(g); return g; };
  const box = (k, w, h, d, x, y, z, grain) => { const b = boxM(w, h, d, grain); b.translate(x, y, z); return add(k, b); };
  const bar = (k, a, b, t, t2) => add(k, beam(a, b, t, t2));
  const cyl = (k, r0, r1, h, x, y, z, seg = 24) => { const c = new THREE.CylinderGeometry(r0, r1, h, seg); c.translate(x, y, z); return add(k, c); };
  /* a rounded box, for anything a hand or an eye comes close to */
  const rbox = (k, w, h, d, x, y, z, r = 0.04) => { const rr = Math.min(r, w / 2.01, h / 2.01, d / 2.01), b = metreUV(new RoundedBoxGeometry(w, h, d, roundSeg(rr), rr)); b.translate(x, y, z); return add(k, b); };
  const done = (group, opts = {}) => { const out = []; for (const k in P) { const mt = M[k] || (console.warn('kit: no material', k), M.leaf), m = new THREE.Mesh(merge(P[k]), mt); m.castShadow = opts.cast !== false && !mt.transparent && k !== 'leaf2' && k !== 'rivet' /* rivet heads: smaller than a texel of the sun's shadow */;   /* leaf2: the leaves whose shadow is not missed (the crossed twin of each spray in a crown, the sprays of low planting: the heart under them casts) */ m.receiveShadow = true /* leaves look the sun's shadow up 1.5 m out along the crown's own normal (M.leaf below): a building's shadow falls on a tree, the crown's own cards do not speckle it */; m.userData.k = k; group.add(m); out.push(m); } return out; };
  /* a steel balustrade from a to b: posts, a top rail and wires */
  const rail = (a, b, h = 1.05, k = 'dark') => {
    const n = Math.max(1, Math.round(a.distanceTo(b) / 1.15));
    for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); bar(k, p, p.clone().setY(p.y + h), 0.045); }
    bar(k, a.clone().setY(a.y + h), b.clone().setY(b.y + h), 0.06, 0.04);
    for (const f of [0.25, 0.5, 0.75]) bar(k, a.clone().setY(a.y + h * f), b.clone().setY(b.y + h * f), 0.018);
  };
  /* a glass balustrade: clear panels between slim posts with a handrail */
  const glassRail = (a, b, h = 1.1) => { const mid = a.clone().lerp(b, 0.5), d = b.clone().sub(a), len = d.length(), g = boxM(len, h - 0.1, 0.02); g.rotateY(-Math.atan2(d.z, d.x)); g.translate(mid.x, mid.y + h / 2, mid.z); add('glassClear', g); bar('alu', a.clone().setY(a.y + h), b.clone().setY(b.y + h), 0.05, 0.03); };
  return { add, box, bar, cyl, rbox, rail, glassRail, done, parts: P, has: (k) => !!M[k] };
}

/* ---------- signs: always a real plate with letters you can read from the road ---------- */
export function plaque(env, text, w, h, o = {}) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.max(64, Math.round(1024 * h / w)); const g = c.getContext('2d');
  g.fillStyle = o.bg || '#2a2420'; g.fillRect(0, 0, c.width, c.height);
  if (o.border) { g.strokeStyle = o.border; g.lineWidth = c.height * 0.04; g.strokeRect(c.height * 0.05, c.height * 0.05, c.width - c.height * 0.1, c.height - c.height * 0.1); }
  g.fillStyle = o.fg || '#f4efe6'; g.font = (o.weight || 500) + ' ' + Math.round(c.height * (o.size || 0.56)) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height * 0.53, c.width * 0.9);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: o.rough ?? 0.5, metalness: o.metal ?? 0.2, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: o.glow ?? 0.22 }));
  const grp = new THREE.Group(), back = new THREE.Mesh(new RoundedBoxGeometry(w + 0.04, h + 0.04, o.depth || 0.06, 2, 0.015), new THREE.MeshStandardMaterial({ color: o.edge || 0x1c1a18, roughness: 0.5, metalness: 0.6 }));
  back.position.z = -(o.depth || 0.06) / 2 - 0.002; back.castShadow = true; grp.add(back, face); return grp;
}
/* letters only, no plate (for lettering fixed straight onto a wall) */
export function letters(env, text, w, h, color = 0xffffff, weight = 500) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = Math.round(2048 * h / w); const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.font = weight + ' ' + Math.round(c.height * 0.78) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 1024, c.height * 0.54, 1980);
  const t = new THREE.CanvasTexture(c); t.anisotropy = env.aniso;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
}

/* ---------- screens: the studio's own live work, never invented sites ---------- */
export const loadImg = (src, manager) => new Promise(res => { const im = new Image(); manager && manager.itemStart(src); im.onload = () => { manager && manager.itemEnd(src); res(im); }; im.onerror = () => { manager && manager.itemEnd(src); res(null); }; im.src = src; });
export const workItems = () => (window.MC && MC.WORK) || [];
export const workImg = (i, manager) => { const w = workItems(); if (!w.length) return Promise.resolve(null); return loadImg(w[((i % w.length) + w.length) % w.length].img + '?v=287' /* asset pin, see env.js */, manager); };
/* draw an image to cover a rectangle, cropped from the top like a web page */
export const ACCENT = '#f26a1b';   /* Sample D orange: buttons, rules, live pill */
/* Sample D bright-minimal screens, toned per building so each display belongs
   to its background: warm timber in Understand, bronze-cream in Papers,
   corten-cream in Approval, basalt-white in Showroom, green-tinted After-Care,
   brass-cream Contact, charcoal-white Studio. Same language everywhere:
   white premium face, huge black title, orange rule/buttons, clean cards. */
export const TONES = {
  studio:      { bg: '#f7f5f0', card: '#ffffff', ink: '#14161a', dim: '#62666e', accent: '#f26a1b', line: 'rgba(20,22,26,0.13)', frame: '#17191d' },
  understand:  { bg: '#faf5ea', card: '#fffdf8', ink: '#191410', dim: '#6f6252', accent: '#e86a17', line: 'rgba(90,64,32,0.16)', frame: '#3a2c1e' },
  'free-sample':{ bg: '#f3f7f7', card: '#ffffff', ink: '#12202a', dim: '#5d6d76', accent: '#f26a1b', line: 'rgba(18,42,56,0.14)', frame: '#22303a' },
  quote:       { bg: '#fbfaf6', card: '#ffffff', ink: '#16181c', dim: '#666a70', accent: '#f26a1b', line: 'rgba(20,22,26,0.12)', frame: '#2a2c30' },
  papers:      { bg: '#f8f1e4', card: '#fffaf0', ink: '#241a10', dim: '#77644c', accent: '#c96a1e', line: 'rgba(110,76,36,0.18)', frame: '#4a341e' },
  build:       { bg: '#f6f3ec', card: '#ffffff', ink: '#181512', dim: '#6a6257', accent: '#f26a1b', line: 'rgba(60,48,32,0.15)', frame: '#2e2a24' },
  approval:    { bg: '#f9f1e7', card: '#fffaf3', ink: '#221610', dim: '#75604e', accent: '#d95f16', line: 'rgba(120,66,30,0.18)', frame: '#4a2c1a' },
  showroom:    { bg: '#f5f5f2', card: '#ffffff', ink: '#101214', dim: '#5f6468', accent: '#f26a1b', line: 'rgba(16,18,20,0.14)', frame: '#101214' },
  packages:    { bg: '#f8f3ea', card: '#fffdf8', ink: '#1a150f', dim: '#6e6152', accent: '#e86a17', line: 'rgba(90,66,34,0.16)', frame: '#382c1e' },
  'go-live':   { bg: '#f4f8f7', card: '#ffffff', ink: '#101c1c', dim: '#5c6d6c', accent: '#f26a1b', line: 'rgba(16,44,44,0.14)', frame: '#1c2c2c' },
  handover:    { bg: '#f7f2e8', card: '#fffdf7', ink: '#1c1710', dim: '#6d6152', accent: '#e86a17', line: 'rgba(96,72,40,0.16)', frame: '#3c3020' },
  'after-care':{ bg: '#f2f7ef', card: '#fdfffa', ink: '#142014', dim: '#5f705c', accent: '#e86a17', line: 'rgba(44,80,44,0.16)', frame: '#263826' },
  contact:     { bg: '#faf4e8', card: '#fffdf6', ink: '#20180e', dim: '#74634a', accent: '#d97a1e', line: 'rgba(120,88,36,0.18)', frame: '#45351c' }
};
export const toneFor = (t) => (t && typeof t === 'object') ? Object.assign({}, TONES.studio, t) : (TONES[t] || TONES.studio);
const SF = (w, px) => w + ' ' + Math.round(px) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif';
export function cover(g, im, x, y, w, h) { if (!im) { /* missing photo: a designed bright card, never a blank slab */
    g.fillStyle = '#f4f1ea'; g.fillRect(x, y, w, h);
    g.fillStyle = ACCENT; g.beginPath(); g.arc(x + w / 2, y + h * 0.4, Math.min(w, h) * 0.055, 0, 7); g.fill();
    g.fillStyle = '#14161a'; g.font = SF(700, h * 0.075); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('MIND CURATOR', x + w / 2, y + h * 0.56); g.textAlign = 'left'; return; }
  const s = Math.max(w / im.width, h / im.height); g.drawImage(im, (im.width - w / s) / 2, 0, w / s, h / s, x, y, w, h); }
/* a proper lit display in Sample D language: thin frame in the building's tone,
   white top bar with black studio name, orange rule and orange LIVE pill.
   Every screen in the world goes through here. o.chrome=false opts out,
   o.tone names the building whose background the screen must suit. */
export function screen(env, w, h, draw, o = {}) {
  const W = o.px || 1400, H = Math.round(W * h / w), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), T = toneFor(o.tone);
  if (o.chrome === false) draw(g, W, H);
  else {
    const bz = Math.max(4, Math.round(Math.min(W, H) * 0.011)), bar = Math.max(24, Math.round(H * 0.055));
    g.fillStyle = T.frame; g.fillRect(0, 0, W, H);
    g.save(); g.beginPath(); g.rect(bz, bz, W - 2 * bz, H - 2 * bz); g.clip();
    g.translate(bz, bz + bar); g.scale((W - 2 * bz) / W, (H - bar - 2 * bz) / H); draw(g, W, H); /* v282 chrome bar was clipping billboard title/LIVE line */ g.restore();
    /* white top bar, Sample D */
    g.fillStyle = T.bg; g.fillRect(bz, bz, W - 2 * bz, bar);
    g.fillStyle = T.accent; g.beginPath(); g.arc(bz + bar * 0.55, bz + bar / 2, bar * 0.14, 0, 7); g.fill();
    g.fillStyle = T.ink; g.font = SF(700, bar * 0.4); g.textBaseline = 'middle';
    g.fillText('MIND CURATOR STUDIO', bz + bar * 0.95, bz + bar / 2 + 1, W * 0.62);
    const pw = bar * 2.05, px = W - bz - pw - bar * 0.35;
    g.fillStyle = T.accent; g.beginPath(); g.roundRect(px, bz + bar * 0.18, pw, bar * 0.64, bar * 0.32); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(px + bar * 0.42, bz + bar / 2, bar * 0.12, 0, 7); g.fill();
    g.font = SF(700, bar * 0.36); g.fillText('LIVE', px + bar * 0.7, bz + bar / 2 + 1);
    g.fillStyle = T.accent; g.fillRect(bz, bz + bar, (W - 2 * bz) * 0.34, Math.max(2, H * 0.005));
    g.fillStyle = T.line; g.fillRect(bz + (W - 2 * bz) * 0.34, bz + bar, (W - 2 * bz) * 0.66, 1.5);
    /* the faintest glass sheen, so it still reads as a screen */
    const sh = g.createLinearGradient(0, 0, W, H);
    sh.addColorStop(0, 'rgba(255,255,255,0.07)'); sh.addColorStop(0.4, 'rgba(255,255,255,0)');
    g.fillStyle = sh; g.fillRect(bz, bz, W - 2 * bz, H - 2 * bz);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: o.glow ?? 0.66, roughness: 0.12, metalness: 0 }));
  return m;
}
/* Sample D website screen: white face, huge black title, orange rule, and the
   real website image ON the screen in a clean rounded card, orange button pill
   below. caption=false keeps the image on a white mat with title/url footer. */
export async function workScreen(env, manager, i, w, h, o = {}) {
  const items = workItems(), n = Math.max(1, items.length), idx = ((i % n) + n) % n, it = items[idx], im = await workImg(i, manager), T = toneFor(o.tone);
  return screen(env, w, h, (g, W, H) => {
    const u = Math.min(H, W * 0.8) / 100, m = Math.max(5 * u, W * 0.055);
    g.fillStyle = T.bg; g.fillRect(0, 0, W, H); g.textBaseline = 'middle';
    const card = (x, y, cw, ch) => { g.save(); g.shadowColor = 'rgba(20,16,10,0.18)'; g.shadowBlur = 3 * u; g.shadowOffsetY = 1.2 * u;
      g.fillStyle = T.card; g.beginPath(); g.roundRect(x, y, cw, ch, 2.6 * u); g.fill(); g.restore();
      g.save(); g.beginPath(); g.roundRect(x + 1.2 * u, y + 1.2 * u, cw - 2.4 * u, ch - 2.4 * u, 2 * u); g.clip();
      cover(g, im, x + 1.2 * u, y + 1.2 * u, cw - 2.4 * u, ch - 2.4 * u); g.restore();
      g.strokeStyle = T.line; g.lineWidth = Math.max(1, u * 0.25); g.beginPath(); g.roundRect(x, y, cw, ch, 2.6 * u); g.stroke(); };
    const title = (it ? it.title : '').toUpperCase(), url = it && it.live ? it.url.replace('https://', '').replace(/\/$/, '') : '';
    if (o.caption === false) {
      card(m, H * 0.11, W - 2 * m, H * 0.76);
      g.fillStyle = T.accent; g.beginPath(); g.arc(m + 1.2 * u, H * 0.925, 1.1 * u, 0, 7); g.fill();
      g.fillStyle = T.ink; g.font = SF(700, 4.4 * u); g.fillText(title, m + 4 * u, H * 0.925, W * 0.58);
      g.fillStyle = T.dim; g.font = SF(500, 3.6 * u); g.textAlign = 'right'; g.fillText(url, W - m, H * 0.925, W * 0.36); g.textAlign = 'left';
      return;
    }
    g.fillStyle = T.accent; g.beginPath(); g.arc(m + 1.1 * u, H * 0.125, 1.1 * u, 0, 7); g.fill();
    g.font = SF(700, 3.8 * u); g.fillText('LIVE WEBSITE  \u00b7  ' + String(idx + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0'), m + 4 * u, H * 0.125, W - 2 * m);
    let ts = 13.5 * u; g.font = SF(700, ts);
    while (g.measureText(title).width > W - 2 * m && ts > 5 * u) { ts *= 0.92; g.font = SF(700, ts); }
    g.fillStyle = T.ink; g.fillText(title, m - 0.4 * u, H * 0.125 + ts * 0.78, W - 2 * m);
    const ry = H * 0.125 + ts * 1.45;
    g.fillStyle = T.accent; g.fillRect(m, ry, W * 0.3, Math.max(2, u * 0.7));
    g.fillStyle = T.line; g.fillRect(m + W * 0.3, ry, W - 2 * m - W * 0.3, Math.max(1.2, u * 0.3));
    g.fillStyle = T.dim; g.font = SF(500, 4.2 * u); g.fillText(url, m, ry + 5.2 * u, W - 2 * m);
    const cy = ry + 10 * u, ch = H * 0.845 - cy;
    if (ch > 14 * u) card(m, cy, W - 2 * m, ch);
    /* orange button + outline pill, Sample D */
    const by = H * 0.905, bh = Math.min(9 * u, H * 0.085);
    g.font = SF(700, 4.2 * u); const bw = g.measureText('View live site \u2192').width + 10 * u;
    g.fillStyle = T.accent; g.beginPath(); g.roundRect(m, by - bh / 2, bw, bh, bh / 2); g.fill();
    g.fillStyle = '#ffffff'; g.fillText('View live site \u2192', m + 5 * u, by + 1);
    const label = String(idx + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0'), ow = g.measureText(label).width + 9 * u;
    g.strokeStyle = T.line; g.lineWidth = Math.max(1.2, u * 0.3); g.beginPath(); g.roundRect(m + bw + 3 * u, by - bh / 2, ow, bh, bh / 2); g.stroke();
    g.fillStyle = T.ink; g.fillText(label, m + bw + 7.5 * u, by + 1);
    /* prev / next, small white circles on the card */
    if (ch > 14 * u) for (const [cx, dir] of [[m + 6 * u, -1], [W - m - 6 * u, 1]]) { const cyy = cy + ch / 2, r = 3.6 * u;
      g.fillStyle = 'rgba(255,255,255,0.94)'; g.beginPath(); g.arc(cx, cyy, r, 0, 7); g.fill();
      g.strokeStyle = T.ink; g.lineWidth = Math.max(1.6, u * 0.5); g.lineCap = 'round'; g.beginPath();
      g.moveTo(cx - dir * r * 0.3, cyy - r * 0.4); g.lineTo(cx + dir * r * 0.32, cyy); g.lineTo(cx - dir * r * 0.3, cyy + r * 0.4); g.stroke(); }
  }, Object.assign({ px: 1600 }, o));
}

/* ---------- the material library ---------- */
function paneNormals(env, bay, floor) {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = rnd(9);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = 'rgb(' + Math.round(128 + (R() - 0.5) * 9) + ',' + Math.round(128 + (R() - 0.5) * 9) + ',255)'; g.fillRect(i * 64, j * 64, 64, 64); }
  return env.canvasTex(c, false, 1 / (4 * bay), 1 / (4 * floor));
}
function leafTexture(env) {
  /* one clump of foliage: a few hundred small ovate leaves in three depths (shaded heart, body, sunlit tips) filling a
     lumpy round outline, so a card reads as a mass of leaves at any distance and never as a star of fronds */
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = rnd(77), ph = [R() * 9, R() * 9];
  const leaf = (x, y, a, l, hue, sat, li) => { g.save(); g.translate(x, y); g.rotate(a); const w = l * (0.3 + R() * 0.08);
    const gr = g.createLinearGradient(0, -w, 0, w); gr.addColorStop(0, 'hsl(' + hue + ',' + sat + '%,' + (li + 3) + '%)'); gr.addColorStop(0.5, 'hsl(' + hue + ',' + sat + '%,' + li + '%)'); gr.addColorStop(0.52, 'hsl(' + (hue + 4) + ',' + sat + '%,' + (li - 4) + '%)'); gr.addColorStop(1, 'hsl(' + (hue + 6) + ',' + sat + '%,' + (li - 7) + '%)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.22, -w * 1.05, l * 0.68, -w * 0.85, l, 0); g.bezierCurveTo(l * 0.68, w * 0.85, l * 0.22, w * 1.05, 0, 0); g.fill(); g.restore(); };
  const edge = (a) => N * 0.445 * (0.86 + 0.08 * Math.sin(a * 3 + ph[0]) + 0.06 * Math.sin(a * 7 + ph[1]));
  g.strokeStyle = '#2b2419'; g.lineWidth = 3; g.lineCap = 'round';
  for (let t = 0; t < 9; t++) { let a = t / 9 * TAU + R() * 0.5, x = N / 2, y = N / 2; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 7; i++) { a += (R() - 0.5) * 0.6; x += Math.cos(a) * N * 0.05; y += Math.sin(a) * N * 0.05; g.lineTo(x, y); } g.stroke(); }
  /* (leaves a third smaller and half as many again, duller and darker, with more of the dark between them showing: at the old size and
     brightness a crown read as painted) */
  for (const [n, lo, hi, s0, reach] of [[520, 18, 24, 33, 0.93], [460, 25, 31, 36, 1], [230, 31, 38, 38, 1]]   /* (the three depths closer in tone and fuller in colour: far apart and grey they read as speckle, and went pale in the sun) */) for (let i = 0; i < n; i++) {
    const a = R() * TAU, r = edge(a) * reach * Math.pow(R(), 0.55), l = N * (0.038 + R() * 0.028); if (r > edge(a) * 0.62 && R() < (r / edge(a) - 0.62) * 2.1) continue;   /* thinning out towards the rim: a ragged outline, not a disc */ if (r + l * 0.5 > N * 0.49) continue;
    leaf(N / 2 + Math.cos(a) * r - Math.cos(a) * l * 0.3, N / 2 + Math.sin(a) * r - Math.sin(a) * l * 0.3, a + (R() - 0.5) * 2.6, l, 88 + R() * 20, s0 + R() * 8, lo + R() * (hi - lo)); }
  /* sky through the clump: a dozen holes eaten out of it */
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 6; i++) { const a = R() * TAU, r = N * (0.1 + R() * 0.32), rr = N * (0.012 + R() * 0.02); g.beginPath(); g.ellipse(N / 2 + Math.cos(a) * r, N / 2 + Math.sin(a) * r, rr, rr * (0.5 + R() * 0.5), R() * 3, 0, TAU); g.fill(); } g.globalCompositeOperation = 'source-over';
  /* the gaps between the leaves keep a leaf green under their zero alpha, so the smaller copies of the picture used far off and
     edge-on average to green and not to black squares */
  const im = g.getImageData(0, 0, N, N), px = im.data; for (let i = 0; i < px.length; i += 4) if (px[i + 3] < 10) { px[i] = 70; px[i + 1] = 102; px[i + 2] = 46; }
  const t = new THREE.DataTexture(new Uint8Array(px.buffer), N, N, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function barkTexture(env) {
  /* fissured bark: long vertical ridges, lighter on the ridge, dark in the furrow */
  const W = 256, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = rnd(53); g.fillStyle = '#8a8178'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 520; i++) { const x = R() * W, y = R() * H, l = 30 + R() * 110, d = R() < 0.55; g.strokeStyle = d ? 'rgba(30,24,20,' + (0.25 + R() * 0.35) + ')' : 'rgba(205,196,184,' + (0.12 + R() * 0.2) + ')'; g.lineWidth = d ? 1.5 + R() * 3 : 1 + R() * 2;
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + (R() - 0.5) * 10, y + l * 0.3, x + (R() - 0.5) * 10, y + l * 0.7, x + (R() - 0.5) * 8, y + l); g.stroke(); if (y + l > H) { g.beginPath(); g.moveTo(x, y - H); g.lineTo(x, y + l - H); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = env.aniso; return t;
}
function leafCoreTexture(env) {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = rnd(31); g.fillStyle = '#213516'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 900; i++) { const x = R() * N, y = R() * N, a = R() * TAU, l = 5 + R() * 6; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'hsl(' + (84 + R() * 24) + ',' + (26 + R() * 14) + '%,' + (15 + R() * 10) + '%)'; g.beginPath(); g.ellipse(0, 0, l, l * 0.42, 0, 0, TAU); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = env.aniso; return t;
}
/* the solid heart of a bush or crown: a lumpy ball, so foliage never breaks into dots far away */
export function leafCore(cx, cy, cz, rx, ry, rz, seed, detail = 2) {
  const g = new THREE.IcosahedronGeometry(1, detail), nr = new Float32Array(g.attributes.position.count * 3), p = g.attributes.position, R = rnd(seed * 97 + 3), ph = [R() * 9, R() * 9, R() * 9], uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.8 + 0.13 * Math.sin(x * 5 + ph[0]) * Math.cos(z * 4.3 + ph[1]) + 0.09 * Math.sin(y * 6.1 + ph[2] + x * 3);
    p.setXYZ(i, cx + x * rx * k, cy + y * ry * k, cz + z * rz * k); nr[i * 3] = x / rx; nr[i * 3 + 1] = y / ry + 0.25; nr[i * 3 + 2] = z / rz; { const l = Math.hypot(nr[i * 3], nr[i * 3 + 1], nr[i * 3 + 2]); nr[i * 3] /= l; nr[i * 3 + 1] /= l; nr[i * 3 + 2] /= l; } uv[i * 2] = (Math.atan2(z, x) / TAU) * Math.max(1, Math.round(rx * 5)); uv[i * 2 + 1] = y * ry * 1.2; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); return g.index ? g.toNonIndexed() : g;
}
let _M = null, TIER = 2;
export function materials(env) {
  if (_M) return _M;
  TIER = env.q && env.q.tier != null ? env.q.tier : 2;
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const glass = (c, bay, fl, r) => std({ color: c, metalness: 1, roughness: r || 0.045, envMapIntensity: 1.45, normalMap: paneNormals(env, bay, fl), normalScale: new THREE.Vector2(0.35, 0.35) });
  /* wood: grain always along texture V. size = metres one tile covers. Scans whose boards run across the picture are turned. */
  const wood = (name, size, turn, tint) => { const m = env.pbr(name, size, { metalness: 0 }); if (turn) for (const k of ['map', 'normalMap', 'aoMap']) m[k].rotation = Math.PI / 2; if (tint) m.color.set(tint); return m; };
  const tinted = (name, size, tint, o) => { const m = env.pbr(name, size, Object.assign({ metalness: 0 }, o || {})); if (tint != null) m.color.set(tint); return m; };
  /* v271: procedural PBR for the flat-colour library materials (canvas only) */
  const procNor = (height, strength, rx = 2, ry = 2) => { const N = 256, c = document.createElement('canvas');
    c.width = c.height = N; const g = c.getContext('2d'), img = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4;
      const dx = height((x + 1) % N, y) - height((x + N - 1) % N, y);
      const dy = height(x, (y + 1) % N) - height(x, (y + N - 1) % N);
      const inv = 1 / Math.hypot(dx * strength, dy * strength, 1);
      img.data[i] = (-dx * strength * inv * 0.5 + 0.5) * 255;
      img.data[i + 1] = (dy * strength * inv * 0.5 + 0.5) * 255;
      img.data[i + 2] = inv * 255; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0); return env.canvasTex(c, false, rx, ry); };
  const vnoise = (x, y) => { const h = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return h(i, j) * (1 - sx) * (1 - sy) + h(i + 1, j) * sx * (1 - sy) + h(i, j + 1) * (1 - sx) * sy + h(i + 1, j + 1) * sx * sy; };
  const brushedNor = procNor((x, y) => vnoise(x / 110, y / 10) * 0.35, 0.7, 1, 1);
  const aggregateNor = procNor((x, y) => vnoise(x / 30, y / 30) * 0.7 + vnoise(x / 11, y / 11) * 0.25, 0.9, 1, 1);
  const plasterNor = procNor((x, y) => vnoise(x / 44, y / 44) * 0.55 + vnoise(x / 16, y / 16) * 0.2, 0.8, 1, 1);
  const soilNor = procNor((x, y) => vnoise(x / 22, y / 22) * 0.7 + vnoise(x / 9, y / 9) * 0.25, 1.1, 2, 2);
  const barkNor = procNor((x, y) => vnoise(x / 9, y / 44) * 0.7 + vnoise(x / 20, y / 90) * 0.3, 1.2, 1, 1);
  const asphaltMap = (() => { const N = 512, c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'), R = rnd(271); g.fillStyle = '#2c2f33'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 70; i++) { const gx = R() * N, gy = R() * N, r = 30 + R() * 130;
      const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r);
      gr.addColorStop(0, R() < 0.55 ? 'rgba(14,16,19,0.10)' : 'rgba(96,100,106,0.06)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(gx - r, gy - r, r * 2, r * 2); }
    for (let i = 0; i < 16000; i++) { const t = R();
      g.fillStyle = t < 0.42 ? 'rgba(18,20,23,0.15)' : t < 0.82 ? 'rgba(74,78,84,0.12)' : 'rgba(118,122,128,0.09)';
      g.fillRect(R() * N, R() * N, 1.5, 1.5); }
    return env.canvasTex(c, true, 0.22, 0.22); })();
  const M = {
    /* glass */
    glassA: glass(0x7d92a6, 1.5, 3.9), glassB: glass(0x8a9296, 1.8, 3.6), glassC: glass(0x8d877c, 1.35, 4.1), glassD: glass(0x6b7f8c, 3, 3.6, 0.09),
    lobby: std({ color: 0x56616a, metalness: 1, roughness: 0.04, envMapIntensity: 1.55, normalMap: paneNormals(env, 2.9, 5.2), normalScale: new THREE.Vector2(0.3, 0.3) }),
    glassPlain: std({ color: 0x8fa3b3, metalness: 1, roughness: 0.05, envMapIntensity: 1.45, normalMap: paneNormals(env, 1.6, 3.3), normalScale: new THREE.Vector2(0.3, 0.3) }),
    glassDark: std({ color: 0x1b1f24, metalness: 1, roughness: 0.05, envMapIntensity: 1.35, normalMap: paneNormals(env, 1.6, 3.3), normalScale: new THREE.Vector2(0.3, 0.3) }),                         /* dark tinted glazing */
    glassW: std({ color: 0x241c16, metalness: 0.9, roughness: 0.06, emissive: 0xff9a45, emissiveIntensity: 0, /* v281 zero midday (daynight raises at night) */ envMapIntensity: 1.45 }), /* a window with a warm lit room behind */
    glassClear: std({ color: 0xcfe0e6, metalness: 0.9, roughness: 0.04, transparent: true, opacity: 0.22, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide }), /* see-through low-iron glass */
    /* metals */
    alu: std({ color: 0xb4b8bc, metalness: 1, roughness: 0.38, normalMap: brushedNor, normalScale: new THREE.Vector2(0.3, 0.3) }), dark: std({ color: 0x3b3e44, metalness: 0.7, roughness: 0.45, normalMap: brushedNor, normalScale: new THREE.Vector2(0.25, 0.25) }),
    black: std({ color: 0x131417, metalness: 0.6, roughness: 0.5, normalMap: brushedNor, normalScale: new THREE.Vector2(0.2, 0.2) }), steelW: std({ color: 0xeceae4, metalness: 0.25, roughness: 0.42, normalMap: plasterNor, normalScale: new THREE.Vector2(0.3, 0.3) }),
    bronze: std({ color: 0x6e4f2e, metalness: 1, roughness: 0.42, normalMap: brushedNor, normalScale: new THREE.Vector2(0.3, 0.3) }), brass: std({ color: 0xb8975a, metalness: 1, roughness: 0.3, normalMap: brushedNor, normalScale: new THREE.Vector2(0.25, 0.25) }),
    plate: tinted('metal_plate_02', 3, 0x8d9094, { metalness: 1 }), seam: tinted('box_profile_metal_sheet', 2.4, 0x55585c, { metalness: 1 }),
    corten: tinted('rusty_metal_04', 3.2, 0xd08a5c, { metalness: 0.35 }), yellow: std({ color: 0xd8a013, metalness: 0.35, roughness: 0.5 }),
    /* stone, concrete, brick */
    panels: tinted('concrete_panels', 3.6), wall: tinted('concrete_wall_008', 3.2), tiles: tinted('rectangular_facade_tiles', 2.4), stone: tinted('marble_01', 3),
    granite: tinted('granite_tile_04', 4.5), asphalt: std({ map: asphaltMap, normalMap: aggregateNor, normalScale: new THREE.Vector2(0.2, 0.2), roughness: 0.86, metalness: 0, envMapIntensity: 0.32 }) /* v189 darkened with carriageway */ /* back lanes/far ground; v184 deleted this with the photo textures but street.js still builds with it — boot died to the plain page */, pavers: tinted('concrete_pavers_02', 18, 0x7a7d6e /* v285 checker tile smaller, contrast lower */ /* v283 checker softened */ /* v281 earth/grass-toned quadrant slabs, grid near-zero */ /* v280 larger, cooler: brown brick grid killed */ /* toward upstream sidewalk concrete 0xa7a197..0x8e887e */ /* (was untinted: the open pavements came out pale pink in the sun and washed the whole street) */),
    cobble: tinted('cobblestone_05', 1.5), paving: tinted('rectangular_paving', 11.0, 0x83817a) /* v282 seams soft */, basalt: tinted('rock_wall_08', 2.6, 0x77777c),
    limestone: tinted('stone_tile_wall', 2.8, 0xcabfa8), brick: tinted('white_sandstone_bricks_03', 1.25, 0xd8cbb2), /* v281 distance white blowout */
    white: tinted('white_plaster_02', 3, 0xe3e0d9, { map: null }), concreteD: tinted('concrete_wall_008', 3.2, 0x6f7072),
    planter: tinted('concrete_wall_008', 2.1, 0x8a8b8c),   /* planter walls and beds: cast concrete, mid grey (they were near-black steel slabs) */
    /* wood: grain along V */
    /* (the wood scans are far more orange than wood is by daylight: each is pulled part of the way to grey) */
    cedar: env.grade(wood('japanese_cedar_planks', 1.7, false), 0.6), deck: env.grade(wood('wood_floor_deck', 1.8, true, 0xe2d6c6), 0.55), oak: env.grade(wood('oak_wood_planks', 1.6, true, 0xe6ddd0), 0.6), timber: wood('brown_planks_09', 2.2, true),
    /* the rest */
    soil: std({ color: 0x33291f, roughness: 1, normalMap: soilNor, normalScale: new THREE.Vector2(0.35, 0.35) }), cream: std({ color: 0xd9b98a, roughness: 0.72, normalMap: plasterNor, normalScale: new THREE.Vector2(0.18, 0.18) }), lit: std({ color: 0x2a2018, emissive: 0xffb866, emissiveIntensity: 1.1, /* daynight scales to ~0 midday v281 */ roughness: 0.9 }),
    water: new THREE.MeshPhysicalMaterial({ color: 0x16303a, roughness: 0.05, metalness: 0.1, envMapIntensity: 1.55 }),
    leaf: std({ map: leafTexture(env), alphaTest: 0.22, alphaToCoverage: true /* the cut edge of a leaf is eased over the samples of a pixel where the screen has them */, side: THREE.DoubleSide, roughness: 0.92, metalness: 0, envMapIntensity: 0.62 /* the sky's light on the leaves (its mirror image is cut to 0.06 below): at 0.06 the side away from the sun had no light at all and a crown was a black silhouette */, vertexColors: true }), leafCore: std({ map: leafCoreTexture(env), color: 0x4a633c, /* v283 hedges not bright mounds */ emissive: 0x000000, emissiveIntensity: 0, /* v281 one dark unified crown, no pale balls */ roughness: 0.95, metalness: 0, envMapIntensity: 0.3 }), bark: std({ color: 0xb09c8a, map: barkTexture(env), normalMap: barkNor, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.96, metalness: 0, envMapIntensity: 0.2 })
  };
  /* foliage is lit by its crown's outward normal on both faces: a card seen from behind is not turned to face inward and go black */
  M.leaf.onBeforeCompile = (sh) => { sh.uniforms.uLeafT = { value: 0 }; (window.__mcwLeaf = window.__mcwLeaf || []).push(sh.uniforms.uLeafT); sh.vertexShader = ('uniform float uLeafT;\n' + sh.vertexShader).replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec4 lp = modelMatrix * vec4(position, 1.0); float sw = sin(uLeafT * 1.4 + lp.x * 0.35 + lp.z * 0.27) + 0.5 * sin(uLeafT * 2.3 + lp.z * 0.8); transformed.x += sw * 0.018 * smoothstep(1.0, 7.0, lp.y); transformed.z += sw * 0.012 * smoothstep(1.0, 7.0, lp.y); }'); sh.vertexShader = sh.vertexShader.replace('#include <shadowmap_vertex>', THREE.ShaderChunk.shadowmap_vertex.replace('shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias', 'shadowWorldNormal * ( directionalLightShadows[ i ].shadowNormalBias + 1.5 )'));
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n\tnormal *= faceDirection;\n#endif')
    /* a card seen edge-on fades out (its crossed twin covers for it), and light coming through the leaves keeps the underside from going black */
    .replace('#include <map_fragment>', '#include <map_fragment>\n\t{ vec3 fn = normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ); if ( abs( dot( fn, normalize( vViewPosition ) ) ) < 0.1 ) discard; }')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * 0.11;')
    /* a leaf card is not a sheet of plastic: the sun's sheen off the flat of the cards was what turned the lit side of every crown pale grey */
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n\treflectedLight.directSpecular *= 0.06; reflectedLight.indirectSpecular *= 0.06;'); };
  M.pavers.userData.stain = 1.35; /* v285 */ /* v281 no bay grid on unbuilt land */ M.paving.userData.stain = 1.7;   /* (env.js weather(): broader, deeper stains and a metre-scale mottle on the open brick and stone paving) */
  const cont = (v) => env.pbr('container_side', 2.6, { map: env.tex('container_side_' + v + '_diff.jpg', true, 2.6) });
  M.cTeal = cont('teal'); M.cOrange = cont('orange'); M.cChar = cont('char'); M.cGrey = cont('grey');
  /* glass with no pane lines of its own: how wide a pane and how high a storey the rooms behind it are, for the lights after dark */
  M.glassDark.userData.panes = [1.6, 3.3]; M.glassPlain.userData.panes = [1.6, 3.3]; M.lobby.userData.panes = [2.9, 5.2];
  return (_M = M);
}

/* ---------- planting: clusters of leaf cards with their normals blown outward, so the light rolls over them like real foliage ---------- */
export function leafBlob(cx, cy, cz, rx, ry, rz, n, seed, card = 0.5) {
  /* sprays set on the surface of the clump, tilted to lie along it like real twigs, darker towards the heart and the underside */
  const R = rnd(seed), pos = [], nor = [], uv = [], col = [], sz0 = Math.max(0.1, card * 0.95); n = Math.round(n * 1.5);
  const up = new THREE.Vector3(), ax = new THREE.Vector3(), bx = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const u = R() * 2 - 1, a = R() * TAU, s = Math.sqrt(1 - u * u), k = 0.5 + 0.5 * Math.cbrt(R()); d.set(s * Math.cos(a), u, s * Math.sin(a));
    const px = cx + d.x * rx * k, py = cy + d.y * ry * k, pz = cz + d.z * rz * k, sz = sz0 * (0.75 + R() * 0.6);
    /* the card leans between facing outward and lying flat, turned at random about its own normal */
    up.set(d.x + (R() - 0.5) * 0.9, d.y + 0.35 + (R() - 0.5) * 0.9, d.z + (R() - 0.5) * 0.9).normalize();
    ax.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(up).normalize(); bx.crossVectors(up, ax);
    const sh = (0.72 + 0.3 * k) * (0.8 + 0.2 * (d.y * 0.5 + 0.5)) * (0.9 + R() * 0.2), tw = Math.floor(R() * 4) * Math.PI / 2, ct = Math.cos(tw), sn = Math.sin(tw);
    for (const [a1, b1] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      pos.push(px + (ax.x * a1 + bx.x * b1) * sz, py + (ax.y * a1 + bx.y * b1) * sz, pz + (ax.z * a1 + bx.z * b1) * sz); nor.push(d.x * 0.75 + up.x * 0.2, d.y * 0.75 + 0.4, d.z * 0.75 + up.z * 0.2);
      uv.push((a1 * ct - b1 * sn + 1) / 2, (a1 * sn + b1 * ct + 1) / 2); col.push(sh * 0.72, sh * 0.8, sh * 0.76); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
/* glazing with rooms behind it: dark reflective glass whose glow map shows floor slabs, ceiling light lines, columns and
   furniture in silhouette. UVs are world metres; bay = metres per pane, fl = metres per storey. */
export function roomGlass(env, o = {}) {
  const bay = o.bay || 3, fl = o.fl || 3.6, bays = 4, fls = 4, W = 512, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), R = rnd(o.seed || 5), bw = W / bays, fh = H / fls, warm = o.warm == null ? 0.7 : o.warm;
  g.fillStyle = '#020303'; g.fillRect(0, 0, W, H);
  for (let f = 0; f < fls; f++) for (let b = 0; b < bays; b++) {
    const x = b * bw, y = f * fh, lit = R() < (o.lit == null ? 0.8 : o.lit), k = lit ? 0.55 + R() * 0.45 : 0.08;
    const w = R() < warm, cr = w ? [255, 214, 160] : [214, 232, 255];
    const gr = g.createLinearGradient(0, y, 0, y + fh); gr.addColorStop(0.1, `rgba(${cr[0]},${cr[1]},${cr[2]},${0.62 * k})`); gr.addColorStop(0.55, `rgba(${cr[0]},${cr[1]},${cr[2]},${0.26 * k})`); gr.addColorStop(1, `rgba(${cr[0]},${cr[1]},${cr[2]},${0.1 * k})`);
    g.fillStyle = gr; g.fillRect(x, y + fh * 0.1, bw, fh * 0.9);
    g.fillStyle = `rgba(255,246,228,${0.95 * k})`; for (let i = 0; i < 2; i++) g.fillRect(x + bw * (0.12 + i * 0.46), y + fh * (0.13 + i * 0.035), bw * 0.3, 2);   /* ceiling light lines */
    g.fillStyle = 'rgba(0,0,0,0.6)'; const n = 1 + Math.floor(R() * 3);                                                   /* furniture, partitions */
    for (let i = 0; i < n; i++) { const fw = bw * (0.12 + R() * 0.3), fhh = fh * (0.14 + R() * 0.3); g.fillRect(x + R() * (bw - fw), y + fh - fhh, fw, fhh); }
    if (R() < 0.35) { g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x + R() * bw * 0.8, y + fh * 0.1, bw * 0.07, fh * 0.9); }
  }
  for (let f = 0; f < fls; f++) { g.fillStyle = '#000'; g.fillRect(0, f * fh, W, fh * 0.1); }                              /* slab edges */
  const t = env.canvasTex(c, true, 1 / (bay * bays), 1 / (fl * fls));
  return new THREE.MeshStandardMaterial({ color: o.color == null ? 0x39424a : o.color, metalness: 1, roughness: o.rough || 0.06, envMapIntensity: o.env || 1.15, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: o.glow || 0.5,
    normalMap: paneNormals(env, bay, fl), normalScale: new THREE.Vector2(0.3, 0.3) });
}

/* a tapering, slightly bowed limb from a to b (radius r0 to r1), bark UVs in metres; flare widens the foot like a root collar */
function limb(a, b, r0, r1, bow = 0, seg = 4, rad = 8, flare = 0) {
  const g = new THREE.CylinderGeometry(1, 1, 1, rad, seg, true), p = g.attributes.position, uv = g.attributes.uv, d = b.clone().sub(a), len = d.length(); d.normalize();
  const ex = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(), ez = new THREE.Vector3().crossVectors(d, ex), turns = Math.max(1, Math.round(TAU * r0 / 0.45));
  for (let i = 0; i < p.count; i++) { const f = p.getY(i) + 0.5, r = (r0 + (r1 - r0) * f) * (1 + flare * Math.exp(-f * len * 3.2)), c = Math.sin(f * Math.PI) * bow, x = p.getX(i), z = p.getZ(i);
    p.setXYZ(i, a.x + d.x * len * f + ex.x * (x * r + c) + ez.x * z * r, a.y + d.y * len * f + ex.y * (x * r + c) + ez.y * z * r, a.z + d.z * len * f + ex.z * (x * r + c) + ez.z * z * r); uv.setXY(i, uv.getX(i) * turns, f * len / 0.9); }
  g.computeVertexNormals(); return g.toNonIndexed();
}
/* a street tree in one of three habits (seed % 3): a broad round crown, a taller oval one, an open layered one. Tapered trunk
   with a root collar, scaffold limbs to every lobe of the crown, the crown itself many small clumps of leaves over a shaded
   heart, lit from outside in. Adds to kit K under 'bark', 'leaf' and 'leafCore' through K.add only. */
export function tree(K, x, y, z, h = 6, seed = 1, lite = 0) {   /* lite: a tree nobody stands under (far lawns, parks): fewer, larger clumps */
  const R = rnd(seed * 7919 + 13), s = h / 6, sp = ((seed % 3) + 3) % 3, small = h < 4.6;
  const th = h * (small ? 0.44 : [0.37, 0.31, 0.42][sp]), rx = h * [0.42, 0.34, 0.44][sp], ry = h * [0.34, 0.38, 0.3][sp] /* v280 fuller crowns, less lollipop */, cy = y + h - ry * 1.02;
  const tint = [[0.98, 1.02, 0.74], [0.97, 1.01, 0.74], [0.99, 1.03, 0.73]][sp] /* v282 one crown colour */, lean = (R() - 0.5) * 0.22 * s, r0 = (0.118 + 0.014 * s) * s, bowT = (R() < 0.5 ? -1 : 1) * (0.07 + R() * 0.1) * s;
  const base = V(x, y, z), fork = V(x + lean, y + th, z + (R() - 0.5) * 0.2 * s), top = V(x + lean * 1.3, cy + ry * 0.25, fork.z);
  K.add('bark', limb(base, fork, r0, r0 * 0.7, bowT, 8, 12, 1.0)); K.add('bark', limb(fork, top, r0 * 0.7, r0 * 0.22, (R() - 0.5) * 0.15 * s, 4, 7));
  /* the lobes of the crown: a lower ring, an upper ring, the top and the heart */
  const L = [], nl = sp === 2 ? 5 : 6, a0 = R() * TAU, flat = sp === 2 ? 0.55 : 0.82;
  for (let i = 0; i < nl; i++) { const a = a0 + (i + (R() - 0.5) * 0.5) / nl * TAU, q = 0.56 + R() * 0.1; L.push([top.x + Math.cos(a) * rx * q, cy - ry * (0.22 + R() * 0.16), top.z + Math.sin(a) * rx * q, rx * (0.47 + R() * 0.09), 1]); }
  for (let i = 0; i < 4; i++) { const a = a0 + 0.5 + (i + (R() - 0.5) * 0.5) / 4 * TAU, q = 0.36 + R() * 0.08; L.push([top.x + Math.cos(a) * rx * q, cy + ry * (0.24 + R() * 0.14), top.z + Math.sin(a) * rx * q, rx * (0.44 + R() * 0.08), 0]); }
  L.push([top.x, cy + ry * 0.62, top.z, rx * 0.43, 0]); if (sp !== 2) L.push([top.x, cy - ry * 0.02, top.z, rx * 0.56, 0]);
  const per = Math.round([96, 150, 210][TIER] /* v279 revert card increase */ * (sp === 2 ? 0.8 : 1) * (small ? 0.7 : 1) * (lite ? 0.42 : 1)), sz0 = (0.23 + 0.11 * s) * [1.4, 1.12, 1][TIER] * (lite ? 1.5 : 1);
  const A = { pos: [], nor: [], uv: [], col: [] }, Bq = K.parts ? { pos: [], nor: [], uv: [], col: [] } : A, up = new THREE.Vector3(), ax = new THREE.Vector3(), bx = new THREE.Vector3(), d = new THREE.Vector3();
  L.forEach(([lx, ly, lz, lr, low], li) => {
    const c = V(lx, ly, lz), lry = lr * flat, hue = 0.96 + R() * 0.08, lum = 0.95 + R() * 0.1;
    if (low) { const from = fork.clone().lerp(top, 0.05 + R() * 0.3), mid = from.clone().lerp(c, 0.55).setY(from.y + (c.y - from.y) * 0.45);
      K.add('bark', limb(from, mid, r0 * 0.4, r0 * 0.24, 0.08 * s, 2, 5)); K.add('bark', limb(mid, c, r0 * 0.24, r0 * 0.07, -0.06 * s, 2, 4)); }
    K.add('leafCore', leafCore(lx, ly, lz, lr * 1.02, lry * 0.92, lr * 1.02, /* v278 fuller canopy */ /* v275 connected full canopy */ seed * 31 + li, 1));   /* v273: solid heart, crowns read connected not dots */   /* (51st: half the size: from under a street tree the hearts of the upper lobes showed as smooth green lumps among the leaves) */   /* (the heart is buried in its sprays: the coarser ball is not seen, and it was more triangles than the leaves) */
    for (let i = 0; i < per; i++) {
      const u = R() * 2 - 1, a = R() * TAU, sn = Math.sqrt(1 - u * u), k = 0.42 + 0.58 * Math.cbrt(R()); d.set(sn * Math.cos(a), u, sn * Math.sin(a)); if (d.y < -0.6 && R() < 0.3) continue;
      const px = lx + d.x * lr * k, py = ly + d.y * lry * k, pz = lz + d.z * lr * k, ox = (px - top.x) / rx, oy = (py - cy) / ry, oz = (pz - top.z) / rx, deep = Math.hypot(ox, oy, oz); if (deep < 0.2) continue;
      const sz = sz0 * (0.8 + R() * 0.5), ol = Math.hypot(ox, oy * 0.8, oz) || 1;
      up.set(d.x + (R() - 0.5) * 0.8, d.y + 0.2 + (R() - 0.5) * 0.8, d.z + (R() - 0.5) * 0.8).normalize(); ax.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(up).normalize(); bx.crossVectors(up, ax);
      const sh = (0.58 + 0.42 * Math.pow(Math.min(1, deep), 1.6)) * (0.58 + 0.42 * (oy * 0.5 + 0.5)) * (0.94 + R() * 0.12) * lum, hj = 0.96 + R() * 0.08, bj = 0.92 + R() * 0.14,   /* darker towards the heart and underneath, and no two sprays quite the same green */ tw = Math.floor(R() * 4) * Math.PI / 2, ct = Math.cos(tw), st = Math.sin(tw), fl = R() < 0.5 ? -1 : 1;
      const nx = ox / ol * 0.82 + d.x * 0.18, ny = Math.max(-0.15, oy * 0.8 / ol * 0.82 + d.y * 0.18) + 0.22, nz = oz / ol * 0.82 + d.z * 0.18;   /* lit as one crown, not clump by clump: the light rolls round the whole tree */
      /* each clump is two cards crossed, so it has body from every side and is never seen as one flat plate */
      for (const [qx, qy, Q] of [[ax, bx, A], [ax, up, Bq]]) for (const [a1, b1] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        Q.pos.push(px + (qx.x * a1 + qy.x * b1) * sz, py + (qx.y * a1 + qy.y * b1) * sz, pz + (qx.z * a1 + qy.z * b1) * sz); Q.nor.push(nx, ny, nz);
        Q.uv.push((fl * a1 * ct - b1 * st + 1) / 2, (fl * a1 * st + b1 * ct + 1) / 2); Q.col.push(0.6 * sh * tint[0] * (2 - hue) * hj, 0.67 * sh * tint[1], 0.68 * sh * tint[2] * hue * bj); }
    }
  });
  /* of each crossed pair one card casts the crown's shadow, its twin (leaf2) only shows: half the leaves in the sun's shadow pass */
  for (const [Q, key] of Bq === A ? [[A, 'leaf']] : [[A, 'leaf'], [Bq, 'leaf2']]) { if (!Q.pos.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(Q.col, 3)); K.add(key, g); }
}
/* low planting inside a rectangle: mounded shrubs and tufts of grass */
export function shrubs(K, x0, z0, x1, z1, y, seed = 1, hgt = 0.6) {
  const R = rnd(seed * 101 + 7), area = Math.abs((x1 - x0) * (z1 - z0)), n = Math.max(2, Math.round(area / 0.9));
  for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (0.1 + 0.8 * R()), z = z0 + (z1 - z0) * (0.15 + 0.7 * R()), r = 0.3 + R() * 0.3, hh = hgt * (0.6 + R() * 0.7);
    K.add('leafCore', leafCore(x, y + hh * 0.38, z, r * 0.85, hh * 0.4, r * 0.85, seed * 53 + i, 1)); K.add(K.parts ? 'leaf2' : 'leaf', leafBlob(x, y + hh * 0.52, z, r * 1.15, hh * 0.58, r * 1.15, 42, /* v280 shaped hedge, not blob */ seed * 53 + i, 0.2)); }
}
/* a planter box of k (default dark steel) with soil and planting; top of wall at y + h */
export function planter(K, x, y, z, w, d, h = 0.55, seed = 1, k = 'planter', withTree = 0) {
  K.rbox(k, w, h, d, x, y + h / 2, z, 0.03); K.box('soil', w - 0.16, 0.04, d - 0.16, x, y + h + 0.005, z);
  shrubs(K, x - w / 2 + 0.1, z - d / 2 + 0.1, x + w / 2 - 0.1, z + d / 2 - 0.1, y + h, seed);
  if (withTree) tree(K, x, y + h, z, withTree, seed);
}
/* a timber-slat bench on steel legs, length l along x (rot turns it about y) */
export function bench(K, x, y, z, l = 2, rot = 0, wood = 'oak') {
  const g = [], b = (k, w, h, d, px, py, pz, gr) => { const m = boxM(w, h, d, gr); m.translate(px, py, pz); g.push([k, m]); };
  for (let i = 0; i < 4; i++) b(wood, l, 0.045, 0.1, 0, 0.45, -0.18 + i * 0.12, 'x');
  for (const s of [-1, 1]) { b('dark', 0.06, 0.43, 0.44, s * (l / 2 - 0.25), 0.215, 0); }
  const m = new THREE.Matrix4().makeRotationY(rot).setPosition(x, y, z); for (const [k, q] of g) { q.applyMatrix4(m); K.add(k, q); }
}
/* a row of stainless hoops for bicycles, along x */
export function bikeRack(K, x, y, z, n = 4, rot = 0) {
  const m = new THREE.Matrix4().makeRotationY(rot).setPosition(x, y, z);
  for (let i = 0; i < n; i++) { const t = new THREE.TorusGeometry(0.38, 0.025, 8, 24, Math.PI); t.rotateY(Math.PI / 2); t.translate((i - (n - 1) / 2) * 0.8, 0.42, 0); t.applyMatrix4(m); K.add('alu', t);
    for (const s of [-1, 1]) { const c = new THREE.CylinderGeometry(0.025, 0.025, 0.42, 8); c.translate((i - (n - 1) / 2) * 0.8, 0.21, s * 0.38); c.applyMatrix4(m); K.add('alu', c); } }
}
export function bollard(K, x, y, z, h = 0.9) { K.cyl('alu', 0.07, 0.07, h, x, y + h / 2, z, 16); }
/* a slim street lamp with a lit head */
export function lamp(K, x, y, z, h = 5, rot = 0) {
  K.cyl('black', 0.045, 0.07, h, x, y + h / 2, z, 12); const c = Math.cos(rot), s = Math.sin(rot);
  K.bar('black', V(x, y + h, z), V(x + c * 0.9, y + h, z + s * 0.9), 0.05); const hd = boxM(0.5, 0.05, 0.16); hd.rotateY(-rot); hd.translate(x + c * 0.85, y + h - 0.04, z + s * 0.85); K.add('lit', hd);
}
/* the plot a landmark stands on: a paved plinth w x d with a kerb line, top at y = h. k is the paving material. */
export function plot(K, w, d, k = 'granite', h = 0.12) { K.box(k, w, h, d, 0, h / 2, 0); return h; }
/* a wood scan indoors, pulled toward grey as the same scan is out of doors (env.grade): a clone of a graded material does not carry
   the grade, so every indoor oak stood far more orange than the oak in the street (53rd) */
export function calm(m, sat = 0.5) { if (!m || !m.map || m.userData.calm) return m; m.userData.calm = sat;
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n\tdiffuseColor.rgb = mix( vec3( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), diffuseColor.rgb, ' + sat.toFixed(3) + ' );'); };
  m.customProgramCacheKey = () => 'calm' + sat; return m; }
