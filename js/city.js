/* Mind Curator World v224 — Plan A Waterfront Boulevard core: two N-S boulevards
   (west x=-40, east x=55) + E-W streets (z=-165,-40,70,180), NO roundabout.
   Dark charcoal asphalt, white markings only, kerbed footpaths (js/footpath.js
   lays the per-location surfaces), street lighting, backdrop blocks inland.
   Layout numbers live in js/plan-a-logic.js so QA asserts the same table. */
import * as THREE from 'three';
import { merge as mergeGeometries } from './env.js?v=226enter1';
import { buildBlocks } from './blocks.js?v=226enter1';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { boxM, materials } from './kit.js?v=226enter1';
import { solids } from './solids.js?v=226enter1';
import { natureRoadSD } from './nature-logic.js?v=226enter1';
import { PLAN, PLAN_STOPS, ROADS_PLAN, planRoadSD, lampSpots, crossings } from './plan-a-logic.js?v=226enter1';
export { boxM };

export const SITE = {
  A: PLAN.half, F: PLAN.half, FAR: 1300,
  STUDIO: { x: PLAN.studio.x, z: PLAN.studio.z, rot: PLAN.studio.rot },
  START: { ...PLAN.start },
  HOME: { ...PLAN.home }, PAD: { ...PLAN.pad }, PARK: { ...PLAN.park },
  STOPS: PLAN_STOPS, ALL: PLAN_STOPS,
  OPEN: PLAN_STOPS.map((s) => s.id)
};
const S = SITE, KERB = 0.15;

/* road features laid from this table (qa/roads + qa/plan-a assert it):
   zebra crossings at junctions, bus-stop boxes on both boulevards, kerbside
   parking stretches clear of bays/junctions, drain grates, manholes.
   No speed breakers, no coloured paint: white markings only (Jai). */
export const ROAD_FEATURES = {
  crossings: crossings(),
  busStops: { west: [-44.9, -96, -84], east: [59.9, 64, 76] },  /* [bayX, z0, z1] */
  parking: { west: [[-44.9, -160, -149], [-44.9, 96, 107]], east: [[59.9, -104, -93], [59.9, 112, 123]] },
  parkingBayM: 5.5,
  drainsZ: [-180, -140, -100, -60, -20, 20, 60, 100, 140],
  manholes: [[-37.2, -150], [52.2, -90], [-37.2, 30], [52.2, 120], [-100, 177.2], [100, 182.8]],
  counts: {}
};
ROAD_FEATURES.counts = {
  zebra: ROAD_FEATURES.crossings.length, busStops: 2,
  parkingBays: 4 * 2, drains: ROAD_FEATURES.drainsZ.length * 4,
  manholes: ROAD_FEATURES.manholes.length, speedBreakers: 0
};

/* signed distance to carriageway: Plan A core + (interim, v225) nature roads */
export function roadSD(x, z) { return Math.min(planRoadSD(x, z), natureRoadSD(x, z)); }

function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function strip(out, x1, z1, x2, z2, w) {
  const dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2;
  out.push(x1 + nx, z1 + nz, x1 - nx, z1 - nz, x2 - nx, z2 - nz, x1 + nx, z1 + nz, x2 - nx, z2 - nz, x2 + nx, z2 + nz);
}
function paintGeo(q, y) {
  const n = q.length / 2, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), nor = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = q[i * 2]; pos[i * 3 + 1] = y; pos[i * 3 + 2] = q[i * 2 + 1]; uv[i * 2] = q[i * 2]; uv[i * 2 + 1] = q[i * 2 + 1]; nor[i * 3 + 1] = 1; }
  for (let i = 0; i < n; i += 3) {
    const ax = pos[i * 3 + 3] - pos[i * 3], az = pos[i * 3 + 5] - pos[i * 3 + 2], bx = pos[i * 3 + 6] - pos[i * 3], bz = pos[i * 3 + 8] - pos[i * 3 + 2];
    if (az * bx - ax * bz < 0) for (const a of [pos, uv]) { const k = a === pos ? 3 : 2; for (let c = 0; c < k; c++) { const t = a[(i + 1) * k + c]; a[(i + 1) * k + c] = a[(i + 2) * k + c]; a[(i + 2) * k + c] = t; } }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
/* flat quad mesh builder (world UVs) for asphalt / ground / footpath base */
function quadBuilder() {
  const pos = [], uv = [], nor = [];
  return {
    rect(x0, z0, x1, z1, y, tile = 8) {
      for (const [x, z] of [[x0, z1], [x1, z1], [x1, z0], [x0, z1], [x1, z0], [x0, z0]]) {
        pos.push(x, y, z); uv.push(x / tile, z / tile); nor.push(0, 1, 0);
      }
    },
    mesh(mat) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
    }
  };
}

export function buildCity(env) {
  const g = new THREE.Group(), tick = []; let roadMat = null;
  const LIB = materials(env);
  const kerbMat = env.grade(env.pbr('concrete_wall_008', 2.2, { metalness: 0 }), 0.4); kerbMat.color.set(0x7c766c);

  /* ---- carriageway: procedural asphalt PBR (colour + bump from same aggregate
     canvas, roughness variation via env grade), 8 m tile, world UVs ---- */
  {
    const R = rnd(1840);
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
    x.fillStyle = '#303338'; x.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 120; i++) { const gx = R() * 1024, gy = R() * 1024, r = 40 + R() * 190, dark = R() < 0.55;
      const gr = x.createRadialGradient(gx, gy, 0, gx, gy, r);
      gr.addColorStop(0, dark ? 'rgba(16,18,21,0.09)' : 'rgba(92,96,102,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = gr; x.fillRect(gx - r, gy - r, r * 2, r * 2); }
    for (let i = 0; i < 150000; i++) { const t = R();
      x.fillStyle = t < 0.42 ? 'rgba(20,22,25,0.36)' : t < 0.82 ? 'rgba(72,75,80,0.30)' : 'rgba(112,115,120,0.22)';
      x.fillRect(R() * 1024, R() * 1024, 1, 1); }
    const tex = env.canvasTex(c, true, 1, 1);
    const mat = roadMat = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.22, roughness: 0.84, metalness: 0, envMapIntensity: 0.32 });
    /* HD aggregate detail in-shader, tier-gated (off on low). hash12/vnoise2/
       fbm2 adapted from glsl-studies urban/lib/01_asphalt_aggregate_and_tar_crack
       (MIT, Gokay Aydogan; Hoskins hashes) into three.js onBeforeCompile. */
    if (!env.q || env.q.tier > 0) mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWp;
        float mcHash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
        float mcVnoise(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
          return mix(mix(mcHash12(i), mcHash12(i + vec2(1,0)), u.x), mix(mcHash12(i + vec2(0,1)), mcHash12(i + vec2(1,1)), u.x), u.y); }
        float mcFbm(vec2 p){ float v = 0.0, a = 0.5; mat2 r = mat2(0.80, 0.60, -0.60, 0.80);
          for (int i = 0; i < 4; i++) { v += a * mcVnoise(p); p = r * p * 2.03 + vec2(13.7, 7.3); a *= 0.5; } return v; }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          float mcAgg = mcFbm(vWp.xz * 14.0) * 0.6 + mcVnoise(vWp.xz * 90.0) * 0.4;
          diffuseColor.rgb *= 0.82 + mcAgg * 0.36;`);
    };
    const qb = quadBuilder();
    for (const r of ROADS_PLAN) qb.rect(r.x0, r.z0, r.x1, r.z1, 0.002);
    g.add(qb.mesh(mat));
    /* far ground: scanned turf PBR, not a flat colour sheet */
    const far = new THREE.Mesh(new THREE.PlaneGeometry(S.FAR * 2, S.FAR * 2),
      new THREE.MeshStandardMaterial({ map: env.tex('leafy_grass_diff.jpg', true, 2.2), normalMap: env.tex('leafy_grass_nor.jpg', false, 2.2), color: 0x66704e, roughness: 1, metalness: 0, envMapIntensity: 0.25 }));
    far.rotation.x = -Math.PI / 2; far.position.y = -0.03; far.receiveShadow = true; g.add(far);
  }

  /* ---- kerbed footpath base bands along every Plan A road (per-location top
     surfaces are laid by js/footpath.js above this base) + kerb edge ---- */
  {
    const qb = quadBuilder(), kb = quadBuilder();
    const band = (x0, z0, x1, z1) => { qb.rect(x0, z0, x1, z1, KERB, 3.6); };
    for (const bx of [PLAN.westX, PLAN.eastX]) {
      band(bx - 11.5, PLAN.zMin, bx - 6.5, PLAN.zMax);
      band(bx + 6.5, PLAN.zMin, bx + 11.5, PLAN.zMax);
      kb.rect(bx - 6.7, PLAN.zMin, bx - 6.5, PLAN.zMax, KERB + 0.002, 2.2);
      kb.rect(bx + 6.5, PLAN.zMin, bx + 6.7, PLAN.zMax, KERB + 0.002, 2.2);
    }
    for (const s of PLAN.ew) {
      band(s.x0, s.z - 11.5, s.x1, s.z - 6.5);
      band(s.x0, s.z + 6.5, s.x1, s.z + 11.5);
      kb.rect(s.x0, s.z - 6.7, s.x1, s.z - 6.5, KERB + 0.002, 2.2);
      kb.rect(s.x0, s.z + 6.5, s.x1, s.z + 6.7, KERB + 0.002, 2.2);
    }
    band(PLAN.homeLane.x0, PLAN.homeLane.z - 5.2, PLAN.homeLane.x1, PLAN.homeLane.z - 2.6);
    band(PLAN.homeLane.x0, PLAN.homeLane.z + 2.6, PLAN.homeLane.x1, PLAN.homeLane.z + 5.2);
    g.add(qb.mesh(LIB.pavers), kb.mesh(kerbMat));
  }

  /* ---- road paint: white only. Centre dashes, edge lines, zebras, stop lines,
     direction arrows, parking bays, bus-stop boxes ---- */
  {
    const q = [], A = PLAN.half;
    const dashV = (x, z0, z1) => { for (let z = z0; z < z1; z += 12) strip(q, x, z, x, Math.min(z + 3, z1), 0.13); };
    const dashH = (z, x0, x1) => { for (let x = x0; x < x1; x += 12) strip(q, x, z, Math.min(x + 3, x1), z, 0.13); };
    for (const bx of [PLAN.westX, PLAN.eastX]) {
      dashV(bx, PLAN.zMin + 2, PLAN.zMax - 2);
      for (const sd of [-1, 1]) strip(q, bx + sd * (A - 0.45), PLAN.zMin, bx + sd * (A - 0.45), PLAN.zMax, 0.13);
      const arrow = (z, laneX, dir) => { strip(q, laneX, z - dir * 2.1, laneX, z + dir * 0.6, 0.42);
        q.push(laneX, z + dir * 2.2, laneX - 0.85, z + dir * 0.55, laneX + 0.85, z + dir * 0.55); };
      for (const z of [-140, -80, 0, 90, 155]) arrow(z, bx - 3.25, 1);
      for (const z of [-110, -20, 55, 125]) arrow(z, bx + 3.25, -1);
    }
    for (const s of PLAN.ew) {
      dashH(s.z, s.x0 + 2, s.x1 - 2);
      for (const sd of [-1, 1]) strip(q, s.x0, s.z + sd * (A - 0.45), s.x1, s.z + sd * (A - 0.45), 0.13);
    }
    for (const [cx, cz, alongX] of ROAD_FEATURES.crossings) {
      if (!alongX) { for (let dx = -A + 0.6; dx <= A - 0.55; dx += 1.2) strip(q, cx + dx, cz - 1.1, cx + dx, cz + 1.1, 0.6);
        strip(q, cx - A + 0.5, cz - 2.3, cx - 0.35, cz - 2.3, 0.45); strip(q, cx + 0.35, cz + 2.3, cx + A - 0.5, cz + 2.3, 0.45); }
      else { for (let dz = -A + 0.6; dz <= A - 0.55; dz += 1.2) strip(q, cx - 1.1, cz + dz, cx + 1.1, cz + dz, 0.6);
        strip(q, cx - 2.3, cz - A + 0.5, cx - 2.3, cz - 0.35, 0.45); strip(q, cx + 2.3, cz + 0.35, cx + 2.3, cz + A - 0.5, 0.45); }
    }
    for (const side of ['west', 'east']) {
      for (const [bx, z0, z1] of ROAD_FEATURES.parking[side]) {
        const inner = bx + (side === 'west' ? 1.0 : -1.0), outer = bx + (side === 'west' ? -1.0 : 1.0);
        strip(q, inner, z0, inner, z1, 0.12); strip(q, outer, z0, outer, z1, 0.12);
        for (let z = z0; z <= z1 + 0.01; z += ROAD_FEATURES.parkingBayM) strip(q, inner, z, outer, z, 0.12);
      }
      const [bx, z0, z1] = ROAD_FEATURES.busStops[side];
      const inner = bx + (side === 'west' ? 1.0 : -1.0), outer = bx + (side === 'west' ? -1.0 : 1.0);
      strip(q, inner, z0, inner, z1, 0.15); strip(q, outer, z0, outer, z1, 0.15);
      strip(q, inner, z0, outer, z0, 0.15); strip(q, inner, z1, outer, z1, 0.15);
    }
    const paint = new THREE.MeshStandardMaterial({ color: 0xe6e2d6, emissive: 0x35352f, emissiveIntensity: 0.55, roughness: 0.55, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const m = new THREE.Mesh(paintGeo(q, 0.012), paint); m.receiveShadow = true; g.add(m);
    /* 'BUS STOP' lettering in the boxes, white paint */
    const bc = document.createElement('canvas'); bc.width = 128; bc.height = 512;
    const bx2 = bc.getContext('2d'); bx2.clearRect(0, 0, 128, 512);
    bx2.fillStyle = 'rgba(230,226,214,0.92)'; bx2.font = '700 54px Arial'; bx2.textAlign = 'center';
    bx2.save(); bx2.translate(64, 256); bx2.rotate(-Math.PI / 2); bx2.fillText('BUS STOP', 0, 18); bx2.restore();
    const btex = env.canvasTex(bc, true, 1, 1); btex.wrapS = btex.wrapT = THREE.ClampToEdgeWrapping;
    const bmat = new THREE.MeshStandardMaterial({ map: btex, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
    for (const side of ['west', 'east']) { const [bx, z0, z1] = ROAD_FEATURES.busStops[side];
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2.0, z1 - z0 - 1), bmat);
      quad.rotation.x = -Math.PI / 2; quad.rotation.z = side === 'west' ? 0 : Math.PI;
      quad.position.set(bx, 0.016, (z0 + z1) / 2); quad.receiveShadow = true; g.add(quad); }
  }

  /* ---- manholes + drain grates: cast-iron canvas with rust bloom, carriageway edge ---- */
  {
    const R = rnd(1740);
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.clearRect(0, 0, 256, 256);
    x.fillStyle = 'rgba(42,44,47,0.9)'; x.beginPath(); x.arc(128, 128, 118, 0, 7); x.fill();
    for (let i = 0; i < 5200; i++) { const t = R() * 6.283, r = Math.sqrt(R()) * 112;
      x.fillStyle = R() < 0.5 ? 'rgba(12,12,14,0.4)' : 'rgba(140,142,148,0.2)';
      x.fillRect(128 + Math.cos(t) * r, 128 + Math.sin(t) * r, 1.6, 1.6); }
    for (const r of [112, 92, 58]) { x.strokeStyle = 'rgba(16,16,18,0.85)'; x.lineWidth = 5; x.beginPath(); x.arc(128, 128, r, 0, 7); x.stroke(); }
    const tex = env.canvasTex(c, true, 1, 1); tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    const qb = quadBuilder();
    for (const [mx, mz] of ROAD_FEATURES.manholes) qb.rect(mx - 0.54, mz - 0.54, mx + 0.54, mz + 0.54, 0.01, 1.08);
    const holes = qb.mesh(new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.72, metalness: 0.4, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    holes.renderOrder = 1; g.add(holes);
  }

  /* ---- parking bays, one per stop, on the carriageway by its kerb ---- */
  function makeBay(stop) {
    const bay = new THREE.Group(); bay.position.set(stop.x, 0, stop.z); bay.rotation.y = stop.th - Math.PI; g.add(bay);
    const off = { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 };
    const lineMat = new THREE.MeshBasicMaterial(Object.assign({ color: new THREE.Color(1, 1, 1), transparent: true, opacity: 0.35 }, off));
    const o = [], hw = 1.38, hl = 2.75, w = 0.045;
    strip(o, -hw, -hl, hw, -hl, w); strip(o, -hw, hl, -hw + 0.7, hl, w); strip(o, hw - 0.7, hl, hw, hl, w); strip(o, -hw, -hl, -hw, hl, w); strip(o, hw, -hl, hw, hl, w);
    bay.add(new THREE.Mesh(paintGeo(o, 0.016), lineMat));
    const bars = [];
    for (let i = 0; i < 14; i++) {
      const bm = new THREE.MeshBasicMaterial(Object.assign({ color: new THREE.Color(1, 1, 1), transparent: true, opacity: 0 }, off));
      const a = [], z = hl - 0.28 - i * (2 * hl - 0.56) / 13; strip(a, -hw + 0.22, z, hw - 0.22, z, 0.05);
      bay.add(new THREE.Mesh(paintGeo(a, 0.016), bm)); bars.push(bm);
    }
    let fillNow = 0;
    function set(fill, docked, t) {
      fillNow += (fill - fillNow) * 0.12;
      lineMat.opacity = 0.3 + 0.5 * fillNow + (docked ? 0.2 : 0); lineMat.color.setScalar(1 + 1.6 * fillNow);
      for (let i = 0; i < bars.length; i++) { const k = THREE.MathUtils.clamp(fillNow * bars.length - i, 0, 1); bars[i].opacity = k * (docked ? 0.55 + 0.25 * Math.sin(t * 2 - i * 0.5) : 0.85); bars[i].color.setScalar(1 + 1.4 * k); }
    }
    return { group: bay, set };
  }
  const bays = S.STOPS.map(makeBay);

  /* ---- street lighting along the boulevards + south street ---- */
  {
    const col = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.45, metalness: 0.9 });
    const pole = new THREE.CylinderGeometry(0.06, 0.11, 9, 16); pole.translate(0, 4.5 + KERB, 0);
    const armG = new THREE.CylinderGeometry(0.045, 0.05, 2.4, 12); armG.rotateZ(Math.PI / 2); armG.translate(1.15, 9 + KERB - 0.05, 0);
    const head = new RoundedBoxGeometry(1.1, 0.09, 0.34, 3, 0.04); head.translate(2.1, 9 + KERB - 0.06, 0);
    const base = new THREE.CylinderGeometry(0.16, 0.18, 0.5, 16); base.translate(0, 0.25 + KERB, 0);
    const lamp = mergeGeometries([pole, armG, head, base]);
    const led = new THREE.PlaneGeometry(0.95, 0.24); led.rotateX(Math.PI / 2); led.translate(2.1, 9 + KERB - 0.11, 0);
    const spots = lampSpots();
    const im = new THREE.InstancedMesh(lamp, col, spots.length),
      il = new THREE.InstancedMesh(led, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.45, 1.3) }), spots.length),
      d = new THREE.Object3D();
    spots.forEach((p, i) => { solids.circle(p[0], p[1], 0.14); d.position.set(p[0], 0, p[1]); d.rotation.y = p[2]; d.updateMatrix(); im.setMatrixAt(i, d.matrix); il.setMatrixAt(i, d.matrix); });
    im.castShadow = true; g.add(im, il);
  }

  /* ---- backdrop towers: inland only, clear of sea/plots/roads (js/blocks.js) ---- */
  buildBlocks(env, g, LIB, KERB);

  return { group: g, tick, bays, mats: LIB, roadMat };
}
