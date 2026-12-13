/* Mind Curator World — the shell: Slop New York's HUD furniture adapted for this world
   (mrdoob/slop-newyork, MIT; rebuilt in our own DOM/CSS, no assets of theirs). The bottom mode
   bar (Walk 1 / Drive 2 / Cycle 3 / Fly 4) with its control hints, the top toolbar (time pills,
   teleport, map, sound, clean view) and the street-sign minimap cluster. Pure decisions live in
   js/shell-logic.js; this file owns the DOM and the switching itself. */
import { MODES, HINTS, modeFor, keyMode, canSwitch, roadAt, safeRoadPoint } from './shell-logic.js?v=187';

const ICONS = {
  walk: '<circle cx="13" cy="4.6" r="2.1"/><path d="M13 8v5.2M13 10.2l-3.4 2M13 10.2l3.2 1.6M13 13.2l-3 6.3M13 13.2l3.4 5.6"/>',
  drive: '<path d="M4 16.5v-3.2l2.2-5.1A2 2 0 0 1 8.1 7h7.8a2 2 0 0 1 1.9 1.2L20 13.3v3.2"/><path d="M4 13.3h16M6.5 16.5v2M17.5 16.5v2"/><circle cx="7.6" cy="15.4" r="1.15"/><circle cx="16.4" cy="15.4" r="1.15"/>',
  cycle: '<circle cx="6.4" cy="16.8" r="3.4"/><circle cx="17.6" cy="16.8" r="3.4"/><path d="M6.4 16.8 10 9.4h4.6M10 9.4 8.6 6.6H6.8M14.6 9.4l3 7.4M11.8 16.8 10 9.4"/>',
  fly: '<path d="M2.5 5.2h19M12 5.2v2.6"/><path d="M6.8 13.6a5.4 4.4 0 0 1 10.4 0c0 2-1.6 3.2-3.6 3.2H9.4c-1.6 0-2.6-1.3-2.6-3.2Z"/><path d="M17.2 12.4 21 10.6M21 8.6v4M8.6 16.8 7.4 20M14.6 16.8l1.2 3.2M5.6 20h12.8"/>'
};
const icon = (id) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[id] + '</svg>';

export function createShell(ctx) {
  const { foot, drive, rides, vehicles, ui, flash, roadSD } = ctx;
  const bar = document.createElement('div'); bar.id = 'modebar'; bar.className = 'shell';
  bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'How to travel');
  const hints = document.createElement('div'); hints.id = 'modehints'; hints.className = 'shell';
  const btns = {};
  for (const m of MODES) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.mode = m.id;
    b.innerHTML = icon(m.id) + '<span>' + m.label + '</span><kbd>' + m.key + '</kbd>';
    b.setAttribute('aria-label', m.label + ' (' + m.key + ')');
    b.onclick = () => { go(m.id); b.blur(); };
    bar.appendChild(b); btns[m.id] = b;
  }
  document.body.append(hints, bar);

  const mode = () => modeFor(rides.kind, foot.active);
  let shown = '', shownHints = '', pending = null;   /* pending: brake to a stop, then step out / switch */

  function closeDock() {
    if (drive.docked) drive.undock();
    document.body.classList.remove('docked'); ui.closeDock();
    if (ctx.onState) ctx.onState('driving');
  }
  const indoors = () => foot.active && (foot.inside || foot.mode === 'lift');

  /* ---- Walk: step off / out, braking to a stop first if he is moving ---- */
  function walk() {
    if (rides.active) {
      const r = rides.pos(rides.kind);
      if (rides.kind === 'heli' && r.air) { flash('Land first'); return; }
      if (Math.abs(r.v) > 1.2) { pending = { then: 'walk' }; flash('Stopping…'); return; }
      rides.dismount(foot); return;
    }
    if (!foot.active) {
      if (Math.abs(drive.st.v) > 0.6) { pending = { then: 'walk' }; flash('Stopping…'); return; }
      foot.exit(); return;
    }
    if (foot.mode === 'sat') foot.rise();
  }

  /* ---- Drive: the nearer car, brought to the nearest safe road spot beside him if it is not
     already by him, then he gets in at its door. The car he leaves stays where it stands. ---- */
  function driveMode() {
    if (!foot.active) { if (foot.pass || foot.chauf) flash('Your driver has the wheel'); return; }
    if (rides.active) { if (Math.abs(rides.pos(rides.kind).v) > 1.2) { flash('Slow down first'); return; } rides.dismount(foot); }
    closeDock();
    const other = vehicles.active === 'ceo' ? 'taxi' : 'ceo', op = vehicles.pos(other);
    const dCur = Math.hypot(foot.st.x - drive.st.x, foot.st.z - drive.st.z);
    const dOth = Math.hypot(foot.st.x - op.x, foot.st.z - op.z);
    if (dOth < dCur - 0.5) vehicles.activate(other, drive);
    if (foot.enter()) return;
    const spot = safeRoadPoint(foot.st.x, foot.st.z, roadSD);
    const th = roadAt(spot.x, spot.z).current.road.heading(spot.x, spot.z, foot.st.th);
    drive.teleport(spot.x, spot.z, th); drive.park(true);
    const bx = spot.x + Math.cos(th) * 1.5 + Math.sin(th) * -0.15;
    const bz = spot.z - Math.sin(th) * 1.5 + Math.cos(th) * -0.15;
    foot.teleport(bx, bz, th);
    if (!foot.enter()) flash('The car is beside you');
    else flash(vehicles.active === 'taxi' ? 'The taxi, brought to you' : 'Your car, brought to you');
  }

  /* ---- Cycle: the bicycle, brought beside him; pressing again swaps to the motorcycle ---- */
  function cycleMode() {
    const want = rides.kind === 'bike' ? 'moto' : 'bike';
    if (rides.active) {
      if (Math.abs(rides.pos(rides.kind).v) > 1.2) { flash('Slow down first'); return; }
      rides.dismount(foot);
    } else if (!foot.active) {
      if (Math.abs(drive.st.v) > 0.6) { flash('Slow down first'); return; }
      pending = { then: 'cycle' }; foot.exit(); return;
    }
    closeDock();
    const p = rides.pos(want);
    if (Math.hypot(foot.st.x - p.x, foot.st.z - p.z) > 2.2) {
      const th = foot.st.th, sx = foot.st.x + Math.cos(th) * 1.15, sz = foot.st.z - Math.sin(th) * 1.15;
      rides.place(want, sx, sz, th);
      flash(want === 'moto' ? 'Motorcycle, brought to you' : 'Bicycle, brought to you');
    } else if (want === 'moto') flash('Motorcycle');
    rides.mount(want, foot);
  }

  /* ---- Fly: he goes to the helicopter where it stands (never spawned onto him) and gets in ---- */
  function flyMode() {
    if (rides.kind === 'heli') return;
    if (rides.active) {
      if (Math.abs(rides.pos(rides.kind).v) > 1.2) { flash('Slow down first'); return; }
      rides.dismount(foot);
    } else if (!foot.active) {
      if (Math.abs(drive.st.v) > 0.6) { flash('Slow down first'); return; }
      pending = { then: 'fly' }; foot.exit(); return;
    }
    closeDock();
    const h = rides.pos('heli');
    const bx = h.x + Math.cos(h.th) * 3.4, bz = h.z - Math.sin(h.th) * 3.4;
    foot.teleport(bx, bz, Math.atan2(h.x - bx, h.z - bz), h.y);
    if (rides.mount('heli', foot)) flash('Helicopter · Shift to lift');
  }

  function go(id) {
    if (!document.body.classList.contains('started')) return;
    if (ui.pageOpen()) return;
    const gate = canSwitch(id, { seq: foot.mode === 'seq', lift: foot.mode === 'lift',
      inside: indoors(), air: rides.kind === 'heli' && rides.pos('heli').air });
    if (!gate.ok) { if (gate.reason) flash(gate.reason); return; }
    if (foot.mode === 'sat' && id !== 'walk') { flash('Stand up first'); return; }
    pending = null;
    if (id === 'walk') walk(); else if (id === 'drive') driveMode();
    else if (id === 'cycle') cycleMode(); else flyMode();
  }

  /* the car's horn on B while driving (the bicycle bell / motorcycle horn live in js/rides.js) */
  let hornCtx = null;
  function horn() {
    if (window.MCW && MCW.muted) return;
    try {
      hornCtx = hornCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (hornCtx.state === 'suspended') hornCtx.resume();
      for (const f of [370, 466]) {
        const o = hornCtx.createOscillator(), g = hornCtx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.08, hornCtx.currentTime);
        g.gain.setValueAtTime(0.08, hornCtx.currentTime + 0.3);
        g.gain.exponentialRampToValueAtTime(0.0001, hornCtx.currentTime + 0.4);
        o.connect(g).connect(hornCtx.destination); o.start(); o.stop(hornCtx.currentTime + 0.43);
      }
    } catch (e) {}
  }

  addEventListener('keydown', (e) => {
    if (e.repeat || /INPUT|TEXTAREA/.test(e.target.tagName || '')) return;
    const id = keyMode(e.code);
    if (id) { if (ui.mapOpen()) ui.map(false); go(id); return; }
    if (e.code === 'KeyB' && mode() === 'drive') horn();
  });

  function tick() {
    /* a switch that had to wait: braking, or stepping out of the car first */
    if (pending) {
      if (pending.then === 'walk') {
        if (rides.active) { drive.input.gas = 0; drive.input.brake = 1;
          if (Math.abs(rides.pos(rides.kind).v) <= 1.2) { pending = null; rides.dismount(foot); } }
        else if (!foot.active) {
          if (drive.auto) { drive.auto.gas = 0; drive.auto.steer = 0; drive.auto.brake = 1; }
          else { drive.input.gas = 0; drive.input.brake = 1; }
          if (Math.abs(drive.st.v) <= 0.6) { pending = null; foot.exit(); }
        } else pending = null;
      } else if (foot.active && foot.mode === 'walk') {
        const then = pending.then; pending = null;
        if (then === 'cycle') cycleMode(); else if (then === 'fly') flyMode();
      }
    }
    const m = mode(), inside = indoors();
    if (m !== shown) {
      shown = m;
      for (const k in btns) { btns[k].classList.toggle('on', k === m); btns[k].setAttribute('aria-pressed', k === m ? 'true' : 'false'); }
      document.body.dataset.mode = m;
    }
    for (const k in btns) btns[k].classList.toggle('dim', inside && k !== 'walk');
    const hk = rides.kind === 'moto' ? 'moto' : m;
    if (hk !== shownHints) {
      shownHints = hk;
      hints.innerHTML = HINTS[hk].map(([k, v]) => '<span><kbd>' + k + '</kbd>' + v + '</span>').join('');
    }
  }
  return { tick, go, get mode() { return mode(); } };
}
