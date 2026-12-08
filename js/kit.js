/* Mind Curator World — the shared building kit: geometry helpers with real-world UVs, the material library,
   signs, screens that show the studio's real work, planting and street furniture. Every landmark is built from this. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { merge } from './env.js';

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
export function kit(M) {
  const P = {};
  const add = (k, g) => { if (!M[k]) throw new Error('kit: no material "' + k + '"'); (P[k] || (P[k] = [])).push(g); return g; };
  const box = (k, w, h, d, x, y, z, grain) => { const b = boxM(w, h, d, grain); b.translate(x, y, z); return add(k, b); };
  const bar = (k, a, b, t, t2) => add(k, beam(a, b, t, t2));
  const cyl = (k, r0, r1, h, x, y, z, seg = 24) => { const c = new THREE.CylinderGeometry(r0, r1, h, seg); c.translate(x, y, z); return add(k, c); };
  /* a rounded box, for anything a hand or an eye comes close to */
  const rbox = (k, w, h, d, x, y, z, r = 0.04) => { const b = metreUV(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01))); b.translate(x, y, z); return add(k, b); };
  const done = (group, opts = {}) => { const out = []; for (const k in P) { const m = new THREE.Mesh(merge(P[k]), M[k]); m.castShadow = opts.cast !== false && !M[k].transparent; m.receiveShadow = true; m.userData.k = k; group.add(m); out.push(m); } return out; };
  /* a steel balustrade from a to b: posts, a top rail and wires */
  const rail = (a, b, h = 1.05, k = 'dark') => {
    const n = Math.max(1, Math.round(a.distanceTo(b) / 1.15));
    for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); bar(k, p, p.clone().setY(p.y + h), 0.045); }
    bar(k, a.clone().setY(a.y + h), b.clone().setY(b.y + h), 0.06, 0.04);
    for (const f of [0.25, 0.5, 0.75]) bar(k, a.clone().setY(a.y + h * f), b.clone().setY(b.y + h * f), 0.018);
  };
  /* a glass balustrade: clear panels between slim posts with a handrail */
  const glassRail = (a, b, h = 1.1) => { const mid = a.clone().lerp(b, 0.5), d = b.clone().sub(a), len = d.length(), g = boxM(len, h - 0.1, 0.02); g.rotateY(-Math.atan2(d.z, d.x)); g.translate(mid.x, mid.y + h / 2, mid.z); add('glassClear', g); bar('alu', a.clone().setY(a.y + h), b.clone().setY(b.y + h), 0.05, 0.03); };
  return { add, box, bar, cyl, rbox, rail, glassRail, done, parts: P };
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
export const workImg = (i, manager) => { const w = workItems(); if (!w.length) return Promise.resolve(null); return loadImg(w[((i % w.length) + w.length) % w.length].img + '?v=' + (window.MC && MC.V || 1), manager); };
/* draw an image to cover a rectangle, cropped from the top like a web page */
export function cover(g, im, x, y, w, h) { if (!im) { g.fillStyle = '#d9d7d1'; g.fillRect(x, y, w, h); return; } const s = Math.max(w / im.width, h / im.height); g.drawImage(im, (im.width - w / s) / 2, 0, w / s, h / s, x, y, w, h); }
/* a lit display: draw(g, W, H) paints the canvas; returns a mesh w x h metres facing +z */
export function screen(env, w, h, draw, o = {}) {
  const W = o.px || 1024, H = Math.round(W * h / w), c = document.createElement('canvas'); c.width = W; c.height = H; draw(c.getContext('2d'), W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: o.glow ?? 0.7, roughness: 0.15, metalness: 0 }));
  return m;
}
/* the standard picture for a screen: one real site from the studio's work, with its name under it */
export async function workScreen(env, manager, i, w, h, o = {}) {
  const it = workItems()[((i % Math.max(1, workItems().length)) + workItems().length) % Math.max(1, workItems().length)], im = await workImg(i, manager);
  return screen(env, w, h, (g, W, H) => { g.fillStyle = o.bg || '#f3f1ec'; g.fillRect(0, 0, W, H); const bar = o.caption === false ? 0 : Math.round(H * 0.1); cover(g, im, 0, 0, W, H - bar);
    if (bar) { g.fillStyle = '#111317'; g.font = '500 ' + Math.round(bar * 0.46) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText(it ? it.title : '', W * 0.04, H - bar / 2, W * 0.92); } }, o);
}

/* ---------- the material library ---------- */
function paneNormals(env, bay, floor) {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = rnd(9);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = 'rgb(' + Math.round(128 + (R() - 0.5) * 9) + ',' + Math.round(128 + (R() - 0.5) * 9) + ',255)'; g.fillRect(i * 64, j * 64, 64, 64); }
  return env.canvasTex(c, false, 1 / (4 * bay), 1 / (4 * floor));
}
function leafTexture(env) {
  /* one spray of foliage: twigs carrying many small pointed leaves, soft natural greens, drawn large so it stays crisp close up */
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = rnd(77);
  const leaf = (x, y, a, l, hue, li) => { g.save(); g.translate(x, y); g.rotate(a); const w = l * 0.36;
    const gr = g.createLinearGradient(0, -w, 0, w); gr.addColorStop(0, 'hsl(' + hue + ',' + (38 + R() * 12) + '%,' + (li + 4) + '%)'); gr.addColorStop(1, 'hsl(' + (hue + 6) + ',42%,' + (li - 8) + '%)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.3, -w, l * 0.75, -w * 0.8, l, 0); g.bezierCurveTo(l * 0.75, w * 0.8, l * 0.3, w, 0, 0); g.fill();
    g.strokeStyle = 'hsla(' + hue + ',30%,' + (li + 16) + '%,0.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(l * 0.06, 0); g.lineTo(l * 0.92, 0); g.stroke(); g.restore(); };
  for (let t = 0; t < 44; t++) {
    const a0 = R() * TAU, r0 = R() * N * 0.12, len = N * (0.2 + R() * 0.2); let x = N / 2 + Math.cos(a0) * r0, y = N / 2 + Math.sin(a0) * r0, a = a0 + (R() - 0.5) * 0.5;
    const n = 9 + Math.round(R() * 6), st = len / n; g.strokeStyle = '#3a2f22'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y); const P = [];
    for (let i = 0; i < n; i++) { a += (R() - 0.5) * 0.35; x += Math.cos(a) * st; y += Math.sin(a) * st; g.lineTo(x, y); P.push([x, y, a]); } g.stroke();
    for (const [px, py, pa] of P) for (const sd of [-1, 1]) { if (Math.hypot(px - N / 2, py - N / 2) > N * 0.44) continue; leaf(px, py, pa + sd * (0.7 + R() * 0.5), 40 + R() * 30, 86 + R() * 22, 25 + R() * 14); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
function leafCoreTexture(env) {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = rnd(31); g.fillStyle = '#1c2c10'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 900; i++) { const x = R() * N, y = R() * N, a = R() * TAU, l = 5 + R() * 6; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'hsl(' + (84 + R() * 24) + ',' + (26 + R() * 14) + '%,' + (14 + R() * 14) + '%)'; g.beginPath(); g.ellipse(0, 0, l, l * 0.42, 0, 0, TAU); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = env.aniso; return t;
}
/* the solid heart of a bush or crown: a lumpy ball, so foliage never breaks into dots far away */
export function leafCore(cx, cy, cz, rx, ry, rz, seed, detail = 2) {
  const g = new THREE.IcosahedronGeometry(1, detail), nr = new Float32Array(g.attributes.position.count * 3), p = g.attributes.position, R = rnd(seed * 97 + 3), ph = [R() * 9, R() * 9, R() * 9], uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.8 + 0.13 * Math.sin(x * 5 + ph[0]) * Math.cos(z * 4.3 + ph[1]) + 0.09 * Math.sin(y * 6.1 + ph[2] + x * 3);
    p.setXYZ(i, cx + x * rx * k, cy + y * ry * k, cz + z * rz * k); nr[i * 3] = x / rx; nr[i * 3 + 1] = y / ry + 0.25; nr[i * 3 + 2] = z / rz; { const l = Math.hypot(nr[i * 3], nr[i * 3 + 1], nr[i * 3 + 2]); nr[i * 3] /= l; nr[i * 3 + 1] /= l; nr[i * 3 + 2] /= l; } uv[i * 2] = (Math.atan2(z, x) / TAU) * Math.max(1, Math.round(rx * 5)); uv[i * 2 + 1] = y * ry * 1.2; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); return g.index ? g.toNonIndexed() : g;
}
let _M = null;
export function materials(env) {
  if (_M) return _M;
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const glass = (c, bay, fl, r) => std({ color: c, metalness: 1, roughness: r || 0.06, envMapIntensity: 1.2, normalMap: paneNormals(env, bay, fl), normalScale: new THREE.Vector2(0.35, 0.35) });
  /* wood: grain always along texture V. size = metres one tile covers. Scans whose boards run across the picture are turned. */
  const wood = (name, size, turn, tint) => { const m = env.pbr(name, size, { metalness: 0 }); if (turn) for (const k of ['map', 'normalMap', 'aoMap']) m[k].rotation = Math.PI / 2; if (tint) m.color.set(tint); return m; };
  const tinted = (name, size, tint, o) => { const m = env.pbr(name, size, Object.assign({ metalness: 0 }, o || {})); if (tint != null) m.color.set(tint); return m; };
  const M = {
    /* glass */
    glassA: glass(0x7d92a6, 1.5, 3.9), glassB: glass(0x8a9296, 1.8, 3.6), glassC: glass(0x8d877c, 1.35, 4.1), glassD: glass(0x6b7f8c, 3, 3.6, 0.09),
    lobby: std({ color: 0x56616a, metalness: 1, roughness: 0.05, envMapIntensity: 1.3 }),
    glassPlain: std({ color: 0x8fa3b3, metalness: 1, roughness: 0.07, envMapIntensity: 1.2 }),
    glassDark: std({ color: 0x1b1f24, metalness: 1, roughness: 0.05, envMapIntensity: 1.35 }),                         /* dark tinted glazing */
    glassW: std({ color: 0x241c16, metalness: 0.9, roughness: 0.06, emissive: 0xff9a45, emissiveIntensity: 0.38, envMapIntensity: 1.2 }), /* a window with a warm lit room behind */
    glassClear: std({ color: 0xcfe0e6, metalness: 0.9, roughness: 0.04, transparent: true, opacity: 0.22, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide }), /* see-through low-iron glass */
    /* metals */
    alu: std({ color: 0xb4b8bc, metalness: 1, roughness: 0.38 }), dark: std({ color: 0x3b3e44, metalness: 0.7, roughness: 0.45 }),
    black: std({ color: 0x131417, metalness: 0.6, roughness: 0.5 }), steelW: std({ color: 0xeceae4, metalness: 0.25, roughness: 0.42 }),
    bronze: std({ color: 0x6e4f2e, metalness: 1, roughness: 0.42 }), brass: std({ color: 0xb8975a, metalness: 1, roughness: 0.3 }),
    plate: tinted('metal_plate_02', 3, 0x8d9094, { metalness: 1 }), seam: tinted('box_profile_metal_sheet', 2.4, 0x55585c, { metalness: 1 }),
    corten: tinted('rusty_metal_04', 3.2, 0xd08a5c, { metalness: 0.35 }), yellow: std({ color: 0xd8a013, metalness: 0.35, roughness: 0.5 }),
    /* stone, concrete, brick */
    panels: tinted('concrete_panels', 3.6), wall: tinted('concrete_wall_008', 3.2), tiles: tinted('rectangular_facade_tiles', 2.4), stone: tinted('marble_01', 3),
    granite: tinted('granite_tile_04', 3), pavers: tinted('concrete_pavers_02', 1.3), asphalt: tinted('asphalt_04', 2.6, 0xa9a9a9),
    cobble: tinted('cobblestone_05', 1.5), paving: tinted('rectangular_paving', 2.6, 0xb9b7b2), basalt: tinted('rock_wall_08', 2.6, 0x77777c),
    limestone: tinted('stone_tile_wall', 2.8, 0xf3ead9), brick: tinted('white_sandstone_bricks_03', 1.25, 0xfff6ea),
    white: tinted('white_plaster_02', 3, 0xf1efea, { map: null }), concreteD: tinted('concrete_wall_008', 3.2, 0x6f7072),
    /* wood: grain along V */
    cedar: wood('japanese_cedar_planks', 1.7, false), deck: wood('wood_floor_deck', 1.8, true, 0xd8c2a8), oak: wood('oak_wood_planks', 1.6, true, 0xf0d9b6), timber: wood('brown_planks_09', 2.2, true),
    /* the rest */
    soil: std({ color: 0x2a2520, roughness: 1 }), cream: std({ color: 0xd9b98a, roughness: 0.7 }), lit: std({ color: 0x2a2018, emissive: 0xffb866, emissiveIntensity: 1.1, roughness: 0.9 }),
    water: new THREE.MeshPhysicalMaterial({ color: 0x0d1a1e, roughness: 0.03, metalness: 0.6, envMapIntensity: 1.3 }),
    leaf: std({ map: leafTexture(env), alphaTest: 0.33, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.82, metalness: 0, envMapIntensity: 0.3, vertexColors: true }), leafCore: std({ map: leafCoreTexture(env), roughness: 0.95, metalness: 0, envMapIntensity: 0.15 }), bark: std({ color: 0x4a3c30, roughness: 0.95 })
  };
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
      uv.push((a1 * ct - b1 * sn + 1) / 2, (a1 * sn + b1 * ct + 1) / 2); col.push(sh, sh, sh); }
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

/* a small street tree: tapered trunk, a few limbs, a crown of several blobs. Adds to kit K under 'bark' and 'leaf'. */
export function tree(K, x, y, z, h = 6, seed = 1) {
  const R = rnd(seed * 7919 + 13), th = h * 0.42, s = h / 6, lean = (R() - 0.5) * 0.25 * s;
  /* trunk in two tapering lengths with a slight lean, then limbs that fork once */
  const fork = V(x + lean, y + th, z + (R() - 0.5) * 0.2 * s);
  { const g = new THREE.CylinderGeometry(0.075 * s, 0.14 * s, th, 12, 3); g.translate(0, th / 2, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = p.getY(i) / th; p.setX(i, p.getX(i) + lean * f * f + x); p.setZ(i, p.getZ(i) + (fork.z - z) * f * f + z); p.setY(i, p.getY(i) + y); } g.computeVertexNormals(); K.add('bark', g); }
  const clump = (c, r, sd, n) => { K.add('leafCore', leafCore(c.x, c.y, c.z, r * 0.6, r * 0.5, r * 0.6, sd)); K.add('leaf', leafBlob(c.x, c.y, c.z, r, r * 0.8, r, n, sd, 0.3 * s + 0.08)); };
  const nl = 5;
  for (let i = 0; i < nl; i++) { const a = (i + R() * 0.7) / nl * TAU, l = h * (0.26 + R() * 0.1), mid = V(fork.x + Math.cos(a) * l * 0.5, fork.y + l * 0.62, fork.z + Math.sin(a) * l * 0.5);
    K.bar('bark', fork.clone().setY(fork.y - 0.1 * s), mid, 0.06 * s);
    for (let j = 0; j < 2; j++) { const a2 = a + (j ? 0.7 : -0.5) + (R() - 0.5) * 0.4, l2 = h * (0.16 + R() * 0.08), tip = V(mid.x + Math.cos(a2) * l2, mid.y + l2 * (0.45 + R() * 0.5), mid.z + Math.sin(a2) * l2);
      K.bar('bark', mid, tip, 0.035 * s); clump(tip, h * (0.15 + R() * 0.04), seed * 31 + i * 7 + j, 38); } }
  clump(V(fork.x, y + h * 0.84, fork.z), h * 0.2, seed * 17 + 5, 55); clump(V(fork.x, y + h * 0.66, fork.z), h * 0.19, seed * 17 + 9, 30);
}
/* low planting inside a rectangle: mounded shrubs and tufts of grass */
export function shrubs(K, x0, z0, x1, z1, y, seed = 1, hgt = 0.6) {
  const R = rnd(seed * 101 + 7), area = Math.abs((x1 - x0) * (z1 - z0)), n = Math.max(2, Math.round(area / 0.9));
  for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (0.1 + 0.8 * R()), z = z0 + (z1 - z0) * (0.15 + 0.7 * R()), r = 0.3 + R() * 0.3, hh = hgt * (0.6 + R() * 0.7);
    K.add('leafCore', leafCore(x, y + hh * 0.4, z, r * 0.68, hh * 0.42, r * 0.68, seed * 53 + i, 2)); K.add('leaf', leafBlob(x, y + hh * 0.5, z, r * 1.05, hh * 0.62, r * 1.05, 30, seed * 53 + i, 0.2)); }
}
/* a planter box of k (default dark steel) with soil and planting; top of wall at y + h */
export function planter(K, x, y, z, w, d, h = 0.55, seed = 1, k = 'dark', withTree = 0) {
  K.box(k, w, h, d, x, y + h / 2, z); K.box('soil', w - 0.16, 0.04, d - 0.16, x, y + h + 0.005, z);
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
