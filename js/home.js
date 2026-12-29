/* Mind Curator World — home. A small single-storey house on the quiet corner north of the west street, by the roundabout:
   white render, a cedar-clad porch under a deep flat roof, a garden path from the pavement. Inside (js/in/home.js): one
   room to live and cook in, a bedroom, a bathroom. Not one of the thirteen places: it is where the day ends.
   Local metres: origin at the middle of the plot, y = 0 at the pavement, +z facing the street. */
import * as THREE from 'three';
import { kit, materials, metreUV, tree, shrubs, plaque, planter, bench, V, calm } from './kit.js?v=221roadclear1';
import { places, plotBox } from './places.js?v=221roadclear1';
import { noSun } from './inkit.js?v=221roadclear1';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const AT = { x: -58, z: -21.5, w: 18, d: 14 };
/* the house: outer walls, floor and ceiling heights, the inner walls */
export const H = { x0: -5.5, x1: 5.5, z0: -4.5, z1: 3.0, F: 0.18, C: 2.88, T: 0.24, xi: 1.0, zi: -0.5, door: [-1.4, 3.0] };

const doors = [];
/* a single door leaf hung on one side, opening inwards as someone walks up. o: { x, y, z: the hinge at the floor, w, h, ry, mat, pull, swing } */
function leaf(G, o) {
  const piv = new THREE.Group(); piv.position.set(o.x, o.y, o.z); piv.rotation.y = o.ry || 0; piv.userData.ghost = true; G.add(piv);
  const g = metreUV(new THREE.BoxGeometry(o.w, o.h, 0.045)); g.translate(o.w / 2, o.h / 2, 0); const m = new THREE.Mesh(g, o.mat); m.castShadow = true; piv.add(m);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.14, 10), o.pull); p.rotation.z = Math.PI / 2; p.position.set(o.w - 0.1, 1.02, s * 0.05); piv.add(p); const q = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 14), o.pull); q.rotation.x = Math.PI / 2; q.position.set(o.w - 0.045, 1.02, s * 0.028); piv.add(q); }
  let open = 0, c = null;
  return { tick(dt, who, onFoot) { if (!c) { c = new THREE.Vector3(o.w / 2, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), o.ry || 0).add(piv.position); G.updateWorldMatrix(true, false); G.localToWorld(c); }
    const near = onFoot && Math.hypot(who.x - c.x, who.z - c.z) < (o.reach || 1.9) && Math.abs((who.y || 0) - c.y) < 2; open += ((near ? 1 : 0) - open) * Math.min(1, dt * 4.5); const e = open * open * (3 - 2 * open); piv.rotation.y = (o.ry || 0) + (o.swing || 1) * e * 1.5; } };
}

export async function buildHome(env, manager) {
  const M0 = materials(env), std = (o) => new THREE.MeshStandardMaterial(o);
  const M = Object.assign({}, M0, {
    render: M0.white, sill: std({ color: 0xd8d6d0, roughness: 0.7 }), frame: std({ color: 0x24262a, roughness: 0.5, metalness: 0.6 }),
    pane: std({ color: 0xbfd2da, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.2, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide }),
    frost: std({ color: 0xe9eef0, roughness: 0.55, metalness: 0, transparent: true, opacity: 0.86, side: THREE.DoubleSide }),
    inW: std({ color: 0xf1e2c8, roughness: 0.96, emissive: 0xf1e2c8, emissiveIntensity: 0.22 })  /* (the inner walls are the same warm paint as the lining of the outer ones, js/in/home.js wallP: they stood bare grey beside it) */, inC: std({ color: 0xf6f4ee, roughness: 0.96, emissive: 0xf4ecdc, emissiveIntensity: 0.2 }),
    tile: std({ color: 0xcfd3d2, roughness: 0.35, metalness: 0.05 }), oakF: calm(M0.oak.clone()), roofT: std({ color: 0x3a3c40, roughness: 0.9 }),
    doorW: (() => { const m = M0.oak.clone(); m.color.set(0x8a5a34); return m; })(), doorP: std({ color: 0xe7e4dd, roughness: 0.6 }), pull: std({ color: 0xb9bcc0, metalness: 1, roughness: 0.3 })
  });
  const G = new THREE.Group(); G.position.set(AT.x, 0.15, AT.z); env.scene.add(G);
  const K = kit(M), KI = kit(M), { x0, x1, z0, z1, F, C, T, xi, zi } = H, top = C + 0.12;
  doors.length = 0;

  /* ---------- the plot: stone slabs, a path to the door, planted beds, a low wall to the street ---------- */
  K.box('paving', AT.w, 0.04, AT.d, 0, 0.02, 0);
  K.box('cobble', 1.5, 0.02, 3.6, H.door[0], 0.05, 5.2);
  for (const [a, b] of [[-8.8, -2.6], [-0.2, 8.8]]) { K.box('brick', b - a, 0.55, 0.3, (a + b) / 2, 0.315, 6.75); K.box('sill', b - a + 0.06, 0.05, 0.38, (a + b) / 2, 0.615, 6.75); }
  for (const x of [-2.45, -0.35]) { K.box('brick', 0.42, 0.95, 0.42, x, 0.515, 6.75); K.box('sill', 0.5, 0.05, 0.5, x, 1.015, 6.75); }
  const bed = (a, b, c, d, seed, hg = 0.55) => { K.box('soil', b - a, 0.05, d - c, (a + b) / 2, 0.065, (c + d) / 2); shrubs(K, a + 0.15, c + 0.15, b - 0.15, d - 0.15, 0.09, seed, hg); };
  bed(-8.7, -2.7, 4.9, 6.5, 5); bed(-0.1, 8.7, 4.9, 6.5, 9); bed(-8.7, -6.3, -6.6, 4.8, 13, 0.8); bed(6.3, 8.7, -6.6, 4.8, 17, 0.8); bed(-6.2, 6.2, -6.7, -5.3, 21, 0.9);
  tree(K, 6.9, 0.09, 5.6, 5.5, 31); tree(K, -7.4, 0.09, -3.2, 6.2, 44);
  { const p = plaque(env, 'Home', 0.34, 0.2, { bg: '#1d1f22', fg: '#f0ede6', edge: 0x24262a, metal: 0.4, rough: 0.5, glow: 0.1, size: 0.5, depth: 0.012 }); p.position.set(-0.35, 0.78, 6.97); G.add(p); }

  /* ---------- the shell ----------
     Door openings are a full metre of clear quarter-metre cells of the walking grid (cell edges fall on local x = -1.9, -0.9 and z = -2.15, -1.15, 0.85, 1.85):
     so each jamb stands 2 cm clear of a cell edge. A jamb exactly on an edge lost a cell to rounding and the door was too narrow to walk through. */
  K.box('concreteD', x1 - x0 + 0.3, F, z1 - z0 + 0.3, 0, F / 2, (z0 + z1) / 2);                           /* the slab */
  K.box('paving', x1 - x0 + 0.3, F - 0.04, 1.75, 0, (F - 0.04) / 2, z1 + 0.15 + 0.875);                  /* the porch, one low step up */
  KI.box('oakF', xi - x0 - T, 0.02, z1 - z0 - T, (x0 + xi) / 2 + T / 4, F + 0.01, (z0 + z1) / 2, 'x');    /* boards in the big room and the bedroom */
  KI.box('oakF', x1 - xi - T, 0.02, z1 - zi - T / 2, (xi + x1) / 2 - T / 4, F + 0.01, (zi + z1) / 2 - T / 4, 'x');
  KI.box('tile', x1 - xi - T, 0.02, zi - z0 - T / 2, (xi + x1) / 2 - T / 4, F + 0.01, (z0 + zi) / 2 + T / 4);   /* tiles in the bathroom */
  const FY = F + 0.02;
  /* a wall along x (at z) or along z (at x), th thick, with openings [a, b, sill, head, kind]; mat(a, b) names each solid length */
  const wall = (ax, at, a, b, th, holes, mat, out = 0) => {
    const put = (k, p, q, ya, yb) => { if (q - p < 0.01 || yb - ya < 0.01) return; ax ? K.box(k, q - p, yb - ya, th, (p + q) / 2, (ya + yb) / 2, at) : K.box(k, th, yb - ya, q - p, at, (ya + yb) / 2, (p + q) / 2); };
    let p = a; const hs = holes.slice().sort((u, v) => u[0] - v[0]);
    for (const h of hs) { put(mat(p, h[0]), p, h[0], F, top); put(mat(h[0], h[1]), h[0], h[1], F, FY + h[2]); put(mat(h[0], h[1]), h[0], h[1], FY + h[3], top); p = h[1];
      if (h[4]) { const w = h[1] - h[0], hh = h[3] - h[2], cx = (h[0] + h[1]) / 2, cy = FY + (h[2] + h[3]) / 2, fr = 0.05, k = h[4] === 'frost' ? 'frost' : 'pane';
        const bx = (kk, sw, sh, sd, ox, oy) => (ax ? K.box(kk, sw, sh, sd, cx + ox, cy + oy, at) : K.box(kk, sd, sh, sw, at, cy + oy, cx + ox));
        bx(k, w - 0.04, hh - 0.04, 0.02, 0, 0); bx('frame', w, fr, 0.09, 0, hh / 2 - fr / 2); bx('frame', w, fr, 0.09, 0, -hh / 2 + fr / 2); for (const s of [-1, 1]) bx('frame', fr, hh, 0.09, s * (w / 2 - fr / 2), 0);
        const n = Math.max(1, Math.round(w / 1.25)); for (let i = 1; i < n; i++) bx('frame', 0.04, hh, 0.07, -w / 2 + i * w / n, 0);
        if (!out) bx('sill', w + 0.12, 0.04, th + 0.12, 0, -hh / 2 - 0.02);
        else { const off = (kk, sw, sh, sd, oy, o) => (ax ? K.box(kk, sw, sh, sd, cx, cy + oy, at + out * o) : K.box(kk, sd, sh, sw, at + out * o, cy + oy, cx));
          off('sill', w + 0.16, 0.05, th + 0.14, -hh / 2 - 0.025, 0.05); off('sill', w + 0.08, 0.02, 0.02, -hh / 2 - 0.06, th / 2 + 0.1);   /* a stone sill, proud of the wall, with its drip */
          off('sill', w + 0.02, 0.03, th + 0.02, -hh / 2 + 0.0, -0.02);                                                           /* the board inside */
          off('frame', w + 0.24, 0.035, 0.34, hh / 2 + 0.07, th / 2 + 0.15); for (const s of [-1, 1]) (ax ? K.box('frame', 0.02, 0.1, 0.3, cx + s * (w / 2 + 0.08), cy + hh / 2 + 0.035, at + out * (th / 2 + 0.15)) : K.box('frame', 0.3, 0.1, 0.02, at + out * (th / 2 + 0.15), cy + hh / 2 + 0.035, cx + s * (w / 2 + 0.08))); /* a slim hood over the head */
        } } }
    put(mat(p, b), p, b, F, top);
  };
  const front = (a, b) => (a >= -2.75 && b <= xi + 0.2 ? 'cedar' : 'render'), rend = () => 'render', inn = () => 'inW';
  wall(true, z1 - T / 2, x0, x1, T, [[-5.0, -2.75, 0.45, 2.3, 'pane'], [-1.92, -0.88, 0, 2.1], [2.0, 4.7, 0.85, 2.3, 'pane']], front, 1);
  wall(true, z0 + T / 2, x0, x1, T, [[-4.3, -2.1, 1.12, 2.2, 'pane'], [3.3, 4.5, 1.75, 2.3, 'frost']], rend, -1);
  wall(false, x0 + T / 2, z0 + T, z1 - T, T, [[-2.2, 0.6, 0.45, 2.3, 'pane']], rend, -1);
  wall(false, x1 - T / 2, z0 + T, z1 - T, T, [], rend);
  wall(false, xi, z0 + T, z1 - T, 0.12, [[-2.17, -1.1, 0, 2.05], [0.83, 1.87, 0, 2.05]], inn);
  wall(true, zi, xi + 0.06, x1 - T, 0.12, [], inn);
  /* the roof: a flat slab with a deep fascia, carried out over the porch on two slim posts; the ceiling under it */
  KI.box('inC', x1 - x0 - T, 0.04, z1 - z0 - T, 0, C + 0.02 + FY - F, (z0 + z1) / 2);
  K.box('roofT', x1 - x0 + 1.5, 0.1, z1 - z0 + 2.9, 0, top + 0.33, (z0 + z1) / 2 + 0.7); K.box('frame', x1 - x0 + 1.4, 0.28, z1 - z0 + 2.8, 0, top + 0.14, (z0 + z1) / 2 + 0.7);
  K.box('cedar', x1 - x0 + 1.3, 0.02, z1 - z0 + 2.7, 0, top - 0.01, (z0 + z1) / 2 + 0.7, 'x');                     /* a boarded soffit all the way round */
  K.box('alu', x1 - x0 + 1.56, 0.03, z1 - z0 + 2.96, 0, top + 0.385, (z0 + z1) / 2 + 0.7);                       /* the metal edge of the roof covering */
  K.box('roofT', x1 - x0 + 1.1, 0.06, z1 - z0 + 2.5, 0, top + 0.41, (z0 + z1) / 2 + 0.7);
  { const gx = x1 + 0.45, gz = z0 - 0.5; K.cyl('frame', 0.04, 0.04, top - 0.1, gx, (top + 0.1) / 2, gz, 12); K.box('frame', 0.3, 0.05, 0.08, gx - 0.12, top + 0.02, gz); }   /* the rainwater pipe at the back corner */
  /* a plinth course round the foot of the walls, a shade darker and a finger proud */
  for (const [a, b] of [[x0, -1.92], [-0.88, x1]]) K.box('concreteD', b - a, 0.3, 0.03, (a + b) / 2, F + 0.15, z1 + 0.012);
  K.box('concreteD', x1 - x0, 0.3, 0.03, 0, F + 0.15, z0 - 0.012); for (const x of [x0 - 0.012, x1 + 0.012]) K.box('concreteD', 0.03, 0.3, z1 - z0, x, F + 0.15, (z0 + z1) / 2);
  /* the porch: three small lights let into the soffit, a lantern by the door, a mat, two planted tubs, a bench under the bedroom window */
  for (const x of [-4.2, H.door[0], 3.3]) { K.cyl('frame', 0.055, 0.055, 0.012, x, top - 0.022, z1 + 0.95, 18); K.cyl('lit', 0.04, 0.04, 0.008, x, top - 0.03, z1 + 0.95, 16); }
  K.box('frame', 0.09, 0.26, 0.06, -0.62, FY + 1.72, z1 + 0.03); K.box('lit', 0.062, 0.2, 0.02, -0.62, FY + 1.72, z1 + 0.066);
  K.box('dark', 0.85, 0.016, 0.5, H.door[0], F - 0.04 + 0.01, z1 + 0.5);   /* the door mat. Not 'soil': soil is a planted bed to the grid, a thing nobody walks on, and it shut the doorway */
  planter(K, -2.5, F - 0.04, z1 + 0.55, 0.5, 0.5, 0.5, 71, 'dark'); planter(K, -0.2, F - 0.04, z1 + 0.55, 0.5, 0.5, 0.5, 73, 'dark');
  bench(K, 3.35, F - 0.04, z1 + 0.5, 1.6, 0, 'oak');
  /* low lights along the path */
  for (const [x, z] of [[H.door[0] - 0.95, 5.9], [H.door[0] + 0.95, 4.4]]) { K.cyl('frame', 0.035, 0.04, 0.5, x, 0.3, z, 12); K.cyl('lit', 0.042, 0.042, 0.05, x, 0.52, z, 12); K.cyl('frame', 0.06, 0.06, 0.015, x, 0.555, z, 14); }
  for (const x of [x0 + 0.1, x1 - 0.1]) K.box('frame', 0.09, top - F, 0.09, x, (top + F) / 2, z1 + 1.75);
  /* the doors: timber at the front, painted inside */
  doors.push(leaf(G, { x: -1.92, y: FY, z: z1 - T / 2, w: 1.04, h: 2.1, ry: 0, mat: M.doorW, pull: M.pull, swing: 1, reach: 2.2 }));
  doors.push(leaf(G, { x: xi, y: FY, z: -1.1, w: 1.07, h: 2.05, ry: Math.PI / 2, mat: M.doorP, pull: M.pull, swing: -1, reach: 1.5 }));
  doors.push(leaf(G, { x: xi, y: FY, z: 1.87, w: 1.04, h: 2.05, ry: Math.PI / 2, mat: M.doorP, pull: M.pull, swing: -1, reach: 1.5 }));
  K.box('frame', 1.1, 0.03, T + 0.02, H.door[0], FY + 0.005, z1 - T / 2);                                    /* the threshold */

  for (const k of ['inW', 'inC', 'tile', 'oakF', 'doorP']) noSun(M[k]);
  K.done(G); for (const m of KI.done(G)) { m.castShadow = false; }
  /* after dark: light falls on the porch and the path from the lights there, and the windows show the lit rooms behind them */
  M.inW.userData.ownGlow = M.inC.userData.ownGlow = true;   /* the ceiling and inner walls carry a little of the room's own light back */
  /* the sun does not come in: its patches on the floor would be coarse at the edges, and the rooms are lit by their own lights */
  { const parts = [], b = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); parts.push(g); };
    b(2.25, 1.85, 0.02, -3.875, FY + 1.375, z1 - T / 2); b(1.0, 2.1, 0.02, -1.4, FY + 1.05, z1 - T + 0.02); b(2.7, 1.45, 0.02, 3.35, FY + 1.575, z1 - T / 2); b(2.2, 1.08, 0.02, -3.2, FY + 1.66, z0 + T / 2); b(1.2, 0.55, 0.02, 3.9, FY + 2.025, z0 + T / 2); b(0.02, 1.85, 2.8, x0 + T / 2, FY + 1.375, -0.8);
    const sh = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); sh.castShadow = true; sh.userData.ghost = true; G.add(sh); }
  M.pane.userData.ownGlow = true; M.pane.emissive.set(0xffc98e); M.pane.emissiveIntensity = 0;
  const poolT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,214,168,0.9)'); r.addColorStop(0.45, 'rgba(255,204,150,0.35)'); r.addColorStop(1, 'rgba(255,196,140,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const poolM = new THREE.MeshBasicMaterial({ map: poolT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false, fog: false });
  const night = new THREE.Group(); night.userData.ghost = true; night.visible = false; G.add(night);
  const pool = (x, y, z, w, d, up) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), poolM); if (!up) m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 2; night.add(m); };
  for (const x of [-4.2, H.door[0], 3.3]) pool(x, F + 0.005, z1 + 0.95, 3.2, 2.4); pool(-0.62, FY + 1.55, z1 + 0.012, 0.9, 1.3, true);
  for (const [x, z] of [[H.door[0] - 0.95, 5.9], [H.door[0] + 0.95, 4.4]]) pool(x, 0.075, z, 1.9, 1.9);
  const dusk = (dt) => { const d = window.MCW && MCW.day, f = window.MCW && MCW.foot, n = d ? Math.min(1, d.night * 1.6) : 0, ins = f && f.active && f.inside ? 1 : 0;
    night.visible = n > 0.02; poolM.opacity = 0.34 * n; const k = n * (1 - ins); M.pane.emissiveIntensity = 0.42 * k; M.pane.opacity = 0.2 + 0.3 * k; };
  places.add({ id: 'home', name: 'Home', box: plotBox(AT.x, AT.z, AT.w, AT.d, 0, 1.2, 0.4), roots: [G], yMax: 5,
    inner: { host: G, load: () => import('./in/home.js?v=' + (window.MC && (MC.PIN || MC.V) || 1)).then((m) => m.default({ env, manager, M: M0 }, G)) },
    tick: (dt, who, onFoot) => { for (const d of doors) d.tick(dt, who, onFoot); dusk(dt); } });
  return { group: G, look: { x: AT.x, y: 2, z: AT.z + 3 }, FY };
}
