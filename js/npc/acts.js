/* Mind Curator World — what people do with their hands: sip from a cup, eat from a plate, work at a keyboard, take a call.
   Each is laid over a person from people.js (seated or standing). Nothing here knows about any building.
   How a thing is held is in HOLD (see holdIn in people.js): the palm faces it, the fingers close round it. */
import * as THREE from 'three';
import { palmFor } from './people.js?v=221roadclear1';

const V = THREE.Vector3, PI = Math.PI;
const sm = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

/* r: palm to the thing's axis. mid: how far up it the palm is. lipY, lipR: the point that goes to the mouth (up its axis, and out towards the mouth) */
export const HOLD = {
  cup: { grip: 'wrap', r: 0.034, mid: 0.036, lipY: 0.066, lipR: 0.036, curl: 1 },
  burger: { grip: 'wrap', r: 0.05, mid: 0.036, lipY: 0.04, lipR: 0.05, curl: 0.5, yaw: PI },      /* its bitten side is its +z: turned to the mouth */
  slice: { grip: 'under', lipY: 0.012, lipR: 0.085, curl: 1 },                                      /* lies on the fingers, its tip to the mouth */
  plate: { grip: 'under', curl: 1 },
  rest: { grip: 'keys', tap: 0, curl: 0.3 }                                                       /* nothing in it: the hand lies on the table, palm down, fingers eased */
};

/* where P's palm goes (his host's metres) to take or set down a thing standing at x, y, z */
const _lip = new V();
export function palmAt(P, side, spec, x, y, z, out) {
  const f = [Math.sin(P.th), Math.cos(P.th)];
  if (spec.grip === 'under') return out.set(x - f[0] * 0.1, y + 0.025, z - f[1] * 0.1);
  _lip.set(x - f[0] * spec.lipR, y + spec.lipY, z - f[1] * spec.lipR); return palmFor(Object.assign({}, spec, { tilt: 0 }), side, P.th, _lip, out);
}

/* lifting something to the mouth and back, again and again: used by the player and by everyone else.
   o: { n (how many sips or bites it holds), every: [lo, hi] seconds, can() => may he now, hand(k, tilt) => put the hand k of the way to the mouth, bite(left) } */
export function mouthfuls(o) {
  let left = o.n, t = o.first == null ? 2.5 : o.first, ph = 0, k = 0, bit = false, pinned = null;
  return { get left() { return left; }, get busy() { return ph > 0; },
    /* for looking at it: hold the hand k of the way up (null lets it go on), or have the next one now */
    pin(pk, tilt) { pinned = pk == null ? null : [pk, tilt || 0]; }, now() { t = 0; },
    tick(dt) {
      if (pinned) { o.hand(pinned[0], pinned[1]); return; }
      if (ph === 0) { o.hand(0, 0); if (left <= 0 || !o.can()) { t = Math.max(t, 1.2); return; } t -= dt; if (t <= 0) { ph = 1; k = 0; } return; }
      if (ph === 1) { k += dt / (o.up || 1.0); o.hand(sm(k), sm(k) * 0.25); if (k >= 1) { ph = 2; k = 0; } }
      else if (ph === 2) { k += dt / (o.hold || 0.7); o.hand(1, 0.25 + Math.sin(Math.min(1, k) * PI) * 0.75); if (k >= 0.5 && !bit) { bit = true; left -= 1; o.bite(left); } if (k >= 1) { ph = 3; k = 0; bit = false; } }
      else { k += dt / (o.down || 1.1); o.hand(1 - sm(k), (1 - sm(k)) * 0.25); if (k >= 1) { ph = 0; t = o.every[0] + Math.random() * (o.every[1] - o.every[0]); } }
    } };
}

/* someone seated with a cup on the table in front of him. spot: [x, y, z] where the cup stands (the person's host metres). */
export function sipper(P, cup, spot, o = {}) {
  const N = o.n || 7, full = o.full == null ? 0.85 : o.full, mouth = new V(), lip = new V(), palm = new V(), it = Object.assign({ tilt: 0 }, HOLD.cup);
  const down = () => { cup.group.position.set(spot[0], spot[1], spot[2]); cup.group.rotation.set(0, P.th + 0.5, 0); };
  cup.setLevel(full); down();
  return mouthfuls({ n: N, every: o.every || [8, 15], first: o.first == null ? 3 + Math.random() * 5 : o.first, hold: 1.1, can: () => true, bite: (left) => cup.setLevel(full * left / N),
    hand(k, tilt) {
      if (k < 0.02) { if (P.held.R && P.held.R.obj) { P.hold('R', null); down(); if (P.rest) P.rest(); } return; }
      const f = [Math.sin(P.th), Math.cos(P.th)]; it.tilt = tilt * 0.75;
      lip.set(spot[0] - f[0] * it.lipR, spot[1] + it.lipY, spot[2] - f[1] * it.lipR); P.mouth(mouth); lip.lerp(mouth, k); lip.y += Math.sin(k * PI) * 0.04;
      palmFor(it, 'R', P.th, lip, palm); P.reach('R', palm.x, palm.y, palm.z);
      if (!(P.held.R && P.held.R.obj) && P.hand.R.near) P.hold('R', cup.group, it); if (P.held.R && P.held.R.obj) P.held.R.tilt = it.tilt;
    } });
}

/* someone seated with a burger on a plate in front of him: both hands take it up. spot: [x, y, z] the top of the plate under it. */
export function muncher(P, bg, spot, o = {}) {
  const N = o.n || 6, mouth = new V(), lip = new V(), palm = new V(), it = Object.assign({ tilt: 0 }, HOLD.burger);
  const down = () => { bg.group.position.set(spot[0], spot[1], spot[2]); bg.group.rotation.set(0, P.th + PI, 0); }; down();
  return mouthfuls({ n: N, every: o.every || [9, 16], first: o.first == null ? 5 + Math.random() * 5 : o.first, hold: 0.8, can: () => true, bite: (left) => { bg.setEaten(1 - left / N); if (left <= 0) bg.group.visible = false; },
    hand(k, tilt) {
      if (k < 0.02 || !bg.group.visible) { if (P.held.R && P.held.R.obj) { P.hold('R', null); P.hold('L', null); if (bg.group.visible) down(); if (P.rest) P.rest(); } return; }
      const f = [Math.sin(P.th), Math.cos(P.th)]; it.tilt = tilt * 0.3;
      lip.set(spot[0] - f[0] * it.lipR, spot[1] + it.lipY, spot[2] - f[1] * it.lipR); P.mouth(mouth); mouth.y -= 0.01; lip.lerp(mouth, k); lip.y += Math.sin(k * PI) * 0.04;
      palmFor(it, 'R', P.th, lip, palm); P.reach('R', palm.x, palm.y, palm.z); palmFor(it, 'L', P.th, lip, palm); P.reach('L', palm.x, palm.y, palm.z);
      if (!(P.held.R && P.held.R.obj) && P.hand.R.near && P.hand.L.near) { P.hold('R', bg.group, it); P.hold('L', null, it); }
      if (P.held.R && P.held.R.obj) { P.held.R.tilt = it.tilt; if (P.held.L) P.held.L.tilt = it.tilt; }
    } });
}
