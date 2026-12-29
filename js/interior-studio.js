/* Mind Curator World — inside the Studio: a two-storey hall within the black podium. Honed dark stone underfoot, black steel
   plate and warm oak on the walls, lines of light overhead. A faceted reception desk cut like the building, a gallery of live
   work under the upper floor, an oak stair along the west wall up to a lounge with a long window over the forecourt.
   The walls carry the studio's own words and work (data.js, work.js). Built only when someone comes near, thrown away when
   they leave. Local metres of the studio building: floor at y = 0; the doorway passage arrives through the front wall
   (z = R.z1) between x = DX0 and DX1; the upper floor is at y = UP. */
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { boxM, metreUV, materials, kit, V, screen, workScreen } from './kit.js?v=203studio1';
import { furniture, carafe, rugPlane, floorLamp } from './inkit.js?v=203studio1';

const F = (w, px) => w + ' ' + px + 'px "Helvetica Neue", Helvetica, Arial, sans-serif';
const UP = 4.6, RISE = UP / 28, GO = 0.30;
/* the words on the walls: the studio's own, from data.js */
const DRAW = {
  livework: [10, 0.62, (g, W, H) => { g.fillStyle = (() => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#16324e'); gr.addColorStop(0.55, '#0d1d30'); gr.addColorStop(1, '#2b1c0e'); return gr; })(); g.fillRect(0, 0, W, H); g.fillStyle = '#ff7d1f'; g.fillRect(0, 0, W * 0.34, Math.max(2, H * 0.008)); g.fillStyle = '#f2f0ea'; g.font = F(300, H * 0.62); g.textBaseline = 'middle'; g.fillText('Live work', 0, H / 2); g.fillStyle = '#8d939d'; g.font = F(400, H * 0.3); g.textAlign = 'right'; g.fillText(((window.MC || {}).WORK || []).length + ' real, working sites', W, H / 2); }, { px: 2048, glow: 0.8 }],
  process: [11, 4.6, (g, W, H) => { const steps = (window.MC || {}).STEPS || []; g.fillStyle = (() => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#16324e'); gr.addColorStop(0.55, '#0d1d30'); gr.addColorStop(1, '#2b1c0e'); return gr; })(); g.fillRect(0, 0, W, H); g.fillStyle = '#ff7d1f'; g.fillRect(0, 0, W * 0.34, Math.max(2, H * 0.008));
    g.fillStyle = '#8d939d'; g.font = F(500, 26); g.textBaseline = 'alphabetic'; g.fillText('THE PROCESS', 70, 96); g.fillStyle = '#f2f0ea'; g.font = F(300, 104); g.fillText('How a website gets made.', 64, 216);
    steps.forEach((s, i) => { const cx = 70 + (i % 4) * 478, cy = 330 + Math.floor(i / 4) * 250; g.fillStyle = '#2a2d33'; g.fillRect(cx, cy, 430, 2); g.fillStyle = '#ff7d1f'; g.font = F(400, 30); g.fillText(String(i + 1).padStart(2, '0'), cx, cy + 56);
      g.fillStyle = '#f2f0ea'; g.font = F(400, 44); g.fillText(s.name, cx, cy + 116, 430); g.fillStyle = '#8d939d'; g.font = F(400, 25); g.fillText(s.full, cx, cy + 160, 430); }); }, { px: 2048, glow: 0.75 }],
  packages: [8.6, 4.6, (g, W, H) => { const pk = (window.MC || {}).PACKAGES || [], C = (window.MC || {}).CONFIG || {}; g.fillStyle = (() => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#16324e'); gr.addColorStop(0.55, '#0d1d30'); gr.addColorStop(1, '#2b1c0e'); return gr; })(); g.fillRect(0, 0, W, H); g.fillStyle = '#ff7d1f'; g.fillRect(0, 0, W * 0.34, Math.max(2, H * 0.008));
    g.fillStyle = '#8d939d'; g.font = F(500, 26); g.textBaseline = 'alphabetic'; g.fillText('PACKAGES', 70, 96);
    pk.forEach((p, i) => { const y = 170 + i * 222; g.fillStyle = '#2a2d33'; g.fillRect(70, y - 52, W - 140, 2); g.fillStyle = '#f2f0ea'; g.font = F(300, 76); g.fillText(p.name, 70, y + 44);
      g.fillStyle = '#ff7d1f'; g.font = F(400, 50); g.textAlign = 'right'; g.fillText(C.SHOW_PRICES && p.inr ? p.inr + '  ' + p.usd : (p.quote || ''), W - 70, y + 40); g.textAlign = 'left';
      g.fillStyle = '#8d939d'; g.font = F(400, 30); g.fillText([p.sub, p.l, p.r].filter(Boolean).join('  \u00b7  '), 70, y + 104, W - 140); }); }, { px: 2048, glow: 0.75 }],
  contact: [6.2, 4.6, (g, W, H) => { const C = (window.MC || {}).CONFIG || {}; g.fillStyle = '#eeece6'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#5a5e66'; g.font = F(500, 30); g.textBaseline = 'alphabetic'; g.fillText('START WITH A FREE SAMPLE', 80, 120); g.fillStyle = '#111317'; g.font = F(300, 132); g.fillText('Talk to', 74, 300); g.fillText('the studio.', 74, 440);
    g.fillStyle = '#111317'; g.font = F(400, 58); let y = 640; for (const [k, v] of [['WhatsApp', C.PHONE_LABEL], ['Email', C.EMAIL], ['Instagram', C.INSTAGRAM ? '@' + C.INSTAGRAM : '']]) { if (!v) continue; g.fillStyle = '#5a5e66'; g.font = F(500, 28); g.fillText(k.toUpperCase(), 80, y); g.fillStyle = '#111317'; g.font = F(400, 62); g.fillText(v, 80, y + 76, W - 160); y += 190; }
    g.fillStyle = '#5a5e66'; g.font = F(400, 34); g.fillText('Mind Curator Studio \u00b7 Hyderabad', 80, H - 80); }, { px: 1400, glow: 0.7 }],
  facts: [8.2, 3.6, (g, W, H) => { g.fillStyle = (() => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#16324e'); gr.addColorStop(0.55, '#0d1d30'); gr.addColorStop(1, '#2b1c0e'); return gr; })(); g.fillRect(0, 0, W, H); g.fillStyle = '#ff7d1f'; g.fillRect(0, 0, W * 0.34, Math.max(2, H * 0.008)); g.fillStyle = '#f2f0ea'; g.textBaseline = 'alphabetic'; g.font = F(300, 60);
    ((window.MC || {}).FACTS || []).slice(1).forEach((t, i) => { g.fillStyle = '#ff7d1f'; g.fillRect(90, 136 + i * 122 - 22, 26, 3); g.fillStyle = '#f2f0ea'; g.fillText(t, 150, 136 + i * 122, W - 240); }); }, { px: 2048, glow: 0.7 }]
};

const EDGE0 = -3.5;
/* v203 luxury-lounge redesign (Jai's references): tall cylindrical aquarium east of the hall with a spiral stair wrapping
   its south/west/north side up to the gallery, curved sectional facing it, oval reception island west. Spec exported for QA. */
export const STUDIO203 = {
  aq: { x: 11.6, z: 0.2, r: 2.2, base: 0.45, top: 7.6 },
  stair: { steps: 28, rise: UP / 28, r: 3.05, treadW: 1.15, startDeg: 50, sweepDeg: 270, landing: { x0: 13.5, x1: 15.4, z0: -2.5, z1: -1.0, y: UP }, galleryEdgeX: 14.5 },
  reception: { x: -6.6, z: 8.6, rx: 3.1, rz: 1.05, top: 1.1, chair: [-6.3, 6.95] },
  sofaArc: { r: 4.85, anglesDeg: [108, 132, 156, 180, 204] }
};
export async function buildInterior(env, manager, o) {
  const G = new THREE.Group(), M0 = materials(env), own = [], R = o.ROOM, CH = R.h, W = o.WIN, cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2, wx = R.x1 - R.x0, wz = R.z1 - R.z0;
  const tint = (m, c, e, q) => { const k = m.clone(); k.color.set(c); k.envMapIntensity = e; Object.assign(k, q || {}); own.push(k); return k; };
  const std = (q) => { const k = new THREE.MeshStandardMaterial(q); own.push(k); return k; };
  const M = {
    /* v203: polished grey-white marble underfoot (procedural veins, low roughness so cove/aquarium light reflects),
       warm cream walls and ceiling, dark bronze plate — the luxury-lounge reference, not the old dark hall */
    floor: (() => { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
      g.fillStyle = '#d9d6d0'; g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 260; i++) { const x = (i * 397) % 1024, y = (i * 613) % 1024, r = 60 + (i * 71) % 220; const gr = g.createRadialGradient(x, y, 0, x, y, r); const tone = i % 3 ? '255,252,246' : '168,164,158'; gr.addColorStop(0, 'rgba(' + tone + ',0.16)'); gr.addColorStop(1, 'rgba(' + tone + ',0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
      let s = 1234567; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280;
      for (let v = 0; v < 46; v++) { let x = R() * 1024, y = R() * 1024; const gold = v % 5 === 0; g.strokeStyle = gold ? 'rgba(166,128,74,0.5)' : 'rgba(92,96,104,' + (0.25 + R() * 0.4) + ')'; g.lineWidth = gold ? 1.4 : 0.8 + R() * 2.2; g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 14; k++) { x += (R() - 0.32) * 150; y += (R() - 0.5) * 110; g.lineTo(x, y); } g.stroke(); }
      g.strokeStyle = 'rgba(120,118,112,0.55)'; g.lineWidth = 3; g.strokeRect(0, 0, 1024, 1024);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.22, 0.22); t.anisotropy = env.aniso || 8;
      return std({ map: t, color: 0xffffff, roughness: 0.12, metalness: 0.05, envMapIntensity: 1.25 }); })(),
    wall: tint(M0.concreteD, 0xd8c6ac, 0.45), plate: tint(o.black, 0xb8a58e, 0.65, { metalness: 0.3, roughness: 0.5 }), ceil: std({ color: 0xe9e1d2, roughness: 0.92 }), raft: std({ color: 0x4a3a2c, roughness: 0.95 }), rug: std({ color: 0xa5937c, roughness: 1 }), rugB: std({ color: 0x7d6f5c, roughness: 1 }), shade: std({ color: 0xd8cfbf, roughness: 0.9, emissive: 0xffd9a8, emissiveIntensity: 0.35 }), lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 1.3) }),
    marbleDark: std({ color: 0x2b2d31, roughness: 0.22, metalness: 0.1, envMapIntensity: 1.1 }), stonePale: std({ color: 0xd6cfc2, roughness: 0.42, envMapIntensity: 0.7 }),
    rock: std({ color: 0x8a8378, roughness: 0.95, flatShading: true }), sand: std({ color: 0xd9c9a3, roughness: 1 }),
    coralO: std({ color: 0xe86a1c, roughness: 0.8, emissive: 0x7a2c04, emissiveIntensity: 0.55, flatShading: true }),
    coralP: std({ color: 0x8a5aa8, roughness: 0.8, emissive: 0x2c1440, emissiveIntensity: 0.5, flatShading: true }),
    coralG: std({ color: 0x4a9a5c, roughness: 0.8, emissive: 0x0e2c14, emissiveIntensity: 0.5, flatShading: true }),
    steel: tint(M0.black, 0x1b1c20, 0.4), oak: tint(M0.oak, 0xb39a7e, 0.5), cedar: tint(M0.cedar, 0xffffff, 0.45), brass: tint(M0.brass, 0xb8975a, 0.9), felt: std({ color: 0x5b5c61, roughness: 0.96 }),
    /* (49th) the hall sofas are upholstered in a woven wool, drawn here: warp and weft in two tones, a fleck through it. They read as grey plastic before */
    weave: (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#8f8778'; g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 4) for (let x = 0; x < 256; x += 4) { const o = ((x + y) / 4) & 1, n = ((x * 73 + y * 151) % 17) / 17; g.fillStyle = o ? 'rgba(255,248,232,' + (0.1 + n * 0.12) + ')' : 'rgba(40,32,24,' + (0.1 + n * 0.14) + ')'; g.fillRect(x, y, o ? 4 : 3, o ? 3 : 4); }
      for (let i = 0; i < 900; i++) { g.fillStyle = i % 3 ? 'rgba(250,240,220,0.16)' : 'rgba(30,24,18,0.2)'; g.fillRect((i * 197) % 256, (i * 89) % 256, 2, 1); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 7); t.anisotropy = env.aniso || 4;
      return std({ map: t, color: 0xf2ead9, roughness: 1 }); })(),
    weaveD: std({ color: 0xb8a58c, roughness: 0.98 }), hide: std({ color: 0x6b5340, roughness: 0.7 }),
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
  /* v203 warm cove: a glowing perimeter slot under the ceiling edge + recessed spots between the lines */
  for (const [w, d, x, z] of [[wx - 1.6, 0.14, cx, R.z0 + 0.85], [wx - 1.6, 0.14, cx, R.z1 - 0.85], [0.14, wz - 1.6, R.x0 + 0.85, cz], [0.14, wz - 1.6, R.x1 - 0.85, cz]]) KG.box('glow', w, 0.03, d, x, CH - 0.32, z);
  for (let x = R.x0 + 4.3; x < R.x1 - 2; x += 3.6) for (let z = -8; z < R.z1 - 2; z += 4.3) KG.cyl('glow', 0.07, 0.07, 0.02, x, CH - 0.36, z, 12);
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
  edge(V(SX, 0, EDGE), V(GX, 0, EDGE));
  /* gallery rail with a gap where the aquarium spiral stair lands (z -2.5..-1.0) */
  edge(V(GX, 0, EDGE), V(GX, 0, -2.5)); edge(V(GX, 0, -1.0), V(GX, 0, LZ));
  edge(V(GX, 0, LZ), V(LX, 0, LZ)); edge(V(LX, 0, LZ), V(LX, 0, R.z1));
  /* columns in dark plate under the edges */
  for (const [x, z] of [[-6, EDGE - 0.4], [3, EDGE - 0.4], [GX - 0.1, EDGE - 0.4], [GX + 0.3, LZ - 0.4], [LX + 0.4, LZ + 0.4]]) K.box('plate', 0.5, UP - 0.3, 0.5, x, (UP - 0.3) / 2, z);

  /* ---- the stair: oak treads on two black steel strings, rising along the west wall from the hall to the deck ---- */
  { const z0 = EDGE + 27 * GO, xm = (R.x0 + SX) / 2;
    for (let i = 1; i <= 27; i++) { const y = i * RISE, z = z0 - (i - 0.5) * GO; K.box('oak', SX - R.x0 - 0.12, 0.05, GO + 0.03, xm, y - 0.025, z, 'x'); K.box('steel', SX - R.x0 - 0.2, RISE - 0.05, 0.012, xm, y - 0.05 - (RISE - 0.05) / 2, z + GO / 2 - 0.01); }
    for (const x of [R.x0 + 0.05, SX - 0.05]) K.bar('steel', V(x, -0.16, z0 + 0.1), V(x, UP - 0.16, EDGE + 0.1), 0.06, 0.34);
    K.rail(V(SX - 0.05, 0, z0 + 0.15), V(SX - 0.05, UP, EDGE), 1.05, 'steel'); K.bar('brass', V(R.x0 + 0.09, 1.0, z0 + 0.15), V(R.x0 + 0.09, UP + 1.0, EDGE), 0.035);
    K.box('light', 0.03, 0.02, 0.6, R.x0 + 0.03, 0.02, z0 + 0.6); }

  /* ---- reception: sculptural curved oval island (Jai reference) — smooth rounded concrete body, pale stone top,
     thin dark reveal line, layered oval ceiling canopy with warm cove + pendants above, chair behind for Kiran ---- */
  { const RC = STUDIO203.reception, dx = RC.x, dz = RC.z;
    const body = new THREE.CylinderGeometry(1, 0.9, 0.98, 56); body.scale(RC.rx, 1, RC.rz); body.translate(dx, 0.51, dz); KB.add('stonePale', metreUV(body));
    const reveal = new THREE.CylinderGeometry(1.005, 1.005, 0.035, 56); reveal.scale(RC.rx, 1, RC.rz); reveal.translate(dx, 0.93, dz); KB.add('ink', reveal);
    const top = new THREE.CylinderGeometry(1, 1, 0.09, 56); top.scale(RC.rx + 0.18, 1, RC.rz + 0.14); top.translate(dx, 1.055, dz); KB.add('floor', metreUV(top));
    KB.box('brass', 1.5, 0.16, 0.03, dx, 0.62, dz + RC.rz + 0.02);
    /* chair behind (north side), facing the entrance; Kiran sits here (js/npc/at/studio.js) */
    const chx = RC.chair[0], chz = RC.chair[1];
    KB.rbox('hide', 0.52, 0.07, 0.5, chx, 0.47, chz, 0.03); KB.rbox('hide', 0.5, 0.62, 0.07, chx, 0.82, chz - 0.26, 0.03);
    KB.cyl('steel', 0.03, 0.03, 0.44, chx, 0.22, chz, 10); KB.cyl('steel', 0.3, 0.32, 0.03, chx, 0.035, chz, 20);
    /* props on top, clear of the laptop spot in front of the chair: books, papers, water */
    KB.rbox('ink', 0.34, 0.035, 0.25, dx + 1.9, 1.12, dz - 0.2, 0.008); KB.rbox('paper', 0.3, 0.02, 0.22, dx + 1.88, 1.145, dz - 0.18, 0.005);
    KB.box('paper', 0.21, 0.004, 0.297, dx - 1.7, 1.102, dz + 0.15); carafe(KB, dx - 2.3, 1.1, dz - 0.25, 2);
    /* layered oval ceiling canopy + cove + pendants */
    for (const [sc, y] of [[1.25, 4.85], [1.05, 4.62]]) { const disc = new THREE.CylinderGeometry(1, 1, 0.14, 48); disc.scale(RC.rx * sc, 1, RC.rz * sc + 0.7); disc.translate(dx, y, dz); KG.add('ceil', disc);
      const ring = new THREE.TorusGeometry(1, 0.035, 8, 64); ring.rotateX(Math.PI / 2); ring.scale(RC.rx * sc - 0.25, RC.rz * sc + 0.45, 1); ring.translate(dx, y - 0.09, dz); KG.add('glow', ring); }
    for (const px of [dx - 1.9, dx, dx + 1.9]) { KG.cyl('steel', 0.008, 0.008, 1.15, px, 4.0, dz, 6); KG.cyl('brass', 0.05, 0.16, 0.22, px, 3.32, dz, 20); KG.cyl('glow', 0.09, 0.09, 0.03, px, 3.2, dz, 16); }
    pool(dx, 0.05, dz, 8.5, 4.6); pool(dx, 1.115, dz, 5.6, 2.2);
    (seats.things || (seats.things = [])).push(['reception', dx, 0.02, dz + 1.8, 'the curved reception desk']); }
  /* two long oak benches on black steel, facing the work */
  const benchAt = (x, y, z, l, face) => { const c = Math.cos(face), s = Math.sin(face), ax = Math.abs(c) > 0.5; KB.rbox('oak', ax ? l : 0.6, 0.07, ax ? 0.6 : l, x, y + 0.425, z, 0.02); for (const t of [-l / 2 + 0.35, l / 2 - 0.35]) KB.box('steel', ax ? 0.05 : 0.5, 0.39, ax ? 0.5 : 0.05, x + (ax ? t : 0), y + 0.195, z + (ax ? 0 : t));
    for (let t = -l / 2 + 0.7; t <= l / 2 - 0.69; t += 1.0) seats.push([x + (ax ? t : 0), y, z + (ax ? 0 : t), face]); };
  benchAt(-4.4, 0.02, -7.0, 4.4, Math.PI); benchAt(6.6, 0.02, -7.0, 4.4, Math.PI);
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
  /* west wall: wood-slat panel with backlit display shelves behind reception (reference), objects on the shelves */
  { const wx0 = R.x0 + 0.12, z0 = 5.0, z1 = 11.8;
    for (let z = z0; z < z1; z += 0.34) KB.box('cedar', 0.06, 4.3, 0.26, wx0, 2.17, z + 0.15);
    for (let i = 0; i < 4; i++) { const y = 0.75 + i * 0.92; KB.box('oak', 0.42, 0.05, z1 - z0 - 0.5, wx0 + 0.28, y, (z0 + z1) / 2);
      KG.box('glow', 0.03, 0.03, z1 - z0 - 0.6, wx0 + 0.1, y + 0.78, (z0 + z1) / 2);
      for (let k = 0; k < 7; k++) { const z = z0 + 0.7 + k * 0.88 + ((i * 37 + k * 53) % 10) / 40;
        if ((i + k) % 3 === 0) KB.cyl(k % 2 ? 'brass' : 'stonePale', 0.07, 0.1, 0.3, wx0 + 0.28, y + 0.18, z, 14);
        else KB.rbox(['ink', 'weaveD', 'paper', 'oak'][(i + k) % 4], 0.24, 0.3, 0.05, wx0 + 0.28, y + 0.18, z, 0.01); } }
    pool(R.x0 + 1.2, 0.05, (z0 + z1) / 2, 2.6, z1 - z0); }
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

  /* ---- v203 centrepiece: tall cylindrical aquarium + spiral stair wrapping it to the gallery + curved sectional ----
     Tank east of the hall (right from the entrance, as the reference), stair on its south/west/north side, landing
     through the gallery-rail gap. Old west stair kept as the second route. */
  const AQ = STUDIO203.aq, ST = STUDIO203.stair;
  let fishMesh = null, fishData = [], fishT = 0;
  { /* rug under the lounge, marble showing round it */
    const rug = new THREE.CylinderGeometry(5.9, 5.9, 0.025, 48); rug.translate(AQ.x, 0.035, AQ.z); KG.add('rug', rug);
    /* tank: dark marble base + ceiling disc, glass, water, sand, rock reef, coral, fish */
    KB.cyl('marbleDark', AQ.r + 0.16, AQ.r + 0.24, AQ.base, AQ.x, AQ.base / 2 + 0.02, AQ.z, 48);
    const sand = new THREE.CylinderGeometry(AQ.r - 0.08, AQ.r - 0.08, 0.08, 40); sand.translate(AQ.x, AQ.base + 0.05, AQ.z); KG.add('sand', sand);
    for (let i = 0; i < 9; i++) { const y = 0.8 + i * 0.72, sc = 1.15 - i * 0.09, rock = new THREE.DodecahedronGeometry(sc, 0);
      rock.scale(1, 1.25, 0.85); rock.rotateY(i * 1.7); rock.translate(AQ.x + Math.sin(i * 2.3) * 0.35, y, AQ.z + Math.cos(i * 1.9) * 0.3); KB.add('rock', rock); }
    const tier = (env.q && env.q.tier) || 0, nCoral = [42, 68, 96][tier];
    let cs = 987654; const CR = () => (cs = (cs * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < nCoral; i++) { const a = CR() * Math.PI * 2, rr = 0.55 + CR() * 1.35, y = 0.65 + CR() * 5.6, k = ['coralO', 'coralP', 'coralG'][i % 3];
      const g = i % 2 ? new THREE.ConeGeometry(0.09 + CR() * 0.1, 0.35 + CR() * 0.55, 7) : new THREE.SphereGeometry(0.12 + CR() * 0.16, 8, 6);
      if (i % 2 === 0) g.scale(1, 0.65, 1); g.rotateY(CR() * 3); g.translate(AQ.x + Math.cos(a) * rr, y, AQ.z + Math.sin(a) * rr); KB.add(k, g); }
    const water = new THREE.Mesh(new THREE.CylinderGeometry(AQ.r - 0.07, AQ.r - 0.07, AQ.top - AQ.base - 0.15, 48, 1, true),
      new THREE.MeshPhysicalMaterial({ color: 0x1a6a9a, transparent: true, opacity: 0.26, roughness: 0.08, metalness: 0, envMapIntensity: 1.2, depthWrite: false, side: THREE.DoubleSide }));
    water.position.set(AQ.x, (AQ.base + AQ.top) / 2, AQ.z); water.renderOrder = 3; water.userData.ghost = true; G.add(water); own.push(water.material);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(AQ.r, AQ.r, AQ.top - AQ.base, 56, 1, true),
      new THREE.MeshPhysicalMaterial({ color: 0xcfe4ea, transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0, envMapIntensity: 1.7, depthWrite: false, side: THREE.DoubleSide }));
    glass.position.set(AQ.x, (AQ.base + AQ.top) / 2, AQ.z); glass.renderOrder = 4; glass.userData.ghost = true; glass.name = 'aquarium-glass'; G.add(glass); own.push(glass.material);
    KG.cyl('marbleDark', AQ.r + 0.3, AQ.r + 0.3, 0.42, AQ.x, AQ.top + 0.21, AQ.z, 48);
    const ring = new THREE.TorusGeometry(AQ.r - 0.25, 0.04, 8, 56); ring.rotateX(Math.PI / 2); ring.translate(AQ.x, AQ.top - 0.06, AQ.z); KG.add('glow', ring);
    KG.cyl('glow', AQ.r - 0.5, AQ.r - 0.5, 0.03, AQ.x, AQ.top - 0.04, AQ.z, 40);
    pool(AQ.x, 0.055, AQ.z, 7.5, 7.5);
    /* orange fish, one instanced draw, swimming orbits; fewer on low tier */
    const nFish = [40, 72, 110][tier];
    const fg = new THREE.ConeGeometry(0.075, 0.36, 6); fg.rotateZ(-Math.PI / 2); fg.scale(1, 1, 0.45);
    const fm = new THREE.MeshStandardMaterial({ color: 0xf2781c, roughness: 0.55, emissive: 0x8a3404, emissiveIntensity: 0.65, flatShading: true });
    fishMesh = new THREE.InstancedMesh(fg, fm, nFish); fishMesh.name = 'aquarium-fish'; fishMesh.frustumCulled = false; fishMesh.userData.ghost = true; G.add(fishMesh); own.push(fm);
    let fs = 24680; const FR = () => (fs = (fs * 9301 + 49297) % 233280) / 233280;
    fishData = Array.from({ length: nFish }, () => ({ r: 0.75 + FR() * 1.15, y: 0.95 + FR() * 5.7, a: FR() * Math.PI * 2, sp: (0.14 + FR() * 0.22) * (FR() < 0.82 ? 1 : -1), bob: FR() * 6.28, sc: 0.75 + FR() * 0.7 }));
    /* spiral stair: dark stone treads, helical stringers, glass balustrade + slim handrail both sides */
    const pt = (aDeg, r, y) => { const a = aDeg * Math.PI / 180; return V(AQ.x + Math.cos(a) * r, y, AQ.z + Math.sin(a) * r); };
    for (let i = 0; i < ST.steps; i++) { const aDeg = ST.startDeg + ST.sweepDeg * (i + 0.5) / ST.steps, a = aDeg * Math.PI / 180, y = (i + 1) * ST.rise;
      const tread = boxM(ST.treadW, 0.09, 0.64); tread.rotateY(-a); tread.translate(AQ.x + Math.cos(a) * ST.r, y - 0.045, AQ.z + Math.sin(a) * ST.r); K.add('marbleDark', tread);
      const a0 = ST.startDeg + ST.sweepDeg * i / ST.steps, a1 = ST.startDeg + ST.sweepDeg * (i + 1) / ST.steps, y0 = i * ST.rise, y1 = (i + 1) * ST.rise;
      for (const r of [ST.r - ST.treadW / 2 + 0.04, ST.r + ST.treadW / 2 - 0.04]) K.bar('steel', pt(a0, r, y0 - 0.16), pt(a1, r, y1 - 0.16), 0.05, 0.3);
      for (const r of [ST.r - ST.treadW / 2 + 0.03, ST.r + ST.treadW / 2 - 0.03]) {
        const panel = boxM(0.02, 0.92, 0.58); panel.rotateY(-a); panel.translate(AQ.x + Math.cos(a) * r, y + 0.46, AQ.z + Math.sin(a) * r); K.add('glassClear', panel);
        K.bar('alu', pt(a0, r, y0 + 0.98), pt(a1, r, y1 + 0.98), 0.045, 0.03); } }
    /* landing through the rail gap onto the gallery */
    const LD = ST.landing;
    K.box('steel', LD.x1 - LD.x0, 0.3, LD.z1 - LD.z0, (LD.x0 + LD.x1) / 2, UP - 0.15, (LD.z0 + LD.z1) / 2);
    K.box('oak', LD.x1 - LD.x0, 0.022, LD.z1 - LD.z0, (LD.x0 + LD.x1) / 2, UP + 0.011, (LD.z0 + LD.z1) / 2, 'x');
    K.glassRail(V(13.6, UP, LD.z0), V(14.5, UP, LD.z0), 1.05); K.glassRail(V(14.0, UP, LD.z1), V(15.4, UP, LD.z1), 1.05);
    /* curved cream sectional wrapping the tank's west/south side, facing the fish; round coffee table + tray */
    for (const aDeg of STUDIO203.sofaArc.anglesDeg) { const a = aDeg * Math.PI / 180;
      sofa(AQ.x + Math.cos(a) * STUDIO203.sofaArc.r, 0.045, AQ.z + Math.sin(a) * STUDIO203.sofaArc.r, 1.95, Math.atan2(-Math.cos(a), -Math.sin(a))); }
    KB.rbox('weave', 1.5, 0.42, 0.95, AQ.x - 1.15, 0.26, AQ.z + 5.35, 0.12);   /* chaise/ottoman toward the entrance */
    KB.cyl('floor', 0.58, 0.58, 0.05, AQ.x - 3.95, 0.42, AQ.z, 32); KB.cyl('marbleDark', 0.3, 0.38, 0.4, AQ.x - 3.95, 0.22, AQ.z, 24);
    KB.cyl('brass', 0.3, 0.3, 0.025, AQ.x - 3.95, 0.46, AQ.z, 24); KB.rbox('ink', 0.3, 0.03, 0.22, AQ.x - 3.9, 0.49, AQ.z + 0.05, 0.008);
    floorLamp(KB, AQ.x - 5.6, 0.045, AQ.z - 3.4, 'steel');
    (seats.things || (seats.things = [])).push(['aquarium', AQ.x - 4.2, 0.02, AQ.z, 'the tall aquarium with the orange fish'],
      ['sofa', AQ.x - STUDIO203.sofaArc.r, 0.02, AQ.z, 'the curved sofa by the aquarium']); }
  /* ---- the walls speak: the studio's own words and work ---- */
  const hang = (m, x, y, z, ry, k = 1) => { m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(k); G.add(m); own.push(m.material); return m; };
  const board = (id, x, y, z, ry, k) => { const d = DRAW[id]; return hang(screen(env, d[0], d[1], d[2], d[3]), x, y, z, ry, k); };
  /* under the deck: live work, four real sites */
  for (let i = 0; i < 4; i++) { const x = cx + (i - 1.5) * 7.6, s = await workScreen(env, manager, i, 5.4, 3.04, { px: 1024 }); hang(s, x, 1.95, R.z0 + 0.07, 0); K.box('steel', 5.52, 3.16, 0.05, x, 1.95, R.z0 + 0.03); }
  board('livework', cx, 3.85, R.z0 + 0.07, 0, 1);
  /* on the deck: three more */
  for (let i = 0; i < 3; i++) { const x = -5.5 + i * 7.2, s = await workScreen(env, manager, 4 + i, 5.6, 3.15, { px: 1024 }); hang(s, x, UP + 2.4, R.z0 + 0.1, 0); K.box('steel', 5.72, 3.27, 0.04, x, UP + 2.4, R.z0 + 0.075); }
  board('process', R.x0 + 0.06, 7.1, 4.2, Math.PI / 2, 1);
  board('packages', R.x1 - 0.06, 2.2, -4.2, -Math.PI / 2, 0.72);
  board('contact', 15.3, 2.2, R.z1 - 0.06, Math.PI, 0.72);
  board('facts', R.x1 - 0.06, UP + 2.5, -5.4, -Math.PI / 2, 0.8);

  for (const m of K.done(G)) { m.castShadow = false; m.receiveShadow = false; }
  for (const m of KB.done(G)) { m.castShadow = false; m.receiveShadow = false; m.userData.block = true; }
  for (const m of KG.done(G)) { m.castShadow = false; m.receiveShadow = false; m.userData.ghost = true; }
  /* fish swim their orbits (one instanced draw; places.js ticks the interior while someone is near) */
  const _fm = new THREE.Matrix4(), _fq = new THREE.Quaternion(), _fe = new THREE.Euler(), _fv = new THREE.Vector3(), _fs = new THREE.Vector3();
  const swim = () => { if (!fishMesh) return; for (let i = 0; i < fishData.length; i++) { const f = fishData[i], a = f.a + fishT * f.sp;
      _fv.set(AQ.x + Math.cos(a) * f.r, f.y + Math.sin(fishT * 0.9 + f.bob) * 0.14, AQ.z + Math.sin(a) * f.r);
      _fe.set(0, -a - (f.sp > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI, Math.sin(fishT * 6 + f.bob) * 0.12); _fq.setFromEuler(_fe); _fs.setScalar(f.sc);
      fishMesh.setMatrixAt(i, _fm.compose(_fv, _fq, _fs)); } fishMesh.instanceMatrix.needsUpdate = true; };
  swim();
  return { group: G, seats, tick(dt) { fishT += Math.min(dt || 0.016, 0.05); swim(); },
    dispose() { G.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material && x.material.emissiveMap && x.material.emissiveMap.isCanvasTexture) x.material.emissiveMap.dispose(); }); own.forEach((m) => m.dispose()); poolT.dispose(); } };
}
