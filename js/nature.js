/* MindCurator World — nature layer (v290): snow mountain ring, lake + waterfalls NW, river + bridge E,
   forest + meadow, roundabout fountain, parking sections, numbered journey route.
   Everything procedural / code-generated: canvas textures (rock, grass, water, snow), instanced pines,
   displaced peak geometry. No new assets, repo stays lean. Buildings untouched. */
import * as THREE from 'three';
import { SITE, roadSD } from './city.js?v=291';

const R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(20261229);

/* ---------- procedural textures ---------- */
function canvasTex(size, fn, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  fn(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.anisotropy = 16; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function noiseFill(g, s, base, cols, n, rMin, rMax) {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[(R() * cols.length) | 0];
    g.globalAlpha = 0.12 + R() * 0.3;
    const r = rMin + R() * (rMax - rMin);
    g.beginPath(); g.ellipse(R() * s, R() * s, r, r * (0.4 + R() * 0.8), R() * 3.2, 0, 6.3); g.fill();
  }
  g.globalAlpha = 1;
}
const grassTex = canvasTex(512, (g, s) => {
  noiseFill(g, s, '#3d7a34', ['#2f6628', '#4c8f3e', '#5da34a', '#356f2e', '#6db356'], 2600, 3, 16);
  g.strokeStyle = 'rgba(140,210,110,.5)'; g.lineWidth = 1;
  for (let i = 0; i < 5000; i++) { const x = R() * s, y = R() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 3, y - 2 - R() * 4); g.stroke(); }
}, 90, 90);
const rockTex = canvasTex(512, (g, s) => {
  noiseFill(g, s, '#6d7278', ['#565c63', '#7d838a', '#4b5158', '#8b9299', '#5f666e'], 1500, 6, 42);
  g.strokeStyle = 'rgba(30,34,40,.55)';
  for (let i = 0; i < 260; i++) { g.lineWidth = 0.6 + R() * 1.8; const x = R() * s, y = R() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 70, y + R() * 60); g.stroke(); }
}, 3, 3);
const snowTex = canvasTex(256, (g, s) => noiseFill(g, s, '#f4f8fc', ['#e6eef6', '#ffffff', '#d9e6f2'], 900, 4, 26), 2, 2);
const waterTex = canvasTex(256, (g, s) => {
  noiseFill(g, s, '#0e7d99', ['#0a6a86', '#1499b8', '#1db3cf', '#0d8aa8'], 700, 8, 40);
  g.strokeStyle = 'rgba(220,250,255,.65)';
  for (let i = 0; i < 420; i++) { g.lineWidth = 0.8 + R(); const x = R() * s, y = R() * s, l = 6 + R() * 26; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 2 - R() * 3, x + l, y); g.stroke(); }
}, 6, 6);
const fallTex = canvasTex(128, (g, s) => {
  g.clearRect(0, 0, s, s);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(235,250,255,${0.25 + R() * 0.6})`; g.lineWidth = 1 + R() * 3;
    const x = R() * s; g.beginPath(); g.moveTo(x, -10); g.lineTo(x + (R() - .5) * 8, s + 10); g.stroke();
  }
}, 1, 2);

function normalTex(size, strength, rx, ry) {
  const h = new Float32Array(size * size);
  for (let i = 0; i < h.length; i++) h[i] = R();
  for (let p = 0; p < 3; p++) { const o = Float32Array.from(h); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = (o[y * size + x] * 2 + o[y * size + (x + 1) % size] + o[y * size + (x + size - 1) % size] + o[((y + 1) % size) * size + x] + o[((y + size - 1) % size) * size + x]) / 6; }
  return canvasTex(size, (g, s2) => {
    const img = g.createImageData(s2, s2);
    for (let y = 0; y < s2; y++) for (let x = 0; x < s2; x++) {
      const dx = (h[y * s2 + (x + 1) % s2] - h[y * s2 + (x + s2 - 1) % s2]) * strength;
      const dy = (h[((y + 1) % s2) * s2 + x] - h[((y + s2 - 1) % s2) * s2 + x]) * strength;
      const inv = 1 / Math.hypot(dx, dy, 1), i = (y * s2 + x) * 4;
      img.data[i] = (-dx * inv * 0.5 + 0.5) * 255; img.data[i + 1] = (-dy * inv * 0.5 + 0.5) * 255; img.data[i + 2] = inv * 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, rx, ry);
}
const rockN = normalTex(256, 2.6, 3, 3), grassN = normalTex(256, 1.4, 90, 90);
/* alpha-cut pine branch: fractal branching needles drawn procedurally */
const branchTex = canvasTex(256, (g, s) => {
  g.clearRect(0, 0, s, s);
  const branch = (x, y, a, len, w, depth) => {
    if (!depth || len < 4) return;
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    g.strokeStyle = depth > 4 ? '#4a3826' : '#1e5631'; g.lineWidth = w;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    for (let i = 0; i < 7; i++) { const t = 0.25 + R() * 0.75, nx = x + (x2 - x) * t, ny = y + (y2 - y) * t;
      g.strokeStyle = `rgba(${30 + R() * 40},${95 + R() * 60},${45 + R() * 30},.95)`; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + (R() - .5) * 26, ny + 6 + R() * 16); g.stroke(); }
    branch(x2, y2, a - 0.42 - R() * 0.2, len * 0.72, w * 0.7, depth - 1);
    branch(x2, y2, a + 0.42 + R() * 0.2, len * 0.72, w * 0.7, depth - 1);
    branch(x2, y2, a + (R() - .5) * 0.2, len * 0.8, w * 0.75, depth - 1);
  };
  branch(128, 252, -Math.PI / 2, 74, 7, 6);
});
branchTex.wrapS = branchTex.wrapT = THREE.ClampToEdgeWrapping;
const cloudTex = canvasTex(256, (g, s) => {
  g.clearRect(0, 0, s, s);
  for (let i = 0; i < 46; i++) { const x = 40 + R() * 176, y = 95 + R() * 70, r = 18 + R() * 44;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); }
});
cloudTex.wrapS = cloudTex.wrapT = THREE.ClampToEdgeWrapping;

const M = {
  grass: new THREE.MeshStandardMaterial({ map: grassTex, normalMap: grassN, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 1 }),
  rock: new THREE.MeshStandardMaterial({ map: rockTex, normalMap: rockN, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.95, flatShading: true }),
  snow: new THREE.MeshStandardMaterial({ map: snowTex, roughness: 0.55, flatShading: true }),
  water: new THREE.ShaderMaterial({
    transparent: true, uniforms: { uT: { value: 0 }, uMap: { value: waterTex } },
    vertexShader: `uniform float uT; varying vec2 vUv; varying vec3 vW;
      void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position,1.0);
        wp.y += sin(wp.x*0.35 + uT*1.6) * cos(wp.z*0.3 + uT*1.25) * 0.09; /* wave shader */
        vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `uniform float uT; uniform sampler2D uMap; varying vec2 vUv; varying vec3 vW;
      float caustic(vec2 p, float t){ float c = 0.0; vec2 q = p;
        for(int i=0;i<3;i++){ q += vec2(sin(q.y*2.1+t), cos(q.x*1.9-t))*0.35; c += 0.33/abs(sin(q.x*2.4)+cos(q.y*2.2)); }
        return pow(clamp(c*0.32,0.0,1.0), 3.0); }
      void main(){
        vec2 flow = vUv*7.0 + vec2(uT*0.016, uT*0.011);
        vec2 flow2 = vUv*11.0 - vec2(uT*0.013, uT*0.019);
        vec3 base = mix(texture2D(uMap, flow).rgb, texture2D(uMap, flow2).rgb, 0.5); /* animated normals/flow */
        vec3 V = normalize(cameraPosition - vW);
        float fres = pow(1.0 - max(V.y, 0.0), 2.2);
        vec3 sky = vec3(0.62, 0.82, 0.95); /* planar-reflection tint */
        vec3 col = mix(base*vec3(0.55,1.05,1.12), sky, fres*0.72); /* refraction body + reflection */
        col += caustic(vW.xz*0.16, uT*0.7) * vec3(0.35,0.5,0.5);
        gl_FragColor = vec4(col, 0.93); }`
  }),
  fall: new THREE.MeshBasicMaterial({ map: fallTex, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }),
  pine: new THREE.MeshStandardMaterial({ color: 0x1e5631, roughness: 1, flatShading: true, emissive: 0x143d1e, emissiveIntensity: 0.35 }),
  pine2: new THREE.MeshStandardMaterial({ color: 0x2a6b3c, roughness: 1, flatShading: true, emissive: 0x1c4d26, emissiveIntensity: 0.35 }),
  trunk: new THREE.MeshStandardMaterial({ color: 0x5a4230, roughness: 1 }),
  asphalt: new THREE.MeshStandardMaterial({ color: 0x33373d, roughness: 0.95 }),
  paint: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  route: new THREE.MeshBasicMaterial({ color: 0xff6a1a }),
  concrete: new THREE.MeshStandardMaterial({ color: 0xb9bec4, roughness: 0.9 }),
};

function mesh(g, m, x = 0, y = 0, z = 0, ry = 0) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry;
  o.receiveShadow = true; return o;
}

/* displaced peak: high-segment cone, vertices pushed by ridged noise -> real mountain silhouette */
function peakGeo(r, h, seed) {
  const g = new THREE.ConeGeometry(r, h, 42, 9, false);
  const p = g.attributes.position, rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(seed);
  const ph = [rnd() * 9, rnd() * 9, rnd() * 9];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = (y + h / 2) / h, a = Math.atan2(z, x);
    const erosion = Math.pow(Math.abs(Math.sin(a * 9 + ph[0] + t * 2.2)), 3) * 0.13; /* erosion-noise gullies */
    const ridge = 1 + (Math.sin(a * 5 + ph[0]) * 0.16 + Math.sin(a * 11 + ph[1]) * 0.09 + Math.sin(a * 23 + ph[2]) * 0.045 - erosion) * (1 - t * 0.55);
    p.setX(i, x * ridge); p.setZ(i, z * ridge);
    if (t > 0.02 && t < 0.98) p.setY(i, y + Math.sin(a * 7 + ph[1]) * h * 0.02 * (1 - t));
  }
  g.computeVertexNormals(); return g;
}

export function buildNature(env) {
  const G = new THREE.Group(); const tickers = [];

  /* meadow ground far beyond the city slabs */
  const meadow = mesh(new THREE.CircleGeometry(1250, 72), M.grass, 0, -0.06, 0);
  meadow.rotation.x = -Math.PI / 2; G.add(meadow);

  /* ---------- snow mountain ring (all around, like the sample) ---------- */
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2 + R() * 0.07;
    const dist = 660 + R() * 300, h = 150 + R() * 190, r = 150 + R() * 130;
    const x = Math.cos(a) * dist, z = Math.sin(a) * dist;
    const rock = mesh(peakGeo(r, h, 1000 + i * 37), M.rock, x, h / 2 - 6, z, R() * 3);
    const capH = h * 0.42;
    const cap = mesh(peakGeo(r * 0.44, capH, 5000 + i * 53), M.snow, x, h - capH / 2 - 6, z, R() * 3);
    G.add(rock, cap);
  }
  /* nearer green foothills */
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + 0.12 + R() * 0.1;
    if (Math.abs(Math.sin(a)) < 0.14 || Math.abs(Math.cos(a)) < 0.14) continue; /* keep road exits open */
    const dist = 500 + R() * 110, h = 42 + R() * 55, r = 95 + R() * 80;
    G.add(mesh(peakGeo(r, h, 9000 + i * 71), new THREE.MeshStandardMaterial({ map: grassTex, color: 0x9db98a, roughness: 1, flatShading: true }), Math.cos(a) * dist, h / 2 - 4, Math.sin(a) * dist, R() * 3));
  }

  /* ---------- lake + waterfall cliff, north-west ---------- */
  const lake = mesh(new THREE.CircleGeometry(118, 56), M.water, -335, 0.35, -295);
  lake.rotation.x = -Math.PI / 2; lake.scale.set(1.25, 0.82, 1); G.add(lake);
  const shore = mesh(new THREE.RingGeometry(110, 130, 56), new THREE.MeshStandardMaterial({ color: 0xcbb98f, roughness: 1 }), -335, 0.22, -295);
  shore.rotation.x = -Math.PI / 2; shore.scale.set(1.25, 0.82, 1); G.add(shore);
  const cliff = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const w = 46 + R() * 30, h = 62 + R() * 46;
    const b = mesh(new THREE.BoxGeometry(w, h, 34 + R() * 20, 3, 4, 2), M.rock, -470 + i * 42, h / 2 - 4, -415 + Math.sin(i * 1.3) * 16, (R() - .5) * 0.35);
    b.castShadow = true; cliff.add(b);
    const capG = mesh(new THREE.ConeGeometry(w * 0.62, 20 + R() * 14, 7), M.pine, b.position.x, h + 4, b.position.z);
    cliff.add(capG);
  }
  G.add(cliff);
  const falls = [];
  for (const [fx, fw, fh] of [[-438, 17, 88], [-398, 11, 76], [-322, 8, 64], [-268, 6, 52]]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh, 1, 8), M.fall.clone());
    f.material.map = fallTex.clone(); f.material.map.needsUpdate = true;
    f.position.set(fx, fh / 2, -388 + Math.abs(fx + 360) * 0.06); f.rotation.x = 0.1;
    falls.push(f); G.add(f);
    const mist = mesh(new THREE.CircleGeometry(fw * 1.15, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }), fx, 0.8, -378);
    mist.rotation.x = -Math.PI / 2; G.add(mist);
  }
  tickers.push(t => { for (const f of falls) f.material.map.offset.y = -(t * 0.55 % 1); M.water.uniforms.uT.value = t; });

  /* ---------- river east + bridge over it ---------- */
  const riverPts = [];
  for (let z = -560; z <= 560; z += 40) riverPts.push(new THREE.Vector3(438 + Math.sin(z / 150) * 34, 0, z));
  const riverCurve = new THREE.CatmullRomCurve3(riverPts);
  const riverGeo = new THREE.TubeGeometry(riverCurve, 90, 30, 2, false);
  riverGeo.scale(1, 0.02, 1);
  const river = mesh(riverGeo, M.water, 0, 0.4, 0); G.add(river);
  const bridge = new THREE.Group();
  const deck = mesh(new THREE.BoxGeometry(120, 2.2, 15), M.concrete, 438, 4.4, 0); deck.castShadow = true;
  bridge.add(deck);
  for (const s of [-1, 1]) {
    bridge.add(mesh(new THREE.BoxGeometry(120, 1.1, 0.5), M.paint, 438, 6.1, s * 7.2));
    for (let x = -56; x <= 56; x += 8) bridge.add(mesh(new THREE.BoxGeometry(0.35, 1.6, 0.35), M.concrete, 438 + x, 5.5, s * 7.2));
  }
  for (const px of [398, 478]) bridge.add(mesh(new THREE.BoxGeometry(5, 5, 12), M.rock, px, 1.6, 0));
  /* ramps joining east road to bridge deck */
  for (const [rx, rz] of [[368, 0]]) {
    const ramp = mesh(new THREE.BoxGeometry(34, 0.5, 13), M.asphalt, rx, 2.1, rz);
    ramp.rotation.z = Math.atan2(4.4, 34); bridge.add(ramp);
  }
  G.add(bridge);

  /* ---------- forest: instanced pines, kept off roads / plots / water ---------- */
  const spots = [];
  let guard = 0;
  while (spots.length < 1500 && guard++ < 30000) {
    const a = R() * Math.PI * 2, d = 60 + Math.pow(R(), 0.72) * 560;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (roadSD(x, z) < 17) continue;
    if (Math.hypot((x + 335) / 1.25, (z + 295) / 0.82) < 132) continue;         /* lake */
    if (Math.abs(x - (438 + Math.sin(z / 150) * 34)) < 46) continue;             /* river */
    if (z < -370 && x > -540 && x < -180) continue;                              /* cliff */
    let ok = true;
    for (const s of SITE.STOPS) { const lx = s.lm ? s.lm.x : s.x, lz = s.lm ? s.lm.z : s.z; if (Math.hypot(x - lx, z - lz) < 52) { ok = false; break; } }
    if (Math.hypot(x, z + 98) < 62) continue;                                    /* studio */
    if (ok) spots.push([x, z, 0.75 + R() * 0.9, R() * 3.14]);
  }
  const trunkG = new THREE.CylinderGeometry(0.22, 0.34, 2.6, 6); trunkG.translate(0, 1.3, 0);
  const coneG = new THREE.ConeGeometry(2.5, 7.5, 9, 3); coneG.translate(0, 6.2, 0);
  const cone2G = new THREE.ConeGeometry(1.7, 5.2, 9, 3); cone2G.translate(0, 9.4, 0);
  const dummy = new THREE.Object3D();
  for (const [geo, mat] of [[trunkG, M.trunk], [coneG, M.pine], [cone2G, M.pine2]]) {
    const im = new THREE.InstancedMesh(geo, mat, spots.length);
    spots.forEach(([x, z, s, ry], i) => { dummy.position.set(x, 0, z); dummy.scale.setScalar(s); dummy.rotation.set(0, ry, 0); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
    im.castShadow = true; im.instanceMatrix.needsUpdate = true; G.add(im);
  }

  /* alpha-cut foliage: fractal-branch cross planes on every pine, wind sway in vertex shader */
  const folMat = new THREE.MeshStandardMaterial({ map: branchTex, alphaTest: 0.32, side: THREE.DoubleSide, roughness: 1, emissive: 0x143d1e, emissiveIntensity: 0.3 });
  folMat.onBeforeCompile = sh => { sh.uniforms.uT = folMat.userData.uT = { value: 0 };
    sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       vec4 ipos = instanceMatrix * vec4(0.0,0.0,0.0,1.0);
       float sway = sin(uT*1.7 + ipos.x*0.14 + ipos.z*0.11) * 0.16 * smoothstep(2.0, 11.0, position.y);
       transformed.x += sway; transformed.z += sway*0.6; /* wind simulation */`); };
  const folG = new THREE.PlaneGeometry(6.4, 11); folG.translate(0, 6.4, 0);
  for (const rot of [0, Math.PI / 2]) {
    const im = new THREE.InstancedMesh(folG, folMat, spots.length);
    spots.forEach(([x, z, s, ry], i) => { dummy.position.set(x, 0, z); dummy.scale.setScalar(s); dummy.rotation.set(0, ry + rot, 0); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
    im.instanceMatrix.needsUpdate = true; G.add(im);
  }
  tickers.push(t => { if (folMat.userData.uT) folMat.userData.uT.value = t; });

  /* volumetric clouds: soft sprite puffs drifting over the peaks */
  const clouds = new THREE.Group();
  for (let i = 0; i < 42; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.5 + R() * 0.35, depthWrite: false }));
    const a = R() * Math.PI * 2, d = 380 + R() * 620;
    sp.position.set(Math.cos(a) * d, 175 + R() * 130, Math.sin(a) * d);
    sp.scale.set(190 + R() * 230, 62 + R() * 60, 1); clouds.add(sp);
  }
  G.add(clouds);
  tickers.push(t => { clouds.rotation.y = t * 0.0045; });
  /* volumetric fog layers: mist sheets over lake, river and valley floor */
  const mistMat = new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide });
  for (const [x, y, z, w] of [[-335, 7, -295, 300], [-335, 13, -330, 380], [438, 6, -180, 260], [438, 9, 220, 300], [0, 10, -470, 700], [-520, 16, 120, 420], [520, 15, -60, 420]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.3), mistMat);
    m.position.set(x, y, z); m.rotation.x = -Math.PI / 2; m.rotation.z = R() * 3; G.add(m);
  }

  /* ---------- roundabout fountain pond (centre, like the sample) ---------- */
  const pond = mesh(new THREE.CircleGeometry(10.6, 44), M.water, 0, 0.32, 0);
  pond.rotation.x = -Math.PI / 2; G.add(pond);
  const rim = mesh(new THREE.TorusGeometry(10.8, 0.55, 8, 44), M.concrete, 0, 0.4, 0);
  rim.rotation.x = Math.PI / 2; G.add(rim);
  const jet = new THREE.Mesh(new THREE.ConeGeometry(1.5, 6.4, 18, 4, true),
    new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }));
  jet.position.y = 3.4; G.add(jet);
  const drops = new THREE.Points(
    (() => { const n = 260, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = R() * 6.28, r = R() * 3.4; pos.set([Math.cos(a) * r, 1 + R() * 5.6 * (1 - r / 4), Math.sin(a) * r], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); return g; })(),
    new THREE.PointsMaterial({ color: 0xeaf9ff, size: 0.32, transparent: true, opacity: 0.85 }));
  G.add(drops);
  tickers.push(t => { jet.scale.set(1 + Math.sin(t * 3.1) * 0.08, 1 + Math.sin(t * 4.3) * 0.06, 1 + Math.cos(t * 2.7) * 0.08); drops.rotation.y = t * 0.7; });

  /* ---------- parking section + numbered route marker at every stop ---------- */
  const numTex = n => canvasTex(128, (g, s) => {
    g.clearRect(0, 0, s, s); g.fillStyle = '#0b5fa5'; g.beginPath(); g.arc(64, 64, 56, 0, 6.3); g.fill();
    g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke();
    g.fillStyle = '#fff'; g.font = 'bold 58px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(n), 64, 67);
  });
  SITE.STOPS.forEach((s, i) => {
    /* parking pad beside the bay, white bay lines */
    const pad = new THREE.Group();
    const base = mesh(new THREE.BoxGeometry(26, 0.14, 11), M.asphalt, 0, 0.1, 0); pad.add(base);
    for (let k = -3; k <= 3; k++) pad.add(mesh(new THREE.BoxGeometry(0.28, 0.05, 9.6), M.paint, k * 3.6, 0.2, 0));
    pad.add(mesh(new THREE.BoxGeometry(25, 0.05, 0.28), M.paint, 0, 0.2, 5.1));
    const out = s.arm === 'W' ? [-1, 0] : s.arm === 'E' ? [1, 0] : s.arm === 'S' ? [0, 1] : [0, -1];
    const side = [out[1], -out[0]];
    pad.position.set(s.x + side[0] * 13.5, 0, s.z + side[1] * 13.5);
    pad.rotation.y = Math.atan2(out[0], out[1]) + Math.PI / 2;
    if (s.id !== 'studio' && !s.gate) G.add(pad);
    /* number badge on a pole at the bay */
    const pole = mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.6, 6), M.concrete, s.x + side[0] * 6.4, 2.3, s.z + side[1] * 6.4);
    const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: numTex(i + 1), transparent: true, depthWrite: false }));
    badge.scale.setScalar(3.4); badge.position.set(pole.position.x, 5.6, pole.position.z);
    G.add(pole, badge);
  });

  /* orange route chevrons along the roads between consecutive stops (one clear path) */
  const chev = new THREE.ConeGeometry(1.15, 2.6, 4); chev.rotateX(Math.PI / 2); chev.scale(1, 0.16, 1);
  const pts = [];
  for (let i = 0; i < SITE.STOPS.length - 1; i++) {
    const a = SITE.STOPS[i], b = SITE.STOPS[i + 1];
    /* route via roundabout when arms differ, straight when same arm */
    const way = a.arm === b.arm ? [[a.x, a.z], [b.x, b.z]] : [[a.x, a.z], [0, 0], [b.x, b.z]];
    for (let w = 0; w < way.length - 1; w++) {
      const [x1, z1] = way[w], [x2, z2] = way[w + 1], L = Math.hypot(x2 - x1, z2 - z1);
      for (let d = 14; d < L - 8; d += 17) pts.push([x1 + (x2 - x1) * d / L, z1 + (z2 - z1) * d / L, Math.atan2(x2 - x1, z2 - z1)]);
    }
  }
  const chevIM = new THREE.InstancedMesh(chev, M.route, pts.length);
  pts.forEach(([x, z, ry], i) => { dummy.position.set(x, 0.24, z); dummy.scale.setScalar(1); dummy.rotation.set(0, ry, 0); dummy.updateMatrix(); chevIM.setMatrixAt(i, dummy.matrix); });
  chevIM.instanceMatrix.needsUpdate = true; G.add(chevIM);

  env.scene.add(G);
  const t0 = performance.now();
  env.pre.push(() => { const t = (performance.now() - t0) / 1000; for (const f of tickers) f(t); });
  return G;
}
