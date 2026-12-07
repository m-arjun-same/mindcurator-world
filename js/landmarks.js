/* Mind Curator World — the step landmarks. Each place is its own file in js/lm/, a building whose form says what its step is.
   A landmark file exports default async ({ env, manager, M }, G) => look point, building into group G in local metres:
   origin at the centre of its plot, y = 0 at the pavement, +z facing the street. */
import * as THREE from 'three';
import { SITE } from './city.js';
import { materials } from './kit.js';

export async function buildLandmarks(env, manager) {
  const M = materials(env), looks = {};
  for (const s of SITE.STOPS) {
    if (!s.lm) continue;
    const mod = await import('./lm/' + s.id + '.js');
    const G = new THREE.Group(); G.position.set(s.lm.x, 0.15, s.lm.z); G.rotation.y = s.lm.rot; env.scene.add(G);
    const L = await mod.default({ env, manager, M }, G), c = Math.cos(s.lm.rot), sn = Math.sin(s.lm.rot);
    looks[s.id] = { x: s.lm.x + L.x * c + L.z * sn, y: L.y, z: s.lm.z - L.x * sn + L.z * c };
  }
  return looks;
}
