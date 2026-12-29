/* Mind Curator World — v209 weather + wind dressing: rain (R key, clean:
   no toolbar), puddles and a wet reflective road while it rains, fog
   closing in with layered mist over the nature zone, a rainbow for a
   minute after, flags at the petrol pump and the park rippling in the
   wind, and animated caustics on the roundabout pool floor and the
   lake shallows. State machine is pure (js/weather-logic.js). */
import * as THREE from 'three';
import { createWeather, toggleRain, stepWeather, fogFactor, WEATHER_FEATURES } from './weather-logic.js?v=221roadclear1';
import { LAKE } from './nature-logic.js?v=221roadclear1';
export { WEATHER_FEATURES };

export function buildWeather(env, wetMats = []) {
  const tier = env.q ? env.q.tier : 1, low = tier === 0;
  const g = new THREE.Group(); env.scene.add(g);
  const w = createWeather();
  let seed = 20931; const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const fog0 = { near: env.scene.fog.near, far: env.scene.fog.far };
  const wet = wetMats.filter(Boolean).map((m) => ({ m, rough: m.roughness, envI: m.envMapIntensity }));

  /* ---------- rain: streaks in a box that rides with the camera ---------- */
  const rainN = low ? 900 : tier === 1 ? 1900 : 3000;
  const rainPos = new Float32Array(rainN * 6), drops = new Float32Array(rainN * 3);
  for (let i = 0; i < rainN; i++) { drops[i * 3] = (R() - 0.5) * 78; drops[i * 3 + 1] = R() * 38; drops[i * 3 + 2] = (R() - 0.5) * 78; }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0xc4d6e2, transparent: true, opacity: 0, depthWrite: false });
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false; rain.visible = false; rain.renderOrder = 8; g.add(rain);

  /* ---------- puddles: dark reflective discs on roads + footpaths ---------- */
  const puddleSpots = [];
  for (const arm of ['S', 'E', 'W']) for (let a = 42; a < 322; a += 17 + R() * 14) {
    const across = [3.1, -3.4, 5.1, -5.2, 7.6, -7.6][(R() * 6) | 0];
    const [x, z] = arm === 'S' ? [-across, a] : arm === 'E' ? [a, across] : [-a, -across];
    puddleSpots.push({ x: x + (R() - 0.5) * 1.6, z: z + (R() - 0.5) * 3,
      y: Math.abs(across) > 6.5 ? 0.166 : 0.016, rx: 0.9 + R() * 1.7, rz: 0.6 + R() * 1.1, ry: R() * 3 });
  }
  const puddleMat = new THREE.MeshStandardMaterial({ color: 0x141a20, roughness: 0.05, metalness: 0.55,
    envMapIntensity: 1.7, transparent: true, opacity: 0, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const puddles = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 26).rotateX(-Math.PI / 2), puddleMat, puddleSpots.length);
  puddles.renderOrder = 2; puddles.visible = false; g.add(puddles);
  const _d = new THREE.Object3D();
  function layPuddles(k) {
    puddleSpots.forEach((p, i) => { _d.position.set(p.x, p.y, p.z); _d.rotation.set(0, p.ry, 0);
      _d.scale.set(p.rx * k, 1, p.rz * k); _d.updateMatrix(); puddles.setMatrixAt(i, _d.matrix); });
    puddles.instanceMatrix.needsUpdate = true;
  }
  layPuddles(0.001);

  /* ---------- rainbow: gradient arc, follows the camera at distance ---------- */
  const rainbowMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    uniforms: { uA: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uA; varying vec2 vP;
      vec3 band(float t){ return clamp(vec3(abs(t * 6.0 - 3.0) - 1.0, 2.0 - abs(t * 6.0 - 2.0), 2.0 - abs(t * 6.0 - 4.0)), 0.0, 1.0); }
      void main(){ float r = length(vP); float t = clamp((r - 238.0) / 24.0, 0.0, 1.0);
        float ends = smoothstep(0.0, 60.0, vP.y) ;
        float a = uA * sin(t * 3.14159) * ends;
        gl_FragColor = vec4(band(1.0 - t), a * 0.5);
        #include <tonemapping_fragment>
        #include <colorspace_fragment> }`
  });
  const rainbow = new THREE.Mesh(new THREE.RingGeometry(238, 262, 72, 1, 0, Math.PI), rainbowMat);
  rainbow.frustumCulled = false; rainbow.renderOrder = 1; rainbow.visible = false; g.add(rainbow);

  /* ---------- volumetric fog, faked: layered mist sheets over the lake ---------- */
  const mistTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    for (let i = 0; i < 46; i++) { const gx = R() * 256, gy = R() * 256, r = 34 + R() * 80;
      const gr = x.createRadialGradient(gx, gy, 0, gx, gy, r);
      gr.addColorStop(0, 'rgba(226,232,238,0.16)'); gr.addColorStop(1, 'rgba(226,232,238,0)');
      x.fillStyle = gr; x.fillRect(gx - r, gy - r, r * 2, r * 2); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const mists = [];
  const mistN = low ? 4 : 8;
  for (let i = 0; i < mistN; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(150 + R() * 90, 80 + R() * 50),
      new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = R() * 3;
    m.position.set(LAKE.x + (R() - 0.5) * 90, 1.1 + i * 0.55, LAKE.z - 20 + (R() - 0.5) * 130);
    m.renderOrder = 6; m.visible = false; g.add(m);
    mists.push({ m, x: m.position.x, ph: R() * 9 });
  }

  /* ---------- flags: petrol pump + park, cloth rippling in the wind ---------- */
  const flags = [];
  function flag(x, y, z, color, h = 6) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, h, 10),
      new THREE.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.35, metalness: 1 }));
    pole.position.set(x, y + h / 2, z); pole.castShadow = true; g.add(pole);
    const geo = new THREE.PlaneGeometry(1.75, 1.05, 14, 6); geo.translate(0.875, 0, 0);
    const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.85,
      side: THREE.DoubleSide, envMapIntensity: 0.45 }));
    cloth.position.set(x, y + h - 0.62, z); cloth.castShadow = true; g.add(cloth);
    flags.push({ cloth, x, z, base: geo.attributes.position.array.slice(), ph: R() * 9 });
  }
  flag(186.4, 0.15, 12.6, 0xe86a17); flag(197.6, 0.15, 12.6, 0x177e7a);      /* petrol pump forecourt */
  flag(-44.5, 0.29, -33.2, 0x2e7a4a, 5.2); flag(-13.5, 0.29, -33.2, 0xf2f0ea, 5.2);   /* park corners */

  /* ---------- caustics: animated light pattern on pool floor + lake shore ---------- */
  const causticTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 340; i++) { const gx = R() * 256, gy = R() * 256, r = 6 + R() * 22;
      x.strokeStyle = 'rgba(170,230,240,' + (0.1 + R() * 0.3) + ')'; x.lineWidth = 1 + R() * 1.6;
      x.beginPath(); x.arc(gx, gy, r, R() * 6.3, R() * 3 + 1.2); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const caustics = [];
  function caustic(geo, x, y, z, rep, op) {
    const tex = causticTex.clone(); tex.needsUpdate = true; tex.repeat.set(rep, rep);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: op,
      blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 4; g.add(m);
    caustics.push({ tex, sp: 0.014 + R() * 0.012 });
    return m;
  }
  caustic(new THREE.CircleGeometry(7.4, 56), 0, 0.375, 0, 3, 0.34);                    /* roundabout pool floor */
  caustic(new THREE.RingGeometry(45, 54.6, 96), LAKE.x, LAKE.waterY - 0.025, LAKE.z, 9, 0.3);   /* lake shallows */

  let t = 0, puddleK = -1;
  function tick(dt, who) {
    t += dt; stepWeather(w, dt);
    const fog = fogFactor(w), cam = env.camera;
    /* fog closes in (linear fog here: near/far pulled in, daynight owns colour) */
    env.scene.fog.near = fog0.near + (52 - fog0.near) * fog;
    env.scene.fog.far = fog0.far + (500 - fog0.far) * fog;
    /* wet road: darker sheen, sharper sky reflection */
    for (const e of wet) { e.m.roughness = e.rough + (0.34 - e.rough) * w.wet;
      e.m.envMapIntensity = e.envI + (1.05 - e.envI) * w.wet; }
    /* rain streaks round the camera */
    rain.visible = w.rain > 0.02;
    if (rain.visible) {
      rainMat.opacity = 0.42 * w.rain;
      rain.position.set(cam.position.x, Math.max(0, cam.position.y - 3), cam.position.z);
      const fall = 23 * dt, drift = 2.4 * dt;
      for (let i = 0; i < rainN; i++) {
        let y = drops[i * 3 + 1] - fall; if (y < 0) y += 38;
        let x = drops[i * 3] + drift; if (x > 39) x -= 78;
        drops[i * 3] = x; drops[i * 3 + 1] = y;
        const z = drops[i * 3 + 2];
        rainPos.set([x, y, z, x - 0.06, y + 0.55, z], i * 6);
      }
      rainGeo.attributes.position.needsUpdate = true;
    }
    /* puddles grow with the wet, shrink as it dries */
    puddles.visible = w.wet > 0.04;
    if (puddles.visible) { puddleMat.opacity = 0.88 * Math.min(1, w.wet * 1.6);
      const k = 0.35 + 0.65 * w.wet;
      if (Math.abs(k - puddleK) > 0.02) { layPuddles(k); puddleK = k; } }
    /* rainbow stands off to the north-west, following the viewer */
    rainbow.visible = w.rainbow > 0.01;
    if (rainbow.visible) { rainbowMat.uniforms.uA.value = w.rainbow;
      rainbow.position.set(cam.position.x - 190, 0, cam.position.z - 330);
      rainbow.rotation.y = 0.5; }
    /* mist sheets over the nature zone */
    for (const ms of mists) { ms.m.visible = fog > 0.06;
      if (ms.m.visible) { ms.m.material.opacity = fog * 0.5;
        ms.m.position.x = ms.x + Math.sin(t * 0.05 + ms.ph) * 7; } }
    /* flags ripple (stronger while it rains: the wind picks up) */
    const windAmp = 0.075 + w.rain * 0.09, windHz = 6.5 + w.rain * 4;
    for (const f of flags) {
      if (who && Math.hypot(who.x - f.x, who.z - f.z) > 130) continue; /* v220: no per-frame normals far away */
      const p = f.cloth.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const bx = f.base[i * 3], by = f.base[i * 3 + 1], u = bx / 1.75;
        p.setZ(i, Math.sin(bx * 3.4 - t * windHz + f.ph + by * 1.4) * windAmp * u);
        p.setY(i, by - u * u * 0.07 + Math.sin(bx * 2.2 - t * windHz * 0.8 + f.ph) * 0.03 * u);
      }
      p.needsUpdate = true; f.cloth.geometry.computeVertexNormals();
      f.cloth.rotation.y = -0.5 + Math.sin(t * 0.23 + f.ph) * 0.35;
    }
    /* caustics crawl */
    for (const c of caustics) { c.tex.offset.x += dt * c.sp; c.tex.offset.y += dt * c.sp * 0.7; }
  }
  tick(0.016);
  return { group: g, tick, state: w, features: WEATHER_FEATURES,
    toggle() { return toggleRain(w); } };
}
