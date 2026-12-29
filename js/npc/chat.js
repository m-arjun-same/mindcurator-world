/* Mind Curator World — the chat. One panel in place of the old talk line: who is about (tap a name and they come), what
   has been said with each person kept as its own thread, a large line to type in with the microphone beside it, and a few
   ready sentences under it. Nothing here asks a mind anything by itself: everything goes through bar.say / bar.call
   (js/npc/brain.js), so only the one he is speaking with thinks.
   It can be folded to its input line, and moved to the other side out of the way. Walking keys work unless the line is
   in hand: Enter or T takes it up, Esc lets go. Threads are kept in this browser (the last 30 lines each). */
import { bar } from './brain.js?v=221roadclear1';
import { tags } from './tags.js?v=221roadclear1';
import { mic } from './mic.js?v=221roadclear1';
import { team } from '../team.js?v=221roadclear1';

const KEY = 'mcw.chat.v1', KEEP = 30, PEOPLE = 24, CHIPS = ['Come with me', 'Wait here', 'Sit with me', 'Let\u2019s get a coffee', 'You may go'];
let btn = null, fresh = false;
let st = { threads: {}, recent: [], open: false }, box = null, $ = null, sel = '', auto = true, view = 'thread', listT = 0, shownFor = '', dirty = true;
try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && j.threads) st = Object.assign(st, j, { open: false }); } catch (e) {}
let saveT = 0; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }, 400); };
const cap = (n) => String(n || '').replace(/^./, (c) => c.toUpperCase());
function thread(name) { name = cap(name); if (!st.threads[name]) st.threads[name] = []; st.recent = [name].concat(st.recent.filter((x) => x !== name)).slice(0, PEOPLE); for (const k of Object.keys(st.threads)) if (!st.recent.includes(k)) delete st.threads[k]; return st.threads[name]; }
function add(name, text, me) { if (!me && !st.open) fresh = true; const th = thread(name); th.push({ m: me ? 1 : 0, t: String(text).slice(0, 400) }); if (th.length > KEEP) th.splice(0, th.length - KEEP); save(); if (!sel || auto) sel = cap(name); dirty = true; }

function style() {
  const s = document.createElement('style');
  s.textContent = '#chat{position:fixed;left:20px;bottom:20px;z-index:36;width:min(360px,calc(100vw - 24px));box-sizing:border-box;display:flex;flex-direction:column;background:rgba(14,15,18,.82);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.16);color:#f2f0ea;font:400 14px/1.4 "Helvetica Neue",Helvetica,Arial,sans-serif}#chat[hidden]{display:none}' +
    '#chatb{position:fixed;left:20px;bottom:20px;z-index:36;height:42px;padding:0 16px 0 14px;display:flex;align-items:center;gap:9px;background:rgba(14,15,18,.78);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.22);color:#f2f0ea;font:500 12px/1 "Helvetica Neue",Helvetica,Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase;cursor:pointer}#chatb[hidden]{display:none}#chatb:hover{border-color:#e9c98a;color:#e9c98a}#chatb i{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.28)}#chatb.live i{background:#6fcf8a;box-shadow:0 0 8px rgba(111,207,138,.8)}#chatb.new i{background:#e9c98a;box-shadow:0 0 8px rgba(233,201,138,.9)}#chatb.new{border-color:rgba(233,201,138,.7)}' +
    '#chat *{box-sizing:border-box}#chat button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;padding:0}' +
    '#chat .hd{display:flex;align-items:center;gap:4px;padding:7px 6px 7px 12px;border-bottom:1px solid rgba(255,255,255,.1)}#chat .hd .who{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600;letter-spacing:.02em}#chat .hd .who small{font-weight:400;color:rgba(255,255,255,.6);margin-left:8px;font-size:12px}' +
    '#chat .hd button{min-width:34px;height:30px;padding:0 8px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.75);border:1px solid transparent}#chat .hd button:hover,#chat .hd button.on{color:#e9c98a;border-color:rgba(233,201,138,.45)}' +
    '#chat .bd{height:min(250px,34vh);overflow-y:auto;padding:10px 12px;overscroll-behavior:contain}' +
    '#chat .b{max-width:86%;margin:0 0 8px;padding:7px 10px;border-radius:10px 10px 10px 2px;background:rgba(255,255,255,.1);width:fit-content;overflow-wrap:anywhere}#chat .b b{display:block;font:600 10px/1.2 inherit;letter-spacing:.14em;text-transform:uppercase;color:#e9c98a;margin-bottom:3px}#chat .b.me{margin-left:auto;border-radius:10px 10px 2px 10px;background:rgba(233,201,138,.2)}#chat .b.me b{color:rgba(255,255,255,.6)}#chat .none{color:rgba(255,255,255,.55);font-size:13px;padding:6px 0;margin:0}' +
    '#chat h6{margin:10px 0 4px;font:600 10px/1.2 inherit;letter-spacing:.16em;text-transform:uppercase;color:rgba(255,255,255,.5)}#chat h6:first-child{margin-top:0}' +
    '#chat .p{display:flex;width:100%;align-items:center;gap:8px;padding:8px 8px;text-align:left;border-bottom:1px solid rgba(255,255,255,.06)}#chat .p:hover{background:rgba(255,255,255,.07)}#chat .p span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#chat .p i{font-style:normal;color:rgba(255,255,255,.55);font-size:12px}#chat .p em{font-style:normal;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#e9c98a}' +
    '#chat .ch{display:flex;gap:6px;padding:0 10px 8px;overflow-x:auto;scrollbar-width:none}#chat .ch::-webkit-scrollbar{display:none}#chat .ch button{flex:none;padding:6px 10px;border:1px solid rgba(255,255,255,.22);border-radius:14px;font-size:12px;white-space:nowrap;color:rgba(255,255,255,.88)}#chat .ch button:hover{border-color:#e9c98a;color:#e9c98a}' +
    '#chat .in{display:flex;gap:6px;padding:8px 10px 10px;align-items:stretch}#chat .in input{flex:1;min-width:0;height:42px;padding:0 12px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.28);color:#fff;font:400 16px/1.2 inherit;border-radius:0;outline:none}#chat .in input:focus{border-color:#e9c98a}#chat .in input::placeholder{color:rgba(255,255,255,.5)}' +
    '#chat .in button{flex:none;min-width:46px;height:42px;padding:0 10px;border:1px solid rgba(255,255,255,.28);font-size:11px;letter-spacing:.12em;text-transform:uppercase}#chat .in .mc{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:52px}#chat .in .mc u{display:flex;gap:2px;align-items:flex-end;height:10px;text-decoration:none}#chat .in .mc u b{width:3px;height:2px;background:rgba(255,255,255,.4);border-radius:1px}#chat .in .mc.live{border-color:#6fcf8a;color:#6fcf8a}#chat .in .mc.live u b{background:#6fcf8a}#chat .in .mc.no{border-color:#e0563c;color:#f0a696}#chat .in .go{background:rgba(233,201,138,.16);border-color:rgba(233,201,138,.5);color:#e9c98a}' +
    '#chat .hr{padding:0 12px 6px;font-size:12px;color:rgba(255,255,255,.7);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#chat .hr:empty{display:none}#chat .hr.warn{white-space:normal;color:#f0c48a;line-height:1.35}#chat .hr.dim{color:rgba(255,255,255,.5)}' +
    'body.haschat #ait,body.haschat #mics{display:none!important}' +
    '@media (max-width:700px){#chatb{left:auto;right:12px;bottom:max(30px,calc(env(safe-area-inset-bottom) + 18px))}#chat{left:8px;right:8px;width:auto;bottom:auto;top:104px}#chat .bd{height:min(200px,28vh)}#micb{display:none!important}}';
  document.head.appendChild(s);
}

function drawThread() { const bd = $('.bd'), th = sel && st.threads[sel] || []; bd.textContent = '';
  if (!th.length) { const p = document.createElement('p'); p.className = 'none'; p.textContent = sel ? 'Nothing said with ' + sel + ' yet.' : 'Say a name and they come to you: type it, say it, or tap People.'; bd.appendChild(p); }
  for (const l of th) { const d = document.createElement('div'); d.className = 'b' + (l.m ? ' me' : ''); const b = document.createElement('b'); b.textContent = l.m ? 'You' : sel; d.appendChild(b); d.appendChild(document.createTextNode(l.t)); bd.appendChild(d); }
  bd.scrollTop = bd.scrollHeight; }
function row(name, right, tag, fn) { const b = document.createElement('button'); b.type = 'button'; b.className = 'p'; const s = document.createElement('span'); s.textContent = name; b.appendChild(s); if (tag) { const e = document.createElement('em'); e.textContent = tag; b.appendChild(e); } if (right) { const i = document.createElement('i'); i.textContent = right; b.appendChild(i); } b.onclick = fn; return b; }
function head(t) { const h = document.createElement('h6'); h.textContent = t; return h; }
function none(t) { const p = document.createElement('p'); p.className = 'none'; p.textContent = t; return p; }
function drawPeople() { const bd = $('.bd'), top = bd.scrollTop; bd.textContent = ''; const near = tags.near(bar.at[0], bar.at[1], 60), seen = new Set();
  bd.appendChild(head('Nearby')); if (!near.length) bd.appendChild(none('Nobody within earshot.'));
  for (const n of near.slice(0, 12)) { seen.add(n.name); bd.appendChild(row(n.name, n.d < 1.5 ? 'here' : Math.round(n.d) + ' m', n.role, () => call(n.name))); }
  if (team.list.length) { bd.appendChild(head('Team')); let k = 0; for (const m of team.list) { if (seen.has(m.name)) continue; k++; bd.appendChild(row(m.name, team.where ? team.where(m) : '', '', () => call(m.name))); } if (!k) bd.appendChild(none('All nearby.')); }
  const rc = st.recent.filter((n) => !seen.has(n) && !team.list.some((m) => m.name === n)); if (rc.length) { bd.appendChild(head('Recent')); for (const n of rc.slice(0, 8)) bd.appendChild(row(n, (st.threads[n] || []).length + ' lines', '', () => pick(n))); }
  bd.scrollTop = top; }
function pick(name) { sel = cap(name); auto = false; view = 'thread'; dirty = true; draw(); }
function call(name) { pick(name); bar.call(name); auto = true; }
function draw() { if (!box) return; dirty = false; const to = bar.to, n = to ? to.name : ''; $('.who').firstChild.nodeValue = view === 'people' ? 'People' : sel || 'Chat'; $('.who small').textContent = view === 'people' ? '' : sel && n && cap(n) === sel ? 'hears you' : sel ? 'not in earshot' : ''; $('.pl').classList.toggle('on', view === 'people'); $('.pl').textContent = view === 'people' ? 'Back' : 'People';
  $('input').placeholder = n ? 'Say something to ' + n + '\u2026' : 'Call someone by name\u2026'; if (view === 'people') drawPeople(); else drawThread(); }
let micNote = '';
function micMark() { { const pr = mic.problem; if (pr !== micNote) { micNote = pr; const h = $('.hr'); h.textContent = pr; h.classList.toggle('warn', !!pr); h.classList.remove('dim'); } } const b = $('.mc'), m = mic.mode, tx = m === 'off' ? 'Mic' : m === 'on' ? 'On' : 'Hold V'; if (b.firstChild.nodeValue !== tx) b.firstChild.nodeValue = tx; b.classList.toggle('live', mic.running && !mic.paused); b.classList.toggle('no', m !== 'off' && !mic.can); b.title = m === 'off' ? 'Microphone off. Tap: always on.' : m === 'on' ? 'Microphone always on. Tap: hold V to talk.' : 'Hold V to talk. Tap: off.'; }

let out = false;
const why = [];
function open(on, by) { if (on) { why.push(by || 'other'); if (why.length > 6) why.shift(); } st.open = !!on; if (on) fresh = false; dirty = true; if (!on && box && box.contains(document.activeElement)) document.activeElement.blur(); show(); }
function show() { if (!box) return; box.hidden = !(out && st.open); btn.hidden = !(out && !st.open); if (!box.hidden && dirty) draw(); }
function mount() {
  style(); box = document.createElement('div'); box.id = 'chat'; box.hidden = true; $ = (q) => box.querySelector(q);
  box.innerHTML = '<div class="hd"><span class="who">Chat<small></small></span><button type="button" class="pl">People</button><button type="button" class="fd" title="Close" aria-label="Close the chat">\u00d7</button></div><div class="bd"></div><div class="hr"></div><div class="ch"></div><div class="in"><button type="button" class="mc">Mic<u><b></b><b></b><b></b><b></b></u></button><input type="text" maxlength="200" autocomplete="off" enterkeyhint="send" aria-label="Say something"><button type="button" class="go">Send</button></div>';
  document.body.appendChild(box); document.body.classList.add('haschat'); const inp = $('input');
  for (const c of CHIPS) { const b = document.createElement('button'); b.type = 'button'; b.textContent = c; b.onclick = () => { auto = true; bar.say(c.replace('\u2019', "'")); b.blur(); }; $('.ch').appendChild(b); }
  const send = () => { const v = inp.value.trim(); if (!v) return; inp.value = ''; auto = true; view = 'thread'; bar.say(v); };
  for (const ev of ['keydown', 'keyup', 'keypress']) box.addEventListener(ev, (e) => { if (ev === 'keydown') { if (e.code === 'Escape') { inp.blur(); open(false); } else if (e.key === 'Enter' && e.target === inp) send(); } e.stopPropagation(); });
  for (const ev of ['pointerdown', 'mousedown', 'touchstart', 'wheel']) box.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
  inp.addEventListener('focus', () => window.dispatchEvent(new Event('blur')));   /* let go of any held walking key */
  $('.go').onclick = send; $('.pl').onclick = () => { view = view === 'people' ? 'thread' : 'people'; draw(); };
  $('.fd').onclick = () => open(false);
  btn = document.createElement('button'); btn.type = 'button'; btn.id = 'chatb'; btn.hidden = true; btn.innerHTML = '<i></i>Chat'; btn.title = 'Open the chat (Enter or T)'; btn.onclick = () => { open(true, 'button'); btn.blur(); }; for (const ev of ['pointerdown', 'mousedown', 'touchstart']) btn.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }); document.body.appendChild(btn);
  $('.mc').onclick = () => { mic.next(); micMark(); $('.mc').blur(); };
  addEventListener('keydown', (e) => { if (!box || !out || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const a = document.activeElement; if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT')) return; if (e.key === 'Enter' || e.code === 'KeyT') { const lp = document.getElementById('liftp'), mn = document.getElementById('mnu'); if (e.key === 'Enter' && ((mn && !mn.hidden) || (lp && !lp.hidden))) return;   /* Enter is choosing from a menu or a lift's floors just now */ e.preventDefault(); e.stopPropagation(); open(true, 'key'); try { inp.focus({ preventScroll: true }); } catch (x) {} } else if (e.code === 'Escape' && st.open) open(false); }, true);
  draw(); micMark();
}

export const chat = {
  get el() { return box; }, get sel() { return sel; }, threads: st.threads,
  mount() { if (box) return; mount(); bar.noUi = true; bar.onLine = (name, text, me, to) => { if (me) { if (to) add(to, text, true); } else add(name, text, false); }; mic.onWords = (t, dim) => { if (!box || micNote) return; const h = $('.hr'); h.textContent = t || ''; h.classList.toggle('dim', !!dim); }; },
  /* each frame */
  tick(o) { if (!box) return; out = !!o; show(); if (!out) return;
    btn.classList.toggle('new', fresh); btn.classList.toggle('live', !fresh && mic.mode !== 'off' && mic.running && !mic.paused);
    const to = bar.to, n = to ? cap(to.name) : ''; if (n !== shownFor) { shownFor = n; if (n && auto) sel = n; dirty = true; }
    if (!st.open) return; const t = performance.now(); if (view === 'people' && t > listT) { listT = t + 700; dirty = true; }
    if (dirty) draw(); micMark(); const bs = box.querySelectorAll('.mc u b'), lv = mic.level; for (let i = 0; i < bs.length; i++) bs[i].style.height = (2 + Math.max(0, Math.min(1, lv * 1.6 - i * 0.16)) * 8).toFixed(0) + 'px'; },
  open, why
};
if (typeof window !== 'undefined') window.MCWchat = chat;
