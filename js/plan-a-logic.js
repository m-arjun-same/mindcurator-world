/* MindCurator World v224 — Plan A Waterfront Boulevard core map (pure, Node-testable).
   North = -z, east = +x. Two N-S boulevards + E-W streets, NO roundabout.
   Journey loop: south down the west boulevard (Studio..Papers), west to Build on the
   south street, east along it, north up the east boulevard (Approval..Contact).
   Nature (lake/river/beach/sea) relocation is v225; this file is the core only. */
export const PLAN = {
  half: 6.5,                       /* carriageway half-width, as before */
  westX: -40, eastX: 55, zMin: -190, zMax: 190,
  /* E-W streets: z, x extent. The three northern streets T-join the boulevards
     (they do not cut the landmark plots); the south street runs to Build (west)
     and the helipad (east). */
  ew: [
    { z: -165, x0: -46.5, x1: 61.5, name: 'River Street' },
    { z: -40, x0: -46.5, x1: 61.5, name: 'Understand Street' },
    { z: 70, x0: -46.5, x1: 61.5, name: 'Sample Street' },
    { z: 180, x0: -165, x1: 160, name: 'Build Street' }
  ],
  /* narrow home lane in the plot gap between Free Sample and Quote, to Home/Park */
  homeLane: { z: 43, x0: -212, x1: -46.5, half: 2.6 },
  studio: { x: -80, z: -125, rot: Math.PI / 2 },   /* curved mall facing east to the west boulevard */
  home: { x: -205, z: 35 },
  pad: { x: 145, z: 165 },
  park: { x: -140, z: 0, x0: -175, x1: -105, z0: -42, z1: 38 },
  start: { x: -43.25, z: -150, th: 0 }             /* on the west boulevard, heading south to Studio bay */
};
export const ROADS_PLAN = [
  { id: 'west', name: 'West Boulevard', x0: PLAN.westX - PLAN.half, x1: PLAN.westX + PLAN.half, z0: PLAN.zMin, z1: PLAN.zMax },
  { id: 'east', name: 'East Boulevard', x0: PLAN.eastX - PLAN.half, x1: PLAN.eastX + PLAN.half, z0: PLAN.zMin, z1: PLAN.zMax },
  ...PLAN.ew.map((s, i) => ({ id: 'ew' + i, name: s.name, x0: s.x0, x1: s.x1, z0: s.z - PLAN.half, z1: s.z + PLAN.half })),
  { id: 'home-lane', name: 'Home Lane', x0: PLAN.homeLane.x0, x1: PLAN.homeLane.x1, z0: PLAN.homeLane.z - PLAN.homeLane.half, z1: PLAN.homeLane.z + PLAN.homeLane.half }
];
const sdBox = (px, pz, cx, cz, hx, hz) => {
  const dx = Math.abs(px - cx) - hx, dz = Math.abs(pz - cz) - hz;
  return Math.min(Math.max(dx, dz), 0) + Math.hypot(Math.max(dx, 0), Math.max(dz, 0));
};
/* signed distance to Plan A carriageway (negative = on it) */
export function planRoadSD(x, z) {
  let d = 1e9;
  for (const r of ROADS_PLAN) d = Math.min(d, sdBox(x, z, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, (r.x1 - r.x0) / 2, (r.z1 - r.z0) / 2));
  return d;
}
export const onPlanCarriageway = (x, z, m = 0) => planRoadSD(x, z) < m;

/* Stops in journey order. x,z = parking bay ON the carriageway by the landmark kerb;
   th = bay heading (direction of journey travel); lm = building centre + rotation
   (local +z faces the street); w,d = grown plot (w along street, d depth).
   Centres are the Plan A sample coords adjusted only where the real plot widths
   would overlap a neighbour/street (Go-Live/Handover/Packages east column, Studio
   mall footprint west). arm/along kept as labels for legacy readers: arm = side. */
function stop(id, name, step, side, bay, th, lm, rot, w0, d0, grow, o) {
  const w = Math.round(w0 * grow * 10) / 10, d = Math.round(d0 * grow * 10) / 10;
  return Object.assign({ id, name, step, arm: side, along: Math.abs(bay[1]), lat: 4.9,
    x: bay[0], z: bay[1], th, w, d, grow, lm: { x: lm[0], z: lm[1], rot } }, o || {});
}
const WB = PLAN.westX - 4.9, EB = PLAN.eastX + 4.9;   /* bay lines by the landmark kerbs */
export const PLAN_STOPS = [
  { id: 'studio', name: 'Studio', step: -1, arm: 'W', along: 125, lat: 4.9, x: WB, z: -125, th: 0,
    w: 68, d: 42, grow: 1, lm: { x: PLAN.studio.x, z: PLAN.studio.z, rot: PLAN.studio.rot }, quiet: true },
  stop('understand', 'Understand', 0, 'W', [WB, -55], 0, [-72, -55], Math.PI / 2, 34, 26, 1.2),
  stop('free-sample', 'Free Sample', 1, 'W', [WB, 15], 0, [-72, 15], Math.PI / 2, 36, 26, 1.2),
  stop('quote', 'Quote', 2, 'W', [WB, 75], 0, [-74, 75], Math.PI / 2, 44, 30, 1.16),
  stop('papers', 'Papers', 'papers', 'W', [WB, 135], 0, [-68, 135], Math.PI / 2, 32, 20, 1.28),
  stop('build', 'Build', 3, 'S', [-128, 175.1], -Math.PI / 2, [-128, 150], 0, 36, 26, 1.2),
  stop('approval', 'Approval', 4, 'E', [EB, 146], Math.PI, [92, 146], -Math.PI / 2, 40, 16, 1.05),
  stop('showroom', 'Showroom', 'showroom', 'E', [EB, 96], Math.PI, [88, 96], -Math.PI / 2, 48, 22, 1.05),
  stop('packages', 'Packages', 'packages', 'E', [EB, 44], Math.PI, [92, 44], -Math.PI / 2, 42, 30, 1),
  stop('go-live', 'Go-Live', 5, 'E', [EB, -14], Math.PI, [108, -14], -Math.PI / 2, 74, 74, 0.9),
  stop('handover', 'Handover', 6, 'E', [EB, -78], Math.PI, [92, -78], -Math.PI / 2, 52, 30, 1),
  stop('after-care', 'After-Care', 7, 'E', [EB, -128], Math.PI, [90, -128], -Math.PI / 2, 42, 28, 1),
  stop('contact', 'Contact', 'contact', 'E', [EB, -168], Math.PI, [86, -168], -Math.PI / 2, 26, 20, 1.1)
];
/* world footprint half-extents of a stop's plot */
export function plotHalf(s) {
  const c = Math.abs(Math.cos(s.lm.rot)), sn = Math.abs(Math.sin(s.lm.rot));
  return { hx: (s.w * c + s.d * sn) / 2, hz: (s.w * sn + s.d * c) / 2 };
}

/* ---------- drivable route graph: directed lanes (right-hand loop) ----------
   West boulevard southbound lane x=-43.25, northbound -36.75; east boulevard
   northbound 58.25, southbound 51.75; E-W eastbound z+3.25, westbound z-3.25.
   Bays sit in the parking line beside the journey lane. */
const LANES = [];
function lane(id, x0, z0, x1, z1) { LANES.push({ id, x0, z0, x1, z1 }); }
lane('wS', -43.25, -190, -43.25, 183.25); lane('wN', -36.75, 183.25, -36.75, -190);
lane('eN', 58.25, 183.25, 58.25, -190); lane('eS', 51.75, -190, 51.75, 183.25);
for (const s of PLAN.ew) {
  const x0 = Math.max(s.x0 + 3.25, -158), x1 = Math.min(s.x1 - 3.25, 153);
  lane('ewE' + s.z, x0, s.z + 3.25, x1, s.z + 3.25);
  lane('ewW' + s.z, x1, s.z - 3.25, x0, s.z - 3.25);
}
lane('homeE', -208, PLAN.homeLane.z + 1.3, -43.25, PLAN.homeLane.z + 1.3);
lane('homeW', -36.75, PLAN.homeLane.z - 1.3, -208, PLAN.homeLane.z - 1.3);
export { LANES as PLAN_LANES };

function buildGraph() {
  const nodes = [], edges = [];
  const add = (x, z, laneId) => { nodes.push({ x, z, laneId }); edges.push([]); return nodes.length - 1; };
  const segPt = (L, t) => [L.x0 + (L.x1 - L.x0) * t, L.z0 + (L.z1 - L.z0) * t];
  /* nodes where lanes cross or touch (within 7 m: a turn), plus lane ends */
  const laneNodes = LANES.map(() => []);
  LANES.forEach((L, li) => {
    const ts = new Set([0, 1]);
    LANES.forEach((M, mi) => {
      if (mi === li) return;
      /* sample M: find closest approach to L */
      for (let i = 0; i <= 40; i++) {
        const [mx, mz] = segPt(M, i / 40);
        const dx = L.x1 - L.x0, dz = L.z1 - L.z0, len2 = dx * dx + dz * dz;
        let t = len2 ? ((mx - L.x0) * dx + (mz - L.z0) * dz) / len2 : 0;
        t = Math.max(0, Math.min(1, t));
        const [lx, lz] = segPt(L, t);
        if (Math.hypot(mx - lx, mz - lz) < 7.5) ts.add(Math.round(t * 200) / 200);
      }
    });
    /* bay projections on this lane */
    for (const s of PLAN_STOPS) {
      const dx = L.x1 - L.x0, dz = L.z1 - L.z0, len2 = dx * dx + dz * dz;
      let t = len2 ? ((s.x - L.x0) * dx + (s.z - L.z0) * dz) / len2 : 0;
      if (t > 0 && t < 1) { const [lx, lz] = segPt(L, t); if (Math.hypot(s.x - lx, s.z - lz) < 3) ts.add(Math.round(t * 200) / 200); }
    }
    const sorted = [...ts].sort((a, b) => a - b);
    for (const t of sorted) { const [x, z] = segPt(L, t); laneNodes[li].push(add(x, z, L.id)); }
    for (let i = 0; i + 1 < laneNodes[li].length; i++) {
      const a = laneNodes[li][i], b = laneNodes[li][i + 1];
      edges[a].push({ to: b, w: Math.hypot(nodes[b].x - nodes[a].x, nodes[b].z - nodes[a].z) });
    }
  });
  /* turn edges between nodes of different lanes within 7.5 m (the junction box) */
  for (let i = 0; i < nodes.length; i++) for (let j = 0; j < nodes.length; j++) {
    if (i === j || nodes[i].laneId === nodes[j].laneId) continue;
    const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].z - nodes[j].z);
    if (d < 7.5) edges[i].push({ to: j, w: d + 1.5 });
  }
  return { nodes, edges };
}
const GRAPH = buildGraph();
function nearestNode(x, z, lanePref) {
  let best = -1, bd = 1e18;
  GRAPH.nodes.forEach((n, i) => {
    let d = Math.hypot(n.x - x, n.z - z);
    if (lanePref && n.laneId !== lanePref) d += 4;
    if (d < bd) { bd = d; best = i; }
  });
  return best;
}
/* route from (x,z) to a stop's bay: array of [x,z] points, all on carriageway.
   The final approach runs along the journey lane then into the bay. */
export function routePoints(stop, x, z) {
  const src = nearestNode(x, z), dst = nearestNode(stop.x, stop.z);
  const N = GRAPH.nodes.length, dist = new Array(N).fill(1e18), prev = new Array(N).fill(-1), done = new Array(N).fill(false);
  dist[src] = 0;
  for (;;) {
    let u = -1, bd = 1e18;
    for (let i = 0; i < N; i++) if (!done[i] && dist[i] < bd) { bd = dist[i]; u = i; }
    if (u < 0 || u === dst) break;
    done[u] = true;
    for (const e of GRAPH.edges[u]) if (dist[u] + e.w < dist[e.to]) { dist[e.to] = dist[u] + e.w; prev[e.to] = u; }
  }
  const path = [];
  for (let u = dst; u >= 0; u = prev[u]) { path.push([GRAPH.nodes[u].x, GRAPH.nodes[u].z]); if (u === src) break; }
  path.reverse();
  const pts = [[x, z], ...path, [stop.x, stop.z]];
  /* drop near-duplicates */
  return pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.4);
}
/* journey leg i -> i+1 (bay to bay), for QA / auto tour */
export const journeyLeg = (i) => routePoints(PLAN_STOPS[i + 1], PLAN_STOPS[i].x, PLAN_STOPS[i].z);

/* lamp columns: alternating footpaths along both boulevards + south street,
   clear of junctions. [x,z,ry] ry = arm direction over the carriageway. */
export function lampSpots() {
  const out = [];
  for (let z = -182; z <= 172; z += 34) {
    out.push([PLAN.westX - 7.6, z, 0], [PLAN.westX + 7.6, z + 17, Math.PI]);
    out.push([PLAN.eastX + 7.6, z, Math.PI], [PLAN.eastX - 7.6, z + 17, 0]);
  }
  for (let x = -150; x <= 145; x += 34) out.push([x, 180 - 7.6, -Math.PI / 2], [x + 17, 180 + 7.6, Math.PI / 2]);
  return out.filter(([x, z]) => planRoadSD(x, z) > 0.8 && !PLAN.ew.some((s) => Math.abs(z - s.z) < 9 && Math.abs(x - PLAN.westX) > 20 && Math.abs(x - PLAN.eastX) > 20 && z !== 180 - 7.6 && z !== 180 + 7.6));
}
/* zebra crossings: across boulevards just clear of each E-W junction, and across
   E-W streets between the boulevards. [x,z,alongX] centre + orientation. */
export function crossings() {
  const out = [];
  for (const s of PLAN.ew) for (const bx of [PLAN.westX, PLAN.eastX]) for (const dz of [-11, 11])
    if (s.z + dz > PLAN.zMin + 4 && s.z + dz < PLAN.zMax - 4) out.push([bx, s.z + dz, false]);
  for (const s of PLAN.ew.slice(0, 3)) out.push([7.5, s.z, true]);
  return out;
}
