/* Mind Curator World — inside the Showroom: a gallery of the studio's live websites.
   In front of the stone wall: the six tall screens, two long benches to sit and look, a track of spots.
   Behind the wall: the reading room: seven more live sites hung in black frames with their own titles, a lounge to talk in,
   a long look-book table, a desk at the back glass where three sites can be tried on a tablet.
   Same local metres as js/lm/showroom.js. */
import * as THREE from 'three';
import { kit, V, workScreen, workImg, workItems, cover } from '../kit.js?v=221roadclear1';
import { furniture, fittings, roomMats, settle, room, FONT, cloth } from '../inkit.js?v=221roadclear1';
import { RM } from '../lm/showroom.js?v=221roadclear1';
import { ledScreen } from '../led.js?v=221roadclear1';

export default async function ({ env, manager, M: M0 }, host) {
  const G = new THREE.Group(), seats = [], PI = Math.PI;
  const { M, own, mk } = roomMats(M0, ({ std, tint }) => ({
    oakD: tint(M0.oak, 0x6f6a62, 0.3), stoneB: tint(M0.granite, 0x3b3c40, 0.55, { roughness: 0.42 }) /* honed dark stone as in Go-Live's hall (it was the rubble rock) */, leather: std({ color: 0x4a3a2e, roughness: 0.62 }), wool: cloth(std({ color: 0x8b8a84, roughness: 0.98 })),
    brassI: tint(M0.brass, 0xb8975a, 0.9) }));
  const K = kit(M), F = furniture(K, seats, { fabric: 'wool', base: 'steel', wood: 'birch', leg: 'steel', hide: 'leather' }), Fd = furniture(K, seats, { fabric: 'leather', base: 'steel', wood: 'oakD', leg: 'steel', hide: 'leather' });
  const L = fittings(env, K, G, mk), fy = RM.Y + 0.03, cy = RM.C, work = workItems(), MC = window.MC || {};

  /* ================= the gallery in front of the wall ================= */
  { const z = RM.wzf;
    /* a track of spots, one pair to each screen, their light washed down the stone between the screens */
    K.box('steel', RM.wx1 - RM.wx0 - 1, 0.03, 0.04, (RM.wx0 + RM.wx1) / 2, cy - 0.015, z + 1.5);
    for (let i = 0; i < 6; i++) { const x = 1.6 + (i - 2.5) * 4.05; for (const d of [-0.7, 0.7]) L.spot(x + d, cy - 0.03, z + 1.5); }
    for (let i = 0; i < 7; i++) L.wash(1.6 + (i - 3) * 4.05, fy + 2.3, z + 0.02, 1.2, 4.2, 0);
    /* two long benches to sit and look from */
    for (const x of [-4.5, 7.7]) { Fd.bench(x, fy, 3.5, 4.0, PI); L.pool(x, fy + 0.47, 3.5, 4.4, 1.2); }
    /* the name of the room and what it is, on a stele by the door */
    K.box('stoneB', 0.9, 2.3, 0.22, -10.66, fy + 1.15, 0.55); K.box('steel', 0.94, 0.03, 0.26, -10.66, fy + 2.315, 0.55);
    L.hang(L.text(0.74, 1.9, (g, W, H) => { const u = W / 100; g.fillStyle = (() => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#16324e'); gr.addColorStop(0.55, '#0d1d30'); gr.addColorStop(1, '#2b1c0e'); return gr; })(); g.fillRect(0, 0, W, H); g.fillStyle = '#ff7d1f'; g.fillRect(0, 0, W * 0.34, Math.max(2, H * 0.008)); g.fillStyle = '#ff7d1f'; g.font = FONT(500, 6 * u); g.fillText('THE SHOWROOM', 8 * u, 18 * u); g.fillStyle = '#f2f0ea'; g.font = FONT(300, 22 * u); g.fillText('Live', 7 * u, 52 * u); g.fillText('work', 7 * u, 76 * u);
      g.fillStyle = '#b9bcc2'; g.font = FONT(400, 7.2 * u); const words = 'Live websites from the studio. Open any of them and see the work for yourself.'.split(' '); let line = '', y = 104 * u; for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > W - 16 * u && line) { g.fillText(line, 8 * u, y); y += 10.4 * u; line = w; } else line = t; } g.fillText(line, 8 * u, y);
      g.fillStyle = '#ff7d1f'; g.fillRect(8 * u, H - 34 * u, 14 * u, Math.max(1, 0.6 * u)); g.fillStyle = '#f2f0ea'; g.font = FONT(300, 15 * u); g.fillText(String(work.length), 8 * u, H - 14 * u); g.fillStyle = '#8d939d'; g.font = FONT(400, 5.6 * u); g.fillText('real, working sites', 34 * u, H - 15 * u); }, { px: 600, glow: 0.7 }), -10.66, fy + 1.2, 0.665, 0);
  }

  /* ================= the reading room behind the wall ================= */
  { const z = RM.wzb, xm = (RM.wx0 + RM.wx1) / 2;
    /* seven more live sites along the back of the wall, each in a black frame with its own name under it */
    const picks = [0, 3, 5, 10, 14, 17, 21], pitch = 3.2, pw = 2.2, ph = 1.3, x0 = xm - pitch * 3;
    const shots = await Promise.all(picks.map((p) => workScreen(env, manager, p, pw, ph, { px: 880 })));
    shots.forEach((s, i) => { const x = x0 + i * pitch; if (i === 3) L.hang(ledScreen(env, { name: 'showroom', w: 2.9, h: 1.63, src: 'assets/video/biscuit-and-bramble.mp4', range: 9, bezel: 0.05 }), x, fy + 1.62, z - 0.14, PI); else L.framed(s, pw, ph, x, fy + 1.62, z - 0.04, PI); L.wash(x, fy + 1.8, z - 0.075, 2.8, 3.2, PI); L.spot(x, cy - 0.03, z - 1.3); });
    K.box('steel', RM.wx1 - RM.wx0 - 1, 0.03, 0.04, xm, cy - 0.015, z - 1.3);
    /* a brass line at picture-rail height, the room's one bright edge */
    K.box('brassI', RM.wx1 - RM.wx0 - 0.4, 0.012, 0.012, xm, fy + 2.62, z - 0.01);

    /* the lounge: a long sofa under the back glass, two leather chairs, a low table of books on a rug */
    { const cx = -6.4, cz = -3.25;
      K.box('rug', 5.4, 0.014, 3.5, cx, fy + 0.007, cz + 0.15);
      F.sofa(cx, fy, -4.55, 3.0, 0); Fd.chair(cx - 2.3, fy, cz + 0.55, PI / 2); Fd.chair(cx + 2.3, fy, cz + 0.55, -PI / 2);
      Fd.low(cx, fy, cz + 0.55, 1.0, 0.75); L.books(cx - 0.28, fy + 0.385, cz + 0.55, 3, 2); L.books(cx + 0.3, fy + 0.385, cz + 0.5, 2, 5);
      L.pendant(cx, cy, cz + 0.55, 2.75, 0.34); L.pool(cx, fy + 0.4, cz + 0.55, 3.2, 3.0);
      /* a side table and a floor lamp at the sofa's end */
      K.cyl('steel', 0.2, 0.2, 0.02, cx + 1.95, fy + 0.5, -4.7, 20); K.cyl('steel', 0.02, 0.02, 0.5, cx + 1.95, fy + 0.25, -4.7, 8); K.cyl('steel', 0.14, 0.14, 0.015, cx + 1.95, fy + 0.008, -4.7, 16);
      K.cyl('steel', 0.012, 0.012, 1.5, cx - 1.9, fy + 0.75, -4.75, 8); K.cyl('steel', 0.15, 0.15, 0.02, cx - 1.9, fy + 0.01, -4.75, 16); K.cyl('shade', 0.11, 0.17, 0.26, cx - 1.9, fy + 1.6, -4.75, 24); L.pool(cx - 1.9, fy + 0.02, -4.4, 1.4, 1.4); }

    /* the look-book table: six chairs, three shades, the sites printed and bound */
    { const cx = 2.6, cz = -2.8;
      K.box('rugL', 5.0, 0.012, 3.2, cx, fy + 0.006, cz);
      Fd.table(cx, fy, cz, 4.0, 1.0);
      for (const dx of [-1.3, 0, 1.3]) { Fd.seat(cx + dx, fy, cz - 0.85, 0); Fd.seat(cx + dx, fy, cz + 0.85, PI); L.pendant(cx + dx, cy, cz, 2.9, 0.2); }
      L.pool(cx, fy + 0.76, cz, 4.6, 1.7);
      L.books(cx - 1.45, fy + 0.74, cz + 0.08, 4, 1); L.books(cx + 0.2, fy + 0.74, cz - 0.1, 2, 3); L.books(cx + 1.5, fy + 0.74, cz + 0.12, 3, 4);
      /* an open book */
      for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(0.21, 0.012, 0.29); g.rotateZ(s * 0.09); g.translate(cx - 0.55 + s * 0.105, fy + 0.752, cz + 0.05); K.add('paper', g); } }

    /* a desk along the back glass: three of the sites to try on a tablet, four stools */
    { const x0d = 9.0, x1d = 14.6, zc = -4.85, dm = (x0d + x1d) / 2;
      K.rbox('oakD', x1d - x0d, 0.05, 0.62, dm, fy + 0.735, zc, 0.012); for (const x of [x0d + 0.06, dm, x1d - 0.06]) K.box('steel', 0.04, 0.71, 0.5, x, fy + 0.355, zc);
      const tabs = await Promise.all([7, 12, 19].map((p) => workImg(p, manager)));
      tabs.forEach((im, i) => { const x = x0d + 1.0 + i * 1.8, it = work[[7, 12, 19][i] % Math.max(1, work.length)];
        const body = new THREE.BoxGeometry(0.34, 0.24, 0.012); body.rotateX(-0.3); body.translate(x, fy + 0.89, zc - 0.05); K.add('steel', body); K.box('steel', 0.1, 0.012, 0.14, x, fy + 0.766, zc - 0.07);
        const s = L.text(0.31, 0.21, (g, W, H) => { g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, W, H); cover(g, im, 0, 0, W, H * 0.86); g.fillStyle = '#111317'; g.font = FONT(500, H * 0.07); g.textBaseline = 'middle'; g.fillText(it ? it.title : '', W * 0.04, H * 0.93, W * 0.92); }, { px: 420, glow: 0.85 });
        s.rotation.order = 'YXZ'; L.hang(s, x, fy + 0.89, zc - 0.05 + 0.008, 0); s.rotation.x = -0.3; s.position.y += 0.002; });
      for (let i = 0; i < 4; i++) F.stool(x0d + 0.7 + i * 1.4, fy, zc + 0.75, PI);
      for (const x of [x0d + 1.0, x0d + 2.8, x0d + 4.6]) { L.pendant(x, cy, zc, 3.25, 0.13); L.pool(x, fy + 0.77, zc, 1.2, 0.9); }
      K.box('rug', x1d - x0d + 0.4, 0.012, 1.9, dm, fy + 0.006, zc + 0.5); }
  }

  settle(K, G);
  return room(G, seats, own, L);
}
