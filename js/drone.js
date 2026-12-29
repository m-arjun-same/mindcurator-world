/* v217 drone view (Jai: see all work easily): Drone button / G, Whole World
   overview, dropdown of every place, prev/next fly-to, drag orbit, wheel/pinch
   zoom, WASD pan, Q/E down/up, Shift fast, touch joystick + up/down buttons.
   The player never moves while droning: Esc/button exit returns exactly to
   the previous mode/position. Pure state lives in js/drone-logic.js. */
import { dronePlaces, createDroneState, droneEnter, droneExit, droneFlyTo,
  droneNext, dronePrev, droneStep, droneCameraPos } from './drone-logic.js?v=221roadclear1';

export function createDrone(ctx) {
  const { camera, canvas, stops, flash } = ctx;
  const st = createDroneState(dronePlaces(stops, { aspect: innerWidth / innerHeight }));
  const keys = {};
  let joy = { x: 0, y: 0 }, touchUp = 0;

  const bar = document.createElement('div'); bar.id = 'dronebar'; bar.className = 'shell'; bar.hidden = true;
  bar.innerHTML = '<button type="button" data-a="prev" aria-label="Previous place">&#8249;</button>' +
    '<select aria-label="Drone place"></select>' +
    '<button type="button" data-a="next" aria-label="Next place">&#8250;</button>' +
    '<span class="dhint">Drag orbit &middot; WASD pan &middot; Q/E down/up &middot; Shift fast</span>' +
    '<button type="button" data-a="exit" class="dexit">Exit drone (Esc)</button>';
  const sel = bar.querySelector('select');
  st.places.forEach((p, i) => { const o = document.createElement('option'); o.value = i; o.textContent = p.name; sel.appendChild(o); });
  document.body.appendChild(bar);

  const touch = document.createElement('div'); touch.id = 'dronetouch'; touch.hidden = true;
  touch.innerHTML = '<div class="djoy"><i></i></div><div class="dupdn">' +
    '<button type="button" data-u="1" aria-label="Drone up">Up</button>' +
    '<button type="button" data-u="-1" aria-label="Drone down">Down</button></div>';
  document.body.appendChild(touch);
  const joyEl = touch.querySelector('.djoy'), knob = touch.querySelector('.djoy i');
  joyEl.addEventListener('pointerdown', (e) => { joyEl.setPointerCapture(e.pointerId); moveJoy(e); e.preventDefault(); });
  joyEl.addEventListener('pointermove', (e) => { if (e.buttons) moveJoy(e); });
  const endJoy = () => { joy = { x: 0, y: 0 }; knob.style.transform = 'translate(-50%,-50%)'; };
  joyEl.addEventListener('pointerup', endJoy); joyEl.addEventListener('pointercancel', endJoy);
  function moveJoy(e) {
    const r = joyEl.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    joy = { x: dx, y: dy };
    knob.style.transform = 'translate(calc(-50% + ' + dx * 26 + 'px), calc(-50% + ' + dy * 26 + 'px))';
  }
  touch.querySelectorAll('[data-u]').forEach((b) => {
    const v = +b.dataset.u;
    b.addEventListener('pointerdown', (e) => { touchUp = v; b.setPointerCapture(e.pointerId); e.preventDefault(); });
    const off = () => { if (touchUp === v) touchUp = 0; };
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off);
  });

  function paint() {
    bar.hidden = !st.active;
    touch.hidden = !st.active || !matchMedia('(pointer: coarse)').matches;
    document.body.classList.toggle('droning', st.active);
    if (st.active) sel.value = String(st.index);
  }
  function enter() {
    if (!document.body.classList.contains('started')) return;
    st.places = dronePlaces(stops, { aspect: innerWidth / innerHeight });
    droneEnter(st, 0); paint(); flash('Drone · Whole World');
  }
  function exit() { if (!st.active) return; droneExit(st); paint(); flash('Drone off'); }
  const toggle = () => (st.active ? exit() : enter());
  bar.addEventListener('click', (e) => {
    const a = e.target.dataset && e.target.dataset.a; if (!a) return;
    if (a === 'prev') dronePrev(st); else if (a === 'next') droneNext(st); else exit();
    paint(); e.target.blur();
  });
  sel.addEventListener('change', () => { droneFlyTo(st, +sel.value); paint(); sel.blur(); });
  /* hotkeys never leak out of the dropdown */
  sel.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.code === 'Escape') { sel.blur(); exit(); } });

  addEventListener('keydown', (e) => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) return;
    if (e.code === 'KeyG' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); toggle(); return; }
    if (!st.active) return;
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); exit(); return; }
    if (/^(Key[WASDQE]|ShiftLeft|ShiftRight|Arrow)/.test(e.code)) {
      keys[e.code] = 1; e.preventDefault(); e.stopImmediatePropagation();
    }
  }, true);
  addEventListener('keyup', (e) => {
    if (keys[e.code]) { keys[e.code] = 0; if (st.active) e.stopImmediatePropagation(); }
  }, true);

  /* drag orbit + pinch zoom on the canvas while droning */
  const ptrs = new Map(); let pinchD = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (!st.active) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinchD = Math.hypot(a.x - b.x, a.y - b.y); }
    e.preventDefault(); e.stopPropagation();
  }, true);
  canvas.addEventListener('pointermove', (e) => {
    if (!st.active || !ptrs.has(e.pointerId)) return;
    const p = ptrs.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchD > 0 && d > 0) droneStep(st, 0, { zoom: pinchD / d });
      pinchD = d;
    } else droneStep(st, 0, { dyaw: -dx * 0.005, dpitch: dy * 0.004 });
    e.preventDefault(); e.stopPropagation();
  }, true);
  const ptrEnd = (e) => { ptrs.delete(e.pointerId); pinchD = 0; };
  canvas.addEventListener('pointerup', ptrEnd, true);
  canvas.addEventListener('pointercancel', ptrEnd, true);
  canvas.addEventListener('wheel', (e) => {
    if (!st.active) return;
    droneStep(st, 0, { zoom: Math.exp(e.deltaY * 0.0012) });
    e.preventDefault(); e.stopPropagation();
  }, { passive: false, capture: true });

  function tick(dt) {
    if (!st.active) return false;
    const mx = ((keys.KeyD || keys.ArrowRight) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft) ? 1 : 0) + joy.x;
    const my = ((keys.KeyW || keys.ArrowUp) ? 1 : 0) - ((keys.KeyS || keys.ArrowDown) ? 1 : 0) - joy.y;
    const up = (keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0) + touchUp;
    droneStep(st, dt, { mx, my, up, fast: !!(keys.ShiftLeft || keys.ShiftRight) });
    const p = droneCameraPos(st);
    camera.position.set(p.x, p.y, p.z);
    camera.lookAt(p.tx, p.ty, p.tz);
    if (+sel.value !== st.index) sel.value = String(st.index);
    return true;
  }
  return { tick, toggle, enter, exit, get active() { return st.active; }, state: st };
}
