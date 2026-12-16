/* Mind Curator World — the guided journey: a game-like objective that walks a
   visitor through every building one by one, in studio process order.
   Strict gates per building (Jai, 2026-12-14): go to it, go INTO it, speak
   with its manager — only then does the next building open. Arriving alone
   completes nothing. Objective card shows the current gate; the beacon
   points at the building, then its door, then the manager. Progress (step
   and gate) is kept in this browser. Free roam, teleport and the mode bar
   keep working; they just do not advance the journey out of order. */
import * as THREE from 'three';
import { TOUR_STEPS, cleanState, currentStep, currentIndex, gate, isComplete, talkCap, startTalk, talkStatus, finishTalk, createAuto, autoEvent, autoDriveInput, AUTO_TALK_CAP } from './tour-logic.js?v=215';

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
     28 s at the Studio, 38 s elsewhere), never the long walk-round. The
     objective card owns the cap, progress and Finish/Skip, so voice, brain
     or a blocked manager can never trap the client at this gate. */
  let justDone = null, justDoneAt = 0;
  const mgrNow = () => (hooks && hooks.manager && hooks.manager()) || null;
  const AH = (hooks && hooks.auto) || {};
  let auto = createAuto(), autoWp = [], autoWi = 0, autoDir = null, autoRun = false;
  let autoLast = null, autoStuckAt = 0, autoPhaseAt = 0, autoExitStep = null;
  let autoRoute = [], autoRi = 0, autoSub = '', autoTryAt = 0, autoBraking = false, autoBrakeAt = 0;
  const isClient = () => !AH.isClient || AH.isClient();
  function cancelAuto() { if (!auto.on) return;
    /* cancelling while driving brakes the car to a stop first, then hands
       the wheel back; the client stays seated in Manual */
    const st = AH.state && AH.state();
    if (st && st.inCar && Math.abs(st.car.v) > 0.3 && AH.brakeCar) { autoBraking = true; autoBrakeAt = Date.now(); AH.brakeCar(); }
    else if (AH.clearDrive) AH.clearDrive();
    auto = autoEvent(auto, 'cancel'); autoDir = null; autoWp = []; autoRoute = []; autoSub = ''; lastPaint = ''; paint(); }
  function startAuto() { if (!isClient() || isComplete(state)) return;
    auto = autoEvent(auto, 'start'); autoPhaseAt = Date.now(); autoLast = null; autoStuckAt = Date.now();
    autoWp = []; autoRoute = []; autoSub = ''; autoTryAt = 0; lastPaint = ''; paint(); }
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
    new THREE.CylinderGeometry(2.6, 3.6, 42, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xf26a1b, transparent: true, opacity: 0.16,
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
    if (state.stage === 'enter' && stop.lm) {
      const dx = stop.lm.x - stop.x, dz = stop.lm.z - stop.z, d = Math.hypot(dx, dz) || 1;
      const k = Math.max(0, d - (stop.d || 24) / 2) / d;   /* street face of the plot */
      return { x: stop.x + dx * k, z: stop.z + dz * k };
    }
    if (state.stage === 'enter' && cur.id === 'studio') return { x: 0, z: -84 };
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
      talk ? talk.part + '/' + talk.parts + '/' + talk.remaining : '',
      justDone && Date.now() - justDoneAt < 6000 ? justDone.id : '', auto.on ? auto.phase : 'manual',
      dist == null ? '' : Math.round(dist / 5)].join(':');
    if (key === lastPaint) return; lastPaint = key;
    card.classList.toggle('done', !cur); if (!cur) showFinish(); else finishShown = false;
    el('.tr-k').textContent = auto.on && cur ? 'Auto Tour ON · Step ' + (n + 1) + ' of ' + TOUR_STEPS.length + ' · ' + ({ getcar: 'Getting car', drive: 'Driving to ' + cur.name, park: 'Parking at ' + cur.name, enter: 'Entering ' + cur.name, manager: 'Going to the manager', speak: 'Speaking', exit: 'Exiting ' + (autoExitStep ? autoExitStep.name : cur.name), return: 'Returning to car' }[auto.phase] || auto.phase)
      : cur ? 'Your journey · Step ' + (n + 1) + ' of ' + TOUR_STEPS.length
      : 'Your journey · Complete';
    el('.tr-name').textContent = !cur ? 'All 13 places visited'
      : justDone && Date.now() - justDoneAt < 6000 && justDone.id !== cur.id
        ? 'Done · Next: ' + cur.name
      : stage === 'go' ? 'Go to ' + cur.name
      : stage === 'enter' ? 'Go inside ' + cur.name
      : talk ? 'Manager explaining ' + talk.part + '/' + talk.parts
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


  /* ---- Auto Tour runtime (Client only), proper procedure by car (Jai,
     2026-12-16): get the car, drive the roads to the building's parking
     bay, park, get out, enter, manager, exit, walk back to the car, drive
     to the next building. Stuck detection repaths, then safely repositions
     as a last resort. Manual input cancels (braking first if driving). ---- */
  const stopById = (id) => stops.find((x) => x.id === id) || null;
  function pointsFor(step) {
    const stop = stopById(step.id); if (!stop) return null;
    if (step.id === 'studio' || !stop.lm) return { stop, entrance: { x: 0, z: -63 }, doorOut: { x: 0, z: -72 }, doorIn: { x: 0, z: -80 }, dir: { x: 0, z: -1 } };
    const dx = stop.lm.x - stop.x, dz = stop.lm.z - stop.z, d = Math.hypot(dx, dz) || 1, dir = { x: dx / d, z: dz / d };
    const at = (k) => ({ x: stop.x + dir.x * k, z: stop.z + dir.z * k });
    return { stop, entrance: at(3.6), doorOut: at(9), doorIn: at(13.5), dir };
  }
  function setRoute(wp) { autoWp = wp; autoWi = 0; autoLast = null; autoStuckAt = Date.now(); }
  function followRoute(pos, now, run) {
    while (autoWi < autoWp.length && Math.hypot(pos.x - autoWp[autoWi].x, pos.z - autoWp[autoWi].z) < 2.2) autoWi++;
    if (autoWi >= autoWp.length) { autoDir = null; return true; }
    const t = autoWp[autoWi], dx = t.x - pos.x, dz = t.z - pos.z, d = Math.hypot(dx, dz) || 1;
    autoDir = { x: dx / d, z: dz / d }; autoRun = !!run;
    if (AH.look) { const want = Math.atan2(-autoDir.x, -autoDir.z);
      let dd = want - AH.look.yaw; dd = Math.atan2(Math.sin(dd), Math.cos(dd));
      AH.look.yaw += dd * 0.08; }
    /* stuck: no real progress for 2.5 s -> skip/repath; again -> reposition */
    if (!autoLast) { autoLast = { x: pos.x, z: pos.z }; autoStuckAt = now; }
    else if (now - autoStuckAt > 2500) {
      const moved = Math.hypot(pos.x - autoLast.x, pos.z - autoLast.z);
      autoLast = { x: pos.x, z: pos.z }; autoStuckAt = now;
      if (moved < 0.5) { auto = autoEvent(auto, 'stuck');
        if (auto.stuck >= 2 && AH.teleport) { AH.teleport(t.x, t.z, Math.atan2(autoDir.x, autoDir.z)); auto = { ...auto, stuck: 0 }; }
        else if (autoWi < autoWp.length - 1) autoWi++;
        else if (AH.teleport) AH.teleport(t.x, t.z, Math.atan2(autoDir.x, autoDir.z));
      } else auto = autoEvent(auto, 'moving');
    }
    return false;
  }
  const carDoor = (car) => ({ x: car.x + Math.cos(car.th) * 1.6, z: car.z - Math.sin(car.th) * 1.6 });
  function autoPhase(ev, now) { auto = autoEvent(auto, ev); autoPhaseAt = now; autoWp = []; autoWi = 0;
    autoLast = null; autoStuckAt = now; autoSub = ''; lastPaint = ''; paint(); }
  function autoTick(now, pos, whereName, inside, mgr) {
    if (autoBraking) { const st = AH.state && AH.state();
      if (!st || !st.inCar || Math.abs(st.car.v) < 0.3 || now - autoBrakeAt > 4000) {
        autoBraking = false; if (AH.clearDrive) AH.clearDrive(); } }
    if (!auto.on) { autoDir = null; return; }
    const cur = currentStep(state);
    const st = AH.state ? AH.state() : null;
    if (!st) { cancelAuto(); return; }
    /* ---- getting the car: walk to it if it is near, have it brought beside
       him if far, exit the building first if Auto starts indoors ---- */
    if (auto.phase === 'getcar' || auto.phase === 'return') {
      if (st.inCar) { if (st.docked && AH.undock) AH.undock(); autoRoute = []; autoPhase('in-car', now); return; }
      if (!cur) { cancelAuto(); return; }
      const pts = pointsFor(cur); if (!pts) { cancelAuto(); return; }
      if (st.riding || st.pass) { if (AH.toFoot && now - autoTryAt > 1500) { autoTryAt = now; AH.toFoot(); }
        if (now - autoPhaseAt > 12000 && AH.teleport) { AH.teleport(pts.entrance.x, pts.entrance.z, Math.atan2(pts.dir.x, pts.dir.z)); autoSub = 'bring'; autoPhaseAt = now; }
        return; }
      if (inside && auto.phase === 'getcar') {
        const here = TOUR_STEPS.find((x) => x.name === whereName) || cur, hp = pointsFor(here);
        if (!autoWp.length && hp) setRoute([hp.doorIn, hp.doorOut, hp.entrance]);
        if (followRoute(pos, now, false) || (now - autoPhaseAt > 20000 && AH.teleport)) {
          if (inside && AH.teleport && hp) AH.teleport(hp.entrance.x, hp.entrance.z, Math.atan2(-hp.dir.x, -hp.dir.z));
          autoSub = 'bring'; autoWp = []; autoPhaseAt = now; }
        return; }
      if (st.mode === 'sat' && AH.toFoot) AH.toFoot();
      const door = carDoor(st.car), distCar = Math.hypot(pos.x - door.x, pos.z - door.z);
      if (autoSub === 'bring' || distCar > 28) {
        autoDir = null;
        if (AH.bringCar && now - autoTryAt > 2000) { autoTryAt = now; AH.bringCar(); }
        if (now - autoPhaseAt > 14000 && AH.teleport) { AH.teleport(pts.entrance.x, pts.entrance.z, Math.atan2(pts.dir.x, pts.dir.z)); autoPhaseAt = now; autoTryAt = 0; }
        return; }
      if (!autoWp.length) setRoute([door]);
      if (followRoute(pos, now, true)) {
        autoDir = null;
        if (AH.enterCar && now - autoTryAt > 2000) { autoTryAt = now; AH.enterCar(); }
        if (now - autoPhaseAt > 12000) { autoSub = 'bring'; autoPhaseAt = now; autoTryAt = 0; } }
      return;
    }
    if (auto.phase === 'exit') {
      const step = autoExitStep || cur; if (!step) { cancelAuto(); return; }
      const pts = pointsFor(step); if (!pts) { cancelAuto(); return; }
      if (!autoWp.length) setRoute([pts.doorIn, pts.doorOut, pts.entrance]);
      const doneRoute = followRoute(pos, now, false);
      const out = !inside || whereName !== step.name;
      if ((doneRoute && out) || (out && Math.hypot(pos.x - pts.entrance.x, pos.z - pts.entrance.z) < 5)) {
        autoDir = null; auto = autoEvent({ ...auto, stepId: step.id }, 'exited');
        autoExitStep = null; autoWp = []; autoPhaseAt = now; autoSub = ''; lastPaint = ''; paint();
        if (!auto.on && AH.flash) AH.flash('Tour complete \u00b7 Auto Tour off');
      } else if (now - autoPhaseAt > 45000 && AH.teleport) {
        AH.teleport(pts.entrance.x, pts.entrance.z, Math.atan2(-pts.dir.x, -pts.dir.z)); autoPhaseAt = now;
      }
      return;
    }
    if (!cur) { cancelAuto(); return; }
    const pts = pointsFor(cur); if (!pts) { cancelAuto(); return; }
    /* ---- driving the roads to the building's parking bay ---- */
    if (auto.phase === 'drive') {
      autoDir = null;
      if (st.onFoot && !st.entering) { cancelAuto(); return; }   /* he got out himself */
      if (!st.inCar) return;                                       /* still getting in */
      const bay = pts.stop, distEnd = Math.hypot(st.car.x - bay.x, st.car.z - bay.z);
      if (distEnd < 13) { autoPhase('at-parking', now); return; }
      if (!autoRoute.length && AH.route) { autoRoute = AH.route(bay); autoRi = 0; }
      while (autoRi < autoRoute.length - 1 &&
             Math.hypot(st.car.x - autoRoute[autoRi].x, st.car.z - autoRoute[autoRi].z) < 4.5) autoRi++;
      let target = autoRoute[autoRoute.length - 1] || bay;
      for (let i = autoRi; i < autoRoute.length; i++)
        if (Math.hypot(st.car.x - autoRoute[i].x, st.car.z - autoRoute[i].z) > 7) { target = autoRoute[i]; break; }
      if (AH.setDrive) AH.setDrive(autoDriveInput(st.car, target.x, target.z, distEnd));
      if (!autoLast) { autoLast = { x: st.car.x, z: st.car.z }; autoStuckAt = now; }
      else if (now - autoStuckAt > 3000) {
        const moved = Math.hypot(st.car.x - autoLast.x, st.car.z - autoLast.z);
        autoLast = { x: st.car.x, z: st.car.z }; autoStuckAt = now;
        if (moved < 1) { auto = autoEvent(auto, 'stuck');
          if (auto.stuck >= 2 && AH.placeCar) { const q = autoRoute[Math.min(autoRi + 1, autoRoute.length - 1)] || bay;
            AH.placeCar(q.x, q.z, Math.atan2(bay.x - q.x, bay.z - q.z)); auto = { ...auto, stuck: 0 }; autoRoute = []; }
          else autoRoute = [];   /* repath from here */
        } else auto = autoEvent(auto, 'moving');
      }
      if (now - autoPhaseAt > 100000 && AH.placeCar) {   /* never stall forever */
        AH.placeCar(bay.x - Math.sin(bay.th) * 10, bay.z - Math.cos(bay.th) * 10, bay.th);
        autoPhase('at-parking', now); }
      return;
    }
    /* ---- parking in the bay, then getting out ---- */
    if (auto.phase === 'park') {
      autoDir = null;
      const bay = pts.stop, distEnd = Math.hypot(st.car.x - bay.x, st.car.z - bay.z);
      if (autoSub === 'exiting') {
        if (st.onFoot && st.mode === 'walk') { setRoute([pts.entrance, pts.doorOut, pts.doorIn]); autoPhase('parked', now);
          setRoute([pts.entrance, pts.doorOut, pts.doorIn]); }
        else if (now - autoPhaseAt > 8000 && AH.teleport) {
          AH.teleport(pts.entrance.x, pts.entrance.z, Math.atan2(pts.dir.x, pts.dir.z));
          autoPhase('parked', now); setRoute([pts.entrance, pts.doorOut, pts.doorIn]); }
        return; }
      if (!st.inCar) { autoSub = 'exiting'; return; }
      if (distEnd < 1.6 && Math.abs(st.car.v) < 1.2) {
        if (AH.parkCar) AH.parkCar();
        if (AH.exitCar) AH.exitCar();
        autoSub = 'exiting'; autoPhaseAt = now; return; }
      if (AH.setDrive) AH.setDrive(autoDriveInput(st.car, bay.x, bay.z, distEnd));
      if (now - autoPhaseAt > 25000 && AH.placeCar) {
        AH.placeCar(bay.x, bay.z, bay.th);
        if (AH.parkCar) AH.parkCar();
        if (AH.exitCar) AH.exitCar();
        autoSub = 'exiting'; autoPhaseAt = now; }
      return;
    }
    if (auto.phase === 'enter') {
      if (inside && whereName === cur.name) { autoPhase('inside', now); return; }
      if (!autoWp.length) setRoute([pts.entrance, pts.doorOut, pts.doorIn]);
      if (followRoute(pos, now, false) && now - autoPhaseAt > 3000 && AH.teleport) {
        AH.teleport(pts.doorIn.x, pts.doorIn.z, Math.atan2(pts.dir.x, pts.dir.z)); autoPhaseAt = now;
      }
      return;
    }
    if (auto.phase === 'manager') {
      autoRun = false;
      if (!mgr || mgr.id !== cur.id) {
        autoDir = null;
        if (now - autoPhaseAt > 6000 && AH.teleport) { AH.teleport(pts.doorIn.x, pts.doorIn.z, Math.atan2(pts.dir.x, pts.dir.z)); autoPhaseAt = now; }
        return;
      }
      const dx = mgr.x - pos.x, dz = mgr.z - pos.z, d = Math.hypot(dx, dz);
      if (d > 2.1) { const wp = { x: mgr.x - dx / d * 1.6, z: mgr.z - dz / d * 1.6 };
        if (!autoWp.length || Math.hypot(autoWp[0].x - wp.x, autoWp[0].z - wp.z) > 1) setRoute([wp]);
        followRoute(pos, now, false); return; }
      autoDir = null;
      if (AH.look) AH.look.yaw = Math.atan2(-dx, -dz);
      if (state.talk) { autoPhase('at-manager', now); return; }
      const started = mgr.speakQuick ? mgr.speakQuick(true) : mgr.canSpeak && mgr.speak();
      if (started) { const r = startTalk(state, cur.id, Date.now(), mgr.parts || 4, AUTO_TALK_CAP);
        if (r.started) { state = r.state; save(); }
        autoPhase('at-manager', now); }
      else if (now - autoPhaseAt > 8000) { const r = startTalk(state, cur.id, Date.now(), mgr.parts || 4, AUTO_TALK_CAP);
        if (r.started) { state = r.state; save(); autoPhase('at-manager', now); } }
      return;
    }
    if (auto.phase === 'speak') { autoDir = null; return; }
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
      return { mx: autoDir.x * rx + autoDir.z * rz, my: autoDir.x * fx + autoDir.z * fz, run: autoRun }; },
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
      if (state.stage === 'speak' && state.talk) {
        if (mgrSpoke || talkStatus(state, Date.now()).done) completeTalk(cur, mgrSpoke);
      }
    },
  };
}
