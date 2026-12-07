/* Mind Curator World — the step landmarks. Each place is its own file in js/lm/, a building whose form says what its step is.
   A landmark file exports default async ({ env, manager, M }, G) => look point, building into group G in local metres:
   origin at the centre of its plot, y = 0 at the pavement, +z facing the street.
   It may also export `inside`: { yMax, tick?(dt, who, onFoot, G) } and the file js/in/<id>.js then holds its interior:
   export default async ({ env, manager, M }, G) => ({ group, seats, tick?, dispose }) built in the same local metres. */
import * as THREE from 'three';
import { SITE } from './city.js';
import { materials } from './kit.js';
import { places, plotBox, seatsOf } from './places.js';

export async function buildLandmarks(env, manager) {
  const M = materials(env), looks = {}, made = [];
  for (const s of SITE.STOPS) {
    if (!s.lm) continue;
    const mod = await import('./lm/' + s.id + '.js');
    const G = new THREE.Group(); G.position.set(s.lm.x, 0.15, s.lm.z); G.rotation.y = s.lm.rot; env.scene.add(G);
    const L = await mod.default({ env, manager, M }, G), c = Math.cos(s.lm.rot), sn = Math.sin(s.lm.rot);
    looks[s.id] = { x: s.lm.x + L.x * c + L.z * sn, y: L.y, z: s.lm.z - L.x * sn + L.z * c };
    made.push({ s, G, mod, L });
  }
  /* every landmark is a place a person can walk round; those with an inside are walked into (called once the street furniture exists) */
  function register() {
    for (const { s, G, mod, L } of made) {
      const ins = mod.inside, roots = [G]; if (s.fore) roots.push(s.fore);
      const sw = s.arm === 'S', gate = !!s.gate;
      const box = gate ? plotBox(s.lm.x, s.lm.z, s.w, s.d, s.lm.rot, 4.6, 4.6) : plotBox(s.lm.x, s.lm.z, s.w, s.d, s.lm.rot);
      places.add({ id: s.id, name: s.name, box, roots, yMax: (ins && ins.yMax) || 14,
        seatsOut: seatsOf((s.seatsOut || []).concat(L.seats || []), s.fore || G),
        inner: ins ? { host: G, load: () => import('./in/' + s.id + '.js?v=' + (window.MC && MC.V || 1)).then((m) => m.default({ env, manager, M }, G)) } : null,
        tick: ins && ins.tick ? (dt, who, onFoot) => ins.tick(dt, who, onFoot, G) : null });
    }
  }
  return { looks, register };
}
