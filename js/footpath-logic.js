/* v224 Plan A footpaths: west boulevard = grey granite slabs + tactile strip,
   east boulevard = red-brown brick, E-W streets = warm beige concrete,
   beach promenade = sand-stone (nature, v225). Pure layout table for QA. */
import { PLAN, PLAN_STOPS, planRoadSD } from './plan-a-logic.js?v=225plana2';

export const FOOTPATH = {
  along: [PLAN.zMin, PLAN.zMax],
  kerbHedge: { across: 7.25, w: 0.7, h: 0.55 },
  tallHedge: { across: 11.3, w: 0.8, h: 1.15 },
  walk: [8.6, 10.9],
  brickBand: [6.6, 8.6], benchAcross: 8.05,
  tactile: { across: 10.35, w: 0.6 },
  treeAcross: 8.9, pit: 1.7, pitH: 0.35, stakesPerTree: 3,
  segM: 4, segMLow: 8,
  signsZ: [-150, -20, 110],
  junctionsZ: PLAN.ew.map((s) => s.z),
  doors: { west: PLAN_STOPS.filter((s) => s.arm === 'W').map((s) => s.z),
           east: PLAN_STOPS.filter((s) => s.arm === 'E').map((s) => s.z) },
  busStops: { west: [-96, -84], east: [64, 76] }
};
/* hedge/tactile breaks: E-W junctions both sides, landmark doors + bus stops
   on the landmark side (west side of west boulevard, east side of east) */
export function footpathGaps(side, sd) {
  const F = FOOTPATH, gaps = F.junctionsZ.map((z) => [z - 9, z + 9]);
  const landmarkSide = side === 'west' ? -1 : 1;
  if (sd === landmarkSide) {
    for (const z of F.doors[side]) gaps.push([z - 5, z + 5]);
    gaps.push([F.busStops[side][0] - 1, F.busStops[side][1] + 1]);
  }
  return gaps;
}
export const inGap = (gaps, a0, a1) => gaps.some(([g0, g1]) => a0 < g1 && a1 > g0);
export function footpathSegments(side, sd, lowTier = false) {
  const F = FOOTPATH, seg = lowTier ? F.segMLow : F.segM, gaps = footpathGaps(side, sd), out = [];
  for (let a = F.along[0]; a < F.along[1]; a += seg) {
    const b = Math.min(F.along[1], a + seg);
    if (!inGap(gaps, a, b)) out.push([a, b]);
  }
  return out;
}
export const walkWidth = () => FOOTPATH.walk[1] - FOOTPATH.walk[0];
export const FOOTPATH_DESIGNS = {
  westBoulevard: 'grey granite slabs + tactile strip + hedges + staked trees',
  eastBoulevard: 'red-brown brick full width + groundcover pits + benches',
  ewStreets: 'warm beige concrete slabs',
  beach: 'sand-stone promenade (v225)',
  lake: 'wooden boardwalk planks + rail posts (v225)',
  papers: 'striped wet stone portal plaza'
};
export const FOOTPATH_BAND = [6.5, 11.5];
export const FOOTPATH_ZONES = {
  westBoulevard: { hex: '#6f7270', label: 'mid-grey granite slabs + tactile + hedges' },
  eastBoulevard: { hex: '#7e3f2a', label: 'red-brown brick full width + pits + benches' },
  ewStreets: { hex: '#86704f', label: 'warm beige concrete slabs' },
  beach: { hex: '#9a7a52', label: 'warm sand-stone promenade' },
  lake: { hex: '#6e4f30', label: 'brown wooden boardwalk planks' },
  papers: { hex: '#6f6a63', label: 'striped wet stone portal plaza' }
};
export const hexLum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const FOOTPATH_TOP = { quadY: 0.195, forecourtTop: 0.18, tactileRoadEdge: [5.35, 6.15],
  studioPlaza: '#6f7270', eArm: '#7e3f2a', maxGroundLum: 0.52 };

/* v224 road-clear: Plan A carriageway only (boulevards + E-W + home lane).
   Nothing but white paint on it; no roundabout island/pool/extras. */
export const ROAD_CLEAR = { westX: PLAN.westX, eastX: PLAN.eastX, half: PLAN.half,
  ewZ: PLAN.ew.map((s) => s.z), zMin: PLAN.zMin, zMax: PLAN.zMax };
export function onCarriageway(x, z, m = 0) { return planRoadSD(x, z) < m; }
