/* Mind Curator World — who the visitor comes in as: the CEO (the man, as ever) or the client (the coded character, js/client/coded.js).

   ?client   comes in as the client, whatever was chosen before in this browser.
   ?ceo      comes in as the CEO, whatever was chosen before.
   ?choose   the start screen offers the two, the one kept in this browser marked; the choice is kept and a reload comes back as it.
             (With ?client or ?ceo as well, that one is who he is now; choosing the other opens the address again without it.)
   None:     the same choice on the plain address, the one kept in this browser marked (the CEO if none was kept). */
const KEY = 'mcw.who.v1';
let qs; try { qs = new URLSearchParams(location.search); } catch (e) { qs = new URLSearchParams(''); }
const kept = () => { try { return localStorage.getItem(KEY) === 'client' ? 'client' : 'ceo'; } catch (e) { return 'ceo'; } };
/* said on the screen (and, with ?dbg, a standing line of how he is): made here, in a file that is always loaded, so that neither depends on the client's own files having come */
let noteEl = null, noteT = 0, dbgEl = null;
const V = () => 'v' + ((typeof window !== 'undefined' && window.MC && window.MC.V) || '?');
export const who = {
  get dbgOn() { return qs.has('dbg'); }, ver: V,
  /* a line across the top; secs: how long it stays (0: until it is changed) */
  note(t, secs) { try { if (!noteEl) { noteEl = document.createElement('div'); noteEl.id = 'whonote'; noteEl.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:60;max-width:86vw;padding:9px 14px;border-radius:999px;background:#fff;box-shadow:0 16px 42px rgba(20,16,10,.2);border:1px solid rgba(20,22,26,.12);font-weight:650;color:#14161a;font:400 13px/1.35 "Helvetica Neue",Helvetica,Arial,sans-serif;text-align:center;pointer-events:none'; document.body.appendChild(noteEl); }
    noteEl.textContent = t || ''; noteEl.hidden = !t; clearTimeout(noteT); if (t && secs) noteT = setTimeout(() => { if (noteEl.textContent === t) noteEl.hidden = true; }, secs * 1000); } catch (e) {} },
  /* ?dbg: one line, top left, for a check made by eye with no console to read. Returns the element (null without ?dbg) */
  dbg(t) { try { if (!qs.has('dbg')) return null; if (!dbgEl) { dbgEl = document.createElement('div'); dbgEl.id = 'whodbg'; dbgEl.style.cssText = 'position:fixed;left:8px;top:8px;z-index:61;padding:5px 8px;border-radius:6px;background:rgba(11,12,16,.8);color:#14161a;font:12px/1.3 ui-monospace,Menlo,Consolas,monospace;pointer-events:none;max-width:92vw'; document.body.appendChild(dbgEl); }
    if (t != null && dbgEl.textContent !== t) dbgEl.textContent = t; return dbgEl; } catch (e) { return null; } },
  get choose() { return qs.has('choose'); },
  /* the address itself names him, as against the choice merely marked on the start screen: only then are the client's files fetched before the start */
  get forced() { return qs.has('client') || qs.has('ceo'); },
  get kind() { return qs.has('client') ? 'client' : qs.has('ceo') ? 'ceo' : kept(); },
  keep(k) { try { localStorage.setItem(KEY, k === 'client' ? 'client' : 'ceo'); } catch (e) {} },
  /* the two names above "Hold to start". Choosing the other one keeps it and opens the world again as that one. */
  mount() {
    try {
      const go = document.querySelector('#start .st-go'), ig = document.getElementById('ignite'); if (!go || !ig || document.getElementById('whopick')) return;
      const box = document.createElement('div'); box.id = 'whopick'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Come in as');
      box.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px 22px;justify-content:flex-end;align-items:center;font-size:12px;letter-spacing:.3em;text-transform:uppercase';
      const lab = document.createElement('span'); lab.textContent = 'Come in as'; lab.style.cssText = 'opacity:.55'; box.appendChild(lab);
      const now = who.kind;
      for (const [k, name] of [['ceo', 'CEO'], ['client', 'Client']]) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.setAttribute('aria-pressed', String(k === now));
        b.style.cssText = 'font:inherit;letter-spacing:.18em;text-transform:uppercase;font-weight:800;padding:9px 18px;border-radius:999px;cursor:pointer;border:1px solid ' + (k === now ? '#f26a1b;background:#f26a1b;color:#fff' : 'rgba(20,22,26,.25);background:rgba(255,255,255,.9);color:#14161a') + ';min-height:44px;padding:12px 2px;cursor:pointer;opacity:' + (k === now ? 1 : 0.6);
        b.addEventListener('click', () => { if (k === who.kind) return; who.keep(k); if (qs.has('client') || qs.has('ceo')) { const q = new URLSearchParams(location.search); q.delete('client'); q.delete('ceo'); const t = q.toString().replace(/=(?=&|$)/g, ''); location.replace(location.pathname + (t ? '?' + t : '') + location.hash); } else location.reload(); });
        box.appendChild(b);
      }
      go.insertBefore(box, ig);
    } catch (e) { console.info('who: no chooser (' + (e && e.message || e) + ')'); }
  }
};
/* the status line is there from the first moment, whoever he turns out to be */
try { const say = () => who.dbg(V() + ' \u00b7 asked for the ' + who.kind + ' \u00b7 the world is loading'); if (typeof document !== 'undefined' && qs.has('dbg')) { if (document.body) say(); else addEventListener('DOMContentLoaded', say); } } catch (e) {}
