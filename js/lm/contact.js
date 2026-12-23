/* Mind Curator World — Contact: a pale brick pavilion in the shape of a speech bubble, a round brass-framed window onto a lit reception */
import { swingDoors, board } from '../inkit.js?v=232';
import { THREE, TAU, V, boxM, metreUV, kit, plaque, workScreen, leafBlob, tree, shrubs, bollard, rnd } from '../kit.js?v=232';

export const plot = { w: 26, d: 20 };
/* it is walked into (js/in/contact.js): the round window's doors open; a vaulted room with a bench along each side and the desk at the back */
export const RM = { OX: -0.9, Y: 0.055, ZF: 3.4, ZBK: -1.4, IR: 2.62, OY: 2.36, DZ: -0.55, LY: 2.12, LZ: [-0.55, 0.85, 2.25] };   /* LY, LZ: the wall lights */
const doors = [];
export const inside = { yMax: 5.2, tick(dt, who, onFoot) { for (const d of doors) d.tick(dt, who, onFoot); } };

/* pale handmade brick, made here: stretcher bond, 215 x 65 mm bricks with 10 mm lime joints; one tile = 1.8 m x 1.2 m */
function brickCanvas() {
  const W = 1024, H = 683, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = rnd(2024);
  const b = document.createElement('canvas'); b.width = W; b.height = H; const gb = b.getContext('2d');
  g.fillStyle = '#e4dccb'; g.fillRect(0, 0, W, H); gb.fillStyle = '#404040'; gb.fillRect(0, 0, W, H);
  const bw = W / 8, bh = H / 16, j = 5;
  for (let r = 0; r < 16; r++) for (let q = -1; q < 8; q++) { const x = q * bw + (r % 2) * bw / 2 + (R() - 0.5) * 2, y = r * bh + (R() - 0.5) * 1.5, t = R();
    const L = 87 + R() * 6, col = t < 0.08 ? 'hsl(' + (34 + R() * 6) + ',' + (34 + R() * 12) + '%,' + (80 + R() * 5) + '%)' : 'hsl(' + (38 + R() * 8) + ',' + (24 + R() * 14) + '%,' + L + '%)';
    for (const ox of [0, W]) { g.fillStyle = col; g.fillRect(x + ox + j / 2, y + j / 2, bw - j, bh - j);
      for (let k = 0; k < 14; k++) { g.fillStyle = R() < 0.5 ? 'rgba(255,252,244,0.25)' : 'rgba(150,130,100,0.14)'; g.fillRect(x + ox + j / 2 + R() * (bw - j - 8), y + j / 2 + R() * (bh - j - 4), 3 + R() * 14, 1.5 + R() * 3); }
      gb.fillStyle = 'rgb(' + Math.round(190 + R() * 60) + ',0,0)'; const v = Math.round(190 + R() * 60); gb.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; gb.fillRect(x + ox + j / 2 + 1, y + j / 2 + 1, bw - j - 2, bh - j - 2); } }
  return [c, b];
}

/* pale stone paving in random-length courses; one tile = 4.8 m */
function paveCanvas() {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = rnd(606);
  g.fillStyle = '#8f8a80'; g.fillRect(0, 0, N, N);
  for (let r = 0; r < 8; r++) { let x = -R() * 200; while (x < N) { const w = 130 + R() * 190; g.fillStyle = 'hsl(' + (34 + R() * 10) + ',' + (8 + R() * 10) + '%,' + (70 + R() * 12) + '%)'; g.fillRect(x + 2, r * 128 + 2, w - 4, 124);
      for (let k = 0; k < 40; k++) { g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(90,80,70,0.07)'; g.fillRect(x + 2 + R() * (w - 30), r * 128 + 2 + R() * 110, 6 + R() * 26, 3 + R() * 10); } x += w; } }
  return c;
}

export default async function ({ env, manager, M: M0 }, G) {
  const lit = (m, i) => { const c = m.clone(); c.emissive = new THREE.Color(0xffc48a); c.emissiveMap = m.map; c.emissiveIntensity = i; return c; };
  const [bc, bb] = brickCanvas();
  const M = Object.assign({}, M0, {
    brick: new THREE.MeshStandardMaterial({ map: env.canvasTex(bc, true, 1 / 1.8, 1 / 1.2), bumpMap: env.canvasTex(bb, false, 1 / 1.8, 1 / 1.2), bumpScale: 1.6, roughness: 0.93, metalness: 0, color: new THREE.Color(1.0, 0.93, 0.8), emissive: 0xffe9cc, emissiveMap: env.canvasTex(bc, true, 1 / 1.8, 1 / 1.2), emissiveIntensity: 0.16 /* pale cream in its own shade too */ }),
    cGlass: new THREE.MeshStandardMaterial({ color: 0xffdcae, metalness: 0.9, roughness: 0.04, transparent: true, opacity: 0.14, envMapIntensity: 0.7, depthWrite: false, side: THREE.DoubleSide }),
    cMast: new THREE.MeshStandardMaterial({ color: 0x7a623c, metalness: 1, roughness: 0.34 }),
    cPave: new THREE.MeshStandardMaterial({ map: env.canvasTex(paveCanvas(), true, 1 / 4.8), roughness: 0.85, metalness: 0, color: 0xb9b2a6 }),
    cSoldier: new THREE.MeshStandardMaterial({ color: 0xe6d8bc, roughness: 0.92, metalness: 0 }),
    cOak: (() => { const m = lit(M0.oak, 0.34); m.color.set(0xcdbfa8); m.emissive.set(0xffe2c0); return m; })(), cFloor: (() => { const m = lit(M0.oak, 0.2); m.color.set(0x86867f); m.emissive.set(0xffe2c0); return m; })(),
    cBrass: new THREE.MeshStandardMaterial({ color: 0xa3854f, metalness: 1, roughness: 0.3, emissive: 0x6b4a1c, emissiveIntensity: 0.12 }),
    cPot: new THREE.MeshStandardMaterial({ color: 0xcfc4b2, roughness: 0.7, emissive: 0xffb873, emissiveIntensity: 0.15 }),
    cLeaf: (() => { const m = M0.leaf.clone(); m.emissive = new THREE.Color(0x5a6a30); m.emissiveIntensity = 0.25; return m; })()
  });
  const K = kit(M);
  /* the bubble, seen from the front. Local to its own centre line; x0 moves it onto the plot */
  const x0 = -0.9, R = 4.4, CY = 2.25, P = [5.75, 3.8], BR = [2.15, -0.1], ZF = 3.4, ZB = -3.6, WT = 0.4;
  const OC = [0, 2.36], OR = 2.3, IR = 2.62;                            /* the round opening; IR = the vaulted room behind it */
  const d = Math.hypot(P[0], P[1] - CY), aT = Math.atan2(P[1] - CY, P[0]) + Math.acos(R / d), a0 = Math.PI + Math.asin((CY + 0.1) / R);
  const line = []; for (let i = 0, n = 72; i <= n; i++) { const a = a0 + (aT - a0) * i / n; line.push([Math.cos(a) * R, CY + Math.sin(a) * R]); }
  line.push(P, BR);
  const outline = () => { const s = new THREE.Shape(); line.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; };
  const hole = (r) => { const h = new THREE.Path(); h.absarc(OC[0], OC[1], r, 0, TAU, true); return h; };
  /* brick that follows the curve: on the outer skin, u runs front to back and v runs along the outline, so the courses wrap over the roof */
  const cum = [0]; for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const along = (x, y) => { let best = 1e9, s = 0; for (let i = 1; i < line.length; i++) { const ax = line[i - 1][0], ay = line[i - 1][1], bx = line[i][0] - ax, by = line[i][1] - ay, l2 = bx * bx + by * by, t = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / l2)), dd = Math.hypot(x - ax - bx * t, y - ay - by * t); if (dd < best) { best = dd; s = cum[i - 1] + Math.sqrt(l2) * t; } } return [best, s]; };
  const skin = (g) => { g = metreUV(g); const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { if (Math.abs(n.getZ(i)) > 0.5) continue; const [dist, s] = along(p.getX(i), p.getY(i)); if (dist < 0.02) uv.setXY(i, p.getZ(i), s); } return g; };
  const ext = (shape, depth, z) => { const g = skin(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 64 })); g.translate(x0, 0, z); return g; };
  /* the round opening is cut square to the ground between the door jambs, so the doors reach the floor */
  const gate = () => { const h = new THREE.Path(), yi = OC[1] - Math.sqrt(OR * OR - 0.81), a = Math.atan2(yi - OC[1], -0.9); h.moveTo(0.9, 0.02); h.lineTo(-0.9, 0.02); h.lineTo(-0.9, yi); h.absarc(OC[0], OC[1], OR, a, Math.PI - a, true); h.lineTo(0.9, 0.02); return h; };
  { const f = outline(); f.holes.push(gate()); K.add('brick', ext(f, WT, ZF - WT));                       /* the front wall with its round opening */
    const b = outline(); b.holes.push(hole(IR)); K.add('brick', ext(b, ZF - WT - ZB, ZB));                  /* the body */
    K.add('brick', ext(outline(), 0.3, ZB - 0.3)); }                                                        /* the back wall */
  /* soldier courses: along the whole top edge, and as an arch ring around the opening */
  const brickAt = (x, y, ang, len, zc, dz) => { const b = boxM(0.068, len, dz); b.rotateZ(ang); b.translate(x0 + x, y, zc); K.add('cSoldier', b); };
  for (let s = 0.04; s < cum[cum.length - 1]; s += 0.085) { let i = 1; while (cum[i] < s) i++; const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1]), ax = line[i - 1][0], ay = line[i - 1][1], bx = line[i][0], by = line[i][1], tx = bx - ax, ty = by - ay, l = Math.hypot(tx, ty), nx = ty / l, ny = -tx / l;
    brickAt(ax + tx * t + nx * 0.1, ay + ty * t + ny * 0.1, Math.atan2(ty, tx), 0.215, ZF - 0.09, 0.24); }
  { const n = Math.round(TAU * OR / 0.085); for (let i = 0; i < n; i++) { const a = i / n * TAU, r = OR + 0.115, y = OC[1] + Math.sin(a) * r; if (y < -0.2 || (y < 0.35 && Math.abs(Math.cos(a) * r) < 1.0)) continue; brickAt(OC[0] + Math.cos(a) * r, y, a - Math.PI / 2, 0.235, ZF - 0.07, 0.22); } }

  /* ---------- the round window: brass rings, radial bars, a pair of glass doors ---------- */
  const ox = x0 + OC[0], oy = OC[1], zg = ZF - 0.2, pol = (r, a, z = zg) => V(ox + Math.cos(a) * r, oy + Math.sin(a) * r, z);
  const ring = (r, t, z = zg) => { const g = new THREE.TorusGeometry(r, t, 10, 120); g.translate(ox, oy, z); K.add('cBrass', g); };
  ring(OR - 0.05, 0.06); ring(OR - 0.05, 0.035, ZF - 0.03);
  { const a0 = -Math.acos(0.85 / 1.55), g = new THREE.TorusGeometry(1.55, 0.045, 10, 100, Math.PI - 2 * a0); g.rotateZ(a0); g.translate(ox, oy, zg); K.add('cBrass', g); }   /* the inner ring stops at the door jambs */
  { const g = new THREE.CylinderGeometry(OR - 0.02, OR - 0.02, 0.2, 120, 1, true); g.rotateX(Math.PI / 2); g.translate(ox, oy, ZF - 0.12); const m = M.cBrass.clone(); m.side = THREE.DoubleSide; M.cBrassIn = m; K.add('cBrassIn', g); }
  for (const deg of [2, 33, 62, 90, 118, 147, 178, 212, 328]) { const a = deg * Math.PI / 180; K.bar('cBrass', pol(1.57, a), pol(OR - 0.07, a), 0.04, 0.05); }
  { const r = OR - 0.06, yb = -Math.sqrt(r * r - 0.7225), a = Math.atan2(yb, 0.85), top = Math.sqrt(1.55 * 1.55 - 0.7225), sh = new THREE.Shape(); sh.moveTo(0.85, yb); sh.absarc(0, 0, r, a, Math.PI - a, false); sh.lineTo(-0.85, top); sh.lineTo(0.85, top); sh.closePath();
    const g = new THREE.ShapeGeometry(sh, 48); g.translate(ox, oy, zg - 0.01); K.add('cGlass', g);
    /* the lamplight inside, seen from the street: a warm film behind the glass that only shows from outside */
    const film = new THREE.Mesh(new THREE.CircleGeometry(OR - 0.08, 64), new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); film.position.set(ox, oy, zg - 0.12); film.renderOrder = 2; G.add(film); }
  const jh = oy + Math.sqrt(1.55 * 1.55 - 0.85 * 0.85); for (const s of [-1, 1]) K.box('cBrass', 0.06, jh, 0.07, ox + s * 0.85, jh / 2, zg);
  K.box('cBrass', 1.76, 0.07, 0.07, ox, jh - 0.035, zg);
  M.cDoor = new THREE.MeshStandardMaterial({ color: 0xe0d2b8, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.22, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide });
  doors.push(swingDoors(G, { x: ox, y: 0.06, z: zg, w: 1.64, h: jh - 0.14, ry: 0, frame: M.cBrass, glass: M.cDoor, pull: M.cBrass }));

  /* ---------- the reception inside: a small plastered vault. Its light is painted on the plaster: brass uplights along both
     sides, a picture light over the back wall, the shadow where the wall meets the floor ---------- */
  { const zR = RM.ZBK, zE = ZF - WT, RI = IR - 0.05, cv = (W, H, draw) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); draw(g, W, H); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.channel = 1; return t; };
    const blob = (g, x, y, rx, ry, a, col = '255,223,180') => { g.save(); g.translate(x, y); g.scale(rx, ry); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, 'rgba(' + col + ',' + a + ')'); r.addColorStop(0.45, 'rgba(' + col + ',' + a * 0.42 + ')'); r.addColorStop(1, 'rgba(' + col + ',0)'); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); };
    const plaster = (lm) => { const m = M0.white.clone(); m.color.set(0xd9c4a2); m.emissive = new THREE.Color(0xffd2a0); m.emissiveMap = lm; m.emissiveIntensity = 0.7; m.envMapIntensity = 0.2; return m; };
    const aS = Math.acos((oy - RM.LY) / RI) / TAU;                         /* how far round the wall the lights sit */
    /* the vault: u goes round from the floor up the right wall, over the top and down the left; v from the back wall to the front */
    const lmV = cv(1024, 512, (g, W, H) => { g.fillStyle = 'rgb(134,116,95)'; g.fillRect(0, 0, W, H);
      { const t = g.createLinearGradient(0, 0, W, 0); t.addColorStop(0.3, 'rgba(40,30,20,0)'); t.addColorStop(0.5, 'rgba(40,30,20,0.3)'); t.addColorStop(0.7, 'rgba(40,30,20,0)'); g.fillStyle = t; g.fillRect(0, 0, W, H); }   /* the crown is furthest from every lamp */
      g.globalCompositeOperation = 'lighter';
      for (const z of RM.LZ) { const y = (1 - (z - zR) / (zE - zR)) * H; for (const s of [1, -1]) { const u = s > 0 ? aS : 1 - aS;
        blob(g, (u + s * 0.075) * W, y, 0.105 * W, 0.15 * H, 0.62); blob(g, (u + s * 0.02) * W, y, 0.03 * W, 0.06 * H, 0.5); blob(g, (u - s * 0.05) * W, y, 0.06 * W, 0.11 * H, 0.42); } }
      blob(g, 0.5 * W, (1 - (0.9 - zR) / (zE - zR)) * H, 0.2 * W, 0.3 * H, 0.1);                       /* the little the pendant throws upward */
      g.globalCompositeOperation = 'source-over';
      for (const s of [1, -1]) { const t = g.createLinearGradient(s > 0 ? 0 : W, 0, s > 0 ? 0.2 * W : 0.8 * W, 0); t.addColorStop(0, 'rgba(24,16,9,0.85)'); t.addColorStop(0.45, 'rgba(24,16,9,0.55)'); t.addColorStop(1, 'rgba(24,16,9,0)'); g.fillStyle = t; g.fillRect(s > 0 ? 0 : 0.8 * W, 0, 0.2 * W, H); }   /* low down, behind the benches */
      { const t = g.createLinearGradient(0, H, 0, H * 0.9); t.addColorStop(0, 'rgba(24,16,9,0.4)'); t.addColorStop(1, 'rgba(24,16,9,0)'); g.fillStyle = t; g.fillRect(0, H * 0.9, W, H * 0.1); }       /* the corner at the back wall */
      { const t = g.createLinearGradient(0, 0, 0, H * 0.16); t.addColorStop(0, 'rgba(214,226,240,0.3)'); t.addColorStop(1, 'rgba(214,226,240,0)'); g.fillStyle = t; g.fillRect(0, 0, W, H * 0.16); } });  /* daylight from the round window */
    { const nu = 96, nv = 10, pos = [], nor = [], uv = [], uv1 = [], idx = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu * TAU, z = zR + (zE - zR) * j / nv; pos.push(ox + Math.sin(a) * RI, oy - Math.cos(a) * RI, z); nor.push(-Math.sin(a), Math.cos(a), 0); uv.push(a * RI, z); uv1.push(i / nu, j / nv); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1, 2)); g.setIndex(idx);
      const m = new THREE.Mesh(g, plaster(lmV)); m.receiveShadow = false; m.userData.k = 'cVault'; G.add(m); }
    /* the back wall: washed from the brass picture light over the board, darker towards its rim and the floor */
    const lmB = cv(512, 512, (g, W, H) => { const Y = (y) => (1 - (y - (oy - IR)) / (2 * IR)) * H; g.fillStyle = 'rgb(118,102,83)'; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter'; blob(g, 0.5 * W, Y(3.15), 0.36 * W, 0.2 * H, 0.5); blob(g, 0.5 * W, Y(3.6), 0.25 * W, 0.05 * H, 0.5);
      for (const s of [-1, 1]) blob(g, (0.5 + s * 0.47) * W, Y(RM.LY + 0.3), 0.12 * W, 0.2 * H, 0.35); g.globalCompositeOperation = 'source-over';
      { const t = g.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W * 0.5); t.addColorStop(0, 'rgba(24,16,9,0)'); t.addColorStop(1, 'rgba(24,16,9,0.6)'); g.fillStyle = t; g.fillRect(0, 0, W, H); }
      { const t = g.createLinearGradient(0, Y(0), 0, Y(1.5)); t.addColorStop(0, 'rgba(24,16,9,0.7)'); t.addColorStop(1, 'rgba(24,16,9,0)'); g.fillStyle = t; g.fillRect(0, Y(1.5), W, H); } });
    { const g = new THREE.CircleGeometry(IR, 72), p = g.attributes.position, uv = [], uv1 = []; for (let i = 0; i < p.count; i++) { uv.push(p.getX(i), p.getY(i)); uv1.push(p.getX(i) / (2 * IR) + 0.5, p.getY(i) / (2 * IR) + 0.5); }
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1, 2)); g.translate(ox, oy, zR);
      const m = new THREE.Mesh(g, plaster(lmB)); m.receiveShadow = false; m.userData.k = 'cBack'; G.add(m); }
    /* the lights themselves: a brass tube on a round plate, open at both ends */
    const lx = Math.sqrt(RI * RI - Math.pow(RM.LY - oy, 2));
    for (const z of RM.LZ) for (const s of [-1, 1]) { const x = ox + s * (lx - 0.085); K.cyl('cBrass', 0.042, 0.042, 0.3, x, RM.LY, z, 18); { const g = new THREE.CylinderGeometry(0.07, 0.07, 0.06, 20); g.rotateZ(Math.PI / 2); g.translate(ox + s * (lx - 0.03), RM.LY, z); K.add('cBrass', g); }
      K.cyl('lit', 0.036, 0.036, 0.004, x, RM.LY + 0.151, z, 14); K.cyl('lit', 0.036, 0.036, 0.004, x, RM.LY - 0.151, z, 14); }
    K.box('cBrass', 1.7, 0.035, 0.05, ox, 3.66, zR + 0.16); for (const s of [-1, 1]) K.box('cBrass', 0.025, 0.025, 0.16, ox + s * 0.7, 3.66, zR + 0.08); K.box('lit', 1.62, 0.006, 0.03, ox, 3.64, zR + 0.16); }
  const fw = 2 * Math.sqrt(IR * IR - oy * oy) - 0.1; K.box('cFloor', fw + 0.6, 0.05, ZF - ZB - 0.3, ox, 0.03, (ZF + ZB) / 2 - 0.1, 'z');
  K.box('stone', 2.4, 0.06, 0.6, ox, 0.03, ZF - 0.1);                                                     /* threshold */
  /* at the back: the desk, a lamp over it, and on the wall behind it how to reach the studio (the benches come with the inside) */
  const dz = RM.DZ; K.box('cOak', 1.9, 0.98, 0.6, ox, 0.6, dz, 'y'); K.box('cBrass', 1.96, 0.05, 0.66, ox, 1.115, dz); K.box('cBrass', 1.92, 0.12, 0.62, ox, 0.11, dz);
  for (let i = 0; i < 27; i++) K.cyl('cOak', 0.031, 0.031, 0.9, ox - 0.91 + i * 0.07, 0.62, dz + 0.3, 10);                                       /* its front is reeded */
  K.box('black', 0.42, 0.28, 0.02, ox + 0.3, 1.28, dz - 0.05); K.box('alu', 0.42, 0.015, 0.3, ox + 0.3, 1.14, dz + 0.1);                     /* laptop */
  K.box('white', 0.3, 0.05, 0.22, ox - 0.15, 1.16, dz + 0.1);                                                                              /* papers */
  K.cyl('cPot', 0.1, 0.075, 0.26, ox - 0.7, 1.26, dz + 0.05, 16); K.add('cLeaf', leafBlob(ox - 0.7, 1.7, dz + 0.05, 0.3, 0.3, 0.26, 40, 5, 0.12));
  K.cyl('black', 0.01, 0.01, 1.3, ox, 4.2, 0.9, 6); K.cyl('cBrass', 0.08, 0.4, 0.17, ox, 3.5, 0.9, 32); K.cyl('lit', 0.34, 0.34, 0.02, ox, 3.41, 0.9, 32);
  { const b = board(env, 'contact', 2.3, 1.5, { tone: 'contact',}); b.position.set(ox, 2.75, ZB + 2.26); b.userData.ghost = true; G.add(b); K.box('cBrass', 2.38, 1.58, 0.03, ox, 2.75, ZB + 2.235); }
  for (const [px, i] of [[-1.72, 3], [1.72, 8]]) { const s = await workScreen(env, manager, i, 0.62, 0.8, { tone: 'contact', caption: false, glow: 0.55, px: 256 }); s.position.set(ox + px, 2.5, ZB + 2.27); s.userData.ghost = true; G.add(s); K.box('cBrass', 0.7, 0.88, 0.03, ox + px, 2.5, ZB + 2.24); }

  /* ---------- the plate, the mast, the ground ---------- */
  { const s = plaque(env, 'Contact', 1.7, 0.58, { bg: '#ffffff', fg: '#111111', edge: 0x111111, metal: 0.1, rough: 0.4, glow: 0.35, size: 0.62, weight: 700 }); s.position.set(x0 - 3.35, 2.95, ZF + 0.07); G.add(s);
    K.box('lit', 1.1, 0.03, 0.06, x0 - 3.35, 3.31, ZF + 0.06); }
  { const mx = x0 + 3.55, mz = ZF + 1.5, H = 7.0; K.cyl('cMast', 0.085, 0.1, H, mx, H / 2, mz, 24); K.cyl('cMast', 0.2, 0.2, 0.04, mx, 0.02, mz, 24); K.cyl('cMast', 0.11, 0.11, 0.3, mx, 0.2, mz, 24);
    for (const y of [H - 0.25, H - 0.9]) K.cyl('dark', 0.1, 0.1, 0.07, mx, y, mz, 16);
    for (const [dx, h] of [[-0.24, 1.0], [0.26, 1.15], [-0.1, 0.75], [0.1, 0.75]]) { const y = H - 0.6 + (Math.abs(dx) > 0.2 ? 0 : 0.75); K.bar('dark', V(mx, H - 0.6, mz), V(mx + dx, H - 0.6, mz), 0.025); K.cyl(Math.abs(dx) > 0.2 ? 'dark' : 'steelW', 0.022, 0.022, h, mx + dx, y + (Math.abs(dx) > 0.2 ? 0 : 0), mz, 8); }
    K.box('dark', 0.1, 0.16, 0.2, mx - 0.16, H - 1.35, mz); }
  K.box('cPave', 25.6, 0.05, 19.6, 0, 0.025, 0);
  /* planting beds with low stone kerbs: at the right and under the point */
  const bed = (cx, cz, w, dd, seed, hh) => { K.box('limestone', w, 0.2, dd, cx, 0.1, cz); K.box('soil', w - 0.3, 0.03, dd - 0.3, cx, 0.205, cz); shrubs(K, cx - w / 2 + 0.2, cz - dd / 2 + 0.2, cx + w / 2 - 0.2, cz + dd / 2 - 0.2, 0.2, seed, hh); };
  bed(9.6, 6.2, 5.0, 2.6, 3, 0.55); bed(7.6, 0.6, 3.6, 2.4, 6, 0.5); 
  tree(K, 10.6, 0, -5.5, 6.5, 5); tree(K, -10.8, 0, -6.5, 7, 8);
  for (const x of [-9.5, -8.2]) bollard(K, x, 0.05, 7.6, 0.9); for (const x of [5.6, 7.2]) bollard(K, x, 0.05, 8.8, 0.9);
  /* v220 premium entrance: Sample D orange ring, brass fins, glass canopy,
     stone steps, base uplight strips — doors/paths untouched */
  M.cAccent = new THREE.MeshStandardMaterial({ color: 0xff6a00, roughness: 0.4, metalness: 0.2, emissive: 0xa04000, emissiveIntensity: 0.5 });
  { const g = new THREE.TorusGeometry(OR + 0.24, 0.028, 10, 120); g.translate(ox, oy, ZF + 0.05); K.add('cAccent', g); }
  for (const sx of [-1, 1]) [[2.85, 3.3], [3.18, 2.8], [3.5, 2.25]].forEach(([o, h]) =>
    K.box('cBrass', 0.055, h, 0.06, ox + sx * o, h / 2, ZF + 0.04));
  K.box('cGlass', 2.7, 0.045, 1.0, ox, 3.92, ZF + 0.48);
  K.box('cBrass', 2.74, 0.06, 0.06, ox, 3.92, ZF + 0.97);
  for (const sx of [-1, 1]) K.bar('cBrass', V(ox + sx * 1.25, 3.94, ZF + 0.92), V(ox + sx * 1.25, 4.45, ZF + 0.02), 0.022);
  for (let i = 0; i < 3; i++) K.box('stone', 3.3 - i * 0.3, 0.055, 0.42, ox, 0.028 + i * 0.012, ZF + 0.62 - i * 0.3);
  for (const sx of [-1, 1]) K.box('lit', 2.6, 0.035, 0.05, ox + sx * 2.55, 0.1, ZF + 0.07);
  K.box('cAccent', 1.7, 0.07, 0.04, x0 - 3.35, 2.62, ZF + 0.07);
  K.done(G);
  return { x: ox, y: 3.3, z: ZF };
}
