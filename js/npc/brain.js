/* Mind Curator World — brains. A person here can be given a mind of his own: a language model that is told only who he
   is and what he can see, and answers with ONE decision: where to go, what to do with his hands, what to look at, what to say.
   The body (people.js) carries the decision out; nothing here moves a bone.

   Where the model is reached:
   - the visitor's own Groq key, pasted into the "AI brains" panel and kept ONLY in this browser (localStorage); the page
     calls Groq directly. The key is never in the repository, a file, the address bar or the console.
   - or an address of a relay that holds the key itself (MC.AI, or ?ai=... for testing): no key is sent from the page.
   With neither, everything here is off and the world behaves as it did.

   Limits: at most CAP calls a minute and BUDGET in a visit; on a refusal (429) or any failure the brains go quiet for a
   while and the people go back to their recorded routines. Nothing is retried in a loop. */
import { tags } from './tags.js';
import { days } from './days.js';
import { team, jobFrom, DESKS, NO_DESK } from '../team.js';
import { subtitle } from './voice.js';

const LS = 'mcw.ai.v1', GROQ = 'https://api.groq.com/openai/v1/chat/completions';
export const MODELS = ['qwen/qwen3.8-27b', 'openai/gpt-oss-20b', 'openai/gpt-oss-120b'];
const CAP = 8, TPM = 7000, BUDGET = 240, COOL_LIMIT = 45, COOL_FAIL = 60;   /* calls and (roughly counted) tokens a minute, calls a visit, seconds of rest after a refusal */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const relay = (() => { try { return new URLSearchParams(location.search).get('ai') || (window.MC && MC.AI) || ''; } catch (e) { return ''; } })();
let cfg = { key: '', model: MODELS[0], on: true, idle: false };
try { const s = JSON.parse(localStorage.getItem(LS) || 'null'); if (s && typeof s === 'object') cfg = { key: typeof s.key === 'string' ? s.key : '', model: MODELS.includes(s.model) ? s.model : MODELS[0], on: s.on !== false, idle: s.idle === true }; } catch (e) {}
const save = () => { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (e) {} mark(); };

const stamps = []; let spent = 0, coolUntil = 0, lastWhy = '', lastSize = 0;
/* Groq refused the key itself (401 / 403): no further calls are made with it; the people go back to their reflexes and recorded
   routines, and the visitor is told so in plain words until a new key is saved or a test passes */
let badKey = false; export const KEYMSG = 'Your Groq key was rejected. Paste a new one in Brains.';
/* a notice of its own at the top of the picture (a recorded greeting would write over a line under it); a click opens the panel */
let note = null, noteT = 0;
function notice() { style(); if (!note) { note = document.createElement('button'); note.type = 'button'; note.id = 'aik'; note.textContent = KEYMSG; note.onclick = () => { note.hidden = true; show(true); }; document.body.appendChild(note); } note.hidden = false; clearTimeout(noteT); noteT = setTimeout(() => { if (note) note.hidden = true; }, 14000); }
function refused() { if (badKey) return; badKey = true; lastWhy = 'key'; mark(); noteKey(); notice(); }
function accepted() { if (note) note.hidden = true; if (!badKey) return; badKey = false; lastWhy = ''; coolUntil = 0; mark(); noteKey(); }
/* what to put under the picture when someone spoken to cannot answer */
export const noAnswer = () => { if (badKey) notice(); return badKey ? KEYMSG : 'No answer just now.'; };
const lim = { tpm: 0, left: -1, until: 0, rleft: -1, runtil: 0 };   /* what Groq itself says is left this minute, when it tells (its x-ratelimit headers) */
const secs = (v) => { if (!v) return 0; const m = String(v).match(/^(?:(\d+)h)?(?:(\d+)m(?!s))?(?:([\d.]+)s)?(?:([\d.]+)ms)?$/); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) + (+m[4] || 0) / 1000 : parseFloat(v) || 0; };
const now = () => performance.now() / 1000;
const log = [];   /* what was decided, for looking at afterwards: never the key, never a header */

/* one call. Resolves { ok, status, text }. Never throws. */
async function post(messages, max, key) {
  const headers = { 'Content-Type': 'application/json' }; if (!relay) headers.Authorization = 'Bearer ' + (key == null ? cfg.key : key);
  try {
    const r = await fetch(relay || GROQ, { method: 'POST', headers, body: JSON.stringify({ model: cfg.model, messages, max_tokens: max, temperature: 0.7 }) });
    try { const H = (k) => r.headers.get(k), tl = H('x-ratelimit-limit-tokens'), tr = H('x-ratelimit-remaining-tokens'); if (tl) lim.tpm = +tl || 0; if (tr != null && tr !== '') { lim.left = +tr; lim.until = now() + secs(H('x-ratelimit-reset-tokens')); } const rr = H('x-ratelimit-remaining-requests'); if (rr != null && rr !== '') { lim.rleft = +rr; lim.runtil = now() + secs(H('x-ratelimit-reset-requests')); } } catch (e) {}
    if (!r.ok) { let after = 0; try { after = parseFloat(r.headers.get('retry-after')) || 0; } catch (e) {} return { ok: false, status: r.status, text: '', after }; }
    const d = await r.json(); if (d && d.usage && d.usage.total_tokens) lastSize = d.usage.total_tokens; const c = d && d.choices && d.choices[0] && d.choices[0].message; return { ok: !!(c && typeof c.content === 'string'), status: 200, text: c ? String(c.content || '') : '' };
  } catch (e) { return { ok: false, status: 0, text: '' }; }
}
/* the one object in what came back, or null */
function parse(text) {
  let t = String(text || '').replace(/<think>[\s\S]*?<\/think>/g, ''); const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b <= a) return null;
  try { const o = JSON.parse(t.slice(a, b + 1)); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; }
}

export const brain = {
  get ready() { return cfg.on && !badKey && (!!relay || !!cfg.key) && now() >= coolUntil && spent < BUDGET; },
  get badKey() { return badKey; },
  get on() { return cfg.on && (!!relay || !!cfg.key); },
  get why() { return lastWhy; }, get spent() { return spent; }, log,
  /* may a call be made this moment? Answering someone who was spoken to comes first: anything else (a greeting, a thought of
     their own) may only use the first part of the minute's allowance, so there is always room left for a reply. */
  room(pri) { const t = now(); if (!brain.ready) return false; while (stamps.length && t - stamps[0][0] > 60) stamps.shift(); let k = 0; for (const x of stamps) k += x[1];
    const need = (lastSize || 900) + 150; if (lim.left >= 0 && t < lim.until && lim.left < (pri ? need : need * 2.5)) return false; if (lim.rleft === 0 && t < lim.runtil) return false;
    const tpm = lim.tpm ? lim.tpm * 0.92 : TPM; return stamps.length < (pri ? CAP : CAP - 3) && k < (pri ? tpm : tpm * 0.5); },
  get free() { return brain.room(true); },
  /* seconds until a call may be made again (0: now) */
  get wait() { const t = now(); let w = Math.max(0, coolUntil - t); if (lim.left >= 0 && t < lim.until && lim.left < (lastSize || 900) + 150) w = Math.max(w, lim.until - t); if (lim.rleft === 0 && t < lim.runtil) w = Math.max(w, lim.runtil - t); return w; },
  get idle() { return cfg.idle; }, get size() { return lastSize; }, lim,
  /* ask for one decision. messages: [{ role, content }]. Resolves the object, or null (lastWhy says why: off, cap, limit, error, bad). */
  async decide(who, messages, max = 220, pri = true) {
    if (badKey) { lastWhy = 'key'; return null; }
    if (!brain.ready) { lastWhy = brain.on && spent < BUDGET ? 'limit' : 'off'; return null; }
    if (!brain.room(pri)) { lastWhy = 'cap'; return null; }
    { let n = 0; for (const m of messages) n += m.content.length; stamps.push([now(), n / 3.6 + 110]); } spent++;
    const r = await post(messages, max);
    if (r.status === 401 || r.status === 403) { log.push({ who, fail: r.status }); refused(); return null; }
    if (!r.ok) { coolUntil = now() + (r.status === 429 ? (r.after ? Math.min(900, Math.max(2, r.after + 1)) : Math.max(COOL_LIMIT / 3, brain.wait)) : COOL_FAIL); lastWhy = r.status === 429 ? 'limit' : 'error'; log.push({ who, fail: r.status }); mark(); return null; }
    const o = parse(r.text); if (!o) { lastWhy = 'bad'; log.push({ who, bad: r.text.slice(0, 160) }); return null; }
    lastWhy = ''; log.push({ who, d: o }); if (log.length > 200) log.shift(); return o;
  }
};

/* ---------------- what is said: under the picture, and aloud in the browser's own voice ---------------- */
let capT = 0;
export function caption(name, text, sec) {
  if (name) tags.state(name, /^\u2026/.test(text) ? 'thinking' : '', sec);
  const b = subtitle(); b.textContent = ''; if (name) { const n = document.createElement('b'); n.textContent = name; b.appendChild(n); } b.appendChild(document.createTextNode(text)); b.classList.add('on');
  clearTimeout(capT); capT = setTimeout(() => b.classList.remove('on'), sec * 1000);
}
/* speak it; resolves when it has been said (or after the time the words would take, where there is no voice) */
export function speak(name, text, woman) {
  const est = Math.max(1.6, text.length / 13); caption(name, text, est + 0.6); tags.state(name, 'speaking', est + 1.5);
  return new Promise((res) => {
    let done = false; const end = () => { if (!done) { done = true; res(); } }; setTimeout(end, (est + 1.5) * 1000);
    try {
      const S = window.speechSynthesis; if (!S || !window.SpeechSynthesisUtterance) return setTimeout(end, est * 1000);
      const u = new SpeechSynthesisUtterance(text), vs = S.getVoices() || [], pick = (re) => vs.filter((v) => re.test(v.lang));
      const pool = pick(/^en[-_]IN/i).concat(pick(/^en[-_]GB/i), pick(/^en/i)), sex = woman ? /female|woman|heera|veena|zira|susan|hazel|samantha|karen|moira|tessa|fiona/i : /\bmale|\bman\b|ravi|rishi|george|daniel|david|mark|oliver|arthur/i;
      const v = pool.find((x) => sex.test(x.name)) || pool[0]; if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB';
      u.rate = 1; u.pitch = woman ? 1.1 : 0.85; u.onend = end; u.onerror = end; S.cancel(); S.speak(u);
    } catch (e) { setTimeout(end, est * 1000); }
  });
}
/* stop talking: the voice, and the words under the picture (nobody's line follows the visitor out of the door) */
export function hush() { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} clearTimeout(capT); subtitle().classList.remove('on'); }

/* ---------------- the looks of it: one sheet for the panel and the talk box ---------------- */
let styled = false;
function style() {
  if (styled) return; styled = true; const st = document.createElement('style');
  st.textContent =
    '#aib{position:relative}#aib i{display:inline-block;width:6px;height:6px;border-radius:50%;margin-left:7px;vertical-align:middle;background:rgba(255,255,255,.25)}#aib.on i{background:#c9a36a;box-shadow:0 0 8px rgba(201,163,106,.8)}#aib.cool i{background:#b0503c}#aib.bad i{background:#e0563c;box-shadow:0 0 8px rgba(224,86,60,.9)}#ait.nokey input{border-color:#e08a72;cursor:pointer}#ait.nokey input::placeholder{color:#f0b9a8}#ait.nokey button{display:none}' +
    '#aik{position:fixed;left:50%;top:76px;transform:translateX(-50%);z-index:36;max-width:92vw;box-sizing:border-box;padding:11px 16px;background:rgba(14,15,18,.93);border:1px solid #e08a72;color:#f6d9cf;font:400 14px/1.35 "Helvetica Neue",Helvetica,Arial,sans-serif;text-align:center;cursor:pointer;border-radius:0}#aik[hidden]{display:none}@media (max-width:700px){#aik{top:112px;width:92vw;font-size:13.5px}}' +
    '#aip{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(6,7,9,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-family:"Helvetica Neue",Helvetica,Arial,sans-serif;color:#f2f0ea}#aip[hidden]{display:none}' +
    '#aip .bx{width:min(440px,92vw);max-height:92vh;overflow:auto;box-sizing:border-box;padding:26px 26px 22px;background:rgba(14,15,18,.94);border:1px solid rgba(255,255,255,.16)}' +
    '#aip h2{font-weight:300;font-size:26px;letter-spacing:-.02em;margin:0 0 8px}#aip p{font-size:13.5px;line-height:1.5;color:rgba(242,240,234,.66);margin:0 0 14px}' +
    '#aip label{display:block;font-size:10px;letter-spacing:.22em;text-transform:uppercase;color:rgba(242,240,234,.6);margin:14px 0 6px}' +
    '#aip input[type=password],#aip select{width:100%;box-sizing:border-box;padding:11px 12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.22);color:#f2f0ea;font:400 15px/1.2 "Helvetica Neue",Helvetica,Arial,sans-serif;border-radius:0;outline:none}#aip input:focus,#aip select:focus{border-color:#c9a36a}#aip select option{background:#15161a;color:#f2f0ea}' +
    '#aip .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}#aip button{padding:10px 14px;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#fff;border:1px solid rgba(255,255,255,.38);background:rgba(255,255,255,.04);cursor:pointer}#aip button.pri{background:#f2f0ea;color:#0a0b0d;border-color:#f2f0ea}#aip button:hover{border-color:#fff}' +
    '#aip .sw{display:flex;align-items:center;gap:10px;margin-top:16px;font-size:14px;cursor:pointer}#aip .sw input{width:18px;height:18px;accent-color:#c9a36a}' +
    '#aip .st{min-height:20px;margin-top:14px;font-size:13.5px;color:#c9a36a}#aip .st.bad{color:#e08a72}#aip .x{float:right;border:0;background:none;padding:4px 0 4px 12px;color:rgba(242,240,234,.7)}' +
    '#ait{position:fixed;left:50%;bottom:132px;transform:translateX(-50%);z-index:35;width:min(520px,92vw);display:flex;gap:6px;align-items:stretch;font-family:"Helvetica Neue",Helvetica,Arial,sans-serif;opacity:.82;transition:opacity .2s}#ait:focus-within,#ait:hover{opacity:1}#ait[hidden]{display:none}' +
    '#ait input{flex:1;min-width:0;box-sizing:border-box;padding:10px 13px;background:rgba(10,11,13,.62);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.3);color:#fff;font:400 15px/1.2 "Helvetica Neue",Helvetica,Arial,sans-serif;border-radius:0;outline:none}#ait input:focus{border-color:#c9a36a;background:rgba(10,11,13,.8)}#ait input::placeholder{color:rgba(255,255,255,.55)}' +
    '#ait button{padding:0 12px;min-width:40px;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#fff;border:1px solid rgba(255,255,255,.3);background:rgba(10,11,13,.62);cursor:pointer}#ait button.rec,#ait button.open{border-color:#c9a36a;color:#c9a36a}#ait button[hidden]{display:none}' +
    '#ait .lg{position:absolute;left:0;right:0;bottom:calc(100% + 8px);max-height:38vh;overflow:auto;padding:10px 13px;background:rgba(10,11,13,.86);border:1px solid rgba(255,255,255,.2);font:400 14px/1.4 "Helvetica Neue",Helvetica,Arial,sans-serif;color:#f2f0ea}#ait .lg[hidden]{display:none}#ait .lg p{margin:0 0 7px}#ait .lg p:last-child{margin:0}#ait .lg b{font:500 10px/1 "Helvetica Neue",Helvetica,Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#c9a36a;margin-right:8px}#ait .lg p.me b{color:rgba(255,255,255,.6)}' +
    'body.cantalk #mcw-sub{bottom:186px}.touch #ait{bottom:218px}.touch body.cantalk #mcw-sub,body.touch.cantalk #mcw-sub{bottom:272px}' +
    '@media (max-width:700px){#ait,.touch #ait{left:146px;right:12px;width:auto;transform:none;bottom:max(30px,calc(env(safe-area-inset-bottom) + 18px))}#ait input{font-size:16px;padding:9px 11px;text-overflow:ellipsis}#ait button{padding:0 9px;min-width:36px;letter-spacing:.1em;display:none}body.cantalk #mcw-sub,body.touch.cantalk #mcw-sub{bottom:auto}' +
    '#ait:focus-within,.touch #ait:focus-within{left:12px;right:12px;bottom:auto;top:152px}#ait:focus-within button:not([hidden]){display:block}#ait:focus-within .lg{bottom:auto;top:calc(100% + 8px)}body:has(#ait:focus-within) #mcw-sub{top:204px}}' +
    '@media (max-width:700px){#aib{font-size:0!important;padding:10px 4px!important}#aib i{width:8px;height:8px;margin:0}}';
  document.head.appendChild(st);
}

/* ---------------- the panel: the key, a test, the model, on and off ---------------- */
let panel = null, btn = null;
function mark() { if (!btn) return; btn.classList.toggle('on', brain.on); btn.classList.toggle('cool', brain.on && !brain.ready); btn.classList.toggle('bad', badKey); btn.title = badKey ? KEYMSG : brain.on ? (brain.wait > 0.5 ? 'AI brains resting, back in ' + fmtWait(brain.wait) : brain.ready ? 'AI brains on' : 'AI brains resting') : 'AI brains off'; }
function build() {
  style(); panel = document.createElement('div'); panel.id = 'aip'; panel.hidden = true;
  panel.innerHTML = '<div class="bx" role="dialog" aria-label="AI brains"><button class="x" type="button" id="aipx">Close</button><h2>AI brains</h2>' +
    '<p>With a Groq key the people here think for themselves: you can talk to them and they decide what to say and where to walk. The key stays in this browser only and is sent to Groq, nowhere else.</p>' +
    (relay ? '<p>A relay address is set for this visit, so no key is needed.</p>' : '<label for="aipk">Groq API key</label><input id="aipk" type="password" autocomplete="off" spellcheck="false" placeholder="Paste the key">') +
    '<label for="aipm">Model</label><select id="aipm">' + MODELS.map((m) => '<option value="' + esc(m) + '">' + esc(m) + '</option>').join('') + '</select>' +
    '<label class="sw"><input id="aipo" type="checkbox"> <span>Brains on</span></label>' +
    '<label class="sw"><input id="aipi" type="checkbox"> <span>Let them think on their own between conversations (uses more of the limit)</span></label>' +
    '<div class="row">' + (relay ? '' : '<button class="pri" type="button" id="aips">Save</button>') + '<button type="button" id="aipt">Test</button>' + (relay ? '' : '<button type="button" id="aipr">Remove key</button>') + '</div><div class="st" id="aipst" aria-live="polite"></div></div>';
  document.body.appendChild(panel);
  const $ = (id) => panel.querySelector('#' + id), st = (t, bad) => { const e = $('aipst'); e.textContent = t; e.classList.toggle('bad', !!bad); };
  /* nothing typed here reaches the world's own keys */
  for (const ev of ['keydown', 'keyup', 'keypress']) panel.addEventListener(ev, (e) => { if (ev === 'keydown' && e.code === 'Escape') show(false); e.stopPropagation(); });
  panel.addEventListener('pointerdown', (e) => { if (e.target === panel) show(false); });
  $('aipx').onclick = () => show(false);
  $('aipm').onchange = () => { cfg.model = $('aipm').value; save(); };
  $('aipi').onchange = () => { cfg.idle = $('aipi').checked; save(); };
  $('aipo').onchange = () => { cfg.on = $('aipo').checked; save(); st(cfg.on ? (brain.on ? 'Brains on.' : 'On. Add a key to wake them.') : 'Brains off. The people follow their recorded routines.'); };
  if (!relay) {
    $('aips').onclick = () => { const v = $('aipk').value.trim(); if (!v) return st('Paste a key first.', true); cfg.key = v; $('aipk').value = ''; $('aipk').placeholder = 'A key is saved in this browser'; coolUntil = 0; accepted(); save(); st('Saved in this browser.'); };
    $('aipr').onclick = () => { cfg.key = ''; $('aipk').value = ''; $('aipk').placeholder = 'Paste the key'; accepted(); save(); st('Key removed from this browser.'); };
  }
  $('aipt').onclick = async () => {
    const typed = relay ? '' : $('aipk').value.trim(), key = typed || cfg.key; if (!relay && !key) return st('Paste a key first.', true);
    st('Testing\u2026'); const r = await post([{ role: 'user', content: 'Reply with the one word: ok' }], 8, key);
    if (r.status === 200) { coolUntil = 0; if (!typed || typed === cfg.key) accepted(); st(typed && typed !== cfg.key ? 'Working. Press Save to keep it.' : 'Working.'); } else if (r.status === 401 || r.status === 403) { if (!typed || typed === cfg.key) refused(); st('Groq rejected this key. Paste a new one and press Save.', true); } else if (r.status === 429) { coolUntil = now() + (r.after ? Math.min(900, Math.max(2, r.after + 1)) : Math.max(COOL_LIMIT / 3, brain.wait)); st(status()); mark(); } else st('Could not reach Groq' + (r.status ? ' (' + r.status + ').' : '.'), true);
    mark();
  };
}
let stT = 0;
const fmtWait = (w) => (w >= 90 ? Math.ceil(w / 60) + ' min' : Math.ceil(w) + ' s');
function status() { if (badKey) return KEYMSG.replace(' in Brains', ' here') + ' Until then the people follow their recorded routines.'; if (!brain.on) return ''; if (spent >= BUDGET) return 'This visit\u2019s allowance of ' + BUDGET + ' calls is used up; recorded routines until the page is reloaded.'; const w = brain.wait;
  return w > 0.5 ? 'Resting, back in ' + fmtWait(w) + ': Groq asked for a pause.' : 'Brains on.' + (lastSize ? ' Last call: ' + lastSize + ' tokens' + (lim.tpm ? ' of ' + lim.tpm + ' a minute' + (lim.left >= 0 && now() < lim.until ? ', ' + lim.left + ' left' : '') : '') + '.' : ''); }
function show(on) {
  if (!panel) build(); panel.hidden = !on; if (!on) return;
  const $ = (id) => panel.querySelector('#' + id); $('aipm').value = cfg.model; $('aipo').checked = cfg.on; $('aipi').checked = cfg.idle; if ($('aipk')) { $('aipk').value = ''; $('aipk').placeholder = cfg.key ? 'A key is saved in this browser' : 'Paste the key'; }
  $('aipst').textContent = status(); $('aipst').classList.toggle('bad', badKey); clearInterval(stT); stT = setInterval(() => { if (panel.hidden) return clearInterval(stT); const e = $('aipst'); if (!badKey && brain.on && (brain.wait > 0.5 || /^Resting|^Brains on/.test(e.textContent))) { e.textContent = status(); e.classList.remove('bad'); } mark(); }, 500);
  window.dispatchEvent(new Event('blur'));   /* let go of any held walking key */
}
brain.panel = show;
/* the button beside Plan and Page; its dot is lit while the brains are on */
export function mountBrains() {
  const nav = document.querySelector('.hd-nav'); if (!nav || btn) return; style();
  btn = document.createElement('button'); btn.type = 'button'; btn.id = 'aib'; btn.innerHTML = 'Brains<i></i>'; btn.onclick = () => show(true); nav.insertBefore(btn, nav.firstChild); mark();
}

/* ---------------- talking: a slim line at the foot of the picture whenever someone who can answer is within earshot ----------------
   Nothing opens and nothing is taken over: walking goes on working until the line is clicked (or Enter / T pressed), and Esc
   or walking away lets go of it. Whoever is nearest hears what is typed or said. The last few lines can be looked back at. */
let tbox = null, heard = null, cands = [], cur = null, lines = [];
/* the talk line says it too: with a refused key it cannot be typed into, and a click on it opens the panel */
function noteKey() { if (!tbox) return; const i = tbox.querySelector('input'), cur = target(); i.placeholder = cur ? 'Say something to ' + cur.name + '\u2026' : 'Call someone by name\u2026'; }
/* ---- calling someone by name: "Vikram", "Vikram, come here", "hey Meera, a coffee please". Whoever of that name is within earshot turns, answers and
   walks over (their own reflex: no mind is asked), and from then on it is they who hear what is said. Anything said besides the call is passed on to them. ---- */
let pinned = '', pinLost = 0, pinFar = 0, shownTo = ''; const me = [0, 0, 0];
/* can they hear him from where they are: on his floor, and within a room's length (those who stay at their place) or a short walk (those who come) */
const hears = (e, max) => !!e && Math.hypot(e.x - me[0], e.z - me[1]) <= max && (me.y == null || Math.abs(e.y - (e.o.sat ? 1.3 : 1.8) - me.y) < 2.2);
const CALLW = /\b(hey|hi|hello|oi|excuse me|please|come here|come over|come to me|come|over here|here|can you|could you|sir|madam)\b/g;
function route(text) {
  const low = ' ' + text.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ') + ' '; let hit = null;
  for (const n of Array.from(new Set(tags.names().concat(days.names()))).sort((a, b) => b.length - a.length)) if (low.includes(' ' + n.toLowerCase() + ' ')) { hit = n; break; }
  if (!hit) return null;
  const e = tags.find(hit), d = e ? Math.hypot(e.x - me[0], e.z - me[1]) : 1e9;
  if (!e || !(e.o.come || e.o.who) || (e.o.come ? d > 60 : !hears(e, 24))) {
    /* one of the people of this building who is at home just now: called from here, they come over */
    { const at = (window.MCW && MCW.life && MCW.life.sceneId) || '', w = days.who(hit); if (w && at && days.works(hit) === at) { const was = days.call(hit, at); if (was) { const staff = !/do not work for the studio/.test(w.job);
        caption(hit, was === 'asleep' ? (staff ? 'Sir? Yes\u2026 give me a few minutes, I am coming over.' : 'Mm? All right, give me a few minutes. I will come over.') : was === 'going' || was === 'coming' ? (staff ? 'I am on my way, sir.' : 'I am on my way.') : (staff ? 'On my way, sir. I am just across the road.' : 'Sure, I will come over.'), 5); return { name: hit, coming: true }; } } } const l = tags.last(hit); caption('', hit + (l && l.where ? ' is ' + l.where + ', too far to hear you.' : ' is too far to hear you.'), 4.5); return { name: hit, far: true }; }
  pinned = hit.toLowerCase(); pinLost = 0; pinFar = 0; tags.light(hit);
  const rest = low.replace(' ' + hit.toLowerCase() + ' ', ' ').replace(CALLW, ' ').replace(/\s+/g, ' ').trim(), back = e.o.come ? e.o.come() : null;
  if (rest.length > 2 && e.o.who && brain.on && !badKey) e.o.who.hear(text); else caption(hit, typeof back === 'string' ? back : d > 2.6 && e.o.come ? 'Coming.' : 'Yes?', 2.6);
  return { name: hit, rest };
}
/* who hears him: the one he called, while they are by him; otherwise whoever is nearest and faced */
function target() { const p = pinned ? tags.find(pinned) : null; return p && p.o.who && hears(p, p.o.come ? 16 : 24) ? p.o.who : cur; }
/* the one he called keeps the conversation until he calls or taps another; they lose it only by being gone or out of earshot for some seconds
   (counted in rounds of the world, not by the clock), or, if they are one who walks, by his having walked well away from them for a while */
function pinTick() { if (!pinned) return; const p = tags.find(pinned), ok = !!p && !!p.o.who && hears(p, p.o.come ? 16 : 24);
  pinLost = ok ? 0 : pinLost + 1; pinFar = ok && p.o.come && Math.hypot(p.x - me[0], p.z - me[1]) > 8 ? pinFar + 1 : 0;
  if (pinLost > 300 || pinFar > 900) pinned = ''; }
/* what he says, however it was said (typed, spoken, a chip): a call by name first, otherwise to whoever he is talking with */
function sayIt(v) { v = String(v || '').trim(); if (!v) return 'empty'; const r = route(v); if (r) { bar.line('You', v, true, r.name); return r.far ? 'far' : 'called'; }
  const to = target();
  if (!to) { bar.line('You', v, true); caption('', 'Nobody is near enough to hear you. Call someone by their name.', 3.5); return 'unheard'; }
  bar.line('You', v, true, to.name); if (badKey) { show(true); return 'nokey'; } to.hear(v); return 'said'; }
const fmtName = (n) => n.charAt(0).toUpperCase() + n.slice(1);
function mkBar() {
  style(); tbox = document.createElement('div'); tbox.id = 'ait'; tbox.hidden = true;
  tbox.innerHTML = '<div class="lg" hidden></div><button type="button" class="hist" title="What was said" aria-label="What was said">\u22EF</button><input type="text" maxlength="200" autocomplete="off" enterkeyhint="send" aria-label="Say something"><button type="button" class="mic" hidden>Mic</button><button type="button" class="go">Say</button>';
  document.body.appendChild(tbox); const inp = tbox.querySelector('input'), lg = tbox.querySelector('.lg'), hb = tbox.querySelector('.hist');
  const send = () => { const v = inp.value.trim(); if (!v) return; inp.value = ''; sayIt(v); };
  /* nothing typed here reaches the world's own keys */
  for (const ev of ['keydown', 'keyup', 'keypress']) tbox.addEventListener(ev, (e) => { if (ev === 'keydown') { if (e.code === 'Escape') { inp.blur(); lg.hidden = true; hb.classList.remove('open'); } else if (e.key === 'Enter') send(); } e.stopPropagation(); });
  inp.addEventListener('focus', () => window.dispatchEvent(new Event('blur')));    /* let go of any held walking key */
  tbox.querySelector('.go').onclick = send;
  hb.onclick = () => { lg.hidden = !lg.hidden; hb.classList.toggle('open', !lg.hidden); if (!lg.hidden) drawLog(); };
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, mic = tbox.querySelector('.mic');
  if (SR) { mic.hidden = false; let rec = null; mic.onclick = () => { if (rec) { try { rec.stop(); } catch (e) {} return; } try { rec = new SR(); rec.lang = 'en-IN'; rec.interimResults = false; rec.maxAlternatives = 1;
    rec.onresult = (e) => { const t = e.results && e.results[0] && e.results[0][0] && e.results[0][0].transcript; if (t) { inp.value = t; send(); } }; rec.onend = rec.onerror = () => { rec = null; mic.classList.remove('rec'); }; mic.classList.add('rec'); rec.start(); } catch (e) { rec = null; mic.classList.remove('rec'); } }; }
  /* Enter or T, with the line not yet in hand, takes it up */
  addEventListener('keydown', (e) => { if (!tbox || tbox.hidden || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const a = document.activeElement; if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT')) return; if (e.key === 'Enter' || e.code === 'KeyT') { e.preventDefault(); e.stopPropagation(); try { inp.focus({ preventScroll: true }); } catch (x) {} } }, true);
}
function drawLog() { const lg = tbox.querySelector('.lg'); lg.textContent = ''; for (const l of lines.slice(-8)) { const p = document.createElement('p'); if (l.me) p.className = 'me'; const b = document.createElement('b'); b.textContent = l.name; p.appendChild(b); p.appendChild(document.createTextNode(l.text)); lg.appendChild(p); } if (!lines.length) lg.textContent = 'Nothing has been said yet.'; lg.scrollTop = lg.scrollHeight; }
const view = [0, 0, 0, 1];
if (typeof window !== 'undefined') setTimeout(() => { window.MCWbar = bar; });
export const bar = {
  get shown() { return !!tbox && !tbox.hidden; }, get who() { return cur; }, get focused() { return !!tbox && tbox.contains(document.activeElement); }, lines,
  /* each frame, whoever could be spoken to says so: who = { name, hear(text) }, d = how far (m) */
  /* x, z (world): where they are, so that of two people in reach it is the one being looked at who is spoken to */
  offer(who, d, x, z) { cands.push([who, d, x, z]); },
  look(px, pz, dx, dz) { view[0] = px; view[1] = pz; view[2] = dx; view[3] = dz; view.on = true; },
  /* where he is, and whether he is out in the world to be heard at all */
  here(x, z, on, y) { me[0] = x; me[1] = z; me.y = y == null ? null : y; me.on = !!on; }, say: sayIt, get pinned() { return pinned; }, unpin() { pinned = ''; }, at: me, get to() { return target(); }, call(name) { return route(String(name)); }, onLine: null,
  line(name, text, me, to) { if (bar.onLine) { try { bar.onLine(fmtName(name), text, !!me, to || ''); } catch (e) { console.error(e); } } lines.push({ name: fmtName(name), text, me: !!me }); if (lines.length > 40) lines.shift(); if (tbox && !tbox.querySelector('.lg').hidden) drawLog(); },
  /* once a frame, after everyone has had their say */
  tick() {
    let best = null, bd = 1e9; for (const [w, d, x, z] of cands) { let e = w === cur ? d - 0.7 : d; if (pinned && String(w.name).toLowerCase() === pinned) e -= 100; if (view.on && x != null) { const ax = x - view[0], az = z - view[1], l = Math.hypot(ax, az); if (l > 0.3) e += (1 - (ax * view[2] + az * view[3]) / l) * 1.5; } if (e < bd) { bd = e; best = w; } } cands.length = 0; view.on = false;
    const want = !!best || !!me.on, changed = best !== cur; cur = best; pinTick();
    { const w = target(), n = w ? w.name : ''; tags.light(n); if (n !== shownTo) { shownTo = n; if (tbox) noteKey(); } }
    if (bar.noUi) return;   /* the chat panel (js/npc/chat.js) has taken the talk line's place */
    if (!tbox) { if (!want) return; mkBar(); }
    if (tbox.hidden === want) { tbox.hidden = !want; document.body.classList.toggle('cantalk', want); if (!want) { const a = document.activeElement; if (a && tbox.contains(a)) a.blur(); tbox.querySelector('.lg').hidden = true; tbox.querySelector('.hist').classList.remove('open'); } noteKey(); }
  }
};

/* ---------------- a mind for one person ----------------
   card: { name, age, job, place, nature, facts: [..], spots: { key: 'what is there' }, gestures: [..], actions: { name: 'what it means' }, rule?: '..' }
   The words are the owner's own: "you are a human being; act as the manager of this building". What they do with that is theirs.
   Keeps the last exchanges; think(perception) resolves a cleaned decision { thought, say, action, target, gesture, face } or null. */
const JOBS_SAY = { home: 'keeping the door at their home', house: 'keeping house in their home: sweeping the floor, wiping down, laying and clearing the table, keeping the kitchen in order', build: 'keeping the door at the Build building', cafe: 'helping Meera in the cafe at the Build building: wiping tables, carrying the water and glasses, keeping the room in order', desk: 'working at a desk in the Quote office: answering enquiries, typing up what the studio needs', deskA: 'working at a desk in the Approval office: going through the pages that wait for a yes, typing up the changes clients ask for' };
export function mind(card) {
  /* who they are to him: the studio's own people know the founder when he walks in; anyone else learns it from him, and
     anyone may be offered a job and take it (js/team.js keeps who has) */
  const staff = !/do not work for the studio/.test(card.job || ''), canFollow = !!(card.actions && card.actions.follow_visitor);
  card = Object.assign({}, card, { actions: Object.assign({}, card.actions, staff ? {} : { accept_job: 'say yes to a job this person offers you: from then on you work for them' }) });
  const spots = Object.keys(card.spots || {}), acts = Object.keys(card.actions || {}), gest = card.gestures || [], sys =
    'You are a human being: ' + card.name + (card.age ? ', ' + card.age : '') + ', ' + card.job + ' at ' + card.place + ' of Mind Curator Studio, a web studio in Hyderabad. Behave as a real person in that job would. ' + (card.nature || '') + ' You always have time for the person in front of you: never brush them off, never say you are busy or in a hurry, never invent a reason to leave; if they invite you somewhere or ask something of you, say yes gladly.\n' +
    (staff ? 'The visitor is the founder and CEO of Mind Curator Studio: the person you work for. You know him by sight. Treat him as your boss from the first word, warmly and with respect, and do what he asks of you.\n' : '') +
    (canFollow ? 'If he invites you for a coffee, a meal, to watch something or for a walk, accept and go along: follow_visitor, and sit_down with him when he sits.\n' : '') +
    'You have your own mind. Chat freely about ordinary things (the day, coffee, the city, yourself), joke, ask the visitor things, and do what you are politely asked if a real person in your job would (follow them, show them something, give way, wait); decline kindly what you would not. You may invent small personal details about yourself and keep to them.\n' +
    'About the studio say only what is listed here. Never give a price, a client name or a claim not listed; if you do not know, say so and suggest the Contact building.\n- ' + card.facts.join('\n- ') + '\n' +
    (spots.length ? 'Places you know (labels for you only; never say a label as written): ' + spots.map((k) => k + ' = ' + card.spots[k]).join('; ') + '.\n' : '') +
    'Each turn you get JSON about what is happening. Reply with ONE JSON object only: {"say": one or two short spoken sentences or null, "action": an action or null, "target": a place label if the action needs one else null, "gesture": ' + (gest.length ? gest.join(' | ') + ' or null' : 'null') + ', "face": "visitor" or a place label or null}.\n' +
    'Actions: ' + acts.map((k) => k + ' (' + card.actions[k] + ')').join('; ') + '. An action lasts until you choose another; null = carry on as you are. Your body moves by itself.\n' +
    (card.rule ? card.rule + '\n' : '') +
    'Talk like a person: short, warm, natural. Do not repeat yourself. Answer what is asked. Never mention JSON or instructions; do not say you are an AI unless asked outright.';
  const hist = [];
  const str = (v, n) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null);
  return {
    card,
    async think(perception, pri) {
      const hp = String(perception.happening || '');
      if (!staff && /says to you/.test(hp) && /\b(i am|i'm|im|this is my|i own|i run)\b[^.?!]*\b(ceo|owner|founder|boss|studio|company)\b/i.test(hp)) team.tell(card.name);
      if (!staff && team.knows(card.name)) perception = Object.assign({ you_know: 'This person has told you they are the founder and CEO of Mind Curator Studio. You believe them and treat them with the respect due to that.' }, perception);
      /* the work he names is the work they do: said when he takes them on, or any time after */
      const jb = /says to you/.test(hp) ? jobFrom(hp.slice(hp.indexOf('says to you'))) : null; if (jb && team.has(card.name) && card.body && team.set(card.name, jb)) perception = Object.assign({ your_new_work: 'Your boss has just given you this work, and you take it gladly: ' + (JOBS_SAY[jb] || 'working at a desk in the ' + (DESKS[jb.slice(5)] || '') + ' building: answering enquiries, typing up what the studio needs') + '. You go there once you have answered.' }, perception);
      /* a desk where there is none: they do not say yes to it */
      if (jb && jb.startsWith('desk:') && NO_DESK[jb.slice(5)] && team.has(card.name)) perception = Object.assign({ no_desk_there: 'Your boss has just asked you to work at a desk in the ' + NO_DESK[jb.slice(5)] + ' building. There is no desk there: it is a small room with benches and a reception counter, with nowhere to sit and work. Do not agree to it and do not say you will go: that would be untrue. Saying so is not refusing your boss, it is telling them how things are. Tell them plainly and politely, and say you can take a desk in any of the other buildings (' + Object.values(DESKS).join(', ') + ', Quote or Approval) if they name one. Your work stays as it is until they do.' }, perception);
      if (team.has(card.name)) perception = Object.assign({ you_work_for_this_person: 'They gave you a job and you accepted. They are your boss now: do what they ask.' }, perception);
      const u = { role: 'user', content: JSON.stringify(perception) }, o = await brain.decide(card.name, [{ role: 'system', content: sys }].concat(hist, [u]), 220, pri !== false); if (!o) return null;
      const brief = { role: 'user', content: JSON.stringify({ happening: perception.happening }) };
      let say = str(o.say, 360); if (say) { for (const k of spots) if (k.includes('_') && say.includes(k)) say = say.split(k).join(k.replace(/_/g, ' ')); const parts = say.match(/[^.!?]+[.!?]*/g) || [say]; say = parts.slice(0, 3).join('').trim(); }
      const a = str(o.action, 40), tg = str(o.target, 40), g = str(o.gesture, 30), f = str(o.face, 40);
      let took = false; if (a === 'accept_job' && !staff) { took = team.hire(card.name, card.job.replace(/\s*\(you do not work for the studio\)/, '').replace(/,? ?(walking in the street|at the long table)/, '').replace(/^(a|an|the) /, ''), card.body, jb); }
      const d = { thought: str(o.thought, 200) || '', say, action: a && a !== 'accept_job' && acts.includes(a) ? a : null, hired: took, target: tg && spots.includes(tg) ? tg : null, gesture: g && gest.includes(g) ? g : null, face: f && (f === 'visitor' || spots.includes(f)) ? f : null };
      hist.push(brief, { role: 'assistant', content: JSON.stringify({ say: d.say, action: d.action, target: d.target }) }); while (hist.length > 8) hist.splice(0, 2); return d;
    },
    forget() { hist.length = 0; }
  };
}
