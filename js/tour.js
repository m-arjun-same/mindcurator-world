/* Mind Curator World — the guided journey: a game-like objective that walks a
   visitor through every building one by one, in studio process order.
   Strict gates per building (Jai, 2026-12-14): go to it, go INTO it, speak
   with its manager — only then does the next building open. Arriving alone
   completes nothing. Objective card shows the current gate; the beacon
   points at the building, then its door, then the manager. Progress (step
   and gate) is kept in this browser. Free roam, teleport and the mode bar
   keep working; they just do not advance the journey out of order. */
import * as THREE from 'three';
import { TOUR_STEPS, cleanState, currentStep, currentIndex, gate, isComplete, talkCap, startTalk, talkStatus, finishTalk, createAuto, autoEvent, autoResume, AUTO_TALK_CAP, autoPathWorld, walkStep, createDriver, easeAngle, clamp } from './tour-logic.js?v=285';

const KEY = 'mcw-tour-v1';
export function createTour(env, stops, onAdvance, hooks) {
  let state = { done: [], stage: 'go' };
  try { state = cleanState(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { /* fresh */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

  /* objective card */
  const card = document.createElement('section');
  card.id = 'tour'; card.setAttribute('aria-live', 'polite');
  card.innerHTML = '<p class="tr-k"></p><h2 class="tr-name"></h2><p class="tr-task"></p>' +
    '<p class="tr-meta"><span class="tr-dist"></span><button class="tr-restart" type="button">Restart journey</button></p>' +
    '<button class="tr-speak" type="button"></button>' +
    '<button class="tr-finish" type="button">Finish / Skip tour</button>' +
    '<div class="tr-mode"><button class="tr-auto" type="button">Auto Tour</button>' +
    '<button class="tr-manual" type="button">Manual</button></div>' +
    '<div class="tr-bar"><i></i></div>';
  document.body.appendChild(card);
  /* screen card: title + 3 bullets for the manager-tour stop being
     explained, matching his spoken sentences (Sample D) */
  const scr = document.createElement('section'); scr.id = 'tourscreen'; scr.hidden = true;
  scr.innerHTML = '<p class="ts-k"></p><h3 class="ts-title"></h3><div class="ts-rule"></div><ul class="ts-bullets"></ul>';
  document.body.appendChild(scr);
  let scrKey = '';
  function showScreen(ts) {
    const t = ts && ts.target;
    if (!t || !t.title || ts.phase !== 'explain') { scr.hidden = true; scrKey = ''; return; }
    const key = t.title + '|' + (t.bullets || []).join('|');
    if (key !== scrKey) { scrKey = key;
      scr.querySelector('.ts-k').textContent = 'Stop ' + ts.stop + ' of 3';
      scr.querySelector('.ts-title').textContent = t.title;
      scr.querySelector('.ts-bullets').innerHTML = (t.bullets || []).map((b) =>
        '<li>' + b.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</li>').join(''); }
    scr.hidden = false;
  }
  /* completion / proposal screen (13/13): reward moment + summary + restart */
  const fin = document.createElement('section'); fin.id = 'tourfinish'; fin.hidden = true;
  fin.innerHTML = '<div class="tf-confetti" aria-hidden="true">' + '<i></i>'.repeat(36) + '</div>' +
    '<div class="tf-card" role="dialog" aria-label="Journey complete">' +
    '<p class="tf-k">Mind Curator Studio · Journey complete</p>' +
    '<h2>All 13 places.<br>One road.</h2><div class="tf-rule"></div>' +
    '<p class="tf-lead">You walked the whole studio — from first understanding to after-care. ' +
    'Here is your proposal summary:</p>' +
    '<ol class="tf-steps">' + TOUR_STEPS.map((s) => '<li><b>' + s.name + '</b><span>' + s.task + '</span></li>').join('') + '</ol>' +
    '<div class="tf-badge">★ Founding Client — full tour completed</div>' +
    '<p class="tf-next">Next step: tell us about your project at <b>Contact</b>, and we build your free sample first.</p>' +
    '<div class="tf-btns"><button class="tf-free" type="button">Free roam</button>' +
    '<button class="tf-again" type="button">Restart tour</button></div></div>';
  document.body.appendChild(fin);
  let finishShown = false;
  const showFinish = () => { if (finishShown) return; finishShown = true; fin.hidden = false;
    fin.querySelectorAll('.tf-confetti i').forEach((p, i) => { p.style.left = (i * 2.7 % 100) + '%';
      p.style.animationDelay = (i % 12) * 0.14 + 's'; p.style.background = ['#f26a1b','#f5c518','#2ea05a','#14161a'][i % 4]; }); };
  fin.querySelector('.tf-free').onclick = () => { fin.hidden = true; };
  fin.querySelector('.tf-again').onclick = () => { fin.hidden = true; finishShown = false; el('.tr-restart').click(); };

  const el = (c) => card.querySelector(c);
  el('.tr-restart').onclick = () => { cancelAuto(); state = { done: [], stage: 'go' }; save(); lastPaint = ''; paint(); place();
    if (onAdvance) onAdvance(null, true); };
  /* speak with the manager: starts the SHORT journey explanation (about
     about 25 s, clear four-part explanation), never the long walk-round. The
     objective card owns the cap, progress and Finish/Skip, so voice, brain
     or a blocked manager can never trap the client at this gate. */
  let justDone = null, justDoneAt = 0;
  const mgrNow = () => (hooks && hooks.manager && hooks.manager()) || null;
  const AH = (hooks && hooks.auto) || {};
  let auto = createAuto(), autoWp = [], autoWi = 0, autoDir = null;
  let autoLast = null, autoStuckAt = 0, autoPhaseAt = 0, autoExitStep = null;
  let autoDriver = null, autoSub = '', autoTryAt = 0, autoBraking = false, autoBrakeAt = 0;
  let autoTickAt = 0, autoTries = 0, autoLiftSeen = false, fadeBusy = false, lastSteer = 0, lastCtx = null;
  let autoTourKey = '', autoTourSince = 0, tourStopLabel = '';
  const isClient = () => !AH.isClient || AH.isClient();
  function cancelAuto() { if (!auto.on) return;
    /* cancelling while driving brakes the car to a stop first, then hands
       the wheel back; the client stays seated in Manual */
    const st = AH.state && AH.state();
    if (st && st.inCar && Math.abs(st.car.v) > 0.3 && AH.brakeCar) { autoBraking = true; autoBrakeAt = Date.now(); AH.brakeCar(lastSteer); }
    else if (AH.clearDrive) AH.clearDrive();
    if (AH.camSmooth) AH.camSmooth(false);
    scr.hidden = true; scrKey = ''; auto = autoEvent(auto, 'cancel'); autoDir = null; autoWp = []; autoDriver = null; autoSub = ''; lastPaint = ''; paint(); }
  function startAuto() { if (!isClient() || isComplete(state)) return;
    auto = autoEvent(auto, 'start'); autoPhaseAt = Date.now(); autoLast = null; autoStuckAt = Date.now();
    autoWp = []; autoDriver = null; autoSub = ''; autoTryAt = 0; autoTries = 0;
    /* resume from saved step + sub-gate + actual location: work finished
       manually is never repeated (already inside -> manager, manager
       done -> exit to car and next building, at the door -> walk in) */
    const st = AH.state && AH.state(), ctx = lastCtx || {};
    const resume = autoResume(state, { insideId: ctx.insideId || null, atId: ctx.atId || null,
      inCar: !!(st && st.inCar), carAtBayId: ctx.carAtBayId || null });
    auto = { ...auto, phase: resume.phase };
    autoExitStep = resume.exitStepId ? TOUR_STEPS.find((x) => x.id === resume.exitStepId) : null;
    if (AH.camSmooth) AH.camSmooth(true);
    lastPaint = ''; paint(); }
  el('.tr-auto').onclick = () => { if (auto.on) cancelAuto(); else startAuto(); };
  el('.tr-manual').onclick = () => cancelAuto();
  addEventListener('keydown', (e) => { if (!auto.on || /INPUT|TEXTAREA/.test(e.target.tagName || '')) return;
    if (/^(Key[WASD]|Arrow|Space|Digit[1-4]|Numpad[1-4])$/.test(e.code)) cancelAuto(); });
  function completeTalk(cur, force) {
    const r = finishTalk(state, cur.id, Date.now(), force);
    if (!r.stageChanged) return false;
    const m = mgrNow(); if (m && m.id === cur.id && m.finish) { try { m.finish(); } catch (e) {} }
    state = r.state; save(); justDone = cur; justDoneAt = Date.now(); lastPaint = '';
    if (auto.on) { auto = autoEvent({ ...auto, stepId: cur.id }, 'step-done'); autoExitStep = cur; autoWp = []; autoWi = 0; autoPhaseAt = Date.now(); autoLast = null; }
    if (onAdvance) onAdvance(cur, false, r.complete);
    paint(); place(mgrNow()); return true;
  }
  el('.tr-speak').onclick = () => { const cur = currentStep(state), m = mgrNow();
    if (!cur || state.stage !== 'speak' || !m || m.id !== cur.id || !m.canSpeak) return;
    const started = m.speakQuick ? m.speakQuick() : m.speak();
    if (!started) return;
    const r = startTalk(state, cur.id, Date.now(), m.parts || 4);
    if (r.started) { state = r.state; save(); }
    lastPaint = ''; paint(); };
  /* finish/skip once speaking has started; also the recovery path for a
     saved stuck speak gate or a manager left busy by the old long tour */
  el('.tr-finish').onclick = () => { const cur = currentStep(state); if (!cur || state.stage !== 'speak') return;
    if (!state.talk) { const m = mgrNow();
      if (!m || m.id !== cur.id || !m.busy) return;
      const r = startTalk(state, cur.id, Date.now(), m.parts || 4); if (!r.started) return; state = r.state; save(); }
    completeTalk(cur, true); };

  /* in-world beacon: a soft yellow pillar of light + bouncing arrow over the
     current target, visible across the city, never blocking the view up close */
  const beacon = new THREE.Group();
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(1.5, 2.1, 42, 24, 1, true), /* v281 subtler beacon */
    new THREE.MeshBasicMaterial({ color: 0xf26a1b, transparent: true, opacity: 0.07,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  pillar.position.y = 21;
  const arrow = new THREE.Mesh(
    new THREE.ConeGeometry(2.2, 4.6, 4),
    new THREE.MeshBasicMaterial({ color: 0xf26a1b, transparent: true, opacity: 0.92, depthWrite: false }));
  arrow.rotation.x = Math.PI; arrow.position.y = 15;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.6, 5.6, 40),
    new THREE.MeshBasicMaterial({ color: 0xf26a1b, transparent: true, opacity: 0.75,
      side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.25;
  beacon.add(pillar, arrow, ring); beacon.renderOrder = 20;
  env.scene.add(beacon);

  const stopFor = (step) => stops.find((s) => s.id === step.id) || null;
  /* where the beacon stands for each gate: the building, its door (between
     the bay and the landmark, at the street face), then the manager */
  function targetFor(cur, stop, mgr) {
    if (state.stage === 'speak' && mgr && mgr.id === cur.id) return { x: mgr.x, z: mgr.z, small: true };
    if (state.stage === 'enter') { const p = autoPathWorld(stop)[0]; if (p) return { x: p.x, z: p.z }; }
    const c = stop.lm || stop;
    return { x: c.x, z: c.z };
  }
  function place(mgr) {
    const cur = currentStep(state), stop = cur && stopFor(cur);
    beacon.visible = !!stop;
    if (!stop) return;
    const t = targetFor(cur, stop, mgr);
    beacon.position.set(t.x, 0, t.z);
    beacon.scale.setScalar(t.small ? 0.35 : 1);
  }
  let lastPaint = '', mgrName = '', mgrCan = false, mgrBusy = false, mgrSpoke = false, insideNow = false;
  function paint(dist) {
    const cur = currentStep(state), n = state.done.length, stage = state.stage;
    const talk = talkStatus(state, Date.now());
    const key = [n, stage, mgrName, mgrCan, mgrBusy, insideNow,
      talk ? talk.part + '/' + talk.parts + '/' + talk.remaining + tourStopLabel : '',
      justDone && Date.now() - justDoneAt < 6000 ? justDone.id : '', auto.on ? auto.phase + autoSub : 'manual',
      dist == null ? '' : Math.round(dist / 5)].join(':');
    if (key === lastPaint) return; lastPaint = key;
    card.classList.toggle('done', !cur); if (!cur) showFinish(); else finishShown = false;
    el('.tr-k').textContent = auto.on && cur ? 'Auto Tour ON · Step ' + (n + 1) + ' of ' + TOUR_STEPS.length + ' · ' + ({ getcar: 'Getting car', drive: (autoSub.startsWith('rev') ? 'Reversing out, then driving to ' : 'Driving to ') + cur.name, park: 'Parking at ' + cur.name, enter: 'Entering ' + cur.name, manager: 'Going to the manager', speak: 'Speaking', exit: 'Exiting ' + (autoExitStep ? autoExitStep.name : cur.name), return: 'Returning to car' }[auto.phase] || auto.phase)
      : cur ? 'Your journey · Step ' + (n + 1) + ' of ' + TOUR_STEPS.length
      : 'Your journey · Complete';
    el('.tr-name').textContent = !cur ? 'All 13 places visited'
      : justDone && Date.now() - justDoneAt < 6000 && justDone.id !== cur.id
        ? 'Done · Next: ' + cur.name
      : stage === 'go' ? 'Go to ' + cur.name
      : stage === 'enter' ? 'Go inside ' + cur.name
      : talk ? (tourStopLabel || 'Manager explaining ' + talk.part + '/' + talk.parts)
      : 'Speak with the manager' + (mgrName ? ' · ' + mgrName : '');
    el('.tr-task').textContent = !cur
      ? 'You have seen the whole road, Studio to Contact. Free roam, or restart the journey.'
      : stage === 'go' ? cur.task
      : stage === 'enter' ? 'You are at ' + cur.name + '. Go in through the door and look around properly — the next step opens only after you have been inside and spoken with the manager.'
      : talk
        ? (mgrName || 'The manager') + ' is explaining ' + cur.name + ' — about ' + talk.remaining +
          ' s left. Listen, or tap Finish / Skip tour. Then ' +
          (TOUR_STEPS[n + 1] ? TOUR_STEPS[n + 1].name : 'the finish') + ' opens.'
        : insideNow
        ? 'Tap Speak with ' + (mgrName || 'the manager') + '. The short explanation takes about ' +
          talkCap(cur.id) + ' seconds, and you can finish or skip it any time. Then ' +
          (TOUR_STEPS[n + 1] ? TOUR_STEPS[n + 1].name : 'the finish') + ' opens.'
        : 'Go back inside ' + cur.name + ' and speak with the manager — the next step opens only after that.';
    el('.tr-dist').textContent = cur && dist != null
      ? (dist < 4 ? 'Right here' : Math.round(dist) + ' m · follow the yellow beacon') : '';
    const btn = el('.tr-speak');
    btn.style.display = cur && stage === 'speak' && !talk ? '' : 'none';
    btn.disabled = !mgrCan || mgrBusy;
    btn.textContent = mgrBusy ? 'Speaking with ' + (mgrName || 'the manager') + '…'
      : mgrCan ? 'Speak with ' + (mgrName || 'the manager')
      : 'Go to ' + (mgrName || 'the manager') + ' to speak';
    const fin = el('.tr-finish');
    fin.style.display = cur && stage === 'speak' && (talk || mgrBusy) ? '' : 'none';
    const modeRow = el('.tr-mode');
    modeRow.style.display = isClient() && cur ? '' : 'none';
    el('.tr-auto').textContent = auto.on ? 'Cancel Auto' : 'Auto Tour';
    el('.tr-auto').classList.toggle('on', auto.on);
    el('.tr-manual').classList.toggle('on', !auto.on);
    el('.tr-bar i').style.width = ((n + (cur ? { go: 0, enter: 1 / 3, speak: 2 / 3 }[stage] : 0)) / TOUR_STEPS.length * 100) + '%';
    el('.tr-restart').style.display = n || stage !== 'go' ? '' : 'none';
  }
  paint(); place();


  /* ---- Auto Tour runtime (Client only), rebuilt v216. Proper procedure
     per building: walk to the driver door, get in, drive the smoothed
     route in lane (curvature speed, gentle pedals/steering, slow turns),
     park aligned in the bay, get out, walk the audited real-door path to
     the manager (lift at Approval, deck stair at Understand), short talk,
     exit the same path, return to the car, next building. No visible
     reposition in a normal run: recovery is repath first, then a fade,
     only after a real stuck state. Manual input cancels, braking first. ---- */
  const stopById = (id) => stops.find((x) => x.id === id) || null;
  const pathFor = (step) => { const stop = stopById(step.id); return stop ? autoPathWorld(stop) : null; };
  /* fade overlay for emergency recovery only */
  const fadeEl = document.createElement('div');
  fadeEl.style.cssText = 'position:fixed;inset:0;background:#0b0c0e;opacity:0;pointer-events:none;transition:opacity .18s ease;z-index:90';
  document.body.appendChild(fadeEl);
  function fadeTo(fn) { if (fadeBusy) return; fadeBusy = true; autoDir = null;
    fadeEl.style.opacity = '1';
    setTimeout(() => { try { fn(); } catch (e) {} fadeEl.style.opacity = '0';
      setTimeout(() => { fadeBusy = false; }, 200); }, 200); }
  function setRoute(wp) { autoWp = wp; autoWi = 0; autoLast = null; autoStuckAt = Date.now(); autoLiftSeen = false; }
  /* start a walking route from the waypoint nearest where he already is,
     so resuming inside a building never walks him back out to the street */
  function setRouteFrom(wp, pos) { let bi = 0, bd = 1e18;
    wp.forEach((p, i) => { const d = (p.x - pos.x) ** 2 + (p.z - pos.z) ** 2; if (d < bd) { bd = d; bi = i; } });
    setRoute(wp.slice(bd < 1 && bi < wp.length - 1 ? bi + 1 : bi)); }
  const carDoor = (car) => ({ x: car.x + Math.cos(car.th) * 1.55 - Math.sin(car.th) * -0.15,
                               z: car.z - Math.sin(car.th) * 1.55 - Math.cos(car.th) * -0.15 });
  function followRoute(pos, now, dt, st) {
    if (fadeBusy) { autoDir = null; return false; }
    while (autoWi < autoWp.length) {
      const t = autoWp[autoWi], fin = autoWi === autoWp.length - 1;
      const w = walkStep(pos, t, fin);
      if (t.tag && t.tag.startsWith('lift') && w.dist < 0.55) {
        /* board the lift here and ride to the tagged floor */
        autoDir = null;
        if (st && st.mode === 'lift') { autoLiftSeen = true;
          if (AH.lift && now - autoTryAt > 250) { autoTryAt = now; AH.lift(+t.tag.slice(4)); }
          return false; }
        if (autoLiftSeen) { autoLiftSeen = false; autoWi++; autoLast = null; autoStuckAt = now; continue; }
        if (AH.lift && now - autoTryAt > 250) { autoTryAt = now; AH.lift(+t.tag.slice(4)); }
        if (now - autoStuckAt > 25000) { /* lift never came: fade past it */
          const nx = autoWp[autoWi + 1] || t;
          fadeTo(() => AH.teleport && AH.teleport(nx.x, nx.z, Math.atan2(nx.x - t.x, nx.z - t.z)));
          autoWi++; autoStuckAt = now; }
        return false;
      }
      if (!w.done) {
        let f = t.tag === 'slow' ? Math.min(w.factor, 0.75) : w.factor;
        const nx = autoWp[autoWi + 1];
        if (nx && w.dist < 2.5) { const turn = Math.abs(Math.atan2(Math.sin(Math.atan2(nx.x - t.x, nx.z - t.z) - Math.atan2(t.x - pos.x, t.z - pos.z)), Math.cos(Math.atan2(nx.x - t.x, nx.z - t.z) - Math.atan2(t.x - pos.x, t.z - pos.z))));
          if (turn > 1) f = Math.min(f, 0.75); else if (turn > 0.55) f = Math.min(f, 1.05); else if (turn > 0.3) f = Math.min(f, 1.3); }
        autoDir = { x: w.dir.x * f, z: w.dir.z * f };
        if (AH.look) { /* camera eases round behind him, never snaps */
          AH.look.yaw = easeAngle(AH.look.yaw, Math.atan2(-w.dir.x, -w.dir.z), 3.6, dt);
          AH.look.pitch += (0.18 - AH.look.pitch) * (1 - Math.exp(-3 * dt)); }
        break;
      }
      autoWi++; autoLast = null; autoStuckAt = now;
    }
    if (autoWi >= autoWp.length) { autoDir = null; return true; }
    /* stuck: no real progress for 3 s -> skip a waypoint; again -> fade to it */
    if (!autoLast) { autoLast = { x: pos.x, z: pos.z }; autoStuckAt = now; }
    else if (now - autoStuckAt > 3000) {
      const moved = Math.hypot(pos.x - autoLast.x, pos.z - autoLast.z);
      autoLast = { x: pos.x, z: pos.z }; autoStuckAt = now;
      if (moved < 0.35 && !(st && (st.mode === 'seq' || st.mode === 'lift'))) {
        auto = autoEvent(auto, 'stuck');
        const t = autoWp[autoWi];
        if (auto.stuck >= 2) { auto = { ...auto, stuck: 0 };
          fadeTo(() => AH.teleport && AH.teleport(t.x, t.z, Math.atan2(t.x - pos.x, t.z - pos.z))); }
        else if (autoWi < autoWp.length - 1 && !(t.tag && t.tag.startsWith('lift'))) autoWi++;
        else fadeTo(() => AH.teleport && AH.teleport(t.x, t.z, Math.atan2(t.x - pos.x, t.z - pos.z)));
      } else auto = autoEvent(auto, 'moving');
    }
    return false;
  }
  function autoPhase(ev, now, keepRoute) { auto = autoEvent(auto, ev); autoPhaseAt = now;
    if (!keepRoute) { autoWp = []; autoWi = 0; }
    autoLast = null; autoStuckAt = now; autoSub = ''; autoTries = 0; lastPaint = ''; paint(); }
  function autoTick(now, pos, whereName, inside, mgr) {
    const dt = clamp((now - autoTickAt) / 1000, 0.001, 0.05); autoTickAt = now;
    if (autoBraking) { const st = AH.state && AH.state();
      if (!st || !st.inCar || Math.abs(st.car.v) < 0.25 || now - autoBrakeAt > 5000) {
        autoBraking = false; if (AH.clearDrive) AH.clearDrive(); } }
    if (!auto.on) { autoDir = null; scr.hidden = true; return; }
    if (auto.phase !== 'speak') scr.hidden = true;
    const cur = currentStep(state);
    const st = AH.state ? AH.state() : null;
    if (!st) { cancelAuto(); return; }
    /* ---- getting the car: exit the building first if Auto starts indoors,
       walk to the driver door, open it and get in ---- */
    if (auto.phase === 'getcar' || auto.phase === 'return') {
      if (st.inCar) { if (st.docked && AH.undock) AH.undock(); autoDriver = null; autoPhase('in-car', now); return; }
      if (!cur) { cancelAuto(); return; }
      const door = carDoor(st.car);
      if (st.riding || st.pass) { autoDir = null;
        if (AH.toFoot && now - autoTryAt > 600) { autoTryAt = now; AH.toFoot(); }
        if (now - autoPhaseAt > 15000) fadeTo(() => AH.teleport && AH.teleport(door.x, door.z, st.car.th));
        return; }
      if (inside && auto.phase === 'getcar' && autoSub !== 'tocar') {
        const here = TOUR_STEPS.find((x) => x.name === whereName) || cur;
        const path = pathFor(here);
        if (!autoWp.length && path) setRouteFrom(path.slice().reverse().map((p) =>
          p.tag && p.tag.startsWith('lift') ? { ...p, tag: p.tag === 'lift1' ? 'lift0' : 'lift1' } : p), pos);
        if (followRoute(pos, now, dt, st)) { autoSub = 'tocar'; autoWp = []; autoPhaseAt = now; }
        return; }
      if (st.mode === 'sat') { if (AH.toFoot) AH.toFoot(); return; }
      if (st.mode === 'seq') { autoDir = null; return; }   /* getting in/out */
      const distCar = Math.hypot(pos.x - door.x, pos.z - door.z);
      if (distCar > 30 && autoSub !== 'faded') { /* car left across the city:
           fade to its door rather than walking through buildings */
        autoSub = 'faded'; if (AH.flash) AH.flash('Walking to your car');
        fadeTo(() => AH.teleport && AH.teleport(door.x, door.z, st.car.th));
        return; }
      if (!autoWp.length) setRoute([{ x: door.x, z: door.z }]);
      else { autoWp[0].x = door.x; autoWp[0].z = door.z; }
      if (followRoute(pos, now, dt, st)) {
        autoDir = null;
        if (st.spinning) return;   /* Studio turntable still turning */
        if (AH.enterCar && now - autoTryAt > 700) { autoTryAt = now; autoTries++;
          if (!AH.enterCar() && autoTries >= 2) { autoTries = 0;
            fadeTo(() => AH.teleport && AH.teleport(door.x, door.z, st.car.th)); } }
        if (now - autoPhaseAt > 30000) { autoPhaseAt = now;
          fadeTo(() => AH.teleport && AH.teleport(door.x, door.z, st.car.th)); } }
      return;
    }
    if (auto.phase === 'exit') {
      const step = autoExitStep || cur; if (!step) { cancelAuto(); return; }
      const path = pathFor(step); if (!path) { cancelAuto(); return; }
      if (!autoWp.length) setRouteFrom(path.slice().reverse().map((p) =>
        p.tag && p.tag.startsWith('lift') ? { ...p, tag: p.tag === 'lift1' ? 'lift0' : 'lift1' } : p), pos);
      if (followRoute(pos, now, dt, st)) {
        autoDir = null; auto = autoEvent({ ...auto, stepId: step.id }, 'exited');
        autoExitStep = null; autoWp = []; autoPhaseAt = now; autoSub = ''; lastPaint = ''; paint();
        if (!auto.on) { if (AH.camSmooth) AH.camSmooth(false);
          if (AH.flash) AH.flash('Tour complete · Auto Tour off'); }
      } else if (now - autoPhaseAt > 90000) { autoPhaseAt = now;
        const p0 = path[0];
        fadeTo(() => AH.teleport && AH.teleport(p0.x, p0.z, Math.atan2(pos.x - p0.x, pos.z - p0.z))); }
      return;
    }
    if (!cur) { cancelAuto(); return; }
    const stop = stopById(cur.id), path = pathFor(cur);
    if (!stop || !path) { cancelAuto(); return; }
    /* ---- driving the roads to the building's parking bay ---- */
    if (auto.phase === 'drive' || auto.phase === 'park') {
      autoDir = null;
      if (auto.phase === 'drive' && st.onFoot && st.mode === 'walk') { cancelAuto(); return; }
      if (autoSub === 'exiting') {
        if (st.onFoot && st.mode === 'walk') { autoPhase('parked', now); setRouteFrom(path, pos); }
        else if (now - autoPhaseAt > 10000) { autoPhaseAt = now;
          fadeTo(() => AH.teleport && AH.teleport(path[0].x, path[0].z, Math.atan2(path[1].x - path[0].x, path[1].z - path[0].z))); }
        return; }
      if (!st.inCar) return;   /* still getting in */
      if (!autoDriver && AH.route) { autoDriver = createDriver(AH.route(stop), stop, { bays: stops }); autoPhaseAt = now; }
      if (!autoDriver) { cancelAuto(); return; }
      const c = autoDriver.update(st.car, dt); lastSteer = c.steer; autoSub = c.mode || '';
      if (AH.setDrive) AH.setDrive(c);
      if (auto.phase === 'drive' && c.remaining < 9) autoPhase('at-parking', now, true);
      if (auto.phase === 'park' && c.parked) {
        if (AH.setDrive) AH.setDrive({ steer: c.steer, gas: 0, brake: 0.6 });
        if (Math.abs(st.car.v) < 0.12) {
          if (AH.clearDrive) AH.clearDrive();
          autoDriver = null; autoSub = 'exiting'; autoPhaseAt = now;
          if (AH.exitCar) AH.exitCar(); }
        return; }
      /* stuck/blocked forward (nose to a kerb, wrong heading): the driver
         brakes and reverses out in an arc / K-turn, then rejoins the same
         route. Only a third failure fades. Checking every 3 s; a reversing
         manoeuvre that is actually moving is progress, not stuck. */
      if (!autoLast) { autoLast = { x: st.car.x, z: st.car.z }; autoStuckAt = now; }
      else if (now - autoStuckAt > 3000) {
        const moved = Math.hypot(st.car.x - autoLast.x, st.car.z - autoLast.z);
        autoLast = { x: st.car.x, z: st.car.z }; autoStuckAt = now;
        if (moved < 0.6 && !c.parked) { auto = autoEvent(auto, 'stuck');
          if (auto.stuck >= 3) { auto = { ...auto, stuck: 0 }; autoDriver = null;
            const fx = Math.sin(stop.th), fz = Math.cos(stop.th);
            fadeTo(() => AH.placeCar && AH.placeCar(stop.x - fx * 18, stop.z - fz * 18, stop.th)); }
          else if (autoDriver.recover) autoDriver.recover(st.car);
        } else auto = autoEvent(auto, 'moving');
      }
      if (now - autoPhaseAt > 180000) { autoPhaseAt = now; autoDriver = null;
        const fx = Math.sin(stop.th), fz = Math.cos(stop.th);
        fadeTo(() => AH.placeCar && AH.placeCar(stop.x - fx * 18, stop.z - fz * 18, stop.th)); }
      return;
    }
    /* ---- enter through the real door and walk to the manager ---- */
    if (auto.phase === 'enter' || auto.phase === 'manager') {
      if (inside && whereName === cur.name && auto.phase === 'enter')
        autoPhase('inside', now, true);   /* keep walking the same path */
      if (!autoWp.length) setRouteFrom(path, pos);
      const doneRoute = followRoute(pos, now, dt, st);
      if (!doneRoute) {
        if (now - autoPhaseAt > 120000) { autoPhaseAt = now;
          const end = path[path.length - 1];
          fadeTo(() => AH.teleport && AH.teleport(end.x, end.z, pos.th || 0)); }
        return; }
      /* at the manager stand point: face him, then the short talk */
      autoDir = null;
      if (auto.phase === 'enter') autoPhase('inside', now, true);
      if (!mgr || mgr.id !== cur.id) {
        if (now - autoPhaseAt > 4000 && !state.talk) {
          const r = startTalk(state, cur.id, Date.now(), 4, AUTO_TALK_CAP);
          if (r.started) { state = r.state; save(); autoPhase('at-manager', now); } }
        return; }
      const dx = mgr.x - pos.x, dz = mgr.z - pos.z;
      let aligned = true;
      if (AH.look) { const want = Math.atan2(-dx, -dz);
        AH.look.yaw = easeAngle(AH.look.yaw, want, 4.5, dt);
        AH.look.pitch += (0.12 - AH.look.pitch) * (1 - Math.exp(-3 * dt));
        aligned = Math.abs(Math.atan2(Math.sin(want - AH.look.yaw), Math.cos(want - AH.look.yaw))) < 0.3; }
      if (state.talk) { autoPhase('at-manager', now); return; }
      if (!aligned && now - autoPhaseAt < 900) return;
      const started = mgr.speakTour ? mgr.speakTour() : mgr.speakQuick ? mgr.speakQuick(true) : mgr.canSpeak && mgr.speak();
      if (started) { const r = startTalk(state, cur.id, Date.now(), mgr.parts || 4, AUTO_TALK_CAP);
        if (r.started) { state = r.state; save(); }
        autoPhase('at-manager', now); }
      else if (now - autoPhaseAt > 2500) { const r = startTalk(state, cur.id, Date.now(), mgr.parts || 4, 25);
        if (r.started) { state = r.state; save(); autoPhase('at-manager', now); } }
      return;
    }
    if (auto.phase === 'speak') {
      const ts = mgr && mgr.id === cur.id ? mgr.tourState : null;
      showScreen(ts);
      if (ts && ts.target) {
        tourStopLabel = ts.phase === 'greet' ? 'Manager greeting'
          : 'Stop ' + ts.stop + ' of 3' + (ts.target.title ? ' · ' + ts.target.title : '');
        const key = cur.id + ':' + ts.stop + ':' + ts.phase;
        if (key !== autoTourKey) { autoTourKey = key; autoTourSince = now;
          if (ts.phase === 'walk') setRouteFrom((ts.target.path || []).concat([ts.target.stand]), pos);
          else autoWp = []; }
        if (ts.phase === 'walk') { followRoute(pos, now, dt, st); return; }
        autoDir = null;
        if (AH.look) {
          /* frame manager + screen + client: look at the screen while he
             points/explains, easing toward the manager as he speaks.
             Yaw/pitch only, eased — no snap, no wall clipping (camera
             stays behind the client, foot.js caps distance indoors). */
          const scr = ts.target.screen;
          const blend = ts.phase === 'explain' ? clamp((now - autoTourSince) / 7000, 0, 0.55) : 0;
          const tx = scr.x + (mgr.x - scr.x) * blend, tz = scr.z + (mgr.z - scr.z) * blend;
          AH.look.yaw = easeAngle(AH.look.yaw, Math.atan2(-(tx - pos.x), -(tz - pos.z)), 2.6, dt);
          const pitchWant = clamp(0.10 + ((scr.y || 1.6) - ((pos.y || 0) + 1.55)) * 0.06, 0.02, 0.34);
          AH.look.pitch += (pitchWant - AH.look.pitch) * (1 - Math.exp(-2.6 * dt));
        }
        return;
      }
      autoDir = null; tourStopLabel = '';
      if (mgr && mgr.id === cur.id && AH.look) {
        AH.look.yaw = easeAngle(AH.look.yaw, Math.atan2(-(mgr.x - pos.x), -(mgr.z - pos.z)), 3, dt); }
      return; }
  }
  let checkAt = 0;
  function apply(kind, cur) {
    const r = gate(state, kind, cur.id);
    if (!r.stageChanged) return false;
    state = r.state; save(); lastPaint = '';
    if (r.advanced && onAdvance) onAdvance(cur, false, r.complete);
    else if (onAdvance) onAdvance(null, false, false, state.stage, cur);
    return true;
  }
  return {
    get done() { return state.done.slice(); },
    get stage() { return state.stage; },
    get index() { return currentIndex(state); },
    get complete() { return isComplete(state); },
    get autoOn() { return auto.on; },
    get autoPhase() { return auto.phase; },
    cancelAuto, startAuto,
    autoInput() { if (!auto.on || !autoDir) return { mx: 0, my: 0, run: false };
      const yaw = AH.look ? AH.look.yaw : 0;
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx;
      const mag = Math.hypot(autoDir.x, autoDir.z), brisk = mag > 1.05;
      const scale = brisk ? 1.75 / 4.6 : 1;   /* run flag, scaled to a brisk walk */
      return { mx: (autoDir.x * rx + autoDir.z * rz) * scale, my: (autoDir.x * fx + autoDir.z * fz) * scale, run: brisk }; },
    /* called each frame: player position, the place he is in, whether he is
       truly inside it (under a roof), and its manager (js/npc/life.js) */
    tick(now, pos, whereName, inside, mgr) {
      const cur = currentStep(state);
      if (!cur) { beacon.visible = false; autoTick(now, pos, whereName, inside, mgr); paint(); return; }
      const stop = stopFor(cur); if (!stop) return;
      arrow.position.y = 15 + Math.sin(now / 380) * 1.1;
      arrow.rotation.y = now / 900;
      ring.scale.setScalar(1 + 0.12 * Math.sin(now / 380));
      insideNow = !!inside && whereName === cur.name;
      mgrName = mgr && mgr.id === cur.id ? mgr.name : '';
      mgrCan = !!(mgr && mgr.id === cur.id && mgr.canSpeak);
      mgrBusy = !!(mgr && mgr.id === cur.id && mgr.busy);
      mgrSpoke = !!(mgr && mgr.id === cur.id && mgr.spoke);
      place(mgr);
      { const hereStep = TOUR_STEPS.find((x) => x.name === whereName);
        let atId = hereStep ? hereStep.id : null, bd = 22;
        for (const sp of stops) { const d = Math.hypot(pos.x - sp.x, pos.z - sp.z);
          if (d < bd) { bd = d; atId = sp.id; } }
        const stc = AH.state && AH.state(); let carAtBayId = null;
        if (stc) for (const sp of stops)
          if (Math.hypot(stc.car.x - sp.x, stc.car.z - sp.z) < 8) carAtBayId = sp.id;
        lastCtx = { insideId: inside && hereStep ? hereStep.id : null, atId, carAtBayId }; }
      autoTick(now, pos, whereName, inside, mgr);
      const t = targetFor(cur, stop, mgr);
      paint(Math.hypot(pos.x - t.x, pos.z - t.z));
      if (now - checkAt < 250) return; checkAt = now;
      /* gate 2: inside the current building (checked first, so teleporting
         straight in passes reach + enter in order) */
      if (insideNow && state.stage !== 'speak') { apply('enter', cur); return; }
      /* gate 1: arrived at the building — opens the door gate, not the step */
      if (state.stage === 'go') {
        const dist = Math.hypot(pos.x - stop.x, pos.z - stop.z);
        const lmDist = stop.lm ? Math.hypot(pos.x - stop.lm.x, pos.z - stop.lm.z) : 1e9;
        if (dist < 16 || lmDist < 30 || whereName === cur.name) apply('reach', cur);
        return;
      }
      /* gate 3: the started explanation finished, was skipped, or reached
         its cap. This runs even if the client walked away, closed chat or
         reloaded mid-talk, so the speak gate can never stick. A greeting
         alone starts no talk record and completes nothing. */
      if (state.stage === 'speak' && (state.talk || mgrSpoke)) {
        /* mgrSpoke with no talk record = he spoke with the manager
           manually (chat): that completes the gate and saves at once */
        if (mgrSpoke && !state.talk) { const r = startTalk(state, cur.id, Date.now(), 4);
          if (r.started) { state = r.state; save(); } }
        if (mgrSpoke || talkStatus(state, Date.now()).done) completeTalk(cur, mgrSpoke);
      }
    },
  };
}
