/* Mind Curator World — what goes on out of doors. A few things stand on the pavements that are not part of any building:
   a chai cart with the man who keeps it, ... Each is a "site": it is built (its things, its person) only when he is
   near enough to see it, and thrown away when he has gone. Nothing here happens by itself to him: he asks at the cart,
   he takes what was made, he leaves the cup. The page asks here, as it asks a room, for hint() (what the one key would
   do), act() and alts(). Everything is made in code on the spot: no files are fetched but the person's body. */
import * as THREE from 'three';
import { kit, materials, plaque, metreUV } from '../kit.js?v=221roadclear1';
import { CANCEL, armTo, holdIn, palmOf } from './people.js?v=221roadclear1';
import { menu as cards } from './menu.js?v=221roadclear1';
import { brain, caption, bar, speak as aloud, mind, noAnswer } from './brain.js?v=221roadclear1';
import { tags } from './tags.js?v=221roadclear1';
import { roadSD } from '../city.js?v=221roadclear1';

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
     On the lawn west of the Studio's approach, by the stone path (moved off the east lawn in v202: it stood 2.7 m
     from the helipad centre, in the helicopter's way): a slatted bench with a back, for two. He sits on it like any seat;
     whoever is out walking with him sits beside him. When they have sat a while their phone goes: they excuse themselves, walk a few
     paces off, take the call, and come back to the bench. */
  function parkSite() {
    const S = { id: 'park', x: -29, z: -38.05, th: 0, live: null, loading: false };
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

  /* ===================================== the newspaper =====================================
     A paper is his from the moment he takes it at the kiosk: folded in his left hand as he walks, laid on his knee when he sits, opened
     in both hands when he chooses to read, left on the bench or given back when he is done with it. It belongs to no one place. */
  const UP = new V(0, 1, 0), _pf = new V(), _pr = new V(), _pl = new V(), _pp = new V(), _pq = new V(), _pole = new V(), _pm = new THREE.Matrix4(), _px = new V(), _py = new V(), _pz = new V();
  const pageTex = (() => { let t = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = 512; c.height = 720; const g = c.getContext('2d'); g.fillStyle = '#e8e4d8'; g.fillRect(0, 0, 512, 720);
    g.fillStyle = '#1b1b1b'; g.font = '700 46px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.fillText('THE DAILY CURATOR', 256, 62); g.fillRect(24, 78, 464, 3); g.fillRect(24, 86, 464, 1);
    g.font = '700 30px Georgia, serif'; g.textAlign = 'left'; g.fillText('City studios open their', 24, 128); g.fillText('doors to the street', 24, 162);
    g.fillStyle = '#8d8a80'; g.fillRect(24, 182, 290, 200); g.fillStyle = '#6f6c64'; g.fillRect(24, 300, 290, 82); g.fillStyle = '#a9a69b'; g.fillRect(60, 220, 90, 80); g.fillRect(180, 240, 100, 60);
    g.fillStyle = '#3a3a38'; const col = (x, y0, y1, w) => { for (let y = y0; y < y1; y += 9) g.fillRect(x, y, w * (0.86 + 0.14 * Math.abs(Math.sin(y * 12.9898 + x))), 3); };
    col(330, 182, 384, 158); for (let i = 0; i < 3; i++) col(24 + i * 158, 404, 560, 146); g.fillStyle = '#1b1b1b'; g.fillRect(24, 574, 464, 1); g.font = '700 22px Georgia, serif'; g.fillText('Markets', 24, 604); g.fillText('Weather', 182, 604); g.fillText('Notices', 340, 604);
    g.fillStyle = '#3a3a38'; for (let i = 0; i < 3; i++) col(24 + i * 158, 618, 700, 146);
    for (let i = 0; i < 2600; i++) { g.fillStyle = 'rgba(60,50,30,' + (0.02 + Math.random() * 0.04) + ')'; g.fillRect(Math.random() * 512, Math.random() * 720, 1.5, 1.5); }
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso || 4; return t; }; })();
  const paper = { mode: 'none', folded: null, open: null, k: 0, mats: null, at: null };
  function paperMake() { if (paper.folded) return; const tx = pageTex(), mP = std({ map: tx, roughness: 0.95 }), mB = std({ map: tx, roughness: 0.95, side: THREE.BackSide }), mE = std({ color: 0xdedacd, roughness: 0.95 }); paper.mats = [mP, mB, mE];
    /* folded in half and in half again: a slab with the front page on its faces */
    const fg = new THREE.BoxGeometry(0.3, 0.014, 0.215); { const uv = fg.attributes.uv; /* the top and bottom faces show the upper half of the page */ for (let i = 8; i < 16; i++) uv.setY(i, 0.5 + uv.getY(i) * 0.5); uv.needsUpdate = true; }
    paper.folded = new THREE.Mesh(fg, [mE, mE, mP, mP, mE, mE]); paper.folded.castShadow = true; paper.folded.visible = false; root.add(paper.folded);
    /* open: two leaves from the spine, each bowed a little */
    const leaf = (sg) => { const g = new THREE.PlaneGeometry(0.3, 0.43, 6, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) + 0.15; P.setX(i, sg * x * Math.cos(0.16)); P.setZ(i, x * Math.sin(0.16) + Math.sin(x / 0.3 * PI) * 0.012); } g.computeVertexNormals(); const m = new THREE.Mesh(g, mP); m.castShadow = true;
      /* the other face of the leaf is a page too, printed the right way round: not the first seen through from behind */
      const gb = g.clone(), ub = gb.attributes.uv; for (let i = 0; i < ub.count; i++) ub.setX(i, 1 - ub.getX(i)); m.add(new THREE.Mesh(gb, mB)); return m; };
    paper.open = new THREE.Group(); paper.open.add(leaf(1), leaf(-1)); paper.open.visible = false; root.add(paper.open); }
  function paperEnd() { paper.mode = 'none'; paper.k = 0; if (paper.folded) paper.folded.visible = false; if (paper.open) paper.open.visible = false; }
  function paperTick(dt) {
    if (paper.mode === 'none' || !paper.folded) return; const rig = player.rig, f = foot, th = f.st.th;
    if (paper.mode === 'left') { paper.open.visible = false; if (Math.hypot(player.w.x - paper.at.x, player.w.z - paper.at.z) > 60) paperEnd(); return; }
    const sat = f.mode === 'sat', want = paper.mode === 'read' && sat ? 1 : 0; if (paper.mode === 'read' && !sat) paper.mode = 'carry';
    paper.k = clamp(paper.k + (want ? dt : -dt) * 1.8, 0, 1); const k = paper.k * paper.k * (3 - 2 * paper.k);
    if (!rig || !f.active) { paper.folded.visible = paper.open.visible = false; return; }
    _pf.set(Math.sin(th), 0, Math.cos(th)); _pr.set(-Math.cos(th), 0, Math.sin(th)); _pl.copy(_pr).negate();
    const hk = (f.who && f.who.height || 1.77) / 1.77, it = paper.it || (paper.it = { obj: null, grip: 'wrap', r: 0.012, mid: 0, tilt: 0, curl: 1 });
    if (k > 0.001) { for (const [side, q] of [['R', 1], ['L', -1]]) { _pp.copy(player.w).addScaledVector(_pf, 0.37 * hk).addScaledVector(_pr, q * 0.235).addScaledVector(UP, (sat ? 0.9 : 1.2) * hk + Math.sin(performance.now() / 2300 + q) * 0.004);
        _pole.set(0, -1, 0).addScaledVector(_pr, q * 0.6).addScaledVector(_pf, -0.2); armTo(rig, side, _pp, _pole, k); holdIn(rig, side, it, th, k); } }
    else holdIn(rig, 'L', it, th, 1);
    paper.open.visible = k > 0.5; paper.folded.visible = !paper.open.visible;
    if (paper.open.visible) { palmOf(rig, 'R', _pp); palmOf(rig, 'L', _pq); _px.subVectors(_pp, _pq).normalize(); _py.copy(UP).multiplyScalar(0.8).addScaledVector(_pf, 0.6).normalize(); _pz.crossVectors(_px, _py).normalize(); _py.crossVectors(_pz, _px);
      paper.open.position.copy(_pp).add(_pq).multiplyScalar(0.5).addScaledVector(_py, 0.1).addScaledVector(_pz, -0.012); paper.open.quaternion.setFromRotationMatrix(_pm.makeBasis(_px, _py, _pz)); }
    else { palmOf(rig, 'L', _pp); if (sat) { /* on his knee */ _pm.makeBasis(_pf, UP, _px.crossVectors(_pf, UP)); paper.folded.position.copy(_pp).addScaledVector(UP, -0.018).addScaledVector(_pf, 0.04); }
      else { /* at his side, on edge, his fingers round its fold */ _py.copy(_pf).negate(); _pm.makeBasis(_py, _pl, _px.crossVectors(_py, _pl)); paper.folded.position.copy(_pp).addScaledVector(UP, -0.075).addScaledVector(_pf, 0.03).addScaledVector(_pl, 0.012); }
      paper.folded.quaternion.setFromRotationMatrix(_pm); } }
  function paperAlts() { const f = foot; if (paper.mode !== 'carry' && paper.mode !== 'read' || !f.active || f.mode !== 'sat' || life.carry) return [];
    return [{ key: 'E', label: paper.mode === 'read' ? 'Fold the paper' : 'Read the paper', run: () => { paper.mode = paper.mode === 'read' ? 'carry' : 'read'; } },
      { key: 'R', label: 'Leave the paper on the seat', run: () => { const c = f.chair, th = f.st.th; if (!c) return; paper.mode = 'left'; paper.k = 0; paper.open.visible = false; paper.folded.visible = true; const sd = -1;
        paper.at = { x: player.w.x - Math.cos(th) * sd * 0.42, z: player.w.z + Math.sin(th) * sd * 0.42 }; paper.folded.position.set(paper.at.x, player.w.y + 0.478 - (c.drop || 0) * 0 , paper.at.z); paper.folded.rotation.set(0, th + PI / 2 + 0.3, 0); } }]; }

  /* ===================================== the newspaper kiosk =====================================
     A small steel kiosk on the pavement: an open counter under a canopy, racks of magazines either side and below, the day's papers in a
     stack on the counter, and the man who keeps it inside. He hands a paper over when asked; before he opens and after he shuts the
     stack is still there to take one from. */
  function kioskSite() {
    const at = free([[30, -11.4, 0], [26, -11.4, 0], [34, -11.4, 0], [22, -11.4, 0], [-30, 11.4, PI]], 1.5); if (!at) return null;
    const S = { id: 'kiosk', x: at[0], z: at[1], th: at[2], live: null, loading: false };
    S.make = async () => {
      const G = new THREE.Group(); G.position.set(S.x, 0.15, S.z); G.rotation.y = S.th; root.add(G); paperMake();
      const M0 = materials(env), own = [], mk = (o) => { const m = std(o); m.userData.own = true; own.push(m); return m; };
      const M = Object.assign({}, M0, { body: mk({ color: 0x23423a, roughness: 0.5, metalness: 0.35 }), trim: mk({ color: 0x15171a, roughness: 0.5, metalness: 0.6 }), top: mk({ color: 0x8c8f92, roughness: 0.35, metalness: 0.8 }), inner: mk({ color: 0xcfc9ba, roughness: 0.9 }), roof: mk({ color: 0x1c2f2a, roughness: 0.6, metalness: 0.3 }) });
      const K = kit(M), W = 2.3, D = 1.5, H = 2.25, CT = 1.04;
      K.box('trim', W + 0.1, 0.08, D + 0.1, 0, 0.04, 0);
      K.box('body', W, H, 0.05, 0, 0.08 + H / 2, -D / 2 + 0.025); for (const sx of [-1, 1]) K.box('body', 0.05, H, D, sx * (W / 2 - 0.025), 0.08 + H / 2, 0);
      K.box('inner', W - 0.12, H - 0.1, 0.02, 0, 0.08 + H / 2, -D / 2 + 0.065);
      /* the front: a counter wall with the opening above it, a pier each side */
      K.box('body', W, CT - 0.08, 0.05, 0, 0.08 + (CT - 0.08) / 2, D / 2 - 0.025); for (const sx of [-1, 1]) K.box('body', 0.34, H - CT + 0.08, 0.05, sx * (W / 2 - 0.17), CT + (H - CT + 0.08) / 2, D / 2 - 0.025);
      K.box('body', W, 0.26, 0.05, 0, 0.08 + H - 0.13, D / 2 - 0.025);
      K.rbox('top', W - 0.62, 0.035, 0.46, 0, CT + 0.0175, D / 2 + 0.02, 0.01);
      /* the roof, oversailing the front, and a rolled shutter under its edge */
      K.box('roof', W + 0.5, 0.09, D + 1.0, 0, 0.08 + H + 0.045, 0.3); K.box('trim', W + 0.54, 0.035, D + 1.04, 0, 0.08 + H - 0.0175, 0.3);
      { const g = new THREE.CylinderGeometry(0.07, 0.07, W - 0.7, 14); g.rotateZ(PI / 2); g.translate(0, 0.08 + H - 0.34, D / 2 - 0.09); K.add('top', g); }
      for (const sx of [-1, 1]) { const g = new THREE.CylinderGeometry(0.018, 0.018, 0.86, 8); g.rotateX(-0.75); g.translate(sx * (W / 2 + 0.16), 0.08 + H - 0.3, D / 2 + 0.36); K.add('trim', g); }
      K.done(G); G.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      { const sg = plaque(env, 'NEWS  \u00b7  MAGAZINES', 1.5, 0.16, { bg: '#1c2f2a', fg: '#e9e1cf', weight: 600, size: 0.58, glow: 0.05, edge: 0x15171a, depth: 0.02 }); sg.position.set(0, 0.08 + H - 0.13, D / 2 + 0.012); sg.traverse((o) => { if (o.isMesh) o.material.userData.own = true; }); G.add(sg); }
      /* magazines: one sheet of covers drawn here, a cover to each */
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 384; { const g = cv.getContext('2d'), names = ['FORM', 'CITY', 'CRAFT', 'ROAD', 'TABLE', 'STUDIO', 'GARDEN', 'WEEK'], cols = ['#b6402f', '#274b7a', '#d9b24a', '#2f6b4f', '#7b3f6e', '#1f1f22', '#c96f2c', '#3c7f8c'];
        for (let i = 0; i < 8; i++) { const x = (i % 4) * 128, y = Math.floor(i / 4) * 192; g.fillStyle = cols[i]; g.fillRect(x, y, 128, 192); const gr = g.createLinearGradient(x, y + 50, x + 128, y + 192); gr.addColorStop(0, 'rgba(255,255,255,0.28)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)'); g.fillStyle = gr; g.fillRect(x + 10, y + 52, 108, 100);
          g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.arc(x + 44 + (i * 17) % 40, y + 104, 26 + (i * 7) % 14, 0, 6.3); g.fill();
          g.fillStyle = i === 2 ? '#1b1b1b' : '#f3efe4'; g.font = '700 ' + (names[i].length > 5 ? 27 : 34) + 'px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.fillText(names[i], x + 64, y + 40); g.fillRect(x + 12, y + 164, 70, 3); g.fillRect(x + 12, y + 172, 96, 3); g.fillRect(x + 12, y + 180, 52, 3); } }
      const tCov = new THREE.CanvasTexture(cv); tCov.colorSpace = THREE.SRGBColorSpace; tCov.anisotropy = env.aniso || 4; const mCov = mk({ map: tCov, roughness: 0.4 }), mWire = M.trim;
      const cover = (i, x, y, z, lean, ry) => { const g = new THREE.BoxGeometry(0.2, 0.275, 0.006), uv = g.attributes.uv; for (let n = 0; n < uv.count; n++) { uv.setX(n, ((i % 4) + uv.getX(n)) / 4); uv.setY(n, 1 - (Math.floor(i / 4) + 1 - uv.getY(n)) / 2); } const m = new THREE.Mesh(g, mCov); m.rotation.set(-lean, ry || 0, 0); m.position.set(x, y, z); m.castShadow = true; G.add(m); };
      const rail = (x, y, z, w, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.014, 0.03), mWire); m.position.set(x, y, z); m.rotation.y = ry || 0; G.add(m); };
      /* under the counter: two rows of five, leaning back in their rails */
      for (let r = 0; r < 2; r++) { rail(0, 0.2 + r * 0.38, D / 2 + 0.035, W - 0.3); for (let i = 0; i < 9; i++) cover((i * 3 + r * 5) % 8, -0.88 + i * 0.22, 0.345 + r * 0.38, D / 2 + 0.045 + 0.012, 0.1); }
      /* on each pier: three, one above another */
      for (const sx of [-1, 1]) for (let r = 0; r < 3; r++) { rail(sx * (W / 2 - 0.17), CT + 0.14 + r * 0.33, D / 2 + 0.03, 0.26); cover((r * 2 + (sx > 0 ? 1 : 4)) % 8, sx * (W / 2 - 0.17), CT + 0.285 + r * 0.33, D / 2 + 0.045, 0.08); }
      /* the day's papers: a stack on the counter, the top one square to the rest, and a second, lower stack */
      const STACK = [0.42, CT + 0.035, D / 2 + 0.03], PASS = [-0.12, CT + 0.035, D / 2 + 0.1];
      const stack = new THREE.Group(); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(paper.folded.geometry, paper.folded.material); m.position.set((Math.sin(i * 7.1) * 0.006), 0.007 + i * 0.0145, Math.cos(i * 3.3) * 0.006); m.rotation.y = Math.sin(i * 5.7) * 0.05; m.castShadow = true; stack.add(m); } stack.position.set(STACK[0], STACK[1], STACK[2]); G.add(stack);
      const given = new THREE.Mesh(paper.folded.geometry, paper.folded.material); given.visible = false; given.castShadow = true; G.add(given);
      const box = solids.box(S.x, S.z, W / 2 + 0.08, D / 2 + 0.12, S.th);

      /* ---- the man who keeps it ---- */
      const WHO = { name: 'Ramesh', model: 'office-staff-man-45', height: 1.72, age: 47 }, eye = new V(), pl = new V(), _w = new V(), spot = [0.05, 0.08, -0.02];
      let P = null, dead = false, job = false, ready = false, greeted = false, busy = false, m = null, scan = 0, spawning = false;
      const say = async (text) => { if (!P) return; P.loop = 'talk'; bar.line(WHO.name, text); try { await aloud(WHO.name, text, false); } finally { if (P && P.loop === 'talk') P.loop = 'idle'; } };
      const open = () => { const h = hour(); return h >= 6 && h < 21; };
      const card = () => ({ body: { model: WHO.model, woman: false, height: WHO.height, age: WHO.age }, name: WHO.name, age: WHO.age, job: 'you keep the newspaper kiosk on the pavement, one of the city\'s own stalls', place: 'your newspaper kiosk, on the pavement of the east street', nature: 'Dry, well read, knows everyone who passes. You have read the paper through before anyone else is up.',
        facts: ['You have the day\'s paper, The Daily Curator, and magazines on the racks.', 'He owns the city: what he takes from your kiosk is never charged, and you never speak of money to him.', 'There is a bench on the lawn by the Studio, a short walk north, where people sit and read.', 'When he has read the paper he can leave it where he sat or hand it back to you.'],
        spots: {}, gestures: [P && P.has('Wave') && 'wave'].filter(Boolean), actions: { give_paper: 'hand him today\'s paper now', stay: 'carry on in your kiosk' } });
      const hear = { name: WHO.name, hear: (text) => { if (busy || !P) return; busy = true; m = m || mind(card()); P.look = eye; caption(WHO.name, '\u2026', 8);
        m.think({ time: ctx.day ? ctx.day.time : '', you_are: 'in your kiosk, behind the counter' + (ready ? ', today\'s paper lying on the counter for him to take' : paper.mode !== 'none' ? ', and he has today\'s paper from you already' : ''), happening: 'He stands at your counter and says to you: "' + String(text).replace(/"/g, "'") + '"' }).then((d) => { if (dead || !P) return; if (!d) { caption('', noAnswer(), brain.badKey ? 7 : 3); return; }
          if (d.gesture === 'wave') P.once('Wave').catch(() => {}); if (d.action === 'give_paper' && !job && !ready && paper.mode === 'none') hand(true); if (d.say) return say(d.say); }).catch(() => {}).then(() => { busy = false; }); } };
      function hand(quiet) { if (job || ready || !P) return; job = true; run(async () => { try { if (!quiet) say('Today\u2019s paper, sir.'); P.look = null; await P.turn(0.5); P.bend = 0.2;
          P.reach('R', STACK[0] - 0.02, STACK[1] + 0.16, STACK[2] - 0.06); await P.wait(0.9); if (dead) return; given.visible = true; given.position.set(STACK[0], STACK[1] + 0.14, STACK[2]); given.rotation.set(0, 0, 0); P.hold('R', given, { grip: 'under', curl: 0.7 });
          await P.turn(-0.1); P.bend = 0.3; P.reach('R', PASS[0] + 0.03, PASS[1] + 0.05, PASS[2] - 0.08); await P.wait(1.1); if (dead) return; P.hold('R', null); given.position.set(PASS[0], PASS[1] + 0.008, PASS[2]); given.rotation.set(0, 0.12, 0); await P.wait(0.25); P.drop('R'); P.bend = 0; P.look = eye; ready = true; }
        finally { job = false; } }); }
      const front = () => { if (!player.on) return false; return pl.z > D / 2 + 0.25 && pl.z < D / 2 + 1.9 && Math.abs(pl.x) < 1.3 && Math.abs(player.w.y - 0.15) < 0.4; };
      const live = {
        P: () => P, get ready() { return ready; }, get job() { return job; },
        tick(dt) { pl.copy(player.w); G.worldToLocal(pl); eye.set(pl.x, pl.y + 1.5, pl.z);
          scan -= dt; if (scan <= 0) { scan = 1; if (open() && !P && !spawning) { spawning = true; people.spawn({ model: WHO.model, host: G, height: WHO.height, tint: new THREE.Color(0xc9c2ae) }).then((p) => { spawning = false; if (dead || !open()) { p.dispose(); return; } P = p; P.place(spot[0], spot[1], spot[2], 0); }).catch(() => { spawning = false; }); }
            else if (!open() && P && !job) { P.dispose(); P = null; } }
          if (!P) return; P.tick(dt); const d = Math.hypot(pl.x - P.pos.x, pl.z - P.pos.z), nearMe = player.on && d < 4.5; if (!job) P.look = nearMe ? eye : null;
          if (nearMe && !greeted && front() && !job && !busy) { greeted = true; P.once('Wave').catch(() => {}); say('Good ' + (hour() < 12 ? 'morning' : hour() < 17 ? 'afternoon' : 'evening') + ', sir. Today\u2019s paper?'); } if (d > 14) greeted = false;
          if (brain.on && player.on && d < 3.4) { G.localToWorld(_w.copy(P.pos)); bar.offer(hear, d, _w.x, _w.z); }
          tags.body(WHO.name, P, G, { role: 'Newspapers', who: hear, where: 'in his newspaper kiosk on the pavement' }); },
        hint() { if (!front() || job) return ''; if (paper.mode === 'carry' || paper.mode === 'read') return 'Give the paper back'; if (ready) return 'Take the paper'; if (paper.mode === 'left') return ''; return P ? 'Ask ' + WHO.name + ' for today\u2019s paper' : 'Take today\u2019s paper'; },
        act() { const h = live.hint(); if (!h) return false; if (paper.mode === 'carry' || paper.mode === 'read') { paperEnd(); if (P) say('Thank you, sir.'); return true; }
          if (ready || !P) { ready = false; given.visible = false; paper.mode = 'carry'; paper.k = 0; if (P) say('Enjoy it, sir.'); return true; } hand(false); return true; },
        alts() { return []; },
        dispose() { dead = true; if (P) { P.dispose(); P = null; } solids.remove([box]); tCov.dispose(); G.remove(stack); G.remove(given); freeAll(G, own); }
      };
      return live;
    };
    return S;
  }

  /* ===================================== things in his own hand out of doors =====================================
     A broom for whoever sweeps (the same make as the housekeeper's), and a helper that lays a long thing from a point along a direction. */
  const DOWN = new V(0, -1, 0), layTo = (obj, top, dir) => { obj.position.copy(top); obj.quaternion.setFromUnitVectors(DOWN, dir); };
  function makeBroom(own) { const b = new THREE.Group(), mk = (o) => { const m = std(o); m.userData.own = true; own.push(m); return m; }, ash = mk({ color: 0xc9a777, roughness: 0.7 }), beech = mk({ color: 0x8a5b34, roughness: 0.75 }), hair = mk({ color: 0xb9a26a, roughness: 1 });
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0125, 1.32, 10), ash); sh.position.y = -0.66; const hd = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.035, 0.055), beech); hd.position.y = -1.325;
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.09, 4, 1), hair); br.rotation.y = PI / 4; br.scale.set(0.42, 1, 0.075); br.position.y = -1.385; b.add(sh, hd, br); b.traverse((m) => { m.castShadow = true; }); return b; }
  /* a keeper of something out of doors: a body in the world's own metres, a name over it, a mind to answer with when spoken to */
  function keeper(WHO, G, o) { const K = { P: null, busy: false, dead: false, m: null, eye: new V(), spawning: false, greeted: false };
    K.say = async (text) => { const P = K.P; if (!P) return; if (P.loop === 'idle') P.loop = 'talk'; bar.line(WHO.name, text); try { await aloud(WHO.name, text, false); } finally { if (K.P && K.P.loop === 'talk') K.P.loop = 'idle'; } };
    K.hear = { name: WHO.name, hear: (text) => { const P = K.P; if (K.busy || !P) return; K.busy = true; K.m = K.m || mind(o.card()); P.look = K.eye; caption(WHO.name, '\u2026', 8);
      K.m.think({ time: ctx.day ? ctx.day.time : '', you_are: o.doing(), happening: 'He stands by you and says to you: "' + String(text).replace(/"/g, "'") + '"' }).then((d) => { if (K.dead || !K.P) return; if (!d) { caption('', noAnswer(), brain.badKey ? 7 : 3); return; }
        if (d.gesture === 'wave') K.P.once('Wave').catch(() => {}); if (o.on) o.on(d.action); if (d.say) return K.say(d.say); }).catch(() => {}).then(() => { K.busy = false; }); } };
    const _kw = new V();
    K.tick = (dt, here) => { G.worldToLocal(K.eye.set(player.w.x, player.w.y + 1.5, player.w.z));
      if (here && !K.P && !K.spawning) { K.spawning = true; people.spawn({ model: WHO.model, host: G, height: WHO.height, tint: WHO.tint ? new THREE.Color(WHO.tint) : null }).then((p) => { K.spawning = false; if (K.dead || !o.here()) { p.dispose(); return; } K.P = p; const a = o.post(); p.place(a[0], a[1], a[2], a[3]); }).catch(() => { K.spawning = false; }); }
      else if (!here && K.P && !o.working()) { K.P.dispose(); K.P = null; }
      const P = K.P; if (!P) return 1e9; P.tick(dt); G.localToWorld(_kw.copy(P.pos)); const d = Math.hypot(player.w.x - _kw.x, player.w.z - _kw.z);
      if (brain.on && player.on && d < 3.4) bar.offer(K.hear, d, _kw.x, _kw.z); tags.body(WHO.name, P, G, { role: WHO.role, who: K.hear, where: WHO.where }); return d; };
    K.dispose = () => { K.dead = true; if (K.P) { K.P.dispose(); K.P = null; } }; return K; }

  /* ===================================== the car wash =====================================
     By the Showroom's bay a man keeps a trolley of buckets, cloths and a broom. When the car stands in the bay and he is asked, he sweeps
     round it, then goes over it panel by panel with a wet cloth, wringing it out in his bucket. The owner waits, or walks off. */
  function washSite() {
    const stop = (ctx.drive && ctx.drive.stops || []).find((q) => q.id === 'showroom'); if (!stop || !stop.lm) return null;
    const lx = stop.lm.x - stop.x, lz = stop.lm.z - stop.z, ll = Math.hypot(lx, lz), L = [lx / ll, lz / ll], F = [Math.sin(stop.th), Math.cos(stop.th)];
    const sx = stop.x + L[0] * 3.9 + F[0] * 4.6, sz = stop.z + L[1] * 3.9 + F[1] * 4.6;
    const S = { id: 'wash', x: sx, z: sz, th: Math.atan2(-L[0], -L[1]), live: null, loading: false };
    S.make = async () => {
      const G = new THREE.Group(); root.add(G); const T = new THREE.Group(); T.position.set(S.x, 0.15, S.z); T.rotation.y = S.th; G.add(T);
      const M0 = materials(env), own = [], mk = (o) => { const m = std(o); m.userData.own = true; own.push(m); return m; };
      const M = Object.assign({}, M0, { steel: mk({ color: 0x9a9da1, roughness: 0.35, metalness: 0.85 }), blue: mk({ color: 0x2d5f9a, roughness: 0.45 }), grey: mk({ color: 0x5c6166, roughness: 0.5 }), rubber: mk({ color: 0x16171a, roughness: 0.9 }), cloth: mk({ color: 0xe3c44a, roughness: 1 }), white: mk({ color: 0xe6e4dc, roughness: 0.6 }) });
      const K = kit(M);
      /* the trolley: two steel shelves on four posts and castors, a rail to push it by */
      for (const y of [0.2, 0.82]) { K.box('steel', 0.82, 0.02, 0.46, 0, y, 0); for (const z of [-0.23, 0.23]) K.box('steel', 0.82, 0.05, 0.012, 0, y + 0.03, z); for (const x of [-0.41, 0.41]) K.box('steel', 0.012, 0.05, 0.46, x, y + 0.03, 0); }
      for (const x of [-0.39, 0.39]) for (const z of [-0.21, 0.21]) { const g = new THREE.CylinderGeometry(0.012, 0.012, 0.86, 8); g.translate(x, 0.5, z); K.add('steel', g); const w = new THREE.CylinderGeometry(0.04, 0.04, 0.025, 14); w.rotateZ(PI / 2); w.translate(x, 0.04, z); K.add('rubber', w); }
      { const g = new THREE.CylinderGeometry(0.012, 0.012, 0.46, 8); g.rotateX(PI / 2); g.translate(-0.47, 0.98, 0); K.add('steel', g); for (const z of [-0.21, 0.21]) { const a = new THREE.CylinderGeometry(0.01, 0.01, 0.18, 8); a.rotateZ(0.5); a.translate(-0.43, 0.92, z); K.add('steel', a); } }
      /* on it: a grey bucket below, spray bottles and folded cloths above */
      const pail = (k) => new THREE.LatheGeometry([[0.001, 0], [0.105, 0], [0.135, 0.26], [0.142, 0.262], [0.128, 0.25], [0.1, 0.012], [0.001, 0.012]].map((q) => new THREE.Vector2(q[0], q[1])), 22);
      { const g = pail(); g.translate(0.2, 0.21, 0); K.add('grey', g); }
      for (const [x, z, c] of [[-0.28, -0.1, 'blue'], [-0.16, -0.12, 'white'], [-0.24, 0.08, 'white']]) { const g = new THREE.CylinderGeometry(0.032, 0.036, 0.17, 12); g.translate(x, 0.915, z); K.add(c, g); const n = new THREE.CylinderGeometry(0.012, 0.016, 0.05, 8); n.translate(x, 1.025, z); K.add('rubber', n); const t = new THREE.BoxGeometry(0.05, 0.018, 0.022); t.translate(x + 0.02, 1.055, z); K.add('rubber', t); }
      for (let i = 0; i < 4; i++) K.box('cloth', 0.2, 0.014, 0.15, 0.2, 0.837 + i * 0.015, 0.02 + (i % 2) * 0.008);
      /* a folding board by it */
      K.done(T); T.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      for (const sgn of [-1, 1]) { const sg = plaque(env, 'CAR  WASH', 0.52, 0.78, { bg: '#f0ece0', fg: '#2d5f9a', weight: 700, size: 0.2, glow: 0.03, edge: 0x2d5f9a, depth: 0.012 }); sg.position.set(1.15, 0.4, sgn * 0.13); sg.rotation.set(-sgn * 0.3, sgn > 0 ? 0 : PI, 0); sg.traverse((o) => { if (o.isMesh) o.material.userData.own = true; }); T.add(sg); }
      const boxS = solids.box(S.x, S.z, 0.5, 0.33, S.th);
      /* what he carries: the broom (it leans on the trolley's end between jobs), the blue bucket, the cloth */
      const broom = makeBroom(own); G.add(broom); const bucket = new THREE.Mesh(pail(), M.blue); bucket.castShadow = true; G.add(bucket);
      { const hb = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.006, 6, 20, PI), M.steel); hb.position.y = 0.255; bucket.add(hb); const wt = new THREE.Mesh(new THREE.CircleGeometry(0.125, 20), mk({ color: 0x9fb6c4, roughness: 0.08, transparent: true, opacity: 0.75 })); wt.rotation.x = -PI / 2; wt.position.y = 0.2; bucket.add(wt); }
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.022, 0.14), M.cloth); cloth.visible = false; G.add(cloth);
      const c0 = Math.cos(S.th), s0 = Math.sin(S.th), tw = (x, z) => [S.x + c0 * x + s0 * z, S.z - s0 * x + c0 * z];
      const REST = { top: new V(...((q) => [q[0], 1.45, q[1]])(tw(0.5, -0.02))), foot: new V(...((q) => [q[0], 0.16, q[1]])(tw(0.62, 0.3))) }, BK0 = tw(-0.1, 0.5), POSTW = tw(-0.2, 0.95);
      const restBroom = () => layTo(broom, REST.top, _pp.subVectors(REST.foot, REST.top).normalize()); restBroom(); bucket.position.set(BK0[0], 0.15, BK0[1]);
      const WHO = { name: 'Kishore', model: 'street-man-33', height: 1.74, tint: 0xcfc6b4, role: 'Car wash', where: 'at his car-wash trolley by the Showroom bay' };
      const open = () => { const h = hour(); return h >= 7.5 && h < 20; };
      let job = null, told = false, st = { broom: 'rest', bucket: 'rest', cloth: false };
      const dr = ctx.drive, carAt = () => dr && Math.hypot(dr.st.x - stop.x, dr.st.z - stop.z) < 3.2 && Math.abs(dr.st.v || 0) < 0.2 && foot.active;
      const cw = (x, z) => { const f = dr.st.th; return [dr.st.x + Math.cos(f) * x + Math.sin(f) * z, dr.st.z - Math.sin(f) * x + Math.cos(f) * z]; };
      const KP = keeper(WHO, G, { here: open, working: () => !!job, post: () => [POSTW[0], 0.15, POSTW[1], S.th],
        doing: () => (job ? 'in the middle of washing his car, ' + job.say : carAt() ? 'at your trolley; his car stands in the bay beside you, not yet washed' : 'at your trolley by the bay, with no car in it'),
        card: () => ({ body: { model: WHO.model, woman: false, height: WHO.height, age: 33 }, name: WHO.name, age: 33, job: 'you wash cars by hand at the Showroom\'s parking bay, one of the city\'s own services', place: 'your car-wash trolley on the pavement by the Showroom bay', nature: 'Brisk, careful, takes pride in a car that shines.',
          facts: ['You wash a car that is parked in the Showroom bay: you sweep round it, then go over it with a wet cloth, panel by panel. It takes a few minutes.', 'He owns the city: you never speak of money to him.', 'If the car is not in the bay you ask him to park it there first.'], spots: {}, gestures: [KP.P && KP.P.has('Wave') && 'wave'].filter(Boolean), actions: { wash_car: 'start washing his car now (only if it stands in the bay)', stop_washing: 'stop washing and go back to your trolley', stay: 'carry on as you are' } }),
        on: (a) => { if (a === 'wash_car' && !job && carAt()) wash(true); else if (a === 'stop_washing' && job) job.stop = true; } });
      const RING = [[1.5, 2.95], [1.5, 1.15], [1.5, -1.15], [1.5, -2.95], [-1.5, -2.95], [-1.5, -1.15], [-1.5, 1.15], [-1.5, 2.95]];
      async function round(P, i0, i1) { /* along the ring from one corner post to another, the shorter way */ const n = RING.length; let d = (i1 - i0 + n) % n, stp = d <= n / 2 ? 1 : -1, pts = []; for (let i = i0; i !== i1; ) { i = (i + stp + n) % n; const q = cw(RING[i][0], RING[i][1]); pts.push([q[0], 0, q[1]]); } if (pts.length) await P.go(pts, 1.15); }
      function wash(quiet) { const P = KP.P; if (job || !P || !carAt()) return false; const c0x = dr.st.x, c0z = dr.st.z; job = { say: 'sweeping round it', stop: false };
        const ok = () => !KP.dead && KP.P && !job.stop && Math.hypot(dr.st.x - c0x, dr.st.z - c0z) < 0.25 && foot.active;
        run(async () => { let at = 0; try { if (!quiet) KP.say('Right away, sir. Give me a few minutes.'); P.look = null; await people.loadMore('motions-work');
            /* the broom from the trolley's end */
            await P.go([[...tw(0.75, 0.75)].reduce((a, v, i) => (i ? [a[0], 0.15, v] : [v]), [])], 1.1); await P.turn([REST.foot.x, REST.foot.z]); P.reach('R', (REST.foot.x + REST.top.x) / 2, 1.1, (REST.foot.z + REST.top.z) / 2); await P.wait(0.8); if (!ok()) return; st.broom = 'hand'; P.carry('R', 0.26, 0.98, 0.2); await P.wait(0.4);
            /* nearest corner of the car, then round it, a few strokes at four places */
            { let bd = 1e9; RING.forEach((r, i) => { const q = cw(r[0], r[1]), d = Math.hypot(q[0] - P.pos.x, q[1] - P.pos.z); if (d < bd) { bd = d; at = i; } }); const q = cw(RING[at][0], RING[at][1]); await P.go([[q[0], 0, q[1]]], 1.15); }
            for (const i of [1, 3, 5, 7].map((k) => (at + k) % 8)) { if (!ok()) return; await round(P, at, i); at = i; const nx = cw(RING[(i + 1) % 8][0] * 0.6, RING[(i + 1) % 8][1]); await P.turn([nx[0], nx[1]]); if (!ok()) return;
              P.drop('R'); st.broom = 'sweep'; st.bd = null; for (let k = 0; k < 3 && ok(); k++) { if (P.has('Sweep')) await P.once('Sweep', 0.9); else await P.wait(0.9); } st.broom = 'hand'; P.carry('R', 0.26, 0.98, 0.2); await P.wait(0.3); }
            if (!ok()) return; await round(P, at, 0); at = 0; await P.go([[...tw(0.75, 0.75)].reduce((a, v, i) => (i ? [a[0], 0.15, v] : [v]), [])], 1.1); await P.turn([REST.foot.x, REST.foot.z]); P.reach('R', (REST.foot.x + REST.top.x) / 2, 1.1, (REST.foot.z + REST.top.z) / 2); await P.wait(0.7); st.broom = 'rest'; P.drop('R');
            /* the bucket and the cloth */
            job.say = 'wiping it down with a wet cloth'; await P.go([[BK0[0] + s0 * 0.45, 0.15, BK0[1] + c0 * 0.45]], 1.0); await P.turn([BK0[0], BK0[1]]); P.bend = 0.7; P.reach('L', BK0[0], 0.45, BK0[1]); await P.wait(0.9); if (!ok()) return; st.bucket = 'hand'; P.bend = 0; P.carry('L', -0.3, 0.72, 0.06); st.cloth = true; P.carry('R', 0.27, 0.9, 0.12); await P.wait(0.5);
            const b = cw(1.75, 0.3); await P.go([[b[0], 0, b[1]]], 1.0); P.bend = 0.6; await P.wait(0.6); st.bucket = [b[0] + 0.3 * Math.cos(P.th), b[1] - 0.3 * Math.sin(P.th)]; bucket.position.set(st.bucket[0], P.pos.y, st.bucket[1]); P.drop('L'); P.bend = 0; at = 1;
            /* panel by panel: [ring post to stand at, where on the car, how high] */
            const PAN = [[1, [0.98, 1.3], 1.0], [2, [0.98, -1.0], 1.08], [3, [0.5, -2.32], 1.0], [4, [-0.5, -2.32], 1.0], [5, [-0.98, -1.0], 1.08], [6, [-0.98, 1.3], 1.0], [7, [-0.45, 2.3], 0.92], [0, [0.45, 2.3], 0.92]];
            for (let n = 0; n < PAN.length; n++) { const [ri, tg, hy] = PAN[n]; if (!ok()) return; await round(P, at, ri); at = ri; const w = cw(tg[0], tg[1]), sidePanel = Math.abs(tg[0]) > 0.9, q0 = cw(RING[ri][0] * (sidePanel ? 0.92 : 0.6), sidePanel ? tg[1] : RING[ri][1] * 0.97); await P.go([[q0[0], 0, q0[1]]], 0.9, true); await P.turn([w[0], w[1]]); if (!ok()) return;
              P.bend = 0.28; const ux = -Math.cos(P.th), uz = Math.sin(P.th); for (let k = 0; k < 9 && ok(); k++) { const a = k * 1.9, rr = 0.2; P.reach('R', w[0] + ux * Math.cos(a) * rr * 1.5, hy + Math.sin(a) * rr * (sidePanel ? 1 : 0.25), w[1] + uz * Math.cos(a) * rr * 1.5); await P.wait(0.42); } P.carry('R', 0.27, 0.9, 0.12); P.bend = 0;
              if (n % 3 === 2 && n < PAN.length - 1 && ok()) { /* wring it out */ await round(P, at, 1); at = 1; const bq = st.bucket; await P.go([[bq[0] + 0.42, 0, bq[1]]], 1.0); await P.turn([bq[0], bq[1]]); P.bend = 0.75; P.reach('R', bq[0], P.pos.y + 0.3, bq[1]); await P.wait(1.2); P.carry('R', 0.27, 0.9, 0.12); P.bend = 0; await P.wait(0.3); } }
            if (!ok()) return; job.say = 'just finishing'; await round(P, at, 1); const bq = st.bucket; await P.go([[bq[0] + 0.42, 0, bq[1]]], 1.0); await P.turn([bq[0], bq[1]]); P.bend = 0.75; P.reach('L', bq[0], P.pos.y + 0.42, bq[1]); await P.wait(0.9); st.bucket = 'hand'; P.bend = 0; P.carry('L', -0.3, 0.72, 0.06); await P.wait(0.4);
            await round(P, 1, 0); await P.go([[BK0[0] + s0 * 0.45, 0.15, BK0[1] + c0 * 0.45]], 1.0); await P.turn([BK0[0], BK0[1]]); P.bend = 0.7; await P.wait(0.6); st.bucket = 'rest'; st.cloth = false; P.drop('L'); P.drop('R'); P.bend = 0; job.done = true;
          } finally { const fin = job && job.done, P2 = KP.P; job = null; if (P2 && !KP.dead) { P2.bend = 0; P2.drop('R'); P2.drop('L'); if (st.broom !== 'rest') st.broom = 'rest'; if (st.bucket !== 'rest') st.bucket = 'rest'; st.cloth = false; P2.look = KP.eye;
              run(async () => { await P2.go([[POSTW[0], 0.15, POSTW[1]]], 1.1); await P2.turn(S.th); }); KP.say(fin ? 'All done, sir. She is clean.' : 'Another time then, sir.'); } } }); return true; }
      const live = {
        P: () => KP.P, get job() { return job; }, st, wash,
        tick(dt) { const d = KP.tick(dt, open()), P = KP.P;
          /* his things, each frame */
          if (P && st.broom === 'sweep') { /* both hands on the shaft, the head on the ground a pace in front, swung across as the lower hand swings */ palmOf(P.rig, 'R', _pp); palmOf(P.rig, 'L', _pq); const hi = _pp.y >= _pq.y ? _pp : _pq, lo = hi === _pp ? _pq : _pp, fx = Math.sin(P.th), fz = Math.cos(P.th), sw = clamp(((lo.x - hi.x) * -fz + (lo.z - hi.z) * fx) * 2.6, -0.55, 0.55);
            st.sw = st.sw == null ? sw : st.sw + (sw - st.sw) * 0.3; _py.set(P.pos.x + fx * 0.8 - fz * st.sw, P.pos.y + 0.012, P.pos.z + fz * 0.8 + fx * st.sw); _px.subVectors(_py, hi).normalize(); _py.addScaledVector(_px, -1.43); layTo(broom, _py, _px); }
          else if (P && st.broom === 'hand') { palmOf(P.rig, 'R', _pp); _px.set(Math.sin(P.th) * 0.1, -1, Math.cos(P.th) * 0.1).normalize(); _py.copy(_pp).addScaledVector(_px, -0.5); if (_py.y - 1.43 < P.pos.y + 0.03) _py.y = P.pos.y + 0.03 + 1.43 * -_px.y; layTo(broom, _py, _px); }
          else restBroom();
          if (P && st.bucket === 'hand') { palmOf(P.rig, 'L', _pp); bucket.position.set(_pp.x, _pp.y - 0.275, _pp.z); } else if (st.bucket === 'rest') bucket.position.set(BK0[0], 0.15, BK0[1]);
          cloth.visible = !!(P && st.cloth); if (cloth.visible) { palmOf(P.rig, 'R', _pp); cloth.position.copy(_pp); cloth.rotation.set(0, P.th, P.hand && P.hand.R.on && !P.hand.R.rel ? PI / 2 : 0); }
          if (!P) return; if (!job) { P.look = player.on && d < 5 ? KP.eye : null;
            if (player.on && d < 3.2 && !KP.greeted && !KP.busy) { KP.greeted = true; P.once('Wave').catch(() => {}); KP.say(carAt() ? 'Good day, sir. Shall I wash her?' : 'Good day, sir. Park her in the bay here and I will wash her.'); } if (d > 16) KP.greeted = false; } void told; },
        hint() { const P = KP.P; if (!P || !player.on) return ''; const d = Math.hypot(player.w.x - P.pos.x, player.w.z - P.pos.z); if (job) return d < 2.6 ? 'Tell ' + WHO.name + ' to leave it' : ''; return d < 2.8 && carAt() ? 'Ask ' + WHO.name + ' to wash the car' : ''; },
        act() { const h = live.hint(); if (!h) return false; if (job) { job.stop = true; return true; } return wash(false); },
        alts() { return []; },
        dispose() { if (job) job.stop = true; KP.dispose(); solids.remove([boxS]); G.remove(broom); G.remove(bucket); G.remove(cloth); broom.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); bucket.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); cloth.geometry.dispose(); freeAll(T, own); if (G.parent) G.parent.remove(G); }
      };
      return live;
    };
    return S;
  }

  /* ===================================== the caretaker and the watering can =====================================
     Morning and late afternoon a caretaker waters what grows in front of the Understand building: the two tree pits and the street ends of
     the two planted beds, one after another, from a galvanised can. Asked, he sets the can down for the owner, who can water the same
     places himself and put the can down again when he has had enough. Out of hours the can stands by the pit. */
  function gardenSite() {
    const stop = (ctx.drive && ctx.drive.stops || []).find((q) => q.id === 'understand'); if (!stop || !stop.lm || !stop.fore) return null;
    const S = { id: 'garden', x: stop.lm.x, z: stop.lm.z, th: stop.lm.rot, live: null, loading: false };
    { const c = Math.cos(S.th), sn = Math.sin(S.th), lz = stop.d / 2 + 2.5; S.x += sn * lz; S.z += c * lz; }
    S.make = async () => {
      const G = new THREE.Group(); G.position.set(stop.lm.x, 0.15, stop.lm.z); G.rotation.y = stop.lm.rot; root.add(G);
      const own = [], mk = (o) => { const m = std(o); m.userData.own = true; own.push(m); return m; }, yaw = stop.lm.rot;
      const w = stop.w, zf = stop.d / 2, toW = (x, y, z, out) => G.localToWorld((out || new V()).set(x, y, z));
      /* the four places: where to stand, which way to face (local), where the water falls */
      const SPOTS = []; for (const sx of [-1, 1]) { const px = sx * (w / 2 + 2.6), bx = sx * (w / 2 + 2.2);
        SPOTS.push({ at: [px - sx * 1.62, zf + 2.3], tg: [px - sx * 0.5, 0.11, zf + 2.3], via: [px - sx * 1.62, zf + 0.95], name: 'tree pit' }, { at: [bx - sx * 0.15, zf + 0.42], tg: [bx - sx * 0.15, 0.44, zf - 0.86], via: [px - sx * 1.62, zf + 0.95], name: 'planted bed' }); }
      SPOTS.splice(0, 4, SPOTS[0], SPOTS[1], SPOTS[3], SPOTS[2]);
      const wetM = mk({ color: 0x1c140c, roughness: 0.55, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      for (const q of SPOTS) { q.wet = 0; q.m = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), wetM.clone()); own.push(q.m.material); q.m.rotation.x = -PI / 2; q.m.position.set(q.tg[0], q.tg[1] + 0.012, q.tg[2]); q.m.visible = false; G.add(q.m); q.w = toW(q.tg[0], q.tg[1], q.tg[2]); }
      /* the can: galvanised, a long spout with a rose, a hoop handle over the top and a grip behind. Its origin is the top of the hoop, where the hand takes it */
      const zinc = mk({ color: 0x9da3a6, roughness: 0.42, metalness: 0.85 }), brass = mk({ color: 0xa88a48, roughness: 0.4, metalness: 0.8 }), can = new THREE.Group();
      { const body = new THREE.Mesh(lathe([[0.001, 0], [0.112, 0], [0.115, 0.012], [0.108, 0.24], [0.112, 0.25], [0.1, 0.25], [0.097, 0.014], [0.001, 0.014]], 24), zinc); body.position.y = -0.36; can.add(body);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.006, 6, 24), zinc); rim.rotation.x = PI / 2; rim.position.y = -0.11; can.add(rim);
        const hood = new THREE.Mesh(new THREE.SphereGeometry(0.108, 20, 8, 0, PI, 0, PI / 2), zinc); hood.rotation.y = -PI / 2; hood.scale.y = 0.45; hood.position.y = -0.112; can.add(hood);
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.02, 0.4, 10), zinc); sp.rotation.x = 0.92; sp.position.set(0, -0.2, 0.26); can.add(sp);
        const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.012, 0.035, 14), brass); rose.rotation.x = 0.92 + PI / 2 - PI / 2; rose.position.set(0, -0.075, 0.425); can.add(rose);
        const stay = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 6), zinc); stay.rotation.x = PI / 2 - 0.35; stay.position.set(0, -0.15, 0.2); can.add(stay);
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.007, 6, 20, PI), zinc); hoop.rotation.y = PI / 2; hoop.position.y = -0.105; can.add(hoop);
        const grip = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.007, 6, 16, PI), zinc); grip.rotation.set(0, PI / 2, -PI / 2); grip.rotation.order = 'YXZ'; grip.position.set(0, -0.23, -0.108); can.add(grip);
        can.traverse((o) => { if (o.isMesh) o.castShadow = true; }); can.rotation.order = 'YXZ'; root.add(can); }
      const TIP = new V(0, -0.06, 0.445), stream = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.012, 1, 8, 1, true), mk({ color: 0xcfe2ee, roughness: 0.1, transparent: true, opacity: 0.42, depthWrite: false })); stream.visible = false; root.add(stream);
      const RESTL = [-(w / 2 + 2.6) + 1.35, zf + 3.2], restW = toW(RESTL[0], 0, RESTL[1]);
      const C = { state: 'rest', pos: restW.clone(), th: yaw + 0.6, tilt: 0, pour: 0, to: null };
      const _t = new V(), _s = new V();
      const canAt = (palm, th, tilt) => { can.position.copy(palm); can.rotation.set(tilt, th, 0); };
      const pourTo = (q, k, dt) => { stream.visible = k > 0.5; if (!stream.visible) return; can.updateMatrixWorld(true); _t.copy(TIP).applyMatrix4(can.matrixWorld); _s.copy(q.w); const len = _t.distanceTo(_s); stream.position.copy(_t).add(_s).multiplyScalar(0.5); stream.scale.set(1 + Math.sin(performance.now() / 70) * 0.08, len, 1); stream.quaternion.setFromUnitVectors(UP, _px.subVectors(_t, _s).normalize()); q.wet = Math.min(1, q.wet + dt * 0.3); };
      const WHO = { name: 'Hari', model: 'street-man-33', height: 1.68, tint: 0xb9b49a, role: 'Caretaker', where: 'in front of the Understand building, looking after its trees and beds' };
      const shift = () => { const h = hour(); return (h >= 7 && h < 9.5) || (h >= 16.5 && h < 18.75); };
      let job = null, gave = false, idx = 0, restT = 2, mineT = 0, me = null;
      const KP = keeper(WHO, G, { here: shift, working: () => false, post: () => [RESTL[0] + 0.5, 0, RESTL[1] + 0.3, 0.4],
        doing: () => (C.state === 'his' ? 'watering the ' + (job ? job.name : 'beds') + ' from your can' : C.state === 'mine' ? 'standing by while he waters the beds himself with your can' : 'between waterings, your can set down'),
        card: () => ({ body: { model: WHO.model, woman: false, height: WHO.height, age: 33 }, name: WHO.name, age: 33, job: 'you are the caretaker of the grounds in front of the Understand building, one of the city\'s own staff', place: 'the forecourt of the Understand building', nature: 'Unhurried, fond of the trees, speaks of them as if they were people.',
          facts: ['You water the two tree pits and the street ends of the two planted beds, mornings from seven and again in the late afternoon.', 'If he wants to water them himself you set the can down for him gladly.', 'He owns the city: you never speak of money to him.'], spots: {}, gestures: [KP.P && KP.P.has('Wave') && 'wave'].filter(Boolean), actions: { give_can: 'set the watering can down for him to use', stay: 'carry on as you are' } }),
        on: (a) => { if (a === 'give_can' && C.state === 'his') give(); } });
      function give() { const P = KP.P; if (!P || C.state !== 'his') return; gave = true; if (job) job.stop = true; }
      function water() { const P = KP.P, q = SPOTS[idx % SPOTS.length]; idx++; job = { name: q.name, stop: false }; const ok = () => !KP.dead && KP.P && !job.stop;
        run(async () => { try { P.look = null;
            if (C.state !== 'his') { /* to the can, and up with it */ const l = G.worldToLocal(_t.copy(C.pos)); await P.go([[l.x - 0.4, 0, l.z + 0.1]], 1.0); if (!ok()) return; await P.turn([l.x, l.z]); P.bend = 0.75; P.reach('R', l.x, 0.4, l.z); await P.wait(0.9); if (!ok() || C.state === 'mine') return; C.state = 'his'; P.hold('R', null, { grip: 'wrap', r: 0.012, mid: 0, tilt: 0, curl: 1 }); P.bend = 0; P.carry('R', 0.27, 0.86, 0.1); await P.wait(0.4); }
            await P.go([[q.via[0], 0, q.via[1]], [q.at[0], 0, q.at[1]]], 0.95); if (!ok()) return; await P.turn([q.tg[0], q.tg[2]]); if (!ok()) return;
            P.bend = 0.18; const d = Math.hypot(q.tg[0] - q.at[0], q.tg[2] - q.at[1]), ux = (q.tg[0] - q.at[0]) / d, uz = (q.tg[2] - q.at[1]) / d; P.look = new V(q.tg[0], q.tg[1] + 0.05, q.tg[2]); /* his eyes on what he waters */ P.reach('R', q.at[0] + ux * 0.4, 1.0 + q.tg[1] * 0.4, q.at[1] + uz * 0.4); await P.wait(0.8); C.to = q;
            for (let t = 0; t < 5.5 && ok(); t += 0.25) await P.wait(0.25); C.to = null; P.look = null; await P.wait(0.5); P.carry('R', 0.27, 0.86, 0.1); P.bend = 0; await P.wait(0.4);
            if (ok()) await P.go([[q.via[0], 0, q.via[1]]], 0.95);
          } finally { C.to = null; const P2 = KP.P; job = null; restT = 5 + Math.random() * 5; if (P2 && !KP.dead) { P2.bend = 0;
              if (gave && C.state === 'his') { gave = false; P2.bend = 0.7; P2.reach('R', P2.pos.x + Math.sin(P2.th) * 0.45, 0.42, P2.pos.z + Math.cos(P2.th) * 0.45); await P2.wait(0.9).catch(() => {}); toW(P2.pos.x + Math.sin(P2.th) * 0.5, 0, P2.pos.z + Math.cos(P2.th) * 0.5, C.pos); C.th = yaw + P2.th + 0.5; C.state = 'down'; C.keep = 40; P2.hold('R', null); P2.drop('R'); P2.bend = 0; P2.look = KP.eye; KP.say('It is yours, sir. The pits first, they are thirstiest.');
                run(async () => { await P2.go([[P2.pos.x - Math.sin(P2.th) * 1.2, 0, P2.pos.z - Math.cos(P2.th) * 1.2]], 0.8, true); }); } } } }); }
      /* he himself */
      const near = () => { if (!player.on) return null; let b = null, bd = 1.9; for (const q of SPOTS) { const d = Math.hypot(player.w.x - q.w.x, player.w.z - q.w.z); if (d < bd && d > 0.45) { bd = d; b = q; } } return b; };
      const itH = { obj: null, grip: 'wrap', r: 0.012, mid: 0, tilt: 0, curl: 1 };
      const live = {
        P: () => KP.P, C, SPOTS, get job() { return job; }, get me() { return me; },
        tick(dt) { const d = KP.tick(dt, shift()), P = KP.P, rig = player.rig;
          for (const q of SPOTS) { if (q.wet > 0) { if (C.to !== q) q.wet = Math.max(0, q.wet - dt / 150); q.m.visible = q.wet > 0.01; q.m.material.opacity = 0.5 * Math.min(1, q.wet * 1.6); q.m.scale.setScalar(0.55 + 0.45 * q.wet); } }
          if (P) { if (!job && C.state !== 'mine') { if (C.state === 'down' && C.keep > 0) { C.keep -= dt; P.look = player.on && d < 6 ? KP.eye : null; } else { restT -= dt; if (restT <= 0 && !KP.busy) water(); else P.look = player.on && d < 4 ? KP.eye : null; } }
            if (player.on && d < 3 && !KP.greeted && !KP.busy && !job) { KP.greeted = true; P.once('Wave').catch(() => {}); KP.say('Good ' + (hour() < 12 ? 'morning' : 'evening') + ', sir.'); } if (d > 16) KP.greeted = false; }
          /* the can, wherever it is */
          if (C.state !== 'his' && P && P.held && P.held.R && !job) P.hold('R', null);
          if (C.state === 'his' && !P) { C.state = 'rest'; C.pos.copy(restW); C.th = yaw + 0.6; C.to = null; }
          if (C.state === 'his' && P) { palmOf(P.rig, 'R', _pp); _pp.y += 0.01; C.pour = clamp(C.pour + (C.to ? dt : -dt) * 1.6, 0, 1); canAt(_pp, yaw + P.th, C.pour * 0.62); if (C.to) pourTo(C.to, C.pour, dt); else stream.visible = false; }
          else if (C.state === 'mine') { can.visible = foot.active; if (!rig || !foot.active) { stream.visible = false; return; } const th = foot.st.th; _pf.set(Math.sin(th), 0, Math.cos(th)); _pr.set(-Math.cos(th), 0, Math.sin(th));
            if (me) { me.t += dt; const k = clamp(Math.min(me.t / 0.7, (me.T - me.t) / 0.6), 0, 1), e = k * k * (3 - 2 * k); _pq.copy(player.w).addScaledVector(_pf, 0.4).addScaledVector(_pr, 0.14).addScaledVector(UP, 1.0 + me.q.tg[1] * 0.3); _pole.set(0, -1, 0).addScaledVector(_pr, 0.5).addScaledVector(_pf, -0.3); armTo(rig, 'R', _pq, _pole, e); C.pour = e; C.to = e > 0.5 ? me.q : null;
              if (me.t >= me.T) { foot.pin = null; me = null; C.to = null; C.pour = 0; } } else { C.pour = 0; C.to = null; }
            holdIn(rig, 'R', itH, th, 1); palmOf(rig, 'R', _pp); _pp.y += 0.01; canAt(_pp, th, C.pour * 0.62); if (C.to) pourTo(C.to, C.pour, dt); else stream.visible = false;
            if (Math.hypot(player.w.x - S.x, player.w.z - S.z) > 45) { /* carried off: it is brought back to where it lives */ C.state = 'rest'; C.pos.copy(restW); C.th = yaw + 0.6; } }
          else { stream.visible = false; can.visible = true; can.position.set(C.pos.x, C.pos.y + 0.36, C.pos.z); can.rotation.set(0, C.th, 0); if (!shift() && C.state === 'down' && Math.hypot(player.w.x - C.pos.x, player.w.z - C.pos.z) > 30) { C.state = 'rest'; C.pos.copy(restW); } } },
        hint() { if (!player.on || me) return ''; const P = KP.P; if (C.state === 'mine') { return near() ? 'Water the ' + near().name : ''; }
          if (C.state === 'his') return P && Math.hypot(player.w.x - (toW(P.pos.x, 0, P.pos.z, _t)).x, player.w.z - _t.z) < 2.6 ? 'Ask ' + WHO.name + ' for the watering can' : '';
          return Math.hypot(player.w.x - C.pos.x, player.w.z - C.pos.z) < 1.3 && Math.abs(player.w.y - C.pos.y) < 0.5 ? 'Pick up the watering can' : ''; },
        act() { const h = live.hint(); if (!h) return false; if (C.state === 'mine') { const q = near(); me = { q, t: 0, T: 5.2 }; foot.pin = { x: player.w.x, z: player.w.z, y: player.w.y, th: Math.atan2(q.w.x - player.w.x, q.w.z - player.w.z), speed: 0, run: false }; return true; }
          if (C.state === 'his') { KP.say('Gladly, sir.'); give(); return true; } C.state = 'mine'; C.keep = 0; return true; },
        alts() { if (C.state !== 'mine' || me || !foot.active || foot.mode !== 'walk') return []; return [{ key: 'R', label: 'Put the watering can down', run: () => { const th = foot.st.th; C.pos.set(player.w.x + Math.sin(th) * 0.45, player.w.y, player.w.z + Math.cos(th) * 0.45); C.th = th + 0.5; C.state = 'down'; C.keep = 6; stream.visible = false; if (KP.P) KP.say('Thank you, sir. I will carry on.'); } }]; },
        dispose() { if (job) job.stop = true; if (me) { foot.pin = null; me = null; } KP.dispose(); for (const o of [can, stream]) { if (o.parent) o.parent.remove(o); o.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); } freeAll(G, own); }
      };
      return live;
    };
    return S;
  }

  { const c = cartSite(); if (c) sites.push(c); }
  { const c = gardenSite(); if (c) sites.push(c); }
  { const c = washSite(); if (c) sites.push(c); }
  { const c = kioskSite(); if (c) sites.push(c); }
  sites.push(parkSite());

  let scanT = 0, cur = null;
  const api = {
    sites, root,
    update(dt) { scanT -= dt; const px = player.w.x, pz = player.w.z;
      if (scanT <= 0) { scanT = 0.5; cur = null; let bd = 1e9;
        for (const s of sites) { const d = Math.hypot(px - s.x, pz - s.z); if (d < NEAR && !s.live && !s.loading && !s.failed) { s.loading = true; s.make().then((l) => { s.loading = false; s.live = l; }).catch((e) => { s.loading = false; s.failed = true; console.error(e); (window.MCW && MCW.errors || []).push('out ' + s.id + ': ' + (e && e.message || e)); }); }
          else if (d > FAR && s.live) { const l = s.live; s.live = null; l.dispose(); } if (s.live && d < bd) { bd = d; cur = s; } } }
      for (const s of sites) if (s.live) s.live.tick(dt); paperTick(dt); },
    hint() { if (!foot.active || foot.mode !== 'walk') return ''; for (const s of sites) if (s.live) { const h = s.live.hint(); if (h) return h; } return ''; },
    act() { if (!foot.active || foot.mode !== 'walk') return false; for (const s of sites) if (s.live && s.live.hint()) return !!s.live.act(); return false; },
    paper,
    alts() { const out = paperAlts(); for (const s of sites) if (s.live && s.live.alts) for (const a of s.live.alts() || []) out.push(a); return out; },
    dispose() { for (const s of sites) if (s.live) { s.live.dispose(); s.live = null; } paperEnd(); }
  };
  return api;
}
