// actions.js — own code-made actions for the 36-joint "Armature_V1" rider skeleton: everything the client does off his board
// (stand, walk, run, turn on the spot, jump, sit, sit at the wheel, and a wave and a handshake laid over any of them). No page code, no assets. Every key value is computed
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
      // A: { swing, out, elbow, inn } (angles), or { u, f } (the upper arm's and the forearm's directions, in the chest's own frame);
      //    the hand carries on from the forearm, bent at the wrist by wf (toward the palm) and wd (toward the thumb), or is laid exactly:
      //    palm (the way the palm faces) and fing (the way the fingers point; the forearm's way if not given), in the chest's frame
      const A = S.arm[sd];
      const chestW = rig.world(loc, 'Chest', cache), shoulder = mPos(rig.world(loc, 'Arm_Upper' + sd, cache));
      const down = new V3(0, -1, 0);
      const uDir = A.u ? A.u.clone().normalize() : down.clone().applyAxisAngle(Z, side * A.out * RAD).applyAxisAngle(X, -A.swing * RAD);
      const fDir = A.f ? A.f.clone().normalize() : down.clone().applyAxisAngle(Z, side * (A.out - (A.inn || 0)) * RAD).applyAxisAngle(X, -(A.swing + A.elbow) * RAD);
      uDir.applyQuaternion(S.chestD); fDir.applyQuaternion(S.chestD);
      const hand = shoulder.clone().addScaledVector(uDir, upper).addScaledVector(fDir, fore);
      const elbow = twoBone(shoulder, hand, shoulder.clone().addScaledVector(uDir, upper), upper, fore);
      const rAU = rig.restWQ.get('Arm_Upper' + sd), rAL = rig.restWQ.get('Arm_Lower' + sd);
      const upD = arc(new V3(0, 1, 0).applyQuaternion(rAU), elbow.clone().sub(shoulder).normalize()), aUpWQ = upD.clone().multiply(rAU), aCarried = upD.clone().multiply(rAL);
      const aLoWQ = arc(new V3(0, 1, 0).applyQuaternion(aCarried), hand.clone().sub(elbow).normalize()).multiply(aCarried);
      const carriedHand = aLoWQ.clone().multiply(rAL.clone().invert()).multiply(rig.restWQ.get('Hand' + sd));
      let handWQ = carriedHand.clone();
      if (A.palm) {
        // the hand's own axes: y along the fingers, the palm faces -x on his right hand and +x on his left, the thumb is +z
        const f = (A.fing ? A.fing.clone().applyQuaternion(S.chestD) : hand.clone().sub(elbow)).normalize();
        const n = A.palm.clone().applyQuaternion(S.chestD); n.addScaledVector(f, -n.dot(f)).normalize();
        const xa = n.clone().multiplyScalar(side), za = new V3().crossVectors(xa, f);
        handWQ = new Q().setFromRotationMatrix(new M4().makeBasis(xa, f, za));
      } else if (A.wf || A.wd) handWQ.multiply(qAxis(Z, -side * (A.wf || 0))).multiply(qAxis(X, A.wd || 0));
      // a turn of the hand about the arm is shared with the forearm (it has no twist joint of its own): half each, so neither end wrings
      { const rel = carriedHand.clone().invert().multiply(handWQ); let tau = 2 * Math.atan2(rel.y, rel.w); if (tau > Math.PI) tau -= TAU; if (tau < -Math.PI) tau += TAU;
        const half = Math.max(-50 * RAD, Math.min(50 * RAD, tau / 2)); if (Math.abs(half) > 1e-4) aLoWQ.multiply(new Q().setFromAxisAngle(Y, half)); }
      set('Arm_Upper' + sd, { q: toLocalQ(chestWQ, aUpWQ) });
      set('Arm_Lower' + sd, { q: toLocalQ(aUpWQ, aLoWQ) });
      const handIKWQ = handWQ.multiply(rest.get('Hand' + sd).q.clone().invert());
      const chestInv = chestW.clone().invert();
      set('Hand_IK' + sd, { p: hand.clone().applyMatrix4(chestInv), q: toLocalQ(chestWQ, handIKWQ) });
      // the elbow's pole: on from the elbow the way it bends; a straight arm bends back and out
      const bend = elbow.clone().sub(shoulder.clone().lerp(hand, upper / (upper + fore)));
      if (bend.lengthSq() > 4e-4) bend.normalize().multiplyScalar(0.3); else bend.set(side * 0.12, 0, -0.3).applyQuaternion(S.chestD);
      set('Arm_IK' + sd, { p: elbow.clone().add(bend).applyMatrix4(chestInv) });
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
  return { bake, frame, rest };
}

// ---------- gaits ----------
// Lengths in the rig's metres as he is built (leg 0.831 hip joint to ankle, ankle 0.146 above the sole), angles in degrees,
// phases in cycles (one cycle = two steps; left foot down at 0, right at 0.5). `stride` is the ground covered in one cycle:
// js/client/motion.js turns the cycle at speed / stride, so a foot that is down stays where it is on the ground.
//
// What was taken from the artists' clips (measured as data, qa: client-motion-study.md), as rules and not as key values:
//   the trunk goes first and the limbs after it (their pelvis and chest turn 2 frames before the foot drives; shoulder, then elbow,
//   then wrist, 1-3 frames apart); a big move is wound up the other way first (a quarter to a half of its size); it arrives fast and
//   settles slowly, 10-15 % past where it ends; nothing is the mirror of its other side; the chest does real work (20-56 deg of turn).
const FOOT = { sole: 0.146, heelZ: -0.094, ballZ: 0.138 };
export const WALK = {
  stride: 1.30, stance: 0.62, footX: 0.085, toeOut: 6, zCentre: -0.02,
  heelStrikePitch: 18, flatAt: 0.125, heelOffAt: 0.375, toeOffPitch: 48,
  swingLift: [[0.22, 0.27], [0.5, 0.235], [0.8, 0.195]], swingPitch: [[0.25, 34], [0.5, 8], [0.82, -15]],
  hipY: 0.948, hipBob: 0.019, hipBobPhase: 0.31, bobSharp: 0, hipSway: 0.024, hipZ: 0.02, hipSurge: 0.008,
  pelvisYaw: 8, pelvisRoll: 4.5, pelvisPitch: 3, chestYaw: 12, chestRoll: 2.6, chestPitch: 5.5, chestLag: 0.04,
  armFwd: 26, armBack: 20, armOut: 8, armFlare: 0, elbowMin: 12, elbowExtra: 22, forearmIn: 9, armLag: 0.05, elbowLag: 0.04, wrist: 9, knee: 0.05,
  headNod: 0.9, carry: 0.3,
};
/* a run: each foot is down for under a third of the cycle, so twice a cycle both are off the ground (0.28-0.5 and 0.78-1). The foot
   comes down a hand's length ahead of the hips and leaves well behind them; he is lowest in the middle of each stance and highest in
   the middle of each flight; the trunk leans in; the pelvis turns one way and the shoulders the other; the free arm pumps front to
   back with the elbow near a right angle, the hand coming up toward the breastbone in front and to the hip behind */
export const RUN = {
  stride: 2.90, stance: 0.28, footX: 0.05, toeOut: 3, zCentre: -0.15,
  heelStrikePitch: 5, flatAt: 0.03, heelOffAt: 0.11, toeOffPitch: 56,
  swingLift: [[0.26, 0.385], [0.5, 0.36], [0.8, 0.235]], swingPitch: [[0.18, 62], [0.5, 30], [0.84, -9]],
  hipY: 0.905, hipBob: 0.027, hipBobPhase: 0.39, bobSharp: -0.12, hipSway: 0.010, hipZ: 0.035, hipSurge: 0.012,
  pelvisYaw: 11, pelvisRoll: 4, pelvisPitch: 10, chestYaw: 15, chestRoll: 3, chestPitch: 18, chestLag: 0.03,
  armFwd: 41, armBack: 43, armOut: 5, armFlare: 7, elbowMin: 78, elbowExtra: 16, forearmIn: 14, armLag: 0.025, elbowLag: 0.035, wrist: 12, knee: 0.025,
  headNod: 1.4, carry: 0.42,
};
export const TURN = {   // stepping on the spot, to turn round: nothing travels
  stride: 0, stance: 0.6, footX: 0.10, toeOut: 8, zCentre: 0,
  heelStrikePitch: 0, flatAt: 0.05, heelOffAt: 0.45, toeOffPitch: 14,
  swingLift: [[0.3, 0.215], [0.5, 0.225], [0.75, 0.19]], swingPitch: [[0.3, 12], [0.5, 6], [0.8, 0]],
  hipY: 0.95, hipBob: 0.006, hipBobPhase: 0.3, bobSharp: 0, hipSway: 0.032, hipZ: 0.01, hipSurge: 0,
  pelvisYaw: 3, pelvisRoll: 3, pelvisPitch: 2, chestYaw: 4, chestRoll: 1.5, chestPitch: 3, chestLag: 0.04,
  armFwd: 6, armBack: 6, armOut: 9, armFlare: 0, elbowMin: 14, elbowExtra: 6, forearmIn: 4, armLag: 0.05, elbowLag: 0.03, wrist: 3, knee: 0.06,
  headNod: 0.4, carry: 0.3,
};
const LEG = 0.826;   /* as far as a leg is let reach (hip joint to ankle): a little short of straight, so a knee never locks */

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
/* hipJ: where the two hip joints are in the rig, from the middle between them (x to his left) */
export function gaitPose(P, hipJ = 0.06) {
  const foot = footModel(P), c = (x) => Math.cos(TAU * x), sn = (x) => Math.sin(TAU * x);
  return (ph) => {
    // not two sines: a second, smaller beat rides on each curve, his right side does a little more than his left, and the trunk is
    // a beat ahead of the limbs it carries
    const b = 2 * (ph - P.hipBobPhase);
    const hip = new V3(P.hipSway * sn(ph - 0.06) + 0.004 * sn(2 * ph + 0.2), P.hipY + P.hipBob * (c(b) + P.bobSharp * (c(2 * b) - 1)) + 0.003 * c(ph - 0.1), P.hipZ + P.hipSurge * sn(2 * ph + 0.1));
    const pyaw = -P.pelvisYaw * (c(ph - 0.02) + 0.06 * c(2 * ph));
    const hipD = ypr(pyaw, P.pelvisPitch + 1.0 * c(2 * (ph - 0.10)), P.pelvisRoll * sn(ph + 0.05));
    const pc = ph - P.chestLag;
    const cyaw = P.chestYaw * (c(pc - 0.02) + 0.12 * c(2 * pc + 0.3)) - 1.5;
    const croll = -P.chestRoll * sn(pc + 0.05) - 1.0;
    const chestD = ypr(cyaw, P.chestPitch + 1.3 * c(2 * (pc - 0.12)), croll);
    // the head: carried level and looking where he goes; a trace of the chest's turn, and a small nod a beat behind each footfall
    const headD = ypr(0.14 * cyaw, 1.5 + P.headNod * c(2 * (pc - 0.2)), 0.3 * croll);
    const arm = (side) => {
      // opposite to the leg on its own side; the elbow a beat behind the shoulder, the wrist a beat behind the elbow
      const pa = ph - (side > 0 ? 0.5 : 0) - P.armLag, k = c(pa) + 0.08 * c(2 * pa + 0.4), mid = (P.armFwd - P.armBack) / 2, amp = (P.armFwd + P.armBack) / 2;
      const k2 = 0.5 + 0.5 * c(pa - P.elbowLag), kw = sn(pa - P.elbowLag - 0.05);
      return { swing: mid + amp * k, out: P.armOut + P.armFlare * (1 - k2), elbow: P.elbowMin + P.elbowExtra * k2 * (0.35 + 0.65 * k2), inn: P.forearmIn * k2, wf: -P.wrist * kw + 4, wd: 0 };
    };
    /* the arm that carries the board (his left): it swings a part of what a free arm does, and stays straighter */
    const carry = (a) => ({ swing: a.swing * P.carry + 3, out: 11, elbow: 12 + a.elbow * 0.14, inn: 0, wf: 0, wd: 0 });
    const S = { hip, hipD, chestD, headD, knee: P.knee, foot: { L: foot(wrap01(ph), 1), R: foot(wrap01(ph - 0.512), -1) }, arm: { L: carry(arm(1)), R: arm(-1) } };
    // never asked to reach further than a leg is long: the hips come down that little bit instead (it shows as the give of a stride)
    let over = 0;
    for (const [sd, side] of [['L', 1], ['R', -1]]) {
      const j = new V3(side * hipJ, 0, 0).applyQuaternion(hipD).add(hip), d = j.distanceTo(S.foot[sd].p);
      if (d > LEG) { const dy = j.y - S.foot[sd].p.y, h2 = d * d - dy * dy, need = Math.sqrt(Math.max(0.01, LEG * LEG - h2)); over = Math.max(over, dy - need); }
    }
    hip.y -= over;
    return S;
  };
}

// ---------- poses that go nowhere ----------
// o: hy, hz (hip joints), pp (pelvis pitch), cp (chest pitch), hp (head pitch), sway, roll, yaw (chest), hyaw, hroll (head),
//    fy (ankle height), fz, fx, fp (foot pitch), toe, fyaw, split (one foot ahead of the other), sw, el, out, inn, wf (right arm; the left carries), lsw, lel (left arm)
const BASE = { hy: 0.966, hz: 0.0, pp: 2, cp: 3, hp: 0, sway: 0, roll: 0, croll: 0, yaw: 0, pyaw: 0, hyaw: 0, hroll: 0, fy: FOOT.sole, fz: -0.03, fx: 0.115, fp: 0, toe: 0, fyaw: 10, split: 0.025, sw: 2, el: 13, out: 9, inn: 3, wf: 6, lsw: 3, lel: 13, lout: 11, knee: 0.08 };
function still(o) {
  const p = Object.assign({}, BASE, o);
  const foot = (side) => ({ p: new V3(side * p.fx, p.fy, p.fz + side * p.split), yaw: side * p.fyaw, pitch: p.fp, toe: p.toe });
  return { hip: new V3(p.sway, p.hy, p.hz), hipD: ypr(p.pyaw, p.pp, p.roll), chestD: ypr(p.yaw, p.cp, -p.roll * 0.6 + p.croll), headD: ypr(p.hyaw, p.hp, p.hroll), knee: p.knee,
    foot: { L: foot(1), R: foot(-1) }, arm: { L: { swing: p.lsw, out: p.lout, elbow: p.lel, inn: 0 }, R: { swing: p.sw, out: p.out, elbow: p.el, inn: p.inn, wf: p.wf } } };
}
/* between key poses [[at, {…}, ease], …]: each number eased from the one before to this one. ease: 'io' slow out of the last and slow
   into this (the default), 'in' gathering speed all the way (a launch), 'out' arriving fast and slowing (a landing, a settle) */
const EASE = { io: smooth, in: (k) => k * k, out: (k) => 1 - (1 - k) * (1 - k), lin: (k) => k };
function keyed(keys) {
  return (x) => { let i = 0; while (i < keys.length - 2 && x > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], k = EASE[b[2] || 'io'](Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])))), A = Object.assign({}, BASE, a[1]), B = Object.assign({}, BASE, b[1]), o = {};
    for (const n in A) o[n] = A[n] + (B[n] - A[n]) * k; return still(o); };
}
/* stood still, 8 s: his weight goes onto one leg and back (the hips slide over that foot and tip, the other knee eases), he breathes
   four times, and he looks about: the head goes first and further, the chest follows a third of a second later with a third of the turn
   (their Stand Idle: head 48 deg of turn against the chest's 20, the head 5-8 frames ahead) */
const idlePose = (ph) => {
  const s = Math.sin(TAU * ph), br = Math.sin(TAU * 4 * ph + 0.7), sh = smooth((Math.sin(TAU * (ph - 0.08)) + 0.55) / 1.1) - 0.5;   /* the weight shift: held to each side, moved between */
  const look = (x) => 13 * Math.sin(TAU * x) + 5 * Math.sin(TAU * 2 * x + 1.3), hy = look(ph + 0.03), cy = 0.36 * look(ph - 0.045);
  return still({ hy: 0.966 - 0.004 * br - 0.010 * Math.abs(sh) * 2, sway: 0.034 * sh, roll: 3.2 * sh, croll: -0.8 * sh, pyaw: 2.0 * sh, cp: 3 + 1.0 * br, pp: 2 + 0.3 * br, yaw: cy, hyaw: hy, hp: -0.8 * br + 2.5 * Math.sin(TAU * 2 * ph + 0.4), hroll: 0.12 * hy,
    el: 13 + 2.0 * br + 3 * sh, sw: 2 + 2.2 * Math.sin(TAU * (ph - 0.12)), out: 9 + 0.8 * br, wf: 6 + 3 * Math.sin(TAU * (ph - 0.2)), lsw: 3 + 0.8 * Math.sin(TAU * (ph - 0.15)) });
};
/* a jump off his feet, as one clip that js/foot.js winds through: 0-0.33 he sinks (the free arm thrown back, the chest over the knees),
   leaves the ground at 0.33 at full stretch with the arm already up in front (it leads), 0.33-0.75 in the air (knees drawn up at the top, legs
   let down to meet the ground), 0.75 the feet are down: he gives at the knees quickly, then comes up slowly and stands */
const jumpPose = keyed([
  [0, {}],
  [0.06, { hy: 0.974, cp: 1, sw: 8, el: 16 }],                                                                 /* a breath up before he sinks */
  [0.24, { hy: 0.70, hz: -0.06, pp: 15, cp: 33, hp: -14, sw: -42, el: 26, wf: 14, lsw: -12, lel: 16, knee: 0.1 }],
  [0.33, { hy: 0.975, hz: 0.0, pp: 3, cp: 8, hp: -2, fp: 40, toe: -34, fy: 0.215, sw: 58, el: 44, wf: -6, lsw: 12, knee: 0.07 }, 'in'],
  [0.40, { hy: 0.985, hz: 0.01, pp: 1, cp: 2, hp: 3, fp: 46, toe: -20, fy: 0.25, sw: 74, el: 52, wf: -10, lsw: 14 }, 'out'],
  [0.55, { hy: 0.93, pp: 7, cp: 13, hp: -3, fy: 0.37, fz: 0.02, fp: 24, sw: 60, el: 62, wf: 2, lsw: 12, knee: 0.1 }],
  [0.75, { hy: 0.945, pp: 4, cp: 9, hp: -2, fy: 0.16, fp: 14, toe: -4, sw: 30, el: 40, wf: 8, lsw: 8 }],
  [0.84, { hy: 0.74, hz: -0.05, pp: 13, cp: 27, hp: -10, sw: 12, el: 42, wf: 16, lsw: 7, lel: 18, knee: 0.1 }, 'out'],
  [0.95, { hy: 0.973, cp: 2, sw: -3, el: 12, wf: 4 }],                                                          /* up, a touch past standing */
  [1, {}]]);
/* a hand laid a given way: palm (the way it faces) and fing (the way the fingers point), for each side (1 his left, -1 his right) */
const palms = (S, of) => { Object.assign(S.arm.L, of(1)); Object.assign(S.arm.R, of(-1)); return S; };
/* seated: his hips half a metre behind where he stood (as the walker's seats are set out), feet flat under his knees, hands on his thighs */
const sitPose = () => palms(still({ hy: 0.56, hz: -0.48, pp: -6, cp: 4, hp: 1, fz: -0.045, fx: 0.105, fyaw: 6, split: 0.012, sw: 26, el: 66, out: 6, inn: 12, wf: 18, lsw: 26, lel: 62, lout: 6, knee: 0.04 }), (side) => ({ palm: new V3(-side * 0.15, -1, 0.2) }));
/* at the wheel: sat forward and low, legs out to the pedals, arms up, the hands turned as they are on a wheel's rim: palms to the
   wheel, fingers up and in, thumbs toward each other (js/client/client.js then lays his hands on the wheel itself) */
const drivePose = () => palms(still({ hy: 0.615, hz: -0.31, pp: -13, cp: 15, hp: -9, fy: 0.30, fz: 0.31, fx: 0.10, fp: -18, fyaw: 5, split: 0.04, sw: 52, el: 38, out: 10, inn: 6, lsw: 52, lel: 38, lout: 10, knee: 0.03 }), (side) => ({ palm: new V3(-side * 0.25, -0.35, 1), fing: new V3(-side * 0.3, 0.8, 0.45) }));

// ---------- things done with the right arm while the rest of him carries on (a wave, a handshake) ----------
// Each is cut in two: `arm` holds only his right arm's own tracks, and is laid OVER whatever else is playing (js/client/client.js gives it
// nearly all the weight on those joints); `body` holds the trunk's and the head's part as a difference from standing, and is ADDED to
// whatever they are doing. So he can wave while he walks: the legs, the left arm and the board hand are not in either.
/* a move that starts at t0 and arrives the way theirs do: fast, 12 % past, then back (0 before, 1 after) */
const spring = (t, t0, w, z = 0.56) => { const x = t - t0; if (x <= 0) return 0; const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * x) * (Math.cos(wd * x) + z / Math.sqrt(1 - z * z) * Math.sin(wd * x)); };
const wind = (t, t0, t1) => (t > t0 && t < t1 ? Math.pow(Math.sin(Math.PI * (t - t0) / (t1 - t0)), 2) : 0);   /* the small move the other way first */
/* a direction from the right shoulder, in the chest's own frame: `el` degrees up from straight down, `az` round from straight out to
   his right (0) toward straight ahead (90) */
const armDir = (el, az) => new V3(-Math.sin(el * RAD) * Math.cos(az * RAD), -Math.cos(el * RAD), Math.sin(el * RAD) * Math.sin(az * RAD));
const mixV = (a, b, k) => a.clone().lerp(b, k).normalize();
export const WAVE = { secs: 2.4, raise: 0.14, wave0: 0.56, wave1: 1.6, lower: 1.56, hz: 2.35, swing: 21, wrist: 15 };
/* the wave. 0-0.14 s he gathers (the hand drops back a little, the shoulder dips); the shoulder goes up first, the elbow 2 frames
   behind it and the wrist 2 behind that, so the hand is dragged up fingers trailing and flicks open at the top, a little past it; the
   upper arm ends about level with the shoulder and out to the side, the forearm up, the palm to the front; the forearm swings side to
   side two and a half times, each a little smaller, the hand a beat behind the forearm; then the elbow drops first and the hand
   follows down past where it hangs, and settles. The chest tips to raise that shoulder (he has no collar bone to do it), turns a
   little toward the hand and is rocked by the wave; the head tilts and turns toward whoever it is for. */
function wavePose(t) {
  const W = WAVE, up = (lag, w = 8.4) => spring(t, W.raise + lag, w) - spring(t, W.lower + lag * 0.7 + (lag ? 0 : -0.04), 7.6, 0.6);
  const a = wind(t, 0, W.raise + 0.05);
  const sh = up(0), elb = up(1.5 / 24), wr = up(3.5 / 24, 9.6);
  // the wave itself: grows in over a swing, shrinks each time, dies before the arm comes down
  const x = t - W.wave0, on = smooth(x / 0.16) * smooth((W.wave1 - t) / 0.2) * (x > 0 ? 1 : 0), osc = (lag) => on * (1 - 0.34 * Math.min(1, Math.max(0, x / (W.wave1 - W.wave0)))) * Math.sin(TAU * W.hz * (x - lag));
  const u = armDir(9 + 77 * sh - 5 * a - 2.5 * osc(0.03), 20 + 14 * sh - 30 * a);
  const fEl = 22 + 148 * elb - 10 * a, f0 = armDir(fEl, 62 - 22 * elb);
  const f = f0.applyAxisAngle(Z, (W.swing * osc(0) - 7 * elb) * RAD);              /* the forearm, swung about the way he faces */
  const fing = f.clone().applyAxisAngle(Z, W.wrist * osc(1.6 / 24) * RAD).applyAxisAngle(X, (24 * (elb - wr) + 8 * (1 - wr)) * RAD);   /* the fingers trail the forearm on the way up (and lead it down) */
  const palm = mixV(new V3(1, 0, 0.15), new V3(0.12, 0.1, 1), smooth(wr * 1.05));
  const o = { hy: 0.966 - 0.004 * a, cp: 3 + 1.5 * a - 2.2 * sh, croll: 1.2 * a - 4.6 * up(-1 / 24) - 1.1 * osc(0.11), yaw: 1.5 * a - 3.6 * up(-1 / 24) + 0.9 * osc(0.14), hyaw: -4.5 * up(-2 / 24) + 0.8 * osc(0.2), hroll: -3.2 * sh - 0.8 * osc(0.16), hp: 1.5 * a - 2.6 * sh };
  const S = still(o); S.arm.R = { u, f, fing, palm, wf: 0 }; return S;
}
export const SHAKE = { secs: 1.9, reach: 0.12, pump0: 0.62, pump1: 1.3, back: 1.3, hz: 3.1 };
/* the handshake: he leans in from the chest first, the arm comes out from the shoulder with the elbow opening after it, the palm
   turned in and the thumb up; three short pumps from the elbow, each smaller, the wrist giving a beat behind; then the hand is drawn
   back, the elbow leading it, and swings a little behind his side before it settles. The head nods with the pumps. */
function shakePose(t) {
  const W = SHAKE, out = (lag, w = 9.6) => spring(t, W.reach + lag, w, 0.6) - spring(t, W.back + lag, 7.4, 0.6);
  const a = wind(t, 0, W.reach + 0.05), sh = out(0), elb = out(2 / 24), wr = out(3.5 / 24);
  const x = t - W.pump0, on = smooth(x / 0.1) * smooth((W.pump1 - t) / 0.16) * (x > 0 ? 1 : 0), osc = (lag) => on * (1 - 0.4 * Math.min(1, Math.max(0, x / (W.pump1 - W.pump0)))) * Math.sin(TAU * W.hz * (x - lag));
  const u = armDir(9 + 24 * sh - 4 * a + 2.5 * osc(0), 20 + 62 * sh - 40 * a);
  const f = armDir(22 + 66 * elb - 8 * a + 8.5 * osc(0.02), 62 + 38 * elb);
  const fing = f.clone().applyAxisAngle(X, (-9 * osc(0.07) + 14 * (elb - wr)) * RAD);
  const palm = new V3(1, 0.12 * (1 - wr), 0.15 * (1 - wr));
  const lean = out(-1.5 / 24, 8.5);
  const o = { cp: 3 + 6.5 * lean - 1.2 * a + 0.7 * osc(0.1), pp: 2 + 2 * lean, hz: 0.012 * lean, yaw: 4.5 * lean, croll: -1.2 * lean, hp: 3 * out(1 / 24) + 2.4 * osc(0.12) - 1.5 * a, hyaw: -1.5 * lean };
  const S = still(o); S.arm.R = { u, f, fing, palm, wf: 0 }; return S;
}
const ARM_Q = ['Arm_UpperR', 'Arm_LowerR', 'Hand_IKR'], ARM_P = ['Hand_IKR', 'Arm_IKR'], BODY_Q = ['Spine1', 'Chest', 'Neck', 'Head'];
function overlay(B, name, secs, fn) {
  const N = Math.round(secs * 24), times = new Float32Array(N + 1), ref = B.frame(still({})), arm = [], body = [];
  const fr = []; for (let i = 0; i <= N; i++) { times[i] = i / 24; fr.push(B.frame(fn(i / 24))); }
  const qs = (n, of) => { const v = new Float32Array((N + 1) * 4); let last = null; for (let i = 0; i <= N; i++) { const q = of(fr[i].get(n).q.clone()).normalize(); if (last && q.dot(last) < 0) q.set(-q.x, -q.y, -q.z, -q.w); q.toArray(v, i * 4); last = q; } return new THREE.QuaternionKeyframeTrack(n + '.quaternion', times, v); };
  for (const n of ARM_P) { const v = new Float32Array((N + 1) * 3); for (let i = 0; i <= N; i++) fr[i].get(n).p.toArray(v, i * 3); arm.push(new THREE.VectorKeyframeTrack(n + '.position', times, v)); }
  for (const n of ARM_Q) arm.push(qs(n, (q) => q));
  for (const n of BODY_Q) { const inv = ref.get(n).q.clone().invert(); body.push(qs(n, (q) => inv.clone().multiply(q))); }
  const bodyClip = new THREE.AnimationClip(name + ' (body)', secs, body); bodyClip.blendMode = THREE.AdditiveAnimationBlendMode;
  return { arm: new THREE.AnimationClip(name + ' (arm)', secs, arm), body: bodyClip, secs };
}

/* everything he does off the board, baked once: { idle, walk, run, turn, jump, sit, drive } and, to lay over them, over: { wave, shake } */
export function makeOwnActions(rest, legs = 1) {
  const B = makeBaker(rest, legs), hipJ = Math.abs(rest.get('Leg_UpperL').p.x);
  const made = {
    idle: B.bake('Own Idle', 8, 96, true, idlePose),
    walk: B.bake('Own Walk', 1, 24, true, gaitPose(WALK, hipJ)),
    run: B.bake('Own Run', 1, 32, true, gaitPose(RUN, hipJ)),
    turn: B.bake('Own Turn', 1, 24, true, gaitPose(TURN, hipJ)),
    jump: B.bake('Own Jump', 1, 36, false, jumpPose),
    sit: B.bake('Own Sit', 1, 1, false, sitPose),
    drive: B.bake('Own Drive', 1, 1, false, drivePose),
  };
  Object.defineProperty(made, 'over', { enumerable: false, value: { wave: overlay(B, 'Own Wave', WAVE.secs, wavePose), shake: overlay(B, 'Own Handshake', SHAKE.secs, shakePose) } });
  return made;
}
export const STRIDE = { walk: WALK.stride, run: RUN.stride };
export const POSES = { idlePose, jumpPose, wavePose, shakePose, gaitPose, still };   /* for the checks in Node */
