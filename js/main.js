/* Mind Curator World — entry point. Loads, builds the world in steps so the blueprint keeps drawing, then runs the one frame loop. */
import * as THREE from 'three';
import { lifts } from './lift.js?v=291';
import { leds } from './led.js?v=291';
import { pickQuality, createEnv } from './env.js?v=291';
import { buildCity, SITE, roadSD } from './city.js?v=291';
import { buildNature } from './nature.js?v=291';
import { buildStudio } from './studio.js?v=291';
import { createVehicles } from './vehicles.js?v=291';
import { buildLandmarks } from './landmarks.js?v=291';
import { buildStreet } from './street.js?v=291';
import { createDrive } from './drive.js?v=291';
import { createUI } from './ui.js?v=291';
import { createFoot } from './foot.js?v=291';
import { who as WHO } from './who.js?v=291';
import { places } from './places.js?v=291';
import { solids } from './solids.js?v=291';
import { createLife } from './npc/life.js?v=291';
import { tags } from './npc/tags.js?v=291';
import { mic } from './npc/mic.js?v=291';
import { chat } from './npc/chat.js?v=291';
import { brain, mountBrains } from './npc/brain.js?v=291';
import { team } from './team.js?v=291';
import { buildHome } from './home.js?v=291';
import { buildFlats } from './flats.js?v=291';
import { buildFarm } from './farm.js?v=291';
import { buildStadium } from './stadium.js?v=291';
import { buildCEO2 } from './ceo2.js?v=291';
import { createResume } from './resume.js?v=291';
import { createDay } from './daynight.js?v=291';
import { createTraffic } from './traffic.js?v=291';
import { createRides } from './rides.js?v=291';
import { rideInput } from './rides-logic.js?v=291';
import { lod } from './lod.js?v=291';
import { createShell } from './shell.js?v=291';
import { createTour } from './tour.js?v=291';
import { createWeather } from './weather.js?v=291';
import { createFeatures } from './features.js?v=291';
import { createDrone } from './drone.js?v=291';
import { destinations } from './shell-logic.js?v=291';
import { applyQuality } from './quality.js?v=291';

const ui = createUI(), qs = new URLSearchParams(location.search);
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
/* the next picture, or a twentieth of a second if none is being drawn (a tab in the background, a browser with no screen) */
const beat = () => new Promise((r) => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 50); });
const W = window.MCW = { state: 'loading', errors: [], t: [] }, T0 = performance.now();

async function boot() {
  const q = pickQuality();
  if (!q) { ui.fail(); return; }
  ui.progress(0.06, 'Reading the site');
  /* real progress: every texture, the sky and the screenshots report in through one manager */
  const manager = new THREE.LoadingManager(); let loaded = 0, total = 1, built = 0;
  const report = () => ui.progress(0.06 + 0.6 * (loaded / Math.max(total, 14)) + 0.34 * built);
  manager.onProgress = (u, l, t) => { loaded = l; total = t; report(); };
  const stage = async (k, what) => { W.t.push(what + ' ' + Math.round(performance.now() - T0)); built = k; ui.progress(0, what); report(); await beat(); await beat(); };

  const env = await createEnv(document.getElementById('gl'), q, manager);
  if (qs.get('solo')) return solo(env, manager, qs.get('solo'), () => loaded >= total);
  await stage(0.2, 'Laying the roads');
  const city = buildCity(env); env.scene.add(city.group); buildNature(env); /* v290 nature: mountains/lake/waterfalls/river/bridge/forest/fountain/parking/route */
  await stage(0.45, 'Raising the studio');
  const studio = await buildStudio(env, manager, city.mats); env.scene.add(studio.group);
  await stage(0.6, 'Setting out the landmarks');
  W.env_pending = env.pending;
  /* ?all: every landmark before the start, as it used to be */
  const lms = await buildLandmarks(env, manager, city.mats, qs.has('all') ? 1e9 : 150), looks = lms.looks; buildStreet(env, city.mats); lms.register(); const home = await buildHome(env, manager); await buildFlats(env); const farmHouse = buildFarm(env); const stadium = buildStadium(env); const ceoBuilding = buildCEO2(env);
  looks.studio = { x: studio.screenCenter.x, y: studio.screenCenter.y, z: studio.screenCenter.z };
  await stage(0.75, 'Building the car');
  const vehicles = createVehicles(env), car = vehicles.proxy;
  /* where the shadow map is coarse (the low tier) the car's own cast shadow would be a row of blocks: it keeps its soft contact shadow instead */
  for (const c of [vehicles.ceo, vehicles.taxi]) c.group.traverse((o) => { if (o.isMesh && !o.userData.ghost) o.castShadow = true; }); /* v282 cast all tiers */
  const drive = createDrive(env, car, city, looks);
  const foot = await createFoot(env, drive, car);
  const day = W.day = createDay(env, foot);   /* the clock and the light that follows it */
  const traffic = createTraffic(env, q); const rides = createRides(env);
  let flashText = '', flashT = 0;
  const flash = (t) => { flashText = t; flashT = 2.6; };
  /* Slop New York's camera set and time presets, adapted: V cycles the camera, T the hour;
     Shift-click a place on the map (M) to go straight there */
  const CAMS = [['Follow', 3.4, 0.2], ['High follow', 8.5, 0.42], ['Scenic orbit', 15, 0.3], ['Close', 1.5, 0.1]];
  let camMode = 0;
  const HOURS = [['Dawn', 6.8], ['Morning', 10], ['Midday', 13], ['Golden hour', 17.6], ['Dusk', 19.2], ['Night', 21.5]];
  let hourMode = 1;
  addEventListener('keydown', (e) => {
    if (e.repeat || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) return;
    if (e.code === 'KeyV') { camMode = (camMode + 1) % CAMS.length;
      if (foot.active && !rides.active) { foot.look.dist = CAMS[camMode][1]; foot.look.pitch = CAMS[camMode][2]; }
      flash('Camera: ' + CAMS[camMode][0]); }
    if (e.code === 'KeyT') { hourMode = (hourMode + 1) % HOURS.length;
      day.set(HOURS[hourMode][1]); flash(HOURS[hourMode][0] + ' \u00b7 ' + day.time); }
  });   /* signals only; no extra cars, no ambient traffic drives around (js/traffic.js) */
  const life = createLife(env, { foot, drive, car, places, solids, q, day });   /* the people in the places, and what the player carries */
  tags.probe = (x, y, z) => places.solid(x, y, z); env.pre.push((c) => tags.tick(c, W.state !== 'intro'));   /* the names over people's heads, where the camera stands as the picture is drawn */
  env.pre.push((c) => lod.tick(c)); W.lod = lod;   /* far landmarks stand as their lighter cut */
  const resume = createResume({ drive, foot, day, life, places, lifts, vehicles });
  const toggleMap = () => { if (W.state === 'start' || W.state === 'loading') return;
    const p = foot.active ? foot.st : drive.st;
    ui.map(!ui.mapOpen(), { x: p.x, z: p.z, th: p.th }, { visited: drive.visited, target: W.tour ? W.tour.index : drive.stops.indexOf(drive.target) }); };
  const weather = W.weather = createWeather(env, q);
  const shell = createShell({ weatherToggle: () => { const on = weather.toggle(); flash(on ? 'Rain on — wet roads' : 'Rain off'); return on; }, weatherOn: () => weather.rain, foot, drive, rides, vehicles, ui, flash, roadSD, day, resume, SITE, places, solids,
    mapToggle: toggleMap, isClient: () => WHO.kind === 'client', onState: (st) => { W.state = st; } });
  /* the guided journey: objective card + beacon, one building at a time in
     process order; advancing retargets the route ribbon and minimap ring */
  const syncTour = () => { drive.visited.forEach((_, i) => { drive.visited[i] = i < tour.done.length; });
    if (tour.index >= 0) drive.setTarget(tour.index); };
  const tour = W.tour = createTour(env, drive.stops, (step, restarted, complete, stage, cur) => {
    syncTour();
    if (restarted) flash('Journey restarted \u00b7 Step 1: Studio');
    else if (complete) flash('Journey complete \u2014 all 13 places visited');
    else if (step) flash(step.name + ' done \u2713 \u00b7 Next: ' + drive.stops[tour.index].name);
    else if (stage === 'enter' && cur) flash('At ' + cur.name + ' \u00b7 go inside');
    else if (stage === 'speak' && cur) flash('Inside ' + cur.name + ' \u00b7 speak with the manager');
  }, { manager: () => life.managerInfo(), auto: {
    isClient: () => WHO.kind === 'client',
    /* Auto Tour by car: state + the car controls the tour drives with */
    state: () => ({ inCar: !foot.active && !rides.active && !foot.pass,
      onFoot: foot.active && !rides.active, entering: foot.mode === 'seq',
      riding: rides.active, pass: !!(foot.pass || foot.chauf), mode: foot.mode,
      docked: drive.docked, spinning: drive.spinning,
      car: { x: drive.st.x, z: drive.st.z, th: drive.st.th, v: drive.st.v } }),
    toFoot: () => shell.go('walk'),
    enterCar: () => { if (foot.board) foot.board = false; return foot.enter(); },
    exitCar: () => foot.exit(),
    setDrive: (inp) => { drive.auto = inp; },
    brakeCar: (steer) => { drive.auto = { steer: steer || 0, gas: 0, brake: 0.85 }; },
    clearDrive: () => { drive.auto = null; },
    route: (stop) => drive.routeTo(stop, drive.st.x, drive.st.z, drive.st.th).map((q) => ({ x: q.x, z: q.z })),
    lift: (floor) => { if (foot.mode === 'walk') return foot.act(); if (foot.mode === 'lift') return foot.pickLift(floor); return false; },
    camSmooth: (on) => { foot.camSmooth = !!on; },
    placeCar: (x, z, th) => { drive.undock(); document.body.classList.remove('docked'); ui.closeDock(); drive.teleport(x, z, th); },
    undock: () => { drive.undock(); document.body.classList.remove('docked'); ui.closeDock(); W.state = 'driving'; },
    teleport: (x, z, th) => foot.teleport(x, z, th),
    look: foot.look, flash } });
  syncTour();
  const features = W.features = createFeatures({ tour, env, foot, day, flash, life });
  const drone = W.drone = createDrone(env, () => foot.active ? foot.st : drive.st, flash, destinations(SITE.STOPS));
  document.addEventListener('click', (e) => {
    if (tour.autoOn && e.target.closest && e.target.closest('#modebar button')) tour.cancelAuto(); }, true);
  W.quality = applyQuality(env, q);
  if (qs.get('debug')) { const dh=document.createElement('div'); dh.style.cssText='position:fixed;left:8px;bottom:8px;z-index:99;background:rgba(0,0,0,.75);color:#0f0;font:12px monospace;padding:6px 8px;border-radius:6px;pointer-events:none'; document.body.append(dh);
    setInterval(()=>{ let cast=0; vehicles.ceo.group.traverse(o=>{if(o.isMesh&&o.castShadow)cast++;});
      const bp=new THREE.Vector3(),cp=new THREE.Vector3(); if(vehicles.ceo.blob)vehicles.ceo.blob.getWorldPosition(bp); vehicles.ceo.group.getWorldPosition(cp); dh.textContent='tier '+q.name+(q.soft?' soft':'')+' shadowMap '+env.renderer.shadowMap.enabled+' sunCast '+env.sun.castShadow+' map '+env.sun.shadow.mapSize.x+' span '+q.span+' carCast '+cast+' sunI '+env.sun.intensity.toFixed(2)+' sun '+env.sun.position.toArray().map(v=>v.toFixed(0)).join(',')+' tgt '+env.sun.target.position.toArray().map(v=>v.toFixed(0)).join(',')+' blob '+bp.toArray().map(v=>v.toFixed(1)).join(',')+' car '+cp.toArray().map(v=>v.toFixed(1)).join(','); },500); } /* v283 debug sun/blob */   /* v269 real-world quality pass, before the shaders compile */
  await stage(0.85, 'Setting the light');
  /* wait for the textures, then draw once so every shader is ready before the drawing lifts */
  await new Promise((res) => { const tEnd = performance.now() + (q.soft || q.tier === 0 ? 2500 : 12000) /* v284 defer: video/npc/char already lazy */ /* v282 soft load */; const chk = () => (loaded >= total || performance.now() > tEnd ? res() : setTimeout(chk, 80)); chk(); });
  drive.update(1 / 60, false); if (!q.soft) { env.renderer.compile(env.scene, env.camera); env.render(); } /* v284 soft: no blocking compile/render */
  await stage(1, 'Ready');

  let driving = false, last = performance.now(), slow = 0, frames = 0, ema = 16, scaleT = 0;
  /* is anyone walking near him (he himself, too)? Then the held shadow map (js/env.js) is drawn afresh as they go, so a shadow walks
     with whoever throws it and never lags or jumps; it is held only while the room, or the night street, stands still */
  const mv = { list: [], t: -1e9, was: new Map() };
  function stirring(now, dt) {
    if (now - mv.t > 5000) { mv.t = now; mv.list.length = 0; env.scene.traverse((o) => { if (o.isSkinnedMesh && o.castShadow && o.skeleton && o.skeleton.bones.length) mv.list.push(o.skeleton.bones[0]); }); for (const b of mv.was.keys()) if (mv.list.indexOf(b) < 0) mv.was.delete(b); }
    const p = foot.st; let s = false;
    for (const b of mv.list) { const e = b.matrixWorld.elements, x = e[12], y = e[13], z = e[14], w = mv.was.get(b); if (!w) { mv.was.set(b, [x, y, z]); continue; }
      const d = Math.hypot(x - w[0], y - w[1], z - w[2]); w[0] = x; w[1] = y; w[2] = z; if (d > 0.3 * Math.max(dt, 0.004) && d < 3 && Math.hypot(x - p.x, z - p.z) < 40) s = true; }
    return s;
  }
  function loop(now) {
    requestAnimationFrame(loop);
    const el = Math.min(0.5, (now - last) / 1000), dt = Math.min(0.05, el); last = now;
    if (foot.active) { if (rides.active) { const ri = rideInput(ui.walk);
        /* current controls only, never last frame's values: a latched gas kept the bike at full speed */
        const td = ui.touchDrive || {};
        drive.input.gas = Math.max(ri.gas, td.gas || 0); drive.input.brake = Math.max(ri.brake, td.brake || 0);
        drive.input.steer = ri.steer || td.steer || 0; }
      else { drive.input.steer = 0; drive.input.gas = 0; drive.input.brake = 0; }
      foot.input.mx = ui.walk.mx; foot.input.my = ui.walk.my; foot.input.run = ui.walk.run;
      /* Auto Tour drives the stick on foot and the car on the road; any
         manual movement input cancels it (braking first if driving) */
      if (tour.autoOn) {
        if (Math.hypot(ui.walk.mx, ui.walk.my) > 0.12) tour.cancelAuto();
        else { const ai = tour.autoInput(); foot.input.mx = ai.mx; foot.input.my = ai.my; foot.input.run = ai.run; }
      }
      /* (the client) a key pressed and let go between two pictures is still a press: what it asked for is his for this one */
      if (foot.who.client && ui.walk.lat && !ui.walk.mx && !ui.walk.my) { foot.input.mx = ui.walk.lx || 0; foot.input.my = ui.walk.ly || 0; } }
    if (ui.walk) ui.walk.lat = 0;
    if (tour.autoOn && !foot.active) { const td = ui.touchDrive || {};
      if (Math.abs(drive.input.gas) > 0.05 || Math.abs(drive.input.brake) > 0.05 ||
          Math.abs(drive.input.steer) > 0.05 || td.gas > 0.05 || td.brake > 0.05 || Math.abs(td.steer || 0) > 0.05)
        tour.cancelAuto(); }
    if (drive.docked && drive.input.gas > 0 && (W.state === 'docked' || W.state === 'parked')) leave();
    if (drone.on) { drive.input.gas = 0; drive.input.brake = 0; drive.input.steer = 0; if (ui.walk) { ui.walk.mx = 0; ui.walk.my = 0; } } /* v289: drone view controls the drone, never the car */
    if (driving) { if (!drone.on) foot.update(dt); life.update(dt); day.update(dt); resume.tick(dt);
      /* (the client, on foot) where pictures come slower than twenty a second the world's clock gives each only a twentieth of a second, so everything
         went in slow motion: at one picture a second a kick on the board took a minute to carry him three metres (seen as "he pushes and does not move",
         v170). His own steps now make up the time that passed, half a second of it at most, a twentieth at a time; qa: client-real-foot-test-v171.mjs */
      if (foot.who.client) for (let more = el - dt, i = 0; more > 0.004 && i < 9 && foot.active; i++) { const d = Math.min(0.05, more); more -= d; foot.update(d, true); } }
    shell.tick(); features.tick(); if (driving) tour.tick(now, foot.active ? foot.st : drive.st, foot.where, foot.active && foot.inside, life.managerInfo()); if (ui.touchMode) ui.touchMode(drone.on ? null : rides.active || (!foot.active && driving ? 'car' : null)); /* v289 */
    if (rides.active) { const gi = drive.input.gas, bi = drive.input.brake, si = drive.input.steer;
      rides.update(dt, { input: drive.input, foot, night: day.night, shift: ui.walk.run, down: !!(ui.touchDrive && ui.touchDrive.down) });
      drive.input.gas = 0; drive.input.brake = 0; drive.input.steer = 0; drive.update(dt, driving && !drone.on);
      drive.input.gas = gi; drive.input.brake = bi; drive.input.steer = si;
    } else drive.update(dt, driving && !drone.on); /* v289 car frozen in drone view */
    weather.update(dt, env.camera, day.night);
    traffic.update(dt, { night: day.night }); vehicles.update(dt, day.night); studio.wake(drive.at === 0, dt);
    leds.tier = q.tier; leds.update(dt, env.camera, foot.active ? foot.st : drive.st, foot.inside);
    mic.tick(driving && foot.active); chat.tick(driving && foot.active);
    env.hold.indoor = foot.active && foot.inside; env.hold.night = foot.active && day.sunY < -0.05; env.hold.stir = (env.hold.indoor || env.hold.night) && stirring(now, dt);   /* (the moon is the light from -0.035 down, js/daynight.js) */
    drone.tick(dt); env.render(); frames++;
    if (driving) { const t = drive.target; ui.alts(foot.active ? life.alts() : null, (k) => life.alt(k)); if (flashT > 0) flashT -= dt;
    if (camMode === 2 && foot.active && !rides.active) foot.look.yaw += dt * 0.11;
    ui.foot(foot.active, flashT > 0 ? flashText : rides.hint(foot) || vehicles.hint(foot) || life.hint() || (life.voice.busy && foot.hint === 'sit' ? '' : foot.hint)); ui.mini(foot.active ? foot.st : drive.st, tour.index, drive.visited, now, { span: shell.span() }); if (foot.active) ui.readout(foot.where, 'foot', 0, 0, false, foot.board ? 'On the board' : ''); else ui.readout(drive.docked ? drive.stops[drive.at].name : t ? t.name : '', drive.remaining, drive.speed, drive.near, drive.docked, '', drive.input.steer);
      if (rides.active) ui.readout(rides.label, 0, rides.speed, 0, false, rides.alt ? Math.round(rides.alt) + ' m up' : 'F to get off'); }
    /* hold the frame rate: if it stays low for a couple of seconds, step the quality down once */
    if (frames > 20) { ema += (Math.min(el, 0.25) * 1000 - ema) * 0.08; scaleT += el; if (scaleT > 0.8) { scaleT = 0; if (ema > 22 && env.scale > 0.52) env.setScale(env.scale - 0.16); else if (ema < 11.5 && env.scale < 1 && !q.soft) env.setScale(env.scale + 0.06); } slow = el > 1 / 24 ? slow + el : Math.max(0, slow - el * 2); if (slow > 0.9) { env.stepDown(); slow = 0; } } /* v279: soft/cloud included (was excluded = frozen), real elapsed, step-down in ~1s even forced q */
  }
  requestAnimationFrame(loop);

  function leave() { drive.leave(); }
  drive.on((stop) => { if (stop.quiet) { W.state = 'parked'; return; } W.state = 'docked'; document.body.classList.add('docked'); ui.openDock(stop, leave); }, () => { W.state = 'driving'; document.body.classList.remove('docked'); ui.closeDock(); });
  ui.bindInput(drive.input, {
    map: toggleMap,
    mapTap: (e) => shell.mapTap(e), esc: () => { if (ui.mapOpen()) ui.map(false); else if (drive.docked) leave(); },
    open: () => { if (rides.active) return; if (!foot.active) drive.forceDock(); else life.alt('E'); }, alt: (k) => { if (!rides.active && foot.active) life.alt(k); },
    act: () => { if (W.state !== 'driving' && W.state !== 'parked') return; if (rides.tryAct(foot)) return; if (life.act()) return; vehicles.trySwap(foot, drive); if (foot.act() && !foot.active) ui.applyKeys(); }, look: (dx, dy) => foot.turn(dx, dy)
  });

  /* is a plot in front of his eyes: in the picture as it is now, or ahead of the car (or of him) within the haze */
  const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sp = new THREE.Sphere(); let reach = 1;   /* (for holding the start only the nearer ones count: a far one rises in the haze) */
  const sees = (lm) => { const c = env.camera; c.updateMatrixWorld(); _fr.setFromProjectionMatrix(_pm.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); _sp.center.set(lm.x, 14, lm.z); _sp.radius = 34;
    if (_fr.intersectsSphere(_sp) && c.position.distanceTo(_sp.center) < 900 * reach) return true;
    const p = foot.active ? foot.st : drive.st, dx = lm.x - p.x, dz = lm.z - p.z, d = Math.hypot(dx, dz); return d < 520 * reach && (d < 60 || (dx * Math.sin(p.th) + dz * Math.cos(p.th)) / d > 0.35); };
  await ui.reveal();
  W.state = 'start';
  /* the landmarks further out go up now, behind the start screen, nearest to where he is (or was, last visit) first */
  W.lms = lms; W.built = lms.rest(() => { const sv = resume.saved; return sv ? (sv.foot && sv.me ? { x: sv.me[0], z: sv.me[2] } : { x: sv.car[0], z: sv.car[1] }) : foot.active ? foot.st : drive.st; }, async () => { await beat(); await beat(); }, sees);
  /* the start holds a beat (a few seconds at most) while a landmark that would be seen from the driving seat is still going up */
  /* everything heavy that the first seconds of the drive would otherwise pay for is done here, behind the start screen: every landmark
     stands, the inside of the place he starts beside is made and its solids read, his own body is fetched, and one picture is drawn so
     the new shaders and textures are already on the card. The start holds for it ("One moment") instead of stuttering after it. */
  let warm = false; const startAt = () => { const sv = resume.saved; return sv ? (sv.foot && sv.me ? { x: sv.me[0], y: sv.me[1] || 0, z: sv.me[2], on: true } : { x: sv.car[0], y: 0, z: sv.car[1], on: false }) : foot.active ? { x: foot.st.x, y: foot.st.y, z: foot.st.z, on: true } : { x: drive.st.x, y: 0, z: drive.st.z, on: false }; };
  W.warmed = (async () => { try { await W.built; await beat();
    /* v288: hold start until every deferred surface texture is in (25s cap) — no flat/blurry textures on entry */
    for (let t0 = performance.now(); env.pending() > 0 && performance.now() - t0 < 25000 && W.state === 'start'; ) await beat();
    /* (the client's files are waited for 6 s at most here, and only when the address itself asked for him: where he is merely the choice marked
       on the start screen, nothing of his is fetched until the start is held, so switching to the CEO costs no download. If they are slow he is
       still on his way when the drive begins, and is said to be, js/character.js) */
    if (foot.who.load) { if (WHO.kind === 'client') { if (WHO.forced) await Promise.race([Promise.resolve(foot.who.load()).catch(() => {}), new Promise((r) => setTimeout(r, 6000))]); } else await foot.who.load(); await beat(); }
    const at = startAt(); for (let i = 0; i < 600 && W.state === 'start'; i++) { places.update(1 / 30, at, at.on); const p = places.list.find((q) => q.want); if (!p || (!p.loading && (!p.vox || p.vox.ready))) break; await beat(); }
    if (W.state === 'start') { await beat(); if (env.renderer.compileAsync && env.renderer.extensions.has('KHR_parallel_shader_compile')) await env.renderer.compileAsync(env.scene, env.camera); else env.renderer.compile(env.scene, env.camera); await beat(); }
    /* and one picture of everything, in view or not: each shader is used once and each texture and mesh goes up to the card now, not the first time he turns to look at it */
    if (W.state === 'start' && !q.soft && q.tier > 0) { const un = []; /* v282 soft: full-scene warm render blocked start */ env.scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine) && o.frustumCulled) { o.frustumCulled = false; un.push(o); } }); try { env.render(); } finally { for (const o of un) o.frustumCulled = true; } await beat(); }
  } catch (e) { console.error(e); } warm = true; W.__warm = true; })();
  ui.gate = () => warm || performance.now() - T0 > (q.soft ? 12000 : 90000); /* v284 soft start not held on warm/char */ /* v282 start never held 60-90s */
  mountBrains(); mic.mount(); chat.mount();
  const go = () => { W.state = 'driving'; driving = true; document.body.classList.add('started'); if (foot.who.load) Promise.resolve(foot.who.load()).then(() => { /* the coded client needs no extra buttons or files */ if (WHO.kind === 'client' && !foot.who.client) { console.warn('client:', 'asked for, and he is the CEO'); WHO.dbg(WHO.ver() + ' \u00b7 CEO in place of the client (see the note)'); } }); if (!foot.active) drive.park(false); drive.setMode('chase'); ui.hud(true); resume.begin(); };
  resume.mount();
  ui.start(go);
  WHO.mount();   /* CEO or Client, offered on the plain address too (js/who.js) */

  /* hooks for checking the build in a headless browser */
  Object.assign(W, { farmHouse, stadium, ceoBuilding, shell, resume, brain, team, home, life, lifts, leds, q, drive, car, env, foot, studio, places, traffic, vehicles, rides, walk: (sec, inp) => { Object.assign(foot.input, inp || {}); foot.update(1 / 60); places.finish(); for (let i = 0; i < sec * 60; i++) { foot.update(1 / 60); life.update(1 / 60); day.update(1 / 60); drive.update(1 / 60, driving); } return { x: +foot.st.x.toFixed(2), y: +foot.st.y.toFixed(2), z: +foot.st.z.toFixed(2), inside: foot.inside, mode: foot.mode, hint: foot.hint, where: foot.where }; }, go: () => ui.skipStart(), cam: (a) => { drive.cam.free = a; }, sim: (sec, inp) => { Object.assign(drive.input, inp || {}); for (let i = 0; i < sec * 60; i++) drive.update(1 / 60, driving); return { state: W.state, x: drive.st.x, z: drive.st.z, v: drive.st.v, th: drive.st.th, left: drive.remaining }; }, info: () => ({ calls: env.renderer.info.render.calls, tris: env.renderer.info.render.triangles, tex: env.renderer.info.memory.textures, geo: env.renderer.info.memory.geometries }) });
  if (qs.get('autostart')) ui.skipStart();
}
/* ?solo=<id>: one landmark alone on a stretch of pavement beside a road, for building and checking it against its concept */
async function solo(env, manager, id, ready) {
  const { materials, boxM } = await import('./kit.js?v=291'), M = materials(env), mod = await import('./lm/' + id + '.js?v=291'), pl = mod.plot || { w: 40, d: 30 };
  const add = (g, m) => { const x = new THREE.Mesh(g, m); x.receiveShadow = true; env.scene.add(x); return x; };
  const road = boxM(900, 0.02, 900); road.translate(0, -0.01, 0); add(road, M.soil);
  if (mod.overRoad) { for (const s of [-1, 1]) { const p = boxM(300, 0.15, 900); p.translate(s * (150 + 6.5), 0.075, 0); add(p, [M.pavers, M.pavers]); } }
  else { const edge = pl.d / 2 + 5, p = boxM(900, 0.15, 450); p.translate(0, 0.075, edge - 225); add(p, [M.pavers, M.pavers]); const q = boxM(900, 0.15, 400); q.translate(0, 0.075, edge + 13 + 200); add(q, [M.pavers, M.pavers]); }
  const G = new THREE.Group(); G.position.y = 0.15; env.scene.add(G);
  const L = await mod.default({ env, manager, M }, G);
  /* &in=1: with its inside, doors standing open */
  if (new URLSearchParams(location.search).get('in') && mod.inside) { const it = await (await import('./in/' + id + '.js?v=291')).default({ env, manager, M }, G); G.add(it.group); W.seats = it.seats; if (mod.inside.tick) { G.updateWorldMatrix(true, true); for (let i = 0; i < 40; i++) mod.inside.tick(0.1, { x: 0, y: 0, z: 0, far: 1 }, false, G); W.doors = (who) => { for (let i = 0; i < 40; i++) mod.inside.tick(0.1, who, true, G); }; } }
  await new Promise((res) => { const chk = () => (ready() ? res() : setTimeout(chk, 80)); chk(); });
  let free = [pl.w * 0.25, 1.7, pl.d / 2 + 24, L.x, L.y * 0.7, L.z, 55];
  const c = env.camera; env.aimSun(0, 0);
  (function loop() { requestAnimationFrame(loop); c.position.set(free[0], free[1], free[2]); c.lookAt(free[3], free[4], free[5]); if (c.fov !== (free[6] || 50)) { c.fov = free[6] || 50; c.updateProjectionMatrix(); } env.render(); })();
  await ui.reveal(); document.getElementById('start').hidden = true;
  Object.assign(W, { state: 'solo', env, look: L, plot: pl, cam: (a) => { free = a; }, info: () => ({ calls: env.renderer.info.render.calls, tris: env.renderer.info.render.triangles }) });
}
addEventListener('error', (e) => W.errors.push(String(e.message)));
boot().catch((e) => { console.error(e); W.errors.push(String(e && e.stack || e)); ui.fail(); });
