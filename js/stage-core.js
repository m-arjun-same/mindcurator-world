/* Mind Curator Studio — world: the stage core (own procedural code, three.js 0.182).
   One renderer, one scene, one camera. Builds the flat city ground: the ring road, the roundabout and the four arms
   (with a height grid the car reads, so nothing raycasts the ground), kerbs, crossings, lawns, street trees, sky, sun
   with a shadow box that follows the car, a code-made environment map, and the graded final image. Reads quality from the store. */
(function () {
  'use strict';
  var T = window.THREE, MC = window.MC = window.MC || {}, K = MC.K, S = MC.Store;
  var D = MC.D = { ready: false, q: {}, colliders: [], places: [], roads: [], tick: [] };
  if (!T || !K) return;

  var WATER_Y = D.WATER_Y = -0.4, X0 = -272, Z0 = -200, SW = 544, SD = 400, ROAD_HW = D.ROAD_HW = 7;
  var SKYTOP = 0x1f72e0, SKYHOR = 0xa6d6f7;
  var renderer, scene, camera, sun, hemi, sky, water, sunDir, envTex, CELL, NX, NZ, H, RD, post = null, clouds = null, cloudMat = null, rs = [];
  var _c = new T.Color(), _d = new T.Object3D();

  function rnd(seed) { var s = seed; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function c01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ss(a, b, v) { var t = c01((v - a) / (b - a)); return t * t * (3 - 2 * t); }
  D.c01 = c01; D.ss = ss; D.rnd = rnd;

  /* ---------- quality ---------- */
  function detectQ() {
    var m = /[?&]q=(high|mid|low)/.exec(location.search), pick = m ? m[1] : (S.quality !== 'auto' ? S.quality : ''), name = '';
    try { var gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''; } catch (e) {}
    var soft = /swiftshader|llvmpipe|software|basic render/i.test(name), mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 700;
    var mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
    var tier = pick ? { high: 2, mid: 1, low: 0 }[pick] : soft ? 0 : (mobile && (mem <= 4 || cores <= 4)) ? 0 : mobile ? 1 : 2;
    var lite = soft && !pick, cap = mobile ? 1.5 : 2;
    D.q = { tier: tier, lock: !!pick, soft: soft, mobile: mobile, lite: lite, cap: cap, step: 0, acc: 0, n: 0, last: 0 };
    tierValues(); D.q.veg = lite ? 0.25 : [0.5, 0.8, 1][tier]; D.q.cell = lite ? 4 : 2; D.q.env = !lite;
    S.tier = tier;
  }
  function tierValues() {
    var q = D.q, t = q.tier;
    q.pr = q.lite ? 0.6 : Math.min(window.devicePixelRatio || 1, [1, 1.5, 2][t], q.cap);
    var prm = /[?&]pr=([0-9.]+)/.exec(location.search); if (prm) q.pr = Math.max(0.3, Math.min(2, parseFloat(prm[1]) || 1)); // test flag: fixed pixel ratio
    q.shadows = t > 0 && !q.lite; q.size = t > 1 ? 2048 : 1024; q.post = t > 1 && !q.lite;
  }
  function applyQ() {
    var q = D.q; renderer.setPixelRatio(q.pr); sun.castShadow = q.shadows;
    if (sun.shadow.mapSize.x !== q.size) { sun.shadow.mapSize.set(q.size, q.size); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    if (!q.post && post) disposePost();
    document.documentElement.setAttribute('data-post', q.post ? '1' : '0');
    D.resize(); S.tier = q.tier; S.emit('tier', q.tier);
  }
  D.setQuality = function (name) { // 'auto' | 'high' | 'mid' | 'low' : runtime switch (geometry density stays as built)
    var q = D.q; S.quality = name; S.save(); if (q.lite && name === 'auto') return;
    if (name === 'auto') { q.lock = false; q.tier = q.mobile ? 1 : 2; q.step = 0; } else { q.lock = true; q.tier = { high: 2, mid: 1, low: 0 }[name]; }
    q.lite = false; tierValues(); applyQ();
  };
  function stepDown() {
    var q = D.q; if (q.lock || q.lite || q.step >= 4) return; q.step++;
    if (q.post) q.post = false; else if (q.pr > 1.25) q.pr = 1.25; else if (q.shadows) q.shadows = false; else q.pr = Math.max(0.75, q.pr - 0.25);
    applyQ();
  }
  function meter(dtMs) {
    var q = D.q; if (dtMs > 400 || q.lock) { q.acc = q.n = 0; return; }
    q.acc += dtMs; q.n++; if (q.n >= 45) { S.fps = Math.round(1000 / (q.acc / q.n)); if (q.acc / q.n > 40) stepDown(); q.acc = q.n = 0; }
  }
  function std(o) {
    if (D.q.lite) { var l = {}; ['color', 'map', 'vertexColors', 'side', 'transparent', 'opacity'].forEach(function (k) { if (o && o[k] != null) l[k] = o[k]; }); return new T.MeshLambertMaterial(l); }
    return new T.MeshStandardMaterial(Object.assign({ roughness: 0.9, metalness: 0 }, o || {}));
  }
  D.std = std;
  function liteMaterials() { ['matte', 'satin', 'metal', 'paint', 'glass'].forEach(function (k) { K.M[k] = new T.MeshLambertMaterial({ vertexColors: true }); }); K.M.clear = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.4, depthWrite: false, side: T.DoubleSide }); K.M.clay = new T.MeshLambertMaterial({ color: 0xF1E8D2 }); }


  /* grid lookups: the car reads the ground and the distance to the nearest road from two grids */
  D.heightAt = function (x, z) {
    var fx = (x - X0) / CELL, fz = (z - Z0) / CELL; if (fx < 0 || fz < 0 || fx >= NX || fz >= NZ) return -2.4;
    var ix = fx | 0, iz = fz | 0, i = iz * (NX + 1) + ix; fx -= ix; fz -= iz;
    var a = H[i], b = H[i + NX + 1], d = H[i + 1], c = H[i + NX + 2];
    return fx + fz <= 1 ? a + (d - a) * fx + (b - a) * fz : c + (b - c) * (1 - fx) + (d - c) * (1 - fz);
  };
  D.roadDistAt = function (x, z) {
    var fx = (x - X0) / CELL, fz = (z - Z0) / CELL; if (fx < 0 || fz < 0 || fx >= NX || fz >= NZ) return 44;
    var ix = fx | 0, iz = fz | 0, i = iz * (NX + 1) + ix; fx -= ix; fz -= iz;
    return (RD[i] * (1 - fx) + RD[i + 1] * fx) * (1 - fz) + (RD[i + NX + 1] * (1 - fx) + RD[i + NX + 2] * fx) * fz;
  };
  D.nearestRoad = function (x, z) { var best = 1e9, bp = rs[0]; for (var i = 0; i < rs.length; i++) { var p = rs[i], dx = p.x - x, dz = p.z - z, d = dx * dx + dz * dz; if (d < best) { best = d; bp = p; } } return bp; };

  /* ---------- textures made in code ---------- */
  /* asphalt, 14 m across: four lanes with a double yellow centre (true), two lanes with a dashed centre (false), or bare (null) */
  function roadTexture(four) {
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 512; var g = cv.getContext('2d'), r = rnd(11), i;
    g.fillStyle = '#5a6371'; g.fillRect(0, 0, 256, 512);
    for (i = 0; i < 6000; i++) { var v = 70 + r() * 60 | 0; g.fillStyle = 'rgba(' + v + ',' + (v + 5) + ',' + (v + 12) + ',' + (0.2 + r() * 0.35) + ')'; g.fillRect(r() * 256, r() * 512, 1 + r() * 2, 1 + r() * 2); }
    if (four != null) {
      g.fillStyle = 'rgba(26,30,38,.1)'; (four ? [32, 96, 160, 224] : [64, 192]).forEach(function (c) { g.fillRect(c - 15, 0, 30, 512); });
      g.fillStyle = '#eef0ee'; g.fillRect(5, 0, 5, 512); g.fillRect(246, 0, 5, 512);
      if (four) { g.fillRect(62, 40, 4, 170); g.fillRect(190, 40, 4, 170); g.fillStyle = '#F2C230'; g.fillRect(122, 0, 4, 512); g.fillRect(130, 0, 4, 512); } else g.fillRect(126, 40, 4, 170);
    }
    for (i = 0; i < 300; i++) { var v2 = 190 + r() * 55 | 0; g.fillStyle = 'rgba(' + v2 + ',' + v2 + ',' + v2 + ',' + (0.04 + r() * 0.07) + ')'; g.fillRect(r() * 256, r() * 512, 1 + r() * 3, 1 + r() * 2); }
    var t = new T.CanvasTexture(cv); t.wrapS = four == null ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t;
  }
  /* warm brick paving for the lanes into the side plazas */
  function paverTexture() {
    var cv = document.createElement('canvas'); cv.width = cv.height = 256; var g = cv.getContext('2d'), r = rnd(23), x, y;
    g.fillStyle = '#8a4a2c'; g.fillRect(0, 0, 256, 256);
    for (y = 0; y < 8; y++) for (x = -1; x < 4; x++) { var v = r(); g.fillStyle = 'hsl(' + (16 + v * 10) + ',' + (52 + r() * 14) + '%,' + (42 + r() * 12) + '%)'; g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); }
    var t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 0.6); t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t;
  }
  D.paverTexture = paverTexture;
  /* pavement slabs for the town sidewalks: warm grey tiles with joints and wear */
  function sidewalkTexture() {
    var cv = document.createElement('canvas'); cv.width = cv.height = 256; var g = cv.getContext('2d'), r = rnd(41), x, y, i;
    g.fillStyle = '#a89c8c'; g.fillRect(0, 0, 256, 256);
    for (y = 0; y < 4; y++) for (x = 0; x < 4; x++) { var v = r(); g.fillStyle = 'hsl(' + (32 + v * 10) + ',' + (13 + r() * 9) + '%,' + (66 + r() * 9) + '%)'; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); }
    for (i = 0; i < 2400; i++) { var s2 = 120 + r() * 110 | 0; g.fillStyle = 'rgba(' + s2 + ',' + s2 + ',' + s2 + ',0.16)'; g.fillRect(r() * 256, r() * 256, 1.6, 1.6); }
    var t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t;
  }
  /* a strip that follows a list of points {x,z,tx,tz} and the ground; 5 vertices across so it hugs the terrain */
  function ribbon(pts, hw, y, mat, vScale, closed) {
    var v = [], uv = [], idx = [], n = pts.length, across = 5, s, a, dist = 0, cnt = closed ? n + 1 : n;
    for (s = 0; s < cnt; s++) {
      var p = pts[s % n]; if (s) { var q = pts[(s - 1) % n]; dist += Math.hypot(p.x - q.x, p.z - q.z); }
      for (a = 0; a < across; a++) { var o = (a / (across - 1) * 2 - 1) * hw, x = p.x - p.tz * o, z = p.z + p.tx * o; v.push(x, D.heightAt(x, z) + y, z); uv.push(a / (across - 1), dist / (vScale || 10)); }
      if (s < cnt - 1) for (a = 0; a < across - 1; a++) { var i0 = s * across + a, i1 = i0 + across; idx.push(i0, i0 + 1, i1, i0 + 1, i1 + 1, i1); }
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    var m = new T.Mesh(g, mat); m.receiveShadow = true; return m;
  }
  D.ribbon = ribbon;

  var CHX = 4, CHZ = 3; // finer culling chunks off the light tier (set in build)
  function instancedChunks(geo, mat, list, cast) { // list: [x, y, z, scale, rotY, colour, sy]
    var buckets = {}, out = [];
    list.forEach(function (t) { var k = Math.min(CHX - 1, Math.max(0, Math.floor((t[0] - X0) / SW * CHX))) + '_' + Math.min(CHZ - 1, Math.max(0, Math.floor((t[2] - Z0) / SD * CHZ))); (buckets[k] = buckets[k] || []).push(t); });
    Object.keys(buckets).forEach(function (k) {
      var l = buckets[k], m = new T.InstancedMesh(geo, mat, l.length);
      l.forEach(function (t, i) { _d.position.set(t[0], t[1], t[2]); _d.scale.set(t[3], t[3] * (t[6] || 1), t[3]); _d.rotation.set(0, t[4] || 0, 0); _d.updateMatrix(); m.setMatrixAt(i, _d.matrix); m.setColorAt(i, _c.set(t[5] == null ? 0xffffff : t[5])); });
      m.castShadow = cast !== false; m.receiveShadow = false; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); m.matrixAutoUpdate = false; scene.add(m); out.push(m);
    });
    return out;
  }
  D.instancedChunks = instancedChunks;

  /* ---------- the graded final image (high tier): scene → target → one full-screen pass with vignette, a little
     contrast and saturation, light grain, then tone mapping. Lower tiers draw straight to the screen. ---------- */
  var PV = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  var PF = 'uniform sampler2D tScene; uniform float uT; uniform float uBoost; varying vec2 vUv;\n' +
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n' +
    'uniform sampler2D tBloom; uniform float uBloom;\n' +
    'void main(){ vec3 c = texture2D(tScene, vUv).rgb + texture2D(tBloom, vUv).rgb * uBloom; vec2 q = vUv - 0.5; float v = smoothstep(0.86, 0.28, length(q * vec2(1.0, 0.86)));\n' +
    ' c *= mix(0.62 - uBoost * 0.12, 1.0, v); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 1.08); c = (c - 0.18) * 1.05 + 0.18; c = max(c, 0.0);\n' +
    ' c += (hash(vUv * vec2(1920.0, 1080.0) + fract(uT) * 97.0) - 0.5) * 0.022 * (0.35 + l);\n' +
    ' gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
  /* bloom (high tier only): bright parts of the lit image, taken before tone mapping, are blurred down a chain of
     half-size targets and added back, so lamps, lit windows, head and tail lamps and sun glints glow. */
  var B_PRE = 'uniform sampler2D tSrc; uniform vec2 uPx; varying vec2 vUv;\n' +
    'vec3 pre(vec2 uv){ vec3 c = min(texture2D(tSrc, uv).rgb, vec3(24.0)); float br = max(c.r, max(c.g, c.b)); float k = smoothstep(1.25, 2.6, br); return c * k / (1.0 + br * 0.12); }\n' +
    'void main(){ vec3 s = pre(vUv + uPx * vec2(-1.0, -1.0)) + pre(vUv + uPx * vec2(1.0, -1.0)) + pre(vUv + uPx * vec2(-1.0, 1.0)) + pre(vUv + uPx * vec2(1.0, 1.0)); gl_FragColor = vec4(s * 0.25, 1.0); }';
  var B_DOWN = 'uniform sampler2D tSrc; uniform vec2 uPx; varying vec2 vUv;\n' +
    'void main(){ vec3 s = texture2D(tSrc, vUv).rgb * 4.0; s += texture2D(tSrc, vUv + uPx * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + uPx * vec2(1.0, -1.0)).rgb + texture2D(tSrc, vUv + uPx * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + uPx * vec2(1.0, 1.0)).rgb; gl_FragColor = vec4(s / 8.0, 1.0); }';
  var B_UP = 'uniform sampler2D tSrc; uniform sampler2D tAdd; uniform vec2 uPx; uniform float uK; varying vec2 vUv;\n' +
    'void main(){ vec3 s = texture2D(tSrc, vUv).rgb * 4.0; s += (texture2D(tSrc, vUv + uPx * vec2(-1.0, 0.0)).rgb + texture2D(tSrc, vUv + uPx * vec2(1.0, 0.0)).rgb + texture2D(tSrc, vUv + uPx * vec2(0.0, -1.0)).rgb + texture2D(tSrc, vUv + uPx * vec2(0.0, 1.0)).rgb) * 2.0;\n' +
    ' s += texture2D(tSrc, vUv + uPx * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + uPx * vec2(1.0, -1.0)).rgb + texture2D(tSrc, vUv + uPx * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + uPx * vec2(1.0, 1.0)).rgb; gl_FragColor = vec4(s / 16.0 * uK + texture2D(tAdd, vUv).rgb, 1.0); }';
  var BLN = 5, bPre, bDown, bUp, bQuad, bScene;
  function bloomTargets(w, h) {
    var a = { down: [], up: [] }; for (var i = 0; i < BLN; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); var o = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, d = new T.WebGLRenderTarget(w, h, o); d.texture.colorSpace = T.LinearSRGBColorSpace; a.down.push(d); if (i < BLN - 1) { var u = new T.WebGLRenderTarget(w, h, o); u.texture.colorSpace = T.LinearSRGBColorSpace; a.up.push(u); } }
    return a;
  }
  function bloomPass(mat, src, target, add) { mat.uniforms.tSrc.value = src.texture; mat.uniforms.uPx.value.set(1 / src.width, 1 / src.height); if (add) mat.uniforms.tAdd.value = add.texture; bQuad.material = mat; renderer.setRenderTarget(target); renderer.render(bScene, postCam); }
  function bloom() {
    var b = post.bl, i; bloomPass(bPre, post.rt, b.down[0]); for (i = 1; i < BLN; i++) bloomPass(bDown, b.down[i - 1], b.down[i]);
    var src = b.down[BLN - 1]; for (i = BLN - 2; i >= 0; i--) { bloomPass(bUp, src, b.up[i], b.down[i]); src = b.up[i]; }
    return src.texture;
  }
  var postScene, postCam, postMat, _sz = new T.Vector2();
  function ensurePost() {
    renderer.getDrawingBufferSize(_sz); if (post && post.w === _sz.x && post.h === _sz.y) return;
    if (post) disposePost();
    var rt = new T.WebGLRenderTarget(_sz.x, _sz.y, { type: T.HalfFloatType, samples: 4, depthBuffer: true }); rt.texture.colorSpace = T.LinearSRGBColorSpace;
    if (!postScene) { postScene = new T.Scene(); postCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); postMat = new T.ShaderMaterial({ uniforms: { tScene: { value: null }, tBloom: { value: null }, uBloom: { value: 0.55 }, uT: { value: 0 }, uBoost: { value: 0 } }, vertexShader: PV, fragmentShader: PF, depthTest: false, depthWrite: false }); var qd = new T.Mesh(new T.PlaneGeometry(2, 2), postMat); qd.frustumCulled = false; postScene.add(qd);
      var mk = function (fs, u) { return new T.ShaderMaterial({ uniforms: Object.assign({ tSrc: { value: null }, uPx: { value: new T.Vector2() } }, u || {}), vertexShader: PV, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false }); };
      bPre = mk(B_PRE); bDown = mk(B_DOWN); bUp = mk(B_UP, { tAdd: { value: null }, uK: { value: 1.0 } }); bScene = new T.Scene(); bQuad = new T.Mesh(new T.PlaneGeometry(2, 2), bPre); bQuad.frustumCulled = false; bScene.add(bQuad); }
    post = { rt: rt, w: _sz.x, h: _sz.y, bl: bloomTargets(_sz.x, _sz.y) };
  }
  function disposePost() { post.rt.dispose(); post.bl.down.concat(post.bl.up).forEach(function (t) { t.dispose(); }); post = null; }

  /* ---------- sun and its shadow box: follows the car, snapped to whole texels so shadows do not crawl ---------- */
  var _r = new T.Vector3(), _u = new T.Vector3(), _t = new T.Vector3(), _up = new T.Vector3(0, 1, 0), HALF = 40;
  D.aimSun = function (x, y, z) {
    if (!D.q.shadows) return;
    var tex = HALF * 2 / sun.shadow.mapSize.x; _t.set(x, y, z);
    var a = Math.round(_t.dot(_r) / tex) * tex, b = Math.round(_t.dot(_u) / tex) * tex, c = _t.dot(sunDir);
    _t.copy(_r).multiplyScalar(a).addScaledVector(_u, b).addScaledVector(sunDir, c);
    sun.target.position.copy(_t); sun.position.copy(sunDir).multiplyScalar(170).add(_t); sun.target.updateMatrixWorld();
  };

  /* ---------- time of day: mid-morning -> afternoon -> golden hour -> dusk (lamps on) -> back. It never goes dark.
     ?tod=day|gold|dusk|0..1 holds one moment. ---------- */
  var TOD = [
    { t: 0.00, top: 0x1f72e0, hor: 0xa6d6f7, sun: 0xfff0d8, si: 3.0, hs: 0xd6e8ff, hg: 0x8a7350, hk: 1.0, ex: 1.04, n: 0.0, el: 0.74, az: 0.0, cl: 0xffffff, ek: 1.0, deep: 0x176a98, shal: 0x58c2c4 },
    { t: 0.46, top: 0x1f72e0, hor: 0xa6d6f7, sun: 0xfff0d8, si: 3.0, hs: 0xd6e8ff, hg: 0x8a7350, hk: 1.0, ex: 1.04, n: 0.0, el: 0.66, az: 0.35, cl: 0xffffff, ek: 1.0, deep: 0x176a98, shal: 0x58c2c4 },
    { t: 0.60, top: 0x2f72d0, hor: 0xf9cf96, sun: 0xffd29a, si: 2.8, hs: 0xcfd6f2, hg: 0x8a6a48, hk: 0.95, ex: 1.02, n: 0.35, el: 0.33, az: 0.55, cl: 0xffe2bf, ek: 0.8, deep: 0x1c5f8c, shal: 0x6fb7b0 },
    { t: 0.70, top: 0x2b3a8c, hor: 0xf59a62, sun: 0xffb088, si: 1.7, hs: 0xa9b6f0, hg: 0x6f5a50, hk: 1.25, ex: 1.02, n: 1.0, el: 0.15, az: 0.62, cl: 0xff9f86, ek: 0.5, deep: 0x1b3f78, shal: 0x7a6f9a },
    { t: 0.86, top: 0x2b3a8c, hor: 0xf59a62, sun: 0xffb088, si: 1.7, hs: 0xa9b6f0, hg: 0x6f5a50, hk: 1.25, ex: 1.02, n: 1.0, el: 0.15, az: 0.62, cl: 0xff9f86, ek: 0.5, deep: 0x1b3f78, shal: 0x7a6f9a },
    { t: 0.93, top: 0x3a72c4, hor: 0xf7cf9a, sun: 0xffc98a, si: 2.6, hs: 0xcfd6f2, hg: 0x8a6a48, hk: 0.95, ex: 1.02, n: 0.3, el: 0.4, az: 0.3, cl: 0xffe8cc, ek: 0.8, deep: 0x1c5f8c, shal: 0x6fb7b0 },
    { t: 1.00, top: 0x1f72e0, hor: 0xa6d6f7, sun: 0xfff0d8, si: 3.0, hs: 0xd6e8ff, hg: 0x8a7350, hk: 1.0, ex: 1.04, n: 0.0, el: 0.74, az: 0.0, cl: 0xffffff, ek: 1.0, deep: 0x176a98, shal: 0x58c2c4 }
  ];
  var TODLEN = 320, todHold = null, _c2 = new T.Color(), AZ0 = Math.atan2(0.45, -0.5);
  (function () { var m = /[?&]tod=([a-z0-9.]+)/.exec(location.search); if (m) todHold = { day: 0.2, gold: 0.6, dusk: 0.78 }[m[1]]; if (m && todHold == null) todHold = parseFloat(m[1]) || 0; })();
  function mixHex(target, a, b, k) { return target.set(a).lerp(_c2.set(b), k); }
  D.night = 0; D.tod = 0;
  D.setTod = function (p) {
    p = p - Math.floor(p); D.tod = p; var i = 0; while (i < TOD.length - 2 && TOD[i + 1].t <= p) i++;
    var a = TOD[i], b = TOD[i + 1], k = ss(0, 1, (p - a.t) / (b.t - a.t)), L = function (key) { return a[key] + (b[key] - a[key]) * k; }, u = sky.material.uniforms, el = L('el'), az = AZ0 + L('az'), hh = Math.sqrt(1 - el * el);
    D.night = L('n'); sunDir.set(Math.cos(az) * hh, el, Math.sin(az) * hh); _r.crossVectors(_up, sunDir).normalize(); _u.crossVectors(sunDir, _r).normalize();
    mixHex(u.uTop.value, a.top, b.top, k); mixHex(u.uHor.value, a.hor, b.hor, k); mixHex(u.uSunCol.value, a.sun, b.sun, k); u.uSun.value.copy(sunDir); u.uNight.value = D.night;
    scene.fog.color.copy(u.uHor.value).lerp(u.uTop.value, 0.12); scene.background.copy(scene.fog.color);
    mixHex(sun.color, a.sun, b.sun, k); sun.intensity = L('si'); mixHex(hemi.color, a.hs, b.hs, k); mixHex(hemi.groundColor, a.hg, b.hg, k); hemi.intensity = (D.q.env ? 0.62 : 1.5) * L('hk');
    renderer.toneMappingExposure = L('ex'); scene.environmentIntensity = 0.5 * L('ek');
    if (cloudMat) mixHex(cloudMat.color, a.cl, b.cl, k);
    var wu = water.material.uniforms; if (wu) { wu.uSun.value.copy(sunDir); mixHex(wu.uDeep.value, a.deep, b.deep, k); mixHex(wu.uShallow.value, a.shal, b.shal, k); wu.uSky.value.copy(u.uHor.value).lerp(u.uTop.value, 0.35); } else mixHex(water.material.color, 0x4fb0cc, 0x5a6fae, D.night);
    if (K.M.glow) K.M.glow.color.setScalar(D.q.post ? 1 + 2.6 * D.night : 1);
  };

  /* ---------- build ---------- */
  D.build = function (canvas, onStage) {
    var t0 = performance.now(), i, s; D.marks = []; function mark(n, p) { D.marks.push(n + ':' + Math.round(performance.now() - t0)); if (onStage) onStage(n, p); }
    renderer = D.renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    detectQ(); renderer.setPixelRatio(D.q.pr); K.makeMaterials(); if (D.q.lite) liteMaterials();
    CELL = D.q.cell; NX = SW / CELL; NZ = SD / CELL; if (!D.q.lite && D.q.tier > 0) { CHX = 6; CHZ = 4; }
    sunDir = D.sunDir = new T.Vector3(-0.5, 0.74, 0.45).normalize(); _r.crossVectors(new T.Vector3(0, 1, 0), sunDir).normalize(); _u.crossVectors(sunDir, _r).normalize();
    envTex = D.q.env ? K.makeEnv(renderer, sunDir) : null; mark('env', 0.12);
    scene = D.scene = new T.Scene(); scene.fog = new T.Fog(SKYHOR, 130, 980); scene.environment = envTex; scene.environmentIntensity = 0.5; scene.background = new T.Color(SKYHOR);
    camera = D.camera = new T.PerspectiveCamera(55, 1, 0.4, 1600);
    sky = new T.Mesh(new T.SphereGeometry(1200, 32, 16), K.skyMaterial(SKYTOP, SKYHOR, sunDir, 1)); sky.renderOrder = -1000; sky.frustumCulled = false; scene.add(sky);
    sky.material.uniforms.uCir.value = D.q.lite ? 0 : 1;
    hemi = new T.HemisphereLight(0xd6e8ff, 0x8a7350, D.q.env ? 0.62 : 1.5); scene.add(hemi);
    sun = D.sun = new T.DirectionalLight(0xfff0d8, 3.0); sun.castShadow = D.q.shadows; sun.shadow.mapSize.set(D.q.size, D.q.size);
    var sc = sun.shadow.camera; sc.left = -HALF; sc.right = HALF; sc.top = HALF; sc.bottom = -HALF; sc.near = 10; sc.far = 360; sc.updateProjectionMatrix(); sun.shadow.normalBias = 0.1; sun.shadow.bias = -0.0005; sun.shadow.radius = 3; scene.add(sun, sun.target);


    /* ---------- the city map: a four-lane ring road, a roundabout round the studio in the middle, and four arms
       (the cross road) that join them and run out to the skyline. The ground is flat; the car drives on the left. ---------- */
    var PI = Math.PI, TAU = PI * 2, R = D.RING = 84, RB = D.RB = 30, HWB = D.HWB = 5, EDGE = D.EDGE = 128, HW = ROAD_HW;
    function arc(rad, a0, a1, step) { var n = Math.max(2, Math.round((a1 - a0) * rad / (step || 2))), out = []; for (var k = 0; k <= n; k++) { var a = a0 + (a1 - a0) * k / n; out.push({ x: Math.cos(a) * rad, z: Math.sin(a) * rad, tx: -Math.sin(a), tz: Math.cos(a) }); } out.len = (a1 - a0) * rad; return out; }
    function circle(rad) { var out = arc(rad, 0, TAU); out.pop(); out.closed = true; return out; }
    function line(x0, z0, x1, z1) { var len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 2), tx = (x1 - x0) / len, tz = (z1 - z0) / len, out = []; for (var k = 0; k <= n; k++) out.push({ x: x0 + tx * len * k / n, z: z0 + tz * len * k / n, tx: tx, tz: tz }); out.len = len; return out; }
    D.arc = arc; D.line = line;
    var loop = circle(R + 1.75), ringC = circle(R), rbC = circle(RB), DIRS = [0, 1, 2, 3].map(function (k) { return [Math.round(Math.cos(k * PI / 2)), Math.round(Math.sin(k * PI / 2))]; });
    var arms = DIRS.map(function (d) { return line(d[0] * RB, d[1] * RB, d[0] * 420, d[1] * 420); }), armsIn = arms.map(function (a) { return a.filter(function (p) { return Math.hypot(p.x, p.z) < EDGE - 6; }); });
    D.loop = loop; rs = loop.concat(rbC); armsIn.forEach(function (a) { rs = rs.concat(a); });
    function loopNear(x, z) { var b = 0, bd = 1e9; for (var n = 0; n < loop.length; n++) { var dx = loop[n].x - x, dz = loop[n].z - z, dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; b = n; } } return b; }
    D.loopNear = loopNear; D.roads = [loop, rbC.concat([rbC[0]])].concat(armsIn); D.spurs = [];

    // places: the eight steps outside the ring, the four side places inside it; every one is met on the ring
    var P = D.places = [];
    for (s = 0; s < 8; s++) {
      var a = (s + 0.5) / 8 * TAU, li = loopNear(Math.cos(a) * (R + 1.75), Math.sin(a) * (R + 1.75)), p = loop[li], nx = Math.cos(a), nz = Math.sin(a);
      P.push({ kind: 'step', i: s, slug: MC.STEPS[s].slug, name: MC.STEPS[s].name, x: p.x, z: p.z, y: 0, r: 8, li: li, tx: p.tx, tz: p.tz, sx: nx * (R + HW + 9), sz: nz * (R + HW + 9), sy: 0, nx: nx, nz: nz, fx: -nx, fz: -nz, ry: Math.atan2(-nx, -nz), sr: 10, ang: a });
    }
    [['showroom', 'Showroom'], ['packages', 'Packages'], ['papers', 'Papers'], ['contact', 'Contact']].forEach(function (d, n) {
      var a = (n + 0.5) / 4 * TAU, nx = Math.cos(a), nz = Math.sin(a), li = loopNear(nx * (R + 1.75), nz * (R + 1.75)), p = loop[li];
      P.push({ kind: 'side', i: 8 + n, slug: d[0], name: d[1], x: p.x, z: p.z, y: 0, r: 8, li: li, sx: nx * (R - HW - 9), sz: nz * (R - HW - 9), sy: 0, nx: nx, nz: nz, fx: nx, fz: nz, ry: Math.atan2(nx, nz), sr: 12, jx: p.x, jz: p.z, paved: true, ang: a });
    });
    mark('route', 0.2);

    // the height grid (flat inside the city edge, a drop outside so the car turns back) and the road-distance grid
    var cnt = (NX + 1) * (NZ + 1), ix, iz, x, z; H = new Float32Array(cnt); RD = new Float32Array(cnt);
    function rdist(x, z) { var r = Math.hypot(x, z), d = Math.min(Math.abs(r - R), Math.abs(r - RB) + HW - HWB); if (r > RB) d = Math.min(d, Math.abs(x), Math.abs(z)); return Math.min(44, d); }
    for (iz = 0; iz <= NZ; iz++) for (ix = 0; ix <= NX; ix++) { x = X0 + ix * CELL; z = Z0 + iz * CELL; i = iz * (NX + 1) + ix; RD[i] = rdist(x, z); H[i] = Math.hypot(x, z) < EDGE ? 0 : -2.4; }
    D.grid = { H: H, RD: RD, NX: NX, NZ: NZ, CELL: CELL, X0: X0, Z0: Z0, SW: SW, SD: SD };
    water = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0x4fb0cc })); water.visible = false; // the city has no sea; the time-of-day code still tints this
    mark('grid', 0.34);

    // the ground: paving everywhere, asphalt roads on top, kerbs, crossings, lawns
    function over(m, k) { m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -k; return m; }
    function lay(m) { m.matrixAutoUpdate = false; m.updateMatrix(); m.receiveShadow = true; scene.add(m); return m; }
    function worldUV(g, sc) { var p = g.attributes.position, uv = new Float32Array(p.count * 2); for (var k = 0; k < p.count; k++) { uv[k * 2] = p.getX(k) / sc; uv[k * 2 + 1] = p.getZ(k) / sc; } g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g; }
    function arcMesh(r0, r1, a0, a1, mat, y, sc) { var n = Math.max(2, Math.ceil((a1 - a0) * r1 / 3)), v = [], idx = []; for (var k = 0; k <= n; k++) { var a = a0 + (a1 - a0) * k / n, c = Math.cos(a), sn = Math.sin(a); v.push(c * r0, y, sn * r0, c * r1, y, sn * r1); if (k < n) idx.push(k * 2, k * 2 + 2, k * 2 + 1, k * 2 + 1, k * 2 + 2, k * 2 + 3); } var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals(); return lay(new T.Mesh(worldUV(g, sc || 4), mat)); }
    D.arcMesh = arcMesh; D.over = over; D.lay = lay;
    var tile = sidewalkTexture(), gmat = std({ map: tile, color: 0xe9ecf0, roughness: 0.92 }), gg = new T.PlaneGeometry(2400, 2400, 1, 1); gg.rotateX(-PI / 2); lay(new T.Mesh(worldUV(gg, 4.8), gmat)).position.y = -0.02;
    scene.children[scene.children.length - 1].updateMatrix();
    var rmat = over(std({ map: roadTexture(true), roughness: 0.8 }), 2), rmatB = over(std({ map: roadTexture(false), roughness: 0.8 }), 2), plain = over(std({ map: roadTexture(null), roughness: 0.8 }), 3), kerb = over(std({ color: 0xd3d7dc, roughness: 0.8 }), 4);
    D.roadMat = rmat; D.paveMat = over(std({ map: paverTexture(), roughness: 0.9 }), 1); D.paveMat.map.repeat.set(1, 1);
    arms.forEach(function (a) { lay(ribbon(a, HW, 0.02, rmat, 12)); });
    lay(ribbon(ringC, HW, 0.02, rmat, TAU * R / 44, true)); lay(ribbon(rbC, HWB, 0.02, rmatB, TAU * RB / 16, true));
    DIRS.forEach(function (d) { // junctions: plain asphalt over the lane lines where roads meet
      [[R, 10.3], [RB + 2.5, 7.8]].forEach(function (q) { var g = new T.CircleGeometry(q[1], 28); g.rotateX(-PI / 2); g.translate(d[0] * q[0], 0.03, d[1] * q[0]); lay(new T.Mesh(worldUV(g, 14), plain)); });
    });
    // kerbs: a pale edge along every road, left open at the junction mouths
    function kerbs(pts, closed) { lay(ribbon(pts, 0.22, 0.07, kerb, 4, closed)); }
    var gO = (HW + 3.4) / (R + HW), gI = (HW + 3.4) / (R - HW), gB = (HW + 2.2) / (RB + HWB);
    for (s = 0; s < 4; s++) { var a0 = s * PI / 2, a1 = a0 + PI / 2; kerbs(arc(R + HW + 0.2, a0 + gO, a1 - gO)); kerbs(arc(R - HW - 0.2, a0 + gI, a1 - gI)); kerbs(arc(RB + HWB + 0.2, a0 + gB, a1 - gB)); }
    kerbs(circle(RB - HWB - 0.2), true);
    DIRS.forEach(function (d) { [-1, 1].forEach(function (sd) { var ox = -d[1] * (HW + 0.2) * sd, oz = d[0] * (HW + 0.2) * sd; [[RB + HWB + 3.6, R - HW - 3.4], [R + HW + 3.4, 420]].forEach(function (q) { kerbs(line(d[0] * q[0] + ox, d[1] * q[0] + oz, d[0] * q[1] + ox, d[1] * q[1] + oz)); }); }); });
    // zebra crossings on every approach
    var zcv = document.createElement('canvas'); zcv.width = 32; zcv.height = 8; var zg = zcv.getContext('2d'); zg.fillStyle = '#f4f5f2'; zg.fillRect(4, 0, 18, 8);
    var ztex = new T.CanvasTexture(zcv); ztex.wrapS = T.RepeatWrapping; ztex.colorSpace = T.SRGBColorSpace; ztex.anisotropy = 4;
    var zv = [], zuv = [], zi = [];
    function zebra(cx, cz, ax, az, len) { var px = -az, pz = ax, o = zv.length / 3, hl = len / 2, hd = 1.7; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { zv.push(cx + px * hl * q[0] + ax * hd * q[1], 0.05, cz + pz * hl * q[0] + az * hd * q[1]); zuv.push((q[0] + 1) / 2 * len / 1.1, (q[1] + 1) / 2); }); zi.push(o, o + 2, o + 1, o, o + 3, o + 2); }
    DIRS.forEach(function (d, k) { [R - 12.4, R + 12.4, RB + 13.2].forEach(function (rr) { zebra(d[0] * rr, d[1] * rr, d[0], d[1], HW * 2 - 1); }); [-1, 1].forEach(function (sd) { var a = k * PI / 2 + sd * 12.4 / R; zebra(Math.cos(a) * R, Math.sin(a) * R, -Math.sin(a), Math.cos(a), HW * 2 - 1); }); });
    var zgeo = new T.BufferGeometry(); zgeo.setAttribute('position', new T.Float32BufferAttribute(zv, 3)); zgeo.setAttribute('uv', new T.Float32BufferAttribute(zuv, 2)); zgeo.setIndex(zi); zgeo.computeVertexNormals();
    lay(new T.Mesh(zgeo, over(std({ map: ztex, transparent: true, alphaTest: 0.5, roughness: 0.7 }), 5)));
    // road-closed boards where the arms leave the city
    var bar = new K.Bag(); DIRS.forEach(function (d) { for (var k = -2; k <= 2; k++) { var bx = d[0] * (EDGE - 3) - d[1] * k * 3, bz = d[1] * (EDGE - 3) + d[0] * k * 3, ry = Math.atan2(d[0], d[1]); bar.add('satin', K.rbox(2.6, 0.5, 0.12, 0.04), k % 2 ? 0xF4F1EA : 0xE4472E, [bx, 0.95, bz], [0, ry, 0]); bar.add('satin', K.rbox(0.12, 1.1, 0.5, 0.04), 0x3c4147, [bx - d[1] * 1, 0.55, bz + d[0] * 1], [0, ry, 0]); bar.add('satin', K.rbox(0.12, 1.1, 0.5, 0.04), 0x3c4147, [bx + d[1] * 1, 0.55, bz - d[0] * 1], [0, ry, 0]); D.colliders.push({ x: bx, z: bz, r: 1.6 }); } });
    lay(bar.build());
    // the studio plaza in the middle, a lawn ring round it, and lawns between the buildings outside the ring
    var lawnTex = K.groundTexture(), lawnMat = D.lawnMat = over(std({ map: lawnTex, color: 0x86cf5a, roughness: 1 }), 1), pv = new T.CircleGeometry(21.6, 48); pv.rotateX(-PI / 2); lay(new T.Mesh(worldUV(pv, 5), D.paveMat)).position.y = 0.0;
    arcMesh(21.6, 24.6, 0, TAU, lawnMat, 0.04, 6);
    var cuts = P.filter(function (pl) { return pl.kind === 'step'; }).map(function (pl) { return [pl.ang, 0.125]; }).concat(DIRS.map(function (d, k) { return [k * PI / 2, 0.11]; }), [[TAU, 0.11]]).sort(function (m, n) { return m[0] - n[0]; });
    D.lawns = []; for (s = 0; s < cuts.length - 1; s++) { var l0 = cuts[s][0] + cuts[s][1], l1 = cuts[s + 1][0] - cuts[s + 1][1]; if (l1 - l0 > 0.08) { arcMesh(R + HW + 4.5, R + HW + 13, l0, l1, lawnMat, 0.04, 6); D.lawns.push([l0, l1]); } }
    mark('road', 0.58);

    // street trees: one shape, instanced, with the leaf texture and the wind sway
    var lod = (D.q.tier > 1 && !D.q.lite) ? 1 : 0, Scn = MC.Scn, G = Scn.geos(lod), trees = [], r1 = rnd(31);
    function tree(rad, a, sc) { var tx = Math.cos(a) * rad, tz = Math.sin(a) * rad; trees.push([tx, 0, tz, sc * (0.9 + r1() * 0.3), r1() * 6.28, _c.setHSL(0.27 + r1() * 0.05, 0.5, 0.36 + r1() * 0.08).getHex()]); D.colliders.push({ x: tx, z: tz, r: 0.45 }); }
    function clear(a, list, gap) { for (var k = 0; k < list.length; k++) { var dd = Math.abs(((a - list[k] + PI) % TAU + TAU) % TAU - PI); if (dd < gap) return false; } return true; }
    var armA = [0, PI / 2, PI, PI * 1.5], stepA = P.slice(0, 8).map(function (pl) { return pl.ang; }), sideA = P.slice(8).map(function (pl) { return pl.ang; });
    for (s = 0; s < 44; s++) { var ta = (s + 0.5) / 44 * TAU; if (clear(ta, armA, 0.15)) { if (clear(ta, stepA, 0.22)) tree(R + HW + 2.4, ta, 1.7); if (clear(ta, sideA, 0.17)) tree(R - HW - 2.4, ta, 1.7); } }
    for (s = 0; s < 18; s++) { var tb = (s + 0.5) / 18 * TAU; if (clear(tb, [0], 0.7)) tree(23.1, tb, 1.5); }
    D.lawns.forEach(function (l) { var n = Math.max(1, Math.round((l[1] - l[0]) / 0.14)); for (var k = 0; k < n; k++) tree(R + HW + 9.5 + (k % 2) * 2, l[0] + (l[1] - l[0]) * (k + 0.5) / n, 2); });

    function tintMat(m, wind) { // instance colour only where aTint says so; optional sway; leaf/bark detail texture in world space
      m.onBeforeCompile = function (sh) {
        if (wind) sh.uniforms.uWind = D.wind;
        sh.uniforms.uDetail = { value: D.detailTex };
        sh.vertexShader = 'attribute float aTint;\nvarying float vTintA;\nvarying vec3 vWp;\n' + (wind ? 'uniform float uWind;\n' : '') + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vTintA = aTint;\n#ifdef USE_INSTANCING_COLOR\n vColor.xyz = color.rgb * mix(vec3(1.0), instanceColor.xyz, aTint);\n#endif');
        sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n vWp = (instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\n vWp = transformed;\n#endif');
        if (wind) sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n float wy = max(transformed.y, 0.0); float wp = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23; transformed.x += (sin(uWind * 1.7 + wp) + 0.5 * sin(uWind * 3.1 + wp * 1.7)) * 0.022 * wy * wy; transformed.z += cos(uWind * 1.3 + wp * 1.3) * 0.016 * wy * wy;\n#endif');
        sh.fragmentShader = 'varying float vTintA;\nvarying vec3 vWp;\nuniform sampler2D uDetail;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ float lf = texture2D(uDetail, vWp.xz * 0.5 + vWp.yy * 0.17).r; float bk = texture2D(uDetail, vec2((vWp.x + vWp.z) * 0.55, vWp.y * 0.16)).r; float dt = mix(bk, lf, step(0.5, vTintA)); diffuseColor.rgb *= mix(0.6, 1.4, dt); }');
      };
      m.customProgramCacheKey = function () { return 'veg' + (wind ? 1 : 0) + (m.side || 0); }; return m;
    }
    D.wind = { value: 0 }; D.detailTex = K.detailTexture();
    var vm = tintMat(std({ vertexColors: true, roughness: 0.9 }), true);
    D.veg = function (kind, list) { if (list.length && G[kind]) instancedChunks(G[kind], vm, list, !D.q.lite); };
    D.veg('oak', trees); D.vegMat = vm; D.vegCount = trees.length;
    // clouds: soft clusters, white on top and sky blue beneath, drifting slowly over the city
    var cl = [], rc = rnd(77), ncl = D.q.lite ? 14 : 24; for (i = 0; i < ncl; i++) { var ca = i / ncl * 6.28 + rc(), crr = 300 + rc() * 380; cl.push([Math.cos(ca) * crr, 74 + rc() * 70, Math.sin(ca) * crr * 0.85, 26 + rc() * 30, rc() * 6, 0.85 + rc() * 0.3]); }
    var cs2 = lod ? 1 : 0, cgeo = K.puffs([[0, 0, 0, 1, 0.5, cs2 ? 14 : 9, cs2 ? 8 : 5], [1.15, -0.06, 0.2, 0.76, 0.5, cs2 ? 12 : 8, cs2 ? 7 : 5], [-1.05, -0.1, -0.1, 0.7, 0.5, cs2 ? 12 : 8, cs2 ? 7 : 5], [0.45, 0.2, -0.35, 0.62, 0.55, cs2 ? 10 : 7, cs2 ? 6 : 4], [-0.5, 0.16, 0.4, 0.54, 0.5, cs2 ? 10 : 7, cs2 ? 6 : 4], [1.9, -0.12, -0.1, 0.42, 0.45, 8, 5]], 0.3, 5);
    K.vcol(cgeo, function (x, y, z, nx, ny) { var kc = c01(0.55 + ny * 0.7 + y * 0.5); return [0.7 + 0.3 * kc, 0.8 + 0.2 * kc, 0.95 + 0.05 * kc]; });
    cloudMat = new T.MeshBasicMaterial({ vertexColors: true, fog: false }); clouds = new T.InstancedMesh(cgeo, cloudMat, cl.length);
    cl.forEach(function (t, n) { _d.position.set(t[0], t[1], t[2]); _d.scale.set(t[3], t[3] * t[5], t[3] * 0.8); _d.rotation.set(0, t[4], 0); _d.updateMatrix(); clouds.setMatrixAt(n, _d.matrix); }); clouds.frustumCulled = false; clouds.castShadow = false; scene.add(clouds);
    D.tick.push(function (t) { clouds.rotation.y = t * 0.006; D.setTod(todHold != null ? todHold : 0.1 + t / TODLEN); });
    D.setTod(todHold != null ? todHold : 0.1);
    mark('veg', 0.68);

    if (MC.buildPlaces) MC.buildPlaces(mark);
    // colliders into a hash grid
    var CG = 8, cgrid = {}; D.colliders.forEach(function (c) { var x0 = Math.floor((c.x - c.r - 2) / CG), x1 = Math.floor((c.x + c.r + 2) / CG), z0 = Math.floor((c.z - c.r - 2) / CG), z1 = Math.floor((c.z + c.r + 2) / CG); for (var a = x0; a <= x1; a++) for (var b = z0; b <= z1; b++) (cgrid[a + ',' + b] = cgrid[a + ',' + b] || []).push(c); });
    D.collidersNear = function (x, z) { return cgrid[Math.floor(x / CG) + ',' + Math.floor(z / CG)]; };
    window.addEventListener('resize', D.resize); applyQ();
    D.ready = true; D.buildMs = Math.round(performance.now() - t0); mark('ready', 1);
  };

  D.resize = function () {
    if (!renderer) return; var w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); D.vw = w; D.vh = h;
  };

  /* ---------- one frame: called by the single rAF loop in the car module ---------- */
  D.render = function (time, dtMs, boost) {
    sky.position.copy(camera.position); for (var ti = 0; ti < D.tick.length; ti++) D.tick[ti](time, dtMs);
    if (sky.material.uniforms.uT) sky.material.uniforms.uT.value = time; if (water.material.uniforms) water.material.uniforms.uT.value = time; if (D.wind) D.wind.value = time;
    if (D.q.post) { ensurePost(); renderer.setRenderTarget(post.rt); renderer.render(scene, camera); D.calls = renderer.info.render.calls; D.tris = renderer.info.render.triangles; postMat.uniforms.tBloom.value = bloom(); renderer.setRenderTarget(null); postMat.uniforms.tScene.value = post.rt.texture; postMat.uniforms.uT.value = time; postMat.uniforms.uBoost.value = boost || 0; renderer.render(postScene, postCam); }
    else { renderer.render(scene, camera); D.calls = renderer.info.render.calls; D.tris = renderer.info.render.triangles; }
    meter(dtMs);
  };
  D.info = function () { var i = renderer.info; return { calls: D.calls, tris: D.tris, geos: i.memory.geometries, tex: i.memory.textures, progs: i.programs ? i.programs.length : 0 }; };
})();
