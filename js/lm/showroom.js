/* Mind Curator World — Showroom: a long glass gallery under a thin black roof, six screens of the studio's real work on a basalt wall */
import { THREE, TAU, V, kit, letters, screen, workImg, workItems, rnd } from '../kit.js?v=291';
import { swingDoors } from '../inkit.js?v=291';

const doors = [];
/* it has an inside (js/in/showroom.js): the gallery in front of the wall, the reading room behind it; the door swings for whoever walks up */
export const inside = { yMax: 8, tick(dt, who, onFoot) { for (const d of doors) d.tick(dt, who, onFoot); } };
/* the room, for the inside: floor level, ceiling, the glass box, the stone wall */
export const RM = { Y: 0.32, C: 5.07, x0: -12.6, x1: 15.8, zf: 4.4, zb: -5.4, wx0: -10.2, wx1: 13.4, wzf: 0.9, wzb: 0.2 };

/* one portrait screen: a real site from the studio's work — its own title, its live screenshot whole, its own line and address */
async function siteScreen(env, manager, i, w, h, dark, glow) {
  const all = workItems(), it = all.length ? all[((i % all.length) + all.length) % all.length] : null, im = await workImg(i, manager);
  return screen(env, w, h, (g, W, H) => {
    const F = (wt, px) => wt + ' ' + px + 'px "Helvetica Neue", Helvetica, Arial, sans-serif', ink = '#101214', sub = '#5f6468', m = Math.round(W * 0.06);
    g.fillStyle = '#f5f5f2'; g.fillRect(0, 0, W, H); g.textBaseline = 'alphabetic';
    g.fillStyle = '#f26a1b'; g.beginPath(); g.arc(m + W * 0.02, Math.round(H * 0.045), W * 0.018, 0, 7); g.fill(); g.fillStyle = ink; g.font = F(700, Math.round(W * 0.082)); g.fillText(((it && it.title) || '').toUpperCase(), m, Math.round(H * 0.085), W - 2 * m);
    g.fillStyle = sub; g.font = F(400, Math.round(W * 0.036)); g.fillText(it && it.live && it.url ? it.url.replace(/^https?:\/\//, '').replace(/\/$/, '') : '', m, Math.round(H * 0.125), W - 2 * m);
    const ih = Math.round((W - 2 * m) * 0.625), y0 = Math.round(H * 0.16);
    if (im) g.drawImage(im, m, y0, W - 2 * m, ih); else { g.fillStyle = '#d9d7d1'; g.fillRect(m, y0, W - 2 * m, ih); }
    /* the site's own line, wrapped */
    g.fillStyle = ink; g.font = F(400, Math.round(W * 0.047)); const words = ((it && (it.line || it.desc)) || '').split(' '); let line = '', y = y0 + ih + Math.round(H * 0.07), n = 0;
    for (const wd of words) { if (g.measureText(line + wd).width > W - 2 * m && line) { g.fillText(line, m, y); y += Math.round(W * 0.064); line = ''; if (++n >= 4) break; } line += wd + ' '; }
    if (n < 4) { g.fillText(line, m, y); y += Math.round(W * 0.064); }
    /* a second look at the same page: its lower half, enlarged */
    const y1 = y + Math.round(H * 0.01), h2 = H - m - y1; if (im && h2 > 40) { const sw = im.width * 0.5, sh = sw * h2 / (W - 2 * m); g.drawImage(im, im.width * 0.25, Math.max(0, im.height - sh), sw, Math.min(sh, im.height), m, y1, W - 2 * m, h2); }
  }, { glow, px: 768 });
}
/* a screen is as bright at night as by day; in the dark the eye is open wider, so it is turned down, not up (the night's glow x2.3 burnt all six out to white) */
function steady(m, day, dark) { m.userData.ownGlow = true; m.onBeforeRender = (r, scene) => { const e = scene.environmentIntensity == null ? 0.85 : scene.environmentIntensity, f = Math.min(1, Math.max(0, (e - 0.24) / 0.61)); m.emissiveIntensity = dark + (day - dark) * f; }; return m; }

/* a tuft of ornamental grass: thin arching blades */
function tuft(out, x, y, z, h, n, R, spread = 0.22) {
  for (let i = 0; i < n; i++) { const a = R() * TAU, l = h * (0.6 + R() * 0.5), lean = 0.35 + R() * 0.75, bx = x + (R() - 0.5) * spread, bz = z + (R() - 0.5) * spread, w = 0.006 + R() * 0.005, c = Math.cos(a), s = Math.sin(a);
    const p0 = [bx, y, bz], p1 = [bx + c * l * lean * 0.35, y + l * 0.62, bz + s * l * lean * 0.35], p2 = [bx + c * l * lean, y + l * (0.95 - lean * 0.3), bz + s * l * lean];
    out.push(p0[0] - s * w, p0[1], p0[2] + c * w, p0[0] + s * w, p0[1], p0[2] - c * w, p1[0] + s * w, p1[1], p1[2] - c * w,
             p0[0] - s * w, p0[1], p0[2] + c * w, p1[0] + s * w, p1[1], p1[2] - c * w, p1[0] - s * w, p1[1], p1[2] + c * w,
             p1[0] - s * w, p1[1], p1[2] + c * w, p1[0] + s * w, p1[1], p1[2] - c * w, p2[0], p2[1], p2[2]); }
}
function blades(tris) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3)); const n = new Float32Array(tris.length); for (let i = 0; i < n.length; i += 3) { n[i] = 0.15; n[i + 1] = 0.95; n[i + 2] = 0.25; } g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g; }

export const plot = { w: 48, d: 22 };
export default async function ({ env, manager, M }, G) {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const basaltD = M.basalt.clone(); basaltD.color.set(0x2c2d31);
  const stoneH = M.granite.clone(); stoneH.color.set(0x3b3c40); stoneH.envMapIntensity = 0.55; stoneH.roughness = 0.42;   /* the picture wall: honed dark stone as in Go-Live's hall, not rubble rock (53rd) */
  const ashlar = M.granite.clone(); ashlar.color.set(0x34363a);
  const stoneP = M.granite.clone(); stoneP.color.set(0x9a9ea3);
  M = Object.assign({}, M, { basaltD, stoneH, ashlar, stoneP,
    polish: std({ color: 0x55585b, roughness: 0.16, metalness: 0.25, envMapIntensity: 1.1 }),
    roofK: std({ color: 0x0c0d0f, roughness: 0.42, metalness: 0.7 }), soffit: std({ color: 0x17181b, roughness: 0.55, metalness: 0.5 }), soffit2: std({ color: 0x141518, roughness: 0.5, metalness: 0.5, side: THREE.DoubleSide }),
    grassA: std({ color: 0x4f5c33, roughness: 0.8, side: THREE.DoubleSide }), grassB: std({ color: 0x7d6f48, roughness: 0.85, side: THREE.DoubleSide }), grassC: std({ color: 0x33472a, roughness: 0.8, side: THREE.DoubleSide }) });
  M.floorIn = std({ color: 0x4d5053, roughness: 0.22, metalness: 0.2, envMapIntensity: 0.55 });
  M.glassS = std({ color: 0x9fb2ba, metalness: 0.9, roughness: 0.04, transparent: true, opacity: 0.12, envMapIntensity: 1.0, depthWrite: false, side: THREE.DoubleSide });
  const K = kit(M), KS = kit(M) /* the floor and ceiling of the room: out of the sun */, R = rnd(8812), Y = 0.32, GH = 4.9, RY = Y + GH;                       /* floor level, glass height, roof underside */
  const gx0 = -12.6, gx1 = 15.8, gzf = 4.4, gzb = -5.4;                                     /* the glass box */

  /* ---------- ground: stone paving, the plinth with its step and dark edge ---------- */
  K.box('stoneP', 48, 0.05, 22, 0, 0.025, 0);
  K.box('polish', 37, Y - 0.05, 15.4, -0.1, 0.05 + (Y - 0.05) / 2, -0.4);                 /* plinth: x -21.7..21.3, z -8.1..7.3 */
  K.box('black', 37.06, 0.1, 0.06, -0.1, Y - 0.05, 7.33); K.box('concreteD', 37, Y / 2, 0.42, -0.1, Y / 4 + 0.03, 7.5);
  for (let x = -18.6; x < 18.4; x += 2.15) K.box('black', 0.012, 0.004, 15.4, x, Y + 0.002, -0.4);     /* slab joints */
  for (const z of [-4.6, -1.2, 2.2, 5.6]) K.box('black', 37, 0.004, 0.012, -0.1, Y + 0.002, z);

  /* ---------- the roof: a thin black plate, thicker only well back from the edge ---------- */
  const rx0 = -18.6, rx1 = 18.8, rzf = 7.5, rzb = -7.7, rw = rx1 - rx0, rd = rzf - rzb, rmx = (rx0 + rx1) / 2, rmz = (rzf + rzb) / 2;
  K.box('roofK', rw, 0.08, rd, rmx, RY + 0.34, rmz);
  { /* the underside slopes up to a knife edge */
    const i = 1.1, yT = RY + 0.3, yB = RY + 0.04, a = [[rx0, rzb], [rx1, rzb], [rx1, rzf], [rx0, rzf]], b = [[rx0 + i, rzb + i], [rx1 - i, rzb + i], [rx1 - i, rzf - i], [rx0 + i, rzf - i]], P = [];
    for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; P.push(a[k][0], yT, a[k][1], b[k][0], yB, b[k][1], b[n][0], yB, b[n][1], a[k][0], yT, a[k][1], b[n][0], yB, b[n][1], a[n][0], yT, a[n][1]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); K.add('soffit2', g); }
  /* soffit panels with shadow joints */
  { const nx = 12, nz = 4, pw = (rw - 2.2) / nx, pd = (rd - 2.2) / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) K.box('soffit', pw - 0.03, 0.03, pd - 0.03, rx0 + 1.1 + (i + 0.5) * pw, RY + 0.025, rzb + 1.1 + (j + 0.5) * pd); }
  /* slim black steel columns, front and back */
  const cols = [gx0 - 0.02, -5.5, 1.6, 8.7, gx1 + 0.02];
  for (const x of cols) for (const z of [gzf + 0.16, gzb - 0.16]) { K.box('black', 0.15, GH, 0.15, x, Y + GH / 2, z); K.box('black', 0.3, 0.02, 0.3, x, Y + 0.01, z); }
  for (const z of [gzf + 0.16, gzb - 0.16]) K.box('black', gx1 - gx0 + 0.3, 0.16, 0.15, (gx0 + gx1) / 2, RY - 0.03, z);
  for (const x of [gx0 - 0.02, gx1 + 0.02]) K.box('black', 0.15, 0.16, gzf - gzb + 0.3, x, RY - 0.03, (gzf + gzb) / 2);

  /* ---------- the glass: frameless panes with fine joints, a black framed door by the stone block ---------- */
  const pane = (ax, az, bx, bz, skip) => { const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 3.55), alongX = Math.abs(bx - ax) > 0.1;
    for (let i = 0; i < n; i++) { if (skip && skip(i)) continue; const t = (i + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, l = len / n - 0.012;
      K.box('glassS', alongX ? l : 0.03, GH - 0.14, alongX ? 0.03 : l, x, Y + (GH - 0.14) / 2 + 0.02, z); }
    for (let i = 1; i < n; i++) { const t = i / n; K.box('black', 0.012, GH - 0.14, 0.012, ax + (bx - ax) * t, Y + GH / 2 - 0.05, az + (bz - az) * t); } };
  pane(gx0, gzf, gx1, gzf, (i) => i === 0); pane(gx0, gzb, gx1, gzb); pane(gx0, gzb, gx0, gzf); pane(gx1, gzb, gx1, gzf);
  K.box('black', gx1 - gx0, 0.05, 0.06, (gx0 + gx1) / 2, Y + 0.025, gzf); K.box('black', gx1 - gx0, 0.05, 0.06, (gx0 + gx1) / 2, Y + 0.025, gzb);
  for (const x of [gx0, gx1]) K.box('black', 0.06, 0.05, gzf - gzb, x, Y + 0.025, (gzf + gzb) / 2);
  { /* the entrance bay: a pivot door in a black frame, fixed glass above and beside it */
    const bw = 3.55, x0 = gx0, dw = 1.8, dh = 2.6, dxc = x0 + 0.1 + dw / 2;
    doors.length = 0; doors.push(swingDoors(G, { x: dxc, y: Y, z: gzf, w: dw - 0.06, h: dh - 0.03, frame: M.black, glass: M.glassS, pull: M.alu }));
    K.box('glassS', bw - dw - 0.2, GH - 0.14, 0.03, x0 + dw + 0.15 + (bw - dw - 0.2) / 2, Y + GH / 2 - 0.05, gzf); K.box('glassS', dw + 0.1, GH - dh - 0.2, 0.03, dxc, Y + dh + (GH - dh) / 2 - 0.05, gzf);
    for (const s of [-1, 1]) K.box('black', 0.06, dh, 0.09, dxc + s * (dw / 2), Y + dh / 2, gzf); K.box('black', dw + 0.06, 0.06, 0.09, dxc, Y + dh, gzf); }

  /* ---------- the basalt wall and the six screens ---------- */
  const wx0 = RM.wx0, wx1 = RM.wx1, wz = 0.9, WH = 4.3;
  K.box('stoneH', wx1 - wx0, WH, 0.7, (wx0 + wx1) / 2, Y + WH / 2, wz - 0.35);
  K.box('black', wx1 - wx0 + 0.04, 0.05, 0.74, (wx0 + wx1) / 2, Y + WH + 0.025, wz - 0.35);
  const picks = [1, 8, 12, 15, 19, 24], SW = 2.8, SH = 3.6, pitch = 4.05, sx0 = (wx0 + wx1) / 2 - pitch * 2.5, sy = Y + 0.36 + SH / 2;
  const fade = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 64, 0, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, '#555'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 4, 64); return new THREE.CanvasTexture(c); })();
  const scr = await Promise.all(picks.map((p, i) => siteScreen(env, manager, p, SW, SH, i === 3, 1.5))); for (const m of scr) steady(m.material, 1.5, 0.62);
  scr.forEach((m, i) => { const x = sx0 + i * pitch; m.position.set(x, sy, wz + 0.1); G.add(m);
    K.box('black', SW + 0.1, SH + 0.1, 0.09, x, sy, wz + 0.05);
    /* the screen's light on the polished floor */
    const f = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH * 0.95), new THREE.MeshBasicMaterial({ alphaMap: fade, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, color: 0xcfd6dc })   /* a soft sheen only: the picture itself read as mirrored writing on the floor */);
    f.userData.ghost = true; f.rotation.x = Math.PI / 2; f.position.set(x, Y + 0.05, wz + 0.16 + SH * 0.475); f.renderOrder = 1; G.add(f); });
  /* a dark ceiling inside and a slim wash-light channel above the screens */
  KS.box('soffit', gx1 - gx0 - 0.3, 0.04, gzf - gzb - 0.3, (gx0 + gx1) / 2, RY - 0.13, (gzf + gzb) / 2);
  KS.box('floorIn', gx1 - gx0 - 0.1, 0.03, gzf - gzb - 0.1, (gx0 + gx1) / 2, Y + 0.015, (gzf + gzb) / 2);
  K.box('black', wx1 - wx0, 0.06, 0.16, (wx0 + wx1) / 2, RY - 0.18, wz + 0.9);

  /* ---------- the stone block at the left end, with the name in lit letters ---------- */
  { const bx0 = -15.5, bx1 = -12.72, bzf = 2.7, bzb = -0.5, BH = 4.3, bw = bx1 - bx0, bd = bzf - bzb, n = 5, ch = BH / n;
    K.box('basaltD', bw, BH, bd, (bx0 + bx1) / 2, Y + BH / 2, (bzf + bzb) / 2); K.box('black', bw + 0.04, 0.05, bd + 0.04, (bx0 + bx1) / 2, Y + BH + 0.025, (bzf + bzb) / 2);
    const s = letters(env, 'Showroom', 2.1, 0.42, new THREE.Color(1.7, 1.66, 1.58), 400); s.position.set((bx0 + bx1) / 2, Y + 1.45, bzf + 0.012); G.add(s);
    const s2 = letters(env, 'Showroom', 2.1, 0.42, new THREE.Color(1.7, 1.66, 1.58), 400); s2.rotation.y = -Math.PI / 2; s2.position.set(bx0 - 0.012, Y + 1.45, (bzf + bzb) / 2); G.add(s2); }

  /* ---------- planters with grasses, in front ---------- */
  const GR = { grassA: [], grassB: [], grassC: [] };
  const bed = (x, z, w, d, h, seed) => { K.box('concreteD', w, h, d, x, 0.05 + h / 2, z); K.box('soil', w - 0.14, 0.03, d - 0.14, x, 0.05 + h + 0.005, z);
    const n = Math.round(w * d * 5); for (let i = 0; i < n; i++) { const px = x + (R() - 0.5) * (w - 0.5), pz = z + (R() - 0.5) * (d - 0.45), k = i % 5; tuft(GR[k < 2 ? 'grassA' : k < 4 ? 'grassB' : 'grassC'], px, 0.05 + h, pz, k === 4 ? 0.22 : 0.3 + R() * 0.3, 40, R, 0.3); } };
  bed(-16.4, 9.5, 5.4, 2.0, 0.42, 1); bed(-5.6, 9.7, 3.6, 1.6, 0.3, 2); bed(-20.2, 4.2, 2.4, 3.2, 0.3, 3); bed(11.5, 9.7, 4.4, 1.6, 0.3, 4);
  for (const k in GR) K.add(k, blades(GR[k]));
  K.done(G);
  for (const m of KS.done(G)) { m.castShadow = false; m.receiveShadow = false; }
  return { x: 0, y: 3.0, z: 4 };
}
