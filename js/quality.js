/* Mind Curator World — v273 texture calm (v271 proof: TV-static speckle everywhere). Root cause was
   high-frequency grain at world-scale UVs plus a normal-scale boost; now low-frequency variation only,
   small normal scales, and materials that already carry a photo map are left alone.
   Code-only, no downloads: IBL/PBR/normal/AO/tone-mapping grade of the materials already
   in the world, procedural textures, a displaced sett ring, instanced alpha-cut grass,
   leaf translucency (subsurface fake), planar reflection + animated normals on the
   roundabout pool, ground mist (volumetric fog, subtle), emissive lift for bloom, and
   a photo-mode depth-of-field fake on the high tier. Expensive parts are tier-gated and
   the reflection switches itself off if frames run slow. No new buildings, cars or trees. */
import * as THREE from 'three';
import { merge } from './env.js?v=284';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const vnoise = (x, y) => { const h = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return h(i, j) * (1 - sx) * (1 - sy) + h(i + 1, j) * sx * (1 - sy) + h(i, j + 1) * (1 - sx) * sy + h(i + 1, j + 1) * sx * sy; };

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function applyQuality(env, q) {
  const scene = env.scene, tier = q.tier, stats = { graded: 0, leafSSS: 0, grass: 0, reflection: false, dof: false };
  const root = new THREE.Group(); root.name = 'quality-v269'; scene.add(root);
  const noReflect = [], uTime = { value: 0 }, uSunView = { value: new THREE.Vector3(0, 1, 0) };

  /* ---- v271 every texture: procedural PBR sets (canvas colour-free: normal via Sobel
     from a height field + roughness variation) for every flat-colour material in the world.
     Colour is never touched, so concept colours, Sample D screens and signs stay exact;
     screens/signs/LED (emissiveMap), transparent and alpha-cut materials are skipped. ---- */
  const heightNor = (w, h, height, strength, rx, ry) => canvasTex(w, h, (g) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4;
      const dx = height((x + 1) % w, y) - height((x + w - 1) % w, y);
      const dy = height(x, (y + 1) % h) - height(x, (y + h - 1) % h);
      const inv = 1 / Math.hypot(dx * strength, dy * strength, 1);
      img.data[i] = (-dx * strength * inv * 0.5 + 0.5) * 255;
      img.data[i + 1] = (dy * strength * inv * 0.5 + 0.5) * 255;
      img.data[i + 2] = inv * 255; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0); }, false);
  const grainH = (seed, scale, amp) => (x, y) => vnoise(x / scale + seed, y / scale + seed * 2) * amp
    + vnoise(x / (scale * 0.37) + seed * 5, y / (scale * 0.37)) * amp * 0.3;   /* low frequency only: no speckle */
  const roughTex = (seed, base, spread) => { const t = canvasTex(256, 256, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4;
        const v = Math.max(8, Math.min(255, base + (vnoise(x / 42 + seed, y / 42) - 0.5) * spread
          + (vnoise(x / 15, y / 15 + seed) - 0.5) * spread * 0.35));
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
      g.putImageData(img, 0, 0); }, false); return t; };
  const PBR_SETS = {
    /* brushed metal: long horizontal streaks */
    metal: { nor: heightNor(256, 256, (x, y) => vnoise(x / 110, y / 9) * 0.4 + vnoise(x / 34, y / 18) * 0.3 + vnoise(x / 60, y / 60) * 0.35, 0.9), /* v278 worn metal PBR */
      rough: roughTex(11, 118, 72), ns: 0.16 },
    /* cast concrete / plaster: fine aggregate + slow undulation */
    stone: { nor: heightNor(256, 256, grainH(23, 46, 0.75), 1.0), rough: roughTex(29, 214, 44), ns: 0.2 }, /* v278 rock PBR */
    /* asphalt / dark matte: coarse aggregate */
    dark: { nor: heightNor(256, 256, grainH(37, 38, 0.55), 0.9), rough: roughTex(41, 224, 20), ns: 0.18 },
    /* soil / bark / wood-brown: fibrous vertical grain */
    fibre: { nor: heightNor(256, 256, (x, y) => vnoise(x / 14, y / 60) * 0.5 + vnoise(x / 30, y / 90) * 0.25, 0.9),
      rough: roughTex(53, 232, 18), ns: 0.18 },
    /* painted / coloured matte: orange-peel */
    paint: { nor: heightNor(256, 256, grainH(67, 52, 0.3), 0.6), rough: roughTex(71, 150, 28), ns: 0.1 },
  };
  for (const set of Object.values(PBR_SETS)) for (const t of [set.nor, set.rough]) {
    t.repeat.set(1, 1); t.anisotropy = env.aniso; }
  stats.textured = 0;
  const classify = (m) => {
    const c = m.color, lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    if (m.metalness >= 0.55) return 'metal';
    if (c.g > c.r * 1.12 && c.g > c.b * 1.1) return 'fibre';                    /* greens: turf/planting */
    if (c.r > c.b * 1.35 && lum < 0.42) return 'fibre';                          /* browns: soil/timber */
    if (lum < 0.09) return 'dark';
    if (lum > 0.55 && m.roughness >= 0.55) return 'stone';
    return 'paint';
  };

  /* ---- material grade: image-based lighting balance, PBR, normal maps, emissive + bloom ---- */
  const seen = new Set();
  scene.traverse((o) => {
    for (const m of [].concat(o.material || [])) {
      if (!m || seen.has(m) || !(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial)) continue;
      seen.add(m); stats.graded++;
      for (const t of [m.map, m.normalMap, m.roughnessMap, m.aoMap]) if (t) t.anisotropy = env.aniso;
      if (!m.map && !m.emissiveMap && !m.transparent && !(m.alphaTest > 0) && m.roughness >= 0.28 && m.color) {   /* photo-mapped surfaces keep their own texture */
        const set = PBR_SETS[classify(m)];
        if (!m.normalMap) { m.normalMap = set.nor; m.normalScale = new THREE.Vector2(set.ns, set.ns); stats.textured++; }
        if (!m.roughnessMap && !m.map) { m.roughnessMap = set.rough; m.needsUpdate = true; }
      }
      if (m.metalness >= 0.85 && m.roughness <= 0.12) m.envMapIntensity = Math.min(1.7, Math.max(m.envMapIntensity, 1.35));       /* glass/metal drink the sky */
      else if (m.roughness >= 0.85 && m.metalness < 0.2) m.envMapIntensity = Math.min(m.envMapIntensity, 0.62);                    /* matte stone/wood stop washing out */
      if (m.normalMap && m.normalScale) m.normalScale.clampScalar(0, 0.85);                                                            /* cap only: v271 boost made static */
      if (m.emissive && m.emissiveIntensity >= 0.9 && m.emissive.getHex() !== 0) m.emissiveIntensity = Math.min(1.6, m.emissiveIntensity); /* no emissive lift: arrows/signs glowed */
      /* subsurface scattering, faked cheap: sun through the leaves lights the shaded side warm */
      if (m.alphaTest > 0 && m.vertexColors && m.map) {
        const base = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
        m.onBeforeCompile = (sh, r) => { if (base) base(sh, r); sh.uniforms.uSunView = uSunView;
          sh.fragmentShader = 'uniform vec3 uSunView;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
            '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.92, 0.62) * pow(clamp(-dot(normal, uSunView), 0.0, 1.0), 2.0) * 0.34;'); };
        m.customProgramCacheKey = () => key + '-mcw-leaf-sss'; m.needsUpdate = true; stats.leafSSS++;
      }
    }
  });

  /* ---- ambient occlusion where GTAO cannot go: soft contact shading along kerbs + roundabout ---- */
  const aoTex = canvasTex(64, 8, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, 'rgba(0,0,0,0.62)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false);
  const aoMat = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, toneMapped: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, opacity: 0.5 });
  const aoStrip = (x, z, len, rotY, flip) => {
    const geo = new THREE.PlaneGeometry(1.15, len); geo.rotateX(-Math.PI / 2);
    if (flip) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }
    const m = new THREE.Mesh(geo, aoMat); m.position.set(x, 0.162, z); m.rotation.y = rotY;
    m.renderOrder = 2; m.userData.ghost = true; root.add(m); noReflect.push(m); return m;
  };
  for (const s of [-1, 1]) {
    aoStrip(s * 7.05, 71, 96, 0, s < 0);          /* south arm kerbs */
    aoStrip(s * 7.05, -39, 32, 0, s < 0);         /* Studio approach kerbs */
    aoStrip(71, s * 7.05, 96, Math.PI / 2, s > 0);  /* east arm */
    aoStrip(-71, s * 7.05, 96, Math.PI / 2, s < 0); /* west arm */
  }
  { const ringTex = canvasTex(256, 256, (g, w) => { const gr = g.createRadialGradient(128, 128, 100, 128, 128, 128);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.82, 'rgba(0,0,0,0)'); gr.addColorStop(0.9, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, w); }, false);
    const geo = new THREE.RingGeometry(11.7, 13.4, 96); geo.rotateX(-Math.PI / 2);
    const uv = geo.attributes.uv, pos = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 26.8 + 0.5, pos.getZ(i) / 26.8 + 0.5);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false,
      toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, opacity: 0.9 }));
    m.position.y = 0.014; m.renderOrder = 2; m.userData.ghost = true; root.add(m); noReflect.push(m); }

  /* ---- displacement + procedural textures: a sett ring around the pool, stones never level ---- */
  const stoneTex = canvasTex(256, 256, (g, w, h) => { const R = rnd(269);
    g.fillStyle = '#6d6a63'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { const v = 92 + R() * 26; g.fillStyle = `rgb(${v},${v * 0.98 | 0},${v * 0.94 | 0})`; g.fillRect(R() * w, R() * h, 2.4, 2.4); }
    g.strokeStyle = 'rgba(52,50,46,0.4)'; g.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } });
  const stoneNor = canvasTex(256, 256, (g, w, h) => { const img = g.createImageData(w, h);
    const height = (x, y) => { const jx = Math.min(x % 64, 64 - x % 64), jy = Math.min(y % 64, 64 - y % 64);
      return Math.min(1, Math.min(jx, jy) / 7) * 0.75 + vnoise(x / 9, y / 9) * 0.25; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4;
      const dx = height((x + 1) % w, y) - height((x + w - 1) % w, y), dy = height(x, (y + 1) % h) - height(x, (y + h - 1) % h);
      const inv = 1 / Math.hypot(dx * 2.2, dy * 2.2, 1);
      img.data[i] = (-dx * 2.2 * inv * 0.5 + 0.5) * 255; img.data[i + 1] = (dy * 2.2 * inv * 0.5 + 0.5) * 255; img.data[i + 2] = inv * 255; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0); }, false);
  { const segA = 160, segR = 5, r0 = 8.15, r1 = 11.55, pos = [], uvA = [], col = [], idx = [];
    for (let j = 0; j <= segR; j++) for (let i = 0; i <= segA; i++) {
      const a = i / segA * Math.PI * 2, r = r0 + (r1 - r0) * j / segR;
      const edge = Math.sin(Math.PI * j / segR), lift = (vnoise(Math.cos(a) * 9 + 20, Math.sin(a) * 9 + j * 2.7) - 0.5) * 0.055 * edge;
      pos.push(Math.cos(a) * r, 0.23 + lift, Math.sin(a) * r);
      uvA.push(i / segA * 42, j / segR * 2.8);
      const t = 0.86 + vnoise(i * 0.7, j * 3.1) * 0.26; col.push(t, t * 0.99, t * 0.96);
    }
    for (let j = 0; j < segR; j++) for (let i = 0; i < segA; i++) { const a = j * (segA + 1) + i, b = a + segA + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvA, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: stoneTex, normalMap: stoneNor,
      normalScale: new THREE.Vector2(0.35, 0.35), vertexColors: true, roughness: 0.92, metalness: 0, envMapIntensity: 0.45 }));
    m.receiveShadow = true; root.add(m); }

  stats.grass = 0; /* v275: instanced grass removed entirely — confetti; clean lawn texture reads better */

  /* ---- volumetric fog, subtle: ground mist that only shows when the sun is low ---- */
  const mistTex = canvasTex(256, 256, (g, w, h) => { const R = rnd(55); g.clearRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { const x = w / 2 + (R() - 0.5) * w * 0.62, y = h / 2 + (R() - 0.5) * h * 0.62, r = 26 + R() * 62;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(232,238,244,0.16)'); gr.addColorStop(1, 'rgba(232,238,244,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }, false);
  const mists = [];
  for (const [x, z, s] of [[-29, -42, 34], [52, -38, 26], [-34, 48, 38], [36, 62, 42], [-62, 84, 44], [64, -72, 36], [-70, -66, 30], [18, 96, 40]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 0.72),
      new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, depthWrite: false, opacity: 0, fog: false }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = x * 0.37; m.position.set(x, 0.85, z);
    m.renderOrder = 4; m.userData.ghost = true; root.add(m); mists.push(m); noReflect.push(m);
  }

  /* ---- pool water v275: bright sky-reflective animated water, fresnel sky gradient +
     moving ripple normals + sun glint. Planar RT removed: it read as mottled camouflage. ---- */
  let pool = null;
  scene.traverse((o) => { if (!pool && o.isMesh && o.geometry && o.geometry.type === 'CircleGeometry' &&
    Math.abs(o.geometry.parameters.radius - 7.55) < 0.01 && Math.abs(o.position.y - 0.36) < 0.01 &&
    Math.hypot(o.position.x, o.position.z) < 0.1) pool = o; });
  let reflect = null;
  if (pool) {
    /* v278 wave-shader sea, adapted to the pool: displaced disc, Gerstner-ish ripple
       normals, fresnel sky reflection, sun glint, foam rim. Snow: not-fit, no snow in scene. */
    pool.geometry.dispose();
    const seg = tier === 0 ? 28 : tier === 1 ? 44 : 72; pool.geometry = new THREE.PlaneGeometry(15.2, 15.2, seg, seg); /* v279 pool by tier */
    const uniforms = { uTime, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uDay: { value: 1 }, uDirect: { value: 0 } };
    pool.material = new THREE.ShaderMaterial({ uniforms, transparent: true,
      vertexShader: `uniform float uTime; varying vec3 vW; varying vec2 vP;
        float waveH(vec2 p, float t){ return sin(p.x*1.7+t*1.5)*0.018 + sin(p.y*2.3-t*1.2)*0.014 + sin((p.x+p.y)*3.1+t*2.0)*0.008; }
        void main(){ vec3 pos = position; vP = position.xy;
          pos.z += waveH(position.xy, uTime);
          vec4 wp = modelMatrix * vec4(pos, 1.0); vW = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `uniform float uTime, uDay, uDirect; uniform vec3 uSunDir; varying vec3 vW; varying vec2 vP;
        vec2 ripple(vec2 p, float t){
          float a = sin(p.x*2.2+t*1.4)+sin(p.y*1.9-t*1.1)+sin((p.x+p.y)*1.5+t*0.8)+sin(p.x*4.4-t*1.9)*0.35; /* v283 finer cells read as mosaic tiles */
          float b = cos(p.x*2.0-t*1.0)+cos(p.y*2.5+t*1.3)+cos((p.x-p.y)*1.3-t*0.7)+cos(p.y*4.0+t*1.6)*0.35;
          return vec2(a,b)/3.5; }
        void main(){
          float r = length(vP); if (r > 7.55) discard;
          vec2 rip = ripple(vW.xz, uTime);
          vec3 viewDir = normalize(cameraPosition - vW);
          vec3 n = normalize(vec3(rip.x*0.85, 1.0, rip.y*0.85)); /* v280 ripple reads top-down too */
          float fres = pow(1.0 - max(dot(viewDir, n), 0.0), 3.0);
          vec3 deep = mix(vec3(0.01,0.03,0.05), vec3(0.02,0.24,0.42), uDay); /* v284 brighter midday aerial, not dark navy */ /* v280 darker depth, not pale disc */
          vec3 sky = mix(vec3(0.05,0.07,0.12), vec3(0.55,0.74,0.90), uDay);
          vec3 col = mix(deep, sky, 0.30 + 0.55*fres);
          col += sky * (0.22 + 0.55*max(rip.x*rip.y,0.0)) * smoothstep(0.15,0.85,abs(rip.x)+abs(rip.y)) * uDay;
          col *= 0.78 + 0.42*smoothstep(-0.8,1.0,rip.x-rip.y); col += vec3(0.75,0.88,0.95)*pow(max(rip.x,0.0),3.0)*0.18*uDay; /* v283 softer bands, still readable */
          float glint = pow(max(dot(reflect(-uSunDir, n), viewDir), 0.0), 90.0);
          col += vec3(1.0,0.92,0.78) * glint * 3.2 * uDay;
          float foam = smoothstep(7.05, 7.5, r) * (0.35 + 0.3*sin(r*14.0 - uTime*2.2));
          col = mix(col, vec3(0.85,0.92,0.95), foam * uDay);
          if (uDirect > 0.5) { col = col/(col+0.6)*1.35; col = pow(col, vec3(0.4545)); }
          gl_FragColor = vec4(col, 0.96); }` });
    pool.userData.ghost = true;
    reflect = { uniforms };
  }

  /* ---- depth of field, photo mode + high tier only (own tilt-shift fake; vendor has no BokehPass) ---- */
  let dof = null;
  if (tier === 2 && env.composer) {
    dof = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uOn: { value: 0 }, uAspect: { value: innerWidth / innerHeight } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float uOn, uAspect; varying vec2 vUv;
        void main() { float band = smoothstep(0.16, 0.5, abs(vUv.y - 0.52)) * uOn;
          vec2 r = vec2(0.0045 / uAspect, 0.0045) * band; vec3 c = texture2D(tDiffuse, vUv).rgb * 0.24;
          c += texture2D(tDiffuse, vUv + vec2(r.x, 0.0)).rgb * 0.12; c += texture2D(tDiffuse, vUv - vec2(r.x, 0.0)).rgb * 0.12;
          c += texture2D(tDiffuse, vUv + vec2(0.0, r.y)).rgb * 0.12; c += texture2D(tDiffuse, vUv - vec2(0.0, r.y)).rgb * 0.12;
          c += texture2D(tDiffuse, vUv + r * 0.72).rgb * 0.07; c += texture2D(tDiffuse, vUv - r * 0.72).rgb * 0.07;
          c += texture2D(tDiffuse, vUv + vec2(r.x, -r.y) * 0.72).rgb * 0.07; c += texture2D(tDiffuse, vUv + vec2(-r.x, r.y) * 0.72).rgb * 0.07;
          gl_FragColor = vec4(c, 1.0); }` });
    env.composer.insertPass(dof, env.composer.passes.length - 1);   /* before OutputPass: still linear, tone mapping after */
    stats.dof = true;
  }

  /* ---- per-frame: clocks, sun for the leaves, mist, reflection, photo DOF ---- */
  const _dir = new THREE.Vector3(), _tgt = new THREE.Vector3(), _up = new THREE.Vector3(), _nm = new THREE.Matrix3();
  env.pre.push((camera) => {
    const now = performance.now(); uTime.value = now / 1000;
    _dir.copy(env.sun.position).sub(env.sun.target.position).normalize();          /* toward the sun, world */
    _nm.getNormalMatrix(camera.matrixWorldInverse);
    uSunView.value.copy(_dir).applyMatrix3(_nm).normalize();
    const elev = _dir.y, mistK = THREE.MathUtils.clamp(1 - Math.abs(elev - 0.02) / 0.16, 0, 1);
    for (const m of mists) { m.material.opacity = mistK * (tier === 0 ? 0.08 : 0.13);
      m.position.x += Math.sin(now / 9000 + m.position.z) * 0.0016; }
    if (dof) { const want = document.body.classList.contains('photo') ? 1 : 0;
      dof.uniforms.uOn.value += (want - dof.uniforms.uOn.value) * 0.12;
      dof.uniforms.uAspect.value = innerWidth / innerHeight; dof.enabled = dof.uniforms.uOn.value > 0.01; }
    if (!reflect) return;
    reflect.uniforms.uSunDir.value.copy(_dir);
    reflect.uniforms.uDay.value = THREE.MathUtils.clamp(elev * 3 + 0.35, 0.1, 1);
    reflect.uniforms.uDirect.value = env.composer ? 0 : 1;
  });
  stats.pool = !!pool;
  return stats;
}
