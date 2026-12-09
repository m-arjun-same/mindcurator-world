/* Mind Curator World — the people who work for him. Anyone he offers a job to and who says yes is kept here, in this
   browser only (localStorage), so they still know it after a reload. At most MAX; he can let anyone go from the Team panel.
   Also kept: who has been told that he is the founder of the studio (people in the street learn it only from him). */
const LS = 'mcw.team.v1', MAX = 6;
let st = { team: [], told: [] };
try { const s = JSON.parse(localStorage.getItem(LS) || 'null'); if (s && Array.isArray(s.team) && Array.isArray(s.told)) st = { team: s.team.filter((x) => x && typeof x.name === 'string').slice(0, MAX).map((x) => { if (x.body && typeof x.body.model !== 'string') delete x.body; if (x.at !== 'home' && x.at !== 'build') x.at = 'home'; return x; }), told: s.told.filter((x) => typeof x === 'string').slice(0, 40) }; } catch (e) {}
const save = () => { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) {} draw(); };
let btn = null, box = null;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function draw() {
  if (typeof document === 'undefined') return; const nav = document.querySelector('.hd-nav'); if (!nav) return;
  if (!btn) { btn = document.createElement('button'); btn.type = 'button'; btn.id = 'hteam'; btn.textContent = 'Team'; nav.insertBefore(btn, nav.firstChild); btn.addEventListener('click', () => { if (box) { box.hidden = !box.hidden; if (!box.hidden) draw(); } });
    box = document.createElement('div'); box.id = 'teambox'; box.hidden = true; box.style.cssText = 'position:fixed;top:64px;right:24px;z-index:40;width:min(300px,calc(100vw - 32px));box-sizing:border-box;background:rgba(18,19,22,.94);color:#eee;border:1px solid rgba(255,255,255,.14);padding:16px 16px 10px;font:13px/1.45 inherit;letter-spacing:.02em'; document.body.appendChild(box);
    box.addEventListener('click', (e) => { const n = e.target && e.target.getAttribute && e.target.getAttribute('data-go'); if (n != null) team.letGo(n); const mv = e.target && e.target.getAttribute && e.target.getAttribute('data-move'); if (mv != null) team.move(mv); }); }
  btn.hidden = !st.team.length; if (!st.team.length) box.hidden = true;
  box.innerHTML = '<div style="letter-spacing:.24em;font-size:11px;color:#d9a55b;margin-bottom:8px">YOUR PEOPLE</div>' + st.team.map((p) => '<div style="display:flex;gap:10px;align-items:baseline;justify-content:space-between;padding:7px 0;border-top:1px solid rgba(255,255,255,.08)"><span><b style="font-weight:500">' + esc(p.name) + '</b><br><span style="opacity:.62;font-size:12px">' + esc(p.as || 'works for you') + '</span>' + (p.body ? '<br><span style="color:#d9a55b;font-size:12px">' + esc(team.where ? team.where(p) : '') + '</span><br><button type="button" data-move="' + esc(p.name) + '" style="background:none;border:0;border-bottom:1px solid rgba(255,255,255,.3);color:#ccc;font-size:11px;font-family:inherit;letter-spacing:.06em;padding:8px 0 2px;margin-top:2px;cursor:pointer">' + (p.at === 'build' ? 'Send to your home' : 'Send to the Build building') + '</button>' : '') + '</span><button type="button" data-go="' + esc(p.name) + '" style="background:none;border:1px solid rgba(255,255,255,.25);color:#ddd;font-size:11px;font-family:inherit;letter-spacing:.08em;padding:4px 8px;cursor:pointer;white-space:nowrap">Let go</button></div>').join('') + '<div style="opacity:.5;font-size:11px;margin-top:8px">' + st.team.length + ' of ' + MAX + '. Kept in this browser.</div>';
}
export const team = {
  MAX,
  get list() { return st.team.slice(); },
  has: (name) => st.team.some((p) => p.name === name),
  get full() { return st.team.length >= MAX; },
  /* true if taken on (or already was) */
  /* body: { model, woman, height, tint, age } for those who can stand at a post (js/npc/staff.js); the first goes to his home, the next to the Build building, and so on in turn */
  hire(name, as, body) { if (team.has(name)) return true; if (st.team.length >= MAX) return false; const m = { name, as: String(as || '').slice(0, 80), at: st.team.filter((p) => p.body && p.at === 'home').length <= st.team.filter((p) => p.body && p.at === 'build').length ? 'home' : 'build' }; if (body && typeof body.model === 'string') m.body = body; st.team.push(m); save(); return true; },
  move(name) { const p = st.team.find((x) => x.name === name); if (!p) return; p.at = p.at === 'build' ? 'home' : 'build'; save(); },
  where: null, redraw() { if (box && !box.hidden) draw(); },
  letGo(name) { const n = st.team.length; st.team = st.team.filter((p) => p.name !== name); if (st.team.length !== n) save(); },
  knows: (name) => st.told.includes(name),
  tell(name) { if (!st.told.includes(name)) { st.told.push(name); save(); } },
  clear() { st = { team: [], told: [] }; save(); }
};
if (typeof window !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', draw); else setTimeout(draw, 0); }
