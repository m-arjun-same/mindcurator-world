/* Mind Curator World — the client's motion: which of his clips play, how far through, and how much of each.

   No page code and no three.js in here, so it is checked in Node (qa: client-motion-test.mjs).

   It follows the way the game these clips were made for plays them (read from its tables, not run):
     Stand Idle      loops; off the board, the board propped beside him                      in 0.25 s
     Jump on Board   once, at 1.2x: from Stand Idle's first pose onto the board                in 0.15 s
     Ride Idle       loops; 1.3x when slow, easing to 1x when fast                           in 0.2-0.3 s
     Push            starts and ends in Ride Idle's first pose, so it is looped while he
                     kicks; the foot is on the ground from 0.583 s to 0.875 s                 in 0.25 s
     Slow Stop       once, held at its end while he brakes                                   in 0.1 s
     Brake Frontside once, at 1.4x: the foot goes down and he stops                          in 0.2 s
     Step Off        once, at 1.3x: starts in Brake Frontside's last pose, ends in
                     Stand Idle's first                                                      in 0.15 s
     Soft Hit        once: he has run into something; ends in Ride Idle's first pose        in 0.1 s
     Walk            our own clip, for steps and lifts, where the board is not under him     in 0.25 s
   Every change is a cross-fade of weights that always add up to 1; nothing switches hard.

   step(dt, inp) -> out
     inp: speed (m/s), stick (0..1, how far the stick is held), top (the speed he is after), board (he may be on the board:
          on the level, on his feet, not pinned), brake (stick pulled back against the way he is rolling), hit (ran into something)
     out: w{clip: weight}, t{clip: seconds}, state, drive (0..1: a foot is pushing the ground now), stop (he is putting a foot
          down: the ground speed should be brought to nothing), board (draw the board), off (0..1: how far he is stood beside
          the board rather than on it), walk (0..1: the weight of the walk) */
export const RATE = { mount: 1.2, foot: 1.4, off: 1.3, push: 1, slow: 1, hit: 1, stand: 1 };
export const PUSH_DOWN = 0.5833, PUSH_UP = 0.875;      /* the pushing foot is on the ground between these, in the clip's seconds */
export const MOUNT_FROM = 0.10, MOUNT_TO = 0.50, ON_DECK = 0.92;   /* Jump on Board: the run-up that drives him; when both feet are on */
export const STOP_AT = 1.0;      /* m/s: rolling slower than this with the stick let go, he puts a foot down */
const LOOPS = { stand: 1, ride: 1, walk: 1 };
const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export const rideRate = (v) => 1.3 - 0.3 * sm((v - 3) / 9);

export function createMotion(dur) {
  const names = Object.keys(dur), has = (n) => dur[n] > 0;
  for (const n of ['stand', 'mount', 'ride', 'push', 'slow', 'foot', 'off']) if (!has(n)) throw new Error('motion: no "' + n + '" clip');
  const w = {}, t = {}; for (const n of names) { w[n] = 0; t[n] = 0; } w.stand = 1;
  let state = 'stand', fade = 0.25;
  const out = { w, t, state, drive: 0, stop: false, board: true, off: 1, walk: 0 };
  /* to another clip: over f seconds; from `at` if it is not still showing (a clip that is, carries on from where it is) */
  const go = (s, f, at) => { state = s; fade = Math.max(0.03, f); if (at != null && w[s] < 0.02) t[s] = at; };
  const done = (n) => t[n] >= dur[n] - 1e-4;

  function step(dt, inp) {
    dt = Math.min(0.1, Math.max(0, dt || 0));
    const v = inp.speed || 0, stick = inp.stick || 0, held = stick > 0.05, after = (inp.top || 4.4) * Math.max(stick, 0.2);
    if (!inp.board) {                       /* steps, a lift, a seat: on his feet, the board put away */
      const s = has('walk') && v > 0.15 ? 'walk' : 'stand';
      if (state !== s) go(s, 0.25, s === 'stand' ? 0 : null);
    } else switch (state) {
      case 'walk': go('stand', 0.25, 0); break;
      case 'stand': if (held) go('mount', 0.15, 0); break;
      case 'mount': if (done('mount')) go('ride', 0.2, 0); break;
      case 'ride':
        if (inp.hit && has('hit')) go('hit', 0.1, 0);
        else if (inp.brake) go('slow', 0.12, 0);
        else if (held && v < after * 0.85) go('push', 0.25, 0);
        else if (!held && v < STOP_AT) go('foot', 0.2, 0);
        break;
      case 'push':
        if (inp.hit && has('hit')) go('hit', 0.1, 0);
        else if (inp.brake) go('slow', 0.12, 0);
        else if (!held && t.push < 0.42) go('ride', 0.3, null);                    /* let go before the wind-up: no kick */
        else if (done('push')) { if (held && v < after * 0.97) t.push = 0; else go('ride', 0.25, 0); }   /* its end is its start: kick again, or roll */
        break;
      case 'slow':
        if (!inp.brake && t.slow > 0.3) { if (!held && v < STOP_AT) go('foot', 0.2, 0); else go('ride', 0.3, 0); }   /* held at its end for as long as he brakes */
        break;
      case 'foot':
        if (held && t.foot < dur.foot * 0.45) go('push', 0.3, 0);                  /* changed his mind with the foot barely down */
        else if (done('foot')) go('off', 0.15, 0);
        break;
      case 'off': if (done('off')) go('stand', 0.25, 0); break;
      case 'hit': if (done('hit')) go('ride', 0.2, 0); break;
    }
    /* time: the clip he is in runs; a loop still fading out keeps running; a one-shot fading out holds where it was */
    for (const n of names) {
      if (n !== state && !(LOOPS[n] && w[n] > 0)) continue;
      const r = n === 'ride' ? rideRate(v) : n === 'walk' ? Math.min(1.9, Math.max(0.5, v / (inp.belt || 0.92))) : (RATE[n] || 1);
      t[n] += dt * r;
      if (LOOPS[n]) { if (t[n] >= dur[n]) t[n] %= dur[n]; } else if (t[n] > dur[n]) t[n] = dur[n];
    }
    /* weights: the one he is in rises, the rest fall, both over `fade`; then made to add up to 1 */
    const k = dt / fade; let sum = 0;
    for (const n of names) { w[n] = n === state ? Math.min(1, w[n] + k) : Math.max(0, w[n] - k); sum += w[n]; }
    if (sum <= 1e-6) { w[state] = 1; sum = 1; }
    for (const n of names) w[n] /= sum;

    out.state = state;
    out.drive = state === 'push' ? (t.push >= PUSH_DOWN && t.push <= PUSH_UP ? 1 : 0) : state === 'mount' ? (t.mount >= MOUNT_FROM && t.mount <= MOUNT_TO ? 1 : 0) : 0;
    out.stop = state === 'foot' || state === 'off' || (state === 'stand' && !held);
    out.board = !!inp.board;
    out.walk = has('walk') ? w.walk : 0;
    /* stood beside the board: all of Stand Idle, the end of Step Off, the start of Jump on Board, most of Brake Frontside */
    out.off = Math.min(1, w.stand + w.off * sm(t.off / dur.off) + w.mount * (1 - sm(t.mount / ON_DECK)) + (has('foot') ? w.foot * 0.6 * sm(t.foot / dur.foot) : 0) + w.off * 0.6 * (1 - sm(t.off / dur.off)));
    return out;
  }
  return { step, out, get state() { return state; } };
}

/* ---- the ground speed that goes with it (used by js/foot.js for the client only) ----
   v: speed now; sp: the speed the stick asks for; m: out.* of the last step; held; brake. Returns the new speed. */
export const KICK = 6.5;            /* m/s²: while a foot is pushing */
export function roll(v, dt, sp, m, held, brake) {
  if (brake) return Math.max(0, v - 5 * dt);                                            /* foot dragging: hard */
  if (m && m.stop) return v * Math.exp(-5 * dt);                                        /* foot down: to a stand */
  if (m && m.drive > 0 && held && v < sp) return Math.min(sp, v + KICK * m.drive * dt); /* the kick */
  const drag = held && v <= sp + 0.3 ? 0.2 + 0.04 * v : 0.45 + 0.1 * v;                 /* rolling on; let go, or going faster than asked, it dies sooner */
  return Math.max(0, v - drag * dt);
}
/* how fast he can turn: tight when slow, wide when fast */
export const turnRate = (v) => 5.2 - 3.0 * Math.min(1, Math.max(0, v / 4.4));
