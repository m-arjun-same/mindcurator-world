/* Mind Curator World — the life in the places. When a place's inside has been built (places.js does that as someone
   comes near), its people, their voices and their things are fetched and set going; when the inside is thrown away, so
   are they. One place at a time, so a phone only ever holds one room of people. What each place holds is in js/npc/at/<id>.js.
   This file also looks after what the player carries: a cup or a plate in his hand, the sips and bites, by hand over his clips.
   The page gets three things from here: update(dt) each frame, hint() (what the one key would do), act() (do it). */
import { tags } from './tags.js?v=234';
import { bar, hush } from './brain.js?v=234';
import * as THREE from 'three';
import { createPeople, rigOf, armTo, palmOf, palmFor, holdIn, easeHand, CANCEL } from './people.js?v=234';
import { mouthfuls, HOLD } from './acts.js?v=234';
export { mouthfuls };
import { createVoice } from './voice.js?v=234';
import { createCrowd } from './crowd.js?v=234';
import { createCompany } from './company.js?v=234';
import { createStaff } from './staff.js?v=234';
import { createCommute } from './commute.js?v=234';
import { team } from '../team.js?v=234';

const SCENES = { build: 1, understand: 1, quote: 1, papers: 1, 'free-sample': 1, contact: 1, studio: 1, showroom: 1, packages: 1, 'go-live': 1, approval: 1, handover: 1, 'after-care': 1, home: 1, flats: 1, flats2: 1 };
/* what is finished is on for everyone; the rest (the counter, the food, the other people) on unless ?life=min */
export const FULL = !/[?&]life=min/.test(location.search);
const V = THREE.Vector3, UP = new V(0, 1, 0); const _look = new V();

export function createLife(env, ctx) {       /* ctx: { foot, places, solids, q } */
  const people = createPeople(env), voice = createVoice();
  const getFood = () => import('../food/props.js?v=' + (window.MC && MC.V || 1)).then((m) => m.createFood(env));   /* a set of things per place, thrown away with it */
  const player = { on: false, w: new V(), th: 0, seated: false, v: 0, rig: null, mode: '' };
  let scene = null, carry = null, pr = null, prRoot = null;
  let farFood = null;   /* the cups and plates of what is fetched for him from another building: they belong to no room, so they outlast any */
  const _lp = new V(), _t = new V(), _m = new V(), _r = new V(), _f = new V(), _g = new V(), _pole = new V();

  /* what the player holds. it: { kind: 'coffee' | 'burger' | 'pizza', main (cup or plate, an Object3D in the world), food? (what lies on the plate), n, bite(left), plateTop? } */
  function give(it) {
    carry = it; it.host = it.main.parent; { const e = new THREE.Euler(); it.host.updateWorldMatrix(true, false); e.setFromQuaternion(it.host.getWorldQuaternion(new THREE.Quaternion()), 'YXZ'); it.hostYaw = e.y; } it.k = 0; it.tilt = 0; it.w = 0; it.lifted = false; it.hold = Object.assign({ tilt: 0 }, it.kind === 'coffee' ? HOLD.cup : it.kind === 'burger' ? HOLD.burger : HOLD.slice);
    it.eat = mouthfuls({ n: it.n, every: [1e9, 1e9], first: 1e9 /* never by itself: each bite or sip is asked for (alt 'E') */, hold: it.kind === 'coffee' ? 1.0 : 0.7,
      can: () => player.on && player.v < 0.15 && (it.kind === 'coffee' || player.seated),
      hand: (k, tilt) => { it.k = k; it.tilt = tilt; }, bite: (left) => it.bite(left) });
  }
  /* seated at a table, what he has stands on it, not on his lap: is there a top in front of him at table height? { tab: its height (world) or null, fwd } */
  function tableAhead() {
    const f = ctx.foot, th = f.st.th, base = player.w, P = ctx.places, g = f.st.g, fx = Math.sin(th), fz = Math.cos(th), rx = -Math.cos(th), rz = Math.sin(th), at = (d, y) => P.solid(base.x + fx * d, g + y, base.z + fz * d);
    /* a small table a place has named (a café table: one leg, chairs close in; the grid cannot tell it from a wall) */
    let named = null; for (const p of P.list) if (p.tops) for (const tp of p.tops) if (Math.hypot(base.x + fx * 0.1 - tp.x, base.z + fz * 0.1 - tp.z) < tp.r) named = tp;
    let open = 0; for (const d of [0.2, 0.35]) for (const o of [-0.22, 0, 0.22]) if (!P.solid(base.x + fx * d + rx * o, g + 0.3, base.z + fz * d + rz * o)) open++;   /* open underneath, but for a leg: a table, not a counter or a wall */
    return { fwd: named ? 0.1 : 0.06,   /* the cup stands a forearm's length in: nearer, the wrist had to turn in through it */ tab: named ? g + named.h : at(0.2, 0.7) && at(0.35, 0.7) && open >= 2 ? g + 0.742 : null };
  }
  function takeBack() { const c = carry; carry = null; if (c) { c.main.visible = true; if (c.food) c.food.scale.setScalar(1); } return c; }
  const _lip = new V(), _l2 = new V(), _pa = new V(), _e = new THREE.Euler();
  /* one arm of the player's to a palm point (world), what was learnt last frame about wrist and palm carried over */
  function arm(side, palm, w, key) {
    const rig = player.rig, it = carry; _pole.set(0, -1, 0).addScaledVector(_r, side === 'R' ? 0.35 : -0.35).addScaledVector(_f, -0.3);
    const off = it[key] || (it[key] = new V()); _pa.copy(palm).add(off); armTo(rig, side, _pa, _pole, w); return off;
  }
  const learn = (side, off, dt) => { player.rig[side][2].getWorldPosition(_pa); palmOf(player.rig, side, _lp); _pa.sub(_lp); off.lerp(_pa, Math.min(1, dt * 10)); };
  const toHost = (o, p, yaw) => { _pa.copy(p); carry.host.worldToLocal(_pa); o.position.copy(_pa); o.rotation.set(0, yaw - (carry.hostYaw || 0), 0); };
  function carryTick(dt) {
    const it = carry, f = ctx.foot, th = f.st.th, rig = player.rig; _f.set(Math.sin(th), 0, Math.cos(th)); _r.set(-Math.cos(th), 0, Math.sin(th));
    it.eat.tick(dt);
    const sat = player.seated, base = player.w, hk = (f.who.height || 1.77) / 1.77, kind = it.kind, plate = kind !== 'coffee';
    /* seated at a table, what he has stands on it, not on his lap: is there a top in front of him at table height? */
    if (!sat) it.tab = undefined; else if (it.tab === undefined) { const tb = tableAhead(); it.fwd = tb.fwd; it.tab = tb.tab; }
    const tab = sat ? it.tab : null;
    it.w = Math.min(1, it.w + dt * 3);
    /* at a table he leans in over his plate a little */
    if (rig && rig.B.Spine1) { const b = rig.B.Spine1; if (b.rotation.x === it.spSet) b.rotation.x -= it.spAdd; const add = sat && tab != null && plate ? 0.2 * it.w : 0; b.rotation.x += add; it.spSet = b.rotation.x; it.spAdd = add; }
    if (rig) { rig.B.Head.getWorldPosition(_m); _m.addScaledVector(UP, (it.kind === 'coffee' ? -0.05 : -0.065) * hk).addScaledVector(_f, 0.1 * hk); } else _m.copy(base).addScaledVector(UP, 1.56 * hk).addScaledVector(_f, 0.1);
    const k = it.k, H = it.hold;
    if (!plate) {
      /* the cup: by the chest standing, over the thigh seated; its lip to the mouth for a sip */
      H.tilt = it.tilt * 0.75;
      if (sat && tab != null) { _lip.copy(base).addScaledVector(_r, 0.25).addScaledVector(_f, it.fwd); _lip.y = tab + 0.068; } else if (sat) _lip.copy(base).addScaledVector(_r, 0.19).addScaledVector(_f, -0.12).addScaledVector(UP, 0.76 * hk); else _lip.copy(base).addScaledVector(_r, 0.2).addScaledVector(_f, 0.27).addScaledVector(UP, 1.14 * hk);
      _lip.lerp(_m, k); _lip.y += Math.sin(k * Math.PI) * 0.04;
      palmFor(H, 'R', th, _lip, _g);
      if (rig) { const off = arm('R', _g, it.w, 'offR'); H.obj = it.main; holdIn(rig, 'R', H, th, it.w); learn('R', off, dt); }
      else { _g.addScaledVector(_r, -0.046).addScaledVector(UP, -0.036); toHost(it.main, _g, th); if (f.who.hold) { _pa.copy(_g).addScaledVector(_r, 0.05).addScaledVector(UP, 0.04); f.who.hold(_pa, it.w); } }   /* a body with no rig of ours (the client): its own hand goes to the cup */
      return;
    }
    /* a plate: on the right palm, level, in front of him while he stands; on his lap when he sits, and then he eats from it */
    const P = HOLD.plate;
    if (!sat) {
      _g.copy(base).addScaledVector(_r, 0.17).addScaledVector(_f, 0.33).addScaledVector(UP, 1.0 * hk);
      if (rig) { const off = arm('R', _g, it.w, 'offR'); P.obj = it.main; holdIn(rig, 'R', P, th, it.w); P.obj = null; learn('R', off, dt); }
      else { toHost(it.main, _g, th); if (f.who.hold) { _pa.copy(_g).addScaledVector(UP, -0.03); f.who.hold(_pa, it.w); } }
      if (it.food) { it.food.position.copy(it.main.position); it.food.position.y += it.plateTop || 0.012; it.food.quaternion.copy(it.main.quaternion); if (H.yaw) it.food.rotateY(H.yaw); }
      return;
    }
    if (tab != null) { _l2.copy(base).addScaledVector(_f, -0.06); _l2.y = tab; } else _l2.copy(base).addScaledVector(_f, -0.2).addScaledVector(UP, 0.585 * hk); toHost(it.main, _l2, th);
    const gone = !it.food || !it.food.visible, up = k > 0.02 && !gone;
    /* where the food's lip is: on the plate, or on its way to the mouth */
    _lip.copy(_l2).addScaledVector(UP, (it.plateTop || 0.012) + (H.lipY || 0)).addScaledVector(_f, -(H.lipR || 0)); if (up) { _lip.lerp(_m, k); _lip.y += Math.sin(k * Math.PI) * 0.05; }
    H.tilt = kind === 'burger' ? it.tilt * 0.3 : 0;
    if (rig) {
      if (up || it.lifted) {
        it.lifted = up; palmFor(H, 'R', th, _lip, _g); const off = arm('R', _g, it.w, 'offR'); H.obj = it.food; holdIn(rig, 'R', H, th, it.w); learn('R', off, dt);
        if (kind === 'burger') { palmFor(H, 'L', th, _lip, _g); const o2 = arm('L', _g, it.w, 'offL'); H.obj = null; holdIn(rig, 'L', H, th, it.w); learn('L', o2, dt); }
      } else {
        /* between bites: the hands on the rim of the plate */
        /* (at a table: either side of it and nearer him, by the table's edge, so the forearms lie along the top and the elbows hang) */
        const sp = tab != null ? 0.21 : 0.125, bk = tab != null ? -0.2 : 0;
        _g.copy(_l2).addScaledVector(_r, sp).addScaledVector(_f, bk).addScaledVector(UP, 0.03); learn('R', arm('R', _g, it.w, 'offR'), dt);
        _g.copy(_l2).addScaledVector(_r, -sp).addScaledVector(_f, bk).addScaledVector(UP, 0.03); learn('L', arm('L', _g, it.w, 'offL'), dt);
      }
    }
    if (it.food && !(rig && it.lifted)) { _g.copy(_l2).addScaledVector(UP, it.plateTop || 0.012); if (up) _g.copy(_lip); toHost(it.food, _g, th + (H.yaw || 0)); if (!rig && up && f.who.hold) { _pa.copy(_g).addScaledVector(_r, 0.04).addScaledVector(UP, -0.02); f.who.hold(_pa, 1); } }
  }

  let crowd = null, company = null, staff = null, staffT = 0, commute = null, out = null, outP = null, moved = false;
  const api = {
    people, voice, player, get out() { return out; }, get crowd() { return crowd; }, get commute() { return commute; }, get staff() { return staff; },
    /* whoever is out with him just now (js/npc/company.js) */
    get company() { return company || (company = createCompany(env, { people, player, places: ctx.places, solids: ctx.solids, foot: ctx.foot, drive: ctx.drive, car: ctx.car, day: ctx.day, watch: () => api.watch, fixtures: () => api.fixtures, scene: () => api.scene, carry: () => carry, food: () => (farFood || (farFood = getFood())), give: (it) => give(it) })); },
    update(dt) {
      tags.step();
      const f = ctx.foot; player.on = f.active; player.mode = f.mode; player.seated = f.mode === 'sat'; player.chair = f.chair; player.car = ctx.drive ? ctx.drive.st : null; player.inside = !!f.inside; player.v = f.active ? f.st.v : 0; player.th = f.st.th;
      if (f.active) player.w.set(f.st.x, f.st.y, f.st.z); else player.w.set(ctx.drive.st.x, 0, ctx.drive.st.z);
      if (f.who.real && prRoot !== f.who.group.children[0]) { prRoot = f.who.group.children[0]; pr = rigOf(prRoot); } player.rig = f.who.real ? pr : null;
      /* his empty hands hang eased, not flat and spread (a hand that holds something is shaped by what it holds) */
      if (player.rig && f.active) { const full = !!carry; easeHand(player.rig, 'R', full ? 0 : 1); easeHand(player.rig, 'L', full ? 0 : 1); }
      /* the place whose inside stands: bring its life; any other: let it go */
      let want = null; for (const p of ctx.places.list) if (p.it && SCENES[p.id]) { want = p; break; }
      if (scene && (scene.place !== want || scene.it !== (want && want.it))) { if (carry && !carry.free) { const c = takeBack(); if (c.main.parent) c.main.parent.remove(c.main); if (c.food && c.food.parent) c.food.parent.remove(c.food); } const s = scene; scene = null; s.dead = true; if (s.live) s.live.dispose(); voice.unload(s.id); voice.hush(); hush(); { const sb = document.getElementById('mcw-sub'); if (sb) sb.textContent = ''; }   /* and the words themselves go, so nothing of the last place can show in the next */ }
      if (want && !scene) {
        const s = scene = { place: want, it: want.it, id: want.id, live: null, dead: false };
        Promise.all([import('./at/' + (want.id === 'flats2' ? 'flats' : want.id) + '.js?v=' + (window.MC && MC.V || 1)), FULL ? getFood() : null, want.id === 'home' || /^flats/.test(want.id) ? null : voice.load(want.id), people.loadMotions()]).then(([mod, fd]) => { if (s.dead) return null; return mod.default({ env, host: want.inner.host, place: want, people, voice, food: fd, player, life: api, q: ctx.q, solids: ctx.solids, foot: ctx.foot, day: ctx.day }); })
          .then((live) => { if (!live) return; if (s.dead) { live.dispose(); return; } s.live = live; }).catch((e) => { if (e !== CANCEL) { console.error(e); (window.MCW && MCW.errors || []).push('life: ' + (e && e.message || e)); } });
      }
      if (scene && scene.live) scene.live.tick(dt);
      if (company) company.update(dt);
      /* the people he has taken on, at their posts (js/npc/staff.js) */
      if (FULL) { if (!staff) { staff = createStaff(env, { life: api, people, player, places: ctx.places, solids: ctx.solids, day: ctx.day }); team.where = (m) => staff.where(m); } staff.update(dt); staffT += dt; if (staffT > 2) { staffT = 0; team.redraw(); } }
      /* whoever is walking between home and work just now (js/npc/commute.js) */
      if (FULL && !ctx.places.building) { if (!commute) commute = createCommute(env, { people, player, places: ctx.places, solids: ctx.solids, life: api }); commute.update(dt); }
      /* what stands out on the pavements (js/npc/out.js): fetched once he has set off, never before the start */
      if (FULL && !ctx.places.building) { if (!moved && (f.active || (ctx.drive && Math.abs(ctx.drive.st.v || 0) > 0.5))) moved = true; if (moved && !out && !outP) outP = import('./out.js?v=' + (window.MC && MC.V || 1)).then((m) => { out = m.createOut(env, { life: api, people, player, places: ctx.places, solids: ctx.solids, foot: f, drive: ctx.drive, car: ctx.car, day: ctx.day }); }).catch((e) => { console.error(e); (window.MCW && MCW.errors || []).push('out: ' + (e && e.message || e)); }); if (out) out.update(dt); }
      if (carry && f.active) { carryTick(dt); /* looking through his eyes he is hidden: so is what he holds */ const vis = f.who.group.visible; carry.main.visible = vis; if (carry.food) carry.food.scale.setScalar(vis ? 1 : 1e-4); }
      voice.tick(dt);
      if (FULL && (crowd || !ctx.places.building)) { if (!crowd) crowd = createCrowd(env, { life: api, people, player, solids: ctx.solids, places: ctx.places, drive: ctx.drive, foot: f, q: ctx.q }); crowd.update(dt); }
      if (f.active) { env.camera.getWorldDirection(_look); const l = Math.hypot(_look.x, _look.z); if (l > 0.05) bar.look(player.w.x, player.w.z, _look.x / l, _look.z / l); }
      bar.here(player.w.x, player.w.z, f.active && player.on, player.w.y); bar.tick();
    },
    get scene() { return scene && scene.live; }, get sceneId() { return scene ? scene.id : ''; },
    /* whoever runs the building whose inside stands (the guided journey's speak gate), or null */
    managerInfo() { return scene && scene.live && scene.live.managerInfo ? scene.live.managerInfo() : null; }, pending: null, /* a screen that is playing where he is: { x, y, z } in the world, or null */ watch: null, /* things in the room he is in that a person can work, by the label they have among things: { what(), use() } */ fixtures: {}, get carry() { return carry; }, give, takeBack,
    /* seated: the table in front of the player and where a cup or a plate would stand on it (world), or null */
    table(kind) { const f = ctx.foot; if (!f.active || f.mode !== 'sat') return null; const tb = tableAhead(), th = f.st.th, b = player.w, fx = Math.sin(th), fz = Math.cos(th), rx = -Math.cos(th), rz = Math.sin(th);
      return kind === 'coffee' ? { tab: tb.tab, x: b.x + rx * 0.25 + fx * tb.fwd, z: b.z + rz * 0.25 + fz * tb.fwd } : { tab: tb.tab, x: b.x - fx * 0.06, z: b.z - fz * 0.06 }; },
    /* the other things he can do just now, each on its own key */
    alts() { const f = ctx.foot, out = []; if (!f.active) return out;
      if (carry && carry.eat.left > 0 && !carry.eat.busy && player.v < 0.15 && (f.mode === 'sat' || (f.mode === 'walk' && carry.kind === 'coffee'))) out.push({ key: 'E', label: carry.kind === 'coffee' ? 'Take a sip' : 'Take a bite' });
      if (scene && scene.live && scene.live.alts) for (const a of scene.live.alts() || []) out.push(a);
      if (api.out) for (const a of api.out.alts()) out.push(a);
      return out; },
    alt(key) { const a = api.alts().find((x) => x.key === key); if (!a) return false; if (a.run) { a.run(); return true; } if (key === 'E' && carry) { carry.eat.now(); return true; } return false; },
    /* what the one key would do here, in words, or '' */
    hint() { const f = ctx.foot; if (!f.active || f.mode !== 'walk') return ''; return (scene && scene.live && scene.live.hint()) || (out ? out.hint() : '') || ''; },
    act() { const f = ctx.foot; if (!f.active || f.mode !== 'walk') return false; if (scene && scene.live && scene.live.hint()) return !!scene.live.act(); return out && out.hint() ? !!out.act() : false; }
  };
  return api;
}
