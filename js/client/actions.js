// actions.js — own code-made actions for the 36-joint "Armature_V1" rider skeleton: everything the client does off his board
// (stand, walk, run, turn on the spot, jump, sit, sit at the wheel). No page code, no assets. Every key value is computed
// from the models below when the client is loaded; nothing is copied from the original clips (their ranges and timing were
// used as reference only, see the mirror's STUDY.md).
//
// Poses are written facing +Z, in the rig's metres AS HE IS BUILT (js/client/shape.js lengthens his legs and arms after the
// mixer: the hip height is stored so that it comes out where the pose says once shape.js has had it), and baked facing +X,
// the way every one of the original clips faces, so ours and theirs cross-fade on the same turn of the body.
//
// Construction mirrors what was measured in the originals:
//   - 24 keys per second, one key per frame on every animated track, LINEAR interpolation,
//     constant tracks stored as a single key, no Root track, first key == last key for loops.
//   - Hip position+rotation in Root space; Spine1/Chest/Neck/Head rotations (Spine2 constant);
//     baked FK rotations for Leg_Upper/Leg_Lower and Arm_Upper/Arm_Lower (two-bone IK solved here
//     so the shin ends on the foot joint and the forearm on the hand joint);
//     Leg_IK position+rotation (Root space) carries the foot, toe rotation, Leg_Target (knee pole);
//     Hand_IK position+rotation (Chest space) carries the hand, Arm_IK (elbow pole), Hand constant;
//     Board position+rotation constant (parked).
import * as THREE from 'three';

const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
const RAD = Math.PI / 180, TAU = Math.PI * 2;
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);

/** Build the rest Map from a parsed rider scene (GLTFLoader result .scene). */
export function restFromScene(riderScene) {
  riderScene.updateMatrixWorld(true);
  const bones = [];
  riderScene.traverse((o) => { if (o.isBone) bones.push(o); });
  const names = new Set(bones.map((b) => b.name));
  const rest = new Map();
  for (const b of bones) {
    rest.set(b.name, {
      p: b.position.clone(), q: b.quaternion.clone(),
      parent: b.parent && names.has(b.parent.name) ? b.parent.name : null,
      world: b.matrixWorld.clone(),
    });
  }
  return rest;
}

// ---------- small maths ----------
const wrap01 = (x) => x - Math.floor(x);
const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const qAxis = (axis, deg) => new Q().setFromAxisAngle(axis, deg * RAD);
// world delta: yaw (Y) outermost, then pitch (X, + = top/toes toward +Z = forward/down), then roll (Z, + = left side up)
const ypr = (yaw, pitch, roll) => qAxis(Y, yaw).multiply(qAxis(X, pitch)).multiply(qAxis(Z, roll));
// piecewise cubic Hermite through knots [[x,y],...] with given end slopes; inner slopes by finite difference
function hermite(knots, m0, m1) {
  const n = knots.length, m = new Array(n);
  m[0] = m0; m[n - 1] = m1;
  for (let i = 1; i < n - 1; i++) m[i] = (knots[i + 1][1] - knots[i - 1][1]) / (knots[i + 1][0] - knots[i - 1][0]);
  return (x) => {
    let i = 0; while (i < n - 2 && x > knots[i + 1][0]) i++;
    const x0 = knots[i][0], x1 = knots[i + 1][0], h = x1 - x0, t = Math.min(1, Math.max(0, (x - x0) / h));
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * knots[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * knots[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
// two-bone IK: returns the middle joint position. reach is clamped just short of straight.
function twoBone(root, target, pole, l1, l2) {
  const to = target.clone().sub(root);
  const d = Math.min(Math.max(to.length(), Math.abs(l1 - l2) + 1e-4), (l1 + l2) * 0.9995);
  const axis = to.normalize();
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const pp = pole.clone().sub(root); pp.addScaledVector(axis, -pp.dot(axis));
  if (pp.lengthSq() < 1e-10) pp.set(0, 0, 1).addScaledVector(axis, -axis.z);
  pp.normalize();
  return root.clone().addScaledVector(axis, a).addScaledVector(pp, h);
}

// ---------- rig helper: rest lookup, FK over a partial local pose ----------
function makeRig(rest) {
  const restWQ = new Map(), restWP = new Map();
  for (const [n, r] of rest) {
    const p = new V3(), q = new Q(), s = new V3(); r.world.decompose(p, q, s);
    restWQ.set(n, q); restWP.set(n, p);
  }
  const len = (a, b) => restWP.get(a).distanceTo(restWP.get(b));
  return {
    rest, restWQ, restWP, len,
    // world matrix of joint n for local pose `loc` (Map name -> {p?,q?}); unkeyed joints use rest. Root's parent
    // chain above the skeleton is taken from rest (world * local^-1).
    world(loc, n, cache) {
      if (cache.has(n)) return cache.get(n);
      const r = rest.get(n), l = loc.get(n) || {};
      const local = new M4().compose(l.p || r.p, l.q || r.q, new V3(1, 1, 1));
      let parentW;
      if (r.parent) parentW = this.world(loc, r.parent, cache);
      else parentW = r.world.clone().multiply(new M4().compose(r.p, r.q, new V3(1, 1, 1)).invert());
      const w = parentW.clone().multiply(local);
      cache.set(n, w); return w;
    },
  };
}
const mPos = (m) => new V3().setFromMatrixPosition(m);
const mQuat = (m) => { const p = new V3(), q = new Q(), s = new V3(); m.decompose(p, q, s); return q; };

// ---------- the baker: a pose (facing +Z, as built) -> the joints' own values (facing +X, as stored) ----------
// A pose S is { hip: V3 (the middle of the two hip joints), hipD, chestD, headD: Q (turns from rest, in the world),
//   foot: { L, R: { p: V3 (ankle), yaw, pitch (+ = toes down), toe (extra bend of the toe joint) } },
//   arm: { L, R: { swing (+ = forward), out, elbow, inn (forearm turned in across the body) } }, knee (how far out the knee points) }
export function makeBaker(rest, legs = 1) {
  const rig = makeRig(rest);
  const thigh = rig.len('Leg_UpperL', 'Leg_LowerL'), shin = rig.len('Leg_LowerL', 'footL');
  const upper = rig.len('Arm_UpperL', 'Arm_LowerL'), fore = rig.len('Arm_LowerL', 'HandL');
  const rootW = rig.world(new Map(), 'Root', new Map()), rootInv = rootW.clone().invert(), rootQ = mQuat(rootW), rootY = mPos(rootW).y;
  const FACE = qAxis(Y, 90);
  const c = -Math.abs(rest.get('Leg_UpperL').p.y);                                    // as shape.js has it
  const hipOff = rest.get('Leg_UpperL').p.clone().add(rest.get('Leg_UpperR').p).multiplyScalar(0.5);   // hip joints from the Hip joint, in its own frame
  const toLocalQ = (parentWQ, worldQ) => parentWQ.clone().invert().multiply(worldQ);
  const arc = (a, b) => new Q().setFromUnitVectors(a, b);
  const QN = ['Hip', 'Spine1', 'Chest', 'Neck', 'Head', 'Leg_UpperL', 'Leg_LowerL', 'Leg_UpperR', 'Leg_LowerR', 'Arm_UpperL', 'Arm_LowerL', 'Arm_UpperR', 'Arm_LowerR',
    'Leg_IKL', 'Leg_IKR', 'toeL', 'toeR', 'Hand_IKL', 'Hand_IKR'];
  const PN = ['Hip', 'Leg_IKL', 'Leg_IKR', 'Leg_TargetL', 'Leg_TargetR', 'Hand_IKL', 'Hand_IKR', 'Arm_IKL', 'Arm_IKR'];
  const ROOTED = ['Hip', 'Leg_IKL', 'Leg_IKR', 'Leg_TargetL', 'Leg_TargetR'];      // the joints that hang from Root: these are what faces a way

  function frame(S) {
    const loc = new Map(), set = (n, v) => loc.set(n, Object.assign(loc.get(n) || {}, v));
    const hipWQ = S.hipD.clone().multiply(rig.restWQ.get('Hip'));
    const hipP = S.hip.clone().sub(hipOff.clone().applyQuaternion(hipWQ));
    // shape.js, after the mixer: hip' = a + (hip - a - c) * legs + c, in Root's space, a the mean height of the two ankles
    { const a = (S.foot.L.p.y + S.foot.R.p.y) / 2 - rootY, H = hipP.y - rootY; hipP.y = a + c + (H - a - c) / legs + rootY; }
    set('Hip', { p: hipP.clone().applyMatrix4(rootInv), q: toLocalQ(rootQ, hipWQ) });
    // spine: Spine1 takes 40% of the way from pelvis to chest, Spine2 stays at rest, Chest reaches the chest target
    const s1WQ = S.hipD.clone().slerp(S.chestD, 0.4).multiply(rig.restWQ.get('Spine1'));
    set('Spine1', { q: toLocalQ(hipWQ, s1WQ) });
    const s2WQ = s1WQ.clone().multiply(rest.get('Spine2').q);
    const chestWQ = S.chestD.clone().multiply(rig.restWQ.get('Chest'));
    set('Chest', { q: toLocalQ(s2WQ, chestWQ) });
    const neckWQ = S.chestD.clone().slerp(S.headD, 0.5).multiply(rig.restWQ.get('Neck'));
    set('Neck', { q: toLocalQ(chestWQ, neckWQ) });
    const headWQ = S.headD.clone().multiply(rig.restWQ.get('Head'));
    set('Head', { q: toLocalQ(neckWQ, headWQ) });
    const cache = new Map();
    for (const [sd, side] of [['L', 1], ['R', -1]]) {
      // ---- leg ----
      const F = S.foot[sd], fq = ypr(F.yaw || 0, F.pitch || 0, 0);
      const hipJ = mPos(rig.world(loc, 'Leg_Upper' + sd, cache));
      const pole = hipJ.clone().lerp(F.p, 0.5).add(new V3(side * (S.knee == null ? 0.06 : S.knee), 0, 1));
      const knee = twoBone(hipJ, F.p, pole, thigh, shin);
      const rU = rig.restWQ.get('Leg_Upper' + sd), rL = rig.restWQ.get('Leg_Lower' + sd);
      const thighD = arc(new V3(0, 1, 0).applyQuaternion(rU), knee.clone().sub(hipJ).normalize());
      const upWQ = thighD.clone().multiply(rU), carried = thighD.clone().multiply(rL);
      const loWQ = arc(new V3(0, 1, 0).applyQuaternion(carried), F.p.clone().sub(knee).normalize()).multiply(carried);
      set('Leg_Upper' + sd, { q: toLocalQ(hipWQ, upWQ) });
      set('Leg_Lower' + sd, { q: toLocalQ(upWQ, loWQ) });
      const ikWQ = fq.clone().multiply(rig.restWQ.get('Leg_IK' + sd));
      set('Leg_IK' + sd, { p: F.p.clone().applyMatrix4(rootInv), q: toLocalQ(rootQ, ikWQ) });
      const footWQ = ikWQ.clone().multiply(rest.get('foot' + sd).q);
      const toeWQ = ypr(F.yaw || 0, (F.pitch || 0) + (F.toe || 0), 0).multiply(rig.restWQ.get('toe' + sd));
      set('toe' + sd, { q: toLocalQ(footWQ, toeWQ) });
      const kdir = knee.clone().sub(hipJ.clone().lerp(F.p, thigh / (thigh + shin)));
      if (kdir.lengthSq() < 1e-8) kdir.set(side * 0.1, 0, 1); kdir.normalize();
      set('Leg_Target' + sd, { p: knee.clone().addScaledVector(kdir, 0.3).applyMatrix4(rootInv) });
      // ---- arm ----
      const A = S.arm[sd];
      const chestW = rig.world(loc, 'Chest', cache), shoulder = mPos(rig.world(loc, 'Arm_Upper' + sd, cache));
      const down = new V3(0, -1, 0);
      const uDir = down.clone().applyAxisAngle(Z, side * A.out * RAD).applyAxisAngle(X, -A.swing * RAD);
      const fDir = down.clone().applyAxisAngle(Z, side * (A.out - (A.inn || 0)) * RAD).applyAxisAngle(X, -(A.swing + A.elbow) * RAD);
      uDir.applyQuaternion(S.chestD); fDir.applyQuaternion(S.chestD);
      const hand = shoulder.clone().addScaledVector(uDir, upper).addScaledVector(fDir, fore);
      const elbow = twoBone(shoulder, hand, shoulder.clone().addScaledVector(uDir, upper), upper, fore);
      const rAU = rig.restWQ.get('Arm_Upper' + sd), rAL = rig.restWQ.get('Arm_Lower' + sd);
      const upD = arc(new V3(0, 1, 0).applyQuaternion(rAU), elbow.clone().sub(shoulder).normalize()), aUpWQ = upD.clone().multiply(rAU), aCarried = upD.clone().multiply(rAL);
      const aLoWQ = arc(new V3(0, 1, 0).applyQuaternion(aCarried), hand.clone().sub(elbow).normalize()).multiply(aCarried);
      set('Arm_Upper' + sd, { q: toLocalQ(chestWQ, aUpWQ) });
      set('Arm_Lower' + sd, { q: toLocalQ(aUpWQ, aLoWQ) });
      const handWQ = aLoWQ.clone().multiply(rAL.clone().invert()).multiply(rig.restWQ.get('Hand' + sd));
      const handIKWQ = handWQ.multiply(rest.get('Hand' + sd).q.clone().invert());
      const chestInv = chestW.clone().invert();
      set('Hand_IK' + sd, { p: hand.clone().applyMatrix4(chestInv), q: toLocalQ(chestWQ, handIKWQ) });
      // the elbow's pole: behind and outside the elbow, so the arm bends back, never forward
      set('Arm_IK' + sd, { p: elbow.clone().add(new V3(side * 0.12, 0, -0.3).applyQuaternion(S.chestD)).applyMatrix4(chestInv) });
    }
    // turned to face +X with every clip of theirs: only what hangs from Root says which way he faces
    for (const n of ROOTED) { const l = loc.get(n); l.p.applyQuaternion(FACE); if (l.q) l.q.premultiply(FACE); }
    return loc;
  }

  // name, seconds, frames, loop (first key = last key), fn(0..1) -> pose
  function bake(name, secs, N, loop, fn) {
    const out = { q: {}, p: {} }; for (const n of QN) out.q[n] = []; for (const n of PN) out.p[n] = [];
    for (let f = 0; f <= N; f++) { const loc = frame(fn(loop ? (f % N) / N : f / N)); for (const n of QN) out.q[n].push(loc.get(n).q.clone().normalize()); for (const n of PN) out.p[n].push(loc.get(n).p.clone()); }
    const times = new Float32Array(N + 1); for (let i = 0; i <= N; i++) times[i] = i / N * secs;
    const tracks = [];
    for (const n of PN) { const v = new Float32Array((N + 1) * 3); for (let i = 0; i <= N; i++) out.p[n][i].toArray(v, i * 3); tracks.push(new THREE.VectorKeyframeTrack(n + '.position', times, v)); }
    for (const n of QN) { const v = new Float32Array((N + 1) * 4), a = out.q[n];
      for (let i = 1; i <= N; i++) if (a[i].dot(a[i - 1]) < 0) a[i].set(-a[i].x, -a[i].y, -a[i].z, -a[i].w);
      for (let i = 0; i <= N; i++) a[i].toArray(v, i * 4); tracks.push(new THREE.QuaternionKeyframeTrack(n + '.quaternion', times, v)); }
    const one = new Float32Array([0]);
    for (const n of ['Spine2', 'HandL', 'HandR']) tracks.push(new THREE.QuaternionKeyframeTrack(n + '.quaternion', one, new Float32Array(rest.get(n).q.toArray())));
    // the board: at his left side, on its edge, nose forward (js/client/client.js then puts it in his hand exactly)
    const bq = new Q().setFromRotationMatrix(new M4().makeBasis(new V3(0, 1, 0), new V3(-1, 0, 0), new V3(0, 0, 1))).premultiply(FACE);
    const bp = new V3(0.3, 0.7, 0.02).applyQuaternion(FACE).applyMatrix4(rootInv);
    tracks.push(new THREE.VectorKeyframeTrack('Board.position', one, new Float32Array(bp.toArray())));
    tracks.push(new THREE.QuaternionKeyframeTrack('Board.quaternion', one, new Float32Array(toLocalQ(rootQ, bq).toArray())));
    return new THREE.AnimationClip(name, secs, tracks);
  }
  return { bake, frame };
}

// ---------- gaits ----------
// Lengths in the rig's metres as he is built (leg 0.831 hip joint to ankle, ankle 0.146 above the sole), angles in degrees,
// phases in cycles (one cycle = two steps; left heel down at 0, right at 0.5). `stride` is the ground covered in one cycle:
// js/client/motion.js turns the cycle at speed / stride, so a foot that is down stays where it is on the ground.
const FOOT = { sole: 0.146, heelZ: -0.094, ballZ: 0.138 };
export const WALK = {
  stride: 1.30, stance: 0.62, footX: 0.085, toeOut: 6, zCentre: -0.02,
  heelStrikePitch: 18, flatAt: 0.125, heelOffAt: 0.375, toeOffPitch: 48,
  swingLift: [[0.22, 0.29], [0.5, 0.25], [0.8, 0.20]], swingPitch: [[0.25, 36], [0.5, 8], [0.82, -15]],
  hipY: 0.915, hipBob: 0.021, hipBobPhase: 0.31, hipSway: 0.022, hipZ: 0.02, hipSurge: 0.008,
  pelvisYaw: 7, pelvisRoll: 4, pelvisPitch: 4, chestYaw: 10, chestRoll: 2.2, chestPitch: 5, chestLag: 0.04,
  armFwd: 30, armBack: 24, armOut: 9, elbowMin: 14, elbowExtra: 22, forearmIn: 8, armLag: 0.06, knee: 0.05,
};
export const RUN = {
  stride: 2.90, stance: 0.30, footX: 0.055, toeOut: 4, zCentre: 0.0,
  heelStrikePitch: 6, flatAt: 1 / 24, heelOffAt: 4 / 24, toeOffPitch: 58,
  swingLift: [[0.25, 0.44], [0.55, 0.40], [0.85, 0.24]], swingPitch: [[0.2, 75], [0.5, 35], [0.85, -4]],
  hipY: 0.80, hipBob: 0.034, hipBobPhase: 0.40, hipSway: 0.012, hipZ: 0.06, hipSurge: 0.01,
  pelvisYaw: 10, pelvisRoll: 4, pelvisPitch: 9, chestYaw: 14, chestRoll: 2, chestPitch: 13, chestLag: 0.03,
  armFwd: 42, armBack: 48, armOut: 8, elbowMin: 80, elbowExtra: 12, forearmIn: 13, armLag: 0.03, knee: 0.03,
};
export const TURN = {   // stepping on the spot, to turn round: nothing travels
  stride: 0, stance: 0.6, footX: 0.10, toeOut: 8, zCentre: 0,
  heelStrikePitch: 0, flatAt: 0.05, heelOffAt: 0.45, toeOffPitch: 14,
  swingLift: [[0.3, 0.215], [0.5, 0.225], [0.75, 0.19]], swingPitch: [[0.3, 12], [0.5, 6], [0.8, 0]],
  hipY: 0.945, hipBob: 0.006, hipBobPhase: 0.3, hipSway: 0.032, hipZ: 0.01, hipSurge: 0,
  pelvisYaw: 3, pelvisRoll: 3, pelvisPitch: 2, chestYaw: 3, chestRoll: 1.5, chestPitch: 3, chestLag: 0.04,
  armFwd: 6, armBack: 6, armOut: 9, elbowMin: 14, elbowExtra: 6, forearmIn: 4, armLag: 0.05, knee: 0.06,
};
/* the arm that carries the board (his left): it hardly swings */
const carryArm = (a) => ({ swing: a.swing * 0.3 + 3, out: 11, elbow: 12 + a.elbow * 0.12, inn: 0 });

function footModel(P) {
  const s = P.stance, zHS = P.zCentre + P.stride * s / 2, sw = 1 - s;
  const stancePitch = (u) => {
    if (u < P.flatAt) return -P.heelStrikePitch * (1 - smooth(u / P.flatAt));
    if (u < P.heelOffAt) return 0;
    const x = (u - P.heelOffAt) / (s - P.heelOffAt);
    return P.toeOffPitch * x * x * (1.6 - 0.6 * x);
  };
  // the ankle (y, z in the shoe's own upright plane) of a foot that is down: it turns on the heel while the toes are up, on the ball once the heel is
  const stanceAnkle = (u) => {
    const th = stancePitch(u) * RAD, zref = zHS - P.stride * u, pz = th < 0 ? FOOT.heelZ : FOOT.ballZ;
    return { y: FOOT.sole * Math.cos(th) + pz * Math.sin(th), z: zref + pz + FOOT.sole * Math.sin(th) - pz * Math.cos(th), th: th / RAD };
  };
  const du = 1e-4, a0 = stanceAnkle(s), a0b = stanceAnkle(s - du), a1 = stanceAnkle(0), a1b = stanceAnkle(du);
  const yS = hermite([[0, a0.y], ...P.swingLift, [1, a1.y]], (a0.y - a0b.y) / du * sw, (a1b.y - a1.y) / du * sw);
  const zS = hermite([[0, a0.z], [1, a1.z]], (a0.z - a0b.z) / du * sw, (a1b.z - a1.z) / du * sw);
  const pS = hermite([[0, a0.th], ...P.swingPitch, [1, a1.th]], (a0.th - a0b.th) / du * sw, 0);
  const offTO = a0.z - (zHS - P.stride * s), offHS = a1.z - zHS;
  return (u, side) => {
    let y, z, th, toe; const yaw = side * P.toeOut;
    if (u < s) { const a = stanceAnkle(u); y = a.y; z = a.z; th = a.th; toe = th > 0 ? -th : 0; }
    else { const w = (u - s) / sw; y = yS(w); z = zS(w); th = pS(w); toe = -P.toeOffPitch * (1 - smooth(w / 0.4)); }
    const zref = u < s ? zHS - P.stride * u : 0, swingIn = u < s ? 0 : -0.012 * Math.sin(Math.PI * (u - s) / sw);
    const off = u < s ? new V3(0, 0, z - zref).applyAxisAngle(Y, yaw * RAD).add(new V3(0, 0, zref))
      : new V3(Math.sin(yaw * RAD) * (offTO + (offHS - offTO) * smooth((u - s) / sw)), 0, z);
    return { p: new V3(side * (P.footX + swingIn) + off.x, y, off.z), yaw, pitch: th, toe, down: u < s };
  };
}
export function gaitPose(P) {
  const foot = footModel(P), c = (x) => Math.cos(TAU * x), sn = (x) => Math.sin(TAU * x);
  return (ph) => {
    // not two sines: a second, smaller beat rides on each curve, and the side that carries the board is held a little stiller
    const hip = new V3(P.hipSway * sn(ph - 0.06) + 0.004 * sn(2 * ph + 0.2), P.hipY + P.hipBob * c(2 * (ph - P.hipBobPhase)) + 0.003 * c(ph - 0.1), P.hipZ + P.hipSurge * sn(2 * ph));
    const hipD = ypr(-P.pelvisYaw * c(ph - 0.02), P.pelvisPitch + 1.0 * c(2 * (ph - 0.10)), P.pelvisRoll * sn(ph + 0.05));
    const pc = ph - P.chestLag;
    const cyaw = P.chestYaw * (c(pc - 0.02) + 0.12 * c(2 * pc + 0.3)) - 1.5;
    const chestD = ypr(cyaw, P.chestPitch + 1.3 * c(2 * (pc - 0.12)), -P.chestRoll * sn(pc + 0.05) - 1.0);
    // the head: carried level and looking where he goes, with only a trace of the chest's turn and a small nod a beat behind
    const headD = ypr(0.12 * cyaw, 0.8 * c(2 * (pc - 0.2)), -0.3 * P.chestRoll * sn(pc));
    const arm = (side) => {
      const pa = ph - (side > 0 ? 0.5 : 0) - P.armLag, k = c(pa), mid = (P.armFwd - P.armBack) / 2, amp = (P.armFwd + P.armBack) / 2;
      const k2 = 0.5 + 0.5 * c(pa - 0.04);
      return { swing: amp * k + mid * k * k, out: P.armOut, elbow: P.elbowMin + P.elbowExtra * k2 * k2, inn: P.forearmIn * k2 };
    };
    return { hip, hipD, chestD, headD, knee: P.knee, foot: { L: foot(wrap01(ph), 1), R: foot(wrap01(ph - 0.5), -1) }, arm: { L: carryArm(arm(1)), R: arm(-1) } };
  };
}

// ---------- poses that go nowhere ----------
// o: hy, hz (hip joints), pp (pelvis pitch), cp (chest pitch), hp (head pitch), sway, roll, yaw (chest), hyaw (head),
//    fy (ankle height), fz, fx, fp (foot pitch), toe, fyaw, split (one foot ahead of the other), sw, el, out, inn (right arm; the left carries), lsw, lel (left arm)
const BASE = { hy: 0.955, hz: 0.0, pp: 2, cp: 3, hp: 0, sway: 0, roll: 0, yaw: 0, hyaw: 0, fy: FOOT.sole, fz: -0.03, fx: 0.115, fp: 0, toe: 0, fyaw: 10, split: 0.025, sw: 2, el: 13, out: 9, inn: 3, lsw: 3, lel: 13, lout: 11, knee: 0.08 };
function still(o) {
  const p = Object.assign({}, BASE, o);
  const foot = (side) => ({ p: new V3(side * p.fx, p.fy, p.fz + side * p.split), yaw: side * p.fyaw, pitch: p.fp, toe: p.toe });
  return { hip: new V3(p.sway, p.hy, p.hz), hipD: ypr(0, p.pp, p.roll), chestD: ypr(p.yaw, p.cp, -p.roll * 0.6), headD: ypr(p.hyaw, p.hp, 0), knee: p.knee,
    foot: { L: foot(1), R: foot(-1) }, arm: { L: { swing: p.lsw, out: p.lout, elbow: p.lel, inn: 0 }, R: { swing: p.sw, out: p.out, elbow: p.el, inn: p.inn } } };
}
/* between key poses [[at, {…}], …]: each number eased from one to the next */
function keyed(keys) {
  return (x) => { let i = 0; while (i < keys.length - 2 && x > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], k = smooth((x - a[0]) / (b[0] - a[0])), A = Object.assign({}, BASE, a[1]), B = Object.assign({}, BASE, b[1]), o = {};
    for (const n in A) o[n] = A[n] + (B[n] - A[n]) * k; return still(o); };
}
const idlePose = (ph) => { const c = Math.cos(TAU * ph), s = Math.sin(TAU * ph), s2 = Math.sin(TAU * 2 * ph + 0.7);
  /* he breathes twice in the loop and shifts his weight once, a little to one side and back; the head looks about a little */
  return still({ hy: 0.955 - 0.004 * s2 - 0.004 * (0.5 - 0.5 * c), sway: 0.016 * s, roll: 1.6 * s, cp: 3 + 0.9 * s2, pp: 2 + 0.3 * s2, yaw: 1.5 * s, hyaw: 5 * Math.sin(TAU * ph + 1.1), hp: -0.6 * s2, el: 13 + 1.5 * s2, sw: 2 + 1.2 * c, out: 9 + 0.6 * s2 }); };
/* a jump off his feet, as one clip that js/foot.js winds through: 0-0.33 he sinks and swings his arms back, leaves the ground at 0.33,
   0.33-0.75 in the air (knees drawn up at the top, legs let down to meet the ground), 0.75-1 he lands, gives at the knees and stands */
const jumpPose = keyed([
  [0, {}],
  [0.20, { hy: 0.72, hz: -0.05, pp: 13, cp: 28, hp: -11, sw: -24, el: 22, lsw: -10, knee: 0.1 }],
  [0.40, { hy: 0.985, hz: 0.01, pp: 2, cp: 4, hp: 2, fp: 38, toe: -30, fy: 0.215, sw: 48, el: 30, lsw: 12 }],
  [0.56, { hy: 0.93, pp: 6, cp: 12, hp: -4, fy: 0.36, fz: 0.02, fp: 22, sw: 40, el: 46, lsw: 11, knee: 0.1 }],
  [0.74, { hy: 0.955, pp: 4, cp: 8, fy: 0.19, fp: 26, toe: -8, sw: 20, el: 30, lsw: 8 }],
  [0.86, { hy: 0.75, hz: -0.04, pp: 12, cp: 24, hp: -9, sw: 22, el: 34, lsw: 9, knee: 0.1 }],
  [1, {}]]);
/* seated: his hips half a metre behind where he stood (as the walker's seats are set out), feet flat under his knees, hands on his thighs */
const sitPose = () => still({ hy: 0.56, hz: -0.48, pp: -6, cp: 2, hp: 2, fz: -0.045, fx: 0.105, fyaw: 6, split: 0, sw: 28, el: 62, out: 6, inn: 10, lsw: 28, lel: 62, lout: 6, knee: 0.04 });
/* at the wheel: sat forward and low, legs out to the pedals, arms up (js/client/client.js then lays his hands on the wheel itself) */
const drivePose = () => still({ hy: 0.615, hz: -0.31, pp: -13, cp: 15, hp: -9, fy: 0.30, fz: 0.31, fx: 0.10, fp: -18, fyaw: 5, split: 0.04, sw: 52, el: 38, out: 10, inn: 6, lsw: 52, lel: 38, lout: 10, knee: 0.03 });

/* everything he does off the board, baked once: { idle, walk, run, turn, jump, sit, drive } */
export function makeOwnActions(rest, legs = 1) {
  const B = makeBaker(rest, legs);
  return {
    idle: B.bake('Own Idle', 6, 72, true, idlePose),
    walk: B.bake('Own Walk', 1, 24, true, gaitPose(WALK)),
    run: B.bake('Own Run', 1, 24, true, gaitPose(RUN)),
    turn: B.bake('Own Turn', 1, 24, true, gaitPose(TURN)),
    jump: B.bake('Own Jump', 1, 30, false, jumpPose),
    sit: B.bake('Own Sit', 1, 1, false, sitPose),
    drive: B.bake('Own Drive', 1, 1, false, drivePose),
  };
}
export const STRIDE = { walk: WALK.stride, run: RUN.stride };
