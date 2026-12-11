/* Mind Curator World — who the visitor comes in as: the CEO (the man, as ever) or the client (the skater, js/client/).

   ?client   comes in as the client, whatever was chosen before in this browser.
   ?ceo      comes in as the CEO, whatever was chosen before.
   ?choose   the start screen offers the two, the one kept in this browser marked; the choice is kept and a reload comes back as it.
             (With ?client or ?ceo as well, that one is who he is now; choosing the other opens the address again without it.)
   None:     the CEO, whatever was chosen before. (The choice is not yet offered on the plain address.) */
const KEY = 'mcw.who.v1';
let qs; try { qs = new URLSearchParams(location.search); } catch (e) { qs = new URLSearchParams(''); }
const kept = () => { try { return localStorage.getItem(KEY) === 'client' ? 'client' : 'ceo'; } catch (e) { return 'ceo'; } };
export const who = {
  get choose() { return qs.has('choose'); },
  get kind() { return qs.has('client') ? 'client' : qs.has('ceo') ? 'ceo' : qs.has('choose') ? kept() : 'ceo'; },
  keep(k) { try { localStorage.setItem(KEY, k === 'client' ? 'client' : 'ceo'); } catch (e) {} },
  /* the two names above "Hold to start". Choosing the other one keeps it and opens the world again as that one. */
  mount() {
    try {
      const go = document.querySelector('#start .st-go'), ig = document.getElementById('ignite'); if (!go || !ig || document.getElementById('whopick')) return;
      const box = document.createElement('div'); box.id = 'whopick'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Come in as');
      box.style.cssText = 'display:flex;gap:26px;justify-content:flex-end;align-items:baseline;padding:0 0 6px;font-size:12px;letter-spacing:.3em;text-transform:uppercase';
      const lab = document.createElement('span'); lab.textContent = 'Come in as'; lab.style.cssText = 'opacity:.55'; box.appendChild(lab);
      const now = who.kind;
      for (const [k, name] of [['ceo', 'CEO'], ['client', 'Client']]) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.setAttribute('aria-pressed', String(k === now));
        b.style.cssText = 'font:inherit;letter-spacing:inherit;text-transform:inherit;color:inherit;background:none;border:0;border-bottom:1px solid ' + (k === now ? 'currentColor' : 'transparent') + ';padding:6px 0;cursor:pointer;opacity:' + (k === now ? 1 : 0.6);
        b.addEventListener('click', () => { if (k === who.kind) return; who.keep(k); if (qs.has('client') || qs.has('ceo')) { const q = new URLSearchParams(location.search); q.delete('client'); q.delete('ceo'); const t = q.toString().replace(/=(?=&|$)/g, ''); location.replace(location.pathname + (t ? '?' + t : '') + location.hash); } else location.reload(); });
        box.appendChild(b);
      }
      go.insertBefore(box, ig);
    } catch (e) { console.info('who: no chooser (' + (e && e.message || e) + ')'); }
  }
};
