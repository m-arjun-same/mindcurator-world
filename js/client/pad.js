/* Mind Curator World — the client's own controls. Loaded only with the client (js/main.js), never for the CEO.

   Skateboard  B, or the button: on his board, or off it and carrying it. Not on steps, in a lift, seated or in the car: there the button
               is greyed and he is on his feet. What was chosen is kept in this browser and is his again after a reload.
   Jump        Space, or the button: a jump off his feet; on the board, an ollie.
   on the board only:  K kickflip, L 360 shove-it, J held: manual (on the back wheels)
   G wave, H handshake (his right arm; on his feet or on the board)
   Space is the car's brake while he drives and the hold on the start screen: neither is touched, this listens only while he is on foot. */
const KEY = 'mcw.client.board.v1';
const CSS = '#cpad{position:fixed;right:32px;bottom:26px;z-index:35;display:none;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none;font:500 11px/1 "Helvetica Neue",Helvetica,Arial,sans-serif;letter-spacing:.18em;text-transform:uppercase}'
  + '.onfoot #cpad{display:flex}.mapped #cpad{display:none}'
  + '#cpad .row{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}'
  + '#cpad button{pointer-events:auto;display:flex;align-items:center;gap:9px;height:42px;padding:0 14px 0 10px;color:#fff;border:1px solid rgba(255,255,255,.38);background:rgba(10,11,13,.55);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);font:inherit;letter-spacing:inherit;text-transform:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}'
  + '#cpad button kbd{font:11px/1 ui-monospace,Menlo,monospace;letter-spacing:0;min-width:22px;height:22px;padding:0 4px;display:inline-flex;align-items:center;justify-content:center;background:#fff;color:#0a0b0d}'
  + '#cpad button.on{background:#fff;color:#0a0b0d}#cpad button.on kbd{background:#0a0b0d;color:#fff}'
  + '#cpad button:disabled{opacity:.38;cursor:default}'
  + '#cpad .sm button{height:34px;padding:0 10px 0 8px;font-size:10px}'
  + '#cpad .hint{color:rgba(255,255,255,.72);font-size:10px;letter-spacing:.12em;text-shadow:0 1px 8px rgba(0,0,0,.8);text-align:right}'
  + '#cpad [hidden]{display:none}'
  /* a phone: up the right-hand edge, above the Chat button (bottom right there) and well clear of the stick (bottom left) */
  + '@media (max-width:700px){#cpad{right:12px;bottom:max(86px,calc(env(safe-area-inset-bottom) + 74px));gap:6px}#cpad .row{flex-direction:column;align-items:flex-end;gap:6px}#cpad button{height:40px}#cpad .sm button{height:32px}#cpad .hint{display:none}}'
  + '.touch #cpad button kbd{display:none}.touch #cpad button{padding:0 12px}';

export function createPad(foot, WHO) {
  if (document.getElementById('cpad')) return null;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'cpad';
  const btn = (key, label, title) => { const b = document.createElement('button'); b.type = 'button'; b.title = title || label; const k = document.createElement('kbd'); k.textContent = key; const s = document.createElement('span'); s.textContent = label; b.appendChild(k); b.appendChild(s); return b; };
  const tricks = document.createElement('div'); tricks.className = 'row sm';
  const bK = btn('K', 'Kickflip'), bL = btn('L', 'Shove-it'), bJ = btn('J', 'Manual', 'Manual: hold');
  tricks.appendChild(bK); tricks.appendChild(bL); tricks.appendChild(bJ);
  const more = document.createElement('div'); more.className = 'row sm';
  const bG = btn('G', 'Wave'), bH = btn('H', 'Handshake'); more.appendChild(bG); more.appendChild(bH);
  const main = document.createElement('div'); main.className = 'row';
  const bB = btn('B', 'Skateboard', 'Skateboard: on or off the board'), bS = btn('Space', 'Jump'); main.appendChild(bS); main.appendChild(bB);
  const hint = document.createElement('div'); hint.className = 'hint';
  el.appendChild(tricks); el.appendChild(more); el.appendChild(main); el.appendChild(hint); document.body.appendChild(el);

  let saved = false; try { saved = localStorage.getItem(KEY) === '1'; } catch (e) {}
  let restored = false;
  const keep = (on) => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} };
  const walking = () => foot.active && foot.mode === 'walk';
  const toggle = () => { if (!foot.canBoard) { note('board refused here'); return; } foot.board = !foot.board; keep(foot.board); restored = true; note(foot.board ? 'board on' : 'board off'); draw(); };
  /* asked: what was last asked for and whether it could be begun, for the ?dbg line */
  /* (?dbg) the last three things asked for, each with the time it was asked and whether it began: they stay on the line until pushed off it, so a look taken
     any time later still finds them (to v171 the name was gone 3 s after the move ended, and a check that reads the screen late never saw it) */
  const hist = [], clock = () => { try { const d = new Date(), z = (n) => (n < 10 ? '0' : '') + n; return z(d.getHours()) + ':' + z(d.getMinutes()) + ':' + z(d.getSeconds()); } catch (e) { return ''; } };
  const note = (t) => { hist.push(clock() + ' ' + t); while (hist.length > 3) hist.shift(); };
  const asked = { n: '', ok: false, at: -1e9 }, ask = (n, ok) => { asked.n = n; asked.ok = !!ok; asked.at = performance.now(); note(n + (ok ? ' begun' : ' refused (' + (!foot.active ? 'in the car' : foot.mode !== 'walk' ? foot.mode : 'not on the board') + ')')); draw(); return ok; };
  const jump = () => { const ok = walking(); if (ok) foot.input.jump = true; ask(foot.board ? 'ollie' : 'jump', ok); };
  const trick = (n) => { const ok = walking() && foot.board; if (ok) foot.input.trick = n; ask(n === 'kick' ? 'kickflip' : 'shove-it', ok); };
  const hand = (n) => { const ok = walking() && !!(foot.who && foot.who.play); if (ok) foot.who.play(n); ask(n === 'shake' ? 'handshake' : n, ok); };
  /* a button answers a plain click, and a press of the pointer too (some drivers of a page send one and not the other): once for the two */
  const tap = (b, fn) => { let pd = -1e9; const go = () => { if (b.disabled) return; fn(); if (b.blur) b.blur(); };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); pd = performance.now(); go(); });
    b.addEventListener('click', (e) => { e.preventDefault(); const t = performance.now(), mine = t - pd < 1500; pd = -1e9; if (!mine) go(); }); };
  tap(bB, toggle); tap(bS, jump); tap(bK, () => trick('kick')); tap(bL, () => trick('shuv')); tap(bG, () => hand('wave')); tap(bH, () => hand('shake'));
  const hold = (on) => { foot.input.manual = !!on && walking() && foot.board; bJ.classList.toggle('on', !!foot.input.manual); };
  bJ.addEventListener('pointerdown', (e) => { e.preventDefault(); hold(true); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) bJ.addEventListener(ev, () => hold(false));
  bJ.addEventListener('contextmenu', (e) => e.preventDefault());

  const typing = () => { const a = document.activeElement; return !!a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable); };
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || typing() || !foot.active) return;
    if (e.code === 'KeyJ') { hold(true); return; }
    /* F is the page's own key (js/ui.js, which has answered it by now): here only what came of it is written down */
    if (e.code === 'KeyF' && !e.repeat) { let g = 0; try { g = foot.carGap; } catch (x) {} note('F: ' + (foot.mode === 'seq' ? 'to the car' : foot.mode === 'tosit' || foot.mode === 'sit' ? 'to a seat' : foot.mode === 'rise' ? 'up from a seat' : foot.mode === 'lift' ? 'a lift' : 'nothing here (car ' + g.toFixed(1) + ' m off)')); draw(); return; }
    if (e.repeat) return;
    if (e.code === 'KeyB') toggle(); else if (e.code === 'Space') jump(); else if (e.code === 'KeyK') trick('kick'); else if (e.code === 'KeyL') trick('shuv'); else if (e.code === 'KeyG') hand('wave'); else if (e.code === 'KeyH') hand('shake');
  });
  addEventListener('keyup', (e) => { if (e.code === 'KeyJ') hold(false); });
  addEventListener('blur', () => hold(false));

  /* ?dbg: the line js/who.js made before any of this was fetched */
  let was = '', dbgEl = null; try { dbgEl = WHO && WHO.dbg ? WHO.dbg() : null; } catch (e) {}
  /* what he is doing over his walk or his ride (a wave, a handshake, a jump, a trick): named while it lasts and for 3 s after, so that a look taken late still finds it */
  const seen = { n: '', at: -1e9 };
  const doing = (q) => { const now = performance.now(), n = (q && q.act) || foot.doing || ''; if (n && n !== 'door') { seen.n = n; seen.at = now; return ' \u00b7 ' + n; }
    if (now - seen.at < 3000) return ' \u00b7 ' + seen.n + ' (done)'; if (now - asked.at < 3000 && !asked.ok) return ' \u00b7 ' + asked.n + ' refused here'; return ''; };
  function draw() {
    const on = !!foot.board, can = !!foot.canBoard, key = (on ? 1 : 0) + '' + (can ? 1 : 0) + (foot.active ? 1 : 0);
    /* what he chose before the reload is his again, the first time the ground allows it */
    if (!restored && foot.active && can) { restored = true; if (saved && !on) { foot.board = true; } }
    /* got off by the stairs, a lift, a seat or the car: he stays off until asked again */
    /* ?dbg: one line of how he is, for a check made by eye with no console to read */
    if (dbgEl) { let t = ''; try { const w = foot.who, q = w.status ? w.status() : null; t = 'v' + (window.MC && MC.V) + ' \u00b7 ' + foot.mode + ' \u00b7 ' + (q ? q.state + ' \u00b7 ' + q.how + (q.said ? ' (' + q.said.slice(0, 60) + ')' : '') + ' \u00b7 ' + (q.drawn ? 'drawn' : 'plain look') : 'no client') + ' \u00b7 ' + (w.group.visible ? 'shown' : 'hidden: view through his eyes') + ' \u00b7 board ' + (on ? 'on' : 'off') + doing(q) + ' \u00b7 car ' + foot.carGap.toFixed(1) + ' m' + (foot.hint === 'in' ? ' (F gets in)' : '') + (hist.length ? ' \u00b7 last: ' + hist.join(', ') : ''); } catch (e) { t = 'dbg: ' + (e && e.message || e); } if (dbgEl.textContent !== t) dbgEl.textContent = t; }
    if (key === was) return; was = key;
    bB.classList.toggle('on', on); bB.disabled = !can && !on; bB.lastChild.textContent = on ? 'Skateboard: on' : 'Skateboard';
    bS.lastChild.textContent = on ? 'Ollie' : 'Jump';
    tricks.hidden = !on;
    hint.textContent = on ? 'B off the board \u00b7 Space ollie \u00b7 K kickflip \u00b7 L shove-it \u00b7 hold J manual' : can ? 'B skateboard \u00b7 Space jump \u00b7 Shift run \u00b7 G wave \u00b7 H handshake' : 'On foot here: no board on steps, in lifts or seated';
  }
  const iv = setInterval(draw, 120); draw();
  return { el, draw, dispose() { clearInterval(iv); el.remove(); st.remove(); } };
}
