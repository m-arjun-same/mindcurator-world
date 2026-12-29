/* Mind Curator World — the shell: Slop New York's HUD furniture adapted for this world
   (mrdoob/slop-newyork, MIT; rebuilt in our own DOM/CSS, no assets of theirs). The bottom mode
   bar (Walk 1 / Drive 2 / Cycle 3 / Fly 4) with its control hints, the top toolbar (time pills,
   teleport, map, sound, clean view) and the street-sign minimap cluster. Pure decisions live in
   js/shell-logic.js; this file owns the DOM and the switching itself. */
import { MODES, HINTS, modeFor, keyMode, canSwitch, roadAt, safeRoadPoint, TIMES, nearestTime,
  destinations, nearestPlace, zoomSpan, readMuted, writeMuted, toggleClean, HOME, PAD, NATURE_POINTS } from './shell-logic.js?v=221roadclear1';

const ICONS = {
  walk: '<circle cx="13" cy="4.6" r="2.1"/><path d="M13 8v5.2M13 10.2l-3.4 2M13 10.2l3.2 1.6M13 13.2l-3 6.3M13 13.2l3.4 5.6"/>',
  drive: '<path d="M4 16.5v-3.2l2.2-5.1A2 2 0 0 1 8.1 7h7.8a2 2 0 0 1 1.9 1.2L20 13.3v3.2"/><path d="M4 13.3h16M6.5 16.5v2M17.5 16.5v2"/><circle cx="7.6" cy="15.4" r="1.15"/><circle cx="16.4" cy="15.4" r="1.15"/>',
  cycle: '<circle cx="6.4" cy="16.8" r="3.4"/><circle cx="17.6" cy="16.8" r="3.4"/><path d="M6.4 16.8 10 9.4h4.6M10 9.4 8.6 6.6H6.8M14.6 9.4l3 7.4M11.8 16.8 10 9.4"/>',
  fly: '<path d="M2.5 5.2h19M12 5.2v2.6"/><path d="M6.8 13.6a5.4 4.4 0 0 1 10.4 0c0 2-1.6 3.2-3.6 3.2H9.4c-1.6 0-2.6-1.3-2.6-3.2Z"/><path d="M17.2 12.4 21 10.6M21 8.6v4M8.6 16.8 7.4 20M14.6 16.8l1.2 3.2M5.6 20h12.8"/>'
};
Object.assign(ICONS, {
  golden: '<path d="M6 17a6 6 0 0 1 12 0"/><path d="M12 5.5V3M5.6 8.6 4 7M18.4 8.6 20 7M3 17h18M5.5 20.5h13"/>',
  midday: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7"/>',
  blue: '<path d="M19.5 15.5A8 8 0 1 1 8.5 4.5a6.6 6.6 0 0 0 11 11Z"/><path d="M17.5 4.5l.6 1.7 1.7.6-1.7.6-.6 1.7-.6-1.7-1.7-.6 1.7-.6Z"/>',
  night: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-10.4A6.5 6.5 0 0 1 12 4a6.5 6.5 0 0 1 6.5 6.6C18.5 15.4 12 21 12 21Z"/><circle cx="12" cy="10.6" r="2.3"/>',
  chev: '<path d="m7 10 5 5 5-5"/>',
  map: '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4ZM9 4v14M15 6v14"/>',
  sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z"/><path d="M15.5 9.2a4.2 4.2 0 0 1 0 5.6M18.2 6.8a7.6 7.6 0 0 1 0 10.4"/>',
  soundOff: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z"/><path d="m15.5 9.5 5 5M20.5 9.5l-5 5"/>',
  drone: '<circle cx="12" cy="12" r="2.6"/><path d="M9.8 10.2 5 5.4M14.2 10.2l4.8-4.8M9.8 13.8 5 18.6M14.2 13.8l4.8 4.8"/><circle cx="4.4" cy="4.4" r="2.2"/><circle cx="19.6" cy="4.4" r="2.2"/><circle cx="4.4" cy="19.6" r="2.2"/><circle cx="19.6" cy="19.6" r="2.2"/>',
  eye: '<path d="M2.8 12S6 5.8 12 5.8 21.2 12 21.2 12 18 18.2 12 18.2 2.8 12 2.8 12Z"/><circle cx="12" cy="12" r="3"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'
});
const icon = (id) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[id] + '</svg>';

export function createShell(ctx) {
  const { foot, drive, rides, vehicles, ui, flash, roadSD, day, SITE, places, solids, drone } = ctx;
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
    if (e.code === 'KeyN' && document.body.classList.contains('started')) setMuted(!muted);
    /* H is clean view, except for the Client, whose H is a handshake (js/client/pad.js): his eye button still works */
    if (e.code === 'KeyH' && document.body.classList.contains('started') && !(ctx.isClient && ctx.isClient())) setClean(!cleanState.clean);
    if (e.code === 'Escape' && !menu.hidden) toggleMenu(false);
  });

  /* ================= the top toolbar: time pills, teleport, map, sound, clean view ================= */
  const dests = destinations(SITE.STOPS);
  const tool = document.createElement('div'); tool.id = 'toolbar'; tool.className = 'shell';
  tool.setAttribute('role', 'toolbar'); tool.setAttribute('aria-label', 'Time, teleport, map, sound and view');
  const timeBtns = {};
  for (const t of TIMES) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tpill'; b.dataset.time = t.id;
    b.innerHTML = icon(t.id) + '<span>' + t.label + '</span>';
    b.setAttribute('aria-label', t.label);
    b.onclick = () => { day.set(t.hour); if (ctx.resume) ctx.resume.save(); flash(t.label + ' \u00b7 ' + day.time); b.blur(); };
    tool.appendChild(b); timeBtns[t.id] = b;
  }
  const divider = document.createElement('i'); divider.className = 'tdiv'; tool.appendChild(divider);
  const mkTool = (html, label, fn) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tbtn'; b.innerHTML = html;
    b.setAttribute('aria-label', label); b.title = label;
    b.onclick = () => { fn(); b.blur(); }; tool.appendChild(b); return b;
  };
  const tpBtn = mkTool(icon('pin') + icon('chev'), 'Teleport', () => toggleMenu());
  tpBtn.classList.add('tp');
  mkTool(icon('map') + '<kbd>M</kbd>', 'Map (M)', () => { if (ctx.mapToggle) ctx.mapToggle(); });
  if (drone) mkTool(icon('drone') + '<span>Drone</span><kbd>G</kbd>', 'Drone view (G)', () => drone.toggle());
  let muted = readMuted(window.localStorage);
  window.MCW = window.MCW || {}; MCW.muted = muted;
  const soundBtn = mkTool('', 'Sound (N)', () => setMuted(!muted));
  function paintSound() {
    soundBtn.innerHTML = icon(muted ? 'soundOff' : 'sound') + '<kbd>N</kbd>';
    soundBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
  }
  function setMuted(on) {
    muted = writeMuted(window.localStorage, on); MCW.muted = muted; paintSound();
    if (muted) { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} }
    flash(muted ? 'Sound off' : 'Sound on');
  }
  paintSound();
  let cleanState = { clean: false };
  const eyeBtn = mkTool(icon('eye') + '<kbd>H</kbd>', 'Clean view (H)', () => setClean(!cleanState.clean));
  const cleanEye = document.createElement('button');
  cleanEye.id = 'cleaneye'; cleanEye.type = 'button'; cleanEye.innerHTML = icon('eye');
  cleanEye.setAttribute('aria-label', 'Show the controls again');
  cleanEye.onclick = () => { setClean(false); cleanEye.blur(); };
  function setClean(on) {
    cleanState = toggleClean({ clean: !on });
    document.body.classList.toggle('clean', cleanState.clean);
    eyeBtn.setAttribute('aria-pressed', cleanState.clean ? 'true' : 'false');
  }
  /* fullscreen, landscape on a phone (v193): ask for fullscreen, then lock sideways where the
     browser allows it; where it does not (iPhone Safari has no element fullscreen), say what to do */
  const fullBtn = mkTool(icon('full'), 'Fullscreen, landscape on mobile', async () => {
    try {
      if (document.fullscreenElement) { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); await document.exitFullscreen(); return; }
      const el = document.documentElement;
      if (!el.requestFullscreen) { flash('Turn your phone sideways for landscape'); return; }
      await el.requestFullscreen({ navigationUI: 'hide' }).catch(() => el.requestFullscreen());
      if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape').catch(() => flash('Fullscreen on — turn your phone sideways'));
    } catch (e) { flash('Turn your phone sideways for landscape'); }
  });
  fullBtn.classList.add('fullbtn');
  document.addEventListener('fullscreenchange', () => fullBtn.setAttribute('aria-pressed', document.fullscreenElement ? 'true' : 'false'));
  document.body.append(tool, cleanEye);

  /* ---- teleport: menu, and the move itself (his mode comes with him) ---- */
  const menu = document.createElement('div'); menu.id = 'tpmenu'; menu.className = 'shell'; menu.hidden = true;
  for (const d of dests) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = d.name;
    b.onclick = () => { toggleMenu(false); teleport(d); b.blur(); };
    menu.appendChild(b);
  }
  document.body.appendChild(menu);
  function toggleMenu(force) {
    const open = force != null ? force : menu.hidden;
    menu.hidden = !open;
    tpBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  addEventListener('pointerdown', (e) => {
    if (!menu.hidden && !menu.contains(e.target) && !tpBtn.contains(e.target)) toggleMenu(false);
  });
  function teleport(d) {
    if (!document.body.classList.contains('started')) return;
    if (foot.active && !rides.active && foot.mode !== 'walk') { flash(foot.mode === 'sat' ? 'Stand up first' : 'One moment'); return; }
    pending = null; closeDock(); toggleMenu(false);
    if (ui.mapOpen()) ui.map(false);
    const m = mode();
    if (m === 'fly') {
      if (d.id === 'helipad') rides.moveActive(PAD.x, PAD.z, Math.PI * 0.75, PAD.y, false);
      else rides.moveActive(d.car.x, d.car.z, d.car.th, 34, true);
    } else if (m === 'cycle') {
      rides.moveActive(d.foot.x + Math.cos(d.foot.th) * 0.4, d.foot.z - Math.sin(d.foot.th) * 0.4, d.foot.th);
    } else if (m === 'drive') {
      drive.teleport(d.car.x, d.car.z, d.car.th);
      if (!foot.pass && !foot.chauf) drive.park(false);
    } else {
      foot.teleport(d.foot.x, d.foot.z, d.foot.th);
    }
    if (d.kind === 'stop') drive.setTarget(d.index);
    flash('At ' + d.name);
  }
  /* a point tapped on the full map (Shift-click): land on safe ground there, mode preserved */
  function teleportPoint(p) {
    if (!p) return;
    if (foot.active && !rides.active && foot.mode !== 'walk') { flash('One moment'); return; }
    pending = null; closeDock();
    const m = mode();
    if (m === 'fly') { rides.moveActive(p.x, p.z, rides.pos('heli').th, 34, true); }
    else if (m === 'drive') {
      const spot = safeRoadPoint(p.x, p.z, roadSD);
      drive.teleport(spot.x, spot.z, roadAt(spot.x, spot.z).current.road.heading(spot.x, spot.z, drive.st.th));
      if (!foot.pass && !foot.chauf) drive.park(false);
    } else if (m === 'cycle') {
      const spot = solids.blocked(p.x, p.z, 0.4) ? safeRoadPoint(p.x, p.z, roadSD) : p;
      rides.moveActive(spot.x, spot.z, foot.st.th);
    } else {
      const spot = (places.solid(p.x, 1, p.z) || solids.blocked(p.x, p.z, 0.35)) ? safeRoadPoint(p.x, p.z, roadSD) : p;
      foot.teleport(spot.x, spot.z, foot.st.th);
    }
    flash('There you are');
  }
  /* taps on the full map: a place teleports, Shift-click anywhere safe teleports, else close */
  function mapTap(e) {
    const k = ui.mapPick(e);
    if (k >= 0) { teleport(dests[k]); return; }
    if (e.shiftKey) { const p = ui.mapPoint(e); ui.map(false); teleportPoint(p); return; }
    ui.map(false);
  }
  /* search on the full map */
  const mapEl = document.getElementById('map');
  if (mapEl) {
    const ui2 = document.createElement('div'); ui2.id = 'mapui';
    ui2.innerHTML = '<input type="search" placeholder="Search a place" aria-label="Search a place"><div class="hits"></div>';
    const input = ui2.querySelector('input'), hits = ui2.querySelector('.hits');
    const paint = () => {
      const q = input.value.trim().toLowerCase(); hits.innerHTML = '';
      for (const d of dests) {
        if (q && !d.name.toLowerCase().includes(q)) continue;
        const b = document.createElement('button'); b.type = 'button'; b.textContent = d.name;
        b.onclick = (ev) => { ev.stopPropagation(); teleport(d); };
        hits.appendChild(b);
      }
    };
    input.addEventListener('input', paint);
    input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.code === 'Escape') { input.blur(); ui.map(false); } });
    ui2.addEventListener('click', (e) => e.stopPropagation());
    paint(); mapEl.appendChild(ui2);
    const cap = mapEl.querySelector('p');
    if (cap) cap.textContent = 'Map \u00b7 tap a place to teleport \u00b7 Shift-click anywhere safe \u00b7 M or Esc to close';
  }

  /* ================= the minimap cluster: where he is, the street signs, the radar ================= */
  const cluster = document.createElement('div'); cluster.id = 'mapcluster'; cluster.className = 'shell';
  const whereEl = document.createElement('p'); whereEl.id = 'whereami';
  const signsEl = document.createElement('div'); signsEl.id = 'signs';
  const signA = document.createElement('span'), signB = document.createElement('span');
  signsEl.append(signA, signB);
  const miniWrap = document.createElement('div'); miniWrap.id = 'miniwrap';
  const mChip = document.createElement('span'); mChip.id = 'mchip'; mChip.textContent = 'M';
  const miniBtn = document.getElementById('minib');
  if (miniBtn) { miniWrap.append(miniBtn, mChip); }
  cluster.append(whereEl, signsEl, miniWrap);
  document.body.appendChild(cluster);
  const placePoints = SITE.STOPS.map((s) => ({ name: s.name, x: (s.lm || SITE.STUDIO).x, z: (s.lm || SITE.STUDIO).z }))
    .concat([{ name: 'Home', x: HOME.x, z: HOME.z }, { name: 'Helipad', x: PAD.x, z: PAD.z }], NATURE_POINTS);
  let clusterAt = 0, whereShown = '', signsShown = '';
  function paintCluster(now) {
    if (now - clusterAt < 240) return; clusterAt = now;
    const p = foot.active ? foot.st : drive.st;
    let where = '';
    if (foot.active && foot.inside && foot.where) {
      where = foot.where + (foot.st.y > 2.4 ? ' \u00b7 Level ' + Math.max(2, Math.round(foot.st.y / 3.4) + 1) : '');
    } else {
      const near = nearestPlace(placePoints, p.x, p.z, 58);
      where = near ? near.place.name : Math.hypot(p.x, p.z) < 27 ? 'Roundabout' : roadAt(p.x, p.z).current.name;
    }
    if (where !== whereShown) { whereShown = where; whereEl.textContent = where.toUpperCase(); }
    const r = roadAt(p.x, p.z), key = r.current.name + '|' + (r.cross ? r.cross.name : '');
    if (key !== signsShown) {
      signsShown = key;
      signA.textContent = r.current.name;
      signB.textContent = r.cross ? r.cross.name : '';
      signB.style.display = r.cross ? '' : 'none';
    }
  }
  function span() {
    const v = rides.active ? rides.speed : foot.active ? Math.abs(foot.st.v) * 3.6 : drive.speed;
    return zoomSpan(mode(), v);
  }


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
    const tNow = nearestTime(day.hour).id;
    if (tNow !== tick._t) { tick._t = tNow;
      for (const k in timeBtns) { timeBtns[k].classList.toggle('on', k === tNow); timeBtns[k].setAttribute('aria-pressed', k === tNow ? 'true' : 'false'); } }
    paintCluster(performance.now());
    const hk = rides.kind === 'moto' ? 'moto' : m;
    if (hk !== shownHints) {
      shownHints = hk;
      hints.innerHTML = HINTS[hk].map(([k, v]) => '<span><kbd>' + k + '</kbd>' + v + '</span>').join('');
    }
  }
  return { tick, go, teleport, mapTap, span, setMuted, setClean, get mode() { return mode(); }, get muted() { return muted; }, get clean() { return cleanState.clean; } };
}
