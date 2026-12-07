/* Mind Curator World — the life in the places. When a place's inside has been built (places.js does that as someone
   comes near), its people, their voices and their things are fetched and set going; when the inside is thrown away, so
   are they. One place at a time, so a phone only ever holds one room of people. What each place holds is in js/npc/at/<id>.js.
   This file also looks after what the player carries: a cup or a plate in his hand, the sips and bites, by hand over his clips.
   The page gets three things from here: update(dt) each frame, hint() (what the one key would do), act() (do it). */
import * as THREE from 'three';
import { createPeople, rigOf, armTo, gripOf, CANCEL } from './people.js';
import { createVoice } from './voice.js';

const SCENES = { build: 1 };
/* what is finished is on for everyone; the rest (the counter, the food, the other people) only with ?life=all until it is */
export const FULL = /[?&]life=all/.test(location.search);
const V = THREE.Vector3, UP = new V(0, 1, 0);
const sm = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

/* lifting something to the mouth and back, again and again: used by the player and by everyone else.
   o: { n (how many sips or bites it holds), every: [lo, hi] seconds, can() => may he now, hand(k, tilt) => put the hand k of the way to the mouth, bite(left) } */
export function mouthfuls(o) {
  let left = o.n, t = o.first == null ? 2.5 : o.first, ph = 0, k = 0, bit = false;
  return { get left() { return left; }, get busy() { return ph > 0; },
    tick(dt) {
      if (ph === 0) { o.hand(0, 0); if (left <= 0 || !o.can()) { t = Math.max(t, 1.2); return; } t -= dt; if (t <= 0) { ph = 1; k = 0; } return; }
      if (ph === 1) { k += dt / 0.8; o.hand(sm(k), sm(k) * 0.25); if (k >= 1) { ph = 2; k = 0; } }
      else if (ph === 2) { k += dt / (o.hold || 0.7); o.hand(1, 0.25 + Math.sin(Math.min(1, k) * Math.PI) * 0.75); if (k >= 0.5 && !bit) { bit = true; left -= 1; o.bite(left); } if (k >= 1) { ph = 3; k = 0; bit = false; } }
      else { k += dt / 0.9; o.hand(1 - sm(k), (1 - sm(k)) * 0.25); if (k >= 1) { ph = 0; t = o.every[0] + Math.random() * (o.every[1] - o.every[0]); } }
    } };
}

export function createLife(env, ctx) {       /* ctx: { foot, places, solids, q } */
  const people = createPeople(env), voice = createVoice();
  const getFood = () => import('../food/props.js?v=' + (window.MC && MC.V || 1)).then((m) => m.createFood(env));   /* a set of things per place, thrown away with it */
  const player = { on: false, w: new V(), th: 0, seated: false, v: 0, rig: null, mode: '' };
  let scene = null, carry = null, pr = null, prRoot = null;
  const _t = new V(), _m = new V(), _r = new V(), _f = new V(), _g = new V(), _pole = new V();

  /* what the player holds. it: { kind: 'coffee' | 'burger' | 'pizza', main (cup or plate, an Object3D in the world), food? (what lies on the plate), n, bite(left), plateTop? } */
  function give(it) {
    carry = it; it.host = it.main.parent; { const e = new THREE.Euler(); it.host.updateWorldMatrix(true, false); e.setFromQuaternion(it.host.getWorldQuaternion(new THREE.Quaternion()), 'YXZ'); it.hostYaw = e.y; } it.k = 0; it.tilt = 0; it.w = 0;
    it.eat = mouthfuls({ n: it.n, every: it.kind === 'coffee' ? [3.2, 5.5] : [3.6, 6], first: 1.6, hold: it.kind === 'coffee' ? 0.9 : 0.6,
      can: () => player.on && player.v < 0.15 && (it.kind === 'coffee' || player.seated),
      hand: (k, tilt) => { it.k = k; it.tilt = tilt; }, bite: (left) => it.bite(left) });
  }
  function takeBack() { const c = carry; carry = null; return c; }
  function carryTick(dt) {
    const it = carry, f = ctx.foot, th = f.st.th; _f.set(Math.sin(th), 0, Math.cos(th)); _r.set(-Math.cos(th), 0, Math.sin(th));
    it.eat.tick(dt);
    const sat = player.seated, base = player.w, hk = (f.who.height || 1.77) / 1.77;
    /* where the hand rests: in front of the chest standing; on the thigh, or holding what is on the lap, seated */
    const plate = it.kind !== 'coffee';
    if (sat) _t.copy(base).addScaledVector(_r, plate ? 0.1 : 0.17).addScaledVector(_f, plate ? -0.16 : -0.2).addScaledVector(UP, (plate ? 0.66 : 0.63) * hk);
    else _t.copy(base).addScaledVector(_r, 0.2).addScaledVector(_f, 0.3).addScaledVector(UP, (plate ? 0.98 : 1.04) * hk);
    if (player.rig) { player.rig.B.Head.getWorldPosition(_m); _m.addScaledVector(UP, 0.03 * hk).addScaledVector(_f, 0.13 * hk).addScaledVector(_r, 0.02); } else _m.copy(base).addScaledVector(UP, 1.6 * hk).addScaledVector(_f, 0.12);
    it.w = Math.min(1, it.w + dt * 3);
    const k = plate && !sat ? 0 : it.k; _g.copy(_t).lerp(_m, k); _g.y += Math.sin(k * Math.PI) * 0.04;
    const obj = plate ? it.food : it.main, put = (o, p, yaw, tilt) => { _pole.copy(p); it.host.worldToLocal(_pole); o.position.copy(_pole); o.rotation.set(0, yaw - (it.hostYaw || 0), 0); if (tilt) o.rotateX(-tilt); };
    if (player.rig) {
      _pole.set(0, -1, 0).addScaledVector(_r, 0.35).addScaledVector(_f, -0.3);
      it.off = it.off || new V(); _t.copy(_g).add(it.off); armTo(player.rig, 'R', _t, _pole, it.w); player.rig.R[2].getWorldPosition(_t); gripOf(player.rig, 'R', _g); _t.sub(_g); it.off.lerp(_t, Math.min(1, dt * 10));
      if (plate && sat) { _pole.set(0, -1, 0).addScaledVector(_r, -0.35).addScaledVector(_f, -0.3); _m.copy(base).addScaledVector(_r, -0.13).addScaledVector(_f, -0.2).addScaledVector(UP, 0.64 * hk); armTo(player.rig, 'L', _m, _pole, it.w); }
    }
    if (!plate) put(it.main, _g.addScaledVector(UP, -0.035), th + 1.2, it.tilt * 0.9);
    else {
      /* the plate: in the hand while he stands, on his lap when he sits; the food on it until it is lifted */
      if (sat) _m.copy(base).addScaledVector(_f, -0.2).addScaledVector(UP, 0.585 * hk); else _m.copy(_g).addScaledVector(UP, 0.012).addScaledVector(_f, 0.03);
      put(it.main, _m, th, 0);
      if (it.food) { if (sat && k > 0.02) put(it.food, _g.addScaledVector(UP, -0.02), th, it.tilt * 0.8); else put(it.food, _m.addScaledVector(UP, it.plateTop || 0.012), th, 0); }
    }
  }

  const api = {
    people, voice, player,
    update(dt) {
      const f = ctx.foot; player.on = f.active; player.mode = f.mode; player.seated = f.mode === 'sat'; player.v = f.active ? f.st.v : 0; player.th = f.st.th;
      if (f.active) player.w.set(f.st.x, f.st.y, f.st.z); else player.w.set(ctx.drive.st.x, 0, ctx.drive.st.z);
      if (f.who.real && prRoot !== f.who.group.children[0]) { prRoot = f.who.group.children[0]; pr = rigOf(prRoot); } player.rig = f.who.real ? pr : null;
      /* the place whose inside stands: bring its life; any other: let it go */
      let want = null; for (const p of ctx.places.list) if (p.it && SCENES[p.id]) { want = p; break; }
      if (scene && (scene.place !== want || scene.it !== (want && want.it))) { if (carry) { const c = takeBack(); if (c.main.parent) c.main.parent.remove(c.main); if (c.food && c.food.parent) c.food.parent.remove(c.food); } const s = scene; scene = null; s.dead = true; if (s.live) s.live.dispose(); voice.unload(s.id); }
      if (want && !scene) {
        const s = scene = { place: want, it: want.it, id: want.id, live: null, dead: false };
        Promise.all([import('./at/' + want.id + '.js?v=' + (window.MC && MC.V || 1)), FULL ? getFood() : null, voice.load(want.id), people.loadMotions()]).then(([mod, fd]) => { if (s.dead) return null; return mod.default({ env, host: want.inner.host, place: want, people, voice, food: fd, player, life: api, q: ctx.q, solids: ctx.solids }); })
          .then((live) => { if (!live) return; if (s.dead) { live.dispose(); return; } s.live = live; }).catch((e) => { if (e !== CANCEL) { console.error(e); (window.MCW && MCW.errors || []).push('life: ' + (e && e.message || e)); } });
      }
      if (scene && scene.live) scene.live.tick(dt);
      if (carry && f.active) carryTick(dt);
      voice.tick(dt);
    },
    get scene() { return scene && scene.live; }, get carry() { return carry; }, give, takeBack,
    /* what the one key would do here, in words, or '' */
    hint() { const f = ctx.foot; if (!f.active || f.mode !== 'walk' || !scene || !scene.live) return ''; return scene.live.hint() || ''; },
    act() { const f = ctx.foot; if (!f.active || f.mode !== 'walk' || !scene || !scene.live || !scene.live.hint()) return false; return !!scene.live.act(); }
  };
  return api;
}
