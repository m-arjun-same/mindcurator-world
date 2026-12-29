/* Mind Curator World — the people. One file per person (assets/npc/<name>.glb: a rigged body, no clips) and one shared
   file of motions (assets/npc/motions.glb: a bare skeleton and every clip once). Everyone has the same skeleton, so every
   clip fits every person, and the player's own character too.
   A person is a small machine: loops that blend (idle, walk, sit, talk), one-off moves laid over them (wave, point), and
   three things done by hand after the clips each frame: the head turns to what he is looking at, an arm reaches for a
   point (a cup, a keyboard, his mouth), and what he holds stays in his hand. Nothing here knows about any building. */
import { calm, SIT_PACE } from '../still.js?v=286';
import * as THREE from 'three';

const V = THREE.Vector3, Q = THREE.Quaternion;
const DIR = 'assets/npc/', PACE = 1.45;                  /* ground speed (m/s) the walk loop was made for at 1.77 m */
const ver = () => '?v=' + (window.MC && MC.V || 1);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const CANCEL = { cancel: true };
/* a script's step that nobody waits on (a wave, a point) may be cut off: that is not an error */
const quiet = (p) => { p.catch(() => {}); return p; };

const _a = new V(), _b = new V(), _c = new V(), _d = new V(), _e = new V(), _p = new V(), _t = new V(), _u = new V();
const _q = new Q(), _q2 = new Q(), _pq = new Q(), _qa = new Q(), _qf = new Q(), UP = new V(0, 1, 0);

/* turn a bone by dq given in world space */
function rotWorld(bone, dq) { bone.parent.getWorldQuaternion(_pq); bone.getWorldQuaternion(_q2); _q2.premultiply(dq); bone.quaternion.copy(_pq.invert().multiply(_q2)); bone.updateMatrixWorld(true); }
/* two-bone reach: bring the hand to `target` (world), the elbow leaning to `pole` (world direction), mixed in by w */
function reach(arm, fore, hand, target, pole, w) {
  if (!(w > 0.002)) return;
  _qa.copy(arm.quaternion); _qf.copy(fore.quaternion);
  arm.getWorldPosition(_a); fore.getWorldPosition(_b); hand.getWorldPosition(_c);
  const l1 = _a.distanceTo(_b), l2 = _b.distanceTo(_c);
  _d.subVectors(target, _a); const d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.004, _d.length())); _d.normalize();
  const cosA = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), sinA = Math.sqrt(1 - cosA * cosA);
  _p.copy(pole).addScaledVector(_d, -pole.dot(_d)); if (_p.lengthSq() < 1e-6) _p.set(0, -1, 0); _p.normalize();
  _e.copy(_a).addScaledVector(_d, l1 * cosA).addScaledVector(_p, l1 * sinA);
  _t.copy(_a).addScaledVector(_d, d);
  _q.setFromUnitVectors(_u.subVectors(_b, _a).normalize(), _e.sub(_a).normalize()); rotWorld(arm, _q);
  fore.getWorldPosition(_b); hand.getWorldPosition(_c);
  _q.setFromUnitVectors(_u.subVectors(_c, _b).normalize(), _t.sub(_b).normalize()); rotWorld(fore, _q);
  if (w < 0.998) { arm.quaternion.copy(_qa.slerp(arm.quaternion, w)); fore.quaternion.copy(_qf.slerp(fore.quaternion, w)); arm.updateMatrixWorld(true); }
}
/* the bones a body is driven by, found by name under any root (a person of ours, or the player's character) */
export function rigOf(root) {
  const B = {}; root.traverse((o) => { if (o.isBone) B[o.name] = o; });
  if (!B.Hips || !B.RightArm || !B.Head) return null;
  return { B, R: [B.RightArm, B.RightForeArm, B.RightHand, B.RightHandMiddle1], L: [B.LeftArm, B.LeftForeArm, B.LeftHand, B.LeftHandMiddle1] };
}
/* reach with one arm of a rig. side: 'R' | 'L'. target and pole in world space. */
export function armTo(rig, side, target, pole, w) { const a = rig[side]; reach(a[0], a[1], a[2], target, pole, w); }
/* where something held in that hand is: the middle of the palm (world) */
export function gripOf(rig, side, out) { const a = rig[side]; a[2].getWorldPosition(out); if (a[3]) { a[3].getWorldPosition(_u); out.lerp(_u, 0.75); } return out; }
/* ---- holding things. The hand is turned so its palm faces what it holds, the fingers close round it, and the thing
   is put against the palm; so a cup is held, not stuck to the back of a hand. All in world space. ---- */
const _f = new V(), _l = new V(), _wn = new V(), _wfd = new V(), _cn = new V(), _cfd = new V(), _pc = new V(), _hc = new V(), _hu = new V(), _hf = new V(), _x = new V(), _y = new V(), _z = new V();
const _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _qt = new Q(), _qh = new Q(), _q3 = new Q(), _qi = new Q();
const FINGERS = ['Index', 'Middle', 'Ring', 'Pinky'];
function basis(m, fd, n) { _z.copy(fd).normalize(); _y.copy(n).addScaledVector(_z, -n.dot(_z)).normalize(); _x.crossVectors(_y, _z); return m.makeBasis(_x, _y, _z); }
/* the hand as it is: which way the fingers point, which way the palm faces */
/* the knee opened by k radians, whichever way round this skeleton's knee turns (found once: the way that lifts the foot) */
const _lq = new THREE.Quaternion(), _lx = new THREE.Vector3(1, 0, 0), _lv = new THREE.Vector3();
export function legsOut(leg, foot, k) {
  if (!leg || !foot) return;
  if (!leg._kneeSign) { const q0 = leg.quaternion.clone(); let best = 1, by = -1e9; for (const sg of [1, -1]) { leg.quaternion.copy(q0).multiply(_lq.setFromAxisAngle(_lx, sg * 0.8)); leg.updateWorldMatrix(true, true); const y = foot.getWorldPosition(_lv).y; if (y > by) { by = y; best = sg; } } leg.quaternion.copy(q0); leg._kneeSign = best; }
  leg.quaternion.multiply(_lq.setFromAxisAngle(_lx, leg._kneeSign * k)); if (foot.quaternion) foot.quaternion.multiply(_lq.setFromAxisAngle(_lx, leg._kneeSign * k * -0.35));
}
function handAxes(rig, side, fd, n) { const a = rig[side], s = side === 'R' ? 'Right' : 'Left'; a[2].getWorldPosition(_a); a[3].getWorldPosition(_b); fd.subVectors(_b, _a).normalize(); rig.B[s + 'HandIndex1'].getWorldPosition(_c); rig.B[s + 'HandPinky1'].getWorldPosition(_d); _c.sub(_d); n.crossVectors(fd, _c).normalize(); if (side === 'R') n.negate(); }
/* the palm of a hand as it is now (world): where it is, and a turn whose z runs along the fingers and y out of the palm */
export function handFrame(rig, side, pos, quat) { handAxes(rig, side, _cfd, _cn); palmOf(rig, side, pos); quat.setFromRotationMatrix(basis(_m1, _cfd, _cn)); }
/* where the palm must be (world) for the thing's lip (the point that goes to the mouth, or stands on the table) to be at `lip`.
   it: see holdIn. th: the holder's heading (world). */
export function palmFor(it, side, th, lip, out) {
  _f.set(Math.sin(th), 0, Math.cos(th)); _l.set(Math.cos(th), 0, -Math.sin(th)); _qt.setFromAxisAngle(_l, -(it.tilt || 0));
  _hu.copy(UP).applyQuaternion(_qt); _hf.copy(_f).applyQuaternion(_qt);
  if (it.grip === 'under') return out.copy(lip).addScaledVector(_f, (it.lipR || 0) - 0.025).addScaledVector(UP, -(it.lipY || 0) - 0.012);
  return out.copy(lip).addScaledVector(_l, (side === 'R' ? -1 : 1) * ((it.r || 0.035) + 0.012)).addScaledVector(_hu, (it.mid || 0) - (it.lipY == null ? (it.mid || 0) : it.lipY)).addScaledVector(_hf, it.lipR || 0);
}
/* an empty hand at rest. The clips leave the fingers straight and spread like a glove on a board; a hand that holds nothing
   hangs half closed, the fingers together. Laid over the clips each frame (w: 0..1, 0 puts back what
   the clips gave). A clip that holds a bone still is not written again by the mixer, so what was added last frame is first taken off. */
const _rq = new THREE.Quaternion(), _rb = new THREE.Vector3(), _rn = new THREE.Vector3(), _rf = new THREE.Vector3(), _rx = new THREE.Vector3();
/* (the clips already half close the last three fingers; it is the first finger that stands out straight, and the spread) */
/* (v99: eased by about four tenths; with the old figures on top of the clips' own curl the resting hand was a claw) */
const EASE = { Index: [0.2, 0.24, 0.15], Middle: [0.07, 0.09, 0.05], Ring: [0.02, 0.04, 0.03], Pinky: [0, 0.02, 0.02], Thumb: [0.06, 0.07, 0.07] };
export function easeHand(rig, side, w) {
  const B = rig.B, s = side === 'R' ? 'Right' : 'Left', memo = rig._ease || (rig._ease = new Map());
  const put = []; for (const fn in EASE) for (let j = 1; j <= 3; j++) { const b = B[s + 'Hand' + fn + j]; if (!b) continue; let m = memo.get(b); if (!m) memo.set(b, m = { pre: b.quaternion.clone(), post: null });
    if (m.post && Math.abs(b.quaternion.dot(m.post)) > 0.9999995) b.quaternion.copy(m.pre); else m.pre.copy(b.quaternion); m.post = null; put.push([b, fn, j, m]); }
  if (w <= 0.002 || !put.length) return; rig[side][2].updateWorldMatrix(true, true); handAxes(rig, side, _rf, _rn);
  for (const [b, fn, j, m] of put) { const next = B[s + 'Hand' + fn + (j + 1)]; if (!next) continue; b.getWorldPosition(_a); next.getWorldPosition(_rb); _rb.sub(_a).normalize();
    if (j === 1 && fn !== 'Thumb') { /* together: the first joint is brought most of the way to the line of the hand, sideways only */ _rx.copy(_rf).addScaledVector(_rn, -_rf.dot(_rn) + _rb.dot(_rn)).normalize(); _d.crossVectors(_rb, _rx); const sn = _d.length(); if (sn > 1e-5) { _rq.setFromAxisAngle(_d.multiplyScalar(1 / sn), Math.asin(Math.min(1, sn)) * 0.55 * w); rotWorld(b, _rq); b.getWorldPosition(_a); next.getWorldPosition(_rb); _rb.sub(_a).normalize(); } }
    /* closed: each joint turns towards the palm */
    _d.crossVectors(_rb, fn === 'Thumb' ? _rx.copy(_rn).addScaledVector(_rf, 0.6).normalize() : _rn); if (_d.lengthSq() < 1e-8) continue; _rq.setFromAxisAngle(_d.normalize(), EASE[fn][j - 1] * w); rotWorld(b, _rq); m.post = (m.q || (m.q = new THREE.Quaternion())).copy(b.quaternion); }
}
/* it: { obj? (what is held; none: the hand only takes the shape), grip: 'wrap' (round a cup, a bun) | 'under' (a plate on the palm),
   r (from the palm to the thing's axis), mid (how far up its axis the palm is), tilt (tipped back to the mouth), yaw, curl (0..1) }.
   th: the holder's heading (world). w: 0..1 how much of it. */
export function holdIn(rig, side, it, th, w = 1) {
  const a = rig[side], B = rig.B, s = side === 'R' ? 'Right' : 'Left', hand = a[2], keys = it.grip === 'keys', under = it.grip === 'under' || keys, sg = side === 'R' ? 1 : -1;
  _f.set(Math.sin(th), 0, Math.cos(th)); _l.set(Math.cos(th), 0, -Math.sin(th));
  _qt.setFromAxisAngle(_l, under ? 0 : -(it.tilt || 0));
  /* how the hand should lie: under a plate the palm is up and the fingers lead across the body; round a cup the palm
     faces in and the fingers lead forward, eased towards the line of the forearm so the wrist is not broken */
  a[1].getWorldPosition(_a); hand.getWorldPosition(_b); _cfd.subVectors(_b, _a).normalize();
  if (keys) { _wn.copy(UP).negate(); _wfd.copy(_f).addScaledVector(_l, sg * 0.18).addScaledVector(_cfd, 0.6); }
  else if (under) { _wn.copy(UP); _wfd.copy(_f).multiplyScalar(0.8).addScaledVector(_l, sg * 0.6).addScaledVector(_cfd, 0.5); }
  else { _wn.copy(_l).multiplyScalar(sg); _wfd.copy(_f).addScaledVector(UP, 0.3).normalize().applyQuaternion(_qt).addScaledVector(_cfd, 0.45); }
  _wfd.addScaledVector(_wn, -_wfd.dot(_wn)).normalize();
  handAxes(rig, side, _cfd, _cn);
  _qh.setFromRotationMatrix(basis(_m2, _wfd, _wn)); _q3.setFromRotationMatrix(basis(_m1, _cfd, _cn)); _qh.multiply(_q3.invert());
  if (w < 0.998) _qh.slerp(_qi.identity(), 1 - w);
  rotWorld(hand, _qh);
  /* the middle of the palm, and the thing's axis beside it */
  handAxes(rig, side, _cfd, _cn); hand.getWorldPosition(_a); a[3].getWorldPosition(_b); _pc.copy(_a).lerp(_b, 0.62).addScaledVector(_cn, 0.012);
  _hu.copy(UP).applyQuaternion(_qt);
  if (under) _hc.copy(_pc).addScaledVector(_cfd, 0.025); else _hc.copy(_pc).addScaledVector(_cn, it.r || 0.035);
  /* the fingers close: each joint turns towards the axis at its own height (or, under a plate, only a little, upwards) */
  const cu = (it.curl == null ? 1 : it.curl) * w, ang = keys ? [0.32, 0.5, 0.3] : under ? [0.1, 0.12, 0.1] : [0.5, 0.78, 0.5], tang = keys ? [0.12, 0.1, 0.1] : under ? [0.05, 0.05, 0.05] : [0.34, 0.3, 0.34];
  const tap = keys ? performance.now() * 0.011 * (it.tap == null ? 1 : it.tap) : 0; let fi = 0;
  const bend = (bone, next, k) => { if (!bone || !next) return; bone.getWorldPosition(_a); next.getWorldPosition(_b); _b.sub(_a); _c.copy(_hc); if (!under) _c.addScaledVector(_hu, _d.subVectors(_a, _hc).dot(_hu)); else _c.copy(_a).addScaledVector(_cn, 1); _c.sub(_a); _d.crossVectors(_b, _c); if (_d.lengthSq() < 1e-10) return; _q3.setFromAxisAngle(_d.normalize(), k); rotWorld(bone, _q3); };
  if (cu > 0.01) { for (const fn of FINGERS) { fi++; const k = keys && it.tap !== 0 ? 1 + 0.45 * Math.sin(tap + fi * 1.9 + sg) : 1; for (let j = 1; j <= 3; j++) bend(B[s + 'Hand' + fn + j], B[s + 'Hand' + fn + (j + 1)], ang[j - 1] * cu * (j === 1 ? k : 1)); } for (let j = 1; j <= 3; j++) bend(B[s + 'HandThumb' + j], B[s + 'HandThumb' + (j + 1)], tang[j - 1] * cu); }
  /* the thing itself */
  const o = it.obj; if (!o) return;
  _qh.setFromAxisAngle(UP, th + (it.yaw || 0)).premultiply(_qt);
  _a.copy(_hc); if (!under) _a.addScaledVector(_hu, -(it.mid || 0));
  if (o.parent) { o.parent.updateWorldMatrix(true, false); o.parent.worldToLocal(_a); o.parent.getWorldQuaternion(_q3); _qh.premultiply(_q3.invert()); }
  o.position.copy(_a); o.quaternion.copy(_qh);
}
/* the middle of the palm (world) */
export function palmOf(rig, side, out) { const a = rig[side]; a[2].getWorldPosition(out); a[3].getWorldPosition(_u); return out.lerp(_u, 0.62); }
/* turn the head (and a little of the neck and chest) by yaw about the world's up and pitch about `right` (world) */
export function headTurn(rig, yaw, pitch, right) {
  const parts = [[rig.B.Spine2, 0.15], [rig.B.Neck, 0.35], [rig.B.Head, 0.5]];
  for (const [b, k] of parts) { if (!b) continue; _q.setFromAxisAngle(UP, yaw * k); rotWorld(b, _q); if (pitch) { _q.setFromAxisAngle(right, pitch * k); rotWorld(b, _q); } }
}

function cloneSkinned(src) {
  const dst = src.clone(true), bones = {}, made = new Map(); dst.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  dst.traverse((o) => { if (!o.isSkinnedMesh) return; let sk = made.get(o.skeleton); if (!sk) { sk = new THREE.Skeleton(o.skeleton.bones.map((b) => bones[b.name]), o.skeleton.boneInverses); made.set(o.skeleton, sk); } o.bind(sk, o.bindMatrix); });
  return dst;
}
function softTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 1, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.78, 'rgba(0,0,0,0.24)'); /* v285 npc alpha .55 */ gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

export function createPeople(env) {
  let loader = null; const models = new Map(); let motions = null, refHip = 1;
  const getLoader = () => loader || (loader = import('three/addons/loaders/GLTFLoader.js').then((m) => new m.GLTFLoader()));
  const blobGeo = new THREE.PlaneGeometry(1, 1); blobGeo.rotateX(-Math.PI / 2);
  const blobMat = new THREE.MeshBasicMaterial({ map: softTex(), transparent: true, depthWrite: false, depthTest: false, opacity: 0.95, toneMapped: false, side: THREE.DoubleSide }); /* v283 */
  const hip = (root) => { let y = 1; root.traverse((o) => { if (o.name === 'Hips') y = o.position.y; }); return y; };

  function loadMotions() { return motions || (motions = getLoader().then((l) => l.loadAsync(DIR + 'motions.glb' + ver())).then((g) => { refHip = hip(g.scene); const m = {}; for (const c of g.animations) m[c.name] = c.name === 'Sit idle' ? calm(c) : c; return m; })); }
  /* more clips, in a file of their own, for those who need them (the street: a phone call, texting, a look round) */
  const more = new Map();
  function loadMore(name) { let p = more.get(name); if (!p) { p = Promise.all([loadMotions(), getLoader().then((l) => l.loadAsync(DIR + name + '.glb' + ver()))]).then(([m, g]) => { for (const c of g.animations) if (!m[c.name]) { /* standing clips: the hips keep the body's own height */ c.tracks = c.tracks.filter((t) => !/Hips\.position$/.test(t.name)); m[c.name] = c; } return m; }); more.set(name, p); } return p; }
  function loadModel(name) {
    let m = models.get(name); if (m) { m.refs++; return m.ready; }
    m = { refs: 1, ready: null, gltf: null }; models.set(name, m);
    m.ready = getLoader().then((l) => l.loadAsync(DIR + name + '.glb' + ver())).then((gltf) => {
      m.gltf = gltf;
      gltf.scene.traverse((o) => { if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; o.userData.ghost = true;
        const mt = o.material; mt.envMapIntensity = 0.55; mt.metalness = 0; if (mt.map) mt.map.anisotropy = env.aniso || 4;
        /* hair is cut out of a picture: blended at its edge it is a soft fringe, cut hard it is a saw */
        if (/hair/i.test(mt.name)) { mt.transparent = true; mt.alphaTest = 0.08; mt.depthWrite = true; }
        else if (mt.transparent) mt.depthWrite = false; else mt.color.multiplyScalar(0.72);
        /* the cafe worker's apron ties and neck loop come off-white and thick, and read as white rings floating round her: dark webbing, like the apron */
        if (name === 'cafe-worker-woman-26' && mt.name === 'Plain') { mt.color.setRGB(0.085, 0.085, 0.09); mt.roughness = 0.9; } });
      return m;
    });
    return m.ready;
  }
  function release(name) { const m = models.get(name); if (!m || --m.refs > 0) return; models.delete(name); m.ready.then(() => { m.gltf.scene.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); const mt = o.material; for (const t of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) if (mt[t]) mt[t].dispose(); mt.dispose(); }); }).catch(() => {}); }

  /* a person. o: { model, height?, host (the group he stands in, positions are in its metres), speed? } */
  async function spawn(o) {
    const [tpl, clips] = await Promise.all([loadModel(o.model), loadMotions()]);
    const root = new THREE.Group(), body = cloneSkinned(tpl.gltf.scene); root.add(body); root.userData.ghost = true;
    let top = 1.77; body.updateMatrixWorld(true); body.traverse((b) => { if (b.name === 'HeadTop_End') top = b.getWorldPosition(_a).y; });
    const H = o.height || 1.74, k = H / top; body.scale.setScalar(k);
    /* the same person twice in one street: the second in clothes of another shade */
    const dyed = []; if (o.tint) body.traverse((b) => { if (b.isMesh && /outfit|suit|shirt|trouser/i.test(b.material.name)) { const m = b.material.clone(); m.color.multiply(o.tint); b.material = m; dyed.push(m); } });
    /* other clothes on the same body: o.dress(pixels, w, h) repaints the outfit's own picture (a copy; the model's is left alone) */
    if (o.dress) body.traverse((b) => { if (!b.isMesh || !/outfit/i.test(b.material.name) || !b.material.map || !b.material.map.image) return; try { const src = b.material.map, im = src.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height); o.dress(d.data, c.width, c.height); g.putImageData(d, 0, 0);
        const t = new THREE.CanvasTexture(c); t.flipY = src.flipY; t.colorSpace = src.colorSpace; t.wrapS = src.wrapS; t.wrapT = src.wrapT; t.anisotropy = src.anisotropy; const m = b.material.clone(); m.map = t; if (o.dressMat) Object.assign(m, o.dressMat); b.material = m; dyed.push(m); dyed.push(t); } catch (e) { /* a picture that cannot be read: he keeps what he came in */ } });
    const rig = rigOf(body), mixer = new THREE.AnimationMixer(body), hipK = hip(body) / refHip, A = {};
    const action = (name) => { if (A[name]) return A[name]; const src = clips[name]; if (!src) return null; const c = src.clone(); for (const t of c.tracks) if (/Hips\.position$/.test(t.name)) { t.values = t.values.slice(); for (let i = 0; i < t.values.length; i++) t.values[i] *= hipK; } A[name] = mixer.clipAction(c); if (name === 'Sit idle') A[name].timeScale = SIT_PACE; return A[name]; };
    const blob = new THREE.Mesh(blobGeo, blobMat); blob.name='blob-npc'; blob.renderOrder = 3; blob.frustumCulled = false; blob.userData.ghost = true; blob.scale.set(0.85, 1, 0.85); o.host.add(blob); o.host.add(root);
    const HB = [rig.B.Spine2, rig.B.Neck, rig.B.Head, rig.B.Spine, rig.B.Spine1, rig.B.LeftLeg, rig.B.RightLeg];
    const LOOPS = { idle: 'Idle', walk: 'Walk', sit: 'Sit idle', talk: 'Talk', talk2: 'Talk with gestures', phone: 'Phone call', text: 'Texting' }, w = {}, seed = Math.random() * 100;
    for (const key in LOOPS) { const a = action(LOOPS[key]); w[key] = 0; if (a) { a.play(); a.setEffectiveWeight(0); a.time = Math.random() * a.getClip().duration; } }
    w.idle = 1; if (A.Idle) A.Idle.timeScale = 0.85 + Math.random() * 0.3;
    const P = {
      root, rig, height: H, pos: root.position, th: 0, v: 0, loop: 'idle', seated: false, pace: (o.speed || 1.15) * (0.92 + Math.random() * 0.16), dead: false,
      look: null,                    /* a point in the host's metres to turn the head to, or null */
      hand: { R: { p: new V(), w: 0, on: false, pole: new V(-0.25, -1, -0.5) }, L: { p: new V(), w: 0, on: false, pole: new V(0.25, -1, -0.5) } },   /* reach targets, in the host's metres; pole in his own axes */
      held: { R: null, L: null },    /* { obj, tilt, up } kept in the palm */
      wall: null,                    /* (x, z) => true if something solid is there: he does not step round that way */
      blocked: null,                 /* (x, z) => true if someone stands there: he waits */
      _path: null, _res: null, _turn: null, _once: null, _onceW: 0, _yaw: 0, _pitch: 0, _wait: [],
      place(x, y, z, th) { root.position.set(x, y, z); if (th != null) { P.th = th; root.rotation.y = th; } return P; },
      /* walk through these points [x, y, z] (host metres). Resolves when he is there. */
      go(points, speed, keep) { P._path = points.map((p) => new V(p[0], p[1] == null ? root.position.y : p[1], p[2])); P._speed = speed || P.pace; P._keep = !!keep;   /* keep: he does not turn to where he goes (a step back, a step aside) */ return quiet(new Promise((res, rej) => { if (P._res) P._res[1](CANCEL); P._res = [res, rej]; })); },
      /* turn to face a heading, or a point [x, z] */
      turn(to) { const th = Array.isArray(to) ? Math.atan2(to[0] - root.position.x, to[1] - root.position.z) : to; return quiet(new Promise((res, rej) => { if (P._turn) P._turn[2](CANCEL); P._turn = [th, res, rej]; })); },
      /* a one-off move laid over the loops: 'Wave' | 'Point' | 'Sit down' | 'Stand up'. Resolves as it ends. */
      once(name, speed = 1) { const a = action(name); if (!a) return Promise.resolve(); if (P._once) { P._once.a.stop(); P._once.rej(CANCEL); } a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.timeScale = speed; a.play(); a.setEffectiveWeight(0); return quiet(new Promise((res, rej) => { P._once = { a, t: a.getClip().duration / speed, res, rej }; })); },
      has(name) { return !!clips[name]; },
      /* step to (x, z) at once, whatever else he is doing; th: the way to turn the shoulders meanwhile */
      nudge(x, z, th) { P._nudge = { x, z, th, t: 1.2 }; },
      /* drop whatever he was in the middle of: every wait, walk, turn and one-off ends (their scripts see CANCEL); he stands where he is */
      halt() { const ws = P._wait.splice(0); for (const x of ws) x.rej(CANCEL); if (P._res) { const r = P._res; P._res = null; r[1](CANCEL); } P._path = null; if (P._turn) { const r = P._turn; P._turn = null; r[2](CANCEL); } if (P._once) { const x = P._once; P._once = null; P._onceW = 0; x.a.stop(); x.rej(CANCEL); } },
      wait(sec) { return quiet(new Promise((res, rej) => P._wait.push({ t: sec, res, rej }))); },
      until(fn, timeout = 1e9) { return quiet(new Promise((res, rej) => P._wait.push({ t: timeout, fn, res, rej }))); },
      reach(side, x, y, z) { const h = P.hand[side]; h.p.set(x, y, z); h.on = true; h.rel = false; }, drop(side) { P.hand[side].on = false; },
      /* reach to a point that goes with him: x to his right, y up from his feet, z ahead */
      carry(side, x, y, z) { const h = P.hand[side]; h.p.set(x, y, z); h.on = true; h.rel = true; },
      /* keep something in a hand (see holdIn for opt); obj null with opt: the hand only takes the shape; nothing: let go */
      hold(side, obj, opt) { P.held[side] = obj || opt ? Object.assign({ obj, tilt: 0, w: 0 }, opt || {}) : null; },
      mouth(out) { rig.B.Head.getWorldPosition(out); o.host.worldToLocal(out); out.y -= 0.012 * k; out.x += Math.sin(P.th) * 0.1 * k; out.z += Math.cos(P.th) * 0.1 * k; return out; },
      tick(dt) {
        if (P.dead) return;
        /* scripts waiting on time or on something becoming true */
        for (let i = P._wait.length - 1; i >= 0; i--) { const x = P._wait[i]; x.t -= dt; if (x.fn ? x.fn() : x.t <= 0) { P._wait.splice(i, 1); x.res(true); } else if (x.t <= 0) { P._wait.splice(i, 1); x.res(false); } }
        /* walking */
        let want = 0;
        /* a step out of someone's way: it comes before anything else he was walking to, and he keeps facing as he was, shoulders turned a little */
        if (P._nudge) { const n = P._nudge, dx = n.x - root.position.x, dz = n.z - root.position.z, d = Math.hypot(dx, dz); n.t -= dt;
          if (d < 0.05 || n.t <= 0 || (P.wall && P.wall(root.position.x + dx / (d || 1) * 0.3, root.position.z + dz / (d || 1) * 0.3))) { P._nudge = null; P.v = Math.min(P.v, 0.4); }
          else { P.v = damp(P.v, 1.7, 14, dt); const st = Math.min(d, P.v * dt); root.position.x += dx / d * st; root.position.z += dz / d * st; if (n.th != null) P.th += wrap(n.th - P.th) * Math.min(1, dt * 5); } }
        else if (P._path && P._path.length) {
          const p = P._path[0]; _a.subVectors(p, root.position); const flat = Math.hypot(_a.x, _a.z), last = P._path.length === 1;
          const th = Math.atan2(_a.x, _a.z), off = Math.abs(wrap(th - P.th));
          if (flat > 0.02 && !P._keep) P.th += wrap(th - P.th) * Math.min(1, dt * (P.v > 0.3 ? 7 : 9));
          want = off > 1.0 && !P._keep ? 0 : P._speed * (last ? Math.min(1, 0.25 + flat / 0.6) : 1);
          /* someone in the way: he stops; if they stay, he steps round them on whichever side is free */
          let mx = flat > 1e-6 ? _a.x / flat : 0, mz = flat > 1e-6 ? _a.z / flat : 0;
          if (P.blocked) { const px = root.position.x, pz = root.position.z, ahead = (h) => P.blocked(px + Math.sin(h) * 0.55, pz + Math.cos(h) * 0.55);
            if ((!P._keep && ahead(P.th)) || ahead(th)) { want = 0; P._stuck = (P._stuck || 0) + dt;
              if (P._stuck > 0.7) { if (!P._side) P._side = Math.random() < 0.5 ? 1 : -1; /* never into a wall or a table: a side is free only if nothing solid stands there */ const shut = (h) => ahead(h) || (P.wall && (P.wall(px + Math.sin(h) * 0.6, pz + Math.cos(h) * 0.6) || P.wall(px + Math.sin(h) * 0.3, pz + Math.cos(h) * 0.3))); let h = th + P._side * 1.2; if (shut(h)) { h = th - P._side * 1.2; if (shut(h)) h = null; else P._side = -P._side; }
                if (h != null) { want = P._speed * 0.65; mx = Math.sin(h); mz = Math.cos(h); P.th += wrap(h - P.th) * Math.min(1, dt * 7); } } }
            else { P._stuck = Math.max(0, (P._stuck || 0) - dt * 0.4); if (!P._stuck) P._side = 0; } }
          P.v = damp(P.v, want, want > P.v ? 5 : 9, dt);
          const step = P.v * dt;
          if (flat <= Math.max(step, last ? 0.03 : 0.12)) { if (last) { root.position.x = p.x; root.position.z = p.z; root.position.y = p.y; } P._path.shift(); if (!P._path.length) { P._path = null; const r = P._res; P._res = null; if (r) r[0](true); } }
          else { root.position.x += mx * step; root.position.z += mz * step; root.position.y += (p.y - root.position.y) * Math.min(1, step / flat); }
        } else { P.v = damp(P.v, P.belt || 0, P.belt ? 4 : 9, dt);   /* belt: the ground runs under him (a treadmill), so his legs go though he stays */
          if (P._turn) { const d = wrap(P._turn[0] - P.th), s = Math.sign(d) * Math.min(Math.abs(d), dt * 3.6); P.th += s; if (Math.abs(d) < 0.03) { const r = P._turn; P._turn = null; r[1](true); } } }
        root.rotation.y = P.th;
        /* the loops, cross-faded; a one-off laid over them */
        const base = P.seated ? 'sit' : P.v > 0.12 ? 'walk' : (P.loop === 'walk' || P.loop === 'sit' ? 'idle' : P.loop);
        for (const key in w) w[key] = damp(w[key], key === base ? 1 : 0, key === 'walk' || base === 'walk' ? 8 : 4, dt);
        let sum = 0; for (const key in w) sum += w[key]; sum = sum || 1;
        if (P._once) { const x = P._once; x.t -= dt; P._onceW = damp(P._onceW, x.t > 0.28 ? 1 : 0, x.t > 0.28 ? 10 : 7, dt); if (x.t <= 0) { x.a.stop(); P._once = null; P._onceW = 0; x.res(true); } else x.a.setEffectiveWeight(P._onceW); }
        for (const key in w) { const a = A[LOOPS[key]]; if (a) a.setEffectiveWeight(w[key] / sum * (1 - P._onceW)); }
        if (A.Walk) A.Walk.timeScale = Math.max(0.55, Math.min(1.4, P.v / (PACE * H / 1.77)));
        /* the turn of the head is laid over what the clips give. A clip that holds a bone still is not written again by the mixer,
           so yesterday's turn would be turned once more, every frame: the bones are first put back as the clips last left them */
        if (P._hq) HB.forEach((b, i) => { if (b) b.quaternion.copy(P._hq[i]); });
        mixer.update(dt);
        if (!P._hq) P._hq = HB.map((b) => (b ? b.quaternion.clone() : null)); else HB.forEach((b, i) => { if (b) P._hq[i].copy(b.quaternion); });
        /* in a car seat the shins go forward into the footwell, not straight down through the floor */
        if (P.legs) { legsOut(rig.B.LeftLeg, rig.B.LeftFoot, P.legs); legsOut(rig.B.RightLeg, rig.B.RightFoot, P.legs); }
        /* by hand, over the clips: a slow sway so no two stand alike, the head to what he looks at, the arms to what they reach for */
        const tm = performance.now() / 1000 + seed; root.updateMatrixWorld(true);
        let yaw = 0, pitch = 0;
        if (P.look) { _a.copy(P.look); o.host.localToWorld(_a); rig.B.Head.getWorldPosition(_b); const hostYaw = P._hostYaw || 0, d = wrap(Math.atan2(_a.x - _b.x, _a.z - _b.z) - (P.th + hostYaw)); if (Math.abs(d) < 1.9) { yaw = Math.max(-1.15, Math.min(1.15, d)); pitch = Math.max(-0.45, Math.min(0.35, Math.atan2(_a.y - _b.y, Math.hypot(_a.x - _b.x, _a.z - _b.z)))); } }
        yaw += Math.sin(tm * 0.31) * 0.07 + Math.sin(tm * 0.13) * 0.05; pitch += Math.sin(tm * 0.23) * 0.02;
        P._yaw = damp(P._yaw, yaw, 3.2, dt); P._pitch = damp(P._pitch, pitch, 3.2, dt);
        const hy = P.th + (P._hostYaw || 0); _c.set(Math.cos(hy), 0, -Math.sin(hy));
        headTurn(rig, P._yaw, -P._pitch, _c);
        /* bent over something low in front of him (P.bend, radians): the back does it, as when wiping a table or reaching across one */
        P._bend = damp(P._bend || 0, P.bend || 0, 4, dt); if (P._bend > 0.004) { for (const b of [rig.B.Spine, rig.B.Spine1]) if (b) { _q.setFromAxisAngle(_c, P._bend * 0.5); rotWorld(b, _q); } }
        for (const side of ['R', 'L']) easeHand(rig, side, P.held[side] ? 0 : 1);
        for (const side of ['R', 'L']) { const h = P.hand[side]; h.w = damp(h.w, h.on ? 1 : 0, h.on ? 5 : 4, dt); if (h.w > 0.002) { /* the point reached for glides to where it is asked to be: no hand jumps */
          if (!h.s) { h.s = h.p.clone(); h.srel = h.rel; }
          else if (h.srel !== h.rel) { const c = Math.cos(P.th), sn = Math.sin(P.th); h.srel = h.rel;      /* from a place in the room to a place that goes with him, or back */
            if (h.rel) { const dx = h.s.x - root.position.x, dz = h.s.z - root.position.z; h.s.set(-c * dx + sn * dz, h.s.y - root.position.y, sn * dx + c * dz); } else h.s.set(root.position.x - c * h.s.x + sn * h.s.z, root.position.y + h.s.y, root.position.z + sn * h.s.x + c * h.s.z); }
          else h.s.lerp(h.p, 1 - Math.exp(-(h.rate || 9) * dt)); h.near = h.s.distanceToSquared(h.p) < 0.0009;
          if (h.rel) _t.set(root.position.x - Math.cos(P.th) * h.s.x + Math.sin(P.th) * h.s.z, root.position.y + h.s.y, root.position.z + Math.sin(P.th) * h.s.x + Math.cos(P.th) * h.s.z); else _t.copy(h.s); o.host.localToWorld(_t); if (h.off) _t.add(h.off); else h.off = new THREE.Vector3(); _d.copy(h.pole).applyAxisAngle(UP, hy); armTo(rig, side, _t, _d, h.w);
          const it = P.held[side]; if (it) { it.w = damp(it.w || 0, 1, 9, dt); holdIn(rig, side, it, hy, it.w); }
          /* the point given is where the palm goes, not the wrist: carry over how far apart they were */
          rig[side][2].getWorldPosition(_a); palmOf(rig, side, _b); _a.sub(_b); h.off.lerp(_a, Math.min(1, dt * 10)); }
          else { h.s = null; h.near = false; const it = P.held[side]; if (it) { it.w = damp(it.w || 0, 1, 9, dt); holdIn(rig, side, it, hy, it.w); } } }
        blob.position.set(root.position.x - (P.seated ? Math.sin(P.th) * 0.5 : 0), root.position.y + 0.02, root.position.z - (P.seated ? Math.cos(P.th) * 0.5 : 0));
      },
      show(v) { root.visible = !!v; blob.visible = !!v; },
      dispose() { if (P.dead) return; P.dead = true; for (const x of P._wait) x.rej(CANCEL); P._wait.length = 0; if (P._res) P._res[1](CANCEL); if (P._turn) P._turn[2](CANCEL); if (P._once) P._once.rej(CANCEL); mixer.stopAllAction(); mixer.uncacheRoot(body); o.host.remove(root); o.host.remove(blob); for (const m of dyed) m.dispose(); release(o.model); }
    };
    { const e = new THREE.Euler(); o.host.updateWorldMatrix(true, false); e.setFromQuaternion(o.host.getWorldQuaternion(_q), 'YXZ'); P._hostYaw = e.y; }
    return P;
  }
  return { spawn, loadMotions, loadMore, dispose() { blobGeo.dispose(); blobMat.map.dispose(); blobMat.dispose(); } };
}
