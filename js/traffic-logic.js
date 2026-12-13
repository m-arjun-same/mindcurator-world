/* Mind Curator World — traffic logic, pure and testable in Node (after Slop New York's signal timing and
   IDM car-following, adapted to our left-hand roundabout: three arms, one green at a time). */

export const ARMS = ['S', 'E', 'W'];
const ARM_ANGLE = { S: 0, W: Math.PI / 2, N: Math.PI, E: Math.PI * 1.5 };   // on the ring, growing clockwise
const ARM_F = { S: (a, c) => [-c, a], E: (a, c) => [a, c], W: (a, c) => [-a, -c] };   // (along, across); across + = entry lane
export const RING_R = 19.7, LANE_C = 2.95, STOP_A = 36;

/* one arm green at a time: green 9 s, amber 2.5 s, all-red 1.5 s, then the next arm */
export const SLOT = 13, GREEN = 9, AMBER = 2.5;
export function signalState(t, arm) {
  const i = ARMS.indexOf(arm), cyc = SLOT * ARMS.length;
  const lt = ((t % cyc) + cyc) % cyc, slot = Math.floor(lt / SLOT), ph = lt - slot * SLOT;
  const phase = slot !== i ? 'red' : ph < GREEN ? 'green' : ph < GREEN + AMBER ? 'amber' : 'red';
  return { phase, ped: phase === 'red', left: phase === 'green' ? GREEN - ph : phase === 'amber' ? GREEN + AMBER - ph : 0 };
}

/* IDM car-following (Slop NY's numbers, gentler): free acceleration towards v0, braking for a leader */
export function idm(v, v0, gap, dv) {
  const a = 2.0, b = 3.0, T = 1.1, s0 = 2.2;
  let acc = a * (1 - Math.pow(Math.max(v, 0) / Math.max(v0, 0.1), 4));
  if (gap != null && gap < 90) {
    const sStar = s0 + Math.max(0, v * T + v * dv / (2 * Math.sqrt(a * b)));
    acc -= a * Math.pow(sStar / Math.max(gap, 0.4), 2);
  }
  return Math.max(-6.5, Math.min(2.2, acc));
}

/* a closed driving loop: down the entry lane of one arm, clockwise round the island, out of another arm,
   a U-turn at the far end, and the same back again. Points carry a speed limit; stops are where the
   signals hold the car (one per leg). */
export function buildLoop(from, to) {
  const pts = [], stops = [];
  const push = (x, z, lim) => { const p = pts[pts.length - 1]; if (!p || Math.hypot(x - p.x, z - p.z) > 0.4) pts.push({ x, z, lim }); };
  const ringPt = (th) => [-RING_R * Math.sin(th), RING_R * Math.cos(th)];
  const leg = (aFrom, aTo) => {
    const fFrom = ARM_F[aFrom], fTo = ARM_F[aTo];
    stops.push({ arm: aFrom, x: fFrom(STOP_A, LANE_C)[0], z: fFrom(STOP_A, LANE_C)[1] });
    for (let a = 318; a >= 34; a -= 8) { const p = fFrom(a, LANE_C); push(p[0], p[1], 11); }
    const thE = ARM_ANGLE[aFrom] + Math.asin(LANE_C / RING_R);
    { const p0 = fFrom(34, LANE_C), p2 = ringPt(thE), p1 = fFrom(24, LANE_C + 1.2);
      for (let i = 1; i <= 6; i++) { const t = i / 6, u = 1 - t;
        push(u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1], 7.5); } }
    let thX = ARM_ANGLE[aTo] - Math.asin(LANE_C / RING_R);
    while (thX < thE + 0.45) thX += Math.PI * 2;
    const nArc = Math.max(6, Math.round((thX - thE) / 0.09));
    for (let i = 1; i <= nArc; i++) { const p = ringPt(thE + (thX - thE) * i / nArc); push(p[0], p[1], 7.5); }
    { const p0 = ringPt(thX), p2 = fTo(34, -LANE_C), p1 = fTo(24, -LANE_C - 1.2);
      for (let i = 1; i <= 6; i++) { const t = i / 6, u = 1 - t;
        push(u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1], 8); } }
    for (let a = 42; a <= 318; a += 8) { const p = fTo(a, -LANE_C); push(p[0], p[1], 11); }
    for (let i = 1; i <= 8; i++) { const ang = Math.PI * i / 8;   // U-turn at the far end, outbound lane to entry lane
      const p = fTo(318 + Math.sin(ang) * LANE_C, -Math.cos(ang) * LANE_C); push(p[0], p[1], 4); }
  };
  leg(from, to); leg(to, from);
  let total = 0; const cum = [0];
  for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; total += Math.hypot(b.x - a.x, b.z - a.z); cum.push(total); }
  for (const st of stops) { let best = 1e9; pts.forEach((p, i) => { const d = (p.x - st.x) ** 2 + (p.z - st.z) ** 2; if (d < best) { best = d; st.s = cum[i]; } }); }
  return { pts, cum, total, stops, from, to };
}

export function samplePath(path, s) {
  const { pts, cum, total } = path;
  let ss = ((s % total) + total) % total, i = 0;
  while (i < pts.length - 1 && cum[i + 1] < ss) i++;
  const a = pts[i], b = pts[(i + 1) % pts.length], seg = Math.max(cum[i + 1] - cum[i], 1e-6), t = Math.min(1, (ss - cum[i]) / seg);
  const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
  return { x: a.x + dx * t, z: a.z + dz * t, tx: dx / l, tz: dz / l, lim: Math.min(a.lim, b.lim) };
}

/* the next signal stop ahead along the loop: { d, arm }, or null when none is near */
export function distToStop(path, s) {
  const ss = ((s % path.total) + path.total) % path.total; let out = null;
  for (const st of path.stops) { let d = st.s - ss; if (d < -6) d += path.total;
    if (d > -6 && d < 60 && (!out || d < out.d)) out = { d, arm: st.arm }; }
  return out;
}
