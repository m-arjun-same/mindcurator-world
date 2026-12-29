/* Mind Curator World — v207 water/nature (Jai batch 2): a lake with ducks and reeds in the
   empty north-west, a river running north under an arched bridge to a beach and the sea,
   a waterfall off the rocks, a fountain plaza on the shore, hills and sparse forest
   behind, birds overhead. Everything code-drawn/modelled, no downloads. Geometry and
   ground heights come from js/nature-logic.js, so the picture, the walker and the car
   all agree on where the deck is. Built once from main.js; tick(dt, who) animates. */
import * as THREE from 'three';
import { solids } from './solids.js?v=224plana1';
import { fuse } from './env.js?v=224plana1';
import { windify } from './kit.js?v=224plana1';
import { LAKE, LOOP, CONNECTOR, SPUR, RIVER, BEACH, SEA, PLAZA, FOUNTAIN, WATERFALL, BOAT,
  BRIDGE, bridgePoint, bridgeDeckY, bridgeLamps, DUCK, BOARDWALK, natureRoadSD, NATURE_FEATURES } from './nature-logic.js?v=224plana1';
export { NATURE_FEATURES, BRIDGE, bridgePoint, bridgeDeckY } from './nature-logic.js?v=224plana1';

function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const std = (o) => new THREE.MeshStandardMaterial(o);

export function buildNature(env) {
  const tier = env.q ? env.q.tier : 1, low = tier === 0, hi = tier === 2;
  const g = new THREE.Group(); env.scene.add(g);
  const R = rnd(20707);
  const anim = { water: [], ducks: [], fish: [], birds: [], foam: [], falls: [], jets: null, boat: null, t: 0, reeds: null, reedBent: false };

  /* ---------- code-drawn ground textures ---------- */
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const speckle = (base, cols, n, sMax) => canvas(512, 512, (x, W, H) => {
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { const gx = R() * W, gy = R() * H, r = 30 + R() * 130;
      const gr = x.createRadialGradient(gx, gy, 0, gx, gy, r);
      gr.addColorStop(0, cols[i % cols.length]); gr.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = gr; x.fillRect(gx - r, gy - r, r * 2, r * 2); }
    for (let i = 0; i < n; i++) { x.fillStyle = cols[(R() * cols.length) | 0];
      x.fillRect(R() * W, R() * H, 1 + R() * sMax, 1 + R() * sMax * 2.2); }
  });
  const grassTex = env.canvasTex(speckle('#4a6b34', ['rgba(46,84,34,0.20)', 'rgba(112,148,66,0.16)', 'rgba(70,104,44,0.5)', 'rgba(140,168,92,0.35)'], 26000, 1.6), true, 1, 1);
  const sandTex = env.canvasTex(speckle('#d3ba8f', ['rgba(198,174,128,0.10)', 'rgba(242,230,198,0.09)', 'rgba(186,162,118,0.14)', 'rgba(250,240,214,0.12)'], 7000, 1.1), true, 1, 1); /* v213 smooth sand, no checker */
  const asphaltTex = env.canvasTex(speckle('#33363b', ['rgba(20,22,25,0.16)', 'rgba(92,96,102,0.10)', 'rgba(24,26,30,0.4)', 'rgba(112,115,120,0.28)'], 30000, 1.2), true, 1, 1);
  const plazaTex = env.canvasTex(canvas(512, 512, (x, W, H) => {
    x.fillStyle = '#8a7a5e'; /* v219 darker warm stone, no pale ground */ x.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) { x.fillStyle = R() < 0.5 ? 'rgba(120,118,110,0.16)' : 'rgba(238,236,228,0.18)'; x.fillRect(R() * W, R() * H, 1.6, 1.6); }
    x.strokeStyle = 'rgba(105,102,94,0.55)'; x.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * W / 4, 0); x.lineTo(i * W / 4, H); x.stroke();
      x.beginPath(); x.moveTo(0, i * H / 4); x.lineTo(W, i * H / 4); x.stroke(); }
  }), true, 1, 1);
  const M = {
    grass: std({ map: grassTex, roughness: 1, envMapIntensity: 0.35 }),
    sand: std({ map: sandTex, roughness: 0.96, envMapIntensity: 0.28 }),
    asphalt: std({ map: asphaltTex, roughness: 0.86, envMapIntensity: 0.32 }),
    plaza: std({ map: plazaTex, roughness: 0.85, envMapIntensity: 0.28 }),
    paint: std({ color: 0xe6e2d6, roughness: 0.55, emissive: 0x2c2c28, emissiveIntensity: 0.5 }),
    stone: std({ color: 0x9a968c, roughness: 0.9, envMapIntensity: 0.4 }),
    rock: std({ color: 0x6f6a60, roughness: 0.98, flatShading: true, envMapIntensity: 0.35 }),
    hill: std({ color: 0x55703c, roughness: 1, flatShading: true, envMapIntensity: 0.3 }),
    trunk: std({ color: 0x5d4630, roughness: 1 }),
    leaf: std({ color: 0x3f6b2e, roughness: 1, flatShading: true, envMapIntensity: 0.35 }),
    leaf2: std({ color: 0x527a36, roughness: 1, flatShading: true, envMapIntensity: 0.35 }),
    reed: std({ color: 0x4d7a38, roughness: 1 }),
    steel: std({ color: 0x3a3e44, roughness: 0.42, metalness: 0.85 }),
    rail: std({ color: 0x9a6a48, roughness: 0.68, metalness: 0.55, envMapIntensity: 0.6 }),   /* v209 weathering: bridge rails rusted corten-brown */
    lampHead: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.42, 1.22) }),
    foam: new THREE.MeshBasicMaterial({ color: 0xf4f8f6, transparent: true, opacity: 0.55, depthWrite: false }),
    bed: std({ color: 0x2e4a3e, roughness: 1 })
  };
  /* v209 wind in the forest canopy + reeds (tier-gated, shader sway) */
  windify(M.leaf, low ? 0 : 0.06); windify(M.leaf2, low ? 0 : 0.06); windify(M.reed, low ? 0 : 0.05, [0.2, 1.4]);
  /* water: physical material (sky reflection from the scene env) with a small wave
     displacement + animated normal ripple injected; geometry is baked in world
     metres so position.x/z drive the waves. fadeZ calms the sea at the shoreline. */
  function waterMat(color, amp, flow, fadeZ) {
    const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.07, metalness: 0.05,
      transparent: true, opacity: 0.9, envMapIntensity: 1.55, depthWrite: false });
    const u = { uT: { value: 0 }, uAmp: { value: amp }, uFlow: { value: flow }, uFadeZ: { value: fadeZ || 0 } };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = 'uniform float uT, uAmp, uFlow, uFadeZ; varying vec3 vNatP;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vNatP = position;
          float natFade = uFadeZ < -1.0 ? clamp((uFadeZ - position.z) / 30.0, 0.1, 1.0) : 1.0;
          transformed.y += uAmp * natFade * sin(position.x * 0.32 + uT * 1.5) * sin(position.z * 0.27 - uT * (1.2 + uFlow));`);
      sh.fragmentShader = 'uniform float uT, uFlow; varying vec3 vNatP;\n' + sh.fragmentShader
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          normal = normalize(normal + (viewMatrix * vec4(
            sin(vNatP.x * 1.9 + vNatP.z * 0.7 + uT * 2.1) * 0.055, 0.0,
            cos(vNatP.z * 1.6 - vNatP.x * 0.5 - uT * (1.8 + uFlow * 2.0)) * 0.055, 0.0)).xyz);`);
    };
    m.customProgramCacheKey = () => 'nat-water-' + amp + '-' + flow + '-' + (fadeZ || 0);
    anim.water.push(u);
    return m;
  }

  /* ---------- flat world-baked geometry helpers ---------- */
  function flatMesh(geo, mat, y, order) {
    const m = new THREE.Mesh(geo, mat); m.position.y = y; m.receiveShadow = true;
    if (order) m.renderOrder = order; g.add(m); return m;
  }
  /* disc with rings (so the water waves have vertices), world UVs at 1 tile / uvM */
  function disc(cx, cz, r, rings, segs, uvM) {
    const pos = [cx, 0, cz], uv = [cx / uvM, cz / uvM], idx = [];
    for (let i = 1; i <= rings; i++) for (let j = 0; j < segs; j++) {
      const a = j / segs * Math.PI * 2, rr = r * i / rings;
      pos.push(cx + Math.cos(a) * rr, 0, cz + Math.sin(a) * rr);
      uv.push((cx + Math.cos(a) * rr) / uvM, (cz + Math.sin(a) * rr) / uvM);
    }
    for (let j = 0; j < segs; j++) idx.push(0, 1 + (j + 1) % segs, 1 + j);
    for (let i = 0; i < rings - 1; i++) for (let j = 0; j < segs; j++) {
      const a = 1 + i * segs + j, b = 1 + i * segs + (j + 1) % segs, c = a + segs, d = b + segs;
      idx.push(a, d, c, a, b, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const nor = new Float32Array(pos.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
    return geo;
  }
  /* annulus around the lake, optionally leaving the bridge arc open (t from north) */
  function annulus(cx, cz, r0, r1, segs, uvM, gapT) {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= segs; j++) {
      const t = j / segs * Math.PI * 2;   /* 0 = north, clockwise seen from above */
      for (const r of [r0, r1]) {
        const x = cx + Math.sin(t) * r, z = cz - Math.cos(t) * r;
        pos.push(x, 0, z); uv.push(x / uvM, z / uvM);
      }
    }
    for (let j = 0; j < segs; j++) {
      const t = (j + 0.5) / segs * Math.PI * 2, tn = Math.min(t, Math.PI * 2 - t);
      if (gapT && tn < gapT) continue;
      const a = j * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const nor = new Float32Array(pos.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
    return geo;
  }
  function rect(x0, z0, x1, z1, uvM, segZ) {
    const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 1, segZ || 1);
    geo.rotateX(-Math.PI / 2); geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / uvM, p.getZ(i) / uvM);
    return geo;
  }
  const box = (mat, w, h, d, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); if (ry) m.rotation.y = ry;
    m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  };

  /* ---------- ground: meadow, shore, beach, beds (raised clear of the city paving) ---------- */
  flatMesh(rect(-380, -332, -60, -98, 15), M.grass, 0.165);                    /* meadow / forest floor */
  flatMesh(rect(-92, -112, -81.5, -7.5, 15), M.grass, 0.165);                  /* v222 connector verges: split clear of connector road AND W-arm carriageway (was one quad across both) */
  flatMesh(rect(-70.5, -112, -64, -7.5, 15), M.grass, 0.165);
  flatMesh(annulus(LAKE.x, LAKE.z, LAKE.r - 3, LAKE.r + 7, 128, 7), M.sand, 0.2);   /* sand shore ring */
  flatMesh(disc(LAKE.x, LAKE.z, LAKE.r + 1, 4, 96, 9), M.bed, 0.1);            /* lake bed */
  flatMesh(rect(BEACH.x0, BEACH.z1, BEACH.x1, BEACH.z0, 22), M.sand, 0.2);      /* beach */
  flatMesh(rect(-380, -282, 70, -252, 15), M.grass, 0.165);                    /* grass behind the beach */
  flatMesh(rect(RIVER.x - RIVER.half - 3.5, SEA.z - 2, RIVER.x + RIVER.half + 3.5, RIVER.z0 + 8, 7), M.sand, 0.19); /* river banks */
  flatMesh(rect(RIVER.x - RIVER.half - 1, SEA.z - 2, RIVER.x + RIVER.half + 1, RIVER.z0 + 8, 9), M.bed, 0.1);

  /* ---------- roads: loop (bridge arc left open), connector ramp, beach spur ---------- */
  flatMesh(annulus(LOOP.x, LOOP.z, LOOP.r - LOOP.half, LOOP.r + LOOP.half, 180, 8, BRIDGE.tMax + 0.015), M.asphalt, 0.18);
  flatMesh(rect(SPUR.x - SPUR.half, SPUR.z1, SPUR.x + SPUR.half, SPUR.z0 + 14, 8), M.asphalt, 0.18);
  flatMesh(rect(-90, -184, -68, -156, 8), M.asphalt, 0.181);   /* v223 junction aprons (dark asphalt, not grey slab) */
  flatMesh(rect(-216, -224, -194, -190, 8), M.asphalt, 0.181);
  { /* connector: segmented so it ramps from Maker's Row up to the meadow */
    const geo = rect(CONNECTOR.x - CONNECTOR.half, CONNECTOR.z1, CONNECTOR.x + CONNECTOR.half, CONNECTOR.z0, 8, 60);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i);
      const k = Math.max(0, Math.min(1, (2 - z) / 16)); p.setY(i, 0.02 + 0.16 * k * k * (3 - 2 * k)); }
    geo.computeVertexNormals(); flatMesh(geo, M.asphalt, 0);
  }
  /* markings: centre dashes + edge lines, white only */
  {
    const dash = new THREE.BoxGeometry(0.14, 0.012, 2.6);
    const spots = [];
    for (let t = 0.06; t < Math.PI * 2; t += 5.2 / LOOP.r) {
      if (Math.min(t, Math.PI * 2 - t) < BRIDGE.tMax + 0.05) continue;
      const p = bridgePoint(t); spots.push([p.x, 0.19, p.z, Math.PI / 2 - t]);
    }
    for (let z = -14; z > CONNECTOR.z1 + 4; z -= 6) spots.push([CONNECTOR.x, 0.19, z, 0]);
    for (let z = SPUR.z0 - 4; z > SPUR.z1 + 4; z -= 6) spots.push([SPUR.x, 0.19, z, 0]);
    const im = new THREE.InstancedMesh(dash, M.paint, spots.length), d = new THREE.Object3D();
    spots.forEach((s, i) => { d.position.set(s[0], s[1], s[2]); d.rotation.set(0, s[3], 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
    im.receiveShadow = true; g.add(im);
    for (const r of [LOOP.r - LOOP.half + 0.45, LOOP.r + LOOP.half - 0.45])
      flatMesh(annulus(LOOP.x, LOOP.z, r - 0.07, r + 0.07, 180, 8, BRIDGE.tMax + 0.015), M.paint, 0.192);
  }
  /* fountain plaza pier on the south-east shore */
  flatMesh(disc(PLAZA.x, PLAZA.z, PLAZA.r, 3, 64, 4), M.plaza, 0.22);
  { const skirt = new THREE.Mesh(new THREE.CylinderGeometry(PLAZA.r, PLAZA.r + 0.5, 0.24, 64, 1, true), M.stone);
    skirt.position.set(PLAZA.x, 0.1, PLAZA.z); skirt.receiveShadow = true; g.add(skirt); }

  /* ---------- water: lake, river, sea + foam edges ---------- */
  flatMesh(disc(LAKE.x, LAKE.z, LAKE.r, hi ? 22 : 14, hi ? 128 : 96, 8),
    waterMat(0x1d5f6e, 0.035, 0), LAKE.waterY, 3);
  { const geo = rect(RIVER.x - RIVER.half, SEA.z - 4, RIVER.x + RIVER.half, RIVER.z0 + 10, 8, 48);
    flatMesh(geo, waterMat(0x1d6a72, 0.03, 1.6), RIVER.waterY, 3); }
  { const geo = new THREE.PlaneGeometry(1150, 430, hi ? 110 : 64, hi ? 44 : 26);
    geo.rotateX(-Math.PI / 2); geo.translate(-130, 0, SEA.z - 212);
    flatMesh(geo, waterMat(0x175d7d, 0.13, 0.4, SEA.z), SEA.waterY, 3); }
  { /* v219 irregular foam: noise-displaced ribbon edges + blotchy alpha, animated wash;
       straight parallel stripes (v215 rects) gone. Wet-sand band under the wash. */
    const foamTex = env.canvasTex(canvas(512, 128, (x, W, H) => {
      x.clearRect(0, 0, W, H);
      for (let i = 0; i < 2600; i++) { const gx = R() * W, gy = H / 2 + (R() + R() - 1) * H * 0.42, r = 3 + R() * 15;
        const gr = x.createRadialGradient(gx, gy, 0, gx, gy, r);
        gr.addColorStop(0, 'rgba(246,250,248,' + (0.25 + R() * 0.6) + ')'); gr.addColorStop(1, 'rgba(246,250,248,0)');
        x.fillStyle = gr; x.beginPath(); x.arc(gx, gy, r, 0, 6.283); x.fill(); }
      const fade = x.createLinearGradient(0, 0, 0, H);
      fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(0.3, 'rgba(0,0,0,1)'); fade.addColorStop(0.7, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalCompositeOperation = 'destination-in'; x.fillStyle = fade; x.fillRect(0, 0, W, H);
    }), true, 1, 1);
    const shoreNoise = (x, ph) => Math.sin(x * 0.021 + ph) * 1.7 + Math.sin(x * 0.053 + ph * 2.7) * 0.95 + Math.sin(x * 0.13 + ph * 5.1) * 0.4;
    const ribbon = (zc, halfW, ph, wob) => {
      const pos = [], uv = [], idx = [], STEP = 5;
      for (let x = -380, j = 0; x <= 90; x += STEP, j++) {
        const c = zc + shoreNoise(x, ph) * wob, w = halfW * (0.72 + 0.28 * Math.sin(x * 0.037 + ph * 3.3));
        pos.push(x, 0, c - w, x, 0, c + w); uv.push(x / 26, 0, x / 26, 1);
        if (j > 0) { const a = (j - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      const nor = new Float32Array(pos.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
      return geo;
    };
    const wet = flatMesh(ribbon(-308.6, 3.6, 1.3, 0.8),
      new THREE.MeshStandardMaterial({ color: 0xa8895e, roughness: 0.55, transparent: true, opacity: 0.6, depthWrite: false, envMapIntensity: 0.5 }), 0.315, 3);
    wet.material.polygonOffset = true; wet.material.polygonOffsetFactor = -2;
    for (let i = 0; i < NATURE_FEATURES.sea.foamStrips; i++) {
      const f = flatMesh(ribbon(-310.4 - i * 3.1, 1.55 - i * 0.3, i * 2.4, 1),
        new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: 0.9 - i * 0.22, depthWrite: false, side: THREE.DoubleSide }), 0.338 + i * 0.004, 4);
      anim.foam.push({ m: f, z: 0, ph: i * 1.7, amp: 1.15 - i * 0.25, wash: true });
    }
  }
  { /* gentle foam where lake meets sand */
    const f = flatMesh(annulus(LAKE.x, LAKE.z, LAKE.r - 1.6, LAKE.r - 0.2, 128, 6), M.foam.clone(), LAKE.waterY + 0.012, 4);
    f.material.opacity = 0.28; anim.foam.push({ m: f, z: 0, ph: 0, amp: 0, pulse: true });
  }

  /* ---------- the bridge: arched deck, girders, piers, railings, lamps ---------- */
  {
    const SEG = 26;
    for (let i = 0; i < SEG; i++) {
      const t0 = -BRIDGE.tMax + (i / SEG) * BRIDGE.tMax * 2, t1 = -BRIDGE.tMax + ((i + 1) / SEG) * BRIDGE.tMax * 2;
      const tm = (t0 + t1) / 2, p = bridgePoint(tm), y = bridgeDeckY(tm);
      const len = LOOP.r * (t1 - t0) + 0.06;
      const deck = box(M.asphalt, BRIDGE.width, 0.42, len, p.x, y - 0.21, p.z, Math.PI / 2 - tm);
      deck.rotation.order = 'YXZ'; deck.rotation.x = Math.atan2(bridgeDeckY(t1) - bridgeDeckY(t0), LOOP.r * (t1 - t0)) * -1;
      for (const s of [-1, 1]) { /* side girders following the arch */
        const q = bridgePoint(tm, LOOP.r + s * (BRIDGE.width / 2 - 0.18));
        const gir = box(M.stone, 0.36, 0.85, len, q.x, y - 0.55, q.z, Math.PI / 2 - tm);
        gir.rotation.order = 'YXZ'; gir.rotation.x = deck.rotation.x;
      }
      if (i % 2 === 0) box(M.paint, 0.14, 0.014, 1.5, p.x, y + 0.008, p.z, Math.PI / 2 - tm);   /* centre dashes on the deck */
    }
    for (const s of [-1, 1]) { /* piers on both banks */
      const p = bridgePoint(s * 0.19);
      box(M.stone, 2.2, 2.4, BRIDGE.width - 1, p.x, bridgeDeckY(s * 0.19) - 1.65, p.z, Math.PI / 2 - s * 0.19); /* v213 pier below deck, never through it */
    }
    /* railings: posts + two rails each side; solids keep walker and bike on the deck */
    const postG = new THREE.CylinderGeometry(0.045, 0.045, 1.05, 8);
    const posts = [];
    for (const s of [-1, 1]) {
      let prev = null;
      for (let i = 0; i <= 20; i++) {
        const t = -BRIDGE.tMax + (i / 20) * BRIDGE.tMax * 2;
        const p = bridgePoint(t, LOOP.r + s * (BRIDGE.width / 2 - 0.32)), y = bridgeDeckY(t);
        posts.push([p.x, y + 0.52, p.z]);
        if (prev) {
          for (const h of [1.02, 0.58]) {
            const a = new THREE.Vector3(prev.x, prev.y + h, prev.z), b = new THREE.Vector3(p.x, y + h, p.z);
            const d = b.clone().sub(a), rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, d.length(), 8), M.rail);
            rail.position.copy(a).addScaledVector(d, 0.5);
            rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
            rail.castShadow = true; g.add(rail);
          }
          solids.seg(prev.x, prev.z, p.x, p.z, 0.1);
        }
        prev = { x: p.x, z: p.z, y };
      }
    }
    const pim = new THREE.InstancedMesh(postG, M.rail, posts.length)   /* v209 rusted posts too */, d = new THREE.Object3D();
    posts.forEach((p, i) => { d.position.set(p[0], p[1], p[2]); d.rotation.set(0, 0, 0); d.updateMatrix(); pim.setMatrixAt(i, d.matrix); });
    pim.castShadow = true; g.add(pim);
    for (const lamp of bridgeLamps()) { /* v215 pole AND head outside deck/railing */
      const { t } = lamp, p = bridgePoint(t, lamp.poleR), y = bridgeDeckY(t);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 4.6, 10), M.steel);
      pole.position.set(p.x, y + 2.3, p.z); pole.castShadow = true; g.add(pole);
      const hp = bridgePoint(t, lamp.headR);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, Math.abs(lamp.poleR - lamp.headR) + 0.1, 8), M.steel);
      arm.position.set((p.x + hp.x) / 2, y + 4.58, (p.z + hp.z) / 2);
      arm.rotation.z = Math.PI / 2; arm.rotation.y = Math.PI / 2 - t; arm.rotation.order = 'YXZ'; g.add(arm);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.09, 0.3), M.lampHead);
      head.position.set(hp.x, y + 4.62, hp.z); head.rotation.y = Math.PI / 2 - t; g.add(head);
      solids.circle(p.x, p.z, 0.12);
    }
  }

  /* ---------- waterfall off the west-bank rocks into the river ---------- */
  {
    const fallTex = env.canvasTex(canvas(256, 256, (x, W, H) => {
      x.clearRect(0, 0, W, H);
      for (let i = 0; i < 260; i++) { const fx = R() * W;
        x.strokeStyle = 'rgba(235,248,252,' + (0.25 + R() * 0.6) + ')'; x.lineWidth = 1 + R() * 3;
        x.beginPath(); x.moveTo(fx, R() * -40); x.lineTo(fx + (R() - 0.5) * 8, H + 20); x.stroke(); }
    }), true, 1, 1);
    fallTex.wrapS = fallTex.wrapT = THREE.RepeatWrapping;
    for (let i = 0; i < NATURE_FEATURES.waterfall.sheets; i++) {
      const tex = fallTex.clone(); tex.needsUpdate = true; tex.repeat.set(1, 1.6);
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(3.4 - i * 0.7, WATERFALL.topY - 0.2, 1, 8),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.75 - i * 0.16,
          depthWrite: false, side: THREE.DoubleSide }));
      sheet.position.set(WATERFALL.x + 3.4 + i * 1.15, (WATERFALL.topY + 0.3) / 2, WATERFALL.z + (i - 1) * 1.5);
      sheet.rotation.y = Math.PI / 2 - 0.16 + i * 0.1; sheet.rotation.z = 0.1;
      sheet.renderOrder = 5; g.add(sheet); anim.falls.push({ tex, sp: 0.85 + i * 0.22, m: sheet });
    }
    const foam = flatMesh(disc(WATERFALL.x + 6.5, WATERFALL.z, 4.6, 2, 40, 4), M.foam.clone(), RIVER.waterY + 0.02, 4);
    foam.material.opacity = 0.65; anim.foam.push({ m: foam, z: 0, ph: 2, amp: 0, pulse: true });
    /* the rock stack the water falls from, and a stream bed up the hill */
    for (let i = 0; i < 16; i++) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 + R() * 2.6, 0), M.rock);
      const a = R() * Math.PI * 2, rr = R() * 6;
      rock.position.set(WATERFALL.x - 2 + Math.cos(a) * rr * 0.7, 0.6 + R() * (WATERFALL.topY - 1.4), WATERFALL.z + Math.sin(a) * rr);
      rock.rotation.set(R() * 3, R() * 3, R() * 3); rock.castShadow = true; rock.receiveShadow = true; g.add(rock);
    }
    solids.circle(WATERFALL.x - 1, WATERFALL.z, 5.5);
    flatMesh(rect(WATERFALL.x - 26, WATERFALL.z - 1.8, WATERFALL.x + 3, WATERFALL.z + 1.8, 8), M.bed, 0.2);
  }

  /* ---------- fountain on the plaza ---------- */
  {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(FOUNTAIN.r, FOUNTAIN.r + 0.25, 0.62, 48, 1, true), M.stone);
    basin.position.set(FOUNTAIN.x, 0.53, FOUNTAIN.z); basin.castShadow = true; basin.receiveShadow = true; g.add(basin);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(FOUNTAIN.r, 0.13, 10, 56), M.stone);
    rim.rotation.x = Math.PI / 2; rim.position.set(FOUNTAIN.x, 0.84, FOUNTAIN.z); rim.castShadow = true; g.add(rim);
    flatMesh(disc(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r - 0.1, 3, 48, 5), waterMat(0x2a7d8c, 0.02, 0.6), 0.72, 3);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 1.5, 14), M.stone);
    stem.position.set(FOUNTAIN.x, 1.2, FOUNTAIN.z); stem.castShadow = true; g.add(stem);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.35, 0.34, 32), M.stone);
    bowl.position.set(FOUNTAIN.x, 2.0, FOUNTAIN.z); bowl.castShadow = true; g.add(bowl);
    solids.circle(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r + 0.25);
    /* jets: one tall centre jet + a ring of arcs into the basin, as moving points */
    const JETS = NATURE_FEATURES.fountain.jets, PER = low ? 16 : 26;
    const pos = new Float32Array(JETS * PER * 3);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xdff4fa, size: 0.11,
      transparent: true, opacity: 0.85, depthWrite: false }));
    pts.renderOrder = 6; pts.frustumCulled = false; g.add(pts);
    anim.jets = { pos, geo, JETS, PER };
  }

  /* ---------- v211 real ducks + visible fish + lily pads (Jai: exact, no pixel things) ---------- */
  {
    const featherTex = (base, cols) => env.canvasTex(canvas(256, 256, (x, W, H) => {
      x.fillStyle = base; x.fillRect(0, 0, W, H);
      for (let r = 0; r < 18; r++) for (let q = 0; q < 12; q++) {
        x.fillStyle = cols[(r + q) % cols.length];
        x.beginPath(); x.ellipse(q * 22 + (r % 2) * 11, r * 15, 13, 8, 0.3, 0, 6.283); x.fill(); }
    }), true, 1, 1);
    const drakeBody = std({ map: featherTex('#9aa0a4', ['rgba(120,126,132,0.55)', 'rgba(190,194,198,0.5)', 'rgba(80,86,92,0.45)']), roughness: 0.82, envMapIntensity: 0.45 });
    const henBody = std({ map: featherTex('#8a6f4d', ['rgba(104,78,48,0.6)', 'rgba(170,140,100,0.55)', 'rgba(70,50,30,0.5)']), roughness: 0.88, envMapIntensity: 0.4 });
    const greenHead = std({ color: 0x0e6b46, roughness: 0.42, metalness: 0.25, envMapIntensity: 0.9 });
    const chestnut = std({ color: 0x6e3423, roughness: 0.8 }), whiteM = std({ color: 0xf4f1e8, roughness: 0.8 });
    const beakM = std({ color: 0xe8a33a, roughness: 0.5 }), eyeM = std({ color: 0x14100c, roughness: 0.25 });
    const wingM = std({ map: featherTex('#7d7468', ['rgba(90,80,66,0.6)', 'rgba(160,150,132,0.5)', 'rgba(52,72,120,0.55)']), roughness: 0.85 });
    const sph = (mat, r, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), mat);
      m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; return m; };
    for (let i = 0; i < NATURE_FEATURES.lake.ducks; i++) {
      const drake = i % 2 === 0, duck = new THREE.Group();
      duck.scale.setScalar(DUCK.scale);   /* v215 bigger mallards, readable from shore */
      duck.add(sph(drake ? drakeBody : henBody, 0.34, 0.84, 0.64, DUCK.bodyLen, 0, 0.1, 0));      /* elongated body */
      duck.add(sph(drake ? chestnut : henBody, 0.27, 0.8, 0.72, 0.85, 0, 0.13, 0.3));               /* breast */
      for (const sd of [-1, 1]) { const w = sph(wingM, 0.3, 0.32, 0.42, 1.45, sd * 0.26, 0.17, -0.08); /* folded wings */
        w.rotation.z = sd * 0.18; duck.add(w);
        const spec = sph(std({ color: 0x2456a8, roughness: 0.4, metalness: 0.3, envMapIntensity: 0.9 }), 0.16, 0.22, 0.3, 0.85, sd * 0.335, 0.2, -0.3);
        duck.add(spec); }   /* blue speculum patch */
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.48, 14), drake ? whiteM : henBody);
      tail.scale.set(1.15, 1, 0.42); tail.position.set(0, 0.29, -0.56); tail.rotation.x = -2.05; tail.castShadow = true; duck.add(tail);
      if (drake) { const curl = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.03, 8, 16, Math.PI * 1.5), eyeM);
        curl.position.set(0, 0.42, -0.62); curl.rotation.set(0.4, Math.PI / 2, 0); duck.add(curl); }   /* curled drake tail feather */
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.12, 0.34, 14), drake ? greenHead : henBody);
      neck.position.set(0, 0.34, 0.42); neck.rotation.x = 0.35; neck.castShadow = true; duck.add(neck);
      if (drake) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.032, 10, 20), whiteM);
        ring.position.set(0, 0.27, 0.4); ring.rotation.x = Math.PI / 2 - 0.35; duck.add(ring); }
      duck.add(sph(drake ? greenHead : henBody, 0.165, 0.92, 0.95, 1.08, 0, 0.52, 0.5));            /* head */
      const beak = sph(beakM, 0.12, 1.05, 0.34, 1.6, 0, 0.49, 0.72); duck.add(beak);                  /* yellow flat bill */
      for (const sd of [-1, 1]) duck.add(sph(eyeM, 0.026, 1, 1, 1, sd * 0.125, 0.57, 0.56));        /* eyes */
      const wake = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 36),
        new THREE.MeshBasicMaterial({ color: 0xeaf6f8, transparent: true, opacity: 0.4, depthWrite: false }));
      wake.rotation.x = -Math.PI / 2; wake.position.y = -0.015; wake.renderOrder = 4; duck.add(wake);
      g.add(duck);
      anim.ducks.push({ m: duck, wake, r: 9 + (i % 3) * 3.5, sp: (0.024 + (i % 3) * 0.007) * (i % 2 ? 1 : -1), ph: i * 2.35, cx: LAKE.x + [-26, 2, 24, -14, 14, -34][i], cz: LAKE.z + [-18, -26, -6, 8, 16, 4][i] });   /* v219 spread over open water, clear of SE boardwalk/deck, orbits apart */
    }
    /* visible modelled fish just under the surface: body, forked tail, dorsal fin */
    const fishM = std({ color: 0x8a7a4a, roughness: 0.45, metalness: 0.35, envMapIntensity: 0.8 });
    const finM = std({ color: 0xc47a3a, roughness: 0.6, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    for (let i = 0; i < NATURE_FEATURES.lake.fishShadows; i++) {
      const fish = new THREE.Group();
      fish.add(sph(fishM, 0.3, 0.42, 0.62, 1.5, 0, 0, 0));
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 10), finM);
      tail.scale.set(0.16, 1, 1); tail.position.set(0, 0, -0.52); tail.rotation.x = Math.PI / 2; fish.add(tail);
      const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 8), finM);
      dorsal.scale.set(0.14, 1, 1.4); dorsal.position.set(0, 0.2, -0.05); fish.add(dorsal);
      fish.renderOrder = 2; g.add(fish);
      anim.fish.push({ m: fish, tail, r: 10 + R() * 34, sp: (0.05 + R() * 0.06) * (R() < 0.5 ? 1 : -1), ph: R() * 6.3 });
    }
    /* lily pads with flowers, smooth discs near the shore */
    const lilyM = std({ color: 0x2f6b34, roughness: 0.65, envMapIntensity: 0.5, side: THREE.DoubleSide });
    const flowerM = std({ color: 0xf2c9d8, roughness: 0.6 });
    for (let i = 0; i < (low ? 14 : 28); i++) {
      const a = R() * Math.PI * 2, rr = LAKE.r - 6 - R() * 16;
      const x = LAKE.x + Math.cos(a) * rr, z = LAKE.z + Math.sin(a) * rr;
      if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 2) continue;
      const pad = new THREE.Mesh(new THREE.CircleGeometry(0.45 + R() * 0.55, 22, 0.35, 5.6), lilyM);
      pad.rotation.x = -Math.PI / 2; pad.rotation.z = R() * 6.3;
      pad.position.set(x, LAKE.waterY + 0.015, z); pad.receiveShadow = true; g.add(pad);
      if (i % 4 === 0) { const fl = sph(flowerM, 0.13, 1, 0.72, 1, x + 0.3, LAKE.waterY + 0.09, z + 0.2); g.add(fl); }
    }
    /* shore stones: smooth rounded boulders at the waterline */
    const stoneM = std({ color: 0x8d8a80, roughness: 0.92, envMapIntensity: 0.35 });
    const stones = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 12), stoneM, low ? 40 : 80);
    { const d = new THREE.Object3D(); let placed = 0;
      for (let i = 0; i < 240 && placed < stones.count; i++) {
        const a = R() * Math.PI * 2, rr = LAKE.r - 0.6 + R() * 2.4;
        const x = LAKE.x + Math.cos(a) * rr, z = LAKE.z + Math.sin(a) * rr;
        if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 1.5) continue;
        const s = 0.3 + R() * 0.75;
        d.position.set(x, 0.22 + s * 0.28, z); d.rotation.set(0, R() * 3, 0);
        d.scale.set(s, s * 0.62, s * (0.75 + R() * 0.4)); d.updateMatrix();
        stones.setMatrixAt(placed++, d.matrix);
      }
      stones.count = placed; stones.castShadow = stones.receiveShadow = true; g.add(stones); }
  }

  /* ---------- reeds, rocks, flowers (instanced, sparse) ---------- */
  const clearOf = (x, z, roadM) => natureRoadSD(x, z) > (roadM || 5) &&
    Math.hypot(x - PLAZA.x, z - PLAZA.z) > PLAZA.r + 3 && Math.abs(x - RIVER.x) > RIVER.half + 4;
  {
    const n = Math.round(NATURE_FEATURES.lake.reeds * (low ? 0.55 : 1));
    const reed = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 1.7, 6), M.reed, n); /* v213 dense real reed blades */
    const d = new THREE.Object3D(); let placed = 0; const reedData = [];
    for (let i = 0; i < n * 3 && placed < n; i++) {
      const a = R() * Math.PI * 2, rr = LAKE.r - 2.5 + R() * 4.5;
      const x = LAKE.x + Math.cos(a) * rr, z = LAKE.z + Math.sin(a) * rr;
      if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 2) continue;
      if (Math.abs(x - RIVER.x) < RIVER.half + 2 && z < LAKE.z - 40) continue;   /* river mouth */
      const h = 0.8 + R() * 0.9;
      d.position.set(x, 0.18 + h * 0.42, z); d.rotation.set((R() - 0.5) * 0.22, R() * 3, (R() - 0.5) * 0.22);
      d.scale.set(1, h, 1); d.updateMatrix(); reed.setMatrixAt(placed++, d.matrix);
      reedData.push({ x, y: d.position.y, z, rx: d.rotation.x, ry: d.rotation.y, rz: d.rotation.z, h });
    }
    reed.count = placed; g.add(reed); anim.reeds = { mesh: reed, data: reedData };   /* v209 rotor wash bends these */
  }
  {
    const n = NATURE_FEATURES.rocks;
    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), M.rock, n);
    const d = new THREE.Object3D(); let placed = 0;
    for (let i = 0; i < n * 4 && placed < n; i++) {
      let x, z;
      if (i % 3 === 0) { const a = R() * Math.PI * 2, rr = LAKE.r + 4 + R() * 9; x = LAKE.x + Math.cos(a) * rr; z = LAKE.z + Math.sin(a) * rr; }
      else if (i % 3 === 1) { x = RIVER.x + (R() < 0.5 ? -1 : 1) * (RIVER.half + 1.5 + R() * 3); z = -225 - R() * 75; }
      else { x = -360 + R() * 300; z = -300 + R() * 185; }
      if (!clearOf(x, z, 4) || z > -100) continue; if (z < LAKE.z - 38 && Math.abs(Math.hypot(x - LAKE.x, z - LAKE.z) - LOOP.r) < 13) continue; /* v213 no rocks on/near bridge */
      const s = 0.35 + R() * 1.15;
      d.position.set(x, 0.16 + s * 0.32, z); d.rotation.set(R() * 3, R() * 3, R() * 3);
      d.scale.set(s, s * (0.6 + R() * 0.5), s); d.updateMatrix(); rocks.setMatrixAt(placed++, d.matrix);
      if (s > 0.95) solids.circle(x, z, s * 0.8);
    }
    rocks.count = placed; rocks.castShadow = !low; rocks.receiveShadow = true; g.add(rocks);
  }
  {
    const n = Math.round(NATURE_FEATURES.flowers * (low ? 0.5 : 1));
    const cols = [0xe8e4f2, 0xf2c94c, 0xe88ca0, 0xf6f2e8];
    const flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6),
      std({ roughness: 0.8, envMapIntensity: 0.4 }), n);
    const d = new THREE.Object3D(), c = new THREE.Color(); let placed = 0;
    for (let i = 0; i < n * 4 && placed < n; i++) {
      const a = R() * Math.PI * 2, rr = LOOP.r + 9 + R() * 42;
      const x = LAKE.x + Math.cos(a) * rr, z = LAKE.z + Math.sin(a) * rr;
      if (x > -64 || z > -100 || z < -278 || !clearOf(x, z, 3)) continue;
      d.position.set(x, 0.34 + R() * 0.18, z); d.rotation.set(0, 0, 0);
      const s = 0.7 + R() * 0.9; d.scale.set(s, s * 0.75, s); d.updateMatrix();
      flowers.setMatrixAt(placed, d.matrix);
      flowers.setColorAt(placed, c.setHex(cols[(R() * cols.length) | 0])); placed++;
    }
    flowers.count = placed; g.add(flowers);
  }

  /* ---------- hills + sparse forest edge ---------- */
  const hills = [[-308, -208, 74, 36], [-326, -252, 52, 24], [-338, -128, 66, 30], [-352, -330, 60, 22], [118, -262, 58, 20] /* v221 hill inland, out of sea/beach */];   /* v215 no dune wedge in beach spawn / sea view */
  for (const [hx, hz, hr, hh] of hills) {
    const geo = new THREE.ConeGeometry(hr, hh, low ? 28 : 44, 5);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
      const k = 1 + 0.16 * Math.sin(a * 3 + hx) + 0.1 * Math.sin(a * 7 + hz) + (R() - 0.5) * 0.05;
      p.setX(i, x * k); p.setZ(i, z * k);
      if (y > -hh / 2 + 0.1) p.setY(i, y + Math.sin(a * 5 + hx) * hh * 0.03);
    }
    geo.computeVertexNormals();
    const hill = new THREE.Mesh(geo, M.hill);
    hill.position.set(hx, hh / 2 - 0.4, hz); hill.receiveShadow = true; g.add(hill);
  }
  {
    const n = Math.round(NATURE_FEATURES.forestTrees * (low ? 0.6 : 1));
    const spots = [];
    for (let i = 0; i < n * 6 && spots.length < n; i++) {
      let x, z;
      const zone = R();
      if (zone < 0.55) { x = -355 + R() * 125; z = -302 + R() * 192; }          /* west forest edge */
      else if (zone < 0.8) { x = -350 + R() * 190; z = -302 + R() * 52; }       /* north-west, behind beach */
      else { x = -96 + R() * 28; z = -248 + R() * 138; }                        /* east of the lake, sparse */
      if (z > -104 || z < -278 && zone >= 0.55 || !clearOf(x, z, 7)) continue;
      if (Math.hypot(x - LAKE.x, z - LAKE.z) < LOOP.r + 10) continue;
      if (spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 7)) continue;
      spots.push([x, z, 5.5 + R() * 4.5]);
    }
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.24, 2.6, 7), M.trunk, spots.length);
    const canopy = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.9, low ? 0 : 1), M.leaf, spots.length);
    const pine = new THREE.InstancedMesh(new THREE.ConeGeometry(1.7, 4.6, 9), M.leaf2, spots.length);
    const d = new THREE.Object3D(); let ci = 0, pi = 0;
    spots.forEach(([x, z, h], i) => {
      d.rotation.set(0, R() * 3, 0); d.scale.set(1, h / 6.5, 1);
      d.position.set(x, 0.18 + 1.3 * h / 6.5, z); d.updateMatrix(); trunk.setMatrixAt(i, d.matrix);
      if (i % 3 === 2) { d.position.set(x, 0.18 + h * 0.72, z); d.scale.set(h / 6.5, h / 6.5, h / 6.5); d.updateMatrix(); pine.setMatrixAt(pi++, d.matrix); }
      else { d.position.set(x, 0.18 + h * 0.78, z); d.scale.set(h / 5.2, h / 6.4, h / 5.2); d.updateMatrix(); canopy.setMatrixAt(ci++, d.matrix); }
      solids.circle(x, z, 0.3);
    });
    canopy.count = ci; pine.count = pi;
    trunk.castShadow = canopy.castShadow = pine.castShadow = !low;
    g.add(trunk, canopy, pine);
  }

  /* ---------- beach palms + boat ---------- */
  {
    const frondM = std({ color: 0x3e7a34, roughness: 1, side: THREE.DoubleSide });
    const palmAt = [[-262, -292], [-238, -298], [-186, -294], [-128, -296], [-96, -290], [-58, -297], [-292, -300], [-160, -289]];
    for (const [px, pz] of palmAt.slice(0, NATURE_FEATURES.beach.palms)) {
      const palm = new THREE.Group(); palm.position.set(px, 0.2, pz);
      const lean = 0.22 + R() * 0.3, h = 5.6 + R() * 1.8;   /* v215 curved trunk leaning to sea */
      for (let i = 0; i < 7; i++) {
        const u = (i + 0.5) / 7;
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.12 - i * 0.008, 0.15 - i * 0.008, h / 7 + 0.14, 8), M.trunk);
        seg.position.set(lean * h * u * u, u * h, 0);
        seg.rotation.z = -Math.atan(2 * lean * u); seg.castShadow = true; palm.add(seg);
      }
      const topX = lean * h;
      for (let i = 0; i < 12; i++) {   /* drooping fronds, two rows */
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.34, 4.1, 7), frondM);
        const a = i / 12 * Math.PI * 2, droop = i % 2 ? 1.5 : 1.18;
        frond.position.set(topX + Math.cos(a) * 1.65, h + 0.34 - (i % 2) * 0.34, Math.sin(a) * 1.65);
        frond.rotation.set(Math.sin(a) * droop, 0, -Math.cos(a) * droop);
        frond.scale.set(1, 1, 0.3); frond.castShadow = true; palm.add(frond);
      }
      for (let i = 0; i < 3; i++) {
        const nut = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), M.trunk);
        nut.position.set(topX + (R() - 0.5) * 0.4, h - 0.16, (R() - 0.5) * 0.4); palm.add(nut);
      }
      g.add(palm); solids.circle(px, pz, 0.32);
    }
    const boat = new THREE.Group();
    const hullM = std({ color: 0xe8e2d4, roughness: 0.5, envMapIntensity: 0.7 });
    const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), hullM);
    hull.scale.set(1.05, 0.52, 2.7); hull.position.y = 0.12; hull.castShadow = true; boat.add(hull);
    const stripe = new THREE.Mesh(new THREE.SphereGeometry(1.01, 20, 8), std({ color: 0x1d5f7a, roughness: 0.5 }));
    stripe.scale.set(1.05, 0.3, 2.7); stripe.position.y = 0.3; boat.add(stripe);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 5.6, 8), M.trunk);
    mast.position.y = 3.1; mast.castShadow = true; boat.add(mast);
    const sailShape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 4.6), new THREE.Vector2(2.5, 0.25)]);
    const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape),
      std({ color: 0xf6f1e4, roughness: 0.85, side: THREE.DoubleSide }));
    sail.position.set(0.06, 0.85, 0.1); sail.rotation.y = Math.PI / 2; sail.castShadow = true; boat.add(sail);
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.1, 20), std({ color: 0xb98d5f, roughness: 0.8 }));
    deck.scale.set(1, 1, 2.55); deck.position.y = 0.52; boat.add(deck);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 1.7), hullM);
    cabin.position.set(0, 0.85, -0.5); cabin.castShadow = true; boat.add(cabin);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.78, 1.7, 14), hullM);
    bow.scale.set(1.25, 1, 0.55); bow.rotation.x = Math.PI / 2; bow.position.set(0, 0.18, 3.1); boat.add(bow);
    boat.position.set(BOAT.x, SEA.waterY, BOAT.z); boat.rotation.y = Math.PI - 0.25; g.add(boat);   /* v215 bow + sail facing sea (-z) */
    anim.boat = boat;
  }

  /* ---------- birds: a flapping V flock circling the lake and shore ---------- */
  {
    const birdM = std({ color: 0x2c343c, roughness: 0.9, side: THREE.DoubleSide });
    for (let i = 0; i < NATURE_FEATURES.birds; i++) {
      const bird = new THREE.Group();
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.95, 8), birdM);
      body.rotation.x = Math.PI / 2; bird.add(body);
      const wings = [];
      for (const s of [-1, 1]) {
        const pivot = new THREE.Group(); pivot.position.set(s * 0.08, 0.06, 0);
        const wing = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.03, 0.42), birdM);
        wing.position.x = s * 0.7; pivot.add(wing); bird.add(pivot); wings.push(pivot);
      }
      g.add(bird);
      const rank = Math.ceil(i / 2), side = i === 0 ? 0 : (i % 2 ? 1 : -1);
      anim.birds.push({ m: bird, wings, back: rank * 3.4, side: side * rank * 3.0, ph: i * 0.7 });
    }
  }

  /* ---------- v211 lake boardwalk + beach promenade (per-location footpath designs) ---------- */
  {
    /* v214 brown wood planks with clear grain + bump/roughness (PBR set, real scale) */
    const woodTex = env.canvasTex(canvas(256, 256, (x, W, H) => {
      x.fillStyle = '#6e4f30'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 90; i++) { const y = R() * H; x.strokeStyle = R() < 0.5 ? 'rgba(52,34,18,0.35)' : 'rgba(168,124,78,0.30)';
        x.lineWidth = 0.8 + R() * 2.4; x.beginPath(); x.moveTo(0, y);
        x.bezierCurveTo(W * 0.3, y + (R() - 0.5) * 9, W * 0.7, y + (R() - 0.5) * 9, W, y + (R() - 0.5) * 5); x.stroke(); }
      for (let i = 0; i < 7; i++) { const x0 = R() * W, y0 = R() * H; x.strokeStyle = 'rgba(46,30,16,0.55)'; x.lineWidth = 2;
        x.beginPath(); x.ellipse(x0, y0, 5 + R() * 7, 3 + R() * 4, 0, 0, 6.283); x.stroke(); }
    }), true, 1, 1);
    const plankM = std({ map: woodTex, bumpMap: woodTex, bumpScale: 0.3, roughnessMap: woodTex, roughness: 0.92, envMapIntensity: 0.3 });
    const plankM2 = std({ color: 0x5d4226, roughness: 0.92, envMapIntensity: 0.28 });
    /* boardwalk: wooden planks on posts along the south-east shore arc */
    const { a0, a1, r: rr } = BOARDWALK, SEG = low ? 88 : BOARDWALK.planks;   /* v215 continuous deck, no gaps */
    const planks = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.09, BOARDWALK.plankDepth), plankM, SEG);
    const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 1.05, 8), plankM2, SEG);
    const rails = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 8), plankM2, SEG - 1);
    const d = new THREE.Object3D(); let prevPost = null;
    for (let i = 0; i < SEG; i++) {
      const a = a0 + (a1 - a0) * i / (SEG - 1);
      const x = LAKE.x + Math.cos(a) * rr, z = LAKE.z + Math.sin(a) * rr;
      d.position.set(x, 0.52, z); d.rotation.set(0, -a, 0); d.scale.set(1, 1, 1); d.updateMatrix();
      planks.setMatrixAt(i, d.matrix);
      const px = LAKE.x + Math.cos(a) * (rr - 1.18), pz = LAKE.z + Math.sin(a) * (rr - 1.18);
      d.position.set(px, 1.0, pz); d.updateMatrix(); posts.setMatrixAt(i, d.matrix);
      if (prevPost) {   /* continuous handrail along the lake edge */
        const A = new THREE.Vector3(prevPost[0], 1.52, prevPost[1]), B = new THREE.Vector3(px, 1.52, pz);
        const dir = B.clone().sub(A);
        d.position.copy(A).addScaledVector(dir, 0.5);
        d.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        d.scale.set(1, dir.length(), 1); d.updateMatrix(); rails.setMatrixAt(i - 1, d.matrix);
        d.quaternion.identity(); d.scale.set(1, 1, 1);
      }
      prevPost = [px, pz];
      if (i % 6 === 0) solids.circle(px, pz, 0.12);
    }
    planks.castShadow = planks.receiveShadow = true; posts.castShadow = rails.castShadow = true; g.add(planks, posts, rails);
    /* v214 beach promenade: warm sand-stone slabs, clear grain + joints (not white) */
    const sandStoneTex = env.canvasTex(canvas(512, 512, (x, W, H) => {
      x.fillStyle = '#7d6242'; x.fillRect(0, 0, W, H);
      for (let r = 0; r < 4; r++) for (let q = -1; q < 3; q++) { const px = q * 256 + (r % 2) * 128, py = r * 128, k = 0.93 + R() * 0.14;
        x.fillStyle = 'rgb(' + [154, 122, 82] /* #9a7a52 promenade, no pale ground */.map((v) => Math.round(v * k)).join(',') + ')'; x.fillRect(px + 4, py + 4, 248, 120); }
      for (let i = 0; i < 9000; i++) { x.fillStyle = R() < 0.5 ? 'rgba(96,70,42,0.20)' : 'rgba(240,220,184,0.18)';
        x.fillRect(R() * W, R() * H, 1.7, 1.7); }
    }), true, 1, 1);
    const sandStoneM = std({ map: sandStoneTex, bumpMap: sandStoneTex, bumpScale: 0.3, roughnessMap: sandStoneTex, roughness: 0.94, envMapIntensity: 0.3 });
    flatMesh(rect(-330, -286.5, -210.5, -281.5, 5), sandStoneM, 0.24); /* v222 promenade split clear of spur carriageway */
    flatMesh(rect(-199.5, -286.5, 40, -281.5, 5), sandStoneM, 0.24);
    flatMesh(rect(-330, -281.7, 40, -281.3, 5), M.stone, 0.245);
  }

  /* fuse the still parts by material (bridge, palms, rocks, plaza...) so the zone
     costs a handful of draw calls; anything that moves keeps its own mesh */
  for (const d of anim.ducks) d.m.userData.natAnim = true;
  for (const f of anim.fish) f.m.userData.natAnim = true;
  for (const b of anim.birds) b.m.userData.natAnim = true;
  for (const f of anim.foam) f.m.userData.natAnim = true;
  for (const f of anim.falls) f.m.userData.natAnim = true;
  if (anim.boat) anim.boat.userData.natAnim = true;
  fuse(g, (o) => o.userData.natAnim);

  /* ---------- animation ---------- */
  function tick(dt, who, wash) {
    /* v209 rotor wash: reeds near a low helicopter bend away from it */
    if (anim.reeds && ((wash && wash.strength > 0.02) || anim.reedBent)) {
      const d = new THREE.Object3D(), on = wash && wash.strength > 0.02;
      anim.reeds.data.forEach((r, i) => {
        let bx = 0, bz = 0;
        if (on) { const dx = r.x - wash.x, dz = r.z - wash.z, dist = Math.hypot(dx, dz);
          if (dist < 18) { const b = wash.strength * 0.85 * (1 - dist / 18); bx = dz / (dist || 1) * b; bz = -dx / (dist || 1) * b; } }
        d.position.set(r.x, r.y, r.z); d.rotation.set(r.rx + bx, r.ry, r.rz + bz);
        d.scale.set(1, r.h, 1); d.updateMatrix(); anim.reeds.mesh.setMatrixAt(i, d.matrix);
      });
      anim.reeds.mesh.instanceMatrix.needsUpdate = true; anim.reedBent = !!on;
    }
    anim.t += dt; const t = anim.t;
    for (const u of anim.water) u.uT.value = t;
    const near = !who || Math.hypot(who.x - LAKE.x, who.z - LAKE.z) < 150; /* v220 was 330: ducks/fish/jets/birds paused far away */
    const foamNear = !who || Math.hypot(who.x + 150, who.z + 285) < 260;
    for (const f of foamNear ? anim.foam : []) {
      if (f.pulse) f.m.material.opacity = 0.3 + 0.22 * Math.sin(t * 1.4 + f.ph);
      else { f.m.position.z = f.z + Math.sin(t * 0.55 + f.ph) * f.amp;
        f.m.material.opacity = (f.wash ? 0.68 : 0.34) + 0.24 * Math.sin(t * 0.55 + f.ph + 1.2); }
    }
    if (foamNear) for (const f of anim.falls) f.tex.offset.y -= dt * f.sp;
    if (anim.boat) { anim.boat.position.y = SEA.waterY + Math.sin(t * 0.9) * 0.14;
      anim.boat.rotation.z = Math.sin(t * 0.7) * 0.05; anim.boat.rotation.x = Math.sin(t * 0.55 + 1) * 0.035; }
    if (!near) return;
    for (const d of anim.ducks) {
      const a = d.ph + t * d.sp * Math.PI * 2 * 0.16;
      const x = d.cx + Math.cos(a) * d.r, z = d.cz + Math.sin(a) * d.r * 0.78;
      d.m.position.set(x, LAKE.waterY + 0.02 + Math.sin(t * 1.7 + d.ph * 4) * 0.035, z);
      const dir = Math.sign(d.sp);
      d.m.rotation.y = Math.atan2(-Math.sin(a) * dir, Math.cos(a) * 0.78 * dir);
      d.m.rotation.z = Math.sin(t * 2.6 + d.ph * 3) * 0.045;   /* paddle roll */
      d.m.rotation.x = Math.sin(t * 1.7 + d.ph * 4) * 0.03;    /* bob pitch */
      if (d.wake) { const wk = 1 + ((t * 0.55 + d.ph) % 1) * 1.7;
        d.wake.scale.set(wk, wk * 1.5, 1); d.wake.material.opacity = 0.42 * (1 - ((t * 0.55 + d.ph) % 1)); }
    }
    for (const f of anim.fish) {
      const a = f.ph + t * f.sp;
      f.m.position.set(LAKE.x + Math.cos(a) * f.r, LAKE.waterY - 0.13, LAKE.z + Math.sin(a) * f.r * 0.85);
      f.m.rotation.y = Math.atan2(-Math.sin(a) * Math.sign(f.sp), Math.cos(a) * Math.sign(f.sp));
      if (f.tail) f.tail.rotation.y = Math.sin(t * 6 + f.ph * 5) * 0.45;
    }
    if (anim.jets) {
      const { pos, geo, JETS, PER } = anim.jets;
      let k = 0;
      for (let j = 0; j < JETS; j++) {
        const centre = j === 0, a = (j - 1) / (JETS - 1) * Math.PI * 2;
        const sx = FOUNTAIN.x + (centre ? 0 : Math.cos(a) * 0.85), sz = FOUNTAIN.z + (centre ? 0 : Math.sin(a) * 0.85);
        const sy = centre ? 2.25 : 2.05, vx = centre ? 0 : Math.cos(a) * 1.55, vz = centre ? 0 : Math.sin(a) * 1.55;
        const vy = centre ? 3.4 : 2.5, T = centre ? 1.05 : 0.92;
        for (let i = 0; i < PER; i++) {
          const u = ((i / PER) + t / T) % 1, tt = u * T;
          pos[k++] = sx + vx * tt; pos[k++] = sy + vy * tt - 4.9 * tt * tt; pos[k++] = sz + vz * tt;
        }
      }
      geo.attributes.position.needsUpdate = true;
    }
    { /* flock centre circles lake -> shore; each bird holds its V slot */
      const ca = t * 0.045, cx = -175 + Math.cos(ca) * 62, cz = -225 + Math.sin(ca) * 62, cy = 40 + Math.sin(t * 0.3) * 3;
      const heading = Math.atan2(-Math.sin(ca), Math.cos(ca));
      const fx = Math.sin(heading), fz = Math.cos(heading), rx = fz, rz = -fx;
      for (const b of anim.birds) {
        b.m.position.set(cx - fx * b.back + rx * b.side, cy + Math.sin(t * 2 + b.ph) * 0.4,
          cz - fz * b.back + rz * b.side);
        b.m.rotation.y = heading;
        const flap = Math.sin(t * 7 + b.ph) * 0.75;
        b.wings[0].rotation.z = flap; b.wings[1].rotation.z = -flap;
      }
    }
  }
  return { group: g, tick, features: NATURE_FEATURES, mats: M };   /* mats: wet-road weather reaches the nature asphalt */
}
