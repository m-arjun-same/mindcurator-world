/* v210 footpath to Jai's reference: wide light-grey granite slabs, a continuous ribbed tactile
   strip offset from centre, dense hedge rows both sides (tall building side, low kerb side),
   street trees in square hedge pits with wooden tripod stakes, blue direction signs.
   Pure layout table so qa/footpath.test.mjs asserts the same numbers the builder lays.
   Arm terms (along, across) match js/city.js: road edge |across| = 6.5, landmark side
   across is negative on every arm, footpath trees stand at |across| = 8.9. */
export const FOOTPATH = {
  along: [28, 332],
  kerbHedge: { across: 7.25, w: 0.7, h: 0.55 },      /* low hedge, kerb side */
  tallHedge: { across: 11.3, w: 0.8, h: 1.15 },     /* hedge wall, building side */
  walk: [8.6, 10.9],                                  /* clear granite walk: 2.3 m, brick band kerb side */
  brickBand: [6.6, 8.6], benchAcross: 8.05,           /* ref2 red-brown brick band + benches facing road */
  corners: [[15, 15], [-15, 15], [15, -15], [-15, -15]], cornerR: 6,
  tactile: { across: 10.35, w: 0.6 },                 /* ribbed strip, offset toward buildings */
  treeAcross: 8.9, pit: 1.7, pitH: 0.35, stakesPerTree: 3,
  segM: 4, segMLow: 8,
  signsAlong: [40, 170, 300],
  crossings: { W: [94, 152, 170, 212, 268], E: [94, 138, 170, 220, 282], S: [124, 170, 210, 272, 324] },
  doors: { W: [80, 138, 198, 254], E: [80, 206, 268], S: [110, 196, 258, 310] },  /* landmark door centres, sd -1 */
  gate: { E: [124] },                                                              /* Approval gate over the street */
  busStops: { W: [100, 112], E: [152, 164], S: [142, 154] }
};
/* stretches of one footpath side where hedge + tactile must break: crossings/ramps both sides,
   landmark doors, the gate and bus stops on the landmark side */
export function footpathGaps(arm, sd) {
  const F = FOOTPATH, gaps = F.crossings[arm].map((a) => [a - 2.4, a + 2.4]);
  if (sd < 0) {
    for (const a of F.doors[arm]) gaps.push([a - 4.5, a + 4.5]);
    for (const a of F.gate[arm] || []) gaps.push([a - 9, a + 9]);
    gaps.push([F.busStops[arm][0] - 1, F.busStops[arm][1] + 1]);
  }
  return gaps;
}
export const inGap = (gaps, a0, a1) => gaps.some(([g0, g1]) => a0 < g1 && a1 > g0);
/* hedge/tactile segments for one side, tier-capped length */
export function footpathSegments(arm, sd, lowTier = false) {
  const F = FOOTPATH, seg = lowTier ? F.segMLow : F.segM, gaps = footpathGaps(arm, sd), out = [];
  for (let a = F.along[0]; a < F.along[1]; a += seg) {
    const b = Math.min(F.along[1], a + seg);
    if (!inGap(gaps, a, b)) out.push([a, b]);
  }
  return out;
}
export const walkWidth = () => FOOTPATH.walk[1] - FOOTPATH.walk[0];
/* Jai correction: a DIFFERENT design per location, references are not combined everywhere */
export const FOOTPATH_DESIGNS = {
  studioAvenue: 'ref1 granite slabs + tactile strip + hedges both sides + staked trees in hedge pits',
  buildCafePark: 'ref2 red-brown brick band + groundcover tree pits + slatted benches facing road (E arm)',
  junctions: 'ref3 dark brick semicircle corner plaza + curved bench + raised planter + stop sign + green umbrellas',
  lake: 'wooden boardwalk planks + rail posts (SE shore)',
  beach: 'light promenade slabs along the sand',
  residential: 'warm beige concrete slabs full width (W and S arms)'
};

/* v214: Jai saw the same white footpath everywhere — the designs were thin bands/props on one
   shared near-white base slab. Now the FULL footpath surface (kerb 6.5 to plot edge 11.5) is a
   different coloured material per location, albedo dark enough to read in sun+env, each with a
   procedural colour+normal+roughness set at real scale. hex = mean albedo of the surface. */
export const FOOTPATH_BAND = [6.5, 11.5];
export const FOOTPATH_ZONES = {
  studioAvenue: { hex: '#6f7270', label: 'mid-grey granite slabs + tactile + hedges' },
  buildCafePark: { hex: '#7e3f2a', label: 'red-brown brick full width + pits + benches (E arm)' },
  junctions: { hex: '#5f3a2e', label: 'dark brick corner plaza' },
  lake: { hex: '#6e4f30', label: 'brown wooden boardwalk planks' },
  beach: { hex: '#9a7a52', label: 'warm sand-stone promenade' },
  residential: { hex: '#86704f', label: 'warm beige concrete slabs (W/S arms + base ground)' },
  papers: { hex: '#6f6a63', label: 'striped wet stone portal plaza' }
};
export const hexLum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/* v219 root cause: v214 zone quads sat at y 0.156-0.158, UNDER the street forecourt boxes
   (top 0.18, pale 'paving') and beside the city pavers slab — proof saw those top surfaces,
   pale off-white with gold grout, not the zone colours. Zone quads now render at quadY,
   above every forecourt/plaza slab; tactile runs along the Studio road edge. */
export const FOOTPATH_TOP = { quadY: 0.195, forecourtTop: 0.18, tactileRoadEdge: [5.35, 6.15],
  studioPlaza: '#6f7270', eArm: '#7e3f2a', maxGroundLum: 0.52 };

/* v221 road-clear: carriageway = roundabout annulus r12..23, arms |across|<6.5,
   Studio forecourt |x|<4.6 z -57..-20. Nothing but white paint/speed breakers on it.
   Corner plaza extras (disc/benches/planter/stop/lamp/umbrellas at +-15,+-15) sat
   INSIDE the annulus — removed entirely (Jai: remove all extras on circle). */
export const ROAD_CLEAR = { rIn: 12, rOut: 23, armHalf: 6.5, foreHalf: 4.6, studioQuadZ: [-57.5, -24.5], armQuadFrom: 23 };
export function onCarriageway(x, z, m = 0) {
  const r = Math.hypot(x, z);
  if (r > ROAD_CLEAR.rIn - m && r < ROAD_CLEAR.rOut + m) return true;
  if (Math.abs(z) < ROAD_CLEAR.armHalf + m && Math.abs(x) > 20) return true;
  if (Math.abs(x) < ROAD_CLEAR.armHalf + m && z > 20) return true;
  if (Math.abs(x) < ROAD_CLEAR.foreHalf + m && z < -20 && z > -58) return true;
  return false;
}
