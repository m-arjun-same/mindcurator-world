/* Mind Curator World — the day. The clock runs from morning through dusk into night and round again; the light follows it:
   the sun dims and warms towards evening, the sky and the light from it fall away, the street lamps throw pools on the
   pavement, windows glow. The sky is one photograph, so the sun stays where the picture has it; only its strength and
   colour change. Indoors the lights are on, so a room stays lit at night.
   The day is long and the night short: an hour of daylight is a minute, an hour of night twenty seconds. Sleeping (the
   bed at home) moves the clock to morning. */
import * as THREE from 'three';
import { SITE } from './city.js';

const sm = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;

export function createDay(env, foot) {
  const scene = env.scene, sun = env.sun, r = env.renderer;
  const base = { sun: sun.intensity, sunC: sun.color.clone(), bg: scene.backgroundIntensity, envI: scene.environmentIntensity, fog: scene.fog.color.clone(), exp: r.toneMappingExposure };
  const dusk = new THREE.Color(0xffa25e), moon = new THREE.Color(0x8fa6d8), fogN = new THREE.Color(0x0b0f18), _c = new THREE.Color();
  const q = new URLSearchParams(location.search);
  let hour = q.get('hour') != null ? +q.get('hour') : 10, night = 0, inside = 0, held = q.get('hour') != null && q.get('clock') !== 'run';

  /* ---- the pools of light under the street lamps ---- */
  const pools = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,226,180,0.85)'); gr.addColorStop(0.3, 'rgba(255,214,160,0.42)'); gr.addColorStop(0.65, 'rgba(255,205,150,0.12)'); gr.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false, fog: false });
    const S = SITE, spots = [];
    for (let a = S.R_OUT + 16; a < 330; a += 34) for (const s of [-1, 1]) { const e = s * (S.A + 1.1 - 2.1), k = s * (S.A + 1.1); spots.push([e, a, k, a], [a, e, a, k], [-a, e, -a, k]); }
    const im = new THREE.InstancedMesh(geo, mat, spots.length * 2), d = new THREE.Object3D();
    spots.forEach((p, i) => { d.position.set(p[0], 0.03, p[1]); d.scale.set(22, 1, 22); d.updateMatrix(); im.setMatrixAt(i * 2, d.matrix); d.position.set(p[2], 0.185, p[3]); d.scale.set(9, 1, 9); d.updateMatrix(); im.setMatrixAt(i * 2 + 1, d.matrix); });
    im.renderOrder = 2; im.visible = false; im.userData.ghost = true; im.frustumCulled = false; scene.add(im);
    return { im, mat };
  })();

  /* ---- windows: what already glows glows more; the glass of the blocks gets rooms lit behind some panes ---- */
  const panes = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); let s = 99; const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = R(); if (v < 0.58) continue; const l = 120 + R() * 135, w = R(); g.fillStyle = w < 0.7 ? `rgb(${l},${l * 0.78},${l * 0.5})` : `rgb(${l * 0.8},${l * 0.88},${l})`; g.fillRect(x * 32 + 2, y * 32 + 3, 28, 26); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const glow = new Map(), lit = new Map(); let scanned = 0, scanT = 0;
  function scan() {
    scene.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (!m || !m.isMeshStandardMaterial || glow.has(m) || lit.has(m)) continue;
      if (m.emissiveIntensity > 0 && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.05) { glow.set(m, m.emissiveIntensity); continue; }
      if (m.metalness >= 0.9 && m.roughness <= 0.1 && !m.transparent && !m.emissiveMap && m.normalMap) { const t = panes.clone(); t.repeat.copy(m.normalMap.repeat).multiplyScalar(1 / 8); t.needsUpdate = true; m.emissiveMap = t; m.emissive.set(0xffffff); m.emissiveIntensity = 0; m.needsUpdate = true; lit.set(m, t); } } });
    scanned = glow.size + lit.size;
  }

  function apply() {
    /* night: 0 by day, 1 from an hour after sunset to an hour before sunrise. warm: the low sun at either end of the day */
    const h = hour; night = h >= 12 ? sm(17.6, 19.6, h) : 1 - sm(5.0, 7.0, h);
    const warm = h >= 12 ? sm(16.2, 18.2, h) * (1 - sm(18.6, 19.6, h)) : sm(5.2, 6.2, h) * (1 - sm(6.6, 8.2, h));
    const out = night * (1 - inside);
    _c.copy(base.sunC).lerp(dusk, warm * 0.8).lerp(moon, night); sun.color.copy(_c); sun.intensity = lerp(base.sun * (1 - 0.35 * warm), 0.16, night);
    scene.backgroundIntensity = lerp(base.bg * (1 - 0.25 * warm), 0.035, night);
    scene.environmentIntensity = lerp(base.envI * (1 - 0.15 * warm), lerp(0.1, 0.62, inside), night);
    scene.fog.color.copy(base.fog).lerp(dusk, warm * 0.18).lerp(fogN, night);
    r.toneMappingExposure = lerp(base.exp, 1.0, out);
    pools.im.visible = night > 0.02; pools.mat.opacity = 0.5 * night;
    for (const [m, v] of glow) m.emissiveIntensity = v * (1 + 1.3 * night);
    for (const [m] of lit) m.emissiveIntensity = 0.9 * night;
  }
  const api = {
    get hour() { return hour; }, get night() { return night; },
    /* 'HH:MM' */
    get time() { const m = Math.floor(hour * 60); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); },
    set(h) { hour = ((h % 24) + 24) % 24; apply(); }, hold(on) { held = on; },
    update(dt) {
      if (!held) { hour += dt / (hour >= 6.5 && hour < 19 ? 60 : 20); if (hour >= 24) hour -= 24; }
      inside += ((foot.active && foot.inside ? 1 : 0) - inside) * Math.min(1, dt * 2.5);
      scanT -= dt; if (scanT <= 0 && (night > 0 || hour > 16)) { scanT = 4; scan(); }
      apply();
    }
  };
  apply();
  return api;
}
