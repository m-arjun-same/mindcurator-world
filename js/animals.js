/* MindCurator World v225 animals: dogs (fur shader, trot/tail), cats, red fox
   (fur 04_red_fox_brush dual-layer sheen adapted, glsl-studies MIT) in mountain
   forest, squirrel + rabbit + pigeons in the park, butterflies. Code-only,
   tier counts, gait blended by speed. Ducks/koi/birds live in js/nature.js. */
import * as THREE from 'three';
import { natureGroundAt } from './nature-logic.js?v=226enter1';
/* fur strand sheen (Kajiya-Kay style stripes), tier-gated by caller */
function furify(mat, kind) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec2 vFurUv;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n #ifdef USE_UV\n vFurUv = uv;\n #else\n vFurUv = position.xy * 2.0;\n #endif');
    sh.fragmentShader = 'varying vec2 vFurUv;\n' + sh.fragmentShader.replace('#include <color_fragment>',
      `#include <color_fragment>
       float strand = sin(vFurUv.x*${kind === 'fox' ? '120.' : '90.'} + sin(vFurUv.y*22.)*2.4);
       diffuseColor.rgb *= ${kind === 'fox' ? '.84 + .24*strand' : '.88 + .18*strand'};`);
  };
  mat.customProgramCacheKey = () => 'fur-' + kind;
  return mat;
}

const std = (o) => new THREE.MeshStandardMaterial(o);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const ANIMALS_FEATURES = { dogs: 2, cats: 2, fox: 1, squirrel: 1, rabbit: 1, butterflies: 'instanced', pigeons: 7 };

function limb(mat, r, len) {
  const pivot = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, len, 8), mat);
  m.position.y = -len / 2; m.castShadow = true; pivot.add(m);
  const paw = new THREE.Mesh(new THREE.SphereGeometry(r * 1.25, 10, 8), mat);
  paw.scale.set(1, 0.6, 1.5); paw.position.set(0, -len, r * 0.8); pivot.add(paw);
  return pivot;
}
function quadruped(o) {
  const g = new THREE.Group(), body = new THREE.Group(); body.position.y = o.leg + o.r * 0.72; g.add(body);
  const coat = furify(std({ color: o.color, roughness: 0.92, envMapIntensity: 0.4 }), o.fur || 'dog');
  const dark = std({ color: 0x2a2320, roughness: 0.85 });
  const trunk = new THREE.Mesh(new THREE.SphereGeometry(o.r, 20, 14), coat);
  trunk.scale.set(0.82, 0.88, o.len / o.r); trunk.castShadow = true; body.add(trunk);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(o.r * 0.92, 18, 12), coat);
  chest.scale.set(0.85, 0.95, 1); chest.position.z = o.len * 0.72; chest.castShadow = true; body.add(chest);
  const headG = new THREE.Group(); headG.position.set(0, o.r * 0.55, o.len * 1.12); body.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(o.r * 0.62, 18, 14), coat);
  head.scale.set(0.9, 0.92, 1.05); head.castShadow = true; headG.add(head);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(o.r * 0.34, 14, 10), o.muzzle ? std({ color: o.muzzle, roughness: 0.9 }) : coat);
  snout.scale.set(0.85, 0.72, 1.5); snout.position.set(0, -o.r * 0.14, o.r * 0.62); headG.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(o.r * 0.13, 10, 8), dark);
  nose.position.set(0, -o.r * 0.05, o.r * 1.08); headG.add(nose);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(o.r * 0.09, 8, 8), dark);
    eye.position.set(sx * o.r * 0.34, o.r * 0.18, o.r * 0.5); headG.add(eye);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(o.r * (o.pointy ? 0.3 : 0.34), o.r * (o.pointy ? 0.85 : 1.1), 8), coat);
    ear.position.set(sx * o.r * 0.36, o.r * 0.62, -o.r * 0.08);
    ear.rotation.z = sx * (o.pointy ? -0.18 : 0.85); ear.castShadow = true; headG.add(ear);
  }
  const tail = new THREE.Group(); tail.position.set(0, o.r * 0.42, -o.len * 0.95); body.add(tail);
  const tailM = new THREE.Mesh(new THREE.CylinderGeometry(o.r * 0.1, o.r * 0.2, o.tail, 8), coat);
  tailM.position.y = o.tail / 2; tailM.castShadow = true; tail.add(tailM);
  if (o.bushy) { const brush = new THREE.Mesh(new THREE.SphereGeometry(o.r * 0.62, 18, 14), coat);
    brush.scale.set(0.72, o.tail / (o.r * 1.1), 0.72); brush.position.y = o.tail * 0.52;
    brush.castShadow = true; tail.add(brush);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(o.r * 0.4, 14, 10),
      std({ color: 0xf4efe4, roughness: 0.95 }));
    tip.scale.set(0.7, 1.15, 0.7); tip.position.y = o.tail * 0.94; tail.add(tip); }
  if (o.chest) { const patch = new THREE.Mesh(new THREE.SphereGeometry(o.r * 0.8, 16, 12),
      std({ color: o.chest, roughness: 0.95 }));
    patch.scale.set(0.72, 0.9, 0.9); patch.position.set(0, -o.r * 0.28, o.len * 0.78); body.add(patch); }
  tail.rotation.x = o.tailUp;                       /* up over the back / curled */
  const legs = [];
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const l = limb(coat, o.r * 0.3, o.leg);
    l.position.set(sx * o.r * 0.52, o.leg, sz * o.len * 0.68); g.add(l); legs.push(l);
  }
  return { g, body, headG, tail, legs, coat };
}

export function buildAnimals(env) {
  const tier = env.q ? env.q.tier : 1, low = tier === 0;
  const root = new THREE.Group(); env.scene.add(root);
  let seed = 20921; const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const anim = { t: 0, dogs: [], cats: [], fox: null, squirrel: null, rabbit: null, pigeons: [], flies: null };

  /* wanderer: picks waypoints in its patch, blends gait by speed */
  function wanderer(model, patch, speed, gaitHz) {
    const a = { ...model, patch, speed, gaitHz, x: patch.cx, z: patch.cz, th: R() * 6.3,
      tx: patch.cx, tz: patch.cz, v: 0, phase: R() * 6.3, rest: 0, sit: 0, sitWant: 0 };
    a.g.position.set(a.x, patch.ground ? patch.ground(a.x, a.z) : patch.y, a.z); root.add(a.g); return a;
  }
  function stepWander(a, dt, canSit) {
    const dx = a.tx - a.x, dz = a.tz - a.z, dist = Math.hypot(dx, dz);
    if (dist < 0.6 || a.rest > 0) {
      a.rest -= dt; a.v = damp(a.v, 0, 4, dt);
      if (canSit) a.sitWant = 1;
      if (a.rest <= 0) {
        const ang = R() * Math.PI * 2, rr = Math.sqrt(R());
        a.tx = a.patch.cx + Math.cos(ang) * rr * a.patch.rx;
        a.tz = a.patch.cz + Math.sin(ang) * rr * a.patch.rz;
        a.rest = 0; a.sitWant = 0;
        if (R() < 0.35) a.rest = 2.5 + R() * 5;      /* pause, look about / sit */
      }
    } else {
      a.sitWant = 0;
      const want = Math.atan2(dx, dz);
      let d = want - a.th; d = Math.atan2(Math.sin(d), Math.cos(d));
      a.th += Math.max(-2.2 * dt, Math.min(2.2 * dt, d * dt * 3));
      a.v = damp(a.v, a.speed * Math.min(1, dist / 2), 2.5, dt);
      a.x += Math.sin(a.th) * a.v * dt; a.z += Math.cos(a.th) * a.v * dt;
    }
    a.sit = damp(a.sit, a.sitWant, 3, dt);
    a.phase += dt * a.gaitHz * Math.PI * 2 * Math.min(1, a.v / a.speed + 0.001);
    const gait = Math.min(1, a.v / (a.speed * 0.7)) * (1 - a.sit);
    a.g.position.set(a.x, a.patch.ground ? a.patch.ground(a.x, a.z) : a.patch.y, a.z); a.g.rotation.y = a.th;
    /* diagonal pairs trot; idle breathing; sit drops the hindquarters */
    a.legs.forEach((l, i) => { l.rotation.x = Math.sin(a.phase + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.62 * gait
      + (i > 1 ? a.sit * 1.15 : -a.sit * 0.12); });
    a.body.position.y = a.bodyY - a.sit * a.sitDrop + Math.abs(Math.sin(a.phase)) * 0.035 * gait
      + Math.sin(anim.t * 1.7 + a.phase) * 0.006;
    a.body.rotation.x = -a.sit * 0.52 + Math.sin(a.phase * 2) * 0.03 * gait;
    a.headG.rotation.y = Math.sin(anim.t * 0.6 + a.phase * 3) * 0.3 * (1 - gait);
    a.headG.rotation.x = a.sit * -0.3;
  }

  /* dogs: park lawn + lake shore path */
  const dogSpec = [
    { color: 0xb98a56, muzzle: 0x8a6844, r: 0.21, len: 0.34, leg: 0.4, tail: 0.42, tailUp: 2.2,
      patch: { cx: -146, cz: -8, rx: 18, rz: 12, y: 0.29 }, speed: 1.55 },
    { color: 0x4a4038, muzzle: 0xd8cfc2, r: 0.19, len: 0.31, leg: 0.37, tail: 0.38, tailUp: 2.35,
      patch: { cx: -150, cz: -100, rx: 12, rz: 6, y: 0.2 }, speed: 1.4 }
  ];
  for (const s of dogSpec) {
    const m = quadruped(s); m.bodyY = m.body.position.y; m.sitDrop = 0.1;
    const a = wanderer(m, s.patch, s.speed, 2.1); a.bodyY = m.bodyY; a.sitDrop = 0.1;
    anim.dogs.push(a);
  }
  /* cats: cafe forecourt + park; they sit properly, tail curled round */
  const catSpec = [
    { color: 0xd88a3a, r: 0.13, len: 0.22, leg: 0.24, tail: 0.34, tailUp: 1.5, pointy: true,
      patch: { cx: -128, cz: 168.5, rx: 14, rz: 1.6, y: 0.15 }, speed: 0.85 },
    { color: 0x8b8f94, muzzle: 0xe8e6e0, r: 0.125, len: 0.21, leg: 0.23, tail: 0.32, tailUp: 1.6, pointy: true,
      patch: { cx: -140, cz: 14, rx: 16, rz: 3, y: 0.29 }, speed: 0.8 }
  ];
  for (const s of catSpec) {
    const m = quadruped(s);
    const a = wanderer(m, s.patch, s.speed, 1.7); a.bodyY = m.body.position.y; a.sitDrop = 0.09;
    anim.cats.push(a);
  }

  /* red fox in the mountain forest west of the lake: orange coat, white chest
     and brush tip, dark ear backs, ground follows the terrain */
  {
    const m = quadruped({ color: 0xb85a26, muzzle: 0xf0e6d4, chest: 0xf4efe4, fur: 'fox',
      r: 0.2, len: 0.36, leg: 0.38, tail: 0.52, tailUp: 1.85, pointy: true, bushy: true });
    const a = wanderer(m, { cx: -284, cz: -112, rx: 17, rz: 13, y: 0.18,
      ground: (x, z) => { const n = natureGroundAt(x, z); return n != null ? n : 0.18; } }, 1.7, 2.0);
    a.bodyY = m.body.position.y; a.sitDrop = 0.09; anim.fox = a;
  }
  /* squirrel (park, quick darts + upright pauses) and rabbit (park lawn hops) */
  {
    const m = quadruped({ color: 0x8a5a34, muzzle: 0xd8c2a4, chest: 0xe8dcc4, fur: 'squirrel',
      r: 0.085, len: 0.14, leg: 0.11, tail: 0.3, tailUp: 0.55, pointy: true, bushy: true });
    const a = wanderer(m, { cx: -164, cz: 24, rx: 9, rz: 7, y: 0.29 }, 1.5, 3.4);
    a.bodyY = m.body.position.y; a.sitDrop = 0.05; anim.squirrel = a;
    const m2 = quadruped({ color: 0x9a8d7c, muzzle: 0xe8e2d4, chest: 0xf0eadc, fur: 'rabbit',
      r: 0.13, len: 0.2, leg: 0.16, tail: 0.09, tailUp: 2.6, pointy: true, bushy: true });
    m2.headG.children.forEach((c) => { if (c.geometry && c.geometry.type === 'ConeGeometry') c.scale.set(0.55, 2.1, 0.55); });
    const a2 = wanderer(m2, { cx: -126, cz: -30, rx: 11, rz: 6, y: 0.29 }, 1.25, 2.6);
    a2.bodyY = m2.body.position.y; a2.sitDrop = 0.06; anim.rabbit = a2;
  }
  /* pigeons pecking by the park pond */
  const pigeonN = low ? 5 : 7;
  for (let i = 0; i < pigeonN; i++) {
    const g = new THREE.Group();
    const grey = std({ color: [0x8d9299, 0x6e747c, 0xa8adb3][i % 3], roughness: 0.9 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), grey);
    body.scale.set(0.85, 0.9, 1.5); body.position.y = 0.14; body.castShadow = true; g.add(body);
    for (const sx of [-1, 1]) { const wing = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), std({ color: 0x565d66, roughness: 0.9 })); wing.scale.set(0.3, 0.5, 1.5); wing.position.set(sx * 0.085, 0.17, -0.02); g.add(wing); }
    const neck = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10),
      std({ color: 0x3f7a6a, roughness: 0.55, metalness: 0.35, envMapIntensity: 0.9 }));
    neck.position.set(0, 0.24, 0.11); g.add(neck);
    const headG = new THREE.Group(); headG.position.set(0, 0.27, 0.13); g.add(headG);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), grey); headG.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.07, 8), std({ color: 0x3a3436, roughness: 0.7 }));
    beak.rotation.x = Math.PI / 2; beak.position.set(0, -0.01, 0.08); headG.add(beak);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.015, 0.17), grey);
    tail.position.set(0, 0.17, -0.19); tail.rotation.x = 0.35; g.add(tail);
    for (const sx of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 6),
        std({ color: 0xc25a4a, roughness: 0.8 }));
      foot.scale.y = 0.55; foot.position.set(sx * 0.035, 0.025, 0.02); g.add(foot);   /* v215 short feet, not stick legs */
    }
    const a = { g, headG, x: -140 + (R() - 0.5) * 14, z: -6 + (R() - 0.5) * 8, th: R() * 6.3,
      tx: 0, tz: 0, rest: R() * 3, ph: R() * 9, v: 0 };
    a.tx = a.x; a.tz = a.z; g.position.set(a.x, 0.29, a.z); root.add(g);
    anim.pigeons.push(a);
  }

  /* butterflies: one instanced draw over the park + lake flowers; the
     vertex shader flaps the wings, CPU only moves the centres */
  {
    const n = low ? 10 : tier === 1 ? 16 : 22;
    const wing = new THREE.BufferGeometry();
    const pos = new Float32Array([
      0, 0, 0.09, -0.16, 0, 0.13, -0.19, 0, -0.05, 0, 0, 0.09, -0.19, 0, -0.05, -0.1, 0, -0.14,
      0, 0, 0.09, 0.19, 0, -0.05, 0.16, 0, 0.13, 0, 0, 0.09, 0.1, 0, -0.14, 0.19, 0, -0.05
    ]);
    wing.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const offs = new Float32Array(n * 3), ph = new Float32Array(n), col = new Float32Array(n * 3);
    const cols = [[0.95, 0.55, 0.15], [0.55, 0.65, 0.95], [0.95, 0.85, 0.35], [0.9, 0.5, 0.7], [0.95, 0.95, 0.92]];
    const spots = [];
    for (let i = 0; i < n; i++) {
      const lake = i % 2 === 0;
      spots.push(lake ? { cx: -168 + R() * 40, cz: -112 + R() * 26, y: 0.9 }
                      : { cx: -168 + R() * 56, cz: -36 + R() * 68, y: 0.95 });
      ph[i] = R() * 20; const c = cols[i % cols.length]; col.set(c, i * 3);
    }
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = wing.index; geo.attributes.position = wing.attributes.position;
    geo.setAttribute('aOff', new THREE.InstancedBufferAttribute(offs, 3));
    geo.setAttribute('aPh', new THREE.InstancedBufferAttribute(ph, 1));
    geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(col, 3));
    geo.instanceCount = n;
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: true,
      uniforms: { uT: { value: 0 } },
      vertexShader: `attribute vec3 aOff; attribute float aPh; attribute vec3 aCol;
        uniform float uT; varying vec3 vC;
        void main(){ vC = aCol;
          vec3 p = position;
          float flap = sin(uT * 17.0 + aPh * 7.0) * 0.95;
          float s = sign(p.x); float ax = abs(p.x);
          p.x = s * ax * cos(flap); p.y = ax * abs(sin(flap)) * 0.9;
          float hd = aPh + uT * 0.35;
          float c = cos(hd), sn = sin(hd);
          p = vec3(p.x * c + p.z * sn, p.y, -p.x * sn + p.z * c);
          gl_Position = projectionMatrix * viewMatrix * vec4(p + aOff, 1.0); }`,
      fragmentShader: `varying vec3 vC;
        void main(){ gl_FragColor = vec4(vC, 0.92);
          #include <tonemapping_fragment>
          #include <colorspace_fragment> }`
    });
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; root.add(mesh);
    anim.flies = { mesh, geo, offs, spots, mat, n };
  }

  function tick(dt, who) {
    /* v220: animals only animate within 110 m of a patch (was: always, world-wide) */
    const herd = anim.dogs.concat(anim.cats, [anim.fox, anim.squirrel, anim.rabbit].filter(Boolean));
    if (who && !herd.some((a) => Math.hypot(who.x - a.patch.cx, who.z - a.patch.cz) < 120)
      && Math.hypot(who.x + 140, who.z + 6) >= 120) return;
    anim.t += dt; const t = anim.t;
    for (const d of anim.dogs) {
      stepWander(d, dt, false);
      d.tail.rotation.z = Math.sin(t * 9 + d.phase * 4) * (0.25 + 0.45 * Math.min(1, d.v));
      d.tail.rotation.x = 2.2 + Math.sin(t * 3 + d.phase) * 0.12;
    }
    for (const c of anim.cats) {
      stepWander(c, dt, true);
      c.tail.rotation.z = Math.sin(t * 1.8 + c.phase * 5) * 0.35 + c.sit * 0.7;
      c.tail.rotation.x = 1.5 - c.sit * 0.9;
    }
    if (anim.fox) { stepWander(anim.fox, dt, true);
      anim.fox.tail.rotation.z = Math.sin(t * 1.6 + anim.fox.phase) * 0.22;
      anim.fox.tail.rotation.x = 1.85 + Math.sin(t * 2.2) * 0.08; }
    if (anim.squirrel) { stepWander(anim.squirrel, dt, true);
      anim.squirrel.tail.rotation.x = 0.55 + Math.sin(t * 5.2) * 0.16 * (1 - anim.squirrel.sit); }
    if (anim.rabbit) { stepWander(anim.rabbit, dt, true);
      const hop = Math.min(1, anim.rabbit.v / anim.rabbit.speed);
      anim.rabbit.g.position.y += Math.abs(Math.sin(t * 7.5)) * 0.09 * hop;
      anim.rabbit.headG.rotation.x = -0.15 + Math.sin(t * 3.1) * 0.08; }
    for (const p of anim.pigeons) {
      const dx = p.tx - p.x, dz = p.tz - p.z, dist = Math.hypot(dx, dz);
      if (dist < 0.3) { p.rest -= dt; p.v = 0;
        if (p.rest <= 0) { p.tx = -140 + (R() - 0.5) * 16; p.tz = -6 + (R() - 0.5) * 9; p.rest = 1.5 + R() * 4; } }
      else { const want = Math.atan2(dx, dz); let d = want - p.th;
        d = Math.atan2(Math.sin(d), Math.cos(d)); p.th += Math.max(-3 * dt, Math.min(3 * dt, d * dt * 5));
        p.v = 0.42; p.x += Math.sin(p.th) * p.v * dt; p.z += Math.cos(p.th) * p.v * dt; }
      p.g.position.set(p.x, 0.29 + Math.abs(Math.sin(t * 11 + p.ph)) * 0.012 * (p.v ? 1 : 0), p.z);
      p.g.rotation.y = p.th;
      /* peck in bursts when still; head bobs as it walks */
      const peck = p.v ? Math.sin(t * 11 + p.ph) * 0.18
        : Math.max(0, Math.sin(t * 2.6 + p.ph)) ** 6 * 0.85;
      p.headG.rotation.x = peck; p.headG.position.z = 0.13 + peck * 0.05;
    }
    const f = anim.flies;
    if (f) {
      f.mat.uniforms.uT.value = t;
      for (let i = 0; i < f.n; i++) { const s = f.spots[i];
        f.offs[i * 3] = s.cx + Math.sin(t * 0.31 + i * 2.4) * 3.2 + Math.sin(t * 1.7 + i) * 0.35;
        f.offs[i * 3 + 1] = s.y + Math.sin(t * 1.3 + i * 1.7) * 0.32;
        f.offs[i * 3 + 2] = s.cz + Math.cos(t * 0.26 + i * 1.9) * 2.6;
      }
      f.geo.attributes.aOff.needsUpdate = true;
    }
  }
  tick(0.016);
  return { group: root, tick, features: ANIMALS_FEATURES };
}
