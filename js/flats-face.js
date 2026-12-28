/* Mind Curator World — the face of the Residences (js/flats.js). What makes a block of flats read as one that is lived
   in rather than a box: stucco with its own grain and weather under every sill, windows set back in stone surrounds with
   somebody's curtains or a blind behind each, balconies, a canopy over a lit door, the tenants' names by the bell.
   Everything is drawn here on small canvases: no picture is fetched. */
import * as THREE from 'three';

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const rnd = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const tex = (env, c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso || 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / rep, 1 / rep); } return t; };

/* trowelled stucco: a warm off-white with soft cloudy patches and a fine tooth, one tile to five metres */
function stucco(env) { const [c, g] = cv(512, 512), R = rnd(71);
  g.fillStyle = '#eee6d6'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { const x = R() * 512, y = R() * 512, r = 40 + R() * 110, d = R() < 0.5; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, d ? 'rgba(150,140,122,0.06)' : 'rgba(255,252,244,0.08)'); q.addColorStop(1, 'rgba(0,0,0,0)');
    for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { g.setTransform(1, 0, 0, 1, ox, oy); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } }
  g.setTransform(1, 0, 0, 1, 0, 0);
  const d = g.getImageData(0, 0, 512, 512), a = d.data; for (let i = 0; i < a.length; i += 4) { const n = (R() - 0.5) * 7; a[i] += n; a[i + 1] += n; a[i + 2] += n * 0.9; } g.putImageData(d, 0, 0);
  return tex(env, c, 5); }

/* rain marks: dark at the top, feathering away downward in a few uneven runs */
function streak(env) { const [c, g] = cv(64, 256), R = rnd(9);
  for (let i = 0; i < 5; i++) { const x = 10 + R() * 44, w = 8 + R() * 16, l = 90 + R() * 160, q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, 'rgba(84,76,64,' + (0.1 + R() * 0.1) + ')'); q.addColorStop(1, 'rgba(70,64,54,0)'); g.fillStyle = q; g.fillRect(x - w / 2, 0, w, l); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

/* what is behind a window. kind: 0 sheers drawn, 1 curtains parted, 2 a blind part down, 3 curtains open, 4 the stair (no curtain).
   Returns [by day, its own light after dark] */
function behind(kind, tint, seed) { const W = 192, H = 256, [c, g] = cv(W, H), [e, h] = cv(W, H), R = rnd(seed);
  const room = '#23221f', glow = '#ffd9a2';
  g.fillStyle = room; g.fillRect(0, 0, W, H); h.fillStyle = glow; h.fillRect(0, 0, W, H);
  /* a hint of the room: a lamp shade and a dark shape of furniture, seen when the curtains are apart */
  if (kind === 1 || kind === 3 || kind === 2) { g.fillStyle = '#3a342c'; g.fillRect(W * 0.2, H * 0.72, W * 0.6, H * 0.28); g.fillStyle = '#4a4338'; g.fillRect(W * 0.56, H * 0.3, W * 0.16, H * 0.1);
    h.fillStyle = '#b98a54'; h.fillRect(W * 0.2, H * 0.72, W * 0.6, H * 0.28); h.fillStyle = '#fff3d6'; h.fillRect(W * 0.56, H * 0.3, W * 0.16, H * 0.1); }
  const cloth = (x0, x1, y1, col, lum) => { const n = Math.max(3, Math.round((x1 - x0) / 9)); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, w = (x1 - x0) / n + 1, s = 0.5 + 0.5 * Math.sin(i * 1.7 + R() * 0.8);
      const q = g.createLinearGradient(a, 0, a + w, 0); q.addColorStop(0, shade(col, 0.74 + 0.1 * s)); q.addColorStop(0.5, shade(col, 1.04)); q.addColorStop(1, shade(col, 0.8)); g.fillStyle = q; g.fillRect(a, 0, w, y1);
      const p = h.createLinearGradient(a, 0, a + w, 0); p.addColorStop(0, shade(col, lum * 0.7)); p.addColorStop(0.5, shade(col, lum)); p.addColorStop(1, shade(col, lum * 0.76)); h.fillStyle = p; h.fillRect(a, 0, w, y1); } };
  if (kind === 0) { cloth(0, W, H, tint, 0.8); }
  else if (kind === 1) { const k = 0.3 + R() * 0.1; cloth(0, W * k, H, tint, 0.62); cloth(W * (1 - k + 0.04), W, H, tint, 0.62); g.fillStyle = 'rgba(240,236,226,0.16)'; g.fillRect(W * k, 0, W * (1 - 2 * k + 0.04), H); }
  else if (kind === 2) { const y = H * (0.42 + R() * 0.25); g.fillStyle = shade(tint, 0.96); g.fillRect(0, 0, W, y); for (let i = 0; i < y; i += 9) { g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(0, i, W, 1); } g.fillStyle = shade(tint, 0.6); g.fillRect(0, y - 4, W, 4);
    h.fillStyle = shade(tint, 0.66); h.fillRect(0, 0, W, y); h.fillStyle = shade(tint, 0.4); h.fillRect(0, y - 4, W, 4); }
  else if (kind === 3) { cloth(0, W * 0.13, H, tint, 0.6); cloth(W * 0.87, W, H, tint, 0.6); }
  else { g.fillStyle = '#34322e'; g.fillRect(0, 0, W, H); g.fillStyle = '#4a463e'; g.fillRect(0, H * 0.55, W, H * 0.05); h.fillStyle = '#f2d5a0'; h.fillRect(0, 0, W, H); h.fillStyle = '#c9a66c'; h.fillRect(0, H * 0.55, W, H * 0.05); }
  /* the top of the room is darker behind the head of the window by day */
  const q = g.createLinearGradient(0, 0, 0, H * 0.22); q.addColorStop(0, 'rgba(0,0,0,0.32)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H * 0.22);
  return [c, e]; }
function shade(hex, k) { const c = new THREE.Color(hex); return 'rgb(' + [c.r, c.g, c.b].map((v) => Math.max(0, Math.min(255, Math.round(Math.pow(v, 1 / 2.2) * 255 * k)))).join(',') + ')'; }

/* the bell panel by the door: brushed steel, a lens, a speaker, a lit name beside each button */
function bells(env, names) { const [c, g] = cv(320, 560);
  const q = g.createLinearGradient(0, 0, 320, 0); q.addColorStop(0, '#8f9499'); q.addColorStop(0.5, '#c3c7ca'); q.addColorStop(1, '#8d9296'); g.fillStyle = q; g.fillRect(0, 0, 320, 560);
  for (let y = 0; y < 560; y += 2) { g.fillStyle = 'rgba(255,255,255,' + (0.02 + 0.03 * Math.random()) + ')'; g.fillRect(0, y, 320, 1); }
  g.fillStyle = '#16181b'; g.beginPath(); g.arc(160, 44, 17, 0, 7); g.fill(); g.fillStyle = '#39424c'; g.beginPath(); g.arc(160, 44, 8, 0, 7); g.fill();
  g.fillStyle = '#2a2d31'; for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(112 + i * 16, 82 + j * 12, 3, 0, 7); g.fill(); }
  g.font = '600 19px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) { const y = 130 + i * 34; g.fillStyle = '#f3ecd9'; g.fillRect(64, y, 196, 26); g.fillStyle = '#2b2d30'; g.textAlign = 'left'; g.fillText(names[i + 1] || '', 72, y + 14, 180);   /* the number stands once, to the left of the plate */
    g.fillStyle = '#d8dbdd'; g.beginPath(); g.arc(288, y + 13, 11, 0, 7); g.fill(); g.strokeStyle = '#6b7075'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#5b6065'; g.textAlign = 'center'; g.fillText(String(i + 1), 34, y + 14); }
  const t = tex(env, c), m = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.47), new THREE.MeshStandardMaterial({ map: t, metalness: 0.55, roughness: 0.42, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.1 }));
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 0.03), new THREE.MeshStandardMaterial({ color: 0x7c8186, metalness: 0.9, roughness: 0.4 })); b.position.z = -0.017; m.add(b); m.userData.ghost = b.userData.ghost = true; return m; }

/* the grille of an air conditioner's outdoor unit */
function fan(env) { const [c, g] = cv(256, 176); g.fillStyle = '#dcd9d0'; g.fillRect(0, 0, 256, 176); g.fillStyle = '#c9c6bc'; g.fillRect(0, 150, 256, 26);
  g.fillStyle = '#3a3c3e'; g.beginPath(); g.arc(104, 82, 66, 0, 7); g.fill(); g.strokeStyle = '#bdbab1'; g.lineWidth = 2; for (let r = 8; r < 66; r += 7) { g.beginPath(); g.arc(104, 82, r, 0, 7); g.stroke(); }
  for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(104, 82); g.lineTo(104 + Math.cos(i * 0.785) * 66, 82 + Math.sin(i * 0.785) * 66); g.stroke(); }
  g.fillStyle = '#c4c1b8'; g.beginPath(); g.arc(104, 82, 12, 0, 7); g.fill(); g.fillStyle = '#b4b1a8'; for (let i = 0; i < 9; i++) g.fillRect(190, 26 + i * 13, 48, 5);
  return tex(env, c); }

export function faceMats(env, M0, look = 0) { const std = (o) => new THREE.MeshStandardMaterial(o);
  const tints = [0xe9e2d2, 0xd9c7a6, 0xb8c2b0, 0xc9a48a, 0xaab4bf, 0xe4dccb, 0xd6cfc2];
  const set = [[0, 0], [1, 1], [2, 5], [1, 2], [3, 3], [0, 6], [2, 4], [1, 4], [3, 0]], cur = [], lits = [];
  const pair = (kind, tint, seed) => { const [c, e] = behind(kind, tint, seed), map = tex(env, c), em = tex(env, e);
    const day = std({ map, roughness: 1, metalness: 0 }), lit = std({ map, roughness: 1, metalness: 0, emissive: 0xffc98a, emissiveMap: em, emissiveIntensity: 0 }); lits.push(lit); return { day, lit }; };
  set.forEach(([k, t], i) => cur.push(pair(k, tints[t], 11 + i * 7)));
  const hall = pair(4, 0xe9e2d2, 5);
  const lantern = std({ color: 0xfff1d8, emissive: 0xffc77e, emissiveIntensity: 0.25, roughness: 0.4 });
  const pool = new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: (() => { const [c, g] = cv(128, 128), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })() });
  const mats = {
    render: std({ map: stucco(env), color: look ? 0xbfae94 : 0xb8b0a0 /* v278 blown neighbour */ /* (was pure white: in the midday sun the whole block burned out and glowed) */, roughness: 0.94 }),
    trim: (() => { const m = M0.limestone.clone(); m.color.set(look ? 0xd9cdb8 : 0xe2d9c6); return m; })(),
    streak: std({ map: streak(env), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    soffit: (() => { const m = M0.oak.clone(); m.color.set(0xe2c9a4); return m; })(),
    acu: std({ color: 0xdcd9d0, roughness: 0.55, metalness: 0.1 }), acf: std({ map: fan(env), roughness: 0.6, metalness: 0.1 }),
    tank: std({ color: 0x17181a, roughness: 0.55 }), pipe: std({ color: 0x34363a, roughness: 0.5, metalness: 0.6 }), lantern };
  /* after dark: n 0..1 */
  const night = (n) => { for (const m of lits) m.emissiveIntensity = 1.05 * n; lantern.emissiveIntensity = 0.25 + 2.4 * n; pool.opacity = 0.5 * n; };
  return { mats, cur, hall, night, pool, bells: (names) => bells(env, names) };
}
