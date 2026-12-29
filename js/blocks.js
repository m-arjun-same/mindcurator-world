/* Mind Curator World — the surrounding city. Every block is real geometry in scanned materials:
   glass set behind fins or between precast bands, concrete columns on the pavement, canopies, roof plant. */
import * as THREE from 'three';
import { merge } from './env.js?v=225plana2';
import { SITE } from './city.js?v=225plana2';
import { boxM } from './kit.js?v=225plana2';
import { solids } from './solids.js?v=225plana2';
import { ledScreen } from './led.js?v=225plana2';
import { HOMES } from './npc/days.js?v=225plana2';
import { inNatureZone } from './nature-logic.js?v=225plana2';
import { PLAN, planRoadSD, plotHalf } from './plan-a-logic.js?v=225plana2';


function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* every block's footprint, for whoever lays ground between them (js/street.js) */
export const cityLots = [];
/* the one lot of the first row that is not offices: where people live (js/flats.js builds it). { x, z, w, d, face } */
export let resLot = null, resLot2 = null;   /* the second: the nearest lot to the first that will take a block (js/flats.js: Curator Court) */

export function buildBlocks(env, g, mats, KERB) {
  const S = SITE;
  /* the glass of the blocks is not one even sheet: behind it tenants have drawn blinds to different heights, some floors are
     tinted a little differently, some panes are darker where a room stands empty. One small picture per glass, eight panes by
     eight storeys, which sets the tint of each pane and makes the blinds pale and matt behind the glass; the block's own copy of
     the material, so the landmarks' glass stays as it is. */
  const facade = (m, bay, fl, seed) => { const NP = 8, PW = 32, PH = 64, mk = () => { const c = document.createElement('canvas'); c.width = NP * PW; c.height = NP * PH; return c; }, ca = mk(), cm = mk(), ga = ca.getContext('2d'), gm = cm.getContext('2d'), Q = rnd(seed);
    gm.fillStyle = '#fff'; gm.fillRect(0, 0, cm.width, cm.height);
    for (let f = 0; f < NP; f++) { const fb = 0.04 + Math.pow(Q(), 2) * 0.5, ft = 214 + Math.round(Q() * 41), hue = Q();
      for (let b = 0; b < NP; b++) { const x = b * PW, y = f * PH, t = Math.max(150, ft - Math.round(Q() * 26) - (Q() < 0.12 ? 46 : 0));
        ga.fillStyle = 'rgb(' + Math.round(t * (hue < 0.3 ? 0.95 : 1)) + ',' + t + ',' + Math.round(t * (hue > 0.7 ? 0.94 : 1)) + ')'; ga.fillRect(x, y, PW, PH);
        if (Q() < fb) { const h = Math.round(PH * (0.25 + Q() * 0.7)), w = 196 + Math.round(Q() * 40); ga.fillStyle = 'rgb(' + w + ',' + (w - 4) + ',' + (w - 14) + ')'; ga.fillRect(x + 1, y, PW - 2, h);
          ga.fillStyle = 'rgba(70,66,58,0.28)'; for (let k = 3; k < h; k += 4) ga.fillRect(x + 1, y + k, PW - 2, 1); gm.fillStyle = '#000030'; gm.fillRect(x + 1, y, PW - 2, h); } } }
    const k = m.clone(), ta = env.canvasTex(ca, true, 1 / (NP * bay), 1 / (NP * fl)), tm = env.canvasTex(cm, false, 1 / (NP * bay), 1 / (NP * fl));
    k.map = ta; k.metalnessMap = tm; k.userData = Object.assign({}, m.userData); return k; };
  const M = Object.assign({}, mats, { glassA: facade(mats.glassA, 1.5, 3.9, 11), glassB: facade(mats.glassB, 1.8, 3.6, 12), glassC: facade(mats.glassC, 1.35, 4.1, 13), glassD: facade(mats.glassD, 3, 3.6, 14) });
  const P = {}; let skip = false; const box = (k, w, h, d, x, y, z) => { if (skip) return; const b = boxM(w, h, d); b.translate(x, y, z); (P[k] || (P[k] = [])).push(b); };
  /* walk the outline of a w x d rectangle; cb(dx, dz, alongX) */
  const perim = (w, d, step, cb) => {
    const nx = Math.max(1, Math.round(w / step)), nz = Math.max(1, Math.round(d / step));
    for (let i = 0; i <= nx; i++) { cb(-w / 2 + i * w / nx, d / 2, true); cb(-w / 2 + i * w / nx, -d / 2, true); }
    for (let i = 1; i < nz; i++) { cb(w / 2, -d / 2 + i * d / nz, false); cb(-w / 2, -d / 2 + i * d / nz, false); }
  };

  const R = rnd(2026), lots = [];
  /* Plan A backdrop: inland rows only — behind the west plots, between the
     boulevards (low), south of Build Street, and a far inland scatter.
     Never in the sea/beach (east/north water, v225), never on a road/plot. */
  const rowZ = (x, z0, z1, face) => { let z = z0; while (z < z1) { const w = 22 + R() * 18, d = 24 + R() * 22;
    lots.push({ x, z: z + d / 2, w, d, dist: Math.abs(z), face }); z += d + 8 + R() * 10; } };
  const rowX = (z, x0, x1, face) => { let x = x0; while (x < x1) { const w = 24 + R() * 22, d = 22 + R() * 16;
    lots.push({ x: x + w / 2, z, w, d, dist: Math.abs(x), face }); x += w + 8 + R() * 10; } };
  rowZ(-128, -185, 165, [1, 0]);            /* behind west landmark plots */
  rowZ(-185, -185, -60, [1, 0]); rowZ(-185, 62, 185, [1, 0]);  /* west, clear of park/home */
  rowZ(7.5, -150, -58, [-1, 0]); rowZ(7.5, -22, 52, [1, 0]); rowZ(7.5, 88, 162, [-1, 0]); /* between boulevards */
  rowX(222, -190, 150, [0, -1]);           /* south of Build Street */
  rowX(-228, -190, 40, [0, 1]);            /* north inland */
  for (let i = 0; i < 40; i++) { const an = R() * Math.PI * 2, rr = 340 + R() * 480, x = Math.cos(an) * rr - 60, z = Math.sin(an) * rr;
    if (x > 170 || z < -260) continue;     /* not sea/beach */
    if (inNatureZone(x, z, 26)) continue;
    lots.push({ x, z, w: 26 + R() * 30, d: 26 + R() * 30, dist: rr, far: 1, face: [0, 1] }); }
  const clearLot = (l) => {
    if (l.z - l.d / 2 < -282 || l.x + l.w / 2 > 175) return false;   /* sea/beach guard */
    for (const [cx, cz] of [[l.x, l.z], [l.x - l.w / 2, l.z - l.d / 2], [l.x + l.w / 2, l.z - l.d / 2], [l.x - l.w / 2, l.z + l.d / 2], [l.x + l.w / 2, l.z + l.d / 2]])
      if (planRoadSD(cx, cz) < 6) return false;
    if (S.ALL.some((s) => { const h = plotHalf(s); return Math.abs(l.x - s.lm.x) < h.hx + 8 + l.w / 2 && Math.abs(l.z - s.lm.z) < h.hz + 8 + l.d / 2; })) return false;
    if (Math.abs(l.x - PLAN.home.x) < 26 + l.w / 2 && Math.abs(l.z - PLAN.home.z) < 22 + l.d / 2) return false;
    if (l.x + l.w / 2 > PLAN.park.x0 - 6 && l.x - l.w / 2 < PLAN.park.x1 + 6 && l.z + l.d / 2 > PLAN.park.z0 - 6 && l.z - l.d / 2 < PLAN.park.z1 + 6) return false;
    if (Math.hypot(l.x - PLAN.pad.x, l.z - PLAN.pad.z) < 30 + Math.max(l.w, l.d) / 2) return false;
    return true;
  };
  const kept = [];
  for (const l of lots) { if (!clearLot(l)) continue;
    if (kept.some(k => Math.abs(k.x - l.x) < (k.w + l.w) / 2 + 3 && Math.abs(k.z - l.z) < (k.d + l.d) / 2 + 3)) continue; kept.push(l); }
  /* flats: south of Build Street, facing north across to Build; second beside it */
  if (HOMES) {
    const mkRes = (x) => ({ x, z: 214, w: 30, d: 24, dist: 214, face: [0, -1], res: true });
    resLot = mkRes(-128); resLot2 = mkRes(-82);
    for (const r of [resLot, resLot2]) { for (let i = kept.length - 1; i >= 0; i--) { const k = kept[i];
      if (Math.abs(k.x - r.x) < (k.w + r.w) / 2 + 4 && Math.abs(k.z - r.z) < (k.d + r.d) / 2 + 4) kept.splice(i, 1); } kept.push(r); }
  }
  cityLots.length = 0; for (const l of kept) cityLots.push(l);

  /* the one city billboard: an LED wall on a backdrop tower, face turned to the boulevard */
  const billboard = () => { if (!bill) return; const b = bill, ax = Math.abs(b.x) > Math.abs(b.z), fw = Math.min(16, (ax ? b.d : b.w) - 3), led = ledScreen(env, { name: 'boulevard', w: fw, h: fw * 9 / 16, src: 'assets/video/stoneforge-construction.mp4', range: 48, bezel: 0.3 });
    led.position.set(ax ? b.x - Math.sign(b.x) * (b.w / 2 + 0.75) : b.x, b.yb + Math.min(b.H - fw * 0.3 - 1.5, 13), ax ? b.z : b.z - Math.sign(b.z) * (b.d / 2 + 0.75)); led.rotation.y = ax ? -Math.sign(b.x) * Math.PI / 2 : (b.z > 0 ? Math.PI : 0); g.add(led); };
  const BH = 5.4;
  let bill = null;
  kept.forEach((l, n) => {
    skip = !!l.res;   /* (the dice are still thrown for it, so every other block stays as it was) */
    let t = Math.floor(R() * 6); const x = l.x, z = l.z, y0 = KERB, yb = y0 + BH;
    let floors = l.mid ? l.mid : l.far ? 14 + Math.floor(R() * 22) : Math.max(4, Math.round(4 + (l.dist / 320) * 9 + R() * 5));
    if (t === 3 && (l.far || floors > 8)) t = 0;
    /* nothing dark and nothing tall stands right behind a landmark: its own outline is what the street should show */
    const dLm = S.ALL.reduce((m, s) => s.lm ? Math.min(m, Math.hypot(x - s.lm.x, z - s.lm.z)) : m, 1e9);
    if (dLm < 170 && t === 5) t = 1; if (x > -25 && x < 45) floors = Math.min(floors, 6); /* between-boulevard blocks stay low */ if (l.mid && dLm < 112) floors = Math.min(floors, 5 + (n % 3)); else if (l.mid && dLm < 140) floors = Math.min(floors, 9 + (n % 3));
    const fh = [3.9, 3.6, 4.1, 3.6, 3.6, 3.8][t], bay = [1.5, 5.4, 1.35, 0.55, 2.7, 7.6][t];
    const w = Math.round(l.w / 2.7) * 2.7, d = Math.round(l.d / 2.7) * 2.7, H = floors * fh, top = yb + H, near = !l.far;
    if ((near || l.mid) && !skip) solids.box(x, z, w / 2 - 0.2, d / 2 - 0.2);
    /* the blocks behind stand on their own kerbed pavement, so what lies between them reads as streets */
    if (l.mid) { box('paving', w + 9, 0.1, d + 9, x, y0 + 0.05, z); box('granite', w + 9.5, 0.08, d + 9.5, x, y0 + 0.03, z); }
    const fine = l.row && !(env.q && env.q.tier === 0);
    if (near && !skip && x > -20 && x < 40 && H > 16 && (!bill || H > bill.H)) bill = { x, z, w, d, H, yb };

    /* street level: a recessed glass lobby behind columns, a canopy over the door */
    const colK = t === 5 ? 'dark' : t === 4 ? 'tiles' : t === 0 || t === 2 ? 'granite' : 'wall';
    box('lobby', w - 2.6, BH, d - 2.6, x, y0 + BH / 2, z);
    if (near) {
      perim(w - 0.9, d - 0.9, 5.4, (dx, dz) => box(colK, 0.8, BH, 0.8, x + dx, y0 + BH / 2, z + dz));
      perim(w - 2.6, d - 2.6, 2.7, (dx, dz, ax) => box('dark', ax ? 0.07 : 0.14, BH, ax ? 0.14 : 0.07, x + dx, y0 + BH / 2, z + dz));
      box('dark', w - 2.5, 0.12, d - 2.5, x, y0 + 3.2, z);
      const fx = l.face[0], fz = l.face[1], cw = 8.1;
      box('dark', fx ? 3.4 : cw, 0.22, fx ? cw : 3.4, x + fx * (w / 2 + 0.6), y0 + 3.5, z + fz * (d / 2 + 0.6));
      box('granite', fx ? 2.2 : cw, 0.04, fx ? cw : 2.2, x + fx * (w / 2 + 0.4), y0 + 0.02, z + fz * (d / 2 + 0.4));
    } else { box(colK, w, 1, d, x, y0 + BH - 0.5, z); if (fine) { perim(w - 0.9, d - 0.9, 5.4, (dx, dz) => box(colK, 0.8, BH, 0.8, x + dx, y0 + BH / 2, z + dz)); box('dark', w - 2.5, 0.12, d - 2.5, x, y0 + 3.2, z); } }

    if (t === 0 || t === 2) {
      /* curtain wall: glass, slab edges, fins standing proud of the glass */
      const gk = t === 0 ? 'glassA' : 'glassC', fk = t === 0 ? 'alu' : 'dark', fd = t === 0 ? 0.42 : 0.2;
      box(gk, w, H, d, x, yb + H / 2, z);
      for (let f = 0; f <= floors; f++) box('dark', w + 0.14, f === 0 ? 0.7 : 0.26, d + 0.14, x, yb + f * fh, z);
      if (near || fine) perim(w, d, near ? bay : bay * 3, (dx, dz, ax) => { const o = fd / 2 + 0.04; box(fk, ax ? 0.07 : fd, H, ax ? fd : 0.07, x + dx + (ax ? 0 : Math.sign(dx) * o), yb + H / 2, z + dz + (ax ? Math.sign(dz) * o : 0)); });
      box('dark', w + 0.3, 1.1, d + 0.3, x, top + 0.55, z);
    } else if (t === 3) {
      /* timber screen: boards on edge in front of the glass, concrete floor plates running through */
      box('glassD', w - 1.2, H, d - 1.2, x, yb + H / 2, z);
      for (let f = 0; f <= floors; f++) box('wall', w, 0.36, d, x, yb + f * fh + (f === floors ? 0 : 0.18), z);
      perim(w - 0.36, d - 0.36, bay, (dx, dz, ax) => box('timber', ax ? 0.09 : 0.3, H, ax ? 0.3 : 0.09, x + dx, yb + H / 2, z + dz));
    } else {
      /* solid bands and piers with the glazing set back between them */
      const k = t === 1 ? 'panels' : t === 4 ? 'tiles' : 'plate', gk = t === 5 ? 'glassC' : 'glassB', band = t === 5 ? 1.0 : 1.35, pier = t === 4 ? 1.2 : t === 5 ? 0.5 : 0.8;
      box(gk, w - 0.8, H, d - 0.8, x, yb + H / 2, z);
      for (let f = 0; f <= floors; f++) { const bh = f === floors ? 1.5 : band; box(k, w, bh, d, x, yb + f * fh + bh / 2 - (f === 0 ? 0.25 : 0), z); }
      if (near || fine) perim(w - pier, d - pier, near ? bay : Math.max(bay, 5.4), (dx, dz) => box(k, pier, H, pier, x + dx, yb + H / 2, z + dz));
      else for (const [px, pz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(k, 2.7, H, 2.7, x + px * (w / 2 - 1.35), yb + H / 2, z + pz * (d / 2 - 1.35));
      if (near && t === 5) perim(w - 0.8, d - 0.8, 1.9, (dx, dz, ax) => box('dark', ax ? 0.06 : 0.12, H, ax ? 0.12 : 0.06, x + dx, yb + H / 2, z + dz));
    }
    /* roof: plant behind a louvred screen */
    if (near) { const pw = Math.min(w - 5, 6 + R() * 8), pd = Math.min(d - 5, 5 + R() * 5); box('plate', pw, 2.8, pd, x + (R() - 0.5) * (w - pw - 3), top + 1.4 + (t === 0 || t === 2 ? 1.1 : 1.5), z + (R() - 0.5) * (d - pd - 3)); }
    else if (R() < 0.5) box(t === 0 || t === 2 ? 'dark' : 'wall', w * 0.5, 6 + R() * 8, d * 0.5, x, top + 4, z);
  });
  skip = false; billboard();

  for (const k in P) { if (!P[k].length) continue; const m = new THREE.Mesh(merge(P[k]), M[k]); m.castShadow = k !== 'lobby'; m.receiveShadow = true; g.add(m); }
  return mats;
}
