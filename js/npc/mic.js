/* Mind Curator World — the microphone. Off, always on, or held with V; the choice is kept in this browser.
   It listens with the browser's own speech recognition (nothing is fetched, no key): continuous, started again whenever
   the browser lets it drop, English as spoken in India first and American English if that is not offered. What is being
   heard is shown as it comes, with a small meter of how loud the room is. A finished sentence goes the way typed words go
   (js/npc/brain.js, bar.say): to the one whose name is in it, otherwise to whoever he is talking with.
   While one of the people is speaking aloud it does not listen, so they never hear themselves. */
import { bar, caption } from './brain.js?v=221roadclear1';

const KEY = 'mcw.mic.v1', MODES = ['off', 'on', 'hold'], LABEL = { off: 'Mic off', on: 'Mic on', hold: 'Hold V' };
const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
let mode = 'off', btn = null, strip = null, words = null, bars = null, rec = null, running = false, want = false, held = false, lang = 'en-IN', denied = false, restartT = 0, clearT = 0;
let stream = null, actx = null, ana = null, buf = null, level = 0, lastWords = '';
try { const m = localStorage.getItem(KEY); if (MODES.includes(m)) mode = m; } catch (e) {}

function style() {
  const st = document.createElement('style');
  st.textContent = '#micb{position:relative}#micb i{display:inline-block;width:6px;height:6px;border-radius:50%;margin-left:7px;vertical-align:middle;background:rgba(255,255,255,.25)}#micb.live i{background:#6fcf8a;box-shadow:0 0 8px rgba(111,207,138,.8)}#micb.wait i{background:#c9a36a}#micb.no i{background:#e0563c}' +
    '#mics{position:fixed;left:50%;bottom:178px;transform:translateX(-50%);z-index:35;max-width:min(520px,92vw);display:flex;gap:10px;align-items:center;padding:6px 12px;background:rgba(10,11,13,.66);border:1px solid rgba(255,255,255,.2);color:#fff;font:400 13px/1.3 "Helvetica Neue",Helvetica,Arial,sans-serif;pointer-events:none}#mics[hidden]{display:none}' +
    '#mics .mt{display:flex;gap:2px;align-items:flex-end;height:14px;flex:none}#mics .mt b{display:block;width:3px;height:2px;background:#6fcf8a;border-radius:1px;transition:height .08s}#mics.mute .mt b{background:rgba(255,255,255,.35)}' +
    '#mics .wd{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}#mics .wd.dim{color:rgba(255,255,255,.6)}' +
    '.touch #mics{bottom:264px}@media (max-width:700px){#micb{font-size:0!important;padding:10px 4px!important}#micb i{width:8px;height:8px;margin:0}#mics,.touch #mics{left:12px;right:12px;transform:none;max-width:none;bottom:auto;top:112px}}';
  document.head.appendChild(st);
}
const speaking = () => { try { return !!(window.speechSynthesis && window.speechSynthesis.speaking); } catch (e) { return false; } };
const typing = () => { const a = document.activeElement; return !!a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT'); };
function show(text, dim) { if (!strip) return; if (mic.onWords) mic.onWords(text, dim); lastWords = text; words.textContent = text; words.classList.toggle('dim', !!dim); }
function mark() { if (!btn) return; btn.firstChild.nodeValue = LABEL[mode]; btn.classList.toggle('live', running && !mic.paused); btn.classList.toggle('wait', mode !== 'off' && !(running && !mic.paused) && !denied && !!SR); btn.classList.toggle('no', mode !== 'off' && (!SR || denied)); btn.title = mode === 'off' ? 'Microphone off. Click: always on.' : mode === 'on' ? 'Microphone always on. Click: hold V to talk.' : 'Hold V to talk. Click: off.';
  if (strip) { strip.hidden = mode === 'off' || !SR || denied; strip.classList.toggle('mute', !running || mic.paused); if (!strip.hidden && !lastWords) show(mode === 'hold' && !held ? 'Hold V and speak' : mic.paused ? '\u2026' : 'Listening\u2026', true); } }

/* how loud: the same microphone, read for the meter only (asked for once the microphone is switched on) */
function meterOn() { if (stream || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return; stream = 1;
  navigator.mediaDevices.getUserMedia({ audio: true }).then((s) => { stream = s; if (mode === 'off') return meterOff(); const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; actx = new AC(); ana = actx.createAnalyser(); ana.fftSize = 256; buf = new Uint8Array(ana.fftSize); actx.createMediaStreamSource(s).connect(ana); }).catch(() => { stream = null; }); }
function meterOff() { try { if (stream && stream.getTracks) for (const t of stream.getTracks()) t.stop(); if (actx) actx.close(); } catch (e) {} stream = null; actx = null; ana = null; level = 0; }

function start() {
  if (!SR || running || denied) return; try {
    rec = new SR(); rec.lang = lang; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
    rec.onstart = () => { running = true; mark(); };
    rec.onresult = (e) => { if (mic.paused) return; let fin = '', mid = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i], t = r[0] && r[0].transcript || ''; if (r.isFinal) fin += t; else mid += t; } if (mid) { show(mid, true); clearT = performance.now() + 4000; } if (fin.trim()) mic.heard(fin); };
    rec.onerror = (e) => { const c = e && e.error; if (c === 'not-allowed' || c === 'service-not-allowed') { denied = true; caption('', 'The browser did not allow the microphone. Allow it for this page, then switch the mic on again.', 6); } else if (c === 'language-not-supported' && lang !== 'en-US') lang = 'en-US'; };
    rec.onend = () => { running = false; rec = null; mark(); restartT = performance.now() + 350; };
    rec.start();
  } catch (e) { running = false; rec = null; restartT = performance.now() + 1000; }
}
function stop() { if (rec) { try { rec.stop(); } catch (e) {} } }

export const mic = {
  onWords: null, get mode() { return mode; }, get can() { return !!SR; }, get problem() { return mode === 'off' ? '' : !SR ? 'This browser cannot listen (no speech recognition; Chrome, Edge and Safari have it). Type instead.' : denied ? 'The microphone is blocked for this page. Allow it in the browser\u2019s site settings, then tap Mic again.' : ''; }, get running() { return running; }, get level() { return level; }, paused: false,
  set(m) { if (!MODES.includes(m)) return; mode = m; denied = false; lastWords = ''; try { localStorage.setItem(KEY, m); } catch (e) {}
    if (m !== 'off' && !SR) caption('', 'This browser cannot listen: it has no speech recognition (Chrome, Edge and Safari do). Typing works as before.', 7);
    if (m === 'off') { stop(); meterOff(); } else if (SR) meterOn(); mark(); },
  next() { mic.set(MODES[(MODES.indexOf(mode) + 1) % MODES.length]); },
  /* a finished sentence, however it got here (the recogniser, or a test putting words in its mouth) */
  heard(text) { text = String(text || '').trim(); if (!text) return 'empty'; const r = bar.say(text); show(r === 'unheard' ? text + '  \u00b7 nobody heard' : r === 'far' ? text + '  \u00b7 too far' : text, r === 'unheard' || r === 'far'); clearT = performance.now() + 5000; return r; },
  mount() { const nav = document.querySelector('.hd-nav'); if (!nav || btn) return; style();
    btn = document.createElement('button'); btn.type = 'button'; btn.id = 'micb'; btn.innerHTML = 'Mic<i></i>'; btn.onclick = () => { mic.next(); btn.blur(); }; nav.insertBefore(btn, nav.firstChild);
    strip = document.createElement('div'); strip.id = 'mics'; strip.hidden = true; strip.innerHTML = '<span class="mt"><b></b><b></b><b></b><b></b><b></b></span><span class="wd"></span>'; document.body.appendChild(strip); words = strip.querySelector('.wd'); bars = Array.from(strip.querySelectorAll('.mt b'));
    addEventListener('keydown', (e) => { if (e.code !== 'KeyV' || e.repeat || mode !== 'hold' || typing() || e.ctrlKey || e.metaKey || e.altKey) return; held = true; lastWords = ''; mark(); });
    addEventListener('keyup', (e) => { if (e.code === 'KeyV' && held) { held = false; lastWords = ''; mark(); } });
    addEventListener('blur', () => { held = false; });
    if (mode !== 'off' && SR) meterOn(); mark(); },
  /* each frame: out in the world or not */
  tick(out) {
    if (!btn) return; const t = performance.now(), sp = speaking(); want = out && !denied && (mode === 'on' || (mode === 'hold' && held));
    if (sp !== mic.paused) { mic.paused = sp; if (sp && rec) { try { rec.abort(); } catch (e) {} } restartT = t + 400; mark(); }
    if (want && !sp && !running && !rec && t > restartT) start(); else if ((!want || sp) && running) stop();
    if (ana && !strip.hidden) { ana.getByteTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; s += v * v; } level = level * 0.6 + Math.min(1, Math.sqrt(s / buf.length) * 5) * 0.4; for (let i = 0; i < bars.length; i++) bars[i].style.height = (2 + Math.max(0, Math.min(1, level * 1.6 - i * 0.14)) * 12).toFixed(0) + 'px'; }
    if (clearT && t > clearT) { clearT = 0; lastWords = ''; mark(); }
  }
};
if (typeof window !== 'undefined') window.MCWmic = mic;
