/* Weather: drifting procedural clouds, optional rain, wet-road sheen. One draw for rain, sprites for clouds. */
import * as THREE from 'three';

export function createWeather(env, q) {
  const scene = env.scene;
  let rainOn = false;
  try { rainOn = localStorage.getItem('mcw.rain') === '1'; } catch (e) {}
  window.MCW = window.MCW || {}; MCW.rain = rainOn;

  /* clouds: soft canvas puffs */
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const g = cv.getContext('2d');
  for (let i = 0; i < 46; i++) {
    const x = 38 + Math.random() * 180, y = 96 + Math.random() * 64, r = 22 + Math.random() * 48;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.34)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const clouds = new THREE.Group(); const cloudMat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.5, depthWrite: false, fog: false });
  const nCloud = q.tier === 0 ? 14 : 26;
  for (let i = 0; i < nCloud; i++) {
    const s = new THREE.Sprite(cloudMat);
    const a = Math.random() * Math.PI * 2, r = 180 + Math.random() * 620;
    s.position.set(Math.cos(a) * r, 135 + Math.random() * 85, Math.sin(a) * r);
    s.scale.set(150 + Math.random() * 190, 42 + Math.random() * 46, 1);
    s.userData.v = 1.1 + Math.random() * 1.6;
    clouds.add(s);
  }
  scene.add(clouds);

  /* rain: one LineSegments in a box that follows the camera */
  const N = q.tier === 0 ? 450 : 950, pos = new Float32Array(N * 6), drops = [];
  for (let i = 0; i < N; i++) drops.push([(Math.random() - 0.5) * 70, Math.random() * 42, (Math.random() - 0.5) * 70, 17 + Math.random() * 9]);
  const rgeo = new THREE.BufferGeometry();
  rgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const rain = new THREE.LineSegments(rgeo, new THREE.LineBasicMaterial({ color: 0xcfe2f2, transparent: true, opacity: 0.42 }));
  rain.frustumCulled = false; rain.visible = rainOn; scene.add(rain);

  const roadMats = new Set();
  scene.traverse((o) => { const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) if (m && m.name === 'mcw-road') roadMats.add(m); });
  const fog0 = { near: scene.fog.near, far: scene.fog.far };
  function apply() {
    rain.visible = rainOn; MCW.rain = rainOn;
    for (const m of roadMats) { m.roughness = rainOn ? 0.36 : 0.84; m.envMapIntensity = rainOn ? 0.9 : 0.32; }
    scene.fog.near = rainOn ? 90 : fog0.near; scene.fog.far = rainOn ? 780 : fog0.far;
    cloudMat.opacity = rainOn ? 0.78 : 0.5;
    cloudMat.color.set(rainOn ? 0x9aa3ad : 0xffffff);
    try { localStorage.setItem('mcw.rain', rainOn ? '1' : '0'); } catch (e) {}
  }
  apply();
  return {
    get rain() { return rainOn; },
    toggle() { rainOn = !rainOn; apply(); return rainOn; },
    update(dt, cam, night) {
      for (const s of clouds.children) {
        s.position.x += s.userData.v * dt * (rainOn ? 2.2 : 1);
        if (s.position.x > 850) s.position.x = -850;
      }
      cloudMat.opacity = (rainOn ? 0.78 : 0.5) * (1 - night * 0.55);
      if (!rainOn) return;
      const cx = cam.position.x, cz = cam.position.z;
      for (let i = 0; i < N; i++) {
        const d = drops[i]; d[1] -= d[3] * dt; d[0] += dt * 2.2;
        if (d[1] < 0) { d[1] = 38 + Math.random() * 6; d[0] = (Math.random() - 0.5) * 70; d[2] = (Math.random() - 0.5) * 70; }
        if (d[0] > 36) d[0] -= 72;
        const x = cx + d[0], y = d[1], z = cz + d[2], o = i * 6;
        pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
        pos[o + 3] = x - 0.06; pos[o + 4] = y + 0.72; pos[o + 5] = z;
      }
      rgeo.attributes.position.needsUpdate = true;
    },
  };
}
