/* MindCurator World v225 — Plan A nature/beach/animals, approved sample composition:
   mountain + irregular lake WEST, river NORTH under arched NW bridge to sea, park pond
   centre-west, beach/sea EAST, marina SE. Old north lake loop/connector/spur removed.
   Code-only: displaced erosion terrain, alpha-cut instanced tree line, PBR sets,
   onBeforeCompile GLSL adapted from glsl-studies (MIT, Gokay Aydogan; Hoskins hashes):
   terrain 05_basalt_headland, 01_glacial_trough, 09_granite_tarn, 28_corniced_ridge,
   23_redwood_ravine; liquids 12_deep_water_swell, 08_shoreline_swash_and_retreat,
   13_shore_break, 15_river_riffle_over_cobbles, 14_rain_rings_on_a_pond; foams
   02_breaking_sea_foam_lace_web; fur 04_red_fox_brush + fur/*; materials 01_feather;
   animal 15_feather_barbule_hooklets, 13_fish_scales; leaves/plants alpha fronds;
   construction 08_flemish_brick_bond, 12_dry_stone_wall, 14_cobblestones,
   15_glass_curtain_wall; urban 01_asphalt_aggregate_and_tar_crack,
   04_wet_asphalt_puddle_and_oil_slick, 06_exposed_aggregate_sidewalk_slab,
   07_tactile_paving_truncated_domes, 08_cast_iron_manhole_tread_pattern.
   Tier-gated HD detail (low skips). Ground/geometry: js/nature-logic.js. */
import * as THREE from 'three';
import { solids } from './solids.js?v=225plana2';
import { fuse, merge } from './env.js?v=225plana2';
import { windify } from './kit.js?v=225plana2';
import { LAKE, POND, RIVER, RIVER_LINE, BEACH, SEA, MARINA, BOAT, BRIDGE, bridgeDeckY,
  bridgeLamps, DUCK, BOARDWALK, NATURE_FEATURES, NATURE_ROADS, shorePoint, lakeSD, pondSD,
  riverSD, marinaSD, shoreX, terrainHeight, natureRoadSD } from './nature-logic.js?v=225plana2';
export { NATURE_FEATURES, BRIDGE, bridgeDeckY } from './nature-logic.js?v=225plana2';
function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const std = (o) => new THREE.MeshStandardMaterial(o);
const GLSL_HASH = `float natHash(vec2 p){ vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
  float natNoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(natHash(i),natHash(i+vec2(1,0)),f.x),mix(natHash(i+vec2(0,1)),natHash(i+vec2(1,1)),f.x),f.y); }
  float natFbm(vec2 p){ return .54*natNoise(p)+.27*natNoise(p*2.03+17.)+.13*natNoise(p*4.19-8.)+.06*natNoise(p*8.37); }`;
export function buildNature(env) {
  const tier = env.q ? env.q.tier : 1, low = tier === 0, hi = tier === 2;
  const g = new THREE.Group(); env.scene.add(g);
  const R = rnd(225225);
  const anim = { water: [], ducks: [], ducklings: [], fish: [], birds: [], foam: [], boats: [], t: 0, reeds: null, reedBent: false };
  function detail(mat, kind) {
    if (low) return mat;
    const pat = {
      terrain: `diffuseColor.rgb *= .9+.16*sin(vNatW.y*1.35+natFbm(vNatW.xz*.05)*7.)*smoothstep(.25,.75,1.-vNatN.y);
        diffuseColor.rgb *= .88+.24*natFbm(vNatW.xz*.35);
        diffuseColor.rgb += step(.997,natHash(floor(vNatW.xz*14.)))*smoothstep(24.,40.,vNatW.y)*.35;`,
      sand: `diffuseColor.rgb *= .92+.16*natNoise(vNatW.xz*22.); diffuseColor.rgb *= .96+.07*sin(vNatW.x*2.1+natFbm(vNatW.xz*.4)*9.);`,
      grass: `diffuseColor.rgb *= .82+.36*natFbm(vNatW.xz*.55); diffuseColor.rgb *= .92+.14*natNoise(vNatW.xz*16.);`,
      promenade: `vec2 cell=vec2(vNatW.x*1.4,vNatW.z*.5);
        float joint=smoothstep(.0,.06,min(fract(cell.x),1.-fract(cell.x)))*smoothstep(.0,.05,min(fract(cell.y),1.-fract(cell.y)));
        diffuseColor.rgb *= .72+.28*joint; diffuseColor.rgb *= .9+.2*natHash(floor(vNatW.xz*18.));
        float tactile=smoothstep(140.2,141.,vNatW.x)*smoothstep(142.6,141.8,vNatW.x);
        vec2 dome=fract(vec2(vNatW.x*3.,vNatW.z*3.))-.5;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.55,.14),tactile*smoothstep(.32,.18,length(dome))*.8);`,
      cobble: `vec2 cp=vNatW.xz*1.15+vNatW.yy*.7; vec2 id=floor(cp); vec2 f=fract(cp)-.5;
        diffuseColor.rgb *= .55+.65*smoothstep(.32+.18*natHash(id),.16+.18*natHash(id),length(f));
        diffuseColor.rgb *= .85+.3*natHash(id+7.);`,
      brick: `vec2 bp=vec2((vNatW.x+vNatW.z)*2.2,vNatW.y*4.4); bp.x+=mod(floor(bp.y),2.)*.5;
        float mortar=smoothstep(.0,.07,min(fract(bp.x),1.-fract(bp.x)))*smoothstep(.0,.1,min(fract(bp.y),1.-fract(bp.y)));
        diffuseColor.rgb *= .6+.4*mortar; diffuseColor.rgb *= .88+.24*natHash(floor(bp));`,
      asphalt: `diffuseColor.rgb *= .82+.36*natHash(floor(vNatW.xz*26.));
        diffuseColor.rgb *= 1.-smoothstep(.55,.8,natFbm(vNatW.xz*.12))*.28;
        diffuseColor.rgb *= 1.-smoothstep(1.1,.95,length(vec2(mod(vNatW.x,47.)-23.,mod(vNatW.z,53.)-26.)))*.35;`,
      feather: `diffuseColor.rgb *= .9+.14*sin(vNatUv.x*46.+vNatUv.y*30.+natNoise(vNatUv*18.)*4.);`,
      fur: `diffuseColor.rgb *= .88+.18*sin(vNatUv.x*90.+natNoise(vNatUv*vec2(30.,8.))*7.);`,
      scales: `vec2 sp=vec2(vNatUv.x*22.+mod(floor(vNatUv.y*16.),2.)*.5,vNatUv.y*16.);
        diffuseColor.rgb *= .78+.38*smoothstep(.5,.18,length(fract(sp)-.5));`,
      leaf: `diffuseColor.rgb *= .9+.16*smoothstep(.06,.0,abs(fract(vNatUv.x*9.)-.5)-.42)+.12*natNoise(vNatUv*40.);`,
      glass: `diffuseColor.rgb *= .55+.45*smoothstep(.0,.05,min(fract(vNatUv.x*6.),1.-fract(vNatUv.x*6.)));`
    }[kind];
    if (!pat) return mat;
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = 'varying vec3 vNatW; varying vec3 vNatN; varying vec2 vNatUv;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_UV
            vNatUv=uv;
          #else
            vNatUv=position.xz*0.08;
          #endif
          vNatN=normal; vec4 natWp=vec4(transformed,1.0);
          #ifdef USE_INSTANCING
            natWp=instanceMatrix*natWp;
          #endif
          vNatW=(modelMatrix*natWp).xyz;`);
      sh.fragmentShader = 'varying vec3 vNatW; varying vec3 vNatN; varying vec2 vNatUv;\n' + GLSL_HASH + '\n'
        + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ ' + pat + ' }');
    };
    mat.customProgramCacheKey = () => 'nat-detail-' + kind;
    return mat;
  }
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const pbrSet = (kind, base, cols, strokes) => {
    const S = 256, Hf = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) Hf[i] = R();
    for (let pass = 0; pass < 2; pass++) { const src = Float32Array.from(Hf);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++)
        Hf[y * S + x] = (src[y * S + x] * 2 + src[y * S + (x + 1) % S] + src[y * S + (x + S - 1) % S]
          + src[((y + 1) % S) * S + x] + src[((y + S - 1) % S) * S + x]) / 6; }
    const colC = canvas(S, S, (x, W, H) => { x.fillStyle = base; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 70; i++) { const gx = R() * W, gy = R() * H, r = 24 + R() * 110;
        const gr = x.createRadialGradient(gx, gy, 0, gx, gy, r);
        gr.addColorStop(0, cols[i % cols.length]); gr.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = gr; x.fillRect(gx - r, gy - r, r * 2, r * 2); } strokes(x, W, H); });
    const nrmC = canvas(S, S, (x, W, H) => { const img = x.createImageData(W, H), str = kind === 'rock' || kind === 'bark' ? 2.6 : 1.5;
      for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
        const dx = (Hf[y * S + (xx + 1) % S] - Hf[y * S + (xx + S - 1) % S]) * str;
        const dy = (Hf[((y + 1) % S) * S + xx] - Hf[((y + S - 1) % S) * S + xx]) * str;
        const inv = 1 / Math.hypot(dx, dy, 1), k = (y * W + xx) * 4;
        img.data[k] = (-dx * inv * 0.5 + 0.5) * 255; img.data[k + 1] = (-dy * inv * 0.5 + 0.5) * 255;
        img.data[k + 2] = inv * 255; img.data[k + 3] = 255; } x.putImageData(img, 0, 0); });
    const rghC = canvas(S, S, (x, W, H) => { const img = x.createImageData(W, H);
      for (let i = 0; i < S * S; i++) { const v = 205 + Hf[i] * 50, k = i * 4;
        img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255; } x.putImageData(img, 0, 0); });
    return { map: env.canvasTex(colC, true, 1, 1), normalMap: env.canvasTex(nrmC, false, 1, 1), roughnessMap: env.canvasTex(rghC, false, 1, 1) };
  };
  const blades = (cols, n, len) => (x, W, H) => { x.lineWidth = 1.1;
    for (let i = 0; i < n; i++) { x.strokeStyle = cols[(R() * cols.length) | 0];
      const gx = R() * W, gy = R() * H; x.beginPath(); x.moveTo(gx, gy);
      x.quadraticCurveTo(gx + (R() - 0.5) * 4, gy - len * 0.6, gx + (R() - 0.5) * 7, gy - len * (0.6 + R() * 0.7)); x.stroke(); } };
  const grains = (cols, n) => (x, W, H) => { for (let i = 0; i < n; i++) {
    x.fillStyle = cols[(R() * cols.length) | 0]; x.fillRect(R() * W, R() * H, 1 + R() * 1.8, 1 + R() * 1.8); } };
  const grassPbr = pbrSet('grass', '#47652f', ['rgba(38,70,28,0.25)', 'rgba(104,138,58,0.20)', 'rgba(128,152,74,0.16)'],
    blades(['rgba(52,92,36,0.75)', 'rgba(96,138,56,0.7)', 'rgba(140,170,88,0.55)', 'rgba(34,62,26,0.8)'], 9000, 7));
  const sandPbr = pbrSet('sand', '#cdb287', ['rgba(190,164,118,0.14)', 'rgba(238,224,190,0.12)'],
    grains(['rgba(170,144,100,0.5)', 'rgba(246,236,208,0.55)', 'rgba(140,116,80,0.4)'], 12000)); /* smooth sand, no checker, no dune wedge */
  const rockPbr = pbrSet('rock', '#71695c', ['rgba(88,80,68,0.3)', 'rgba(140,132,116,0.22)', 'rgba(64,58,50,0.3)'],
    (x, W, H) => { for (let i = 0; i < 46; i++) { x.strokeStyle = R() < 0.5 ? 'rgba(52,48,42,0.4)' : 'rgba(156,148,130,0.35)';
      x.lineWidth = 1 + R() * 3; const y = R() * H; x.beginPath(); x.moveTo(0, y);
      x.bezierCurveTo(W * 0.3, y + (R() - 0.5) * 26, W * 0.7, y + (R() - 0.5) * 26, W, y + (R() - 0.5) * 14); x.stroke(); }
      grains(['rgba(50,46,40,0.5)', 'rgba(170,162,144,0.45)'], 5000)(x, W, H); });
  const barkPbr = pbrSet('bark', '#5d4630', ['rgba(66,48,32,0.35)', 'rgba(122,94,62,0.25)'],
    (x, W, H) => { for (let i = 0; i < 130; i++) { x.strokeStyle = R() < 0.55 ? 'rgba(38,26,16,0.65)' : 'rgba(146,114,76,0.5)';
      x.lineWidth = 1.5 + R() * 3.5; const gx = R() * W; x.beginPath(); x.moveTo(gx, -6);
      x.bezierCurveTo(gx + (R() - 0.5) * 16, H * 0.33, gx + (R() - 0.5) * 16, H * 0.66, gx + (R() - 0.5) * 10, H + 6); x.stroke(); } });
  const soilPbr = pbrSet('soil', '#5c4a34', ['rgba(70,54,36,0.3)', 'rgba(128,104,72,0.2)'],
    grains(['rgba(46,36,24,0.6)', 'rgba(150,126,92,0.5)', 'rgba(96,80,56,0.55)'], 9000));
  const leafPbr = pbrSet('leaf', '#3d662c', ['rgba(30,62,24,0.3)', 'rgba(92,138,54,0.25)'],
    (x, W, H) => { for (let i = 0; i < 1500; i++) { x.fillStyle = ['rgba(46,92,34,0.8)', 'rgba(86,138,52,0.75)', 'rgba(128,168,78,0.6)', 'rgba(28,56,22,0.85)'][(R() * 4) | 0];
      x.save(); x.translate(R() * W, R() * H); x.rotate(R() * 6.3);
      x.beginPath(); x.ellipse(0, 0, 3.2 + R() * 3.4, 1.5 + R() * 1.6, 0, 0, 6.283); x.fill(); x.restore(); } });
  const leafCardTex = env.canvasTex(canvas(256, 256, (x, W, H) => { x.clearRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { const a = R() * 6.283, rr = Math.sqrt(R()) * 112;
      x.fillStyle = ['#2e5c26', '#477a32', '#5f9440', '#24491e', '#74a84e'][(R() * 5) | 0];
      x.save(); x.translate(W / 2 + Math.cos(a) * rr, H / 2 + Math.sin(a) * rr * 0.92); x.rotate(R() * 6.3);
      x.beginPath(); x.ellipse(0, 0, 5 + R() * 6, 2.4 + R() * 3, 0, 0, 6.283); x.fill(); x.restore(); } }), true, 1, 1);
  const frondTex = env.canvasTex(canvas(256, 128, (x, W, H) => { x.clearRect(0, 0, W, H);
    x.strokeStyle = '#3d6b2a'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke();
    for (let i = 0; i < 46; i++) { const u = i / 46, gx = u * W, len = (1 - u * 0.55) * H * 0.48;
      x.strokeStyle = ['#2e5c26', '#477a32', '#5f9440', '#74a84e'][i % 4]; x.lineWidth = 3.2;
      x.beginPath(); x.moveTo(gx, H / 2); x.quadraticCurveTo(gx + 16, H / 2 - len * 0.7, gx + 30, H / 2 - len); x.stroke();
      x.beginPath(); x.moveTo(gx, H / 2); x.quadraticCurveTo(gx + 16, H / 2 + len * 0.7, gx + 30, H / 2 + len); x.stroke(); } }), true, 1, 1);
  const asphaltTex = env.canvasTex(canvas(512, 512, (x, W, H) => { x.fillStyle = '#33363b'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 30000; i++) { x.fillStyle = ['rgba(20,22,25,0.16)', 'rgba(92,96,102,0.10)', 'rgba(112,115,120,0.28)'][(R() * 3) | 0];
      x.fillRect(R() * W, R() * H, 1.4, 1.4); } }), true, 1, 1);
  const woodTex = env.canvasTex(canvas(256, 256, (x, W, H) => { x.fillStyle = '#6e4f30'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { const y = R() * H; x.strokeStyle = R() < 0.5 ? 'rgba(52,34,18,0.35)' : 'rgba(168,124,78,0.30)';
      x.lineWidth = 0.8 + R() * 2.4; x.beginPath(); x.moveTo(0, y);
      x.bezierCurveTo(W * 0.3, y + (R() - 0.5) * 9, W * 0.7, y + (R() - 0.5) * 9, W, y + (R() - 0.5) * 5); x.stroke(); } }), true, 1, 1);
  const featherTex = (base, cols) => env.canvasTex(canvas(256, 256, (x, W, H) => {
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    for (let r = 0; r < 18; r++) for (let q = 0; q < 12; q++) { x.fillStyle = cols[(r + q) % cols.length];
      x.beginPath(); x.ellipse(q * 22 + (r % 2) * 11, r * 15, 13, 8, 0.3, 0, 6.283); x.fill(); } }), true, 1, 1);
  const M = {
    grass: detail(std({ ...grassPbr, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 1, envMapIntensity: 0.35 }), 'grass'),
    sand: detail(std({ ...sandPbr, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.96, envMapIntensity: 0.28 }), 'sand'),
    wetMud: std({ ...soilPbr, color: 0x8a7458, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.42, envMapIntensity: 0.7 }),
    asphalt: detail(std({ map: asphaltTex, roughness: 0.82, envMapIntensity: 0.4 }), 'asphalt'),
    paint: std({ color: 0xe6e2d6, roughness: 0.55, emissive: 0x2c2c28, emissiveIntensity: 0.5 }),
    stone: detail(std({ color: 0x9a968c, roughness: 0.9, envMapIntensity: 0.4 }), 'cobble'),
    brick: detail(std({ color: 0x9a5a44, roughness: 0.92, envMapIntensity: 0.3 }), 'brick'),
    rock: std({ ...rockPbr, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.98, envMapIntensity: 0.35 }),
    mountain: detail(std({ ...rockPbr, vertexColors: true, normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.97, envMapIntensity: 0.38 }), 'terrain'),
    trunk: std({ ...barkPbr, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 1 }),
    leaf: detail(std({ ...leafPbr, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 1, envMapIntensity: 0.35 }), 'leaf'),
    leaf2: std({ ...leafPbr, color: 0xb9cfa4, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 1, envMapIntensity: 0.35 }),
    reed: std({ color: 0x4d7a38, roughness: 1 }),
    steel: std({ color: 0x3a3e44, roughness: 0.42, metalness: 0.85 }),
    rail: std({ color: 0x9a6a48, roughness: 0.68, metalness: 0.55, envMapIntensity: 0.6 }),
    lampHead: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.42, 1.22) }),
    foam: new THREE.MeshBasicMaterial({ color: 0xf4f8f6, transparent: true, opacity: 0.5, depthWrite: false }),
    bed: std({ ...soilPbr, color: 0x5f7a66, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.85, envMapIntensity: 0.3 }),
    wood: std({ map: woodTex, bumpMap: woodTex, bumpScale: 0.3, roughness: 0.92, envMapIntensity: 0.3 }),
    woodDark: std({ color: 0x5d4226, roughness: 0.92, envMapIntensity: 0.28 }),
    promenade: detail(std({ color: 0x9a7a52, roughness: 0.94, envMapIntensity: 0.3 }), 'promenade'),
    hullWhite: std({ color: 0xf2efe8, roughness: 0.32, envMapIntensity: 0.9 }),
    hullBlue: std({ color: 0x1d5f7a, roughness: 0.4, envMapIntensity: 0.8 }),
    yachtGlass: detail(std({ color: 0x18303e, roughness: 0.12, metalness: 0.4, envMapIntensity: 1.4 }), 'glass'),
    sail: std({ color: 0xf6f1e4, roughness: 0.85, side: THREE.DoubleSide })
  };
  windify(M.leaf, low ? 0 : 0.06); windify(M.leaf2, low ? 0 : 0.06); windify(M.reed, low ? 0 : 0.05, [0.2, 1.4]);
  function waterMat(mode, amp) {
    const m = new THREE.MeshPhysicalMaterial({ color: 0x1d6a7a, roughness: 0.07, metalness: 0.05,
      transparent: true, opacity: 0.9, envMapIntensity: 1.55, depthWrite: false });
    const u = { uT: { value: 0 }, uAmp: { value: low ? amp * 0.5 : amp },
      uMode: { value: { lake: 0, river: 1, sea: 2, pond: 3, marina: 4 }[mode] } };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = 'uniform float uT, uAmp, uMode; varying vec3 vNatP;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vNatP=position;
          transformed.y += uAmp*(sin(position.x*0.11+uT*0.9)*sin(position.z*0.09-uT*0.7)*0.7
            + sin(position.x*0.42-uT*1.6)*sin(position.z*0.36+uT*1.3)*0.3);`);
      sh.fragmentShader = ('uniform float uT, uMode; varying vec3 vNatP;\n' + GLSL_HASH + '\n') + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 wp=vNatP.xz;
          if (uMode<0.5) { float ld=length((wp-vec2(${LAKE.x.toFixed(1)},${LAKE.z.toFixed(1)}))/vec2(${LAKE.rx.toFixed(1)},${LAKE.rz.toFixed(1)}));
            float depthK=smoothstep(1.0,0.25,ld);
            diffuseColor.rgb=mix(vec3(0.24,0.52,0.50),vec3(0.03,0.23,0.32),depthK);
            diffuseColor.a=mix(0.62,0.94,depthK);
            vec2 cp=wp*0.55;
            float ca=sin(cp.x+sin(cp.y*1.3+uT*0.9)*2.2+uT*0.7)*sin(cp.y+sin(cp.x*1.1-uT*0.8)*2.2-uT*0.6);
            diffuseColor.rgb+=vec3(0.10,0.16,0.15)*pow(max(ca,0.0),3.0)*(1.0-depthK*0.75);
          } else if (uMode<1.5) { float riffle=natFbm(vec2(wp.x*0.9-uT*2.6,wp.y*1.7));
            diffuseColor.rgb=mix(vec3(0.10,0.42,0.46),vec3(0.35,0.68,0.68),smoothstep(.45,.85,riffle));
            diffuseColor.rgb+=vec3(.25)*smoothstep(.78,.95,riffle); diffuseColor.a=0.88;
          } else if (uMode<2.5) { float shore=184.+9.*sin(wp.y*0.011+0.8)+5.*sin(wp.y*0.027-1.2)-26.*exp(-pow(wp.y-85.,2.)/(2.*52.*52.));
            float dShore=wp.x-shore; float depthK=smoothstep(0.,55.,dShore);
            diffuseColor.rgb=mix(vec3(0.16,0.62,0.66),vec3(0.02,0.30,0.52),depthK);
            diffuseColor.a=mix(0.72,0.96,depthK);
            float lace=natFbm(wp*vec2(0.55,0.9)+vec2(-uT*0.7,0.));
            float foamBand=smoothstep(7.,1.,abs(dShore-sin(uT*0.55+wp.y*0.05)*2.2))*smoothstep(.38,.72,lace);
            float breakFoam=smoothstep(3.,0.,abs(dShore-14.-sin(uT*.4+wp.y*.03)*3.))*smoothstep(.5,.8,lace);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.96,0.99,0.98),clamp(foamBand+breakFoam*.7,0.,1.));
            diffuseColor.a=max(diffuseColor.a,clamp(foamBand+breakFoam,0.,1.)*0.95);
          } else if (uMode<3.5) { diffuseColor.rgb=vec3(0.10,0.38,0.40); diffuseColor.a=0.86;
            vec2 cell=floor(wp*0.55); vec2 c=(cell+vec2(natHash(cell),natHash(cell+9.)))/0.55;
            diffuseColor.rgb+=vec3(.18,.22,.2)*smoothstep(.14,.0,abs(length(wp-c)-fract(uT*0.35+natHash(cell+3.))*1.7));
          } else { diffuseColor.rgb=vec3(0.05,0.42,0.52); diffuseColor.a=0.92;
            diffuseColor.rgb+=vec3(.04,.08,.07)*natFbm(wp*.4+uT*.15); }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          normal=normalize(normal+(viewMatrix*vec4(
            sin(vNatP.x*1.9+vNatP.z*0.7+uT*2.1)*0.055+sin(vNatP.x*4.7-uT*3.1)*0.022,0.0,
            cos(vNatP.z*1.6-vNatP.x*0.5-uT*1.8)*0.055+cos(vNatP.z*5.3+uT*2.7)*0.022,0.0)).xyz);`);
    };
    m.customProgramCacheKey = () => 'nat-water-' + mode;
    anim.water.push(u); return m;
  }
  function flatMesh(geo, mat, y, order) { const m = new THREE.Mesh(geo, mat); m.position.y = y;
    m.receiveShadow = true; if (order) m.renderOrder = order; g.add(m); return m; }
  function meshFrom(pos, uv, idx) { const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const nor = new Float32Array(pos.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx); return geo; }
  function rect(x0, z0, x1, z1, uvM, segX, segZ) {
    const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, segX || 1, segZ || 1);
    geo.rotateX(-Math.PI / 2); geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / uvM, p.getZ(i) / uvM);
    return geo;
  }
  function ribbon(pts, hw, uvM, yFn) { const pos = [], uv = [], idx = [];
    pts.forEach((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)];
      let dx = q[0] - o[0], dz = q[1] - o[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      const h = typeof hw === 'function' ? hw(p, i) : hw, y = yFn ? yFn(p, i) : 0;
      pos.push(p[0] - dz * h, y, p[1] + dx * h, p[0] + dz * h, y, p[1] - dx * h);
      uv.push(p[0] / uvM, p[1] / uvM, p[0] / uvM, p[1] / uvM);
      if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    return meshFrom(pos, uv, idx);
  }
  function ellipseDisc(cx, cz, rx, rz, rings, segs, uvM, offFn) {
    const pos = [cx, 0, cz], uv = [cx / uvM, cz / uvM], idx = [];
    for (let i = 1; i <= rings; i++) for (let j = 0; j < segs; j++) {
      const a = j / segs * Math.PI * 2, k = i / rings, o = offFn ? offFn(a) : 0;
      const x = cx + Math.cos(a) * (rx * k + o * k), z = cz + Math.sin(a) * (rz * k + o * k);
      pos.push(x, 0, z); uv.push(x / uvM, z / uvM); }
    for (let j = 0; j < segs; j++) idx.push(0, 1 + (j + 1) % segs, 1 + j);
    for (let i = 0; i < rings - 1; i++) for (let j = 0; j < segs; j++) {
      const a = 1 + i * segs + j, b = 1 + i * segs + (j + 1) % segs, c = a + segs, d = b + segs;
      idx.push(a, d, c, a, b, d); }
    return meshFrom(pos, uv, idx);
  }
  function shoreAnnulus(off0, off1, segs, uvM) { const pos = [], uv = [], idx = [];
    for (let j = 0; j <= segs; j++) { const a = j / segs * Math.PI * 2;
      for (const off of [off0, off1]) { const p = shorePoint(a, off);
        pos.push(p.x, 0, p.z); uv.push(p.x / uvM, p.z / uvM); } }
    for (let j = 0; j < segs; j++) { const a = j * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    return meshFrom(pos, uv, idx);
  }
  const box = (mat, w, h, d, x, y, z, ry, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); if (ry) m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true;
    (parent || g).add(m); return m; };
  const sph = (mat, r, sx, sy, sz, x, y, z, parent) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat);
    m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; if (parent) parent.add(m); return m; };

  /* ---------- ground composition (sample: west nature, centre city, east beach) ---------- */
  flatMesh(rect(-440, -340, -104, -58, 15), M.grass, 0.165);            /* west forest floor */
  flatMesh(rect(-440, -340, 150, -196, 15), M.grass, 0.16);             /* north bank meadow */
  flatMesh(rect(112, -196, 134, 152, 15), M.grass, 0.155);              /* east lawn before promenade */
  flatMesh(shoreAnnulus(-3, 8, 180, 7), M.sand, 0.2);                   /* lake sand shore */
  flatMesh(shoreAnnulus(-2.4, 2.8, 180, 5), M.wetMud, 0.215);           /* wet mud edge */
  flatMesh(ellipseDisc(LAKE.x, LAKE.z, LAKE.rx, LAKE.rz, 6, 128, 9,
    (a) => (shorePoint(a, 2.5).x - LAKE.x) / Math.cos(a) - LAKE.rx || 0), M.bed, 0.12);
  flatMesh(ribbon(RIVER_LINE, RIVER.half + 3.5, 7), M.sand, 0.19);      /* river banks */
  flatMesh(ribbon(RIVER_LINE, RIVER.half + 1, 9), M.bed, 0.12);         /* river bed */
  flatMesh(ellipseDisc(POND.x, POND.z, POND.rx + 2.5, POND.rz + 2.5, 3, 72, 5), M.stone, 0.24);
  flatMesh(ellipseDisc(POND.x, POND.z, POND.rx, POND.rz, 4, 72, 7), M.bed, 0.15);
  { /* beach sand EAST: strip from x=150 to the curved shoreline (+under wash) */
    const pts = []; for (let z = -214; z <= 214; z += 8) pts.push(z);
    const pos = [], uv = [], idx = [];
    pts.forEach((z, i) => { const sx = shoreX(z) + 7;
      pos.push(BEACH.x0, 0, z, sx, 0, z); uv.push(BEACH.x0 / 22, z / 22, sx / 22, z / 22);
      if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    flatMesh(meshFrom(pos, uv, idx), M.sand, 0.2);
    const pos2 = [], uv2 = [], idx2 = [];                                /* wet-sand band at wash */
    pts.forEach((z, i) => { const sx = shoreX(z);
      pos2.push(sx - 8, 0, z, sx + 3, 0, z); uv2.push((sx - 8) / 9, z / 9, (sx + 3) / 9, z / 9);
      if (i > 0) { const a = (i - 1) * 2; idx2.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    const wet = flatMesh(meshFrom(pos2, uv2, idx2),
      std({ color: 0xa8895e, roughness: 0.45, transparent: true, opacity: 0.55, depthWrite: false, envMapIntensity: 0.6 }), 0.215, 2);
    wet.material.polygonOffset = true; wet.material.polygonOffsetFactor = -2;
  }
  /* promenade: sand-stone footpath x~138, detouring east round Go-Live rim */
  flatMesh(ribbon([[138, -192], [138, -54], [145, -40], [145, 8], [138, 24], [138, 152]], 4, 5), M.promenade, 0.22);
  flatMesh(ribbon([[142.2, -192], [142.2, -54], [149.2, -40], [149.2, 8], [142.2, 24], [142.2, 152]], 0.18, 5), M.stone, 0.225);

  /* ---------- water ---------- */
  flatMesh(ellipseDisc(LAKE.x, LAKE.z, LAKE.rx, LAKE.rz, hi ? 20 : 13, hi ? 180 : 128, 8,
    (a) => (shorePoint(a, 0.4).x - LAKE.x) / (Math.cos(a) || 1e-6) - LAKE.rx || 0),
    waterMat('lake', 0.035), LAKE.waterY, 3);
  flatMesh(ribbon(RIVER_LINE, RIVER.half, 8), waterMat('river', 0.03), RIVER.waterY, 3);
  flatMesh(ellipseDisc(POND.x, POND.z, POND.rx, POND.rz, 8, 72, 6), waterMat('pond', 0.012), POND.waterY, 3);
  flatMesh(rect(148, -262, 540, 262, 30, hi ? 72 : 44, hi ? 64 : 40), waterMat('sea', 0.13), SEA.waterY, 3);
  flatMesh(ellipseDisc(MARINA.x, MARINA.z, MARINA.rx, MARINA.rz, 8, 96, 10), M.bed, 0.08);
  flatMesh(ellipseDisc(MARINA.x, MARINA.z, MARINA.rx, MARINA.rz, 10, 96, 10), waterMat('marina', 0.02), MARINA.waterY, 3);
  { const f = flatMesh(shoreAnnulus(-1.8, -0.15, 180, 6), M.foam.clone(), LAKE.waterY + 0.012, 4);
    f.material.opacity = 0.28; anim.foam.push({ m: f, ph: 0, pulse: true }); }

  /* ---------- nature roads + white markings (bridge road drawn as deck below) ---------- */
  for (const road of NATURE_ROADS) {
    flatMesh(ribbon(road.pts, road.half, 8), M.asphalt, 0.18);
    for (const p of road.pts) flatMesh(ellipseDisc(p[0], p[1], road.half, road.half, 2, 28, 8), M.asphalt, 0.181);
    const dashes = [];
    for (let i = 0; i + 1 < road.pts.length; i++) {
      const [ax, az] = road.pts[i], [bx, bz] = road.pts[i + 1], L = Math.hypot(bx - ax, bz - az);
      for (let s = 3; s < L - 1; s += 6) dashes.push([ax + (bx - ax) * s / L, az + (bz - az) * s / L, Math.atan2(bx - ax, bz - az)]);
    }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.012, 2.6), M.paint, dashes.length);
    const d = new THREE.Object3D();
    dashes.forEach((s, i) => { d.position.set(s[0], 0.19, s[1]); d.rotation.set(0, s[2], 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
    im.receiveShadow = true; g.add(im);
  }

  /* ---------- arched bridge NW: deck, girders, brick abutments, rails, lamps ---------- */
  {
    const SEG = 28, z0 = BRIDGE.z - BRIDGE.halfSpan - 4, z1 = BRIDGE.z + BRIDGE.halfSpan + 4;
    for (let i = 0; i < SEG; i++) {
      const za = z0 + (z1 - z0) * i / SEG, zb = z0 + (z1 - z0) * (i + 1) / SEG, zm = (za + zb) / 2;
      const y = bridgeDeckY(zm), len = zb - za + 0.08;
      const deck = box(M.asphalt, BRIDGE.width, 0.42, len, BRIDGE.x, y - 0.21, zm);
      deck.rotation.x = -Math.atan2(bridgeDeckY(zb) - bridgeDeckY(za), zb - za);
      for (const s of [-1, 1]) { const gir = box(M.stone, 0.36, 0.9, len, BRIDGE.x + s * (BRIDGE.width / 2 - 0.18), y - 0.58, zm);
        gir.rotation.x = deck.rotation.x; }
      if (i % 2 === 0) { const dash = box(M.paint, 0.14, 0.014, 1.5, BRIDGE.x, y + 0.01, zm); dash.rotation.x = deck.rotation.x; }
    }
    for (const s of [-1, 1]) { /* piers on both banks, below deck */
      const z = BRIDGE.z + s * 12.5;
      box(M.brick, BRIDGE.width - 0.8, 2.6, 2.2, BRIDGE.x, bridgeDeckY(z) - 1.7, z);
      box(M.brick, BRIDGE.width + 2.4, 1.1, 3.4, BRIDGE.x, 0.35, BRIDGE.z + s * (BRIDGE.halfSpan + 3.4)); /* abutment */
    }
    const posts = [];
    for (const s of [-1, 1]) { let prev = null;
      for (let i = 0; i <= 22; i++) { const z = z0 + (z1 - z0) * i / 22, y = bridgeDeckY(z);
        const x = BRIDGE.x + s * (BRIDGE.width / 2 - 0.32); posts.push([x, y + 0.52, z]);
        if (prev) { for (const h of [1.02, 0.58]) {
            const a = new THREE.Vector3(prev[0], prev[1] + h, prev[2]), b = new THREE.Vector3(x, y + h, z);
            const dir = b.clone().sub(a), rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, dir.length(), 8), M.rail);
            rail.position.copy(a).addScaledVector(dir, 0.5);
            rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
            rail.castShadow = true; g.add(rail); }
          solids.seg(prev[0], prev[2], x, z, 0.1); }
        prev = [x, y, z]; } }
    const pim = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.045, 1.05, 8), M.rail, posts.length);
    { const d = new THREE.Object3D(); posts.forEach((p, i) => { d.position.set(p[0], p[1], p[2]);
      d.rotation.set(0, 0, 0); d.updateMatrix(); pim.setMatrixAt(i, d.matrix); }); }
    pim.castShadow = true; g.add(pim);
    for (const lamp of bridgeLamps()) { /* pole AND head outside deck */
      const y = bridgeDeckY(lamp.z);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 4.6, 10), M.steel);
      pole.position.set(lamp.x, y + 2.3, lamp.z); pole.castShadow = true; g.add(pole);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, Math.abs(lamp.x - lamp.headX) + 0.1, 8), M.steel);
      arm.position.set((lamp.x + lamp.headX) / 2, y + 4.58, lamp.z); arm.rotation.z = Math.PI / 2; g.add(arm);
      box(M.lampHead, 0.3, 0.09, 0.9, lamp.headX, y + 4.62, lamp.z);
      solids.circle(lamp.x, lamp.z, 0.12);
    }
  }

  /* ---------- mountain terrain NW: one displaced erosion mesh, PBR by height/slope ---------- */
  {
    const SEGX = low ? 72 : hi ? 150 : 110, SEGZ = low ? 60 : hi ? 124 : 92;
    const geo = new THREE.PlaneGeometry(336, 282, SEGX, SEGZ);
    geo.rotateX(-Math.PI / 2); geo.translate(-272, 0, -199);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i);
      p.setY(i, 0.14 + terrainHeight(x, z)); uv.setXY(i, x / 9, z / 9); }
    geo.computeVertexNormals();
    const nor = geo.attributes.normal, cols = new Float32Array(p.count * 3), c = new THREE.Color();
    const cGrass = new THREE.Color(0x4d6b34), cForest = new THREE.Color(0x2f4c26),
      cRock = new THREE.Color(0x7a7264), cScree = new THREE.Color(0x8d8474), cSnow = new THREE.Color(0xeef2f6);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), slope = 1 - nor.getY(i);
      c.copy(cGrass).lerp(cForest, Math.min(1, y / 16));
      if (slope > 0.14) c.lerp(cRock, Math.min(1, (slope - 0.14) * 3.4));       /* steep = bare rock */
      if (y > 24 && slope <= 0.3) c.lerp(cScree, Math.min(0.8, (y - 24) / 22));
      if (y > 33 && slope < 0.34) c.lerp(cSnow, Math.min(1, (y - 33) / 9));      /* snow height+slope */
      const v = 0.92 + 0.16 * Math.sin(p.getX(i) * 0.7 + p.getZ(i) * 0.53);
      cols.set([c.r * v, c.g * v, c.b * v], i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const mesh = new THREE.Mesh(geo, M.mountain);
    mesh.receiveShadow = true; mesh.castShadow = !low; g.add(mesh);
    /* alpha-cut instanced tree line on lower slopes + forest edge */
    const card = (() => { const pos = [], uvs = [], idx = [];
      for (const ry of [0, Math.PI / 2]) { const b = pos.length / 3, cs = Math.cos(ry), sn = Math.sin(ry);
        for (const [lx, ly] of [[-1, 0], [1, 0], [1, 2], [-1, 2]]) { pos.push(lx * cs, ly, lx * sn); uvs.push((lx + 1) / 2, ly / 2); }
        idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
      const cg = new THREE.BufferGeometry();
      cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      cg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      const n2 = new Float32Array(pos.length); for (let i = 1; i < n2.length; i += 3) n2[i] = 1;
      cg.setAttribute('normal', new THREE.BufferAttribute(n2, 3)); cg.setIndex(idx); return cg; })();
    const treeMat = std({ map: leafCardTex, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.35 });
    windify(treeMat, low ? 0 : 0.05, [0.4, 2]);
    const want = low ? 200 : hi ? NATURE_FEATURES.treelineCards : 320;
    const cards = new THREE.InstancedMesh(card, treeMat, want);
    const d = new THREE.Object3D(); let placed = 0;
    for (let i = 0; i < want * 10 && placed < want; i++) {
      const x = -435 + R() * 300, z = -335 + R() * 265, y = terrainHeight(x, z);
      if (y < 1.0 || y > 27) continue;
      if (lakeSD(x, z) < 6 || riverSD(x, z) < 6 || natureRoadSD(x, z) < 8) continue;
      const sc = 2.4 + R() * 2.8;
      d.position.set(x, 0.14 + y - 0.3, z); d.rotation.set(0, R() * Math.PI, 0); d.scale.set(sc, sc, sc);
      d.updateMatrix(); cards.setMatrixAt(placed++, d.matrix);
    }
    cards.count = placed; cards.castShadow = !low; g.add(cards);
  }
  /* ---------- forest trees (instanced trunk + displaced canopy / layered pine) ---------- */
  const clearOf = (x, z, m) => natureRoadSD(x, z) > (m || 6) && lakeSD(x, z) > 7 && riverSD(x, z) > 6
    && pondSD(x, z) > 5 && marinaSD(x, z) > 6 && Math.hypot(x - 145, z - 165) > 24
    && Math.hypot(x + 205, z - 35) > 24 && !(x > -178 && x < -102 && z > -45 && z < 41);
  {
    const n = Math.round(NATURE_FEATURES.forestTrees * (low ? 0.6 : 1)), spots = [];
    for (let i = 0; i < n * 8 && spots.length < n; i++) {
      let x, z; const zone = R();
      if (zone < 0.5) { x = -430 + R() * 290; z = -335 + R() * 260; }        /* west mountain forest */
      else if (zone < 0.72) { x = -150 + R() * 260; z = -252 + R() * 34; }   /* north bank */
      else if (zone < 0.88) { x = -150 + R() * 34; z = -190 + R() * 120; }   /* lake east shore, sparse */
      else { x = 118 + R() * 14; z = -185 + R() * 330; }                     /* promenade lawn */
      if (!clearOf(x, z, 7) || terrainHeight(x, z) > 24) continue;
      if (x > 100 && z > -55 && z < 25) continue;                            /* Go-Live rim clear */
      if (spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 8)) continue;
      spots.push([x, z, 5.5 + R() * 4.5, 0.18 + terrainHeight(x, z)]);
    }
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.26, 2.6, 9), M.trunk, spots.length);
    const canopyGeo = new THREE.IcosahedronGeometry(1.9, hi ? 2 : 1);
    { const p = canopyGeo.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i);
        const k = 1 + 0.2 * Math.sin(v.x * 2.6 + v.y * 3.1) + 0.14 * Math.sin(v.z * 3.4 - v.x * 1.8);
        p.setXYZ(i, v.x * k, v.y * k * 0.86, v.z * k); } canopyGeo.computeVertexNormals(); }
    const canopy = new THREE.InstancedMesh(canopyGeo, M.leaf, spots.length);
    const pineGeo = merge([0, 1, 2, 3].map((i) => { const cg = new THREE.ConeGeometry(1.85 - i * 0.42, 1.9, 11);
      cg.translate(0, -1.7 + i * 1.12, 0); return cg; }));                  /* layered pine tiers, no single cones */
    const pine = new THREE.InstancedMesh(pineGeo, M.leaf2, spots.length);
    const d = new THREE.Object3D(); let ci = 0, pi = 0;
    spots.forEach(([x, z, h, gy], i) => {
      d.rotation.set(0, R() * 3, 0); d.scale.set(1, h / 6.5, 1);
      d.position.set(x, gy + 1.3 * h / 6.5, z); d.updateMatrix(); trunk.setMatrixAt(i, d.matrix);
      if (i % 3 === 2) { d.position.set(x, gy + h * 0.72, z); d.scale.set(h / 6.5, h / 6.5, h / 6.5); d.updateMatrix(); pine.setMatrixAt(pi++, d.matrix); }
      else { d.position.set(x, gy + h * 0.78, z); d.scale.set(h / 5.2, h / 6.4, h / 5.2); d.updateMatrix(); canopy.setMatrixAt(ci++, d.matrix); }
      if (gy < 1) solids.circle(x, z, 0.3);
    });
    canopy.count = ci; pine.count = pi;
    trunk.castShadow = canopy.castShadow = pine.castShadow = !low;
    g.add(trunk, canopy, pine);
  }
  /* ---------- reeds / rocks / lily / flowers (instanced) ---------- */
  {
    const n = Math.round(NATURE_FEATURES.lake.reeds * (low ? 0.55 : 1));
    const reed = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 1.7, 6), M.reed, n);
    const d = new THREE.Object3D(); let placed = 0; const reedData = [];
    for (let i = 0; i < n * 3 && placed < n; i++) {
      let x, z;
      if (i % 5 === 4) { const a = R() * 6.283; x = POND.x + Math.cos(a) * (POND.rx - 1 + R() * 2.4);
        z = POND.z + Math.sin(a) * (POND.rz - 1 + R() * 2.4); }
      else { const a = R() * 6.283, p = shorePoint(a, -2.5 + R() * 4.5); x = p.x; z = p.z; }
      if (riverSD(x, z) < -2) continue;
      const h = 0.8 + R() * 0.9;
      d.position.set(x, 0.18 + h * 0.42, z); d.rotation.set((R() - 0.5) * 0.22, R() * 3, (R() - 0.5) * 0.22);
      d.scale.set(1, h, 1); d.updateMatrix(); reed.setMatrixAt(placed++, d.matrix);
      reedData.push({ x, y: d.position.y, z, rx: d.rotation.x, ry: d.rotation.y, rz: d.rotation.z, h });
    }
    reed.count = placed; g.add(reed); anim.reeds = { mesh: reed, data: reedData };
  }
  {
    const rockGeo = new THREE.IcosahedronGeometry(1, low ? 1 : 2);
    { const p = rockGeo.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i);
        const k = 1 + 0.22 * Math.sin(v.x * 4.1 + v.y * 3.3) + 0.15 * Math.sin(v.z * 5.2 - v.y * 2.1);
        p.setXYZ(i, v.x * k, v.y * k * 0.78, v.z * k); } rockGeo.computeVertexNormals(); }
    const n = NATURE_FEATURES.rocks + 90; /* + marina breakwater rocks */
    const rocks = new THREE.InstancedMesh(rockGeo, M.rock, n);
    const d = new THREE.Object3D(); let placed = 0;
    const putRock = (x, y, z, s) => { if (placed >= n) return;
      d.position.set(x, y, z); d.rotation.set(R() * 3, R() * 3, R() * 3);
      d.scale.set(s, s * (0.6 + R() * 0.5), s); d.updateMatrix(); rocks.setMatrixAt(placed++, d.matrix); };
    for (let i = 0; i < 90; i++) { /* curved breakwater, east side of marina basin */
      const a = -1.25 + (i / 89) * 2.5, rr = 1 + (R() - 0.5) * 0.05;
      putRock(MARINA.x + Math.cos(a) * MARINA.rx * rr, 0.35 + R() * 0.7, MARINA.z + Math.sin(a) * MARINA.rz * rr, 1.1 + R() * 1.3);
    }
    for (let i = 0; i < NATURE_FEATURES.rocks * 4 && placed < n; i++) {
      let x, z;
      if (i % 3 === 0) { const p = shorePoint(R() * 6.283, 3 + R() * 8); x = p.x; z = p.z; }
      else if (i % 3 === 1) { x = -180 + R() * 340; z = -205 + (R() < 0.5 ? -1 : 1) * (11 + R() * 4); }
      else { x = 152 + R() * 22; z = -190 + R() * 380; }
      if (!clearOf(x, z, 4)) continue;
      const s = 0.35 + R() * 1.15;
      putRock(x, 0.16 + s * 0.32, z, s);
      if (s > 0.95) solids.circle(x, z, s * 0.8);
    }
    rocks.count = placed; rocks.castShadow = !low; rocks.receiveShadow = true; g.add(rocks);
    /* shore stones at lake waterline */
    const stones = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9),
      std({ color: 0x8d8a80, roughness: 0.92, envMapIntensity: 0.35 }), low ? 40 : 80);
    let sp = 0;
    for (let i = 0; i < 240 && sp < stones.count; i++) {
      const p = shorePoint(R() * 6.283, -0.6 + R() * 2.4), s = 0.3 + R() * 0.75;
      d.position.set(p.x, 0.22 + s * 0.28, p.z); d.rotation.set(0, R() * 3, 0);
      d.scale.set(s, s * 0.62, s * (0.75 + R() * 0.4)); d.updateMatrix(); stones.setMatrixAt(sp++, d.matrix);
    }
    stones.count = sp; stones.castShadow = stones.receiveShadow = true; g.add(stones);
  }
  {
    const lilyM = std({ color: 0x2f6b34, roughness: 0.65, envMapIntensity: 0.5, side: THREE.DoubleSide });
    const flowerM = std({ color: 0xf2c9d8, roughness: 0.6 });
    for (let i = 0; i < (low ? 16 : 34); i++) {
      const pond = i % 3 === 2, a = R() * 6.283;
      const p = pond ? { x: POND.x + Math.cos(a) * POND.rx * (0.45 + R() * 0.45), z: POND.z + Math.sin(a) * POND.rz * (0.45 + R() * 0.45) }
        : shorePoint(a, -5 - R() * 14);
      const pad = new THREE.Mesh(new THREE.CircleGeometry(0.45 + R() * 0.55, 22, 0.35, 5.6), lilyM);
      pad.rotation.x = -Math.PI / 2; pad.rotation.z = R() * 6.3;
      pad.position.set(p.x, (pond ? POND.waterY : LAKE.waterY) + 0.015, p.z); pad.receiveShadow = true; g.add(pad);
      if (i % 4 === 0) sph(flowerM, 0.13, 1, 0.72, 1, p.x + 0.3, (pond ? POND.waterY : LAKE.waterY) + 0.09, p.z + 0.2, g);
    }
    const n = Math.round(NATURE_FEATURES.flowers * (low ? 0.5 : 1));
    const flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), std({ roughness: 0.8, envMapIntensity: 0.4 }), n);
    const d = new THREE.Object3D(), c = new THREE.Color(), cols = [0xe8e4f2, 0xf2c94c, 0xe88ca0, 0xf6f2e8];
    let placed = 0;
    for (let i = 0; i < n * 4 && placed < n; i++) {
      const park = i % 2 === 0;
      const x = park ? -172 + R() * 64 : -300 + R() * 180, z = park ? -40 + R() * 76 : -260 + R() * 190;
      if (pondSD(x, z) < 3 || lakeSD(x, z) < 8 || natureRoadSD(x, z) < 3) continue;
      d.position.set(x, 0.42 + R() * 0.18, z); d.rotation.set(0, 0, 0);
      const s = 0.7 + R() * 0.9; d.scale.set(s, s * 0.75, s); d.updateMatrix();
      flowers.setMatrixAt(placed, d.matrix);
      flowers.setColorAt(placed, c.setHex(cols[(R() * cols.length) | 0])); placed++;
    }
    flowers.count = placed; g.add(flowers);
  }
  /* ---------- lake boardwalk SE shore: continuous planks, posts, handrail ---------- */
  {
    const SEG = low ? 84 : BOARDWALK.planks;
    const planks = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.09, BOARDWALK.plankDepth), M.wood, SEG);
    const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 1.05, 8), M.woodDark, SEG);
    const rails = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 8), M.woodDark, SEG - 1);
    const d = new THREE.Object3D(); let prevPost = null;
    for (let i = 0; i < SEG; i++) {
      const a = BOARDWALK.a0 + (BOARDWALK.a1 - BOARDWALK.a0) * i / (SEG - 1);
      const p = shorePoint(a, BOARDWALK.off);
      d.position.set(p.x, 0.52, p.z); d.rotation.set(0, -a, 0); d.scale.set(1, 1, 1); d.updateMatrix();
      planks.setMatrixAt(i, d.matrix);
      const q = shorePoint(a, BOARDWALK.off - 1.18);
      d.position.set(q.x, 1.0, q.z); d.updateMatrix(); posts.setMatrixAt(i, d.matrix);
      if (prevPost) { const A = new THREE.Vector3(prevPost[0], 1.52, prevPost[1]), B = new THREE.Vector3(q.x, 1.52, q.z);
        const dir = B.clone().sub(A);
        d.position.copy(A).addScaledVector(dir, 0.5);
        d.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        d.scale.set(1, dir.length(), 1); d.updateMatrix(); rails.setMatrixAt(i - 1, d.matrix);
        d.quaternion.identity(); d.scale.set(1, 1, 1); }
      prevPost = [q.x, q.z];
      if (i % 6 === 0) solids.circle(q.x, q.z, 0.12);
    }
    planks.castShadow = planks.receiveShadow = true; posts.castShadow = rails.castShadow = true;
    g.add(planks, posts, rails);
  }
  /* ---------- beach palms: curved trunk + alpha-cut drooping fronds ---------- */
  {
    const frondGeo = (() => { const pos = [], uv = [], idx = [], SEG = 8;
      for (let i = 0; i <= SEG; i++) { const u = i / SEG, x = u * 3.6, y = Math.sin(u * 1.9) * 0.55 - u * u * 1.5, w = 0.85 * (1 - u * 0.35);
        pos.push(x, y, -w, x, y, w); uv.push(u, 0, u, 1);
        if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals(); geo.setIndex(idx); return geo; })();
    const frondM = detail(std({ map: frondTex, alphaTest: 0.32, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.35 }), 'leaf');
    windify(frondM, low ? 0 : 0.08, [2, 7]);
    const palmAt = [];
    for (let z = -182; z <= 150 && palmAt.length < NATURE_FEATURES.beach.palms; z += 13 + R() * 8) {
      if (z > 34 && z < 136) continue; /* marina basin */
      palmAt.push([146 + R() * 5, z + R() * 5]);
    }
    for (const [px, pz] of palmAt) {
      const palm = new THREE.Group(); palm.position.set(px, 0.2, pz); palm.rotation.y = R() * 6.3;
      const lean = 0.16 + R() * 0.22, h = 5.6 + R() * 1.8;
      for (let i = 0; i < 7; i++) { const u = (i + 0.5) / 7;
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.12 - i * 0.008, 0.15 - i * 0.008, h / 7 + 0.14, 8), M.trunk);
        seg.position.set(lean * h * u * u, u * h, 0); seg.rotation.z = -Math.atan(2 * lean * u);
        seg.castShadow = true; palm.add(seg); }
      const topX = lean * h;
      for (let i = 0; i < 12; i++) { const frond = new THREE.Mesh(frondGeo, frondM);
        frond.position.set(topX, h + 0.15 - (i % 2) * 0.22, 0);
        frond.rotation.y = i / 12 * Math.PI * 2; frond.rotation.z = (i % 2 ? -0.16 : 0.1);
        frond.castShadow = true; palm.add(frond); }
      for (let i = 0; i < 3; i++) sph(M.trunk, 0.14, 1, 1, 1, topX + (R() - 0.5) * 0.4, h - 0.16, (R() - 0.5) * 0.4, palm);
      g.add(palm); solids.circle(px, pz, 0.32);
    }
  }
  /* ---------- marina: docks, detailed boats/yachts, offshore yacht ---------- */
  function boat(len, type, hullMat) {
    const b = new THREE.Group(), w = len * 0.3;
    const hull = sph(hullMat, 1, w / 2, len * 0.11, len / 2, 0, len * 0.05, 0, b);
    const stripe = sph(M.hullBlue, 1.01, w / 2, len * 0.055, len / 2, 0, len * 0.1, 0, b);
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.09, 20), M.wood);
    deck.scale.set(w / 2, 1, len / 2 * 0.92); deck.position.y = len * 0.14; deck.castShadow = true; b.add(deck);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(w * 0.42, len * 0.24, 14), hullMat);
    bow.scale.set(1, 1, 0.55); bow.rotation.x = Math.PI / 2; bow.position.set(0, len * 0.06, len * 0.56); b.add(bow);
    if (type === 'sail') {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, len * 1.05, 8), M.steel);
      mast.position.y = len * 0.62; mast.castShadow = true; b.add(mast);
      const sailShape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, len * 0.92), new THREE.Vector2(len * 0.42, len * 0.05)]);
      const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), M.sail);
      sail.position.set(0.05, len * 0.18, 0.05); sail.rotation.y = Math.PI / 2; sail.castShadow = true; b.add(sail);
      box(M.hullWhite, w * 0.62, len * 0.11, len * 0.34, 0, len * 0.2, -len * 0.08, 0, b);
      box(M.yachtGlass, w * 0.64, len * 0.045, len * 0.2, 0, len * 0.24, -len * 0.02, 0, b);
    } else { /* motor yacht: cabin, glazing band, flybridge, rails */
      box(M.hullWhite, w * 0.78, len * 0.16, len * 0.52, 0, len * 0.22, -len * 0.05, 0, b);
      box(M.yachtGlass, w * 0.8, len * 0.07, len * 0.44, 0, len * 0.27, -len * 0.02, 0, b);
      box(M.hullWhite, w * 0.6, len * 0.1, len * 0.3, 0, len * 0.35, -len * 0.14, 0, b);
      box(M.yachtGlass, w * 0.62, len * 0.05, len * 0.24, 0, len * 0.38, -len * 0.1, 0, b);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(w * 0.34, 0.045, 8, 20, Math.PI), M.steel);
      arch.position.set(0, len * 0.4, -len * 0.26); b.add(arch);
      for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len * 0.7, 6), M.steel);
        rail.rotation.x = Math.PI / 2; rail.position.set(s * w * 0.44, len * 0.24, len * 0.08); b.add(rail); }
    }
    fuse(b); return b;
  }
  {
    for (let i = 0; i < NATURE_FEATURES.marina.docks; i++) {
      const z = 54 + i * 21;
      box(M.wood, 42, 0.22, 2.2, 158, 0.55, z);                              /* pier deck */
      for (let x = 140; x <= 178; x += 6.3) for (const s of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.1, 8), M.woodDark);
        post.position.set(x, 0.1, z + s * 0.95); post.castShadow = true; g.add(post); }
      solids.seg(138, z, 178, z, 1.0);
    }
    box(M.promenade, 3.4, 0.3, 92, 135.5, 0.4, MARINA.z);                     /* marina quay */
    let bi = 0;
    for (let i = 0; i < NATURE_FEATURES.marina.docks; i++) {
      const z = 54 + i * 21;
      for (const [x, s] of [[148, -1], [160, 1], [172, -1], [184, 1]]) {
        if (bi >= NATURE_FEATURES.marina.boats) break;
        const yacht = bi % 5 === 4;
        const b = boat(yacht ? 11 : 6.5 + (bi % 3), yacht ? 'yacht' : (bi % 2 ? 'sail' : 'yacht'),
          bi % 4 === 2 ? M.hullBlue : M.hullWhite);
        b.position.set(x, MARINA.waterY, z + s * 4.6); b.rotation.y = (s > 0 ? 0 : Math.PI) + (R() - 0.5) * 0.08;
        g.add(b);
        if (yacht) anim.boats.push({ m: b, y: MARINA.waterY, ph: bi * 1.7 });
        bi++;
      }
    }
    const yacht = boat(17, 'yacht', M.hullWhite);                            /* offshore, as sample */
    yacht.position.set(BOAT.x, SEA.waterY, BOAT.z); yacht.rotation.y = -0.7; g.add(yacht);
    anim.boats.push({ m: yacht, y: SEA.waterY, ph: 0, sail: true });
    const sailBoat = boat(8, 'sail', M.hullWhite);
    sailBoat.position.set(222, SEA.waterY, -96); sailBoat.rotation.y = 0.5; g.add(sailBoat);
    anim.boats.push({ m: sailBoat, y: SEA.waterY, ph: 2.4 });
  }
  /* ---------- mallard ducks + ducklings, feather shader ---------- */
  {
    const drakeBody = detail(std({ map: featherTex('#9aa0a4', ['rgba(120,126,132,0.55)', 'rgba(190,194,198,0.5)', 'rgba(80,86,92,0.45)']), roughness: 0.82, envMapIntensity: 0.45 }), 'feather');
    const henBody = detail(std({ map: featherTex('#8a6f4d', ['rgba(104,78,48,0.6)', 'rgba(170,140,100,0.55)', 'rgba(70,50,30,0.5)']), roughness: 0.88, envMapIntensity: 0.4 }), 'feather');
    const greenHead = std({ color: 0x0e6b46, roughness: 0.42, metalness: 0.25, envMapIntensity: 0.9 });
    const chestnut = std({ color: 0x6e3423, roughness: 0.8 }), whiteM = std({ color: 0xf4f1e8, roughness: 0.8 });
    const beakM = std({ color: 0xe8a33a, roughness: 0.5 }), eyeM = std({ color: 0x14100c, roughness: 0.25 });
    const wingM = detail(std({ map: featherTex('#7d7468', ['rgba(90,80,66,0.6)', 'rgba(160,150,132,0.5)', 'rgba(52,72,120,0.55)']), roughness: 0.85 }), 'feather');
    const specM = std({ color: 0x2456a8, roughness: 0.4, metalness: 0.3, envMapIntensity: 0.9 });
    function duck(drake, scale) {
      const duckG = new THREE.Group(); duckG.scale.setScalar(scale);
      sph(drake ? drakeBody : henBody, 0.34, 0.84, 0.64, DUCK.bodyLen, 0, 0.1, 0, duckG);
      sph(drake ? chestnut : henBody, 0.27, 0.8, 0.72, 0.85, 0, 0.13, 0.3, duckG);
      for (const sd of [-1, 1]) { const w = sph(wingM, 0.3, 0.32, 0.42, 1.45, sd * 0.26, 0.17, -0.08, duckG);
        w.rotation.z = sd * 0.18;
        sph(specM, 0.16, 0.22, 0.3, 0.85, sd * 0.335, 0.2, -0.3, duckG); }   /* speculum patch */
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.48, 14), drake ? whiteM : henBody);
      tail.scale.set(1.15, 1, 0.42); tail.position.set(0, 0.29, -0.56); tail.rotation.x = -2.05;
      tail.castShadow = true; duckG.add(tail);
      if (drake) { const curl = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.03, 8, 16, Math.PI * 1.5), eyeM);
        curl.position.set(0, 0.42, -0.62); curl.rotation.set(0.4, Math.PI / 2, 0); duckG.add(curl); } /* curled drake tail */
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.12, 0.34, 14), drake ? greenHead : henBody);
      neck.position.set(0, 0.34, 0.42); neck.rotation.x = 0.35; neck.castShadow = true; duckG.add(neck);
      if (drake) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.032, 10, 20), whiteM);
        ring.position.set(0, 0.27, 0.4); ring.rotation.x = Math.PI / 2 - 0.35; duckG.add(ring); }
      sph(drake ? greenHead : henBody, 0.165, 0.92, 0.95, 1.08, 0, 0.52, 0.5, duckG);
      sph(beakM, 0.12, 1.05, 0.34, 1.6, 0, 0.49, 0.72, duckG);               /* yellow flat bill */
      for (const sd of [-1, 1]) sph(eyeM, 0.026, 1, 1, 1, sd * 0.125, 0.57, 0.56, duckG);
      const wake = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 36),
        new THREE.MeshBasicMaterial({ color: 0xeaf6f8, transparent: true, opacity: 0.4, depthWrite: false }));
      wake.rotation.x = -Math.PI / 2; wake.position.y = -0.015; wake.renderOrder = 4; duckG.add(wake);
      wake.userData.natAnim = true; fuse(duckG, (o) => o.userData.natAnim);
      return { m: duckG, wake };
    }
    const centres = [[-26, -14], [4, -22], [26, -4], [-14, 10], [16, 14], [-36, 2]];
    for (let i = 0; i < NATURE_FEATURES.lake.ducks; i++) {
      const d = duck(i % 2 === 0, DUCK.scale); g.add(d.m);
      anim.ducks.push({ ...d, r: 8 + (i % 3) * 3, sp: (0.024 + (i % 3) * 0.007) * (i % 2 ? 1 : -1),
        ph: i * 2.35, cx: LAKE.x + centres[i][0], cz: LAKE.z + centres[i][1] }); /* spread over open water, clear of boardwalk */
    }
    const downM = detail(std({ map: featherTex('#c9a86a', ['rgba(160,124,70,0.6)', 'rgba(232,210,160,0.55)', 'rgba(110,84,44,0.5)']), roughness: 0.95 }), 'fur');
    for (let i = 0; i < NATURE_FEATURES.lake.ducklings; i++) {
      const d = duck(false, 0.62); d.m.traverse((o) => { if (o.isMesh && o.material !== d.wake.material) o.material = downM; });
      g.add(d.m); anim.ducklings.push({ ...d, lag: 1.1 + i * 0.85, side: (i % 2 ? 1 : -1) * (0.35 + i * 0.12), ph: i * 1.9 });
    }
    /* koi/carp schooling, visible under surface, scale shader */
    const koiCols = [0xd8722c, 0xf2ede2, 0xc23b2a, 0xe8b13a, 0x8a7a4a];
    const finM = std({ color: 0xc47a3a, roughness: 0.6, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    const eyeM2 = std({ color: 0x14100c, roughness: 0.3 });
    const koiMats = koiCols.map((c) => detail(std({ color: c, roughness: 0.38, metalness: 0.3, envMapIntensity: 0.9 }), 'scales'));
    function koi(i, pond) {
      const fish = new THREE.Group();
      const bodyM = koiMats[i % koiMats.length];
      sph(bodyM, 0.3, 0.42, 0.62, 1.55, 0, 0, 0, fish);
      sph(bodyM, 0.22, 0.5, 0.6, 0.9, 0, 0.01, 0.38, fish);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.36, 10), finM);
      tail.scale.set(0.16, 1, 1); tail.position.set(0, 0, -0.56); tail.rotation.x = Math.PI / 2; fish.add(tail);
      const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 8), finM);
      dorsal.scale.set(0.14, 1, 1.4); dorsal.position.set(0, 0.2, -0.05); fish.add(dorsal);
      for (const sd of [-1, 1]) { const fin = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 8), finM);
        fin.scale.set(0.2, 1, 1); fin.position.set(sd * 0.16, -0.04, 0.22); fin.rotation.z = sd * 1.15; fish.add(fin);
        sph(eyeM2, 0.032, 1, 1, 1, sd * 0.1, 0.05, 0.52, fish); }
      fish.renderOrder = 2; tail.userData.natAnim = true; fuse(fish, (o) => o.userData.natAnim); g.add(fish);
      anim.fish.push({ m: fish, tail, pond, school: i % 3, off: (i % 6) * 1.05, rad: 1.6 + (i % 4) * 0.9, ph: i * 2.4 });
    }
    for (let i = 0; i < NATURE_FEATURES.lake.koi; i++) koi(i, false);
    for (let i = 0; i < NATURE_FEATURES.pond.koi; i++) koi(i + 3, true);
  }
  /* ---------- birds: flapping V flock over lake -> river -> sea ---------- */
  {
    const birdM = std({ color: 0x2c343c, roughness: 0.9, side: THREE.DoubleSide });
    const whiteM = std({ color: 0xe8e6de, roughness: 0.9, side: THREE.DoubleSide });
    for (let i = 0; i < NATURE_FEATURES.birds; i++) {
      const bird = new THREE.Group();
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.95, 8), i % 3 ? birdM : whiteM);
      body.rotation.x = Math.PI / 2; bird.add(body);
      sph(i % 3 ? birdM : whiteM, 0.13, 0.8, 0.75, 1.5, 0, 0.02, 0.18, bird);
      const wings = [];
      for (const s of [-1, 1]) { const pivot = new THREE.Group(); pivot.position.set(s * 0.08, 0.06, 0);
        const wing = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.03, 0.42), i % 3 ? birdM : whiteM);
        wing.position.x = s * 0.7; pivot.add(wing); bird.add(pivot); wings.push(pivot); }
      g.add(bird);
      const rank = Math.ceil(i / 2), side = i === 0 ? 0 : (i % 2 ? 1 : -1);
      anim.birds.push({ m: bird, wings, back: rank * 3.4, side: side * rank * 3.0, ph: i * 0.7 });
    }
  }
  for (const d of anim.ducks) d.m.userData.natAnim = true;
  for (const d of anim.ducklings) d.m.userData.natAnim = true;
  for (const f of anim.fish) f.m.userData.natAnim = true;
  for (const b of anim.birds) b.m.userData.natAnim = true;
  for (const f of anim.foam) f.m.userData.natAnim = true;
  for (const b of anim.boats) b.m.userData.natAnim = true;
  fuse(g, (o) => o.userData.natAnim);

  function tick(dt, who, wash) {
    if (anim.reeds && ((wash && wash.strength > 0.02) || anim.reedBent)) {
      const d = new THREE.Object3D(), on = wash && wash.strength > 0.02;
      anim.reeds.data.forEach((r, i) => { let bx = 0, bz = 0;
        if (on) { const dx = r.x - wash.x, dz = r.z - wash.z, dist = Math.hypot(dx, dz);
          if (dist < 18) { const b = wash.strength * 0.85 * (1 - dist / 18); bx = dz / (dist || 1) * b; bz = -dx / (dist || 1) * b; } }
        d.position.set(r.x, r.y, r.z); d.rotation.set(r.rx + bx, r.ry, r.rz + bz);
        d.scale.set(1, r.h, 1); d.updateMatrix(); anim.reeds.mesh.setMatrixAt(i, d.matrix); });
      anim.reeds.mesh.instanceMatrix.needsUpdate = true; anim.reedBent = !!on;
    }
    anim.t += dt; const t = anim.t;
    for (const u of anim.water) u.uT.value = t;
    const nearLake = !who || Math.hypot(who.x - LAKE.x, who.z - LAKE.z) < 170;
    const nearEast = !who || who.x > 40;
    for (const f of anim.foam) f.m.material.opacity = 0.3 + 0.22 * Math.sin(t * 1.4 + f.ph);
    if (nearEast) for (const b of anim.boats) {
      b.m.position.y = b.y + Math.sin(t * 0.9 + b.ph) * 0.1;
      b.m.rotation.z = Math.sin(t * 0.7 + b.ph) * 0.04;
      b.m.rotation.x = Math.sin(t * 0.55 + b.ph) * 0.03;
    }
    if (!nearLake && who && Math.hypot(who.x - POND.x, who.z - POND.z) > 120) return;
    let hen = null;
    for (const d of anim.ducks) {
      const a = d.ph + t * d.sp * Math.PI * 2 * 0.16;
      const x = d.cx + Math.cos(a) * d.r, z = d.cz + Math.sin(a) * d.r * 0.78;
      d.m.position.set(x, LAKE.waterY + 0.02 + Math.sin(t * 1.7 + d.ph * 4) * 0.035, z);
      const dir = Math.sign(d.sp);
      d.m.rotation.y = Math.atan2(-Math.sin(a) * dir, Math.cos(a) * 0.78 * dir);
      d.m.rotation.z = Math.sin(t * 2.6 + d.ph * 3) * 0.045;
      d.m.rotation.x = Math.sin(t * 1.7 + d.ph * 4) * 0.03;
      if (d.wake) { const wk = 1 + ((t * 0.55 + d.ph) % 1) * 1.7;
        d.wake.scale.set(wk, wk * 1.5, 1); d.wake.material.opacity = 0.42 * (1 - ((t * 0.55 + d.ph) % 1)); }
      if (!hen) hen = d;
    }
    if (hen) for (const d of anim.ducklings) { /* follow the hen in a loose line */
      const back = d.lag, fx = Math.sin(hen.m.rotation.y), fz = Math.cos(hen.m.rotation.y);
      d.m.position.set(hen.m.position.x - fx * back + fz * d.side,
        LAKE.waterY + 0.015 + Math.sin(t * 2.4 + d.ph * 3) * 0.03,
        hen.m.position.z - fz * back - fx * d.side);
      d.m.rotation.y = hen.m.rotation.y + Math.sin(t * 1.8 + d.ph) * 0.14;
      d.m.rotation.z = Math.sin(t * 3.2 + d.ph * 2) * 0.06;
    }
    for (const f of anim.fish) { /* three schools circling, offsets held */
      const cx = f.pond ? POND.x : LAKE.x + [-18, 14, -2][f.school];
      const cz = f.pond ? POND.z : LAKE.z + [-8, 6, 16][f.school];
      const baseR = f.pond ? 6.5 : 15 + f.school * 4;
      const a = t * (f.pond ? 0.16 : 0.07) + f.off + f.school * 2.1;
      const rr = baseR + Math.sin(a * 3 + f.ph) * 1.6 + f.rad * 0.4;
      f.m.position.set(cx + Math.cos(a) * rr, (f.pond ? POND.waterY : LAKE.waterY) - 0.14,
        cz + Math.sin(a) * rr * (f.pond ? 0.62 : 0.78));
      f.m.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a) * 0.78);
      if (f.tail) f.tail.rotation.y = Math.sin(t * 6 + f.ph * 5) * 0.45;
    }
    { const ca = t * 0.04, cx = -60 + Math.cos(ca) * 150, cz = -150 + Math.sin(ca) * 62, cy = 42 + Math.sin(t * 0.3) * 3;
      const heading = Math.atan2(-Math.sin(ca), Math.cos(ca));
      const fx = Math.sin(heading), fz = Math.cos(heading), rx = fz, rz = -fx;
      for (const b of anim.birds) {
        b.m.position.set(cx - fx * b.back + rx * b.side, cy + Math.sin(t * 2 + b.ph) * 0.4,
          cz - fz * b.back + rz * b.side);
        b.m.rotation.y = heading;
        const flap = Math.sin(t * 7 + b.ph) * 0.75;
        b.wings[0].rotation.z = flap; b.wings[1].rotation.z = -flap;
      } }
  }
  tick(0.016);
  return { group: g, tick, features: NATURE_FEATURES, mats: M };
}
