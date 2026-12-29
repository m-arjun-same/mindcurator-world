/* Mind Curator World — speech. A building's lines are one small mp3 (assets/voice/<id>.mp3) and a json saying where each
   line is in it and what it says. They are fetched when the building's people are, and dropped with them. A line plays
   with its words underneath, sentence by sentence; with no sound (blocked, or no audio at all) the words still run. */
const ver = () => '?v=' + (window.MC && (MC.PIN || MC.V) || 1);
let box = null;
export function subtitle() {
  if (box) return box;
  const st = document.createElement('style');
  st.textContent = '#mcw-sub{position:fixed;left:50%;bottom:104px;transform:translateX(-50%);max-width:min(720px,88vw);padding:10px 16px 11px;background:rgba(11,12,15,.78);color:#f2f0ea;font:400 17px/1.4 "Helvetica Neue",Helvetica,Arial,sans-serif;letter-spacing:.01em;border-radius:3px;text-align:center;pointer-events:none;opacity:0;transition:opacity .25s;z-index:30;box-sizing:border-box}' +
    '#mcw-sub.on{opacity:1}#mcw-sub b{display:block;font:500 11px/1.2 "Helvetica Neue",Helvetica,Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#c9a36a;margin-bottom:4px}' +
    /* a phone: up beside the map, clear of the one speaking and of the boards on the walls */
    '@media (max-width:700px){#mcw-sub{bottom:auto;top:74px;left:12px;transform:none;max-width:calc(100vw - 136px);text-align:left;font-size:14px;line-height:1.35;padding:7px 11px 8px}}';
  document.head.appendChild(st); box = document.createElement('div'); box.id = 'mcw-sub'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); return box;
}

export function createVoice() {
  const sets = new Map(); let ctx = null, cur = null, gain = null;
  const audio = () => { if (ctx) return ctx; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; try { ctx = new AC(); gain = ctx.createGain(); gain.connect(ctx.destination); } catch (e) { ctx = null; } return ctx; };
  function stop() { if (!cur) return; try { if (cur.src) cur.src.stop(); } catch (e) {} const c = cur; cur = null; subtitle().classList.remove('on'); c.res(false); }
  return {
    /* fetch a building's lines; resolves to true when they can be spoken (or at least shown) */
    load(id) {
      if (sets.has(id)) return sets.get(id).ready;
      const s = { man: null, buf: null, ready: null }; sets.set(id, s);
      s.ready = fetch('assets/voice/' + id + '.json' + ver()).then((r) => r.json()).then((man) => { s.man = man;
        const c = audio(); if (!c) return true;
        return fetch('assets/voice/' + id + '.mp3' + ver()).then((r) => r.arrayBuffer()).then((ab) => new Promise((res) => c.decodeAudioData(ab, (b) => { s.buf = b; res(true); }, () => res(true)))).catch(() => true); }).catch(() => false);
      return s.ready;
    },
    unload(id) { if (cur && cur.id === id) stop(); sets.delete(id); },
    /* whoever is speaking stops, whichever place they belong to (the visitor has left) */
    hush() { stop(); },
    /* what each of someone's lines says, as plain text: { key: 'words' } */
    lines(id, who) { const s = sets.get(id), m = s && s.man && s.man[who], out = {}; if (m) for (const k in m) out[k] = m[k].s.join(' '); return out; },
    has(id, who, key) { const s = sets.get(id); return !!(s && s.man && s.man[who] && s.man[who][key]); },
    get busy() { return !!cur; }, get who() { return cur ? cur.who : ''; },
    /* say a line. name: shown over the words. Resolves true when it has been said, false if cut off. */
    say(id, who, key, name, vol = 1) {
      const s = sets.get(id), ln = s && s.man && s.man[who] && s.man[who][key]; if (!ln) return Promise.resolve(false);
      stop();
      return new Promise((res) => {
        const total = ln.s.reduce((n, t) => n + t.length + 6, 0); let at = 0; const cues = ln.s.map((t) => { const c = { t: at, text: t }; at += (t.length + 6) / total * ln.d; return c; });
        cur = { id, who, t: 0, d: ln.d, cues, i: -1, res, src: null, name: name || '' };
        const c = (window.MCW && MCW.muted) ? null : ctx; if (c && s.buf) {   /* muted: the words still run, silently */ try { if (c.state === 'suspended') c.resume(); const src = c.createBufferSource(); src.buffer = s.buf; src.connect(gain); gain.gain.value = vol; src.start(0, ln.t, ln.d); cur.src = src; } catch (e) {} }
      });
    },
    stop,
    /* how loud the one speaking is heard (0..1), set each frame from how far away he is */
    volume(v) { if (gain && cur) gain.gain.value = Math.max(0, Math.min(1, v)); },
    tick(dt) {
      if (!cur) return; cur.t += dt; const b = subtitle();
      let i = cur.i; while (i + 1 < cur.cues.length && cur.cues[i + 1].t <= cur.t) i++;
      if (i !== cur.i) { cur.i = i; b.textContent = ''; if (cur.name) { const n = document.createElement('b'); n.textContent = cur.name; b.appendChild(n); } b.appendChild(document.createTextNode(cur.cues[i].text)); b.classList.add('on'); }
      if (cur.t >= cur.d + 0.25) { const c = cur; cur = null; b.classList.remove('on'); c.res(true); }
    },
    dispose() { stop(); sets.clear(); }
  };
}
