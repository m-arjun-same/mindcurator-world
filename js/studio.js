/* Mind Curator World — the Studio: a faceted black monolith on a granite plinth, one face a screen of live work.
   Every black volume is a convex crystal cut from a handful of points, so the planes stay large and clean. */
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { merge as mergeGeometries } from './env.js';
import { SITE, boxM } from './city.js';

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
function crystal(pts) { const g = new ConvexGeometry(pts.map(p => V(p[0], p[1], p[2]))); return planarUV(g, 1); }

function loadImg(src, manager) { return new Promise(res => { const im = new Image(); manager.itemStart(src); im.onload = () => { manager.itemEnd(src); res(im); }; im.onerror = () => { manager.itemEnd(src); res(null); }; im.src = src; }); }

/* the screen: a long page of the studio's own live websites, composed like a site */
async function screenCanvas(manager) {
  const W = 1024, H = 2252, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const work = (window.MC && MC.WORK || []).slice(0, 11), ver = '?v=' + (window.MC && MC.V || 1);
  const imgs = await Promise.all(work.map(w => loadImg(w.img + ver, manager)));
  const F = (w, px) => w + ' ' + px + 'px "Helvetica Neue", Helvetica, Arial, sans-serif';
  const shot = (i, x, y, w, h) => { const im = imgs[i]; if (!im) { g.fillStyle = '#1b1d22'; g.fillRect(x, y, w, h); return; } const s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s; g.drawImage(im, (im.width - sw) / 2, 0, sw, sh, x, y, w, h); };
  g.fillStyle = '#0b0c0f'; g.fillRect(0, 0, W, H);
  /* nav */
  g.fillStyle = '#f2f0ea'; g.font = F(600, 30); g.textBaseline = 'middle'; g.fillText('Mind Curator Studio', 56, 78);
  g.font = F(400, 22); g.fillStyle = '#9aa0aa'; ['Work', 'Process', 'Packages', 'Contact'].forEach((t, i) => g.fillText(t, 560 + i * 112, 78));
  g.fillStyle = '#23262c'; g.fillRect(56, 124, W - 112, 2);
  /* hero */
  g.fillStyle = '#f2f0ea'; g.font = F(300, 104); g.fillText('Websites', 52, 250); g.fillText('people', 52, 362); g.fillText('remember.', 52, 474);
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
  g.fillStyle = '#9aa0aa'; g.font = F(400, 22); g.fillText('8 steps  \u00b7  4 documents  \u00b7  domain in your name', 56, 2222);
  return cv;
}

export async function buildStudio(env, manager, mats) {
  const g = new THREE.Group(); g.position.set(SITE.STUDIO.x, 0, SITE.STUDIO.z);
  const granite = mats.granite;
  /* dark weathered metal plate, scanned: the joints and the change of sheen from plate to plate are in the photograph */
  const black = env.pbr('metal_plate_02', 5, { envMapIntensity: 1.15, map: env.tex('metal_plate_02_grey_diff.jpg', true, 5) }); black.color.set(0x6f7178);

  /* ---- plinth with three long steps ---- */
  const PL = 0.6, plinth = [];
  { const a = boxM(84, PL - 0.15, 82); a.translate(0, 0.15 + (PL - 0.15) / 2, -3); plinth.push(a);
    for (let i = 0; i < 2; i++) { const st = boxM(84 + (i + 1) * 0.9, 0.15 * (2 - i), 0.45); st.translate(0, 0.15 + 0.15 * (2 - i) / 2, 38 + 0.225 + i * 0.45); plinth.push(st); } }
  const pm = new THREE.Mesh(mergeGeometries(plinth, false), granite); pm.receiveShadow = true; pm.castShadow = true; g.add(pm);

  const B = new THREE.Group(); B.position.y = PL; g.add(B);
  /* ---- the black crystals ---- */
  const parts = [
    /* podium */      [[-24, 0, 18], [24, 0, 18], [26, 0, -17], [-26, 0, -17], [-20, 11, 13.5], [20, 11, 13.5], [21, 11, -13], [-21, 11, -13]],
    /* west blade */  [[-15, 11, 12], [-15, 11, -12], [-29, 11, 1], [-15, 59, 11.6], [-15, 59, -11], [-35, 46, 0], [-13, 74, -1]],
    /* crown */       [[-15, 59, 11.6], [7, 59, 11.6], [-15, 59, -11], [7, 59, -11], [-13, 74, -1], [9, 65, -3]],
    /* east blade */  [[12.5, 11, 11], [12.5, 11, -12], [25, 11, -1], [32, 38, -3], [12.5, 60, 10], [12.5, 60, -11], [22, 68, -4]],
    /* back spur */   [[-12, 11, -12], [10, 11, -12], [0, 11, -23], [-10, 56, -11.5], [9, 58, -11.5], [2, 66, -17]]
  ];
  const cm = new THREE.Mesh(mergeGeometries(parts.map(crystal), false), black); cm.castShadow = true; cm.receiveShadow = true; B.add(cm);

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
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0.8, roughness: 0.16, metalness: 0, envMapIntensity: 0.6 });
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(21, 45, 1.4), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.3, metalness: 0.9 })); bezel.position.set(-4, 36, 10.7); bezel.castShadow = true; B.add(bezel);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(20, 44), screenMat); screen.position.set(-4, 36, 11.42); B.add(screen);

  /* ---- entrance portal and the name ---- */
  {
    const portal = new THREE.Mesh(planarUV(new THREE.BoxGeometry(14, 4.9, 5).toNonIndexed(), 1), black); portal.position.set(3, 2.45, 17); portal.castShadow = true; B.add(portal);
    const N = 1024, cc = document.createElement('canvas'); cc.width = N; cc.height = 320; const c = cc.getContext('2d');
    const gr = c.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, '#ffe2b8'); gr.addColorStop(0.55, '#c98f52'); gr.addColorStop(1, '#3a2613'); c.fillStyle = gr; c.fillRect(0, 0, N, 320);
    c.fillStyle = 'rgba(255,244,222,0.9)'; for (let i = 0; i < 9; i++) c.fillRect(40 + i * 112, 26, 60, 7);
    c.fillStyle = '#060607'; for (let i = 0; i <= 8; i++) c.fillRect(i * 128 - 4, 0, 8, 320); c.fillRect(0, 0, N, 8); c.fillRect(0, 96, N, 5);
    const t = new THREE.CanvasTexture(cc); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso;
    const door = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 3.9), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.7, roughness: 0.08, metalness: 0 })); door.position.set(3, 2.1, 19.52); B.add(door);
    const sc = document.createElement('canvas'); sc.width = 2048; sc.height = 200; const s2 = sc.getContext('2d');
    s2.fillStyle = '#fff'; s2.font = '300 132px "Helvetica Neue", Helvetica, Arial, sans-serif'; s2.textBaseline = 'middle'; s2.textAlign = 'center'; s2.fillText('Mind Curator Studio', 1024, 104);
    const tt = new THREE.CanvasTexture(sc); tt.anisotropy = env.aniso;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(17, 1.66), new THREE.MeshBasicMaterial({ map: tt, transparent: true, color: new THREE.Color(1.5, 1.5, 1.5), depthWrite: false }));
    sign.position.set(2, 7.9, 14.95); sign.rotation.x = -Math.atan2(4.5, 11); B.add(sign);
  }

  let k = 0;
  function wake(on, dt) { k += ((on ? 1 : 0) - k) * Math.min(1, dt * 2.2); screenMat.emissiveIntensity = 0.8 + 0.75 * k; }
  return { group: g, wake, screenCenter: V(SITE.STUDIO.x - 4, PL + 36, SITE.STUDIO.z + 11.4), height: PL + 74 };
}
