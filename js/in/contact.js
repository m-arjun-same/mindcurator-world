/* Mind Curator World — inside Contact: the vault behind the round window. A bench along each side, built into the curve of the wall,
   a runner down the middle to the desk, a stool at the desk, plants by the door, the three ways to reach the studio on small brass plates by the benches.
   Same local metres as js/lm/contact.js. */
import * as THREE from 'three';
import { kit } from '../kit.js?v=234';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { furniture, fittings, roomMats, settle, room, note, potPlant, floorPlant } from '../inkit.js?v=234';
import { RM } from '../lm/contact.js?v=234';

export default async function ({ env, manager, M: M0 }, host) {
  const G = new THREE.Group(), seats = [], PI = Math.PI, C = (window.MC || {}).CONFIG || {};
  /* the runner: a flat-woven wool strip, a darker border and a fine stripe, drawn here */
  const weave = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#5b4032'; g.fillRect(0, 0, 256, 1024);
    /* a flat weave: fine flecks, no ruled lines (ruled lines showed as bands along the runner) */
    for (let i = 0; i < 9000; i++) { g.fillStyle = i % 2 ? 'rgba(255,230,200,0.05)' : 'rgba(0,0,0,0.07)'; g.fillRect((i * 193) % 256, (i * 419) % 1024, 2, 1 + (i % 3)); }
    g.fillStyle = '#33221a'; g.fillRect(0, 0, 22, 1024); g.fillRect(234, 0, 22, 1024); g.fillRect(0, 0, 256, 20); g.fillRect(0, 1004, 256, 20); g.fillStyle = '#b08d5a'; for (const x of [30, 223]) g.fillRect(x, 26, 4, 972); g.fillRect(30, 26, 196, 4); g.fillRect(30, 994, 196, 4);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = env.aniso || 4; return t; })();
  const { M, own, mk } = roomMats(M0, ({ std, tint }) => ({
    oakW: (() => { const m = tint(M0.oak, 0xcdbfa8, 0.3); m.emissive = new THREE.Color(0xffe2c0); m.emissiveMap = m.map; m.emissiveIntensity = 0.3; return m; })(),
    brass: std({ color: 0xa3854f, metalness: 1, roughness: 0.3 }), cush: std({ color: 0x7c4f33, roughness: 0.62, emissive: 0x2a160b, emissiveIntensity: 0.35 }), cushB: std({ color: 0x8c5b3b, roughness: 0.66, emissive: 0x2a160b, emissiveIntensity: 0.35 }),
    run: std({ map: weave, roughness: 1, emissive: 0xffffff, emissiveMap: weave, emissiveIntensity: 0.22 }), pot: std({ color: 0xd8cfbf, roughness: 0.6, emissive: 0x3a3024, emissiveIntensity: 0.4 }),
    plant: std({ color: 0x3d6b35, roughness: 0.5, emissive: 0x16260f, emissiveIntensity: 0.5 }), plant2: std({ color: 0x66943f, roughness: 0.5, emissive: 0x1c2e12, emissiveIntensity: 0.5 }), accent: std({ color: 0xff6a00, roughness: 0.4, emissive: 0xa04000, emissiveIntensity: 0.5 }), cream: std({ color: 0xe9e2d2, roughness: 0.6, emissive: 0xffe6c4, emissiveIntensity: 0.25 }) }));
  const K = kit(M), L = fittings(env, K, G, mk), F = furniture(K, seats, { fabric: 'cush', base: 'brass', wood: 'oakW', leg: 'brass', hide: 'cush' });
  const ox = RM.OX, y = RM.Y, za = 0.15, zb = 2.75, zc = (za + zb) / 2, l = zb - za, rb = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r);
  own.push(weave);

  /* the two benches: an oak seat on a solid oak front that meets the curve of the wall; three leather seat pads and three back
     pads leaning on the plaster, a brass foot rail */
  for (const s of [-1, 1]) { const x = ox + s * 1.42;
    K.box('oakW', 0.66, 0.06, l, x, y + 0.4, zc, 'z'); K.box('oakW', 0.04, 0.38, l, x - s * 0.31, y + 0.19, zc, 'z'); K.box('brass', 0.03, 0.03, l, x - s * 0.35, y + 0.06, zc);
    for (let i = 0; i < 3; i++) { const z = za + (i + 0.5) * l / 3, w = l / 3 - 0.03;
      { const g = rb(0.56, 0.09, w, 0.04); g.translate(x - s * 0.01, y + 0.475, z); K.add('cush', g); }
      { const g = rb(0.13, 0.44, w, 0.055); g.rotateZ(s * 0.36); g.translate(x + s * 0.36, y + 0.76, z); K.add('cushB', g); }
      seats.push([x - s * 0.07, y, z, -s * PI / 2]); } }
  { const g = new THREE.PlaneGeometry(1.2, 4.4); g.rotateX(-PI / 2); g.translate(ox, y + 0.012, 0.9); K.add('run', g); }
  F.stool(ox, y, RM.DZ + 0.75, PI);
  /* a plant in a pale pot either side of the door, a smaller one where each bench ends */
  for (const s of [-1, 1]) { /* (the two floor plants by the way in are gone: plants are few, and never in the walking line) */ K.cyl('pot', 0.07, 0.055, 0.12, ox + s * 1.62, y + 0.49, za + 0.02, 14); potPlant(K, ox + s * 1.62, y + 0.555, za + 0.02, 0.2, s > 0 ? 5 : 11, 13); }
  /* on the desk: a brass lamp, a card stand, a bell */
  { const dx = ox + 0.74, dy = 1.14, dz = RM.DZ + 0.08; K.cyl('brass', 0.07, 0.07, 0.012, dx, dy + 0.006, dz, 18); K.cyl('brass', 0.008, 0.008, 0.3, dx, dy + 0.16, dz, 8); K.cyl('cream', 0.05, 0.1, 0.12, dx, dy + 0.36, dz, 20); K.cyl('lamp', 0.045, 0.045, 0.004, dx, dy + 0.298, dz, 14);
    K.box('brass', 0.12, 0.012, 0.05, ox - 0.42, dy + 0.006, dz + 0.12); { const g = new THREE.BoxGeometry(0.1, 0.07, 0.004); g.rotateX(-0.3); g.translate(ox - 0.42, dy + 0.045, dz + 0.12); K.add('cream', g); }
    { const g = new THREE.SphereGeometry(0.035, 16, 8, 0, PI * 2, 0, PI / 2); g.translate(ox + 0.02, dy, dz + 0.16); K.add('brass', g); } K.cyl('brass', 0.006, 0.006, 0.014, ox + 0.02, dy + 0.04, dz + 0.16, 8); }
  /* light on the floor: under the pendant, and a little under each wall light */
  L.pool(ox, y + 0.03, 0.9, 2.3, 2.6); for (const z of RM.LZ) for (const s of [-1, 1]) L.pool(ox + s * 1.42, y + 0.53, z, 0.7, 0.9);
  /* by each bench, at eye level when seated: one way to reach the studio */
  const ways = [['WhatsApp', C.PHONE_LABEL], ['Email', C.EMAIL], ['Instagram', C.INSTAGRAM ? '@' + C.INSTAGRAM : '']].filter((w) => w[1]);
  ways.forEach(([k, v], i) => { const s = i % 2 ? 1 : -1, z = i === 2 ? 2.35 : 1.3, r = Math.sqrt(RM.IR * RM.IR - Math.pow(1.5 - RM.OY, 2)) - 0.06;
    L.framed(note(env, 1.3, 0.5, { tone: 'contact', k, t: [v], ts: String(v).length > 20 ? 5.2 : 8, glow: 0.8 }), 1.3, 0.5, ox + s * r, 1.5, z, -s * PI / 2, 'brass'); });

  /* v220: Sample D start-here totem by the desk, cove ring, desk accent rule */
  K.cyl('brass', 0.035, 0.045, 0.95, ox - 1.62, y + 0.48, RM.DZ, 12);
  K.cyl('brass', 0.16, 0.18, 0.03, ox - 1.62, y + 0.015, RM.DZ, 20);
  L.framed(note(env, 0.82, 1.08, { tone: 'contact', k: 'Start here', t: ['Talk to us', 'today'], ts: 9, list: ['WhatsApp', 'Email', 'Instagram'], ls: 7, glow: 0.85 }),
    0.82, 1.08, ox - 1.62, 1.52, RM.DZ, 0.32, 'brass');
  K.box('accent', 1.9, 0.035, 0.02, ox, 0.96, RM.DZ + 0.315);
  { const g = new THREE.TorusGeometry(1.05, 0.02, 8, 64); g.rotateX(PI / 2); g.translate(ox, 3.86, 0.9); K.add('lamp', g); }
  settle(K, G, /^(lamp|rug|rugL|shade|lit|run|accent)$/);
  return room(G, seats, own, L);
}
