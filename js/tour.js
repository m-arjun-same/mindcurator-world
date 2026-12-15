/* Mind Curator World — the guided journey: a game-like objective that walks a
   visitor through every building one by one, in studio process order.
   Strict gates per building (Jai, 2026-12-14): go to it, go INTO it, speak
   with its manager — only then does the next building open. Arriving alone
   completes nothing. Objective card shows the current gate; the beacon
   points at the building, then its door, then the manager. Progress (step
   and gate) is kept in this browser. Free roam, teleport and the mode bar
   keep working; they just do not advance the journey out of order. */
import * as THREE from 'three';
import { TOUR_STEPS, cleanState, currentStep, currentIndex, gate, isComplete, talkCap, startTalk, talkStatus, finishTalk, createAuto, autoEvent, AUTO_TALK_CAP } from './tour-logic.js?v=211';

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
  const isClient = () => !AH.isClient || AH.isClient();
  function cancelAuto() { if (!auto.on) return; auto = autoEvent(auto, 'cancel'); autoDir = null; autoWp = []; lastPaint = ''; paint(); }
  function startAuto() { if (!isClient() || isComplete(state)) return;
    auto = autoEvent(auto, 'start'); autoPhaseAt = Date.now(); autoLast = null; autoStuckAt = Date.now();
    if (AH.ensureFoot) AH.ensureFoot(); lastPaint = ''; paint(); }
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
    card.classList.toggle('done', !cur);
    el('.tr-k').textContent = auto.on && cur ? 'Auto Tour ON · Step ' + (n + 1) + ' of ' + TOUR_STEPS.length + ' · ' + ({ foot: 'Getting on foot', travel: 'Go to ' + cur.name, enter: 'Entering ' + cur.name, manager: 'Going to the manager', speak: 'Speaking', exit: 'Exiting ' + (autoExitStep ? autoExitStep.name : cur.name) }[auto.phase] || auto.phase)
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


  /* ---- Auto Tour runtime (Client only): road-network waypoints between
     buildings, door -> manager -> short talk -> exit, through every
     remaining step. Stuck detection repaths, then safely repositions to
     the waypoint. Manual input cancels instantly (main.js + keydown). ---- */
  const stopById = (id) => stops.find((x) => x.id === id) || null;
  function pointsFor(step) {
    const stop = stopById(step.id); if (!stop) return null;
    if (step.id === 'studio' || !stop.lm) return { stop, entrance: { x: 0, z: -63 }, doorOut: { x: 0, z: -72 }, doorIn: { x: 0, z: -80 }, dir: { x: 0, z: -1 } };
    const dx = stop.lm.x - stop.x, dz = stop.lm.z - stop.z, d = Math.hypot(dx, dz) || 1, dir = { x: dx / d, z: dz / d };
    const at = (k) => ({ x: stop.x + dir.x * k, z: stop.z + dir.z * k });
    return { stop, entrance: at(3.6), doorOut: at(9), doorIn: at(13.5), dir };
  }
  const armOf = (x, z) => (z < -30 && Math.abs(x) < 24 ? 'N' : x < -24 ? 'W' : x > 24 ? 'E' : z > 24 ? 'S' : 'C');
  const spine = (arm, along) => arm === 'W' ? { x: along, z: 4.9 } : arm === 'E' ? { x: along, z: -4.9 }
    : arm === 'S' ? { x: 4.9, z: along } : { x: 0, z: along };
  const ringPt = (arm) => arm === 'W' ? { x: -17.5, z: 4.9 } : arm === 'E' ? { x: 17.5, z: -4.9 }
    : arm === 'S' ? { x: 4.9, z: 17.5 } : { x: 0, z: -17.5 };
  function routeTo(pos, step) {
    const pts = pointsFor(step); if (!pts) return [];
    const fromArm = armOf(pos.x, pos.z), toArm = step.id === 'studio' ? 'N' : pts.stop.arm;
    const out = [];
    if (fromArm === toArm && fromArm !== 'C') {
      const along = fromArm === 'W' || fromArm === 'E' ? pts.stop.x : step.id === 'studio' ? -63 : pts.stop.z;
      out.push(spine(fromArm, along), pts.entrance); return out;
    }
    if (fromArm !== 'C') {
      const along = fromArm === 'W' || fromArm === 'E' ? pos.x : pos.z;
      out.push(spine(fromArm, Math.max(-320, Math.min(320, along))), ringPt(fromArm));
    }
    const a0 = Math.atan2((out.length ? out[out.length - 1] : pos).z, (out.length ? out[out.length - 1] : pos).x);
    const rp = ringPt(toArm), a1 = Math.atan2(rp.z, rp.x);
    let da = a1 - a0; da = Math.atan2(Math.sin(da), Math.cos(da));
    const stepsN = Math.max(1, Math.ceil(Math.abs(da) / 0.35));
    for (let i = 1; i <= stepsN; i++) { const a = a0 + da * i / stepsN; out.push({ x: Math.cos(a) * 17.5, z: Math.sin(a) * 17.5 }); }
    const along = toArm === 'W' || toArm === 'E' ? pts.stop.x : step.id === 'studio' ? -63 : pts.stop.z;
    out.push(spine(toArm, along), pts.entrance);
    return out;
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
  function autoTick(now, pos, whereName, inside, mgr) {
    if (!auto.on) { autoDir = null; return; }
    const cur = currentStep(state);
    if (auto.phase === 'foot') {
      if (AH.ensureFoot) AH.ensureFoot();
      if (AH.onFoot && AH.onFoot()) { auto = autoEvent(auto, 'on-foot'); autoPhaseAt = now; setRoute([]); }
      else if (now - autoPhaseAt > 8000 && AH.teleport && cur) { const pts = pointsFor(cur);
        if (pts) AH.teleport(pts.entrance.x, pts.entrance.z, Math.atan2(pts.dir.x, pts.dir.z)); }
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
        autoExitStep = null; autoWp = []; autoPhaseAt = now; lastPaint = ''; paint();
        if (!auto.on && AH.flash) AH.flash('Tour complete · Auto Tour off');
      } else if (now - autoPhaseAt > 45000 && AH.teleport) {
        AH.teleport(pts.entrance.x, pts.entrance.z, Math.atan2(-pts.dir.x, -pts.dir.z)); autoPhaseAt = now;
      }
      return;
    }
    if (!cur) { cancelAuto(); return; }
    const pts = pointsFor(cur); if (!pts) { cancelAuto(); return; }
    if (auto.phase === 'travel') {
      if (inside && whereName === cur.name) { auto = autoEvent(autoEvent(auto, 'at-door'), 'inside'); autoWp = []; return; }
      if (!autoWp.length) setRoute(routeTo(pos, cur));
      if (followRoute(pos, now, true)) { auto = autoEvent(auto, 'at-door'); setRoute([pts.doorOut, pts.doorIn]); autoPhaseAt = now; }
      return;
    }
    if (auto.phase === 'enter') {
      if (inside && whereName === cur.name) { auto = autoEvent(auto, 'inside'); autoWp = []; autoPhaseAt = now; return; }
      if (!autoWp.length) setRoute([pts.doorOut, pts.doorIn]);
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
      if (state.talk) { auto = autoEvent(auto, 'at-manager'); return; }
      const started = mgr.speakQuick ? mgr.speakQuick(true) : mgr.canSpeak && mgr.speak();
      if (started) { const r = startTalk(state, cur.id, Date.now(), mgr.parts || 4, AUTO_TALK_CAP);
        if (r.started) { state = r.state; save(); }
        auto = autoEvent(auto, 'at-manager'); lastPaint = ''; paint(); }
      else if (now - autoPhaseAt > 8000) { const r = startTalk(state, cur.id, Date.now(), mgr.parts || 4, AUTO_TALK_CAP);
        if (r.started) { state = r.state; save(); auto = autoEvent(auto, 'at-manager'); } }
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
