/* Mind Curator World — the places a person can walk round and into. Each place (the Studio, every landmark) is a patch of
   ground with its building on it. When someone comes near, its inside is built and the whole of it is read into a record of
   what is solid (vox.js); when they have gone, both are thrown away. One place is prepared at a time, so a phone only ever
   holds one interior. The controller on foot asks here for the floor under a point and whether a body fits there. */
import * as THREE from 'three';
import { roadSD } from './city.js?v=221roadclear1';
import { createVox } from './vox.js?v=221roadclear1';
import { fuse } from './env.js?v=221roadclear1';
import { natureGroundAt } from './nature-logic.js?v=221roadclear1';

const STEP = 0.36, DROP = 0.7, TALL = 1.72, NEAR = 30, FAR = 64;
const list = [], extra = [];
const base = (x, z) => { const n = natureGroundAt(x, z); return n != null ? n : roadSD(x, z) > 0 ? 0.15 : 0; };   /* v207: lake shore, bridge deck, beach */
const out = (p, x, z) => Math.hypot(Math.max(p.box.x0 - x, 0, x - p.box.x1), Math.max(p.box.z0 - z, 0, z - p.box.z1));
const at = (x, z) => { for (const p of list) if (x >= p.box.x0 && x < p.box.x1 && z >= p.box.z0 && z < p.box.z1) return p; return null; };

export const places = {
  list, STEP,
  /* p: { id, name, box:{x0,z0,x1,z1}, roots:[Object3D], yMax, inner?: { load: async () => it, host: Object3D }, seatsOut?: seats, onInner?(on), tick?(dt, who, onFoot) }
     it (an interior): { group, seats?: [[x, y, z, facing]] in the host's own metres (the seat's middle, and the way a sitter faces), tick?(dt, who, onFoot), dispose() } */
  add(p) { p.vox = null; p.it = null; p.loading = null; p.seats = []; p.things = []; p.seatsOut = p.seatsOut || []; p.want = false; list.push(p); return p; },
  at,
  /* prepare the place someone is at, drop the ones left behind. who: { x, y, z } */
  update(dt, who, onFoot) {
    let best = null, bd = 1e9;
    for (const p of list) { const d = out(p, who.x, who.z); p.d = d; if (d < (p.want ? FAR : NEAR) && d < bd) { bd = d; best = p; } }
    for (const p of list) {
      const on = p === best;
      if (on && !p.want) p.want = true;
      /* a plot whose building is still to come (js/landmarks.js) has nothing to read yet and no inside to fetch */
      if (on && !p.unbuilt && !p.asked) { p.asked = true; if (p.inner && !p.it && !p.loading) { p.loading = p.inner.load().then((it) => { p.loading = null; if (!p.want) { it.dispose(); return; } p.it = it; { const fs = []; it.group.traverse((o) => { if (o.userData.fuse) fs.push(o); }); for (const o of fs) { o.userData.fuse = false; fuse(o); } } p.inner.host.add(it.group); p.inner.host.updateWorldMatrix(true, true); p.seats = seatsOf(it.seats, p.inner.host); p.things = thingsOf((it.things || []).concat((it.seats && it.seats.things) || []), p.inner.host); if (p.vox) { p.vox.dispose(); p.vox = null; } if (p.onInner) p.onInner(true); }).catch((e) => { p.loading = null; p.failed = true; console.error(e); }); } }
      if (!on && p.want) { p.want = false; p.asked = false; if (p.vox) { p.vox.dispose(); p.vox = null; } if (p.it) { p.inner.host.remove(p.it.group); p.it.dispose(); p.it = null; p.seats = []; p.things = []; if (p.onInner) p.onInner(false); } }
      if (p.want && !p.loading && !p.unbuilt) { if (!p.vox) p.vox = createVox(p.roots, p.box, -0.5, p.yMax || 40); if (!p.vox.ready) p.vox.build(Math.max(onFoot ? 14 : 6, dt * 1000 * (onFoot ? 0.6 : 0.3))); }
      if (p.want && p.it && p.it.tick) p.it.tick(dt, who, onFoot);
      if (p.want && p.tick) p.tick(dt, who, onFoot, p);
    }
  },
  /* the floor to stand on at (x, z) for feet now at height y; NaN where there is none within a step (a wall, a drop, or a place still being read) */
  ground(x, z, y) {
    const b = base(x, z), p = at(x, z); if (p && p.unbuilt) return NaN; let g = b <= y + STEP && b >= y - DROP ? b : NaN;
    if (p) { if (!p.vox || !p.vox.ready) return NaN; const f = p.vox.floor(x, z, y - DROP, y + STEP); if (f === f && !(g > f)) g = f; }
    return g;
  },
  /* does anything stand in the way of a body whose feet are at height g here? low: also things between shin and knee */
  hit(x, z, g, low) { const p = at(x, z); if (p && p.unbuilt) return true; if (!p || !p.vox) return false; return p.vox.any(x, z, g + (low ? STEP + 0.1 : 0.72), g + TALL) || (low === 2 && p.vox.ledge(x, z, g + STEP, g + TALL)); },
  /* the underside of what is overhead, 0 under the sky */
  roof(x, z, y) { const p = at(x, z); return p && p.vox && p.vox.ready ? p.vox.roof(x, z, y + 1.95, 40) : 0; },
  solid(x, y, z) { const p = at(x, z); return !!(p && p.vox && p.vox.solid(x, y, z)); },
  ready(x, z) { const p = at(x, z); return !p || !!(p.vox && p.vox.ready); },
  /* seats that belong to no building (a park bench): out.js puts them here while they stand */
  extra,
  /* the nearest seat: { x, y, z, th } is where he stands in front of it, facing away from it, feet at y */
  seat(x, y, z, r = 1.25) { let best = null, bd = r; for (const p of [{ want: true, seats: [], seatsOut: extra }].concat(list)) { if (!p.want) continue; for (const s of p.seats.concat(p.seatsOut)) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd && Math.abs(s.y - y) < 0.5) { bd = d; best = s; } } } return best; },
  /* finish reading whatever is being prepared, at once (used by the checks) */
  get building() { return list.some((p) => p.unbuilt); },
  finish() { for (const p of list) if (p.want && !p.loading && !p.unbuilt) { if (!p.vox) p.vox = createVox(p.roots, p.box, -0.5, p.yMax || 40); p.vox.build(1e6); } },
  name(x, z) { const p = at(x, z); return p ? p.name : ''; }
};

/* seats are given in the host's own metres as [x, floor y, z, facing]; kept in world metres as the spot to stand in front of them */
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export function seatsOf(seats, host) {
  const res = []; host.updateWorldMatrix(true, false); host.getWorldQuaternion(_q); _e.setFromQuaternion(_q, 'YXZ');
  for (const s of (seats || [])) { _v.set(s[0] + Math.sin(s[3]) * 0.55, s[1], s[2] + Math.cos(s[3]) * 0.55); host.localToWorld(_v); res.push({ x: _v.x, y: _v.y, z: _v.z, th: s[3] + _e.y, drop: s[4] || 0, k: s[5] || 'seat' }); }   /* drop: how far a sitter sinks into it */
  return res;
}
/* things in a room a person could mean (a window, the counter, the television): given by an interior as [kind, x, floor y, z, words?]
   in the host's own metres; kept in the world's */
export function thingsOf(things, host) { const res = []; host.updateWorldMatrix(true, false); for (const s of (things || [])) { _v.set(s[1], s[2], s[3]); host.localToWorld(_v); res.push({ k: s[0], x: _v.x, y: _v.y, z: _v.z, what: s[4] || s[0] }); } return res; }
/* the world box of a w x d plot standing at (x, z) turned by rot (a multiple of a quarter turn), grown by m (mf at the street side) */
export function plotBox(x, z, w, d, rot, mf = 5.4, m = 4.6) {
  const c = Math.round(Math.cos(rot)), s = Math.round(Math.sin(rot)), pts = [[-w / 2 - m, -d / 2 - m], [w / 2 + m, d / 2 + mf]].map(([lx, lz]) => [x + lx * c + lz * s, z - lx * s + lz * c]);
  return { x0: Math.min(pts[0][0], pts[1][0]), x1: Math.max(pts[0][0], pts[1][0]), z0: Math.min(pts[0][1], pts[1][1]), z1: Math.max(pts[0][1], pts[1][1]) };
}
