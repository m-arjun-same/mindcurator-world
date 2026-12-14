/* Mind Curator World — the guided journey: a game-like objective that walks a
   visitor through every building one by one, in studio process order.
   Strict gates per building (Jai, 2026-12-14): go to it, go INTO it, speak
   with its manager — only then does the next building open. Arriving alone
   completes nothing. Objective card shows the current gate; the beacon
   points at the building, then its door, then the manager. Progress (step
   and gate) is kept in this browser. Free roam, teleport and the mode bar
   keep working; they just do not advance the journey out of order. */
import * as THREE from 'three';
import { TOUR_STEPS, cleanState, currentStep, currentIndex, gate, isComplete } from './tour-logic.js?v=208';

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
    '<div class="tr-bar"><i></i></div>';
  document.body.appendChild(card);
  const el = (c) => card.querySelector(c);
  el('.tr-restart').onclick = () => { state = { done: [], stage: 'go' }; save(); lastPaint = ''; paint(); place();
    if (onAdvance) onAdvance(null, true); };
  /* speak with the manager: starts his tour / walk-round / dialogue.
     Enabled only inside, near him; the gate opens when it completes. */
  el('.tr-speak').onclick = () => { const m = hooks && hooks.manager && hooks.manager();
    if (m && m.canSpeak && m.speak()) { lastPaint = ''; paint(); } };

  /* in-world beacon: a soft yellow pillar of light + bouncing arrow over the
     current target, visible across the city, never blocking the view up close */
  const beacon = new THREE.Group();
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 3.6, 42, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xf5c518, transparent: true, opacity: 0.16,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  pillar.position.y = 21;
  const arrow = new THREE.Mesh(
    new THREE.ConeGeometry(2.2, 4.6, 4),
    new THREE.MeshBasicMaterial({ color: 0xf5c518, transparent: true, opacity: 0.92, depthWrite: false }));
  arrow.rotation.x = Math.PI; arrow.position.y = 15;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.6, 5.6, 40),
    new THREE.MeshBasicMaterial({ color: 0xf5c518, transparent: true, opacity: 0.75,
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
  let lastPaint = '', mgrName = '', mgrCan = false, mgrBusy = false, insideNow = false;
  function paint(dist) {
    const cur = currentStep(state), n = state.done.length, stage = state.stage;
    const key = [n, stage, mgrName, mgrCan, mgrBusy, insideNow,
      dist == null ? '' : Math.round(dist / 5)].join(':');
    if (key === lastPaint) return; lastPaint = key;
    card.classList.toggle('done', !cur);
    el('.tr-k').textContent = cur ? 'Your journey · Step ' + (n + 1) + ' of ' + TOUR_STEPS.length
      : 'Your journey · Complete';
    el('.tr-name').textContent = !cur ? 'All 13 places visited'
      : stage === 'go' ? 'Go to ' + cur.name
      : stage === 'enter' ? 'Go inside ' + cur.name
      : 'Speak with the manager' + (mgrName ? ' · ' + mgrName : '');
    el('.tr-task').textContent = !cur
      ? 'You have seen the whole road, Studio to Contact. Free roam, or restart the journey.'
      : stage === 'go' ? cur.task
      : stage === 'enter' ? 'You are at ' + cur.name + '. Go in through the door and look around properly — the next step opens only after you have been inside and spoken with the manager.'
      : insideNow
        ? 'Find ' + (mgrName || 'the manager') + ' by the door and speak with ' + (mgrName ? 'them' : 'him') +
          ' — take the tour. Then ' + (TOUR_STEPS[n + 1] ? TOUR_STEPS[n + 1].name : 'the finish') + ' opens.'
        : 'Go back inside ' + cur.name + ' and speak with the manager — the next step opens only after that.';
    el('.tr-dist').textContent = cur && dist != null
      ? (dist < 4 ? 'Right here' : Math.round(dist) + ' m · follow the yellow beacon') : '';
    const btn = el('.tr-speak');
    btn.style.display = cur && stage === 'speak' ? '' : 'none';
    btn.disabled = !mgrCan || mgrBusy;
    btn.textContent = mgrBusy ? 'Speaking with ' + (mgrName || 'the manager') + '…'
      : mgrCan ? 'Speak with ' + (mgrName || 'the manager')
      : 'Go to ' + (mgrName || 'the manager') + ' to speak';
    el('.tr-bar i').style.width = ((n + (cur ? { go: 0, enter: 1 / 3, speak: 2 / 3 }[stage] : 0)) / TOUR_STEPS.length * 100) + '%';
    el('.tr-restart').style.display = n || stage !== 'go' ? '' : 'none';
  }
  paint(); place();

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
    /* called each frame: player position, the place he is in, whether he is
       truly inside it (under a roof), and its manager (js/npc/life.js) */
    tick(now, pos, whereName, inside, mgr) {
      const cur = currentStep(state);
      if (!cur) { beacon.visible = false; paint(); return; }
      const stop = stopFor(cur); if (!stop) return;
      arrow.position.y = 15 + Math.sin(now / 380) * 1.1;
      arrow.rotation.y = now / 900;
      ring.scale.setScalar(1 + 0.12 * Math.sin(now / 380));
      insideNow = !!inside && whereName === cur.name;
      mgrName = mgr && mgr.id === cur.id ? mgr.name : '';
      mgrCan = !!(mgr && mgr.id === cur.id && mgr.canSpeak);
      mgrBusy = !!(mgr && mgr.id === cur.id && mgr.busy);
      place(mgr);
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
      /* gate 3: spoke with this building's manager, interaction completed,
         while inside it — only then the next building opens */
      if (state.stage === 'speak' && insideNow && mgr && mgr.id === cur.id && mgr.spoke) apply('speak', cur);
    },
  };
}
