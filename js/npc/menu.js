/* Mind Curator World — a menu you choose from: cards on the page, picked by a click, a tap, or the keys (1-9, the arrows
   and Enter; Esc puts it away). Nothing is ordered until a card is chosen. One menu at a time.
   open({ title, note, items: [{ key, name, line, art, svg }], pick(key) }); svg: a card's own drawing (the inside of a 56 x 56 svg) in place of the stock art; close(); isOpen; choose(i) (for tests). */
const ART = {
  coffee: '<path d="M14 22h26v10a13 13 0 0 1-26 0z"/><path d="M40 25h4a5 5 0 0 1 0 10h-5"/><path d="M10 50h34"/><path d="M21 15c-2-3 2-4 0-7M29 15c-2-3 2-4 0-7"/>',
  burger: '<path d="M11 26a17 12 0 0 1 34 0z"/><path d="M9 32h38"/><path d="M11 37c3 3 5-3 8 0s5-3 9 0 5-3 9 0 5-3 8 0"/><path d="M11 43h34v2a5 5 0 0 1-5 5H16a5 5 0 0 1-5-5z"/>',
  pizza: '<path d="M8 16c13-7 27-7 40 0L28 52z"/><path d="M11 21c11-5 23-5 34 0"/><circle cx="24" cy="28" r="2.6"/><circle cx="33" cy="30" r="2.6"/><circle cx="28" cy="40" r="2.2"/>'
};
let el = null, cur = null, sel = 0;
const css = '#mnu{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(8,9,12,.38);font-family:"Helvetica Neue",Helvetica,Arial,sans-serif;-webkit-tap-highlight-color:transparent}' +
  '#mnu[hidden]{display:none}#mnu .bx{box-sizing:border-box;max-width:calc(100vw - 24px);padding:22px 22px 16px;background:rgba(20,21,25,.94);border:1px solid rgba(255,255,255,.14);color:#ece9e2;box-shadow:0 18px 60px rgba(0,0,0,.5)}' +
  '#mnu h2{margin:0 0 4px;font-weight:300;font-size:13px;letter-spacing:.32em;text-transform:uppercase;color:#c9a36a}#mnu .nt{margin:0 0 16px;font-size:13px;color:#a9a6a0}' +
  '#mnu .cs{display:flex;gap:12px}#mnu button.c{box-sizing:border-box;flex:1 1 0;min-width:0;width:168px;padding:18px 12px 14px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.16);color:inherit;font:inherit;text-align:center;cursor:pointer;outline:none;transition:border-color .15s,background .15s}' +
  '#mnu button.c svg{width:64px;height:64px;fill:none;stroke:#ece9e2;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}#mnu button.c b{display:block;margin-top:10px;font-weight:300;font-size:21px;letter-spacing:.06em}#mnu .cs.many button.c{width:150px}#mnu .cs.many button.c b{font-size:15px;letter-spacing:.03em;line-height:1.25}' +
  '#mnu button.c span{display:block;margin-top:6px;font-size:12px;line-height:1.35;color:#a9a6a0}#mnu button.c i{display:block;margin-top:10px;font-style:normal;font-size:10px;letter-spacing:.2em;color:#77746e}' +
  '#mnu button.c.on,#mnu button.c:hover{border-color:#c9a36a;background:rgba(201,163,106,.09)}#mnu .ft{display:flex;justify-content:space-between;align-items:center;margin-top:14px;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:#77746e}' +
  '#mnu .x{background:none;border:1px solid rgba(255,255,255,.16);color:#a9a6a0;font:inherit;letter-spacing:.2em;padding:7px 12px;cursor:pointer}' +
  '@media (max-width:700px){#mnu .bx{padding:16px 14px 12px;width:calc(100vw - 24px)}#mnu .cs{flex-direction:column;gap:8px}#mnu button.c{width:100%;display:grid;grid-template-columns:54px 1fr;column-gap:14px;text-align:left;align-items:center;padding:10px 14px}#mnu button.c svg{width:50px;height:50px;grid-row:1/3}#mnu button.c b{margin:0;font-size:19px}#mnu button.c span{margin-top:2px}#mnu button.c i,#mnu .ft .kh{display:none}#mnu .bx{max-height:calc(100vh - 24px);overflow-y:auto}#mnu .cs.many{gap:6px}#mnu .cs.many button.c{width:100%;padding:6px 12px;grid-template-columns:40px 1fr}#mnu .cs.many button.c svg{width:38px;height:38px}#mnu .cs.many button.c b{font-size:15px}#mnu .cs.many button.c span{font-size:11.5px}}';
function mark() { if (el) el.querySelectorAll('button.c').forEach((b, i) => b.classList.toggle('on', i === sel)); }
function key(e) {
  if (!cur) return; const n = cur.items.length, c = e.code;
  /* while the menu is up the keys are its own: nothing walks, nothing else opens */
  e.stopImmediatePropagation(); if (e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (e.repeat) return;
  if (c === 'Escape') return menu.close();
  if (c === 'ArrowRight' || c === 'ArrowDown' || c === 'KeyD' || c === 'KeyS' || c === 'Tab') { sel = (sel + 1) % n; return mark(); }
  if (c === 'ArrowLeft' || c === 'ArrowUp' || c === 'KeyA' || c === 'KeyW') { sel = (sel + n - 1) % n; return mark(); }
  if (c === 'Enter' || c === 'Space' || c === 'KeyF') return menu.choose(sel);
  const d = /^(?:Digit|Numpad)([1-9])$/.exec(c); if (d && +d[1] <= n) menu.choose(+d[1] - 1);
}
export const menu = {
  get isOpen() { return !!cur; }, get items() { return cur ? cur.items.map((x) => x.key) : []; },
  open(o) {
    if (cur) menu.close();
    if (!el) { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); el = document.createElement('div'); el.id = 'mnu'; document.body.appendChild(el); addEventListener('keydown', key, true);
      el.addEventListener('pointerdown', (e) => { if (e.target === el) menu.close(); }); }
    cur = o; sel = 0; if (window.MCW) MCW.menu = menu;
    el.innerHTML = '<div class="bx" role="dialog" aria-label="' + o.title + '"><h2>' + o.title + '</h2><p class="nt">' + (o.note || '') + '</p><div class="cs' + (o.items.length > 4 ? ' many' : '') + '">' +
      o.items.map((it, i) => '<button class="c" data-i="' + i + '"><svg viewBox="0 0 56 56" aria-hidden="true">' + (it.svg || ART[it.art || it.key] || '') + '</svg><b>' + it.name + '</b><span>' + it.line + '</span><i>' + (i + 1) + '</i></button>').join('') +
      '</div><div class="ft"><span class="kh">1\u2013' + o.items.length + ' or arrows and Enter</span><button class="x">Not now</button></div></div>';
    el.querySelectorAll('button.c').forEach((b) => { b.onclick = () => menu.choose(+b.dataset.i); b.onpointerenter = () => { sel = +b.dataset.i; mark(); }; });
    el.querySelector('.x').onclick = () => menu.close(); el.hidden = false; mark();
    /* whatever key was held to walk here is let go */
    dispatchEvent(new Event('blur'));
  },
  choose(i) { const o = cur; if (!o || !o.items[i]) return false; menu.close(); o.pick(o.items[i].key); return true; },
  close() { if (!cur) return; const o = cur; cur = null; if (el) el.hidden = true; if (o.closed) o.closed(); }
};
