/* Mind Curator World — inside Contact: the vault behind the round window. A bench along each side, built into the curve of the wall,
   a runner down the middle to the desk, a stool at the desk, the three ways to reach the studio on small brass plates by the benches.
   Same local metres as js/lm/contact.js. */
import * as THREE from 'three';
import { kit } from '../kit.js';
import { furniture, fittings, roomMats, settle, room, note } from '../inkit.js';
import { RM } from '../lm/contact.js';

export default async function ({ env, manager, M: M0 }, host) {
  const G = new THREE.Group(), seats = [], PI = Math.PI, C = (window.MC || {}).CONFIG || {};
  const { M, own, mk } = roomMats(M0, ({ std, tint }) => ({
    oakW: (() => { const m = tint(M0.oak, 0xcbb593, 0.3); m.emissive = new THREE.Color(0xffc48a); m.emissiveMap = m.map; m.emissiveIntensity = 0.3; return m; })(),
    brass: std({ color: 0xa3854f, metalness: 1, roughness: 0.3 }), cush: std({ color: 0x8a5a3c, roughness: 0.8, emissive: 0x3a1c0c, emissiveIntensity: 0.3 }), run: std({ color: 0x6a3e2a, roughness: 1, emissive: 0x2a140a, emissiveIntensity: 0.3 }) }));
  const K = kit(M), L = fittings(env, K, G, mk), F = furniture(K, seats, { fabric: 'cush', base: 'brass', wood: 'oakW', leg: 'brass', hide: 'cush' });
  const ox = RM.OX, y = RM.Y, za = 0.15, zb = 2.75, zc = (za + zb) / 2, l = zb - za;

  /* the two benches: an oak seat on a solid oak front that meets the curve of the wall, a long cushion, a brass foot rail */
  for (const s of [-1, 1]) { const x = ox + s * 1.42;
    K.box('oakW', 0.62, 0.06, l, x, y + 0.4, zc, 'z'); K.box('oakW', 0.04, 0.38, l, x - s * 0.29, y + 0.19, zc, 'z'); K.box('cush', 0.54, 0.07, l - 0.1, x + s * 0.02, y + 0.465, zc); K.box('brass', 0.03, 0.03, l, x - s * 0.33, y + 0.06, zc);
    for (let i = 0; i < 3; i++) seats.push([x - s * 0.05, y, za + (i + 0.5) * l / 3, -s * PI / 2]); }
  K.box('run', 1.2, 0.012, 4.4, ox, y + 0.006, 0.9);
  F.stool(ox, y, RM.DZ + 0.75, PI);
  /* by each bench, at eye level when seated: one way to reach the studio */
  const ways = [['WhatsApp', C.PHONE_LABEL], ['Email', C.EMAIL], ['Instagram', C.INSTAGRAM ? '@' + C.INSTAGRAM : '']].filter((w) => w[1]);
  ways.forEach(([k, v], i) => { const s = i % 2 ? 1 : -1, z = i === 2 ? 2.35 : 1.3, r = Math.sqrt(RM.IR * RM.IR - Math.pow(1.5 - RM.OY, 2)) - 0.06;
    L.framed(note(env, 1.3, 0.5, { k, t: [v], ts: String(v).length > 20 ? 5.2 : 8, glow: 0.8 }), 1.3, 0.5, ox + s * r, 1.5, z, -s * PI / 2, 'brass'); });

  settle(K, G, /^(lamp|rug|rugL|shade|lit|run)$/);
  return room(G, seats, own, L);
}
