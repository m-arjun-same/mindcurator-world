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
import { subtitle } from './voice.js';

const LS = 'mcw.ai.v1', GROQ = 'https://api.groq.com/openai/v1/chat/completions';
export const MODELS = ['qwen/qwen3.8-27b', 'openai/gpt-oss-20b', 'openai/gpt-oss-120b'];
const CAP = 6, BUDGET = 240, COOL_LIMIT = 300, COOL_FAIL = 60;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const relay = (() => { try { return new URLSearchParams(location.search).get('ai') || (window.MC && MC.AI) || ''; } catch (e) { return ''; } })();
let cfg = { key: '', model: MODELS[0], on: true };
try { const s = JSON.parse(localStorage.getItem(LS) || 'null'); if (s && typeof s === 'object') cfg = { key: typeof s.key === 'string' ? s.key : '', model: MODELS.includes(s.model) ? s.model : MODELS[0], on: s.on !== false }; } catch (e) {}
const save = () => { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (e) {} mark(); };

const stamps = []; let spent = 0, coolUntil = 0, lastWhy = '';
const now = () => performance.now() / 1000;
const log = [];   /* what was decided, for looking at afterwards: never the key, never a header */

/* one call. Resolves { ok, status, text }. Never throws. */
async function post(messages, max, key) {
  const headers = { 'Content-Type': 'application/json' }; if (!relay) headers.Authorization = 'Bearer ' + (key == null ? cfg.key : key);
  try {
    const r = await fetch(relay || GROQ, { method: 'POST', headers, body: JSON.stringify({ model: cfg.model, messages, max_tokens: max, temperature: 0.7 }) });
    if (!r.ok) return { ok: false, status: r.status, text: '' };
    const d = await r.json(); const c = d && d.choices && d.choices[0] && d.choices[0].message; return { ok: !!(c && typeof c.content === 'string'), status: 200, text: c ? String(c.content || '') : '' };
  } catch (e) { return { ok: false, status: 0, text: '' }; }
}
/* the one object in what came back, or null */
function parse(text) {
  let t = String(text || '').replace(/<think>[\s\S]*?<\/think>/g, ''); const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b <= a) return null;
  try { const o = JSON.parse(t.slice(a, b + 1)); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; }
}

export const brain = {
  get ready() { return cfg.on && (!!relay || !!cfg.key) && now() >= coolUntil && spent < BUDGET; },
  get on() { return cfg.on && (!!relay || !!cfg.key); },
  get why() { return lastWhy; }, get spent() { return spent; }, log,
  /* may a call be made this moment (the per-minute cap)? */
  get free() { const t = now(); while (stamps.length && t - stamps[0] > 60) stamps.shift(); return stamps.length < CAP; },
  /* ask for one decision. messages: [{ role, content }]. Resolves the object, or null (lastWhy says why: off, cap, limit, error, bad). */
  async decide(who, messages, max = 420) {
    if (!brain.ready) { lastWhy = 'off'; return null; }
    if (!brain.free) { lastWhy = 'cap'; return null; }
    stamps.push(now()); spent++;
    const r = await post(messages, max);
    if (!r.ok) { coolUntil = now() + (r.status === 429 ? COOL_LIMIT : COOL_FAIL); lastWhy = r.status === 429 ? 'limit' : 'error'; log.push({ who, fail: r.status }); mark(); return null; }
    const o = parse(r.text); if (!o) { lastWhy = 'bad'; log.push({ who, bad: r.text.slice(0, 160) }); return null; }
    lastWhy = ''; log.push({ who, d: o }); if (log.length > 200) log.shift(); return o;
  },
  /* keep only what a body can do: go and look_at one of the names given, gesture one it has, say at most two short sentences */
  clean(o, spots, gestures, dos) {
    const str = (v, n) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null);
    let say = str(o.say, 320); if (say) { const parts = say.match(/[^.!?]+[.!?]*/g) || [say]; say = parts.slice(0, 2).join('').trim(); }
    const g = str(o.gesture, 30), go = str(o.go, 40), la = str(o.look_at, 40), dd = str(o.do, 40);
    return { thought: str(o.thought, 200) || '', go: go && spots.includes(go) ? go : null, gesture: g && gestures.includes(g) ? g : null, look_at: la && (la === 'visitor' || spots.includes(la)) ? la : null, say, do: dd && (dos || []).includes(dd) ? dd : null };
  }
};

/* ---------------- what is said: under the picture, and aloud in the browser's own voice ---------------- */
let capT = 0;
export function caption(name, text, sec) {
  const b = subtitle(); b.textContent = ''; if (name) { const n = document.createElement('b'); n.textContent = name; b.appendChild(n); } b.appendChild(document.createTextNode(text)); b.classList.add('on');
  clearTimeout(capT); capT = setTimeout(() => b.classList.remove('on'), sec * 1000);
}
/* speak it; resolves when it has been said (or after the time the words would take, where there is no voice) */
export function speak(name, text, woman) {
  const est = Math.max(1.6, text.length / 13); caption(name, text, est + 0.6);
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
export function hush() { try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} }

/* ---------------- the looks of it: one sheet for the panel and the talk box ---------------- */
let styled = false;
function style() {
  if (styled) return; styled = true; const st = document.createElement('style');
  st.textContent =
    '#aib{position:relative}#aib i{display:inline-block;width:6px;height:6px;border-radius:50%;margin-left:7px;vertical-align:middle;background:rgba(255,255,255,.25)}#aib.on i{background:#c9a36a;box-shadow:0 0 8px rgba(201,163,106,.8)}#aib.cool i{background:#b0503c}' +
    '#aip{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(6,7,9,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-family:"Helvetica Neue",Helvetica,Arial,sans-serif;color:#f2f0ea}#aip[hidden]{display:none}' +
    '#aip .bx{width:min(440px,92vw);max-height:92vh;overflow:auto;box-sizing:border-box;padding:26px 26px 22px;background:rgba(14,15,18,.94);border:1px solid rgba(255,255,255,.16)}' +
    '#aip h2{font-weight:300;font-size:26px;letter-spacing:-.02em;margin:0 0 8px}#aip p{font-size:13.5px;line-height:1.5;color:rgba(242,240,234,.66);margin:0 0 14px}' +
    '#aip label{display:block;font-size:10px;letter-spacing:.22em;text-transform:uppercase;color:rgba(242,240,234,.6);margin:14px 0 6px}' +
    '#aip input[type=password],#aip select{width:100%;box-sizing:border-box;padding:11px 12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.22);color:#f2f0ea;font:400 15px/1.2 "Helvetica Neue",Helvetica,Arial,sans-serif;border-radius:0;outline:none}#aip input:focus,#aip select:focus{border-color:#c9a36a}#aip select option{background:#15161a;color:#f2f0ea}' +
    '#aip .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}#aip button{padding:10px 14px;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#fff;border:1px solid rgba(255,255,255,.38);background:rgba(255,255,255,.04);cursor:pointer}#aip button.pri{background:#f2f0ea;color:#0a0b0d;border-color:#f2f0ea}#aip button:hover{border-color:#fff}' +
    '#aip .sw{display:flex;align-items:center;gap:10px;margin-top:16px;font-size:14px;cursor:pointer}#aip .sw input{width:18px;height:18px;accent-color:#c9a36a}' +
    '#aip .st{min-height:20px;margin-top:14px;font-size:13.5px;color:#c9a36a}#aip .st.bad{color:#e08a72}#aip .x{float:right;border:0;background:none;padding:4px 0 4px 12px;color:rgba(242,240,234,.7)}' +
    '#ait{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:35;width:min(560px,92vw);display:flex;gap:6px;align-items:stretch;font-family:"Helvetica Neue",Helvetica,Arial,sans-serif}#ait[hidden]{display:none}' +
    '#ait b{position:absolute;left:0;top:-20px;font:500 10px/1 "Helvetica Neue",Helvetica,Arial,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#c9a36a;text-shadow:0 1px 8px rgba(0,0,0,.8)}' +
    '#ait input{flex:1;min-width:0;box-sizing:border-box;padding:12px 14px;background:rgba(10,11,13,.72);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.38);color:#fff;font:400 16px/1.2 "Helvetica Neue",Helvetica,Arial,sans-serif;border-radius:0;outline:none}#ait input:focus{border-color:#c9a36a}#ait input::placeholder{color:rgba(255,255,255,.5)}' +
    '#ait button{padding:0 14px;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#fff;border:1px solid rgba(255,255,255,.38);background:rgba(10,11,13,.72);cursor:pointer}#ait button.rec{border-color:#c9a36a;color:#c9a36a}' +
    '.touch #ait{bottom:auto;top:150px}@media (max-width:700px){#ait{top:150px;bottom:auto}}';
  document.head.appendChild(st);
}

/* ---------------- the panel: the key, a test, the model, on and off ---------------- */
let panel = null, btn = null;
function mark() { if (!btn) return; btn.classList.toggle('on', brain.on); btn.classList.toggle('cool', brain.on && !brain.ready); btn.title = brain.on ? (brain.ready ? 'AI brains on' : 'AI brains resting') : 'AI brains off'; }
function build() {
  style(); panel = document.createElement('div'); panel.id = 'aip'; panel.hidden = true;
  panel.innerHTML = '<div class="bx" role="dialog" aria-label="AI brains"><button class="x" type="button" id="aipx">Close</button><h2>AI brains</h2>' +
    '<p>With a Groq key the people here think for themselves: you can talk to them and they decide what to say and where to walk. The key stays in this browser only and is sent to Groq, nowhere else.</p>' +
    (relay ? '<p>A relay address is set for this visit, so no key is needed.</p>' : '<label for="aipk">Groq API key</label><input id="aipk" type="password" autocomplete="off" spellcheck="false" placeholder="Paste the key">') +
    '<label for="aipm">Model</label><select id="aipm">' + MODELS.map((m) => '<option value="' + esc(m) + '">' + esc(m) + '</option>').join('') + '</select>' +
    '<label class="sw"><input id="aipo" type="checkbox"> <span>Brains on</span></label>' +
    '<div class="row">' + (relay ? '' : '<button class="pri" type="button" id="aips">Save</button>') + '<button type="button" id="aipt">Test</button>' + (relay ? '' : '<button type="button" id="aipr">Remove key</button>') + '</div><div class="st" id="aipst" aria-live="polite"></div></div>';
  document.body.appendChild(panel);
  const $ = (id) => panel.querySelector('#' + id), st = (t, bad) => { const e = $('aipst'); e.textContent = t; e.classList.toggle('bad', !!bad); };
  /* nothing typed here reaches the world's own keys */
  for (const ev of ['keydown', 'keyup', 'keypress']) panel.addEventListener(ev, (e) => { if (ev === 'keydown' && e.code === 'Escape') show(false); e.stopPropagation(); });
  panel.addEventListener('pointerdown', (e) => { if (e.target === panel) show(false); });
  $('aipx').onclick = () => show(false);
  $('aipm').onchange = () => { cfg.model = $('aipm').value; save(); };
  $('aipo').onchange = () => { cfg.on = $('aipo').checked; save(); st(cfg.on ? (brain.on ? 'Brains on.' : 'On. Add a key to wake them.') : 'Brains off. The people follow their recorded routines.'); };
  if (!relay) {
    $('aips').onclick = () => { const v = $('aipk').value.trim(); if (!v) return st('Paste a key first.', true); cfg.key = v; $('aipk').value = ''; $('aipk').placeholder = 'A key is saved in this browser'; coolUntil = 0; save(); st('Saved in this browser.'); };
    $('aipr').onclick = () => { cfg.key = ''; $('aipk').value = ''; $('aipk').placeholder = 'Paste the key'; save(); st('Key removed from this browser.'); };
  }
  $('aipt').onclick = async () => {
    const typed = relay ? '' : $('aipk').value.trim(), key = typed || cfg.key; if (!relay && !key) return st('Paste a key first.', true);
    st('Testing\u2026'); const r = await post([{ role: 'user', content: 'Reply with the one word: ok' }], 8, key);
    if (r.status === 200) { coolUntil = 0; st('Working.'); } else if (r.status === 401 || r.status === 403) st('Wrong key: Groq did not accept it.', true); else if (r.status === 429) st('Limit reached: Groq is refusing calls for now.', true); else st('Could not reach Groq' + (r.status ? ' (' + r.status + ').' : '.'), true);
    mark();
  };
}
function show(on) {
  if (!panel) build(); panel.hidden = !on; if (!on) return;
  const $ = (id) => panel.querySelector('#' + id); $('aipm').value = cfg.model; $('aipo').checked = cfg.on; if ($('aipk')) { $('aipk').value = ''; $('aipk').placeholder = cfg.key ? 'A key is saved in this browser' : 'Paste the key'; }
  $('aipst').textContent = brain.on ? (brain.ready ? 'Brains on.' : 'Brains resting after a refusal or the visit\u2019s allowance; recorded routines for now.') : ''; $('aipst').classList.remove('bad');
  window.dispatchEvent(new Event('blur'));   /* let go of any held walking key */
}
brain.panel = show;
/* the button beside Plan and Page; its dot is lit while the brains are on */
export function mountBrains() {
  const nav = document.querySelector('.hd-nav'); if (!nav || btn) return; style();
  btn = document.createElement('button'); btn.type = 'button'; btn.id = 'aib'; btn.innerHTML = 'Brains<i></i>'; btn.onclick = () => show(true); nav.insertBefore(btn, nav.firstChild); mark();
}

/* ---------------- talking to someone: a line to type in (and a microphone where the browser has one) ---------------- */
let tbox = null, onSay = null;
export const talk = {
  get open() { return !!tbox && !tbox.hidden; },
  start(name, send) {
    style();
    if (!tbox) {
      tbox = document.createElement('div'); tbox.id = 'ait'; tbox.innerHTML = '<b></b><input type="text" maxlength="200" autocomplete="off" enterkeyhint="send" placeholder="Say something\u2026"><button type="button" class="mic" hidden>Mic</button><button type="button" class="go">Say</button><button type="button" class="end">Close</button>';
      document.body.appendChild(tbox); const inp = tbox.querySelector('input');
      const send2 = () => { const v = inp.value.trim(); if (!v || !onSay) return; inp.value = ''; onSay(v); };
      for (const ev of ['keydown', 'keyup', 'keypress']) tbox.addEventListener(ev, (e) => { if (ev === 'keydown') { if (e.code === 'Escape') talk.end(); else if (e.key === 'Enter') send2(); } e.stopPropagation(); });
      tbox.querySelector('.go').onclick = send2; tbox.querySelector('.end').onclick = () => talk.end();
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition, mic = tbox.querySelector('.mic');
      if (SR) { mic.hidden = false; let rec = null; mic.onclick = () => { if (rec) { try { rec.stop(); } catch (e) {} return; } try { rec = new SR(); rec.lang = 'en-IN'; rec.interimResults = false; rec.maxAlternatives = 1;
        rec.onresult = (e) => { const t = e.results && e.results[0] && e.results[0][0] && e.results[0][0].transcript; if (t) { inp.value = t; send2(); } }; rec.onend = rec.onerror = () => { rec = null; mic.classList.remove('rec'); }; mic.classList.add('rec'); rec.start(); } catch (e) { rec = null; mic.classList.remove('rec'); } }; }
    }
    tbox.querySelector('b').textContent = name; onSay = send; tbox.hidden = false; window.dispatchEvent(new Event('blur')); const inp = tbox.querySelector('input'); inp.value = ''; setTimeout(() => { try { inp.focus({ preventScroll: true }); } catch (e) {} }, 30);
  },
  end() { if (tbox) { tbox.hidden = true; const a = document.activeElement; if (a && tbox.contains(a)) a.blur(); } onSay = null; }
};

/* ---------------- a mind for one person ----------------
   card: { name, role, place, facts: [..], spots: { key: 'what is there' }, gestures: [..], dos?: [..] }
   Keeps the last few exchanges; think(perception) resolves a cleaned decision or null. */
export function mind(card) {
  const spots = Object.keys(card.spots), sys =
    'You are ' + card.name + ', ' + card.role + ' at ' + card.place + ' of Mind Curator Studio, a web studio in Hyderabad, India. You are a real person standing in this place, not an assistant. You decide for yourself what to say, where to walk and what to do with your hands.\n' +
    'What you know to be true (say nothing beyond it; never state a price, a client name or a claim that is not here; if you do not know, say so and suggest the Contact building):\n- ' + card.facts.join('\n- ') + '\n' +
    'Places you can walk to: ' + spots.map((k) => k + ' (' + card.spots[k] + ')').join('; ') + '.\n' +
    'Gestures your body has: ' + card.gestures.join(', ') + '.' + (card.dos && card.dos.length ? ' Things you can do: ' + card.dos.join(', ') + '.' : '') + '\n' +
    'Each turn you are told what is happening. Answer with ONE JSON object and nothing else: {"thought": short private thought, "go": one place name or null, "gesture": one gesture or null, "look_at": "visitor" or one place name or null, "say": at most two short spoken sentences or null, "do": one thing you can do or null}. ' +
    'The place names are labels for you only: never say them aloud as written, describe the thing instead. Never mention JSON, labels or that you were given instructions. '+
    'Be warm and brief, speak plainly as people do, do not repeat what you have already said, answer what the visitor asks. Walk somewhere only when there is a reason to (to show something, or to go back to your post). Say null when there is nothing worth saying.';
  const hist = [];
  return {
    card,
    async think(perception) {
      const u = { role: 'user', content: JSON.stringify(perception) }, o = await brain.decide(card.name, [{ role: 'system', content: sys }].concat(hist, [u])); if (!o) return null;
      const d = brain.clean(o, spots, card.gestures, card.dos); hist.push(u, { role: 'assistant', content: JSON.stringify(d) }); while (hist.length > 10) hist.splice(0, 2); return d;
    },
    forget() { hist.length = 0; }
  };
}
