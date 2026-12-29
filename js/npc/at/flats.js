/* Mind Curator World — the people at home in the Residences (js/flats.js, js/in/flats.js). Whoever is in at this hour of
   the city's clock (js/npc/days.js) is in their flat: asleep in bed at night, otherwise at the table, at the worktop or on
   the sofa. Their door is shut. Knock, and they come to it and let you in; spoken to, they answer as themselves, and they
   know where they live and what their day is. When their hour comes they leave for work by the door.
   Only the people of the floor he is on are here at all. Nothing they do by themselves asks a mind anything. */
import * as THREE from 'three';
import { CANCEL } from '../people.js?v=221roadclear1';
import { brain, caption, bar, speak as aloud, mind, noAnswer } from '../brain.js?v=221roadclear1';
import { B, level, flatAt, toB, BLOCKS } from '../../flats.js?v=221roadclear1';
import { gymLife } from './gym.js?v=221roadclear1';
import { T } from '../../in/flats.js?v=221roadclear1';
import { days } from '../days.js?v=221roadclear1';
import { team } from '../../team.js?v=221roadclear1';

const V = THREE.Vector3, PI = Math.PI;

export default async function ({ env, host, place, people, player, life, day, foot }) {
  const D = BLOCKS[host.userData.blk || 0], FLATS = D.FLATS;
  const G = new THREE.Group(); G.userData.ghost = true; host.add(G);
  const pl = new V(), eye = new V(), _w = new V(); let alive = true, t = 0, scan = 0, fl = 0, msg = 0;
  const R = {};   /* flat number -> { n, f, who, P, st, door, ... } */
  const doors = () => (place.it && place.it.doors) || {};
  const cover = new THREE.MeshStandardMaterial({ color: 0xdcd8cf, roughness: 0.95 });
  const run = (f) => f().catch((e) => { if (e !== CANCEL) { console.error(e); (window.MCW && MCW.errors || []).push('flats life: ' + (e && e.message || e)); } });
  const away = (name) => team.has(name) || (life.company.who && life.company.who.name === name);

  const gym = !D.gym ? { tick() {}, hint: () => '', alts: () => [], act: () => false, busy: false, dbg: {}, dispose() {} } : gymLife({ host, G, place, people, player, life, day, foot, run, alive: () => alive, cardOf: (n) => (R[n] ? R[n].card : null) });

  function make(n) { const who = FLATS[n], f = flatAt(n), fy = level(f.k), r = R[n] = { n, f, fy, who, P: null, st: '', lying: false, open: false, busy: false, knock: false, quit: 0, gen: 0, m: null, dead: false };
    r.at = (u, v) => { const p = toB(f, u, v); return [p[0], fy, p[1]]; }; r.ang = (du, dv) => Math.atan2(f.sx * du, f.sz * dv);
    r.card = { body: { model: who.model, woman: !!who.woman, height: who.height, tint: null, age: who.age }, name: who.name, age: who.age, job: who.job, place: 'home in your own flat, number ' + n + ' at ' + (D.blk ? D.name + ', the block of flats near the Residences' : 'the Residences, the block of flats across the road from the Build building'),
      nature: 'You are at home and at ease; a visitor at your door is welcome.', facts: (window.MC && MC.FACTS || []).concat(days.facts(who.name), ['Your flat is one room to live and cook in, a bedroom and a bathroom. Your neighbours on this floor: ' + Object.values(FLATS).filter((x) => x !== who).map((x) => x.name + ' in flat ' + x.flat).join(', ') + '.']),
      spots: {}, gestures: [], actions: { stay: 'carry on as you are' }, rule: 'You have let this person into your home. Answer what they ask about your day and your home truthfully from what is listed here.' };
    r.say = async (text) => { r.P.talking = true; r.P.loop = 'talk'; try { await aloud(who.name, text, !!who.woman); } finally { if (r.P) { r.P.talking = false; r.P.loop = r.P.seated ? 'sit' : 'idle'; } } };
    r.hear = { name: who.name, hear: (text) => { if (r.busy || !r.P) return; r.busy = true; r.m = r.m || mind(r.card); r.P.look = eye; caption(who.name, '\u2026', 8);
      r.m.think({ time: day ? day.time : '', you_are: days.now(who.name) + ' Just now you are in your flat with a visitor you have let in.', happening: 'The visitor in your flat says to you: "' + String(text).replace(/"/g, "'") + '"' }).then((d) => { if (!alive || r.dead) return; if (!d || !d.say) { caption('', noAnswer(), brain.badKey ? 7 : 3); return; } bar.line(who.name, d.say); return r.say(d.say); }).catch(() => {}).then(() => { r.busy = false; }); } };
    /* the bedclothes over whoever is asleep */
    { const g = new THREE.BoxGeometry(1.3, 0.24, 1.0), p = r.at(T.bed.u - 0.38, T.bed.v); r.cover = new THREE.Mesh(g, cover); r.cover.position.set(p[0], fy + T.bed.top + 0.1, p[2]); r.cover.visible = false; G.add(r.cover); }
    return r; }

  const lie = (r, on) => { const P = r.P; r.lying = on; r.cover.visible = on; P.root.rotation.order = on ? 'YXZ' : 'XYZ'; P.root.rotation.x = on ? -PI / 2 : 0;
    if (on) { const p = r.at(T.bed.u - 0.9, T.bed.v); P.seated = false; P.loop = 'idle'; P.look = null; P.place(p[0], r.fy + T.bed.top + 0.07, p[2], -r.f.sx * PI / 2); } else { const p = r.at(T.bed.u - 1.4, T.bed.v); P.place(p[0], r.fy, p[2], r.ang(-1, 0)); } };
  const HUB = [2.4, 2.7];
  const sit = async (r, s, via) => { const P = r.P; await P.go(via.map((p) => r.at(p[0], p[1]))); await P.go([r.at(s[0], s[1])], P.pace * 0.8); await P.turn(r.ang(s[2], s[3])); P.seated = true; r.from = via[via.length - 1]; await P.once('Sit down'); };
  const stand = async (r) => { const P = r.P; if (r.lying) { lie(r, false); await P.wait(0.6); await P.go([r.at(5.4, 4.25), r.at(4.6, 4.25), r.at(3.9, 3.2), r.at(2.9, 2.9)]); return; } if (!P.seated) return; P.seated = false; await P.once('Stand up'); if (r.from) await P.go([r.at(r.from[0], r.from[1])]); await P.go([r.at(HUB[0], HUB[1])]); };
  /* the day at home, by themselves */
  async function routine(r) { const P = r.P, g = r.gen; let i = (r.n * 7 + Math.floor(t / 30)) % 3;
    while (alive && !r.dead && g === r.gen) {
      if (r.st === 'asleep') { if (!r.lying) { if (P.seated) await stand(r); await P.go([r.at(2.9, 2.9), r.at(3.9, 3.2), r.at(4.6, 4.25), r.at(5.6, 4.25), r.at(T.bed.u - 1.4, T.bed.v)]); lie(r, true); } await P.wait(4); continue; }
      if (r.lying) await stand(r);
      if (i === 0) { await sit(r, T.seatA, [HUB, [1.22, 3.3]]); P.look = null; await P.wait(26 + (r.n % 3) * 7); await stand(r); }
      else if (i === 1) { await P.go([r.at(HUB[0], HUB[1]), r.at(T.cook[0], T.cook[1])]); await P.turn(r.ang(-1, 0)); const c = r.at(0.4, T.cook[1]); let k = 0;
        await P.until(() => { k += 0.016; P.reach('R', c[0] + Math.sin(k * 2.2) * 0.1, r.fy + T.top + 0.16, c[2] + Math.cos(k * 2.2) * 0.12); return false; }, 12); P.drop('R'); await P.wait(0.6); await P.go([r.at(HUB[0], HUB[1])]); }
      else { await sit(r, T.sofaSeat, [HUB, [3.9, 2.9], [4.0, 2.25]]); await P.wait(30 + (r.n % 2) * 9); await stand(r); }
      i = (i + 1) % 3; } }
  /* someone knocks: they come to the door and open it */
  async function answer(r) { const P = r.P, late = r.st === 'asleep'; r.gen++; P.halt(); P.drop('R'); await P.wait(late ? 2.2 : 0.7); await stand(r); if (!alive || r.dead) return;
    await P.go([r.at(T.stand[0], T.stand[1])]); const d = doors()[r.n]; if (d) d.open = true; r.open = true; r.quit = 0; P.look = eye; await P.turn([pl.x, pl.z]); await P.wait(0.5); if (P.has('Wave') && !late) P.once('Wave');
    const boss = !/do not work for the studio/.test(r.who.job);
    let line = late ? (boss ? 'Sir? It is late\u2026 is everything all right? Come in, come in.' : 'Oh\u2026 it is late. Is everything all right? Come in.') : (boss ? 'Sir! What a surprise. Come in, please.' : 'Oh, hello! Come in, come in.');
    if (brain.ready) { r.busy = true; try { r.m = r.m || mind(r.card); const dc = await r.m.think({ time: day ? day.time : '', you_are: days.now(r.who.name) + (late ? ' The knocking has woken you.' : ''), happening: 'There was a knock at your door. You have opened it: it is ' + (boss ? 'the founder of the studio, your boss' : 'a visitor') + ', standing in the corridor. Say something as you let them in.' }); if (dc && dc.say) line = dc.say; } catch (e) {} r.busy = false; }
    if (!alive || r.dead) return; bar.line(r.who.name, line); await r.say(line); }
  /* their hour to go out: by the door and along the corridor to the hall */
  async function leave(r) { const P = r.P; r.gen++; P.halt(); P.drop('R'); await stand(r); await P.go([r.at(T.stand[0], T.stand[1])]); const d = doors()[r.n]; if (d) d.open = true; await P.wait(0.7); P.look = null;
    await P.go([r.at(T.inDoor[0], T.inDoor[1]), r.at(T.outDoor[0], T.outDoor[1]), [r.f.sx * 0.9, r.fy, 0]]); if (d && !r.open) d.open = false; drop(r); }
  function drop(r) { r.dead = true; r.gen++; if (r.P) { r.P.dispose(); r.P = null; } r.cover.visible = false; const d = doors()[r.n]; if (d && !inside(r)) d.open = false; r.open = false; r.spawned = false; }
  const uv = (r) => [r.f.sx * pl.x - B.C, r.f.sz * pl.z - B.K];
  const inside = (r) => { const q = uv(r); return fl === r.f.k && q[0] > 0 && q[1] > 0.1; };

  function update() { fl = Math.max(0, Math.min(B.N - 1, Math.round((pl.y - B.F) / B.S)));
    for (const n in FLATS) { const who = FLATS[n], f = flatAt(+n), r = R[n] || make(+n), a = days.at(who.name), st = away(who.name) ? 'away' : a.s, home = st === 'home' || st === 'asleep', was = r.st; r.st = st;
      if (home && f.k === fl && player.on && !r.spawned) { r.spawned = true; r.dead = false; r.busy = false; const g = ++r.gen;
        people.spawn({ model: who.model, host: G, height: who.height }).then((P) => { if (!alive || r.dead || g !== r.gen) { P.dispose(); return; } r.P = P; const p = r.at(HUB[0], HUB[1]); P.place(p[0], r.fy, p[2], r.ang(0, -1)); if (st === 'asleep') lie(r, true); run(() => routine(r)); }).catch(() => { r.spawned = false; }); }
      else if (r.P && !home && was !== st && !r.leaving) { r.leaving = true; run(() => leave(r)).then(() => { r.leaving = false; }); }
      else if (r.P && (f.k !== fl || !player.on) && !r.open && !r.leaving) drop(r); } }

  function near() { if (!player.on || pl.y > level(B.N - 1) + 1.2) return null;   /* on the roof stair or the roof: no door is at hand */ for (const n in doors()) { const d = doors()[n], f = flatAt(+n); if (d.k !== fl || d.open) continue; const u = f.sx * pl.x - B.C, v = f.sz * pl.z - B.K; if (v < 0.02 && v > -0.9 && u > T.door[0] - 0.3 && u < T.door[1] + 0.3) return +n; } return null; }

  return {
    tick(dt) { t += dt; host.worldToLocal(pl.copy(player.w)); eye.set(pl.x, pl.y + 1.55, pl.z); if (msg > 0) msg -= dt;
      scan -= dt; if (scan <= 0) { scan = 0.7; update(); } gym.tick(dt, pl);
      for (const n in R) { const r = R[n]; if (!r.P) continue; r.P.tick(dt);
        if (r.open) { const q = uv(r), by = fl === r.f.k && q[1] > -1.9 && q[0] > T.door[0] - 1.6 && q[0] < T.door[1] + 1.6; r.quit = inside(r) || by ? 0 : r.quit + dt;
          if (brain.on && inside(r) && !r.lying) { const d = Math.hypot(r.P.pos.x - pl.x, r.P.pos.z - pl.z); if (d < 3.2) { host.localToWorld(_w.set(r.P.pos.x, r.fy, r.P.pos.z)); bar.offer(r.hear, d, _w.x, _w.z); } }
          if (inside(r) && !r.busy && !r.P.seated && !r.P._path) r.P.look = eye;
          if (r.quit > 4 && !r.leaving) { r.open = false; const d = doors()[r.n]; if (d) d.open = false; r.P.look = null; if (r.st === 'home' || r.st === 'asleep') { r.gen++; r.P.halt(); run(() => routine(r)); } } } } },
    alts() { return gym.alts(); },
    hint() { const gh = gym.hint(); if (gh || gym.busy) return gh; if (msg > 0) return ''; const n = near(); if (!n || (R[n] && R[n].coming)) return ''; return 'Knock at flat ' + n + (FLATS[n] ? ' \u2014 ' + FLATS[n].name : ''); },
    act() { if (gym.busy || gym.hint()) return gym.act(); const n = near(); if (!n) return false; const r = R[n]; msg = 4;
      if (r && r.coming) return true;
      if (!r || !r.P || r.leaving) { caption('', 'You knock. No one answers.', 3.5); return true; }
      caption('', 'You knock.', 2); r.coming = true; run(() => answer(r)).then(() => { r.coming = false; }); return true; },
    dbg: { R, gym: gym.dbg, get fl() { return fl; }, near },
    dispose() { alive = false; gym.dispose(); for (const n in R) { const r = R[n]; r.dead = true; if (r.P) r.P.dispose(); } cover.dispose(); if (G.parent) G.parent.remove(G); }
  };
}
