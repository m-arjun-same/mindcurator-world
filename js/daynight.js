/* Mind Curator World — the day. The clock runs from dawn through noon and a warm dusk into night and round again, and
   the light follows it. The sun crosses the sky: it comes up low on one side, stands highest at midday where the sky
   photograph has it, and goes down on the other side, so shadows turn and lengthen. The sky is drawn here: by day it is
   the photograph, turned so its sun stays under the real one; towards evening it warms and gives way to a painted dusk
   with the sun's disc at the horizon, then to a night sky with stars and a moon. Windows and street lamps come on as
   the sun goes down, not before. Indoors the lights are on, so a room stays lit at night.
   The day is long and the night short: an hour of daylight is a minute, an hour of night twenty seconds. Sleeping (the
   bed at home) moves the clock to morning. */
import * as THREE from 'three';
import { SITE } from './city.js?v=284';

const sm = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;
const RISE = 6.2, SET = 18.9, NOON = (RISE + SET) / 2;

export function createDay(env, foot) {
  const scene = env.scene, sun = env.sun, r = env.renderer;
  const base = { sun: sun.intensity, sunC: sun.color.clone(), bg: scene.backgroundIntensity, envI: scene.environmentIntensity, fog: scene.fog.color.clone(), exp: r.toneMappingExposure };
  const dusk = new THREE.Color(0xff9a52), moonC = new THREE.Color(0x8fa6d8), fogN = new THREE.Color(0x14151c), fogD = new THREE.Color(0xb8866a), _c = new THREE.Color();
  const q = new URLSearchParams(location.search);
  let hour = q.get('hour') != null ? +q.get('hour') : 10.5, night = 0, inside = 0, held = q.get('hour') != null && q.get('clock') !== 'run';

  /* ---- the sun's path: highest at noon exactly where the photograph has it, swinging 105 degrees to either side ---- */
  const S0 = env.sunDir.clone(), el0 = Math.asin(S0.y), az0 = Math.atan2(S0.z, S0.x), sunNow = new THREE.Vector3(), moonDir = new THREE.Vector3(), _d = new THREE.Vector3();
  { const a = az0 + 2.2, e = 0.75; moonDir.set(Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)); }
  let turn = 0, sunY = 1;
  /* after dark the sky is not black: a thin moonlit blue from above, and the city's own warm glow thrown back up off the streets */
  const glowN = new THREE.HemisphereLight(0x6f88c4, 0x64503c, 0); scene.add(glowN);
  function place(h) {
    const day = h >= RISE && h <= SET, k = (h - NOON) / (SET - NOON);            /* -1 at sunrise, 0 at noon, 1 at sunset */
    let el; if (day) el = el0 * (1 - Math.pow(Math.abs(k), 2.4)); else { const t = h > SET ? h - SET : h < RISE ? RISE - h : 0; el = -Math.min(0.5, t * 0.17); }
    const kk = day ? k : (h > SET ? 1 + (h - SET) * 0.02 : -1 - (RISE - h) * 0.02);
    turn = kk * 1.83; const az = az0 + turn;
    sunNow.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)); sunY = sunNow.y;
  }

  /* ---- the sky: one dome drawn behind everything ---- */
  const photo = scene.background; scene.background = new THREE.Color(0x000000);
  const U = { map: { value: photo }, uTurn: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSun0: { value: S0.clone() }, uMoon: { value: moonDir }, uDay: { value: 1 }, uWarm: { value: 0 }, uNight: { value: 0 }, uGain: { value: base.bg } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position * 900.0 + cameraPosition, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform sampler2D map; uniform float uTurn, uDay, uWarm, uNight, uGain; uniform vec3 uSun, uSun0, uMoon; varying vec3 vD;
      float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      void main(){ vec3 d = normalize(vD); float c = cos(uTurn), s = sin(uTurn); vec3 p = vec3(c * d.x + s * d.z, d.y, -s * d.x + c * d.z);
        vec2 uv = vec2(atan(p.z, p.x) * 0.15915494 + 0.5, asin(clamp(p.y, -1.0, 1.0)) * 0.31830989 + 0.5);
        vec3 ph = texture2D(map, uv).rgb * uGain;
        float up = clamp(d.y, 0.0, 1.0), toSun = max(dot(normalize(vec3(d.x, 0.0, d.z) + 1e-4), normalize(vec3(uSun.x, 0.0, uSun.z))), 0.0), sd = max(dot(d, uSun), 0.0);
        /* dusk and dawn: a warm band low towards the sun, mauve away from it, deepening blue overhead */
        vec3 hz = mix(vec3(0.42, 0.36, 0.46), vec3(1.25, 0.52, 0.2), pow(toSun, 2.0)), zn = vec3(0.07, 0.13, 0.32);
        vec3 dk = mix(hz, zn, pow(up, mix(0.42, 0.62, pow(toSun, 2.0)))); dk += vec3(1.3, 0.55, 0.18) * (pow(sd, 14.0) * 0.9 + pow(sd, 3.0) * 0.28);   /* towards the sun the warm band stands taller */
        /* night: near black overhead, a faint glow from the city low down, stars, a moon */
        vec3 nt = mix(vec3(0.085, 0.075, 0.085), vec3(0.008, 0.012, 0.03), pow(up, 0.45));
        vec3 sp = d * 330.0, g = floor(sp), f = fract(sp) - 0.5; float st = hash(g);
        float star = step(0.9972, st) * smoothstep(0.42, 0.05, length(f)) * smoothstep(0.03, 0.3, d.y) * (0.25 + 0.75 * hash(g + 7.0));
        nt += mix(vec3(1.0, 0.86, 0.7), vec3(0.72, 0.82, 1.0), hash(g + 3.0)) * star * 1.1;
        float md = dot(d, uMoon); nt += vec3(0.9, 0.93, 1.0) * (smoothstep(0.99975, 0.99985, md) * 1.6 + pow(max(md, 0.0), 900.0) * 0.25 + pow(max(md, 0.0), 40.0) * 0.03);
        vec3 lum = vec3(dot(ph, vec3(0.3, 0.6, 0.1)));
        /* the photograph: tinted warm as the sun lowers; its own sun is faded out once the real one has left it */
        vec3 pd = mix(ph, mix(lum, ph, 0.7) * vec3(1.08, 0.82, 0.66), uWarm);
        float own = smoothstep(0.90, 0.985, dot(p, uSun0)) * (1.0 - uDay);
        vec3 sky = mix(dk, pd, clamp(uDay * (1.0 - own) + 0.22 * (1.0 - uDay) * (1.0 - own) * smoothstep(0.25, 0.6, lum.r), 0.0, 1.0));
        /* the sun's disc, once the photograph's no longer stands for it */
        sky += vec3(1.6, 1.05, 0.6) * (smoothstep(0.99962, 0.99982, sd) * 3.0 + pow(sd, 600.0) * 0.8 + pow(sd, 90.0) * 0.3) * (1.0 - uDay) * (1.0 - uNight) * smoothstep(-0.02, 0.01, d.y);
        sky = mix(sky, nt + lum * vec3(0.5, 0.6, 0.9) * 0.02, uNight); sky = max(sky, vec3(0.16, 0.22, 0.32) * uDay * (1.0 - uNight)); /* v275: no black sky artifact by day */
        gl_FragColor = vec4(sky, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  dome.frustumCulled = false; dome.renderOrder = -1000; dome.userData.ghost = true; dome.matrixAutoUpdate = false; scene.add(dome);
  scene.environmentRotation = scene.environmentRotation || new THREE.Euler();

  /* ---- the pools of light under the street lamps ---- */
  const pools = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,226,180,0.85)'); gr.addColorStop(0.3, 'rgba(255,214,160,0.42)'); gr.addColorStop(0.65, 'rgba(255,205,150,0.12)'); gr.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false, fog: false });
    const S = SITE, spots = [];
    for (let a0 = S.R_OUT + 16; a0 < 330; a0 += 34) for (const s of [-1, 1]) { const a = a0 + (s < 0 ? 17 : 0), e = s * (S.A + 1.1 - 2.1), k = s * (S.A + 1.1); spots.push([e, a, k, a], [a, e, a, k], [-a, e, -a, k]); }
    const im = new THREE.InstancedMesh(geo, mat, spots.length * 2), d = new THREE.Object3D();
    spots.forEach((p, i) => { d.position.set(p[0], 0.03, p[1]); d.scale.set(30, 1, 30); d.updateMatrix(); im.setMatrixAt(i * 2, d.matrix); d.position.set(p[2], 0.185, p[3]); d.scale.set(9, 1, 9); d.updateMatrix(); im.setMatrixAt(i * 2 + 1, d.matrix); });
    im.renderOrder = 2; im.visible = false; im.userData.ghost = true; im.frustumCulled = false; scene.add(im);
    return { im, mat };
  })();

  /* ---- windows: what already glows glows more; the glass of the blocks gets rooms lit behind its panes. One cell of the
     map is one pane of one storey: most are dark, the lit ones differ in warmth and strength, some have a blind half down,
     and floors tend to be lit in runs, the way offices are. ---- */
  const panes = (() => { const N = 16, P = 40, c = document.createElement('canvas'); c.width = c.height = N * P; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N * P, N * P); let s = 99; const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let y = 0; y < N; y++) { const busy = R(), warmF = R() < 0.7; let run = 0, l = 0, warm = true;
      for (let x = 0; x < N; x++) {
        if (run <= 0) { run = 1 + Math.floor(R() * 4); l = R() < 0.44 + busy * 0.4 ? 0.45 + R() * 0.55 : 0; warm = R() < 0.8 ? warmF : !warmF; }
        run--; if (l <= 0) { if (R() < 0.05) { g.fillStyle = 'rgba(120,150,210,0.10)'; g.fillRect(x * P + 3, y * P + 9, P - 6, P - 14); } continue; }
        const k = l * (0.85 + R() * 0.3), cr = warm ? [255, 198 + R() * 26, 128 + R() * 40] : [205 + R() * 20, 226, 255];
        const x0 = x * P + 3, y0 = y * P + 5, w = P - 6, h = P - 10, gr = g.createLinearGradient(0, y0, 0, y0 + h);
        gr.addColorStop(0, `rgba(${cr[0]},${cr[1]},${cr[2]},${0.95 * k})`); gr.addColorStop(0.3, `rgba(${cr[0]},${cr[1]},${cr[2]},${0.6 * k})`); gr.addColorStop(1, `rgba(${cr[0]},${cr[1]},${cr[2]},${0.3 * k})`);
        g.fillStyle = gr; g.fillRect(x0, y0, w, h);
        g.fillStyle = `rgba(255,250,236,${Math.min(1, 1.1 * k)})`; g.fillRect(x0 + 4, y0 + 2, w - 8, 2);                                   /* the line of ceiling lights */
        g.fillStyle = 'rgba(0,0,0,0.55)'; const n = Math.floor(R() * 3); for (let i = 0; i < n; i++) { const fw = 4 + R() * 12, fh = 5 + R() * 9; g.fillRect(x0 + R() * (w - fw), y0 + h - fh, fw, fh); } /* desks, people, plants in silhouette */
        if (R() < 0.3) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x0, y0, w, h * (0.25 + R() * 0.5)); }                                   /* a blind part down */
      } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = env.aniso; return { t, N }; })();
  const glow = new Map(), lit = new Map(); let scanT = 0;
  function scan() {
    scene.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (!m || !m.isMeshStandardMaterial || m.userData.ownGlow || glow.has(m) || lit.has(m)) continue;
      if (m.emissiveIntensity > 0 && !m.emissiveMap && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.05) { glow.set(m, m.emissiveIntensity); continue; } /* v281 signs/screens (emissiveMap) keep glow; plain emissive = lit windows */
      if (m.metalness >= 0.9 && m.roughness <= 0.1 && !m.transparent && !m.emissiveMap && m.normalMap) { const t = panes.t.clone(); t.repeat.copy(m.normalMap.repeat).multiplyScalar(4 / panes.N);   /* the normal map holds four panes a side: one cell of ours to one pane of glass */ t.needsUpdate = true; m.emissiveMap = t; m.emissive.set(0xffffff); m.emissiveIntensity = 0; m.needsUpdate = true; lit.set(m, t); }
      else if (m.userData.panes && !m.emissiveMap && !m.transparent) { const t = panes.t.clone(), b = m.userData.panes; t.repeat.set(1 / (b[0] * panes.N), 1 / (b[1] * panes.N)); t.needsUpdate = true; m.emissiveMap = t; m.emissive.set(0xffffff); m.emissiveIntensity = 0; m.needsUpdate = true; lit.set(m, t); } } });
  }
  /* the lamp heads: off by day */
  const heads = []; scene.traverse((o) => { if (o.isInstancedMesh && o.material && o.material.isMeshBasicMaterial && o.material.color.r > 1.2 && !o.material.map) heads.push({ m: o.material, c: o.material.color.clone() }); });
  const clk = document.getElementById('clk'); let clkT = '';

  function apply() {
    place(hour);
    const sy = sunY, dayK = sm(0.10, 0.40, sy), warm = sm(0.50, 0.12, sy) * sm(-0.14, 0.0, sy), lampsOn = sm(0.06, -0.05, sy), up = sm(-0.03, 0.2, sy);
    night = sm(0.0, -0.16, sy);
    const out = night * (1 - inside);
    /* one light: the sun while it is up, the moon after. It is nearly out when it changes over. */
    /* the light's direction moves in small steps, so shadow edges hold still between them instead of shimmering */
    if (sy > -0.035) { _d.copy(sunNow); if (_d.y < 0.07) { _d.y = 0.07; _d.normalize(); } } else _d.copy(moonDir);
    if (_d.angleTo(env.sunDir) > 0.006) env.sunDir.copy(_d);
    _c.copy(base.sunC).lerp(dusk, warm * 0.85); if (sy <= -0.035) _c.copy(moonC); sun.color.copy(_c);
    sun.intensity = sy > -0.035 ? base.sun * up * (1 - 0.3 * warm) : 0.5 * sm(-0.05, -0.16, sy);
    glowN.intensity = 0.95 * sm(0.02, -0.14, sy) * (1 - inside);
    U.uTurn.value = turn; U.uSun.value.copy(sunNow); U.uDay.value = dayK; U.uWarm.value = warm; U.uNight.value = night; scene.environmentRotation.y = -turn;
    const dl = lerp(0.46, 1, sm(-0.05, 0.3, sy));   /* v271: Blue Hour was too dark */                                     /* how much light the sky still gives */
    /* indoors the rooms are lit by their own lights, the same at any hour */
    scene.environmentIntensity = lerp(lerp(base.envI * dl * (1 - 0.1 * warm), 0.36, night), 0.6, inside);
    scene.fog.color.copy(base.fog).lerp(fogD, warm * 0.45).lerp(fogN, night);
    r.toneMappingExposure = lerp(lerp(base.exp, 1.09, night), 0.84, inside);
    pools.im.visible = lampsOn > 0.02; pools.mat.opacity = 0.62 * lampsOn * lerp(0.35, 1, night);
    for (const h of heads) h.m.color.copy(h.c).multiplyScalar(lerp(0.22, 1.25, lampsOn));
    for (const [m, v] of glow) m.emissiveIntensity = v * (0.04 + 2.9 * Math.max(night, lampsOn)) * (1 - inside) + v * inside; /* v281 zero lit windows midday, on at dusk, interiors lit */
    for (const [m] of lit) m.emissiveIntensity = 1.85 * lampsOn * lerp(0.3, 1, night);
    if (clk) { const t = api.time; if (t !== clkT) clk.textContent = clkT = t; }
  }
  const api = {
    get hour() { return hour; }, get night() { return night; }, get sunY() { return sunY; }, get sun() { return sunNow; },
    /* is it working hours: the people at the desks are in from eight to seven */
    get work() { return hour >= 8 && hour < 19; },
    /* 'HH:MM' */
    get time() { const m = Math.floor(hour * 60); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); },
    set(h) { hour = ((h % 24) + 24) % 24; apply(); }, hold(on) { held = on; },
    update(dt) {
      if (!held) { hour += dt / (hour >= 6.5 && hour < 19 ? 360 : 180) /* v275: 1 game hour = 4 real min day; was racing to night */; if (hour >= 24) hour -= 24; }
      inside += ((foot.active && foot.inside ? 1 : 0) - inside) * Math.min(1, dt * 2.5);
      scanT -= dt; if (scanT <= 0) { scanT = 4; scan(); } /* v282 scan in daylight too: evening-only scan left lit windows/CEO warm at full emissive all midday */
      apply();
    }
  };
  scan(); apply(); /* v282 register before first midday apply */
  return api;
}
