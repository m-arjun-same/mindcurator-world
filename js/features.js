/* Client Passport + Proposal Builder (v224), Photo/Cinematic (v225).
   Sample D panels. Pure logic exported for qa/features.test.mjs. */
import { TOUR_STEPS } from './tour-logic.js';

export const PACKAGES = [
  { id: 'basic', name: 'Basic', price: 5000, sub: 'Static website', feats: ['Up to 2 pages', '1 revision round', 'Mobile-first, custom-made'] },
  { id: 'advance', name: 'Advance', price: 10000, sub: 'Enquiry / booking form', feats: ['Up to 5 pages', '2 revision rounds', 'Enquiry / booking form'] },
  { id: 'premium', name: 'Premium', price: 20000, sub: 'Interactive website', feats: ['Pages as required', 'Booking system included', 'Interactive, design-led'] },
];
export const EXTRAS = [
  { id: 'care', name: 'Care plan after launch', note: 'Quoted per client — no fixed price' },
  { id: 'domain', name: 'Domain in your name', note: 'At actual cost, registered in your name' },
];
export function proposalCalc(pkgId, extras = []) {
  const pkg = PACKAGES.find((p) => p.id === pkgId) || PACKAGES[1];
  const chosen = EXTRAS.filter((e) => extras.includes(e.id));
  return { pkg, extras: chosen, total: pkg.price, advance: pkg.price / 2, balance: pkg.price / 2,
    lines: [...pkg.feats, ...chosen.map((e) => e.name + ' — ' + e.note)] };
}
export function passportState(done = []) {
  const set = new Set(done);
  return { stamps: TOUR_STEPS.map((s) => ({ id: s.id, name: s.name, got: set.has(s.id) })),
    count: TOUR_STEPS.filter((s) => set.has(s.id)).length, total: TOUR_STEPS.length,
    complete: TOUR_STEPS.every((s) => set.has(s.id)) };
}
export const EVENTS = [
  { id:'gym-am', name:'Morning gym', place:'Residences roof gym', from:6.25, to:7.5 },
  { id:'cafe-am', name:'Café breakfast rush', place:'Build café — Meera serving', from:9, to:11.5 },
  { id:'meeting', name:'Staff stand-up', place:'Studio — team at work', from:11.5, to:12.5 },
  { id:'cafe-pm', name:'Café coffee hour', place:'Build café — burgers & pizza', from:15, to:17.5 },
  { id:'gym-pm', name:'Evening gym', place:'Residences roof gym', from:18.5, to:20 },
  { id:'street', name:'Evening street life', place:'Chai cart & pavements', from:17.5, to:21 },
];
export function eventAt(hour) {
  const now = EVENTS.find((e) => hour >= e.from && hour < e.to) || null;
  const next = EVENTS.filter((e) => e.from > hour).sort((a,b)=>a.from-b.from)[0] || EVENTS[0];
  return { now, next };
}
const inr = (n) => '₹' + n.toLocaleString('en-IN');
const CSS = `
#featbar{position:fixed;right:16px;top:104px;z-index:15;display:none;flex-direction:column;gap:8px}
body.started #featbar{display:flex}body.clean #featbar,body.photo #featbar{display:none}
body.photo #tour,body.photo #toolbar,body.photo #modebar,body.photo #modehints,body.photo .hd-brand,body.photo .hd-next,body.photo .hd-nav,body.photo .hd-mini,body.photo .hd-speed,body.photo .hd-keys{display:none!important}
#photobar{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:25;display:none;gap:8px;background:rgba(13,15,19,.85);padding:8px;border-radius:999px}
body.photo #photobar{display:flex}
#photobar button{border:0;border-radius:999px;padding:9px 15px;background:#fff;color:#14161a;font:600 13px system-ui;cursor:pointer}
#photobar button.shot{background:#f26a1b;color:#fff}
body.photo:before,body.photo:after{content:'';position:fixed;left:0;right:0;height:7vh;background:#000;z-index:24;pointer-events:none}
body.photo:before{top:0}body.photo:after{bottom:0}
#featbar button{padding:9px 14px;border-radius:999px;background:#fff;color:#14161a;font:600 13px system-ui;border:0;box-shadow:0 8px 24px rgba(0,0,0,.35);cursor:pointer;text-align:left}
#featbar button b{color:#f26a1b}
.featpanel{position:fixed;right:16px;top:104px;z-index:16;width:min(360px,calc(100vw - 32px));max-height:calc(100vh - 140px);overflow:auto;background:#fff;color:#14161a;border-radius:20px;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,.45);font-family:system-ui}
.featpanel .fk{font-size:10.5px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:#f26a1b}
.featpanel h2{font-size:30px;line-height:1.05;margin:6px 0 4px;letter-spacing:-.02em}
.featpanel .frule{height:4px;width:56px;background:#f26a1b;border-radius:2px;margin:10px 0 14px}
.featpanel .fx{position:absolute;top:12px;right:14px;border:0;background:none;font-size:20px;cursor:pointer;color:#14161a}
.pp-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.pp-stamp{border:2px dashed #d8d4cc;border-radius:12px;padding:10px;color:#9a958c}
.pp-stamp.got{border:2px solid #f26a1b;color:#14161a;background:#fff6ef;transform:rotate(-1.2deg)}
.pp-stamp b{display:block;font-size:14px}.pp-stamp span{font-size:11px;letter-spacing:.12em;text-transform:uppercase}
.pp-badge{margin-top:14px;background:#14161a;color:#fff;border-radius:12px;padding:12px;font-weight:700;text-align:center}
.pb-pkg{display:block;width:100%;text-align:left;border:2px solid #e4e0d8;background:#fff;border-radius:14px;padding:12px 14px;margin:0 0 8px;cursor:pointer;font-family:system-ui}
.pb-pkg.on{border-color:#f26a1b;background:#fff6ef}
.pb-pkg b{font-size:16px}.pb-pkg .pr{float:right;font-weight:800}.pb-pkg span{display:block;color:#6b675f;font-size:12.5px;margin-top:2px}
.pb-extra{display:flex;gap:9px;align-items:flex-start;padding:9px 2px;border-top:1px solid #eee9df;font-size:13.5px;cursor:pointer}
.pb-extra small{display:block;color:#6b675f}
.pb-sum{background:#14161a;color:#fff;border-radius:14px;padding:14px;margin-top:12px;font-size:13.5px;line-height:1.55}
.pb-sum .tot{font-size:22px;font-weight:800}
.pb-next{margin-top:12px;font-size:13.5px;line-height:1.5}
#stampToast{position:fixed;left:50%;top:18%;transform:translate(-50%,-50%) rotate(-6deg) scale(2.2);z-index:30;border:4px solid #f26a1b;color:#f26a1b;background:rgba(255,255,255,.92);border-radius:14px;padding:14px 26px;font:800 26px system-ui;letter-spacing:.08em;text-transform:uppercase;opacity:0;pointer-events:none;transition:all .35s cubic-bezier(.2,1.6,.4,1)}
#stampToast.on{opacity:1;transform:translate(-50%,-50%) rotate(-6deg) scale(1)}
@media(max-width:700px){#featbar{top:96px;right:10px}#featbar button{padding:7px 11px;font-size:12px}.featpanel{top:96px;right:10px}}`;

export function createFeatures(ctx) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const bar = document.createElement('nav'); bar.id = 'featbar';
  bar.innerHTML = '<button type="button" data-f="passport">Passport <b class="pp-n">0/13</b></button>' +
    '<button type="button" data-f="proposal">Proposal Builder</button>' +
    '<button type="button" data-f="photo">Photo mode</button>' +
    '<button type="button" data-f="event" class="ev-chip">● World event</button>';
  document.body.appendChild(bar);
  const toast = document.createElement('div'); toast.id = 'stampToast'; document.body.appendChild(toast);

  const panel = document.createElement('section'); panel.className = 'featpanel'; panel.hidden = true;
  document.body.appendChild(panel);
  let open = null;
  const close = () => { panel.hidden = true; open = null; };

  function showPassport() {
    const p = passportState(ctx.tour.done);
    panel.innerHTML = '<button class="fx" type="button" aria-label="Close">×</button>' +
      '<p class="fk">Client Passport</p><h2>' + p.count + ' of 13 stamps</h2><div class="frule"></div>' +
      '<div class="pp-grid">' + p.stamps.map((s) => '<div class="pp-stamp' + (s.got ? ' got' : '') + '"><span>' +
        (s.got ? '★ Stamped' : 'Not yet') + '</span><b>' + s.name + '</b></div>').join('') + '</div>' +
      (p.complete ? '<div class="pp-badge">★ Founding Client — passport complete</div>'
        : '<p class="pb-next">Finish each building with its manager to collect the stamp. Next stamp: <b>' +
          (p.stamps.find((s) => !s.got) || {}).name + '</b>.</p>');
    panel.querySelector('.fx').onclick = close; panel.hidden = false; open = 'passport';
  }

  let sel = { pkg: 'advance', extras: [] };
  try { const s = JSON.parse(localStorage.getItem('mcw-proposal-v1') || 'null'); if (s && s.pkg) sel = s; } catch (e) {}
  const saveSel = () => { try { localStorage.setItem('mcw-proposal-v1', JSON.stringify(sel)); } catch (e) {} };
  function showProposal() {
    const c = proposalCalc(sel.pkg, sel.extras);
    panel.innerHTML = '<button class="fx" type="button" aria-label="Close">×</button>' +
      '<p class="fk">Proposal Builder</p><h2>Build your proposal</h2><div class="frule"></div>' +
      PACKAGES.map((p) => '<button type="button" class="pb-pkg' + (p.id === sel.pkg ? ' on' : '') + '" data-pkg="' + p.id + '">' +
        '<b>' + p.name + '</b><span class="pr">' + inr(p.price) + '</span><span>' + p.sub + ' · ' + p.feats.join(' · ') + '</span></button>').join('') +
      EXTRAS.map((e) => '<label class="pb-extra"><input type="checkbox" data-extra="' + e.id + '"' +
        (sel.extras.includes(e.id) ? ' checked' : '') + '><span><b>' + e.name + '</b><small>' + e.note + '</small></span></label>').join('') +
      '<div class="pb-sum"><div class="tot">' + c.pkg.name + ' · ' + inr(c.total) + '</div>' +
      '50% advance ' + inr(c.advance) + ' · 50% balance ' + inr(c.balance) + '<br>' +
      c.lines.map((l) => '✓ ' + l).join('<br>') + '</div>' +
      '<p class="pb-next"><b>Next step:</b> your free sample homepage comes first — no payment before you see it. ' +
      'Bring this proposal to <b>Contact</b>, or WhatsApp <b>+91 93983 59538</b>.</p>';
    panel.querySelector('.fx').onclick = close;
    panel.querySelectorAll('[data-pkg]').forEach((b) => b.onclick = () => { sel.pkg = b.dataset.pkg; saveSel(); showProposal(); });
    panel.querySelectorAll('[data-extra]').forEach((b) => b.onchange = () => {
      sel.extras = b.checked ? [...sel.extras, b.dataset.extra] : sel.extras.filter((x) => x !== b.dataset.extra);
      saveSel(); showProposal(); });
    panel.hidden = false; open = 'proposal';
  }

  bar.querySelectorAll('button').forEach((b) => b.onclick = () => {
    if (b.dataset.f === 'photo') return setPhoto(true);
    if (b.dataset.f === 'event') { const ev = eventAt(ctx.day ? ctx.day.hour : 10);
      if (ctx.flash) ctx.flash(ev.now ? '● ' + ev.now.name + ' — ' + ev.now.place : 'Next: ' + ev.next.name + ' — ' + ev.next.place); return; }
    if (open === b.dataset.f) return close();
    (b.dataset.f === 'passport' ? showPassport : showProposal)();
  });

  /* Photo / Cinematic mode: letterbox, UI hidden, angle presets, capture */
  const photobar = document.createElement('nav'); photobar.id = 'photobar';
  photobar.innerHTML = '<button type="button" data-a="0">Front</button><button type="button" data-a="1.57">Side</button>' +
    '<button type="button" data-a="3.14">Back</button><button type="button" class="shot">● Capture</button>' +
    '<button type="button" data-a="exit">Exit</button>';
  document.body.appendChild(photobar);
  let savedLook = null;
  const setPhoto = (on) => { document.body.classList.toggle('photo', on); close();
    if (on && ctx.foot) savedLook = { yaw: ctx.foot.look.yaw, pitch: ctx.foot.look.pitch };
    if (!on && savedLook && ctx.foot) { ctx.foot.look.yaw = savedLook.yaw; ctx.foot.look.pitch = savedLook.pitch; } };
  photobar.querySelectorAll('button').forEach((b) => b.onclick = () => {
    if (b.classList.contains('shot')) {
      try { ctx.env.render(); ctx.env.renderer.domElement.toBlob((blob) => {
        if (!blob) return; const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'mindcurator-world.png'; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png'); } catch (e) {}
      return; }
    if (b.dataset.a === 'exit') return setPhoto(false);
    if (ctx.foot && savedLook) { ctx.foot.look.yaw = savedLook.yaw + (+b.dataset.a); ctx.foot.look.pitch = 0.08; }
  });
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && document.body.classList.contains('photo')) setPhoto(false); });

  /* stamp moment when a building completes */
  let lastCount = passportState(ctx.tour.done).count, toastT = 0;
  const tick = () => {
    const p = passportState(ctx.tour.done);
    bar.querySelector('.pp-n').textContent = p.count + '/13';
    if (p.count > lastCount) {
      const s = p.stamps[p.count - 1];
      toast.textContent = '★ ' + (s ? s.name : '') + ' stamped';
      toast.classList.add('on'); clearTimeout(toastT);
      toastT = setTimeout(() => toast.classList.remove('on'), 2200);
      if (open === 'passport') showPassport();
    }
    lastCount = p.count;
    const ev = eventAt(ctx.day ? ctx.day.hour : 10), chip = bar.querySelector('.ev-chip');
    if (chip) chip.textContent = ev.now ? '● ' + ev.now.name : '○ Next: ' + ev.next.name;
    if (ev.now && tick._ev !== ev.now.id) { if (tick._ev && ctx.flash) ctx.flash('● ' + ev.now.name + ' — ' + ev.now.place); tick._ev = ev.now.id; }
    if (!ev.now) tick._ev = null;
    const mgr = ctx.life && ctx.life.managerInfo && ctx.life.managerInfo();
    if (mgr && mgr.canSpeak && tick._mgr !== mgr.id) { tick._mgr = mgr.id;
      if (ctx.flash) ctx.flash('👋 ' + (mgr.name || 'The manager') + ' is here — tap Speak for the tour'); }
    if (!mgr || !mgr.canSpeak) tick._mgr = null;
  };
  tick();
  return { tick, showPassport, showProposal, close };
}
