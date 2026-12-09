/* Mind Curator World — the people he has taken on, at work. Anyone in js/team.js who came with a body (someone from the
   street, a guest from the cafe) has a place of work: his home, or the Build building. There they keep the door: they
   stand by it, walk a few steps along the front now and then, look round, and take what he says to them like anyone
   else who works for him. Asked along, they come (js/npc/company.js) and are back at their post when he lets them go.
   Which place is his to choose in the Team panel; both it and who they are are kept with the team, so a reload finds
   them where they were. Their body is fetched only when he is near the place. */
import * as THREE from 'three';
import { embody } from './mindbody.js';
import { palmOf } from './people.js';
import { team } from '../team.js';

const V = THREE.Vector3;
/* each kind of work: the place, where they stand or go (the place's own metres), and for work indoors the tops they wipe down
   ([x, top height above the floor, z]). Indoors they are there only while the inside of the place stands. */
const POSTS = {
  home: { place: 'home', name: 'your home', where: 'at your home, by the front door', does: 'you keep the door', doing: 'at your post, keeping the door', pts: [[1.1, 9.3], [-0.2, 10.2], [2.6, 9.8]] },
  build: { place: 'build', name: 'the Build building', where: 'at the Build building, by the entrance', does: 'you keep the door', doing: 'at your post, keeping the door', pts: [[0.6, 8.9], [2.2, 9.4], [-3.2, 9.3]] },
  house: { place: 'home', name: 'your home', where: 'in your home, keeping house', does: 'you keep house: you wipe down the kitchen top and the tables, tidy, and keep the place in order', doing: 'keeping house: wiping down and tidying', inside: 0.2,
    pts: [[-1.9, -2.6], [-1.6, 0.6], [-2.2, -0.4]], tops: [[-2.5, 0.94, -3.86], [-3.9, 0.94, -3.86], [-3.1, 0.8, -1.5], [-4.08, 0.4, 1.62]] },
  cafe: { place: 'build', name: 'the cafe at the Build building', where: 'in the cafe at the Build building, helping Meera', does: 'you help Meera in the cafe: you wipe the tables and keep the room in order (she makes the coffee and the food)', doing: 'helping in the cafe: wiping tables', inside: 0.49,
    pts: [[-0.2, 2.6], [-2.9, 2.3], [-0.3, -2.4]], tops: [[-4.25, 0.775, 2.2], [1.45, 0.775, 2.2], [-0.62, 0.775, 0.05], [-2.78, 0.775, 0.05]] } };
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
  const id = (m) => 'team.' + m.name;
  /* someone taken on a moment ago is still where he met them: they are at their post once he has gone 60 m from there */
  let known = null; const fresh = new Map();
  function drop(s) { live.delete(s.m.name); if (s.E) s.E.dispose(); if (s.ring) solids.remove([s.ring]); if (s.P && !s.given) s.P.dispose(); s.dead = true; }
  async function bring(m) {
    const s = { m, at: m.at || 'home', P: null, E: null, ring: null, t: 4 + Math.random() * 6, i: 0, dead: false, given: false, busy: false }; live.set(m.name, s);
    const J = POSTS[s.at]; let pts = J.pts.map((p) => world(s.at, p)).filter((p) => p && !solids.blocked(p.x, p.z, 0.3)); if (!pts.length) { s.none = true; return; }
    /* indoors: never out of thin air beside him: they are at the spot furthest from him */
    if (J.inside != null) { pts.sort((a, b) => Math.hypot(b.x - pl.x, b.z - pl.z) - Math.hypot(a.x - pl.x, a.z - pl.z)); if (Math.hypot(pts[0].x - pl.x, pts[0].z - pl.z) < 3.2) { live.delete(m.name); return; } s.tops = J.tops.map((p) => topW(s.at, p)); } s.pts = pts;
    const P = await people.spawn({ model: m.body.model, host: G, height: m.body.height, tint: m.body.tint ? new THREE.Color(m.body.tint[0], m.body.tint[1], m.body.tint[2]) : null }); await people.loadMotions(); if (s.dead) { P.dispose(); return; }
    const a = pts[0]; P.place(a.x, a.y, a.z, Math.atan2(pl.x - a.x, pl.z - a.z)); P.tick(0.001); s.P = P; s.ring = solids.circle(a.x, a.z, 0.28);
    P.blocked = (x, z) => player.on && Math.hypot(x - pl.x, z - pl.z) < 0.55;
    const card = { name: m.name, age: m.body.age || 35, job: 'working for this person, who took you on: ' + J.does + ' ' + J.where.replace('your', 'their'), place: POSTS[s.at].name.replace('your', 'their'), nature: 'You are glad of the job, willing and respectful: this person is your boss, the founder and CEO of Mind Curator Studio, and you do what they ask.',
      facts: (window.MC && MC.FACTS || []).concat(['You work for this person. Your post is ' + POSTS[s.at].where.replace('your', 'their') + '. ' + J.does.replace(/^you/, 'You') + ', and you go with your boss when asked.']), spots: {}, gestures: [], actions: {}, rule: 'You never refuse your boss and never say you are busy.' };
    s.E = embody({ id: id(m), show: m.name, woman: !!m.body.woman, card, P, host: G, pl, eye, player, ring: s.ring, here: () => true, time: () => (ctx.day ? ctx.day.time : ''), quiet: true,
      where: () => POSTS[s.at].where.replace('your', 'the boss\'s'), doing: () => (s.wiping ? 'wiping down a table top with a cloth' : J.doing),
      extra: { follow_visitor: { say: 'leave your post and go with your boss, wherever they go (when they ask you to come along)', run: () => give(s) } } });
  }
  /* asked along: body and all they are his company; the post gets them back when he lets them go */
  function give(s) { if (s.given || s.dead) return; s.given = true; const P = s.P, m = s.m; s.E.dispose(); s.E = null; solids.remove([s.ring]); s.ring = null; P.halt(); P.loop = 'idle'; P.look = null; live.delete(m.name); s.dead = true; out.add(m.name);
    life.company.take({ id: id(m), name: m.name, woman: !!m.body.woman, P, host: G, card: { name: m.name, age: m.body.age || 35, job: 'working for this person, who took you on (' + POSTS[s.at].does.replace(/^you /, '') + ')', place: POSTS[s.at].name.replace('your', 'their'), nature: 'You are glad of the job and respectful: this person is your boss.', facts: [], spots: {}, gestures: [], actions: {}, rule: '' },
      back: () => (s.pts ? s.pts[0] : null), onBack: () => { out.delete(m.name); } }).then((ok) => { if (!ok) { P.dispose(); out.delete(m.name); } }); }
  const out = new Set();
  async function stroll(s) { const P = s.P; s.busy = true; try { s.i = (s.i + 1) % s.pts.length; const p = s.pts[s.i]; const way = s.E.find(P.pos.x, P.pos.y, P.pos.z, p.x, p.y, p.z, 3000); P.look = null; if (way) await P.go(way, 1.1); if (!s.dead) await P.turn(P.th + (Math.random() - 0.5) * 2.4); } catch (e) {} finally { s.busy = false; s.t = 18 + Math.random() * 25; } }
  /* the work indoors: to the next top, a cloth over it, bent to it; then a while of standing about, looking round */
  async function wipe(s) { const P = s.P, E = s.E; s.busy = true; const ok = () => !s.dead && !s.given && E.mode === 'stay';
    try { s.i = (s.i + 1) % s.tops.length; const w = s.tops[s.i]; if (Math.hypot(w.x - pl.x, w.z - pl.z) < 1.7) return;
      let way = null; for (const r of [0.62, 0.74, 0.86]) { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = w.x + Math.sin(a) * r, z = w.z + Math.cos(a) * r; if (Math.hypot(x - pl.x, z - pl.z) < 0.7 || !E.clear(x, z, P.pos.y)) continue; const f = Math.hypot(x - P.pos.x, z - P.pos.z) < 0.15 ? [[x, P.pos.y, z]] : E.find(P.pos.x, P.pos.y, P.pos.z, x, P.pos.y, z, 4000); if (f && (!way || f.length < way.length)) way = f; } if (way) break; }
      if (!way) return; P.look = null; await P.go(way, 1.1); if (!ok()) return; await P.turn(Math.atan2(w.x - P.pos.x, w.z - P.pos.z)); if (!ok()) return;
      const d = Math.hypot(w.x - P.pos.x, w.z - P.pos.z), fx = (w.x - P.pos.x) / d, fz = (w.z - P.pos.z) / d, cx = P.pos.x + fx * Math.min(d, 0.52), cz = P.pos.z + fz * Math.min(d, 0.52);
      P.bend = Math.max(0, Math.min(0.75, (0.5 - 0.32) * 1.5 + Math.max(0, 0.95 - w.y + P.pos.y) * 0.9)); P.look = new V(cx, w.y, cz); s.wiping = true; P.reach('R', cx, w.y + 0.05, cz); await P.wait(0.9);
      for (let i = 0; i < 40 && ok() && !E.thinking; i++) { const a = i * 0.45, x = cx + Math.sin(a) * 0.16 - fz * Math.sin(a * 0.31) * 0.12, z = cz + Math.cos(a * 0.8) * 0.1 + fx * Math.sin(a * 0.31) * 0.12; P.reach('R', x, w.y + 0.05, z);
        for (let n = 0; n < 4; n++) { await P.wait(0.045); palmOf(P.rig, 'R', _pm); if (Math.hypot(_pm.x - cx, _pm.z - cz) < 0.4 && Math.abs(_pm.y - w.y) < 0.17) { cloth.visible = true; cloth.position.set(_pm.x, w.y + 0.008, _pm.z); cloth.rotation.y = P.th + a * 0.2; } else cloth.visible = false; } }
    } catch (e) {} finally { s.wiping = false; cloth.visible = false; if (s.P && !s.given) { P.bend = 0; P.drop('R'); P.look = null; } s.busy = false; s.t = 9 + Math.random() * 16; s.n = (s.n || 0) + 1; } }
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
        if (!s.busy && s.E.mode === 'stay' && !s.E.thinking && s.pts.length > 1) { if (d < 3.2 && player.on) { s.t = Math.max(s.t, 6); P.look = eye; } else { s.t -= dt; if (s.t <= 0) { if (s.tops && (s.n || 0) % 3 !== 2) wipe(s); else { s.n = (s.n || 0) + 1; stroll(s); } } } }
      }
    },
    get dbg() { return { live, out }; }
  };
}
