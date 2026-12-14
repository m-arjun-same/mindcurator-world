/* Mind Curator World — the Client: a fully coded character, no model file.
   Adapted from Slop New York's coded main character / pedestrians
   (mrdoob/slop-newyork, MIT, credited in README): procedural body, clothing,
   face and hair on a joint hierarchy, walk/run from footstep phase, and
   sit/drive/ride/wave poses all in code — so he walks, drives the car and
   taxi, rides the cycle and motorcycle and flies the helicopter under the
   same controller as the CEO. Replaces the skater rig (retired v203). */
import * as THREE from 'three';
import { gait, stridePhase, clamp01 } from './coded-logic.js?v=204';

export async function createCodedClient(env) {
  const std = (color, rough = 0.85) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, envMapIntensity: 0.55 });
  const skin = std(0xc98e64, 0.65), hairM = std(0x241a12, 0.9), shirt = std(0x0f766e, 0.9),
    jacket = std(0x134e4a, 0.92), trousers = std(0x2b3440, 0.95), shoes = std(0xf2f0ea, 0.7),
    accent = std(0xff7d1f, 0.8), dark = std(0x14161a, 0.6);
  const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 14);
  const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

  const group = new THREE.Group();
  const hips = joint(group, 0, 0.96, 0);
  const pelvis = mesh(cap(0.145, 0.1), trousers, hips, 0, 0.0, 0); pelvis.rotation.z = Math.PI / 2; pelvis.scale.set(1, 1, 0.78);
  const spine = joint(hips, 0, 0.1, 0);
  const torso = mesh(cap(0.165, 0.34), jacket, spine, 0, 0.24, 0); torso.scale.set(1.14, 1, 0.74);
  const chest = mesh(cap(0.13, 0.2), shirt, spine, 0, 0.26, 0.055); chest.scale.set(0.82, 1, 0.62);
  const stripe = mesh(new THREE.BoxGeometry(0.3, 0.045, 0.02), accent, spine, 0, 0.08, 0.125);
  const neck = mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.1, 12), skin, spine, 0, 0.52, 0);
  const headG = joint(spine, 0, 0.56, 0);
  const head = mesh(new THREE.SphereGeometry(0.108, 28, 22), skin, headG, 0, 0.1, 0); head.scale.set(0.9, 1.1, 0.96);
  const hair = mesh(new THREE.SphereGeometry(0.114, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), hairM, headG, 0, 0.115, -0.014);
  hair.scale.set(0.94, 1.05, 1.0); hair.rotation.x = -0.18;
  for (const sx of [-1, 1]) mesh(new THREE.SphereGeometry(0.013, 10, 8), dark, headG, sx * 0.038, 0.11, 0.098);
  mesh(new THREE.SphereGeometry(0.016, 10, 8), skin, headG, 0, 0.07, 0.104);
  const smile = mesh(new THREE.TorusGeometry(0.032, 0.006, 8, 16, Math.PI), dark, headG, 0, 0.038, 0.096);
  smile.rotation.z = Math.PI; smile.rotation.x = 0.25;

  const limb = (parent, x, y, upperLen, upperR, upperMat, lowerLen, lowerR, lowerMat, end) => {
    const j = joint(parent, x, y, 0);
    mesh(cap(upperR, upperLen), upperMat, j, 0, -upperLen / 2 - upperR * 0.5, 0);
    const mid = joint(j, 0, -upperLen - upperR, 0);
    mesh(cap(lowerR, lowerLen), lowerMat, mid, 0, -lowerLen / 2 - lowerR * 0.5, 0);
    const tip = joint(mid, 0, -lowerLen - lowerR, 0);
    if (end) end(tip);
    return { j, mid, tip };
  };
  const armL = limb(spine, -0.215, 0.44, 0.24, 0.052, jacket, 0.22, 0.044, skin,
    (t) => mesh(new THREE.SphereGeometry(0.05, 14, 12), skin, t, 0, -0.04, 0));
  const armR = limb(spine, 0.215, 0.44, 0.24, 0.052, jacket, 0.22, 0.044, skin,
    (t) => mesh(new THREE.SphereGeometry(0.05, 14, 12), skin, t, 0, -0.04, 0));
  const legL = limb(hips, -0.1, -0.04, 0.36, 0.072, trousers, 0.36, 0.055, trousers,
    (t) => { const f = mesh(new THREE.BoxGeometry(0.09, 0.055, 0.24), shoes, t, 0, -0.045, 0.055); f.geometry.translate(0, 0, 0); });
  const legR = limb(hips, 0.1, -0.04, 0.36, 0.072, trousers, 0.36, 0.055, trousers,
    (t) => mesh(new THREE.BoxGeometry(0.09, 0.055, 0.24), shoes, t, 0, -0.045, 0.055));

  let phase = 0, sitK = 0, driveK = 0, act = null, actT = 0, clock = 0;
  const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  const DUR = { wave: 1.6, door: 0.7, board: 1.1, alight: 1.1, sit: 0.8, stand: 0.8, handshake: 1.4 };
  function update(dt, s = {}) {
    clock += dt;
    const speed = Math.abs(s.speed || 0);
    const runK = clamp01((speed - 2.2) / 2.2);
    const moveK = clamp01(speed / 1.2);
    phase += stridePhase(speed, dt) * (1 + runK * 0.35);
    sitK = damp(sitK, (s.seated || s.seat) ? 1 : 0, 7, dt);
    driveK = damp(driveK, s.seat === 'drive' || s.car > 0.4 ? 1 : 0, 7, dt);
    const g = gait(phase, runK), idle = 1 - moveK;
    const breathe = Math.sin(clock * 1.7) * 0.012 * idle;
    /* hips: standing 0.96; seated lower and 0.5 m behind the pin, matching the
       controller's seat geometry (chairs, car seat, saddle) */
    hips.position.y = 0.96 - 0.44 * sitK + g.bob * moveK * (1 - sitK);
    hips.position.z = -0.5 * sitK;
    spine.rotation.x = (g.lean * moveK + breathe) * (1 - sitK) + 0.1 * sitK;
    spine.rotation.y = Math.sin(phase) * 0.07 * moveK * (1 - sitK);
    headG.rotation.x = -0.05 * moveK + Math.sin(clock * 0.6) * 0.03 * idle;
    headG.rotation.y = Math.sin(clock * 0.45) * 0.14 * idle * (1 - sitK);
    /* legs: gait, or seated (thighs forward, shins down, slight spread to ride) */
    const spread = 0.1 + 0.1 * sitK;
    legL.j.rotation.set(g.thighL * moveK * (1 - sitK) - 1.48 * sitK, 0, spread * sitK + 0.02);
    legR.j.rotation.set(g.thighR * moveK * (1 - sitK) - 1.48 * sitK, 0, -spread * sitK - 0.02);
    legL.mid.rotation.x = (g.kneeL * moveK + 0.05) * (1 - sitK) + 1.42 * sitK;
    legR.mid.rotation.x = (g.kneeR * moveK + 0.05) * (1 - sitK) + 1.42 * sitK;
    legL.tip.rotation.x = -0.1 * moveK * (1 - sitK) - 0.06 * sitK;
    legR.tip.rotation.x = -0.1 * moveK * (1 - sitK) - 0.06 * sitK;
    /* arms: counter-swing walking; forward to wheel/handlebar seated */
    const reach = Math.max(driveK, sitK * 0.75);
    armL.j.rotation.set(g.armL * moveK * (1 - sitK) - 0.95 * reach + breathe, 0, 0.1 + 0.12 * reach);
    armR.j.rotation.set(g.armR * moveK * (1 - sitK) - 0.95 * reach - breathe, 0, -0.1 - 0.12 * reach);
    armL.mid.rotation.x = -0.35 - 0.5 * runK * moveK - 0.45 * reach;
    armR.mid.rotation.x = -0.35 - 0.5 * runK * moveK - 0.45 * reach;
    /* one-off actions */
    if (act) { actT += dt; const k = actT / (DUR[act] || 1);
      if (k >= 1) act = null;
      else if (act === 'wave') { armR.j.rotation.z = -2.5; armR.j.rotation.x = 0;
        armR.mid.rotation.z = Math.sin(k * Math.PI * 6) * 0.45; armR.mid.rotation.x = -0.25; }
      else if (act === 'door' || act === 'handshake') { armR.j.rotation.x = -1.05; armR.mid.rotation.x = -0.25; }
    }
  }
  update(0.016, {});
  return {
    group, height: 1.77, side: 0.95, afoot: false, motion: null, hold: null, status: 'coded',
    update,
    play(name) { if (!DUR[name]) return 0; act = name; actT = 0; return DUR[name]; },
    dur(name) { return DUR[name] || 0; },
    eye(v) { group.updateWorldMatrix(true, true); return headG.getWorldPosition(v); },
    dispose() { group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); },
  };
}
