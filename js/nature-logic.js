/* MindCurator World v225 — Plan A nature (pure, Node-testable). North=-z, east=+x.
   Mountain + irregular lake WEST, river NORTH to the sea, arched bridge NW joining
   River Street, park pond centre-west, beach/sea EAST, marina SE. The old north
   lake loop / connector / beach spur are REMOVED (no nature road there any more).
   js/nature.js draws from these numbers; city/places/foot/drive/rides ask here. */

export const LAKE = { x: -205, z: -135, rx: 58, rz: 46, r: 52, waterY: 0.34 };
/* irregular shoreline: harmonic radius factor, never a perfect ellipse */
export const shoreFactor = (a) => 1 + 0.055 * Math.sin(a * 3 + 1.7) + 0.04 * Math.sin(a * 5 - 0.6)
  + 0.026 * Math.sin(a * 8 + 3.1) + 0.015 * Math.sin(a * 13 - 2.2);
export const shoreRadius = (a) => LAKE.r * shoreFactor(a); /* legacy scale readout */
export function shorePoint(a, off = 0) {
  const f = shoreFactor(a);
  return { x: LAKE.x + Math.cos(a) * (LAKE.rx * f + off), z: LAKE.z + Math.sin(a) * (LAKE.rz * f + off) };
}
export function lakeSD(x, z) { /* approx signed metres to the irregular shore */
  const dx = x - LAKE.x, dz = z - LAKE.z, a = Math.atan2(dz / LAKE.rz, dx / LAKE.rx);
  const q = Math.hypot(dx / LAKE.rx, dz / LAKE.rz);
  return (q - shoreFactor(a)) * 46;
}
/* park pond (centre-west park, sample: oval pond north of the playground) */
export const POND = { x: -152, z: -20, rx: 17, rz: 11.5, waterY: 0.36 };
export const pondSD = (x, z) => (Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz) - 1) * 11.5;

/* mountains NW only (x<-180, z<-110 peaks): displaced erosion terrain, no cones.
   Deterministic value noise + ridged fbm with domain warp (adapted technique from
   glsl-studies terrain studies, MIT — see README credit). */
export const MOUNTAINS = [
  { x: -308, z: -198, r: 96, h: 47, seed: 3.1 }, { x: -342, z: -104, r: 82, h: 39, seed: 7.7 },
  { x: -282, z: -282, r: 78, h: 42, seed: 5.3 }, { x: -368, z: -226, r: 72, h: 44, seed: 9.2 },
  { x: -252, z: -150, r: 62, h: 30, seed: 4.6 }];
const hash2 = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const e = (t) => t * t * (3 - 2 * t), a = e(u), b = e(v);
  return (hash2(i, j) * (1 - a) + hash2(i + 1, j) * a) * (1 - b)
       + (hash2(i, j + 1) * (1 - a) + hash2(i + 1, j + 1) * a) * b;
}
export function ridgeFbm(x, y) { /* erosion ridges 0..1, sharp crests, carved gullies */
  let s = 0, amp = 0.55, w = 1;
  for (let o = 0; o < 5; o++) { const n = 1 - Math.abs(vnoise(x, y) * 2 - 1); const r = n * n * w;
    s += amp * r; w = Math.min(1, r * 1.7); x = x * 2.03 + 13.7; y = y * 2.03 - 7.9; amp *= 0.52; }
  return Math.min(1, s * 1.25);
}
export function mountainHeight(x, z, m) {
  const dx = (x - m.x) / m.r, dz = (z - m.z) / (m.r * 0.86), d = Math.hypot(dx, dz);
  if (d >= 1) return 0;
  const fall = Math.pow(1 - d * d, 1.25);
  const wx = x * 0.016 + m.seed + 1.6 * vnoise(x * 0.008 + m.seed, z * 0.008);
  const wz = z * 0.016 - m.seed + 1.6 * vnoise(x * 0.008, z * 0.008 - m.seed);
  const ridge = ridgeFbm(wx, wz);
  const gully = Math.pow(1 - Math.abs(vnoise(x * 0.05 + m.seed * 2, z * 0.05) * 2 - 1), 3) * 0.16;
  return Math.max(0, m.h * fall * (0.34 + 0.78 * ridge) - m.h * fall * gully);
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* combined NW terrain height: masked out of the lake, Home, park and city */
export function terrainHeight(x, z) {
  let h = 0;
  for (const m of MOUNTAINS) h = Math.max(h, mountainHeight(x, z, m));
  if (h <= 0) return 0;
  h *= smooth(2, 34, lakeSD(x, z));                       /* lake basin stays water */
  h *= smooth(-118, -168, x) * smooth(-58, -104, z);      /* foothills die before city/park */
  h *= smooth(16, 44, Math.hypot(x + 205, z - 35));       /* Home clearing */
  return h;
}

/* river NORTH: lake outlet -> east along z~-205 -> sea. Centreline + half width. */
export const RIVER = { z: -205, half: 9, waterY: 0.32, x0: -218, x1: 196 };
export const RIVER_LINE = [[-214, -176], [-198, -194], [-168, -203], [-120, -206], [-60, -204],
  [0, -206], [60, -203], [118, -205], [162, -202], [198, -198]];
const segDist = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz;
  const t = L2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)) : 0;
  return Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t));
};
export function riverSD(x, z) {
  let d = 1e9;
  for (let i = 0; i + 1 < RIVER_LINE.length; i++) d = Math.min(d, segDist(x, z, RIVER_LINE[i], RIVER_LINE[i + 1]));
  return d - RIVER.half;
}
/* beach / sea EAST: sand from x=150, shoreline curves, sea beyond */
export const BEACH = { x0: 150, z0: -196, z1: 196, promenadeX: 138 };
export const SEA = { x: 184, waterY: 0.3 };
export const shoreX = (z) => 184 + 9 * Math.sin(z * 0.011 + 0.8) + 5 * Math.sin(z * 0.027 - 1.2)
  - 26 * Math.exp(-((z - 85) ** 2) / (2 * 52 ** 2));      /* marina bay bites west */
export const MARINA = { x: 172, z: 85, rx: 38, rz: 47, waterY: 0.3 };
export const marinaSD = (x, z) => (Math.hypot((x - MARINA.x) / MARINA.rx, (z - MARINA.z) / MARINA.rz) - 1) * 40;
export const BOAT = { x: 238, z: 118 };                    /* yacht offshore SE, as sample */

/* arched bridge NW at x=-110 over the river, joining River Street (z=-165) */
export const BRIDGE = { x: -110, z: -205, halfSpan: 17, rise: 2.1, deckY: 0.18, width: 9.6, lamps: 4 };
export const bridgeDeckY = (z) => BRIDGE.deckY + BRIDGE.rise *
  Math.pow(Math.cos(Math.min(1, Math.abs(z - BRIDGE.z) / BRIDGE.halfSpan) * Math.PI / 2), 2);
export const bridgePoint = (t) => ({ x: BRIDGE.x, z: BRIDGE.z + t * BRIDGE.halfSpan }); /* t -1..1 */
export const bridgeLamps = () => [-0.62, -0.21, 0.21, 0.62].map((t, i) => ({
  t, side: i % 2 ? 1 : -1, x: BRIDGE.x + (i % 2 ? 1 : -1) * (BRIDGE.width / 2 + 1.1),
  z: BRIDGE.z + t * BRIDGE.halfSpan, headX: BRIDGE.x + (i % 2 ? 1 : -1) * (BRIDGE.width / 2 + 0.55) }));

/* nature carriageways (capsule segments): bridge + River St west extension,
   north beach access off the east boulevard top, marina causeway off Build St.
   NOTHING else: old loop/connector/spur deleted. */
export const NATURE_ROADS = [
  { id: 'bridge', half: 4.5, pts: [[-110, -232], [-110, -186], [-98, -174], [-72, -166], [-40, -165]] },
  { id: 'beach-access', half: 4.2, pts: [[55, -184], [96, -189], [128, -184], [142, -176]] },
  { id: 'marina-access', half: 4.2, pts: [[152, 180], [166, 172], [168, 140], [164, 128]] }
];
export function natureRoadSD(x, z) {
  let d = 1e9;
  for (const r of NATURE_ROADS)
    for (let i = 0; i + 1 < r.pts.length; i++) d = Math.min(d, segDist(x, z, r.pts[i], r.pts[i + 1]) - r.half);
  return d;
}
export const DUCK = { scale: 1.6, bodyLen: 1.55, parts: ['body', 'breast', 'wings', 'speculum', 'curledTail', 'neck', 'greenHead', 'whiteRing', 'yellowBill', 'eyes', 'wake'], legsInWater: false };
/* boardwalk along the lake SE shore (angles in shorePoint space) */
export const BOARDWALK = { a0: 0.35, a1: 1.55, off: 3.2, planks: 120, plankDepth: 0.62, handrail: true };

export const NATURE_FEATURES = {
  lake: { rx: LAKE.rx, rz: LAKE.rz, waterY: LAKE.waterY, ducks: 6, ducklings: 5, koi: 16, reeds: 560, irregularShore: true },
  pond: { rx: POND.rx, rz: POND.rz, koi: 8 },
  river: { half: RIVER.half, length: 420 },
  beach: { palms: 26, boat: 1, promenadeX: BEACH.promenadeX },
  sea: { foamStrips: 3 },
  marina: { boats: 18, yachts: 4, docks: 4, breakwater: true },
  bridge: { rise: BRIDGE.rise, width: BRIDGE.width, lamps: BRIDGE.lamps, railings: 2 },
  mountains: MOUNTAINS.length, treelineCards: 420, forestTrees: 110, rocks: 72, flowers: 220, birds: 9,
  roads: NATURE_ROADS.map((r) => r.id)
};
export const NATURE_DESTS = [
  { id: 'lake', name: 'Lake', kind: 'extra', car: { x: -72, z: -166, th: -Math.PI / 2 }, foot: { x: -152, z: -108, th: -2.2 } },
  { id: 'beach', name: 'Beach', kind: 'extra', car: { x: 142, z: -176, th: Math.PI / 2 }, foot: { x: 158, z: -120, th: Math.PI / 2 } },
  { id: 'bridge', name: 'Bridge', kind: 'extra', car: { x: -110, z: -205, th: 0 }, foot: { x: -113.4, z: -205, th: 0 } },
  { id: 'marina', name: 'Marina', kind: 'extra', car: { x: 164, z: 132, th: Math.PI }, foot: { x: 131.5, z: 85, th: Math.PI / 2 } }
];
export const NATURE_POINTS = [
  { name: 'Lake', x: LAKE.x, z: LAKE.z }, { name: 'Mountain', x: -300, z: -190 },
  { name: 'River', x: 20, z: -205 }, { name: 'Bridge', x: BRIDGE.x, z: BRIDGE.z },
  { name: 'Beach', x: 162, z: -80 }, { name: 'Sea', x: 230, z: -40 },
  { name: 'Marina', x: MARINA.x, z: MARINA.z }, { name: 'Park Pond', x: POND.x, z: POND.z }
];

/* ground the nature zone owns, or null where the city rules still apply */
export function natureGroundAt(x, z) {
  if (Math.abs(x - BRIDGE.x) < BRIDGE.width / 2 + 0.6 && Math.abs(z - BRIDGE.z) < BRIDGE.halfSpan + 3)
    return bridgeDeckY(z);                                            /* bridge deck first */
  if (natureRoadSD(x, z) < 0.4) return 0.18;                          /* access roads */
  const sdLake = lakeSD(x, z);
  if (sdLake < -2) return 0.1;                                        /* lake bed */
  if (sdLake < 6) return 0.2;                                         /* wet mud/sand shore */
  if (pondSD(x, z) < -1) return 0.14;                                 /* park pond bed */
  if (pondSD(x, z) < 2.5) return 0.24;                                /* pond stone edge */
  if (riverSD(x, z) < -1) return 0.1;                                 /* river bed */
  if (riverSD(x, z) < 3.5) return 0.2;                                /* river banks */
  if (marinaSD(x, z) < -2) return 0.05;                               /* marina basin */
  if (x > BEACH.x0 && z > BEACH.z0 - 14 && z < BEACH.z1 + 14) {
    if (x > shoreX(z)) return 0.05;                                   /* sea bed */
    return 0.2;                                                       /* beach sand */
  }
  if (x > 141 && x < BEACH.x0 && z > -192 && z < 152) return 0.22;    /* promenade */
  if (x > 130 && x < BEACH.x0 && z > 36 && z < 134) return 0.22;      /* marina quay */
  const th = terrainHeight(x, z);
  if (th > 0.05) return 0.18 + th;                                    /* mountain slopes */
  if (x < -104 && x > -440 && z < -58 && z > -340) return 0.18;       /* west forest floor */
  if (z < -196 && x > -440 && x < 150) return 0.18;                   /* north bank meadow */
  return null;
}
/* filler/props keep out: west nature, north river, east beach/sea/marina */
export function inNatureZone(x, z, m = 0) {
  if (x < -104 + m && z < -58 + m && x > -440 - m && z > -340 - m) return true;
  if (z < -192 + m && x > -440 - m && x < 215 + m) return true;
  if (x > 128 - m && z > -210 - m && z < 152 + m) return true;        /* promenade/beach/sea (helipad clear) */
  if (x > 152 - m && z >= 152 && z < 205 + m) return true;
  if (pondSD(x, z) < 4 + m) return true;
  return false;
}
/* where the water is and how deep, for the swimmer (js/foot.js) */
export function waterAt(x, z) {
  if (Math.abs(x - BRIDGE.x) < BRIDGE.width / 2 + 1 && Math.abs(z - BRIDGE.z) < BRIDGE.halfSpan + 2) return null;
  const sdLake = lakeSD(x, z);
  if (sdLake < 0) return { kind: 'lake', y: LAKE.waterY, depth: 0.15 + 1.5 * Math.min(1, -sdLake / 18) };
  if (pondSD(x, z) < 0) return { kind: 'pond', y: POND.waterY, depth: 0.5 };
  const rd = riverSD(x, z);
  if (rd < 0) return { kind: 'river', y: RIVER.waterY, depth: 0.2 + 1.05 * Math.min(1, -rd / RIVER.half) };
  if (marinaSD(x, z) < 0) return { kind: 'marina', y: MARINA.waterY, depth: 1.6 };
  if (x > shoreX(z) && z > -230 && z < 230) return { kind: 'sea', y: SEA.waterY, depth: 0.2 + 1.8 * Math.min(1, (x - shoreX(z)) / 14) };
  return null;
}
