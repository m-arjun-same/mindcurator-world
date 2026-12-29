/* Mind Curator World — the guided journey: a game-like objective that walks a
   visitor through every building one by one, in studio process order.
   Objective card (step, place, what to do, distance), an in-world beacon over
   the next place, progress kept in this browser. It only guides: free roam,
   teleport and the mode bar keep working, arriving by any means counts. */
import * as THREE from 'three';
import { TOUR_STEPS, cleanDone, currentStep, currentIndex, arrive, isComplete } from './tour-logic.js?v=228open2';

const KEY = 'mcw-tour-v1';
export function createTour(env, stops, onAdvance) {
  let done = [];
  try { done = cleanDone(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { done = []; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) {} };

  /* objective card */
  const card = document.createElement('section');
  card.id = 'tour'; card.setAttribute('aria-live', 'polite');
  card.innerHTML = '<p class="tr-k"></p><h2 class="tr-name"></h2><p class="tr-task"></p>' +
    '<p class="tr-meta"><span class="tr-dist"></span><button class="tr-restart" type="button">Restart journey</button></p>' +
    '<div class="tr-bar"><i></i></div>';
  document.body.appendChild(card);
  const el = (c) => card.querySelector(c);
  el('.tr-restart').onclick = () => { done = []; save(); paint(); place(); if (onAdvance) onAdvance(null, true); };

  /* in-world beacon: a soft yellow pillar of light + bouncing ring over the
     next place, visible across the city, never blocking the view up close */
  const beacon = new THREE.Group();
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 3.6, 42, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xf5c518, transparent: true, opacity: 0.16,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  pillar.position.y = 21;
  const arrow = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.22, 12, 40), new THREE.MeshBasicMaterial({ color: 0xf5c518, transparent: true, opacity: 0.92, depthWrite: false }));
  arrow.rotation.x = Math.PI / 2; arrow.position.y = 15;
  /* v227 ROOT CAUSE of "not opening": the v224 cone-arrow removal deleted this
     ring's definition but left beacon.add(..., ring) + ring.scale in tick, so
     createTour threw ReferenceError on every boot -> page fallback, Enter
     World looped. Ring restored (flat ring, no cone). */
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.6, 5.6, 40),
    new THREE.MeshBasicMaterial({ color: 0xf5c518, transparent: true, opacity: 0.75,
      side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.25;
  beacon.add(pillar, arrow, ring); beacon.renderOrder = 20;
  env.scene.add(beacon);

  const stopFor = (step) => stops.find((s) => s.id === step.id) || null;
  function place() {
    const cur = currentStep(done), stop = cur && stopFor(cur);
    beacon.visible = !!stop;
    if (stop) beacon.position.set(stop.x, 0, stop.z);
  }
  let lastPaint = '';
  function paint(dist) {
    const cur = currentStep(done), n = done.length;
    const key = n + ':' + (dist == null ? '' : Math.round(dist / 5));
    if (key === lastPaint) return; lastPaint = key;
    card.classList.toggle('done', !cur);
    el('.tr-k').textContent = cur ? 'Your journey · Step ' + (n + 1) + ' of ' + TOUR_STEPS.length
      : 'Your journey · Complete';
    el('.tr-name').textContent = cur ? 'Go to ' + cur.name : 'All 13 places visited';
    el('.tr-task').textContent = cur ? cur.task
      : 'You have seen the whole road, Studio to Contact. Free roam, or restart the journey.';
    el('.tr-dist').textContent = cur && dist != null
      ? (dist < 18 ? 'You are here — step inside' : Math.round(dist) + ' m away · follow the yellow beacon') : '';
    el('.tr-bar i').style.width = (n / TOUR_STEPS.length * 100) + '%';
    el('.tr-restart').style.display = n ? '' : 'none';
  }
  paint(); place();

  let checkAt = 0;
  return {
    get done() { return done.slice(); },
    get index() { return currentIndex(done); },
    get complete() { return isComplete(done); },
    /* called each frame with the player's position and the place he is in */
    tick(now, pos, whereName) {
      const cur = currentStep(done);
      if (!cur) { beacon.visible = false; return; }
      const stop = stopFor(cur); if (!stop) return;
      arrow.position.y = 15 + Math.sin(now / 380) * 1.1;
      arrow.rotation.y = now / 900;
      ring.scale.setScalar(1 + 0.12 * Math.sin(now / 380));
      const dist = Math.hypot(pos.x - stop.x, pos.z - stop.z);
      paint(dist);
      if (now - checkAt < 250) return; checkAt = now;
      const lmDist = stop.lm ? Math.hypot(pos.x - stop.lm.x, pos.z - stop.lm.z) : 1e9;
      if (dist < 16 || lmDist < 30 || whereName === cur.name) {
        const r = arrive(done, cur.id);
        if (r.advanced) { done = r.done; save(); lastPaint = ''; paint(); place();
          if (onAdvance) onAdvance(cur, false, r.complete); }
      }
    },
  };
}
