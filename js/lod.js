/* Mind Curator World — what a building is drawn from when he is not at it. A landmark is one mesh per material, down to
   its handrails, window bars and the sprays of its planting. From across town none of that is a pixel wide, yet every
   triangle of it was drawn, and drawn again into the sun's shadow. So in each of those meshes the triangles are put in
   order, the ones with some body first and the slivers (anything thinner than THIN) last, and the mesh is told how much
   of itself to draw (geometry.drawRange: nothing is copied, nothing is added to the page):
     - at the plot (within NEAR): everything, and everything casts a shadow;
     - further off: everything is drawn, the slivers no longer cast (a rail's shadow at 60 m is not seen);
     - beyond FAR: the slivers are not drawn at all, nor the smallest loose parts.
   Each comes back before he is near enough to tell. A mesh is left alone when its slivers are a real part of its surface. */
import * as THREE from 'three';

const FAR = 100, BACK = 88, NEAR = 42, NEARB = 34, THIN = 0.15, SPRAY = 0.62, SMALL = 0.2;
const sets = [], _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _ab = new THREE.Vector3(), _ac = new THREE.Vector3(), _bc = new THREE.Vector3();

/* put the triangles of one merged mesh in order; returns how many vertices have body (0: leave the mesh alone) */
function order(m) {
  const g = m.geometry, pos = g.attributes.position; if (g.index || !pos || pos.count < 900 || g.userData.lodFat != null) return g.userData.lodFat || 0;
  const nt = pos.count / 3, keep = new Uint8Array(nt), leaf = /^leaf/.test(m.userData.k) || (m.material && m.material.alphaTest > 0); let n = 0, area = 0, gone = 0;
  for (let t = 0; t < nt; t++) { _a.fromBufferAttribute(pos, t * 3); _b.fromBufferAttribute(pos, t * 3 + 1); _c.fromBufferAttribute(pos, t * 3 + 2);
    _ab.subVectors(_b, _a); _ac.subVectors(_c, _a); _bc.subVectors(_c, _b); const ar = _ab.cross(_ac).length() / 2, e = Math.max(_ab.subVectors(_b, _a).length(), _ac.length(), _bc.length());
    const k = leaf ? e >= SPRAY : e > 0 && 2 * ar / e >= THIN; area += ar; if (k) { keep[t] = 1; n++; } else gone += ar; }
  g.userData.lodFat = 0; /* (slivers that are much of a surface are a finely cut curve, and stay; unless the whole of them is a few square metres: rivets, studs, blades) */
  if (n > nt * 0.85 || (!leaf && gone > area * 0.12 && gone > 20)) return 0;
  for (const key in g.attributes) { const a = g.attributes[key], sz = a.itemSize * 3, src = a.array, dst = new src.constructor(src.length); let o = 0;
    for (let t = 0; t < nt; t++) if (keep[t]) { dst.set(src.subarray(t * sz, (t + 1) * sz), o); o += sz; }
    for (let t = 0; t < nt; t++) if (!keep[t]) { dst.set(src.subarray(t * sz, (t + 1) * sz), o); o += sz; }
    src.set(dst); a.needsUpdate = true; }
  return (g.userData.lodFat = n * 3) || -1;
}

export const lod = {
  /* roots: the landmark's own group and its forecourt; box: its plot { x0, z0, x1, z1 } */
  add(roots, box, id) {
    const set = { id, box, parts: [], small: [], far: false, mid: true, full: 0, lite: 0 };
    for (const r of roots) { if (!r) continue; r.updateWorldMatrix(true, true);
      r.traverse((m) => { if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || !m.geometry) return;
        if (m.userData.k) { const all = m.geometry.attributes.position.count, f = order(m); set.full += all / 3; if (!f) { set.lite += all / 3; return; } const fat = Math.max(0, f); set.lite += fat / 3;
          const g = m.geometry, p = { m, g, fat, all }; set.parts.push(p);
          if (m.castShadow) { m.onBeforeShadow = () => { if (set.mid && !set.far) g.setDrawRange(0, fat); }; m.onAfterShadow = () => { if (set.mid && !set.far) g.setDrawRange(0, Infinity); }; }
          return; }
        /* a loose part too small to be seen from there (a handle, a lamp's bulb), unless it gives light */
        const mt = m.material; if (Array.isArray(mt) || (mt && (mt.emissiveIntensity > 0.2 || mt.isMeshBasicMaterial || mt.map))) return;
        if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const s = m.getWorldScale(_a); if (m.visible && m.geometry.boundingSphere.radius * Math.max(s.x, s.y, s.z) < SMALL) set.small.push(m); }); }
    sets.push(set); return set;
  },
  /* where the eye is: called as each picture is drawn; looks at a few plots a frame */
  i: 0,
  tick(cam) { const p = cam.position; for (let k = 0; k < 4 && sets.length; k++) { const s = sets[this.i = (this.i + 1) % sets.length], b = s.box;
      const d = Math.hypot(Math.max(b.x0 - p.x, 0, p.x - b.x1), Math.max(b.z0 - p.z, 0, p.z - b.z1)), far = s.far ? d > BACK : d > FAR; s.mid = s.mid ? d > NEARB : d > NEAR; if (far === s.far) continue; s.far = far;
      for (const q of s.parts) { q.g.setDrawRange(0, far ? q.fat : Infinity); if (!q.fat) q.m.visible = !far; } for (const m of s.small) m.visible = !far; } },
  /* for the checks */
  get sets() { return sets; }, report() { return sets.map((s) => s.id + ' ' + Math.round(s.full / 1000) + 'k>' + Math.round(s.lite / 1000) + 'k' + (s.far ? ' far' : s.mid ? ' mid' : ' near') + ' small ' + s.small.length).join(' | '); }
};
