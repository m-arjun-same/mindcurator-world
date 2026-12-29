/* Mind Curator World — v207 water/nature, pure geometry (no three.js, no DOM):
   the lake, river, beach and sea in the empty north-west, the loop road round the
   lake, the connector down to Maker's Row, the beach spur and the arched bridge
   where the loop crosses the river. js/nature.js builds the picture from these
   numbers; city/places/foot/drive/rides ask here for the road and the ground,
   so walker, car and bike all ride the same deck. qa/nature.test.mjs runs this
   in Node. All metres, world x/z, north is -z. */

export const LAKE = { x: -150, z: -170, r: 55, waterY: 0.34 };
export const LOOP = { x: LAKE.x, z: LAKE.z, r: 68, half: 4.5 };          /* loop road centreline radius / half width */
export const CONNECTOR = { x: -76, half: 4.5, z0: 4, z1: -176 };         /* Maker's Row -> loop, in the clear corridor west of Home */
export const SPUR = { x: -205, half: 4, z0: -196, z1: -290 };            /* loop -> beach parking */
export const RIVER = { x: -150, half: 7, z0: -214, z1: -312, waterY: 0.32 };
export const BEACH = { z0: -282, z1: -316, x0: -360, x1: 70 };
export const SEA = { z: -312, waterY: 0.3 };
export const PLAZA = { x: -112, z: -132, r: 10 };   /* paved pier plaza on the south-east shore */
export const FOUNTAIN = { x: PLAZA.x, z: PLAZA.z, r: 3.4 };
export const WATERFALL = { x: -166, z: -262, topY: 7.5 };
export const BOAT = { x: -228, z: -332 };
/* the bridge: the north arc of the loop, deck arched over the river channel.
   t is the arc angle from due north of the lake centre (x = cx + r*sin t). */
export const BRIDGE = { tMax: 0.30, rise: 2.0, deckY: 0.18, width: 9.6, lamps: 4 };
export const bridgePoint = (t, r = LOOP.r) => ({ x: LOOP.x + r * Math.sin(t), z: LOOP.z - r * Math.cos(t) });
export const bridgeDeckY = (t) => BRIDGE.deckY + BRIDGE.rise * Math.pow(Math.cos(Math.min(1, Math.abs(t) / BRIDGE.tMax) * Math.PI / 2), 2);
/* v215 bridge lamps: pole AND head outside the deck edge (deck half-width 4.8) */
export const bridgeLamps = () => Array.from({ length: BRIDGE.lamps }, (_, i) => {
  const t = -0.21 + i * 0.14, s = i % 2 ? 1 : -1;
  return { t, side: s, poleR: LOOP.r + s * (BRIDGE.width / 2 + 1.35), headR: LOOP.r + s * (BRIDGE.width / 2 + 0.75) /* v221 clearly outside deck edge */ };
});
/* v215 mallard spec: bigger elongated ducks on the water, full part list */
export const DUCK = { scale: 1.6, bodyLen: 1.55, parts: ['body', 'breast', 'wings', 'speculum', 'curledTail', 'neck', 'greenHead', 'whiteRing', 'yellowBill', 'eyes', 'wake'], legsInWater: false };
/* v215 boardwalk: continuous deck (plank spacing <= plank depth) + handrail */
export const BOARDWALK = { a0: 0.55, a1: 1.85, r: LAKE.r + 3.4, planks: 132, plankDepth: 0.62, handrail: true };

export const NATURE_FEATURES = {
  lake: { r: LAKE.r, waterY: LAKE.waterY, ducks: 6, fishShadows: 10, reeds: 560 },
  river: { half: RIVER.half, length: RIVER.z0 - RIVER.z1 },
  waterfall: { sheets: 3, topY: WATERFALL.topY },
  beach: { palms: 8, boat: 1 },
  sea: { foamStrips: 3 },
  bridge: { rise: BRIDGE.rise, width: BRIDGE.width, lamps: BRIDGE.lamps, railings: 2 },
  fountain: { jets: 13, basinR: FOUNTAIN.r },
  hills: 5, forestTrees: 96, rocks: 64, flowers: 260, birds: 9,
  roads: { loopR: LOOP.r, connectorX: CONNECTOR.x, spurX: SPUR.x }
};
/* teleport spots (shell-logic destinations): car on the new roads, foot on shore/sand/deck */
export const NATURE_DESTS = [
  { id: 'lake', name: 'Lake', kind: 'extra', car: { x: -82, z: -170, th: Math.PI }, foot: { x: -110, z: -126, th: -2.44 } },
  { id: 'beach', name: 'Beach', kind: 'extra', car: { x: SPUR.x, z: -284, th: Math.PI }, foot: { x: -198, z: -302, th: Math.PI } },
  { id: 'bridge', name: 'Bridge', kind: 'extra', car: { x: -119.2, z: -230.4, th: -2.03 }, foot: { x: -150, z: -238, th: -Math.PI / 2 } }
];
export const NATURE_POINTS = [
  { name: 'Lake', x: LAKE.x, z: LAKE.z }, { name: 'Beach', x: -205, z: -300 },
  { name: 'Bridge', x: -150, z: -238 }, { name: 'Fountain', x: PLAZA.x, z: PLAZA.z }
];

const sdBox = (px, pz, cx, cz, hx, hz) => {
  const dx = Math.abs(px - cx) - hx, dz = Math.abs(pz - cz) - hz;
  return Math.min(Math.max(dx, dz), 0) + Math.hypot(Math.max(dx, 0), Math.max(dz, 0));
};
/* signed distance to the nature carriageways (negative = on them), same convention as city roadSD */
/* v223 junction aprons: connector (x-76) never reached the loop annulus (east edge
   x-82) and spur top pinched 0.9 m short of it — car kerb-pinned, unable to drive
   near lake. Aprons join both junctions; visual asphalt laid in nature.js. */
export const JUNCTIONS = [
  { x0: -90, z0: -184, x1: -68, z1: -156 },   /* connector x loop */
  { x0: -216, z0: -224, x1: -194, z1: -190 }  /* spur x loop/bridge */
];
export function natureRoadSD(x, z) {
  let d = Math.abs(Math.hypot(x - LOOP.x, z - LOOP.z) - LOOP.r) - LOOP.half;
  d = Math.min(d, sdBox(x, z, CONNECTOR.x, (CONNECTOR.z0 + CONNECTOR.z1) / 2, CONNECTOR.half, (CONNECTOR.z0 - CONNECTOR.z1) / 2));
  d = Math.min(d, sdBox(x, z, SPUR.x, (SPUR.z0 + SPUR.z1) / 2, SPUR.half, (SPUR.z0 - SPUR.z1) / 2));
  for (const j of JUNCTIONS) d = Math.min(d, sdBox(x, z, (j.x0 + j.x1) / 2, (j.z0 + j.z1) / 2, (j.x1 - j.x0) / 2, (j.z1 - j.z0) / 2));
  return d;
}
/* ground the nature zone owns, or null where the city rules still apply. The zone
   keeps west of the Studio plot (x < -62) except the beach/sea band far north,
   so no building, road or the helipad is ever re-floored. */
export function natureGroundAt(x, z) {
  const dLake = Math.hypot(x - LAKE.x, z - LAKE.z);
  /* bridge deck first: on the loop's north arc the arch is the floor */
  if (z < LOOP.z - 40 && Math.abs(dLake - LOOP.r) < BRIDGE.width / 2 + 0.6) {
    const t = Math.atan2(x - LOOP.x, -(z - LOOP.z));
    if (Math.abs(t) < BRIDGE.tMax + 0.04) return bridgeDeckY(t);
  }
  if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r) return 0.22;
  if (natureRoadSD(x, z) < 0.4) {
    /* the connector ramps up from Maker's Row (y 0) to the nature ground (0.18) */
    if (Math.abs(x - CONNECTOR.x) < CONNECTOR.half + 0.4 && z > -16) {
      const k = Math.max(0, Math.min(1, (2 - z) / 16)); return 0.18 * k * k * (3 - 2 * k);
    }
    return 0.18;
  }
  if (dLake < LAKE.r - 2) return 0.1;                                    /* lake bed: wading depth under the surface */
  if (dLake < LAKE.r + 6) return 0.2;                                    /* sand shore ring */
  if (Math.abs(x - RIVER.x) < RIVER.half + 1.5 && z < RIVER.z0 + 6 && z > SEA.z - 4) return 0.1;
  if (z < BEACH.z0 && z > BEACH.z1 && x > BEACH.x0 && x < BEACH.x1) return 0.2;
  if (z <= SEA.z && x > -420 && x < 160) return 0.05;                    /* sea bed */
  if (x < -62 && x > -380 && z < -96 && z > -330) return 0.18;           /* meadow / forest floor */
  if (Math.abs(x - CONNECTOR.x) < 11 && z < 2 && z > -110) return 0.18;  /* connector verges */
  return null;
}
/* filler blocks, parks and lawn trees keep out of the nature zone and its connector */
export function inNatureZone(x, z, m = 0) {
  if (x < -62 + m && x > -380 - m && z < -96 + m && z > -430 - m) return true;
  if (Math.abs(x - CONNECTOR.x) < 10 + m && z < 4 && z > -120) return true;
  if (z < -250 + m && x > -380 - m && x < 90 + m) return true;           /* beach / sea band */
  return false;
}

/* v209: where the water is and how deep, for the swimmer (js/foot.js).
   Depth grows away from the shore so he wades, then swims; null on land.
   The fountain basin and the bridge deck are not water to swim in: the
   plaza is paved over the lake edge, and foot.js also checks his floor
   is down at the waterline before it calls him swimming. */
export function waterAt(x, z) {
  const dLake = Math.hypot(x - LAKE.x, z - LAKE.z);
  if (dLake < LAKE.r && Math.hypot(x - PLAZA.x, z - PLAZA.z) > PLAZA.r)
    return { kind: 'lake', y: LAKE.waterY, depth: 0.15 + 1.5 * Math.min(1, (LAKE.r - dLake) / 18) };
  if (Math.abs(x - RIVER.x) < RIVER.half && z < RIVER.z0 + 4 && z > SEA.z - 2)
    return { kind: 'river', y: RIVER.waterY, depth: 0.2 + 1.05 * (1 - Math.abs(x - RIVER.x) / RIVER.half) };
  if (z <= SEA.z && x > -420 && x < 160)
    return { kind: 'sea', y: SEA.waterY, depth: 0.2 + 1.8 * Math.min(1, (SEA.z - z) / 14) };
  return null;
}
