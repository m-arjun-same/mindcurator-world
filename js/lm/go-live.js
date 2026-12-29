/* Mind Curator World — Go-Live: a white sculptural tower. Layered planted terraces rise from a flowing podium, broad white ribbons
   sweep up around them and gather into a rocket at the top. Stands on a round launch plaza. Built to the approved concept (mcw3-go-live). */
import { THREE, TAU, V, boxM, metreUV, kit, plaque, workScreen, letters, leafBlob, tree, bench, lamp, rnd, calm } from '../kit.js?v=221roadclear1';
import { makeLift } from '../lift.js?v=221roadclear1';
import { ledScreen } from '../led.js?v=221roadclear1';
import { swingDoors } from '../inkit.js?v=221roadclear1';

/* one strip of a ribbon: a flattened tube that follows path(s) -> { c, B, N, k, hw, th } */
function stripGeometry(path, off, NT, NP, o = {}) {
  const ow = o.w || 1, ot = o.t || 1, on = o.n || 0, oe = o.e || 0.6;
  const pos = [], uv = [], idx = [], se = (v) => Math.sign(v) * Math.pow(Math.abs(v), oe); let arc = 0, last = null;
  for (let i = 0; i <= NT; i++) {
    const p = path(i / NT), c = p.c.clone().addScaledVector(p.B, off * p.k).addScaledVector(p.N, on * Math.min(1, p.k));
    if (last) arc += c.distanceTo(last); last = c;
    for (let j = 0; j <= NP; j++) { const ph = TAU * j / NP, a = p.hw * ow * se(Math.cos(ph)), b = p.th * ot * se(Math.sin(ph));
      pos.push(c.x + p.B.x * a + p.N.x * b, c.y + p.B.y * a + p.N.y * b, c.z + p.B.z * a + p.N.z * b); uv.push(arc, j / NP * 4); }
  }
  for (let i = 0; i < NT; i++) for (let j = 0; j < NP; j++) { const a = i * (NP + 1) + j, c = a + NP + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
const smooth = (pts, n) => new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1]))).getPoints(n).map(p => [Math.max(0.001, p.x), p.y]);

export const plot = { w: 74, d: 74 };
const doors = [];
/* it has an inside (js/in/go-live.js): the launch hall under the podium roof, a stair that winds round the core, the lounge on the first terrace */
export const inside = { yMax: 60, tick(dt, who, onFoot) { for (const d of doors) d.tick(dt, who, onFoot); } };
/* for the inside: hall floor, glass-line radius; first terrace floor, its glass radius, its ceiling; the stair void; the core */
export const RM = { LA: 5.08 /* the bearing the lift's doors face */, LC: 1.25 /* the lift's middle, out from the axis */, LV: [] /* the terrace floors: { y, rd, rs: the radius that is clear round the axis, ch: ceiling } */, AD: 5.5 * Math.PI * 2 / 38 /* the bearing of the door to the deck: between two ribbons */, Y: 0.34, RG: 26.3, Y1: 11.6, R1: 17.4, C1: 14.66, RV: 6.75, RC: 2.6,
  /* the underside of the podium roof at radius r */
  ceil(r) { const P = [[9, 11.6], [14, 10.9], [19, 9.9], [24, 8.6], [27.4, 7.4]]; if (r <= 9) return 10.74; for (let i = 1; i < P.length; i++) if (r <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (r - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return 7.4; } };
export default async function ({ env, manager, M }, G) {
  /* smooth white concrete: the plaster's fine grain without its blotchy occlusion map */
  const wh = M.white.clone(); wh.aoMap = null; wh.color.set(0xdedcd6); wh.normalScale = new THREE.Vector2(0.25, 0.25); wh.side = THREE.DoubleSide; wh.envMapIntensity = 0.7;
  /* cast in lifts: a fine horizontal day joint every 1.6 m up the white, each lift a shade apart, and the slow staining every outdoor surface has */
  env.weather(wh); env.panelize(wh, 0, 1.6, { tone: 0.07, sheen: 0.12, joint: 0.01 });
  /* the ribbons are cast in one sweep, no day joints: the ribs in the same white, the band they stand on a shade down so the folds between them read as shadow at any hour */
  const mkW = (c) => { const m = M.white.clone(); m.aoMap = null; m.color.set(c); m.normalScale = new THREE.Vector2(0.25, 0.25); m.side = THREE.DoubleSide; m.envMapIntensity = 0.7; return env.weather(m); };
  const whR = mkW(0xe4e2dc), whG = mkW(0x8f8d89), whF = mkW(0xc9c7c1);
  /* glazing with a warm lit interior behind it */
  const gw = M.glassC.clone(); gw.color.set(0x5c6168); gw.emissive = new THREE.Color(0xffb26a); gw.emissiveIntensity = 2.4;
  /* the glow is a room seen through glass, not a sheet of orange: bright under the ceiling, falling away to the floor, bay by bay a
     little different, with the dark of furniture and people's backs low down (the glass was one flat tan band round every floor) */
  { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'), R = rnd(4417); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 16; i++) { const x = i * 32, k = 0.45 + R() * 0.55, gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, `rgba(255,255,255,${0.2 * k})`); gr.addColorStop(0.1, `rgba(255,255,255,${0.95 * k})`); gr.addColorStop(0.42, `rgba(255,255,255,${0.42 * k})`); gr.addColorStop(1, `rgba(255,255,255,${0.1 * k})`);
      g.fillStyle = gr; g.fillRect(x, 0, 32, 128); g.fillStyle = 'rgba(0,0,0,0.55)'; for (let j = 0; j < 2; j++) if (R() < 0.75) { const w = 5 + R() * 14, h = 22 + R() * 34; g.fillRect(x + R() * (32 - w), 128 - h, w, h); }
      if (R() < 0.3) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x + R() * 26, 0, 3 + R() * 3, 128); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); gw.emissiveMap = t; }
  const std = (o) => new THREE.MeshStandardMaterial(o);
  { const o = calm(M.oak.clone()); o.color = new THREE.Color(0x9aa2a2); M = Object.assign({}, M, { oakN: o }); }                 /* natural oak, not orange */
  const gD = env.weather(M.granite.clone()); gD.color.multiplyScalar(0.42); const gL = env.weather(M.granite.clone()); gL.color.multiplyScalar(1.22);   /* the plaza's own granite, dark and pale: no new files */
  M = Object.assign({}, M, { wh, whR, whG, whF, gw, gD, gL,
    soff: std({ color: 0xd8cfc0, emissive: 0xffb46a, emissiveIntensity: 0.72, roughness: 0.9, side: THREE.DoubleSide }),
    wash: (() => { const c = document.createElement('canvas'); c.width = 32; c.height = 128; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(0.12, '#d8d8d8'); gr.addColorStop(0.55, '#3a3a3a'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 32, 128);
      const hg = g.createLinearGradient(0, 0, 32, 0); hg.addColorStop(0, 'rgba(0,0,0,0.85)'); hg.addColorStop(0.35, 'rgba(0,0,0,0)'); hg.addColorStop(0.65, 'rgba(0,0,0,0)'); hg.addColorStop(1, 'rgba(0,0,0,0.85)'); g.fillStyle = hg; g.fillRect(0, 0, 32, 128);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return std({ color: 0x000000, emissive: 0xffa85c, emissiveMap: t, emissiveIntensity: 0.9, roughness: 1, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); })(),
    pool: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, '#8a8a8a'); gr.addColorStop(0.75, '#262626'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return std({ color: 0x000000, emissive: 0xffc890, emissiveMap: t, emissiveIntensity: 0, roughness: 1, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, userData: { ownGlow: true } }); })(),
    gIn: std({ color: 0x8fa0a8, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.16, envMapIntensity: 0.8, depthWrite: false, side: THREE.BackSide }),
    gDoor: std({ color: 0x9fb0b8, metalness: 1, roughness: 0.05, transparent: true, opacity: 0.28, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide }),
    hallF: (() => { const m = M.granite.clone(); m.color.set(0xb4b6b8); m.envMapIntensity = 0.45; return m; })(), deckF: (() => { const m = calm(M.oak.clone()); m.color.set(0xa3abac); m.envMapIntensity = 0.3; return m; })(),
    ceilW: std({ color: 0xcfcdc7, roughness: 0.9 }) });
  const RIB0 = [-2.45, 0.72];                          /* the bearings at which the two great ribbons leave the rim */
  const K = kit(M), KS = kit(M) /* floors and ceilings indoors: out of the sun */, Y = 0.3, up = V(0, 1, 0);
  doors.length = 0;
  /* a flat piece of a ring between two radii and two bearings (0 = +z, turning towards +x), th thick, its top at y */
  const sector = (r0, r1, a0, a1, y, th) => { const sh = new THREE.Shape(), n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 0.08));
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; sh[i ? 'lineTo' : 'moveTo'](r1 * Math.sin(a), -r1 * Math.cos(a)); }
    for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; sh.lineTo(r0 * Math.sin(a), -r0 * Math.cos(a)); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y - th, 0); return metreUV(g); };

  /* ---------- the launch plaza ---------- */
  K.add('granite', new THREE.CylinderGeometry(36.4, 36.9, Y, 96).translate(0, Y / 2, 0));
  const ring = (k, r0, r1, y) => { const g = new THREE.RingGeometry(r0, r1, 96, 1); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); K.add(k, metreUV(g)); };
  ring('gD', 35.6, 36.2, Y + 0.022); ring('gL', 29.4, 32.2, Y + 0.022); ring('gD', 32.2, 32.5, Y + 0.03); ring('gD', 29.1, 29.4, Y + 0.03);
  for (let i = 0; i < 48; i++) { const a = (i + 0.5) / 48 * TAU, c = Math.cos(a), s = Math.sin(a);
    K.bar(i % 2 ? 'gD' : 'lit', V(c * 32.7, Y + 0.012, s * 32.7), V(c * 35.5, Y + 0.012, s * 35.5), i % 2 ? 0.3 : 0.09, 0.05); }
  /* chevrons set in the paving in front of the entrance */
  /* nested angles in dark and pale stone, the point towards the road, as the concept's forecourt has */
  for (let k = 0; k < 5; k++) for (const sx of [-1, 1]) K.bar(k % 2 ? 'gL' : 'gD', V(0, Y + 0.03 + k * 0.002, 36.0 - k * 1.25), V(sx * (9.0 - k * 1.7), Y + 0.03 + k * 0.002, 29.6 + k * 0.1), 0.55, 0.05);
  /* lamps round the plaza between the planters, and a low light at the foot of each planter */
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = Math.sin(a) * 33.4, z = Math.cos(a) * 33.4; if (Math.abs(x) < 10 && z > 0) continue; const ry = Math.atan2(-z, -x); lamp(K, x, Y, z, 4.6, ry);
    /* the pool of light each lamp throws on the paving after dark */
    KS.add('pool', new THREE.CircleGeometry(3.4, 24).rotateX(-Math.PI / 2).translate(x + Math.cos(ry) * 0.85, Y + 0.05, z + Math.sin(ry) * 0.85)); }
  /* round planters with trees, benches, lamps, flagpoles, an info totem */
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU, r = 34.3, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) < 10 && z > 0) continue;
    K.add('wh', new THREE.CylinderGeometry(1.6, 1.45, 0.55, 32, 1, true).translate(x, Y + 0.275, z)); K.add('wh', metreUV(new THREE.RingGeometry(1.36, 1.6, 32).rotateX(-Math.PI / 2).translate(x, Y + 0.55, z)));
    K.add('black', new THREE.CylinderGeometry(1.36, 1.36, 0.04, 24).translate(x, Y + 0.5, z));
    for (let j = 0; j < 6; j++) { const b = j / 6 * TAU; K.add('leaf', leafBlob(x + Math.cos(b) * 0.85, Y + 0.72, z + Math.sin(b) * 0.85, 0.42, 0.3, 0.42, 16, i * 20 + j, 0.2)); }
    tree(K, x, Y + 0.5, z, 5.6 + (i % 3) * 0.7, 90 + i); }
  for (const sx of [-1, 1]) { bench(K, sx * 8.6, Y, 34.2, 2.4, sx * 0.25); lamp(K, sx * 16.5, Y, 31.2, 6, sx > 0 ? Math.PI : 0);
    for (let i = 0; i < 4; i++) { const a = sx * (0.58 + i * 0.04) /* clear of the name on the rim: the white flags hung in front of it */, x = Math.sin(a) * 35.4, z = Math.cos(a) * 35.4; K.cyl('alu', 0.05, 0.075, 9.5, x, Y + 4.75, z, 12); K.add('alu', new THREE.SphereGeometry(0.1, 10, 8).translate(x, Y + 9.55, z));
      const f = boxM(1.5, 0.95, 0.025); f.rotateY(0.35 * sx + i * 0.12); f.translate(x + 0.78, Y + 8.9, z + 0.2 * sx); K.add('wh', f); } }
  { const tx = 7.2, tz = 33.6, ry = 0.2; const m = new THREE.Matrix4().makeRotationY(ry).setPosition(tx, Y, tz), b = metreUV(new THREE.BoxGeometry(1.7, 3.4, 0.28)); b.translate(0, 1.7, 0); b.applyMatrix4(m); K.add('black', b);
    const s = await workScreen(env, manager, 5, 1.46, 2.5, { px: 512 }); s.position.set(tx + Math.sin(ry) * 0.15, Y + 1.95, tz + Math.cos(ry) * 0.15); s.rotation.y = ry; G.add(s); }

  /* ---------- the podium: a low flowing white roof over a glazed arcade ---------- */
  const RP = 30, RG = 26.3;                              /* rim and glass-line radius */
  K.add('wh', lathe(smooth([[9, 11.6], [14, 10.9], [19, 9.9], [24, 8.6], [27.4, 7.4], [29.2, 6.8]], 24).concat(smooth([[29.2, 6.8], [29.85, 6.4], [30, 6.0], [29.8, 5.6], [29.2, 5.35]], 10).slice(1), [[27.4, 5.3], [RG - 0.1, 5.3]]), 120));
  const DG = 0.082;                                       /* half the doorway, as a bearing */
  K.add('gw', new THREE.CylinderGeometry(RG, RG, 5.05, 120, 1, true, DG, TAU - 2 * DG).translate(0, Y + 2.52, 0));
  K.add('gIn', new THREE.CylinderGeometry(RG - 0.03, RG - 0.03, 5.05, 120, 1, true, DG, TAU - 2 * DG).translate(0, Y + 2.52, 0));
  K.add('black', new THREE.CylinderGeometry(RG + 0.06, RG + 0.06, 0.22, 120, 1, true, DG, TAU - 2 * DG).translate(0, Y + 0.11, 0)); K.add('black', new THREE.CylinderGeometry(RG + 0.06, RG + 0.06, 0.1, 120, 1, true).translate(0, Y + 3.3, 0));
  for (let i = 2; i < 95; i++) { const a = i / 96 * TAU, m = boxM(0.08, 5.0, 0.12); m.translate(0, Y + 2.5, RG + 0.04); m.rotateY(a); K.add('black', m); }
  const NB = 16, bayW = 2 * 28.3 * Math.tan(Math.PI / NB);
  for (let i = 0; i < NB; i++) { const sh = new THREE.Shape(), hw = bayW / 2 + 0.02, top = 5.2 - Y; sh.moveTo(-0.62, 0); sh.lineTo(0.62, 0); sh.lineTo(0.7, 0.8); sh.bezierCurveTo(0.95, 3.3, hw * 0.5, top - 0.3, hw, top - 0.2); sh.lineTo(hw, top + 0.3); sh.lineTo(-hw, top + 0.3); sh.lineTo(-hw, top - 0.2); sh.bezierCurveTo(-hw * 0.5, top - 0.3, -0.95, 3.3, -0.7, 0.8); sh.closePath();
    const g = metreUV(new THREE.ExtrudeGeometry(sh, { depth: 1.3, bevelEnabled: false, curveSegments: 12 })); g.translate(0, Y, 27.5); g.rotateY((i + 0.5) / NB * TAU); K.add('wh', g); }
  for (let i = 0; i < NB; i++) { const a = i / NB * TAU; K.add('lit', new THREE.CylinderGeometry(0.16, 0.16, 0.04, 12).translate(Math.sin(a) * 27.8, 5.27, Math.cos(a) * 27.8)); }
  /* each pier is lit from its foot: a fitting in the paving and the warm wash it throws up the white */
  for (let i = 0; i < NB; i++) { const a = (i + 0.5) / NB * TAU; K.add('lit', new THREE.CylinderGeometry(0.15, 0.15, 0.03, 12).translate(Math.sin(a) * 29.25, Y + 0.035, Math.cos(a) * 29.25));
    const g = new THREE.PlaneGeometry(2.6, 4.7); g.translate(0, Y + 2.35, 28.83); g.rotateY(a); KS.add('wash', g); }
  /* the arcade's ceiling glows from the uplights: a warm band under the roof between the glass and the piers */
  KS.add('soff', new THREE.RingGeometry(RG + 0.1, 29.1, 120).rotateX(Math.PI / 2).translate(0, 5.285, 0));
  /* a line of light in the cove under the roof's rim, and two low swept ribs on the roof itself */
  K.add('lit', new THREE.TorusGeometry(29.3, 0.035, 6, 120).rotateX(Math.PI / 2).translate(0, 5.36, 0));
  /* the rim is a swept lip, not a turned edge: low over the entrance and the name, rising in a long swell where each great ribbon leaves it */
  { const sw = (a) => { let L = 0.32; for (const a0 of RIB0) { const d = Math.atan2(Math.sin(a - a0 - 0.3), Math.cos(a - a0 - 0.3)); const q = d / (d < 0 ? 0.42 : 0.75); L += 1.9 * Math.exp(-q * q); } return L; };
    const NA = 160, pos = [], uv = [], idx = [], prof = (L) => [[26.4, 7.62], [27.7, 7.3 + 0.35 * L], [28.9, 6.92 + 0.8 * L], [29.85 + 0.3 * L, 6.78 + L], [30.3 + 0.38 * L, 6.52 + 0.84 * L], [30.5 + 0.4 * L, 6.02 + 0.4 * L], [30.36 + 0.2 * L, 5.58], [29.9, 5.32], [29.2, 5.26]];
    for (let i = 0; i <= NA; i++) { const a = i / NA * TAU, P = smooth(prof(sw(a)), 14); P.forEach((p, j) => { pos.push(Math.sin(a) * p[0], p[1], Math.cos(a) * p[0]); uv.push(a * 29, j * 0.35); }); }
    const NPf = 15; for (let i = 0; i < NA; i++) for (let j = 0; j < NPf - 1; j++) { const q = i * NPf + j, c = q + NPf; idx.push(q, c, q + 1, q + 1, c, c + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); K.add('wh', g); }
  /* the entrance in the front bay, a work screen in the bay to its right, the name standing on the rim to the left */
  for (const sx of [-1, 1]) { K.box('black', 0.14, 5.0, 0.2, sx * 2.12, Y + 2.5, RG - 0.05); K.box('black', 0.08, 2.9, 0.14, sx * 1.06, Y + 1.45, RG - 0.05); K.box('gDoor', 0.94, 2.8, 0.03, sx * 1.6, Y + 1.45, RG - 0.05); }
  K.box('black', 4.2, 0.16, 0.2, 0, Y + 2.98, RG - 0.05); K.box('gDoor', 4.1, 1.9, 0.03, 0, Y + 4.02, RG - 0.05);
  doors.push(swingDoors(G, { x: 0, y: Y + 0.04, z: RG - 0.05, w: 2.0, h: 2.82, ry: 0, frame: M.black, glass: M.gDoor, pull: M.alu }));
  K.box('wh', 5.2, 0.16, 2.6, 0, Y + 3.22, RG + 1.2);
  { const a = TAU / NB, s = ledScreen(env, { name: 'go-live', w: 5.0, h: 2.8125, src: 'assets/video/velvet-crumb.mp4', range: 26, bezel: 0.06, spill: true, drop: 0.9 }); s.position.set(Math.sin(a) * (RG + 0.35), Y + 2.3, Math.cos(a) * (RG + 0.35)); s.rotation.y = a; G.add(s);
    const b = boxM(5.3, 3.1, 0.2); b.translate(0, Y + 2.3, RG + 0.2); b.rotateY(a); K.add('black', b); }
  /* the name in white lit letters standing on the rim: a bright face with a dark return round each letter, so it reads against the white roof by day and glows at night */
  { const a = -0.33, r = 30.45, w = 14, h = 3.7, mk = (edge, col, dz, tm) => { const c = document.createElement('canvas'); c.width = 2048; c.height = Math.round(2048 * h / w); const g = c.getContext('2d');
      g.font = '700 ' + Math.round(c.height * 0.74) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      if (edge) { g.strokeStyle = '#fff'; g.lineWidth = edge; g.strokeText('Go-Live', 1024, c.height * 0.54, 1900); } g.fillStyle = '#fff'; g.fillText('Go-Live', 1024, c.height * 0.54, 1900);
      const t = new THREE.CanvasTexture(c); t.anisotropy = env.aniso; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: col, toneMapped: tm, side: THREE.DoubleSide }));
      m.position.set(Math.sin(a) * (r + dz), 9.55, Math.cos(a) * (r + dz)); m.rotation.y = a; m.renderOrder = dz > 0.2 ? 3 : dz > 0 ? 2 : 1; G.add(m); };
    mk(14, 0x3a3d42, 0, true); mk(14, 0x3a3d42, 0.14, true); mk(0, 0xfff6e8, 0.28, false); }

  /* ---------- the terraces: white rounded slabs, wide at the foot and quickly narrower, shifting and turning as they climb;
     glazed floors set well back; planting on every deck ---------- */
  const N = 12, FH = 4.0, yF = 11.6, T = [];
  for (let i = 0; i < N; i++) { const f = i / (N - 1), R = 7.4 + 12.6 * Math.pow(1 - f, 1.55), rot = i * 0.52, oa = 2.3 + i * 0.78, om = 1.5 * (1 - f * 0.75);
    T.push({ R, y: yF + i * FH, m: i === 0 ? new THREE.Matrix4() /* the first terrace is walked on: it sits square on the core */ : new THREE.Matrix4().makeTranslation(Math.cos(oa) * om, 0, Math.sin(oa) * om).multiply(new THREE.Matrix4().makeRotationY(rot)).multiply(new THREE.Matrix4().makeScale(1.08, 1, 0.94)) }); }
  const R5 = rnd(41), rimT = [];
  RM.LV.length = 0;
  T.forEach((t, i) => {
    const R = t.R, put = (k, g) => { g.applyMatrix4(t.m); K.add(k, g); }, at = (a, r) => V(Math.cos(a) * r, 0, Math.sin(a) * r).applyMatrix4(t.m);
    const ri = i ? 0.001 : RM.RV;                         /* the first slab is open in the middle for the stair */
    put('wh', lathe([[ri, 0], [R - 0.55, 0], [R - 0.2, -0.08], [R - 0.03, -0.26], [R, -0.45], [R - 0.1, -0.66], [R - 0.5, -0.8], [R - 1.6, -0.86], [ri, -0.86]].concat(i ? [] : [[ri, 0]]), 72).translate(0, t.y, 0));
    const Rd = Math.max(3.6, i < N - 1 ? Math.min(R - 2.6, T[i + 1].R - 0.4) : R - 1.2), dh = FH - 0.86;
    /* every floor has a door out to its deck: the first where it always was, the others straight ahead of the lift; the top one, under the rocket's skirt, has none */
    const top = i === N - 1, rot = i * 0.52, bl = i ? RM.LA - rot : RM.AD, dg = top ? 0 : (i ? 0.86 : 1.02) / Rd;
    put('gw', new THREE.CylinderGeometry(Rd, Rd, dh, 64, 1, true, bl + dg, TAU - 2 * dg).translate(0, t.y + dh / 2, 0));
    put('gIn', new THREE.CylinderGeometry(Rd - 0.03, Rd - 0.03, dh, 64, 1, true, bl + dg, TAU - 2 * dg).translate(0, t.y + dh / 2, 0));
    if (i) { const om = 1.5 * (1 - (i / (N - 1)) * 0.75); RM.LV[i] = { y: t.y + 0.03, rd: Rd, rs: 0.94 * Rd - om - 0.5, ch: t.y + dh - 0.06 };
      { const g = new THREE.CylinderGeometry(Rd - 0.05, Rd - 0.05, 0.03, 72).translate(0, t.y + 0.015, 0); g.applyMatrix4(t.m); KS.add('hallF', metreUV(g)); }
      { const g = new THREE.CylinderGeometry(Rd + 0.1, Rd + 0.1, 0.05, 72).translate(0, t.y + dh - 0.03, 0); g.applyMatrix4(t.m); KS.add('ceilW', g); }
      if (!top) { put('granite', metreUV(new THREE.RingGeometry(Rd - 0.06, R - 1.25, 72).rotateX(-Math.PI / 2).translate(0, t.y + 0.03, 0)));
        const lp = V(Math.sin(bl) * (Rd - 0.02), t.y + 0.03, Math.cos(bl) * (Rd - 0.02)).applyMatrix4(t.m), ry = Math.atan2(Math.sin(bl) / 1.08, Math.cos(bl) / 0.94) + rot;
        for (const sx of [-1, 1]) { const g = boxM(0.1, dh - 0.5, 0.2); g.translate(sx * 0.86, (dh - 0.5) / 2, 0); g.rotateY(ry); g.translate(lp.x, t.y, lp.z); K.add('black', g); }
        { const g = boxM(1.82, 0.1, 0.2); g.translate(0, 2.6, 0); g.rotateY(ry); g.translate(lp.x, t.y, lp.z); K.add('black', g); }
        doors.push(swingDoors(G, { x: lp.x, y: lp.y, z: lp.z, w: 1.6, h: 2.5, ry, frame: M.black, glass: M.gDoor, pull: M.alu })); } }
    put('wh', new THREE.CylinderGeometry(Rd + 0.12, Rd + 0.12, 0.5, 64, 1, true).translate(0, t.y + dh - 0.25, 0));
    /* the soffit outside the glass is lit from the rooms: a warm band under the slab above, and a line of light at the head of the glass */
    if (!top) { const g = new THREE.RingGeometry(Rd + 0.14, Rd + 1.9, 72).rotateX(Math.PI / 2).translate(0, t.y + dh - 0.52, 0); g.applyMatrix4(t.m); KS.add('soff', g); }
    put('lit', new THREE.TorusGeometry(Rd + 0.16, 0.03, 5, 72).rotateX(Math.PI / 2).translate(0, t.y + dh - 0.5, 0));
    const nm = Math.round(Rd * 2.2); for (let j = 0; j < nm; j++) { const a = j / nm * TAU; if (i && !top && Math.abs(Math.atan2(Math.sin(a - bl), Math.cos(a - bl))) < dg + 0.03) continue; const m = boxM(0.1, dh - 0.5, 0.2); m.translate(0, t.y + (dh - 0.5) / 2, Rd + 0.06); m.rotateY(a); put(j % 3 ? 'alu' : 'wh', m); }
    /* a low white upstand at the terrace edge, then shrubs and small trees */
    put('wh', new THREE.CylinderGeometry(R - 0.5, R - 0.5, 0.5, 72, 1, true).translate(0, t.y + 0.25, 0)); put('wh', metreUV(new THREE.RingGeometry(R - 0.85, R - 0.5, 72).rotateX(-Math.PI / 2).translate(0, t.y + 0.5, 0)));
    const pl = top ? 2.1 : i ? 1.25 : 0.85;                           /* the planted strip; none on the first, so its deck can be walked all the way round */
    if (i) put('black', metreUV(new THREE.RingGeometry(R - pl, R - 0.85, 72).rotateX(-Math.PI / 2).translate(0, t.y + 0.3, 0)));
    if (i === N - 1) return;
    const ns = Math.round(R * 1.5); for (let j = 0; j < ns; j++) { if (R5() < 0.22) continue; const a = (j + R5() * 0.6) / ns * TAU, p = at(a, R - (i ? 1.05 : 0.68) - R5() * (i ? 0.08 : 0.04)), s = (i ? 0.34 : 0.3) + R5() * (i ? 0.2 : 0.15);   /* low: nothing leans over the deck he walks */ K.add('leaf', leafBlob(p.x, t.y + (i ? 0.25 : 0.45) + s * 0.6, p.z, s, s * 0.7, s, 14, i * 100 + j, 0.2)); }
    rimT.push({ i, t, R, at });
  });
  /* ---------- the first terrace's door, the core, the winding stair, the floors indoors ---------- */
  { const Rd = RM.R1, y1 = RM.Y1, dh = FH - 0.86;
    const tb = (k, w, h, d, x, y) => { const g = boxM(w, h, d); g.translate(x, y, Rd - 0.02); g.rotateY(RM.AD); K.add(k, g); };
    for (const sx of [-1, 1]) tb('black', 0.1, dh - 0.5, 0.2, sx * 1.0, y1 + (dh - 0.5) / 2);
    tb('black', 2.1, 0.1, 0.2, 0, y1 + 2.6);
    doors.push(swingDoors(G, { x: Math.sin(RM.AD) * (Rd - 0.02), y: y1 + 0.03, z: Math.cos(RM.AD) * (Rd - 0.02), w: 1.86, h: 2.52, ry: RM.AD, frame: M.black, glass: M.gDoor, pull: M.alu }));
    /* the core: a white drum from the hall floor to the first terrace's ceiling */
    /* the core: a white drum from the hall floor to the ceiling of the top floor, open on one side where the lift's doors are */
    { const ga = Math.asin(1.15 / RM.RC), yT = yF + (N - 1) * FH + dh; K.add('wh', new THREE.CylinderGeometry(RM.RC, RM.RC, yT - Y, 64, 1, true, RM.LA + ga, TAU - 2 * ga).translate(0, (yT + Y) / 2, 0));
      const names = ['Launch hall', 'Lounge', 'Workroom', 'Gallery', 'Meeting floor', 'Library', 'Garden lounge', 'Café', 'Quiet room', 'Reading room', 'Sky lounge', 'Lookout', 'Under the rocket'];
      const floors = [{ y: RM.Y, label: 'G', name: names[0] }, { y: y1 + 0.03, label: '1', name: names[1] }]; for (let i = 1; i < N; i++) floors.push({ y: RM.LV[i].y, label: String(i + 1), name: names[i + 1] });
      RM.names = names; makeLift(G, { x: Math.sin(RM.LA) * RM.LC, z: Math.cos(RM.LA) * RM.LC, ry: RM.LA, floors, name: 'go-live' }); }
    /* the stair: 65 risers, oak treads sprung from the core, winding two thirds of a turn up to a landing in the first floor */
    const NR = 65, rise = (y1 - Y) / NR, a0 = 0.6, da = 0.064, r0 = RM.RC - 0.05, r1 = 6.2, rm = (r0 + r1) / 2;
    const P = (a, r, y) => V(Math.sin(a) * r, y, Math.cos(a) * r);
    for (let i = 1; i < NR; i++) { const a = a0 + (i - 0.5) * da, y = Y + i * rise;
      const g = boxM(0.46, 0.07, r1 - r0, 'z'); g.translate(0, y - 0.035, rm); g.rotateY(a); K.add('oakN', g);
      const b = boxM(0.05, 0.16, r1 - r0); b.translate(0, y - 0.15, rm); b.rotateY(a); K.add('black', b);
      if (i % 2) { const p = P(a, r1 - 0.04, y); K.bar('black', p, p.clone().setY(y + 1.0), 0.03); }
      if (i > 1) for (const h of [1.0, 0.55, 0.14]) K.bar('black', P(a - da, r1 - 0.04, y - rise + h), P(a, r1 - 0.04, y + h), h > 0.9 ? 0.05 : 0.02, h > 0.9 ? 0.04 : 0.02); }
    const aL = a0 + (NR - 1) * da, aE = aL + 0.75;         /* the landing */
    K.add('wh', sector(r0, RM.RV + 0.02, aL - 0.02, aE, y1, 0.22));
    K.rail(P(aE, r0 + 0.1, y1), P(aE, RM.RV, y1), 1.05, 'black');
    /* a balustrade round the rest of the void */
    { const n = 26, span = TAU - (aE - aL); for (let i = 0; i < n; i++) K.rail(P(aE + span * i / n, RM.RV + 0.03, y1), P(aE + span * (i + 1) / n, RM.RV + 0.03, y1), 1.05, 'black'); }
    /* floors: polished pale stone in the hall, oak boards on the first terrace; a quiet ceiling over the lounge */
    KS.add('hallF', metreUV(new THREE.CylinderGeometry(RM.RG - 0.1, RM.RG - 0.1, 0.04, 96).translate(0, RM.Y - 0.02, 0)));   /* (51st: in metres like the terraces; one stone tile had been stretched across the whole hall and read as grey blotches) */
    KS.add('deckF', sector(RM.RV, Rd - 0.05, 0, TAU, y1 + 0.03, 0.03));
    K.add('granite', sector(Rd - 0.06, T[0].R - 0.85, 0, TAU, y1 + 0.03, 0.03));       /* the deck outside, paved */
    KS.add('ceilW', sector(RM.RC, Rd + 0.1, 0, TAU, RM.C1 + 0.06, 0.06));
  }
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

  /* ---------- the ribbons: two great sweeps that rise out of the podium's rim, wide where they leave it, climb round the terraces a
     turn and a quarter and close on the rocket; high up a narrow strand peels off each and winds on ahead of it ---------- */
  const y0 = 6.75, y1 = yr + 15, Rb = rAt(15) + 0.1, turns = 1.25, yE = yF + (N - 1) * FH, sst = THREE.MathUtils.smoothstep;
  const Rat = (y) => { if (y < yF) return 20.9 + 8.6 * Math.pow((yF - y) / (yF - y0), 0.8); const f = (y - yF) / (yE - yF); return f <= 1 ? 8.3 + 12.6 * Math.pow(Math.max(0, 1 - f), 1.55) : 8.3 + (Rb - 8.3) * (y - yE) / (y1 - yE); };
  const centre = (s, a0) => { const a = a0 + turns * TAU * Math.pow(s, 0.9), y = y0 + (y1 - y0) * Math.pow(s, 1.18), R = Rat(y); return V(Math.sin(a) * R, y, Math.cos(a) * R); };
  const RIBS = [{ a0: RIB0[0], wk: 1.1 }, { a0: RIB0[1], wk: 0.96 }, { a0: RIB0[0], wk: 0.46, s0: 0.36, lead: 1.75 }, { a0: RIB0[1], wk: 0.42, s0: 0.5, lead: 1.5 }];
  /* the ribbons give way to the decks: where a strip would pass through the space over a deck that is walked (from just under its slab's
     top to above head height) it is pressed outward to stand 0.6 m clear of that deck's edge, so every deck can be walked all the way round
     and no door opens onto a ribbon (they crossed the decks wherever a terrace's oval pushed out past the round sweep) */
  const deckEdge = T.map((t) => { const inv = t.m.clone().invert(), o = V(0, 0, 0).applyMatrix4(inv); return (a) => { const d = V(Math.sin(a), 0, Math.cos(a)).transformDirection(inv), dl = V(Math.sin(a), 0, Math.cos(a)).applyMatrix4(inv).sub(o);
    const A = dl.x * dl.x + dl.z * dl.z, B = 2 * (o.x * dl.x + o.z * dl.z), C = o.x * o.x + o.z * o.z - t.R * t.R; return (-B + Math.sqrt(Math.max(0, B * B - 4 * A * C))) / (2 * A); }; });
  const need = (a, y) => { let n = 0; for (let j = 0; j < N - 1; j++) { const d = y - T[j].y; if (d < -1 || d > 4.4) continue; const pen = d < -0.1 ? (-0.1 - d) * 3 : d > 2.5 ? (d - 2.5) * 1.3 : 0; n = Math.max(n, deckEdge[j](a) + 1.0 - pen); } return n; };
  /* how far the whole section must move out at each station of a ribbon, widened and smoothed along it so the ribbon swells round a deck and never kinks */
  const giveWay = (raw) => { const n = 260, d = new Float32Array(n + 1); for (let i = 0; i <= n; i++) { const p = raw(i / n); let m = 0;
      for (let o = -3.3; o <= 3.31; o += 0.55) { const q = p.c.clone().addScaledVector(p.B, o * p.k); m = Math.max(m, need(Math.atan2(q.x, q.z), q.y) - Math.hypot(q.x, q.z)); } d[i] = m; }
    let e = d.map((v, i) => { let m = 0; for (let k = -4; k <= 4; k++) m = Math.max(m, d[Math.min(n, Math.max(0, i + k))]); return m; });
    for (let pass = 0; pass < 3; pass++) e = e.map((v, i) => { let t = 0; for (let k = -3; k <= 3; k++) t += e[Math.min(n, Math.max(0, i + k))]; return t / 7; });
    return (u) => { const f = Math.min(n - 0.001, Math.max(0, u * n)), i = Math.floor(f); return e[i] + (e[i + 1] - e[i]) * (f - i); }; };
  RIBS.forEach((rb, k) => { const s0 = rb.s0 || 0, br = s0 > 0, cen = (s) => centre(s, rb.a0 + (br ? rb.lead * sst(s, s0, s0 + 0.4) : 0));
    const raw = (u) => { const s = s0 + (1 - s0) * u, c = cen(s), e = 0.002, Tn = cen(Math.min(1, s + e)).sub(cen(Math.max(0, s - e))).normalize(), Nr = V(c.x, 0, c.z).normalize();
      const Bv = new THREE.Vector3().crossVectors(Tn, Nr).normalize(); if (Bv.y < 0) Bv.negate();
      const w = sst(s, 0.0, 0.22), B = Bv.multiplyScalar(w).addScaledVector(Nr, -(1 - w)).addScaledVector(up, 0.3 * (1 - w)).normalize(), Nn = new THREE.Vector3().crossVectors(B, Tn).normalize(); if (Nn.dot(V(Nr.x * w, 1 - w, Nr.z * w)) < 0) Nn.negate();
      const tp = br ? sst(u, 0, 0.14) : sst(s, 0, 0.07), flare = br ? 1 : 1 + 0.5 * (1 - sst(s, 0.03, 0.24));
      const k2 = rb.wk * (0.45 + 1.0 * Math.pow(1 - s, 0.8)) * (1 + 0.2 * Math.sin(s * 9 + k * 2)) * flare * (0.04 + 0.96 * tp); return { c, B, N: Nn, k: k2, hw: 1.0 * k2, th: 0.42 * (0.5 + 0.5 * Math.min(1, k2)) * (0.1 + 0.9 * tp) }; };
    const gw_ = giveWay(raw), path = (u) => { const p = raw(u), g = gw_(u); if (g > 0) { const r = Math.hypot(p.c.x, p.c.z); p.c.x *= (r + g) / r; p.c.z *= (r + g) / r; } return p; };
    /* a deep band with ribs standing on it: the two edge ribs proud and fat, the inner ones lower, so the band is scooped and every fold holds a shadow */
    /* one sculpted sweep: a single thick band, lens-shaped across, its two edges rolled into fat rounded beads, and a few shallow flutes
       running its length in the same white (it was a dark band carrying six separate ribs, which read as a bundle of pipes) */
    const NT = br ? 96 : 190; K.add('whR', stripGeometry(path, 0, NT, 14, { w: 3.6, t: 1.55, n: 0, e: 1 }));
    for (const u of [-1, 1]) K.add('whR', stripGeometry(path, u * 3.45, NT, 8, { w: 0.62, t: 2.5, n: 0.12, e: 0.9 }));
    if (!br) for (const u of [-0.5, 0, 0.5]) K.add('whF', stripGeometry(path, u * 3.3, NT, 4, { w: 0.2, t: 1.72 - 0.34 * u * u, n: 0.0, e: 1 })); });
  /* trees on the decks: few and tall, each where the deck stands clear of the slab above and of the ribbons, never near a door,
     the crown starting above head height so nothing hangs in the way of anyone walking round */
  { const R6 = rnd(77), inv = T.map(t => t.m.clone().invert()), rbP = [];
    for (const rb of RIBS) for (let s = rb.s0 || 0; s <= 1; s += 0.004) { const c = centre(s, rb.a0 + (rb.s0 ? rb.lead * sst(s, rb.s0, rb.s0 + 0.4) : 0)); rbP.push([c, rb.wk * (0.45 + Math.pow(1 - s, 0.8)) * 3.4]); }
    for (const { i, t, R, at } of rimT) { const rr = R - 0.68, base = t.y + 0.5 /* on the upstand at the edge, clear of the deck and the bed */, bl = i ? RM.LA - i * 0.52 : RM.AD, da = Math.PI / 2 - bl, C = [];
      for (let k = 0; k < 72; k++) { const a = k / 72 * TAU, p = at(a, rr), q = p.clone().applyMatrix4(inv[i + 1]), open = Math.hypot(q.x, q.z) - T[i + 1].R;
        const door = Math.abs(Math.atan2(Math.sin(a - da), Math.cos(a - da))) * rr; if (door < 5 || open < 0.5) continue;
        let rib = 99; for (const [c, hw] of rbP) if (c.y > base + 1.2 && c.y < base + 6.5) rib = Math.min(rib, Math.hypot(c.x - p.x, c.z - p.z) - hw); if (rib < 1.9) continue;
        C.push({ a, p, sc: Math.min(open, 2.2) + Math.min(rib, 4) * 0.25 + R6() * 0.3 }); }
      C.sort((u, v) => v.sc - u.sc); const got = [], want = i < 4 ? 3 : i < 8 ? 2 : 1;
      for (const c of C) { if (got.length >= want) break; if (got.some(g => Math.abs(Math.atan2(Math.sin(c.a - g.a), Math.cos(c.a - g.a))) * rr < Math.max(7, rr * 1.1))) continue; got.push(c);
        tree(K, c.p.x, base, c.p.z, 5.0 + R6() * 0.7, 3 * (i * 4 + got.length) + (i % 2 ? 0 : 2));   /* the two broad kinds: their crowns start above 2.3 m */ } } }
  K.done(G);
  for (const m of KS.done(G)) { m.castShadow = false; m.receiveShadow = false;
    if (m.material === M.pool) m.onBeforeRender = () => { M.pool.emissiveIntensity = 0.85 * THREE.MathUtils.smoothstep(0.62 - env.scene.environmentIntensity, 0, 0.36); }; }   /* the lamps' pools come up as the sky's light goes */
  return { x: 0, y: 40, z: 0 };
}
