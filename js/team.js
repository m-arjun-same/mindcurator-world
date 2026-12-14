/* Mind Curator World — the people who work for him. Anyone he offers a job to and who says yes is kept here, in this
   browser only (localStorage), so they still know it after a reload. At most MAX; he can let anyone go from the Team panel.
   Also kept: who has been told that he is the founder of the studio (people in the street learn it only from him). */
const LS = 'mcw.team.v1', MAX = 6;
/* the work he can give them: keeping a door, keeping his house, helping in the cafe (what each does is in js/npc/staff.js) */
export const JOBS = { home: 'Keep the door at your home', house: 'Keep house in your home', build: 'Keep the door at the Build building', cafe: 'Help in the cafe at Build', desk: 'Work at a desk in the Quote office', deskA: 'Work at a desk in the Approval office' };
/* a desk in any of the other buildings that has an office: a free chair at a table there is found when its inside stands (js/npc/staff.js) */
export const DESKS = { understand: 'Understand', 'go-live': 'Go-Live', showroom: 'Showroom', packages: 'Packages', papers: 'Papers', 'free-sample': 'Free Sample', handover: 'Handover', 'after-care': 'After-Care', studio: 'Studio' };
/* (Free Sample, Handover, After-Care and the Studio had no free chair at a table (v104); each has been given one (v105): a desk at the east glass upstairs,
   one against the front wall of the limestone lobby, one in the corner of the shed, a chair at the long table on the deck. Contact has none and gets none:
   the vault is a bench down each side and a counter, with no room for a desk clear of the way in. Whoever is sent there is told so and says so.) */
export const NO_DESK = { contact: 'Contact' };
for (const k in DESKS) JOBS['desk:' + k] = 'Work at a desk in the ' + DESKS[k] + ' building';
const DESK_RE = [[/under ?stand/, 'understand'], [/free[ -]?sample|sample/, 'free-sample'], [/go[ -]?live|launch/, 'go-live'], [/hand[ -]?over/, 'handover'], [/after[ -]?care/, 'after-care'], [/show ?room/, 'showroom'], [/package/, 'packages'], [/papers?\b|paperwork|documents?/, 'papers'], [/contact/, 'contact'], [/studio|head ?office|headquarters/, 'studio']];
/* which of them he means, from what he says: 'be my housekeeper', 'help Meera in the cafe', 'guard the door at Build' */
export function jobFrom(text) { const t = String(text || '').toLowerCase(); if (/house ?keep|keep (my |the )?house|clean|tidy|maid|housework|cook for me|look after (my|the) (home|house|flat)/.test(t)) return 'house'; if (/caf[eé]|coffee shop|barista|waiter|waitress|serve|help meera|with meera|tables/.test(t)) return 'cafe'; if (/door|guard|security|watch(man)?|gate|reception/.test(t)) return /build|studio|office|work/.test(t) && !/home|house/.test(t) ? 'build' : 'home'; { /* a desk: in the building he names, else the Quote office */ const named = /approval/.test(t) ? 'deskA' : /quote/.test(t) ? 'desk' : (DESK_RE.find((r) => r[0].test(t)) || [])[1], desky = /desk|office|laptop|computer|typ(e|ing|ist)|paperwork|quotes?|enquir|clerk|assistant|secretar|approval/.test(t);
    if (desky || (named && /\b(work|job|sit|post|station|based)\b/.test(t))) return !named ? 'desk' : named.length < 6 && named.startsWith('desk') ? named : 'desk:' + named; } return null; }
let st = { team: [], told: [] };
try { const s = JSON.parse(localStorage.getItem(LS) || 'null'); if (s && Array.isArray(s.team) && Array.isArray(s.told)) st = { team: s.team.filter((x) => x && typeof x.name === 'string').slice(0, MAX).map((x) => { if (x.body && typeof x.body.model !== 'string') delete x.body; if (!JOBS[x.at]) x.at = 'home'; return x; }), told: s.told.filter((x) => typeof x === 'string').slice(0, 40) }; } catch (e) {}
const save = () => { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) {} draw(); };
let btn = null, box = null;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function draw() {
  if (typeof document === 'undefined') return; const nav = document.querySelector('.hd-nav'); if (!nav) return;
  if (!btn) { btn = document.createElement('button'); btn.type = 'button'; btn.id = 'hteam'; btn.textContent = 'Team'; nav.insertBefore(btn, nav.firstChild); btn.addEventListener('click', () => { if (box) { box.hidden = !box.hidden; if (!box.hidden) draw(); } });
    box = document.createElement('div'); box.id = 'teambox'; box.hidden = true; box.style.cssText = 'position:fixed;top:64px;right:24px;z-index:40;width:min(300px,calc(100vw - 32px));box-sizing:border-box;background:#fff;color:#14161a;border:1px solid rgba(20,22,26,.12);border-radius:20px;box-shadow:0 16px 42px rgba(20,16,10,.2);padding:16px 16px 10px;font:13px/1.45 inherit;letter-spacing:.02em'; document.body.appendChild(box);
    box.addEventListener('click', (e) => { const n = e.target && e.target.getAttribute && e.target.getAttribute('data-go'); if (n != null) team.letGo(n); const mv = e.target && e.target.getAttribute && e.target.getAttribute('data-move'); if (mv != null) team.set(mv, e.target.getAttribute('data-job')); }); }
  btn.hidden = !st.team.length; if (!st.team.length) box.hidden = true;
  box.innerHTML = '<div style="letter-spacing:.24em;font-size:11px;color:#f26a1b;margin-bottom:8px">YOUR PEOPLE</div>' + st.team.map((p) => '<div style="display:flex;gap:10px;align-items:baseline;justify-content:space-between;padding:7px 0;border-top:1px solid rgba(255,255,255,.08)"><span><b style="font-weight:500">' + esc(p.name) + '</b><br><span style="opacity:.62;font-size:12px">' + esc(p.as || 'works for you') + '</span>' + (p.body ? '<br><span style="color:#f26a1b;font-size:12px">' + esc(team.where ? team.where(p) : '') + '</span><br><span style="display:block;margin-top:4px">' + Object.keys(JOBS).filter((k) => k !== p.at && k.indexOf('desk:') !== 0).map((k) => '<button type="button" data-move="' + esc(p.name) + '" data-job="' + k + '" style="display:block;background:none;border:0;border-bottom:1px solid rgba(255,255,255,.3);color:#ccc;font-size:11px;font-family:inherit;letter-spacing:.04em;padding:7px 0 2px;margin:0 0 2px;cursor:pointer;text-align:left">' + JOBS[k] + '</button>').join('') + '<span style="display:block;font-size:11px;color:#999;padding-top:7px;line-height:1.9">A desk in another building: ' + Object.keys(DESKS).filter((k) => 'desk:' + k !== p.at).map((k) => '<button type="button" data-move="' + esc(p.name) + '" data-job="desk:' + k + '" style="background:none;border:0;border-bottom:1px solid rgba(255,255,255,.3);color:#ccc;font-size:11px;font-family:inherit;padding:0;margin:0 7px 0 0;cursor:pointer">' + DESKS[k] + '</button>').join('') + '</span></span>' : '') + '</span><button type="button" data-go="' + esc(p.name) + '" style="background:none;border:1px solid rgba(255,255,255,.25);color:#ddd;font-size:11px;font-family:inherit;letter-spacing:.08em;padding:4px 8px;cursor:pointer;white-space:nowrap">Let go</button></div>').join('') + '<div style="opacity:.5;font-size:11px;margin-top:8px">' + st.team.length + ' of ' + MAX + '. Kept in this browser.</div>';
}
export const team = {
  MAX,
  get list() { return st.team.slice(); },
  has: (name) => st.team.some((p) => p.name === name),
  get full() { return st.team.length >= MAX; },
  /* true if taken on (or already was) */
  /* body: { model, woman, height, tint, age } for those who can stand at a post (js/npc/staff.js); the first goes to his home, the next to the Build building, and so on in turn */
  hire(name, as, body, job) { if (team.has(name)) return true; if (st.team.length >= MAX) return false; const m = { name, as: String(as || '').slice(0, 80), at: JOBS[job] ? job : st.team.filter((p) => p.body && p.at === 'home').length <= st.team.filter((p) => p.body && p.at === 'build').length ? 'home' : 'build' }; if (body && typeof body.model === 'string') m.body = body; st.team.push(m); save(); return true; },
  move(name) { const p = st.team.find((x) => x.name === name); if (!p) return; const k = Object.keys(JOBS); p.at = k[(k.indexOf(p.at) + 1) % k.length]; save(); },
  set(name, job) { const p = st.team.find((x) => x.name === name); if (!p || !JOBS[job] || p.at === job) return false; p.at = job; save(); return true; },
  where: null, redraw() { if (box && !box.hidden) draw(); },
  letGo(name) { const n = st.team.length; st.team = st.team.filter((p) => p.name !== name); if (st.team.length !== n) save(); },
  knows: (name) => st.told.includes(name),
  tell(name) { if (!st.told.includes(name)) { st.told.push(name); save(); } },
  clear() { st = { team: [], told: [] }; save(); }
};
if (typeof window !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', draw); else setTimeout(draw, 0); }
