/* Mind Curator World — the Studio: a faceted black monolith on a granite plinth, one face a screen of live work.
   Every black volume is a convex crystal cut from a handful of points, so the planes stay large and clean. */
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { merge as mergeGeometries } from './env.js?v=291';
import { SITE, boxM } from './city.js?v=291';
import { places } from './places.js?v=291';
import { ledScreen } from './led.js?v=291';
import { makeLift } from './lift.js?v=291';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* per-face planar UVs in metres for a faceted (non-indexed) solid */
function planarUV(g, size) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  const a = V(), b = V(), c = V(), n = V(), t = V(), bt = V(), up = V(0, 1, 0), ax = V(1, 0, 0);
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.subVectors(b, a).cross(t.subVectors(c, a)).normalize();
    t.crossVectors(Math.abs(n.y) > 0.92 ? ax : up, n).normalize(); bt.crossVectors(n, t);
    [a, b, c].forEach((v, k) => { uv[(i + k) * 2] = v.dot(t) / size; uv[(i + k) * 2 + 1] = v.dot(bt) / size; });
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
/* (50th) the great flat planes are folded again: every facet larger than a room wall gets a point raised (or sunk) off its middle and
   becomes three, the largest of those three again, so a blade is a field of small planes each turned its own way to the sky. Faces
   turned to the core, downward faces and whatever `keep` names are left alone. */
function facet(g, seed, keep, inw = 0.3) { let s = seed * 9301 + 49297; const R = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const a = V(), b = V(), c = V(), n = V(), e1 = V(), e2 = V(), m = V();
  let tri = []; { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) tri.push([V().fromBufferAttribute(p, i), V().fromBufferAttribute(p, i + 1), V().fromBufferAttribute(p, i + 2), 0]); }
  for (let pass = 0; pass < 2; pass++) { const out = [];
    for (const t of tri) { a.copy(t[0]); b.copy(t[1]); c.copy(t[2]); n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)); const ar = n.length() / 2; n.normalize();
      m.copy(a).add(b).add(c).multiplyScalar(1 / 3); const toCore = n.x * (m.x + 1.25) + n.z * m.z;
      if (ar < (pass ? 150 : 90) || n.y < -0.45 || toCore < 0.15 * Math.hypot(m.x + 1.25, m.z) || (keep && keep(n, m))) { out.push(t); continue; }
      const wa = 0.22 + R() * 0.3, wb = 0.22 + R() * 0.3, amp = Math.min(0.65, Math.sqrt(ar) * 0.032) /* v278 spiky calmed */ * (pass ? 0.6 : 1);
      const p = V().copy(a).multiplyScalar(wa).addScaledVector(b, wb).addScaledVector(c, 1 - wa - wb).addScaledVector(n, (R() * (1 + inw) - inw) * amp);
      out.push([t[0], t[1], p, 1], [t[1], t[2], p.clone(), 1], [t[2], t[0], p.clone(), 1]); }
    tri = out; }
  const pos = []; for (const t of tri) for (let k = 0; k < 3; k++) pos.push(t[k].x, t[k].y, t[k].z);
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.computeVertexNormals(); return planarUV(q, 1); }
function crystal(pts) { const g = new ConvexGeometry(pts.map(p => V(p[0], p[1], p[2]))); return planarUV(g, 1); }

function loadImg(src, manager) { return new Promise(res => { const im = new Image(); let done = false; manager.itemStart(src); const fin = (v) => { if (done) return; done = true; manager.itemEnd(src); res(v); }; im.onload = () => fin(im); im.onerror = () => fin(null); setTimeout(() => fin(im.complete && im.naturalWidth ? im : null), 15000); im.src = src; }); } /* v287: quality first — screenshot gets 15s, no blank cards */

/* the screen: a long page of the studio's own live websites, composed like a site */
async function screenCanvas(manager) {
  const W = 1024, H = 2252, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const work = (window.MC && MC.WORK || []).slice(0, 11), ver = '?v=' + (window.MC && MC.V || 1);
  const imgs = await Promise.all(work.map(w => loadImg(w.img + ver, manager)));
  const F = (w, px) => w + ' ' + px + 'px "Helvetica Neue", Helvetica, Arial, sans-serif';
  const shot = (i, x, y, w, h) => { const im = imgs[i]; if (!im) { g.fillStyle = '#1b1d22'; g.fillRect(x, y, w, h); return; } const s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s; g.drawImage(im, (im.width - sw) / 2, 0, sw, sh, x, y, w, h); };
  g.fillStyle = (() => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#16324e'); gr.addColorStop(0.55, '#0d1d30'); gr.addColorStop(1, '#2b1c0e'); return gr; })(); g.fillRect(0, 0, W, H); g.fillStyle = '#ff7d1f'; g.fillRect(0, 0, W * 0.34, Math.max(2, H * 0.008));
  /* nav */
  g.fillStyle = '#f2f0ea'; g.font = F(600, 30); g.textBaseline = 'middle'; g.fillText('Mind Curator Studio', 56, 78);
  g.font = F(400, 22); g.fillStyle = '#9aa0aa'; ['Work', 'Process', 'Packages', 'Contact'].forEach((t, i) => g.fillText(t, 560 + i * 112, 78));
  g.fillStyle = '#23262c'; g.fillRect(56, 124, W - 112, 2);
  /* hero */
  g.fillStyle = '#f2f0ea'; g.font = F(300, 96); g.fillText('Websites', 52, 250, W - 120); g.fillText('people', 52, 358, W - 120); g.fillText('remember.', 52, 466, W - 120); /* v283 no crop/overlap */
  g.font = F(400, 26); g.fillStyle = '#9aa0aa'; g.fillText('A web studio in Hyderabad. Free sample homepage first.', 56, 566);
  shot(0, 56, 620, W - 112, 470);
  g.fillStyle = '#f2f0ea'; g.font = F(500, 24); g.fillText(work[0] ? work[0].title : '', 56, 1122);
  /* light band */
  g.fillStyle = '#eeece6'; g.fillRect(0, 1170, W, 520);
  g.fillStyle = '#111317'; g.font = F(300, 54); g.fillText('Live work', 56, 1232);
  for (let i = 0; i < 3; i++) { const x = 56 + i * 310; shot(1 + i, x, 1284, 290, 190); g.fillStyle = '#111317'; g.font = F(500, 20); g.fillText((work[1 + i] ? work[1 + i].title : '').slice(0, 26), x, 1502); }
  g.fillStyle = '#5a5e66'; g.font = F(400, 22); g.fillText('Every link opens a real, working site.', 56, 1560);
  g.fillStyle = '#111317'; g.fillRect(56, 1606, 220, 50); g.fillStyle = '#f2f0ea'; g.font = F(500, 21); g.fillText('See the showroom', 76, 1632);
  /* dark grid */
  for (let i = 0; i < 6; i++) { const x = 56 + (i % 3) * 310, y = 1740 + Math.floor(i / 3) * 236; shot(4 + i, x, y, 290, 190); }
  g.fillStyle = '#9aa0aa'; g.font = F(400, 22); g.fillText('8 steps  \u00b7  4 documents  \u00b7  domain in your name', 56, 2232);
  return cv;
}

export async function buildStudio(env, manager, mats) {
  const g = new THREE.Group(); g.position.set(SITE.STUDIO.x, 0, SITE.STUDIO.z);
  const granite = mats.granite;
  /* dark weathered metal plate, scanned: the joints and the change of sheen from plate to plate are in the photograph */
  const black = env.pbr('metal_plate_02', 8, { envMapIntensity: 1.15, map: env.tex('metal_plate_02_grey_diff.jpg', true, 8) }); black.color.set(0x6e767f); black.roughness = 0.68; black.metalness = 0.05; black.envMapIntensity = 0.55; /* v280 no blown facet */ /* v278 worn-metal readable, not black spiky */ /* v277 uniform readable facets */ /* v275 readable glass-metal facets day+night */   /* v273: shaded readable, neither black void nor blown */ /* v271: facet was blown white wide / matte black close */   /* (48th) half metal, half lacquer: a face turned from the sun and reflecting the ground was pure black, because bare metal has no colour of its own in shade; now the open sky lights it, and a sharper polish makes each facet carry a different piece of sky */   /* polished, as the concept has it: the faces turned from the sun were one flat black (the scan is matt), now they carry the sky */
  /* the black is hung in panels 2.4 m by 1.2 m, half-bonded: a hairline open joint, each sheet a touch different in tone and polish,
     so the big planes catch the sky unevenly instead of standing as one flat black shape */
  env.panelize(black, 3.0, 1.5, { tone: 0.015, sheen: 0.03 });   /* (tone was 0.3: from across the roundabout the sheets read as a chequer of light and dark bricks) */
  /* (48th) no facet is ever pure black: each plane also carries the sky it is turned to, its own share by the way it faces, a little
     different from its neighbour, and fading with the daylight. It is added on top of the panel's own tone, so the joints show in shade too. */
  const skyK = { value: 1 };
  { const base = black.onBeforeCompile, key = black.customProgramCacheKey();
    black.onBeforeCompile = (sh, r) => { base(sh, r); sh.uniforms.uSkyK = skyK;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSkyK;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\t{ vec3 fn = normalize( cross( dFdx( vMcwW ), dFdy( vMcwW ) ) ); float fh = fract( sin( dot( floor( fn * 5.0 + 0.5 ), vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 );\n\ttotalEmissiveRadiance += diffuseColor.rgb * mix( vec3( 0.34, 0.37, 0.42 ), vec3( 0.44, 0.54, 0.68 ), smoothstep( -0.35, 0.75, fn.y ) ) * ( 0.42 + 0.06 * fh ) * uSkyK;\n\t/* after dark the body is washed from the plinth: strongest low down, each facet taking its own share */\n\ttotalEmissiveRadiance += diffuseColor.rgb * vec3( 0.3, 0.34, 0.46 ) * ( 0.14 + 0.34 * fh ) * ( 0.25 + 0.75 * smoothstep( 62.0, 4.0, vMcwW.y ) ) * smoothstep( 0.62, 0.3, uSkyK ); }'); };
    black.customProgramCacheKey = () => key + '-sky2'; }

  /* ---- plinth with three long steps ---- */
  const PL = 0.6, plinth = [];
  { const a = boxM(84, PL - 0.15, 82); a.translate(0, 0.15 + (PL - 0.15) / 2, -3); plinth.push(a);
    for (let i = 0; i < 2; i++) { const st = boxM(84 + (i + 1) * 0.9, 0.15 * (2 - i), 0.45); st.translate(0, 0.15 + 0.15 * (2 - i) / 2, 38 + 0.225 + i * 0.45); plinth.push(st); } }
  const pm = new THREE.Mesh(mergeGeometries(plinth, false), granite); pm.receiveShadow = true; pm.castShadow = true; g.add(pm);

  const B = new THREE.Group(); B.position.y = PL; g.add(B);
  /* ---- the black crystals ---- */
  const parts = [
    /* west blade */  [[-15, 11, 12], [-15, 11, -12], [-29, 11, 1], [-15, 59, 11.6], [-15, 59, -11], [-35, 46, 0], [-13, 74, -1]],
    /* crown */       [[-15, 59, 11.6], [7, 59, 11.6], [-15, 59, -11], [7, 59, -11], [-13, 74, -1], [9, 65, -3]],
    /* east blade */  [[12.5, 11, 11], [12.5, 11, -12], [25, 11, -1], [32, 38, -3], [12.5, 60, 10], [12.5, 60, -11], [22, 68, -4]],
    /* back spur */   [[-12, 11, -12], [10, 11, -12], [0, 11, -23], [-10, 56, -11.5], [9, 58, -11.5], [2, 66, -17]],
    /* the concept is a burst of shards, not two blades and a lid: spikes thrown up and out from the crown and the shoulders, and one
       from each flank of the podium (these start above head height: nothing new stands on the plinth) */
    /* west horn */   [[-15, 55, 10], [-15, 55, -9], [-29, 48, 0.5], [-17, 66, 0], [-30, 66, 2]],
    /* east horn */   [[12.5, 55, 9], [12.5, 55, -9], [25, 50, -2.5], [15, 66, -2], [27, 69, -1]],
    /* peak */        [[-11, 60, 8], [4, 60, 8], [-11, 60, -8], [4, 60, -8], [-2, 76, 1]],
    /* east shard */  [[14, 27, 9], [14, 27, -9], [26, 22, -2], [27, 40, -2.5], [14, 44, 0], [33, 33, 1]],
    /* west shard */  [[-16, 24, 10], [-16, 24, -9], [-29, 19, 0.5], [-31, 36, 0], [-16, 42, 0], [-36, 28, 2]],
    /* (49th) the flanks and the crown are a burst at several depths, as the concept has them: shards set forward of the glass line,
       others set back, each tier pointing its own way, so the outline is never the box behind them (all start above head height) */
    /* east front upper */ [[12.5, 46, 10.5], [12.5, 46, 2], [12.5, 60, 9], [24, 58, 13], [30, 50, 7], [14, 62, 3]],
    /* east front lower */ [[12.6, 13, 11], [12.6, 13, 0], [12.6, 30, 10.8], [27, 17, 14], [31, 24, 6], [15, 31, 2]],
    /* east rear mid */    [[12.5, 30, -4], [12.5, 30, -11.5], [12.5, 50, -9], [29, 44, -12], [34, 36, -8], [16, 52, -6]],
    /* west front upper */ [[-15, 44, 11.6], [-15, 44, 2], [-15, 60, 10], [-27, 58, 13], [-33, 52, 6], [-17, 63, 4]],
    /* west front lower */ [[-15, 13, 11.8], [-15, 13, 1], [-15, 28, 11], [-28, 16, 14], [-33, 22, 7], [-17, 30, 3]],
    /* west rear */        [[-15, 30, -3], [-15, 30, -11], [-15, 50, -8], [-30, 42, -12], [-36, 36, -7], [-18, 52, -5]],
    /* crown front west */ [[-15, 59, 11.6], [-4, 59, 11.6], [-15, 59, 2], [-20, 72, 9], [-9, 66, 6]],
    /* crown front east */ [[0, 59, 11.6], [12.5, 59, 10.5], [6, 59, 0], [13, 71, 7], [4, 66, 3]],
    /* crown back */       [[-8, 60, -4], [8, 60, -4], [0, 60, -11], [3, 79, -7]],
    /* podium east */ [[23.2, 3.6, 13.5], [25, 3.6, -12], [20.4, 11, 10.5], [21, 11, -10], [33.5, 8.2, 2]],
    /* podium west */ [[-23.2, 3.6, 13.5], [-25, 3.6, -12], [-20.4, 11, 10.5], [-21, 11, -10], [-34.5, 7.6, 3]]
  ];
  /* the podium is cut by hand, because its front face has the doorway in it: x -3.3..9.3, 4.2 m high */
  const DX0 = -3.3, DX1 = 9.3, DH = 4.2, WIN = { x0: 10.9, x1: 19.2, y0: 5.7, y1: 9.1 }, ROOM = { x0: -14, x1: 20, z0: -12, z1: 13.2, h: 10.3 };
  const podium = (() => { const pos = [], ctr = V(0, 5.5, 0), n = V(), e1 = V(), e2 = V();
    const quad = (a, b, c, d) => { n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)); const out = n.dot(V().addVectors(a, c).multiplyScalar(0.5).sub(ctr)) > 0; for (const q of out ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) pos.push(q.x, q.y, q.z); };
    const A = V(-24, 0, 18), Bq = V(24, 0, 18), C = V(26, 0, -17), D = V(-26, 0, -17), E = V(-20, 11, 13.5), F = V(20, 11, 13.5), Gq = V(21, 11, -13), H = V(-21, 11, -13);
    const fr = (x, y) => V(x, y, 18 - y * 4.5 / 11), xl = -(24 - DH * 4 / 11), xr = 24 - DH * 4 / 11;
    quad(A, fr(DX0, 0), fr(DX0, DH), fr(xl, DH)); quad(fr(DX1, 0), Bq, fr(xr, DH), fr(DX1, DH));
    /* above the doorway the face is cut once more: a long window for the upper floor, east of the name */
    const ex = (y) => 24 - y * 4 / 11;
    quad(fr(-ex(DH), DH), fr(ex(DH), DH), fr(ex(WIN.y0), WIN.y0), fr(-ex(WIN.y0), WIN.y0));
    quad(fr(-ex(WIN.y0), WIN.y0), fr(WIN.x0, WIN.y0), fr(WIN.x0, WIN.y1), fr(-ex(WIN.y1), WIN.y1));
    quad(fr(WIN.x1, WIN.y0), fr(ex(WIN.y0), WIN.y0), fr(ex(WIN.y1), WIN.y1), fr(WIN.x1, WIN.y1));
    quad(fr(-ex(WIN.y1), WIN.y1), fr(ex(WIN.y1), WIN.y1), F, E);
    quad(Bq, C, Gq, F); quad(C, D, H, Gq); quad(D, A, E, H); quad(E, F, Gq, H);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return planarUV(g, 1); })();
  /* the podium's flanks and back are folded too (not its front, which carries the doorway, the window and the name) */
  const solids = parts.map((p, i) => facet(crystal(p), i + 1)).concat([facet(podium, 77, (n) => n.z > 0.3 || n.y > 0.9, 0)]);
  const cm = new THREE.Mesh(mergeGeometries(solids, false), black); cm.castShadow = true; cm.receiveShadow = true; B.add(cm); cm.onBeforeRender = () => { skyK.value = Math.min(1.2, env.scene.environmentIntensity / 0.85); };
  /* every fold between two facets carries a slim bright arris, as folded plate does: it catches the light, so the form reads as cut
     planes with crisp edges even where both faces are in shade */
  const trimM = new THREE.MeshStandardMaterial({ color: 0x4a4d55, metalness: 0.95, roughness: 0.16, envMapIntensity: 1.1 });   /* (50th) a polished dark edge that takes a thin highlight; it was a pale bar that read as a line drawn round every facet */
  { const bars = [], a = V(), b = V(), c = V(), n = V(), e1 = V(), e2 = V();
    for (const sg of solids) { const p = sg.attributes.position, E = new Map(), key = (v) => Math.round(v.x * 20) + ',' + Math.round(v.y * 20) + ',' + Math.round(v.z * 20);
      for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)).normalize();
        for (const [u, w] of [[a, b], [b, c], [c, a]]) { const ku = key(u), kw = key(w), k = ku < kw ? ku + '|' + kw : kw + '|' + ku; let r = E.get(k); if (!r) E.set(k, r = { u: u.clone(), w: w.clone(), ns: [] }); r.ns.push(n.clone()); } }
      for (const r of E.values()) { if (r.ns.length !== 2 || r.ns[0].dot(r.ns[1]) > 0.985) continue; const len = r.u.distanceTo(r.w); if (len < 4 || (r.u.y < 0.05 && r.w.y < 0.05)) continue;
        const q = new THREE.BoxGeometry(0.045, len, 0.045); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), e1.subVectors(r.w, r.u).normalize())); q.translate((r.u.x + r.w.x) / 2, (r.u.y + r.w.y) / 2, (r.u.z + r.w.z) / 2); bars.push(q); } }
    /* a plinth trim where the black meets the granite, either side of the doorway and round the other three sides */
    const foot = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), q = new THREE.BoxGeometry(len, 0.22, 0.14); q.rotateY(-Math.atan2(z1 - z0, x1 - x0)); q.translate((x0 + x1) / 2, 0.11, (z0 + z1) / 2); bars.push(q); };
    foot(-24, 18.05, DX0 - 0.7, 18.05); foot(DX1 + 0.7, 18.05, 24, 18.05); foot(24.05, 18, 26.05, -17); foot(26, -17.05, -26, -17.05); foot(-26.05, -17, -24.05, 18);
    const tm = new THREE.Mesh(mergeGeometries(bars, false), trimM); tm.castShadow = false; tm.userData.ghost = true; B.add(tm); }

  /* ---- glass core seen in the slot between the screen and the east blade ---- */
  {
    const core = new THREE.Mesh(boxM(27.5, 50, 21.1), mats.glassA); core.position.set(-1.25, 36, -0.95); core.castShadow = true; B.add(core);
    const fins = []; for (let x = 7.5; x <= 12.4; x += 1.22) { const f = boxM(0.07, 50, 0.3); f.translate(x, 36, 9.75); fins.push(f); }
    for (let y = 15; y < 60; y += 4) { const f = boxM(5.5, 0.22, 0.2); f.translate(9.75, y, 9.7); fins.push(f); }
    const fm = new THREE.Mesh(mergeGeometries(fins, false), mats.dark); fm.castShadow = true; B.add(fm);
  }

  /* ---- the screen ---- */
  const cv = await screenCanvas(manager);
  const st = new THREE.CanvasTexture(cv); st.colorSpace = THREE.SRGBColorSpace; st.anisotropy = env.aniso;
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0.38, roughness: 0.16, metalness: 0, envMapIntensity: 0.6 });
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(21, 45, 1.4), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.3, metalness: 0.9 })); bezel.position.set(-4, 36, 10.7); bezel.castShadow = true; B.add(bezel);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(20, 44), screenMat); screen.position.set(-4, 36, 11.42); B.add(screen);
  /* the screen sits in a deep frame: four black returns standing 0.9 m proud of the glass with a bright arris on their outer edge */
  { const fr = [], ed = [], bx = (arr, w, h, d, x, y, z) => { const q = boxM(w, h, d); q.translate(x, y, z); arr.push(q); };
    bx(fr, 0.55, 46.1, 1.6, -4 - 10.28, 36, 11.55); bx(fr, 0.55, 46.1, 1.6, -4 + 10.28, 36, 11.55); bx(fr, 21.1, 0.55, 1.6, -4, 36 + 22.78, 11.55); bx(fr, 21.1, 0.55, 1.6, -4, 36 - 22.78, 11.55);
    bx(ed, 0.1, 46.3, 0.1, -4 - 10.56, 36, 12.36); bx(ed, 0.1, 46.3, 0.1, -4 + 10.56, 36, 12.36); bx(ed, 21.3, 0.1, 0.1, -4, 36 + 23.06, 12.36); bx(ed, 21.3, 0.1, 0.1, -4, 36 - 23.06, 12.36);
    const fm = new THREE.Mesh(mergeGeometries(fr, false), new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.32, metalness: 0.85, envMapIntensity: 1.3 })); fm.castShadow = true; B.add(fm);
    B.add(new THREE.Mesh(mergeGeometries(ed, false), trimM)); }

  /* the LED wall set in the screen face: a film of a live site, played only while someone is in front of it */
  { const led = ledScreen(env, { name: 'studio', w: 19.2, h: 10.8, src: 'assets/video/whisk-and-wren.mp4', range: 80, bezel: 0.22 }); led.position.set(-4, 21.5, 11.52); B.add(led); }

  /* ---- entrance portal and the name ---- */
  let leaves, backdrop, clear;
  {
    /* the portal is a shell: two side walls and a roof, open through to the lobby inside the podium */
    const shell = []; const sb = (w, h, d, x, y, z) => { const q = planarUV(new THREE.BoxGeometry(w, h, d).toNonIndexed(), 1); q.translate(x, y, z); shell.push(q); };
    sb(0.7, DH, 6, DX0 - 0.35, DH / 2, 16.5); sb(0.7, DH, 6, DX1 + 0.35, DH / 2, 16.5); sb(14, 0.7, 6, 3, DH + 0.35, 16.5);
    const portal = new THREE.Mesh(mergeGeometries(shell, false), black); portal.castShadow = true; portal.receiveShadow = true; B.add(portal);
    const strips = []; for (const x of [0.2, 5.8]) { const q = boxM(0.12, 0.02, 5.2); q.translate(x, DH - 0.012, 16.6); strips.push(q); }
    /* (48th) the recess glows: a line of light up each cheek and across the head, just inside the mouth */
    for (const x of [DX0 + 0.012, DX1 - 0.012]) { const q = boxM(0.02, DH - 0.3, 0.1); q.translate(x, DH / 2, 19.1); strips.push(q); } { const q = boxM(DX1 - DX0 - 0.2, 0.02, 0.1); q.translate(3, DH - 0.012, 19.1); strips.push(q); }
    B.add(new THREE.Mesh(mergeGeometries(strips, false), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.9, 1.5) })));
    const N = 1024, cc = document.createElement('canvas'); cc.width = N; cc.height = 320; const c = cc.getContext('2d');
    const gr = c.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, '#ffe2b8'); gr.addColorStop(0.55, '#c98f52'); gr.addColorStop(1, '#3a2613'); c.fillStyle = gr; c.fillRect(0, 0, N, 320);
    c.fillStyle = 'rgba(255,244,223,0.9)'; for (let i = 0; i < 9; i++) c.fillRect(40 + i * 112, 26, 60, 7);
    c.fillStyle = '#060607'; for (let i = 0; i <= 8; i++) c.fillRect(i * 128 - 4, 0, 8, 320); c.fillRect(0, 0, N, 8); c.fillRect(0, 96, N, 5);
    const t = new THREE.CanvasTexture(cc); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso;
    /* the glazed front: fixed lights either side, two leaves in the middle that slide apart */
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.55, roughness: 0.4, metalness: 0 });
    clear = new THREE.MeshStandardMaterial({ color: 0xbfd0d6, metalness: 0.9, roughness: 0.03, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5 });
    const frameM = new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: 0.35, metalness: 0.9 });
    const pane = (u0, u1, z) => { const w = (u1 - u0) * 12.6, pg = new THREE.PlaneGeometry(w, DH), uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + uv.getX(i) * (u1 - u0));
      const grp = new THREE.Group(); grp.position.set(3 - 6.3 + (u0 + u1) / 2 * 12.6, DH / 2, z); { const gm = new THREE.Mesh(pg, clear); gm.renderOrder = 3; grp.add(gm); }
      const fr = []; for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) { const q = boxM(0.06, DH, 0.07); q.translate(x, 0, -0.04); fr.push(q); } for (const y of [-DH / 2 + 0.04, DH / 2 - 0.04, DH / 2 - 1.26]) { const q = boxM(w, 0.06, 0.07); q.translate(0, y, -0.04); fr.push(q); }
      grp.add(new THREE.Mesh(mergeGeometries(fr, false), frameM)); B.add(grp); return grp; };
    pane(0, 0.375, 19.52); pane(0.625, 1, 19.52);
    leaves = [pane(0.375, 0.5, 19.44), pane(0.5, 0.625, 19.44)];
    for (const l of leaves) l.userData.ghost = true;
    /* seen through the glass while the lobby is not built: a warm lit room, far back in the passage and behind the upper window */
    backdrop = new THREE.Group(); B.add(backdrop);
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(DX1 - DX0, DH), doorMat); m.position.set((DX0 + DX1) / 2, DH / 2, 13.3); backdrop.add(m);
      const wm = new THREE.Mesh(new THREE.PlaneGeometry(WIN.x1 - WIN.x0, WIN.y1 - WIN.y0), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffc78a, emissiveIntensity: 0.5, roughness: 0.5 })); wm.position.set((WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2, 13.3); backdrop.add(wm); }
    /* the upper window: glass in the slope of the face, a deep black reveal behind it */
    { const zf = (y) => 18 - y * 4.5 / 11, gp = [], q = (a, b, c, d) => { for (const v of [a, b, c, a, c, d]) gp.push(v[0], v[1], v[2]); };
      q([WIN.x0, WIN.y0, zf(WIN.y0) - 0.06], [WIN.x1, WIN.y0, zf(WIN.y0) - 0.06], [WIN.x1, WIN.y1, zf(WIN.y1) - 0.06], [WIN.x0, WIN.y1, zf(WIN.y1) - 0.06]);
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.computeVertexNormals(); const gm = new THREE.Mesh(gg, clear); gm.renderOrder = 3; B.add(gm);
      const rp = [], r = (a, b, c, d) => { for (const v of [a, b, c, a, c, d]) rp.push(v[0], v[1], v[2]); }, zb = 13.2;
      r([WIN.x0, WIN.y0, zb], [WIN.x1, WIN.y0, zb], [WIN.x1, WIN.y0, zf(WIN.y0)], [WIN.x0, WIN.y0, zf(WIN.y0)]); r([WIN.x0, WIN.y1, zb], [WIN.x1, WIN.y1, zb], [WIN.x1, WIN.y1, zf(WIN.y1)], [WIN.x0, WIN.y1, zf(WIN.y1)]);
      for (const x of [WIN.x0, WIN.x1]) r([x, WIN.y0, zb], [x, WIN.y0, zf(WIN.y0)], [x, WIN.y1, zf(WIN.y1)], [x, WIN.y1, zb]);
      const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.computeVertexNormals();
      B.add(new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: 0x0a0b0c, roughness: 0.5, metalness: 0.6, side: THREE.DoubleSide })));
      const mull = []; for (let i = 0; i <= 4; i++) { const x = WIN.x0 + (WIN.x1 - WIN.x0) * i / 4, a = V(x, WIN.y0, zf(WIN.y0) - 0.03), b = V(x, WIN.y1, zf(WIN.y1) - 0.03), m = boxM(0.06, a.distanceTo(b), 0.1); m.rotateX(Math.atan2(4.5, 11)); m.translate(x, (WIN.y0 + WIN.y1) / 2, (a.z + b.z) / 2); mull.push(m); }
      B.add(new THREE.Mesh(mergeGeometries(mull, false), frameM)); }
    const sc = document.createElement('canvas'); sc.width = 2048; sc.height = 256; const s2 = sc.getContext('2d');
    s2.fillStyle = '#fff'; s2.font = '400 208px "Helvetica Neue", Helvetica, Arial, sans-serif'; s2.textBaseline = 'middle'; s2.textAlign = 'center'; s2.fillText('Mind Curator Studio', 1024, 132, 1990);
    const tt = new THREE.CanvasTexture(sc); tt.anisotropy = env.aniso;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.0), new THREE.MeshBasicMaterial({ map: tt, transparent: true, color: new THREE.Color(1.5, 1.5, 1.5), depthWrite: false }));
    sign.position.set(-5.4, 7.6, 15.08); sign.rotation.x = -Math.atan2(4.5, 11); B.add(sign);
  }

  const ox = SITE.STUDIO.x, oz = SITE.STUDIO.z;
  /* the lobby's own lamps: made once and left dark, so switching them on never recompiles a shader */
  const lamps = env.q.tier > 0 ? [[-5, 8.4, 4], [9, 8.4, 2]].map((p) => { const l = new THREE.PointLight(0xffe6c8, 0, 40, 1.5); l.position.set(p[0], p[1], p[2]); B.add(l); return l; }) : [];
  let open = 0, inner = false;
  /* the doors slide apart for anyone on foot who comes up to them */
  function door(on, dt) { open += ((on && inner ? 1 : 0) - open) * Math.min(1, dt * 3.2); const e = open * open * (3 - 2 * open); leaves[0].position.x = 3 - 0.7875 - e * 1.5; leaves[1].position.x = 3 + 0.7875 + e * 1.5; }
  const doorAt = { x: ox + 3, z: oz + 19.5 };
  /* a lift against the east wall of the hall, up to the gallery (its core is drawn with the lobby, js/interior-studio.js; 4.6 is that file's upper floor) */
  const LIFT = { x: ROOM.x1 - 0.95, z: 2.0 };
  /* hung on the site, not on the raised building: a lift's floors are heights in the world */
  makeLift(g, { x: LIFT.x, z: LIFT.z, ry: -Math.PI / 2, floors: [{ y: PL + 0.02, label: 'G', name: 'The hall' }, { y: PL + 4.6 + 0.022, label: '1', name: 'The gallery and the lounge' }], name: 'studio' });
  /* the Studio as a place: the lobby is built when someone comes near and thrown away when they have gone; what is solid is read from the building */
  places.add({ id: 'studio', name: 'Studio', box: { x0: ox - 43.6, x1: ox + 43.6, z0: oz - 44.6, z1: oz + 39.6 }, roots: [g], yMax: 12.5,
    inner: { host: B, load: () => import('./interior-studio.js?v=' + (window.MC && MC.V || 1)).then((m) => m.buildInterior(env, manager, { black, granite, DX0, DX1, DH, WIN, ROOM, LIFT })) },
    onInner(on) { inner = on; backdrop.visible = !on; for (const l of lamps) l.intensity = on ? 60 : 0; },
    tick(dt, who, onFoot) { const lx = who.x - ox, lz = who.z - oz; door(onFoot && (Math.hypot(who.x - doorAt.x, who.z - doorAt.z) < 6.5 || (lx > ROOM.x0 && lx < ROOM.x1 && lz > ROOM.z0 && lz < 19.5 && lz > 13)), dt); } });

  let k = 0;
  function wake(on, dt) { k += ((on ? 1 : 0) - k) * Math.min(1, dt * 2.2); screenMat.emissiveIntensity = 0.55 + 0.45 * k; }
  return { group: g, wake, door, doorAt, floor: PL, get ready() { return inner; }, screenCenter: V(SITE.STUDIO.x - 4, PL + 36, SITE.STUDIO.z + 11.4), height: PL + 74 };
}
