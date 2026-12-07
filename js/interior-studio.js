/* Mind Curator World — inside the Studio: the lobby within the black podium. Dark concrete, black steel, oak, lines of light,
   and the studio's own content on the walls: live work on the back wall, the eight steps, the packages, how to get in touch.
   Built only when someone on foot comes near, and thrown away when they leave. Local metres of the studio building:
   floor at y = 0, the doorway passage arrives through the front wall (z = 13.2) between x = DX0 and DX1. */
import * as THREE from 'three';
import { merge } from './env.js';
import { boxM, metreUV, materials, screen, workScreen } from './kit.js';
import { solids } from './solids.js';

const F = (w, px) => w + ' ' + px + 'px "Helvetica Neue", Helvetica, Arial, sans-serif';
const HW = 14, Z0 = -12, Z1 = 13.2, CH = 6.5;

export async function buildInterior(env, manager, o) {
  const G = new THREE.Group(), M0 = materials(env), own = [], MC = window.MC || {};
  const tint = (m, c, e) => { const q = m.clone(); q.color.set(c); q.envMapIntensity = e; own.push(q); return q; };
  const M = { floor: tint(M0.wall, 0x4b4e53, 0.5), wall: tint(M0.wall, 0x6a6d72, 0.22), ceil: tint(M0.black, 0x0b0c0e, 0.1), steel: tint(M0.black, 0x101114, 0.5), oak: tint(M0.oak, 0xffffff, 0.3), col: tint(M0.plate, 0x55585c, 0.5) };
  M.floor.roughness = 0.55; M.floor.metalness = 0; M.floor.roughnessMap = null; M.floor.metalnessMap = null;
  const light = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.1, 1.7) }); own.push(light);
  const P = {}, add = (k, g) => { (P[k] || (P[k] = [])).push(g); }, box = (k, w, h, d, x, y, z) => { const g = metreUV(new THREE.BoxGeometry(w, h, d)); g.translate(x, y, z); add(k, g); };
  const walls = [], S = (x0, z0, x1, z1, th = 0.15) => walls.push(solids.seg(o.ox + x0, o.oz + z0, o.ox + x1, o.oz + z1, th));
  const B = (x, z, hw, hd) => walls.push(solids.box(o.ox + x, o.oz + z, hw, hd));

  /* ---- the room ---- */
  box('floor', HW * 2, 0.04, Z1 - Z0, 0, 0.0, (Z0 + Z1) / 2);
  box('ceil', HW * 2 + 0.6, 0.3, Z1 - Z0 + 0.6, 0, CH + 0.15, (Z0 + Z1) / 2);
  box('wall', 0.3, CH, Z1 - Z0, -HW - 0.15, CH / 2, (Z0 + Z1) / 2); box('wall', 0.3, CH, Z1 - Z0, HW + 0.15, CH / 2, (Z0 + Z1) / 2);
  box('wall', HW * 2 + 0.6, CH, 0.3, 0, CH / 2, Z0 - 0.15);
  box('wall', o.DX0 + HW, CH, 0.3, (o.DX0 - HW) / 2, CH / 2, Z1 + 0.15); box('wall', HW - o.DX1, CH, 0.3, (o.DX1 + HW) / 2, CH / 2, Z1 + 0.15);
  box('wall', o.DX1 - o.DX0, CH - o.DH, 0.3, (o.DX0 + o.DX1) / 2, (CH + o.DH) / 2, Z1 + 0.15);
  S(-HW, Z0, -HW, Z1); S(HW, Z0, HW, Z1); S(-HW, Z0, HW, Z0); S(-HW, Z1, o.DX0 - 0.35, Z1); S(o.DX1 + 0.35, Z1, HW, Z1);
  /* a black steel skirting and a shadow gap under the ceiling */
  for (const [w, d, x, z] of [[HW * 2, 0.04, 0, Z0 + 0.02], [0.04, Z1 - Z0, -HW + 0.02, (Z0 + Z1) / 2], [0.04, Z1 - Z0, HW - 0.02, (Z0 + Z1) / 2]]) { box('steel', w, 0.12, d, x, 0.08, z); box('ceil', w, 0.18, d, x, CH - 0.09, z); }
  /* lines of light in the ceiling, running from the door to the work wall */
  for (const x of [-10.5, -7, -3.5, 0, 3.5, 7, 10.5]) { const g = boxM(0.09, 0.02, Z1 - Z0 - 2.4); g.translate(x, CH - 0.011, (Z0 + Z1) / 2); add('light', g); }
  { const g = boxM(HW * 2 - 1.2, 0.02, 0.07); g.translate(0, CH - 0.011, Z0 + 0.5); add('light', g); }
  /* four columns clad in dark steel plate */
  for (const [x, z] of [[-7, -3.5], [7, -3.5], [-7, 6], [9.9, 6]]) { box('col', 0.55, CH, 0.55, x, CH / 2, z); B(x, z, 0.28, 0.28); }

  /* ---- furniture: a reception desk, two long benches facing the work ---- */
  { const x = -7.2, z = 9.6; box('steel', 4.6, 1.04, 0.85, x, 0.52, z); box('oak', 4.8, 0.06, 1.0, x, 1.07, z); box('light', 4.4, 0.02, 0.02, x, 0.06, z - 0.44); B(x, z, 2.4, 0.5); }
  for (const x of [-4.2, 4.2]) { box('oak', 4.4, 0.07, 0.62, x, 0.46, -5.2); for (const sx of [-1.9, 1.9]) box('steel', 0.06, 0.43, 0.56, x + sx, 0.215, -5.2); B(x, -5.2, 2.2, 0.31); }

  /* ---- the walls speak: the studio's own words and work ---- */
  const hang = (m, x, y, z, ry) => { m.position.set(x, y, z); m.rotation.y = ry; G.add(m); own.push(m.material); return m; };
  const work = MC.WORK || [];
  for (let i = 0; i < 3; i++) { const s = await workScreen(env, manager, i, 7.2, 4.05, { px: 1024 }); hang(s, (i - 1) * 8.6, 2.95, Z0 + 0.06, 0); box('steel', 7.36, 4.21, 0.05, (i - 1) * 8.6, 2.95, Z0 + 0.025); }
  hang(screen(env, 10, 0.62, (g, W, H) => { g.fillStyle = '#0b0c0f'; g.fillRect(0, 0, W, H); g.fillStyle = '#f2f0ea'; g.font = F(300, H * 0.62); g.textBaseline = 'middle'; g.fillText('Live work', 0, H / 2); g.fillStyle = '#8d939d'; g.font = F(400, H * 0.3); g.textAlign = 'right'; g.fillText(work.length + ' real, working sites', W, H / 2); }, { px: 2048, glow: 0.8 }), 0, 5.55, Z0 + 0.06, 0);
  /* left wall: how a website gets made, the eight steps */
  hang(screen(env, 11, 4.6, (g, W, H) => { const steps = MC.STEPS || []; g.fillStyle = '#0b0c0f'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#8d939d'; g.font = F(500, 26); g.textBaseline = 'alphabetic'; g.fillText('THE PROCESS', 70, 96); g.fillStyle = '#f2f0ea'; g.font = F(300, 104); g.fillText('How a website gets made.', 64, 216);
    steps.forEach((s, i) => { const cx = 70 + (i % 4) * 478, cy = 330 + Math.floor(i / 4) * 250; g.fillStyle = '#2a2d33'; g.fillRect(cx, cy, 430, 2); g.fillStyle = '#c9a36a'; g.font = F(400, 30); g.fillText(String(i + 1).padStart(2, '0'), cx, cy + 56);
      g.fillStyle = '#f2f0ea'; g.font = F(400, 44); g.fillText(s.name, cx, cy + 116, 430); g.fillStyle = '#8d939d'; g.font = F(400, 25); g.fillText(s.full, cx, cy + 160, 430); }); }, { px: 2048, glow: 0.75 }), -HW + 0.06, 3.1, -1.5, Math.PI / 2);
  /* right wall: the packages, and how to reach the studio */
  hang(screen(env, 8.6, 4.6, (g, W, H) => { const pk = MC.PACKAGES || [], C = MC.CONFIG || {}; g.fillStyle = '#0b0c0f'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#8d939d'; g.font = F(500, 26); g.textBaseline = 'alphabetic'; g.fillText('PACKAGES', 70, 96);
    pk.forEach((p, i) => { const y = 170 + i * 222; g.fillStyle = '#2a2d33'; g.fillRect(70, y - 52, W - 140, 2); g.fillStyle = '#f2f0ea'; g.font = F(300, 76); g.fillText(p.name, 70, y + 44);
      g.fillStyle = '#c9a36a'; g.font = F(400, 50); g.textAlign = 'right'; g.fillText(C.SHOW_PRICES && p.inr ? p.inr + '  ' + p.usd : (p.quote || ''), W - 70, y + 40); g.textAlign = 'left';
      g.fillStyle = '#8d939d'; g.font = F(400, 30); g.fillText([p.sub, p.l, p.r].filter(Boolean).join('  \u00b7  '), 70, y + 104, W - 140); }); }, { px: 2048, glow: 0.75 }), HW - 0.06, 3.1, -4.6, -Math.PI / 2);
  hang(screen(env, 6.2, 4.6, (g, W, H) => { const C = MC.CONFIG || {}; g.fillStyle = '#eeece6'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#5a5e66'; g.font = F(500, 30); g.textBaseline = 'alphabetic'; g.fillText('START WITH A FREE SAMPLE', 80, 120); g.fillStyle = '#111317'; g.font = F(300, 132); g.fillText('Talk to', 74, 300); g.fillText('the studio.', 74, 440);
    g.fillStyle = '#111317'; g.font = F(400, 58); let y = 640; for (const [k, v] of [['WhatsApp', C.PHONE_LABEL], ['Email', C.EMAIL], ['Instagram', C.INSTAGRAM ? '@' + C.INSTAGRAM : '']]) { if (!v) continue; g.fillStyle = '#5a5e66'; g.font = F(500, 28); g.fillText(k.toUpperCase(), 80, y); g.fillStyle = '#111317'; g.font = F(400, 62); g.fillText(v, 80, y + 76, W - 160); y += 190; }
    g.fillStyle = '#5a5e66'; g.font = F(400, 34); g.fillText('Mind Curator Studio \u00b7 Hyderabad', 80, H - 80); }, { px: 1400, glow: 0.7 }), HW - 0.06, 3.1, 4.6, -Math.PI / 2);
  /* beside the door: what the studio promises */
  hang(screen(env, 8.2, 3.6, (g, W, H) => { g.fillStyle = '#0b0c0f'; g.fillRect(0, 0, W, H); g.fillStyle = '#f2f0ea'; g.textBaseline = 'alphabetic'; g.font = F(300, 60);
    (MC.FACTS || []).slice(1).forEach((t, i) => { g.fillStyle = '#c9a36a'; g.fillRect(90, 136 + i * 122 - 22, 26, 3); g.fillStyle = '#f2f0ea'; g.fillText(t, 150, 136 + i * 122, W - 240); }); }, { px: 2048, glow: 0.7 }), -8.4, 3.2, Z1 - 0.06, Math.PI);

  for (const k in P) { const m = new THREE.Mesh(merge(P[k]), k === 'light' ? light : M[k]); m.receiveShadow = false; G.add(m); }
  return { group: G, dispose() { solids.remove(walls); G.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material && x.material.emissiveMap && x.material.emissiveMap.isCanvasTexture) x.material.emissiveMap.dispose(); }); own.forEach((m) => m.dispose()); } };
}
