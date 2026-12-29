/* Mind Curator World — v208 city/park, pure layout (no three.js, no DOM):
   where the bus shelters, park, cafe seating, signs, bins, ATM, vending,
   post box and petrol pump stand, so js/citylife.js builds the picture from
   these numbers and qa/citylife.test.mjs can assert counts, helipad
   clearance and road clearance in Node. All metres, world x/z, north is -z.
   Arm terms (along, across) match js/city.js ROAD_FEATURES: across -3.25 is
   the outbound (landmark-side) lane, +3.25 the entry lane. */

/* mirrors ROAD_FEATURES.busStops in js/city.js (qa checks they agree): the
   painted BUS STOP boxes the shelters stand behind */
export const BUS_BOXES = { W: [100, 112], E: [152, 164], S: [142, 154] };
const armXZ = (arm, a, c) => arm === 'S' ? [-c, a] : arm === 'E' ? [a, c] : [-a, -c];
/* shelter centre: behind the kerb on the landmark-side footpath (across
   -8.8, so its front face is 1.5 m clear of the kerb and the street lamp
   line at across -7.6 passes in front of it), centred on its painted box */
export const BUS_SHELTERS = ['W', 'E', 'S'].map((arm) => {
  const [b0, b1] = BUS_BOXES[arm], along = (b0 + b1) / 2, across = -8.8, [x, z] = armXZ(arm, along, across);
  /* ry turns the shelter's local frame (length along x, open front +z)
     to face the carriageway */
  return { arm, along, across, x, z, ry: arm === 'W' ? Math.PI : arm === 'E' ? 0 : -Math.PI / 2, len: 6, depth: 1.6 };
});

/* the park: the open lawn west of the Studio approach (js/street.js lays it
   x -46..-12, z -50..-31 with a stone path at z -36.5; the east lawn holds
   the helipad, so the park is the west one). Play kit sits inside the
   jogging ring, clear of the path and of the existing park bench. */
export const PARK = {
  x: -29, z: -40.5, x0: -46, x1: -12, z0: -50, z1: -31, pathZ: -36.5,
  track: { x: -29, z: -41, rx: 13.5, rz: 6.8, width: 1.8, lanes: 2 },
  surfacing: { x: -29, z: -42, rx: 11, rz: 4.2 },
  swings: { x: -36.5, z: -43.5, len: 4, seats: 2 },
  slide: { x: -21, z: -43, ry: Math.PI / 2 },
  seesaw: { x: -29, z: -45.2, len: 3.6 },
  climbing: { x: -29, z: -41.2, r: 1.9 },
  benches: [{ x: -38, z: -38.3, th: 0 }, { x: -20, z: -38.3, th: 0 }],
  trees: [{ x: -44, z: -48.3 }, { x: -14, z: -48.3 }],
  sign: { x: -13.6, z: -36.5, ry: Math.PI / 2 }
};

/* outdoor cafe seating on the Build cafe forecourt (Build stands at
   80,-27.1 facing the east arm; its forecourt is z about -11..-7, the
   door path at x 80 kept clear) */
export const CAFE = {
  tables: [68, 74, 86, 92].map((x) => ({ x, z: -9.2 })),
  chairsPerTable: 3,
  planters: [64.6, 71, 89, 95.4].map((x) => ({ x, z: -9.2 }))
};

/* direction boards at the three roundabout arms (Studio/Lake/Beach) and
   street name plates. ry is the way the board's face (+z local) points:
   towards the traffic that reads it. */
export const DIRECTION_SIGNS = [
  { x: 10, z: 28, ry: 0, lines: ['Studio ↑', 'Lake ↖', 'Beach ↖'] },
  { x: 26, z: -11, ry: Math.PI / 2, lines: ['Studio ↗', 'Lake ↑', 'Beach ↑'] },
  { x: -26, z: 11, ry: -Math.PI / 2, lines: ['Studio ↖', 'Lake ↑', 'Beach ↑'] }
];
export const STREET_PLATES = [
  { x: -26, z: -11, ry: 0, name: "Maker's Row" },
  { x: 26, z: 11, ry: Math.PI, name: 'Showroom Street' },
  { x: -9.5, z: 28, ry: Math.PI / 2, name: 'Launch Road' },
  { x: -9.5, z: -28, ry: Math.PI / 2, name: 'Studio Avenue' },
  { x: 19, z: 19, ry: Math.PI / 4, name: 'Ring Road' },
  { x: -69, z: -16, ry: -Math.PI / 2, name: 'Lake Loop' }
];

/* dustbins along the footpaths: six per arm, alternating sides, clear of
   the zebra crossings, bus boxes and shelter fronts */
export const DUSTBINS = [];
for (const arm of ['S', 'E', 'W']) [52, 100, 148, 196, 244, 292].forEach((along, i) => {
  const across = (i % 2 === 0 ? 1 : -1) * 7.4, [x, z] = armXZ(arm, along, across);
  DUSTBINS.push({ arm, along, across, x, z });
});

/* pedestrian signals at the arm-middle zebras (along 170 on each arm, from
   ROAD_FEATURES.crossings): a far-side head for each direction of crossing */
export const PED_SIGNALS = [];
for (const arm of ['S', 'E', 'W']) for (const sd of [-1, 1]) {
  const along = 170 + sd * 2.5, across = sd * 7.6, [x, z] = armXZ(arm, along, across);
  /* face across the road, towards the pavement the walker starts from */
  const fx = arm === 'S' ? sd : 0, fz = arm === 'E' ? -sd : arm === 'W' ? sd : 0;
  PED_SIGNALS.push({ arm, along, across, x, z, ry: Math.atan2(fx, fz) });
}

export const ATM = { x: 34, z: 11.5, ry: Math.PI };          /* east arm south footpath, front to the road */
export const VENDING = [
  { x: 36.4, z: 11.5, ry: Math.PI },                          /* beside the ATM */
  { x: 8, z: -34, ry: -Math.PI / 2 }                          /* Studio approach, front to the forecourt */
];
export const POST_BOX = { x: 8.5, z: 36 };

/* small petrol pump on the east arm's south edge: the clear gap between the
   Approval gate apron, the 170 zebra and the filler lot at x 203.. (checked
   against js/blocks.js lots); forecourt behind the footpath, driveway apron
   over the kerb between the zebra and the parking bays */
export const PETROL = {
  x: 192, z: 20, w: 16, d: 16, pumps: [{ x: 189.5, z: 17 }, { x: 194.5, z: 17 }],
  canopy: { x: 192, z: 17, w: 14, d: 8, h: 4.6 }, shop: { x: 192, z: 25.5, w: 10, d: 4 },
  priceBoard: { x: 185.2, z: 10.8, ry: Math.PI }, driveway: { x: 192, z: 9, w: 8, d: 6.4 }
};

/* street lamp head positions, replicating the instanced columns in
   js/city.js (one every 17 m alternating pavements) so citylife can hang a
   warm glow cone/sprite on each existing head at night */
export const LAMP_HEADS = [];
for (let a0 = 39; a0 < 330; a0 += 34) for (const s of [-1, 1]) {
  const a = a0 + (s < 0 ? 17 : 0);
  for (const [x, z, ry] of [[s * 7.6, a, s > 0 ? Math.PI : 0],
    [a, s * 7.6, s > 0 ? Math.PI / 2 : -Math.PI / 2],
    [-a, s * 7.6, s > 0 ? Math.PI / 2 : -Math.PI / 2]])
    LAMP_HEADS.push({ x: x + Math.cos(ry) * 2.1, z: z - Math.sin(ry) * 2.1, y: 9.04 });
}

export const CITYLIFE_FEATURES = {
  busShelters: BUS_SHELTERS.length, busShelterBenches: BUS_SHELTERS.length,
  park: { playAreas: 1, slides: 1, swings: PARK.swings.seats, seesaws: 1, climbingFrames: 1,
    joggingTracks: 1, trackLanes: PARK.track.lanes, benches: PARK.benches.length, trees: PARK.trees.length },
  cafe: { tables: CAFE.tables.length, chairs: CAFE.tables.length * CAFE.chairsPerTable,
    umbrellas: CAFE.tables.length, planters: CAFE.planters.length },
  directionSigns: DIRECTION_SIGNS.length, streetPlates: STREET_PLATES.length,
  dustbins: DUSTBINS.length, atm: 1, vendingMachines: VENDING.length, postBoxes: 1,
  petrol: { pumps: PETROL.pumps.length, canopies: 1, priceBoards: 1, shops: 1 },
  pedSignals: PED_SIGNALS.length, lampGlows: LAMP_HEADS.length,
  seatsRegistered: BUS_SHELTERS.length * 2 + PARK.benches.length * 2 + CAFE.tables.length * CAFE.chairsPerTable
};

/* every placed thing's centre, for clearance checks (helipad, carriageway) */
export const CITYLIFE_POINTS = [
  ...BUS_SHELTERS, PARK.swings, PARK.slide, PARK.seesaw, PARK.climbing, PARK.sign,
  ...PARK.benches, ...PARK.trees, ...CAFE.tables, ...CAFE.planters,
  ...DIRECTION_SIGNS, ...STREET_PLATES, ...DUSTBINS, ...PED_SIGNALS,
  ATM, ...VENDING, POST_BOX, ...PETROL.pumps, PETROL.shop, PETROL.priceBoard
].map((p) => ({ x: p.x, z: p.z }));
