/* Mind Curator World — everyone's day. Who lives in which flat of the Residences (js/flats.js), and where each of them is
   at any hour of the city's clock: asleep, at home, on the way, at work or out. Every place that shows a person asks here
   before it does, so nobody is at a desk at midnight or in two places at once, and anyone asked where they live or what
   they are doing answers from the same facts.
   Hours are the city's (0..24). way: how long the walk between home and the place takes on the clock. */
const H = (h) => { const m = Math.round(h * 60); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

/* flat number -> who lives there. out: the hours they are away [from, to, where they are, what they do there] */
export const FLATS = {
  1: { name: 'Vikram', model: 'manager-m', height: 1.78, age: 41, job: 'manager of the Build building of Mind Curator Studio', wake: 6.25, sleep: 22.75, out: [[8, 18, 'build', 'at work in the Build building, by the door']] },
  2: { name: 'Meera', model: 'cafe-worker-woman-26', woman: true, height: 1.64, age: 26, job: 'you run the cafe counter in the Build building of Mind Curator Studio', wake: 7, sleep: 23, out: [[9, 21, 'build', 'at work behind the cafe counter in the Build building (the cafe is open from nine in the morning to nine at night)']] },
  3: { name: 'Kabir', model: 'street-man-33', height: 1.76, age: 33, job: 'a designer who works for himself, mostly from home (you do not work for the studio)', wake: 7.5, sleep: 23.5, out: [[10, 12.5, 'build', 'having a coffee at the cafe in the Build building'], [15, 17.5, 'build', 'having a coffee at the cafe in the Build building'], [18.5, 20, 'gym', 'exercising in the gym on the roof of the Residences: a stretch, the dumbbells, a run on the treadmill']] },
  4: { name: 'Mr Iyer', model: 'street-man-68', height: 1.7, age: 68, job: 'a retired teacher (you do not work for the studio)', wake: 5.5, sleep: 21.5, out: [[6.25, 7, 'gym', 'having your morning walk on a treadmill in the gym on the roof of the Residences'], [9.25, 11.5, 'build', 'having a late breakfast at the cafe in the Build building'], [16, 18, 'build', 'having a burger at the cafe in the Build building'], [19, 19.75, 'gym', 'having your evening walk on a treadmill in the gym on the roof of the Residences']] },
  5: { name: 'Raghav', model: 'office-staff-man-45', height: 1.74, age: 45, job: 'night manager of the Build building of Mind Curator Studio: you keep the door and look after the place from six in the evening until eight in the morning', wake: 16, sleep: 9, out: [[18, 8, 'build', 'on duty for the night by the door of the Build building']] },
  6: { name: 'Rohan', model: 'manager-m', height: 1.78, age: 41, job: 'manager of the Studio building of Mind Curator Studio', wake: 6.5, sleep: 23, far: true, out: [[8.5, 19, 'studio', 'at work running the Studio building']] },
  7: { name: 'Kavya', model: 'manager-woman', woman: true, height: 1.68, age: 36, job: 'manager of the Understand building of Mind Curator Studio', wake: 6.5, sleep: 23, far: true, out: [[9, 18.5, 'understand', 'at work running the Understand building']] },
  8: { name: 'Imran', model: 'manager-m', height: 1.78, age: 41, job: 'manager of the Free Sample building of Mind Curator Studio', wake: 6.5, sleep: 23, far: true, out: [[9, 18.5, 'free-sample', 'at work running the Free Sample building']] },
  9: { name: 'Farah', model: 'manager-woman', woman: true, height: 1.68, age: 36, job: 'manager of the Quote building of Mind Curator Studio', wake: 6.5, sleep: 23, far: true, out: [[9, 18.5, 'quote', 'at work running the Quote building']] },
  10: { name: 'Naveen', model: 'manager-m', height: 1.78, age: 41, job: 'manager of the Approval building of Mind Curator Studio', wake: 6.5, sleep: 23, far: true, out: [[9, 18.5, 'approval', 'at work running the Approval building']] },
  11: { name: 'Lakshmi', model: 'manager-woman', woman: true, height: 1.68, age: 36, job: 'manager of the Showroom building of Mind Curator Studio', wake: 6.5, sleep: 23, far: true, out: [[9.5, 19.5, 'showroom', 'at work running the Showroom building']] },
  12: { name: 'Sanjay', model: 'manager-m', height: 1.78, age: 41, job: 'manager of the Packages building of Mind Curator Studio', wake: 6.5, sleep: 23, far: true, out: [[9, 18.5, 'packages', 'at work running the Packages building']] },
  /* Curator Court, the second block (flats 1..8 of it; 9..12 are to let) */
  13: { name: 'Meenal', model: 'manager-woman', woman: true, height: 1.68, age: 36, job: 'manager of the Go-Live building of Mind Curator Studio', wake: 6.5, sleep: 23, far: true, out: [[9, 19, 'go-live', 'at work running the Go-Live building']] },
  14: { name: 'Sunita', model: 'manager-woman', woman: true, height: 1.68, age: 36, job: 'manager of the Handover building of Mind Curator Studio', wake: 6.5, sleep: 23, far: true, out: [[9, 18.5, 'handover', 'at work running the Handover building']] },
  15: { name: 'Vivek', model: 'street-man-68', height: 1.7, age: 68, job: 'manager of the After-Care building of Mind Curator Studio', wake: 6.5, sleep: 23, far: true, out: [[9.5, 18, 'after-care', 'at work running the After-Care building']] },
  16: { name: 'Ajay', model: 'manager-m', height: 1.78, age: 41, job: 'manager of the Papers building of Mind Curator Studio', wake: 6.5, sleep: 23, far: true, out: [[9, 18.5, 'papers', 'at work running the Papers building']] },
  17: { name: 'Pooja', model: 'office-staff-woman-28', woman: true, height: 1.66, age: 28, job: 'you keep the reception desk of the Contact building of Mind Curator Studio', wake: 6.75, sleep: 23, far: true, out: [[9, 18.5, 'contact', 'at work at the reception desk of the Contact building']] },
  18: { name: 'Ravi', model: 'street-man-33', height: 1.76, age: 33, job: 'you work at a shop in town (you do not work for the studio)', wake: 6.75, sleep: 23.25, far: true, out: [[8.25, 20.25, 'street', 'out in town: work, errands, the walk between']] },
  19: { name: 'Sana', model: 'street-woman-24', woman: true, height: 1.63, age: 24, job: 'a student (you do not work for the studio)', wake: 7, sleep: 23.75, far: true, out: [[8.75, 19.5, 'street', 'out in town: classes, friends, the walk between']] },
  20: { name: 'Mr Rao', model: 'street-man-68', height: 1.69, age: 68, job: 'a retired bank clerk (you do not work for the studio)', wake: 5.75, sleep: 21.75, far: true, out: [[7, 11.5, 'street', 'out for your morning walk and the paper'], [16.5, 19, 'street', 'out for your evening walk']] }
,
  /* the people at the desks (each one a person of their own, by building and desk: DESKS below), two to a flat in flats 9..12 of Curator Court.
     The first of each pair is the one found at home; the flatmate (mate) keeps the same hours and says the same of where they live.
     Names (all made up): Dev - Approval; Amit - Papers; Asha - Go-Live; Ritu - Showroom; Sameer - Packages; Varun - Quote; Kiran and Tara - Studio. */
  21: { name: 'Dev', model: 'office-staff-man-45', height: 1.74, age: 45, job: 'you work at a desk in the Approval building of Mind Curator Studio', wake: 6.25, sleep: 22.75, far: true, out: [[8, 19, 'approval', 'at work at your desk in the Approval building']],
        mate: { name: 'Amit', model: 'office-staff-man-45', height: 1.74, age: 45, job: 'you work at a desk in the Papers building of Mind Curator Studio', out: [[8, 19, 'papers', 'at work at your desk in the Papers building']] } },
  22: { name: 'Asha', model: 'office-staff-woman-28', woman: true, height: 1.66, age: 28, job: 'you work at the standing desk in the Go-Live building of Mind Curator Studio', wake: 6.5, sleep: 23, far: true, out: [[8, 19, 'go-live', 'at work at your desk in the Go-Live building']],
        mate: { name: 'Ritu', model: 'office-staff-woman-28', woman: true, height: 1.66, age: 28, job: 'you work at a desk in the Showroom building of Mind Curator Studio', out: [[8, 19, 'showroom', 'at work at your desk in the Showroom building']] } },
  23: { name: 'Sameer', model: 'office-staff-man-30', height: 1.76, age: 30, job: 'you work at a desk in the Packages building of Mind Curator Studio', wake: 6.5, sleep: 23.25, far: true, out: [[8, 19, 'packages', 'at work at your desk in the Packages building']],
        mate: { name: 'Varun', model: 'office-staff-man-30', height: 1.76, age: 30, job: 'you work at a desk in the Quote building of Mind Curator Studio', out: [[8, 19, 'quote', 'at work at your desk in the Quote building']] } },
  24: { name: 'Kiran', model: 'office-staff-man-30', height: 1.76, age: 30, job: 'you work at the front desk of the Studio building of Mind Curator Studio', wake: 6.5, sleep: 23.5, far: true, out: [[8, 19, 'studio', 'at work at your desk in the Studio building']],
        mate: { name: 'Tara', model: 'office-staff-woman-28', woman: true, height: 1.66, age: 28, job: 'you work at a desk on the upper floor of the Studio building of Mind Curator Studio', out: [[8, 19, 'studio', 'at work at your desk in the Studio building']] } }
};
/* building and desk number (as js/npc/at/<id>.js lists them) -> who sits there */
export const DESKS = { 'approval:0': 'Dev', 'papers:0': 'Amit', 'go-live:0': 'Asha', 'showroom:0': 'Ritu', 'packages:0': 'Sameer', 'quote:0': 'Varun', 'studio:0': 'Kiran', 'studio:1': 'Tara' };
const BY = {}; for (const n in FLATS) { FLATS[n].flat = (+n - 1) % 12 + 1; FLATS[n].blk = Math.floor((+n - 1) / 12); BY[FLATS[n].name] = FLATS[n]; const m = FLATS[n].mate; if (m) { BY[m.name] = Object.assign({ wake: FLATS[n].wake, sleep: FLATS[n].sleep, far: true, flat: FLATS[n].flat, blk: FLATS[n].blk, with: FLATS[n].name, shared: true }, m); FLATS[n].with = m.name; } }
const WAY = 0.75, CALLWAY = 0.4, CALLSTAY = 5;
/* the Residences stand and the four of the Build building keep their hours, unless the page is asked for without them (?noflats) */
export const HOMES = typeof location === 'undefined' || !/[?&]noflats\b/.test(location.search);
const hour = () => (typeof window !== 'undefined' && window.MCW && MCW.day ? MCW.day.hour : 12);
const within = (h, a, b) => (a <= b ? h >= a && h < b : h >= a || h < b);

export const days = {
  FLATS, DESKS, who: (name) => BY[name] || null, desk: (id, i) => DESKS[id + ':' + i] || '',
  /* 'asleep' | 'home' | 'out' (o: which outing) | 'going' (on the way there) | 'coming' (on the way home); anyone not listed is where their place puts them */
  at(name, h = hour()) { const p = BY[name]; if (!p) return { s: 'out', o: null };
    if (p.called) { const c = p.called; if (within(h, c.t0, c.o[0])) return { s: 'going', o: c.o, k: Math.min(1, (((h - c.t0) % 24) + 24) % 24 / CALLWAY) }; if (within(h, c.o[0], c.o[1])) return { s: 'out', o: c.o }; p.called = null; }
    /* the founder has come to their building out of hours: they have come over to be there for him */
    if (p.far && typeof window !== 'undefined' && window.MCW && MCW.life && MCW.life.sceneId === p.out[0][2] && (!(within(h, p.out[0][0] - WAY * 0.4, p.out[0][0]) || within(h, p.out[0][1], p.out[0][1] + WAY * 0.4)) || (MCW.foot && MCW.foot.st && MCW.foot.st.inside))) return { s: 'out', o: p.out[0], came: !within(h, p.out[0][0], p.out[0][1]) };
    for (const o of p.out) { if (within(h, o[0], o[1])) return { s: 'out', o }; if (o[2] === 'gym') continue;   /* the gym is upstairs: no walk to speak of */ if (within(h, o[0] - WAY, o[0])) return { s: 'going', o, k: (h - (o[0] - WAY)) / WAY }; if (within(h, o[1], o[1] + WAY)) return { s: 'coming', o, k: (h - o[1]) / WAY }; }
    return { s: within(h, p.sleep, p.wake) ? 'asleep' : 'home', o: null }; },
  /* the founder is at their place of work and calls them by name: they come over from wherever they are, and stay a while */
  call(name, place) { const p = BY[name]; if (!p || !HOMES) return null; const h = hour(), a = days.at(name, h); if (a.s === 'out' && a.o[2] === place) return null;
    const was = a.s; p.called = { t0: h, o: [(h + CALLWAY) % 24, (h + CALLWAY + CALLSTAY) % 24, place, 'at the ' + place.replace(/^./, (c) => c.toUpperCase()) + ' building because the founder called you over out of your hours', 1] }; return was; },
  works(name) { const p = BY[name], o = p && p.out.find((x) => x[2] !== 'gym'); return o ? o[2] : ''; }, names: () => Object.keys(BY),
  state(name, h) { return days.at(name, h).s; },
  /* is this one at that place just now (and so to be shown there)? Anyone without a day here always is. */
  there(name, place, h) { const p = BY[name]; if (!p || !HOMES) return true; const a = days.at(name, h); return a.s === 'out' && a.o[2] === place; },
  /* true things they know about their own day, for whoever asks them */
  facts(name) { const p = BY[name]; if (!p || !HOMES) return [];
    return ['You live in flat ' + p.flat + (p.blk ? ' at Curator Court, the red brick block of flats near the Residences, on the ' : ' at the Residences, the block of flats across the road from the Build building, on the ') + ['ground', 'first', 'second'][Math.floor((p.flat - 1) / 4)] + ' floor. ' + (p.out[0][2] === 'street' ? 'You come and go on foot.' : p.far ? 'You go between home and your building along the street. When the founder comes to your building out of hours you come over to be there for him.' : 'You walk between home and the Build building: it is a few minutes.') + (p.blk ? '' : ' There is a gym for the tenants on the roof, up the stairs: treadmills, dumbbells, mats.') + (p.with ? ' You share the flat with ' + p.with + ', who also works for the studio, at a desk in another of its buildings.' : ''),
      'Your day: up at ' + H(p.wake) + '; ' + p.out.map((o) => H(o[0]) + ' to ' + H(o[1]) + ' ' + o[3]).join('; ') + '; otherwise at home; asleep by ' + H(p.sleep) + '.']; },
  now(name, h = hour()) { const p = BY[name]; if (!p) return null; const a = days.at(name, h);
    return a.s === 'out' && a.came ? 'It is out of your hours, but the founder has come to your building, so you have come over from your flat to be there for him.' : a.s === 'out' ? 'You are ' + a.o[3] + ' until ' + H(a.o[1]) + (a.o[2] === 'gym' ? ', then you go back down to your flat.' : ', then you walk home.') : a.s === 'going' ? (a.o[2] === 'build' ? 'You are walking from home to the Build building.' : 'You are on your way out from home.') : a.s === 'coming' ? (a.o[2] === 'build' ? 'You are walking home from the Build building.' : 'You are on your way home.') : a.s === 'asleep' ? 'You were asleep at home.' : 'You are at home in your flat' + (p.out.some((o) => o[0] > h) ? '; you go out again at ' + H(p.out.find((o) => o[0] > h)[0] - (p.out.find((o) => o[0] > h)[2] === 'gym' ? 0 : WAY)) + '.' : ' for the rest of the day.'); }
};
if (typeof window !== 'undefined') window.MCWdays = days;
