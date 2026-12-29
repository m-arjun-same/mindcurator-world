/* Mind Curator World — the person on foot. THE ONE FILE TO CHANGE TO SWAP THE CHARACTER.

   To use another character: put its .glb at FILE below (or change FILE) and, if its clips have other names, edit CLIPS.
   Nothing else in the project knows what the character is. If the file is missing or fails to load, a plain figure
   made in code (the stand-in at the bottom of this file) is used instead, so the world always works.

   What the controller in foot.js uses, and nothing more:
     group            THREE.Object3D, origin at the feet, facing +z, in metres
     height, radius   standing height and collision radius
     update(dt, s)    advance the animation. s = { speed (m/s over the ground), run (bool) }
     play(name)       a one-off action: 'door' | 'alight' | 'board'. Returns its length in seconds, 0 if there is none.
                      'alight' starts seated at the origin and ends standing SIDE metres to the model's left; 'board' is the reverse.
     side             that sideways distance (0 if there are no car clips)
     'sit' starts standing at the origin and ends seated on a chair 0.55 m behind him; 'stand' is the reverse.
     update's s may carry seated (bool): the resting pose is then the seated one.
     blob             a soft shadow kept under his feet by the controller
     dispose()
*/
import { calm, SIT_PACE } from './still.js?v=288';
import * as THREE from 'three';
import { OUTFITS, BARE } from './outfits.js?v=288';
import { legsOut } from './npc/people.js?v=288';
import { who as WHO } from './who.js?v=288';

const FILE = 'assets/char/driver.glb';
const HEIGHT = 1.77;                       /* metres: the model is scaled to this */
const CLIPS = { idle: 'Idle', walk: 'Walk', run: 'Run', door: 'Open door', board: 'Board SUV (driver)', alight: 'Alight from SUV (driver)', sit: 'Sit down (chair)', sitidle: 'Sit idle (chair)', stand: 'Stand up (chair)' };
const PACE = { walk: 1.45, run: 4.2 };     /* ground speed (m/s) each loop was made for, so feet do not slide */

/* the character the world gets: the real one as soon as its file has arrived; until then nobody is drawn (the stand-in is kept hidden) */
export async function createCharacter(env) {
  const g = new THREE.Group(); let cur = standIn(); g.add(cur.group); cur.group.visible = false;   /* never seen while the real one is on its way: only if it cannot be had at all */
  /* his shadow: a soft dark pool under the feet, leaning away from the sun. The sun's shadow map is far too coarse to draw a person; it made a row of blocks. */
  const blob = softBlob(); env.scene.add(blob); const cast = (root) => root.traverse((o) => { if (o.isMesh) o.castShadow = false; }); cast(cur.group);
  const api = { group: g, blob, height: cur.height, radius: 0.32, side: 0, real: false, update: (dt, s) => cur.update(dt, s), play: (n, sp) => cur.play(n, sp), dur: (n, sp) => (cur.dur ? cur.dur(n, sp) : 0), soak: (dt) => { if (cur.soak) cur.soak(dt); }, dry: () => { if (cur.dry) cur.dry(); }, get wet() { return cur.wet || 0; }, eye: (v) => (cur.eye ? cur.eye(v) : null), dispose: () => cur.dispose() };
  /* the real one is fetched when the drive begins, not while the start screen is still loading */
  const fetchBody = (file) => import('three/addons/loaders/GLTFLoader.js').then((m) => new m.GLTFLoader().loadAsync(file + '?v=' + (window.MC && MC.V || 1)));
  const put = (real) => { cast(real.group); const was = cur; g.remove(cur.group); cur = real; g.add(real.group); if (was.wet && real.soak) real.soak(was.wet * 2.2); was.dispose(); api.height = real.height; api.side = real.side || api.side; api.real = true; api.here = true; };
  let body = FILE, busy = null, base = null;   /* base: the dressed body's clips and size, which every other body of his is driven by and made to */   /* which file he is made of now; one change of body at a time */
  /* the client (js/who.js): the coded character instead of the man. Its files are asked for only here; if any of them cannot be had, he is the man after all */
  const putClient = (c) => { cast(c.group); const was = cur; g.remove(cur.group); cur = c; g.add(c.group); was.dispose(); api.height = c.height; api.side = c.side || 0; api.afoot = !!c.afoot; api.hold = c.hold || null; api.real = false; api.here = true; api.skate = false;   /* coded character: walks/runs/drives/rides like the CEO, no skateboard */ api.motion = c.motion || null; api.client = true; api.status = c.status || null; api.bareFile = null; return true; };
  /* (the client only) While his files are on their way nobody is drawn, as with the man; so that an empty view is never left unexplained,
     a line says so after a few seconds, and if they have not come in 150 s, or cannot be had (tried twice), it is said aloud
     (console.warn 'client:'), on the screen for as long as the visit lasts and on the ?dbg line, and he comes in as the CEO.
     (Until v171 the wait was 30 s: on a slow first visit, where the world itself takes minutes, that was the CEO with the note gone after 12 s.) */
  const say = (t, secs) => WHO.note(t, secs), dbgSay = (t) => WHO.dbg(WHO.ver() + ' \u00b7 ' + t);
  const fetchClient = (again) => import('./client/coded.js?v=' + (window.MC && MC.V || 1) + (again ? '&again=1' : '')).then((m) => m.createCodedClient(env));
  const asClient = () => { let over = false; dbgSay('client asked for \u00b7 his files are on their way'); const slow = setTimeout(() => { if (!over) say('Loading the client\u2026'); }, 4000);
    const late = new Promise((res, rej) => setTimeout(() => rej(new Error('his files had not arrived after 150 s')), 150000));
    const got = fetchClient(false).catch((e) => { console.warn('client:', String(e && e.message || e), '(trying once more)'); return fetchClient(true); });
    got.then((c) => { if (over && c && c.dispose) c.dispose(); }, () => {});
    return Promise.race([got, late]).then((c) => { clearTimeout(slow); const ok = putClient(c); over = false; say(''); dbgSay('client \u00b7 here'); return ok; }, (e) => { over = true; clearTimeout(slow); throw e; }); };
  const isClient = () => { try { return WHO.kind === 'client'; } catch (e) { return false; } };
  api.load = () => api.loaded || (api.loaded = isClient() ? asClient().catch((e) => { console.warn('client:', String(e && e.message || e), '(coming in as the CEO)'); say('The client could not be loaded, so you are the CEO for now. Reload to try again.', 0); dbgSay('CEO in place of the client: ' + String(e && e.message || e).slice(0, 90)); return asMan(); }) : asMan());
  const asMan = () => (fetchBody(FILE).then((gltf) => { const r = rigged(env, gltf); base = { clips: gltf.animations, k: r.k }; put(r); if (cur.tint) cur.tint(look()); return true; })
    .catch((e) => { console.info('character: using the stand-in (' + (e && e.message || e) + ')'); cur.group.visible = true; api.here = true; return false; }));
  /* ---- what he has on (js/outfits.js). wear(key) changes it; undress() and dress() take it off and put it back on ---- */
  let outfit = OUTFITS[0].key, bare = false; const look = () => OUTFITS.find((o) => o.key === outfit) || OUTFITS[0];
  const fit = () => { const o = look(), file = bare && api.bareFile ? api.bareFile : o.file || FILE;
    const done = () => { if (!bare && !o.file && cur.tint) cur.tint(o); return true; };
    if (!api.real) return Promise.resolve(false); if (file === body) return Promise.resolve(done());
    return (busy = (busy || Promise.resolve()).then(() => fetchBody(file)).then((gltf) => { put(rigged(env, gltf, file === FILE ? null : base)); body = file; return done(); }).catch((e) => { console.info('character: ' + file + ' could not be had (' + (e && e.message || e) + ')'); return false; })); };
  api.outfits = OUTFITS; api.bareFile = BARE;
  Object.defineProperties(api, { outfit: { get: () => outfit }, bare: { get: () => bare }, canUndress: { get: () => !!api.bareFile && api.real } });
  api.wear = (key) => { if (!OUTFITS.some((o) => o.key === key)) return Promise.resolve(false); outfit = key; return fit(); };
  api.undress = () => { if (!api.canUndress || bare) return Promise.resolve(false); bare = true; return fit().then((ok) => { if (!ok) bare = false; return ok; }); };
  api.dress = () => { if (!bare) return Promise.resolve(false); bare = false; return fit(); };
  return api;
}

/* skin under the clothes is drawn in a few millimetres, so it never shows through the cloth when a shoulder or a hip bends.
   (every part of the body shares one list of points; a part uses those its triangles name) */
function tuck(root) {
  const skin = [], cloth = [];
  root.traverse((o) => { if (!o.isMesh || !o.geometry.index || !o.geometry.attributes.normal) return; const n = [].concat(o.material)[0].name || ''; if (/^skin/i.test(n)) skin.push(o); else if (/^outfit/i.test(n)) cloth.push(o); });
  if (!skin.length || !cloth.length) return;
  const NEAR = 0.02, IN = 0.006, r2 = NEAR * NEAR, grid = new Map(), v = new THREE.Vector3(), n = new THREE.Vector3(), key = (x, y, z) => x + ',' + y + ',' + z;
  const used = (g) => { const s = new Set(), ix = g.index; for (let i = 0; i < ix.count; i++) s.add(ix.getX(i)); return s; };
  for (const o of cloth) { const p = o.geometry.attributes.position; for (const i of used(o.geometry)) { v.fromBufferAttribute(p, i); const k = key(Math.floor(v.x / NEAR), Math.floor(v.y / NEAR), Math.floor(v.z / NEAR)); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(v.x, v.y, v.z); } }
  for (const o of skin) {
    const p = o.geometry.attributes.position, nr = o.geometry.attributes.normal, out = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { out[i * 3] = p.getX(i); out[i * 3 + 1] = p.getY(i); out[i * 3 + 2] = p.getZ(i); }
    for (const i of used(o.geometry)) {
      v.fromBufferAttribute(p, i); let hit = false; const cx = Math.floor(v.x / NEAR), cy = Math.floor(v.y / NEAR), cz = Math.floor(v.z / NEAR);
      for (let a = -1; a <= 1 && !hit; a++) for (let b = -1; b <= 1 && !hit; b++) for (let c = -1; c <= 1 && !hit; c++) { const l = grid.get(key(cx + a, cy + b, cz + c)); if (!l) continue; for (let j = 0; j < l.length; j += 3) { const dx = l[j] - v.x, dy = l[j + 1] - v.y, dz = l[j + 2] - v.z; if (dx * dx + dy * dy + dz * dz < r2) { hit = true; break; } } }
      if (!hit) continue; n.fromBufferAttribute(nr, i).normalize(); out[i * 3] -= n.x * IN; out[i * 3 + 1] -= n.y * IN; out[i * 3 + 2] -= n.z * IN;
    }
    o.geometry = o.geometry.clone(); o.geometry.setAttribute('position', new THREE.BufferAttribute(out, 3));
  }
}

/* base: { clips, k } of the dressed body, for a body that brings no clips of its own (the one in shorts): the same man on the same
   bones, so the dressed one's clips move it, bone by name, and it is made to the same size */
function rigged(env, gltf, base) {
  const root = gltf.scene, k = base ? base.k : HEIGHT / Math.max(0.5, (() => { const box = new THREE.Box3().setFromObject(root); return box.max.y - box.min.y; })()); root.scale.setScalar(k);
  const anims = base ? base.clips.map((c) => { const tr = c.tracks.filter((t) => !!root.getObjectByName(t.name.slice(0, t.name.lastIndexOf('.')))); return tr.length === c.tracks.length ? c : new THREE.AnimationClip(c.name, c.duration, tr); }) : gltf.animations;
  root.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false; const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) { m.envMapIntensity = 0.55; m.metalness = 0; if (!m.transparent) m.color.multiplyScalar(0.72); if (m.map) m.map.anisotropy = env.aniso || 4; if (m.transparent) { m.depthWrite = false; o.castShadow = false; }
      /* hair is cut out of a picture: cut hard, its fringe is a saw; blended at the edge it is hair (as on everyone else in the world) */
      if (/^hair/i.test(m.name || '')) { m.transparent = true; m.alphaTest = 0.08; m.depthWrite = true; /* hair does not mirror the sky: the sheen lay on his crown as pale grey patches */ m.roughness = Math.max(m.roughness, 0.9); m.envMapIntensity = 0.2; } } });
  if (!base) tuck(root);
  /* under a fringe the hair parts and what showed through was the dark inside of the hair: a plain crown of skin sits just under it, moving with the head */
  { let hb = null; root.traverse((o) => { if (!hb && o.isSkinnedMesh && o.skeleton) hb = o.skeleton.bones.find((b) => /Head$/.test(b.name)) || null; });
    if (hb) { /* (the crown only, and narrower than the skull at the temples: wider and deeper, its rim stood out of the side of his head as a dark flat wedge in front of the ear) */
      const g = new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.47); g.scale(0.066, 0.098, 0.094);
      /* skin only at the front under the fringe; round the temples and the back it is the brown of his hair, so a gap between two locks shows hair and not a wedge of bare skin */
      { const P = g.attributes.position, C = new Float32Array(P.count * 3), sk = new THREE.Color(0xd7aa87).multiplyScalar(0.72), hr = new THREE.Color(0x4a3d33).multiplyScalar(0.72), c = new THREE.Color();
        for (let i = 0; i < P.count; i++) { const k = Math.min(1, Math.max(0, (Math.abs(P.getX(i)) - 0.03) / 0.022)), b = Math.min(1, Math.max(0, (0.02 - P.getZ(i)) / 0.03)); c.copy(sk).lerp(hr, Math.max(k, b)); C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; }
        g.setAttribute('color', new THREE.BufferAttribute(C, 3)); }
      const cap = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, envMapIntensity: 0.55, name: 'Scalp' }));
      cap.position.set(0, 1.675, 0.05); root.add(cap); root.updateWorldMatrix(true, true); hb.attach(cap); cap.frustumCulled = false; } }
  /* wet through: under the shower his shirt and hair darken and cling to the light; they dry again in a minute or so */
  const wetM = []; root.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { const n = m.name || ''; const kind = /^hair/i.test(n) ? 'hair' : /^(outfit|loose shorts|plain)/i.test(n) ? 'cloth' : /^skin$/i.test(n) ? 'skin' : null; if (kind && !wetM.some((w) => w.m === m)) wetM.push({ m, kind, c: m.color.clone(), r: m.roughness }); } });
  let wet = 0, wetShown = -1, towel = false; const DARK = { hair: 0.55, cloth: 0.5, skin: 0.1 }, SHINE = { hair: 0.22, cloth: 0.34, skin: 0.3 };
  function wetTick(dt) { if (wet > 0) wet = Math.max(0, wet - dt / (towel ? 4.5 : 70)); else towel = false; if (Math.abs(wet - wetShown) < 0.004) return; wetShown = wet; const k = wet * wet * (3 - 2 * wet); for (const w of wetM) { w.m.color.copy(w.c).multiplyScalar(1 - DARK[w.kind] * k); w.m.roughness = w.r + (SHINE[w.kind] - w.r) * k * (w.r > SHINE[w.kind] ? 1 : 0); } }
  /* another cloth on the same clothes: the outfit's picture redrawn, the shirt and the trousers each taken to their colour, folds and seams kept */
  const cloth = wetM.map((w) => w.m).find((m) => /^outfit/i.test(m.name || '') && m.map && m.map.image), map0 = cloth ? cloth.map : null; let dyed = null;
  function tint(o) { if (!cloth) return; if (dyed) { dyed.dispose(); dyed = null; } if (!o || o === OUTFITS[0] || o.shirt == null) { cloth.map = map0; cloth.needsUpdate = true; return; }
    try { const im = map0.image, W = im.width, H = im.height, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H); const d = x.getImageData(0, 0, W, H), a = d.data;
      const N = W * H, raw = new Uint8Array(N), I = new Uint32Array((W + 1) * (H + 1)); for (let p = 0; p < N; p++) raw[p] = a[p * 4 + 2] - a[p * 4] > 14 ? 1 : 0;
      for (let y = 0; y < H; y++) { let r = 0; for (let q = 0; q < W; q++) { r += raw[y * W + q]; I[(y + 1) * (W + 1) + q + 1] = I[y * (W + 1) + q + 1] + r; } }
      /* trousers = blue cloth, and the faded patches lying within it (most of what is around them is blue) */
      const R = Math.round(W / 48), leg = new Uint8Array(N); for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) { const x0 = Math.max(0, q - R), x1 = Math.min(W, q + R + 1), y0 = Math.max(0, y - R), y1 = Math.min(H, y + R + 1), c = I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0]; leg[y * W + q] = raw[y * W + q] ? (c > 0.2 * (x1 - x0) * (y1 - y0) ? 1 : 0) : (c > 0.55 * (x1 - x0) * (y1 - y0) ? 1 : 0); }
      const isLeg = (i) => leg[i >> 2]; let sum = 0, n = 0; for (let i = 0; i < a.length; i += 16) if (isLeg(i)) { sum += 0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]; n++; } const ref = n ? sum / n : 90;
      const S = [(o.shirt >> 16) & 255, (o.shirt >> 8) & 255, o.shirt & 255], L = [(o.legs >> 16) & 255, (o.legs >> 8) & 255, o.legs & 255];
      for (let i = 0; i < a.length; i += 4) { if (isLeg(i)) { const k = 1 + (Math.min(1.7, (0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]) / ref) - 1) * 0.5; a[i] = Math.min(255, L[0] * k); a[i + 1] = Math.min(255, L[1] * k); a[i + 2] = Math.min(255, L[2] * k); }
        else { const k = Math.min(1.12, Math.max(a[i], a[i + 1], a[i + 2]) / 232); a[i] = Math.min(255, S[0] * k); a[i + 1] = Math.min(255, S[1] * k); a[i + 2] = Math.min(255, S[2] * k); } }
      x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = map0.flipY; t.colorSpace = map0.colorSpace; t.wrapS = map0.wrapS; t.wrapT = map0.wrapT; t.anisotropy = map0.anisotropy; t.channel = map0.channel; dyed = t; cloth.map = t; cloth.needsUpdate = true;
    } catch (e) { console.info('character: outfit not redrawn (' + (e && e.message || e) + ')'); cloth.map = map0; } }
  const mixer = new THREE.AnimationMixer(root), A = {};
  for (const key in CLIPS) { const c = THREE.AnimationClip.findByName(anims, CLIPS[key]); if (c) A[key] = mixer.clipAction(key === 'sitidle' ? calm(c) : c); }
  if (A.sitidle) A.sitidle.timeScale = SIT_PACE;
  for (const key of ['idle', 'walk', 'run']) if (A[key]) { A[key].play(); A[key].setEffectiveWeight(key === 'idle' ? 1 : 0); }
  if (A.sitidle) { A.sitidle.play(); A.sitidle.setEffectiveWeight(0); }
  for (const key of ['door', 'board', 'alight', 'sit', 'stand']) if (A[key]) { A[key].setLoop(THREE.LoopOnce, 1); A[key].clampWhenFinished = true; }
  /* how far sideways the car clips carry him, read from the clip itself */
  let side = 0; if (A.alight) { const tr = A.alight.getClip().tracks.find((t) => /Hips\.position$/.test(t.name)); if (tr) side = (tr.values[tr.values.length - 3] - tr.values[0]) * k; }
  const w = { idle: 1, walk: 0, run: 0, sitidle: 0 }; let once = null, onceT = 0, onceW = 0;
  const fb = (re) => { let b = null; root.traverse((o) => { if (!b && o.isBone && re.test(o.name)) b = o; }); return b; }, LG = [fb(/LeftLeg$/), fb(/RightLeg$/), fb(/LeftFoot$/), fb(/RightFoot$/)]; let LQ = null;
  function update(dt, s) {
    wetTick(dt);
    const want = s.seated && A.sitidle ? 'sitidle' : s.speed < 0.25 ? 'idle' : s.run && s.speed > 2.6 ? 'run' : 'walk', f = s.seated || w.sitidle > 0.5 ? 1 : Math.min(1, dt * 7);
    if (once) { onceT -= dt; if (onceT <= 0) { const h = once.hard; once.stop(); once = null; if (h) { onceW = 0; const r = s.seated && A.sitidle ? 'sitidle' : 'idle'; for (const key in w) w[key] = key === r ? 1 : 0; } } }
    onceW += ((once ? 1 : 0) - onceW) * (once && once.hard ? 1 : Math.min(1, dt * 9)); if (!once) onceW = once === null && onceW < 0.02 ? 0 : onceW;
    for (const key in w) { w[key] += ((key === want ? 1 : 0) - w[key]) * f; if (A[key]) A[key].setEffectiveWeight(w[key] * (1 - onceW)); }
    if (once) once.setEffectiveWeight(onceW);
    if (A.walk) A.walk.timeScale = Math.max(0.6, Math.min(1.5, s.speed / PACE.walk)); if (A.run) A.run.timeScale = Math.max(0.7, Math.min(1.3, s.speed / PACE.run));
    if (LQ) LG.forEach((b, i) => { if (b) b.quaternion.copy(LQ[i]); });
    mixer.update(dt);
    if (!LQ) LQ = LG.map((b) => (b ? b.quaternion.clone() : null)); else LG.forEach((b, i) => { if (b) LQ[i].copy(b.quaternion); });
    if (s.legs) { legsOut(LG[0], LG[2], s.legs); legsOut(LG[1], LG[3], s.legs); }   /* in the car: shins forward into the footwell */
  }
  function play(name, speed) { const a = A[name]; if (!a) return 0; if (once) once.stop(); const sp = speed || (name === 'door' ? 1.6 : 1.25); a.reset(); a.timeScale = sp; a.play(); once = a; once.hard = false; onceT = a.getClip().duration / sp - 0.02; a.setEffectiveWeight(onceW); return onceT; }   /* v269 motion blending: sit/stand/board/alight fade in like the door, no snap */
  update(0, { speed: 0, run: false });
  const dur = (name, speed) => (A[name] ? A[name].getClip().duration / (speed || 1.25) - 0.02 : 0);
  let headB = null; root.traverse((o) => { if (!headB && o.isSkinnedMesh && o.skeleton) headB = o.skeleton.bones.find((b) => /Head$/.test(b.name)) || null; });   /* the head the skin hangs on, not a same-named node elsewhere in the file */
  return { group: root, height: HEIGHT, k, side, update, play, dur, tint, soak(dt) { wet = Math.min(1, wet + dt / 2.2); towel = false; }, /* towelled: dry in a few seconds, not a minute */ dry() { towel = true; }, get wet() { return wet; }, /* where his eyes are, in the world */ eye(v) { if (!headB) return null; root.updateWorldMatrix(true, true); return headB.getWorldPosition(v); }, dispose() { mixer.stopAllAction(); if (dyed) dyed.dispose(); if (cloth) cloth.map = map0; root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) for (const m of [].concat(o.material)) { for (const t of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'alphaMap']) if (m[t]) m[t].dispose(); m.dispose(); } }); } };
}

/* a soft shadow: a dark pool that fades to nothing at its edge, laid just above the floor */
function softBlob() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.78, 'rgba(0,0,0,0.24)'); /* v285 alpha .55 core to 45%, falloff: v284 disc swallowed shoes */   /* dark enough at the core to read on a dark floor indoors; the controller thins it out of doors */ gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, depthTest: false, toneMapped: false, side: THREE.DoubleSide }));
  m.name = 'blob-avatar'; m.renderOrder = 3; m.frustumCulled = false; m.visible = false; m.userData.ghost = true; return m; /* v283 unculled */
}

/* ---- the stand-in: a smooth, neutral figure made in code. Used only when the character file cannot be loaded. ---- */
function standIn() {
  const g = new THREE.Group(), H = 1.78;
  const cloth = new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.78, metalness: 0 });
  const cloth2 = new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.7, metalness: 0 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xb98a6a, roughness: 0.62, metalness: 0 });
  const shoe = new THREE.MeshStandardMaterial({ color: 0x0e0f11, roughness: 0.5, metalness: 0 });
  const mesh = (geo, mat, parent) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; parent.add(m); return m; };
  const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 8, 20);
  /* a limb: a pivot at the joint, the capsule hanging below it */
  const limb = (r, len, mat, parent, x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); const m = mesh(cap(r, len), mat, p); m.position.y = -(len / 2 + r * 0.6); return p; };

  const body = new THREE.Group(); g.add(body);
  const hips = mesh(cap(0.15, 0.1), cloth, body); hips.rotation.z = Math.PI / 2; hips.position.y = 0.95;
  const torso = mesh(cap(0.17, 0.34), cloth2, body); torso.position.y = 1.25; torso.scale.set(1.12, 1, 0.72);
  const sh = mesh(cap(0.085, 0.3), cloth2, body); sh.rotation.z = Math.PI / 2; sh.position.y = 1.47; sh.scale.z = 0.9;
  const neck = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 16), skin, body); neck.position.y = 1.56;
  const head = mesh(new THREE.SphereGeometry(0.105, 28, 20), skin, body); head.position.y = 1.68; head.scale.set(0.9, 1.08, 1);
  const hair = mesh(new THREE.SphereGeometry(0.11, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), shoe, body); hair.position.set(0, 1.69, -0.012); hair.scale.set(0.92, 1.06, 1.02);

  const legL = limb(0.075, 0.34, cloth, body, 0.095, 0.95, 0), legR = limb(0.075, 0.34, cloth, body, -0.095, 0.95, 0);
  const shinL = limb(0.062, 0.34, cloth, legL, 0, -0.46, 0), shinR = limb(0.062, 0.34, cloth, legR, 0, -0.46, 0);
  for (const s of [shinL, shinR]) { const f = mesh(cap(0.05, 0.14), shoe, s); f.rotation.x = Math.PI / 2; f.position.set(0, -0.455, 0.06); }
  const armL = limb(0.052, 0.24, cloth2, body, 0.245, 1.47, 0), armR = limb(0.052, 0.24, cloth2, body, -0.245, 1.47, 0);
  const foreL = limb(0.044, 0.22, cloth2, armL, 0, -0.33, 0), foreR = limb(0.044, 0.22, cloth2, armR, 0, -0.33, 0);
  for (const f of [foreL, foreR]) { const h = mesh(new THREE.SphereGeometry(0.048, 16, 12), skin, f); h.position.y = -0.33; h.scale.set(0.8, 1.15, 1); }
  armL.rotation.z = 0.07; armR.rotation.z = -0.07;

  let ph = 0, amp = 0;
  function update(dt, s) {
    const moving = s.speed > 0.2, target = !moving ? 0 : s.run ? 1 : 0.55;
    amp += (target - amp) * Math.min(1, dt * 9);
    ph += dt * (s.run ? 10.5 : 7.2) * Math.min(1.3, Math.max(0.5, s.speed / (s.run ? 4.4 : 1.6)));
    const sw = Math.sin(ph) * amp, cw = Math.cos(ph) * amp, idle = Math.sin(performance.now() / 1000 * 1.5) * (1 - amp);
    legL.rotation.x = -sw * 0.85; legR.rotation.x = sw * 0.85;
    shinL.rotation.x = Math.max(0, cw) * 1.25 + amp * 0.1; shinR.rotation.x = Math.max(0, -cw) * 1.25 + amp * 0.1;
    armL.rotation.x = sw * 0.75; armR.rotation.x = -sw * 0.75;
    foreL.rotation.x = -(0.15 + amp * (s.run ? 1.0 : 0.3)); foreR.rotation.x = -(0.15 + amp * (s.run ? 1.0 : 0.3));
    body.position.y = Math.abs(Math.cos(ph)) * 0.035 * amp - amp * 0.02 + idle * 0.004;
    body.rotation.x = amp * (s.run ? 0.16 : 0.04); torso.rotation.y = sw * 0.12; sh.rotation.y = sw * 0.16;
  }
  update(0, { speed: 0, run: false });
  return { group: g, height: H, update, play: () => 0, dispose() { g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); [cloth, cloth2, skin, shoe].forEach((m) => m.dispose()); } };
}
