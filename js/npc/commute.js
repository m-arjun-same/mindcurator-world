/* Mind Curator World — the walk between home and work. When someone's hour comes (js/npc/days.js) and he is near enough
   to see it, they are on the pavement: out of the door of the Residences, along to opposite the Build building, over the
   road and in at the cafe door; the other way in the evening. Where they are on the way is read from the clock, so anyone
   met half way is half way. Far from him nobody is drawn: the clock alone moves them. No mind is asked anything. */
import * as THREE from 'three';
import { CANCEL } from './people.js';
import { roadSD } from '../city.js';
import { days, FLATS } from './days.js';
import { FL, FLS, B } from '../flats.js';
import { team } from '../team.js';
import { tags } from './tags.js';

const V = THREE.Vector3, SEE = 95, GONE = 130;

export function createCommute(env, { people, player, places, solids, life }) {
  const G = new THREE.Group(); G.userData.ghost = true; env.scene.add(G);
  const live = {}; let pathMain = null, path = null, len = 0, scan = 0, walked = 0;
  /* from a door out to the kerb: the last point still on the pavement, and the first on the road */
  const kerb = (p, dx, dz) => { let x = p.x, z = p.z; for (let i = 0; i < 160 && roadSD(x, z) > 0.9; i++) { x += dx * 0.25; z += dz * 0.25; } let rx = x, rz = z; for (let i = 0; i < 12 && roadSD(rx, rz) > -0.5; i++) { rx += dx * 0.25; rz += dz * 0.25; } return [[x, 0.15, z], [rx, 0.02, rz]]; };
  function way() { const b = places.list.find((p) => p.id === 'build'); if (!b || !b.inner || !FL.world || !FL.group) return null;
    const h = b.inner.host; h.updateWorldMatrix(true, false); const bd = h.localToWorld(new V(-1.39, 0, 5.2)), bo = h.localToWorld(new V(-1.39, 0, 9.2)), bl = Math.hypot(bo.x - bd.x, bo.z - bd.z), bx = (bo.x - bd.x) / bl, bz = (bo.z - bd.z) / bl;
    const fd = FL.world(0, 0, B.Z + 1.3), fo = FL.world(0, 0, B.Z + 5.3), fx = (fo.x - fd.x) / 4, fz = (fo.z - fd.z) / 4;
    const kf = kerb(fd, fx, fz), kb = kerb(bd, bx, bz);
    /* along the pavement on the flats' side to opposite the cafe door, then straight over */
    const ax = Math.abs(fx) > 0.5, opp = ax ? [kf[0][0], 0.15, kb[0][2]] : [kb[0][0], 0.15, kf[0][2]], oppR = ax ? [kf[1][0], 0.02, kb[1][2]] : [kb[1][0], 0.02, kf[1][2]];
    const pts = [[fd.x, 0.15, fd.z], kf[0], opp, oppR, kb[1], kb[0], [bd.x, 0.15, bd.z]]; let L = 0; const cum = [0]; for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]); cum.push(L); }
    return { pts, cum, L }; }
  /* those who work further off (or just go into town): the stretch that can be seen from home, out of the door, to the kerb and away along the pavement towards where they are going */
  const FAR_K = 0.35, fars = {};
  function wayFar(who) { if (fars[who.name]) return fars[who.name]; const F = FLS[who.blk || 0]; if (!F || !F.world) return null;
    const fd = F.world(0, 0, B.Z + 1.3), fo = F.world(0, 0, B.Z + 5.3), fx = (fo.x - fd.x) / 4, fz = (fo.z - fd.z) / 4, kf = kerb(fd, fx, fz)[0];
    const d = places.list.find((q) => q.id === who.out[0][2]), c = d && d.box ? { x: (d.box.x0 + d.box.x1) / 2, z: (d.box.z0 + d.box.z1) / 2 } : null;
    let s = c && c.x === c.x ? ((c.x - kf[0]) * -fz + (c.z - kf[2]) * fx >= 0 ? 1 : -1) : (who.flat % 2 ? 1 : -1), tx = -fz * s, tz = fx * s, x = kf[0], z = kf[2], n = 0;
    for (; n < 110; n++) { const nx = x + tx * 0.5, nz = z + tz * 0.5; if (roadSD(nx, nz) < 0.9 || solids.blocked(nx, nz, 0.3)) break; x = nx; z = nz; }
    if (n < 30) { s = -s; tx = -tx; tz = -tz; x = kf[0]; z = kf[2]; for (n = 0; n < 110; n++) { const nx = x + tx * 0.5, nz = z + tz * 0.5; if (roadSD(nx, nz) < 0.9 || solids.blocked(nx, nz, 0.3)) break; x = nx; z = nz; } }
    const pts = [[fd.x, 0.15, fd.z], kf, [x, 0.15, z]]; let L = 0; const cum = [0]; for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]); cum.push(L); }
    return (fars[who.name] = { pts, cum, L }); }
  const at = (k, path0) => { const path = path0 || pathMain; const d = k * path.L; let i = 1; while (i < path.pts.length - 1 && path.cum[i] < d) i++; const a = path.pts[i - 1], b = path.pts[i], f = (d - path.cum[i - 1]) / Math.max(1e-6, path.cum[i] - path.cum[i - 1]); return { i, p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f] }; };
  const run = (f) => f().catch((e) => { if (e !== CANCEL) console.error(e); });
  const drop = (name) => { const w = live[name]; if (!w) return; delete live[name]; w.dead = true; if (w.P) w.P.dispose(); };

  return {
    get path() { return path || (path = pathMain = way()); }, wayFar, get walked() { return walked; }, live,
    /* where on the way someone is just now: { x, z } in the world, or null if they are not walking */
    where(name) { const a = days.at(name); if (!path || (a.s !== 'going' && a.s !== 'coming')) return null; const q = at(a.s === 'going' ? a.k : 1 - a.k).p; return { x: q[0], z: q[2] }; },
    update(dt) { for (const n in live) { const P = live[n].P; if (!P) continue; P.tick(dt); tags.at(n, P.pos.x, P.pos.y + (P.height || 1.72) + 0.07, P.pos.z, { where: live[n].far ? (live[n].s === 'going' ? 'on the way out from home' : 'walking home to ' + (live[n].blk ? 'Curator Court' : 'the Residences')) : live[n].s === 'going' ? 'walking to the Build building' : 'walking home to the Residences' }); }
      scan -= dt; if (scan > 0) return; scan = 0.5; if (!path && !(path = pathMain = way())) return;
      const day = window.MCW && MCW.day, perHour = day && day.hour >= 6.5 && day.hour < 19 ? 60 : 20;
      for (const n in FLATS) { const who = FLATS[n], name = who.name, a = days.at(name), far = !!who.far, off = ((who.flat * 5 + (who.blk || 0) * 3) % 8) * 0.07, kf = a.s === 'going' ? a.k - off : 1 - a.k - off   /* neighbours do not all leave on the same stroke */, on = !a.o ? false : (far ? (kf > 0 && kf < FAR_K) : (a.s === 'going' || a.s === 'coming')) && !team.has(name) && !(life.company.who && life.company.who.name === name), w = live[name];
        if (!on) { if (w) drop(name); continue; }
        const path = far ? wayFar(who) : pathMain; if (!path) continue; const kn = (x) => far ? Math.min(1, Math.max(0, ((x.s === 'going' ? x.k : 1 - x.k) - off) / FAR_K)) : (x.s === 'going' ? x.k : 1 - x.k);
        const k = kn(a), q = at(k, path), d = Math.hypot(q.p[0] - player.w.x, q.p[2] - player.w.z);
        if (w) { if (d > GONE || w.s !== a.s) drop(name); continue; }
        if (d > SEE || k > 0.97 && a.s === 'going' || k < 0.03 && a.s === 'coming') continue;
        const me = live[name] = { s: a.s, P: null, dead: false, far, blk: who.blk };
        people.spawn({ model: who.model, host: G, height: who.height }).then((P) => { if (me.dead) { P.dispose(); return; } me.P = P; walked++;
          const a2 = days.at(name); if (a2.s !== me.s) { drop(name); return; } const k2 = kn(a2), q2 = at(k2, path), fwd = me.s === 'going';
          const rest = fwd ? path.pts.slice(q2.i) : path.pts.slice(0, q2.i).reverse(), left = (fwd ? 1 - k2 : k2) * path.L, secs = Math.max(4, (far ? (fwd ? FAR_K * (1 - k2) : FAR_K * k2) : 1 - a2.k) * 0.75 * perHour), nx = rest[0];
          P.place(q2.p[0], q2.p[1], q2.p[2], Math.atan2(nx[0] - q2.p[0], nx[2] - q2.p[2])); P.wall = (x, z) => solids.blocked(x, z, 0.25);
          run(async () => { await P.go(rest, Math.max(0.9, Math.min(1.9, left / secs))); drop(name); }); }).catch(() => { delete live[name]; }); } },
    dispose() { for (const n in live) drop(n); }
  };
}
