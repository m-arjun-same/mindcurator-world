/* Mind Curator World — inside the Studio: a two-storey hall within the black podium. Honed dark stone underfoot, black steel
   plate and warm oak on the walls, lines of light overhead. A faceted reception desk cut like the building, a gallery of live
   work under the upper floor, an oak stair along the west wall up to a lounge with a long window over the forecourt.
   The walls carry the studio's own words and work (data.js, work.js). Built only when someone comes near, thrown away when
   they leave. Local metres of the studio building: floor at y = 0; the doorway passage arrives through the front wall
   (z = R.z1) between x = DX0 and DX1; the upper floor is at y = UP. */
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { boxM, metreUV, materials, kit, V, screen, workScreen } from './kit.js?v=215';
import { furniture, carafe, rugPlane, floorLamp } from './inkit.js?v=215';

const F = (w, px) => w + ' ' + px + 'px "Helvetica Neue", Helvetica, Arial, sans-serif';
const UP = 4.6, RISE = UP / 28, GO = 0.30;
/* the words on the walls: the studio's own, from data.js */
const DRAW = {
  livework: [10, 0.62, (g, W, H) => { g.fillStyle = (() => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#fffdf8'); gr.addColorStop(0.55, '#faf5ea'); gr.addColorStop(1, '#f3ead9'); return gr; })(); g.fillRect(0, 0, W, H); g.fillStyle = '#ff7d1f'; g.fillRect(0, 0, W * 0.34, Math.max(2, H * 0.008)); g.fillStyle = '#191410'; g.font = F(300, H * 0.62); g.textBaseline = 'middle'; g.fillText('Live work', 0, H / 2); g.fillStyle = '#6f6252'; g.font = F(400, H * 0.3); g.textAlign = 'right'; g.fillText(((window.MC || {}).WORK || []).length + ' real, working sites', W, H / 2); }, { px: 2048, glow: 0.8 }],
  process: [11, 4.6, (g, W, H) => { const steps = (window.MC || {}).STEPS || []; g.fillStyle = (() => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#fffdf8'); gr.addColorStop(0.55, '#faf5ea'); gr.addColorStop(1, '#f3ead9'); return gr; })(); g.fillRect(0, 0, W, H); g.fillStyle = '#ff7d1f'; g.fillRect(0, 0, W * 0.34, Math.max(2, H * 0.008));
    g.fillStyle = '#6f6252'; g.font = F(500, 26); g.textBaseline = 'alphabetic'; g.fillText('THE PROCESS', 70, 96); g.fillStyle = '#191410'; g.font = F(300, 104); g.fillText('How a website gets made.', 64, 216);
    steps.forEach((s, i) => { const cx = 70 + (i % 4) * 478, cy = 330 + Math.floor(i / 4) * 250; g.fillStyle = 'rgba(90,64,32,0.18)'; g.fillRect(cx, cy, 430, 2); g.fillStyle = '#ff7d1f'; g.font = F(400, 30); g.fillText(String(i + 1).padStart(2, '0'), cx, cy + 56);
      g.fillStyle = '#191410'; g.font = F(400, 44); g.fillText(s.name, cx, cy + 116, 430); g.fillStyle = '#6f6252'; g.font = F(400, 25); g.fillText(s.full, cx, cy + 160, 430); }); }, { px: 2048, glow: 0.75 }],
  packages: [8.6, 4.6, (g, W, H) => { const pk = (window.MC || {}).PACKAGES || [], C = (window.MC || {}).CONFIG || {}; g.fillStyle = (() => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#fffdf8'); gr.addColorStop(0.55, '#faf5ea'); gr.addColorStop(1, '#f3ead9'); return gr; })(); g.fillRect(0, 0, W, H); g.fillStyle = '#ff7d1f'; g.fillRect(0, 0, W * 0.34, Math.max(2, H * 0.008));
    g.fillStyle = '#6f6252'; g.font = F(500, 26); g.textBaseline = 'alphabetic'; g.fillText('PACKAGES', 70, 96);
    pk.forEach((p, i) => { const y = 170 + i * 222; g.fillStyle = 'rgba(90,64,32,0.18)'; g.fillRect(70, y - 52, W - 140, 2); g.fillStyle = '#191410'; g.font = F(300, 76); g.fillText(p.name, 70, y + 44);
      g.fillStyle = '#ff7d1f'; g.font = F(400, 50); g.textAlign = 'right'; g.fillText(C.SHOW_PRICES && p.inr ? p.inr + '  ' + p.usd : (p.quote || ''), W - 70, y + 40); g.textAlign = 'left';
      g.fillStyle = '#6f6252'; g.font = F(400, 30); g.fillText([p.sub, p.l, p.r].filter(Boolean).join('  \u00b7  '), 70, y + 104, W - 140); }); }, { px: 2048, glow: 0.75 }],
  contact: [6.2, 4.6, (g, W, H) => { const C = (window.MC || {}).CONFIG || {}; g.fillStyle = '#eeece6'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#5a5e66'; g.font = F(500, 30); g.textBaseline = 'alphabetic'; g.fillText('START WITH A FREE SAMPLE', 80, 120); g.fillStyle = '#111317'; g.font = F(300, 132); g.fillText('Talk to', 74, 300); g.fillText('the studio.', 74, 440);
    g.fillStyle = '#111317'; g.font = F(400, 58); let y = 640; for (const [k, v] of [['WhatsApp', C.PHONE_LABEL], ['Email', C.EMAIL], ['Instagram', C.INSTAGRAM ? '@' + C.INSTAGRAM : '']]) { if (!v) continue; g.fillStyle = '#5a5e66'; g.font = F(500, 28); g.fillText(k.toUpperCase(), 80, y); g.fillStyle = '#111317'; g.font = F(400, 62); g.fillText(v, 80, y + 76, W - 160); y += 190; }
    g.fillStyle = '#5a5e66'; g.font = F(400, 34); g.fillText('Mind Curator Studio \u00b7 Hyderabad', 80, H - 80); }, { px: 1400, glow: 0.7 }],
  facts: [8.2, 3.6, (g, W, H) => { g.fillStyle = (() => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#fffdf8'); gr.addColorStop(0.55, '#faf5ea'); gr.addColorStop(1, '#f3ead9'); return gr; })(); g.fillRect(0, 0, W, H); g.fillStyle = '#ff7d1f'; g.fillRect(0, 0, W * 0.34, Math.max(2, H * 0.008)); g.fillStyle = '#191410'; g.textBaseline = 'alphabetic'; g.font = F(300, 60);
    ((window.MC || {}).FACTS || []).slice(1).forEach((t, i) => { g.fillStyle = '#ff7d1f'; g.fillRect(90, 136 + i * 122 - 22, 26, 3); g.fillStyle = '#191410'; g.fillText(t, 150, 136 + i * 122, W - 240); }); }, { px: 2048, glow: 0.7 }]
};

const EDGE0 = -3.5;
export async function buildInterior(env, manager, o) {
  const G = new THREE.Group(), M0 = materials(env), own = [], R = o.ROOM, CH = R.h, W = o.WIN, cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2, wx = R.x1 - R.x0, wz = R.z1 - R.z0;
  const tint = (m, c, e, q) => { const k = m.clone(); k.color.set(c); k.envMapIntensity = e; Object.assign(k, q || {}); own.push(k); return k; };
  const std = (q) => { const k = new THREE.MeshStandardMaterial(q); own.push(k); return k; };
  const M = {
    /* a dark hall, but a lit one: honed stone that takes the light of the ceiling lines, concrete and plate that show their surface */
    floor: tint(M0.granite, 0x6c6e72, 0.5, { roughness: 0.34, roughnessMap: null }), wall: tint(M0.concreteD, 0xa3a4a6, 0.5), plate: tint(o.black, 0xffffff, 0.7, { metalness: 0.25, roughness: 0.55 }), ceil: std({ color: 0x3c3e43, roughness: 0.9 }) /* (was near black: the hall had no lid, only white lines in a void) */, raft: std({ color: 0x23252a, roughness: 0.95 }), rug: std({ color: 0x5d574e, roughness: 1 }), rugB: std({ color: 0x3b3833, roughness: 1 }), shade: std({ color: 0xd8cfbf, roughness: 0.9, emissive: 0xffd9a8, emissiveIntensity: 0.35 }), lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 1.3) }),
    steel: tint(M0.black, 0x1b1c20, 0.4), oak: tint(M0.oak, 0xb39a7e, 0.5), cedar: tint(M0.cedar, 0xffffff, 0.45), brass: tint(M0.brass, 0xb8975a, 0.9), felt: std({ color: 0x5b5c61, roughness: 0.96 }),
    /* (49th) the hall sofas are upholstered in a woven wool, drawn here: warp and weft in two tones, a fleck through it. They read as grey plastic before */
    weave: (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#8f8778'; g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 4) for (let x = 0; x < 256; x += 4) { const o = ((x + y) / 4) & 1, n = ((x * 73 + y * 151) % 17) / 17; g.fillStyle = o ? 'rgba(255,248,232,' + (0.1 + n * 0.12) + ')' : 'rgba(40,32,24,' + (0.1 + n * 0.14) + ')'; g.fillRect(x, y, o ? 4 : 3, o ? 3 : 4); }
      for (let i = 0; i < 900; i++) { g.fillStyle = i % 3 ? 'rgba(250,240,220,0.16)' : 'rgba(30,24,18,0.2)'; g.fillRect((i * 197) % 256, (i * 89) % 256, 2, 1); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 7); t.anisotropy = env.aniso || 4;
      return std({ map: t, color: 0xd9d2c4, roughness: 1 }); })(),
    weaveD: std({ color: 0x8a5a3c, roughness: 0.98 }), hide: std({ color: 0x6b5340, roughness: 0.7 }),
    glassClear: M0.glassClear, alu: tint(M0.alu, 0x9a9da2, 0.6), soil: M0.soil, light: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.1, 1.7) }), glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.15, 0.75) }),
    paper: std({ color: 0xe6e2d8, roughness: 0.8 }), ink: std({ color: 0x15161a, roughness: 0.6 })
  };
  own.push(M.light, M.glow);
  const K = kit(M), KB = kit(M) /* furniture: walked round, never stood on */, KG = kit(M) /* what hangs: in nobody's way */, seats = [];
  /* the light the lines and lamps leave on stone and wall: soft warm pools, added over what is there */
  const poolT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,226,190,1)'); r.addColorStop(0.5, 'rgba(255,214,170,0.38)'); r.addColorStop(1, 'rgba(255,200,150,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const poolM = new THREE.MeshBasicMaterial({ map: poolT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.3, toneMapped: false, fog: false }); own.push(poolM);
  const lights = new THREE.Group(); lights.userData.ghost = true; lights.userData.fuse = true; G.add(lights);
  const pool = (x, y, z, w, d, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), poolM); if (ry == null) m.rotation.x = -Math.PI / 2; else m.rotation.y = ry; m.position.set(x, y, z); m.renderOrder = 2; lights.add(m); };

  /* ---- the shell: floor, ceiling, walls with the doorway and the long window cut out of the front ---- */
  K.box('floor', wx, 0.04, wz, cx, 0, cz);
  K.box('ceil', wx + 0.6, 0.3, wz + 0.6, cx, CH + 0.15, cz);
  K.box('plate', 0.3, CH, wz, R.x0 - 0.15, CH / 2, cz); K.box('plate', 0.3, CH, wz, R.x1 + 0.15, CH / 2, cz);
  K.box('wall', wx + 0.6, CH, 0.3, cx, CH / 2, R.z0 - 0.15);
  { const z = R.z1 + 0.15, band = (x0, x1, y0, y1) => K.box('plate', x1 - x0, y1 - y0, 0.3, (x0 + x1) / 2, (y0 + y1) / 2, z);
    band(R.x0, o.DX0, 0, o.DH); band(o.DX1, R.x1, 0, o.DH); band(R.x0, R.x1, o.DH, W.y0); band(R.x0, W.x0, W.y0, W.y1); band(W.x1, R.x1, W.y0, W.y1); band(R.x0, R.x1, W.y1, CH); }
  /* oak boards lining the back wall of the hall above the upper floor, with a line of light under them */
  for (let x = R.x0 + 0.4; x < R.x1 - 0.3; x += 0.42) K.box('cedar', 0.36, CH - UP - 0.5, 0.05, x + 0.18, UP + (CH - UP) / 2 + 0.1, R.z0 + 0.03);
  /* lines of light in the ceiling, running from the door towards the work */
  for (let x = R.x0 + 2.5; x < R.x1 - 1; x += 3.6) K.box('light', 0.08, 0.02, wz - 2.4, x, CH - 0.011, cz);
  for (const z of [R.z0 + 0.4, R.z1 - 0.4]) K.box('light', wx - 1.2, 0.02, 0.06, cx, CH - 0.011, z);
  /* between the lines of light the ceiling is hung with dark felt rafts, a hand below the slab: the lid of the hall has depth, and the lines sit in slots */
  for (let x = R.x0 + 2.5 + 1.8; x < R.x1 - 1.6; x += 3.6) for (let z = EDGE0 + 0.4; z < R.z1 - 3; z += 4.3) KG.box('raft', 2.9, 0.09, 3.9, x, CH - 0.34, z + 1.95);
  /* what those lines leave on the open floor of the hall, and on the plate walls either side */
  for (let x = R.x0 + 2.5; x < 14; x += 3.6) pool(x, 0.045, (EDGE0 + R.z1) / 2, 4.6, R.z1 - EDGE0 + 1.5);
  pool(R.x0 + 0.012, 5.2, 4.5, 15, 9, Math.PI / 2); pool(cx, CH - 2.6, R.z0 + 0.012, wx - 2, 6, 0);

  /* ---- the upper floor: a deck across the back, a gallery down the east side, a lounge at the window ---- */
  const EDGE = -3.5, GX = 14.5, LX = 10.5, LZ = 5.5, SX = R.x0 + 1.8;        /* deck edge, gallery edge, lounge edges, stair's open side */
  const slab = (x0, x1, z0, z1) => { K.box('steel', x1 - x0, 0.3, z1 - z0, (x0 + x1) / 2, UP - 0.15, (z0 + z1) / 2); K.box('oak', x1 - x0, 0.022, z1 - z0, (x0 + x1) / 2, UP + 0.011, (z0 + z1) / 2, 'x'); };
  slab(R.x0, R.x1, R.z0, EDGE); slab(LX, R.x1, LZ, R.z1);
  /* the gallery, with a hole for the lift against the east wall (js/studio.js makes the lift; here its core: black plate like the walls, a brass line at the head of each doorway) */
  { const LF = o.LIFT, x0 = LF.x - 1.1, za = LF.z - 1.2, zb = LF.z + 1.2, top = UP + 2.95;
    slab(GX, R.x1, EDGE, za); slab(GX, R.x1, zb, LZ); slab(GX, x0, za, zb);
    for (const z of [za, zb]) K.box('plate', R.x1 - x0, top, 0.1, (x0 + R.x1) / 2, top / 2, z);
    K.box('plate', 0.1, UP - 0.3 - 2.6, zb - za, x0 + 0.05, (2.6 + UP - 0.3) / 2, LF.z); K.box('plate', 0.1, top - UP - 2.6, zb - za, x0 + 0.05, (UP + 2.6 + top) / 2, LF.z);
    K.box('steel', R.x1 - x0 + 0.06, 0.06, zb - za + 0.16, (x0 + R.x1) / 2, top + 0.03, LF.z);
    for (const y of [2.63, UP + 2.63]) K.box('brass', 0.03, 0.03, zb - za + 0.1, x0 - 0.02, y, LF.z); }
  /* the soffit under it: lines of light over the gallery of work */
  for (let x = R.x0 + 3; x < R.x1 - 1; x += 3.4) K.box('light', 0.06, 0.02, EDGE - R.z0 - 1.6, x, UP - 0.311, (R.z0 + EDGE) / 2);
  for (let x = R.x0 + 3; x < R.x1 - 1; x += 3.4) pool(x, 0.045, (R.z0 + EDGE) / 2, 3.6, EDGE - R.z0);
  /* a brass line along every open edge, glass above it */
  const edge = (a, b) => { const mid = a.clone().lerp(b, 0.5), d = b.clone().sub(a), ax = Math.abs(d.x) > Math.abs(d.z); K.box('brass', ax ? d.length() : 0.03, 0.05, ax ? 0.03 : d.length(), mid.x, UP - 0.1, mid.z); K.glassRail(a.clone().setY(UP), b.clone().setY(UP), 1.1); };
  edge(V(SX, 0, EDGE), V(GX, 0, EDGE)); edge(V(GX, 0, EDGE), V(GX, 0, LZ)); edge(V(GX, 0, LZ), V(LX, 0, LZ)); edge(V(LX, 0, LZ), V(LX, 0, R.z1));
  /* columns in dark plate under the edges */
  for (const [x, z] of [[-6, EDGE - 0.4], [3, EDGE - 0.4], [GX - 0.1, EDGE - 0.4], [GX + 0.3, LZ - 0.4], [LX + 0.4, LZ + 0.4]]) K.box('plate', 0.5, UP - 0.3, 0.5, x, (UP - 0.3) / 2, z);

  /* ---- the stair: oak treads on two black steel strings, rising along the west wall from the hall to the deck ---- */
  { const z0 = EDGE + 27 * GO, xm = (R.x0 + SX) / 2;
    for (let i = 1; i <= 27; i++) { const y = i * RISE, z = z0 - (i - 0.5) * GO; K.box('oak', SX - R.x0 - 0.12, 0.05, GO + 0.03, xm, y - 0.025, z, 'x'); K.box('steel', SX - R.x0 - 0.2, RISE - 0.05, 0.012, xm, y - 0.05 - (RISE - 0.05) / 2, z + GO / 2 - 0.01); }
    for (const x of [R.x0 + 0.05, SX - 0.05]) K.bar('steel', V(x, -0.16, z0 + 0.1), V(x, UP - 0.16, EDGE + 0.1), 0.06, 0.34);
    K.rail(V(SX - 0.05, 0, z0 + 0.15), V(SX - 0.05, UP, EDGE), 1.05, 'steel'); K.bar('brass', V(R.x0 + 0.09, 1.0, z0 + 0.15), V(R.x0 + 0.09, UP + 1.0, EDGE), 0.035);
    K.box('light', 0.03, 0.02, 0.6, R.x0 + 0.03, 0.02, z0 + 0.6); }

  /* ---- the hall: a reception desk cut like the building, an oak slab on it ---- */
  { const dx = -6.6, dz = 8.6, pts = [[-2.6, 0, -0.5], [2.4, 0, -0.62], [2.75, 0, 0.5], [-2.3, 0, 0.62], [-2.9, 1.02, -0.72], [2.6, 1.02, -0.8], [3.05, 1.02, 0.42], [-2.5, 1.02, 0.72], [0.4, 0.55, 0.95]].map((p) => V(p[0] + dx, p[1], p[2] + dz));
    const g = new ConvexGeometry(pts); KB.add('plate', metreUV(g.index ? g.toNonIndexed() : g)); KB.rbox('oak', 6.1, 0.06, 1.7, dx, 1.06, dz - 0.05, 0.02); KB.box('glow', 5.0, 0.02, 0.02, dx, 0.03, dz + 0.72); }
  /* two long oak benches on black steel, facing the work */
  const benchAt = (x, y, z, l, face) => { const c = Math.cos(face), s = Math.sin(face), ax = Math.abs(c) > 0.5; KB.rbox('oak', ax ? l : 0.6, 0.07, ax ? 0.6 : l, x, y + 0.425, z, 0.02); for (const t of [-l / 2 + 0.35, l / 2 - 0.35]) KB.box('steel', ax ? 0.05 : 0.5, 0.39, ax ? 0.5 : 0.05, x + (ax ? t : 0), y + 0.195, z + (ax ? 0 : t));
    for (let t = -l / 2 + 0.7; t <= l / 2 - 0.69; t += 1.0) seats.push([x + (ax ? t : 0), y, z + (ax ? 0 : t), face]); };
  benchAt(-4.4, 0.02, -7.0, 4.4, Math.PI); benchAt(6.6, 0.02, -7.0, 4.4, Math.PI); benchAt(1.5, 0.02, 3.2, 3.4, 0);
  /* a sofa: upholstered seat and back on a black plinth. face: the way a sitter looks */
  const sofa = (x, y, z, l, face) => { const g = [], b = (k, w, h, d, px, py, pz, r) => { const m = r ? metreUV(new RoundedBoxGeometry(w, h, d, 3, r)) : metreUV(new THREE.BoxGeometry(w, h, d)); m.translate(px, py, pz); g.push([k, m]); };
    /* (49th) a made sofa: short oak legs, a slim frame, low rounded arms, deep loose cushions that overhang a little, a scatter cushion at each end */
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b('oak', 0.05, 0.13, 0.05, sx * (l / 2 - 0.1), 0.065, -0.02 + sz * 0.36);
    b('weave', l, 0.14, 0.9, 0, 0.2, -0.02, 0.05); b('weave', l - 0.3, 0.5, 0.14, 0, 0.5, -0.4, 0.06); for (const sx of [-1, 1]) b('weave', 0.2, 0.34, 0.9, sx * (l / 2 - 0.1), 0.42, -0.02, 0.09);
    const n = Math.max(1, Math.round((l - 0.4) / 0.85)), cw = (l - 0.4) / n;
    for (let i = 0; i < n; i++) { const cx0 = -(l - 0.4) / 2 + (i + 0.5) * cw; b('weave', cw - 0.014, 0.17, 0.7, cx0, 0.35, 0.09, 0.075); const bk = metreUV(new RoundedBoxGeometry(cw - 0.03, 0.44, 0.2, 4, 0.09)); bk.rotateX(-0.2); bk.translate(cx0, 0.64, -0.27); g.push(['weave', bk]); }
    for (const sx of [-1, 1]) { const cu = metreUV(new RoundedBoxGeometry(0.42, 0.42, 0.13, 4, 0.06)); cu.rotateX(-0.3); cu.rotateY(sx * 0.5); cu.rotateZ(sx * 0.12); cu.translate(sx * (l / 2 - 0.4), 0.62, -0.12); g.push(['weaveD', cu]); }
    const m = new THREE.Matrix4().makeRotationY(face).setPosition(x, y, z); for (const [k, q] of g) { q.applyMatrix4(m); KB.add(k, q); }
    for (let i = 0; i < n; i++) { const t = -(l - 0.4) / 2 + (i + 0.5) * cw; seats.push([x + Math.cos(face) * t + Math.sin(face) * 0.02, y, z - Math.sin(face) * t + Math.cos(face) * 0.02, face]); } };
  const table = (x, y, z, w, d) => { KB.rbox('oak', w, 0.05, d, x, y + 0.36, z, 0.02); KB.box('steel', w - 0.3, 0.33, 0.05, x, y + 0.17, z); };
  /* in the hall, west of the way in from the door: two sofas across a low table on a rug, a standing lamp at the corner. The floor between
     the desk and the work was bare stone from wall to wall */
  { const lx = -8.2, lz = 1.4, y = 0.02; sofa(lx, y, lz - 2.1, 3.0, 0); sofa(lx, y, lz + 2.1, 3.0, Math.PI); table(lx, y, lz, 1.8, 0.8);
    rugPlane(KG, 'rugB', lx, y - 0.006, lz, 5.2, 6.6); rugPlane(KG, 'rug', lx, y - 0.003, lz, 4.8, 6.2); floorLamp(KB, lx + 2.2, y, lz - 2.3, 'steel'); pool(lx, 0.05, lz, 6.5, 7.5);
    (seats.things || (seats.things = [])).push(['sofa', lx, y, lz - 2.1, 'the sofas in the hall']); }
  /* a rug under the meeting table */
  rugPlane(KG, 'rugB', 9.0, 0.014, 3.0, 5.6, 4.4); rugPlane(KG, 'rug', 9.0, 0.017, 3.0, 5.2, 4.0);
  /* the lounge at the window, and a second group on the deck looking down the hall */
  sofa(15.2, UP + 0.022, 8.2, 3.0, 0); sofa(12.3, UP + 0.022, 10.6, 2.2, Math.PI / 2); table(15.2, UP + 0.022, 10.5, 1.8, 0.8);
  sofa(2, UP + 0.022, -7.2, 3.0, 0); sofa(-3.4, UP + 0.022, -6.2, 2.2, Math.PI / 2); table(2, UP + 0.022, -5.2, 1.8, 0.8);
  /* a long work table with stools on the deck, by the oak wall */
  { KB.rbox('oak', 5.2, 0.07, 1.1, 11, UP + 0.72, -9.6, 0.02); for (const sx of [-2.2, 2.2]) KB.box('steel', 0.06, 0.68, 0.9, 11 + sx, UP + 0.36, -9.6);
    for (const sx of [-1.5, 0]) { KB.cyl('hide', 0.2, 0.2, 0.06, 11 + sx, UP + 0.45, -8.3, 24); KB.cyl('steel', 0.03, 0.03, 0.42, 11 + sx, UP + 0.23, -8.3, 10); KB.cyl('steel', 0.17, 0.17, 0.02, 11 + sx, UP + 0.032, -8.3, 20); seats.push([11 + sx, UP + 0.022, -8.3, Math.PI]); } }

  /* and at its east end a chair drawn up to the table, where the third stool stood: for whoever he gives a desk here */
  { const x = 12.5, y = UP + 0.022, z = -8.72; KB.rbox('oak', 0.42, 0.05, 0.42, x, y + 0.405, z, 0.012); KB.rbox('hide', 0.45, 0.05, 0.45, x, y + 0.455, z - 0.005, 0.02);
    for (const sx of [-1, 1]) { KB.box('steel', 0.036, 0.4, 0.036, x + sx * 0.185, y + 0.2, z - 0.185); KB.box('steel', 0.036, 0.9, 0.036, x + sx * 0.185, y + 0.45, z + 0.2); }
    KB.rbox('oak', 0.4, 0.16, 0.024, x, y + 0.8, z + 0.215, 0.01); KB.rbox('oak', 0.34, 0.045, 0.022, x, y + 0.62, z + 0.205, 0.008); seats.push([x, y, z, Math.PI]); }

  /* ---- the meeting table in the hall: a long oak slab with a brass line let into it, on two blackened steel trestles; six
     chairs, three a side, so those called to it face each other; a bar of light hung low over it ---- */
  { const tx = 9.0, tz = 3.0, y = 0.02, L = 3.6, D = 1.15, F2 = furniture(KB, seats, { wood: 'oak', hide: 'hide', leg: 'steel' });
    KB.rbox('oak', L, 0.06, D, tx, y + 0.725, tz, 0.022, 'x'); KB.box('brass', L - 0.5, 0.004, 0.012, tx, y + 0.757, tz);
    KB.box('steel', L - 1.0, 0.09, 0.05, tx, y + 0.65, tz);                                             /* the spine under the slab */
    for (const sx of [-1, 1]) { const x = tx + sx * (L / 2 - 0.55); KB.box('steel', 0.06, 0.03, D - 0.2, x, y + 0.68, tz); KB.box('steel', 0.07, 0.02, D - 0.1, x, y + 0.01, tz);
      for (const sz of [-1, 1]) KB.bar('steel', V(x, y + 0.02, tz + sz * (D / 2 - 0.1)), V(x, y + 0.67, tz + sz * 0.16), 0.05, 0.03); }
    for (const i of [-1, 0, 1]) { F2.seat(tx + i * 1.15, y, tz - D / 2 - 0.36, 0); F2.seat(tx + i * 1.15, y, tz + D / 2 + 0.36, Math.PI); }
    (seats.things || (seats.things = [])).push(['table', tx - L / 2 - 0.6, y, tz, 'the meeting table']);
    /* on it: water, and what was being worked on */
    carafe(KB, tx + 0.15, y + 0.755, tz, 4);
    for (const [px, pz, r] of [[-0.95, -0.28, 0.12], [1.0, 0.27, -0.2], [-0.2, 0.3, 0.05]]) { const g = new THREE.BoxGeometry(0.21, 0.004, 0.297); g.rotateY(r); g.translate(tx + px, y + 0.759, tz + pz); KB.add('paper', g); }
    { const g = new THREE.BoxGeometry(0.16, 0.014, 0.23); g.rotateY(0.3); g.translate(tx - 1.25, y + 0.764, tz + 0.25); KB.add('ink', g); }
    /* the light over it */
    KG.box('steel', L - 0.6, 0.05, 0.07, tx, 2.12, tz); KG.box('light', L - 0.7, 0.012, 0.05, tx, 2.092, tz);
    for (const sx of [-1, 1]) KG.cyl('steel', 0.004, 0.004, CH - 2.14, tx + sx * (L / 2 - 0.5), 2.14 + (CH - 2.14) / 2, tz, 5);
    pool(tx, y + 0.762, tz, L + 0.6, D + 0.5); pool(tx, 0.047, tz, L + 3.2, D + 3.4); }
  /* ---- the walls speak: the studio's own words and work ---- */
  const hang = (m, x, y, z, ry, k = 1) => { m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(k); G.add(m); own.push(m.material); return m; };
  const board = (id, x, y, z, ry, k) => { const d = DRAW[id]; return hang(screen(env, d[0], d[1], d[2], d[3]), x, y, z, ry, k); };
  /* under the deck: live work, four real sites */
  for (let i = 0; i < 4; i++) { const x = cx + (i - 1.5) * 7.6, s = await workScreen(env, manager, i, 5.4, 3.04, { tone: 'studio', px: 1024 }); hang(s, x, 1.95, R.z0 + 0.07, 0); K.box('steel', 5.52, 3.16, 0.05, x, 1.95, R.z0 + 0.03); }
  board('livework', cx, 3.85, R.z0 + 0.07, 0, 1);
  /* on the deck: three more */
  for (let i = 0; i < 3; i++) { const x = -5.5 + i * 7.2, s = await workScreen(env, manager, 4 + i, 5.6, 3.15, { tone: 'studio', px: 1024 }); hang(s, x, UP + 2.4, R.z0 + 0.1, 0); K.box('steel', 5.72, 3.27, 0.04, x, UP + 2.4, R.z0 + 0.075); }
  board('process', R.x0 + 0.06, 7.1, 4.2, Math.PI / 2, 1);
  board('packages', R.x1 - 0.06, 2.2, -4.2, -Math.PI / 2, 0.72);
  board('contact', 15.3, 2.2, R.z1 - 0.06, Math.PI, 0.72);
  board('facts', R.x1 - 0.06, UP + 2.5, -5.4, -Math.PI / 2, 0.8);

  for (const m of K.done(G)) { m.castShadow = false; m.receiveShadow = false; }
  for (const m of KB.done(G)) { m.castShadow = false; m.receiveShadow = false; m.userData.block = true; }
  for (const m of KG.done(G)) { m.castShadow = false; m.receiveShadow = false; m.userData.ghost = true; }
  return { group: G, seats, dispose() { G.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material && x.material.emissiveMap && x.material.emissiveMap.isCanvasTexture) x.material.emissiveMap.dispose(); }); own.forEach((m) => m.dispose()); poolT.dispose(); } };
}
