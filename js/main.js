/* Mind Curator World — entry point. Loads, builds the world in steps so the blueprint keeps drawing, then runs the one frame loop. */
import * as THREE from 'three';
import { pickQuality, createEnv } from './env.js';
import { buildCity, SITE } from './city.js';
import { buildStudio } from './studio.js';
import { buildCar } from './car.js';
import { buildLandmarks } from './landmarks.js';
import { createDrive } from './drive.js';
import { createUI } from './ui.js';

const ui = createUI(), qs = new URLSearchParams(location.search);
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
const W = window.MCW = { state: 'loading', errors: [], t: [] }, T0 = performance.now();

async function boot() {
  const q = pickQuality();
  if (!q) { ui.fail(); return; }
  ui.progress(0.06, 'Reading the site');
  /* real progress: every texture, the sky and the screenshots report in through one manager */
  const manager = new THREE.LoadingManager(); let loaded = 0, total = 1, built = 0;
  const report = () => ui.progress(0.06 + 0.6 * (loaded / Math.max(total, 14)) + 0.34 * built);
  manager.onProgress = (u, l, t) => { loaded = l; total = t; report(); };
  const stage = async (k, what) => { W.t.push(what + ' ' + Math.round(performance.now() - T0)); built = k; ui.progress(0, what); report(); await frame(); await frame(); };

  const env = await createEnv(document.getElementById('gl'), q, manager);
  await stage(0.2, 'Laying the roads');
  const city = buildCity(env); env.scene.add(city.group);
  await stage(0.45, 'Raising the studio');
  const studio = await buildStudio(env, manager, city.mats); env.scene.add(studio.group);
  await stage(0.6, 'Setting out the landmarks');
  const looks = await buildLandmarks(env, manager, city.mats);
  looks.studio = { x: studio.screenCenter.x, y: studio.screenCenter.y, z: studio.screenCenter.z };
  await stage(0.75, 'Building the car');
  const car = buildCar(env); env.scene.add(car.group);
  const drive = createDrive(env, car, city, looks);
  await stage(0.85, 'Setting the light');
  /* wait for the textures, then draw once so every shader is ready before the drawing lifts */
  await new Promise((res) => { const chk = () => (loaded >= total ? res() : setTimeout(chk, 80)); chk(); });
  drive.update(1 / 60, false); env.renderer.compile(env.scene, env.camera); env.render();
  await stage(1, 'Ready');

  let driving = false, last = performance.now(), slow = 0, frames = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (ui.pageOpen()) return;
    if (drive.docked && drive.input.gas > 0 && W.state === 'docked') leave();
    drive.update(dt, driving); studio.wake(drive.at === 0, dt);
    env.render(); frames++;
    if (driving) { const t = drive.target; ui.mini(drive.st, drive.stops.indexOf(t), drive.visited, now); ui.readout(drive.docked ? drive.stops[drive.at].name : t ? t.name : '', drive.remaining, drive.speed, drive.near, drive.docked); }
    /* hold the frame rate: if it stays low for a couple of seconds, step the quality down once */
    if (!q.soft && frames > 90) { slow = dt > 1 / 30 ? slow + dt : Math.max(0, slow - dt * 2); if (slow > 2.5) { env.stepDown(); slow = 0; } }
  }
  requestAnimationFrame(loop);

  function leave() { drive.leave(); }
  drive.on((stop) => { W.state = 'docked'; document.body.classList.add('docked'); ui.openDock(stop, leave); }, () => { W.state = 'driving'; document.body.classList.remove('docked'); ui.closeDock(); });
  ui.bindInput(drive.input, {
    map: () => { if (W.state === 'start' || W.state === 'loading') return; ui.map(!ui.mapOpen(), { x: drive.st.x, z: drive.st.z, th: drive.st.th }, { visited: drive.visited, target: drive.stops.indexOf(drive.target) }); },
    page: () => ui.page(true), mapTap: (e) => { const k = ui.mapPick(e); if (k >= 0 && !drive.docked) drive.setTarget(k); ui.map(false); }, esc: () => { if (ui.mapOpen()) ui.map(false); else if (drive.docked) leave(); },
    open: () => drive.forceDock()
  });

  await ui.reveal();
  W.state = 'start';
  const go = () => { W.state = 'driving'; driving = true; drive.setLights(true); drive.setMode('chase'); ui.hud(true); };
  ui.start(go, () => ui.page(true));

  /* hooks for checking the build in a headless browser */
  Object.assign(W, { q, drive, env, go: () => ui.skipStart(), cam: (a) => { drive.cam.free = a; }, sim: (sec, inp) => { Object.assign(drive.input, inp || {}); for (let i = 0; i < sec * 60; i++) drive.update(1 / 60, driving); return { state: W.state, x: drive.st.x, z: drive.st.z, v: drive.st.v, th: drive.st.th, left: drive.remaining }; }, info: () => ({ calls: env.renderer.info.render.calls, tris: env.renderer.info.render.triangles, tex: env.renderer.info.memory.textures, geo: env.renderer.info.memory.geometries }) });
  if (qs.get('autostart')) ui.skipStart();
}
addEventListener('error', (e) => W.errors.push(String(e.message)));
boot().catch((e) => { console.error(e); W.errors.push(String(e && e.stack || e)); ui.fail(); });
