/* Mind Curator World — the client: the skater a visitor can come in as instead of the CEO.

   Loaded only when "Client" is chosen (js/who.js); nothing here, and nothing in assets/client/, is fetched otherwise.
   The rider, the board, the four worn pieces and the clips are Shopify's files from its BFCM skate page, used for study
   (see README); rig.js, assemble.js, shape.js and look.js are our own code from the character lab that puts them together
   and draws them flat-shaded with a visor and an ink line.

   What comes back is the same shape of thing js/character.js hands the controller in js/foot.js:
     group, height, side (0: no car clips), update(dt, s), play() -> 0, dur() -> 0, eye(v), dispose()
   update's s carries, for this body only: skate (out of doors and free to ride), push (the stick is held), th (heading),
   top (riding speed), roof (under a roof).

   Clips used:   Push        on the board, while he is getting up to speed, and one push now and then while the stick is held
                 Ride Idle   on the board, rolling
                 Stand Idle  standing beside the board (out of doors, stopped) and for everything indoors, where the board is not drawn
   There is no walk among their clips: indoors, on stairs and in lifts he glides at walking pace in Stand Idle. */
import * as THREE from 'three';
import { Character } from './rig.js';
import { makeLook, makeHull, setEyes, aimEyes } from './look.js';
import { shapeOf } from './shape.js';

const DIR = 'assets/client/';
const HEIGHT = 1.77;      /* what the controller is told he measures (seats, camera) */
const HEAD_AT = 1.5;      /* metres: where the joint at the base of his helmet is put, so the helmet's top comes to about the CEO's height */
const INDOOR_RIDE = false; /* true: indoors he keeps rolling slowly on the board instead of gliding in Stand Idle */

export async function createClient(env) {
  const v = '?v=' + ((window.MC && window.MC.V) || 1);
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('../../vendor/meshopt/meshopt_decoder.js')]);
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const glb = (n) => loader.loadAsync(DIR + n + '.glb' + v);
  const tex = (n, srgb) => new Promise((res) => { new THREE.TextureLoader().load(DIR + n + v, (t) => { t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; res(t); }, undefined, () => res(null)); });
  const [D, rider, board, head, top, bottom, feet, pack, logos, scratch] = await Promise.all([
    fetch(DIR + 'client.json' + v).then((r) => { if (!r.ok) throw new Error('client.json answered ' + r.status); return r.json(); }),
    glb('rider'), glb('board'), glb('head'), glb('top'), glb('bottom'), glb('feet'), glb('clips'), tex('logos.webp', true), tex('scratch.webp', false)]);
  const clip = (n) => { const c = THREE.AnimationClip.findByName(pack.animations, n); if (!c) throw new Error('no clip "' + n + '"'); return c; };
  const C = { push: clip('Push'), ride: clip('Ride Idle'), stand: clip('Stand Idle') };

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

  /* group (placed and turned by the controller, facing +z: the board runs along z) > lean (tips into a turn) > the rider */
  const group = new THREE.Group(), lean = new THREE.Group(); group.add(lean);
  /* his size: stood up in Stand Idle, the head joint is measured and the whole of him scaled to bring it to HEAD_AT.
     (the rider is posed with no parent: shape.js works in the rider's own space, so a turn or a scale above him must not be in the way) */
  ch.play(C.stand, 0); ch.update(0);
  let k = 1.1; { const hb = ch.bones.get('Head'), p = new THREE.Vector3(); ch.root.updateMatrixWorld(true); hb.getWorldPosition(p); if (p.y > 0.6 && p.y < 2.2) k = Math.min(1.5, Math.max(0.8, HEAD_AT / p.y)); }
  lean.add(ch.root); group.scale.setScalar(k);

  /* if any shader fails to build on this device he is drawn plain rather than not at all */
  const dbg = env.renderer && env.renderer.debug, was = dbg ? dbg.onShaderError : null;
  const goPlain = () => { if (!drawn) return; drawn = false; for (const m of ch.meshes()) m.material = plain; for (const x of hulls) x.h.visible = false; };
  if (dbg) dbg.onShaderError = function (gl, program, vs, fs) { try { console.info('client: drawn plain (' + String(gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(program) || '').slice(0, 200) + ')'); } catch (e) {} goPlain(); if (was) was.apply(this, arguments); };

  let cur = 'stand', time = 0, lastTh = null, rate = 0, pushT = 0, restT = 0, onBoard = false;
  const headB = ch.bones.get('Head');
  let dead = false;
  function update(dt, s) { if (dead) return; try { move(dt, s); } catch (e) { dead = true; console.info('client: stopped moving (' + (e && e.message || e) + ')'); if (ch.root.parent !== lean) lean.add(ch.root); } }
  function move(dt, s) {
    time += dt;
    const out = !!s.skate || (INDOOR_RIDE && s.roof && !s.seated && s.speed > 0.3), top = s.top || 4.4;
    /* which clip: pushing while he gains speed and once every few seconds after; rolling otherwise; standing when stopped or indoors */
    let want = 'stand';
    if (out && s.speed > 0.5) {
      if (s.push && s.speed < top * 0.8) pushT = Math.max(pushT, 0.4);
      else if (s.push) { restT += dt; if (restT > 5) { restT = 0; pushT = C.push.duration; } }
      else restT = 0;
      pushT = Math.max(0, pushT - dt); want = pushT > 0 ? 'push' : 'ride';
    } else { pushT = 0; restT = 0; }
    if (want !== cur) { ch.play(C[want], want === 'stand' || cur === 'stand' ? 0.35 : 0.25); cur = want; }
    onBoard = want !== 'stand';
    /* the board lies beside him out of doors; indoors, seated or in a lift it is not drawn */
    const showBoard = onBoard || (!!s.skate && !s.seated); boardM.visible = showBoard; if (boardH) boardH.h.visible = showBoard && drawn;
    /* into the turn */
    let r = 0; if (lastTh != null && dt > 0) { let d = (s.th || 0) - lastTh; d = Math.atan2(Math.sin(d), Math.cos(d)); r = d / dt; } lastTh = s.th || 0;
    rate += (r - rate) * Math.min(1, dt * 6);
    lean.rotation.z += ((onBoard ? Math.max(-0.3, Math.min(0.3, -rate * 0.07 * Math.min(1, s.speed / 3))) : 0) - lean.rotation.z) * Math.min(1, dt * 8);
    lean.remove(ch.root); try { ch.update(dt); } finally { lean.add(ch.root); }
    if (drawn) {
      look.base.uTime.value = time; if (env.sunDir) look.base.uSun.value.copy(env.sunDir);
      const day = window.MCW && window.MCW.day, sy = day && typeof day.sunY === 'number' ? day.sunY : 1;
      look.base.uLevel.value = s.roof ? 0.82 : Math.min(1, Math.max(0.36, 0.42 + sy * 2.4));
      const h = ch.worn.head; if (h && env.camera) { group.updateWorldMatrix(true, true); aimEyes(h.mesh, env.camera); }
    }
  }
  try { move(0, { speed: 0 }); } catch (e) { if (dbg) dbg.onShaderError = was; throw e; }
  return {
    group, height: HEIGHT, side: 0, k, update, play: () => 0, dur: () => 0,
    eye(v) { group.updateWorldMatrix(true, true); return headB.getWorldPosition(v); },
    dispose() { if (dbg) dbg.onShaderError = was; ch.dispose(); for (const x of hulls) { x.h.removeFromParent(); } hullM.dispose(); plain.dispose(); if (logos) logos.dispose(); if (scratch) scratch.dispose(); }
  };
}
