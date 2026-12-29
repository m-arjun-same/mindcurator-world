/* DRONE VIEW — whole-world aerial camera (Jai, 2026-12-26).
   G or Drone button toggles. Drag orbit, wheel/pinch zoom, WASD/arrows fly,
   Q/E down/up, Shift fast. Smooth exponential follow (camera_systems skill).
   Works CEO + Client, walk/drive/ride; player stays where he is. */
export function createDrone(env, getPos, flash, dests = []) {
  const d = { on: false, x: 0, y: 60, z: 0, tx: 0, ty: 8, tz: 0, yaw: .7, pitch: .72, dist: 95, keys: {} };
  const btn = document.createElement('button');
  btn.id = 'dronebtn'; btn.type = 'button'; btn.textContent = 'Drone';
  btn.setAttribute('aria-label', 'Drone view (G)');
  btn.style.cssText = 'position:fixed;top:64px;right:14px;z-index:60;padding:9px 16px;border:0;border-radius:999px;background:#fff;color:#14161a;font:700 14px Helvetica,Arial,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.18);cursor:pointer';
  const panel = document.createElement('div');
  panel.id = 'dronepanel';
  panel.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:60;display:none;gap:8px;align-items:center;background:rgba(255,255,255,.94);color:#14161a;border-radius:999px;padding:8px 14px;font:600 13px Helvetica,Arial,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.18)';
  panel.innerHTML = '<span>DRONE</span><select id="dronesel" style="border:0;border-radius:999px;padding:6px 10px;font:700 13px Helvetica,Arial,sans-serif;max-width:150px"><option value="-1">Whole World</option>' + dests.map((q, i) => '<option value="' + i + '">' + q.name + '</option>').join('') + '</select><button data-a="prev">‹ Building</button><button data-a="next">Building ›</button><button data-a="down">Down</button><button data-a="up">Up</button><button data-a="out">−</button><button data-a="in">+</button><button data-a="exit">Exit</button>';
  let selIdx = -1;
  const goTo = (i) => { selIdx = i; const sel = panel.querySelector('#dronesel'); if (sel) sel.value = String(i);
    if (i < 0) { d.tx = 0; d.tz = 20; d.ty = 0; d.dist = 720; d.pitch = 1.05; flash('Drone · Whole World'); }
    else { const q = dests[i], f = q.foot || q.car; d.tx = f.x; d.tz = f.z; d.ty = 10; d.dist = 85; d.pitch = .68; if (q.name==='CEO Building') { d.tx=-112; d.tz=-78; d.ty=42; d.dist=390; d.pitch=.55; } else if (q.name==='Stadium') { d.dist=340; } /* v282 no roof clip */ flash('Drone · ' + q.name); } };
  panel.querySelector('#dronesel').onchange = (e) => { goTo(+e.target.value); e.target.blur(); };
  panel.querySelectorAll('button').forEach(b => b.style.cssText = 'border:0;border-radius:999px;padding:6px 12px;background:#f26a1b;color:#fff;font:700 13px Helvetica,Arial,sans-serif;cursor:pointer');
  document.body.append(btn, panel);
  const setOn = (on) => { d.on = on; panel.style.display = on ? 'flex' : 'none'; document.body.classList.toggle('drone', on); /* v289: car controls hide in drone view */
    btn.style.background = on ? '#f26a1b' : '#fff'; btn.style.color = on ? '#fff' : '#14161a';
    if (on) { const p = getPos(); d.tx = p.x; d.tz = p.z; d.ty = 6; d.dist = 95; d.pitch = .72;
      d.x = d.tx + Math.sin(d.yaw) * Math.cos(d.pitch) * d.dist;
      d.z = d.tz + Math.cos(d.yaw) * Math.cos(d.pitch) * d.dist;
      d.y = d.ty + Math.sin(d.pitch) * d.dist; }
    flash(on ? 'Drone view · drag orbit · WASD fly · Q/E down/up · G exit' : 'Drone off'); };
  btn.onclick = () => { setOn(!d.on); btn.blur(); };
  panel.addEventListener('click', e => { const a = e.target.dataset && e.target.dataset.a; if (!a) return;
    if (a === 'exit') setOn(false); if (a === 'up') d.ty = Math.min(160, d.ty + 12); if (a === 'down') d.ty = Math.max(2, d.ty - 12); if (a === 'in') d.dist = Math.max(18, d.dist * .78);
    if (a === 'out') d.dist = Math.min(420, d.dist * 1.28);
    if (a === 'next') goTo((selIdx + 2) % (dests.length + 1) - 1);
    if (a === 'prev') goTo((selIdx + dests.length + 1) % (dests.length + 1) - 1); });
  addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(e.target.tagName || '')) return;
    if (e.code === 'KeyG' && !e.repeat) setOn(!d.on); d.keys[e.code] = true; });
  addEventListener('keyup', e => { d.keys[e.code] = false; });
  let drag = null, pinch = 0;
  const el = env.renderer.domElement;
  el.addEventListener('pointerdown', e => { if (d.on) drag = { x: e.clientX, y: e.clientY }; });
  addEventListener('pointermove', e => { if (!d.on || !drag) return;
    d.yaw -= (e.clientX - drag.x) * .005; d.pitch = Math.min(1.45, Math.max(.12, d.pitch + (e.clientY - drag.y) * .004));
    drag = { x: e.clientX, y: e.clientY }; });
  addEventListener('pointerup', () => { drag = null; });
  el.addEventListener('wheel', e => { if (!d.on) return; e.preventDefault();
    d.dist = Math.min(420, Math.max(18, d.dist * (e.deltaY > 0 ? 1.1 : .9))); }, { passive: false });
  el.addEventListener('touchmove', e => { if (!d.on || e.touches.length !== 2) return;
    const t = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    if (pinch) d.dist = Math.min(420, Math.max(18, d.dist * pinch / t)); pinch = t; }, { passive: true });
  el.addEventListener('touchend', () => { pinch = 0; });
  function tick(dt) { if (!d.on) return;
    const sp = (d.keys.ShiftLeft || d.keys.ShiftRight ? 95 : 38) * dt;
    const fx = -Math.sin(d.yaw), fz = -Math.cos(d.yaw), rx = Math.cos(d.yaw), rz = -Math.sin(d.yaw);
    if (d.keys.KeyW || d.keys.ArrowUp) { d.tx += fx * sp; d.tz += fz * sp; }
    if (d.keys.KeyS || d.keys.ArrowDown) { d.tx -= fx * sp; d.tz -= fz * sp; }
    if (d.keys.KeyD || d.keys.ArrowRight) { d.tx += rx * sp; d.tz += rz * sp; }
    if (d.keys.KeyA || d.keys.ArrowLeft) { d.tx -= rx * sp; d.tz -= rz * sp; }
    if (d.keys.KeyE) d.ty = Math.min(160, d.ty + sp * .7);
    if (d.keys.KeyQ) d.ty = Math.max(2, d.ty - sp * .7);
    d.tx = Math.max(-430, Math.min(430, d.tx)); d.tz = Math.max(-430, Math.min(430, d.tz));
    const gx = d.tx + Math.sin(d.yaw) * Math.cos(d.pitch) * d.dist;
    const gz = d.tz + Math.cos(d.yaw) * Math.cos(d.pitch) * d.dist;
    const gy = d.ty + Math.sin(d.pitch) * d.dist;
    const k = 1 - Math.exp(-5.5 * dt);
    d.x += (gx - d.x) * k; d.y += (gy - d.y) * k; d.z += (gz - d.z) * k;
    const c = env.camera; c.position.set(d.x, d.y, d.z); c.lookAt(d.tx, d.ty, d.tz);
    if (c.fov !== 52) { c.fov = 52; c.updateProjectionMatrix(); } }
  return { tick, get on() { return d.on; }, toggle: () => setOn(!d.on) };
}
