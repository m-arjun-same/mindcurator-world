/* v224 Plan A city life layout (pure): bus shelters, park, cafe, signs, bins,
   ATM/vending/post box, ped signals, lamp heads. All off the carriageway.
   Petrol pump removed (old-arm filler; simplify rather than ship toy version). */
import { PLAN, lampSpots } from './plan-a-logic.js?v=224plana1';

export const BUS_BOXES = { west: [-96, -84], east: [64, 76] };
export const BUS_SHELTERS = [
  { arm: 'west', along: -90, across: -8.8, x: PLAN.westX - 8.8, z: -90, ry: Math.PI / 2, len: 6, depth: 1.6 },
  { arm: 'east', along: 70, across: 8.8, x: PLAN.eastX + 8.8, z: 70, ry: -Math.PI / 2, len: 6, depth: 1.6 }
];
/* park centre-west (js/street.js lays the lawn on this rect) */
export const PARK = {
  x: PLAN.park.x, z: PLAN.park.z, x0: PLAN.park.x0, x1: PLAN.park.x1, z0: PLAN.park.z0, z1: PLAN.park.z1,
  pathZ: PLAN.park.z + 18,
  track: { x: PLAN.park.x - 6, z: PLAN.park.z - 4, rx: 24, rz: 15, width: 1.8, lanes: 2 },
  surfacing: { x: PLAN.park.x - 6, z: PLAN.park.z - 4, rx: 20, rz: 11 },
  swings: { x: PLAN.park.x - 18, z: PLAN.park.z - 10, len: 4, seats: 2 },
  slide: { x: PLAN.park.x + 4, z: PLAN.park.z - 10, ry: Math.PI / 2 },
  seesaw: { x: PLAN.park.x - 6, z: PLAN.park.z - 13, len: 3.6 },
  climbing: { x: PLAN.park.x - 6, z: PLAN.park.z - 4, r: 1.9 },
  benches: [{ x: PLAN.park.x - 16, z: PLAN.park.z + 14, th: 0 }, { x: PLAN.park.x + 8, z: PLAN.park.z + 14, th: 0 }],
  trees: [{ x: PLAN.park.x0 + 5, z: PLAN.park.z0 + 5 }, { x: PLAN.park.x1 - 5, z: PLAN.park.z0 + 5 }],
  sign: { x: PLAN.park.x1 - 2, z: PLAN.park.z + 18, ry: Math.PI / 2 }
};
/* cafe seating on the Build forecourt (Build -128,150 facing south street) */
export const CAFE = {
  tables: [-142, -136, -120, -114].map((x) => ({ x, z: 168.5 })),
  chairsPerTable: 3,
  planters: [-145.4, -132, -124, -110.6].map((x) => ({ x, z: 168.5 }))
};
export const DIRECTION_SIGNS = [
  { x: PLAN.westX - 8.2, z: -152, ry: Math.PI / 2, lines: ['Studio ↓', 'Build ↓', 'Park ←'] },
  { x: PLAN.eastX + 8.2, z: 158, ry: -Math.PI / 2, lines: ['Contact ↑', 'Helipad →', 'Beach →'] },
  { x: PLAN.westX - 8.2, z: 162, ry: Math.PI / 2, lines: ['Build ←', 'Approval →', 'Home ←'] }
];
export const STREET_PLATES = [
  { x: PLAN.westX - 8.2, z: -158, ry: Math.PI / 2, name: 'West Boulevard' },
  { x: PLAN.eastX + 8.2, z: -158, ry: -Math.PI / 2, name: 'East Boulevard' },
  { x: PLAN.westX - 8.2, z: 172, ry: Math.PI / 2, name: 'Build Street' },
  { x: PLAN.eastX + 8.2, z: 172, ry: -Math.PI / 2, name: 'Build Street' },
  { x: PLAN.westX - 8.2, z: -47, ry: Math.PI / 2, name: 'Understand Street' },
  { x: PLAN.eastX + 8.2, z: 63, ry: -Math.PI / 2, name: 'Sample Street' }
];
export const DUSTBINS = [];
for (const bx of [PLAN.westX, PLAN.eastX]) [-140, -80, -10, 55, 120, 160].forEach((z, i) => {
  const sd = i % 2 === 0 ? 1 : -1;
  DUSTBINS.push({ arm: bx < 0 ? 'west' : 'east', along: z, across: sd * 7.4, x: bx + sd * 7.4, z });
});
export const PED_SIGNALS = [];
for (const bx of [PLAN.westX, PLAN.eastX]) for (const jz of [-40, 70]) for (const sd of [-1, 1]) {
  PED_SIGNALS.push({ arm: bx < 0 ? 'west' : 'east', along: jz + sd * 13.5, across: sd * 7.6,
    x: bx + sd * 7.6, z: jz + sd * 13.5, ry: sd > 0 ? -Math.PI / 2 : Math.PI / 2 });
}
export const ATM = { x: PLAN.eastX + 8.6, z: 30, ry: -Math.PI / 2 };
export const VENDING = [
  { x: PLAN.eastX + 8.6, z: 32.4, ry: -Math.PI / 2 },
  { x: PLAN.westX - 8.6, z: -104, ry: Math.PI / 2 }
];
export const POST_BOX = { x: PLAN.westX - 8.2, z: 28 };
export const PETROL = null;
export const LAMP_HEADS = lampSpots().map(([x, z, ry]) => ({
  x: x + Math.cos(ry) * 2.1, z: z - Math.sin(ry) * 2.1, y: 9.04
}));
export const CITYLIFE_FEATURES = {
  busShelters: BUS_SHELTERS.length, busShelterBenches: BUS_SHELTERS.length,
  park: { playAreas: 1, slides: 1, swings: PARK.swings.seats, seesaws: 1, climbingFrames: 1,
    joggingTracks: 1, trackLanes: PARK.track.lanes, benches: PARK.benches.length, trees: PARK.trees.length },
  cafe: { tables: CAFE.tables.length, chairs: CAFE.tables.length * CAFE.chairsPerTable,
    umbrellas: 0, planters: CAFE.planters.length },
  directionSigns: DIRECTION_SIGNS.length, streetPlates: STREET_PLATES.length,
  dustbins: DUSTBINS.length, atm: 1, vendingMachines: VENDING.length, postBoxes: 1,
  petrol: null, pedSignals: PED_SIGNALS.length, lampGlows: LAMP_HEADS.length,
  seatsRegistered: BUS_SHELTERS.length * 2 + PARK.benches.length * 2 + CAFE.tables.length * CAFE.chairsPerTable
};
export const CITYLIFE_POINTS = [
  ...BUS_SHELTERS, PARK.swings, PARK.slide, PARK.seesaw, PARK.climbing, PARK.sign,
  ...PARK.benches, ...PARK.trees, ...CAFE.tables, ...CAFE.planters,
  ...DIRECTION_SIGNS, ...STREET_PLATES, ...DUSTBINS, ...PED_SIGNALS,
  ATM, ...VENDING, POST_BOX
].map((p) => ({ x: p.x, z: p.z }));
