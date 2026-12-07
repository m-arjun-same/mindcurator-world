/* Mind Curator World — the street in front of every landmark: a stone forecourt between the kerb and the plot, trees in
   stone-edged pits, benches, bollards along the kerb either side of the bay, planted beds down the sides, and street trees
   along the pavements between the lamps. */
import * as THREE from 'three';
import { SITE } from './city.js';
import { kit, V, tree, shrubs, bench, bollard, rnd } from './kit.js';
import { solids } from './solids.js';

export function buildStreet(env, M) {
  const S = SITE, Y = 0.15, root = new THREE.Group(); env.scene.add(root);
  for (const s of S.STOPS) {
    if (!s.lm || s.gate) continue;
    const G = new THREE.Group(); G.position.set(s.lm.x, Y, s.lm.z); G.rotation.y = s.lm.rot; root.add(G); s.fore = G; s.seatsOut = [];
    const K = kit(M), w = s.w, d = s.d, zf = d / 2, zk = zf + 5, R = rnd(s.along * 13 + w);
    /* forecourt: large stone slabs with a granite band at the kerb and at the plot */
    K.box('paving', w + 10, 0.03, 4.2, 0, 0.015, zf + 2.5); K.box('granite', w + 10, 0.035, 0.4, 0, 0.0175, zk - 0.2); K.box('granite', w + 10, 0.035, 0.4, 0, 0.0175, zf + 0.2);
    /* a tree each side in a pit with a stone kerb and low planting, a bench beside it */
    for (const sx of [-1, 1]) { const x = sx * (w / 2 + 2.6), z = zf + 2.5;
      for (const [bw, bd, bx, bz] of [[2.2, 0.16, 0, 1.02], [2.2, 0.16, 0, -1.02], [0.16, 1.88, 1.02, 0], [0.16, 1.88, -1.02, 0]]) K.box('granite', bw, 0.2, bd, x + bx, 0.1, z + bz);
      K.box('soil', 1.88, 0.06, 1.88, x, 0.05, z); shrubs(K, x - 0.85, z - 0.85, x + 0.85, z + 0.85, 0.06, Math.round(R() * 99), 0.35); tree(K, x, 0.06, z, 6.5 + R() * 2.5, Math.round(R() * 999));
      bench(K, x - sx * 3.2, 0, z + 0.6, 2, 0, 'oak'); for (const o of [-0.5, 0.5]) s.seatsOut.push([x - sx * 3.2 + o, 0, z + 0.6, 0]); }
    /* bollards along the kerb, left open where the bay is */
    for (let x = -w / 2 - 4; x <= w / 2 + 4.01; x += 2.4) if (Math.abs(x) > 5.2) bollard(K, x, 0, zk - 0.7, 0.85);
    /* planted beds down both sides of the plot */
    for (const sx of [-1, 1]) { const x = sx * (w / 2 + 2.2); K.box('dark', 1.7, 0.4, d - 1, x, 0.2, 0); K.box('soil', 1.5, 0.03, d - 1.2, x, 0.405, 0); shrubs(K, x - 0.7, -d / 2 + 0.6, x + 0.7, d / 2 - 0.6, 0.4, Math.round(R() * 99) + 3, 0.7); }
    K.done(G);
  }
  /* street trees along both pavements, between the lamps, wherever no landmark fronts the street */
  { const K = kit(M), R = rnd(77), busy = (x, z) => S.ALL.some(t => { if (!t.lm) return false; const sw = t.arm === 'S', ew = (sw ? t.d : t.w) / 2 + 9, ed = (sw ? t.w : t.d) / 2 + 9; return Math.abs(x - t.lm.x) < ew && Math.abs(z - t.lm.z) < ed; });
    const lowTier = env.q && env.q.tier === 0, gap = lowTier ? 34 : 17;
    for (let a = S.R_OUT + 16 + 8.5; a < 330; a += gap) for (const sd of [-1, 1]) for (const f of [(a, c) => [c, a], (a, c) => [a, c], (a, c) => [-a, c]]) {
      const p = f(a, sd * (S.A + 2.4)); if (busy(p[0], p[1])) continue;
      K.box('soil', 1.5, 0.04, 1.5, p[0], Y + 0.005, p[1]); for (const [bw, bd, bx, bz] of [[1.8, 0.14, 0, 0.82], [1.8, 0.14, 0, -0.82], [0.14, 1.5, 0.82, 0], [0.14, 1.5, -0.82, 0]]) K.box('granite', bw, 0.1, bd, p[0] + bx, Y + 0.05, p[1] + bz);
      tree(K, p[0], Y, p[1], 6 + R() * 3, Math.round(R() * 9999)); solids.circle(p[0], p[1], 0.2); }
    K.done(root);
  }
  return root;
}
