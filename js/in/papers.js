/* Mind Curator World — inside Papers: through the glass door between two slabs, a short bronze passage, and one long room.
   On the back wall the four documents, each on its own upright of pale stone that steps down in height like the slabs outside,
   a ledge of paper under each; benches to read them from; at one end the two ways to work, at the other a table with the list.
   Same local metres as js/lm/papers.js. */
import * as THREE from 'three';
import { kit } from '../kit.js?v=229';
import { furniture, fittings, roomMats, settle, room, note, cloth } from '../inkit.js?v=229';
import { RM } from '../lm/papers.js?v=229';

export default async function ({ env, manager, M: M0 }, host) {
  const G = new THREE.Group(), seats = [], PI = Math.PI, MC = window.MC || {}, DOCS = MC.DOCS || [], DT = MC.DOCTEXT || [], STEPS = MC.STEPS || [];
  const { M, own, mk } = roomMats(M0, ({ std, tint }) => ({
    trI: tint(M0.limestone, 0xe9dcc2, 0.4), brz: std({ color: 0x86693f, metalness: 0.85, roughness: 0.46 }), oakI: tint(M0.oak, 0x9aa2a4, 0.3), wool: cloth(std({ color: 0xb9b2a4, roughness: 0.98 })), lit: M0.lit }));
  const K = kit(M), L = fittings(env, K, G, mk);
  const F = furniture(K, seats, { fabric: 'wool', base: 'steel', wood: 'oakI', leg: 'steel', hide: 'hide' });
  const y = RM.Y, zb = RM.z0, HS = [4.6, 4.2, 3.8, 3.4], XS = [-6.9, -2.9, 1.5, 5.6];

  /* ---------- the four documents ---------- */
  DOCS.slice(0, 4).forEach((d, i) => { const x = XS[i], h = HS[i], st = STEPS.find((s) => s.slug === d.step) || {};
    K.box('trI', 2.3, h, 0.14, x, y + h / 2, zb + 0.07); K.box('brz', 2.36, 0.05, 0.18, x, y + h + 0.025, zb + 0.09); K.box('brz', 0.04, h, 0.16, x - 1.17, y + h / 2, zb + 0.08);
    const nm = String(d.name).split(/ \/ | & /);
    L.framed(note(env, 1.7, 2.2, { tone: 'papers', k: 'Document ' + d.n + ' of ' + DOCS.length, t: nm.map((t, j) => j < nm.length - 1 ? t + (d.name.indexOf(' & ') > 0 ? ' &' : ' /') : t), ts: nm.join('').length > 30 ? 8.5 : 10.5, body: DT[i], bs: 6.2, list: st.name ? ['Step: ' + st.name] : [], ls: 6 }), 1.7, 2.2, x, y + 1.95, zb + 0.175, 0, 'brz');
    K.box('brz', 1.7, 0.04, 0.34, x, y + 0.62, zb + 0.31); L.books(x - 0.4, y + 0.64, zb + 0.31, 4, i + 2); L.books(x + 0.35, y + 0.64, zb + 0.31, 2, i + 5);
    L.spot(x - 0.5, RM.C, zb + 1.3); L.spot(x + 0.5, RM.C, zb + 1.3); L.wash(x, y + 2.0, zb + 0.25, 2.6, 3.4, 0); });   /* wash clear of the panel face (zb + 0.22): at zb + 0.2 it sat between frame and screen and shimmered */
  K.box('lit', RM.x1 - RM.x0 - 0.6, 0.02, 0.05, (RM.x0 + RM.x1) / 2, y + 0.05, zb + 0.03);

  /* ---------- benches to read them from, either side of the way in ---------- */
  for (const x of [-6.2, 4.4]) { K.box('rugL', 4.6, 0.014, 1.5, x, y + 0.01, -1.35); F.bench(x, y, RM.z1 - 0.42, 3.2, PI); L.pool(x, y + 0.3, -1.6, 4.4, 2.0); }

  /* ---------- left end: the two ways to work ---------- */
  { const P = MC.PATHS || []; L.framed(note(env, 2.1, 2.6, { tone: 'papers', k: 'Two ways to work', t: P.map((p) => p.name), ts: 11, body: P.map((p) => p.name + '. ' + p.text), bs: 5.2 }), 2.1, 2.6, RM.x0 + 0.035, y + 1.9, (RM.z0 + RM.z1) / 2, PI / 2, 'brz'); L.wash(RM.x0 + 0.12, y + 2.0, (RM.z0 + RM.z1) / 2, 2.8, 3.4, PI / 2); }

  /* ---------- right end: a table with the list, a chair ---------- */
  { const x = RM.x1 - 0.75, zc = (RM.z0 + RM.z1) / 2; F.table(x, y, zc, 0.9, 1.8); F.seat(x - 0.85, y, zc, PI / 2); F.seat(x - 0.85, y, zc + 0.68, PI / 2);   /* (a second seat beside the first: for whoever he gives a desk here) */ L.books(x, y + 0.75, zc - 0.4, 4, 3); L.books(x + 0.05, y + 0.75, zc + 0.35, 2, 8); L.pendant(x, RM.C, zc, 2.6, 0.2);
    L.framed(note(env, 1.9, 2.2, { tone: 'papers', k: 'The paperwork', t: ['Four', 'documents.'], ts: 14, list: DOCS.map((d) => d.n + '  ' + d.name), ls: 4.6 }), 1.9, 2.2, RM.x1 - 0.035, y + 2.9, zc, -PI / 2, 'brz'); }

  /* ---------- the passage: a line of light at the foot of each wall ---------- */
  for (const x of [RM.px0 + 0.03, RM.px1 - 0.03]) K.box('lit', 0.02, 0.03, RM.GZ - RM.z1 - 0.3, x, y + 0.08, (RM.GZ + RM.z1) / 2);

  settle(K, G, /^(lamp|rug|rugL|shade|lit)$/);
  return room(G, seats, own, L);
}
