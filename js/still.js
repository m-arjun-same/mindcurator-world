/* Mind Curator World — sitting still. The seated loop that came with the people is a second and a half of someone shifting about,
   and going round and round it reads as the whole body shaking. This makes a restful one out of it: every bone stays within a
   part (k) of the way from the loop's first pose, so what is left is the size of breathing; it is then played slowly. */
import * as THREE from 'three';
const _a = new THREE.Quaternion(), _b = new THREE.Quaternion(), _c = new THREE.Quaternion();
export const SIT_PACE = 0.3;
export function calm(clip, k = 0.22) {
  for (const tr of clip.tracks) {
    const n = tr.getValueSize(), v = tr.values = tr.values.slice();
    if (n === 4 && /quaternion$/.test(tr.name)) { _a.fromArray(v, 0); for (let i = 4; i < v.length; i += 4) { _b.fromArray(v, i); if (_a.dot(_b) < 0) _b.set(-_b.x, -_b.y, -_b.z, -_b.w); _c.copy(_a).slerp(_b, k).toArray(v, i); } }
    else for (let i = n; i < v.length; i++) v[i] = v[i % n] + (v[i] - v[i % n]) * k;
  }
  return clip;
}
