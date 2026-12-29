/* Mind Curator World — the walk between home and work. When someone's hour comes (js/npc/days.js) and he is near enough
   to see it, they are on the pavement: out of the door of the Residences, along to opposite the Build building, over the
   road and in at the cafe door; the other way in the evening. Where they are on the way is read from the clock, so anyone
   met half way is half way. Far from him nobody is drawn: the clock alone moves them. No mind is asked anything. */
import * as THREE from 'three';
import { CANCEL } from './people.js?v=221roadclear1';
import { roadSD } from '../city.js?v=221roadclear1';
import { days, FLATS } from './days.js?v=221roadclear1';
import { FL, FLS, B } from '../flats.js?v=221roadclear1';
import { team } from '../team.js?v=221roadclear1';
import { tags } from './tags.js?v=221roadclear1';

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
    /* along the pavement, a point every 2.5 m, each kept clear of lamps, trees and benches (as the street's own walkers do), on the side they are going if the pavement runs far enough that way */
    const tx = -fz, tz = fx, lane = (t) => { for (const lt of [3.6, 3.0, 4.2, 2.4, 5.0]) { const x = kf[0] + tx * t - fx * lt, z = kf[2] + tz * t - fz * lt; if (roadSD(x, z) > 0.9 && !solids.blocked(x, z, 0.45)) return [x, 0.15, z]; } return null; };
    const build = (sg) => { const o = []; let miss = 0; for (let t = 2.5; t <= 150 && miss < 2; t += 2.5) { const q = lane(sg * t); if (q) { o.push(q); miss = 0; } else miss++; } return o; };
    const pref = c && c.x === c.x ? ((c.x - kf[0]) * tx + (c.z - kf[2]) * tz >= 0 ? 1 : -1) : (who.flat % 2 ? 1 : -1), A = build(pref), Bk = build(-pref), run = A.length >= 22 || A.length >= Bk.length ? A : Bk;
    const pts = [[fd.x, 0.15, fd.z], lane(0) || kf].concat(run);
    let L = 0; const cum = [0]; for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]); cum.push(L); }
    return (fars[who.name] = { pts, cum, L }); }
  /* the last of the way to work: along the pavement in front of their building and in at its door (the doors as js/npc/at/<id>.js has them) */
  const DOOR = { studio: [3.0, 0.15, 13.2], understand: [-0.2, 0.15, -1.65], 'free-sample': [-0.65, 0.08, -0.15], quote: [0, 0.1, 3.8], papers: [-1.3, 0.28, 0.9], approval: [-8.4, 0.15, 2.6], showroom: [-11.6, 0.35, 4.4], packages: [15.2, 0.15, -10.5], 'go-live': [0, 0.15, 26], handover: [12.1, 0.1, 1.0], 'after-care': [-2.3, 0.15, 8.7], contact: [-0.9, 0.055, 3.2] };
  const HL = 55, AL = 30, works = {};
  function wayWork(who) { const id = who.out[0][2]; if (works[who.name] !== undefined) return works[who.name]; const D = DOOR[id], pl = places.list.find((q) => q.id === id), F = FLS[who.blk || 0]; if (!D || !F || !F.world) return (works[who.name] = null); if (!pl || !pl.inner || !pl.inner.host) return null;
    const h = pl.inner.host; h.updateWorldMatrix(true, false); const w = h.localToWorld(new V(D[0], 0, D[2])), home = F.world(0, 0, B.Z + 1.3); let best = null;
    for (const u of [[-1, 0], [1, 0], [0, 1], [0, -1]]) { const l = [u[1], -u[0]], a = w.x * u[0] + w.z * u[1], lat = w.x * l[0] + w.z * l[1]; if (a < 24 || Math.abs(lat) > 70) continue; if (!best || Math.abs(lat) < Math.abs(best.lat)) best = { u, l, a, lat }; }
    if (!best) return (works[who.name] = null); const { u, l, a, lat } = best, sg = lat < 0 ? -1 : 1, free = (x, z) => !solids.blocked(x, z, 0.35) && roadSD(x, z) > 0.6;
    const lane = (al) => { for (const lt of [10.7, 10.1, 11.3, 9.4, 12.2]) { const x = u[0] * al + l[0] * lt * sg, z = u[1] * al + l[1] * lt * sg; if (free(x, z)) return [x, 0.15, z]; } return null; };
    const clear = (p) => { const L = Math.hypot(w.x - p[0], w.z - p[2]); for (let d = 0.5; d < L - 1.6; d += 0.5) { const x = p[0] + (w.x - p[0]) * d / L, z = p[2] + (w.z - p[2]) * d / L; if (solids.blocked(x, z, 0.3)) return false; } return true; };
    let near = null; for (const o of [0, 2, -2, 4, -4, 6, -6, 8, -8]) { const p = lane(a + o); if (p && clear(p)) { near = p; near.al = a + o; break; } } if (!near) return (works[who.name] = null);
    const pts = [near, [w.x, D[1], w.z]]; const dir = [1, -1].map((s) => { const al = Math.max(31, near.al + s * 60), p = lane(al) || lane(al - 3) || lane(al + 3); return p ? { p, d: Math.hypot(p[0] - home.x, p[2] - home.z) } : null; }).filter(Boolean).sort((p, q) => p.d - q.d)[0];
    if (dir) pts.unshift(dir.p);
    let L = 0; const cum = [0]; for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]); cum.push(L); }
    return (works[who.name] = { pts, cum, L }); }
  const _pr = new V(), seen = (x, z) => { const c = env.camera; if (!c) return true; _pr.set(x, 1, z).project(c); return _pr.z < 1 && Math.abs(_pr.x) < 1.12 && Math.abs(_pr.y) < 1.4; };
  const atD = (dist, path) => at(Math.max(0, Math.min(1, dist / Math.max(1e-6, path.L))), path);
  /* those of the further buildings and of the town. Once someone is on the pavement they walk at a walker's pace and are let go only out of his sight or far off, never on the stroke of the clock. */
  function farScan(who, perHour) { const name = who.name, w = live[name];
    if (w) { if (!w.P) return; const d = Math.hypot(w.P.pos.x - player.w.x, w.P.pos.z - player.w.z), sn = seen(w.P.pos.x, w.P.pos.z); if (w.done) w.t += 0.5; if (d > 92 || (d > 62 && !sn) || (w.done && (!sn || d > 60 || w.t > 40))) drop(name); return; }
    const a = days.at(name); if (!a.o || (a.s !== 'going' && a.s !== 'coming') || team.has(name) || (life.company.who && life.company.who.name === name)) return;
    const off = ((who.flat * 5) % 12) / 12 * 0.62   /* neighbours do not all leave on the same stroke */, kc = a.s === 'going' ? a.k : 1 - a.k, kh = (kc - off) / FAR_K, kw = (kc - 0.65) / 0.33; let leg = '', path = null, dist = 0, door = false;
    if (kh > 0 && kh < 1) { path = wayFar(who); if (path) { leg = 'home'; dist = kh * Math.min(HL, path.L); door = kh < 0.12; } }
    else if (kw > 0 && kw < 1 && who.out[0][2] !== 'street') { path = wayWork(who); if (path) { leg = 'work'; dist = path.L - (1 - kw) * Math.min(AL, path.L); door = kw > 0.88; } }
    if (!leg) return; const q = atD(dist, path), d = Math.hypot(q.p[0] - player.w.x, q.p[2] - player.w.z); if (d > SEE || (!door && d < 48 && seen(q.p[0], q.p[2]))) return;
    const me = live[name] = { s: a.s, leg, P: null, dead: false, far: true, blk: who.blk, done: false, t: 0 };
    people.spawn({ model: who.model, host: G, height: who.height }).then((P) => { if (me.dead) { P.dispose(); return; } me.P = P; walked++;
      const fwd = me.s === 'going', rest = fwd ? path.pts.slice(q.i) : path.pts.slice(0, q.i).reverse(), nx = rest[0], ends = (leg === 'home') !== fwd   /* the walk ends at a door */;
      const left = fwd ? path.L - dist : dist, secs = (1 - kw) * 0.33 * 0.75 * perHour * 0.92, v = leg === 'work' && fwd ? Math.max(1.15, Math.min(1.9, left / Math.max(1, secs))) : 1.22 + (who.flat % 4) * 0.07;
      P.place(q.p[0], q.p[1], q.p[2], Math.atan2(nx[0] - q.p[0], nx[2] - q.p[2])); P.wall = (x, z) => solids.blocked(x, z, 0.25);
      run(async () => { await P.go(rest, v); if (ends) drop(name); else { me.done = true; P.loop = 'idle'; } }); }).catch(() => { delete live[name]; }); }
  const at = (k, path0) => { const path = path0 || pathMain; const d = k * path.L; let i = 1; while (i < path.pts.length - 1 && path.cum[i] < d) i++; const a = path.pts[i - 1], b = path.pts[i], f = (d - path.cum[i - 1]) / Math.max(1e-6, path.cum[i] - path.cum[i - 1]); return { i, p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f] }; };
  const run = (f) => f().catch((e) => { if (e !== CANCEL) console.error(e); });
  const drop = (name) => { const w = live[name]; if (!w) return; delete live[name]; w.dead = true; if (w.P) w.P.dispose(); };

  return {
    get path() { return path || (path = pathMain = way()); }, wayFar, get walked() { return walked; }, live, wayWork,
    /* where on the way someone is just now: { x, z } in the world, or null if they are not walking */
    where(name) { const a = days.at(name); if (!path || (a.s !== 'going' && a.s !== 'coming')) return null; const q = at(a.s === 'going' ? a.k : 1 - a.k).p; return { x: q[0], z: q[2] }; },
    update(dt) { for (const n in live) { const P = live[n].P; if (!P) continue; P.tick(dt); tags.at(n, P.pos.x, P.pos.y + (P.height || 1.72) + 0.07, P.pos.z, { where: live[n].far ? (live[n].leg === 'work' ? (live[n].s === 'going' ? 'on the way in to work' : 'on the way home from work') : live[n].s === 'going' ? 'on the way out from home' : 'walking home to ' + (live[n].blk ? 'Curator Court' : 'the Residences')) : live[n].s === 'going' ? 'walking to the Build building' : 'walking home to the Residences' }); }
      scan -= dt; if (scan > 0) return; scan = 0.5; if (!path && !(path = pathMain = way())) return;
      const day = window.MCW && MCW.day, perHour = day && day.hour >= 6.5 && day.hour < 19 ? 60 : 20;
      for (const n in FLATS) { if (FLATS[n].far) { farScan(FLATS[n], perHour); continue; } const who = FLATS[n], name = who.name, a = days.at(name), far = !!who.far, off = ((who.flat * 5 + (who.blk || 0) * 3) % 8) * 0.07, kf = a.s === 'going' ? a.k - off : 1 - a.k - off   /* neighbours do not all leave on the same stroke */, on = !a.o ? false : (far ? (kf > 0 && kf < FAR_K) : (a.s === 'going' || a.s === 'coming')) && !team.has(name) && !(life.company.who && life.company.who.name === name), w = live[name];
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
