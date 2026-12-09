/* Mind Curator World — what is solid, read from the buildings themselves. A place's meshes are sampled into a grid of
   quarter-metre cells. Each cell keeps the heights of the surfaces a foot can stand on (anything that faces up) and, in
   eighth-of-a-metre layers, whether anything at all is there. From that one record a person on foot gets everything: the
   floor under him on any storey, stairs and ramps to climb, walls, rails and furniture that stop him, and the ceiling the
   camera must stay under. Nothing is registered by hand: whatever is drawn is what is solid.
   userData.ghost = true on a mesh or any parent leaves it out (foliage, doors that open, light, pictures on walls).
   userData.block = true makes it a thing to walk round, never a thing to stand on (soil, tree trunks, furniture). */
import * as THREE from 'three';

const CELL = 0.25, BIN = 0.125, GAP = 0.17, K = 28, MERGE = 0.19;   /* K: floors kept per cell; a stack of furnished rooms needs more than eight */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _m = new THREE.Matrix4(), _n = new THREE.Vector3(), _e = new THREE.Vector3();
const GHOST = { leaf: 1, leaf2: 1, leafCore: 1, glow: 1, light: 1 }, BLOCK = { soil: 1, bark: 1, water: 1 };

export function createVox(roots, box, y0 = -0.5, yMax = 40) {
  const nx = Math.ceil((box.x1 - box.x0) / CELL), nz = Math.ceil((box.z1 - box.z0) / CELL), NB = Math.ceil((yMax - y0) / BIN), NBY = Math.ceil(NB / 8);
  const bits = new Uint8Array(nx * nz * NBY), fl = new Float32Array(nx * nz * K).fill(NaN);
  function mark(x, y, z, up, block, cap) {
    if (y < y0 || y >= yMax) return; const ix = Math.floor((x - box.x0) / CELL), iz = Math.floor((z - box.z0) / CELL); if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) return;
    const c = iz * nx + ix, b = Math.floor((y - y0) / BIN); bits[c * NBY + (b >> 3)] |= 1 << (b & 7);
    if (block) { for (let q = b + 1, q1 = Math.min(NB, b + 12, cap == null ? NB : Math.floor((cap - y0) / BIN)); q < q1; q++) bits[c * NBY + (q >> 3)] |= 1 << (q & 7); return; }
    if (!up) return; const o = c * K; let free = -1;
    for (let i = 0; i < K; i++) { const v = fl[o + i]; if (v !== v) { if (free < 0) free = i; } else if (Math.abs(v - y) < MERGE) { if (y > v) fl[o + i] = y; return; } }
    if (free >= 0) { fl[o + free] = y; return; }
    /* full: keep the lowest floors, the ones a person can reach; roofs stacked above give way */
    let hi = 0; for (let i = 1; i < K; i++) if (fl[o + i] > fl[o + hi]) hi = i; if (y < fl[o + hi]) fl[o + hi] = y;
  }
  /* every triangle is covered with points no further apart than a cell */
  function tri(a, b, c, block, cap) {
    if (Math.min(a.y, b.y, c.y) >= yMax || Math.max(a.y, b.y, c.y) < y0) return 1;
    if (Math.max(a.x, b.x, c.x) < box.x0 || Math.min(a.x, b.x, c.x) > box.x1 || Math.max(a.z, b.z, c.z) < box.z0 || Math.min(a.z, b.z, c.z) > box.z1) return 1;
    _n.subVectors(b, a).cross(_e.subVectors(c, a)); const up = _n.y > 0.8 * _n.length();
    const e = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)), n = Math.max(1, Math.ceil(e / GAP));
    const ux = (b.x - a.x) / n, uy = (b.y - a.y) / n, uz = (b.z - a.z) / n, vx = (c.x - a.x) / n, vy = (c.y - a.y) / n, vz = (c.z - a.z) / n;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) mark(a.x + ux * i + vx * j, a.y + uy * i + vy * j, a.z + uz * i + vz * j, up, block, cap);
    return (n + 1) * (n + 2) / 2;
  }
  function* walk() {
    let spent = 0; const list = [];
    for (const r of roots) { r.updateWorldMatrix(true, true); r.traverse((o) => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || o.isSkinnedMesh) return; let block = false; if (GHOST[o.userData.k]) return; if (BLOCK[o.userData.k]) block = true;
      for (let p = o; p; p = p.parent) { if (!p.visible && !p.userData.solid) return; if (p.userData.ghost) return; if (p.userData.block) block = true; } list.push([o, block, o.userData.blockCap]); }); }   /* blockCap (world y): a thing to walk round stands no higher than this (a wall under a roof one can walk on) */
    for (const [o, block, cap] of list) {
      const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, inst = o.isInstancedMesh ? o.count : 1;
      for (let q = 0; q < inst; q++) {
        if (o.isInstancedMesh) { o.getMatrixAt(q, _m); _m.premultiply(o.matrixWorld); } else _m.copy(o.matrixWorld);
        for (let i = 0; i + 2 < n; i += 3) {
          _a.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(_m); _b.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1).applyMatrix4(_m); _c.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2).applyMatrix4(_m);
          spent += tri(_a, _b, _c, block, cap); if (spent > 30000) { spent = 0; yield; }
        }
      }
    }
  }
  let job = walk(), ready = false;
  const col = (x, z) => { const ix = Math.floor((x - box.x0) / CELL), iz = Math.floor((z - box.z0) / CELL); return ix < 0 || iz < 0 || ix >= nx || iz >= nz ? -1 : iz * nx + ix; };
  const bit = (c, b) => (bits[c * NBY + (b >> 3)] >> (b & 7)) & 1;
  return {
    box,
    get ready() { return ready; },
    /* do some of the reading; call each frame until it says true */
    build(ms = 7) { if (ready) return true; const t = performance.now(); while (performance.now() - t < ms) { if (job.next().done) { ready = true; job = null; break; } } return ready; },
    /* the highest surface to stand on between lo and hi at this spot, or NaN */
    floor(x, z, lo, hi) { const c = col(x, z); if (c < 0) return NaN; let best = NaN; for (let i = 0, o = c * K; i < K; i++) { const v = fl[o + i]; if (v >= lo && v <= hi && !(best >= v)) best = v; } return best; },
    /* is anything there between lo and hi? */
    any(x, z, lo, hi) { const c = col(x, z); if (c < 0) return false; const b1 = Math.min(NB - 1, Math.floor((hi - y0) / BIN)); for (let b = Math.max(0, Math.floor((lo - y0) / BIN)); b <= b1; b++) if (bit(c, b)) return true; return false; },
    /* is there a floor between lo and hi (a ledge he would be standing inside)? */
    ledge(x, z, lo, hi) { const c = col(x, z); if (c < 0) return false; for (let i = 0, o = c * K; i < K; i++) { const v = fl[o + i]; if (v > lo && v < hi) return true; } return false; },
    /* the underside of whatever is first overhead, or 0 when it is the sky */
    roof(x, z, y, reach = 30) { const c = col(x, z); if (c < 0) return 0; const b1 = Math.min(NB - 1, Math.floor((y + reach - y0) / BIN)); for (let b = Math.max(0, Math.floor((y - y0) / BIN)); b <= b1; b++) if (bit(c, b)) return b * BIN + y0; return 0; },
    solid(x, y, z) { const c = col(x, z); if (c < 0 || y < y0 || y >= yMax) return false; return !!bit(c, Math.floor((y - y0) / BIN)); },
    dispose() { ready = false; job = null; }
  };
}
