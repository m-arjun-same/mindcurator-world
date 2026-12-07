/* Mind Curator World — the Studio: a faceted black monolith on a granite plinth, one face a screen of live work.
   Every black volume is a convex crystal cut from a handful of points, so the planes stay large and clean. */
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { merge as mergeGeometries } from './env.js';
import { SITE, boxM } from './city.js';
import { solids } from './solids.js';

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
    /* west blade */  [[-15, 11, 12], [-15, 11, -12], [-29, 11, 1], [-15, 59, 11.6], [-15, 59, -11], [-35, 46, 0], [-13, 74, -1]],
    /* crown */       [[-15, 59, 11.6], [7, 59, 11.6], [-15, 59, -11], [7, 59, -11], [-13, 74, -1], [9, 65, -3]],
    /* east blade */  [[12.5, 11, 11], [12.5, 11, -12], [25, 11, -1], [32, 38, -3], [12.5, 60, 10], [12.5, 60, -11], [22, 68, -4]],
    /* back spur */   [[-12, 11, -12], [10, 11, -12], [0, 11, -23], [-10, 56, -11.5], [9, 58, -11.5], [2, 66, -17]]
  ];
  /* the podium is cut by hand, because its front face has the doorway in it: x -3.3..9.3, 4.2 m high */
  const DX0 = -3.3, DX1 = 9.3, DH = 4.2;
  const podium = (() => { const pos = [], ctr = V(0, 5.5, 0), n = V(), e1 = V(), e2 = V();
    const quad = (a, b, c, d) => { n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)); const out = n.dot(V().addVectors(a, c).multiplyScalar(0.5).sub(ctr)) > 0; for (const q of out ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) pos.push(q.x, q.y, q.z); };
    const A = V(-24, 0, 18), Bq = V(24, 0, 18), C = V(26, 0, -17), D = V(-26, 0, -17), E = V(-20, 11, 13.5), F = V(20, 11, 13.5), Gq = V(21, 11, -13), H = V(-21, 11, -13);
    const fr = (x, y) => V(x, y, 18 - y * 4.5 / 11), xl = -(24 - DH * 4 / 11), xr = 24 - DH * 4 / 11;
    quad(A, fr(DX0, 0), fr(DX0, DH), fr(xl, DH)); quad(fr(DX1, 0), Bq, fr(xr, DH), fr(DX1, DH)); quad(fr(xl, DH), fr(xr, DH), F, E);
    quad(Bq, C, Gq, F); quad(C, D, H, Gq); quad(D, A, E, H); quad(E, F, Gq, H);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return planarUV(g, 1); })();
  const cm = new THREE.Mesh(mergeGeometries(parts.map(crystal).concat([podium]), false), black); cm.castShadow = true; cm.receiveShadow = true; B.add(cm);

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
  let leaves;
  {
    /* the portal is a shell: two side walls and a roof, open through to the lobby inside the podium */
    const shell = []; const sb = (w, h, d, x, y, z) => { const q = planarUV(new THREE.BoxGeometry(w, h, d).toNonIndexed(), 1); q.translate(x, y, z); shell.push(q); };
    sb(0.7, DH, 6, DX0 - 0.35, DH / 2, 16.5); sb(0.7, DH, 6, DX1 + 0.35, DH / 2, 16.5); sb(14, 0.7, 6, 3, DH + 0.35, 16.5);
    const portal = new THREE.Mesh(mergeGeometries(shell, false), black); portal.castShadow = true; portal.receiveShadow = true; B.add(portal);
    const strips = []; for (const x of [0.2, 5.8]) { const q = boxM(0.12, 0.02, 5.2); q.translate(x, DH - 0.012, 16.6); strips.push(q); }
    B.add(new THREE.Mesh(mergeGeometries(strips, false), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.9, 1.5) })));
    const N = 1024, cc = document.createElement('canvas'); cc.width = N; cc.height = 320; const c = cc.getContext('2d');
    const gr = c.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, '#ffe2b8'); gr.addColorStop(0.55, '#c98f52'); gr.addColorStop(1, '#3a2613'); c.fillStyle = gr; c.fillRect(0, 0, N, 320);
    c.fillStyle = 'rgba(255,244,222,0.9)'; for (let i = 0; i < 9; i++) c.fillRect(40 + i * 112, 26, 60, 7);
    c.fillStyle = '#060607'; for (let i = 0; i <= 8; i++) c.fillRect(i * 128 - 4, 0, 8, 320); c.fillRect(0, 0, N, 8); c.fillRect(0, 96, N, 5);
    const t = new THREE.CanvasTexture(cc); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso;
    /* the glazed front: fixed lights either side, two leaves in the middle that slide apart */
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.7, roughness: 0.08, metalness: 0 });
    const clear = new THREE.MeshStandardMaterial({ color: 0xcfe0e6, metalness: 0.9, roughness: 0.04, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.BackSide, envMapIntensity: 1.2 });
    const frameM = new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: 0.35, metalness: 0.9 });
    const pane = (u0, u1, z) => { const w = (u1 - u0) * 12.6, pg = new THREE.PlaneGeometry(w, DH), uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + uv.getX(i) * (u1 - u0));
      const grp = new THREE.Group(); grp.position.set(3 - 6.3 + (u0 + u1) / 2 * 12.6, DH / 2, z); grp.add(new THREE.Mesh(pg, doorMat), new THREE.Mesh(new THREE.PlaneGeometry(w, DH), clear));
      const fr = []; for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) { const q = boxM(0.06, DH, 0.07); q.translate(x, 0, -0.04); fr.push(q); } for (const y of [-DH / 2 + 0.04, DH / 2 - 0.04, DH / 2 - 1.26]) { const q = boxM(w, 0.06, 0.07); q.translate(0, y, -0.04); fr.push(q); }
      grp.add(new THREE.Mesh(mergeGeometries(fr, false), frameM)); B.add(grp); return grp; };
    pane(0, 0.375, 19.52); pane(0.625, 1, 19.52);
    leaves = [pane(0.375, 0.5, 19.44), pane(0.5, 0.625, 19.44)];
    const sc = document.createElement('canvas'); sc.width = 2048; sc.height = 200; const s2 = sc.getContext('2d');
    s2.fillStyle = '#fff'; s2.font = '300 132px "Helvetica Neue", Helvetica, Arial, sans-serif'; s2.textBaseline = 'middle'; s2.textAlign = 'center'; s2.fillText('Mind Curator Studio', 1024, 104);
    const tt = new THREE.CanvasTexture(sc); tt.anisotropy = env.aniso;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(17, 1.66), new THREE.MeshBasicMaterial({ map: tt, transparent: true, color: new THREE.Color(1.5, 1.5, 1.5), depthWrite: false }));
    sign.position.set(2, 7.9, 14.95); sign.rotation.x = -Math.atan2(4.5, 11); B.add(sign);
  }

  /* ---- what a person cannot walk through (world metres) ---- */
  const ox = SITE.STUDIO.x, oz = SITE.STUDIO.z, wseg = (x0, z0, x1, z1, th) => solids.seg(ox + x0, oz + z0, ox + x1, oz + z1, th);
  wseg(-24, 18, -4, 18, 0.5); wseg(10, 18, 24, 18, 0.5); wseg(24, 18, 26, -17, 0.5); wseg(26, -17, -26, -17, 0.5); wseg(-26, -17, -24, 18, 0.5);
  wseg(DX0 - 0.35, 13.2, DX0 - 0.35, 19.5, 0.35); wseg(DX1 + 0.35, 13.2, DX1 + 0.35, 19.5, 0.35);
  wseg(DX0, 19.5, 1.42, 19.5, 0.08); wseg(4.58, 19.5, DX1, 19.5, 0.08);
  const gate = wseg(1.42, 19.5, 4.58, 19.5, 0.08);
  /* the lobby's own lamps: made once and left dark, so switching them on never recompiles a shader */
  const lamps = env.q.tier > 0 ? [[-6.5, 5.4, 1], [6.5, 5.4, 1]].map((p) => { const l = new THREE.PointLight(0xffe6c8, 0, 30, 1.6); l.position.set(p[0], p[1], p[2]); B.add(l); return l; }) : [];
  let open = 0, inner = null, loading = null, want = false;
  /* the doors: slide apart while `on`, and the doorway is passable once they are most of the way open */
  function door(on, dt) { open += ((on && inner ? 1 : 0) - open) * Math.min(1, dt * 3.2); const e = open * open * (3 - 2 * open); leaves[0].position.x = 3 - 0.7875 - e * 1.5; leaves[1].position.x = 3 + 0.7875 + e * 1.5; gate.off = open > 0.6;
    for (const l of lamps) l.intensity = inner ? 45 * Math.min(1, open * 2 + (lit ? 1 : 0)) : 0; }
  let lit = false;
  /* the lobby is built when someone on foot comes near, and thrown away when they have gone */
  function interior(on) { want = on;
    if (on && !inner && !loading) loading = import('./interior-studio.js?v=' + (window.MC && MC.V || 1)).then((m) => m.buildInterior(env, manager, { black, granite, DX0, DX1, DH, ox, oz })).then((it) => { loading = null; if (!want) { it.dispose(); return; } inner = it; B.add(it.group); }).catch((e) => { loading = null; console.error(e); });
    if (!on && inner) { B.remove(inner.group); inner.dispose(); inner = null; } }
  /* 0 outside; otherwise the clear height overhead at this spot (the doorway passage or the lobby) */
  function roof(x, z) { const lx = x - ox, lz = z - oz; if (lx > DX0 && lx < DX1 && lz > 13.2 && lz < 19.5) return DH; if (Math.abs(lx) < 14 && lz > -12 && lz <= 13.2) return 6.5; return 0; }
  const doorAt = { x: ox + 3, z: oz + 19.5 };

  let k = 0;
  function wake(on, dt) { k += ((on ? 1 : 0) - k) * Math.min(1, dt * 2.2); screenMat.emissiveIntensity = 0.8 + 0.75 * k; }
  return { group: g, wake, door, interior, roof, doorAt, floor: PL, get ready() { return !!inner; }, set lit(v) { lit = v; }, screenCenter: V(SITE.STUDIO.x - 4, PL + 36, SITE.STUDIO.z + 11.4), height: PL + 74 };
}
