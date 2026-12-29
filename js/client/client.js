/* Mind Curator World — the client: the skater a visitor can come in as instead of the CEO.

   Loaded only when "Client" is chosen (js/who.js); nothing here, and nothing in assets/client/, is fetched otherwise.
   The rider, the board, the four worn pieces and the clips are Shopify's files from its BFCM skate page, used for study
   (see README); rig.js, assemble.js, shape.js and look.js are our own code from the character lab that puts them together
   and draws them flat-shaded with a visor and an ink line.

   What comes back is the same shape of thing js/character.js hands the controller in js/foot.js:
     group, height, side (how far out from the car's seat he stands at its open door), update(dt, s), play(name) and dur(name) (how
     long a named move takes him), hold(point, w) (his right hand to a point in the world: what he is holding), eye(v), dispose(),
     motion { out, roll, turnRate, G, JUMPS }: what he is doing now and the ground speed that goes with it (js/client/motion.js)
   update's s carries, for this body only: skate (he is to be on his board), now (off it at once), stick, brake, hit, th (heading),
   top (the speed he is after on the board), roof, seat ('sit' | 'drive'), car (0..1: how far into the driver's seat, while he gets in or
   out), wheel ([left, right]: where his hands go on the wheel), jump (0..1 through the jump off his feet), trick, air, manual, jy (how
   high the walker has him off the ground).

   He goes about on foot, the board in his left hand, and rides it when asked (the Skateboard button, js/client/pad.js). Their clips all
   face along the rig's +x (the board's nose, and where he looks), with him stood side-on across the board; the controller's forward is
   +z, so the rig is turned a quarter to the right under the group. Our own moves (js/client/actions.js) are baked facing +x as well.
   The board is one of the rig's joints: their clips place it under his feet or beside him; on foot it is put in his left hand here.
   No clip moves the root, so nothing in them travels: the controller moves him.
   Which clip plays, how far through and how much of each is js/client/motion.js; here they are only laid onto the joints. */
import * as THREE from 'three';
import { Character } from './rig.js?v=221roadclear1';
import { makeLook, makeHull, setEyes, aimEyes } from './look.js?v=221roadclear1';
import { shapeOf, reachLimb } from './shape.js?v=221roadclear1';
import { createMotion, roll, turnRate, G, JUMPS } from './motion.js?v=221roadclear1';

const DIR = 'assets/client/';
const HEIGHT = 1.77;      /* what the controller is told he measures (seats, camera) */
const HEAD_AT = 1.5;      /* metres: where the joint at the base of his helmet is put, so the helmet's top comes to about the CEO's height */
const NAMES = { stand: 'Stand Idle', mount: 'Jump on Board', ride: 'Ride Idle', push: 'Push', slow: 'Slow Stop', foot: 'Brake Frontside', off: 'Step Off', hit: 'Soft Hit', ollie: 'Ollie', kick: 'Kickflip', shuv: '360 Shuv', land: 'Soft Landing 1', manual: 'Manual' };
const NEED = { stand: 1, mount: 1, ride: 1, push: 1, slow: 1, foot: 1, off: 1 };
const LOOP = { stand: 1, ride: 1, manual: 1, idle: 1, walk: 1, run: 1, turn: 1 };
const BESIDE = [0.125, -0.055];   /* stood beside the board in Stand Idle his feet are this far (rig x, z) from the middle: he is moved back onto it */
const SIDE = 0.95, SITB = 0.47;   /* the car: how far out from the seat he stands at the open door; how far behind where he stands his hips are once sat (js/foot.js) */
/* the board in his left hand, in the rig's own space (he faces +x, his left is -z): on its edge, wheels out, nose forward and a little up;
   CARRY is where its middle hangs from the hand joint */
const CARRY_Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.14).multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))));
const CARRY = new THREE.Vector3(0.03, -0.085, -0.118);
const DECK = [[0, 0.16, 0.40], [0, 0.16, -0.40], [0.1, 0, 0.165], [-0.1, 0, 0.165], [0.1, 0, -0.165], [-0.1, 0, -0.165], [0.11, 0.1, 0], [-0.11, 0.1, 0]];   /* the board's ends, wheels and edges, in its own joint's space */
/* a value the mixer writes and we then change: the mixer only writes when its own value changes, so what it last wrote is kept beside what we made of it */
class Kept { constructor(v) { this.v = v; this.raw = v.clone(); this.mine = v.clone(); } read() { if (this.v.equals(this.mine)) this.v.copy(this.raw); else this.raw.copy(this.v); return this.v; } done() { this.mine.copy(this.v); } }

export async function createClient(env) {
  const v = '?v=' + ((window.MC && (window.MC.PIN || window.MC.V)) || 1);
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('../../vendor/meshopt/meshopt_decoder.js?v=221roadclear1')]);
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const glb = (n) => loader.loadAsync(DIR + n + '.glb' + v);
  const tex = (n, srgb) => new Promise((res) => { new THREE.TextureLoader().load(DIR + n + v, (t) => { t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; res(t); }, undefined, () => res(null)); });
  const [D, rider, board, head, top, bottom, feet, pack, logos, scratch] = await Promise.all([
    fetch(DIR + 'client.json' + v).then((r) => { if (!r.ok) throw new Error('client.json answered ' + r.status); return r.json(); }),
    glb('rider'), glb('board'), glb('head'), glb('top'), glb('bottom'), glb('feet'), glb('clips'), tex('logos.webp', true), tex('scratch.webp', false)]);
  const C = {}; for (const n in NAMES) { const c = THREE.AnimationClip.findByName(pack.animations, NAMES[n]); if (c) C[n] = c; else if (NEED[n]) throw new Error('no clip "' + NAMES[n] + '"'); }
  let shape = shapeOf(D.shape);
  /* our own moves are made from the skeleton as it comes, before it is given his build */
  let own = null, rest0 = null; try { own = await import('./actions.js?v=221roadclear1' + v); rest0 = own.restFromScene(rider.scene); } catch (e) { console.info('client: no walk (' + (e && e.message || e) + ')'); }
  /* drawn: flat bands, print, visor and ink line. plain: the same colours on an ordinary material, if the prints did not arrive or a shader will not build */
  const look = logos && scratch ? makeLook({ logos, scratch }) : null; let drawn = !!look;
  const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.5 });
  const ch = new Character(rider.scene, () => (drawn ? look.wear() : plain), D.step);
  const piece = (g, d) => ({ scene: g.scene, colours: d.colours, print: d.print, clear: d.clear, eyes: d.eyes, screen: d.screen, graphics: d.graphics });
  ch.put('head', piece(head, D.head)); ch.put('top', piece(top, D.top)); ch.put('bottom', piece(bottom, D.bottom)); ch.put('feet', piece(feet, D.feet)); ch.put('board', piece(board, D.board));
  try { ch.setShape(shape); } catch (e) { console.info('client: standard build (' + (e && e.message || e) + ')'); shape = shapeOf(); ch.setShape(shape); }
  /* everything he does off the board is our own (js/client/actions.js), made here for the build he has; without it he is the skater alone, always on his board */
  if (own) try { const made = own.makeOwnActions(rest0, shape.legs * shape.height); for (const n in made) C[n] = made[n]; if (made.over) Object.defineProperty(C.idle, 'over', { value: made.over }); } catch (e) { console.info('client: no walk (' + (e && e.message || e) + ')'); }
  const eyes = () => { const h = ch.worn.head; if (drawn && h && h.mesh.material.uniforms) setEyes(h.mesh.material, D.head.screen && D.head.screen.shell, D.head.eyes, ch.blinkSeed); };
  eyes();

  /* the ink line: each piece again as a black shell on the same joints */
  const hullM = makeHull(), hulls = [];
  for (const m of ch.meshes()) { const h = new THREE.SkinnedMesh(m.geometry, hullM); h.name = 'hull'; h.frustumCulled = false; h.castShadow = false; m.parent.add(h); h.bind(m.skeleton, m.bindMatrix); h.visible = drawn; hulls.push({ h, of: m }); }
  const boardM = ch.worn.board.mesh, boardH = hulls.find((x) => x.of === boardM);

  /* group (placed and turned by the controller, forward +z) > lean (tips into a turn, about the ground) > turn (their clips face +x) > shift > the rider */
  const group = new THREE.Group(), lean = new THREE.Group(), turn = new THREE.Group(), shift = new THREE.Group(); group.add(lean); lean.add(turn); turn.add(shift); turn.rotation.y = -Math.PI / 2;
  /* every clip is always on the mixer, never running by itself: each frame motion.js says how far through each is and how much of it shows */
  const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const dur = {}, act = {}; for (const n in C) { dur[n] = C[n].duration; const a = ch.mixer.clipAction(C[n]); a.setLoop(LOOP[n] ? THREE.LoopRepeat : THREE.LoopOnce, LOOP[n] ? Infinity : 1); a.clampWhenFinished = true; a.timeScale = 0; a.enabled = true; a.setEffectiveWeight(0); a.play(); act[n] = a; }
  const mo = createMotion(dur), afoot = !!(dur.idle && dur.walk);
  /* what the right arm does over everything else (a wave, a handshake; js/client/actions.js): the arm's own joints are given nearly all
     the weight while it plays, and the trunk's and head's part is added to whatever they are doing, so it can be done standing, walking or riding */
  const over = {}; if (own && C.idle && C.idle.over) for (const n in C.idle.over) { const o = C.idle.over[n], mk = (c) => { const x = ch.mixer.clipAction(c); x.setLoop(THREE.LoopOnce, 1); x.clampWhenFinished = true; x.timeScale = 0; x.enabled = true; x.setEffectiveWeight(0); x.play(); return x; }; over[n] = { arm: mk(o.arm), body: mk(o.body), secs: o.secs }; }
  function layOver(name, t) { for (const n in over) { const o = over[n], on = n === name, T = Math.min(t, o.secs - 1e-4), b = on ? sm(t / 0.16) * sm((o.secs - t) / 0.3) : 0;
    o.arm.enabled = true; o.arm.timeScale = 0; o.arm.time = on ? T : 0; o.arm.setEffectiveWeight(b > 0.002 ? Math.min(400, b / Math.max(1e-3, 1 - b)) : 0);
    o.body.enabled = true; o.body.timeScale = 0; o.body.time = on ? T : 0; o.body.setEffectiveWeight(b > 0.002 ? b : 0); } }
  const lay = (o) => { for (const n in act) { const a = act[n], wn = o.w[n] || 0; a.enabled = true; a.timeScale = 0; a.time = Math.min(o.t[n] || 0, LOOP[n] ? dur[n] - 1e-4 : dur[n]); a.setEffectiveWeight(wn > 1e-4 ? wn : 0); } };
  /* his size: stood up, the head joint is measured and the whole of him scaled to bring it to HEAD_AT.
     (the rider is posed with no parent: shape.js works in the rider's own space, so a turn or a scale above him must not be in the way) */
  lay(mo.out); ch.update(0);
  let k = 1.04; { const hb = ch.bones.get('Head'), p = new THREE.Vector3(); ch.root.updateMatrixWorld(true); hb.getWorldPosition(p); if (p.y > 0.6 && p.y < 2.2) k = Math.min(1.5, Math.max(0.8, HEAD_AT / p.y)); }
  shift.add(ch.root); group.scale.setScalar(k);

  /* if any shader fails to build on this device he is drawn plain rather than not at all */
  const dbg = env.renderer && env.renderer.debug, was = dbg ? dbg.onShaderError : null;
  const goPlain = () => { if (!drawn) return; drawn = false; for (const m of ch.meshes()) m.material = plain; for (const x of hulls) x.h.visible = false; };
  if (dbg) dbg.onShaderError = function (gl, program, vs, fs) { try { console.info('client: drawn plain (' + String(gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(program) || '').slice(0, 200) + ')'); } catch (e) {} goPlain(); if (was) was.apply(this, arguments); };

  const J = (n) => ch.bones.get(n), headB = J('Head'), boardB = J('Board'), rootB = J('Root'), handLB = J('HandL');
  const keptBP = new Kept(boardB.position), keptBQ = new Kept(boardB.quaternion);
  const rest = new Map(); for (const b of ch.bones.values()) rest.set(b, { p: b.position.clone(), q: b.quaternion.clone(), s: b.scale.clone() });
  const V = THREE.Vector3, _a = new V(), _b = new V(), _c = new V(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _inv = new THREE.Matrix4();
  /* ---- a hand put somewhere: asked for each frame it is wanted (world, or the rig's own space), eased in and out ---- */
  const arm = { L: { p: new V(), w: 0, to: 0, rig: false }, R: { p: new V(), w: 0, to: 0, rig: false } };
  function reach(sd, p, w, rig) { const a = arm[sd]; if (!a || !p || !(p.x + p.y + p.z === p.x + p.y + p.z) || Math.abs(p.x + p.y + p.z) === Infinity) return; a.p.copy(p); a.to = w == null ? 1 : w; a.rig = !!rig; }
  function arms(dt) {
    let any = false; for (const sd of ['L', 'R']) { const a = arm[sd]; a.w += Math.max(-dt * 5, Math.min(dt * 5, a.to - a.w)); a.to = 0; if (a.w > 0.003) any = true; }
    if (!any) return;
    ch.root.updateMatrixWorld(true);
    for (const sd of ['L', 'R']) { const a = arm[sd]; if (!(a.w > 0.003)) continue;
      const ik = J('Hand_IK' + sd), up = J('Arm_Upper' + sd), lo = J('Arm_Lower' + sd), hand = J('Hand' + sd), K = ch.shaper.kept;
      _a.copy(a.p); if (!a.rig) _a.applyMatrix4(_inv);
      ik.getWorldPosition(_b).lerp(_a, sm(a.w));
      up.getWorldPosition(_c); const len = _c.distanceTo(lo.getWorldPosition(_a)) + ch.shaper.forearm * (ch.shaper.arms || 1) - 0.006, d = _b.distanceTo(_c); if (d > len) _b.sub(_c).multiplyScalar(len / d).add(_c);
      ik.position.copy(ik.parent.worldToLocal(_b)); ik.updateMatrixWorld(true);
      reachLimb(up, lo, ch.shaper.forearm * (ch.shaper.arms || 1), hand.getWorldPosition(_a), J('Arm_IK' + sd).getWorldPosition(_c));
      for (const n of ['Hand_IK' + sd + '.p', 'Arm_Upper' + sd + '.q', 'Arm_Lower' + sd + '.q']) { const x = K.get(n); if (x) x.done(); } }
  }
  /* small things done with the right arm, timed here: a wave, a handshake, a hand to the car door */
  let act1 = '', actT = 0, actD = 1, gB = 0.2;
  const DUR = { sit: 0.6, stand: 0.5, board: 1.15, alight: 1.15, wave: over.wave ? over.wave.secs : 2.4, shake: over.shake ? over.shake.secs : 1.8 };
  function gesture(dt) {
    if (!act1) return; actT += dt; const x = actT / actD; if (x >= 1) { act1 = ''; return; }
    if (over[act1]) return;                                  /* a wave, a handshake: a clip of its own, laid on in move() */
    const sh = J('Arm_UpperR'); ch.root.updateMatrixWorld(true); sh.getWorldPosition(_a); const env1 = sm(x / 0.18) * sm((1 - x) / 0.22);
    /* (the plain way, as v164 had it, when the clips above are not there or have been put aside) */
    if (act1 === 'wave') _a.add(_b.set(0.13 + 0.05 * Math.sin(actT * 13), 0.27, 0.2 + 0.085 * Math.sin(actT * 13)));
    else if (act1 === 'shake') _a.add(_b.set(0.4, -0.2 + 0.035 * Math.sin(actT * 15) * sm((x - 0.25) / 0.1) * sm((0.8 - x) / 0.1), -0.07));
    else _a.add(_b.set(0.36, -0.2, 0.06));
    reach('R', _a, env1, true);
  }

  let time = 0, lastTh = null, rate = 0;
  /* ---- when something goes wrong he is not left frozen or unseen. It is said once, aloud (console.warn 'client:'), and he goes on the
     plain way: 'plain' = the clips alone as v164 had them (no laid-over arm and trunk clips); 'bare' = the clips and nothing of ours on
     top (no hand put anywhere, no board in the hand). What comes in from the controller is made safe first: a number that is not one
     (a NaN heading or frame time) is not let near his joints, since one such value stays in every frame after it. ---- */
  let how = 'full', said = '', bare = false; const CHECK = ['Root', 'Hip', 'Head', 'Board', 'HandL', 'HandR'].map(J).filter(Boolean);
  const num = (x, d) => (typeof x === 'number' && x === x && x !== Infinity && x !== -Infinity ? x : d);
  const okM = (m) => { const e = m.elements; for (let i = 0; i < 16; i++) { const x = e[i]; if (!(x === x) || x === Infinity || x === -Infinity) return false; } return true; };
  const sound = () => { if (!okM(group.matrixWorld)) return ''; /* (where the controller has put him is not ours to mend) */ ch.root.updateMatrixWorld(true); for (const b of CHECK) if (!okM(b.matrixWorld)) return 'joint ' + b.name + ' is not a number'; return ''; };
  const safe = { speed: 0 };
  const clean = (s) => { s = s || {}; for (const n in safe) delete safe[n]; Object.assign(safe, s);
    safe.speed = Math.max(0, Math.min(30, num(s.speed, 0))); safe.th = num(s.th, lastTh || 0); safe.stick = Math.max(0, Math.min(1, num(s.stick, 0))); safe.top = Math.max(0.5, num(s.top, 4.4)); safe.jy = num(s.jy, 0);
    safe.car = s.car == null ? null : num(s.car, 1); safe.jump = s.jump == null ? null : num(s.jump, 0); return safe; };
  function reset() {   /* everything of ours that carries over from one frame to the next, back to nothing */
    rate = 0; lastTh = null; lean.rotation.set(0, 0, 0); lean.position.set(0, 0, 0); shift.position.set(0, 0, 0); for (const sd of ['L', 'R']) { arm[sd].w = 0; arm[sd].to = 0; }
    if (!(time === time)) time = 0; if (ch.root.parent !== shift) shift.add(ch.root);
    for (const b of ch.bones.values()) { const r = rest.get(b); if (!r) continue; b.position.copy(r.p); b.quaternion.copy(r.q); b.scale.copy(r.s); }
    keptBP.raw.copy(boardB.position); keptBP.mine.copy(boardB.position); keptBQ.raw.copy(boardB.quaternion); keptBQ.mine.copy(boardB.quaternion);
    try { ch.mixer.stopAllAction(); for (const n in act) { const a = act[n]; a.reset(); a.timeScale = 0; a.setEffectiveWeight(0); a.play(); } } catch (e) {}
  }
  function trouble(e) { const msg = String(e && e.message || e); if (!said) { said = msg; console.warn('client:', msg, '(he carries on with ' + (how === 'full' ? 'the plain clips' : 'the clips alone') + ')'); }
    if (how === 'full') { how = 'plain'; for (const n in over) { try { over[n].arm.stop(); over[n].body.stop(); ch.mixer.uncacheAction(over[n].arm.getClip()); ch.mixer.uncacheAction(over[n].body.getClip()); } catch (x) {} delete over[n]; } }
    else { how = 'bare'; bare = true; }
    reset(); }
  function update(dt, s) {
    dt = Math.max(0, Math.min(0.1, num(dt, 0))); try { s = clean(s); } catch (e) { s = clean(null); }
    for (let i = 0; i < 3; i++) {
      try { move(dt, s); const bad = sound(); if (!bad) return; throw new Error(bad); }
      catch (e) { if (how === 'bare' && i) { if (!said) { said = String(e && e.message || e); console.warn('client:', said); } reset(); return; } trouble(e); dt = 0; }
    }
  }
  function move(dt, s) {
    time += dt;
    let r = 0; if (lastTh != null && dt > 0) { let d = (s.th || 0) - lastTh; d = Math.atan2(Math.sin(d), Math.cos(d)); r = d / dt; } lastTh = s.th || 0;
    rate += (r - rate) * Math.min(1, dt * 6);
    const o = mo.step(dt, { speed: s.speed || 0, stick: s.stick || 0, top: s.top || 4.4, board: !!s.skate, now: !!s.now, brake: !!s.brake, hit: !!s.hit, k, turn: rate, seat: s.seat || '', jump: s.jump == null ? null : s.jump, trick: s.trick || '', air: !!s.air, manual: !!s.manual });
    /* a wave or a handshake is given no more than a fifth of a second of itself to a picture (s.more: time made up within the same picture, js/foot.js), so that
       where pictures come one a second it is still seen from start to end: as it was a 2.4 s wave was three pictures, a handshake two */
    if (!s.more) gB = 0.2; const gdt = over[act1] ? Math.min(dt, Math.max(0, gB)) : dt; if (over[act1]) gB -= gdt;
    lay(o); layOver(over[act1] ? act1 : '', actT + (over[act1] ? gdt : 0));
    /* the board: on the ground under him or beside him as their clips have it, in his hand when he is on foot; put away only when he sits */
    boardM.visible = o.board; if (boardH) boardH.h.visible = o.board && drawn;
    /* stood beside the board he is brought back over the middle; getting into the car's seat he is carried across to it */
    const cin = s.car == null ? null : sm(s.car);
    shift.position.x = BESIDE[0] * o.off; shift.position.z = BESIDE[1] * o.off;
    lean.position.set(cin == null ? 0 : SIDE * (1 - cin) / k, 0, cin == null ? 0 : SITB * (o.w.drive || 0) / k);
    /* into the turn, as far as the speed and the turn ask (tan = v w / g), while he is on the board */
    const on = o.board ? (1 - o.off) * (1 - o.onfoot) : 0, tip = -Math.atan((s.speed || 0) * rate / 9.81) * 0.8;
    lean.rotation.z += (Math.max(-0.32, Math.min(0.32, tip)) * on - lean.rotation.z) * Math.min(1, dt * 7);
    group.updateWorldMatrix(true, true); _inv.copy(shift.matrixWorld).invert();
    shift.remove(ch.root);
    try {
      ch.update(0); keptBP.read(); keptBQ.read();
      if (s.wheel && (o.w.drive || 0) > 0.55) { reach('L', s.wheel[0], 1); reach('R', s.wheel[1], 1); }
      if (s.hand) reach('R', s.hand, s.handW == null ? 1 : s.handW);
      if (!bare) { gesture(gdt); arms(dt); } else if (act1) { actT += dt; if (actT >= actD) act1 = ''; }
      /* the board in his hand */
      const cw = bare ? 0 : sm(o.carry);
      if (cw > 0.001) { handLB.updateWorldMatrix(true, false); handLB.getWorldPosition(_a).add(CARRY); rootB.updateWorldMatrix(true, false); rootB.worldToLocal(_a); rootB.getWorldQuaternion(_q).invert().multiply(CARRY_Q); boardB.position.lerp(_a, cw); boardB.quaternion.slerp(_q, cw); }
      /* a trick turns the board about its own middle; the height is the walker's. Nothing of it may dip under the ground */
      let lift = 0; if (o.onfoot < 0.5 && o.board) { boardB.updateWorldMatrix(true, false); let low = 1; for (const p of DECK) { _a.set(p[0], p[1], p[2]).applyMatrix4(boardB.matrixWorld); if (_a.y < low) low = _a.y; } lift = Math.max(0, -low - (s.jy || 0) / k); }
      shift.position.y = lift;
    } finally { keptBP.done(); keptBQ.done(); shift.add(ch.root); }
    if (drawn) {
      look.base.uTime.value = time; if (env.sunDir) look.base.uSun.value.copy(env.sunDir);
      const day = window.MCW && window.MCW.day, sy = day && typeof day.sunY === 'number' ? day.sunY : 1;
      look.base.uLevel.value = s.roof ? 0.82 : Math.min(1, Math.max(0.36, 0.42 + sy * 2.4));
      const h = ch.worn.head; if (h && env.camera) { group.updateWorldMatrix(true, true); aimEyes(h.mesh, env.camera); }
    }
  }
  try { move(0, { speed: 0 }); } catch (e) { if (dbg) dbg.onShaderError = was; throw e; }
  return {
    group, height: HEIGHT, side: afoot ? SIDE : 0, k, afoot, update, motion: { out: mo.out, roll, turnRate, G, JUMPS },
    /* the walker's named moves: here they only say how long he takes; the pose comes from update's s (seat, car) */
    play(name, d) { if (name === 'door' || name === 'wave' || name === 'shake') { act1 = name; actT = 0; actD = name === 'door' ? Math.max(0.5, (d || 2) * 0.5) : (DUR[name] = over[name] ? over[name].secs : name === 'wave' ? 2.4 : 1.8); } return DUR[name] || 0; },
    dur: (name) => DUR[name] || 0,
    /* a hand to a point in the world this frame (js/npc/life.js: what he holds) */
    hold(p, w) { reach('R', p, w); },
    /* how he is: 'full', or 'plain' / 'bare' after trouble (and what the trouble was) */
    status: () => ({ how, said, state: mo.out.state, drawn, act: act1 === 'shake' ? 'handshake' : act1 }),
    eye(v) { group.updateWorldMatrix(true, true); return headB.getWorldPosition(v); },
    dispose() { if (dbg) dbg.onShaderError = was; ch.dispose(); for (const x of hulls) { x.h.removeFromParent(); } hullM.dispose(); plain.dispose(); if (logos) logos.dispose(); if (scratch) scratch.dispose(); }
  };
}
