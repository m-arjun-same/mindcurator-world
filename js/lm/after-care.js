/* Mind Curator World — After-Care: a faceted glasshouse full of plants, standing in a still pool, with the workshop shed that keeps it going */
import { swingDoors } from '../inkit.js?v=224';
import { THREE, RoundedBoxGeometry, TAU, V, metreUV, kit, plaque, leafBlob, tree, shrubs, rnd } from '../kit.js?v=224';

/* a blade or a feathered frond: a curve leaving o in direction az, len long, rising then drooping.
   leaflets = 0 gives one tapering blade (agave, yucca); otherwise pairs of leaflets along the stem (palm, fern, cycad). */
function frond(out, o, az, len, up, droop, wide, leaflets, R) {
  const dx = Math.cos(az), dz = Math.sin(az), sx = -dz, sz = dx;
  const P = (t) => V(o.x + dx * len * t, o.y + len * (up * t - droop * t * t), o.z + dz * len * t);
  const tri = (a, b, c) => out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  if (!leaflets) {
    const n = 6; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, a = P(t0), b = P(t1), w0 = wide * (0.35 + 0.65 * Math.sin(Math.min(1, t0 * 2.2) * Math.PI / 2)) * (1 - t0 * t0), w1 = wide * (0.35 + 0.65 * Math.sin(Math.min(1, t1 * 2.2) * Math.PI / 2)) * (1 - t1 * t1);
      const a0 = V(a.x - sx * w0, a.y + w0 * 0.25, a.z - sz * w0), a1 = V(a.x + sx * w0, a.y + w0 * 0.25, a.z + sz * w0), b0 = V(b.x - sx * w1, b.y + w1 * 0.25, b.z - sz * w1), b1 = V(b.x + sx * w1, b.y + w1 * 0.25, b.z + sz * w1);
      tri(a0, a, b); tri(a0, b, b0); tri(a, a1, b1); tri(a, b1, b); }
    return;
  }
  for (let i = 1; i <= leaflets; i++) { const t = 0.12 + 0.88 * i / leaflets, a = P(t - 0.5 / leaflets), b = P(t + 0.35 / leaflets), ll = wide * Math.pow(Math.sin(Math.PI * Math.min(0.97, t * 0.92 + 0.05)), 0.7) * (0.85 + R() * 0.3);
    for (const s of [-1, 1]) { const tip = V(b.x + s * sx * ll + dx * ll * 0.45, b.y - ll * (0.18 + R() * 0.2), b.z + s * sz * ll + dz * ll * 0.45); tri(a, b, tip); } }
  tri(P(0), V(P(0).x + sx * 0.015, P(0).y, P(0).z + sz * 0.015), P(0.2));
}
function fronds(tris) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3)); g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return g; }
/* a plant pot turned on a wheel */
function pot(K, k, x, y, z, r, h) { const p = [[0.01, 0], [r * 0.68, 0], [r * 0.74, h * 0.06], [r * 0.98, h * 0.86], [r * 1.06, h * 0.9], [r * 1.06, h], [r * 0.94, h], [r * 0.9, h * 0.93], [0.01, h * 0.93]].map(q => new THREE.Vector2(q[0], q[1])); const g = new THREE.LatheGeometry(p, 20); g.translate(x, y, z); K.add(k, g); K.cyl('soil', r * 0.9, r * 0.9, 0.02, x, y + h * 0.935, z, 16); }

export const plot = { w: 42, d: 28 };
/* it is walked into (js/in/after-care.js): over the bridge, through the glass doors, a path to a clearing among the plants; and the shed */
const _a = (90 - 180 / 14) * Math.PI / 180;
export const RM = { FY: 0.52, DX: -1.8 + (6.1 - 10.4) * Math.cos(_a) / 2, DZ: 1.9 + 6.7 * Math.sin(_a) + 0.16, C: [-2.3, 1.6], CR: 2.3,
  S: { x0: 5.6, x1: 14.6, zf: 4.2, zb: -4.2, y: 0.32, hb: 3.4, hf: 4.6, dx: 7.35, dw: 1.5, dh: 2.25 } };
const doors = [];
export const inside = { yMax: 9, tick(dt, who, onFoot) { for (const d of doors) d.tick(dt, who, onFoot); } };
export default async function ({ env, manager, M }, G) {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const weather = M.timber.clone(); weather.color.setRGB(0.6, 0.53, 0.47);
  const weatherD = M.timber.clone(); weatherD.color.setRGB(0.4, 0.35, 0.31);
  const pine = M.timber.clone(); pine.color.setRGB(1.0, 0.76, 0.52);
  const flag = M.granite.clone(); flag.color.set(0x9aa0a6);
  M = Object.assign({}, M, {
    flag, weather, weatherD, pine,
    frond: std({ color: 0x4f7036, roughness: 0.62, metalness: 0, side: THREE.DoubleSide }), frondB: std({ color: 0x6f8a70, roughness: 0.55, metalness: 0, side: THREE.DoubleSide }),
    frondD: std({ color: 0x2f5a2c, roughness: 0.6, metalness: 0, side: THREE.DoubleSide }),
    potW: std({ color: 0xe9e5dc, roughness: 0.55 }), terra: std({ color: 0xb46a44, roughness: 0.85 }), potG: std({ color: 0x8f9490, roughness: 0.7 }),
    glassRoof: std({ color: 0xa9cfc6, metalness: 0.9, roughness: 0.04, transparent: true, opacity: 0.5, envMapIntensity: 2.1,   /* (48th: was 0.34) */ depthWrite: false, side: THREE.DoubleSide }),
    glassWall: std({ color: 0x9cc7bd, metalness: 0.9, roughness: 0.04, transparent: true, opacity: 0.44, envMapIntensity: 2.0,   /* (48th: was 0.25, the panes could not be seen at all: now a green-tinted sheet that carries the sky, with the planting still seen through it) */ depthWrite: false, side: THREE.DoubleSide }),
    leafO: (() => { const m = M.leaf.clone(); m.color.set(0xaebb9e); return m; })(),
    gDoor: std({ color: 0xb4d6cc, metalness: 0.9, roughness: 0.04, transparent: true, opacity: 0.25, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide }),
    plank: (() => { const m = weather.clone(); m.side = THREE.DoubleSide; return m; })(),
    poolBed: std({ color: 0x27332f, roughness: 0.9 })
  });
  const K = kit(M), R = rnd(4127), Y = 0.2, WY = 0.07;
  const KO = { add: (k, g) => K.add(k === 'leaf' ? 'leafO' : k, g), bar: K.bar };          /* olive foliage: the same tree, greyer leaf */
  const FR = { frond: [], frondB: [], frondD: [] };

  /* ---------- the ground: stone paving around a recessed pool ---------- */
  const px0 = -18.2, px1 = 4.9, pz0 = -12.6, pz1 = 12.9;                                  /* the pool */
  K.box('poolBed', px1 - px0, 0.02, pz1 - pz0, (px0 + px1) / 2, 0.02, (pz0 + pz1) / 2);
  K.box('water', px1 - px0, 0.02, pz1 - pz0, (px0 + px1) / 2, WY, (pz0 + pz1) / 2);
  K.box('flag', 42, Y, 14 + pz0, 0, Y / 2, (pz0 - 14) / 2);                             /* back strip */
  K.box('flag', 21 + px0, Y, pz1 - pz0, (px0 - 21) / 2, Y / 2, (pz0 + pz1) / 2);       /* left strip */
  K.box('flag', 21 - px1, Y, pz1 - pz0, (px1 + 21) / 2, Y / 2, (pz0 + pz1) / 2);       /* the yard on the right */
  K.box('granite', 42, Y, 14 - pz1, 0, Y / 2, (pz1 + 14) / 2);                            /* front kerb strip */
  /* kerb stones round the pool: individual blocks, each a little different */
  const kerb = (ax, az, bx, bz, nx, nz) => { const len = Math.hypot(bx - ax, bz - az); let d = 0, i = 0;
    while (d < len - 0.3) { const l = Math.min(len - d, 0.7 + R() * 0.55), t = (d + l / 2) / len, x = ax + (bx - ax) * t, z = az + (bz - az) * t, h = 0.2 + R() * 0.05, w = 0.36 + R() * 0.06, alongX = Math.abs(bx - ax) > 0.1;
      { const g = metreUV(new RoundedBoxGeometry(alongX ? l - 0.03 : w, h, alongX ? w : l - 0.03, 1, 0.035)); g.translate(x + nx * (w / 2 - 0.06), Y - 0.08 + h / 2, z + nz * (w / 2 - 0.06)); K.add(i % 3 ? 'granite' : 'cobble', g); } d += l; i++; } };
  kerb(px0, pz1, px1, pz1, 0, 1); kerb(px1, pz0, px1, pz1, 1, 0); kerb(px0, pz0, px0, pz1, -1, 0); kerb(px0, pz0, px1, pz0, 0, -1);
  for (const x of [-15, -3.5, 14.5]) K.box('black', 0.9, 0.012, 0.32, x, Y + 0.006, 13.55);   /* gullies */

  /* ---------- the glasshouse: a squashed, irregular faceted dome ---------- */
  const cx = -1.8, cz = 1.9, aL = 10.4, aR = 6.1, bF = 6.7, bB = 6.2, N = 14;
  const at = (deg, s, y) => { const a = deg * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a); return V(cx + (c > 0 ? aR : aL) * c * s, y, cz + (sn > 0 ? bF : bB) * sn * s); };
  const A0 = 90 - 180 / N, st = 360 / N, FY = 0.52, r0 = [], r1 = [], r2 = [], r3 = [];
  for (let i = 0; i < N; i++) { const door = i < 2, j = door ? 0 : (R() - 0.5) * 7, js = door ? 1 : 1 + (R() - 0.5) * 0.05;
    r0.push(at(A0 + i * st + j, js, FY)); r1.push(at(A0 + i * st + j * 1.1, js * 1.04, door ? 4.5 : 3.7 + (i % 2 ? 1.7 : 0) + (R() - 0.5) * 0.5)); }
  r1[1].y = 5.2;
  for (let i = 0; i < N; i++) r2.push(at(A0 + (i + 0.5) * st + (R() - 0.5) * 8, 0.84 + (R() - 0.5) * 0.06, 7.0 + (R() - 0.5) * 0.7));
  for (let j = 0; j < N / 2; j++) r3.push(at(A0 + (2 * j + 1.5) * st + (R() - 0.5) * 12, 0.5 + (R() - 0.5) * 0.08, 8.15 + (R() - 0.5) * 0.45));
  const apex = V(cx - 0.9, 8.6, cz + 0.4);
  const wallT = [], roofT = [], edges = new Map();
  const edge = (a, b) => { const k = [a, b].map(p => p.x.toFixed(2) + ',' + p.y.toFixed(2) + ',' + p.z.toFixed(2)).sort().join('|'); edges.set(k, [a, b]); };
  const tri = (L, a, b, c) => { L.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); };
  const face = (L, a, b, c) => { tri(L, a, b, c); edge(a, b); edge(b, c); edge(c, a); };
  for (let i = 0; i < N; i++) { const k = (i + 1) % N;
    if (i) { tri(wallT, r0[i], r0[k], r1[k]); tri(wallT, r0[i], r1[k], r1[i]); }
    else { /* the bay the door is in: glass beside the portal and over it, none across the doorway */
      const w = r0[0].distanceTo(r0[1]), hp = 1.39 / w, q = (f, t) => r0[0].clone().lerp(r0[1], f).lerp(r1[0].clone().lerp(r1[1], f), t), tt = Math.min(1, (3.3 + FY - r0[0].y) / (r1[0].y - r0[0].y));
      if (hp < 0.5) { tri(wallT, r0[0], q(0.5 - hp, 0), q(0.5 - hp, 1)); tri(wallT, r0[0], q(0.5 - hp, 1), r1[0]); tri(wallT, q(0.5 + hp, 0), r0[1], r1[1]); tri(wallT, q(0.5 + hp, 0), r1[1], q(0.5 + hp, 1)); }
      if (tt < 1) { const f0 = Math.max(0, 0.5 - hp), f1 = Math.min(1, 0.5 + hp); tri(wallT, q(f0, tt), q(f1, tt), q(f1, 1)); tri(wallT, q(f0, tt), q(f1, 1), q(f0, 1)); } }
    edge(r0[i], r1[i]); edge(r1[i], r1[k]);
    face(roofT, r1[i], r1[k], r2[i]); face(roofT, r2[i], r1[k], r2[k]); }
  const H = N / 2;
  for (let j = 0; j < H; j++) { const a = r2[2 * j], b = r2[2 * j + 1], c = r2[(2 * j + 2) % N], t = r3[j], u = r3[(j + 1) % H];
    face(roofT, a, b, t); face(roofT, b, c, t); face(roofT, c, u, t); face(roofT, t, u, apex); }
  const glassGeo = (L) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); g.computeVertexNormals(); return metreUV(g); };
  K.add('glassWall', glassGeo(wallT)); K.add('glassRoof', glassGeo(roofT));
  /* the white steel frame: a member on every edge, a node at every joint */
  const nodes = new Map();
  for (const [a, b] of edges.values()) { K.bar('steelW', a, b, 0.08, 0.1); for (const p of [a, b]) nodes.set(p.x.toFixed(2) + p.z.toFixed(2) + p.y.toFixed(2), p); }
  for (const p of nodes.values()) { const s = new THREE.SphereGeometry(0.09, 8, 6); s.translate(p.x, p.y, p.z); K.add('steelW', s); }
  /* glazing bars inside the wider wall bays, and a slim transom above head height */
  for (let i = 0; i < N; i++) { const k = (i + 1) % N, w = r0[i].distanceTo(r0[k]);
    if (i !== 0 && w > 3.3) K.bar('steelW', r0[i].clone().lerp(r0[k], 0.5), r1[i].clone().lerp(r1[k], 0.5), 0.05, 0.07); }
  /* floor slab and the white base channel that sits in the water */
  { const sh = new THREE.Shape(r0.map(p => new THREE.Vector2(p.x, -p.z))), g = new THREE.ExtrudeGeometry(sh, { depth: FY - 0.05, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, 0.04, 0); K.add('panels', metreUV(g));
    for (let i = 0; i < N; i++) { const a = r0[i], b = r0[(i + 1) % N]; K.bar('steelW', a.clone().setY(FY - 0.1), b.clone().setY(FY - 0.1), 0.2, 0.3); K.bar('black', a.clone().setY(0.17), b.clone().setY(0.17), 0.3, 0.14);
      const c = new THREE.CylinderGeometry(0.11, 0.11, 0.3, 12); c.translate(a.x, FY - 0.1, a.z); K.add('steelW', c); } }
  /* slender inner structure: a ring of posts carrying the crown, as in any real glasshouse */
  for (let j = 0; j < H; j++) { const t = r3[j], b = at(A0 + (2 * j + 1.5) * st, 0.4, FY); K.bar('steelW', b, t, 0.07); K.bar('steelW', t, r3[(j + 1) % H], 0.05); }

  /* ---------- the door: a white portal with the sign over it ---------- */
  const dx = (r0[0].x + r0[1].x) / 2, dz = r0[0].z + 0.16, DW = 2.3, DH = 2.35, PH = 3.3;
  for (const s of [-1, 1]) K.box('steelW', 0.24, PH, 0.34, dx + s * (DW / 2 + 0.12), FY + PH / 2, dz);
  K.box('steelW', DW + 0.48, PH - DH, 0.34, dx, FY + DH + (PH - DH) / 2, dz);
  doors.push(swingDoors(G, { x: dx, y: FY, z: dz, w: DW, h: DH, ry: 0, frame: M.steelW, glass: M.gDoor, pull: M.alu }));
  { const s = plaque(env, 'After-Care', DW + 0.1, 0.72, { bg: '#ffffff', fg: '#111111', edge: 0x111111, glow: 0.3, size: 0.62, weight: 700, rough: 0.4, metal: 0.1 }); s.position.set(dx, FY + DH + 0.5, dz + 0.18); G.add(s); }
  /* v220 premium portal: orange rule, glass canopy over the bridge head,
     brass handrail caps + lit post caps, pool edge light strips */
  M.accent = std({ color: 0xff6a00, roughness: 0.4, metalness: 0.2, emissive: 0xa04000, emissiveIntensity: 0.5 });
  M.bronze = std({ color: 0x8a6a3c, metalness: 1, roughness: 0.32 });
  K.box('accent', DW + 0.1, 0.07, 0.04, dx, FY + DH + 0.1, dz + 0.19);
  K.box('glassRoof', 3.1, 0.045, 1.25, dx, FY + PH + 0.28, dz + 0.72);
  K.box('bronze', 3.14, 0.06, 0.06, dx, FY + PH + 0.28, dz + 1.34);
  for (const sx of [-1, 1]) K.bar('bronze', V(dx + sx * 1.45, FY + PH + 0.3, dz + 1.28), V(dx + sx * 1.45, FY + PH + 0.85, dz + 0.1), 0.022);
  for (const sx of [-1, 1]) { K.box('bronze', 0.07, 0.035, 4.6, dx + sx * 1.19, FY + 1.15, dz + 2.55, 'z');
    for (let i = 0; i < 4; i++) { const sp = new THREE.SphereGeometry(0.045, 10, 8);
      sp.translate(dx + sx * 1.19, FY + 1.16, dz + 0.42 + i * 1.42); K.add('lit', sp); } }
  K.box('lit', 11.5, 0.03, 0.05, -11.6, 0.12, pz1 - 0.28);
  K.box('lit', 5.4, 0.03, 0.05, 2.1, 0.12, pz1 - 0.28);

  /* ---------- the footbridge: timber deck, posts, handrails and braces ---------- */
  { const bw = 2.5, z0 = dz + 0.17, z1 = pz1 - 0.1, dy = FY, wood = 'pine';
    for (const s of [-1, 1]) K.box('weatherD', 0.14, 0.24, z1 - z0, dx + s * (bw / 2 - 0.2), dy - 0.17, (z0 + z1) / 2, 'z');
    for (let z = z0 + 0.075; z < z1; z += 0.155) K.box(wood, bw, 0.05, 0.14, dx, dy - 0.025, z, 'x');
    for (let i = 0; i <= 3; i++) { const z = z0 + 0.25 + i * (z1 - z0 - 0.5) / 3; for (const s of [-1, 1]) { const x = dx + s * (bw / 2 - 0.06);
      K.box(wood, 0.12, 1.5, 0.12, x, dy - 0.38 + 0.75, z, 'y');
      if (i < 3 && i % 2 === 0) K.bar(wood, V(x, dy + 0.08, z + 0.1), V(x, dy + 0.98, z + (z1 - z0 - 0.5) / 3 - 0.08), 0.09, 0.045);
      K.box('weatherD', 0.16, 0.5, 0.16, x, 0.25, z, 'y'); } }
    for (const s of [-1, 1]) { const x = dx + s * (bw / 2 - 0.06); K.box(wood, 0.16, 0.06, z1 - z0 + 0.1, x, dy + 1.1, (z0 + z1) / 2, 'z'); K.box(wood, 0.05, 0.11, z1 - z0 - 0.4, x, dy + 0.58, (z0 + z1) / 2, 'z'); }
    /* the ramp down to the kerb */
    for (let i = 0; i < 6; i++) K.bar(wood, V(dx - bw / 2 + 0.07 + i * (bw - 0.14) / 5, dy - 0.025, z1), V(dx - bw / 2 + 0.07 + i * (bw - 0.14) / 5, Y + 0.03, z1 + 0.85), 0.46, 0.05);
  }

  /* ---------- planting inside the glasshouse ---------- */
  const inside = (deg, s) => at(deg, s, FY);
  /* the path from the door and the clearing in the middle stay free of pots */
  const free = (p, m = 0.5) => (Math.abs(p.x - RM.DX) < 1.25 + m && p.z > RM.C[1]) || Math.hypot(p.x - RM.C[0], p.z - RM.C[1]) < RM.CR + m || (p.x > 0.2 && p.x < 3.0 && p.z > -0.2 && p.z < 1.4);
  const palm = (p, h, n, len, key = 'frond') => { K.cyl('bark', 0.09, 0.14, h, p.x, p.y + h / 2, p.z, 10); for (let i = 0; i < n; i++) frond(FR[key], V(p.x, p.y + h - 0.05, p.z), i / n * TAU + R(), len * (0.8 + R() * 0.4), 0.95 - (i % 3) * 0.32, 0.75 + R() * 0.25, len * 0.27, 13, R); };
  const fern = (p, len, n = 11, key = 'frondD') => { for (let i = 0; i < n; i++) frond(FR[key], V(p.x, p.y, p.z), i / n * TAU + R(), len * (0.75 + R() * 0.5), 1.1 - (i % 2) * 0.35, 0.95, len * 0.22, 10, R); };
  const agave = (p, len, n = 14, key = 'frondB') => { for (let i = 0; i < n; i++) frond(FR[key], V(p.x, p.y, p.z), i / n * TAU + R(), len * (0.7 + R() * 0.5), 1.5 - (i % 3) * 0.5, 0.5, len * 0.085, 0, R); };
  const potted = (p, r, h, k) => { pot(K, k, p.x, p.y, p.z, r, h); return V(p.x, p.y + h * 0.93, p.z); };
  /* olive-like trees in big pots and beds */
  const olives = [[112, 0.6, 3.6], [135, 0.66, 4.3], [66, 0.58, 3.4], [150, 0.3, 4.6], [40, 0.55, 3.6], [200, 0.5, 3.9], [255, 0.45, 4.2], [320, 0.5, 3.5], [92, 0.1, 4.6], [158, 0.72, 3.8], [122, 0.3, 4.4], [60, 0.28, 4.2], [178, 0.5, 4.0], [26, 0.74, 3.2]];
  olives.forEach(([d, s, h], i) => { if (free(inside(d, s))) return; const q = potted(inside(d, s), 0.5, 0.62, i % 2 ? 'terra' : 'potW'); tree(KO, q.x, q.y - 0.05, q.z, h, 40 + i); });
  [[115, 0.8, 1.7, 'frond'], [52, 0.78, 1.5, 'frond'], [172, 0.7, 2.3, 'frond'], [20, 0.6, 2.0, 'frond'], [140, 0.55, 2.6, 'frondD'], [300, 0.7, 2.2, 'frond'], [228, 0.72, 1.9, 'frond']].forEach(([d, s, h, k]) => { if (!free(inside(d, s), 0.3)) palm(inside(d, s), h * 0.8, 15, 1.5, k); });
  /* a belt of pots and beds along the front glass, where the street looks in */
  for (let i = 0; i < 70; i++) { const d = 15 + R() * 165, s = 0.5 + R() * 0.42; if (Math.abs(d - 90) < 13 && s > 0.45) continue; const p = inside(d, s), k = i % 4; if (free(p)) continue;
    if (k === 0) fern(potted(p, 0.26, 0.4, 'terra'), 0.75);
    else if (k === 1) agave(potted(p, 0.3, 0.36, 'potW'), 0.7);
    else if (k === 2) fern(V(p.x, p.y + 0.08, p.z), 1.0, 13, 'frond');
    else fern(potted(p, 0.34, 0.5, 'potG'), 0.85, 12, 'frondD'); }   /* (51st: these pots held a round ball of leaves each, which read as painted blobs through the glass; a fern like its neighbours) */
  for (let i = 0; i < 22; i++) { const p = inside(190 + R() * 160, 0.35 + R() * 0.55); if (free(p)) continue; if (i % 2) fern(p, 0.9, 12, i % 4 === 1 ? 'frond' : 'frondD'); else agave(potted(p, 0.3, 0.38, 'terra'), 0.75); }
  /* low beds of soil with mixed shrubs */
  for (const [d, s, w] of [[118, 0.72, 2.4], [60, 0.7, 2.2], [160, 0.6, 2.6], [25, 0.72, 2]]) { const p = inside(d, s); if (free(p, w / 2 + 0.2)) continue; K.cyl('soil', w / 2, w / 2 + 0.05, 0.1, p.x, FY + 0.05, p.z, 18); shrubs(K, p.x - w / 2, p.z - w / 2, p.x + w / 2, p.z + w / 2, FY + 0.08, d, 0.8); }
  /* a potting table and a bench inside */
  { const p = V(1.6, FY, 0.6); K.box('pine', 2.2, 0.06, 0.8, p.x, FY + 0.85, p.z, 'x'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box('pine', 0.07, 0.82, 0.07, p.x + sx * 1.0, FY + 0.41, p.z + sz * 0.33, 'y');
    for (let i = 0; i < 4; i++) fern(potted(V(p.x - 0.8 + i * 0.52, FY + 0.88, p.z), 0.13, 0.2, i % 2 ? 'terra' : 'potW'), 0.32, 8, 'frond'); }

  /* ---------- the workshop shed: weathered boards, mono-pitch roof ---------- */
  { const x0 = 5.6, x1 = 14.6, zf = 4.2, zb = -4.2, hf = 4.6, hb = 3.4, w = x1 - x0, d = zf - zb, mx = (x0 + x1) / 2, mz = (zf + zb) / 2;
    K.box('concreteD', w + 0.1, 0.12, d + 0.1, mx, Y + 0.06, mz);
    /* walls in separate boards so the weathering and gaps read */
    const boards = (ax, az, bx, bz, hA, hB, nx, nz) => { const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 0.21), alongX = Math.abs(bx - ax) > 0.1;
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, h = hA + (hB - hA) * t - 0.02 * R(), o = (R() - 0.5) * 0.012;
        const g = K.box(i % 5 === 2 ? 'weatherD' : 'weather', alongX ? len / n - 0.012 : 0.03, h, alongX ? 0.03 : len / n - 0.012, x + nx * o, Y + 0.12 + h / 2, z + nz * o, 'y'), uv = g.attributes.uv, du = R() * 3, dv = R() * 3;
        for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) + du, uv.getY(q) + dv); } };
    boards(x0, zf, RM.S.dx - RM.S.dw / 2, zf, hf, hf, 0, 1); boards(RM.S.dx + RM.S.dw / 2, zf, x1, zf, hf, hf, 0, 1); K.box('weather', RM.S.dw, hf - RM.S.dh - 0.2, 0.03, RM.S.dx, Y + 0.12 + (hf + RM.S.dh + 0.2) / 2, zf, 'y'); boards(x0, zb, x1, zb, hb, hb, 0, 1); boards(x0, zb, x0, zf, hb, hf, 1, 0); boards(x1, zb, x1, zf, hb, hf, 1, 0);
    /* lined inside with dark boards (the gaps in the cladding stay shut), open at the door */
    { const t = 0.03, yb = Y + 0.12, a = RM.S.dx - RM.S.dw / 2, b = RM.S.dx + RM.S.dw / 2;
      K.box('weatherD', w - 0.16, hb, t, mx, yb + hb / 2, zb + 0.07); K.box('weatherD', t, hb, d - 0.16, x0 + 0.07, yb + hb / 2, mz); K.box('weatherD', t, hb, d - 0.16, x1 - 0.07, yb + hb / 2, mz);
      K.box('weatherD', a - x0 - 0.08, hf, t, (a + x0 + 0.08) / 2, yb + hf / 2, zf - 0.07); K.box('weatherD', x1 - 0.08 - b, hf, t, (b + x1 - 0.08) / 2, yb + hf / 2, zf - 0.07); K.box('weatherD', b - a, hf - RM.S.dh - 0.1, t, RM.S.dx, yb + (hf + RM.S.dh + 0.1) / 2, zf - 0.07); }
    /* exposed frame on the front: posts, rails and braces */
    const fz = zf + 0.05, fy = Y + 0.12;
    for (const x of [x0 + 0.08, x0 + 3.4, x0 + 6.2, x1 - 0.08]) K.box('weatherD', 0.16, hf, 0.1, x, fy + hf / 2, fz, 'y');
    for (const y of [2.6, hf - 0.08]) K.box('weatherD', w, 0.16, 0.1, mx, fy + y, fz + 0.01, 'x');
    { const a = RM.S.dx - RM.S.dw / 2, b = RM.S.dx + RM.S.dw / 2; K.box('weatherD', a - x0, 0.16, 0.1, (a + x0) / 2, fy + 0.1, fz + 0.01, 'x'); K.box('weatherD', x1 - b, 0.16, 0.1, (b + x1) / 2, fy + 0.1, fz + 0.01, 'x'); }
    K.bar('weatherD', V(x0 + 3.5, fy + 0.15, fz + 0.03), V(x0 + 6.1, fy + 2.3, fz + 0.03), 0.14, 0.05); K.bar('weatherD', V(x0 + 6.3, fy + 2.3, fz + 0.03), V(x1 - 0.2, fy + 0.15, fz + 0.03), 0.14, 0.05);
    K.bar('weatherD', V(x0 + 3.5, fy + 2.45, fz + 0.03), V(x0 + 6.1, fy + hf - 0.2, fz + 0.03), 0.12, 0.05);
    /* plank door, ledged and braced, with strap hinges */
    { const ddx = x0 + 1.75, dw = 1.5, dh = 2.25;
      doors.push(swingDoors(G, { x: ddx, y: fy, z: fz + 0.02, w: dw, h: dh, ry: 0, frame: M.weatherD, glass: M.plank, pull: M.black }));
      for (const s of [-1, 1]) K.box('weatherD', 0.12, dh + 0.12, 0.09, ddx + s * (dw / 2 + 0.07), fy + dh / 2 + 0.06, fz + 0.02, 'y'); K.box('weatherD', dw + 0.26, 0.12, 0.09, ddx, fy + dh + 0.14, fz + 0.02, 'x'); }
    /* a bulkhead light and a louvred vent */
    { const s = new THREE.SphereGeometry(0.11, 14, 10); s.translate(x0 + 3.0, fy + 2.75, fz + 0.14); K.add('lit', s); K.box('black', 0.26, 0.26, 0.05, x0 + 3.0, fy + 2.75, fz + 0.07); }
    K.box('dark', 0.62, 0.62, 0.04, x1 - 1.7, fy + 2.95, fz + 0.05); for (let i = 0; i < 6; i++) K.box('alu', 0.54, 0.02, 0.05, x1 - 1.7, fy + 2.72 + i * 0.09, fz + 0.07);
    /* the roof: dark weathered sheets on rafters, with an overhang and a fascia board */
    { const oh = 0.55, a = V(mx, fy + hf + 0.16, zf + oh + 0.35), b = V(mx, fy + hb + 0.02, zb - oh);
      K.bar('seam', a, b, w + 2 * oh, 0.07);
      for (let x = x0 - 0.3; x <= x1 + 0.31; x += (w + 0.6) / 9) K.bar('weatherD', V(x, a.y - 0.14, a.z - 0.05), V(x, b.y - 0.14, b.z + 0.05), 0.07, 0.17);
      K.box('weatherD', w + 2 * oh, 0.2, 0.04, mx, a.y - 0.09, a.z + 0.02, 'x'); }
    /* outside the shed: crates with herbs, bins, tools leaning on the wall */
    const crate = (x, z, wd, h, dp, k = 'black') => { K.rbox(k, wd, h, dp, x, Y + h / 2, z, 0.02); K.box(k, wd + 0.04, 0.05, dp + 0.04, x, Y + h - 0.025, z); };
    crate(x0 + 5.1, zf + 0.75, 0.9, 0.5, 0.6); K.box('soil', 0.8, 0.02, 0.5, x0 + 5.1, Y + 0.5, zf + 0.75); shrubs(K, x0 + 4.7, zf + 0.5, x0 + 5.5, zf + 1.0, Y + 0.5, 5, 0.45);
    crate(x0 + 7.7, zf + 0.6, 1.1, 0.95, 0.75, 'dark'); crate(x0 + 7.7, zf + 0.6, 1.0, 0.3, 0.7); K.box('black', 1.0, 0.28, 0.7, x0 + 7.7, Y + 1.1, zf + 0.6);
    for (let i = 0; i < 3; i++) { const x = x0 + 5.9 + i * 0.4, z = zf + 0.12; K.bar('pine', V(x, Y + 0.02, z + 0.45), V(x + 0.05, Y + 1.5, z), 0.035);
      if (i === 0) K.box('dark', 0.24, 0.3, 0.02, x, Y + 0.16, z + 0.44); else if (i === 1) K.box('terra', 0.4, 0.1, 0.07, x, Y + 0.06, z + 0.45); else for (let t = 0; t < 7; t++) K.box('dark', 0.012, 0.22, 0.012, x - 0.15 + t * 0.05, Y + 0.12, z + 0.44); }
    for (const [x, r, k] of [[x0 + 3.9, 0.28, 'terra'], [x0 + 4.4, 0.2, 'potG']]) agave(potted(V(x, Y, zf + 0.6), r, r * 1.3, k), 0.6, 12, 'frondB');
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2 - i; j++) { for (let b = 0; b < 4; b++) K.box('pine', 0.9, 0.03, 0.09, x1 - 0.75 - j * 0.0, Y + 0.05 + i * 0.36 + b * 0.085, zf + 1.0 + j * 0.75, 'x'); K.box('pine', 0.9, 0.02, 0.6, x1 - 0.75, Y + 0.02 + i * 0.36, zf + 1.25 + j * 0.75, 'x'); }
  }
  for (const k in FR) K.add(k, fronds(FR[k]));

  /* ---------- round the edges: planting on the far bank, a tree, a lamp ---------- */
  shrubs(K, -20.8, -8, -18.7, 9, Y, 31, 0.9); shrubs(K, -19, -13.9, 4, -12.9, Y, 32, 1.0);
  K.box('soil', 2.2, 0.03, 17.4, -19.75, Y + 0.012, 0.5); K.box('soil', 23, 0.03, 0.95, -7.5, Y + 0.012, -13.4);
  tree(K, -17.5, Y, -13.3, 6.5, 71); tree(K, 6.5, Y, -13.3, 7.2, 72); tree(K, 18, Y, -9.5, 6.2, 73); shrubs(K, 15.6, -8, 20.6, -5, Y, 33, 0.8); K.box('soil', 5.2, 0.03, 3.2, 18.1, Y + 0.012, -6.5);
  for (const m of K.done(G)) if (/^frond/.test(m.userData.k) || m.userData.k === 'water') m.userData.ghost = true;
  /* the water is not to be walked on or into, but the glasshouse and its bridge stand over it: what stops him is this unseen sheet,
     the pool with the glasshouse's footprint and the bridge's strip cut out of it */
  { const pos = [], c = 0.5; for (let x = px0; x < px1 - 0.01; x += c) for (let z = pz0; z < pz1 - 0.01; z += c) { const mx = x + c / 2, mz = z + c / 2;
      if (Math.hypot((mx - cx) / (mx > cx ? aR : aL), (mz - cz) / (mz > cz ? bF : bB)) < 1.06) continue; if (Math.abs(mx - RM.DX) < 1.5 && mz > cz) continue;
      pos.push(x, 0, z, x, 0, z + c, x + c, 0, z + c, x, 0, z, x + c, 0, z + c, x + c, 0, z); }
    const g1 = new THREE.BufferGeometry(); g1.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const m = new THREE.Mesh(g1, new THREE.MeshBasicMaterial()); m.position.y = WY; m.visible = false; m.userData.solid = true; m.userData.block = true; G.add(m); }

  return { x: 0, y: 4.0, z: 5 };
}
