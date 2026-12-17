/* Mind Curator World — inside Understand: the room of the first conversation. One timber room under the sweeping roof:
   two sofas facing each other (the conversation), a window bench in the low end, and a listening loft at the tall end
   reached by an oak stair, looking out through the glazed corner over the deck. Same local metres as js/lm/understand.js. */
import * as THREE from 'three';
import { kit, V, screen, workScreen } from '../kit.js?v=220';
import { furniture, board, FONT } from '../inkit.js?v=220';

export default async function ({ env, manager, M: M0 }, host) {
  const G = new THREE.Group(), seats = [], own = [];
  const mk = (m) => { own.push(m); return m; };
  const M = Object.assign({}, M0, {
    felt: mk(new THREE.MeshStandardMaterial({ color: 0x8a7b68, roughness: 0.95, metalness: 0 })),
    rug: mk(new THREE.MeshStandardMaterial({ color: 0x6f6658, roughness: 1, metalness: 0 })),
    shade: mk(new THREE.MeshStandardMaterial({ color: 0x2a2018, emissive: 0xffc98a, emissiveIntensity: 1.5, roughness: 0.6 }))
  });
  const K = kit(M), KB = kit(M) /* furniture: walked round, never stood on */, FK = { fabric: 'felt', base: 'black', wood: 'oak', leg: 'black', hide: 'felt' }, F = furniture(KB, seats, FK), FS = furniture(K, seats, FK);
  const Y = 0.06, FL = Y + 3.0, ZB = -9.0, ZW = -1.5, ZP = 0.5, XC = -6.1, XP = 3.1, XR = 12.6, MZ = FL + 2.7;
  const hang = (s, x, y, z, ry) => { s.position.set(x, y, z); s.rotation.y = ry; G.add(s); };

  /* the floor: oak boards through the room and the low end */
  K.box('oak', XR - XC - 0.1, 0.4, ZW - ZB - 0.35, (XR + XC) / 2, FL - 0.19, (ZW + ZB) / 2 + 0.1, 'x');
  K.box('oak', XR - XP - 0.4, 0.4, ZP - ZW, (XR + XP) / 2, FL - 0.19, (ZP + ZW) / 2 - 0.3, 'x');

  /* the conversation: two sofas across a low table on a rug, three lamps over it */
  KB.box('rug', 4.4, 0.015, 4.6, 6, FL + 0.018, -5.1);
  F.sofa(6, FL + 0.01, -6.75, 2.6, 0); F.sofa(6, FL + 0.01, -3.45, 2.6, Math.PI); F.low(6, FL + 0.01, -5.1, 1.5, 0.7);
  for (const x of [5.3, 6, 6.7]) { K.cyl('shade', 0.09, 0.13, 0.16, x, FL + 2.02, -5.1, 20); K.cyl('black', 0.006, 0.006, 0.6, x, FL + 2.4, -5.1, 6); }
  /* the low end: a bench under the small window, a sideboard at the wall */
  F.bench(7.6, FL + 0.01, -0.3, 2.8, Math.PI);
  KB.rbox('cedar', 0.5, 0.8, 3.2, XR - 0.75, FL + 0.41, -5.2, 0.02); KB.box('black', 0.46, 0.04, 3.1, XR - 0.75, FL + 0.03, -5.2);

  /* the loft: a timber floor on two posts, glass rail, two chairs facing the view */
  K.box('oak', 3.6, 0.06, 4.3, -4.2, MZ - 0.03, -6.55, 'x'); K.box('cedar', 3.6, 0.2, 4.3, -4.2, MZ - 0.16, -6.55, 'x');
  for (const [x, z] of [[-2.55, -4.55], [-5.7, -4.55]]) K.box('black', 0.12, MZ - FL - 0.26, 0.12, x, FL + (MZ - FL - 0.26) / 2, z);
  K.glassRail(V(-2.42, MZ, -7.4), V(-2.42, MZ, -4.42)); K.glassRail(V(-5.95, MZ, -4.42), V(-2.42, MZ, -4.42));
  F.chair(-3.7, MZ, -6.7, -Math.PI / 2); F.chair(-3.7, MZ, -5.3, -Math.PI / 2); F.table(-4.4, MZ, -6.0, 0.7, 2.3);   /* (the two chairs up here had nothing in front of them: a work table, where someone he gives a desk can sit) */
  /* the stair along the back wall */
  FS.stair(V(2.3, FL + 0.01, -8.0), V(-2.4, MZ, -8.0), 1.1, { rail: -1 });
  /* under the loft: a sofa turned to the glazed corner */
  F.sofa(-3.9, FL + 0.01, -6.2, 2.2, -Math.PI / 2);

  /* the walls speak: the step, the two ways to work, what the studio makes, one live site */
  const MC = window.MC || {}, S = (MC.STEPS || [])[0] || {};
  hang(board(env, 'step', 3.6, 1.8, { tone: 'understand', i: 0 }), 5.2, FL + 1.4, ZB + 0.35, 0);
  K.box('black', 3.7, 1.9, 0.04, 5.2, FL + 1.4, ZB + 0.32);
  const paths = screen(env, 2.0, 1.4, (g, W, H) => { const u = H / 100; g.fillStyle = (() => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#fffdf8'); gr.addColorStop(0.55, '#faf5ea'); gr.addColorStop(1, '#f3ead9'); return gr; })(); g.fillRect(0, 0, W, H); g.fillStyle = '#ff7d1f'; g.fillRect(0, 0, W * 0.34, Math.max(2, H * 0.008)); g.fillStyle = '#6f6252'; g.font = FONT(500, 5 * u); g.fillText('TWO WAYS TO WORK', 7 * u, 13 * u);
    (MC.PATHS || []).forEach((p, i) => { let y = 30 * u + i * 40 * u; g.fillStyle = '#191410'; g.font = FONT(300, 10 * u); g.fillText(p.name, 7 * u, y); g.fillStyle = '#6f6252'; g.font = FONT(400, 4.6 * u); const words = p.text.split(' '); let line = ''; y += 8 * u; for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > W - 14 * u && line) { g.fillText(line, 7 * u, y); y += 6.2 * u; line = w; } else line = t; } g.fillText(line, 7 * u, y); }); }, { px: 1100, glow: 0.72 });
  hang(paths, 1.95, FL + 1.45, ZW - 0.36, Math.PI); K.box('black', 2.1, 1.5, 0.04, 1.95, FL + 1.45, ZW - 0.33);
  const makes = screen(env, 3.0, 1.3, (g, W, H) => { const u = H / 100; g.fillStyle = (() => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#fffdf8'); gr.addColorStop(0.55, '#faf5ea'); gr.addColorStop(1, '#f3ead9'); return gr; })(); g.fillRect(0, 0, W, H); g.fillStyle = '#ff7d1f'; g.fillRect(0, 0, W * 0.34, Math.max(2, H * 0.008)); g.fillStyle = '#ff7d1f'; g.font = FONT(500, 6 * u); g.fillText('WHAT THE STUDIO MAKES', 5 * u, 15 * u);
    const st = S.stops || []; g.fillStyle = '#191410'; g.font = FONT(300, 13 * u); st.forEach((t, i) => g.fillText(t, 5 * u + (i % 2) * W * 0.5, 40 * u + Math.floor(i / 2) * 22 * u, W * 0.45)); }, { px: 1200, glow: 0.72 });
  hang(makes, -4.2, MZ + 1.35, ZB + 0.35, 0);
  const ws = await workScreen(env, manager, 0, 2.5, 1.4, { tone: 'understand', px: 900 }); hang(ws, 9.9, FL + 1.12, ZB + 0.35, 0); K.box('black', 2.58, 1.48, 0.04, 9.9, FL + 1.12, ZB + 0.32);

  for (const m of K.done(G)) { m.castShadow = false; }
  for (const m of KB.done(G)) { m.castShadow = false; if (m.userData.k === 'rug') m.userData.ghost = true; else m.userData.block = true; }
  return { group: G, seats, dispose() { G.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material && x.material.emissiveMap && x.material.emissiveMap.isCanvasTexture) { x.material.emissiveMap.dispose(); x.material.dispose(); } }); own.forEach((m) => m.dispose()); } };
}
