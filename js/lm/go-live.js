/* Mind Curator World — Go-Live: a white sculptural tower. Layered planted terraces rise from a flowing podium, broad white ribbons
   sweep up around them and gather into a rocket at the top. Stands on a round launch plaza. Built to the approved concept (mcw3-go-live). */
import { THREE, TAU, V, boxM, metreUV, kit, plaque, workScreen, letters, leafBlob, tree, bench, lamp, rnd } from '../kit.js';

/* one strip of a ribbon: a flattened tube that follows path(s) -> { c, B, N, k, hw, th } */
function stripGeometry(path, off, NT, NP) {
  const pos = [], uv = [], idx = [], se = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.6); let arc = 0, last = null;
  for (let i = 0; i <= NT; i++) {
    const p = path(i / NT), c = p.c.clone().addScaledVector(p.B, off * p.k);
    if (last) arc += c.distanceTo(last); last = c;
    for (let j = 0; j <= NP; j++) { const ph = TAU * j / NP, a = p.hw * se(Math.cos(ph)), b = p.th * se(Math.sin(ph));
      pos.push(c.x + p.B.x * a + p.N.x * b, c.y + p.B.y * a + p.N.y * b, c.z + p.B.z * a + p.N.z * b); uv.push(arc, j / NP * 4); }
  }
  for (let i = 0; i < NT; i++) for (let j = 0; j < NP; j++) { const a = i * (NP + 1) + j, c = a + NP + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
const smooth = (pts, n) => new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1]))).getPoints(n).map(p => [Math.max(0.001, p.x), p.y]);

export const plot = { w: 74, d: 74 };
export default async function ({ env, manager, M }, G) {
  /* smooth white concrete: the plaster's fine grain without its blotchy occlusion map */
  const wh = M.white.clone(); wh.aoMap = null; wh.color.set(0xf8f7f3); wh.normalScale = new THREE.Vector2(0.25, 0.25); wh.side = THREE.DoubleSide; wh.envMapIntensity = 0.9;
  /* glazing with a warm lit interior behind it */
  const gw = M.glassC.clone(); gw.color.set(0x5c6168); gw.emissive = new THREE.Color(0xffb26a); gw.emissiveIntensity = 0.5;
  M = Object.assign({}, M, { wh, gw });
  const K = kit(M), Y = 0.3, up = V(0, 1, 0);

  /* ---------- the launch plaza ---------- */
  K.add('granite', new THREE.CylinderGeometry(36.4, 36.9, Y, 96).translate(0, Y / 2, 0));
  const ring = (k, r0, r1, y) => { const g = new THREE.RingGeometry(r0, r1, 96, 1); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); K.add(k, metreUV(g)); };
  ring('granite', 35.6, 36.2, Y + 0.022); ring('granite', 29.4, 32.2, Y + 0.022); ring('granite', 32.2, 32.5, Y + 0.03);
  for (let i = 0; i < 48; i++) { const a = (i + 0.5) / 48 * TAU, c = Math.cos(a), s = Math.sin(a);
    K.bar(i % 2 ? 'granite' : 'lit', V(c * 32.7, Y + 0.012, s * 32.7), V(c * 35.5, Y + 0.012, s * 35.5), i % 2 ? 0.4 : 0.09, 0.05); }
  /* chevrons set in the paving in front of the entrance */
  for (let k = 0; k < 3; k++) for (const sx of [-1, 1]) K.bar('granite', V(0, Y + 0.025, 35.6 - k * 1.0), V(sx * (5.5 - k * 1.2), Y + 0.025, 32.8 - k * 0.2), 0.36, 0.05);
  /* round planters with trees, benches, lamps, flagpoles, an info totem */
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU, r = 34.3, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) < 10 && z > 0) continue;
    K.add('wh', new THREE.CylinderGeometry(1.6, 1.45, 0.55, 32, 1, true).translate(x, Y + 0.275, z)); K.add('wh', metreUV(new THREE.RingGeometry(1.36, 1.6, 32).rotateX(-Math.PI / 2).translate(x, Y + 0.55, z)));
    K.add('black', new THREE.CylinderGeometry(1.36, 1.36, 0.04, 24).translate(x, Y + 0.5, z));
    for (let j = 0; j < 6; j++) { const b = j / 6 * TAU; K.add('leaf', leafBlob(x + Math.cos(b) * 0.85, Y + 0.72, z + Math.sin(b) * 0.85, 0.42, 0.3, 0.42, 16, i * 20 + j, 0.2)); }
    tree(K, x, Y + 0.5, z, 5.6 + (i % 3) * 0.7, 90 + i); }
  for (const sx of [-1, 1]) { bench(K, sx * 8.6, Y, 34.2, 2.4, sx * 0.25); lamp(K, sx * 16.5, Y, 31.2, 6, sx > 0 ? Math.PI : 0);
    for (let i = 0; i < 4; i++) { const a = sx * (0.36 + i * 0.05), x = Math.sin(a) * 35.4, z = Math.cos(a) * 35.4; K.cyl('alu', 0.05, 0.075, 9.5, x, Y + 4.75, z, 12); K.add('alu', new THREE.SphereGeometry(0.1, 10, 8).translate(x, Y + 9.55, z));
      const f = boxM(1.5, 0.95, 0.025); f.rotateY(0.35 * sx + i * 0.12); f.translate(x + 0.78, Y + 8.9, z + 0.2 * sx); K.add('wh', f); } }
  { const tx = 7.2, tz = 33.6, ry = 0.2; const m = new THREE.Matrix4().makeRotationY(ry).setPosition(tx, Y, tz), b = metreUV(new THREE.BoxGeometry(1.7, 3.4, 0.28)); b.translate(0, 1.7, 0); b.applyMatrix4(m); K.add('black', b);
    const s = await workScreen(env, manager, 5, 1.46, 2.5, { px: 512 }); s.position.set(tx + Math.sin(ry) * 0.15, Y + 1.95, tz + Math.cos(ry) * 0.15); s.rotation.y = ry; G.add(s); }

  /* ---------- the podium: a low flowing white roof over a glazed arcade ---------- */
  const RP = 30, RG = 26.3;                              /* rim and glass-line radius */
  K.add('wh', lathe(smooth([[9, 11.6], [14, 10.9], [19, 9.9], [24, 8.6], [27.4, 7.4], [29.2, 6.8]], 24).concat(smooth([[29.2, 6.8], [29.85, 6.4], [30, 6.0], [29.8, 5.6], [29.2, 5.35]], 10).slice(1), [[27.4, 5.3], [RG - 0.1, 5.3]]), 120));
  K.add('gw', new THREE.CylinderGeometry(RG, RG, 5.05, 120, 1, true).translate(0, Y + 2.52, 0));
  K.add('black', new THREE.CylinderGeometry(RG + 0.06, RG + 0.06, 0.22, 120, 1, true).translate(0, Y + 0.11, 0)); K.add('black', new THREE.CylinderGeometry(RG + 0.06, RG + 0.06, 0.1, 120, 1, true).translate(0, Y + 3.3, 0));
  for (let i = 0; i < 96; i++) { const a = i / 96 * TAU, m = boxM(0.08, 5.0, 0.12); m.translate(0, Y + 2.5, RG + 0.04); m.rotateY(a); K.add('black', m); }
  const NB = 24, bayW = 2 * 28.3 * Math.tan(Math.PI / NB);
  for (let i = 0; i < NB; i++) { const sh = new THREE.Shape(), hw = bayW / 2 + 0.02, top = 5.2 - Y; sh.moveTo(-0.5, 0); sh.lineTo(0.5, 0); sh.lineTo(0.55, 1.0); sh.bezierCurveTo(0.7, 3.6, 1.9, top - 0.25, hw, top - 0.2); sh.lineTo(hw, top + 0.3); sh.lineTo(-hw, top + 0.3); sh.lineTo(-hw, top - 0.2); sh.bezierCurveTo(-1.9, top - 0.25, -0.7, 3.6, -0.55, 1.0); sh.closePath();
    const g = metreUV(new THREE.ExtrudeGeometry(sh, { depth: 1.3, bevelEnabled: false, curveSegments: 12 })); g.translate(0, Y, 27.5); g.rotateY((i + 0.5) / NB * TAU); K.add('wh', g); }
  for (let i = 0; i < NB; i++) { const a = i / NB * TAU; K.add('lit', new THREE.CylinderGeometry(0.16, 0.16, 0.04, 12).translate(Math.sin(a) * 27.8, 5.27, Math.cos(a) * 27.8)); }
  /* the entrance in the front bay, a work screen in the bay to its right, the name standing on the rim to the left */
  K.box('black', 4.2, 3.1, 0.14, 0, Y + 1.55, RG + 0.1); K.box('gw', 3.9, 2.85, 0.04, 0, Y + 1.5, RG + 0.2); for (const x of [-1.95, 0, 1.95]) K.box('alu', 0.07, 2.9, 0.1, x, Y + 1.47, RG + 0.22);
  K.box('wh', 5.2, 0.16, 2.6, 0, Y + 3.22, RG + 1.2);
  { const a = TAU / NB, s = await workScreen(env, manager, 8, 5.0, 2.8); s.position.set(Math.sin(a) * (RG + 0.35), Y + 2.3, Math.cos(a) * (RG + 0.35)); s.rotation.y = a; G.add(s);
    const b = boxM(5.3, 3.1, 0.2); b.translate(0, Y + 2.3, RG + 0.2); b.rotateY(a); K.add('black', b); }
  { const a = -0.33, r = 28.9, s = letters(env, 'Go-Live', 11, 2.9, 0x20242a, 600); s.position.set(Math.sin(a) * r, 8.6, Math.cos(a) * r); s.rotation.y = a; G.add(s); }

  /* ---------- the terraces: white rounded slabs, wide at the foot and quickly narrower, shifting and turning as they climb;
     glazed floors set well back; planting on every deck ---------- */
  const N = 12, FH = 4.0, yF = 11.6, T = [];
  for (let i = 0; i < N; i++) { const f = i / (N - 1), R = 7.4 + 12.6 * Math.pow(1 - f, 1.55), rot = i * 0.52, oa = 2.3 + i * 0.78, om = 1.5 * (1 - f * 0.75);
    T.push({ R, y: yF + i * FH, m: new THREE.Matrix4().makeTranslation(Math.cos(oa) * om, 0, Math.sin(oa) * om).multiply(new THREE.Matrix4().makeRotationY(rot)).multiply(new THREE.Matrix4().makeScale(1.08, 1, 0.94)) }); }
  const R5 = rnd(41);
  T.forEach((t, i) => {
    const R = t.R, put = (k, g) => { g.applyMatrix4(t.m); K.add(k, g); }, at = (a, r) => V(Math.cos(a) * r, 0, Math.sin(a) * r).applyMatrix4(t.m);
    put('wh', lathe([[0.001, 0], [R - 0.55, 0], [R - 0.2, -0.08], [R - 0.03, -0.26], [R, -0.45], [R - 0.1, -0.66], [R - 0.5, -0.8], [R - 1.6, -0.86], [0.001, -0.86]], 72).translate(0, t.y, 0));
    const Rd = Math.max(3.6, i < N - 1 ? Math.min(R - 2.6, T[i + 1].R - 0.4) : R - 1.2), dh = FH - 0.86;
    put('gw', new THREE.CylinderGeometry(Rd, Rd, dh, 64, 1, true).translate(0, t.y + dh / 2, 0));
    put('wh', new THREE.CylinderGeometry(Rd + 0.12, Rd + 0.12, 0.5, 64, 1, true).translate(0, t.y + dh - 0.25, 0));
    const nm = Math.round(Rd * 2.2); for (let j = 0; j < nm; j++) { const a = j / nm * TAU, m = boxM(0.1, dh - 0.5, 0.2); m.translate(0, t.y + (dh - 0.5) / 2, Rd + 0.06); m.rotateY(a); put(j % 3 ? 'alu' : 'wh', m); }
    /* a low white upstand at the terrace edge, then shrubs and small trees */
    put('wh', new THREE.CylinderGeometry(R - 0.5, R - 0.5, 0.5, 72, 1, true).translate(0, t.y + 0.25, 0)); put('wh', metreUV(new THREE.RingGeometry(R - 0.85, R - 0.5, 72).rotateX(-Math.PI / 2).translate(0, t.y + 0.5, 0)));
    put('black', metreUV(new THREE.RingGeometry(R - 2.1, R - 0.85, 72).rotateX(-Math.PI / 2).translate(0, t.y + 0.3, 0)));
    if (i === N - 1) return;
    const ns = Math.round(R * 1.5); for (let j = 0; j < ns; j++) { if (R5() < 0.22) continue; const a = (j + R5() * 0.6) / ns * TAU, p = at(a, R - 1.5 - R5() * 0.4), s = 0.45 + R5() * 0.35; K.add('leaf', leafBlob(p.x, t.y + 0.25 + s * 0.6, p.z, s, s * 0.7, s, 14, i * 100 + j, 0.2)); }
    const nt = i < 3 ? 4 : i < 7 ? 2 : 1; for (let j = 0; j < nt; j++) { const a = (j + 0.3) / nt * TAU + i * 1.3, p = at(a, R - 1.6); tree(K, p.x, t.y + 0.3, p.z, 2.6 + R5() * 1.0, i * 10 + j); }
  });
  const yTop = yF + N * FH;                              /* the rocket stands here */

  /* ---------- the launch: a slender white rocket, three swept fins, a needle tip ---------- */
  const yr = yTop - 2.4, body = smooth([[6.4, 0], [6.7, 4], [6.5, 12], [5.8, 20], [4.6, 28], [3.1, 35], [1.5, 41], [0.05, 46]], 60), rAt = (h) => body.reduce((b, p) => Math.abs(p[1] - h) < Math.abs(b[1] - h) ? p : b)[0];
  K.add('wh', lathe(body, 80).translate(0, yr, 0));
  for (let k = 0; k < 3; k++) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(1.2, -1.6, 2.4, -2.6, 3.0, -2.2); sh.bezierCurveTo(3.0, 3, 2.2, 9, 0.3, 14); sh.bezierCurveTo(0.6, 9, 0.3, 4, 0, 0);
    const g = metreUV(new THREE.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3, curveSegments: 20 })); g.translate(5.9, yr + 16, -0.2); g.rotateY(k * TAU / 3 + 0.5); K.add('wh', g);
    const a = k * TAU / 3 + 0.5 + TAU / 6, l = boxM(0.16, 3.4, 0.1); l.rotateX(-0.2); l.translate(0, yr + 20, rAt(20) + 0.02); l.rotateY(a); K.add('lit', l); }
  K.cyl('alu', 0.04, 0.08, 4, 0, yr + 47.5, 0, 10);
  /* engraved hull lines on the rocket: thin dark rings and long seams */
  for (const h of [9, 16, 23, 30]) K.add('alu', new THREE.TorusGeometry(rAt(h) + 0.02, 0.05, 6, 64).rotateX(Math.PI / 2).translate(0, yr + h, 0));

  /* ---------- the ribbons: three broad grooved bands that leave the podium roof, climb round the terraces and close on the rocket ---------- */
  const y0 = 7.6, y1 = yr + 15, Rb = rAt(15) + 0.1, turns = 1.5, yE = yF + (N - 1) * FH;
  const Rat = (y) => { const f = (y - yF) / (yE - yF); return f <= 1 ? 8.3 + 12.6 * Math.pow(Math.max(0, 1 - f), 1.55) : 8.3 + (Rb - 8.3) * (y - yE) / (y1 - yE); };
  const centre = (s, a0) => { const a = a0 + turns * TAU * Math.pow(s, 0.9), y = y0 + (y1 - y0) * Math.pow(s, 1.18), R = Rat(y); return V(Math.sin(a) * R, y, Math.cos(a) * R); };
  for (let k = 0; k < 3; k++) { const a0 = k * TAU / 3 + 2.5 + k * 0.35, wk = [1.25, 0.8, 1.05][k];
    const path = (s) => { const c = centre(s, a0), e = 0.002, Tn = centre(Math.min(1, s + e), a0).sub(centre(Math.max(0, s - e), a0)).normalize(), Nr = V(c.x, 0, c.z).normalize();
      const Bv = new THREE.Vector3().crossVectors(Tn, Nr).normalize(); if (Bv.y < 0) Bv.negate();
      const w = THREE.MathUtils.smoothstep(s, 0.0, 0.22), B = Bv.multiplyScalar(w).addScaledVector(Nr, -(1 - w)).addScaledVector(up, 0.3 * (1 - w)).normalize(), Nn = new THREE.Vector3().crossVectors(B, Tn).normalize();
      const k2 = wk * (0.45 + 1.0 * Math.pow(1 - s, 0.8)) * (1 + 0.22 * Math.sin(s * 9 + k * 2)) * (0.6 + 0.4 * THREE.MathUtils.smoothstep(s, 0, 0.12)); return { c, B, N: Nn, k: k2, hw: 1.0 * k2, th: 0.42 * (0.5 + 0.5 * Math.min(1, k2)) }; };
    for (const off of [-2.76, -0.92, 0.92, 2.76]) K.add('wh', stripGeometry(path, off, 150, 8)); }
  K.done(G);
  return { x: 0, y: 40, z: 0 };
}
