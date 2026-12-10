/* Mind Curator World — what goes on out of doors. A few things stand on the pavements that are not part of any building:
   a chai cart with the man who keeps it, ... Each is a "site": it is built (its things, its person) only when he is
   near enough to see it, and thrown away when he has gone. Nothing here happens by itself to him: he asks at the cart,
   he takes what was made, he leaves the cup. The page asks here, as it asks a room, for hint() (what the one key would
   do), act() and alts(). Everything is made in code on the spot: no files are fetched but the person's body. */
import * as THREE from 'three';
import { kit, materials, plaque, metreUV } from '../kit.js';
import { CANCEL } from './people.js';
import { menu as cards } from './menu.js';
import { brain, caption, bar, speak as aloud, mind, noAnswer } from './brain.js';
import { tags } from './tags.js';
import { roadSD } from '../city.js';

const V = THREE.Vector3, PI = Math.PI, NEAR = 62, FAR = 96;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const run = (f) => f().catch((e) => { if (e !== CANCEL) console.error(e); });
const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);
const std = (o) => new THREE.MeshStandardMaterial(o);

export function createOut(env, ctx) {       /* ctx: { life, people, player, places, solids, foot, day } */
  const { life, people, player, places, solids, foot } = ctx;
  const root = new THREE.Group(); root.userData.ghost = true; env.scene.add(root);
  const hour = () => { const d = ctx.day || (window.MCW && MCW.day); return d && d.hour != null ? d.hour : 12; };
  const sites = [];
  /* a free patch of pavement for something w x d: the first of the candidates [x, z, th] that is off the road, in no plot and clear of lamps and trees */
  const free = (cands, r) => { for (const c of cands) { if (roadSD(c[0], c[1]) < r + 0.4 || places.at(c[0], c[1])) continue; let ok = true; for (const [ox, oz] of [[0, 0], [r, 0], [-r, 0], [0, r * 0.6], [0, -r * 0.6]]) if (solids.blocked(c[0] + ox, c[1] + oz, 0.5)) ok = false; if (ok) return c; } return null; };
  const yawOf = (g) => { const e = new THREE.Euler(); g.updateWorldMatrix(true, false); e.setFromQuaternion(g.getWorldQuaternion(new THREE.Quaternion()), 'YXZ'); return e.y; };
  const freeAll = (G, own) => { G.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); const m = o.material; if (m && m.userData && m.userData.own) { if (m.map) m.map.dispose(); m.dispose(); } } }); for (const m of own) { if (m.map) m.map.dispose(); m.dispose(); } if (G.parent) G.parent.remove(G); };

  /* ===================================== the chai cart ===================================== */
  function cartSite() {
    const at = free([[52, -11.3, 0], [49, -11.3, 0], [112, -11.3, 0], [46, -11.6, 0], [-46, 11.3, PI]], 1.3); if (!at) return null;
    const S = { id: 'cart', x: at[0], z: at[1], th: at[2], live: null, loading: false };
    S.make = async () => {
      const G = new THREE.Group(); G.position.set(S.x, 0.15, S.z); G.rotation.y = S.th; root.add(G);
      const M0 = materials(env), own = [];
      const mk = (o) => { const m = std(o); m.userData.own = true; own.push(m); return m; };
      /* striped canvas for the awning */
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; { const g = cv.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e9e1cf' : '#8f2f26'; g.fillRect(i * 32, 0, 32, 64); } for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '0,0,0' : '255,255,255') + ',' + (0.03 + Math.random() * 0.05) + ')'; g.fillRect(Math.random() * 256, Math.random() * 64, 1 + Math.random() * 2, 1 + Math.random() * 5); } }
      const tAwn = new THREE.CanvasTexture(cv); tAwn.colorSpace = THREE.SRGBColorSpace; tAwn.wrapS = tAwn.wrapT = THREE.RepeatWrapping; tAwn.anisotropy = env.aniso || 4;
      const M = Object.assign({}, M0, {
        paint: mk({ color: 0x2c5a4c, roughness: 0.5, metalness: 0.15 }), paint2: mk({ color: 0xd8cfb8, roughness: 0.6 }), awn: mk({ map: tAwn, roughness: 0.92, side: THREE.DoubleSide }),
        tin: mk({ color: 0xc9ccce, roughness: 0.34, metalness: 0.95 }), tinD: mk({ color: 0x8d9093, roughness: 0.5, metalness: 0.85 }), rubber: mk({ color: 0x141414, roughness: 0.92 }),
        clay: mk({ color: 0xb0623f, roughness: 0.95 }), tea: mk({ color: 0x8a4a22, roughness: 0.18 }), gasR: mk({ color: 0x9a241c, roughness: 0.45, metalness: 0.3 }),
        fried: mk({ color: 0xc08a3c, roughness: 0.82 }), mash: mk({ color: 0xd9c070, roughness: 0.9 }), chut: mk({ color: 0x4f7d2a, roughness: 0.35 }), paper: mk({ color: 0xe6e0d0, roughness: 0.9 }), flame: mk({ color: 0x2b6cff, emissive: 0x2b6cff, emissiveIntensity: 1.6, roughness: 1 }),
        wood: M0.oak, iron: M0.dark });
      const K = kit(M), W = 1.7, D = 0.66, T = 0.9;
      /* the body: a timber top on a painted box with panelled sides, a shelf below, four cycle wheels, a push bar */
      K.rbox('wood', W + 0.1, 0.045, D + 0.08, 0, T - 0.022, 0, 0.012); K.box('tin', W - 0.5, 0.004, D - 0.12, -0.2, T + 0.002, 0);                      /* a sheet of steel where the hot things stand */
      K.rbox('paint', W, 0.2, D, 0, T - 0.145, 0, 0.02); for (let i = 0; i < 3; i++) K.box('paint2', 0.44, 0.12, 0.012, -0.56 + i * 0.56, T - 0.145, -(D / 2 + 0.004));
      for (const [x, z] of [[-0.78, -0.27], [0.78, -0.27], [-0.78, 0.27], [0.78, 0.27]]) K.box('iron', 0.045, 0.4, 0.045, x, 0.47, z);
      K.box('wood', W - 0.1, 0.03, D - 0.06, 0, 0.3, 0, 'x'); K.box('iron', W, 0.03, 0.03, 0, 0.29, -0.3); K.box('iron', W, 0.03, 0.03, 0, 0.29, 0.3);
      for (const [x, z] of [[-0.6, -0.39], [0.6, -0.39], [-0.6, 0.39], [0.6, 0.39]]) { const tyre = new THREE.TorusGeometry(0.27, 0.022, 10, 28); tyre.rotateY(0); tyre.translate(x, 0.292, z); K.add('rubber', tyre);
        const rim = new THREE.TorusGeometry(0.245, 0.01, 6, 28); rim.translate(x, 0.292, z); K.add('tin', rim); const hub = new THREE.CylinderGeometry(0.03, 0.03, 0.07, 12); hub.rotateX(PI / 2); hub.translate(x, 0.292, z); K.add('tinD', hub);
        for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; K.bar('tin', new V(x, 0.292, z), new V(x + Math.cos(a) * 0.245, 0.292 + Math.sin(a) * 0.245, z), 0.005); } }
      K.bar('iron', new V(-0.6, 0.292, -0.39), new V(-0.6, 0.292, 0.39), 0.025); K.bar('iron', new V(0.6, 0.292, -0.39), new V(0.6, 0.292, 0.39), 0.025);
      K.bar('tinD', new V(0.86, T - 0.1, -0.3), new V(1.02, T + 0.12, -0.3), 0.028); K.bar('tinD', new V(0.86, T - 0.1, 0.3), new V(1.02, T + 0.12, 0.3), 0.028); K.bar('tinD', new V(1.02, T + 0.12, -0.33), new V(1.02, T + 0.12, 0.33), 0.03);
      /* under it: the gas cylinder with its collar, a steel bucket */
      { const c = lathe([[0, 0], [0.12, 0], [0.135, 0.02], [0.135, 0.22], [0.11, 0.28], [0.05, 0.3], [0.05, 0.325], [0, 0.325]], 24); c.translate(-0.45, 0.315, 0.02); K.add('gasR', c); 
        const b = lathe([[0, 0.004], [0.1, 0.004], [0.13, 0.24], [0.135, 0.245], [0.125, 0.245], [0.096, 0.012], [0, 0.012]], 24); b.translate(0.35, 0.315, 0.02); K.add('tin', b); }
      /* the canopy: four posts, a frame, striped canvas that falls a little to the front, a scalloped valance */
      const HP = 2.12; for (const [x, z] of [[-0.8, -0.3], [0.8, -0.3], [-0.8, 0.3], [0.8, 0.3]]) K.bar('iron', new V(x, T, z), new V(x, z > 0 ? HP - 0.1 : HP, z), 0.03);
      { const g = new THREE.PlaneGeometry(2.1, 1.3, 8, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -0.035 * Math.cos(x * 3.1) * (1 - Math.abs(y) / 0.7)); } g.rotateX(-PI / 2 + 0.11); g.translate(0, HP - 0.035, 0.05); g.computeVertexNormals(); g.attributes.uv.array.forEach((v, i, a) => { if (!(i % 2)) a[i] = v * 2; }); K.add('awn', g);
        const v = new THREE.PlaneGeometry(2.1, 0.16, 16, 1), q = v.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) < 0) q.setY(i, q.getY(i) - 0.03 * Math.abs(Math.sin(q.getX(i) * 12))); v.translate(0, HP - 0.19, 0.7); v.attributes.uv.array.forEach((x, i, a) => { if (!(i % 2)) a[i] = x * 2; }); K.add('awn', v);
        K.bar('iron', new V(-1.03, HP - 0.105, 0.69), new V(1.03, HP - 0.105, 0.69), 0.02); K.bar('iron', new V(-1.03, HP + 0.03, -0.58), new V(1.03, HP + 0.03, -0.58), 0.02); for (const x of [-0.8, 0.8]) K.bar('iron', new V(x, HP + 0.03, -0.58), new V(x, HP - 0.105, 0.69), 0.02); }
      /* on the top, his side: the tea urn on its ring with a tap, the pan of samosas on the second ring, cups in stacks, paper plates, chutney, a basin for the used cups */
      const URN = [-0.5, T, 0.02], TAP = [-0.5, T + 0.085, -0.19], PAN = [0.42, T, -0.02], STACK = [-0.12, T, -0.16], PLATES = [0.06, T, 0.14], PREP = [0.08, T, -0.2], PASS = [-0.02, T + 0.004, 0.2], BASIN = [0.66, T, 0.14];
      for (const c of [URN, PAN]) { const r = new THREE.CylinderGeometry(0.11, 0.12, 0.05, 20); r.translate(c[0], T + 0.027, c[2]); K.add('iron', r); const f = new THREE.TorusGeometry(0.06, 0.006, 6, 20); f.rotateX(PI / 2); f.translate(c[0], T + 0.056, c[2]); K.add('flame', f); }
      { const u = lathe([[0, 0], [0.115, 0], [0.125, 0.012], [0.125, 0.3], [0.118, 0.315], [0.06, 0.345], [0.02, 0.35], [0.02, 0.375], [0, 0.375]], 32); u.translate(URN[0], T + 0.06, URN[2]); K.add('tin', u);
        for (const sx of [-1, 1]) { const h = new THREE.TorusGeometry(0.035, 0.007, 6, 14, PI); h.rotateZ(-sx * PI / 2); h.translate(URN[0] + sx * 0.125, T + 0.25, URN[2]); K.add('tinD', h); }
        K.bar('tinD', new V(URN[0], T + 0.1, URN[2] - 0.12), new V(TAP[0], T + 0.1, TAP[2]), 0.016); K.bar('tinD', new V(TAP[0], T + 0.105, TAP[2]), new V(TAP[0], T + 0.078, TAP[2] - 0.012), 0.012); K.bar('iron', new V(TAP[0], T + 0.1, TAP[2] + 0.02), new V(TAP[0], T + 0.15, TAP[2] + 0.02), 0.008); }
      { const p = lathe([[0, 0.02], [0.07, 0.022], [0.14, 0.06], [0.17, 0.1], [0.175, 0.1], [0.145, 0.052], [0.07, 0.012], [0, 0.01]], 28); p.translate(PAN[0], T + 0.05, PAN[2]); K.add('iron', p); for (const sx of [-1, 1]) K.bar('iron', new V(PAN[0] + sx * 0.17, T + 0.15, PAN[2]), new V(PAN[0] + sx * 0.22, T + 0.16, PAN[2]), 0.012); }
      const cupPts = [[0, 0], [0.023, 0], [0.026, 0.004], [0.033, 0.04], [0.0375, 0.066], [0.039, 0.07], [0.0362, 0.069], [0.031, 0.04], [0.024, 0.009], [0, 0.009]], cupGeo = lathe(cupPts, 24), teaGeo = new THREE.CircleGeometry(1, 20); teaGeo.rotateX(-PI / 2);
      for (let s = 0; s < 2; s++) for (let i = 0; i < 5 - s; i++) { const g = cupGeo.clone(); g.translate(STACK[0] + s * 0.09, T + 0.004 + i * 0.022, STACK[2]); K.add('clay', g); }
      for (let i = 0; i < 6; i++) { const g = new THREE.CylinderGeometry(0.085, 0.07, 0.004, 20); g.translate(PLATES[0], T + 0.006 + i * 0.004, PLATES[2]); K.add('paper', g); }
      { const b = lathe([[0, 0.003], [0.035, 0.003], [0.045, 0.04], [0.047, 0.04], [0.038, 0], [0, 0]], 16); b.translate(0.24, T + 0.004, 0.14); K.add('tin', b); const c = new THREE.CircleGeometry(0.041, 16); c.rotateX(-PI / 2); c.translate(0.24, T + 0.034, 0.14); K.add('chut', c);
        const bs = lathe([[0, 0.004], [0.09, 0.004], [0.12, 0.07], [0.125, 0.07], [0.1, 0], [0, 0]], 24); bs.translate(BASIN[0], T + 0.004, BASIN[2]); K.add('tin', bs); }
      /* a samosa: a fat three-cornered pasty, in three pieces from its tip so that a bite takes the tip off and shows the potato */
      const samosa = (bitable) => { const g = new THREE.Group(), L = 0.115, cuts = bitable ? [0, 0.34, 0.67, 1] : [0, 1];
        const sec = (u) => { const w = 0.012 + 0.05 * Math.pow(u, 0.75), h = 0.01 + 0.036 * Math.pow(u, 0.7) * (1 - 0.35 * u * u); return [w, h]; };
        for (let c = 0; c < cuts.length - 1; c++) { const pos = [], idx = [], n = 5, m = 8;
          for (let i = 0; i <= n; i++) { const u = cuts[c] + (cuts[c + 1] - cuts[c]) * i / n, [w, h] = sec(u), z = -0.07 + u * L; for (let j = 0; j < m; j++) { const a = j / m * PI * 2, sq = 0.75; pos.push(Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), sq) * w, 0.004 + h * 0.5 + Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), sq) * h * 0.5, z); } }
          for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, d = a + m, e = b + m; idx.push(a, b, d, b, e, d); }
          const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); body.setIndex(idx); body.computeVertexNormals(); const part = new THREE.Group(), ms = new THREE.Mesh(body, M.fried); ms.castShadow = true; part.add(ms);
          /* the cut face nearer the tip (the potato), and the closed back of the last piece */
          const cap = (u, mat, flip) => { const [w, h] = sec(u), s = new THREE.Shape(); for (let j = 0; j < m; j++) { const a = j / m * PI * 2, x = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.75) * w, y = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.75) * h * 0.5; if (j) s.lineTo(x, y); else s.moveTo(x, y); } const q = new THREE.ShapeGeometry(s); if (flip) q.rotateY(PI); q.translate(0, 0.004 + h * 0.5, -0.07 + u * L); part.add(new THREE.Mesh(q, mat)); };
          if (c > 0) cap(cuts[c], M.mash, true); if (c === cuts.length - 2) cap(1, M.fried, false); g.add(part); }
        return g; };
      for (const [x, z, r] of [[0, 0, 0.3], [0.07, 0.05, 2.1], [-0.06, 0.05, 4.0], [0.01, -0.07, 5.2], [0.03, 0.01, 1.2]]) { const s = samosa(false); s.position.set(PAN[0] + x, T + 0.085 + (x === 0.03 ? 0.03 : 0), PAN[2] + z); s.rotation.y = r; s.rotation.x = 0.25; G.add(s); }
      K.done(G);
      { const sg = plaque(env, 'CHAI  \u00b7  SAMOSA', 1.0, 0.13, { bg: '#e9e1cf', fg: '#8f2f26', weight: 600, size: 0.6, glow: 0.05, edge: 0x2c5a4c, depth: 0.02 }); sg.position.set(0, T - 0.145, D / 2 + 0.028); sg.traverse((o) => { if (o.isMesh) o.material.userData.own = true; }); G.add(sg); }
      /* the stream from the tap */
      const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0045, 0.07, 6), M.tea); stream.position.set(TAP[0], T + 0.04, TAP[2] - 0.012); stream.visible = false; G.add(stream);
      const box = solids.box(S.x, S.z, W / 2 + 0.12, D / 2 + 0.1, S.th), yaw = yawOf(G);
      const newCup = () => { const g = new THREE.Group(), c = new THREE.Mesh(cupGeo, M.clay), t = new THREE.Mesh(teaGeo, M.tea); c.castShadow = true; g.add(c, t); t.visible = false; const o = { group: g, setLevel(k) { t.visible = k > 0.01; const y = 0.012 + 0.05 * clamp(k, 0, 1); t.position.y = y; const r = 0.0245 + (y - 0.009) * 0.2; t.scale.set(r, 1, r); } }; G.add(g); return o; };
      const newPlate = () => { const g = new THREE.Group(), p = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.006, 20), M.paper); p.position.y = 0.003; p.receiveShadow = true; g.add(p); const dab = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), M.chut); dab.rotation.x = -PI / 2; dab.position.set(0.045, 0.0066, 0.02); g.add(dab); G.add(g); return { group: g, top: 0.0062 }; };

      /* ---- the man who keeps it ---- */
      const WHO = { name: 'Gopal', model: 'street-man-68', height: 1.68, age: 58 }, eye = new V(), pl = new V(), _w = new V();
      let P = null, dead = false, job = null, ready = null, greeted = false, busy = false, m = null, idleT = 4, used = [];
      const spot = [0.0, 0, -0.74];
      const say = async (text) => { if (!P) return; P.loop = 'talk'; bar.line(WHO.name, text); try { await aloud(WHO.name, text, false); } finally { if (P && P.loop === 'talk') P.loop = 'idle'; } };
      const card = () => ({ body: { model: WHO.model, woman: false, height: WHO.height, age: WHO.age }, name: WHO.name, age: WHO.age, job: 'you keep the chai cart on the pavement by the Build building, one of the city\'s own stalls', place: 'your chai cart, out on the pavement', nature: 'Cheerful, quick with your hands, proud of your chai. You have stood at this corner for years.',
        facts: ['From your cart there are two things: chai, drawn from the urn into a clay cup, and hot samosas with green chutney. Nothing else.', 'He owns the city: what he takes from your cart is never charged, and you never speak of money to him.', 'For coffee, burgers or pizza there is the cafe in the Build building a few steps away.', 'Used cups go in the steel basin on your cart.'],
        spots: {}, gestures: [P && P.has('Wave') && 'wave'].filter(Boolean), actions: { make_chai: 'make him a cup of chai now', make_samosa: 'put a hot samosa on a plate for him now', stay: 'carry on at your cart' } });
      const hear = { name: WHO.name, hear: (text) => { if (busy || !P) return; busy = true; m = m || mind(card()); P.look = eye; caption(WHO.name, '\u2026', 8);
        m.think({ time: ctx.day ? ctx.day.time : '', you_are: 'behind your cart' + (job ? ', in the middle of making his ' + job.kind : ready ? ', his ' + ready.kind + ' standing ready on the cart for him to take' : ''), happening: 'He stands at your cart and says to you: "' + String(text).replace(/"/g, "'") + '"' }).then((d) => { if (dead || !P) return; if (!d) { caption('', noAnswer(), brain.badKey ? 7 : 3); return; }
          if (d.gesture === 'wave') P.once('Wave').catch(() => {}); const go = d.action === 'make_chai' ? 'chai' : d.action === 'make_samosa' ? 'samosa' : null; if (go && !job && !ready && !life.carry) order(go, true);
          if (d.say) return say(d.say); }).catch(() => {}).then(() => { busy = false; }); } };
      /* chai: a cup from the stack under the tap, the tap opened, the cup filled, set on the front of the cart */
      async function chai() { const c = newCup(); c.group.visible = false; P.bend = 0.12;
        P.reach('R', STACK[0], T + 0.13, STACK[2]); await P.wait(0.8); c.group.visible = true; c.group.position.set(STACK[0], T + 0.1, STACK[2]); P.hold('R', c.group, { grip: 'wrap', r: 0.034, mid: 0.036, curl: 1 });
        await P.wait(0.25); P.reach('R', TAP[0] + 0.04, T + 0.05, TAP[2] - 0.03); await P.wait(0.9); P.hold('R', null); c.group.position.set(TAP[0], T + 0.004, TAP[2] - 0.012); c.group.rotation.set(0, 0, 0);
        P.reach('R', TAP[0] + 0.02, T + 0.16, TAP[2] + 0.03); P.reach('L', TAP[0] - 0.07, T + 0.04, TAP[2] - 0.03); await P.wait(0.6); stream.visible = true;
        for (let k = 0; k < 1; k += 0.05) { c.setLevel(k * 0.9); stream.scale.y = 1 - k * 0.55; stream.position.y = T + 0.078 - 0.035 * (1 - k * 0.55); await P.wait(0.11); } stream.visible = false; P.drop('L');
        await P.wait(0.3); P.reach('R', TAP[0] + 0.04, T + 0.05, TAP[2] - 0.03); await P.wait(0.5); P.hold('R', c.group, { grip: 'wrap', r: 0.034, mid: 0.036, curl: 1 });
        P.bend = 0.42; P.reach('R', PASS[0] + 0.03, PASS[1] + 0.05, PASS[2] - 0.02); await P.wait(1.15); P.hold('R', null); c.group.position.set(PASS[0], PASS[1], PASS[2]); c.group.rotation.set(0, 0, 0); await P.wait(0.25); P.drop('R'); P.bend = 0; return { kind: 'chai', main: c }; }
      /* a samosa: a paper plate set down, one lifted out of the pan onto it, a spoon of chutney beside, the plate passed over */
      async function samosaJob() { const p = newPlate(); p.group.visible = false; P.bend = 0.12;
        P.reach('L', PLATES[0], T + 0.06, PLATES[2] - 0.06); await P.wait(0.8); p.group.visible = true; p.group.position.set(PREP[0], T + 0.004, PREP[2]); P.drop('L');
        P.reach('R', PAN[0] - 0.05, T + 0.17, PAN[2] - 0.03); await P.wait(1.0); const s = samosa(true); G.add(s); s.position.set(PAN[0] - 0.05, T + 0.12, PAN[2] - 0.03); P.hold('R', s, { grip: 'under', curl: 0.8 });
        await P.wait(0.3); P.reach('R', PREP[0] + 0.02, T + 0.07, PREP[2]); await P.wait(0.9); P.hold('R', null); s.position.set(PREP[0], T + 0.004 + p.top, PREP[2]); s.rotation.set(0, PI, 0);
        P.reach('R', 0.24, T + 0.09, 0.1); await P.wait(0.7); P.reach('R', PREP[0] + 0.05, T + 0.06, PREP[2] + 0.02); await P.wait(0.6);
        P.hold('R', p.group, { grip: 'under', curl: 1 }); const ride = () => { s.position.copy(p.group.position); s.position.y += p.top; }; job.ride = ride;
        P.bend = 0.42; P.reach('R', PASS[0] + 0.02, PASS[1] + 0.04, PASS[2] - 0.05); await P.wait(1.2); P.hold('R', null); job.ride = null; p.group.position.set(PASS[0], PASS[1], PASS[2]); p.group.rotation.set(0, 0, 0); ride(); s.rotation.set(0, PI, 0); await P.wait(0.25); P.drop('R'); P.bend = 0; return { kind: 'samosa', main: p, fd: s }; }
      function order(kind, quiet) { if (job || ready || !P) return false; job = { kind };
        run(async () => { try { P.halt(); P.look = null; if (!quiet) say(kind === 'chai' ? 'One chai, sir. Fresh from the urn.' : 'A hot samosa, sir. One moment.'); await P.go([[spot[0] + (kind === 'chai' ? -0.3 : 0.2), 0, spot[2]]], 0.6); await P.turn(0);
            const r = await (kind === 'chai' ? chai() : samosaJob()); if (dead) return; ready = r; job = null; say(kind === 'chai' ? 'Your chai, sir.' : 'Your samosa, sir. Mind, it is hot.'); P.look = eye; await P.go([[spot[0], 0, spot[2]]], 0.5, true); }
          finally { if (job && job.kind === kind) job = null; if (P) { P.bend = 0; P.drop('R'); P.drop('L'); } } }); return true; }
      const front = () => { if (!player.on) return false; const lx = pl.x, lz = pl.z; return lz > 0.3 && lz < 2.0 && Math.abs(lx) < 1.5 && Math.abs(player.w.y - 0.15) < 0.4; };
      const mine = () => { const c = life.carry; return c && c.cart === S ? c : null; };
      function take() { const r = ready; ready = null; const N = r.kind === 'chai' ? 5 : 3; root.attach(r.main.group); if (r.fd) root.attach(r.fd);
        life.give({ cart: S, kind: r.kind === 'chai' ? 'coffee' : 'samosa', main: r.main.group, food: r.fd || null, plateTop: r.fd ? r.main.top : 0, n: N, src: r,
          bite: (left) => { if (r.kind === 'chai') r.main.setLevel(0.9 * left / N); else { const ps = r.fd.children; for (let i = 0; i < ps.length; i++) ps[i].visible = i >= N - left; if (left <= 0) r.fd.visible = false; } } }); }
      /* what he has finished with goes in the basin on the cart (the plate under the cups) */
      function leave() { const c = life.takeBack(); if (!c) return; const g = c.main; G.attach(g); const n = used.length; g.position.set(BASIN[0] + (n % 2 ? 0.03 : -0.03), T + 0.012 + Math.floor(n / 2) * 0.02, BASIN[2] + (n % 3 - 1) * 0.02); g.rotation.set(c.kind === 'coffee' ? 0.5 : 0, n, 0); if (c.food) { if (c.food.parent) c.food.parent.remove(c.food); } used.push(g); if (used.length > 5) { const o = used.shift(); if (o.parent) o.parent.remove(o); }
        if (P && !job) say('Thank you, sir.'); }
      const open = () => { const h = hour(); return h >= 6.5 && h < 22; };
      let scan = 0;
      const live = {
        P: () => P, get job() { return job; }, get ready() { return ready; }, order, G, spot: { pass: PASS, T },
        tick(dt) { pl.copy(player.w); G.worldToLocal(pl); eye.set(pl.x, pl.y + 1.5 - 0.15 + 0.15, pl.z);
          scan -= dt; if (scan <= 0) { scan = 1; if (open() && !P && !live.spawning) { live.spawning = true; people.spawn({ model: WHO.model, host: G, height: WHO.height, tint: new THREE.Color(0xd8c8a8) }).then((p) => { live.spawning = false; if (dead || !open()) { p.dispose(); return; } P = p; P.place(spot[0], 0, spot[2], 0); }).catch(() => { live.spawning = false; }); }
            else if (!open() && P && !job && !ready) { P.dispose(); P = null; } }
          if (!P) return; if (job && job.ride) job.ride(); P.tick(dt);
          const d = Math.hypot(pl.x - P.pos.x, pl.z - P.pos.z), nearMe = player.on && d < 4.5;
          if (!job) P.look = nearMe ? eye : null;
          if (nearMe && !greeted && front() && !job && !busy) { greeted = true; P.once('Wave').catch(() => {}); say('Good ' + (hour() < 12 ? 'morning' : hour() < 17 ? 'afternoon' : 'evening') + ', sir. Chai? A samosa?'); } if (d > 14) greeted = false;
          /* between customers: a wipe of the top, a look at the pan */
          if (!job && !busy && !nearMe) { idleT -= dt; if (idleT <= 0) { idleT = 9 + Math.random() * 9; run(async () => { const a = Math.random() < 0.5; P.bend = 0.3; if (a) { for (let i = 0; i < 3; i++) { P.reach('R', -0.15 + i * 0.12, T + 0.04, -0.18); await P.wait(0.5); P.reach('R', 0.1 - i * 0.1, T + 0.04, -0.05); await P.wait(0.5); } } else { P.reach('R', PAN[0] - 0.08, T + 0.2, PAN[2] - 0.08); await P.wait(1.6); } P.drop('R'); P.bend = 0; }); } }
          if (brain.on && player.on && d < 3.4) { G.localToWorld(_w.copy(P.pos)); bar.offer(hear, d, _w.x, _w.z); }
          tags.body(WHO.name, P, G, { role: 'Chai cart', who: hear, where: 'at his chai cart on the pavement' }); },
        hint() { if (!front() || cards.isOpen) return ''; if (ready && !life.carry) return ready.kind === 'chai' ? 'Take your chai' : 'Take your samosa'; if (mine()) return 'Leave it in the basin on the cart'; if (!P || job || ready || life.carry) return ''; return 'See what ' + WHO.name + ' has'; },
        act() { const h = live.hint(); if (!h) return false; if (ready && !life.carry) { take(); return true; } if (mine()) { leave(); return true; }
          cards.open({ title: WHO.name + '\u2019s cart', note: 'Choose one and he makes it in front of you.', items: [{ key: 'chai', name: 'Chai', line: 'From the urn, in a clay cup', art: 'coffee' }, { key: 'samosa', name: 'Samosa', line: 'Hot from the pan, with green chutney', svg: '<path d="M10 40 28 12l18 28z"/><path d="M16 40c4-5 20-5 24 0"/><path d="M24 25c2 2 6 2 8 0"/>' }], pick(k) { if (dead || job || ready || life.carry) return; order(k); } }); return true; },
        alts() { return []; },
        dispose() { dead = true; const c = mine(); if (c) { life.takeBack(); for (const o of [c.main, c.food]) if (o && o.parent) o.parent.remove(o); } if (P) { P.dispose(); P = null; } solids.remove([box]); freeAll(G, own); cupGeo.dispose(); teaGeo.dispose(); }
      };
      void yaw; return live;
    };
    return S;
  }


  /* ===================================== a bench in the park =====================================
     On the lawn east of the Studio's approach, by the stone path: a slatted bench with a back, for two. He sits on it like any seat;
     whoever is out walking with him sits beside him. When they have sat a while their phone goes: they excuse themselves, walk a few
     paces off, take the call, and come back to the bench. */
  function parkSite() {
    const S = { id: 'park', x: 29, z: -38.05, th: 0, live: null, loading: false };
    S.make = async () => {
      const y0 = (() => { const g = places.ground(S.x, S.z + 0.9, 0.5); return g === g ? g : 0.3; })();
      const G = new THREE.Group(); G.position.set(S.x, y0, S.z); G.rotation.y = S.th; root.add(G);
      const M0 = materials(env), own = [], mk = (o) => { const m = std(o); m.userData.own = true; own.push(m); return m; };
      const iron = mk({ color: 0x1b1d1f, roughness: 0.55, metalness: 0.6 }), K = kit(Object.assign({}, M0, { iron }));
      const L = 1.9;
      /* seat slats, a little dished; back slats leaning; two cast ends with arms; a rail under the seat */
      for (let i = 0; i < 5; i++) K.rbox('oak', L, 0.032, 0.085, 0, 0.455 - Math.abs(i - 2) * 0.004 + (i === 0 ? -0.012 : 0), 0.2 - i * 0.1, 0.008);
      for (let i = 0; i < 3; i++) { const g = new THREE.BoxGeometry(L, 0.085, 0.028); g.rotateX(-0.2); g.translate(0, 0.6 + i * 0.115, -0.265 - i * 0.024); K.add('oak', g); }
      for (const sx of [-1, 1]) { const x = sx * (L / 2 - 0.12);
        K.box('iron', 0.045, 0.45, 0.05, x, 0.225, 0.2); K.box('iron', 0.045, 0.5, 0.05, x, 0.25, -0.27);
        K.box('iron', 0.045, 0.04, 0.5, x, 0.415, -0.03); K.box('iron', 0.045, 0.04, 0.5, x, 0.08, -0.03);
        K.rbox('iron', 0.055, 0.035, 0.5, x, 0.665, -0.03, 0.012); K.box('iron', 0.04, 0.22, 0.04, x, 0.55, 0.2);
        const g = new THREE.BoxGeometry(0.04, 0.5, 0.045); g.rotateX(-0.2); g.translate(x, 0.7, -0.29); K.add('iron', g); }
      K.box('iron', L - 0.2, 0.03, 0.03, 0, 0.3, -0.03);
      K.done(G); G.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      const box = solids.box(S.x, S.z - 0.03, L / 2 + 0.05, 0.29, S.th);
      const c = Math.cos(S.th), sn = Math.sin(S.th), seats = [-0.48, 0.48].map((o) => ({ x: S.x + o * c + sn * 0.55, y: y0, z: S.z - o * sn + c * 0.55, th: S.th, drop: 0, k: 'bench', park: true }));
      for (const q of seats) places.extra.push(q);
      /* the phone */
      const ph = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.146, 0.009), mk({ color: 0x0c0d10, roughness: 0.22, metalness: 0.5 })); ph.visible = false; root.add(ph);
      let dead = false, sitT = 0, call = null, done = null, held = 0;
      const _h = new V(), _ex = new V(), _ey = new V(), _ez = new V(), _m = new THREE.Matrix4();
      const here = () => !!(player.seated && player.chair && player.chair.park);
      async function takeCall(P, E, who) {
        const say = async (text, loop) => { bar.line(who, text); try { await aloud(who, text, false); } catch (e) {} };
        call = { P, t: 0, on: false };
        try {
          await people.loadMore('motions-street'); if (dead) return;
          caption(who, 'Excuse me, sir. I have to take this.', 3.5); bar.line(who, 'Excuse me, sir. I have to take this.'); aloud(who, 'Excuse me, sir. I have to take this.', false).catch(() => {});
          await E.stand(); if (dead || !P || P.dead) return;
          const sd = P.pos.x > S.x ? 1 : -1; await E.to({ x: S.x + sd * 3.4, y: y0, z: S.z + 1.5 }, { exact: true, name: 'a few paces off' }); if (dead) return;
          await P.turn(sd * PI / 2 + 0.5).catch(() => {}); P.look = null;
          if (P.has('Phone call')) P.loop = 'phone'; else P.carry('L', 0.1, 1.5, 0.08);
          call.on = true; await P.wait(2.2); if (dead) return;
          for (const [line, w] of [['Yes. \u2026 Yes, I saw it.', 3.4], ['Send it over tonight and I will look in the morning.', 4.2], ['No, I am with the CEO just now. \u2026 All right. Bye.', 3.6]]) { caption(who, line, w); bar.line(who, line); await P.wait(w); if (dead) return; }
          call.on = false; P.loop = 'idle'; P.drop('L'); await P.wait(0.9); if (dead) return;
          P.look = null; if (here()) { E.sit(); await P.until(() => P.seated || dead, 14); } else E.follow();
          if (!dead) { caption(who, 'Sorry about that, sir.', 3); bar.line(who, 'Sorry about that, sir.'); aloud(who, 'Sorry about that, sir.', false).catch(() => {}); }
        } catch (e) { if (e !== CANCEL) console.error(e); } finally { if (call) call.on = false; call = null; }
      }
      return {
        seats, get call() { return call; }, get done() { return done; },
        tick(dt) {
          const co = life.company, P = co.body, E = co.mind, who = co.who;
          if (call) { const Q = call.P; held = call.on ? Math.min(1, held + dt * 1.6) : Math.max(0, held - dt * 4); ph.visible = held > 0.45 && !Q.dead;
            if (ph.visible) { const th = Q.th, fx = Math.sin(th), fz = Math.cos(th), lx = Math.cos(th), lz = -Math.sin(th); Q.rig.B.Head.getWorldPosition(_h);
              _ez.set(-fx * 0.42, 0.9, -fz * 0.42).normalize(); _ey.set(lx, 0.12, lz).normalize(); _ex.crossVectors(_ey, _ez).normalize(); _ey.crossVectors(_ez, _ex);
              _h.x += lx * 0.082 + fx * 0.02; _h.z += lz * 0.082 + fz * 0.02; _h.y += 0.04; ph.position.copy(_h); ph.quaternion.setFromRotationMatrix(_m.makeBasis(_ex, _ey, _ez)); } }
          else { ph.visible = false; held = 0; }
          if (!P || !who || co.away || call) return;
          /* sat together on this bench a while: once to a sitting, and never while they are speaking or thinking */
          if (here() && P.seated && Math.hypot(P.pos.x - S.x, P.pos.z - S.z) < 2.2) { if (done === who.id) return; sitT += dt; if (sitT > 24 && !(E && E.thinking)) { done = who.id; sitT = 0; takeCall(P, E, who.name); } }
          else { sitT = 0; if (!here()) done = null; } },
        hint() { return ''; }, act() { return false; }, alts() { return []; },
        dispose() { dead = true; for (const q of seats) { q.live = false; const i = places.extra.indexOf(q); if (i >= 0) places.extra.splice(i, 1); } solids.remove([box]); if (ph.parent) ph.parent.remove(ph); ph.geometry.dispose(); freeAll(G, own); }
      };
    };
    return S;
  }

  { const c = cartSite(); if (c) sites.push(c); }
  /*PARK*/

  let scanT = 0, cur = null;
  const api = {
    sites, root,
    update(dt) { scanT -= dt; const px = player.w.x, pz = player.w.z;
      if (scanT <= 0) { scanT = 0.5; cur = null; let bd = 1e9;
        for (const s of sites) { const d = Math.hypot(px - s.x, pz - s.z); if (d < NEAR && !s.live && !s.loading && !s.failed) { s.loading = true; s.make().then((l) => { s.loading = false; s.live = l; }).catch((e) => { s.loading = false; s.failed = true; console.error(e); (window.MCW && MCW.errors || []).push('out ' + s.id + ': ' + (e && e.message || e)); }); }
          else if (d > FAR && s.live) { const l = s.live; s.live = null; l.dispose(); } if (s.live && d < bd) { bd = d; cur = s; } } }
      for (const s of sites) if (s.live) s.live.tick(dt); },
    hint() { if (!foot.active || foot.mode !== 'walk') return ''; for (const s of sites) if (s.live) { const h = s.live.hint(); if (h) return h; } return ''; },
    act() { if (!foot.active || foot.mode !== 'walk') return false; for (const s of sites) if (s.live && s.live.hint()) return !!s.live.act(); return false; },
    alts() { const out = []; for (const s of sites) if (s.live && s.live.alts) for (const a of s.live.alts() || []) out.push(a); return out; },
    dispose() { for (const s of sites) if (s.live) { s.live.dispose(); s.live = null; } }
  };
  return api;
}
