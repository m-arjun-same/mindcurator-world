/* Mind Curator World — what a person on foot cannot walk through. A flat list of circles, boxes and wall segments in world
   metres (x, z). Anything that builds something solid registers it here; the on-foot controller pushes its capsule out of them. */
const list = [];
const reg = (o) => { list.push(o); return o; };

export const solids = {
  list,
  circle: (x, z, r) => reg({ t: 0, x, z, r, off: false }),
  /* hw, hd: half sizes along its own x and z; rot: turn about y */
  box: (x, z, hw, hd, rot = 0) => reg({ t: 1, x, z, hw, hd, c: Math.cos(rot), s: Math.sin(rot), R: Math.hypot(hw, hd), off: false }),
  seg: (x0, z0, x1, z1, th = 0.12) => reg({ t: 2, x0, z0, x1, z1, th, off: false }),
  setBox: (o, x, z, rot) => { o.x = x; o.z = z; o.c = Math.cos(rot); o.s = Math.sin(rot); },
  remove: (arr) => { for (const o of arr) { const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); } },

  /* push the circle (p.x, p.z, r) out of everything; returns true if it touched anything */
  resolve(p, r) {
    let hit = false;
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (let i = 0; i < list.length; i++) {
        const o = list[i]; if (o.off) continue;
        if (o.t === 0) {
          const dx = p.x - o.x, dz = p.z - o.z, m = o.r + r, d2 = dx * dx + dz * dz;
          if (d2 < m * m) { const d = Math.sqrt(d2) || 1e-4; p.x = o.x + dx / d * m; p.z = o.z + dz / d * m; moved = true; }
        } else if (o.t === 1) {
          const dx = p.x - o.x, dz = p.z - o.z; if (Math.abs(dx) > o.R + r || Math.abs(dz) > o.R + r) continue;
          const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;                 /* into the box's own axes */
          const qx = Math.max(-o.hw, Math.min(o.hw, lx)), qz = Math.max(-o.hd, Math.min(o.hd, lz));
          let nx = lx - qx, nz = lz - qz; const d2 = nx * nx + nz * nz;
          if (d2 >= r * r) continue;
          let ox, oz;
          if (d2 > 1e-8) { const d = Math.sqrt(d2); ox = qx + nx / d * r; oz = qz + nz / d * r; }
          else { /* centre is inside: leave by the nearest face */
            const ex = o.hw - Math.abs(lx), ez = o.hd - Math.abs(lz);
            if (ex < ez) { ox = Math.sign(lx || 1) * (o.hw + r); oz = lz; } else { ox = lx; oz = Math.sign(lz || 1) * (o.hd + r); } }
          p.x = o.x + ox * o.c + oz * o.s; p.z = o.z - ox * o.s + oz * o.c; moved = true;
        } else {
          const ax = o.x1 - o.x0, az = o.z1 - o.z0, l2 = ax * ax + az * az || 1e-6;
          const t = Math.max(0, Math.min(1, ((p.x - o.x0) * ax + (p.z - o.z0) * az) / l2)), cx = o.x0 + ax * t, cz = o.z0 + az * t;
          const dx = p.x - cx, dz = p.z - cz, m = r + o.th, d2 = dx * dx + dz * dz;
          if (d2 < m * m) { const d = Math.sqrt(d2);
            if (d > 1e-5) { p.x = cx + dx / d * m; p.z = cz + dz / d * m; } else { const l = Math.sqrt(l2); p.x = cx - az / l * m; p.z = cz + ax / l * m; }
            moved = true; }
        }
      }
      if (!moved) break; hit = true;
    }
    return hit;
  },
  /* is this point (with a little room round it) inside something solid? Used to keep the camera out of walls. */
  blocked(x, z, r = 0.2) { const q = { x, z }; return solids.resolve(q, r) && (Math.abs(q.x - x) > 1e-4 || Math.abs(q.z - z) > 1e-4); }
};
