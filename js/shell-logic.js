/* Mind Curator World — pure logic for the shell: the mode bar (Walk/Drive/Cycle/Fly), the top
   toolbar (time presets, teleport, mute, clean view) and the radar minimap (road names, nearest
   place, zoom). Adapted from Slop New York's HUD (mrdoob/slop-newyork, MIT): their mode bar,
   time-of-day pills, teleport menu and street-sign minimap, rebuilt for this world's layout.
   No DOM, no three.js: qa/shell.test.mjs runs this in Node. */
import { NATURE_DESTS, NATURE_POINTS, natureRoadSD } from './nature-logic.js?v=221roadclear1';
export { NATURE_POINTS };

export const MODES = [
  { id: 'walk', label: 'Walk', key: '1' },
  { id: 'drive', label: 'Drive', key: '2' },
  { id: 'cycle', label: 'Cycle', key: '3' },
  { id: 'fly', label: 'Fly', key: '4' }
];
export const HINTS = {
  walk: [['WASD', 'Move'], ['Shift', 'Run'], ['Space', 'Jump'], ['Drag', 'Orbit']],
  drive: [['W / S', 'Drive · Reverse'], ['A / D', 'Steer'], ['B', 'Horn'], ['Drag', 'Orbit']],
  cycle: [['W / S', 'Pedal · Brake'], ['A / D', 'Steer'], ['B', 'Bell'], ['Drag', 'Orbit']],
  moto: [['W / S', 'Throttle · Brake'], ['A / D', 'Steer'], ['B', 'Horn'], ['Drag', 'Orbit']],
  fly: [['WASD', 'Move'], ['Shift / C', 'Up · Down'], ['Q / E', 'Strafe'], ['A / D', 'Turn']]
};
/* which mode he is in, from the real state: a ride wins, then the car, else his feet (the
   client's skateboard is Walk). rideKind: 'bike' | 'moto' | 'heli' | null */
export function modeFor(rideKind, footActive) {
  if (rideKind === 'heli') return 'fly';
  if (rideKind === 'bike' || rideKind === 'moto') return 'cycle';
  return footActive ? 'walk' : 'drive';
}
export function keyMode(code) {
  const m = /^(?:Digit|Numpad)([1-4])$/.exec(code || '');
  return m ? MODES[+m[1] - 1].id : null;
}
/* may he switch to this mode from where he is? indoors (or in a lift) only Walk answers */
export function canSwitch(mode, s) {
  if (s.seq) return { ok: false, reason: '' };
  if (s.lift && mode !== 'walk') return { ok: false, reason: 'Wait for the lift' };
  if (s.inside && mode !== 'walk') return { ok: false, reason: 'Go outside first' };
  if (s.air && mode !== 'fly') return { ok: false, reason: 'Land first' };
  return { ok: true, reason: '' };
}

/* ---------- the time presets (the toolbar pills); the day cycle keeps running from there ---------- */
export const TIMES = [
  { id: 'golden', label: 'Golden Hour', hour: 17.6 },
  { id: 'midday', label: 'Midday', hour: 13 },
  { id: 'blue', label: 'Blue Hour', hour: 19.35 },
  { id: 'night', label: 'Night', hour: 21.5 }
];
export function nearestTime(hour) {
  let best = TIMES[0], bd = 1e9;
  for (const t of TIMES) { const d = Math.abs(((hour - t.hour + 36) % 24) - 12); if (d < bd) { bd = d; best = t; } }
  return best;
}

/* ---------- our roads, named from the layout: the ring, the Studio forecourt avenue, and the
   three arms. sd(x,z) is the signed distance to the carriageway (negative = on it), the same
   shapes js/city.js builds; heading(x,z,face) is the direction of travel along it. ---------- */
const sdBox = (px, pz, cx, cz, hx, hz) => {
  const dx = Math.abs(px - cx) - hx, dz = Math.abs(pz - cz) - hz;
  return Math.min(Math.max(dx, dz), 0) + Math.hypot(Math.max(dx, 0), Math.max(dz, 0));
};
const along = (face, options) => options.reduce((a, b) =>
  Math.cos(a - face) > Math.cos(b - face) ? a : b);
export const ROADS = [
  { name: 'Ring Road', sd: (x, z) => { const r = Math.hypot(x, z); return Math.max(12 - r, r - 23); },
    heading: (x, z, face) => { const a = Math.atan2(z, x), t = Math.atan2(-Math.sin(a), Math.cos(a)); return along(face, [t, t + Math.PI]); } },
  { name: 'Studio Avenue', sd: (x, z) => sdBox(x, z, 0, -36.5, 4.6, 20.7),
    heading: (x, z, face) => along(face, [0, Math.PI]) },
  { name: 'Showroom Street', sd: (x, z) => sdBox(x, z, 210, 0, 190, 6.5),
    heading: (x, z, face) => along(face, [Math.PI / 2, -Math.PI / 2]) },
  { name: "Maker's Row", sd: (x, z) => sdBox(x, z, -210, 0, 190, 6.5),
    heading: (x, z, face) => along(face, [Math.PI / 2, -Math.PI / 2]) },
  { name: 'Launch Road', sd: (x, z) => sdBox(x, z, 0, 210, 6.5, 190),
    heading: (x, z, face) => along(face, [0, Math.PI]) },
  { name: 'Lake Loop', sd: (x, z) => natureRoadSD(x, z),
    heading: (x, z, face) => { const a = Math.atan2(x + 150, -(z + 170)); return along(face, [Math.PI / 2 - a, -Math.PI / 2 - a, Math.PI, 0]); } }
];
/* the road he is on (or nearest), and the nearest other road as the cross street */
export function roadAt(x, z) {
  const ranked = ROADS.map((r) => ({ name: r.name, sd: r.sd(x, z), road: r })).sort((a, b) => a.sd - b.sd);
  return { current: ranked[0], cross: ranked[1] && ranked[1].sd < 140 ? ranked[1] : null };
}
export function nearestPlace(places, x, z, maxD) {
  let best = null, bd = maxD == null ? 1e9 : maxD;
  for (const p of places) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = { place: p, d }; } }
  return best;
}

/* ---------- minimap zoom: close on foot, wider driving, widest flying; span is metres across ---------- */
export function zoomSpan(mode, speedKmh) {
  const v = Math.max(0, speedKmh || 0);
  if (mode === 'fly') return Math.min(900, 520 + v * 3);
  if (mode === 'drive') return Math.min(520, 260 + v * 2.2);
  if (mode === 'cycle') return Math.min(300, 190 + v * 1.4);
  return 150;
}
export function labelVisible(span, kind) {
  if (kind === 'road') return span <= 240;
  if (kind === 'place') return span <= 340;
  return true;
}

/* ---------- teleport destinations: every stop's parking bay for the car and the pavement in
   front of its landmark for him on foot, plus Home, the Helipad and the Roundabout ---------- */
export const HOME = { x: -58, z: -21.5 }, PAD = { x: 30, z: -40.5 };
/* nothing tall stands within 18 m of the helipad centre: rotor, takeoff and landing stay clear (Jai, v202) */
export const PAD_CLEAR = 18;
export function nearPad(x, z, r = PAD_CLEAR) { return Math.hypot(x - PAD.x, z - PAD.z) < r; }
export function destinations(stops) {
  const out = stops.map((s, i) => {
    let foot;
    if (s.id === 'studio' || !s.lm) foot = { x: 0, z: -63, th: Math.PI };
    else {
      const dx = s.lm.x - s.x, dz = s.lm.z - s.z, d = Math.hypot(dx, dz) || 1;
      foot = { x: s.x + dx / d * 3.6, z: s.z + dz / d * 3.6, th: Math.atan2(dx, dz) };
    }
    return { id: s.id, name: s.name, kind: 'stop', index: i, car: { x: s.x, z: s.z, th: s.th }, foot };
  });
  out.push({ id: 'home', name: 'Home', kind: 'extra', car: { x: -46, z: -4.9, th: -Math.PI / 2 }, foot: { x: -58, z: -12.5, th: Math.PI } });
  out.push({ id: 'helipad', name: 'Helipad', kind: 'extra', car: { x: 24, z: -30, th: Math.PI }, foot: { x: PAD.x - 8.5, z: PAD.z, th: Math.PI / 2 } });
  out.push({ id: 'roundabout', name: 'Roundabout', kind: 'extra', car: { x: 0, z: 17.5, th: Math.PI / 2 }, foot: { x: 17, z: 17, th: Math.atan2(-17, -17) } });
  for (const d of NATURE_DESTS) out.push(d);   /* v207 Lake / Beach / Bridge */
  return out;
}
/* the nearest point properly on the carriageway, for bringing the car to him or a map click.
   roadSD is js/city.js's signed distance (negative on the road). */
export function safeRoadPoint(x, z, roadSD) {
  if (roadSD(x, z) < -2.2) return { x, z };
  let best = null, bd = 1e9;
  for (let r = 2; r <= 40; r += 2) for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    if (roadSD(px, pz) < -2.2 && r < bd) { bd = r; best = { x: px, z: pz }; }
  }
  return best || { x, z };
}

/* ---------- mute + clean view: small persisted/toggled states ---------- */
export const MUTE_KEY = 'mcw.muted.v1';
export function readMuted(storage) {
  try { return !!(storage && storage.getItem(MUTE_KEY) === '1'); } catch (e) { return false; }
}
export function writeMuted(storage, on) {
  try { if (storage) storage.setItem(MUTE_KEY, on ? '1' : '0'); } catch (e) {}
  return !!on;
}
export function toggleClean(state) { return { clean: !(state && state.clean) }; }

/* ---------- quality tier from the GPU, not the core count (v193) ----------
   A laptop with 8 cores and integrated graphics was given the ultra tier (GTAO, 4096 shadows,
   DPR 2, 4k sky) and lagged, while his phone on low/mid ran well. Ultra is now only for a GPU
   known to carry it: discrete NVIDIA/AMD/Intel Arc, or Apple silicon. Integrated and unknown
   desktop GPUs start at mid; the frame-rate step-down still catches anything misjudged. */
export function gpuTier(name, o = {}) {
  const n = String(name || '');
  if (/swiftshader|llvmpipe|software|basic render/i.test(n)) return 0;
  if (o.mobile) return (o.mem >= 6 && o.cores >= 8) ? 1 : 0;
  if (/geforce|nvidia|quadro|radeon (rx|pro)|firepro|intel.*arc|apple m\d/i.test(n)) return 2;
  return 1;
}
