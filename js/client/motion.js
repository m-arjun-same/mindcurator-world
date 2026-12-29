/* Mind Curator World — the client's motion: which of his clips play, how far through, and how much of each.

   No page code and no three.js in here, so it is checked in Node (qa: client-motion-test.mjs).

   ON FOOT (the way he goes about by default; our own clips, js/client/actions.js):
     idle, walk, run, turn   mixed by his speed: idle below a stroll, walk, then run; `turn` (stepping on the spot) while he swings
                             round standing. walk, run and turn share one phase, wound on at speed / stride, so a foot that is down
                             stays where it is on the ground at any speed
     jump                    one clip wound through by js/foot.js (inp.jump: 0..1)
     sit, drive              seated: on a chair or beside the driver; at the wheel
   ON THE BOARD (asked for with the Skateboard button; the clips of the game the skater comes from, played the way its tables
   play them: read, not run):
     Stand Idle      the board stood beside him: the step between carrying it and riding it      in 0.3 s
     Jump on Board   once, at 1.2x: from Stand Idle's first pose onto the board                 in 0.15 s
     Ride Idle       loops; 1.3x when slow, easing to 1x when fast; he stays on it when stopped  in 0.2-0.3 s
     Push            starts and ends in Ride Idle's first pose, so it is looped while he
                     kicks; the foot is on the ground from 0.583 s to 0.875 s                  in 0.25 s
     Slow Stop       once, held at its end while he brakes                                    in 0.1 s
     Brake Frontside once, at 1.4x: the foot goes down and he stops (he is getting off)       in 0.2 s
     Step Off        once, at 1.3x: ends in Stand Idle's first pose; then the board is picked up in 0.15 s
     Soft Hit        once: he has run into something                                          in 0.1 s
     Ollie, Kickflip, 360 Shuv   once each, in the air (js/foot.js gives the height, as the game's physics did)   in 0.08 s
     Soft Landing 1  once, when the wheels are down again                                     in 0.08 s
     Manual          loops while the key is held                                              in 0.2 s
   Every change is a cross-fade of weights that always add up to 1; nothing switches hard.

   step(dt, inp) -> out
     inp: speed (m/s), stick (0..1), top (the speed he is after on the board), board (he is to be on the board: asked for, and
          the ground allows it), now (get off at once: steps, a lift, a seat, the car), brake, hit, k (his scale: world metres per
          rig metre), turn (rad/s he is swinging round at), seat ('' | 'sit' | 'drive'), jump (null, or 0..1 through the jump clip),
          trick ('' | 'ollie' | 'kick' | 'shuv': start it now), air (he is off the ground), manual (key held)
     out: w{clip: weight}, t{clip: seconds}, state, ride (the board carries him: its ground speed is roll()'s), hold (he stands
          where he is: the board is being put down or picked up), drive (0..1: a foot is pushing the ground now), stop (a foot is
          down to stop him), board (draw the board), off (0..1: how far he is stood beside the board rather than on it),
          carry (0..1: the board is in his hand), onfoot (0..1), busy (a trick or a landing is playing) */
export const RATE = { mount: 1.2, foot: 1.4, off: 1.3, push: 1, slow: 1, hit: 1, stand: 1, ollie: 1, kick: 1, shuv: 1, land: 1, manual: 1, idle: 1 };
export const PUSH_DOWN = 0.5833, PUSH_UP = 0.875;      /* the pushing foot is on the ground between these, in the clip's seconds */
export const MOUNT_FROM = 0.10, MOUNT_TO = 0.50, ON_DECK = 0.92;   /* Jump on Board: the run-up that drives him; when both feet are on */
export const STOP_AT = 1.0;      /* m/s */
export const STRIDE = { walk: 1.30, run: 2.90 };       /* rig metres a cycle (js/client/actions.js WALK.stride, RUN.stride) */
export const RUN_FROM = 2.3, RUN_FULL = 3.5;           /* m/s: where the walk gives way to the run */
const LOOPS = { stand: 1, ride: 1, idle: 1, walk: 1, run: 1, turn: 1, manual: 1 };
const OWN = ['idle', 'walk', 'run', 'turn', 'jump', 'sit', 'drive'], GAIT = ['walk', 'run', 'turn'], RIDES = { mount: 1, ride: 1, push: 1, slow: 1, foot: 1, off: 1, hit: 1, ollie: 1, kick: 1, shuv: 1, land: 1, manual: 1 }, TRICK = { ollie: 1, kick: 1, shuv: 1 };
const FADE = { gait: 0.22, sit: 0.45, drive: 0.5, jump: 0.12 };
const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export const rideRate = (v) => 1.3 - 0.3 * sm((v - 3) / 9);

export function createMotion(dur) {
  const names = Object.keys(dur), has = (n) => dur[n] > 0;
  for (const n of ['stand', 'mount', 'ride', 'push', 'slow', 'foot', 'off']) if (!has(n)) throw new Error('motion: no "' + n + '" clip');
  const feet = has('idle') && has('walk');           /* without our own clips he is the v163 skater: on the board wherever he can be */
  const w = {}, t = {}, tg = {}; for (const n of names) { w[n] = 0; t[n] = 0; tg[n] = 0; }
  let state = feet ? 'gait' : 'stand', fade = 0.25, ph = 0, sT = 0; if (feet) w.idle = 1; else w.stand = 1;
  const out = { w, t, state, ride: false, hold: false, drive: 0, kick: 0, stop: false, board: true, off: feet ? 0 : 1, carry: feet ? 1 : 0, onfoot: feet ? 1 : 0, busy: false, phase: 0 };
  /* to another clip: over f seconds; from `at` if it is not still showing (a clip that is, carries on from where it is) */
  const go = (s, f, at) => { state = s; sT = 0; fade = Math.max(0.03, f); if (at != null && has(s) && w[s] < 0.02) t[s] = at; };
  const done = (n) => t[n] >= dur[n] - 1e-4;

  function step(dt, inp) {
    dt = Math.min(0.1, Math.max(0, dt || 0)); sT += dt;
    const v = inp.speed || 0, stick = inp.stick || 0, held = stick > 0.05, after = (inp.top || 4.4) * Math.max(stick, 0.2);
    const want = !!inp.board || !feet, riding = !!RIDES[state], trick = inp.trick && has(inp.trick) ? inp.trick : '';
    if (!want) {
      const to = inp.seat && has(inp.seat) ? inp.seat : inp.jump != null && has('jump') ? 'jump' : 'gait';
      if (riding) {                                       /* getting off: a foot down, step off, the board picked up */
        if (inp.now) go(to, 0.25, 0);
        else if (TRICK[state]) { if (!inp.air && sT > 0.2) go('land', 0.08, 0); }
        else if (state === 'mount') go('stand', 0.2, 0);
        else if (state === 'foot') { if (done('foot')) go('off', 0.15, 0); }
        else if (state === 'off') { if (done('off')) go('stand', 0.25, 0); }
        else if (state !== 'land' || sT > 0.35) go('foot', 0.2, 0);
      } else if (state === 'stand') { if (inp.now || sT > 0.3) go(to, inp.now ? 0.25 : 0.4, 0); }
      else if (state !== to) go(to, Math.max(FADE[to] || 0.25, state === 'sit' || state === 'drive' ? FADE[state] : 0), to === 'gait' ? null : 0);
    } else switch (state) {
      case 'gait': case 'jump': case 'sit': case 'drive': case 'walk': go('stand', 0.3, 0); break;   /* the board goes down beside him */
      case 'stand': if (!feet ? held : w.stand > 0.9) go('mount', 0.15, 0); break;
      case 'mount': if (done('mount')) go('ride', 0.2, 0); break;
      case 'ride': case 'push': case 'manual':
        if (inp.hit && has('hit')) go('hit', 0.1, 0);
        else if (trick) go(trick, 0.08, 0);
        else if (inp.brake) go('slow', 0.12, 0);
        else if (state === 'manual') { if (!inp.manual || v < 0.6) go('ride', 0.25, 0); }
        else if (inp.manual && has('manual') && v > 0.8) go('manual', 0.2, null);
        else if (state === 'ride') { if (held && v < after * 0.85) go('push', 0.25, 0); else if (!feet && !held && v < STOP_AT) go('foot', 0.2, 0); }
        /* (a push once begun is carried through: a short tap of the key is one whole kick, and he rolls on from it. Before v169 a key let go
           in the first 0.42 s gave no kick at all, and the foot only reaches the ground at 0.58 s: taps did nothing; qa: client-taps-test-v169.mjs) */
        else if (done('push')) { if (held && v < after * 0.97) t.push = 0; else go('ride', 0.25, 0); }   /* its end is its start: kick again, or roll */
        break;
      case 'slow':
        if (!inp.brake && t.slow > 0.3) { if (!feet && !held && v < STOP_AT) go('foot', 0.2, 0); else go('ride', 0.3, 0); }   /* held at its end for as long as he brakes */
        break;
      case 'ollie': case 'kick': case 'shuv': if (!inp.air && sT > 0.2) { if (has('land')) go('land', 0.08, 0); else go('ride', 0.2, 0); } break;
      case 'land': if (trick && sT > 0.3) go(trick, 0.08, 0); else if (sT > 0.55 || done('land')) go('ride', 0.3, 0); break;
      case 'foot':
        if (held && t.foot < dur.foot * 0.45) go('push', 0.3, 0);                  /* changed his mind with the foot barely down */
        else if (done('foot')) go('off', 0.15, 0);
        break;
      case 'off': if (done('off')) go('stand', 0.25, 0); break;
      case 'hit': if (done('hit')) go('ride', 0.2, 0); break;
    }
    /* what should show */
    for (const n of names) tg[n] = 0;
    if (state === 'gait') {
      const r = sm((v - RUN_FROM) / (RUN_FULL - RUN_FROM)), mv = sm(v / 0.45), tn = (1 - mv) * sm((Math.abs(inp.turn || 0) - 0.6) / 1.8) * (has('turn') ? 1 : 0);
      tg.idle = (1 - mv) * (1 - tn); if (has('turn')) tg.turn = tn; tg.walk = mv * (has('run') ? 1 - r : 1); if (has('run')) tg.run = mv * r;
      /* one phase for every gait: a cycle is `stride` of ground */
      /* setting off and pulling up, the walk is only part of what shows (the rest is him stood still), so his feet reach only that part of
         a stride: the cycle turns that much faster, and a foot that is down still stays where it is on the ground */
      const wm = w.walk + (w.run || 0), part = Math.min(1, Math.max(0.3, wm)), rr = wm > 0.02 ? (w.run || 0) / wm : r;
      const stride = (STRIDE.walk + (STRIDE.run - STRIDE.walk) * rr) * (inp.k || 1) * part;
      ph += dt * Math.max(Math.min(v / stride, 2.4), tn > 0.05 ? 1.7 * tn : 0, wm > 0.02 && v < 0.3 ? 0.6 : 0); ph -= Math.floor(ph);
    } else if (has(state)) tg[state] = 1; else tg[feet ? 'idle' : 'stand'] = 1;
    for (const n of GAIT) if (has(n)) t[n] = ph * dur[n];
    if (has('jump') && inp.jump != null) t.jump = Math.min(1, Math.max(0, inp.jump)) * dur.jump;
    /* time: the clip he is in runs; a loop still fading out keeps running; a one-shot fading out holds where it was */
    for (const n of names) {
      if (n === 'walk' || n === 'run' || n === 'turn' || n === 'jump' || n === 'sit' || n === 'drive') continue;
      if (n !== state && !(LOOPS[n] && w[n] > 0)) continue;
      const r = n === 'ride' ? rideRate(v) : (RATE[n] || 1);
      t[n] += dt * r;
      if (LOOPS[n]) { if (t[n] >= dur[n]) t[n] %= dur[n]; } else if (t[n] > dur[n]) t[n] = dur[n];
    }
    /* weights: each moves toward what should show, over `fade`; then made to add up to 1 */
    const k = dt / fade; let sum = 0;
    for (const n of names) { w[n] += Math.max(-k, Math.min(k, tg[n] - w[n])); if (w[n] < 0) w[n] = 0; sum += w[n]; }
    if (sum <= 1e-6) { const n = has(state) ? state : feet ? 'idle' : 'stand'; w[n] = 1; sum = 1; }
    for (const n of names) w[n] /= sum;

    out.state = state; out.phase = ph;
    out.ride = !!RIDES[state];
    out.hold = state === 'stand' && feet;
    out.drive = state === 'push' ? (t.push >= PUSH_DOWN && t.push <= PUSH_UP ? 1 : 0) : state === 'mount' ? (t.mount >= MOUNT_FROM && t.mount <= MOUNT_TO ? 1 : 0) : 0;
    out.kick = state === 'push' ? (inp.top || 4.4) : 0;   /* the speed a kick may take him to when the stick has been let go */
    out.stop = state === 'foot' || state === 'off' || (state === 'stand' && (feet || !held));
    out.busy = !!TRICK[state] || state === 'land';
    let own = 0; for (const n of OWN) if (has(n)) own += w[n];
    out.carry = own; out.onfoot = own;
    out.board = (has('sit') ? w.sit : 0) + (has('drive') ? w.drive : 0) < 0.5;
    /* stood beside the board: all of Stand Idle, the end of Step Off, the start of Jump on Board, most of Brake Frontside */
    out.off = Math.min(1, w.stand + w.off * sm(t.off / dur.off) + w.mount * (1 - sm(t.mount / ON_DECK)) + w.foot * 0.6 * sm(t.foot / dur.foot) + w.off * 0.6 * (1 - sm(t.off / dur.off)));
    return out;
  }
  return { step, out, get state() { return state; } };
}

/* ---- the ground speed that goes with it on the board (used by js/foot.js for the client only) ----
   v: speed now; sp: the speed the stick asks for; m: out.* of the last step; held; brake. Returns the new speed. */
export const KICK = 6.5;            /* m/s²: while a foot is pushing */
export function roll(v, dt, sp, m, held, brake) {
  if (brake) return Math.max(0, v - 5 * dt);                                            /* foot dragging: hard */
  if (m && m.stop) return v * Math.exp(-5 * dt);                                        /* foot down: to a stand */
  if (m && m.drive > 0 && held && v < sp) return Math.min(sp, v + KICK * m.drive * dt); /* the kick */
  if (m && m.drive > 0 && !held && m.kick > 0 && v < m.kick) return Math.min(m.kick, v + KICK * m.drive * dt);   /* the kick of a tap: the key is up again before the foot is down */
  const drag = held && v <= sp + 0.3 ? 0.2 + 0.04 * v : 0.45 + 0.1 * v;                 /* rolling on; let go, or going faster than asked, it dies sooner */
  return Math.max(0, v - drag * dt);
}
/* how fast he can turn: tight when slow, wide when fast */
export const turnRate = (v) => 5.2 - 3.0 * Math.min(1, Math.max(0, v / 4.4));

/* ---- jumps (js/foot.js) ---- up: m/s he leaves the ground at; G: m/s² */
export const G = 11.5;
export const JUMPS = { foot: { up: 3.25, pre: 0.22, post: 0.32 }, ollie: { up: 3.1 }, kick: { up: 3.9 }, shuv: { up: 4.1 } };
