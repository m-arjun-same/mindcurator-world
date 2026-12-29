/* Mind Curator World — the step landmarks. Each place is its own file in js/lm/, a building whose form says what its step is.
   A landmark file exports default async ({ env, manager, M }, G) => look point, building into group G in local metres:
   origin at the centre of its plot, y = 0 at the pavement, +z facing the street.
   It may also export `inside`: { yMax, tick?(dt, who, onFoot, G) } and the file js/in/<id>.js then holds its interior:
   export default async ({ env, manager, M }, G) => ({ group, seats, tick?, dispose }) built in the same local metres. */
import * as THREE from 'three';
import { SITE } from './city.js?v=228open2';
import { materials } from './kit.js?v=228open2';
import { places, plotBox, seatsOf } from './places.js?v=228open2';
import { lod } from './lod.js?v=228open2';

/* Only the landmarks round the start are built before the start screen. The rest are set out as empty plots (their ground is
   held shut: nobody can step onto a plot whose building is not there yet) and built one at a time once the start screen is up,
   nearest to the visitor first, each one followed by drawn frames so the page never stops. `near` is how far from the
   the start a landmark must stand to wait; who() says where the visitor is. */
export async function buildLandmarks(env, manager, _mats, near = 1e9) {
  const M = materials(env), looks = {}, made = [], wait = [];
  const build = async (e) => {
    const { s, G, mod } = e, L = e.L = await mod.default({ env, manager, M }, G), c = Math.cos(s.lm.rot), sn = Math.sin(s.lm.rot);
    const gr = s.grow || 1; Object.assign(looks[s.id], { x: s.lm.x + (L.x * c + L.z * sn) * gr, y: L.y, z: s.lm.z + (-L.x * sn + L.z * c) * gr });
    if (e.p) { e.p.seatsOut = seatsOf((s.seatsOut || []).concat(L.seats || []), s.fore || G); e.p.unbuilt = false; far(e); }
  };
  /* its lighter cut for when it is far off (js/lod.js): made once the building and its forecourt both stand */
  const far = (e) => { if (e.lod || !e.L || !e.p) return; e.lod = lod.add([e.G, e.s.fore], e.p.box, e.s.id); };
  for (const s of SITE.STOPS) {
    /* v228 ROOT CAUSE of the Enter loop: Plan A (v224) gave the Studio stop an
       lm, so this loop imported js/lm/studio.js — which does not exist (the
       Studio is built by js/studio.js, and places.add-ed there). The 404 threw
       on every boot -> retry -> page -> Enter -> page. Skip it here. */
    if (!s.lm || s.id === 'studio') continue;
    /* one landmark file missing/broken must never drop the whole world to the
       page again: import and first build are isolated per landmark */
    try {
      const mod = await import('./lm/' + s.id + '.js?v=228open2');
      const G = new THREE.Group(); G.position.set(s.lm.x, 0.15, s.lm.z); G.rotation.y = s.lm.rot; G.scale.set(s.grow || 1, 1, s.grow || 1);   /* wider/longer rooms, same heights: doors, stairs, lifts and seat heights keep working */ env.scene.add(G);
      const e = { s, G, mod, L: null, p: null }; looks[s.id] = { x: s.lm.x, y: 8, z: s.lm.z }; made.push(e);
      if (Math.hypot(s.lm.x + 43, s.lm.z + 150) > near) wait.push(e); else await build(e);
    } catch (err) { console.error('landmark ' + s.id, err); (window.MCW && MCW.errors || []).push('landmark ' + s.id + ': ' + (err && err.message || err)); looks[s.id] = { x: s.lm.x, y: 8, z: s.lm.z }; }
  }
  /* every landmark is a place a person can walk round; those with an inside are walked into (called once the street furniture exists) */
  function register() {
    for (const e of made) { const { s, G, mod, L } = e;
      const ins = mod.inside, roots = [G]; if (s.fore) roots.push(s.fore);
      const box = plotBox(s.lm.x, s.lm.z, s.w, s.d, s.lm.rot);
      e.p = places.add({ id: s.id, name: s.name, box, roots, yMax: (ins && ins.yMax) || 14,
        seatsOut: seatsOf((s.seatsOut || []).concat((L && L.seats) || []), s.fore || G),
        inner: ins ? { host: G, load: () => import('./in/' + s.id + '.js?v=' + (window.MC && (MC.PIN || MC.V) || 1)).then((m) => m.default({ env, manager, M }, G)) } : null,
        tick: ins && ins.tick ? (dt, who, onFoot) => ins.tick(dt, who, onFoot, G) : null });
      e.p.unbuilt = !L; far(e);
    }
  }
  /* build what waits, nearest first; resolves when every landmark stands */
  let all = null;
  /* see(lm): is that plot in front of the visitor's eyes? Those go up first, so that what rises later rises out of sight */
  let cur = null, seeing = () => false;
  function rest(who, pause, see) { if (all) return all; if (see) seeing = see; all = (async () => {
    while (wait.length) { const w = who(), key = (e) => Math.hypot(e.s.lm.x - w.x, e.s.lm.z - w.z) + (seeing(e.s.lm) ? 0 : 5000); wait.sort((a, b) => key(a) - key(b)); const e = cur = wait.shift();
      try { await build(e); cur = null; } catch (err) { cur = null; console.error(err); (window.MCW && MCW.errors || []).push('landmark ' + e.s.id + ': ' + (err && err.message || err)); if (e.p) e.p.unbuilt = false; }
      await pause(); } })(); return all; }
  return { looks, register, rest, get waiting() { return wait.length; },
    /* how many of those not yet standing are in front of his eyes */
    get inView() { let n = cur && seeing(cur.s.lm) ? 1 : 0; for (const e of wait) if (seeing(e.s.lm)) n++; return n; } };
}
