/* Mind Curator World — the gym on the roof of the Residences (the glazed room js/flats.js builds, same local metres).
   Everything in it is made here: three treadmills looking out through the glass, a rack of dumbbells under a wall of
   mirror, two benches, mats, kettlebells, a water cooler, towels. What moves (the belts, the screens, the dumbbells a
   hand takes) is its own mesh; the rest goes into the building's kit. Who uses it, and how: js/npc/at/gym.js. */
import * as THREE from 'three';
import { GY } from '../flats.js?v=221roadclear1';

const PI = Math.PI;
/* where things stand (local metres; y from the gym floor) */
export const GYM = {
  mills: [[7.95, 1.15], [7.95, 2.55], [7.95, 3.95]],          /* the middle of each belt; they face +x */
  rack: { x: 5.6, z: GY.z0 + 0.5, w: 2.2 },                    /* against the back wall, under the mirror */
  lift: [[5.0, GY.z0 + 1.75], [6.3, GY.z0 + 1.75]],            /* where one stands to lift, facing the mirror (-z) */
  bench: [4.0, GY.z0 + 2.0], bench2: [7.9, GY.z0 + 1.9],
  mats: [[3.75, 3.6], [4.75, 3.6], [5.75, 3.6]],               /* laid along z, heads to +z */
  cooler: [3.05, GY.z0 + 0.5],
  belt: { len: 1.36, w: 0.46, y: 0.178 }
};

export function gymMats({ std }) { return {
  gBody: std({ color: 0x1b1c1f, roughness: 0.45, metalness: 0.35 }), gSilver: std({ color: 0xb4b8bc, roughness: 0.32, metalness: 0.9 }), gGrip: std({ color: 0x0d0d0e, roughness: 0.9 }),
  gPad: std({ color: 0x18181a, roughness: 0.62 }), gIron: std({ color: 0x26282b, roughness: 0.55, metalness: 0.7 }), gChrome: std({ color: 0xd4d7da, roughness: 0.16, metalness: 1 }),
  gMatA: std({ color: 0x3f5f73, roughness: 0.95 }), gMatB: std({ color: 0x6b4a58, roughness: 0.95 }), gMatC: std({ color: 0x4d6650, roughness: 0.95 }),
  gWhite: std({ color: 0xeceae5, roughness: 0.4 }), gBottle: std({ color: 0x9fc4dc, roughness: 0.08, transparent: true, opacity: 0.5 }), gTowel: std({ color: 0xe9e6df, roughness: 1 }),
  gMirror: std({ color: 0x9aa1a6, metalness: 1, roughness: 0.08, envMapIntensity: 0.55 }), gAccent: std({ color: 0xc2452f, roughness: 0.5 })
}; }

const rubber = (() => { let t = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#17181a'; g.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 64; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.22)'; g.fillRect(i * 4, 0, 2, 64); } for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.02 + Math.random() * 0.04) + ')'; g.fillRect(Math.random() * 256, Math.random() * 64, 1.5, 1.5); }
  g.fillStyle = 'rgba(235,235,230,0.5)'; g.fillRect(6, 26, 22, 12);   /* the maker's mark on the belt: it is what shows the belt is moving */
  t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }; })();

/* K: the building's kit (materials from gymMats and the room's own); G: the group; returns what moves */
export function buildGym(env, K, G, M) {
  const y0 = GY.y, V = (x, y, z) => new THREE.Vector3(x, y0 + y, z), own = [];
  const bx = (k, w, h, d, x, y, z) => K.box(k, w, h, d, x, y0 + y, z), rb = (k, w, h, d, x, y, z, r) => K.rbox(k, w, h, d, x, y0 + y, z, r), bar = (k, a, b, t, t2) => K.bar(k, V(...a), V(...b), t, t2);
  /* a cylinder lying along x or z */
  const cy = (k, r0, r1, h, x, y, z, ax, sg = 16) => { const c = new THREE.CylinderGeometry(r0, r1, h, sg); if (ax === 'x') c.rotateZ(PI / 2); else if (ax === 'z') c.rotateX(PI / 2); c.translate(x, y0 + y, z); return K.add(k, c); };

  /* ---------- the treadmills ---------- */
  const mills = GYM.mills.map(([x, z], i) => { const B = GYM.belt;
    for (const s of [-1, 1]) { rb('gBody', 1.74, 0.1, 0.085, x + 0.06, 0.125, z + s * 0.305, 0.02); bx('gGrip', 1.2, 0.006, 0.07, x - 0.05, 0.178, z + s * 0.305); cy('gGrip', 0.03, 0.036, 0.03, x - 0.74, 0.015, z + s * 0.3); cy('gGrip', 0.03, 0.036, 0.03, x + 0.8, 0.015, z + s * 0.3); }
    bx('gIron', 1.5, 0.05, 0.5, x, 0.14, z); cy('gIron', 0.035, 0.035, 0.5, x - 0.7, 0.14, z, 'z'); rb('gBody', 0.16, 0.07, 0.7, x - 0.8, 0.11, z, 0.02);
    rb('gBody', 0.46, 0.2, 0.72, x + 0.78, 0.2, z, 0.06); bx('gSilver', 0.3, 0.004, 0.5, x + 0.78, 0.302, z);                                            /* the motor hood */
    for (const s of [-1, 1]) { bar('gSilver', [x + 0.72, 0.24, z + s * 0.335], [x + 0.93, 1.2, z + s * 0.335], 0.05, 0.075);                             /* the uprights */
      bar('gGrip', [x + 0.9, 1.1, z + s * 0.335], [x + 0.42, 1.0, z + s * 0.335], 0.038); bar('gSilver', [x + 0.93, 1.16, z + s * 0.335], [x + 0.86, 1.08, z + s * 0.335], 0.05); }
    bar('gBody', [x + 0.9, 1.1, z - 0.36], [x + 0.9, 1.1, z + 0.36], 0.07, 0.06); bar('gGrip', [x + 0.84, 1.13, z - 0.2], [x + 0.84, 1.13, z + 0.2], 0.03);
    bar('gBody', [x + 0.9, 1.14, z], [x + 1.0, 1.44, z], 0.66, 0.045); bx('gAccent', 0.03, 0.018, 0.05, x + 0.87, 1.16, z);                              /* the console, and its stop key */
    /* the belt: its own mesh, so its pattern can run */
    const tex = rubber().clone(); tex.needsUpdate = true; tex.repeat.set(3, 1); const bm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }); own.push(bm, tex);
    const belt = new THREE.Mesh(new THREE.PlaneGeometry(B.len, B.w), bm); belt.rotation.x = -PI / 2; belt.position.set(x - 0.02, y0 + B.y, z); belt.userData.ghost = true; G.add(belt);
    /* the screen */
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const st = new THREE.CanvasTexture(c); st.colorSpace = THREE.SRGBColorSpace; const sm = new THREE.MeshBasicMaterial({ map: st }); own.push(sm, st);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.22), sm); scr.position.set(x + 0.925, y0 + 1.3, z); scr.rotation.set(0, -PI / 2, 0); scr.rotateX(-0.32); scr.userData.ghost = true; G.add(scr);
    const m = { i, x, z, y: y0 + B.y, v: 0, want: 0, t: 0, km: 0, user: null, shown: '',
      draw() { const s = (m.v * 3.6).toFixed(1) + '|' + Math.floor(m.t) + '|' + (m.want > 0); if (s === m.shown) return; m.shown = s; const g = c.getContext('2d'); g.fillStyle = '#06080a'; g.fillRect(0, 0, 256, 128);
        if (!(m.want > 0) && m.v < 0.05) { g.fillStyle = '#3b4650'; g.font = '500 20px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('READY', 128, 70); st.needsUpdate = true; return; }
        g.textAlign = 'left'; g.fillStyle = '#7fe0b0'; g.font = '600 46px Helvetica, Arial, sans-serif'; g.fillText((m.v * 3.6).toFixed(1), 14, 62); g.font = '500 15px Helvetica, Arial, sans-serif'; g.fillStyle = '#8a97a2'; g.fillText('km/h', 16, 84);
        const sec = Math.floor(m.t); g.fillStyle = '#e8ecef'; g.font = '600 30px Helvetica, Arial, sans-serif'; g.textAlign = 'right'; g.fillText(Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'), 242, 48); g.font = '500 15px Helvetica, Arial, sans-serif'; g.fillStyle = '#8a97a2'; g.fillText(m.km.toFixed(2) + ' km', 242, 74);
        g.fillStyle = '#1d262d'; g.fillRect(14, 100, 228, 8); g.fillStyle = '#7fe0b0'; g.fillRect(14, 100, 228 * Math.min(1, m.v / 3.4), 8); st.needsUpdate = true; },
      tick(dt) { m.v += (m.want - m.v) * Math.min(1, dt * 1.6); if (m.v < 0.01 && !m.want) m.v = 0; if (m.v > 0) { tex.offset.x += m.v * dt / (B.len / 3); m.t += dt; m.km += m.v * dt / 1000; } else if (!m.user) { m.t = 0; m.km = 0; } m.draw(); } };
    m.draw(); return m; });

  /* ---------- the mirror wall and the rack of dumbbells under it ---------- */
  { const z = GY.z0 + 0.165, xm = (GY.x0 + GY.x1) / 2, w = GY.x1 - GY.x0 - 1.5; bx('gGrip', w + 0.02, 1.92, 0.006, xm + 0.45, 1.3, z - 0.004);
    /* the glass is a real mirror: the room is drawn again from behind it, small and only while the glass is in view and he is up here */
    { const RT = new THREE.WebGLRenderTarget(512, 304, { samples: 0 }); RT.texture.colorSpace = THREE.SRGBColorSpace; own.push(RT);
      const mm = new THREE.MeshBasicMaterial({ map: RT.texture, color: 0xd9dee0, toneMapped: false }); own.push(mm);
      const geo = new THREE.PlaneGeometry(w, 1.9); { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); } own.push(geo);
      const glass = new THREE.Mesh(geo, mm); glass.position.set(xm + 0.45, y0 + 1.3, z + 0.006); glass.userData.ghost = true; G.add(glass);
      const vc = new THREE.PerspectiveCamera(), P0 = new THREE.Vector3(), N = new THREE.Vector3(), cp = new THREE.Vector3(), tl = new THREE.Vector3(), R = new THREE.Matrix4(), q = new THREE.Quaternion(); let busy = false, n = 0;
      const corner = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      glass.onBeforeRender = (renderer, scene, camera) => { if (busy || !camera.isPerspectiveCamera) return; /* every second frame close to, every third from across the room */ n++; cp.setFromMatrixPosition(camera.matrixWorld); P0.setFromMatrixPosition(glass.matrixWorld); if (n % (cp.distanceTo(P0) > 6 ? 3 : 2)) return;
        P0.setFromMatrixPosition(glass.matrixWorld); N.set(0, 0, 1).applyQuaternion(glass.getWorldQuaternion(q)).normalize(); cp.setFromMatrixPosition(camera.matrixWorld);
        const dist = cp.clone().sub(P0).dot(N); if (dist <= 0.05 || dist > 14) return;
        /* the eye behind the glass, looking out through the glass itself: an off-axis view whose window is exactly the mirror */
        const eye = cp.clone().addScaledVector(N, -2 * dist); const hw = w / 2, hh = 0.95;
        corner[0].set(hw, -hh, 0).applyMatrix4(glass.matrixWorld); corner[1].set(-hw, -hh, 0).applyMatrix4(glass.matrixWorld); corner[2].set(hw, hh, 0).applyMatrix4(glass.matrixWorld);
        const vr = corner[1].clone().sub(corner[0]).normalize(), vu = corner[2].clone().sub(corner[0]).normalize(), vn = new THREE.Vector3().crossVectors(vr, vu).normalize();
        const va = corner[0].clone().sub(eye), vb = corner[1].clone().sub(eye), vcc = corner[2].clone().sub(eye), d = -va.dot(vn), near = Math.max(0.05, d), far = 40;   /* the room and the nearest roofs, not the town */
        const l = vr.dot(va) * near / d, r = vr.dot(vb) * near / d, b = vu.dot(va) * near / d, t = vu.dot(vcc) * near / d;
        vc.projectionMatrix.makePerspective(l, r, t, b, near, far); vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
        R.makeBasis(vr, vu, vn); vc.position.copy(eye); vc.quaternion.setFromRotationMatrix(R); vc.updateMatrixWorld(true);
        busy = true; glass.visible = false; const rt = renderer.getRenderTarget(), xr = renderer.xr.enabled, sh = renderer.shadowMap.autoUpdate; renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false;
        renderer.setRenderTarget(RT); renderer.state.buffers.depth.setMask(true); if (renderer.autoClear === false) renderer.clear(); renderer.render(scene, vc);
        renderer.xr.enabled = xr; renderer.shadowMap.autoUpdate = sh; renderer.setRenderTarget(rt); glass.visible = true; busy = false; }; } bx('gSilver', w + 0.06, 0.03, 0.02, xm + 0.45, 0.34, z); bx('gSilver', w + 0.06, 0.03, 0.02, xm + 0.45, 2.26, z);
    for (let i = 1; i < 4; i++) bx('gGrip', 0.006, 1.9, 0.012, xm + 0.45 - w / 2 + w * i / 4, 1.3, z); }
  const R = GYM.rack, rests = [];
  { for (const s of [-1, 1]) { bar('gIron', [R.x + s * (R.w / 2), 0, R.z - 0.22], [R.x + s * (R.w / 2), 0.95, R.z - 0.22], 0.05); bar('gIron', [R.x + s * (R.w / 2), 0.02, R.z - 0.24], [R.x + s * (R.w / 2), 0.02, R.z + 0.26], 0.05, 0.04); bar('gIron', [R.x + s * (R.w / 2), 0.36, R.z + 0.18], [R.x + s * (R.w / 2), 0.36, R.z - 0.22], 0.04); bar('gIron', [R.x + s * (R.w / 2), 0.78, R.z + 0.1], [R.x + s * (R.w / 2), 0.78, R.z - 0.22], 0.04); }
    /* two shelves of two rails each, tipped a little to the front */
    for (const [y, zf] of [[0.4, 0.14], [0.82, 0.06]]) for (const dz of [-0.1, 0.1]) bar('gIron', [R.x - R.w / 2, y - (dz > 0 ? 0.03 : 0), R.z + zf + dz - 0.1], [R.x + R.w / 2, y - (dz > 0 ? 0.03 : 0), R.z + zf + dz - 0.1], 0.035);
    /* the dumbbells: hexagonal heads, a knurled bar; five pairs to a shelf, the heaviest below */
    const bell = (x, y, z, r, len, k) => { cy('gChrome', 0.014, 0.014, len, x, y, z, 'z', 10); for (const s of [-1, 1]) { cy(k, r, r, r * 1.15, x, y, z + s * (len / 2 - r * 0.2), 'z', 6); } };
    for (let row = 0; row < 2; row++) for (let i = 0; i < 10; i++) { const pair = Math.floor(i / 2), size = row ? pair : pair + 5, r = 0.04 + size * 0.0052, x = R.x - R.w / 2 + 0.16 + i * ((R.w - 0.32) / 9), y = (row ? 0.82 : 0.4) + r * 0.87 + 0.004, z = R.z + (row ? 0.06 : 0.14) - 0.1;
      /* two pairs of the upper shelf are the ones a hand can take: they are their own meshes (below) */
      if (row && (pair === 1 || pair === 3)) { rests.push({ x, y: y0 + y, z, r, pair }); continue; } bell(x, y, z, r, 0.19 + r * 1.2, 'gIron'); }
  }
  /* the ones that are taken: a pair for whoever lifts at each of the two places */
  const dgeo = (r) => { const len = 0.19 + r * 1.2, parts = [new THREE.CylinderGeometry(0.014, 0.014, len, 10)]; for (const s of [-1, 1]) { const h = new THREE.CylinderGeometry(r, r, r * 1.15, 6); h.translate(0, s * (len / 2 - r * 0.2), 0); parts.push(h); }
    const pos = [], nor = []; for (const g of parts) { const n = g.toNonIndexed(); pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); g.dispose(); n.dispose(); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return o; };
  const pairs = [0, 1].map((p) => { const rs = rests.filter((q) => q.pair === (p ? 3 : 1)), g = dgeo(rs[0].r); return rs.map((q) => { const m = new THREE.Mesh(g, M.gIron); m.userData.ghost = true; G.add(m); const d = { m, rest: q, r: q.r, home() { m.position.set(q.x, q.y, q.z); m.rotation.set(PI / 2, 0, 0); } }; d.home(); return d; }); });

  /* ---------- benches ---------- */
  { const [x, z] = GYM.bench; rb('gPad', 0.3, 0.075, 1.2, x, 0.445, z, 0.03); bar('gIron', [x, 0.39, z - 0.5], [x, 0.39, z + 0.5], 0.06, 0.05); for (const s of [-1, 1]) { bar('gIron', [x, 0.39, z + s * 0.45], [x, 0.03, z + s * 0.45], 0.05); bar('gIron', [x - 0.22, 0.025, z + s * 0.45], [x + 0.22, 0.025, z + s * 0.45], 0.05, 0.04); } }
  { const [x, z] = GYM.bench2; rb('gPad', 0.3, 0.075, 0.42, x, 0.445, z + 0.42, 0.03); bar('gPad', [x, 0.46, z + 0.18], [x, 1.02, z - 0.5], 0.3, 0.075); bar('gIron', [x, 0.36, z - 0.52], [x, 0.36, z + 0.6], 0.06, 0.05); bar('gIron', [x, 0.36, z - 0.3], [x, 0.78, z - 0.3], 0.04);
    for (const s of [-1, 1]) { bar('gIron', [x, 0.36, z + s * 0.52], [x, 0.03, z + s * 0.52], 0.05); bar('gIron', [x - 0.24, 0.025, z + s * 0.52], [x + 0.24, 0.025, z + s * 0.52], 0.05, 0.04); } }
  /* kettlebells in the corner by the glass */
  for (const [i, r] of [[0, 0.085], [1, 0.1], [2, 0.115]]) { const x = 8.85, z = GY.z0 + 0.5 + i * 0.36; const s = new THREE.SphereGeometry(r, 18, 12); s.scale(1, 0.92, 1); s.translate(x, y0 + r * 0.9, z); K.add('gIron', s); const t = new THREE.TorusGeometry(r * 0.62, 0.015, 8, 18); t.translate(x, y0 + r * 1.9, z); K.add('gIron', t); bx('gAccent', 0.004, 0.03, r, x - r * 0.98, r * 0.9, z); }

  /* ---------- mats: three laid out, two rolled in a rack by the glass ---------- */
  GYM.mats.forEach(([x, z], i) => rb(['gMatA', 'gMatB', 'gMatC'][i], 0.62, 0.012, 1.8, x, 0.036, z, 0.005));
  { const x = 3.05, z = 4.55; for (const s of [-1, 1]) bar('gIron', [x + s * 0.3, 0, z], [x + s * 0.3, 0.5, z], 0.03); bar('gIron', [x - 0.3, 0.2, z], [x + 0.3, 0.2, z], 0.03); cy('gMatB', 0.075, 0.075, 0.62, x, 0.29, z, 'x', 20); cy('gMatA', 0.075, 0.075, 0.62, x, 0.105, z + 0.1, 'x', 20); }

  /* ---------- the water cooler, a shelf of towels beside it ---------- */
  { const [x, z] = GYM.cooler; rb('gWhite', 0.32, 1.0, 0.32, x, 0.5, z, 0.025); bx('gGrip', 0.2, 0.2, 0.012, x, 0.72, z + 0.156); bx('gSilver', 0.22, 0.012, 0.09, x, 0.62, z + 0.2); for (const [s, k] of [[-1, 'gAccent'], [1, 'gMatA']]) { cy('gWhite', 0.012, 0.012, 0.05, x + s * 0.045, 0.79, z + 0.175, 'z', 8); bx(k, 0.03, 0.012, 0.035, x + s * 0.045, 0.81, z + 0.2); }
    K.cyl('gWhite', 0.075, 0.11, 0.05, x, y0 + 1.025, z, 18); K.cyl('gBottle', 0.135, 0.135, 0.34, x, y0 + 1.25, z, 22); K.cyl('gBottle', 0.1, 0.135, 0.05, x, y0 + 1.445, z, 22); K.cyl('gBottle', 0.04, 0.085, 0.045, x, y0 + 1.07, z, 16);
    K.cyl('gWhite', 0.04, 0.04, 0.3, x + 0.2, y0 + 0.8, z + 0.06, 14);                                                                                        /* the tube of cups on its side */
    const sx = x + 0.75; bx('gIron', 0.62, 0.03, 0.34, sx, 0.5, z); bx('gIron', 0.62, 0.03, 0.34, sx, 0.9, z); for (const s of [-1, 1]) bar('gIron', [sx + s * 0.3, 0, z], [sx + s * 0.3, 0.92, z], 0.03, 0.32);
    for (const [dx, yy, n] of [[-0.14, 0.515, 3], [0.14, 0.515, 2], [-0.14, 0.915, 2]]) for (let i = 0; i < n; i++) rb('gTowel', 0.24, 0.05, 0.3, sx + dx, yy + 0.025 + i * 0.052, z, 0.018); }

  return { mills, pairs, tick(dt) { for (const m of mills) m.tick(dt); }, dispose() { for (const o of own) o.dispose(); pairs.forEach((p) => p[0].m.geometry.dispose()); } };
}
