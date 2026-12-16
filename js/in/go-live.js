/* Mind Curator World — inside Go-Live: the launch hall under the podium's white vault, and the lounge on the first terrace.
   The hall: the step written on a stone stele facing the door, the invoice and the domain on two more, a wall of live sites on
   either side with a lounge in front of each, a desk by the door, a long table at the back where the invoice is settled.
   The stair winds round the core to the first terrace: two lounges looking out through the glass, a table, the facts on a stele,
   and a door out to the planted deck.
   Same local metres as js/lm/go-live.js. */
import * as THREE from 'three';
import { kit, workScreen, metreUV, boxM } from '../kit.js?v=213';
import { furniture, fittings, roomMats, settle, room, board, note, floorPlant, cloth } from '../inkit.js?v=213';
import { RM } from '../lm/go-live.js?v=213';

export default async function ({ env, manager, M: M0 }, host) {
  const G = new THREE.Group(), seats = [], PI = Math.PI, MC = window.MC || {}, ST = (MC.STEPS || []).find((s) => s.slug === 'go-live') || {}, si = (MC.STEPS || []).indexOf(ST);
  const { M, own, mk } = roomMats(M0, ({ std, tint }) => ({
    oakD: tint(M0.oak, 0x6f6a62, 0.3), stoneB: tint(M0.granite, 0x3b3c40, 0.55, { roughness: 0.42 }) /* (51st: honed dark stone in slabs; it was the rubble garden-wall rock, which read as a rough black lump indoors) */, stoneW: std({ color: 0xd6d3cc, roughness: 0.55 }), ribW: std({ color: 0xdcd9d2, roughness: 0.8 }), leather: std({ color: 0x4a3a2e, roughness: 0.62 }),
    oakC: (() => { const m = tint(M0.oak, 0xa3927c, 0.25); m.emissive = new THREE.Color(0xffe8cc); m.emissiveMap = m.map; m.emissiveIntensity = 0.22; return m; })(), oakR: tint(M0.oak, 0x6f6a62, 0.3),
    wool: cloth(std({ color: 0xbdb9ae, roughness: 0.98 })), woolD: std({ color: 0x55585c, roughness: 0.98 }), brassI: tint(M0.brass, 0xb8975a, 0.9) }));
  const K = kit(M), L = fittings(env, K, G, mk);
  const F = furniture(K, seats, { fabric: 'wool', base: 'steel', wood: 'oakD', leg: 'steel', hide: 'leather' }), Fd = furniture(K, seats, { fabric: 'leather', base: 'steel', wood: 'birch', leg: 'steel', hide: 'leather' });
  /* a stone stele carrying a board. ry: 0 faces +z, PI faces -z, PI/2 faces +x, -PI/2 faces -x */
  const stele = (mesh, w, h, x, y, z, ry, k = 'stoneB') => { const ax = Math.abs(Math.sin(ry)) > 0.5, t = 0.32, n = [Math.sin(ry), Math.cos(ry)];
    K.box(k, ax ? t : w + 0.4, h + 0.5, ax ? w + 0.4 : t, x, y + (h + 0.5) / 2, z); K.box('steel', ax ? t + 0.04 : w + 0.44, 0.03, ax ? w + 0.44 : t + 0.04, x, y + h + 0.515, z);
    L.hang(mesh, x + n[0] * (t / 2 + 0.012), y + 0.3 + h / 2, z + n[1] * (t / 2 + 0.012), ry); L.wash(x + n[0] * (t / 2 + 0.02), y + 0.3 + h / 2, z + n[1] * (t / 2 + 0.02), w + 0.8, h + 0.9, ry); };
  const hangTo = (x, z, yLow, r = 0.2) => { const top = RM.ceil(Math.hypot(x, z)) - 0.05; L.pendant(x, top, z, top - yLow - 0.2, r); };

  /* ================= the launch hall ================= */
  { const fy = RM.Y;
    stele(board(env, 'step', 4.2, 2.6, { tone: 'go-live', i: si }), 4.2, 2.6, 0, fy, 13, 0);
    stele(note(env, 2.5, 2.5, { tone: 'go-live', k: 'Document 3 of 4', t: 'Invoice', body: (ST.about || [])[0], list: (ST.stops || []).slice(0, 3) }), 2.5, 2.5, -8.6, fy, 15.5, 0);
    stele(note(env, 2.5, 2.5, { tone: 'go-live', k: ST.nick, t: ['Your domain.', 'Live site.'], body: (ST.about || [])[1], list: (ST.stops || []).slice(3) }), 2.5, 2.5, 8.6, fy, 15.5, 0);
    /* a wall of live sites on either side, a lounge in front of each */
    const picks = [[3, 7, 12], [14, 19, 23]];
    for (const s of [-1, 1]) { const wx = s * 17.6, shots = await Promise.all(picks[s < 0 ? 0 : 1].map((i) => workScreen(env, manager, i, 2.7, 1.65, { tone: 'go-live', px: 900 })));
      K.box('stoneB', 0.4, 3.4, 10.4, wx, fy + 1.7, -0.5); K.box('steel', 0.44, 0.03, 10.44, wx, fy + 3.415, -0.5);
      shots.forEach((m, i) => L.framed(m, 2.7, 1.65, wx - s * 0.2, fy + 1.75, -0.5 + (i - 1) * 3.3, -s * PI / 2));
      for (let i = 0; i < 4; i++) L.wash(wx - s * 0.26, fy + 1.8, -0.5 + (i - 1.5) * 3.3, 0.9, 3.4, -s * PI / 2);
      const sx = s * 12.6; K.box('rug', 4.6, 0.014, 6.6, s * 13.9, fy + 0.007, -0.5);
      F.sofa(sx, fy, -0.5, 3.4, s * PI / 2); Fd.chair(s * 14.6, fy, -3.3, 0); Fd.chair(s * 14.6, fy, 2.3, PI);
      F.low(s * 14.5, fy, -0.5, 0.8, 1.5); L.books(s * 14.5, fy + 0.385, -0.9, 3, 2); L.books(s * 14.52, fy + 0.385, -0.05, 2, 5);
      hangTo(s * 14.5, -0.5, fy + 2.3, 0.36); L.pool(s * 14.2, fy + 0.4, -0.5, 4.0, 4.6); }
    /* the floor is drawn: a dark border at the glass, a dark round at the stair, brass lines between them */
    { const KD = kit(M), flat = (k, r0, r1, dy) => KD.add(k, metreUV(new THREE.RingGeometry(r0, r1, 96).rotateX(-PI / 2).translate(0, fy + dy, 0)));
      flat('stoneB', 21.6, RM.RG - 0.12, 0.004); flat('stoneB', RM.RC, 9.4, 0.004); flat('brassI', 21.5, 21.6, 0.005); flat('brassI', 9.4, 9.5, 0.005);
      for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * PI * 2, g = new THREE.PlaneGeometry(0.05, 12.0).rotateX(-PI / 2).translate(0, fy + 0.005, 15.5).rotateY(a); KD.add('brassI', metreUV(g)); }
      for (const m of KD.done(G)) { m.userData.ghost = true; m.castShadow = false; m.receiveShadow = false; } }
    /* light: two rings hung under the vault */
    for (const [r, drop] of [[11, 1.7], [20.2, 1.0]]) { const yy = RM.ceil(r) - drop; K.add('lamp', new THREE.TorusGeometry(r, 0.05, 8, 160).rotateX(PI / 2).translate(0, yy, 0)); K.add('steel', new THREE.TorusGeometry(r, 0.03, 6, 160).rotateX(PI / 2).translate(0, yy + 0.07, 0));
      for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; K.cyl('steel', 0.008, 0.008, drop, Math.sin(a) * r, yy + drop / 2, Math.cos(a) * r, 6); } }
    /* the vault is not a bare lid (54th): plaster ribs fan out under it from the stair's opening to the glass, and the two rings wash it with warm light */
    { const P3 = (b, r, y) => new THREE.Vector3(Math.sin(b) * r, y, Math.cos(b) * r), RS = [9.3, 11.5, 14, 16.5, 19, 21.5, 24, 26.0];
      for (let q = 0; q < 32; q++) { const b = (q + 0.5) / 32 * PI * 2; for (let i = 1; i < RS.length; i++) K.bar('ribW', P3(b, RS[i - 1], RM.ceil(RS[i - 1]) - 0.2), P3(b, RS[i], RM.ceil(RS[i]) - 0.2), 0.2, 0.44); }
      { const g = new THREE.TorusGeometry(9.3, 0.16, 8, 96).rotateX(PI / 2).translate(0, RM.ceil(9.3) - 0.17, 0); K.add('ribW', g); }
      const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x2 = c.getContext('2d'), gr = x2.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,205,150,0)'); gr.addColorStop(0.5, 'rgba(255,214,170,1)'); gr.addColorStop(1, 'rgba(255,205,150,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, 4, 64);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const vm = mk(new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.42, toneMapped: false, side: THREE.DoubleSide }));
      for (const [ra, rb] of [[9.3, 14.2], [17.2, 23.6]]) { const pts = []; for (let i = 0; i <= 10; i++) { const r = ra + (rb - ra) * i / 10; pts.push(new THREE.Vector2(r, RM.ceil(r) - 0.03)); }
        const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 96), vm); m.userData.ghost = true; m.renderOrder = 2; m.castShadow = m.receiveShadow = false; G.add(m); } }
    /* the reception: a long stone desk in front of the step, facing the door; three stools behind it; a bench on either side of the door */
    { const z = 17.6, w = 7.2; K.box('stoneB', w, 1.02, 0.85, 0, fy + 0.51, z); K.rbox('oakD', w + 0.16, 0.06, 1.0, 0, fy + 1.05, z, 0.012); K.box('brassI', w, 0.1, 0.87, 0, fy + 0.05, z); K.box('lamp', w - 0.4, 0.025, 0.02, 0, fy + 0.94, z + 0.44);
      K.box('oakD', w - 0.6, 0.04, 0.5, 0, fy + 0.74, z - 0.35);
      for (const dx of [-2.2, 0, 2.2]) F.stool(dx, fy, z - 1.0, 0); for (const dx of [-2.8, -1.4, 0, 1.4, 2.8]) hangTo(dx, z, fy + 2.1, 0.16);
      L.books(2.6, fy + 1.08, z, 3, 4); K.box('paper', 0.21, 0.004, 0.3, -1.0, fy + 1.082, z + 0.1); K.box('gap', 0.5, 0.32, 0.02, -2.4, fy + 1.24, z - 0.2); K.box('steel', 0.2, 0.012, 0.16, -2.4, fy + 1.086, z - 0.2);
      L.pool(0, fy + 1.09, z, 7.4, 1.4);
      for (const s of [-1, 1]) { Fd.bench(s * 8.6, fy, 22.4, 3.4, PI); L.pool(s * 8.6, fy + 0.47, 22.4, 3.8, 1.2); } }
    /* four more places to sit down together: two sofas across a table, on a big rug, under a wide shade */
    for (const [cx, cz] of [[-14.5, 9.5], [14.5, 9.5], [-10.5, -11.5], [10.5, -11.5]]) { K.box('rug', 5.2, 0.014, 5.4, cx, fy + 0.007, cz);
      F.sofa(cx, fy, cz - 1.75, 3.2, 0); F.sofa(cx, fy, cz + 1.75, 3.2, PI); F.low(cx, fy, cz, 1.5, 0.75); L.books(cx - 0.3, fy + 0.385, cz, 3, Math.round(cx + cz) & 7);
      hangTo(cx, cz, fy + 2.2, 0.4); L.pool(cx, fy + 0.4, cz, 4.4, 4.4); }
    /* benches along the glass, looking in */
    for (const deg of [-148, -118, -62, 62, 118, 148]) { const a = deg * PI / 180, r = 23.4; Fd.bench(Math.sin(a) * r, fy, Math.cos(a) * r, 3.2, a + PI); }
    /* the long table at the back, where the invoice is settled: eight chairs, the papers, three shades */
    { const tz = -15.5; K.box('rugL', 6.0, 0.012, 3.4, 0, fy + 0.006, tz);
      Fd.table(0, fy, tz, 4.6, 1.1); for (const dx of [-1.65, -0.55, 0.55, 1.65]) { Fd.seat(dx, fy, tz - 0.9, 0); Fd.seat(dx, fy, tz + 0.9, PI); }
      for (const dx of [-1.5, 0, 1.5]) hangTo(dx, tz, fy + 1.7, 0.22); L.pool(0, fy + 0.76, tz, 5.2, 1.8);
      for (const dx of [-0.9, 0.4]) K.box('paper', 0.21, 0.004, 0.3, dx, fy + 0.742, tz + 0.1); L.books(1.6, fy + 0.74, tz - 0.05, 3, 6); }
  }

  /* ================= the lounge on the first terrace ================= */
  { const fy = RM.Y1 + 0.03, cy = RM.C1;
    for (const s of [-1, 1]) { const cx = s * 9.5, zo = s > 0 ? -8.6 : 0;      /* the right-hand one sits further back, clear of the door to the deck */
      K.box('rug', 5.4, 0.014, 3.6, cx, fy + 0.007, 9.2 + zo);
      F.sofa(cx, fy, 8.0 + zo, 3.0, 0); Fd.chair(cx - 2.2, fy, 9.9 + zo, PI / 2); Fd.chair(cx + 2.2, fy, 9.9 + zo, -PI / 2);
      F.low(cx, fy, 9.8 + zo, 1.1, 0.7); L.books(cx - 0.2, fy + 0.385, 9.8 + zo, 3, s + 3); L.pendant(cx, cy, 9.8 + zo, 1.15, 0.3); L.pool(cx, fy + 0.4, 9.6 + zo, 3.4, 2.8); }
    { const tz = -11.5; K.box('rugL', 4.8, 0.012, 3.2, 0, fy + 0.006, tz);
      Fd.table(0, fy, tz, 3.4, 1.0); for (const dx of [-1.1, 0, 1.1]) { Fd.seat(dx, fy, tz - 0.85, 0); Fd.seat(dx, fy, tz + 0.85, PI); }
      for (const dx of [-0.9, 0.9]) L.pendant(dx, cy, tz, 1.2, 0.2); L.pool(0, fy + 0.76, tz, 4.0, 1.7); L.books(-1.1, fy + 0.74, tz, 3, 2); }
    stele(note(env, 2.3, 2.1, { tone: 'go-live', k: ST.nick, t: ST.headline || [], ts: 10.5 }), 2.3, 2.1, 10.5, fy, -8.2, -PI / 2);
    stele(board(env, 'facts', 2.6, 2.1, { tone: 'go-live', n: 7 }), 2.6, 2.1, -12.2, fy, -5.5, PI / 2);
    /* a bench by the door to the deck */
    Fd.bench(3.0, fy, 15.4, 2.4, PI);
  }

  /* ================= the floors above, reached by the lift: each one a room of its own, smaller as the tower narrows ================= */
  { const LA = RM.LA, pt = (b, r) => [Math.sin(b) * r, Math.cos(b) * r], FACTS = MC.FACTS || [], stops = ST.stops || [], about = ST.about || [];
    /* things to sit at, set anywhere and turned any way */
    const lounge = (cx, cz, fy, ch) => { K.box('rug', 5.0, 0.014, 5.2, cx, fy + 0.007, cz); F.sofa(cx, fy, cz - 1.7, 3.0, 0); F.sofa(cx, fy, cz + 1.7, 3.0, PI); F.low(cx, fy, cz, 1.4, 0.7); L.books(cx - 0.3, fy + 0.385, cz, 3, (cx * 3 + cz) & 7); L.pendant(cx, ch, cz, 1.1, 0.34); L.pool(cx, fy + 0.4, cz, 4.2, 4.2); };
    const work = (cx, cz, fy, ch, along) => { const w = along ? 1.1 : 3.6, d = along ? 3.6 : 1.1; K.box('rugL', w + 2.2, 0.012, d + 2.2, cx, fy + 0.006, cz); Fd.table(cx, fy, cz, w, d);
      for (const q of [-1.15, 0, 1.15]) for (const sd of [-1, 1]) { const x = along ? cx + sd * 0.9 : cx + q, z = along ? cz + q : cz + sd * 0.9; Fd.seat(x, fy, z, along ? -sd * PI / 2 : (sd < 0 ? 0 : PI)); if (sd < 0) { K.box('gap', along ? 0.02 : 0.34, 0.23, along ? 0.34 : 0.02, x + (along ? 0.55 : 0), fy + 0.87, z + (along ? 0 : 0.55)); K.box('steel', along ? 0.24 : 0.34, 0.012, along ? 0.34 : 0.24, x + (along ? 0.45 : 0), fy + 0.746, z + (along ? 0 : 0.45)); } }
      for (const q of [-1, 1]) L.pendant(cx + (along ? 0 : q), ch, cz + (along ? q : 0), 1.2, 0.2); L.pool(cx, fy + 0.76, cz, w + 0.8, d + 0.8); };
    const shelves = (cx, cz, fy, ry) => { const ax = Math.abs(Math.sin(ry)) > 0.5, n = [Math.sin(ry), Math.cos(ry)], w = 4.2; K.box('oakD', ax ? 0.36 : w, 2.3, ax ? w : 0.36, cx, fy + 1.15, cz);
      for (let r = 0; r < 5; r++) for (let q = 0; q < 5; q++) { const o = (q - 2) * 0.8; L.books(cx + (ax ? n[0] * 0.2 : o), fy + 0.2 + r * 0.42, cz + (ax ? o : n[1] * 0.2), 3 + ((r + q) % 3), r * 5 + q); }
      Fd.chair(cx + n[0] * 2.0 + (ax ? 0 : -1.0), fy, cz + n[1] * 2.0 + (ax ? -1.0 : 0), ry + PI); Fd.chair(cx + n[0] * 2.0 + (ax ? 0 : 1.0), fy, cz + n[1] * 2.0 + (ax ? 1.0 : 0), ry + PI); L.wash(cx + n[0] * 0.2, fy + 1.3, cz + n[1] * 0.2, 4.6, 2.8, ry); };
    const pair = (b, r, fy, ch) => { const d = 0.75 / r, [x, z] = pt(b, r); for (const q of [-1, 1]) { const [cx, cz] = pt(b + q * d, r); Fd.chair(cx, fy, cz, b); } K.cyl('oakD', 0.3, 0.3, 0.04, x, fy + 0.44, z, 24); K.cyl('steel', 0.03, 0.03, 0.42, x, fy + 0.21, z, 10); K.cyl('steel', 0.2, 0.2, 0.02, x, fy + 0.01, z, 20); L.pendant(x, ch, z, 1.0, 0.2); };
    const cafe = (b, r, fy, ch) => { const [x, z] = pt(b, r); K.cyl('stoneW', 0.42, 0.42, 0.04, x, fy + 0.73, z, 28); K.cyl('steel', 0.035, 0.035, 0.71, x, fy + 0.355, z, 10); K.cyl('steel', 0.26, 0.26, 0.02, x, fy + 0.01, z, 20); K.cyl('cup', 0.04, 0.03, 0.07, x + 0.12, fy + 0.785, z - 0.05, 12);
      for (let q = 0; q < 3; q++) { const a = b + q * PI * 2 / 3 + 0.5; F.stool(x + Math.sin(a) * 0.72, fy, z + Math.cos(a) * 0.72, a + PI); } L.pendant(x, ch, z, 1.15, 0.18); };
    const ring = (b, fy, l = 2.2) => { const [x, z] = pt(b, RM.RC + 0.36); Fd.bench(x, fy, z, l, b); };
    /* on the thinnest floors nothing stands on the floor at all: a shelf on the core wall at elbow height, books on it */
    const ledge = (b, fy, half = 0.32) => { arcSlab('oakD', b - half, b + half, RM.RC + 0.02, RM.RC + 0.2, fy + 1.06, fy + 1.1); for (const q of [-0.55, 0.1, 0.6]) { const [x, z] = pt(b + q * half, RM.RC + 0.11); L.books(x, fy + 1.1, z, 2 + (q > 0 ? 1 : 0), (q * 10 + 12) | 0); } };          /* a bench against the core, looking out */
    const word = (b, fy, o) => { const [x, z] = pt(b, RM.RC + 0.1), [bx, bz] = pt(b, RM.RC + 0.07); L.hang(note(env, 1.2, 1.5, o), x, fy + 1.75, z, b); { const g = boxM(1.28, 1.58, 0.04); g.rotateY(b); g.translate(bx, fy + 1.75, bz); K.add('steel', g); } L.wash(x, fy + 1.8, z, 1.8, 2.4, b); };
    const rel = (q) => LA + q;
    /* a counter along the glass to sit at and look out: oak top on a dark base, stools on the room side */
    /* a slab bent to the room: the piece of a ring between bearings b0 and b1, radii r0 to r1, heights y0 to y1 */
    const arcSlab = (key, b0, b1, r0, r1, y0, y1) => { const n = Math.max(6, Math.ceil(Math.abs(b1 - b0) * r1 / 0.25)), p = [], q4 = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d), at = (b, r, y) => { const [x, z] = pt(b, r); return [x, y, z]; };
      for (let i = 0; i < n; i++) { const a = b0 + (b1 - b0) * i / n, c = b0 + (b1 - b0) * (i + 1) / n;
        q4(at(a, r0, y1), at(a, r1, y1), at(c, r1, y1), at(c, r0, y1)); q4(at(a, r0, y0), at(c, r0, y0), at(c, r1, y0), at(a, r1, y0)); q4(at(a, r1, y0), at(c, r1, y0), at(c, r1, y1), at(a, r1, y1)); q4(at(a, r0, y0), at(a, r0, y1), at(c, r0, y1), at(c, r0, y0)); }
      q4(at(b0, r0, y0), at(b0, r1, y0), at(b0, r1, y1), at(b0, r0, y1)); q4(at(b1, r0, y0), at(b1, r0, y1), at(b1, r1, y1), at(b1, r1, y0));
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
      { /* every face turned outward from the middle of the slab */ const ar = g.attributes.position.array, rm = (r0 + r1) / 2, ym = (y0 + y1) / 2;
        for (let i = 0; i < ar.length; i += 9) { const cx = (ar[i] + ar[i + 3] + ar[i + 6]) / 3, cy = (ar[i + 1] + ar[i + 4] + ar[i + 7]) / 3, cz = (ar[i + 2] + ar[i + 5] + ar[i + 8]) / 3, l = Math.hypot(cx, cz) || 1, ox = cx - cx / l * rm, oy = cy - ym, oz = cz - cz / l * rm;
          const ux = ar[i + 3] - ar[i], uy = ar[i + 4] - ar[i + 1], uz = ar[i + 5] - ar[i + 2], vx = ar[i + 6] - ar[i], vy = ar[i + 7] - ar[i + 1], vz = ar[i + 8] - ar[i + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
          const end = Math.abs(nx * cx / l + nz * cz / l) < 0.2 * Math.hypot(nx, ny, nz) && Math.abs(ny) < 0.2 * Math.hypot(nx, ny, nz), bm = Math.atan2(cx, cz), ex = Math.cos(bm), ez = -Math.sin(bm), mid = (b0 + b1) / 2, sgn = Math.sin(bm - mid) >= 0 ? 1 : -1;
          const dot = end ? (nx * ex + nz * ez) * sgn : nx * ox + ny * oy + nz * oz;
          if (dot < 0) for (let j = 0; j < 3; j++) { const t = ar[i + 3 + j]; ar[i + 3 + j] = ar[i + 6 + j]; ar[i + 6 + j] = t; } }
        g.computeVertexNormals(); }
      K.add(key, metreUV(g)); };
    /* a counter along the glass to sit at and look out: one curved oak top with a thick edge on a dark plinth that reaches the floor, stools on the room side */
    const bar = (b0, b1, r, fy) => { arcSlab('oakD', b0, b1, r - 0.25, r + 0.25, fy + 0.7, fy + 0.76); arcSlab('gap', b0 + 0.01 * Math.sign(b1 - b0), b1 - 0.01 * Math.sign(b1 - b0), r + 0.1, r + 0.2, fy, fy + 0.7);
      const n = Math.max(2, Math.round(Math.abs(b1 - b0) * r / 1.5)); for (let q = 0; q < n; q++) { const b = b0 + (q + 0.5) * (b1 - b0) / n, [sx, sz] = pt(b, r - 0.62); F.stool(sx, fy, sz, b); } };
    /* a telescope on a tripod at the glass */
    const scope = (b, r, fy) => { const [x, z] = pt(b, r), top = new THREE.Vector3(x, fy + 1.32, z), o = new THREE.Vector3(Math.sin(b), 0, Math.cos(b));
      for (let q = 0; q < 3; q++) { const a = b + q * PI * 2 / 3 + 0.5; K.bar('steel', top, new THREE.Vector3(x + Math.sin(a) * 0.3, fy, z + Math.cos(a) * 0.3), 0.028); }
      K.cyl('brassI', 0.05, 0.05, 0.08, x, fy + 1.36, z, 14); const a0 = top.clone().addScaledVector(o, -0.34).setY(fy + 1.42), a1 = top.clone().addScaledVector(o, 0.5).setY(fy + 1.52);
      K.bar('gap', a0, a1, 0.085); K.bar('brassI', a1.clone().addScaledVector(o, -0.06), a1.clone().addScaledVector(o, 0.02), 0.1); K.bar('brassI', a0.clone().addScaledVector(o, -0.07), a0, 0.05); };
    /* what every floor has, so none is a bare slab under a blank lid: oak fins fanning out from the core under the ceiling with two rings of light let into them,
       a ring of oak boards round the core, a runner from the lift to the terrace door, a plant either side of the lift and a row of them along the glass */
    const dress = (i, v) => { const fy = v.y, ch = v.ch, R = v.rs, n = Math.max(10, Math.round(R * 1.5)), P = (b, r, y) => new THREE.Vector3(Math.sin(b) * r, y, Math.cos(b) * r);
      for (let q = 0; q < n; q++) { const b = LA + (q + 0.5) * PI * 2 / n; K.bar('oakC', P(b, RM.RC + 0.35, ch - 0.12), P(b, R - 0.15, ch - 0.12), 0.08, 0.22); }
      for (const r of [RM.RC + 0.9, Math.max(RM.RC + 1.8, R * 0.66)]) { const g = new THREE.RingGeometry(r - 0.045, r + 0.045, 96); g.rotateX(PI / 2); g.translate(0, ch - 0.236, 0); K.add('lamp', g); const c = new THREE.RingGeometry(r - 0.09, r + 0.09, 96); c.rotateX(PI / 2); c.translate(0, ch - 0.232, 0); K.add('oakC', metreUV(c)); }
      /* the ceiling between the fins: thin oak laths in rings, crossing the fins into coffers, and a small downlight in every other bay */
      for (let r = RM.RC + 1.5; r < R - 0.4; r += 1.15) { const c = new THREE.RingGeometry(r - 0.03, r + 0.03, 96); c.rotateX(PI / 2); c.translate(0, ch - 0.2, 0); K.add('oakC', metreUV(c)); }
      for (let q = 0; q < n; q += 2) { const b = LA + q * PI * 2 / n; for (const r of [RM.RC + 2.1, R - 1.2]) { if (r < RM.RC + 1.2 || (r > R - 1.3 && R - RM.RC < 4.2 && r !== R - 1.2)) continue; const p = P(b, r, ch - 0.03); K.cyl('steelC', 0.075, 0.075, 0.03, p.x, p.y, p.z, 16); K.cyl('lamp', 0.05, 0.05, 0.012, p.x, p.y - 0.02, p.z, 16); } }
      /* underfoot: oak round the core; on the small upper floors oak right out to the glass, on the wide ones a band of it along the glass, so the tile is a path and not a field */
      { const small = R - RM.RC < 6.5, g = new THREE.RingGeometry(RM.RC + 0.1, small ? R - 0.12 : RM.RC + 1.75, 72); g.rotateX(-PI / 2); g.translate(0, fy + 0.006, 0); K.add('oakR', metreUV(g));
        if (!small) { const o = new THREE.RingGeometry(R - 1.7, R - 0.12, 96); o.rotateX(-PI / 2); o.translate(0, fy + 0.006, 0); K.add('oakR', metreUV(o)); } }
      if (R - 1.3 - (RM.RC + 2.0) > 0.8) { const len = R - 1.3 - (RM.RC + 2.0), g = boxM(1.7, 0.012, len); g.translate(0, fy + 0.008, RM.RC + 2.0 + len / 2); g.rotateY(LA); K.add('rugL', g); }
      /* plants are few (his rule): one beside the lift, against the core, on the wide floors; none at all on floors 9 to 12, whose rings are too thin
         (a pot there left no way past), and none along the glass */
      if (R - RM.RC >= 3.0) { const p = P(LA + 0.72, RM.RC + 0.3, 0); floorPlant(K, p.x, fy, p.z, 0.5, 0.6, i * 3 + 1, 'stoneW'); } };
    for (let i = 1; i < RM.LV.length; i++) { const v = RM.LV[i], fy = v.y, ch = v.ch, n = i + 1, nm = (RM.names || [])[n] || '';
      word(rel(PI), fy, { k: 'Level ' + n, t: [nm], ts: 11, body: i === 11 ? (ST.headline || []).join(' ') : FACTS[(i - 1) % Math.max(1, FACTS.length)], bs: 6.4, list: i === 11 ? stops : [], ls: 5.2 });
      dress(i, v);
      if (i === 1) { cafe(rel(0.75), 7.5, fy, ch); cafe(rel(-0.75), 7.5, fy, ch); work(7.2, -4.2, fy, ch, true); work(7.2, 4.6, fy, ch, true); work(-1.5, -8.6, fy, ch, false); lounge(1.5, 8.2, fy, ch); }
      else if (i === 2) { for (const [x, z, ry, pk] of [[9.6, 0, -PI / 2, [2, 9]], [0.5, -9.6, 0, [13, 20]]]) { const ax = Math.abs(Math.sin(ry)) > 0.5, shots = await Promise.all(pk.map((p) => workScreen(env, manager, p, 2.7, 1.65, { tone: 'go-live', px: 900 })));
          K.box('stoneB', ax ? 0.4 : 7.4, 3.0, ax ? 7.4 : 0.4, x, fy + 1.5, z); shots.forEach((m, j) => L.framed(m, 2.7, 1.65, x + (ax ? -0.21 : (j - 0.5) * 3.4), fy + 1.6, z + (ax ? (j - 0.5) * 3.4 : 0.21), ry));
          Fd.bench(x + (ax ? -3.2 : 0), fy, z + (ax ? 0 : 3.2), 3.2, ry + PI); L.wash(x + (ax ? -0.26 : 0), fy + 1.6, z + (ax ? 0 : 0.26), 7.2, 3.2, ry); }
        lounge(2.0, 7.6, fy, ch); cafe(rel(0.8), 7, fy, ch); cafe(rel(-0.8), 7, fy, ch); }
      else if (i === 3) { work(5.4, -3.4, fy, ch, true); lounge(1.2, 6.3, fy, ch); ring(rel(PI - 0.9), fy); }
      else if (i === 4) { shelves(6.6, 0.5, fy, -PI / 2); shelves(0.5, -6.6, fy, 0); pair(rel(1.9), 5.4, fy, ch); cafe(rel(-1.15), 5.6, fy, ch); ring(rel(PI + 1.0), fy); }
      else if (i === 5) { for (const q of [1.15, 2.2, PI + 0.55, -1.15]) pair(rel(q), v.rs - 0.6, fy, ch); K.cyl('rug', 6.6, 6.6, 0.012, 0, fy + 0.006, 0, 64); }
      else if (i === 6) { for (const q of [1.05, 2.1, Math.PI, -2.1, -1.05]) cafe(rel(q), 4.9, fy, ch); }
      else if (i === 7) { for (const q of [1.2, 2.4, -2.4, -1.2]) pair(rel(q), v.rs - 0.55, fy, ch);   /* at the glass, not in the middle of the ring: two metres clear inside them */ for (const q of [1.8, -1.8]) { const [x, z] = pt(rel(q), RM.RC + 0.3); K.box('oakD', 0.5, 1.5, 0.5, x, fy + 0.75, z); L.books(x, fy + 1.52, z, 3, q > 0 ? 3 : 5); } }
      /* the last four floors are rings two metres wide and less: seats stand against the core or at the glass, never both at one bearing, so a metre and more is clear all the way round */
      else if (i === 8) { for (const q of [1.25, -1.25]) ring(rel(q), fy, 2.0); ledge(rel(PI - 0.55), fy); ledge(rel(PI + 0.55), fy); }
      else if (i === 9) { for (const q of [1.3, -1.3, 2.4, -2.4]) ledge(rel(q), fy, 0.34); }   /* floor 10: a ring 1.7 m wide. Nothing stands on the floor */
      else if (i === 10) { }                                                                       /* floor 11: 1.2 m wide. Only the words on the core */
      else { for (const q of [1.1, -1.1, 2.6, -2.6]) ring(rel(q), fy, 1.7); for (const q of [1.85, -1.85]) scope(rel(q), v.rs - 0.06, fy); }
      L.pool(0, fy + 0.02, 0, Math.min(16, v.rs * 1.4), Math.min(16, v.rs * 1.4)); }
  }

  settle(K, G, /^(lamp|rug|rugL|shade|weave|oakR|oakC|ribW)$/);   /* the boards let into the floor and the fins under the ceiling are not in anyone's way */
  return room(G, seats, own, L);
}
