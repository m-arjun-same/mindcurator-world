/* Mind Curator World — inside the Studio: a two-storey hall within the black podium. Honed dark stone underfoot, black steel
   plate and warm oak on the walls, lines of light overhead. A faceted reception desk cut like the building, a gallery of live
   work under the upper floor, an oak stair along the west wall up to a lounge with a long window over the forecourt.
   The walls carry the studio's own words and work (data.js, work.js). Built only when someone comes near, thrown away when
   they leave. Local metres of the studio building: floor at y = 0; the doorway passage arrives through the front wall
   (z = R.z1) between x = DX0 and DX1; the upper floor is at y = UP. */
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boxM, metreUV, materials, kit, V, screen, workScreen } from './kit.js?v=221roadclear1';
import { furniture, carafe, rugPlane, floorLamp } from './inkit.js?v=221roadclear1';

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
/* v204 exact-reference rebuild (Jai rejected v203): from the entrance — LEFT curved oval reception + layered cove
   ceiling + wood backlit shelves; CENTRE curved cream sectional facing the aquarium, clear of the stairs;
   RIGHT tall cylindrical aquarium, dark spiral stair wrapping its left side only, real varied fish.
   Old west stair removed completely; the spiral is the only stair. Clean smooth materials, no noise speckle. */
export const STUDIO204 = {
  aq: { x: 11.6, z: 1.1, r: 2.2, base: 0.35, top: 8.7 },   /* v205: tank+stair shifted south so the climb clears the deck edge (z=-3.5) overhead */
  stair: { steps: 28, rise: UP / 28, r: 3.3, treadW: 1.5, startDeg: 95, sweepDeg: 225, landing: { x0: 13.8, x1: 15.4, z0: -2.4, z1: -0.2, y: UP }, galleryEdgeX: 14.5 },   /* v205 climb fix: 1.15m treads + solid glass in 0.25m vox cells blocked the 0.28m-radius walker (rim-hit); wider stair, balustrade ghost, landing clear of the walk line */
  reception: { x: -7.0, z: 4.6, rx: 3.1, rz: 1.05, top: 1.1, chair: [-6.7, 2.95] },
  sofa: { x: 1.5, z: 1.8, len: 4.6, faceDeg: 90, chaise: [0.7, 5.6], table: [3.7, 1.8] },
  fish: { species: ['clownfish', 'blue-tang', 'yellow-tang', 'anthias', 'chromis'], counts: [14, 24, 34] },
  oldStair: false
};
export async function buildInterior(env, manager, o) {
  const G = new THREE.Group(), M0 = materials(env), own = [], R = o.ROOM, CH = R.h, W = o.WIN, cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2, wx = R.x1 - R.x0, wz = R.z1 - R.z0;
  const tint = (m, c, e, q) => { const k = m.clone(); k.color.set(c); k.envMapIntensity = e; Object.assign(k, q || {}); own.push(k); return k; };
  const std = (q) => { const k = new THREE.MeshStandardMaterial(q); own.push(k); return k; };
  const M = {
    /* v203: polished grey-white marble underfoot (procedural veins, low roughness so cove/aquarium light reflects),
       warm cream walls and ceiling, dark bronze plate — the luxury-lounge reference, not the old dark hall */
    floor: (() => { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
      g.fillStyle = '#ded9d1'; g.fillRect(0, 0, 1024, 1024);
      let sd = 424242; const R = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
      for (let v = 0; v < 26; v++) { let x = R() * 1024, y = R() * 1024; g.strokeStyle = v % 3 === 0 ? 'rgba(158,116,64,0.62)' : 'rgba(84,88,98,0.58)'; g.lineWidth = 1.6 + R() * 3.4; g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 9; k++) { x += 70 + R() * 110; y += (R() - 0.5) * 150; g.lineTo(x, y); } g.stroke(); g.strokeStyle = 'rgba(255,252,246,0.5)'; g.lineWidth = 1; g.stroke(); }
      g.strokeStyle = 'rgba(150,146,138,0.5)'; g.lineWidth = 2;
      for (const t of [0, 512, 1024]) { g.beginPath(); g.moveTo(t, 0); g.lineTo(t, 1024); g.stroke(); g.beginPath(); g.moveTo(0, t); g.lineTo(1024, t); g.stroke(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.11, 0.11); t.anisotropy = env.aniso || 8;
      return std({ map: t, color: 0xffffff, roughness: 0.1, metalness: 0.04, envMapIntensity: 1.35 }); })(),
    wall: std({ color: 0xe3d5bd, roughness: 0.94, envMapIntensity: 0.35 }), plate: std({ color: 0xcbb99e, roughness: 0.55, metalness: 0.18, envMapIntensity: 0.6 }), ceil: std({ color: 0xf0e2c8, roughness: 0.92, emissive: 0x8a5c28, emissiveIntensity: 0.16 }), raft: std({ color: 0x4a3a2c, roughness: 0.95 }), rug: std({ color: 0xa5937c, roughness: 1 }), rugB: std({ color: 0x7d6f5c, roughness: 1 }), shade: std({ color: 0xd8cfbf, roughness: 0.9, emissive: 0xffd9a8, emissiveIntensity: 0.35 }), lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 1.3) }),
    marbleDark: std({ color: 0x2b2d31, roughness: 0.22, metalness: 0.1, envMapIntensity: 1.1 }), stonePale: std({ color: 0xd6cfc2, roughness: 0.42, envMapIntensity: 0.7 }),
    rock: std({ color: 0x8a8378, roughness: 0.95, flatShading: true }), sand: std({ color: 0xd9c9a3, roughness: 1 }),
    coralO: std({ color: 0xff7a1e, roughness: 0.8, emissive: 0x7a2c04, emissiveIntensity: 0.95, flatShading: true }),
    coralP: std({ color: 0x8a5aa8, roughness: 0.8, emissive: 0x2c1440, emissiveIntensity: 0.9, flatShading: true }),
    coralG: std({ color: 0x4a9a5c, roughness: 0.8, emissive: 0x0e2c14, emissiveIntensity: 0.9, flatShading: true }),
    coralPink: std({ color: 0xd86aa0, roughness: 0.75, emissive: 0x40122a, emissiveIntensity: 0.9, flatShading: true }),
    coralCream: std({ color: 0xe6d7b8, roughness: 0.85, emissive: 0x33270f, emissiveIntensity: 0.35, flatShading: true }),
    rock2: std({ color: 0x6f6a72, roughness: 0.92, flatShading: true }), rock3: std({ color: 0x9a8d7a, roughness: 0.95, flatShading: true }),
    treadMetal: (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
      g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 3) { g.fillStyle = y % 6 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.12)'; g.fillRect(0, y, 256, 1); }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
      return std({ color: 0x33363c, metalness: 0.88, roughness: 0.42, roughnessMap: t, bumpMap: t, bumpScale: 0.15, envMapIntensity: 1.15 }); })(),
    stairSteel: std({ color: 0x232529, metalness: 0.9, roughness: 0.32, envMapIntensity: 1.1 }),
    steel: tint(M0.black, 0x1b1c20, 0.4), oak: tint(M0.oak, 0xb39a7e, 0.5), cedar: tint(M0.cedar, 0xffffff, 0.45), brass: tint(M0.brass, 0xb8975a, 0.9), felt: std({ color: 0x5b5c61, roughness: 0.96 }),
    /* (49th) the hall sofas are upholstered in a woven wool, drawn here: warp and weft in two tones, a fleck through it. They read as grey plastic before */
    weave: std({ color: 0xe9e1d1, roughness: 0.96, envMapIntensity: 0.3 }),
    weaveD: std({ color: 0xb8a58c, roughness: 0.98 }), hide: std({ color: 0x6b5340, roughness: 0.7 }),
    glassClear: M0.glassClear, railGlass: std({ color: 0xbfe4ee, transparent: true, opacity: 0.38, roughness: 0.05, metalness: 0.1, envMapIntensity: 1.8, depthWrite: false, side: THREE.DoubleSide, emissive: 0x2a4a55, emissiveIntensity: 0.35 }), alu: tint(M0.alu, 0x9a9da2, 0.6), soil: M0.soil, light: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.1, 1.7) }), glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.75, 0.95) }),
    paper: std({ color: 0xe6e2d8, roughness: 0.8 }), ink: std({ color: 0x15161a, roughness: 0.6 })
  };
  own.push(M.light, M.glow);
  const K = kit(M), KB = kit(M) /* furniture: walked round, never stood on */, KG = kit(M) /* what hangs: in nobody's way */, seats = [];
  /* the light the lines and lamps leave on stone and wall: soft warm pools, added over what is there */
  const poolT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,226,190,1)'); r.addColorStop(0.5, 'rgba(255,214,170,0.38)'); r.addColorStop(1, 'rgba(255,200,150,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const poolM = new THREE.MeshBasicMaterial({ map: poolT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.42, toneMapped: false, fog: false }); own.push(poolM);
  const lights = new THREE.Group(); lights.userData.ghost = true; lights.userData.fuse = true; G.add(lights);
  const aoT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(20,14,8,0.55)'); r.addColorStop(0.65, 'rgba(20,14,8,0.28)'); r.addColorStop(1, 'rgba(20,14,8,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const aoM = new THREE.MeshBasicMaterial({ map: aoT, transparent: true, depthWrite: false, opacity: 0.85 }); own.push(aoM);
  const aoDisc = (x, z, w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), aoM); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.048, z); m.renderOrder = 1; lights.add(m); };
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
  /* v204 warm cove: a glowing perimeter slot under the ceiling edge + recessed spots between the lines */
  for (const [w, d, x, z] of [[wx - 1.6, 0.14, cx, R.z0 + 0.85], [wx - 1.6, 0.14, cx, R.z1 - 0.85], [0.14, wz - 1.6, R.x0 + 0.85, cz], [0.14, wz - 1.6, R.x1 - 0.85, cz]]) KG.box('glow', w, 0.03, d, x, CH - 0.32, z);
  for (let x = R.x0 + 4.3; x < R.x1 - 2; x += 3.6) for (let z = -8; z < R.z1 - 2; z += 4.3) KG.cyl('glow', 0.07, 0.07, 0.02, x, CH - 0.36, z, 12);
  /* v218: dark ceiling rafts/duct boxes removed — warm cove ceiling only (proof: black boxes overhead) */
  /* what those lines leave on the open floor of the hall, and on the plate walls either side */
  for (let x = R.x0 + 2.5; x < 14; x += 3.6) pool(x, 0.045, (EDGE0 + R.z1) / 2, 4.6, R.z1 - EDGE0 + 1.5);
  pool(R.x0 + 0.012, 5.2, 4.5, 15, 9, Math.PI / 2); pool(cx, CH - 2.6, R.z0 + 0.012, wx - 2, 6, 0);

  /* ---- the upper floor: a deck across the back, a gallery down the east side, a lounge at the window ---- */
  const EDGE = -3.5, GX = 14.5, LX = 10.5, LZ = 5.5;        /* deck edge, gallery edge, lounge edges */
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
  edge(V(R.x0 + 0.3, 0, EDGE), V(GX, 0, EDGE));
  /* gallery rail with a gap where the aquarium spiral stair lands (z -2.4..-0.2) */
  edge(V(GX, 0, EDGE), V(GX, 0, -2.4)); edge(V(GX, 0, -0.2), V(GX, 0, LZ));
  edge(V(GX, 0, LZ), V(LX, 0, LZ)); edge(V(LX, 0, LZ), V(LX, 0, R.z1));
  /* columns in dark plate under the edges */
  for (const [x, z] of [[-6, EDGE - 0.4], [3, EDGE - 0.4], [GX - 0.1, EDGE - 0.4], ]) K.box('plate', 0.5, UP - 0.3, 0.5, x, (UP - 0.3) / 2, z);

  /* old west stair removed (v204): the aquarium spiral is the only stair; deck rail runs full width above */

  /* ---- reception: sculptural curved oval island (Jai reference) — smooth rounded concrete body, pale stone top,
     thin dark reveal line, layered oval ceiling canopy with warm cove + pendants above, chair behind for Kiran ---- */
  { const RC = STUDIO204.reception, dx = RC.x, dz = RC.z;
    const body = new THREE.CylinderGeometry(1, 0.9, 0.98, 56); body.scale(RC.rx, 1, RC.rz); body.translate(dx, 0.51, dz); KB.add('plate', metreUV(body));
    const reveal = new THREE.CylinderGeometry(1.005, 1.005, 0.035, 56); reveal.scale(RC.rx, 1, RC.rz); reveal.translate(dx, 0.93, dz); KB.add('ink', reveal);
    const top = new THREE.CylinderGeometry(1, 1, 0.09, 56); top.scale(RC.rx + 0.18, 1, RC.rz + 0.14); top.translate(dx, 1.055, dz); KB.add('floor', metreUV(top));
    KB.box('brass', 2.4, 0.3, 0.04, dx, 0.62, dz + RC.rz + 0.03); KG.box('glow', 4.6, 0.05, 0.04, dx, 0.97, dz + RC.rz + 0.06);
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
    for (const px of [dx - 1.9, dx, dx + 1.9]) { KG.cyl('steel', 0.01, 0.01, 1.3, px, 3.95, dz, 6); KG.cyl('brass', 0.07, 0.24, 0.3, px, 3.18, dz, 20); KG.cyl('glow', 0.15, 0.15, 0.04, px, 3.02, dz, 16); }
    aoDisc(dx, dz, 8.6, 4.4); pool(dx, 0.05, dz, 8.5, 4.6); pool(dx, 1.115, dz, 5.6, 2.2);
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
  { const wx0 = R.x0 + 0.12, z0 = 0.6, z1 = 7.6;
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

  /* ---- v204 centrepiece, exact reference composition from the entrance ----
     CENTRE: curved cream sectional facing the aquarium, sitting space clear, metres from the stairs.
     RIGHT: tall cylindrical aquarium (blue water, coral reef, real varied fish), dark PBR-metal spiral
     stair wrapping its LEFT side only up to the gallery. Warm cove rings overhead, contact AO under all. */
  const AQ = STUDIO204.aq, ST = STUDIO204.stair, SF = STUDIO204.sofa;
  let fishList = [], fishT = 0;
  { /* rug under the sectional + coffee table, polished marble showing round it */
    const rug = new THREE.CylinderGeometry(1, 1, 0.025, 48); rug.scale(3.6, 1, 3.1); rug.translate(2.2, 0.035, 2.7); KG.add('rug', rug);
    aoDisc(SF.x + 0.4, SF.z + 0.6, 4.6, 6.4); aoDisc(AQ.x, AQ.z, 7.6, 7.6); aoDisc(AQ.x - 3.05, AQ.z + 0.4, 3.4, 6.2);
    /* curved sectional: long run facing the tank + angled chaise toward the entrance + ottoman */
    sofa(SF.x, 0.045, SF.z, SF.len, Math.PI / 2);
    sofa(SF.x + 0.55, 0.045, SF.z - 2.85, 2.1, Math.PI / 2 - 0.58); /* curved return toward the tank */
    sofa(SF.chaise[0], 0.045, SF.chaise[1], 2.5, Math.PI / 2 - 0.62);
    KB.rbox('weave', 1.35, 0.42, 0.95, 2.2, 0.26, 5.9, 0.12);
    /* round marble coffee table between sofa and tank, brass tray + books + glass */
    KB.cyl('floor', 0.62, 0.62, 0.05, SF.table[0], 0.42, SF.table[1], 36); KB.cyl('marbleDark', 0.3, 0.4, 0.4, SF.table[0], 0.22, SF.table[1], 24);
    KB.cyl('brass', 0.32, 0.32, 0.025, SF.table[0], 0.46, SF.table[1], 28);
    KB.rbox('ink', 0.32, 0.03, 0.24, SF.table[0] - 0.05, 0.49, SF.table[1] + 0.08, 0.008); KB.rbox('paper', 0.28, 0.018, 0.21, SF.table[0] - 0.04, 0.513, SF.table[1] + 0.07, 0.005);
    carafe(KB, SF.table[0] + 0.28, 0.445, SF.table[1] - 0.25, 2);
    floorLamp(KB, -0.2, 0.045, -1.6, 'steel');
    /* tank: dark marble base + ceiling disc, glass, blue water, sand, rock reef, coral */
    KB.cyl('marbleDark', AQ.r + 0.16, AQ.r + 0.26, AQ.base, AQ.x, AQ.base / 2 + 0.02, AQ.z, 56);
    const sand = new THREE.CylinderGeometry(AQ.r - 0.08, AQ.r - 0.08, 0.08, 44); sand.translate(AQ.x, AQ.base + 0.05, AQ.z); KG.add('sand', sand);
    let rs = 13579; const RR = () => (rs = (rs * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 11; i++) { const y = 0.75 + i * 0.72, sc = 0.92 - i * 0.062, rock = new THREE.IcosahedronGeometry(sc, 1);
      const pa = rock.attributes.position; for (let v = 0; v < pa.count; v++) { const k = 0.82 + RR() * 0.36; pa.setXYZ(v, pa.getX(v) * k, pa.getY(v) * k * 1.2, pa.getZ(v) * k * 0.88); }
      rock.computeVertexNormals(); rock.rotateY(i * 1.7); rock.translate(AQ.x + 0.35 + Math.sin(i * 2.3) * 0.26, y, AQ.z + Math.cos(i * 1.9) * 0.24);
      KB.add(['rock', 'rock2', 'rock3'][i % 3], rock); }
    /* detailed coral: branching staghorn, brain, plate, anemone — orange/purple/green/pink/cream, SSS-look emissive */
    const tier = (env.q && env.q.tier) || 0, nCl = [22, 30, 38][tier];
    let cs = 987654; const CR = () => (cs = (cs * 9301 + 49297) % 233280) / 233280;
    const coralKeys = ['coralO', 'coralP', 'coralG', 'coralPink', 'coralCream'];
    const branch = (k, x, y, z, dx, dy, dz, len, rad, depth) => {
      const g = new THREE.CylinderGeometry(rad * 0.55, rad, len, 5);
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(dx, dy, dz).normalize());
      g.applyQuaternion(q); g.translate(x + dx * len / 2, y + dy * len / 2, z + dz * len / 2); KB.add(k, g);
      const tx = x + dx * len, ty = y + dy * len, tz = z + dz * len;
      const tip = new THREE.SphereGeometry(rad * 1.15, 6, 5); tip.translate(tx, ty, tz); KB.add(k, tip);
      if (depth <= 0) return;
      for (let i = 0; i < 2; i++) branch(k, tx, ty, tz, dx + (CR() - 0.5) * 1.1, dy + 0.25 + CR() * 0.4, dz + (CR() - 0.5) * 1.1, len * 0.72, rad * 0.7, depth - 1); };
    for (let i = 0; i < nCl; i++) { const a = CR() * Math.PI * 2, rr = 0.55 + CR() * 1.3, y = 0.7 + CR() * 6.8, k = coralKeys[i % 5];
      const x = AQ.x + Math.cos(a) * rr, z = AQ.z + Math.sin(a) * rr, kind = i % 4;
      if (kind === 0) branch(k, x, y, z, Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35, 0.62 + CR() * 0.42, 0.07, 3);
      else if (kind === 1) { const g = new THREE.SphereGeometry(0.36 + CR() * 0.28, 12, 9); g.scale(1, 0.62, 1); g.translate(x, y, z); KB.add(k, g);
        for (let t = 0; t < 3; t++) { const ring = new THREE.TorusGeometry(0.1 + t * 0.07, 0.016, 5, 18); ring.rotateX(Math.PI / 2); ring.translate(x, y + 0.1 - t * 0.045, z); KB.add(k, ring); } }
      else if (kind === 2) for (let t = 0; t < 3; t++) { const g = new THREE.CylinderGeometry(0.5 - t * 0.11, 0.3 - t * 0.06, 0.06, 18); g.translate(x + t * 0.05, y + t * 0.14, z); KB.add(k, g); }
      else for (let t = 0; t < 14; t++) { const aa = CR() * 6.28, r2 = CR() * 0.3, g = new THREE.ConeGeometry(0.045, 0.34 + CR() * 0.24, 5);
        g.rotateZ((CR() - 0.5) * 0.7); g.translate(x + Math.cos(aa) * r2, y + 0.1, z + Math.sin(aa) * r2); KB.add(k, g); } }
    const water = new THREE.Mesh(new THREE.CylinderGeometry(AQ.r - 0.07, AQ.r - 0.07, AQ.top - AQ.base - 0.15, 56, 1, true),
      new THREE.MeshPhysicalMaterial({ color: 0x0d6fc0, emissive: 0x064a86, emissiveIntensity: 0.55, transparent: true, opacity: 0.34, roughness: 0.06, metalness: 0, envMapIntensity: 1.25, depthWrite: false, side: THREE.DoubleSide }));
    water.position.set(AQ.x, (AQ.base + AQ.top) / 2, AQ.z); water.renderOrder = 3; water.userData.ghost = true; G.add(water); own.push(water.material);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(AQ.r, AQ.r, AQ.top - AQ.base, 64, 1, true),
      new THREE.MeshPhysicalMaterial({ color: 0xd6ecf2, transparent: true, opacity: 0.1, roughness: 0.03, metalness: 0, envMapIntensity: 1.8, depthWrite: false, side: THREE.DoubleSide }));
    glass.position.set(AQ.x, (AQ.base + AQ.top) / 2, AQ.z); glass.renderOrder = 4; glass.userData.ghost = true; glass.name = 'aquarium-glass'; G.add(glass); own.push(glass.material);
    KG.cyl('marbleDark', AQ.r + 0.32, AQ.r + 0.32, 0.5, AQ.x, AQ.top + 0.25, AQ.z, 56);
    const ring = new THREE.TorusGeometry(AQ.r - 0.22, 0.04, 8, 64); ring.rotateX(Math.PI / 2); ring.translate(AQ.x, AQ.top - 0.07, AQ.z); KG.add('glow', ring);
    KG.cyl('glow', AQ.r - 0.45, AQ.r - 0.45, 0.03, AQ.x, AQ.top - 0.05, AQ.z, 44);
    /* warm cove rings in the ceiling over tank + lounge (reference) */
    for (const [x, z, r] of [[AQ.x, AQ.z, 3.6], [2.2, 2.7, 4.4], [-7.0, 4.6, 3.4]]) {
      const disc = new THREE.CylinderGeometry(r, r, 0.12, 56); disc.translate(x, CH - 0.42, z); KG.add('ceil', disc);
      const cr = new THREE.TorusGeometry(r - 0.3, 0.045, 8, 72); cr.rotateX(Math.PI / 2); cr.translate(x, CH - 0.52, z); KG.add('glow', cr); }
    pool(AQ.x, 0.055, AQ.z, 8, 8); pool(2.2, 0.055, 2.7, 8, 7);
    /* ---- REAL FISH: procedural modeling per species — lathed streamlined body, shaped dorsal/pectoral/tail
       fins, painted eyes/gills/stripes (clean canvas), varied size/speed/depth, motion-blended swimming ---- */
    const speciesTex = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 256; draw(c.getContext('2d'));
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    const eyes = (g) => { for (const u of [0, 128, 256]) { g.fillStyle = '#101216'; g.beginPath(); g.arc(u, 34, 11, 0, 6.29); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(u - 3, 30, 3.5, 0, 6.29); g.fill(); }
      g.strokeStyle = 'rgba(20,16,12,0.35)'; g.lineWidth = 3; for (const u of [0, 128, 256]) { g.beginPath(); g.arc(u, 58, 26, 0.4, 2.7); g.stroke(); } };
    const SPECIES = [
      { name: 'clownfish', size: 0.85, tall: 0.62, flat: 0.42, tail: 0xf2781c, tex: speciesTex((g) => { g.fillStyle = '#f2781c'; g.fillRect(0, 0, 256, 256);
        for (const y of [52, 128, 205]) { g.fillStyle = '#1c1c20'; g.fillRect(0, y - 17, 256, 34); g.fillStyle = '#ffffff'; g.fillRect(0, y - 13, 256, 26); } eyes(g); }) },
      { name: 'blue-tang', size: 1.15, tall: 0.72, flat: 0.34, tail: 0xffd23e, tex: speciesTex((g) => { g.fillStyle = '#2456d8'; g.fillRect(0, 0, 256, 256);
        g.fillStyle = '#10182e'; g.beginPath(); g.ellipse(128, 130, 120, 62, 0, 0, 6.29); g.fill(); g.fillStyle = '#2456d8'; g.beginPath(); g.ellipse(128, 132, 92, 40, 0, 0, 6.29); g.fill(); eyes(g); }) },
      { name: 'yellow-tang', size: 1.05, tall: 0.8, flat: 0.32, tail: 0xf5c81e, tex: speciesTex((g) => { const gr = g.createLinearGradient(0, 0, 0, 256);
        gr.addColorStop(0, '#ffd94a'); gr.addColorStop(1, '#e8a812'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); eyes(g); }) },
      { name: 'anthias', size: 0.8, tall: 0.55, flat: 0.4, tail: 0xff8a5c, tex: speciesTex((g) => { const gr = g.createLinearGradient(0, 0, 0, 256);
        gr.addColorStop(0, '#ff7a9c'); gr.addColorStop(0.55, '#ff9a5c'); gr.addColorStop(1, '#ffc46b'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
        g.fillStyle = 'rgba(190,60,120,0.55)'; g.fillRect(0, 96, 256, 10); eyes(g); }) },
      { name: 'chromis', size: 0.75, tall: 0.58, flat: 0.4, tail: 0x3ec8b8, tex: speciesTex((g) => { const gr = g.createLinearGradient(0, 0, 0, 256);
        gr.addColorStop(0, '#2e9ad8'); gr.addColorStop(1, '#3ec8a0'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); eyes(g); }) }];
    const finShape = (pts) => { const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]); return new THREE.ShapeGeometry(sh); };
    const fishBody = (sp) => { /* lathed profile: round head, deep mid-body, narrow tail stalk; flattened side to side */
      const prof = [[0.001, -0.5], [0.045, -0.46], [0.07, -0.36], [0.16, -0.18], [0.235, 0.02], [0.24, 0.16], [0.19, 0.32], [0.11, 0.44], [0.001, 0.5]]
        .map(([r, y]) => new THREE.Vector2(r * sp.tall * 2, y));
      const body = new THREE.LatheGeometry(prof, 20); body.rotateZ(-Math.PI / 2); body.scale(1, 1, sp.flat);
      const dorsal = finShape([[-0.3, 0.1], [-0.05, 0.34], [0.22, 0.3], [0.3, 0.12]]); dorsal.scale(1, sp.tall + 0.25, 1);
      const anal = finShape([[-0.32, -0.08], [-0.08, -0.26], [0.14, -0.22], [0.2, -0.1]]); anal.scale(1, sp.tall + 0.2, 1);
      const parts = [body.toNonIndexed(), dorsal.toNonIndexed(), anal.toNonIndexed()];
      for (const sgn of [-1, 1]) { const pec = finShape([[0, 0], [-0.2, -0.05], [-0.24, -0.16], [-0.02, -0.12]]);
        pec.rotateY(sgn * 0.9); pec.translate(0.24, -0.05, sgn * 0.07); parts.push(pec.toNonIndexed()); }
      for (const part of parts.slice(1)) { const uv = part.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, 0.62); }
      const g = mergeGeometries(parts, false); g.computeVertexNormals(); return g; };
    const tailGeo = finShape([[0, 0.035], [-0.3, 0.24], [-0.24, 0.02], [-0.3, -0.24], [0, -0.035]]);
    const fishGroup = new THREE.Group(); fishGroup.name = 'aquarium-fish'; fishGroup.userData.ghost = true; G.add(fishGroup);
    let fs = 24680; const FR = () => (fs = (fs * 9301 + 49297) % 233280) / 233280;
    const nFish = STUDIO204.fish.counts[tier];
    const spGeo = SPECIES.map(fishBody);
    const spMat = SPECIES.map((sp) => { const m = new THREE.MeshStandardMaterial({ map: sp.tex, roughness: 0.38, metalness: 0.05,
      emissive: 0xffffff, emissiveMap: sp.tex, emissiveIntensity: 0.62, side: THREE.DoubleSide, envMapIntensity: 0.9 }); own.push(m); return m; });
    const tailMat = SPECIES.map((sp) => { const m = new THREE.MeshStandardMaterial({ color: sp.tail, roughness: 0.45, transparent: true, opacity: 0.88,
      emissive: sp.tail, emissiveIntensity: 0.38, side: THREE.DoubleSide }); own.push(m); return m; });
    for (let i = 0; i < nFish; i++) { const si = i % SPECIES.length, sp = SPECIES[si];
      const grp = new THREE.Group(); grp.name = 'fish-' + sp.name;
      const body = new THREE.Mesh(spGeo[si], spMat[si]); grp.add(body);
      const tailPivot = new THREE.Group(); tailPivot.position.set(-0.47, 0, 0);
      const tail = new THREE.Mesh(tailGeo, tailMat[si]); tail.scale.setScalar(0.9 + sp.tall * 0.35); tailPivot.add(tail); grp.add(tailPivot);
      const sc = sp.size * (0.78 + FR() * 0.55); grp.scale.set(sc, sc * (0.9 + FR() * 0.25), sc);
      fishGroup.add(grp);
      fishList.push({ grp, tailPivot, species: sp.name, r: 1.25 + FR() * 0.55, y: 1.1 + FR() * 6.4, a: FR() * Math.PI * 2,
        sp: (0.1 + FR() * 0.2) * (FR() < 0.85 ? 1 : -1), phase: FR() * 6.28, bobAmp: 0.08 + FR() * 0.16, size: sc }); }
    /* spiral stair wrapping the LEFT side of the tank: PBR dark-metal treads, steel stringers, glass + handrail */
    const pt = (aDeg, r, y) => { const a = aDeg * Math.PI / 180; return V(AQ.x + Math.cos(a) * r, y, AQ.z + Math.sin(a) * r); };
    for (let i = 0; i < ST.steps; i++) { const aDeg = ST.startDeg + ST.sweepDeg * (i + 0.5) / ST.steps, a = aDeg * Math.PI / 180, y = (i + 1) * ST.rise;
      const tread = boxM(ST.treadW, 0.09, 0.6); tread.rotateY(-a); tread.translate(AQ.x + Math.cos(a) * ST.r, y - 0.045, AQ.z + Math.sin(a) * ST.r); K.add('treadMetal', tread);
      const a0 = ST.startDeg + ST.sweepDeg * i / ST.steps, a1 = ST.startDeg + ST.sweepDeg * (i + 1) / ST.steps, y0 = i * ST.rise, y1 = (i + 1) * ST.rise;
      for (const r of [ST.r - ST.treadW / 2 + 0.04, ST.r + ST.treadW / 2 - 0.04]) K.bar('stairSteel', pt(a0, r, y0 - 0.17), pt(a1, r, y1 - 0.17), 0.05, 0.32);
      /* balustrade is KG (ghost): solid curved glass sampled into 0.25m vox cells snagged the walker's
         0.28m rim ring on every tread (v204 unclimbable). Treads/stringers stay solid; glass is seen, not collided.
         Outer glass ends 4 treads before the landing so the exit east is open. */
      for (const r of [ST.r - ST.treadW / 2 + 0.03, ST.r + ST.treadW / 2 - 0.03]) {
        if (r > ST.r && i >= ST.steps - 4) continue;
        const panel = boxM(0.035, 0.92, 0.54); panel.rotateY(-a); panel.translate(AQ.x + Math.cos(a) * r, y + 0.46, AQ.z + Math.sin(a) * r); KG.add('railGlass', panel); KG.cyl('brass', 0.022, 0.022, 0.95, AQ.x + Math.cos(a) * r, y + 0.48, AQ.z + Math.sin(a) * r, 8);
        KG.bar('brass', pt(a0, r, y0 + 0.98), pt(a1, r, y1 + 0.98), 0.07, 0.045); } }
    const LD = ST.landing;
    K.box('stairSteel', LD.x1 - LD.x0, 0.3, LD.z1 - LD.z0, (LD.x0 + LD.x1) / 2, UP - 0.15, (LD.z0 + LD.z1) / 2);
    K.box('oak', LD.x1 - LD.x0, 0.022, LD.z1 - LD.z0, (LD.x0 + LD.x1) / 2, UP + 0.011, (LD.z0 + LD.z1) / 2, 'x');
    K.glassRail(V(13.9, UP, LD.z0), V(14.5, UP, LD.z0), 1.05); K.glassRail(V(14.3, UP, LD.z1), V(15.4, UP, LD.z1), 1.05);
    (seats.things || (seats.things = [])).push(['aquarium', AQ.x - 4.4, 0.02, AQ.z, 'the tall aquarium with the real fish'],
      ['sofa', SF.x + 1.2, 0.02, SF.z, 'the curved cream sofa facing the aquarium']); }
  /* ---- the walls speak: the studio's own words and work ---- */
  const hang = (m, x, y, z, ry, k = 1) => { m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(k); G.add(m); own.push(m.material); return m; };
  const board = (id, x, y, z, ry, k) => { const d = DRAW[id]; return hang(screen(env, d[0], d[1], d[2], d[3]), x, y, z, ry, k); };
  /* under the deck: live work, four real sites */
  for (let i = 0; i < 4; i++) { const x = cx + (i - 1.5) * 5.6, s = await workScreen(env, manager, i, 3.5, 1.97, { px: 1024 }); hang(s, x, 1.65, R.z0 + 0.07, 0); K.box('steel', 3.62, 2.09, 0.05, x, 1.65, R.z0 + 0.03); }
  board('livework', cx, 3.35, R.z0 + 0.07, 0, 0.62);
  /* on the deck: three more */
  for (let i = 0; i < 3; i++) { const x = -5.5 + i * 5.4, s = await workScreen(env, manager, 4 + i, 3.8, 2.14, { px: 1024 }); hang(s, x, UP + 2.1, R.z0 + 0.1, 0); K.box('steel', 3.92, 2.26, 0.04, x, UP + 2.1, R.z0 + 0.075); }
  board('process', R.x0 + 0.06, 6.6, -7.6, Math.PI / 2, 0.58);
  board('packages', R.x1 - 0.06, 2.2, -4.2, -Math.PI / 2, 0.55);
  board('contact', 15.3, 2.2, R.z1 - 0.06, Math.PI, 0.55);
  board('facts', R.x1 - 0.06, UP + 2.5, -5.4, -Math.PI / 2, 0.6);

  for (const [x, y, z, c, i, d] of [[-7, 3.6, 4.6, 0xffc98a, 55, 16], [2.2, 4.2, 2.7, 0xffd9a8, 60, 18], [-12.4, 2.6, 4.1, 0xffbe78, 35, 12], [AQ.x - 2.6, 4.6, AQ.z + 2.2, 0x3f9ad8, 45, 13]]) {
    const pl = new THREE.PointLight(c, i, d, 1.6); pl.position.set(x, y, z); pl.userData.ghost = true; G.add(pl); }
  for (const m of K.done(G)) { m.castShadow = false; m.receiveShadow = false; }
  for (const m of KB.done(G)) { m.castShadow = false; m.receiveShadow = false; m.userData.block = true; }
  for (const m of KG.done(G)) { m.castShadow = false; m.receiveShadow = false; m.userData.ghost = true; }
  /* real fish swim: orbit path blended with body-yaw sway, tail beat, banking roll and bob (motion blending) */
  const swim = () => { for (const f of fishList) { const a = f.a + fishT * f.sp, dir = f.sp > 0 ? 1 : -1;
      const freq = 3.2 + Math.abs(f.sp) * 14, sway = Math.sin(fishT * freq + f.phase);
      f.grp.position.set(AQ.x + Math.cos(a) * f.r, f.y + Math.sin(fishT * 0.7 + f.phase) * f.bobAmp, AQ.z + Math.sin(a) * f.r);
      f.grp.rotation.set(Math.cos(fishT * 0.7 + f.phase) * 0.06, -a - dir * Math.PI / 2 + sway * 0.16, dir * 0.14 + sway * 0.05);
      f.tailPivot.rotation.y = Math.sin(fishT * freq + f.phase - 0.7) * 0.6; } };
  swim();
  return { group: G, seats, tick(dt) { fishT += Math.min(dt || 0.016, 0.05); swim(); },
    dispose() { G.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material && x.material.emissiveMap && x.material.emissiveMap.isCanvasTexture) x.material.emissiveMap.dispose(); }); own.forEach((m) => m.dispose()); poolT.dispose(); aoT.dispose(); } };
}
