/* Mind Curator World — Papers: four tall travertine slabs standing like files on a shelf, a low oak porch along the front */
import { swingDoors } from '../inkit.js?v=221roadclear1';
import { PAPERS_PORTALS } from '../papers-logic.js?v=221roadclear1';
import { THREE, TAU, V, boxM, kit, plaque, tree, bench, bikeRack, rnd } from '../kit.js?v=221roadclear1';

export const plot = { w: 32, d: 20 };
/* it is walked into (js/in/papers.js): a glass door between the second and third slab, a short passage, and the long room behind */
const STR = 1.0 /* the thickness the room and door were set out from: left as it was, so nothing indoors moves */, _ht = (STR / 2) / Math.sin(0.86);
const ST = 0.62 /* a slab's thickness as the concept has it: a thick sheet with a slim bronze edge (it was 1.0, and the end faces read as heavy dark bands) */, SE = 1.0 /* each slab comes this much further toward the street, so the row closes up and the lit strips between are narrow */;
const _xa = -8.2 + 5.3 + (0.9 - 1.4) * 0.8605 + _ht - 0.3, _xb = -8.2 + 10.6 + (0.9 - 1.4) * 0.8605 - _ht + 0.5, _b = (_xb - _xa - 0.8) / 3;
export const RM = { Y: 0.28, GZ: 0.9, da: _xa + 0.4 + _b, db: _xa + 0.4 + 2 * _b, DH: 2.5, px0: -2.75, px1: 0.1, x0: -9.25, x1: 10.45, z0: -3.25, z1: -0.35, C: 5.3, PC: 2.9 };
const doors = [], falls = [];
export const inside = { yMax: 5.6, tick(dt, who, onFoot) { for (const d of doors) d.tick(dt, who, onFoot); for (const f of falls) { f.tex.offset.y -= dt * f.sp; if (f.lay) f.lay(performance.now()); } } };

/* honed travertine, made here: warm beige, fine horizontal bedding streaks, rows of small dark pits. 4 m x 8 m per tile. */
/* stone turned from the sun is still lit by the whole sky: a fill that fades with the daylight, so nothing glows after dark (51st) */
function skyFill(m, k) { const u = { value: k }, ud = { value: 1 };
  m.onBeforeCompile = (sh) => { sh.uniforms.uSkyFill = u; sh.uniforms.uPaleK = ud; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSkyFill;\nuniform float uPaleK;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * vec3( 0.95, 0.97, 1.03 ) * uSkyFill;\n\tdiffuseColor.rgb *= uPaleK;'); };
  m.onBeforeRender = (r, scene) => { const e = scene.environmentIntensity == null ? 0.85 : scene.environmentIntensity, f = Math.min(1, Math.max(0, (e - 0.3) / 0.5)); u.value = k * f * f * (3 - 2 * f); ud.value = 0.58 + 0.42 * f; };   /* and pale stone under the night's even glow is taken down, as the eye sees it */   /* after dark the sky gives 0.24: the fill is then nothing, and the stone is lit by the lamps and its own slots only (53rd: at 21:00 the slabs stood bright cream) */
  m.userData.ownGlow = true;   /* the night does not multiply what little it emits */
  m.customProgramCacheKey = () => 'mcw-pp-fill2'; return m; }
function travertine() {
  const W = 1024, H = 2048, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = rnd(90210);
  const b = document.createElement('canvas'); b.width = W / 2; b.height = H / 2; const gb = b.getContext('2d'); gb.fillStyle = '#fff'; gb.fillRect(0, 0, W / 2, H / 2);
  g.fillStyle = '#efe3cd'; g.fillRect(0, 0, W, H);
  /* broad beds */
  for (let y = 0; y < H;) { const h = 12 + R() * R() * 230, l = (R() - 0.5) * (h > 90 ? 0.13 : 0.24), gr = g.createLinearGradient(0, y, 0, y + h), cl = l > 0 ? '244,234,216,' : '150,120,88,'; gr.addColorStop(0, 'rgba(' + cl + '0)'); gr.addColorStop(0.5, 'rgba(' + cl + Math.abs(l) + ')'); gr.addColorStop(1, 'rgba(' + cl + '0)'); g.fillStyle = gr; g.fillRect(0, y, W, h); y += h * 0.7; }   /* soft-edged, so they never read as planks */
  /* fine streaks: thin wavy lines that close on themselves across the tile */
  const beds = []; for (let i = 0; i < 46; i++) beds.push([R() * H, 6 + R() * R() * 70]);
  for (let i = 0; i < 1500; i++) { const bd = beds[Math.floor(R() * beds.length)], y = R() < 0.22 ? R() * H : (bd[0] + (R() + R() + R() - 1.5) * bd[1] + H) % H, a = 0.5 + R() * 2.5, k = 1 + Math.floor(R() * 3), ph = R() * TAU, light = R() < 0.45;
    g.strokeStyle = light ? 'rgba(252,246,234,' + (0.08 + R() * 0.2) + ')' : 'rgba(138,98,60,' + (0.18 + R() * 0.36) + ')'; g.lineWidth = 0.5 + R() * R() * 2.4; g.beginPath();
    const x0 = R() < 0.12 ? 0 : R() * W, x1 = x0 === 0 ? W : Math.min(W, x0 + 60 + R() * R() * 520);
    for (let x = x0; x <= x1; x += 16) { const yy = y + Math.sin(x / W * TAU * k + ph) * a; x === x0 ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke(); }
  /* pits, gathered along the beds */
  for (let r = 0; r < 300; r++) { const y0 = R() * H, n = 1 + Math.floor(R() * R() * 22), xs = R() * W, span = 120 + R() * 900;
    for (let i = 0; i < n; i++) { const x = (xs + R() * span) % W, y = y0 + (R() - 0.5) * 12, rx = 2 + R() * R() * 22, ry = 1.0 + R() * 2.6, al = 0.3 + R() * 0.36;
      g.fillStyle = 'rgba(' + Math.round(96 + R() * 40) + ',' + Math.round(72 + R() * 30) + ',' + Math.round(50 + R() * 24) + ',' + al + ')'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill();
      gb.fillStyle = 'rgba(0,0,0,' + al + ')'; gb.beginPath(); gb.ellipse(x / 2, y / 2, rx / 2, Math.max(0.7, ry / 2), 0, 0, TAU); gb.fill(); } }
  /* the open seams travertine is known for: long thin lenses of shadow along a bed, readable from across the street */
  for (let r = 0; r < 84; r++) { const y0 = R() * H, n = 1 + Math.floor(R() * R() * 7), xs = R() * W;
    for (let i = 0; i < n; i++) { const x = (xs + i * (40 + R() * 160)) % W, y = y0 + (R() - 0.5) * 8, rx = 6 + R() * R() * 30, ry = 1.4 + R() * 2.2, al = 0.2 + R() * 0.26;
      g.fillStyle = 'rgba(' + Math.round(82 + R() * 30) + ',' + Math.round(60 + R() * 24) + ',' + Math.round(40 + R() * 20) + ',' + al + ')'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill();
      gb.fillStyle = 'rgba(0,0,0,' + al + ')'; gb.beginPath(); gb.ellipse(x / 2, y / 2, rx / 2, Math.max(0.8, ry / 2), 0, 0, TAU); gb.fill(); } }
  return [c, b];
}

/* oak for the porch, made here so beams never show a parquet pattern: straight grain along V. boards > 0 draws deck-board joints. */
function oakCanvas(boards) {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = rnd(boards ? 812 : 311);
  g.fillStyle = '#bd8a58'; g.fillRect(0, 0, N, N);   /* honey oak (it was #b07a48: red-brown beside the concept) */
  for (let x = 0; x < N; x++) { const a = (R() - 0.5) * 0.24; g.fillStyle = a > 0 ? 'rgba(238,206,150,' + a + ')' : 'rgba(118,82,44,' + (-a) + ')'; g.fillRect(x, 0, 1, N); }
  for (let i = 0; i < 60; i++) { const x = R() * N, w = 2 + R() * 10; g.fillStyle = 'rgba(134,96,54,' + (0.05 + R() * 0.12) + ')'; g.fillRect(x, 0, w, N); }
  for (let i = 0; i < 4; i++) { const x = R() * N, y = R() * N; g.fillStyle = 'rgba(84,50,24,0.55)'; g.beginPath(); g.ellipse(x, y, 4, 8, 0, 0, TAU); g.fill(); }
  if (boards) for (let i = 0; i < boards; i++) { const x = i * N / boards; g.fillStyle = 'rgba(40,24,12,0.8)'; g.fillRect(x, 0, 3, N); g.fillStyle = 'rgba(255,220,170,' + (R() * 0.1) + ')'; g.fillRect(x + 3, 0, N / boards - 3, N); }
  return c;
}

export default async function ({ env, manager, M: M0 }, G) {
  const [tc, tb] = travertine();
  const M = Object.assign({}, M0, {
    trav: skyFill(new THREE.MeshStandardMaterial({ map: env.canvasTex(tc, true, 1 / 4, 1 / 8), emissive: 0xfff0dc, emissiveMap: env.canvasTex(tc, true, 1 / 4, 1 / 8), emissiveIntensity: 0.03, bumpMap: env.canvasTex(tb, false, 1 / 4, 1 / 8), bumpScale: 0.9, roughness: 0.74, metalness: 0, color: new THREE.Color(0.75, 0.7, 0.61) /* (was 0.56, 0.485, 0.385: with the sun behind them the slabs stood mud brown; the concept's travertine is pale cream even in shade) */ }), 0.3),
    pBronze: skyFill(new THREE.MeshStandardMaterial({ color: 0x7f6844, metalness: 0.55, roughness: 0.42, envMapIntensity: 1.0 }), 0.2) /* warm satin bronze that still shows its colour turned from the sun (was 0x5e4830 at 0.85 metal: near black in shade) */,
    pGlassW: (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#2e2012'); gr.addColorStop(0.3, '#5e4020'); gr.addColorStop(0.44, '#b87c3c'); gr.addColorStop(0.52, '#ffdca0'); gr.addColorStop(0.64, '#f0a858'); gr.addColorStop(0.85, '#e09648'); gr.addColorStop(1, '#d88c40'); g.fillStyle = gr; g.fillRect(0, 0, 8, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ color: 0x1a120c, metalness: 0.8, roughness: 0.08, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.5 }); })(),
    pJoint: new THREE.MeshStandardMaterial({ color: 0x6f6a63, roughness: 0.55, envMapIntensity: 0.5 }) /* v214 striped wet stone dark band, clear vs travertine */,
    pBack: new THREE.MeshStandardMaterial({ color: 0x6a563a, metalness: 0.7, roughness: 0.5 }),
    pStripe: new THREE.MeshStandardMaterial({ color: 0x7a7268, roughness: 0.5, envMapIntensity: 0.5 }),
    pOak: new THREE.MeshStandardMaterial({ map: env.canvasTex(oakCanvas(0), true, 1 / 0.9, 1 / 2.4), roughness: 0.72, metalness: 0, color: 0xd8c8b4 /* (untinted it stood pale yellow in the sun: the concept's oak is a deeper honey) */ }),
    pDeck: new THREE.MeshStandardMaterial({ map: env.canvasTex(oakCanvas(8), true, 1 / 1.12, 1 / 2.4), roughness: 0.78, metalness: 0, color: 0xe2d2bd }),
    pGrassA: new THREE.MeshStandardMaterial({ color: 0x77804c, roughness: 0.9, side: THREE.DoubleSide }),
    pGrassB: new THREE.MeshStandardMaterial({ color: 0xb9a878, roughness: 0.9, side: THREE.DoubleSide })
  });
  M.gDoor = new THREE.MeshStandardMaterial({ color: 0xd9c8a8, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.26, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide });
  M.pWall = new THREE.MeshStandardMaterial({ color: 0xd8cdb8, roughness: 0.92, metalness: 0 }); M.pCeil = new THREE.MeshStandardMaterial({ color: 0x3a3128, roughness: 0.9 });
  M.pFloor = (() => { const m = M0.stone.clone(); m.color.set(0xb9b4aa); m.envMapIntensity = 0.5; return m; })();
  const K = kit(M), KS = kit(M) /* the shell indoors: out of the sun */, R = rnd(31), DK = 0.26, O = 'pOak';
  const bx = (kt, k, x0, x1, y0, y1, z0, z1) => kt.box(k, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

  /* ---------- the four slabs: thick files on a shelf, in a row along the street, each turned to the left and leaning forward ---------- */
  const TH = -0.86, LEAN = 0, SW = 4.4, PITCH = 5.3, CZ = 1.4, HS = [15.9, 14.1, 12.3, 10.5] /* (53rd: an eighth taller: against the porch the concept's slabs stand higher than ours did) */, WIDEN = 0 /* upright, square-headed: the concept's slabs neither lean nor rake */, X0 = -8.2, GZ = CZ - 0.5;
  const cT = Math.cos(TH), sT = Math.sin(TH), xAt = (i, z, side) => X0 + i * PITCH + (z - CZ) / -sT * cT + side * (ST / 2) / -sT;   /* x of a slab face at depth z */
  HS.forEach((H, i) => { const SEi = i === 1 ? 0.25 : SE;   /* the second slab stops short: its foot would stand in the way to the door */
    const m = new THREE.Matrix4().makeTranslation(X0 + i * PITCH, DK, CZ).multiply(new THREE.Matrix4().makeRotationY(TH)).multiply(new THREE.Matrix4().makeRotationZ(LEAN));
    /* each slab widens toward its head on the street side, so the bronze front edge rakes outward as it rises */
    const rake = (b) => { const p = b.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j); if (x > 0) p.setX(j, x + (x / (SW / 2)) * (p.getY(j) / H) * WIDEN); } return b; };
    const sb = (k, w, h, d, x, y, z, grain) => { const b = boxM(w, h, d, grain); b.translate(x, y, z); rake(b); b.applyMatrix4(m); return K.add(k, b); };
    { const b = boxM(SW + SEi, H, ST), uv = b.attributes.uv, ou = R() * 4, ov = R() * 8; for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) + ou, uv.getY(j) + ov); b.translate(SEi / 2, H / 2, 0); rake(b); b.applyMatrix4(m); K.add('trav', b); }
    /* the bronze edge frame: a broad front edge, a slim back edge and the head, all a little proud of the stone */
    sb('pBronze', 0.2, H + 0.06, ST + 0.09, SW / 2 + SEi + 0.1, H / 2 + 0.03, 0); sb('pBronze', 0.08, H + 0.06, ST + 0.06, -SW / 2 - 0.04, H / 2 + 0.03, 0);
    sb('pBronze', SW + SEi + 0.2, 0.09, ST + 0.07, SEi / 2 + 0.02, H + 0.045, 0); sb('pBronze', SW + SEi + 0.1, 0.06, ST + 0.05, SEi / 2, 0.03, 0);
    /* stone joints: one bed joint, one upright joint above it */
    for (const z of [-1, 1]) { sb('pJoint', SW + SEi, 0.012, 0.012, SEi / 2, H * 0.47, z * (ST / 2)); sb('pJoint', 0.012, H * 0.53, 0.012, -0.4 + i * 0.25, H * 0.735, z * (ST / 2)); }
    /* between this slab and the next: a tall strip of warm lit glass set back, in a bronze frame */
    if (i < 3) { const gh = HS[i + 1] - 0.9, xa = xAt(i, GZ, 1) - 0.3, xb = xAt(i + 1, GZ, -1) + 0.5, w = xb - xa, cx = (xa + xb) / 2, y0 = DK;
      const pane = (pa, pb, ya, yb) => { const b = boxM(pb - pa, yb - ya, 0.05), uv = b.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j), (uv.getY(j) + ya) / gh); b.translate((pa + pb) / 2, y0 + (ya + yb) / 2, GZ); K.add('pGlassW', b); };
      if (i === 1) { pane(xa, RM.da, 0, gh); pane(RM.db, xb, 0, gh); pane(RM.da, RM.db, RM.DH + 0.08, gh);                   /* the middle bay of this strip is the door */
        K.box('pBronze', RM.db - RM.da, 0.08, 0.14, (RM.da + RM.db) / 2, y0 + RM.DH + 0.04, GZ + 0.04); K.box('lit', RM.db - RM.da - 0.3, 0.02, 0.3, (RM.da + RM.db) / 2, y0 + RM.DH - 0.01, GZ + 0.2);
        doors.push(swingDoors(G, { x: (RM.da + RM.db) / 2, y: y0 + 0.02, z: GZ + 0.02, w: RM.db - RM.da - 0.08, h: RM.DH - 0.04, ry: 0, frame: M.pBronze, glass: M.gDoor, pull: M.pBronze })); }
      else pane(xa, xb, 0, gh); K.box('pBack', w, 0.4, 2.2, cx, y0 + gh + 0.2, GZ - 1.0);
      for (let j = 0; j <= 3; j++) K.box('pBronze', 0.06, gh, 0.12, xa + 0.4 + j * (w - 0.8) / 3, y0 + gh / 2, GZ + 0.05);
      for (const f of [0.34, 0.67]) K.box('pBronze', w, 0.05, 0.1, cx, y0 + gh * f, GZ + 0.05);
      if (i === 1) { bx(K, 'pBack', xa, RM.da, y0, y0 + 0.25, GZ - 0.02, GZ + 0.12); bx(K, 'pBack', RM.db, xb, y0, y0 + 0.25, GZ - 0.02, GZ + 0.12); } else K.box('pBack', w, 0.25, 0.14, cx, y0 + 0.125, GZ + 0.05); }
  });
  /* the rooms behind: a bronze-clad volume, lower than every slab and hidden behind them */
  { const xa = -9.4, xb = 10.6, za = -3.4, zb = -0.2, yt = DK + 5.4, t = 0.15;                                 /* a shell now: back, ends, front with the passage let in, roof */
    bx(K, 'pBack', xa, xb, DK, yt, za, za + t); bx(K, 'pBack', xa, xa + t, DK, yt, za, zb); bx(K, 'pBack', xb - t, xb, DK, yt, za, zb); bx(K, 'pBack', xa, xb, yt - 0.1, yt, za, zb);
    bx(K, 'pBack', xa, RM.px0, DK, yt, zb - t, zb); bx(K, 'pBack', RM.px1, xb, DK, yt, zb - t, zb); bx(K, 'pBack', RM.px0, RM.px1, DK + RM.PC, yt, zb - t, zb);
    /* inside: floor, plaster walls, a dark ceiling; the passage from the door */
    bx(KS, 'pFloor', RM.x0, RM.x1, DK, RM.Y, RM.z0, RM.z1); bx(KS, 'pFloor', RM.px0, RM.px1, DK, RM.Y, RM.z1, GZ);
    bx(KS, 'pCeil', RM.x0, RM.x1, RM.C, RM.C + 0.1, RM.z0, RM.z1); bx(KS, 'pCeil', RM.px0 - 0.1, RM.px1 + 0.1, DK + RM.PC, DK + RM.PC + 0.1, RM.z1, GZ);
    /* the plaster lining stands 25 mm proud of the bronze shell's inner faces on every wall: laid flush, the two faces were
       exactly coplanar and z-fought — the flashing diagonal hatch Jai saw on the end wall (v192) */
    bx(KS, 'pWall', RM.x0, RM.x1, DK, RM.C, RM.z0 - 0.015, RM.z0 + 0.025); bx(KS, 'pWall', RM.x0 - 0.015, RM.x0 + 0.025, DK, RM.C, RM.z0, RM.z1); bx(KS, 'pWall', RM.x1 - 0.025, RM.x1 + 0.015, DK, RM.C, RM.z0, RM.z1);
    bx(KS, 'pWall', RM.x0, RM.px0, DK, RM.C, RM.z1 - 0.025, RM.z1 + 0.015); bx(KS, 'pWall', RM.px1, RM.x1, DK, RM.C, RM.z1 - 0.025, RM.z1 + 0.015); bx(KS, 'pWall', RM.px0, RM.px1, DK + RM.PC, RM.C, RM.z1 - 0.025, RM.z1 + 0.015);
    bx(KS, 'pBack', RM.px0 - 0.08, RM.px0, DK, DK + RM.PC, RM.z1, GZ); bx(KS, 'pBack', RM.px1, RM.px1 + 0.08, DK, DK + RM.PC, RM.z1, GZ);
    bx(KS, 'pBack', RM.px0, RM.da - 0.03, DK, DK + RM.PC, GZ - 0.1, GZ - 0.03); bx(KS, 'pBack', RM.db + 0.03, RM.px1, DK, DK + RM.PC, GZ - 0.1, GZ - 0.03); } K.box('dark', 20.2, 0.14, 3.4, 0.6, DK + 5.47, CZ - 3.2);
  for (let x = -7.5; x <= 9; x += 3.2) K.box('glassDark', 1.6, 2.2, 0.05, x, 3.2, CZ - 4.82);

  /* ---------- the porch: an oak deck; a tall open bay at the left, then a short slatted roof in each gap between the slabs, set back
     so every slab stands clear in front of it from foot to head, and a small bay at the right end ---------- */
  const PX0 = -13.6, PX1 = 11.9, PZ0 = CZ - 0.4, PZ1 = CZ + 2.6, PZM = CZ + 2.15, PY = DK + 2.75, cxp = (PX0 + PX1) / 2, lw = PX1 - PX0;
  K.box('pDeck', lw + 0.8, DK, 5.4, cxp, DK / 2, CZ + 1.3, 'x'); K.box(O, lw + 0.84, 0.2, 0.05, cxp, 0.13, CZ + 4.02, 'x');
  const post = (x, z, bl, br, py = PY) => { K.box(O, 0.27, py - DK, 0.27, x, (py + DK) / 2, z, 'y');
    if (bl) K.bar(O, V(x, py - 0.85, z), V(x - 0.95, py - 0.04, z), 0.16, 0.2); if (br) K.bar(O, V(x, py - 0.85, z), V(x + 0.95, py - 0.04, z), 0.16, 0.2);
    if (z > PZ0 + 1) K.bar(O, V(x, py - 0.95, z), V(x, py - 0.04, z - 0.9), 0.16, 0.2); };
  /* one roof bay: beams front and back, rafters and battens kept inside the two bounds xl(z) .. xr(z) */
  const bay = (py, zA, zB, xl, xr, over) => { const zs = []; for (let z = zA - 0.12; z <= zB + over + 1e-6; z += 0.04) zs.push(z);
    for (const z of [zA, zB]) { const a = xl(z), b2 = xr(z); if (b2 - a > 0.3) { K.box(O, b2 - a, 0.38, 0.22, (a + b2) / 2, py + 0.19, z, 'x'); K.box(O, b2 - a, 0.1, 0.3, (a + b2) / 2, py - 0.05, z, 'x'); } }
    let xmin = 1e9, xmax = -1e9; for (const z of zs) { xmin = Math.min(xmin, xl(z)); xmax = Math.max(xmax, xr(z)); }
    for (let x = xmin + 0.2; x < xmax - 0.05; x += 0.62) { const ok = zs.filter((z) => xl(z) <= x - 0.06 && x + 0.06 <= xr(z)); if (ok.length < 8) continue; const z0 = ok[0], z1 = ok[ok.length - 1];
      K.box(O, 0.12, 0.26, z1 - z0, x, py + 0.51, (z0 + z1) / 2, 'z'); }
    for (let z = zA - 0.05; z <= zB + over; z += 0.5) { const a = xl(z) + 0.03, b2 = xr(z) - 0.03; if (b2 - a > 0.3) K.box(O, b2 - a, 0.07, 0.09, (a + b2) / 2, py + 0.675, z, 'x'); } };
  { const py = PY + 0.3, xe = xAt(0, CZ + 1.55, -1) - 0.12;                                                  /* the left bay: taller, and it comes forward to the sign */
    post(PX0 + 0.1, PZ1, 0, 1, py); post(PX0 + 0.1, PZ0, 0, 1, py); post(X0 - 2.5, PZ1, 1, 1, py);
    K.box(O, 0.2, 0.36, PZ1 - PZ0, PX0 + 0.1, py + 0.18, (PZ0 + PZ1) / 2, 'z'); K.box(O, 0.2, 0.36, PZ1 - PZ0 - 1.4, X0 - 2.5, py + 0.18, (PZ0 + PZ1) / 2 + 0.7, 'z');
    bay(py, PZ0, PZ1, () => PX0, (z) => Math.min(xAt(0, z, -1) - 0.12, xe), 0.55); }
  for (let i = 0; i < 3; i++) bay(PY, PZ0, PZM, (z) => xAt(i, z, 1) + 0.1, (z) => xAt(i + 1, z, -1) - 0.12, 0.45);
  { post(PX1 - 0.1, PZM, 1, 0); post(PX1 - 0.1, PZ0, 1, 0); K.box(O, 0.2, 0.36, PZM - PZ0, PX1 - 0.1, PY + 0.18, (PZ0 + PZM) / 2, 'z');
    bay(PY, PZ0, PZM, (z) => xAt(3, z, 1) + 0.1, () => PX1, 0.45); }
  /* the sign: a dark plate between a porch post and a short post, in front of the first slab */
  { const xa = X0 - 2.5, xb = X0 - 0.25, sx = (xa + xb) / 2, sy = DK + 1.25; K.box(O, 0.17, 1.8, 0.17, xb, DK + 0.9, PZ1, 'y');
    for (const y of [sy - 0.5, sy + 0.5]) K.box(O, xb - xa, 0.09, 0.1, sx, y, PZ1, 'x');
    const s = plaque(env, 'Papers', 2.0, 0.8, { bg: '#26221f', fg: '#f3ece0', edge: 0x15120f, size: 0.6, glow: 0.3 }); s.position.set(sx, sy, PZ1 + 0.1); G.add(s); }
  /* benches and planters under the roof */
  const plat = (x, z, l) => { K.rbox(O, l, 0.11, 0.62, x, DK + 0.42, z, 0.02); for (const s of [-1, 1]) K.box(O, 0.14, 0.37, 0.5, x + s * (l / 2 - 0.3), DK + 0.185, z, 'y'); };
  const backed = (x, z, l) => { plat(x, z, l); for (let j = 0; j < 4; j++) K.box(O, l, 0.09, 0.035, x, DK + 0.62 + j * 0.13, z - 0.3 - j * 0.02, 'x'); for (const s of [-1, 1]) K.bar(O, V(x + s * (l / 2 - 0.3), DK + 0.4, z - 0.27), V(x + s * (l / 2 - 0.3), DK + 1.1, z - 0.37), 0.07, 0.06); };
  const grass = (x, y, z, r, n, hh, seed) => { const Q = rnd(seed), mk = (k, cnt) => { const pos = [], nor = [], uv = [];
      for (let i = 0; i < cnt; i++) { const a = Q() * TAU, rr = Q() * r, bx = x + Math.cos(a) * rr, bz = z + Math.sin(a) * rr, h = hh * (0.45 + Q() * 0.5), out = 0.08 + Q() * 0.3, dx = Math.cos(a) * out, dz = Math.sin(a) * out, w = 0.022, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
        const p0a = [bx - px, y, bz - pz], p0b = [bx + px, y, bz + pz], m1 = [bx + dx * 0.35, y + h * 0.62, bz + dz * 0.35], p1a = [m1[0] - px * 0.7, m1[1], m1[2] - pz * 0.7], p1b = [m1[0] + px * 0.7, m1[1], m1[2] + pz * 0.7], tp = [bx + dx, y + h, bz + dz];
        for (const t of [p0a, p0b, p1b, p0a, p1b, p1a, p1a, p1b, tp]) { pos.push(...t); nor.push(dx * 0.5, 1, dz * 0.5); uv.push(0, 0); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); K.add(k, g); };
    mk('pGrassA', n); mk('pGrassB', Math.round(n * 0.6)); };
  const box = (x, z, w, d, h, seed) => { K.box(O, w, h, d, x, DK + h / 2, z, 'x'); K.box(O, w + 0.06, 0.05, d + 0.06, x, DK + h + 0.025, z, 'x'); K.box('soil', w - 0.12, 0.03, d - 0.12, x, DK + h + 0.055, z);
    for (let i = 0; i < Math.max(1, Math.round(w / 0.5)); i++) grass(x - w / 2 + 0.28 + i * 0.5, DK + h + 0.05, z, 0.16, 46, 0.95, seed + i); };
  box(-12.6, CZ + 1.2, 1.6, 0.7, 0.42, 3); plat(-12.3, CZ + 2.6, 2.2);
  for (let i = 0; i < 3; i++) { const gx = X0 + i * PITCH + 2.2; if (i !== 1) { box(gx + 0.75, CZ + 1.45, 0.75, 0.75, 0.5, 8 + i * 5); backed(gx + 2.5, CZ + 2.75, 2.2); }   /* the middle bay is the way in */ box(gx + 3.1, CZ + 0.9, 0.6, 0.6, 0.4, 40 + i); }
  plat(10.6, CZ + 2.9, 1.6);
  /* ---------- the ground around it: a bed of grasses at the left, bike hoops and trees at the right ---------- */
  K.box('dark', 3.4, 0.14, 0.05, -13.9, 0.07, 9.6); K.box('soil', 3.4, 0.1, 2.6, -13.9, 0.05, 8.3);
  for (let i = 0; i < 12; i++) grass(-15.3 + R() * 2.8, 0.1, 7.3 + R() * 2.0, 0.16, 34, 0.6 + R() * 0.4, 100 + i);
  bikeRack(K, 13.6, 0, 8.2, 3, 0); tree(K, 15.0, 0, -3, 5.5, 4); tree(K, -15.0, 0, -6.6, 7.5, 7); tree(K, 14.6, 0, -8, 7, 3);

  /* ---------- v212 Papers portal plaza (Jai reference): stone portal frames with lit
     waterfall curtains, fountain jets, wet striped paving, PAPERS sign ---------- */
  {
    const cols = PAPERS_PORTALS.colours;   /* v215 all five colours in a row facing road */
    const fallCanvas = document.createElement('canvas'); fallCanvas.width = 256; fallCanvas.height = 256;
    { const g = fallCanvas.getContext('2d'), R2 = rnd(212); g.clearRect(0, 0, 256, 256);
      for (let i = 0; i < 420; i++) { const x = R2() * 256;
        g.strokeStyle = 'rgba(240,250,255,' + (0.25 + R2() * 0.65) + ')'; g.lineWidth = 0.8 + R2() * 2.2;
        g.beginPath(); g.moveTo(x, R2() * -30); g.lineTo(x + (R2() - 0.5) * 5, 286); g.stroke(); }
      g.globalCompositeOperation = 'destination-in';   /* v219 soft sheet edges, no hard rectangle */
      const eg = g.createLinearGradient(0, 0, 256, 0);
      eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(0.16, 'rgba(0,0,0,1)'); eg.addColorStop(0.84, 'rgba(0,0,0,1)'); eg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = eg; g.fillRect(0, 0, 256, 256);
      const bg2 = g.createLinearGradient(0, 190, 0, 256);
      bg2.addColorStop(0, 'rgba(0,0,0,1)'); bg2.addColorStop(1, 'rgba(0,0,0,0.25)');
      g.fillStyle = bg2; g.fillRect(0, 190, 256, 66); g.globalCompositeOperation = 'source-over'; }
    /* striped stone paving bands + shallow wet reflective sheet over the plaza */
    for (let i = 0; i < 9; i++) K.box(i % 2 ? 'pJoint' : 'pStripe', 38, 0.05, 0.95, 0, 0.025, 2.9 + i * 0.92); /* v219 wet stone stripes, no pale ground bands */   /* v215 plaza in front of building, inside plot */
    const wet = new THREE.Mesh(new THREE.PlaneGeometry(42, 8),
      new THREE.MeshPhysicalMaterial({ color: 0x24333c, roughness: 0.06, metalness: 0.15, transparent: true, opacity: 0.55, envMapIntensity: 1.6, depthWrite: false }));
    wet.rotation.x = -Math.PI / 2; wet.position.set(0, 0.065, 6.7); /* v216 set back: front edge 10.7, clear gap to footpath/road */
    wet.userData.ghost = true; wet.renderOrder = 2; G.add(wet);
    const dropC = document.createElement('canvas'); dropC.width = dropC.height = 64;
    { const g = dropC.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 30);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    const dropTex = env.canvasTex(dropC, true, 1, 1); dropTex.wrapS = dropTex.wrapT = THREE.ClampToEdgeWrapping;
    let lastFall = 0;
    const animateFalls = (r, s, cam) => { if (cam && Math.hypot(cam.position.x - G.matrixWorld.elements[12], cam.position.z - G.matrixWorld.elements[14]) > 110) return; /* v220 fountain/falls only near */ const now = performance.now(); if (now - lastFall < 33) return; const dt = Math.min(0.1, (now - lastFall) / 1000); lastFall = now;
      for (const f of falls) { f.tex.offset.y -= dt * f.sp; if (f.lay) f.lay(now); } };
    const portalX = PAPERS_PORTALS.xs;   /* v215 row across front plaza, not on footpath edge */
    portalX.forEach((px, i) => {
      const H = PAPERS_PORTALS.height - Math.abs(i - 2) * 0.3, W = PAPERS_PORTALS.width, z = PAPERS_PORTALS.z;
      for (const sd of [-1, 1]) K.box('trav', 1.15, H, 1.25, px + sd * (W / 2 - 0.57), H / 2, z);
      K.box('trav', W, 1.05, 1.25, px, H - 0.52, z);
      K.box('dark', W + 0.15, 0.16, 1.4, px, H + 0.08, z);
      const tex = env.canvasTex(fallCanvas, true, 1, 1);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2.2, 1.6);
      const curtain = new THREE.Mesh(new THREE.PlaneGeometry(W - 2.1, H - 1.15, 1, 8),
        new THREE.MeshBasicMaterial({ map: tex, color: cols[i], transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide }));
      curtain.position.set(px, (H - 1.15) / 2 + 0.08, z); curtain.userData.ghost = true; curtain.renderOrder = 5; curtain.onBeforeRender = animateFalls; G.add(curtain); /* v219 falls+jets animate whenever visible, not only inside */
      /* shallow basin at the curtain foot (v219: white oval splash rings + flat glow removed) */
      if (i !== 2) K.box('pJoint', W - 1.4, 0.22, 1.7, px, 0.11, z + 0.95); /* centre portal walk-through: door path clear */
      const basinWater = new THREE.Mesh(new THREE.PlaneGeometry(W - 1.7, 1.4),
        new THREE.MeshBasicMaterial({ color: cols[i], transparent: true, opacity: 0.5, depthWrite: false }));
      basinWater.rotation.x = -Math.PI / 2; basinWater.position.set(px, 0.24, z + 0.95);
      basinWater.userData.ghost = true; basinWater.renderOrder = 3; G.add(basinWater);
      /* v219 real fountain: 3 nozzles in front of each portal throwing arcs of droplets
         up and back into the basin. Root cause of v215 'no fountain': jets only animated in
         inside.tick, which runs only when the player is at the place — from the road they
         were frozen coloured dots. Now arcs are laid out in the geometry itself and
         animated from onBeforeRender, so they show whenever the portals are on screen. */
      const PER = 44, NOZ = [-1.8, 0, 1.8], N = PER * NOZ.length, pos = new Float32Array(N * 3), seed = new Float32Array(N);
      for (let j = 0; j < N; j++) seed[j] = R();
      const jg = new THREE.BufferGeometry(); jg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const tint = new THREE.Color(cols[i]).lerp(new THREE.Color(0xffffff), 0.72);
      const jets = new THREE.Points(jg, new THREE.PointsMaterial({ color: tint, size: 0.15, map: dropTex,
        transparent: true, opacity: 0.95, depthWrite: false, sizeAttenuation: true }));
      jets.userData.ghost = true; jets.renderOrder = 6; jets.frustumCulled = false; G.add(jets);
      const lay = (now) => { for (let j = 0; j < N; j++) { const noz = NOZ[(j / PER) | 0], u = ((j % PER) / PER + now / 1150 + seed[j] * 0.06) % 1;
          const vx = noz * 0.16 + (seed[j] - 0.5) * 0.22, vy = 3.35, vz = -1.05, tt = u * 0.72;
          pos[j * 3] = px + noz + vx * tt; pos[j * 3 + 1] = 0.3 + vy * tt - 4.9 * tt * tt; pos[j * 3 + 2] = z + 2.05 + vz * tt; }
        jg.attributes.position.needsUpdate = true; };
      lay(0);
      falls.push({ tex, sp: 0.9 + i * 0.08, lay });
    });
    const sign = plaque(env, 'PAPERS', 4.6, 0.95, { bg: '#1c1a18', fg: '#ffffff', edge: 0x15120f, size: 0.72, glow: 0.9 });
    sign.position.set(0, PAPERS_PORTALS.height - 0.55, PAPERS_PORTALS.z + 0.72); sign.userData.ghost = true; G.add(sign);   /* v215 PAPERS sign on centre portal, facing road */
    plat(-17.5, 6.2, 2.4); plat(17.5, 6.2, 2.4); box(-17.5, 10.6, 2.2, 0.8, 0.5, 61); box(17.5, 10.6, 2.2, 0.8, 0.5, 67);
  }
  for (const m of KS.done(G)) { m.castShadow = false; m.receiveShadow = false; }
  K.done(G);
  return { x: 0, y: 4.6, z: CZ + 1 };
}
