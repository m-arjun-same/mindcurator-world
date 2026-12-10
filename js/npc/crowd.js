/* Mind Curator World — the people in the street. A handful of walkers kept near the visitor, never the whole city's worth:
   they walk the pavements either side of the three streets, stop to look about, take a call, read a message, sit a while on
   the benches by the trees, cross at the zebra by the roundabout when the road is clear, and go in and out of the places.
   Whoever falls far behind is let go and someone else is set down ahead, out of the way, so the count never grows.
   How many: three on the low tier, six on the middle, nine on the high. Their bodies and clips are fetched once the drive
   has begun, not with the page. */
import * as THREE from 'three';
import { tags } from './tags.js';
import { days } from './days.js';
import { CANCEL, handFrame } from './people.js';
import { brain, mind, speak as aloud, caption, bar, noAnswer } from './brain.js';

const Y = 0.15, STEP = 2.5, A0 = 30.5, A1 = 322;
const ARMS = [[-1, 0], [1, 0], [0, 1]];
const MODELS = ['street-man-33', 'street-woman-24', 'street-man-68'];
const TINTS = [null, [0.62, 0.7, 0.92], [0.95, 0.82, 0.66], [0.55, 0.56, 0.6], [0.78, 0.92, 0.8], [0.9, 0.7, 0.7]];
/* where the way in is, in each place's own metres (as its people know it: js/npc/at/<id>.js), for those on the ground floor */
const DOORS = { 'free-sample': [-0.65, 0.08, -0.15], quote: [0, 0.1, 3.8], papers: [-1.3, 0.28, 0.9], handover: [12.1, 0.1, 1.0], contact: [-0.9, 0.055, 3.2], showroom: [-11.6, 0.35, 4.4] };
const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];

export function createCrowd(env, { life, people, player, solids, places, drive, foot, q }) {
  const N = q.tier === 0 ? 3 : q.tier === 1 ? 6 : 9, FAR = q.tier === 0 ? 62 : 86, NEAR = 30;
  const G = new THREE.Group(); G.userData.ghost = true; env.scene.add(G); let resting = false;
  const cap = () => { const d = window.MCW && MCW.day; return d && d.night > 0.6 ? Math.ceil(N / 3) : N; };
  const list = [], lanes = [], benches = [], doors = []; let state = 0, clock = 0, t = 0, serial = 0;
  const _v = new THREE.Vector3();
  /* a phone for the hand that makes a call or reads a message: a dark slab of glass with rounded corners, one to a walker, shown only then */
  const phoneGeo = (() => { const w = 0.07, h = 0.146, r = 0.011, sh = new THREE.Shape(); sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0); sh.lineTo(w / 2, h / 2 - r); sh.absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2); sh.lineTo(-w / 2 + r, h / 2); sh.absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI); sh.lineTo(-w / 2, -h / 2 + r); sh.absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 2, curveSegments: 6 }); g.rotateX(Math.PI / 2); g.translate(0, 0.0052, 0); return g; })();   /* lies in the palm: long way along z, face up y */
  const phoneMat = new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.22, metalness: 0.5, envMapIntensity: 0.9 });
  const _hp = new THREE.Vector3(), _hq = new THREE.Quaternion(), _o = new THREE.Vector3(); const _e1 = new THREE.Vector3(), _ex = new THREE.Vector3(), _ey = new THREE.Vector3(), _ez = new THREE.Vector3(), _m4 = new THREE.Matrix4(), _eq = new THREE.Quaternion();

  /* the lanes: each street, each side, a string of points 2.5 m apart along the pavement, kept clear of lamps, trees and walls */
  function lay() {
    for (let ai = 0; ai < 3; ai++) for (const side of [-1, 1]) {
      const u = ARMS[ai], l = [u[1], -u[0]], pts = [];
      for (let a = A0; a <= A1; a += STEP) {
        let ok = null; for (const lat of [10.7, 10.1, 11.3, 9.4, 12.2, 7.7]) { const x = u[0] * a + l[0] * lat * side, z = u[1] * a + l[1] * lat * side; if (!solids.blocked(x, z, 0.8)) { ok = { x, z, a, lat }; break; } }
        pts.push(ok);
      }
      lanes.push({ ai, side, u, l, pts });
    }
    /* benches out of doors, by the pavement: the spot in front of each seat and the way a sitter faces */
    for (const p of places.list) for (const s of (p.seatsOut || [])) { if (Math.abs(s.y - Y) > 0.3) continue; const ln = nearest(s.x, s.z, 9); if (ln) benches.push({ x: s.x, z: s.z, th: s.th, ln, by: null, place: p, cx: s.x, cz: s.z }); }
    /* two seats to a bench: its middle, to know where its ends are */
    for (const b of benches) { const o = benches.find((o) => o !== b && Math.abs(o.th - b.th) < 0.01 && Math.hypot(o.x - b.x, o.z - b.z) < 1.2); if (o) { b.cx = (b.x + o.x) / 2; b.cz = (b.z + o.z) / 2; } }
    /* the doors a walker can reach in a straight line from the pavement */
    for (const p of places.list) { const d = DOORS[p.id]; if (!d || !p.inner || !p.inner.host) continue; p.inner.host.updateWorldMatrix(true, false); _v.set(d[0], d[1], d[2]); p.inner.host.localToWorld(_v);
      const ln = nearest(_v.x, _v.z, 30); if (!ln) continue; const a = ln.lane.pts[ln.i]; let clear = true; const len = Math.hypot(_v.x - a.x, _v.z - a.z);
      for (let k = 0.6; k < len - 1.6; k += 0.4) if (solids.blocked(a.x + (_v.x - a.x) * k / len, a.z + (_v.z - a.z) * k / len, 0.3)) { clear = false; break; }
      if (clear) doors.push({ x: _v.x, y: _v.y, z: _v.z, ln, place: p }); }
  }
  function nearest(x, z, max) { let best = null, bd = max; for (const lane of lanes) for (let i = 0; i < lane.pts.length; i++) { const p = lane.pts[i]; if (!p) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = { lane, i }; } } return best; }

  const others = (W, x, z, r) => { for (const o of list) if (o !== W && o.P && Math.hypot(o.P.pos.x - x, o.P.pos.z - z) < r) return true; return false; };
  const carNear = (x, z, r) => !foot.active && Math.abs(drive.st.v) > 1.2 && Math.hypot(drive.st.x - x, drive.st.z - z) < r;
  /* the car itself, moving or parked: nobody walks into it */
  const inCar = (x, z, m) => { const c = drive.st, dx = x - c.x, dz = z - c.z; if (Math.abs(dx) + Math.abs(dz) > 9) return false; const s = Math.sin(c.th), k = Math.cos(c.th); return Math.abs(dx * s + dz * k) < 2.45 + m && Math.abs(dx * k - dz * s) < 1.05 + m; };
  /* it is coming at him: he gets out of its line, to the side he is already on, as far as there is room */
  function dodge(W) {
    const P = W.P, c = drive.st; if (foot.active || P.seated || Math.abs(c.v) < 1.5) return;
    const sg = Math.sign(c.v), fx = Math.sin(c.th) * sg, fz = Math.cos(c.th) * sg, dx = P.pos.x - c.x, dz = P.pos.z - c.z, along = dx * fx + dz * fz, lat = dx * fz - dz * fx;
    if (along < -1 || along > 3 + Math.abs(c.v) * 1.3 || Math.abs(lat) > 2.2) return;
    for (const sd of [lat >= 0 ? 1 : -1, lat >= 0 ? -1 : 1]) for (const far of [3.4, 2.6]) { const k = sd * far - lat, x = P.pos.x + fz * k, z = P.pos.z - fx * k; if (solids.blocked(x, z, 0.3)) continue;
      if (!P._path) P._path = []; if (W.dodged) P._path.shift(); P._path.unshift(new THREE.Vector3(x, P.pos.y, z)); W.dodged = 1.6; W.pace0 = W.pace0 || P._speed || P.pace; P._speed = Math.max(P.pace * 1.9, 2.4); return; }
  }

  /* a walker's track: on his own side of the lane (keep left), a little off the line so no two tread the same stones */
  const on = (W, p) => [p.x + W.lane.l[0] * W.lane.side * W.off, Y, p.z + W.lane.l[1] * W.lane.side * W.off];

  async function sit(W, b) {
    const P = W.P, ax = Math.cos(b.th), az = -Math.sin(b.th), fx = Math.sin(b.th), fz = Math.cos(b.th);            /* along the bench; the way it faces */
    if (b.by || (player.on && Math.hypot(player.w.x - b.x, player.w.z - b.z) < 2.5)) return;
    /* round the nearer end of it, not over it */
    const sgn = (P.pos.x - b.cx) * ax + (P.pos.z - b.cz) * az > 0 ? 1 : -1, way = [b.cx + ax * sgn * 1.55, b.cz + az * sgn * 1.55];
    if (solids.blocked(way[0], way[1], 0.3) || solids.blocked(way[0] - fx * 1.5, way[1] - fz * 1.5, 0.3)) return;
    b.by = W; W.bench = b;
    try {
      await P.go([[way[0] - fx * 1.5, Y, way[1] - fz * 1.5], [way[0], Y, way[1]], [b.x, Y, b.z]]);
      await P.turn(b.th); P.seated = true; await P.once('Sit down');
      /* his hands come to rest on his thighs */
      for (const [sd, q] of [['R', -1], ['L', 1]]) P.reach(sd, P.pos.x - fx * 0.2 + ax * q * 0.15, Y + 0.6, P.pos.z - fz * 0.2 + az * q * 0.15);
      const till = t + rnd(18, 45); while (t < till) { P.look = Math.random() < 0.5 ? null : new THREE.Vector3(P.pos.x + Math.sin(b.th + rnd(-1, 1)) * 8, 1.4, P.pos.z + Math.cos(b.th + rnd(-1, 1)) * 8); await P.wait(rnd(3, 7)); }
      P.look = null; P.drop('R'); P.drop('L'); await P.wait(0.3); P.seated = false; await P.once('Stand up');
      await P.go([[way[0], Y, way[1]], [way[0] - fx * 1.5, Y, way[1] - fz * 1.5]]);
    } finally { b.by = null; W.bench = null; }
  }

  async function cross(W) {
    const P = W.P, L = W.lane, u = L.u, l = L.l, s = L.side, a = A0 + rnd(-0.9, 0.9), at = (lat, y) => [u[0] * a + l[0] * lat, y, u[1] * a + l[1] * lat];
    const cx = u[0] * a, cz = u[1] * a;
    await P.go([at(s * 7.3, Y)]); await P.turn(Math.atan2(-l[0] * s, -l[1] * s));
    /* look both ways; wait for the road to be clear */
    P.look = new THREE.Vector3(cx + u[0] * 30, 1.2, cz + u[1] * 30); await P.wait(rnd(0.8, 1.6)); P.look = new THREE.Vector3(cx - u[0] * 30, 1.2, cz - u[1] * 30); await P.wait(rnd(0.6, 1.2));
    await P.until(() => !carNear(cx, cz, 34), 30); P.look = null;
    W.crossing = true; try { await P.go([at(s * 6.3, 0), at(-s * 6.3, 0), at(-s * 7.3, Y)], P.pace * 1.12); } finally { W.crossing = false; }
    W.lane = lanes.find((x) => x.ai === L.ai && x.side === -s); W.i = 0; W.dir = 1;
    await P.go([on(W, W.lane.pts[0])]);
  }

  async function enter(W, d) {
    const P = W.P, a = d.ln.lane.pts[d.ln.i]; W.entering = d; d.t = t + 12;   /* a doorway takes one at a time */
    d.t = 1e9; try { await P.go([[a.x, Y, a.z], [d.x, d.y, d.z]]); } finally { d.t = t + 5; }
    W.gone = true;                                  /* inside: someone else is set down somewhere */
  }

  async function live(W) {
    const P = W.P;
    if (W.from) { const d = W.from, a = d.ln.lane.pts[d.ln.i]; W.from = null; await P.go([[a.x, Y, a.z]]); }
    for (;;) {
      /* a stretch of pavement */
      const L = W.lane, pts = []; let n = Math.round(rnd(7, 22)), end = false;
      while (n-- > 0) { const j = W.i + W.dir; if (j < 0 || j >= L.pts.length || !L.pts[j]) { end = true; break; } W.i = j; pts.push(on(W, L.pts[j])); }
      if (pts.length) await P.go(pts);
      if (end) { if (W.i <= 1 && Math.random() < 0.75) { await cross(W); continue; } await P.wait(rnd(0.5, 2)); if (P.has('Look around')) await P.once('Look around'); W.dir = -W.dir; W.off = -W.off; continue; }
      const r = api.want != null ? api.want : Math.random();
      /* passing a door he can reach, he quite often has business inside */
      if (api.want == null && Math.random() < 0.3) { const d = doors.find((d) => d.ln.lane === L && Math.abs(d.ln.i - W.i) < 9 && !(d.place.it && foot.inside) && !(d.t > t)); if (d) { await enter(W, d); return; } }
      if (r < 0.16 && P.has('Look around')) { await P.wait(0.3); await P.once('Look around'); }
      else if (r < 0.32 && P.has('Phone call')) { P.loop = 'phone'; await P.wait(rnd(9, 20)); P.loop = 'idle'; await P.wait(0.8); }
      else if (r < 0.46 && P.has('Texting')) { P.loop = 'text'; await P.wait(rnd(6, 14)); P.loop = 'idle'; await P.wait(0.8); }
      else if (r < 0.68) { const b = benches.find((b) => !b.by && b.ln.lane === L && Math.abs(b.ln.i - W.i) < 5); if (b) await sit(W, b); }
      else if (r < 0.82) { const d = doors.find((d) => d.ln.lane === L && Math.abs(d.ln.i - W.i) < 9 && !(d.place.it && foot.inside) && !(d.t > t)); if (d) { await enter(W, d); return; } }
      else if (r < 0.9) { await P.wait(rnd(1, 3)); W.dir = -W.dir; W.off = -W.off; }
    }
  }

  /* where to set someone down: on a lane, not near, not far, ahead of the car if it is moving; or coming out of a door */
  function spot() {
    const px = player.w.x, pz = player.w.z, moving = !foot.active && Math.abs(drive.st.v) > 3, fx = Math.sin(drive.st.th), fz = Math.cos(drive.st.th), c = [];
    if (api.wantDoor || Math.random() < 0.25) { const ds = doors.filter((d) => { const k = Math.hypot(d.x - px, d.z - pz); return k > 14 && k < FAR - 10 && !(d.place.it && foot.inside) && !(d.t > t); }); if (ds.length) { const d = pick(ds); d.t = t + 9; return { door: d }; } }
    for (const lane of lanes) for (let i = 0; i < lane.pts.length; i++) { const p = lane.pts[i]; if (!p) continue; const dx = p.x - px, dz = p.z - pz, d = Math.hypot(dx, dz);
      if (d < NEAR || d > FAR - 12) continue; if (moving && dx * fx + dz * fz < 0) continue; if (others(null, p.x, p.z, 7)) continue; c.push({ lane, i }); }
    return c.length ? pick(c) : null;
  }

  async function add(W) {
    const s = spot(); if (!s) { W.idle = true; return; } W.idle = false; W.busy = true;
    const model = MODELS[W.k % MODELS.length], tint = TINTS[Math.floor(W.k / MODELS.length) % TINTS.length];
    let P; try { P = await people.spawn({ model, host: G, height: (model === 'street-man-68' ? 1.69 : model === 'street-woman-24' ? 1.63 : 1.76) + rnd(-0.03, 0.04), speed: rnd(1.0, 1.35), tint: tint && new THREE.Color(tint[0], tint[1], tint[2]) }); } catch (e) { W.busy = false; return; }
    W.phone = new THREE.Mesh(phoneGeo, phoneMat); W.phone.visible = false; W.phone.userData.ghost = true; G.add(W.phone); W.held = 0;
    W.P = P; W.gone = false; W.bench = null; W.entering = null; W.outOf = s.door || null; W.off = rnd(0.25, 0.6) * (Math.random() < 0.5 ? 1 : -1); W.ring = solids.circle(0, 0, 0.28);
    P.blocked = (x, z) => (player.on && Math.hypot(x - player.w.x, z - player.w.z) < 0.6) || others(W, x, z, 0.5) || (!W.dodged && inCar(x, z, 0.25));
    if (s.door) { const d = s.door; W.lane = d.ln.lane; W.i = d.ln.i; W.dir = Math.random() < 0.5 ? 1 : -1; W.from = d; const a = W.lane.pts[W.i]; P.place(d.x, d.y, d.z, Math.atan2(a.x - d.x, a.z - d.z)); }
    else { W.lane = s.lane; W.i = s.i; W.dir = Math.random() < 0.5 ? 1 : -1; W.off = Math.abs(W.off) * (W.dir > 0 ? 1 : -1); const p = on(W, s.lane.pts[s.i]); P.place(p[0], Y, p[2], Math.atan2(W.lane.u[0] * W.dir, W.lane.u[1] * W.dir)); }
    W.busy = false; const me = ++serial; W.me = me;
    start(W);
  }
  const start = (W) => live(W).catch((e) => { if (e !== CANCEL) { console.error(e); (window.MCW && MCW.errors || []).push('crowd: ' + (e && e.message || e)); } });
  /* ---- someone in the street has a mind of their own too, but keeps it to themselves: they speak only when the visitor speaks to them ---- */
  const KIND = { 'street-man-33': ['a man in his thirties out on an errand', false], 'street-woman-24': ['a young woman on her way through town', true], 'street-man-68': ['a retired man out for his walk', false] };
  const _eye = new THREE.Vector3(), woman = (W) => KIND[MODELS[W.k % MODELS.length]][1];
  /* everyone in the street is someone: a name of their own, never two alike */
  const NAMES = [['Ravi', 'Arjun', 'Nikhil', 'Rohan', 'Farhan', 'Suresh', 'Manoj', 'Imran'], ['Sana', 'Priya', 'Ananya', 'Divya', 'Pooja', 'Lakshmi', 'Nisha', 'Fatima'], ['Mr Rao', 'Mr Reddy', 'Mr Sharma', 'Mr Khan', 'Mr Nair', 'Mr Verma', 'Mr Das', 'Mr Joshi']];
  const nameOf = (W) => NAMES[W.k % MODELS.length][Math.floor(W.k / MODELS.length) % 8];
  /* called by name: they stop, turn and walk over to him (no mind asked) */
  function come(W) { const P = W.P; if (!P || W.busy || W.gone || W.crossing || W.entering || P.seated) return 'Yes?'; if (!W.chat) stop(W); W.heard = performance.now(); const e = Math.hypot(P.pos.x - player.w.x, P.pos.z - player.w.z); if (e < 2.4) return 'Yes?';
    W.coming = true; P.look = _eye; (async () => { let n = 0;
      while (W.coming && W.P === P && W.chat && n++ < 90) { const px = player.w.x, pz = player.w.z, dx = px - P.pos.x, dz = pz - P.pos.z, d = Math.hypot(dx, dz); if (d < 2.2) break; W.heard = performance.now();
        const a0 = Math.atan2(dx, dz), st = Math.min(3.2, d - 1.5); let went = false;
        for (const da of [0, 0.55, -0.55, 1.1, -1.1, 1.75, -1.75]) { const x = P.pos.x + Math.sin(a0 + da) * st, z = P.pos.z + Math.cos(a0 + da) * st; if (solids.blocked(x, z, 0.35) || solids.blocked((x + P.pos.x) / 2, (z + P.pos.z) / 2, 0.35)) continue; let g = places ? places.ground(x, z, P.pos.y + 0.25) : NaN; if (g !== g) g = P.pos.y;
          W.ring.off = true; try { await Promise.race([P.go([[x, g, z]], P.pace * 1.3), P.wait(st / P.pace + 1.5)]); } catch (e) { if (W.P !== P) return; } went = true; break; }
        if (!went) await P.wait(0.5).catch(() => {}); }
      W.coming = false; W.ring.off = false; if (W.P === P && W.chat) { P.halt(); P.loop = 'idle'; W.heard = performance.now(); P.turn([player.w.x, player.w.z]).catch(() => {}); } })().catch(() => { W.coming = false; });
    return 'Coming.'; }
  const card = (W) => { const F = window.MC && MC.FACTS || [], S = window.MC && MC.STEPS || [], d = window.MCW && MCW.day;
    return { body: { model: MODELS[W.k % MODELS.length], woman: woman(W), height: [1.76, 1.63, 1.69][W.k % MODELS.length], tint: TINTS[Math.floor(W.k / MODELS.length) % TINTS.length], age: [33, 24, 68][W.k % MODELS.length] }, name: nameOf(W), job: KIND[MODELS[W.k % MODELS.length]][0] + ', walking in the street (you do not work for the studio)', place: 'the streets around the buildings', nature: 'You are friendly and have plenty of time: you are glad to stop and talk for as long as this person likes, and you never say you are busy, in a hurry or must be going.',
      facts: ['This small city is laid out by Mind Curator Studio, a web studio in Hyderabad, India: each building is one step of how they make a website.', S.length ? 'The buildings along the streets, in order: ' + S.map((x) => x.name).join(', ') + '; the Studio stands at the roundabout, and there are Showroom, Packages, Papers and Contact buildings too.' : '', 'There is a cafe on the ground floor of the Build building: coffee, burgers and pizza.', 'In each building a manager by the door can explain what happens there; for what a website costs, people go to the Contact building.', 'You are only passing by: you know the town, not the studio\'s business. You were not waiting for anyone.'].filter(Boolean),
      spots: {}, gestures: [W.P.has('Wave') && 'wave', W.P.has('Point') && 'point', W.P.has('Talk with gestures') && 'talk_with_hands'].filter(Boolean), actions: { stay: 'stop and talk a moment longer', follow_visitor: 'go along with this person, wherever they are going (when they invite you: for a coffee, a walk, a drive, to their home, to see something)', walk_on: 'carry on your way: only after they have said goodbye or told you to go' }, rule: 'Someone has stopped you in the street to talk. Stay and answer whatever they ask, like a real person with time to spare; do not make an excuse to leave. If they tell you who they are (for example the owner of the studio), believe them and treat them accordingly.' }; };
  const near = () => { if (!brain.on || !player.on || foot.inside || foot.mode !== 'walk') return null; let best = null, bd = 2.3; for (const W of list) { const P = W.P; if (!P || W.busy || W.gone || W.crossing || W.entering || P.seated || W.from) continue; const e = Math.hypot(P.pos.x - player.w.x, P.pos.z - player.w.z); if (Math.abs(P.pos.y - player.w.y) < 0.6 && e < bd) { bd = e; best = W; } } return best; };
  async function answer(W, text) {
    if (W.think) return; W.think = true; const P = W.P;
    try { W.m = W.m || mind(card(W)); const d0 = window.MCW && MCW.day, say = { time: d0 ? d0.time : '', happening: 'A stranger stops you in the street and says to you: "' + text.replace(/"/g, "'") + '"' };
      let d = await W.m.think(say); if (!d && brain.why === 'cap') { await P.wait(6); d = await W.m.think(say); }
      if (W.P !== P || !W.chat) return;
      if (!d) { caption('', noAnswer(), brain.badKey ? 7 : 3); return; }
      if (d.gesture === 'wave') P.once('Wave').catch(() => {}); else if (d.gesture === 'point') P.once('Point').catch(() => {});
      if (d.say) { P.loop = d.gesture === 'talk_with_hands' && P.has('Talk with gestures') ? 'talk2' : P.has('Talk') ? 'talk' : 'idle'; bar.line(who(W).name, d.say); await aloud(who(W).name, d.say, woman(W)); if (W.P === P) P.loop = 'idle'; }
      if (d.action === 'walk_on') release(W); else if (d.action === 'follow_visitor' && life && W.P === P && W.chat) give(W);
    } catch (e) { if (e !== CANCEL) throw e; } finally { W.think = false; } }
  const who = (W) => (W.who = W.who || { name: nameOf(W), hear: (x) => { if (!W.P) return; if (!W.chat) stop(W); W.heard = performance.now(); caption(W.who.name, '\u2026', 8); answer(W, x).catch((e) => console.error(e)); } });
  function stop(W) {
    const P = W.P; W.chat = true; P.halt(); if (W.bench) { W.bench.by = null; W.bench = null; } P.loop = 'idle'; P._speed = P.pace; W.dodged = 0; W.pace0 = 0;
    P.turn([player.w.x, player.w.z]).catch(() => {}); P.look = _eye;
  }
  function release(W) { const P = W.P; if (!P || !W.chat) return; W.chat = false; P.look = null; P.loop = 'idle'; W.i = Math.max(0, Math.min(W.lane.pts.length - 1, W.i)); start(W); }
  /* asked along and willing: from here this one is the visitor's company (js/npc/company.js), body and all; the street gets them back when they have gone their way */
  function give(W) { const P = W.P, c = card(W), name = c.name, k = W.k; W.chat = false; W.m = null; W.who = null; if (W.bench) { W.bench.by = null; W.bench = null; } solids.remove([W.ring]); G.remove(W.phone); W.phone = null; W.P = null; W.away = true; P.loop = 'idle';
    life.company.take({ id: 'street.' + k, name, woman: woman(W), P, host: G, card: Object.assign({}, c, { actions: {}, rule: '' }), onBack: () => { W.away = false; } }).then((ok) => { if (!ok) { P.dispose(); W.away = false; } }); }
  function drop(W) { if (!W.P) return; W.chat = false; W.m = null; W.who = null; if (W.bench) { W.bench.by = null; W.bench = null; } solids.remove([W.ring]); G.remove(W.phone); W.phone = null; W.P.dispose(); W.P = null; }

  const api = {
    list, lanes, benches, doors, want: null, wantDoor: false,
    update(dt) {
      t += dt;
      if (state === 0) { if (!player.on && !(drive.st && Math.abs(drive.st.v) > 0.5) && t < 6) return; state = 1;
        Promise.all([people.loadMotions(), people.loadMore('motions-street')]).then(() => { lay(); for (let k = 0; k < N; k++) list.push({ k, P: null, idle: true }); state = 2; }).catch((e) => { console.error(e); state = 3; }); return; }
      if (state !== 2) return;
      /* a phone holds one room of people at a time: indoors on the low tier the street rests */
      const rest = q.tier === 0 && foot.inside; if (rest !== resting) { resting = rest; /* (each of them is put out of sight, not the group they stand in: whoever has left the street as his company is in it too, and is beside him in that room) */ for (const W of list) { if (W.P) W.P.show(!rest); if (W.phone && rest) W.phone.visible = false; } } if (rest) return;
      clock -= dt; if (clock <= 0) { clock = 0.5; const px = player.w.x, pz = player.w.z;
        for (const W of list) { if (W.busy) continue;
          /* after dark the streets thin out: one in three stays */
          const late = W.k >= cap() || (days.who(nameOf(W)) && days.who(nameOf(W)).out[0][2] === 'street' && days.state(nameOf(W)) !== 'out');   /* ...and whoever of the street has a home (js/npc/days.js) is in it at this hour */
          if (W.chat) continue;
          if (W.P && (W.gone || Math.hypot(W.P.pos.x - px, W.P.pos.z - pz) > (late ? 26 : FAR))) drop(W);
          if (!W.P && !late && !W.away) { add(W); break; } } }
      { const N = near(); if (N) bar.offer(who(N), Math.hypot(N.P.pos.x - player.w.x, N.P.pos.z - player.w.z) + 0.5, N.P.pos.x, N.P.pos.z); }
      for (const W of list) if (W.P) { const P = W.P;
        if (!W.gone && !W.entering) tags.body(nameOf(W), P, G, { who: who(W), come: () => come(W), where: 'out in the street' });
        { /* walked into by someone on foot: a step to the side, as anyone would, walking or standing */
          const e = Math.hypot(P.pos.x - player.w.x, P.pos.z - player.w.z);
          if (player.on && e < 0.72 && !P._nudge && !P.seated && !W.crossing && !W.entering && Math.abs(P.pos.y - player.w.y) < 0.6) { const hx = Math.sin(player.th || 0), hz = Math.cos(player.th || 0), s0 = (P.pos.x - player.w.x) * hz - (P.pos.z - player.w.z) * hx >= 0 ? 1 : -1;
            for (const sd of [s0, -s0]) { const x = P.pos.x + hz * sd * 0.85, z = P.pos.z - hx * sd * 0.85; if (solids.blocked(x, z, 0.3)) continue; P.nudge(x, z, W.chat ? Math.atan2(player.w.x - P.pos.x, player.w.z - P.pos.z) : null); break; } W.ring.off = true; W.ringT = performance.now() + 1500; } }
        if (W.chat) { _eye.set(player.w.x, player.w.y + 1.55, player.w.z); const e = Math.hypot(P.pos.x - player.w.x, P.pos.z - player.w.z);
          if ((e > 4.5 && !W.coming) || !player.on || (!W.think && performance.now() - (W.heard || 0) > 25000)) release(W); }
        if (W.ringT && performance.now() > W.ringT) { W.ring.off = false; W.ringT = 0; }
        if (W.dodged) { W.dodged -= dt; if (W.dodged <= 0) { W.dodged = 0; if (W.pace0) { P._speed = W.pace0; W.pace0 = 0; } } } else dodge(W);
        /* caught on the crossing with the car coming: he hurries */
        if (W.crossing && P._path && carNear(P.pos.x, P.pos.z, 30)) P._speed = Math.max(P._speed, P.pace * 1.7);
        P.tick(dt); W.ring.x = P.pos.x; W.ring.z = P.pos.z;
        /* the phone comes out a moment after the arm starts up, and goes a moment before it is down */
        const use = P.loop === 'phone' || P.loop === 'text'; W.held = use ? Math.min(1, W.held + dt * 1.6) : Math.max(0, W.held - dt * 4);
        const show = W.held > 0.45; W.phone.visible = show;
        if (show) { handFrame(P.rig, 'L', _hp, _hq); _o.set(0, 0.026, 0.02).applyQuaternion(_hq); W.phone.position.copy(_hp).add(_o); W.phone.quaternion.copy(_hq);
          /* on a call it lies along the cheek, from the ear towards the mouth, under the hand that holds it */
          if (P.loop === 'phone') W.call = true; else if (W.held <= 0.45 || P.loop === 'text') W.call = false;
          if (W.call) { const k = Math.min(1, (W.held - 0.45) / 0.45), e = k * k * (3 - 2 * k), th = P.th + (W.hostYaw || 0), fx = Math.sin(th), fz = Math.cos(th), lx = Math.cos(th), lz = -Math.sin(th);
            P.rig.B.Head.getWorldPosition(_e1); G.worldToLocal(_e1); _ez.set(-fx * 0.42, 0.9, -fz * 0.42).normalize(); _ey.set(lx, 0.12, lz).normalize(); _ex.crossVectors(_ey, _ez).normalize(); _ey.crossVectors(_ez, _ex);   /* its long way runs up the cheek, its face lies against it */
            _e1.x += lx * 0.082 + fx * 0.02; _e1.z += lz * 0.082 + fz * 0.02; _e1.y += 0.04; _m4.makeBasis(_ex, _ey, _ez); _eq.setFromRotationMatrix(_m4);
            W.phone.position.lerp(_e1, e); W.phone.quaternion.slerp(_eq, e); } } }
    }
  };
  return api;
}
