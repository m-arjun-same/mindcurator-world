/* Mind Curator World — inside Packages: three rooms of rising size, one for each package.
   The timber cube is Basic: a small ply room, a table for two, two framed pages.
   The bronze cube is Advance: a dark panelled room, five framed pages, a table for six, a lounge, a counter.
   The glass cube is Premium: a tall hall you look out of, a wall of six live sites, a lounge, a table for eight, and the care plan.
   Same local metres as js/lm/packages.js. */
import * as THREE from 'three';
import { kit, workScreen } from '../kit.js?v=216';
import { furniture, fittings, roomMats, settle, room, FONT, cloth } from '../inkit.js?v=216';
import { RM } from '../lm/packages.js?v=216';

export default async function ({ env, manager, M: M0 }, host) {
  const G = new THREE.Group(), seats = [], PI = Math.PI, MC = window.MC || {}, PK = MC.PACKAGES || [], CF = MC.CONFIG || {};
  const { M, own, mk } = roomMats(M0, ({ std, tint }) => ({
    oakD: tint(M0.oak, 0x6f6a62, 0.3), walnut: tint(M0.oak, 0x4f4740, 0.3), stoneB: tint(M0.basalt, 0x2c2d31, 0.4), leather: std({ color: 0x4a3a2e, roughness: 0.62 }), wool: cloth(std({ color: 0x8b8a84, roughness: 0.98 })),
    linen: cloth(std({ color: 0xb9b4a8, roughness: 0.98 })), brassI: tint(M0.brass, 0xb8975a, 0.9), bronzeI: tint(M0.bronze, 0x8a7558, 0.7) }));
  const K = kit(M), L = fittings(env, K, G, mk), fy = RM.F;
  const F1 = furniture(K, seats, { fabric: 'linen', base: 'birch', wood: 'birch', leg: 'steel', hide: 'linen' });
  const F2 = furniture(K, seats, { fabric: 'leather', base: 'steel', wood: 'walnut', leg: 'steel', hide: 'leather' });
  const F3 = furniture(K, seats, { fabric: 'wool', base: 'steel', wood: 'oakD', leg: 'steel', hide: 'leather' });

  /* one package, written large: name, price, what it holds */
  const pkBoard = (p, w, h, more) => L.text(w, h, (g, W, H) => { const u = H / 100; g.fillStyle = (() => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#16324e'); gr.addColorStop(0.55, '#0d1d30'); gr.addColorStop(1, '#2b1c0e'); return gr; })(); g.fillRect(0, 0, W, H); g.fillStyle = '#ff7d1f'; g.fillRect(0, 0, W * 0.34, Math.max(2, H * 0.008)); g.textBaseline = 'alphabetic';
    g.fillStyle = '#ff7d1f'; g.font = FONT(500, 4.6 * u); g.fillText(p.quote ? 'AFTER LAUNCH' : 'PACKAGE', 7 * u, 13 * u);
    g.fillStyle = '#f2f0ea'; g.font = FONT(300, 24 * u); g.fillText(p.name || '', 6 * u, 40 * u, W - 12 * u);
    g.fillStyle = '#ff7d1f'; g.font = FONT(400, 9 * u); g.fillText(p.quote ? p.quote : (CF.SHOW_PRICES && p.inr ? p.inr + '   ' + p.usd : ''), 7 * u, 55 * u, W - 14 * u);
    g.fillStyle = '#2a2d33'; g.fillRect(7 * u, 61 * u, W - 14 * u, Math.max(1, 0.3 * u));
    if (more) { g.fillStyle = '#b9bcc2'; g.font = FONT(400, 5 * u); const words = String(more).split(' '); let line = '', y = 71 * u; for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > W - 14 * u && line) { g.fillText(line, 7 * u, y); y += 7.2 * u; line = wd; } else line = t; } g.fillText(line, 7 * u, y); }
    else { g.font = FONT(400, 6.6 * u); [p.sub, p.l, p.r].filter(Boolean).forEach((t, i) => { const y = 72 * u + i * 10 * u; g.fillStyle = '#ff7d1f'; g.fillRect(7 * u, y - 2.2 * u, 2.6 * u, Math.max(1, 0.4 * u)); g.fillStyle = '#f2f0ea'; g.fillText(t, 12 * u, y, W - 19 * u); }); }
  }, { px: 1100, glow: 0.72 });
  const pk = (id) => PK.find((p) => p.id === id) || {};

  /* ================= Basic: the timber cube ================= */
  { const r = RM.T, mx = (r.x0 + r.x1) / 2, cy = r.c;
    /* the package on the back wall, on a birch panel */
    L.framed(pkBoard(pk('basic'), 2.5, 1.6), 2.5, 1.6, mx, fy + 1.75, r.z0 + 0.03, 0); L.wash(mx, fy + 1.8, r.z0 + 0.07, 3.4, 3.0, 0);
    /* two pages, framed, on the left wall: what "up to 2 pages" looks like */
    const shots = await Promise.all([2, 11].map((i) => workScreen(env, manager, i, 1.3, 0.85, { tone: 'packages', px: 700 })));
    shots.forEach((s, i) => { const z = 6.1 + i * 1.9; L.framed(s, 1.3, 0.85, r.x0 + 0.03, fy + 1.6, z, PI / 2); L.spot(r.x0 + 1.0, cy - 0.02, z); L.wash(r.x0 + 0.07, fy + 1.7, z, 1.9, 2.6, PI / 2); });
    /* a table for two under one shade, a notebook and two cups */
    const tz = 6.4; K.box('rugL', 3.2, 0.012, 3.0, mx, fy + 0.006, tz);
    F1.table(mx, fy, tz, 1.5, 0.8); F1.seat(mx, fy, tz - 0.75, 0); F1.seat(mx, fy, tz + 0.75, PI);
    L.pendant(mx, cy, tz, 1.25, 0.24); L.pool(mx, fy + 0.76, tz, 2.2, 1.6); L.books(mx - 0.35, fy + 0.74, tz + 0.05, 2, 3);
    for (const dx of [0.2, 0.5]) K.cyl('cup', 0.04, 0.032, 0.085, mx + dx, fy + 0.782, tz + (dx > 0.3 ? 0.18 : -0.15), 14);
    /* a bench along the right wall, a low shelf of books under the pages */
    F1.bench(r.x1 - 0.42, fy, 7.6, 2.2, -PI / 2);
    K.box('birch', 0.36, 0.04, 3.4, r.x0 + 0.2, fy + 0.5, 7.05, 'z'); for (const z of [5.4, 7.05, 8.7]) K.box('birch', 0.34, 0.5, 0.04, r.x0 + 0.2, fy + 0.25, z);
    L.books(r.x0 + 0.22, fy + 0.52, 6.4, 4, 2); L.books(r.x0 + 0.22, fy + 0.52, 8.1, 3, 6);
  }

  /* ================= Advance: the bronze cube ================= */
  { const r = RM.B, mx = (r.x0 + r.x1) / 2, cy = r.c;
    /* five pages in a row on the back wall, a brass line under them */
    const shots = await Promise.all([4, 9, 13, 16, 20].map((i) => workScreen(env, manager, i, 1.45, 0.92, { tone: 'packages', px: 720 })));
    shots.forEach((s, i) => { const x = mx + (i - 2) * 1.78; L.framed(s, 1.45, 0.92, x, fy + 1.75, r.z0 + 0.03, 0); L.spot(x, cy - 0.02, r.z0 + 1.2); L.wash(x, fy + 1.9, r.z0 + 0.07, 2.0, 3.2, 0); });
    K.box('steel', r.x1 - r.x0 - 1, 0.03, 0.04, mx, cy - 0.015, r.z0 + 1.2); K.box('brassI', r.x1 - r.x0 - 0.6, 0.012, 0.012, mx, fy + 1.05, r.z0 + 0.04);
    /* the package on the left wall, on walnut boards */
    L.panelledZ('walnut', 2.2, 7.6, fy + 0.05, cy - 0.3, r.x0 + 0.01, 0.9, 1);
    L.framed(pkBoard(pk('advance'), 3.0, 1.9), 3.0, 1.9, r.x0 + 0.06, fy + 1.85, 4.9, PI / 2); L.wash(r.x0 + 0.1, fy + 1.9, 4.9, 4.0, 3.4, PI / 2);
    /* a table for six in front of the pages */
    { const tx = mx - 0.4, tz = 2.9; K.box('rug', 4.6, 0.012, 3.0, tx, fy + 0.006, tz);
      F2.table(tx, fy, tz, 3.2, 1.0); for (const dx of [-1.05, 0, 1.05]) { F2.seat(tx + dx, fy, tz - 0.85, 0); F2.seat(tx + dx, fy, tz + 0.85, PI); }
      for (const dx of [-0.9, 0.9]) L.pendant(tx + dx, cy, tz, 2.1, 0.22); L.pool(tx, fy + 0.76, tz, 3.8, 1.7); L.books(tx - 1.1, fy + 0.74, tz + 0.05, 3, 1); L.books(tx + 0.9, fy + 0.74, tz - 0.08, 2, 4); }
    /* the lounge at the front: a sofa against the wall, two chairs, a low table */
    { const cx = mx - 1.2, cz = 7.6; K.box('rugL', 4.8, 0.014, 3.2, cx, fy + 0.007, cz + 0.2);
      F2.sofa(cx, fy, r.z1 - 0.5, 2.6, PI); F2.chair(cx - 2.0, fy, cz + 0.1, PI / 2); F2.chair(cx + 2.0, fy, cz + 0.1, -PI / 2);
      F2.low(cx, fy, cz + 0.1, 1.0, 0.7); L.books(cx - 0.2, fy + 0.385, cz + 0.1, 3, 5); L.pendant(cx, cy, cz + 0.1, 2.3, 0.32); L.pool(cx, fy + 0.4, cz + 0.1, 3.0, 2.6); }
    /* a counter by the door for the forms: enquiry, booking */
    { const x = r.x1 - 0.42, z0 = 6.6, z1 = 9.0, zm = (z0 + z1) / 2;
      K.rbox('walnut', 0.6, 0.05, z1 - z0, x, fy + 0.745, zm, 0.012); K.box('bronzeI', 0.5, 0.72, z1 - z0 - 0.1, x + 0.03, fy + 0.36, zm);
      for (const z of [7.2, 8.4]) { F2.stool(x - 0.75, fy, z, PI / 2); L.pendant(x, cy, z, 2.6, 0.13); L.pool(x, fy + 0.78, z, 0.9, 1.0); }
      L.books(x, fy + 0.77, 7.8, 2, 2); }
  }

  /* ================= Premium: the glass cube ================= */
  { const r = RM.G, mz = (r.z0 + r.z1) / 2, cy = r.c;
    /* a wall of six live sites on a dark stone slab that stands free of the glass */
    const wx = r.x0 + 1.5, wl = 9.4, wh = 5.0;
    K.box('stoneB', 0.4, wh, wl, wx, fy + wh / 2, mz); K.box('steel', 0.44, 0.04, wl + 0.04, wx, fy + wh + 0.02, mz);
    const shots = await Promise.all([1, 6, 8, 15, 18, 22].map((i) => workScreen(env, manager, i, 2.7, 1.65, { tone: 'packages', px: 900 })));
    shots.forEach((s, i) => { const z = mz + ((i % 3) - 1) * 3.0, y = fy + 1.5 + Math.floor(i / 3) * 2.0; L.framed(s, 2.7, 1.65, wx + 0.2, y, z, PI / 2); });
    for (let i = 0; i < 4; i++) L.wash(wx + 0.26, fy + 2.6, mz + (i - 1.5) * 3.0, 1.0, 5.0, PI / 2);
    /* the lounge in front of it: a long sofa, two chairs, a low table, five shades hung at different heights */
    { const cx = 7.0, cz = mz; K.box('rug', 5.0, 0.014, 6.2, cx + 0.4, fy + 0.007, cz);
      F3.sofa(cx + 2.0, fy, cz, 3.4, -PI / 2); F2.chair(cx, fy, cz - 2.4, 0); F2.chair(cx, fy, cz + 2.4, PI);
      F3.low(cx + 0.1, fy, cz, 0.8, 1.5); L.books(cx + 0.1, fy + 0.385, cz - 0.35, 3, 2); L.books(cx + 0.12, fy + 0.385, cz + 0.4, 2, 7);
      [[0, 0, 3.9], [0.5, 0.7, 3.4], [-0.35, 0.6, 4.3], [0.4, -0.75, 4.1], [-0.5, -0.5, 3.6]].forEach(([dx, dz, d]) => L.pendant(cx + 0.1 + dx, cy, cz + dz, d, 0.2)); L.pool(cx + 0.3, fy + 0.4, cz, 4.0, 4.4); }
    /* a table for eight along the front glass */
    { const tx = 10.6, tz = -3.0; K.box('rugL', 5.6, 0.012, 3.2, tx, fy + 0.006, tz);
      F3.table(tx, fy, tz, 4.4, 1.1); for (const dx of [-1.6, -0.55, 0.55, 1.6]) { F3.seat(tx + dx, fy, tz - 0.9, 0); F3.seat(tx + dx, fy, tz + 0.9, PI); }
      for (const dx of [-1.4, 0, 1.4]) L.pendant(tx + dx, cy, tz, 5.0, 0.22); L.pool(tx, fy + 0.76, tz, 5.0, 1.8); L.books(tx - 1.5, fy + 0.74, tz, 4, 1); L.books(tx + 1.2, fy + 0.74, tz + 0.1, 3, 3); }
    /* the package and the care plan on two stone steles at the back */
    [[pk('premium'), 12.2, null], [pk('care'), 8.0, MC.CARE]].forEach(([p, x, more]) => { const z = r.z0 + 0.9;
      K.box('stoneB', 3.3, 2.9, 0.3, x, fy + 1.45, z); K.box('steel', 3.34, 0.03, 0.34, x, fy + 2.915, z);
      L.hang(pkBoard(p, 2.9, 1.9, more), x, fy + 1.6, z + 0.16, 0); L.wash(x, fy + 1.6, z + 0.17, 3.6, 3.2, 0); });
    /* a bench to sit and read them from */
    F3.bench(10.1, fy, r.z0 + 2.7, 3.0, PI);
  }

  settle(K, G);
  return room(G, seats, own, L);
}
