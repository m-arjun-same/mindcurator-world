/* Mind Curator World — the people he has taken on, at work. Anyone in js/team.js who came with a body (someone from the
   street, a guest from the cafe) has a place of work: his home, or the Build building. There they keep the door: they
   stand by it, walk a few steps along the front now and then, look round, and take what he says to them like anyone
   else who works for him. Asked along, they come (js/npc/company.js) and are back at their post when he lets them go.
   Which place is his to choose in the Team panel; both it and who they are are kept with the team, so a reload finds
   them where they were. Their body is fetched only when he is near the place. */
import * as THREE from 'three';
import { embody } from './mindbody.js?v=221roadclear1';
import { palmOf } from './people.js?v=221roadclear1';
import { team, DESKS } from '../team.js?v=221roadclear1';

const V = THREE.Vector3;
/* each kind of work: the place, where they stand or go (the place's own metres), and for work indoors the tops they wipe down
   ([x, top height above the floor, z]). Indoors they are there only while the inside of the place stands. */
const POSTS = {
  home: { place: 'home', name: 'your home', where: 'at your home, by the front door', does: 'you keep the door', doing: 'at your post, keeping the door', pts: [[1.1, 9.3], [-0.2, 10.2], [2.6, 9.8]] },
  build: { place: 'build', name: 'the Build building', where: 'at the Build building, by the entrance', does: 'you keep the door', doing: 'at your post, keeping the door', pts: [[0.6, 8.9], [2.2, 9.4], [-3.2, 9.3]] },
  house: { place: 'home', name: 'your home', where: 'in your home, keeping house', does: 'you keep house: you sweep the floor, wipe down the kitchen top and the tables, lay and clear the table, and keep the place in order', doing: 'keeping house', inside: 0.2,
    pts: [[-1.9, -2.6], [-1.6, 0.6], [-2.2, -0.4]], tops: [[-2.5, 0.94, -3.86], [-3.9, 0.94, -3.86], [-3.1, 0.8, -1.5], [-4.3, 0.4, 1.62]],
    /* the broom's corner (by the front wall), the floor she sweeps, and the two places the tray of glasses lives: the kitchen top and the end of the table */
    rest: [0.7, 2.58, 0.14, 0.13], sweep: [[-1.3, -2.5], [-1.3, -1.1], [-1.2, 0.3], [-1.1, 1.5], [-0.1, 0.9], [-0.1, -0.9]], tray: [[-2.05, 0.925, -3.92], [-3.44, 0.745, -1.5]] },
  cafe: { place: 'build', name: 'the cafe at the Build building', where: 'in the cafe at the Build building, helping Meera', does: 'you help Meera in the cafe: you wipe the tables, carry the water and the glasses between the long table and the counter, and keep the room in order (she makes the coffee and the food)', doing: 'helping in the cafe', inside: 0.49,
    tray: [[-0.62, 0.775, 0.05], [1.2, 1.09, -0.4]],
    pts: [[-0.2, 2.6], [-2.9, 2.3], [-0.3, -2.4]], tops: [[-4.25, 0.775, 2.2], [1.45, 0.775, 2.2], [-0.62, 0.775, 0.05], [-2.78, 0.775, 0.05]] },
  /* a desk of their own: a free place at the long table in the Quote office, across from the man who works the figures there */
  desk: { place: 'quote', name: 'the Quote office', where: 'at a desk in the Quote office', does: 'you work at a desk in the Quote office: you answer enquiries and type up what the studio needs', doing: 'at your desk, typing on a laptop', inside: 0.1,
    pts: [[-1.5, -1.3]], desk: { chair: [-1.5, -0.75], face: Math.PI, top: 0.742 } },
  /* and one in the Approval office: the free chair at the first of its three desks, on the upper floor (js/in/approval.js) */
  deskA: { place: 'approval', name: 'the Approval office', where: 'at a desk in the Approval office', does: 'you work at a desk in the Approval office: you go through the pages that wait for a yes and type up the changes clients ask for', doing: 'at your desk, typing on a laptop', inside: 15.155,
    pts: [[-2.9, -1.17]], desk: { chair: [-2.9, -0.62], face: Math.PI, top: 0.762 } } };
/* and a desk in any other building with an office: which chair, at which table, is found when its inside stands (seek, below) */
for (const k in DESKS) POSTS['desk:' + k] = { place: k, name: 'the ' + DESKS[k] + ' building', where: 'at a desk in the ' + DESKS[k] + ' building', does: 'you work at a desk in the ' + DESKS[k] + ' building: you answer enquiries and type up what the studio needs', doing: 'at your desk, typing on a laptop', inside: 0, dyn: true, pts: null, desk: null };
export const postName = (k) => (POSTS[k] || POSTS.home).where;

export function createStaff(env, ctx) {
  const G = new THREE.Group(); G.userData.ghost = true; env.scene.add(G);
  const { people, player, places, solids, life } = ctx, pl = new V(), eye = new V(), _v = new V(), live = new Map();
  const ground = (x, z) => { const g = places.ground(x, z, 0.3); return g === g ? g : 0; };
  const placeOf = (k) => places.list.find((x) => x.id === POSTS[k].place);
  const world = (k, p) => { const J = POSTS[k], pc = placeOf(k); if (!pc || !pc.inner || !pc.inner.host) return null; pc.inner.host.updateWorldMatrix(true, false); _v.set(p[0], 0, p[1]); pc.inner.host.localToWorld(_v);
    if (J.inside == null) return { x: _v.x, y: ground(_v.x, _v.z), z: _v.z }; const g = places.ground(_v.x, _v.z, J.inside + 0.1); return g === g && !places.hit(_v.x, _v.z, g, 1) ? { x: _v.x, y: g, z: _v.z } : null; };
  const topW = (k, p) => { const pc = placeOf(k); _v.set(p[0], POSTS[k].inside + p[1], p[2]); pc.inner.host.localToWorld(_v); return { x: _v.x, y: _v.y, z: _v.z }; };
  /* indoors they are where the room is: only while its inside stands and has been read */
  const open = (k) => { if (POSTS[k].inside == null) return true; const pc = placeOf(k); return !!(pc && pc.it && pc.vox && pc.vox.ready); };
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.15), new THREE.MeshStandardMaterial({ color: 0xd9d4c6, roughness: 1 })); cloth.visible = false; G.add(cloth); const _pm = new V();
  /* her broom (made here: a turned ash handle, a beech head, a row of stiff bristles; it hangs from its top end, down its own y) and the tray of glasses she lays and clears */
  const std = (o) => new THREE.MeshStandardMaterial(o), UP = new V(0, 1, 0), _p = new V(), _q = new V(), _d = new V(), _qq = new THREE.Quaternion(), DOWN = new V(0, -1, 0);
  const broom = new THREE.Group(); { const ash = std({ color: 0xc9a777, roughness: 0.7 }), beech = std({ color: 0x8a5b34, roughness: 0.75 }), hair = std({ color: 0xb9a26a, roughness: 1 });
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0125, 1.32, 10), ash); sh.position.y = -0.66; const cap = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 10, 8), ash);
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.035, 0.055), beech); hd.position.y = -1.325; const col = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 0.05, 10), beech); col.position.y = -1.29;
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.09, 4, 1), hair); br.rotation.y = Math.PI / 4; br.scale.set(0.42, 1, 0.075); br.position.y = -1.385;
    broom.add(sh, cap, hd, col, br); broom.traverse((m) => { m.castShadow = true; m.userData.ghost = true; }); broom.visible = false; G.add(broom); }
  const tray = new THREE.Group(); { const wood = std({ color: 0x6b4a32, roughness: 0.6 }), glass = std({ color: 0xdfeceb, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.55 }), jug = std({ color: 0xe9e6de, roughness: 0.35 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.014, 0.27), wood); b.position.y = 0.007; tray.add(b); for (const z of [-0.135, 0.135]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.022, 0.012), wood); r.position.set(0, 0.022, z); tray.add(r); } for (const x of [-0.2, 0.2]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.27), wood); r.position.set(x, 0.026, 0); tray.add(r); }
    const j = new THREE.Mesh(new THREE.LatheGeometry([[0.001, 0], [0.05, 0], [0.058, 0.06], [0.05, 0.13], [0.04, 0.17], [0.046, 0.19]].map((p) => new THREE.Vector2(p[0], p[1])), 20), jug); j.position.set(-0.09, 0.014, 0.01); tray.add(j);
    for (const p of [[0.06, -0.05], [0.13, 0.05], [0.03, 0.07]]) { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.026, 0.095, 16, 1, true), glass); g.position.set(p[0], 0.062, p[1]); tray.add(g); const f = new THREE.Mesh(new THREE.CircleGeometry(0.026, 16), glass); f.rotation.x = -Math.PI / 2; f.position.set(p[0], 0.016, p[1]); tray.add(f); }
    tray.traverse((m) => { m.userData.ghost = true; }); tray.visible = false; G.add(tray); }
  let trayW = null, propsFor = null;   /* which of its two places the tray stands on; who carries it; whose props these are */
  const restW = (k) => { const J = POSTS[k], pc = placeOf(k); _v.set(J.rest[0], J.inside, J.rest[1]); pc.inner.host.localToWorld(_v); const a = { x: _v.x, y: _v.y, z: _v.z }; _v.set(J.rest[0] + J.rest[2], J.inside + 1.3, J.rest[1] + J.rest[3]); pc.inner.host.localToWorld(_v); return { foot: a, top: { x: _v.x, y: _v.y, z: _v.z } }; };
  const lay = (obj, top, dir) => { obj.position.set(top.x, top.y, top.z); obj.quaternion.setFromUnitVectors(DOWN, dir); };
  function props(s) {   /* each frame: the broom where her hands have it (or in its corner), the tray between her hands (or where she put it) */
    const P = s.P, J = POSTS[s.at];
    if (!J.rest) ; else if (s.broom === 'sweep') { palmOf(P.rig, 'R', _p); palmOf(P.rig, 'L', _q); const hi = _p.y >= _q.y ? _p : _q, lo = hi === _p ? _q : _p; _d.subVectors(lo, hi); if (_d.length() > 0.14 && _d.y < -0.05) { _d.normalize(); s.bd = (s.bd || _d.clone()).lerp(_d, 0.35).normalize(); } const d = s.bd || _d.set(0.3, -0.9, 0.3).normalize();
      /* its bristles on the floor: the handle slides through the hands as far as that takes */ const fl = P.pos.y + 0.012, L = Math.max(1.05, Math.min(1.7, (hi.y - fl) / -d.y)); _v.copy(hi).addScaledVector(d, L - 1.43); lay(broom, _v, d); }
    else if (s.broom === 'hand') { palmOf(P.rig, 'R', _p); _d.set(Math.sin(P.th) * 0.1, -1, Math.cos(P.th) * 0.1).normalize(); _v.copy(_p).addScaledVector(_d, -0.5); if (_v.y - 1.43 * -_d.y < P.pos.y + 0.03) _v.y = P.pos.y + 0.03 + 1.43 * -_d.y; lay(broom, _v, _d); }
    else { const r = restW(s.at); _d.set(r.foot.x - r.top.x, r.foot.y - r.top.y, r.foot.z - r.top.z).normalize(); _v.set(r.foot.x, r.foot.y + 0.012, r.foot.z).addScaledVector(_d, -1.43); lay(broom, _v, _d); }
    if (trayW === s) { palmOf(P.rig, 'R', _p); palmOf(P.rig, 'L', _q); tray.position.copy(_p).add(_q).multiplyScalar(0.5); tray.position.y -= 0.03; tray.rotation.set(0, P.th, 0); }
    else if (!trayW && J.tray) { const w = topW(s.at, J.tray[J.ta || 0]); tray.position.set(w.x, w.y, w.z); tray.rotation.set(0, J.ta ? Math.PI / 2 : 0.06, 0); }
  }
  /* the laptop of whoever has a desk (made here, as the ones in the offices are), and their hands on its keys */
  function laptop(s, J) { const d = J.desk, pc = placeOf(s.at), h = pc.inner.host, f = [Math.sin(d.face), Math.cos(d.face)], r = [-Math.cos(d.face), Math.sin(d.face)];
    const L = (a, b, y) => { _v.set(d.chair[0] + f[0] * b + r[0] * a, J.inside + d.top + y, d.chair[1] + f[1] * b + r[1] * a); h.localToWorld(_v); return _v.clone(); };
    const dark = std({ color: 0x1b1d20, roughness: 0.45, metalness: 0.5 }), keys = std({ color: 0x0d0e10, roughness: 0.8 }), lit = new THREE.MeshBasicMaterial({ color: 0xcfd6e0, toneMapped: false });
    const lap = new THREE.Group(); const lp = d.lap || 0.47; lap.position.copy(L(0, lp, 0)); h.getWorldQuaternion(_qq); lap.quaternion.copy(_qq); lap.rotateY(d.face + Math.PI); G.add(lap);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.014, 0.23), dark); base.position.y = 0.007; const ky = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.003, 0.11), keys); ky.position.set(0, 0.0155, -0.03);
    const lid = new THREE.Group(); lid.position.set(0, 0.014, -0.115); lid.rotation.x = -0.3; const lm = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.21, 0.008), dark); lm.position.y = 0.105; const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.305, 0.185), lit); pane.position.set(0, 0.105, 0.0045); lid.add(lm, pane); lap.add(base, ky, lid); lap.traverse((m) => { m.userData.ghost = true; });
    const kR = L(0.085, lp - 0.05, 0.034), kL = L(-0.085, lp - 0.05, 0.034), scr = L(0, lp + 0.03, 0.12), ph = Math.random() * 9; let t = 0;
    return { lap, scr, tick(dt) { t += dt; const a = t * 7 + ph, b = Math.sin(t * 0.6 + ph) > -0.5 ? 1 : 0, P = s.P; P.held.R.tap = P.held.L.tap = b; P.reach('R', kR.x, kR.y + 0.006 * Math.max(0, Math.sin(a)) * b, kR.z); P.reach('L', kL.x, kL.y + 0.006 * Math.max(0, Math.sin(a + 2.1)) * b, kL.z); },
      end() { G.remove(lap); lap.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); dark.dispose(); keys.dispose(); lit.dispose(); } }; }
  /* a desk for them in a building that was not given one by hand: a free chair that stands at a table (not a sofa, not a stool at a
     counter), with clear table in front of it for a laptop. Found once, with rays let down onto the room as built, and kept in
     the place's own metres like the others. null: no such chair there */
  const ray = new THREE.Raycaster(), _e = new THREE.Euler();
  /* the chairs that are someone's already: the people who work there by day (js/npc/at/*.js, the place's own metres) */
  const TAKEN = { showroom: [[1.3, -3.65]], packages: [[10.05, -3.9]], papers: [[8.85, -1.8]], studio: [[11, -8.3]] };
  function seek(k) { const J = POSTS[k], pc = placeOf(k); if (J.desk || J.sought) return J.desk; if (!pc || !pc.it || !pc.seats) return null; J.sought = true; const h = pc.inner.host; h.updateWorldMatrix(true, true); h.getWorldQuaternion(_qq); const yaw = _e.setFromQuaternion(_qq, 'YXZ').y;
    const topAt = (x, y, z) => { ray.set(_p.set(x, y + 1.14, z), DOWN); ray.far = 0.6; const hit = ray.intersectObject(pc.it.group, true).find((q) => q.object.visible); if (!hit) return null; const t = hit.point.y - y; return t > 0.6 && t < 0.86 ? t : null; };
    let best = null; for (const q of pc.seats) { if (q.drop) continue; const fx = Math.sin(q.th), fz = Math.cos(q.th), cx = q.x - fx * 0.55, cz = q.z - fz * 0.55; let e0 = 0, top = 0;
      for (let e = 0.2; e <= 0.5; e += 0.05) { const t = topAt(cx + fx * e, q.y, cz + fz * e); if (t) { e0 = e; top = t; break; } } if (!e0) continue;
      _v.set(cx, q.y, cz); h.worldToLocal(_v); if ((TAKEN[J.place] || []).some((c) => Math.hypot(c[0] - _v.x, c[1] - _v.z) < 0.6)) continue;
      let ok = true; for (const [a, b] of [[0, 0.16], [0, 0.3], [-0.17, 0.16], [0.17, 0.16], [-0.17, 0.3], [0.17, 0.3]]) { const t = topAt(cx + fx * (e0 + b) - fz * a, q.y, cz + fz * (e0 + b) + fx * a); if (!t || Math.abs(t - top) > 0.025) { ok = false; break; } } if (!ok) continue;
      if (!best || e0 < best.e0) best = { q, e0, top, cx, cz }; }
    if (!best) return null; const q = best.q; _v.set(q.x, q.y, q.z); h.worldToLocal(_v); const lq = [_v.x, _v.y, _v.z]; _v.set(best.cx, q.y, best.cz); h.worldToLocal(_v);
    J.inside = lq[1]; J.pts = [[lq[0], lq[2]]]; J.desk = { chair: [_v.x, _v.z], face: q.th - yaw, top: best.top, lap: best.e0 + 0.17 }; return J.desk; }
  const J0 = (s) => POSTS[s.at];
  const id = (m) => 'team.' + m.name;
  /* someone taken on a moment ago is still where he met them: they are at their post once he has gone 60 m from there */
  let known = null; const fresh = new Map();
  function drop(s) { live.delete(s.m.name); if (s.lap) { s.lap.end(); s.lap = null; } if (propsFor === s) { propsFor = null; trayW = null; broom.visible = tray.visible = false; } if (s.E) s.E.dispose(); if (s.ring) solids.remove([s.ring]); if (s.P && !s.given) s.P.dispose(); s.dead = true; }
  async function bring(m) {
    const s = { m, at: m.at || 'home', P: null, E: null, ring: null, t: 1.2 + Math.random() * 1.5, i: 0, dead: false, given: false, busy: false }; live.set(m.name, s);
    const J = POSTS[s.at]; if (J.dyn && !J.desk && !(open(s.at) && seek(s.at))) { s.none = true; return; } /* (a desk's seat is under the edge of its table, which is no place to stand: it is taken as given) */ let pts = J.desk ? (open(s.at) ? J.pts.map((p) => topW(s.at, [p[0], 0, p[1]])) : []) : J.pts.map((p) => world(s.at, p)).filter((p) => p && !solids.blocked(p.x, p.z, 0.3)); if (!pts.length) { s.none = true; return; }
    /* indoors: never out of thin air beside him: they are at the spot furthest from him */
    if (J.inside != null) { pts.sort((a, b) => Math.hypot(b.x - pl.x, b.z - pl.z) - Math.hypot(a.x - pl.x, a.z - pl.z)); if (Math.hypot(pts[0].x - pl.x, pts[0].z - pl.z) < 3.2) { live.delete(m.name); return; } s.tops = (J.tops || []).map((p) => topW(s.at, p)); } s.pts = pts;
    const P = await people.spawn({ model: m.body.model, host: G, height: m.body.height, tint: m.body.tint ? new THREE.Color(m.body.tint[0], m.body.tint[1], m.body.tint[2]) : null }); await people.loadMotions(); if (J.sweep) await people.loadMore('motions-work').catch(() => {}); if (s.dead) { P.dispose(); return; }
    if ((J.sweep || J.tray) && !propsFor) { propsFor = s; s.broom = null; broom.visible = !!J.rest; tray.visible = !!J.tray; }
    const a = pts[0]; P.place(a.x, a.y, a.z, Math.atan2(pl.x - a.x, pl.z - a.z));
    if (J.desk) { /* at their desk when he comes in: seated, the laptop open, typing; the chair is theirs, not one he can take */ const pc = placeOf(s.at), b = topW(s.at, [J.pts[0][0] + Math.sin(J.desk.face), 0, J.pts[0][1] + Math.cos(J.desk.face)]); P.seated = true; P.place(a.x, a.y, a.z, Math.atan2(b.x - a.x, b.z - a.z)); P.hold('R', null, { grip: 'keys' }); P.hold('L', null, { grip: 'keys' });
      if (pc.seats) { s.seat0 = pc.seats; pc.seats = pc.seats.filter((q) => Math.hypot(q.x - a.x, q.z - a.z) > 0.35); } s.lap = laptop(s, J); P.look = s.lap.scr; }
    P.tick(0.001); s.P = P; s.ring = solids.circle(a.x, a.z, 0.28);
    P.blocked = (x, z) => player.on && Math.hypot(x - pl.x, z - pl.z) < 0.55;
    const card = { name: m.name, body: m.body, age: m.body.age || 35, job: 'working for this person, who took you on: ' + J.does + ' ' + J.where.replace('your', 'their'), place: POSTS[s.at].name.replace('your', 'their'), nature: 'You are glad of the job and willing.',
      facts: (window.MC && MC.FACTS || []).concat(['You work for this person. Your post is ' + POSTS[s.at].where.replace('your', 'their') + '. ' + J.does.replace(/^you/, 'You') + ', and you go with your boss when asked.']), spots: {}, gestures: [], actions: {}, rule: '' };
    s.E = embody({ id: id(m), show: m.name, woman: !!m.body.woman, card, P, host: G, pl, eye, player, ring: s.ring, here: () => true, time: () => (ctx.day ? ctx.day.time : ''), quiet: true,
      where: () => POSTS[s.at].where.replace('your', 'the boss\'s'), doing: () => (s.lap ? J.doing : s.sweeping ? 'sweeping the floor with a broom' : trayW === s ? 'carrying a tray of glasses and a jug of water' : s.broom ? 'fetching the broom' : s.wiping ? 'wiping down a table top with a cloth' : J.doing),
      extra: { drive_to: { say: 'leave your post and drive him in his own car to the place named in target, one of: ' + life.company.placesText + ' (you take the wheel, he sits beside you)', run: (w) => { life.company.pend('drive_to', w); give(s); } }, fetch: { say: 'leave your post, go and get him something to eat or drink and bring it to him, then come back to your post: target is coffee, burger or pizza', run: (w) => { life.company.pend('fetch', w); give(s); } }, follow_visitor: { say: 'leave your post and go with your boss, wherever they go (when they ask you to come along)', run: () => give(s) } } });
  }
  /* asked along: body and all they are his company; the post gets them back when he lets them go */
  function give(s) { if (s.given || s.dead) return; if (s.lap) { /* up from the desk first */ const P = s.P; s.lap.end(); s.lap = null; s.given = true; P.drop('R'); P.drop('L'); P.look = eye; P.seated = false; P.once('Stand up').catch(() => {}).then(() => { s.given = false; if (!s.dead) give(s); }); return; }
    s.given = true; if (propsFor === s) { /* what she had in her hands is put down where it belongs before she goes */ propsFor = null; trayW = null; s.broom = null; props(s); } const P = s.P, m = s.m; s.E.dispose(); s.E = null; solids.remove([s.ring]); s.ring = null; P.halt(); P.loop = 'idle'; P.look = null; live.delete(m.name); s.dead = true; out.add(m.name);
    life.company.take({ id: id(m), name: m.name, woman: !!m.body.woman, P, host: G, card: { name: m.name, age: m.body.age || 35, job: 'working for this person, who took you on (' + POSTS[s.at].does.replace(/^you /, '') + ')', place: POSTS[s.at].name.replace('your', 'their'), nature: 'You are glad of the job and willing.', facts: [], spots: {}, gestures: [], actions: {}, rule: '' },
      back: () => (s.pts ? s.pts[0] : null), onBack: () => { out.delete(m.name); } }).then((ok) => { if (!ok) { P.dispose(); out.delete(m.name); } }); }
  const out = new Set();
  async function stroll(s) { const P = s.P; s.busy = true; try { s.i = (s.i + 1) % s.pts.length; const p = s.pts[s.i]; const way = s.E.find(P.pos.x, P.pos.y, P.pos.z, p.x, p.y, p.z, 3000); P.look = null; if (way) await P.go(way, 1.1); if (!s.dead) await P.turn(P.th + (Math.random() - 0.5) * 2.4); } catch (e) {} finally { s.busy = false; s.t = 4 + Math.random() * 5; } }
  /* the work indoors: to the next top, a cloth over it, bent to it; then a while of standing about, looking round */
  async function wipe(s) { const P = s.P, E = s.E; s.busy = true; const ok = () => !s.dead && !s.given && E.mode === 'stay';
    try { s.i = (s.i + 1) % s.tops.length; const w = s.tops[s.i]; if (Math.hypot(w.x - pl.x, w.z - pl.z) < 1.7 || (tray.visible && Math.hypot(w.x - tray.position.x, w.z - tray.position.z) < 0.5)) return;
      let way = null; for (const r of [0.62, 0.74, 0.86]) { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = w.x + Math.sin(a) * r, z = w.z + Math.cos(a) * r; if (Math.hypot(x - pl.x, z - pl.z) < 0.7 || !E.clear(x, z, P.pos.y)) continue; const f = Math.hypot(x - P.pos.x, z - P.pos.z) < 0.15 ? [[x, P.pos.y, z]] : E.find(P.pos.x, P.pos.y, P.pos.z, x, P.pos.y, z, 4000); if (f && (!way || f.length < way.length)) way = f; } if (way) break; }
      if (!way) return; P.look = null; await P.go(way, 1.1); if (!ok()) return; await P.turn(Math.atan2(w.x - P.pos.x, w.z - P.pos.z)); if (!ok()) return;
      const d = Math.hypot(w.x - P.pos.x, w.z - P.pos.z), fx = (w.x - P.pos.x) / d, fz = (w.z - P.pos.z) / d, cx = P.pos.x + fx * Math.min(d, 0.52), cz = P.pos.z + fz * Math.min(d, 0.52);
      P.bend = Math.max(0, Math.min(0.75, (0.5 - 0.32) * 1.5 + Math.max(0, 0.95 - w.y + P.pos.y) * 0.9)); P.look = new V(cx, w.y, cz); s.wiping = true; P.reach('R', cx, w.y + 0.05, cz); await P.wait(0.9);
      for (let i = 0; i < 40 && ok() && !E.thinking; i++) { const a = i * 0.45, x = cx + Math.sin(a) * 0.16 - fz * Math.sin(a * 0.31) * 0.12, z = cz + Math.cos(a * 0.8) * 0.1 + fx * Math.sin(a * 0.31) * 0.12; P.reach('R', x, w.y + 0.05, z);
        for (let n = 0; n < 4; n++) { await P.wait(0.045); palmOf(P.rig, 'R', _pm); if (Math.hypot(_pm.x - cx, _pm.z - cz) < 0.4 && Math.abs(_pm.y - w.y) < 0.17) { cloth.visible = true; cloth.position.set(_pm.x, w.y + 0.008, _pm.z); cloth.rotation.y = P.th + a * 0.2; } else cloth.visible = false; } }
    } catch (e) {} finally { s.wiping = false; cloth.visible = false; if (s.P && !s.given) { P.bend = 0; P.drop('R'); P.look = null; } s.busy = false; s.t = 3 + Math.random() * 4; s.n = (s.n || 0) + 1; } }
  /* to a spot she can stand at beside (x, z), as near as r allows; true when she is there and turned to it */
  async function beside(s, w, rs, ok) { const P = s.P, E = s.E; let way = null; for (const r of rs) { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = w.x + Math.sin(a) * r, z = w.z + Math.cos(a) * r; if (Math.hypot(x - pl.x, z - pl.z) < 0.7 || !E.clear(x, z, P.pos.y)) continue; const f = Math.hypot(x - P.pos.x, z - P.pos.z) < 0.15 ? [[x, P.pos.y, z]] : E.find(P.pos.x, P.pos.y, P.pos.z, x, P.pos.y, z, 4000); if (f && (!way || f.length < way.length)) way = f; } if (way) break; }
    if (!way) return false; P.look = null; await P.go(way, 1.1); if (!ok()) return false; await P.turn(Math.atan2(w.x - P.pos.x, w.z - P.pos.z)); return ok(); }
  /* the floor: the broom from its corner, a few strokes at each of three or four places down the room, and back to its corner */
  async function sweep(s) { const P = s.P, E = s.E, J = POSTS[s.at]; s.busy = true; const ok = () => !s.dead && !s.given && E.mode === 'stay' && !E.thinking;
    try { if (!P.has('Sweep')) { s.why = 'no clip'; return; } const r = restW(s.at); if (!(await beside(s, r.foot, [0.6, 0.75, 0.9, 1.1], ok))) { s.why = 'no way to the broom'; return; } s.why = 'at the broom';
      P.reach('R', (r.foot.x + r.top.x) / 2, P.pos.y + 0.95, (r.foot.z + r.top.z) / 2); await P.wait(0.8); if (!ok()) return; s.broom = 'hand'; P.carry('R', 0.26, 0.98, 0.2); await P.wait(0.5);
      s.j = ((s.j || 0) + 3) % J.sweep.length; const n = J.sweep.length;
      for (let k = 0; k < 4 && ok(); k++) { const a = world('house', J.sweep[(s.j + k) % n]), b = world('house', J.sweep[(s.j + k + 1) % n]); if (!a || Math.hypot(a.x - pl.x, a.z - pl.z) < 1.2) continue;
        const way = E.find(P.pos.x, P.pos.y, P.pos.z, a.x, a.y, a.z, 4000); if (!way) continue; await P.go(way, 1.0); if (!ok()) break; if (b) await P.turn(Math.atan2(b.x - P.pos.x, b.z - P.pos.z)); if (!ok()) break;
        P.drop('R'); s.sweeping = true; s.broom = 'sweep'; s.bd = null; P.look = null;
        for (let i = 0; i < 4 && ok(); i++) { await P.once('Sweep', 0.9); if (!ok()) break; /* half a step on down the room between strokes */ if (i < 3 && b) { const d = Math.hypot(b.x - P.pos.x, b.z - P.pos.z), x = P.pos.x + (b.x - P.pos.x) / d * 0.3, z = P.pos.z + (b.z - P.pos.z) / d * 0.3; if (d > 0.5 && E.clear(x, z, P.pos.y) && Math.hypot(x - pl.x, z - pl.z) > 0.9) { s.broom = 'hand'; P.carry('R', 0.26, 0.98, 0.2); await P.go([[x, P.pos.y, z]], 0.7, true); P.drop('R'); s.broom = 'sweep'; } } }
        s.sweeping = false; s.broom = 'hand'; P.carry('R', 0.26, 0.98, 0.2); await P.wait(0.4); }
      if (s.dead || s.given) return; if (await beside(s, r.foot, [0.6, 0.75, 0.9], () => !s.dead && !s.given)) { P.reach('R', (r.foot.x + r.top.x) / 2, P.pos.y + 0.95, (r.foot.z + r.top.z) / 2); await P.wait(0.8); }
    } catch (e) {} finally { s.sweeping = false; s.broom = null; if (s.P && !s.given) { P.drop('R'); P.look = null; } s.busy = false; s.t = 3 + Math.random() * 4; s.n = (s.n || 0) + 1; } }
  /* the tray of glasses and the water jug: from the kitchen top to the table, and the next time back again */
  async function carryTray(s) { const P = s.P, E = s.E, J = POSTS[s.at], ta = J.ta || 0; s.busy = true; const ok = () => !s.dead && !s.given && E.mode === 'stay' && !E.thinking;
    const hands = (w, lift) => { const rx = -Math.cos(P.th), rz = Math.sin(P.th); P.reach('R', w.x + rx * 0.2, w.y + 0.03 + lift, w.z + rz * 0.2); P.reach('L', w.x - rx * 0.2, w.y + 0.03 + lift, w.z - rz * 0.2); };
    try { const from = topW(s.at, J.tray[ta]), to = topW(s.at, J.tray[1 - ta]); if (Math.hypot(from.x - pl.x, from.z - pl.z) < 1.4 || Math.hypot(to.x - pl.x, to.z - pl.z) < 1.4) return;
      if (!(await beside(s, from, [0.62, 0.74, 0.86], ok))) return; P.bend = Math.max(0, (0.98 - (from.y - P.pos.y)) * 0.9); hands(from, 0); await P.wait(0.9); if (!ok()) return;
      trayW = s; P.bend = 0; P.carry('R', 0.2, 1.0, 0.3); P.carry('L', -0.2, 1.0, 0.3); await P.wait(0.6);
      const there = await beside(s, to, [0.62, 0.74, 0.86], () => !s.dead && !s.given); if (s.dead || s.given) return;
      if (there) { P.bend = Math.max(0, (0.98 - (to.y - P.pos.y)) * 0.9); hands(to, 0.02); await P.wait(0.9); J.ta = 1 - ta; trayW = null; await P.wait(0.3); } else trayW = null;
    } catch (e) {} finally { if (trayW === s) trayW = null; if (s.P && !s.given) { P.bend = 0; P.drop('R'); P.drop('L'); P.look = null; } s.busy = false; s.t = 3 + Math.random() * 4; s.n = (s.n || 0) + 1; } }
  return {
    /* where each of his people is just now, for the Team panel */
    where(m) { if (!m.body) return ''; if (out.has(m.name) || (life.company.has && life.company.has(id(m)))) return 'out with you'; { const s = live.get(m.name); if (s && s.at !== (m.at || 'home')) return 'on the way to ' + POSTS[m.at || 'home'].name; } if (fresh.has(m.name)) return 'on the way to ' + POSTS[m.at || 'home'].name; return POSTS[m.at || 'home'].where; },
    update(dt) {
      pl.copy(player.w); eye.set(pl.x, pl.y + (player.seated ? 1.2 : 1.55), pl.z);
      const list = team.list.filter((m) => m.body);
      if (!known) known = new Set(list.map((m) => m.name));
      for (const m of list) if (!known.has(m.name)) { known.add(m.name); fresh.set(m.name, { x: pl.x, z: pl.z }); }
      for (const [n, f] of fresh) if (Math.hypot(f.x - pl.x, f.z - pl.z) > 60 || !list.some((m) => m.name === n)) fresh.delete(n);
      for (const s of Array.from(live.values())) { const m = list.find((x) => x.name === s.m.name); if (!m) { drop(s); continue; } /* sent elsewhere while he stands by them: they are gone to the other post once he has turned his back and walked off, never from under his eyes */ if ((m.at || 'home') !== s.at && !(s.P && Math.hypot(s.P.pos.x - pl.x, s.P.pos.z - pl.z) < 30)) drop(s); }
      for (const m of list) { if (live.has(m.name) || out.has(m.name) || fresh.has(m.name)) continue; const k = m.at || 'home', J = POSTS[k]; if (!open(k)) continue; if (J.inside != null) { bring(m).catch((e) => console.error(e)); continue; } const a = world(k, J.pts[0]), d = a ? Math.hypot(a.x - pl.x, a.z - pl.z) : 0; /* never out of thin air in front of him */ if (a && d < 70 && d > 14) bring(m).catch((e) => console.error(e)); }
      for (const s of live.values()) { if (!s.P || s.dead) continue; const P = s.P, d = Math.hypot(P.pos.x - pl.x, P.pos.z - pl.z);
        if (d > 95 || !open(s.at)) { drop(s); continue; }
        s.E.tick(dt); P.tick(dt); s.ring.x = P.pos.x; s.ring.z = P.pos.z;
        /* the round of the post: only while nobody is talking to them and he is not right in front of them */
        if (!s.busy && s.E.mode === 'stay' && !s.E.thinking && s.pts.length > 1) { if (d < 1.5 && player.on) { s.t = Math.max(s.t, 2); P.look = eye; }   /* (only when he stands right in their way: someone at work goes on working while the owner is in the room) */ else { s.t -= dt; if (s.t <= 0) { const n = s.n || 0; if (propsFor === s) { /* the housekeeper's round: the floor, a top, the tray, a top, a look round */ const k = n % 5; if (k === 0 && J0(s).sweep) sweep(s); else if (k === 2 && J0(s).tray) carryTray(s); else if (k === 4) { s.n = n + 1; stroll(s); } else wipe(s); } else if (s.tops && n % 3 !== 2) wipe(s); else { s.n = n + 1; stroll(s); } } } }
        if (propsFor === s) props(s); if (s.lap && !s.given) { s.lap.tick(dt); if (!s.E.thinking && !(d < 2.6 && player.on)) P.look = s.lap.scr; else P.look = eye; }
      }
    },
    get dbg() { return { live, out, tray: () => !!trayW, seek, POSTS }; }
  };
}
