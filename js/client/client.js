/* Mind Curator World — the client: the skater a visitor can come in as instead of the CEO.

   Loaded only when "Client" is chosen (js/who.js); nothing here, and nothing in assets/client/, is fetched otherwise.
   The rider, the board, the four worn pieces and the clips are Shopify's files from its BFCM skate page, used for study
   (see README); rig.js, assemble.js, shape.js and look.js are our own code from the character lab that puts them together
   and draws them flat-shaded with a visor and an ink line.

   What comes back is the same shape of thing js/character.js hands the controller in js/foot.js:
     group, height, side (0: no car clips), update(dt, s), play() -> 0, dur() -> 0, eye(v), dispose(),
     motion { out, roll, turnRate }: what he is doing now and the ground speed that goes with it (js/client/motion.js), read by js/foot.js
   update's s carries, for this body only: skate (he may be on the board: on the level, on his feet), stick (how far the stick is
   held), brake, hit, th (heading), top (the speed he is after), roof (under a roof).

   Their clips all face along the rig's +x (the board's nose, and where he looks), with him stood side-on across the board; the
   controller's forward is +z, so the rig is turned a quarter to the right under the group. Our own walk faces +z and is not turned.
   The board is one of the rig's joints: every clip places it, so it is under his feet when he rides and propped beside him when he
   stands, and is never placed by hand. No clip moves the root, so nothing in them travels: the controller moves him.
   Which clip plays, how far through and how much of each is js/client/motion.js; here they are only laid onto the joints. */
import * as THREE from 'three';
import { Character } from './rig.js';
import { makeLook, makeHull, setEyes, aimEyes } from './look.js';
import { shapeOf } from './shape.js';
import { createMotion, roll, turnRate } from './motion.js';

const DIR = 'assets/client/';
const HEIGHT = 1.77;      /* what the controller is told he measures (seats, camera) */
const HEAD_AT = 1.5;      /* metres: where the joint at the base of his helmet is put, so the helmet's top comes to about the CEO's height */
const NAMES = { stand: 'Stand Idle', mount: 'Jump on Board', ride: 'Ride Idle', push: 'Push', slow: 'Slow Stop', foot: 'Brake Frontside', off: 'Step Off', hit: 'Soft Hit' };
const LOOP = { stand: 1, ride: 1, walk: 1 };
const BESIDE = [0.125, -0.055];   /* stood beside the board in Stand Idle his feet are this far (rig x, z) from the middle: he is moved back onto it */

export async function createClient(env) {
  const v = '?v=' + ((window.MC && window.MC.V) || 1);
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('../../vendor/meshopt/meshopt_decoder.js')]);
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const glb = (n) => loader.loadAsync(DIR + n + '.glb' + v);
  const tex = (n, srgb) => new Promise((res) => { new THREE.TextureLoader().load(DIR + n + v, (t) => { t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; res(t); }, undefined, () => res(null)); });
  const [D, rider, board, head, top, bottom, feet, pack, logos, scratch] = await Promise.all([
    fetch(DIR + 'client.json' + v).then((r) => { if (!r.ok) throw new Error('client.json answered ' + r.status); return r.json(); }),
    glb('rider'), glb('board'), glb('head'), glb('top'), glb('bottom'), glb('feet'), glb('clips'), tex('logos.webp', true), tex('scratch.webp', false)]);
  const C = {}; for (const k in NAMES) { const c = THREE.AnimationClip.findByName(pack.animations, NAMES[k]); if (c) C[k] = c; else if (k !== 'hit') throw new Error('no clip "' + NAMES[k] + '"'); }
  /* our own walk (js/client/actions.js), for steps and lifts; without it he stands as he is carried */
  try { const a = await import('./actions.js' + v); C.walk = a.makeOwnActions(a.restFromScene(rider.scene))[0].clip; } catch (e) { console.info('client: no walk (' + (e && e.message || e) + ')'); }
  /* drawn: flat bands, print, visor and ink line. plain: the same colours on an ordinary material, if the prints did not arrive or a shader will not build */
  const look = logos && scratch ? makeLook({ logos, scratch }) : null; let drawn = !!look;
  const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.5 });
  const ch = new Character(rider.scene, () => (drawn ? look.wear() : plain), D.step);
  const piece = (g, d) => ({ scene: g.scene, colours: d.colours, print: d.print, clear: d.clear, eyes: d.eyes, screen: d.screen, graphics: d.graphics });
  ch.put('head', piece(head, D.head)); ch.put('top', piece(top, D.top)); ch.put('bottom', piece(bottom, D.bottom)); ch.put('feet', piece(feet, D.feet)); ch.put('board', piece(board, D.board));
  try { ch.setShape(shapeOf(D.shape)); } catch (e) { console.info('client: standard build (' + (e && e.message || e) + ')'); ch.setShape(shapeOf()); }
  const eyes = () => { const h = ch.worn.head; if (drawn && h && h.mesh.material.uniforms) setEyes(h.mesh.material, D.head.screen && D.head.screen.shell, D.head.eyes, ch.blinkSeed); };
  eyes();

  /* the ink line: each piece again as a black shell on the same joints */
  const hullM = makeHull(), hulls = [];
  for (const m of ch.meshes()) { const h = new THREE.SkinnedMesh(m.geometry, hullM); h.name = 'hull'; h.frustumCulled = false; h.castShadow = false; m.parent.add(h); h.bind(m.skeleton, m.bindMatrix); h.visible = drawn; hulls.push({ h, of: m }); }
  const boardM = ch.worn.board.mesh, boardH = hulls.find((x) => x.of === boardM);

  /* group (placed and turned by the controller, forward +z) > lean (tips into a turn, about the ground) > turn (their clips face +x) > shift > the rider */
  const group = new THREE.Group(), lean = new THREE.Group(), turn = new THREE.Group(), shift = new THREE.Group(); group.add(lean); lean.add(turn); turn.add(shift); turn.rotation.y = -Math.PI / 2;
  /* every clip is always on the mixer, never running by itself: each frame motion.js says how far through each is and how much of it shows */
  const dur = {}, act = {}; for (const k in C) { dur[k] = C[k].duration; const a = ch.mixer.clipAction(C[k]); a.setLoop(LOOP[k] ? THREE.LoopRepeat : THREE.LoopOnce, LOOP[k] ? Infinity : 1); a.clampWhenFinished = true; a.timeScale = 0; a.enabled = true; a.setEffectiveWeight(0); a.play(); act[k] = a; }
  const mo = createMotion(dur);
  const lay = (o) => { for (const k in act) { const a = act[k], wk = o.w[k] || 0; a.enabled = true; a.timeScale = 0; a.time = Math.min(o.t[k] || 0, LOOP[k] ? dur[k] - 1e-4 : dur[k]); a.setEffectiveWeight(wk > 1e-4 ? wk : 0); } };
  /* his size: stood up in Stand Idle, the head joint is measured and the whole of him scaled to bring it to HEAD_AT.
     (the rider is posed with no parent: shape.js works in the rider's own space, so a turn or a scale above him must not be in the way) */
  lay(mo.out); ch.update(0);
  let k = 1.1; { const hb = ch.bones.get('Head'), p = new THREE.Vector3(); ch.root.updateMatrixWorld(true); hb.getWorldPosition(p); if (p.y > 0.6 && p.y < 2.2) k = Math.min(1.5, Math.max(0.8, HEAD_AT / p.y)); }
  shift.add(ch.root); group.scale.setScalar(k);

  /* if any shader fails to build on this device he is drawn plain rather than not at all */
  const dbg = env.renderer && env.renderer.debug, was = dbg ? dbg.onShaderError : null;
  const goPlain = () => { if (!drawn) return; drawn = false; for (const m of ch.meshes()) m.material = plain; for (const x of hulls) x.h.visible = false; };
  if (dbg) dbg.onShaderError = function (gl, program, vs, fs) { try { console.info('client: drawn plain (' + String(gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(program) || '').slice(0, 200) + ')'); } catch (e) {} goPlain(); if (was) was.apply(this, arguments); };

  let time = 0, lastTh = null, rate = 0;
  const headB = ch.bones.get('Head');
  let dead = false;
  function update(dt, s) { if (dead) return; try { move(dt, s); } catch (e) { dead = true; mo.out.drive = 0; mo.out.stop = true; console.info('client: stopped moving (' + (e && e.message || e) + ')'); if (ch.root.parent !== shift) shift.add(ch.root); } }
  function move(dt, s) {
    time += dt;
    const o = mo.step(dt, { speed: s.speed || 0, stick: s.stick || 0, top: s.top || 4.4, board: !!s.skate && !s.seated, brake: !!s.brake, hit: !!s.hit });
    lay(o);
    /* the board: the clips carry it. It is put away only where he is not on the level (steps, a lift, a seat) */
    boardM.visible = o.board; if (boardH) boardH.h.visible = o.board && drawn;
    /* their clips face +x, our walk +z; stood beside the board he is brought back over the middle */
    turn.rotation.y = -Math.PI / 2 * (1 - o.walk);
    shift.position.set(BESIDE[0] * o.off * (1 - o.walk), 0, BESIDE[1] * o.off * (1 - o.walk));
    /* into the turn, as far as the speed and the turn ask (tan = v w / g), while he is on the board */
    let r = 0; if (lastTh != null && dt > 0) { let d = (s.th || 0) - lastTh; d = Math.atan2(Math.sin(d), Math.cos(d)); r = d / dt; } lastTh = s.th || 0;
    rate += (r - rate) * Math.min(1, dt * 6);
    const on = o.board ? (1 - o.off) * (1 - o.walk) : 0, tip = -Math.atan((s.speed || 0) * rate / 9.81) * 0.8;
    lean.rotation.z += (Math.max(-0.32, Math.min(0.32, tip)) * on - lean.rotation.z) * Math.min(1, dt * 7);
    shift.remove(ch.root); try { ch.update(0); } finally { shift.add(ch.root); }
    if (drawn) {
      look.base.uTime.value = time; if (env.sunDir) look.base.uSun.value.copy(env.sunDir);
      const day = window.MCW && window.MCW.day, sy = day && typeof day.sunY === 'number' ? day.sunY : 1;
      look.base.uLevel.value = s.roof ? 0.82 : Math.min(1, Math.max(0.36, 0.42 + sy * 2.4));
      const h = ch.worn.head; if (h && env.camera) { group.updateWorldMatrix(true, true); aimEyes(h.mesh, env.camera); }
    }
  }
  try { move(0, { speed: 0 }); } catch (e) { if (dbg) dbg.onShaderError = was; throw e; }
  return {
    group, height: HEIGHT, side: 0, k, update, motion: { out: mo.out, roll, turnRate }, play: () => 0, dur: () => 0,
    eye(v) { group.updateWorldMatrix(true, true); return headB.getWorldPosition(v); },
    dispose() { if (dbg) dbg.onShaderError = was; ch.dispose(); for (const x of hulls) { x.h.removeFromParent(); } hullM.dispose(); plain.dispose(); if (logos) logos.dispose(); if (scratch) scratch.dispose(); }
  };
}
