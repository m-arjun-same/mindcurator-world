/* Mind Curator World — renderer, sky, light and materials. Written new for this project.
   Physically based throughout: an HDRI lights the scene and feeds reflections, a sun light matched to the
   HDRI casts soft shadows, and the image is graded with filmic tone mapping. */
import * as THREE from 'three';
import AVG from './texavg.js?v=286';
import { gpuTier } from './shell-logic.js?v=286';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const V = '?v=286'; /* asset pin: sky/textures unchanged, do not re-download every version */

/* Three quality tiers. Every tier is antialiased and filtered; the higher ones add resolution and depth shading. */
export function pickQuality() {
  const qs = new URLSearchParams(location.search), force = qs.get('q');
  const c = document.createElement('canvas'), gl = c.getContext('webgl2');
  if (!gl) return null;
  let name = ''; const ext = gl.getExtension('WEBGL_debug_renderer_info');
  if (ext) name = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '';
  const soft = /swiftshader|llvmpipe|software|basic render/i.test(name);
  const mobile = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  let tier = gpuTier(name, { mobile, mem, cores });   /* v193: was cores>=6 => ultra, so integrated-graphics laptops lagged while phones ran well */
  if (force && { low: 0, mid: 1, high: 2 }[force] != null) tier = { low: 0, mid: 1, high: 2 }[force];
  const dpr = window.devicePixelRatio || 1;
  const q = { tier, soft, mobile, lock: !!force, gpu: name, maxAniso: gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096 ? 16 : 4 };
  Object.assign(q, tierValues(tier, { soft, mobile, dpr })); if (mobile) q.aniso = Math.min(q.aniso, 8); return q;
}
function tierValues(tier, o) {
  const dpr = o.dpr;
  if (tier === 2) return { name: 'high', dpr: Math.min(dpr, 1.25), shadow: 2048, span: 80 /* v281 tight shadow camera: grounding shadows readable */, composer: true, ao: true, sky: '4k', aniso: 8 }; /* v278 q=high lag: capped DPR/shadow/aniso */
  if (tier === 1) return { name: 'mid', dpr: Math.min(dpr, 1.25), shadow: 2048, span: 62 /* v282 */, composer: false, ao: false, sky: '2k', aniso: 8 }; /* v279: mid = direct render, no composer/bloom/grade (ACES only) */
  return { name: 'low', dpr: o.soft ? 0.85 : Math.min(dpr, 1.25), shadow: 1024, span: 52 /* v282 wider, aim near car */, composer: false, ao: false, sky: '2k', aniso: 4 }; /* v279 cheap default */
}

export async function createEnv(canvas, q, manager) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
  renderer.setPixelRatio(q.dpr);
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.99;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const aniso = Math.min(q.aniso, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.25, 2600);
  const HAZE = new THREE.Color(0xa8b6c4);
  scene.fog = new THREE.Fog(HAZE, 190, 1250); /* v278 atmospheric scattering haze */

  /* ---- sky: the HDR lights the scene, the sharp 4k picture of the same sky is what you see ---- */
  const hdr = await new HDRLoader(manager).loadAsync('assets/sky_env.hdr' + V);
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  groundBounce(hdr);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromEquirectangular(hdr).texture;
  scene.environmentIntensity = 0.52; /* v281 shadow contrast: env was washing cast shadows out */ /* v280 shadow contrast, no composer cost */
  const sunDir = findSun(hdr);
  hdr.dispose(); pm.dispose();
  const bg = await new THREE.TextureLoader(manager).loadAsync('assets/sky_' + q.sky + '.jpg' + V);
  bg.mapping = THREE.EquirectangularReflectionMapping; bg.colorSpace = THREE.SRGBColorSpace; bg.anisotropy = aniso;
  bg.minFilter = THREE.LinearFilter; bg.generateMipmaps = false;
  scene.background = bg; scene.backgroundIntensity = 1.02;

  /* ---- sun: direction read from the HDR so cast shadows agree with the lighting ---- */
  const sun = new THREE.DirectionalLight(0xfff1dc, 3.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(q.shadow, q.shadow);
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 900; /* v282 */
  sc.left = -q.span; sc.right = q.span; sc.top = q.span; sc.bottom = -q.span; sc.updateProjectionMatrix();
  sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.03 + (q.span * 2 / q.shadow) * 0.55; sun.shadow.radius = 2; /* v281 normalBias was pushing shadows off small props */
  scene.add(sun, sun.target);
  const texel = q.span * 2 / q.shadow;
  const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  function aimSun(x, z) { /* snapped to shadow texels so the shadow edge does not crawl; the basis follows the sun as it crosses the sky */
    _r.crossVectors(_up, sunDir).normalize(); _u.crossVectors(sunDir, _r).normalize();
    _f.set(x, 0, z); const a = Math.round(_f.dot(_r) / texel) * texel, b = Math.round(_f.dot(_u) / texel) * texel;
    sun.target.position.copy(_r).multiplyScalar(a).addScaledVector(_u, b);
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 380);
  }
  aimSun(0, 0);

  /* ---- image pipeline ---- */
  let composer = null, aoPass = null, gradePass = null, bloomPass = null; const _camPrev = new THREE.Vector3(), _camDelta = new THREE.Vector3(); let blurK = 0;
  function buildComposer() {
    const rt = new THREE.WebGLRenderTarget(innerWidth * q.dpr, innerHeight * q.dpr, { type: THREE.HalfFloatType, samples: q.soft ? 0 : 2 });
    composer = new EffectComposer(renderer, rt);
    composer.setPixelRatio(q.dpr); composer.setSize(innerWidth, innerHeight);
    composer.addPass(new RenderPass(scene, camera));
    if (q.ao) {
      aoPass = new GTAOPass(scene, camera, innerWidth, innerHeight);
      aoPass.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: 8, distanceFallOff: 1, screenSpaceRadius: false });
      aoPass.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, radiusExponent: 2, rings: 2, samples: 8 });
      /* cut-out foliage stays out of the occlusion pass: there a leaf card is a whole square, and it came out as black squares in the crowns */
      { const ov = aoPass._overrideVisibility.bind(aoPass); aoPass._overrideVisibility = function () { ov(); const cache = this._visibilityCache;
          this.scene.traverse((o) => { if (o.visible && (o.userData.ghost || o.isSprite || o.material && (o.material.alphaTest > 0 || o.material.transparent && o.material.depthWrite === false))) /* v278: sky dome/clouds in GTAO = black sky shards */ {   /* nor steam, smoke, flames and stains: they have no body to shade and showed as dark squares */ o.visible = false; cache.push(o); } }); }; }
      composer.addPass(aoPass);
    }
    bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.11, 0.38, 1.48); composer.addPass(bloomPass); /* high tier only: composer exists only there */
    /* v278 filmic grade + high-tier motion-blur fake (radial, speed-driven, capped) */
    gradePass = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uBlur: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float uBlur; varying vec2 vUv;
        void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
          if (uBlur > 0.0005) { vec2 d = (vUv - 0.5) * uBlur; c *= 0.4;
            c += texture2D(tDiffuse, vUv - d).rgb * 0.2; c += texture2D(tDiffuse, vUv - d * 2.0).rgb * 0.12;
            c += texture2D(tDiffuse, vUv + d).rgb * 0.18; c += texture2D(tDiffuse, vUv + d * 2.0).rgb * 0.1; } /* v279: blur taps only when moving, high tier */
          float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
          c = mix(vec3(lum), c, 1.07); c = (c - 0.5) * 1.045 + 0.5;
          c *= 1.0 - 0.16 * smoothstep(0.45, 0.95, length(vUv - 0.5) * 1.6);
          gl_FragColor = vec4(c, 1.0); }` });
    composer.addPass(gradePass);
    composer.addPass(new OutputPass());
  }
  if (q.composer) buildComposer();

  const baseDpr = q.dpr; let scale = 1;
  function setScale(s) { s = Math.max(0.5, Math.min(1, s)); if (Math.abs(s - scale) < 0.01) return scale; scale = s; q.dpr = Math.max(0.65, baseDpr * scale); resize(); return scale; }
  function resize() {
    const w = innerWidth, h = innerHeight;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setPixelRatio(q.dpr); renderer.setSize(w, h, false);
    if (composer) { composer.setPixelRatio(q.dpr); composer.setSize(w, h); }
  }
  addEventListener('resize', resize);
  const pre = [];   /* things placed on the picture by where the camera stands, just before it is drawn */
  /* indoors the sun's shadow map is not drawn again every frame: nothing the sun reaches moves in there, so it is refreshed a
     little over once a second (the day goes on, a door opens) and the whole shadow pass is saved in between */
  /* and on foot at night, under the moon, it is drawn six times a second instead of sixty: its faint shadows are a step behind
     whoever walks, which is not seen, and the rest of the town stands still */
  /* (stir: someone is walking near him just now. Then it is drawn as often as every second frame, so their shadow keeps step) */
  const hold = { indoor: false, night: false, stir: false, t: 0 };
  function render() { const lt = performance.now() / 1000;
    if (gradePass) { _camDelta.copy(camera.position).sub(_camPrev); const sp = _camDelta.length();
      blurK += ((q.tier === 2 ? Math.min(0.012, Math.max(0, sp - 0.14) * 0.02) : 0) - blurK) * 0.18;
      gradePass.uniforms.uBlur.value = blurK; _camPrev.copy(camera.position); } if (window.__mcwLeaf) for (const u of window.__mcwLeaf) u.value = lt; for (const f of pre) f(camera);
    if (hold.indoor || hold.night) { const now = performance.now(); sun.shadow.autoUpdate = false; if (now - hold.t > (hold.stir ? 30 : hold.indoor ? 1400 : 160)) { hold.t = now; sun.shadow.needsUpdate = true; } } else if (!sun.shadow.autoUpdate) { sun.shadow.autoUpdate = true; hold.t = 0; }
    if (composer) composer.render(); else renderer.render(scene, camera); }
  /* step down when a device cannot hold the frame rate: depth shading first, then the post chain, then resolution */
  function stepDown() {
    /* v278: forced q=high must still step down or it lags forever */
    if (q.ao && aoPass && aoPass.enabled) { q.ao = false; aoPass.enabled = false; return true; }
    if (bloomPass && bloomPass.enabled) { bloomPass.enabled = false; return true; }
    if (gradePass && gradePass.enabled) { gradePass.enabled = false; return true; }
    if (composer) { composer.dispose(); composer = null; q.composer = false; aoPass = bloomPass = gradePass = null; return true; }
    if (q.shadow > 1024) { q.shadow = 1024; q.span = Math.max(34, q.span * 0.72); sc.left=-q.span; sc.right=q.span; sc.top=q.span; sc.bottom=-q.span; sc.updateProjectionMatrix(); /* v281 step-down keeps texel, shadows survive */ sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } sun.shadow.needsUpdate = true; return true; }
    if (scale > 0.52) { setScale(scale - 0.18); return true; }
    if (q.dpr > 0.7) { q.dpr = Math.max(0.7, q.dpr - 0.2); resize(); return true; }
    return false;
  }

  /* ---- materials ---- */
  const tl = new THREE.TextureLoader(manager);
  /* The road, the pavement and the studio (what the start looks at) arrive before the start screen, as before. Every
     other surface starts in its mean colour and takes its full picture as soon as it has come down, a few at a time
     and in the order asked: the start no longer waits for them. */
  const NEAR = /^(concrete_pavers_02|granite_tile_04|metal_plate_02|concrete_wall_008|leafy_grass)_/, /* v283 lawn scan before start, not flat mean colour */ wait = [], share = new Map(); let busy = 0;
  const pump = () => {
    while (busy < (q.mobile ? 3 : 4) && wait.length) {
      const file = wait.shift(), list = share.get(file); busy++;
      const done = (img) => { busy--; if (img) for (const t of list) { t.dispose(); t.image = img; t.needsUpdate = true; } list.ready = img || null; pump(); };
      /* asked for at low priority, so on a slow line the files the start screen waits for come down first */
      const im = new Image(); im.fetchPriority = 'low'; im.decoding = 'async'; im.onload = () => done(im); im.onerror = () => done(null); im.src = 'assets/' + file + V;
    }
  };
  function flat(file) {
    const c = AVG[file] || [128, 128, 128], cv = document.createElement('canvas'); cv.width = cv.height = 2;
    const g = cv.getContext('2d'); g.fillStyle = 'rgb(' + c.join(',') + ')'; g.fillRect(0, 0, 2, 2); return cv;
  }
  function tex(file, srgb, size) {
    let t;
    if (NEAR.test(file) || !AVG[file]) t = tl.load('assets/' + file + V);
    else {
      let list = share.get(file);
      if (list && list.ready) { t = new THREE.Texture(list.ready); t.needsUpdate = true; }
      else { t = new THREE.Texture(flat(file)); t.needsUpdate = true; if (!list) { share.set(file, list = []); wait.push(file); } list.push(t); pump(); }
      /* a copy made of it later must take the full picture too */
      const copy = t.clone.bind(t); t.clone = () => { const k = copy(); const l = share.get(file); if (l && !l.ready) l.push(k); return k; };
    }
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (size) t.repeat.set(1 / size, 1 / size);
    return t;
  }
  const pending = () => wait.length + busy;
  /* a photo-scanned surface: colour, normal and the packed occlusion/roughness/metal map. size = metres one tile covers */
  function pbr(name, size, o) {
    const arm = tex(name + '_arm.jpg', false, size);
    return weather(new THREE.MeshStandardMaterial(Object.assign({
      /* a surface given its own colour picture, or none, does not fetch the set's */
      map: o && 'map' in o ? o.map : tex(name + '_diff.jpg', true, size), normalMap: tex(name + '_nor.jpg', false, size),
      aoMap: arm, roughnessMap: arm, metalnessMap: arm, roughness: 1, metalness: 1
    }, o || {})));
  }
  /* a scanned tile laid over a whole street or wall repeats, and nothing built is one even tone. Every scanned surface is given what
     weather gives it: slow patches a little lighter and darker, a little duller and shinier, metres across and placed by where it
     stands in the world (so the repeat of the tile no longer shows), and a band of dirt where a wall meets the ground. */
  function weather(m) {
    m.onBeforeCompile = (sh) => { const st = m.userData.stain || 1;
      /* open brick paving is laid in bays: a course of darker stone setts every B metres both ways, and no two bays fired quite alike
         (kit.js asks for it with userData.bays = B). From walking height the field is then a floor someone set out, not one sheet */
      const B = m.userData.bays, bays = B ? '\n\t{ vec2 bq = vMcwW.xz / ' + B.toFixed(2) + '; vec2 bf = abs( fract( bq ) - 0.5 ) * ' + B.toFixed(2) + '; float bd = ' + (B / 2).toFixed(2) + ' - max( bf.x, bf.y ), bw = fwidth( bd ) + 0.004; float band = ( 1.0 - smoothstep( 0.11 - bw, 0.11 + bw, bd ) ) * ground; float bt = mcwH( floor( bq ) + 3.7 );\n\tdiffuseColor.rgb *= mix( 1.0, 0.95 + 0.1 * bt, ground ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.333 ) ) ) * 0.82, band * 0.3 ); }' : '';   /* open paving asks for more (kit.js): a square of brick is never one tone from end to end */
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMcwW;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n\t{ vec4 mcwP = vec4( transformed, 1.0 );\n#ifdef USE_BATCHING\n\tmcwP = batchingMatrix * mcwP;\n#endif\n#ifdef USE_INSTANCING\n\tmcwP = instanceMatrix * mcwP;\n#endif\n\tvMcwW = ( modelMatrix * mcwP ).xyz; }');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMcwW;\nfloat mcwN = 0.5, mcwG = 0.0;\nfloat mcwH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }\nfloat mcwV( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( mcwH( i ), mcwH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( mcwH( i + vec2( 0.0, 1.0 ) ), mcwH( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }')
        .replace('#include <map_fragment>', '#include <map_fragment>\n\t{ vec2 mp = vMcwW.xz + vMcwW.y * vec2( 0.37, 0.61 ); mcwN = mcwV( mp * 0.13 ) * 0.55 + mcwV( mp * 0.04 + 7.3 ) * 0.45;   /* v273: no high-frequency mottle */\n\tvec3 gn = normalize( cross( dFdx( vMcwW ), dFdy( vMcwW ) ) ); float wallness = 1.0 - smoothstep( 0.3, 0.7, abs( gn.y ) );\n\tmcwG = ( 1.0 - smoothstep( 0.12, 0.42 + 0.5 * mcwV( vMcwW.xz * 0.8 + vMcwW.y * 0.5 ), vMcwW.y ) ) * wallness;\n\tdiffuseColor.rgb *= ( 0.94 + 0.12 * mcwN ) * ( 1.0 - 0.18 * mcwG );\n\t{ float ground = smoothstep( 0.75, 0.95, abs( gn.y ) ), big = mcwV( mp * 0.019 + 2.7 ), blot = smoothstep( 0.55, 0.9, mcwV( mp * 0.21 + 9.1 ) );\n\tdiffuseColor.rgb *= 1.0 - ground * ( ' + (0.09 * st).toFixed(3) + ' * ( 1.0 - big ) + ' + (0.05 * st).toFixed(3) + ' * blot + ' + (st > 1 ? 0.05 : 0).toFixed(3) + ' * ( mcwV( mp * 0.9 + 21.0 ) - 0.35 ) );' + bays + ' } }')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = clamp( roughnessFactor + ( mcwN - 0.5 ) * 0.14 + mcwG * 0.12, 0.04, 1.0 );');
    };
    m.customProgramCacheKey = () => 'mcw-weather' + (m.userData.stain || '') + (m.userData.bays ? 'b' + m.userData.bays : '');
    return m;
  }
  /* cladding is hung in panels: a fine open joint every w metres along a face and every h up it, and no two panels quite the same
     tone or sheen. Drawn in the surface's own shader from where it stands in the world, on whichever plane the face lies nearest
     (so it needs no UVs and follows any cut of a faceted body). m must be a weather()ed material. */
  function panelize(m, w, h, o = {}) {
    const base = m.onBeforeCompile, tone = (o.tone == null ? 0.16 : o.tone).toFixed(3), sheen = (o.sheen == null ? 0.2 : o.sheen).toFixed(3), jw = (o.joint || 0.012).toFixed(4);
    m.onBeforeCompile = (sh, r) => { base(sh, r);
      sh.fragmentShader = sh.fragmentShader.replace('float mcwN = 0.5, mcwG = 0.0;', 'float mcwN = 0.5, mcwG = 0.0, mcwJ = 0.0, mcwP = 0.5;')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = clamp( roughnessFactor + ( mcwP - 0.5 ) * ' + sheen + ' + mcwJ * 0.5, 0.04, 1.0 );')
        .replace('#include <map_fragment>', '#include <map_fragment>\n\t{ vec3 pn = normalize( cross( dFdx( vMcwW ), dFdy( vMcwW ) ) ), an = abs( pn ); vec2 pc = an.y > 0.75 ? vMcwW.xz : ( an.x > an.z ? vec2( vMcwW.z, vMcwW.y / max( 0.35, sqrt( 1.0 - pn.y * pn.y ) ) ) : vec2( vMcwW.x, vMcwW.y / max( 0.35, sqrt( 1.0 - pn.y * pn.y ) ) ) );\n\tvec2 pq = pc / vec2( ' + (w > 0 ? w : 1e4).toFixed(3) + ', ' + h.toFixed(3) + ' ); ' + (w > 0 ? 'pq.x += floor( pq.y ) * 0.5;' : '') + ' vec2 pf = abs( fract( pq ) - 0.5 ), pw = fwidth( pq ) * 0.75 + vec2( ' + jw + ' ) / vec2( ' + (w > 0 ? w : 1e4).toFixed(3) + ', ' + h.toFixed(3) + ' );\n\tvec2 pj = smoothstep( 0.5 - pw * 2.0, 0.5 - pw * 0.5, pf ); float fade = 1.0 / ( 1.0 + 60.0 * max( fwidth( pq.x ), fwidth( pq.y ) ) ); mcwJ = max( pj.x * ' + (w > 0 ? '1.0' : '0.0') + ', pj.y ) * fade;\n\tmcwP = mcwH( floor( pq ) + 17.0 ); diffuseColor.rgb *= ( 1.0 + ( mcwP - 0.5 ) * ' + tone + ' ) * ( 1.0 - 0.72 * mcwJ ); }'); };
    m.customProgramCacheKey = () => 'mcw-panel-' + w + '-' + h + '-' + tone + '-' + sheen + '-' + jw;
    return m;
  }
  /* a scan's colour pulled towards grey by (1 - sat): for the woods whose scans are far more orange than timber outdoors ever is.
     Works on any material, weathered or not. */
  function grade(m, sat) {
    const base = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
    m.onBeforeCompile = (sh, r) => { if (base) base(sh, r);
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n\tdiffuseColor.rgb = mix( vec3( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), diffuseColor.rgb, ' + sat.toFixed(3) + ' );'); };
    m.customProgramCacheKey = () => key + '-grade' + sat; return m;
  }
  function canvasTex(cv, srgb, rx, ry) {
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rx) t.repeat.set(rx, ry || rx); return t;
  }
  return { hold, pre, renderer, scene, camera, sun, sunDir, aimSun, render, resize, stepDown, setScale, get scale() { return scale; }, get composer() { return composer; }, tex, pbr, weather, panelize, grade, pending, canvasTex, aniso, q, HAZE };
}

/* A sky-only HDR is black below the horizon, which leaves every downward-facing surface unlit. Paint the lower half
   with the light sunlit paving would bounce back, eased in across the horizon. */
function groundBounce(hdr) {
  const d = hdr.image.data, w = hdr.image.width, h = hdr.image.height, half = d instanceof Uint16Array;
  const enc = half ? THREE.DataUtils.toHalfFloat : (v) => v, dec = half ? THREE.DataUtils.fromHalfFloat : (v) => v;
  const G = [0.52, 0.47, 0.41], y0 = Math.floor(h * 0.485);
  for (let y = y0; y < h; y++) {
    const k = Math.min(1, (y - y0) / (h * 0.04)), dim = 1 - 0.35 * Math.min(1, (y - h / 2) / (h / 2));
    for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; for (let c = 0; c < 3; c++) d[i + c] = enc(dec(d[i + c]) * (1 - k) + G[c] * dim * k); }
  }
  hdr.needsUpdate = true;
}

/* brightest patch of the HDR = the sun. Returns the unit vector pointing at it. */
function findSun(hdr) {
  const d = hdr.image.data, w = hdr.image.width, h = hdr.image.height, half = d instanceof Uint16Array;
  let best = -1, bi = 0, bj = 0;
  for (let j = 0; j < h / 2; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4; const v = half ? (d[k] & 0x7fff) + (d[k + 1] & 0x7fff) : d[k] + d[k + 1];
    if (v > best) { best = v; bi = i; bj = j; }
  }
  /* average the neighbours that are nearly as bright, so the centre of the disc is used */
  let sx = 0, sy = 0, n = 0;
  for (let j = Math.max(0, bj - 6); j < Math.min(h, bj + 7); j++) for (let i = bi - 6; i <= bi + 6; i++) {
    const ii = (i + w) % w, k = (j * w + ii) * 4; const v = half ? (d[k] & 0x7fff) + (d[k + 1] & 0x7fff) : d[k] + d[k + 1];
    if (v > best * 0.97) { sx += i; sy += j; n++; }
  }
  const u = (sx / n + 0.5) / w, vv = (sy / n + 0.5) / h;
  const el = (0.5 - vv) * Math.PI, ph = (u - 0.5) * Math.PI * 2;
  return new THREE.Vector3(Math.cos(el) * Math.cos(ph), Math.sin(el), Math.cos(el) * Math.sin(ph)).normalize();
}

/* merge any mix of geometries: everything is made non-indexed with position, normal and uv only */
import { mergeGeometries as _merge } from 'three/addons/utils/BufferGeometryUtils.js';
/* Many small still things drawn as few: every mesh under `root` that shares a material (and the way it is drawn) is baked
   into one mesh in root's own metres, and the small ones are taken away. skip(o): leave this one, and all under it, as it
   is (whatever moves, is shown and hidden by itself, or has its material changed). Nothing looks different: same
   triangles, same materials, fewer draw calls. */
export function fuse(root, skip = null) {
  const by = new Map(), I = new THREE.Matrix4();
  const walk = (o, mat) => { for (const c of o.children) { if (!c.visible || (skip && skip(c))) continue; c.updateMatrix(); const cm = new THREE.Matrix4().multiplyMatrices(mat, c.matrix);
    if (c.isMesh && !c.isInstancedMesh && !c.isSkinnedMesh && !Array.isArray(c.material) && c.geometry && c.geometry.attributes.position && !c.children.length) {
      let e = by.get(c.material); if (!e) by.set(c.material, e = new Map()); const k = c.renderOrder + '|' + (c.castShadow ? 1 : 0) + (c.receiveShadow ? 1 : 0) + (c.userData.ghost ? 1 : 0) + (c.userData.block ? 1 : 0) + (c.frustumCulled ? 1 : 0);
      let l = e.get(k); if (!l) e.set(k, l = []); l.push([c, cm]); }
    else walk(c, cm); } };
  walk(root, I); let saved = 0;
  for (const [mt, e] of by) for (const l of e.values()) { if (l.length < 2) continue;
    const parts = l.map(([c, cm]) => c.geometry.clone().applyMatrix4(cm)), g = merge(parts), c0 = l[0][0], m = new THREE.Mesh(g, mt);
    for (const q of parts) q.dispose(); if (!g) continue;
    m.renderOrder = c0.renderOrder; m.castShadow = c0.castShadow; m.receiveShadow = c0.receiveShadow; m.frustumCulled = c0.frustumCulled; if (c0.userData.ghost) m.userData.ghost = true; if (c0.userData.block) m.userData.block = true;
    for (const [c] of l) { c.parent.remove(c); c.geometry.dispose(); } root.add(m); saved += l.length - 1; }
  return saved;
}
export function merge(list, groups = false) {
  const col = list.some((g) => g.attributes.color);   /* vertex tint is kept when any part carries one; the rest get white */
  const out = list.map((g0) => {
    const g = g0.index ? g0.toNonIndexed() : g0;
    if (col && !g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv' && !(col && k === 'color')) g.deleteAttribute(k);
    g.morphAttributes = {}; return g;
  });
  return _merge(out, groups);
}
