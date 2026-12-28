/* Mind Curator World — v236: no generic city buildings (Jai: remove all these buildings).
   The lot dice remain only to place the two residential blocks (js/flats.js); every other lot
   stays clean ground — paving, lawns and parks from js/street.js. No geometry, no colliders,
   no billboard, no map labels for filler blocks. */
import * as THREE from 'three';
import { SITE } from './city.js?v=283';
import { HOMES } from './npc/days.js?v=283';


function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* every block's footprint, for whoever lays ground between them (js/street.js) */
export const cityLots = [];
/* the one lot of the first row that is not offices: where people live (js/flats.js builds it). { x, z, w, d, face } */
export let resLot = null, resLot2 = null;   /* the second: the nearest lot to the first that will take a block (js/flats.js: Curator Court) */

export function buildBlocks(env, g, mats, KERB) {
  const S = SITE;
  const R = rnd(2026), lots = [];
  const row = (fx, a0, a1, side, depthMin) => { let a = a0; while (a < a1) { const w = 22 + R() * 26, d = depthMin + R() * 14, set = 5 + R() * 4; const c = fx(a + w / 2, side * (S.A + set + d / 2)); lots.push({ x: c[0], z: c[1], w: c[2] ? d : w, d: c[2] ? w : d, dist: a, face: c[2] ? [-Math.sign(c[0]), 0] : [0, -Math.sign(c[1])] }); a += w + 5 + R() * 9; } };
  for (const s of [-1, 1]) row((a, c) => [c, a, 1], S.R_OUT + 16, 320, s, 20);
  row((a, c) => [a, c, 0], S.R_OUT + 16, 320, 1, 20); row((a, c) => [-a, c, 0], S.R_OUT + 16, 320, 1, 20);
  row((a, c) => [a, c, 0], S.R_OUT + 62, 320, -1, 22); row((a, c) => [-a, c, 0], S.R_OUT + 62, 320, -1, 22);
  for (let i = 0; i < 46; i++) { const an = R() * Math.PI * 2, rr = 360 + R() * 520, x = Math.cos(an) * rr, z = Math.sin(an) * rr; if (Math.abs(x) < 60 && z < 0 && z > -300) continue; lots.push({ x, z, w: 26 + R() * 30, d: 26 + R() * 30, dist: rr, far: 1, face: [0, 1] }); }
  const kept = [];
  for (const l of lots) { if (Math.abs(l.x) < S.A + 4 || Math.abs(l.z) < S.A + 4) continue; if (S.ALL.some(t => { if (!t.lm) return false; const sw = t.arm === 'S', ew = (sw ? t.d : t.w) / 2 + 7, ed = (sw ? t.w : t.d) / 2 + 7; return Math.abs(l.x - t.lm.x) < ew + l.w / 2 && Math.abs(l.z - t.lm.z) < ed + l.d / 2; })) continue; if (kept.some(k => Math.abs(k.x - l.x) < (k.w + l.w) / 2 + 3 && Math.abs(k.z - l.z) < (k.d + l.d) / 2 + 3)) continue; kept.push(l); }

  /* across the road from the Build building: the block of flats stands on this lot instead of an office block */
  if (HOMES) { let best = null, bd = 1e9; for (const l of kept) { if (l.far || l.w < 24 || l.d < 20) continue; const d = Math.hypot(l.x - 78, l.z - 30); if (d < bd) { bd = d; best = l; } } resLot = best; if (best) best.res = true;
    if (best) { let b2 = null; bd = 1e9; for (const l of kept) { if (l === best || l.far || l.w < 24 || l.d < 20) continue; const d = Math.hypot(l.x - best.x, l.z - best.z); if (d < bd) { bd = d; b2 = l; } } resLot2 = b2; if (b2) b2.res = true; } }

  cityLots.length = 0; for (const l of kept) cityLots.push(l);
  /* PROPER CITY (Jai 2026-12-27): normal buildings back, good facade textures.
     Canvas facades: stone/glass/brick variants, lit windows, roofs, bases. */
  const facade=(base,win,cols,rows)=>{ const c=document.createElement('canvas'); c.width=512;c.height=512;
    const x=c.getContext('2d'); x.fillStyle=base;x.fillRect(0,0,512,512);
    for(let i=0;i<500;i++){ x.fillStyle='rgba(0,0,0,'+(Math.random()*.03)+')'; x.fillRect(Math.random()*512,Math.random()*512,4,4); }
    const cw=512/cols, ch=512/rows;
    for(let r=0;r<rows;r++)for(let q=0;q<cols;q++){ const lit=false; /* v283 lit windows were baked into facade map, daynight could not dim them */
      x.fillStyle=lit?'#ffd9a0':win; x.fillRect(q*cw+7,r*ch+9,cw-14,ch-18);
      x.fillStyle='rgba(255,255,255,.14)'; x.fillRect(q*cw+7,r*ch+9,cw-14,5);
      x.strokeStyle='rgba(30,34,40,.55)'; x.strokeRect(q*cw+7,r*ch+9,cw-14,ch-18); }
    const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=env.aniso||8; return t; };
  const styles=[['#6f6656','#33424b'],['#5f6a70','#2b3c44'],['#6a5a48','#303f46'],['#756d5e','#37464e'],['#57636a','#26363e']]; /* v278 blown cream calmed */ /* v275 calm, not blown checkerboard */   /* v273: neighbour was a blown white slab */
  const facadeTex=styles.map(([b,w])=>facade(b,w,8,10)); facadeTex.forEach(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;});
  const roofMat=new THREE.MeshStandardMaterial({color:0x55585e,roughness:.96,envMapIntensity:.3});
  const baseMat=new THREE.MeshStandardMaterial({color:0x655c4e,roughness:.92,envMapIntensity:.08});
  const avoid=[[-112,-78,62,52],[-54,152,48,42],[185,165,92,68],[0,-98,55,45]];
  let built=0;
  for(const l of kept){ if(l.res) continue;
    if(avoid.some(([ax,az,aw,ad])=>Math.abs(l.x-ax)<aw+l.w/2&&Math.abs(l.z-az)<ad+l.d/2)) continue;
    const h=l.far?26+R()*46:15+R()*30, ft=facadeTex[Math.floor(R()*facadeTex.length)].clone(); ft.needsUpdate=true; ft.repeat.set(Math.max(1,l.w/24),Math.max(1,h/30)); const mat=new THREE.MeshStandardMaterial({map:ft,roughness:.94,envMapIntensity:.06});
    const b=new THREE.Mesh(new THREE.BoxGeometry(l.w,h,l.d),[mat,mat,roofMat,roofMat,mat,mat]);
    b.position.set(l.x,h/2,l.z); b.castShadow=!l.far; b.receiveShadow=true; g.add(b);
    const base=new THREE.Mesh(new THREE.BoxGeometry(l.w+1.6,3.2,l.d+1.6),baseMat);
    base.position.set(l.x,1.6,l.z); base.receiveShadow=true; g.add(base);
    const cap=new THREE.Mesh(new THREE.BoxGeometry(l.w*.42,2.4,l.d*.42),roofMat);
    cap.position.set(l.x,h+1.2,l.z); g.add(cap); built++; }
  return mats;
}
