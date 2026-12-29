/* Mind Curator World — entry point. Loads, builds the world in steps so the blueprint keeps drawing, then runs the one frame loop. */
import * as THREE from 'three';
import { lifts } from './lift.js?v=228open2';
import { leds } from './led.js?v=228open2';
import { pickQuality, createEnv } from './env.js?v=228open2';
import { buildCity, SITE, roadSD } from './city.js?v=228open2';
import { buildStudio } from './studio.js?v=228open2';
import { createVehicles } from './vehicles.js?v=228open2';
import { buildLandmarks } from './landmarks.js?v=228open2';
import { buildStreet } from './street.js?v=228open2';
import { createDrive } from './drive.js?v=228open2';
import { createUI } from './ui.js?v=228open2';
import { createFoot } from './foot.js?v=228open2';
import { who as WHO } from './who.js?v=228open2';
import { places } from './places.js?v=228open2';
import { solids } from './solids.js?v=228open2';
import { createLife } from './npc/life.js?v=228open2';
import { tags } from './npc/tags.js?v=228open2';
import { mic } from './npc/mic.js?v=228open2';
import { chat } from './npc/chat.js?v=228open2';
import { brain, mountBrains } from './npc/brain.js?v=228open2';
import { team } from './team.js?v=228open2';
import { buildHome } from './home.js?v=228open2';
import { buildFlats } from './flats.js?v=228open2';
import { createResume } from './resume.js?v=228open2';
import { createDay } from './daynight.js?v=228open2';
import { createTraffic } from './traffic.js?v=228open2';
import { createRides } from './rides.js?v=228open2';
import { rideInput } from './rides-logic.js?v=228open2';
import { lod } from './lod.js?v=228open2';
import { createShell } from './shell.js?v=228open2';
import { createDrone } from './drone.js?v=228open2';
import { createTour } from './tour.js?v=228open2';
import { buildNature } from './nature.js?v=228open2';
import { buildCityLife } from './citylife.js?v=228open2';
import { buildAnimals } from './animals.js?v=228open2';
import { buildWeather } from './weather.js?v=228open2';
import { buildFootpath } from './footpath.js?v=228open2';
import { WIND } from './kit.js?v=228open2';
import { PERF, watchdogStep, nearGate } from './perf-logic.js?v=228open2';

const ui = createUI(), qs = new URLSearchParams(location.search);
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
/* the next picture, or a twentieth of a second if none is being drawn (a tab in the background, a browser with no screen) */
const beat = () => new Promise((r) => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 50); });
const W = window.MCW = { state: 'loading', errors: [], t: [] }, T0 = performance.now();

async function boot() {
  const q = pickQuality();
  if (!q) throw new Error('WebGL2 unavailable');   /* v226: goes through the low-tier retry, then page + Enter World */
  ui.progress(0.06, 'Reading the site');
  /* real progress: every texture, the sky and the screenshots report in through one manager */
  const manager = new THREE.LoadingManager(); let loaded = 0, total = 1, built = 0;
  const report = () => ui.progress(0.06 + 0.6 * (loaded / Math.max(total, 14)) + 0.34 * built);
  manager.onProgress = (u, l, t) => { loaded = l; total = t; report(); };
  /* v227: beat(), not frame() — rAF alone hangs boot forever where no frame is
     drawn (background/in-app webview); beat falls back to a 50 ms timer */
  const stage = async (k, what) => { W.t.push(what + ' ' + Math.round(performance.now() - T0)); built = k; ui.progress(0, what); report(); await beat(); await beat(); };

  /* v228: EVERY boot stage is isolated. One system throwing (a missing
     landmark file did, v224-v227) must degrade that system, never drop the
     whole world to the page / Enter loop. Errors collect in W.errors and the
     fallback page displays the last one (js/ui.js fail). */
  const safe = (name, fn, fb) => { try { const r = fn(); return r && r.catch ? r.catch((e) => { console.error(name, e); W.errors.push(name + ': ' + (e && e.message || e)); return fb; }) : r; } catch (e) { console.error(name, e); W.errors.push(name + ': ' + (e && e.message || e)); return fb; } };
  const env = await createEnv(document.getElementById('gl'), q, manager);
  if (qs.get('solo')) return solo(env, manager, qs.get('solo'), () => loaded >= total);
  await stage(0.2, 'Laying the roads');
  const city = safe('city', () => buildCity(env), { group: new THREE.Group(), mats: { asphalt: new THREE.MeshStandardMaterial({ color: 0x2e3136 }) }, roadMat: null }); env.scene.add(city.group);
  await stage(0.45, 'Raising the studio');
  const studio = await safe('studio', () => buildStudio(env, manager, city.mats), { group: new THREE.Group(), wake() {}, screenCenter: new THREE.Vector3(-80, 36, -125) }); env.scene.add(studio.group);
  await stage(0.6, 'Setting out the landmarks');
  W.env_pending = env.pending;
  /* ?all: every landmark before the start, as it used to be */
  const lms = await safe('landmarks', () => buildLandmarks(env, manager, city.mats, qs.has('all') ? 1e9 : 150), { looks: {}, register() {}, rest: () => Promise.resolve(), waiting: 0, inView: 0 }), looks = lms.looks;
  const street = safe('street', () => buildStreet(env, city.mats), new THREE.Group());
  safe('footpath', () => buildFootpath(env, street, city.mats));   /* v210 granite footpath, tactile strip, hedges, staked trees, blue signs */
  safe('landmarks.register', () => lms.register());
  const home = await safe('home', () => buildHome(env, manager), null); await safe('flats', () => buildFlats(env), null);
  /* v226: one optional system crashing must not drop the whole world to the
     plain page (Jai: opening as page not world). Core city/studio/landmarks
     still fail loudly; nature/citylife/animals/weather degrade to no-ops. */
  const stub = (extra) => Object.assign({ group: { visible: true }, tick() {}, mats: { asphalt: city.mats.asphalt }, toggle: () => 'clear' }, extra || {});
  const nature = safe('nature', () => buildNature(env), stub());
  const citylife = safe('citylife', () => buildCityLife(env, city.mats), stub());
  const animals = safe('animals', () => buildAnimals(env), stub());
  const weather = safe('weather', () => buildWeather(env, [city.roadMat, city.mats.asphalt, nature.mats.asphalt]), stub());
  looks.studio = { x: studio.screenCenter.x, y: studio.screenCenter.y, z: studio.screenCenter.z };
  await stage(0.75, 'Building the car');
  const vehicles = safe('vehicles', () => createVehicles(env), { proxy: new THREE.Group(), ceo: { group: new THREE.Group() }, taxi: { group: new THREE.Group() }, update() {}, hint: () => '', trySwap: () => false }), car = vehicles.proxy;
  /* where the shadow map is coarse (the low tier) the car's own cast shadow would be a row of blocks: it keeps its soft contact shadow instead */
  if (q.span * 2 / q.shadow > 0.085) for (const c of [vehicles.ceo, vehicles.taxi]) c.group.traverse((o) => { o.castShadow = false; });
  const drive = safe('drive', () => createDrive(env, car, city, looks),
    { input: { gas: 0, brake: 0, steer: 0 }, st: { x: -43, z: -150, th: 0, v: 0 }, stops: SITE.STOPS, visited: SITE.STOPS.map(() => false), target: SITE.STOPS[0], docked: false, at: 0, remaining: 0, speed: 0, near: false, cam: {}, update() {}, on() {}, leave() {}, park() {}, forceDock() {}, setMode() {}, setTarget() {} });
  const foot = await safe('foot', () => createFoot(env, drive, car),
    { active: false, inside: false, board: false, where: '', hint: '', mode: 'car', st: { x: -43, y: 0, z: -150, th: 0 }, input: { mx: 0, my: 0, run: false }, look: { dist: 3.4, pitch: 0.2, yaw: 0 }, who: {}, update() {}, turn() {}, act: () => false });
  const day = W.day = safe('day', () => createDay(env, foot), { update() {}, set() {}, time: '', night: false, sunY: 1 });   /* the clock and the light that follows it */
  const traffic = safe('traffic', () => createTraffic(env, q), { update() {}, clock: 0 });
  const rides = safe('rides', () => createRides(env), { active: false, label: '', speed: 0, alt: 0, wash: 0, update() {}, hint: () => '', tryAct: () => false });
  let flashText = '', flashT = 0;
  const flash = (t) => { flashText = t; flashT = 2.6; };
  /* Slop New York's camera set and time presets, adapted: V cycles the camera, T the hour;
     Shift-click a place on the map (M) to go straight there */
  const CAMS = [['Follow', 3.4, 0.2], ['High follow', 8.5, 0.42], ['Scenic orbit', 15, 0.3], ['Close', 1.5, 0.1]];
  let camMode = 0;
  const HOURS = [['Dawn', 6.8], ['Morning', 10], ['Midday', 13], ['Golden hour', 17.6], ['Dusk', 19.2], ['Night', 21.5]];
  let hourMode = 1;
  addEventListener('keydown', (e) => {
    if (e.repeat || /INPUT|TEXTAREA/.test(e.target.tagName || '')) return;
    if (e.code === 'KeyV') { camMode = (camMode + 1) % CAMS.length;
      if (foot.active && !rides.active) { foot.look.dist = CAMS[camMode][1]; foot.look.pitch = CAMS[camMode][2]; }
      flash('Camera: ' + CAMS[camMode][0]); }
    if (e.code === 'KeyT') { hourMode = (hourMode + 1) % HOURS.length;
      day.set(HOURS[hourMode][1]); flash(HOURS[hourMode][0] + ' \u00b7 ' + day.time); }
  });   /* signals only; no extra cars, no ambient traffic drives around (js/traffic.js) */
  const life = safe('life', () => createLife(env, { foot, drive, car, places, solids, q, day }),
    { update() {}, alts: () => [], alt() {}, act: () => false, hint: () => '', voice: { busy: false } });   /* the people in the places, and what the player carries */
  tags.probe = (x, y, z) => places.solid(x, y, z); env.pre.push((c) => tags.tick(c, W.state !== 'intro'));   /* the names over people's heads, where the camera stands as the picture is drawn */
  env.pre.push((c) => lod.tick(c)); W.lod = lod;   /* far landmarks stand as their lighter cut */
  const resume = safe('resume', () => createResume({ drive, foot, day, life, places, lifts, vehicles }),
    { saved: null, begin: () => false, tick() {}, mount() {}, save() {}, clear() {} });   /* v227: a bad old save can never block boot */
  const toggleMap = () => { if (W.state === 'start' || W.state === 'loading') return;
    const p = foot.active ? foot.st : drive.st;
    ui.map(!ui.mapOpen(), { x: p.x, z: p.z, th: p.th }, { visited: drive.visited, target: W.tour ? W.tour.index : drive.stops.indexOf(drive.target) }); };
  const drone = safe('drone', () => createDrone({ camera: env.camera, canvas: env.renderer.domElement, stops: SITE.STOPS, flash }),
    { active: false, tick() {} }); W.drone = drone;
  const shell = safe('shell', () => createShell({ foot, drive, rides, vehicles, ui, flash, roadSD, day, resume, SITE, places, solids, drone,
    mapToggle: toggleMap, isClient: () => WHO.kind === 'client', onState: (st) => { W.state = st; } }),
    { tick() {}, span: () => 210, mapTap() {} });
  /* the guided journey: objective card + beacon, one building at a time in
     process order; advancing retargets the route ribbon and minimap ring */
  const syncTour = () => { drive.visited.forEach((_, i) => { drive.visited[i] = i < tour.done.length; });
    if (tour.index >= 0) drive.setTarget(tour.index); };
  /* v227: tour isolated — its ReferenceError (ring, js/tour.js) was the boot
     crash that dropped the whole world to the page; a guide must never do that */
  const tour = W.tour = safe('tour', () => createTour(env, drive.stops, (step, restarted, complete) => {
    syncTour();
    if (restarted) flash('Journey restarted \u00b7 Step 1: Studio');
    else if (complete) flash('Journey complete \u2014 all 13 places visited');
    else if (step) flash(step.name + ' done \u2713 \u00b7 Next: ' + drive.stops[tour.index].name);
  }), { done: [], index: -1, tick() {} });
  syncTour();
  await stage(0.85, 'Setting the light');
  /* wait for the textures, then draw once so every shader is ready before the
     drawing lifts — v227: 15 s cap, one hung texture must not hang boot */
  await new Promise((res) => { const t0 = Date.now();
    const chk = () => (loaded >= total || Date.now() - t0 > 15000 ? res() : setTimeout(chk, 80)); chk(); });
  safe('first-frame', () => { drive.update(1 / 60, false); env.renderer.compile(env.scene, env.camera); env.render(); });
  await stage(1, 'Ready');

  let driving = false, last = performance.now(), frames = 0; const wd = { slow: 0, fast: 0, level: 0 };
  /* is anyone walking near him (he himself, too)? Then the held shadow map (js/env.js) is drawn afresh as they go, so a shadow walks
     with whoever throws it and never lags or jumps; it is held only while the room, or the night street, stands still */
  const mv = { list: [], t: -1e9, was: new Map() };
  function stirring(now, dt) {
    if (now - mv.t > 1200) { mv.t = now; mv.list.length = 0; env.scene.traverse((o) => { if (o.isSkinnedMesh && o.castShadow && o.skeleton && o.skeleton.bones.length) mv.list.push(o.skeleton.bones[0]); }); for (const b of mv.was.keys()) if (mv.list.indexOf(b) < 0) mv.was.delete(b); }
    const p = foot.st; let s = false;
    for (const b of mv.list) { const e = b.matrixWorld.elements, x = e[12], y = e[13], z = e[14], w = mv.was.get(b); if (!w) { mv.was.set(b, [x, y, z]); continue; }
      const d = Math.hypot(x - w[0], y - w[1], z - w[2]); w[0] = x; w[1] = y; w[2] = z; if (d > 0.3 * Math.max(dt, 0.004) && d < 3 && Math.hypot(x - p.x, z - p.z) < 40) s = true; }
    return s;
  }
  let loopErr = false;
  function loop(now) {
    requestAnimationFrame(loop);
    try { loopBody(now); } catch (e) { if (!loopErr) { loopErr = true; console.error('loop', e); W.errors.push('loop: ' + (e && e.message || e)); } try { env.render(); } catch (e2) {} }
  }
  function loopBody(now) {
    const el = Math.min(0.5, (now - last) / 1000), dt = Math.min(0.05, el); last = now;
    if (ui.pageOpen()) return;
    if (foot.active) { if (rides.active) { const ri = rideInput(ui.walk);
        drive.input.gas = Math.max(ri.gas, drive.input.gas || 0); drive.input.brake = Math.max(ri.brake, drive.input.brake || 0);
        drive.input.steer = ri.steer || drive.input.steer || 0; }
      else { drive.input.steer = 0; drive.input.gas = 0; drive.input.brake = 0; }
      foot.input.mx = ui.walk.mx; foot.input.my = ui.walk.my; foot.input.run = ui.walk.run;
      /* (the client) a key pressed and let go between two pictures is still a press: what it asked for is his for this one */
      if (foot.who.client && ui.walk.lat && !ui.walk.mx && !ui.walk.my) { foot.input.mx = ui.walk.lx || 0; foot.input.my = ui.walk.ly || 0; } }
    if (ui.walk) ui.walk.lat = 0;
    if (drive.docked && drive.input.gas > 0 && (W.state === 'docked' || W.state === 'parked')) leave();
    if (driving && !drone.active) { foot.update(dt); life.update(dt); day.update(dt); resume.tick(dt);
      /* (the client, on foot) where pictures come slower than twenty a second the world's clock gives each only a twentieth of a second, so everything
         went in slow motion: at one picture a second a kick on the board took a minute to carry him three metres (seen as "he pushes and does not move",
         v170). His own steps now make up the time that passed, half a second of it at most, a twentieth at a time; qa: client-real-foot-test-v171.mjs */
      if (foot.who.client) for (let more = el - dt, i = 0; more > 0.004 && i < 9 && foot.active; i++) { const d = Math.min(0.05, more); more -= d; foot.update(d, true); } }
    shell.tick(); if (driving) tour.tick(now, foot.active ? foot.st : drive.st, foot.where); if (ui.touchMode) ui.touchMode(rides.active || (!foot.active && driving ? 'car' : null));
    if (drone.active) { /* player frozen; exit returns exactly */ }
    else if (rides.active) { const gi = drive.input.gas, bi = drive.input.brake, si = drive.input.steer;
      rides.update(dt, { input: drive.input, foot, night: day.night, shift: ui.walk.run, down: !!(ui.touchDrive && ui.touchDrive.down) });
      drive.input.gas = 0; drive.input.brake = 0; drive.input.steer = 0; drive.update(dt, driving);
      drive.input.gas = gi; drive.input.brake = bi; drive.input.steer = si;
    } else drive.update(dt, driving);
    traffic.update(dt, { night: day.night }); vehicles.update(dt, day.night); studio.wake(drive.at === 0, dt);
    WIND.uTime.value += dt;   /* v209 tree/reed sway clock */
    nature.tick(dt, foot.active ? foot.st : drive.st, rides.wash);
    citylife.tick(dt, day.night, foot.active ? foot.st : drive.st, traffic.clock);
    animals.tick(dt, foot.active ? foot.st : drive.st);
    weather.tick(dt, foot.active ? foot.st : drive.st);
    if (drone.active) { env.scene.fog.near = 1400; env.scene.fog.far = 5200; } /* v221 drone: less haze over whole world */
    leds.tier = q.tier; leds.update(dt, env.camera, foot.active ? foot.st : drive.st, foot.inside);
    mic.tick(driving && foot.active); chat.tick(driving && foot.active);
    env.hold.indoor = foot.active && foot.inside; env.hold.night = foot.active && day.sunY < -0.05; env.hold.stir = (env.hold.indoor || env.hold.night) && stirring(now, dt);   /* (the moon is the light from -0.035 down, js/daynight.js) */
    drone.tick(dt); env.render(); frames++;
    if (driving) { const t = drive.target; ui.alts(foot.active ? life.alts() : null, (k) => life.alt(k)); if (flashT > 0) flashT -= dt;
    if (camMode === 2 && foot.active && !rides.active) foot.look.yaw += dt * 0.11;
    ui.foot(foot.active, flashT > 0 ? flashText : rides.hint(foot) || vehicles.hint(foot) || life.hint() || (life.voice.busy && foot.hint === 'sit' ? '' : foot.hint)); ui.mini(foot.active ? foot.st : drive.st, tour.index, drive.visited, now, { span: shell.span() }); if (foot.active) ui.readout(foot.where, 'foot', 0, 0, false, foot.board ? 'On the board' : ''); else ui.readout(drive.docked ? drive.stops[drive.at].name : t ? t.name : '', drive.remaining, drive.speed, drive.near, drive.docked);
      if (rides.active) ui.readout(rides.label, 0, rides.speed, 0, false, rides.alt ? Math.round(rides.alt) + ' m up' : 'F to get off'); }
    /* v220 FPS watchdog: <30 fps sustained steps quality down (AO/shadow/composer/DPR);
       >55 fps for 8 s recovers one step. Far nature/citylife/animals groups are not drawn
       at all (drone exempt: it must see the whole world). */
    if (!q.soft && frames > 45) { const act = watchdogStep(wd, el, 1 / Math.max(el, 1e-4));
      if (act === 'down') env.stepDown(); else if (act === 'up') env.stepUp(); }
    if ((frames & 15) === 0) { const c = env.camera.position;
      nature.group.visible = drone.active || nearGate(nature.group.visible, Math.hypot(c.x + 20, c.z + 15), PERF.groupCullM);
      citylife.group.visible = drone.active || nearGate(citylife.group.visible, Math.hypot(c.x - 60, c.z), PERF.groupCullM);
      animals.group.visible = drone.active || nearGate(animals.group.visible, Math.hypot(c.x, c.z + 40), PERF.groupCullM); }
  }
  requestAnimationFrame(loop);

  function leave() { drive.leave(); }
  drive.on((stop) => { if (stop.quiet) { W.state = 'parked'; return; } W.state = 'docked'; document.body.classList.add('docked'); ui.openDock(stop, leave); }, () => { W.state = 'driving'; document.body.classList.remove('docked'); ui.closeDock(); });
  ui.bindInput(drive.input, {
    map: toggleMap,
    page: () => ui.page(true), mapTap: (e) => shell.mapTap(e), esc: () => { if (ui.mapOpen()) ui.map(false); else if (drive.docked) leave(); },
    open: () => { if (rides.active) return; if (!foot.active) drive.forceDock(); else life.alt('E'); },
    /* R: a contextual action indoors wins; otherwise R is the rain toggle */
    alt: (k) => { if (k === 'R' && !(foot.active && life.alts().some((a) => a.key === 'R'))) {
        const ph = weather.toggle(); flash(ph === 'rain' ? 'Rain' : ph === 'rainbow' ? 'Rainbow' : 'Clear sky'); return; }
      if (!rides.active && foot.active) life.alt(k); },
    act: () => { if (W.state !== 'driving' && W.state !== 'parked') return; if (rides.tryAct(foot)) return; if (life.act()) return; vehicles.trySwap(foot, drive); if (foot.act() && !foot.active) ui.applyKeys(); }, look: (dx, dy) => foot.turn(dx, dy)
  });

  /* is a plot in front of his eyes: in the picture as it is now, or ahead of the car (or of him) within the haze */
  const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sp = new THREE.Sphere(); let reach = 1;   /* (for holding the start only the nearer ones count: a far one rises in the haze) */
  const sees = (lm) => { const c = env.camera; c.updateMatrixWorld(); _fr.setFromProjectionMatrix(_pm.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); _sp.center.set(lm.x, 14, lm.z); _sp.radius = 34;
    if (_fr.intersectsSphere(_sp) && c.position.distanceTo(_sp.center) < 900 * reach) return true;
    const p = foot.active ? foot.st : drive.st, dx = lm.x - p.x, dz = lm.z - p.z, d = Math.hypot(dx, dz); return d < 520 * reach && (d < 60 || (dx * Math.sin(p.th) + dz * Math.cos(p.th)) / d > 0.35); };
  await safe('reveal', () => ui.reveal(), null);
  W.state = 'start';
  /* the landmarks further out go up now, behind the start screen, nearest to where he is (or was, last visit) first */
  W.lms = lms; W.built = lms.rest(() => { const sv = resume.saved; return sv ? (sv.foot && sv.me ? { x: sv.me[0], z: sv.me[2] } : { x: sv.car[0], z: sv.car[1] }) : foot.active ? foot.st : drive.st; }, async () => { await beat(); await beat(); }, sees);
  /* the start holds a beat (a few seconds at most) while a landmark that would be seen from the driving seat is still going up */
  /* everything heavy that the first seconds of the drive would otherwise pay for is done here, behind the start screen: every landmark
     stands, the inside of the place he starts beside is made and its solids read, his own body is fetched, and one picture is drawn so
     the new shaders and textures are already on the card. The start holds for it ("One moment") instead of stuttering after it. */
  let warm = false; const startAt = () => { const sv = resume.saved; return sv ? (sv.foot && sv.me ? { x: sv.me[0], y: sv.me[1] || 0, z: sv.me[2], on: true } : { x: sv.car[0], y: 0, z: sv.car[1], on: false }) : foot.active ? { x: foot.st.x, y: foot.st.y, z: foot.st.z, on: true } : { x: drive.st.x, y: 0, z: drive.st.z, on: false }; };
  W.warmed = (async () => { try { await W.built; await beat();
    /* (the client's files are waited for 6 s at most here, and only when the address itself asked for him: where he is merely the choice marked
       on the start screen, nothing of his is fetched until the start is held, so switching to the CEO costs no download. If they are slow he is
       still on his way when the drive begins, and is said to be, js/character.js) */
    if (foot.who.load) { if (WHO.kind === 'client') { if (WHO.forced) await Promise.race([Promise.resolve(foot.who.load()).catch(() => {}), new Promise((r) => setTimeout(r, 6000))]); } else await foot.who.load(); await beat(); }
    const at = startAt(); for (let i = 0; i < 600 && W.state === 'start'; i++) { places.update(1 / 30, at, at.on); const p = places.list.find((q) => q.want); if (!p || (!p.loading && (!p.vox || p.vox.ready))) break; await beat(); }
    if (W.state === 'start') { await beat(); if (env.renderer.compileAsync && env.renderer.extensions.has('KHR_parallel_shader_compile')) await env.renderer.compileAsync(env.scene, env.camera); else env.renderer.compile(env.scene, env.camera); await beat(); }
    /* and one picture of everything, in view or not: each shader is used once and each texture and mesh goes up to the card now, not the first time he turns to look at it */
    if (W.state === 'start') { const un = []; env.scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine) && o.frustumCulled) { o.frustumCulled = false; un.push(o); } }); try { env.render(); } finally { for (const o of un) o.frustumCulled = true; } await beat(); }
  } catch (e) { console.error(e); } warm = true; W.__warm = true; })();
  ui.gate = () => warm;
  for (const [n, f] of [['brains', mountBrains], ['mic', () => mic.mount()], ['chat', () => chat.mount()]])
    try { f(); } catch (e) { console.error(n, e); W.errors.push(n + ': ' + (e && e.message || e)); }   /* v227 optional mounts isolated */
  const go = () => { W.state = 'driving'; driving = true; document.body.classList.add('started'); if (foot.who.load) Promise.resolve(foot.who.load()).then(() => { /* the client's own buttons (Skateboard, Jump): fetched only with him */ if (WHO.kind === 'client' && !foot.who.client) { console.warn('client:', 'asked for, and he is the CEO'); WHO.dbg(WHO.ver() + ' \u00b7 CEO in place of the client (see the note)'); } if (foot.who.client && foot.who.afoot && !W.pad) import('./client/pad.js?v=' + (window.MC && (MC.PIN || MC.V) || 1)).then((m) => { W.pad = m.createPad(foot, WHO); }).catch((e) => { console.warn('client:', 'his buttons could not be loaded (' + (e && e.message || e) + ')'); WHO.note('The client\u2019s buttons could not be loaded. Reload to try again.', 20); WHO.dbg('v' + (window.MC && MC.V) + ' \u00b7 client \u00b7 no buttons: ' + (e && e.message || e)); }); }); if (!foot.active) drive.park(false); drive.setMode('chase'); ui.hud(true); resume.begin(); };
  try { resume.mount(); } catch (e) { console.error('resume.mount', e); }
  try { sessionStorage.removeItem('mc-boot-retry'); } catch (e) {}
  ui.start(go, () => ui.page(true));
  try { WHO.mount(); } catch (e) { console.error('who.mount', e); }   /* CEO or Client, offered on the plain address too (js/who.js) */

  /* hooks for checking the build in a headless browser */
  Object.assign(W, { shell, resume, brain, team, home, life, lifts, leds, q, drive, car, env, foot, studio, places, traffic, vehicles, rides, nature, citylife, animals, weather, walk: (sec, inp) => { Object.assign(foot.input, inp || {}); foot.update(1 / 60); places.finish(); for (let i = 0; i < sec * 60; i++) { foot.update(1 / 60); life.update(1 / 60); day.update(1 / 60); drive.update(1 / 60, driving); } return { x: +foot.st.x.toFixed(2), y: +foot.st.y.toFixed(2), z: +foot.st.z.toFixed(2), inside: foot.inside, mode: foot.mode, hint: foot.hint, where: foot.where }; }, go: () => ui.skipStart(), cam: (a) => { drive.cam.free = a; }, sim: (sec, inp) => { Object.assign(drive.input, inp || {}); for (let i = 0; i < sec * 60; i++) drive.update(1 / 60, driving); return { state: W.state, x: drive.st.x, z: drive.st.z, v: drive.st.v, th: drive.st.th, left: drive.remaining }; }, info: () => ({ calls: env.renderer.info.render.calls, tris: env.renderer.info.render.triangles, tex: env.renderer.info.memory.textures, geo: env.renderer.info.memory.geometries }) });
  window.__mcEnter = () => ui.skipStart();   /* v226 page Enter World: world already booted, start it */
  if (qs.get('autostart')) ui.skipStart();
}
/* ?solo=<id>: one landmark alone on a stretch of pavement beside a road, for building and checking it against its concept */
async function solo(env, manager, id, ready) {
  const { materials, boxM } = await import('./kit.js?v=228open2'), M = materials(env), mod = await import('./lm/' + id + '.js?v=228open2'), pl = mod.plot || { w: 40, d: 30 };
  const add = (g, m) => { const x = new THREE.Mesh(g, m); x.receiveShadow = true; env.scene.add(x); return x; };
  const road = boxM(900, 0.02, 900); road.translate(0, -0.01, 0); add(road, M.soil);
  if (mod.overRoad) { for (const s of [-1, 1]) { const p = boxM(300, 0.15, 900); p.translate(s * (150 + 6.5), 0.075, 0); add(p, [M.pavers, M.pavers]); } }
  else { const edge = pl.d / 2 + 5, p = boxM(900, 0.15, 450); p.translate(0, 0.075, edge - 225); add(p, [M.pavers, M.pavers]); const q = boxM(900, 0.15, 400); q.translate(0, 0.075, edge + 13 + 200); add(q, [M.pavers, M.pavers]); }
  const G = new THREE.Group(); G.position.y = 0.15; env.scene.add(G);
  const L = await mod.default({ env, manager, M }, G);
  /* &in=1: with its inside, doors standing open */
  if (new URLSearchParams(location.search).get('in') && mod.inside) { const it = await (await import('./in/' + id + '.js?v=228open2')).default({ env, manager, M }, G); G.add(it.group); W.seats = it.seats; if (mod.inside.tick) { G.updateWorldMatrix(true, true); for (let i = 0; i < 40; i++) mod.inside.tick(0.1, { x: 0, y: 0, z: 0, far: 1 }, false, G); W.doors = (who) => { for (let i = 0; i < 40; i++) mod.inside.tick(0.1, who, true, G); }; } }
  await new Promise((res) => { const chk = () => (ready() ? res() : setTimeout(chk, 80)); chk(); });
  let free = [pl.w * 0.25, 1.7, pl.d / 2 + 24, L.x, L.y * 0.7, L.z, 55];
  const c = env.camera; env.aimSun(0, 0);
  (function loop() { requestAnimationFrame(loop); c.position.set(free[0], free[1], free[2]); c.lookAt(free[3], free[4], free[5]); if (c.fov !== (free[6] || 50)) { c.fov = free[6] || 50; c.updateProjectionMatrix(); } env.render(); })();
  await ui.reveal(); document.getElementById('start').hidden = true;
  Object.assign(W, { state: 'solo', env, look: L, plot: pl, cam: (a) => { free = a; }, info: () => ({ calls: env.renderer.info.render.calls, tris: env.renderer.info.render.triangles }) });
}
addEventListener('error', (e) => W.errors.push(String(e.message)));
boot().catch((e) => { console.error(e); W.errors.push(String(e && e.stack || e));
  /* v226: a transient GPU/memory boot crash retries once at low tier straight
     into the world; only a second failure shows the page (which now carries
     a big Enter World button, js/ui.js). ?ceo is preserved, CEO is default. */
  let retried = false; try { retried = !!sessionStorage.getItem('mc-boot-retry'); } catch (err) {}
  if (!retried && !qs.has('solo')) { try { sessionStorage.setItem('mc-boot-retry', '1'); } catch (err) {}
    /* v227: the retry starts clean — an old-map resume/tour save must not
       crash the retry the same way */
    try { localStorage.removeItem('mcw.save.v1'); localStorage.removeItem('mcw-tour-v1'); } catch (err) {}
    const q = new URLSearchParams(location.search);
    if (!q.has('client')) q.set('ceo', '');
    q.set('q', 'low'); q.set('autostart', '1'); q.set('v', (window.MC && (MC.PIN || MC.V)) || '228open2');
    location.replace(location.pathname + '?' + q.toString().replace(/=(?=&|$)/g, '') + location.hash); return; }
  ui.fail(e && e.message || e); });
