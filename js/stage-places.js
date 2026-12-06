/* Mind Curator Studio — world: the places (own procedural code). The studio monolith in the middle, the landmark of each
   step, clean markers for the places still to come, the background skyline, street lamps, signals, arrows and beacons.
   Every face with words on it is painted on a canvas in code. */
(function () {
  'use strict';
  var T = window.THREE, MC = window.MC, K = MC && MC.K, D = MC && MC.D, S = MC && MC.Store; if (!T || !K || !D) return;
  var PI = Math.PI, CRM = 0xF2E9D2, DK = 0x26211c, YEL = 0xF6B51E, RED = 0xD43D2A, TEAL = 0x2F7F7A, WOOD = 0xB37F4C, STONE = 0xC2854F, CH = 0xDADCDE, GL = 0x1b3b42;
  var C = { cream: '#F5EEDC', ink: '#2B2118', yellow: '#FFC72C', red: '#D43D2A', teal: '#0F4C4A', paper: '#FBF7EC' };
  var _d = new T.Object3D(), _c = new T.Color();

  function tracked(g, text, x, y, sp, align) { // caps with manual letter-spacing
    var w = 0, i; for (i = 0; i < text.length; i++) w += g.measureText(text[i]).width + sp; w -= sp; var sx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; g.textAlign = 'left';
    for (i = 0; i < text.length; i++) { g.fillText(text[i], sx, y); sx += g.measureText(text[i]).width + sp; }
  }
  function wrap(g, text, x, y, maxW, lh, maxLines) { var words = text.split(' '), line = '', n = 0; for (var i = 0; i < words.length; i++) { var t = line ? line + ' ' + words[i] : words[i]; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y + n * lh); n++; line = words[i]; if (maxLines && n >= maxLines) return n; } else line = t; } if (line) { g.fillText(line, x, y + n * lh); n++; } return n; }
  function fit(g, text, font, size, maxW) { do { g.font = font.replace('%', size); size -= 2; } while (g.measureText(text).width > maxW && size > 10); }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  var ANTON = '400 %px Anton, Impact, "Arial Narrow", sans-serif', SANS = '500 %px "DM Sans", system-ui, sans-serif', SANSB = '700 %px "DM Sans", system-ui, sans-serif', SCRIPT = '400 %px Yellowtail, cursive';
  function place(g, x, y, z, ry, sc) { g.position.set(x, y, z); g.rotation.y = ry || 0; if (sc) g.scale.setScalar(sc); g.updateMatrixWorld(true); g.traverse(function (o) { o.matrixAutoUpdate = false; }); D.scene.add(g); return g; }
  function facing(fx, fz) { return Math.atan2(fx, fz); }
  function collide(x, z, r) { D.colliders.push({ x: x, z: z, r: r }); }
  function local(g, lx, lz) { var c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), k = g.scale.x; return [g.position.x + (lx * c + lz * s) * k, g.position.z + (-lx * s + lz * c) * k]; }
  function scatter(group, list, cast) { group.children.forEach(function (m) { if (m.isMesh) D.instancedChunks(m.geometry, m.material, list, cast !== false && m.userData.mat !== 'glow'); }); }
  function lampPost() { var b = new K.Bag(); b.add('matte', K.cyl(0.16, 0.2, 0.3, 12), 0x3a3a38, [0, 0.15, 0]); b.add('satin', K.cyl(0.055, 0.085, 4.6, 12), 0x2f2f2d, [0, 2.5, 0]); b.add('satin', K.tor(0.55, 0.05, 8, 14, PI / 2), 0x2f2f2d, [0.55, 4.8, 0], [0, PI, 0]); b.add('satin', K.rbox(0.62, 0.14, 0.3, 0.06), 0x2f2f2d, [0.78, 5.33, 0]); b.add('glow', K.rbox(0.44, 0.06, 0.2, 0.025), 0xFFE7A8, [0.8, 5.24, 0]); return b.build(); }
  function arrows() {
    var cv = document.createElement('canvas'); cv.width = cv.height = 128; var g = cv.getContext('2d'); g.strokeStyle = '#FFC72C'; g.lineWidth = 20; g.lineCap = 'round'; g.lineJoin = 'round';
    [28, 72].forEach(function (y) { g.beginPath(); g.moveTo(30, y + 30); g.lineTo(64, y); g.lineTo(98, y + 30); g.stroke(); });
    var tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; var geo = new T.PlaneGeometry(2.3, 2.3); geo.rotateX(-PI / 2);
    var L = D.loop, list = [], i; for (i = 0; i < L.length; i += 16) { var p = L[i], skip = false; D.places.forEach(function (pl) { if (pl.kind === 'step' && Math.hypot(pl.x - p.x, pl.z - p.z) < 26) skip = true; }); if (!skip) list.push(p); }
    var m = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), list.length);
    list.forEach(function (p, n) { var x = p.x, z = p.z, hf = D.heightAt(x + p.tx, z + p.tz), hb = D.heightAt(x - p.tx, z - p.tz); _d.position.set(x, (hf + hb) / 2 + 0.2, z); _d.rotation.set(0, 0, 0); _d.rotation.order = 'YXZ'; _d.rotation.y = Math.atan2(-p.tx, -p.tz); _d.rotation.x = Math.atan2(hf - hb, 2); _d.scale.setScalar(1); _d.updateMatrix(); m.setMatrixAt(n, _d.matrix); });
    m.renderOrder = 2; m.frustumCulled = false; D.scene.add(m);
  }

  /* ---------- beacons: a ring on the ground, a soft pillar of light and a pin high above each place ---------- */
  var beams, rings, pinsM, targetBeam, ringMat, beamMat;
  function beacons() {
    var P = D.places, n = P.length, bg = new T.CylinderGeometry(0.35, 0.8, 46, 20, 1, true); bg.translate(0, 23, 0); var bp = bg.attributes.position, bc = new Float32Array(bp.count * 3), i;
    for (i = 0; i < bp.count; i++) { var k = Math.pow(1 - bp.getY(i) / 46, 1.6); bc[i * 3] = bc[i * 3 + 1] = bc[i * 3 + 2] = k; } bg.setAttribute('color', new T.BufferAttribute(bc, 3));
    beamMat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.14, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false });
    beams = new T.InstancedMesh(bg, beamMat, n);
    var rg = new T.RingGeometry(0.94, 1, 72); rg.rotateX(-PI / 2); ringMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }); rings = new T.InstancedMesh(rg, ringMat, n);
    var prof = [[0, 0], [0.36, 0.9], [0.78, 1.6], [1, 2.25], [0.9, 2.8], [0.58, 3.15], [0, 3.3]], drop = K.lathe(prof, 28); drop.scale(1, 1, 0.45);
    pinsM = new T.InstancedMesh(drop, D.q.lite ? new T.MeshLambertMaterial() : new T.MeshPhysicalMaterial({ roughness: 0.3, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 }), n);
    P.forEach(function (pl, k) {
      _d.rotation.set(0, 0, 0); _d.scale.setScalar(1); _d.position.set(pl.sx, pl.sy, pl.sz); _d.updateMatrix(); beams.setMatrixAt(k, _d.matrix);
      _d.position.set(pl.x, pl.y + 0.24, pl.z); _d.scale.set(pl.r, 1, pl.r); _d.updateMatrix(); rings.setMatrixAt(k, _d.matrix);
      pl.pinY = pl.sy + (pl.pinH ? pl.pinH : pl.kind === 'step' ? 13 : pl.slug === 'showroom' ? 15 : 11); _d.position.set(pl.sx, pl.pinY, pl.sz); _d.scale.setScalar(1.5); _d.updateMatrix(); pinsM.setMatrixAt(k, _d.matrix);
    });
    [beams, rings, pinsM].forEach(function (m) { m.frustumCulled = false; D.scene.add(m); }); beams.renderOrder = 3; rings.renderOrder = 2;
    targetBeam = new T.Mesh(bg, beamMat.clone()); targetBeam.material.opacity = 0.5; targetBeam.scale.set(1.5, 1.5, 1.5); targetBeam.renderOrder = 3; targetBeam.frustumCulled = false; D.scene.add(targetBeam);
    D.paintBeacons();
  }
  D.paintBeacons = function () {
    D.places.forEach(function (pl, k) { var done = pl.kind === 'step' && S.stamps.indexOf(pl.slug) >= 0, col = done ? 0x3fd0a0 : pl.kind === 'step' ? 0xFFC72C : 0x7fd6ff; beams.setColorAt(k, _c.set(col)); rings.setColorAt(k, _c.set(col)); pinsM.setColorAt(k, _c.set(done ? 0x2fae86 : pl.kind === 'step' ? 0xF2B41C : 0x2f9fd8)); });
    beams.instanceColor.needsUpdate = rings.instanceColor.needsUpdate = pinsM.instanceColor.needsUpdate = true;
  };
  D.tick.push(function (t) {
    if (!beams) return; ringMat.opacity = 0.6 + 0.3 * Math.sin(t * 2.4); var pl = D.places[S.target];
    if (pl) { targetBeam.position.set(pl.sx, pl.sy, pl.sz); targetBeam.material.opacity = 0.2 + 0.07 * Math.sin(t * 3); targetBeam.material.color.set(pl.kind === 'step' ? 0xFFD766 : 0x9fe0ff); }
    var P = D.places; for (var k = 0; k < P.length; k++) { _d.position.set(P[k].sx, P[k].pinY + Math.sin(t * 1.4 + k) * 0.35, P[k].sz); _d.rotation.set(0, t * 0.8 + k, 0); _d.scale.setScalar(k === S.target ? 1.9 : 1.4); _d.updateMatrix(); pinsM.setMatrixAt(k, _d.matrix); } pinsM.instanceMatrix.needsUpdate = true;
  });


  /* ---------- textured parts: boxes and quads that keep their uv, merged per material ---------- */
  var TM = {};
  function ctex(w, h, draw) { var cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); var t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
  function makeTextures() {
    var r = K.rnd(11), i, j;
    var concrete = ctex(256, 256, function (g, w, h) { // cast panels 2.4 m: joints, tie holes, weather streaks
      g.fillStyle = '#bcb9b2'; g.fillRect(0, 0, w, h);
      for (i = 0; i < 5000; i++) { var k = 150 + r() * 70; g.fillStyle = 'rgba(' + k + ',' + k + ',' + (k - 6) + ',0.22)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
      for (i = 0; i < 14; i++) { g.fillStyle = 'rgba(70,66,60,' + (0.03 + r() * 0.05) + ')'; g.fillRect(r() * w, 0, 3 + r() * 10, h * (0.3 + r() * 0.7)); }
      g.fillStyle = 'rgba(40,38,36,0.5)'; g.fillRect(0, 0, w, 2); g.fillRect(0, h / 2, w, 2); g.fillRect(0, 0, 2, h);
      g.fillStyle = 'rgba(30,28,26,0.55)'; [0.25, 0.75].forEach(function (u) { [0.12, 0.38, 0.62, 0.88].forEach(function (v) { g.beginPath(); g.arc(u * w, v * h, 2.6, 0, 7); g.fill(); }); });
    });
    var corr = ctex(256, 32, function (g, w, h) { // corrugated steel: 8 ribs across one metre
      for (i = 0; i < 8; i++) { var gr = g.createLinearGradient(i * 32, 0, i * 32 + 32, 0); gr.addColorStop(0, '#8d8d8d'); gr.addColorStop(0.2, '#f6f6f6'); gr.addColorStop(0.55, '#e2e2e2'); gr.addColorStop(0.8, '#9c9c9c'); gr.addColorStop(1, '#6f6f6f'); g.fillStyle = gr; g.fillRect(i * 32, 0, 32, h); }
    });
    var timber = ctex(256, 256, function (g, w, h) { // vertical boards, 2 m tile
      for (i = 0; i < 8; i++) { g.fillStyle = 'hsl(' + (24 + r() * 8) + ',' + (38 + r() * 14) + '%,' + (36 + r() * 12) + '%)'; g.fillRect(i * 32, 0, 32, h); for (j = 0; j < 26; j++) { g.fillStyle = 'rgba(40,22,10,' + (0.05 + r() * 0.1) + ')'; g.fillRect(i * 32 + r() * 30, r() * h, 1, 20 + r() * 90); } g.fillStyle = 'rgba(20,10,4,0.55)'; g.fillRect(i * 32, 0, 1.5, h); }
    });
    var curtain = ctex(256, 512, function (g, w, h) { // glass curtain wall: 4 bays x 4 floors (6 m x 14.4 m)
      for (j = 0; j < 4; j++) for (i = 0; i < 4; i++) {
        var x = i * 64, y = j * 128, gr = g.createLinearGradient(0, y, 0, y + 100), d = r() * 26 - 13;
        gr.addColorStop(0, 'rgb(' + (176 + d) + ',' + (190 + d) + ',' + (200 + d) + ')'); gr.addColorStop(1, 'rgb(' + (108 + d) + ',' + (122 + d) + ',' + (136 + d) + ')'); g.fillStyle = gr; g.fillRect(x, y, 64, 100);
        if (r() < 0.22) { g.fillStyle = 'rgba(255,214,150,0.28)'; g.fillRect(x, y + 20, 64, 80); }
        g.fillStyle = '#4d5860'; g.fillRect(x, y + 100, 64, 28);
      }
      g.fillStyle = '#cfd4d7'; for (i = 0; i < 4; i++) g.fillRect(i * 64, 0, 3, h); g.fillStyle = '#aab1b5'; for (j = 0; j < 4; j++) { g.fillRect(0, j * 128 + 99, w, 2); g.fillRect(0, j * 128, w, 2); }
    });
    var shop = ctex(256, 256, function (g, w, h) { // a lit ground-floor bay seen through glass, 3 m x 3.4 m
      var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffe2ae'); gr.addColorStop(0.6, '#e2a862'); gr.addColorStop(1, '#8a5a32'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(60,34,16,0.5)'; g.fillRect(20, 150, 216, 8); g.fillRect(20, 100, 216, 6); for (i = 0; i < 6; i++) g.fillRect(30 + i * 36, 158, 6, 70);
      g.fillStyle = 'rgba(255,244,214,0.9)'; for (i = 0; i < 4; i++) { g.beginPath(); g.arc(40 + i * 58, 46, 9, 0, 7); g.fill(); }
      g.fillStyle = '#1b1a18'; g.fillRect(0, 0, 7, h); g.fillRect(w - 1, 0, 1, h); g.fillRect(0, 0, w, 8); g.fillRect(0, h - 10, w, 10); g.fillRect(w / 2 - 2, 0, 4, h);
    });
    TM.concrete = D.std({ map: concrete, vertexColors: true, roughness: 0.9 });
    TM.corr = D.std({ map: corr, vertexColors: true, roughness: 0.5, metalness: 0.4 });
    TM.timber = D.std({ map: timber, vertexColors: true, roughness: 0.68 });
    TM.curtain = D.std({ map: curtain, vertexColors: true, roughness: 0.12, metalness: 0.35, envMapIntensity: 1.2 });
    TM.shop = D.std({ map: shop, vertexColors: true, roughness: 0.2, metalness: 0.1, emissive: 0xffffff, emissiveMap: shop, emissiveIntensity: 0.5 });
  }
  function tbox(w, h, d, mu, mv) { var g = new T.BoxGeometry(w, h, d), u = g.attributes.uv, sp = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (var f = 0; f < 6; f++) for (var i = 0; i < 4; i++) { var k = f * 4 + i; u.setXY(k, u.getX(k) * sp[f][0] / mu, u.getY(k) * sp[f][1] / (mv || mu)); } return g; }
  function tquad(w, h, mu, mv) { var g = new T.PlaneGeometry(w, h), u = g.attributes.uv; for (var i = 0; i < 4; i++) u.setXY(i, u.getX(i) * w / mu, u.getY(i) * h / (mv || mu)); return g; }
  function TB() { this.p = {}; }
  TB.prototype.add = function (mat, geo, col, pos, rot, scl) { (this.p[mat] = this.p[mat] || []).push({ g: geo, m: K.mx(pos, rot, scl), c: col }); return this; };
  TB.prototype.build = function (parent) {
    for (var k in this.p) {
      var pos = [], nor = [], uv = [], col = [];
      this.p[k].forEach(function (p) { var g = p.g.index ? p.g.toNonIndexed() : p.g; g.applyMatrix4(p.m); var P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array, c = _c.set(p.c == null ? 0xffffff : p.c), n = P.length / 3; for (var i = 0; i < n; i++) { pos.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); nor.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); uv.push(U[i * 2], U[i * 2 + 1]); col.push(c.r, c.g, c.b); } g.dispose(); });
      var o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); o.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      var m = new T.Mesh(o, TM[k]); m.castShadow = m.receiveShadow = true; parent.add(m);
    }
    return parent;
  };
  /* flat-faced solids from triangles; winding fixed against an inside point */
  function facets(tris, ins) {
    var pos = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3();
    tris.forEach(function (t) { a.fromArray(t[0]); b.fromArray(t[1]); c.fromArray(t[2]); n.subVectors(b, a).cross(c.clone().sub(a)); var fl = n.dot(a.clone().sub(_v.fromArray(ins))) < 0, q = fl ? [t[0], t[2], t[1]] : t; q.forEach(function (p) { pos.push(p[0], p[1], p[2]); }); });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  }
  var _v = new T.Vector3();
  function tetra(a, b, c, d) { return facets([[a, b, c], [a, b, d], [b, c, d], [c, a, d]], [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4, (a[2] + b[2] + c[2] + d[2]) / 4]); }
  function frustum(hb, ht, y0, y1, tw) { // square bottom half-size hb, top ht, top twisted by tw
    var B = [], Tp = [], i, tr = []; for (i = 0; i < 4; i++) { var a = PI / 4 + i * PI / 2; B.push([Math.sin(a) * hb * 1.4142, y0, Math.cos(a) * hb * 1.4142]); Tp.push([Math.sin(a + tw) * ht * 1.4142, y1, Math.cos(a + tw) * ht * 1.4142]); }
    for (i = 0; i < 4; i++) { var j = (i + 1) % 4; tr.push([B[i], B[j], Tp[j]], [B[i], Tp[j], Tp[i]]); } tr.push([B[0], B[1], B[2]], [B[0], B[2], B[3]], [Tp[0], Tp[1], Tp[2]], [Tp[0], Tp[2], Tp[3]]);
    return facets(tr, [0, (y0 + y1) / 2, 0]);
  }
  /* a tube from rings of points: pt(i, j) -> [x, y, z], ctr(i) -> centre of ring i; closed at the last ring when cap is set */
  function tube(N, M, pt, ctr, cap) {
    var pos = [], idx = [], i, j; for (i = 0; i <= N; i++) for (j = 0; j < M; j++) { var p = pt(i, j); pos.push(p[0], p[1], p[2]); }
    var c0 = ctr(1), p0 = pt(1, 0), p1 = pt(1, 1), p2 = pt(2, 0), ax = new T.Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]), bx = new T.Vector3(p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]), fl = ax.cross(bx).dot(new T.Vector3(p0[0] - c0[0], p0[1] - c0[1], p0[2] - c0[2])) > 0;
    for (i = 0; i < N; i++) for (j = 0; j < M; j++) { var a0 = i * M + j, a1 = i * M + (j + 1) % M, b0 = a0 + M, b1 = a1 + M; if (fl) idx.push(a0, a1, b0, a1, b1, b0); else idx.push(a0, b0, a1, a1, b0, b1); }
    if (cap) { var e = ctr(N), k = pos.length / 3; pos.push(e[0], e[1], e[2]); for (j = 0; j < M; j++) { if (fl) idx.push(N * M + j, N * M + (j + 1) % M, k); else idx.push(N * M + (j + 1) % M, N * M + j, k); } }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  /* words: a quad with letters painted on a canvas, lit from inside so it reads day and night */
  function label(text, w, h, o) {
    o = o || {}; var cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.max(32, Math.round(1024 * h / w)); var g = cv.getContext('2d');
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, cv.width, cv.height); }
    g.fillStyle = o.color || '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, text, o.font || SANSB, Math.round(cv.height * 0.8), cv.width - 40); g.fillText(text, cv.width / 2, cv.height * 0.53);
    var t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: !o.bg, depthWrite: !!o.bg, toneMapped: false }));
  }
  function screen(w, h, cw, ch, draw) { var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; draw(cv.getContext('2d'), cw, ch); var t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, color: 0xdcdcdc, toneMapped: false })); }
  function put(m, grp, x, y, z, ry) { m.position.set(x, y, z); m.rotation.y = ry || 0; grp.add(m); return m; }
  function solid(pl, lx, lz, r) { var c = Math.cos(pl.ry || 0), s = Math.sin(pl.ry || 0); collide(pl.sx + lx * c + lz * s, pl.sz - lx * s + lz * c, r); }
  function rail(b, x0, z0, x1, z1, y, glass) { // a steel handrail with posts, optional glass infill
    var L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), n = Math.max(1, Math.round(L / 1.6)), i; b.push([(x0 + x1) / 2, y, (z0 + z1) / 2], [0, ry, 0]);
    b.add('satin', K.box(L, 0.07, 0.07), 0x1d1e20, [0, 1.05, 0]); for (i = 0; i <= n; i++) b.add('satin', K.box(0.05, 1.05, 0.05), 0x1d1e20, [-L / 2 + i * L / n, 0.52, 0]);
    if (glass) b.add('clear', K.box(L, 0.85, 0.03), 0xcfe3ea, [0, 0.5, 0]); else b.add('satin', K.box(L, 0.04, 0.04), 0x1d1e20, [0, 0.5, 0]);
    b.pop();
  }
  function finish(pl, b, tb, grp) { b.build(grp); tb.build(grp); place(grp, pl.sx, 0, pl.sz, pl.ry); }

  /* ---------- the studio: a faceted black monolith on the roundabout, one face a giant screen ---------- */
  function studio() {
    var b = new K.Bag(), tb = new TB(), grp = new T.Group(), r = K.rnd(7), BLK = 0x2b2d33, i;
    b.add('satin', frustum(13.6, 11.2, 0, 6.6, 0.1), 0x24262b);                                   // plinth
    tb.add('curtain', tbox(15, 37, 15, 6, 14.4), 0x59636d, [0, 25, 0]);                           // glass core
    b.add('satin', K.box(13.8, 30, 0.9), 0x08090b, [0, 25.4, 7.9]);                               // screen cabinet
    b.add('satin', K.box(12.4, 6.4, 2.6), 0x0c0d10, [0, 3.2, 12.9]);                              // entrance portal
    tb.add('shop', tquad(10.8, 3.9, 2.7, 3.9), 0xffffff, [0, 2.05, 14.22]);
    // shards: tetrahedra thrown off the core on the three blind sides, the corners and the crown
    for (i = 0; i < 22; i++) {
      var a = 1.2 + (i % 11) / 10 * (PI * 2 - 2.4) + (r() - 0.5) * 0.2, y = 8 + r() * 30, rb = 9.2, sp = 0.34 + r() * 0.26, len = 12 + r() * 5, ya = y + (r() - 0.35) * 14, aa = Math.max(1.25, Math.min(PI * 2 - 1.25, a + (r() - 0.5) * 0.5));
      if (a < 2.0 && y > 15) continue;                                                             // leave the glass flank open on one side
      b.add(i % 3 === 0 ? 'metal' : 'satin', tetra([Math.sin(a - sp) * rb, y - 4 - r() * 4, Math.cos(a - sp) * rb], [Math.sin(a + sp) * rb, y - 2 - r() * 4, Math.cos(a + sp) * rb], [Math.sin(a) * rb * 0.8, y + 6 + r() * 5, Math.cos(a) * rb * 0.8], [Math.sin(aa) * len, ya, Math.cos(aa) * len]), i % 3 === 0 ? 0x40434b : BLK);
    }
    [[-1, 0], [1, 0]].forEach(function (s) { var x = s[0];                                           // the two blades that frame the screen
      b.add('metal', tetra([x * 7.05, 8, 8.4], [x * 7.2, 40, 8.2], [x * 8.4, 20, 2], [x * 14, 30 + x * 4, 7.5]), 0x40434b);
      b.add('satin', tetra([x * 7.05, 7, 8.6], [x * 11, 7, 2], [x * 7.2, 22, 8.2], [x * 15.5, 10, 7]), BLK);
    });
    b.add('satin', tetra([-7.6, 40, 7.8], [7.6, 40, 7.8], [0, 42, -6], [-3, 52.5, 3.5]), BLK);       // crown
    b.add('metal', tetra([7.6, 39, 7.6], [7.6, 41, -7.6], [-2, 42, -2], [9.5, 50, -3]), 0x40434b);
    b.add('satin', tetra([-7.6, 39, -7.6], [7.6, 40, -7.6], [-7.6, 41, 4], [-6, 48, -9]), BLK);
    var scr = screen(12.9, 28.6, 512, 1136, function (g, w, h) {
      g.fillStyle = '#0d1014'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle'; g.textAlign = 'left';
      g.fillStyle = '#fff'; g.font = SANSB.replace('%', 22); g.fillText('MIND CURATOR STUDIO', 28, 44); g.fillStyle = '#FFC72C'; g.fillRect(28, 70, 54, 5);
      g.fillStyle = '#fff'; g.font = ANTON.replace('%', 92); g.fillText('8 STEPS', 26, 168); g.fillText('4 DOCUMENTS', 26, 262, w - 52);
      g.font = SANS.replace('%', 23); g.fillStyle = '#b9c0c8'; g.fillText('Web studio \u00b7 Hyderabad, India', 28, 334);
      MC.STEPS.forEach(function (s, n) { var y = 390 + n * 62; g.fillStyle = n % 2 ? '#151a20' : '#1a2028'; g.fillRect(24, y, w - 48, 54); g.fillStyle = '#FFC72C'; g.font = ANTON.replace('%', 30); g.fillText('0' + (n + 1), 40, y + 29); g.fillStyle = '#fff'; g.font = SANSB.replace('%', 24); g.fillText(s.full, 96, y + 28, w - 140); });
      g.fillStyle = '#f3f0e8'; g.fillRect(0, 900, w, h - 900); g.fillStyle = '#16181c'; g.font = ANTON.replace('%', 44); g.fillText(MC.WORK.length + ' LIVE WEBSITES', 28, 946);
      MC.WORK.slice(0, 6).forEach(function (wk, n) { var x = 28 + (n % 3) * 156, y = 986 + Math.floor(n / 3) * 70; g.fillStyle = ['#0F4C4A', '#2B2118', '#7a2c20', '#3b4a63', '#B8860B', '#1d3c6a'][n]; g.fillRect(x, y, 144, 58); g.fillStyle = '#fff'; g.font = SANSB.replace('%', 13); g.fillText(wk.title, x + 8, y + 30, 128); });
    });
    put(scr, grp, 0, 25.4, 8.37);
    put(label('Mind Curator Studio', 10.6, 1.25), grp, 0, 5.3, 14.23);
    b.build(grp); tb.build(grp); place(grp, 0, 0, 0, PI / 2);
    collide(0, 0, 14.5); collide(13, 0, 2.6);
  }

  /* ---------- a clean marker for a place whose landmark is not built yet: concrete wall, lit name, slim mast ---------- */
  function totem(pl) {
    var b = new K.Bag(), tb = new TB(), grp = new T.Group(), n = MC.STEPS.map(function (s) { return s.slug; }).indexOf(pl.slug), acc = pl.kind === 'step' ? 0xF2B41C : 0x2f9fd8;
    tb.add('concrete', tbox(15, 0.3, 9, 2.4), 0xd8d6d0, [0, 0.15, -2]); tb.add('concrete', tbox(10.4, 3.4, 0.7, 2.4), 0xffffff, [0, 2, -3]);
    b.add('satin', K.box(9.4, 1.9, 0.08), 0x121317, [0, 2.2, -2.62]); b.add('glow', K.box(9.4, 0.07, 0.1), acc, [0, 1.2, -2.6]);
    b.add('satin', K.cyl(0.09, 0.14, 11, 12), 0x2a2b2e, [-6.3, 5.5, -3]); b.add('glow', K.sph(0.34, 12, 8), acc, [-6.3, 11.2, -3]);
    put(label(pl.name, 8.6, 1.5), grp, 0, 2.28, -2.57);
    if (n >= 0) put(label('STEP 0' + (n + 1), 2.6, 0.42, { color: '#3a3a3a' }), grp, -3.6, 3.42, -2.64);
    solid(pl, 0, -3, 5.4); solid(pl, -6.3, -3, 0.5); pl.pinH = 14; finish(pl, b, tb, grp);
  }
  var LANDMARK = {};

  /* ---------- Go-Live: a white tower wound by three rising bands, ending in a rocket tip ---------- */
  LANDMARK['go-live'] = function (pl) {
    var b = new K.Bag(), tb = new TB(), grp = new T.Group(), W = 0xf1f0ec, Z = -9, H0 = 6.2, H1 = 43, i, N = 96, M = 10;
    function rc(t) { return K.lerp(6.4, 3.3, Math.pow(t, 0.8)); }
    function fr(i, ph) { var t = i / N; return [ph + t * PI * 2 * 1.3, K.lerp(2.3, 46, t), K.lerp(12.9, 3.75, Math.pow(t, 0.62)), K.lerp(2.5, 0.8, t), K.lerp(0.7, 0.3, t)]; }
    var drum = new T.CylinderGeometry(9.6, 9.6, 4.4, 40, 1, true), u = drum.attributes.uv; for (i = 0; i < u.count; i++) u.setX(i, u.getX(i) * 20); tb.add('shop', drum, 0xffffff, [0, 2.3, Z]);
    var pts = []; for (i = 0; i <= 8; i++) pts.push(new T.Vector2(rc(i / 8), K.lerp(H0, H1, i / 8))); var core = new T.LatheGeometry(pts, 36); u = core.attributes.uv; for (i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 5, u.getY(i) * (H1 - H0) / 14.4); tb.add('curtain', core, 0xe6ecef, [0, 0, Z]);
    b.push([0, 0, Z]);
    b.add('satin', K.cyl(13.4, 13.8, 0.3, 48), 0xdcdad4, [0, 0.15, 0]);
    b.add('satin', K.lathe([[9.7, 4.3], [13.2, 4.9], [13.5, 5.35], [12.7, 5.8], [7.6, 6.4], [0.01, 6.4]], 48), W);
    for (i = 0; i < 12; i++) { var a = (i + 0.5) / 12 * PI * 2; b.add('satin', K.rbox(0.6, 4.8, 2.6, 0.2), W, [Math.sin(a) * 11.3, 2.5, Math.cos(a) * 11.3], [0, a, 0]); }
    for (i = 0; i < 10; i++) { var y = H0 + 3.4 + i * 3.7, t = (y - H0) / (H1 - H0), rt = rc(t) + K.lerp(3.4, 0.8, t); b.add('satin', K.cyl(rt, rt - 0.3, 0.42, 40), W, [0, y, 0]); if (i < 5) b.add('matte', K.tor(rt - 0.75, 0.4, 6, 30), 0x3f7a45, [0, y + 0.45, 0], [PI / 2, 0, 0]); }
    [0, 1, 2].forEach(function (k) { var ph = k * PI * 2 / 3 + 0.5; b.add('satin', tube(N, M, function (i, j) { var f = fr(i, ph), q = j / M * PI * 2, rr = f[2] + Math.cos(q) * f[4]; return [Math.sin(f[0]) * rr, f[1] + Math.sin(q) * f[3], Math.cos(f[0]) * rr]; }, function (i) { var f = fr(i, ph); return [Math.sin(f[0]) * f[2], f[1], Math.cos(f[0]) * f[2]]; }, true), W); });
    b.add('paint', K.lathe([[3.4, 42.5], [3.7, 44.5], [3.5, 49], [2.7, 53], [1.6, 56.3], [0.6, 58.2], [0.01, 58.8]], 32), 0xf7f7f5);
    b.add('metal', K.cyl(3.78, 3.78, 0.5, 32), 0x9aa0a6, [0, 44.6, 0]); b.add('metal', K.cyl(2.75, 2.75, 0.3, 32), 0x9aa0a6, [0, 53, 0]);
    [0, 1, 2].forEach(function (k) { var a = k * PI * 2 / 3 + 1; b.add('paint', tetra([3.3, 43, 0.2], [3.3, 43, -0.2], [3.4, 50.5, 0], [6.6, 41, 0]), 0xf7f7f5, [0, 0, 0], [0, a, 0]); b.add('glow', K.sph(0.16, 8, 6), 0xbfe6ff, [Math.cos(a) * 6.6, 41, -Math.sin(a) * 6.6]); });
    b.add('glow', K.sph(0.22, 8, 6), 0xff5544, [0, 59, 0]);
    b.pop();
    put(label('Go-Live', 7.4, 2.0, { color: '#14323b' }), grp, 0, 7.0, Z + 12.75);
    solid(pl, 0, Z, 14); pl.pinH = 66; finish(pl, b, tb, grp);
  };

  /* ---------- Understand: a cafe for the first conversation, inside a giant sandstone spiral shell ---------- */
  LANDMARK.understand = function (pl) {
    var b = new K.Bag(), tb = new TB(), grp = new T.Group(), SX = -1.5, SY = 12.4, SZ = -8, S = 1.15, w = 2.6, bb = Math.log(w) / (2 * PI), TE = 4 * PI + 1.1, r0 = 6 / (w * w), N = 170, M = 14, i;
    function fr(i) { var th = i / N * TE, r = r0 * Math.exp(bb * th) * S; return [th, r, r * 0.5 * (1 + 0.16 * Math.abs(Math.sin(th * 9)))]; }
    var sh = tube(N, M, function (i, j) { var f = fr(i), q = j / M * PI * 2, rr = f[1] + Math.cos(q) * f[2]; return [Math.cos(f[0]) * rr, -Math.sin(f[0]) * rr, Math.sin(q) * f[2] * 0.8]; }, function (i) { var f = fr(i); return [Math.cos(f[0]) * f[1], -Math.sin(f[0]) * f[1], 0]; }, true);
    K.vcol(sh, function (x, y, z) { var th = Math.atan2(-y, x), k = 0.6 + 0.5 * K.fbm(x * 0.6 + z, y * 0.6, 3) + 0.3 * Math.abs(Math.sin(th * 9)) - 0.25; return [0.62 * k, 0.5 * k, 0.36 * k]; });
    b.add('matte', sh, null, [SX, SY, SZ]);
    tb.add('concrete', tbox(25, 1, 17, 2.4), 0xe4d9c3, [0, 0.5, -4.5]); [0, 1, 2].forEach(function (k) { tb.add('concrete', tbox(9, 0.25, 0.6, 2.4), 0xe4d9c3, [1.5, 0.125 + k * 0.25, 5.5 - k * 0.6]); tb.add('concrete', tbox(9, 0.25 * (k + 1), 0.02, 2.4), 0xe4d9c3, [1.5, 0.125 * (k + 1), 5.2 - k * 0.6]); });
    tb.add('timber', tbox(13, 3.4, 5.2, 2), 0xffffff, [1.5, 2.7, -0.6]); tb.add('shop', tquad(12.2, 2.9, 3.05, 2.9), 0xffffff, [1.5, 2.5, 2.02]);
    for (i = 0; i < 5; i++) b.add('satin', K.box(0.28, 3.4, 0.28), 0x5d3d22, [1.5 - 6.1 + i * 3.05, 2.7, 2.12]);
    tb.add('timber', tbox(13.6, 0.9, 0.4, 2), 0xb89a74, [1.5, 4.35, 2.2]); put(label('UNDERSTAND', 6.6, 0.74, { color: '#fff1d6', font: ANTON }), grp, 1.5, 4.35, 2.42);
    tb.add('timber', tbox(14.4, 0.3, 6.6, 2), 0xd4bc98, [1.5, 4.95, -0.3]);
    rail(b, -5.6, 2.9, 8.6, 2.9, 5.1, true); rail(b, -5.6, 2.9, -5.6, -1.5, 5.1, true);
    tb.add('timber', tbox(7, 3, 3.6, 2), 0xffffff, [-0.5, 6.6, -2.2]); tb.add('shop', tquad(6.4, 2.5, 3.2, 2.5), 0xffffff, [-0.5, 6.5, -0.38]); tb.add('timber', tbox(9, 0.3, 5.6, 2), 0xb89a74, [-0.5, 8.25, -1.8]);
    for (i = 0; i < 13; i++) b.add('satin', K.box(2.2, 0.14, 0.54), 0x8a6a48, [10.1, 1.3 + i * 0.3, 3.6 - i * 0.5]); b.add('satin', K.box(2.2, 0.14, 1.6), 0x8a6a48, [10.1, 5.03, -3.3]); b.add('satin', K.box(1.6, 0.14, 1.6), 0x8a6a48, [9.2, 5.03, -1.9]);
    [[-1, 0x1d1e20], [1, 0x1d1e20]].forEach(function (q) { b.add('satin', K.box(0.07, 0.07, 7.6), q[1], [10.1 + q[0] * 1.08, 4.15, 0.3], [Math.atan(0.6), 0, 0]); b.add('satin', K.box(0.1, 3.7, 0.1), q[1], [10.1 + q[0] * 1.05, 3.1, -2.6]); });
    [[-8, 1.6], [-10, -1.6]].forEach(function (q) { b.add('satin', K.cyl(0.04, 0.04, 2.5, 8), 0x3a2a1c, [q[0], 2.25, q[1]]); b.add('matte', K.cone(1.8, 0.7, 12), 0xefe2c6, [q[0], 3.7, q[1]]); b.add('satin', K.cyl(0.55, 0.55, 0.06, 14), 0x8a6a48, [q[0], 1.75, q[1]]); b.add('satin', K.cyl(0.05, 0.2, 0.75, 8), 0x3a2a1c, [q[0], 1.38, q[1]]); });
    [-4.4, 7.4].forEach(function (x) { tb.add('concrete', tbox(2.2, 0.8, 1.3, 2.4), 0xe4d9c3, [x, 1.4, 3.1]); b.add('matte', K.shade(K.rbox(2, 0.9, 1.1, 0.4, 3), 0.7, 1.1), 0x4c8a4a, [x, 2.1, 3.1]); });
    solid(pl, SX, SZ, 9.6); solid(pl, 1.5, -0.6, 7.6); solid(pl, 10.1, 0.5, 2.6); solid(pl, -9, 0, 2.6); pl.pinH = 26; finish(pl, b, tb, grp);
  };

  /* ---------- Build: shipping containers stacked block by block, a tower crane on top, a phone-shaped screen ---------- */
  LANDMARK.build = function (pl) {
    var b = new K.Bag(), tb = new TB(), grp = new T.Group(), CH = 3.4, CD = 3.1, DK2 = 0x1d1e20, YL = 0xE9B21A, i;
    function con(len, x, y, z, ry, col, ends, side) {
      tb.add('corr', tbox(len, CH, CD, 1, CH), col, [x, y + CH / 2, z], [0, ry, 0]); var fc = K.mix(col, 0x000000, 0.4);
      b.push([x, y + CH / 2, z], [0, ry, 0]);
      [-1, 1].forEach(function (s) { b.add('satin', K.box(len + 0.08, 0.18, CD + 0.08), fc, [0, s * (CH / 2 - 0.09), 0]); [-1, 1].forEach(function (t) { b.add('satin', K.box(0.2, CH, 0.2), fc, [s * (len / 2 - 0.06), 0, t * (CD / 2 - 0.06)]); }); });
      if (ends) [-1, 1].forEach(function (s) { b.add('glass', K.box(0.06, CH - 0.5, CD - 0.4), 0x22323c, [s * (len / 2 + 0.02), 0, 0]); b.add('satin', K.box(0.08, CH - 0.5, 0.1), DK2, [s * (len / 2 + 0.04), 0, 0]); b.add('glow', K.box(0.04, 0.12, CD - 0.9), 0xFFD9A0, [s * (len / 2 + 0.06), CH / 2 - 0.5, 0]); });
      if (side) { b.add('satin', K.box(len * 0.56, CH - 0.8, 0.08), DK2, [0, 0, CD / 2 + 0.02]); b.add('glass', K.box(len * 0.56 - 0.24, CH - 1.04, 0.1), 0x22323c, [0, 0, CD / 2 + 0.04]); b.add('glow', K.box(len * 0.5, 0.1, 0.04), 0xFFD9A0, [0, CH / 2 - 0.66, CD / 2 + 0.1]); [-1, 0, 1].forEach(function (s) { b.add('satin', K.box(0.09, CH - 1.0, 0.13), DK2, [s * len * 0.14, 0, CD / 2 + 0.05]); }); }
      b.pop();
    }
    tb.add('concrete', tbox(19, 0.5, 11.5, 2.4), 0xd6d4ce, [0.5, 0.25, -4.5]); tb.add('concrete', tbox(13, 4, 7.4, 2.4), 0xd0cec8, [0.5, 2.5, -5]);
    tb.add('shop', tquad(9, 3.2, 3, 3.2), 0xffffff, [2, 2.3, -1.28]); b.add('metal', K.box(9.8, 0.9, 1.9), 0x8d9296, [2, 4.5, -0.6]); put(label('Build', 3.0, 1.0), grp, 0.4, 4.5, 0.37);
    con(12, -0.5, 4.5, -6.6, 0, 0xb9bcbf, false, false); con(6.5, -4.2, 4.95, -2.9, PI / 2, 0x1f6f78, true, false);
    con(12, 2.4, 7.9, -4.2, 0, 0xc4552d, false, true); con(6.5, -5.6, 7.9, -7.4, 0, 0x4b5058, true, false); con(6.5, -8.6, 8.35, -2.6, PI / 2, 0x4b5058, true, false);
    con(12, -1.2, 11.3, -5.4, 0, 0x565b63, true, true); con(6.5, 5.6, 11.3, -5.0, PI / 2, 0xb9bcbf, true, false);
    con(6.5, 0.2, 14.7, -5.8, 0, 0x565b63, true, true);
    b.add('satin', K.box(12.4, 0.18, 1.7), DK2, [2.4, 7.86, -1.85]); rail(b, -3.8, -1.1, 8.6, -1.1, 7.95); b.add('satin', K.box(12.4, 0.18, 1.7), DK2, [-1.2, 11.26, -3.05]); rail(b, -7.4, -2.3, 5, -2.3, 11.35);
    [[-2.2, -1.3], [2.2, -1.3], [-2.2, 1.3], [2.2, 1.3]].forEach(function (q) { b.add('satin', K.box(0.14, 3, 0.14), DK2, [-5.4 + q[0], 16.2, -5.6 + q[1]]); }); for (i = 0; i < 9; i++) b.add('satin', K.box(0.07, 0.12, 3), 0xb89a74, [-7.5 + i * 0.52, 17.75, -5.6]); [-1.3, 1.3].forEach(function (z) { b.add('satin', K.box(4.6, 0.14, 0.14), DK2, [-5.4, 17.65, -5.6 + z]); });
    // outside stair, three flights
    [[0.5, 4.5, 1], [4.5, 7.9, -1], [7.9, 11.3, 1]].forEach(function (f, n) { var rise = f[1] - f[0], L = Math.hypot(5, rise), x = 11.3 + (n % 2) * 1.5; b.add('satin', K.box(1.3, 0.14, L), DK2, [x, (f[0] + f[1]) / 2, -2.6], [f[2] * Math.atan(rise / 5), 0, 0]); b.add('satin', K.box(0.05, 0.05, L), DK2, [x + 0.62, (f[0] + f[1]) / 2 + 1, -2.6], [f[2] * Math.atan(rise / 5), 0, 0]); b.add('satin', K.box(3, 0.14, 1.4), DK2, [12.05, f[1], f[2] > 0 ? -5.8 : 0.6]); });
    [[10.6, 0.9], [13.5, 0.9], [10.6, -6.1], [13.5, -6.1]].forEach(function (q) { b.add('satin', K.box(0.14, 12.4, 0.14), DK2, [q[0], 6.2, q[1]]); });
    // tower crane
    b.push([5.6, 14.7, -5]);
    [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]].forEach(function (q) { b.add('paint', K.box(0.13, 12, 0.13), YL, [q[0], 6, q[1]]); });
    for (i = 0; i < 8; i++) { var y = 0.75 + i * 1.5, s = i % 2 ? 1 : -1, an = Math.atan(1.5 / 1.1); [-0.55, 0.55].forEach(function (z) { b.add('paint', K.box(1.86, 0.07, 0.07), YL, [0, y, z], [0, 0, s * an]); b.add('paint', K.box(0.07, 0.07, 1.86), YL, [z, y, 0], [s * an, 0, 0]); }); }
    b.add('paint', K.box(1.5, 1.4, 1.5), 0xf2f2ee, [0, 12.7, 0.2]); b.add('glass', K.box(1.3, 0.7, 0.06), 0x22323c, [0, 12.9, 0.97]); b.add('paint', K.box(0.13, 3.2, 0.13), YL, [0, 15, 0]);
    [-0.45, 0.45].forEach(function (z) { b.add('paint', K.box(22, 0.12, 0.12), YL, [-5, 13.5, z]); }); b.add('paint', K.box(15.5, 0.12, 0.12), YL, [-8, 14.6, 0]);
    for (i = 0; i < 20; i++) b.add('paint', K.box(1.34, 0.06, 0.06), YL, [-15.4 + i * 0.775, 14.05, 0], [0, 0, (i % 2 ? 1 : -1) * 0.96]);
    b.add('paint', K.box(0.06, 0.06, 15.8), 0x2a2b2e, [-7.6, 15.55, 0], [0, PI / 2, 0], 1); b.add('satin', K.box(15.6, 0.04, 0.04), 0x2a2b2e, [-7.7, 15.6, 0], [0, 0, -0.127]); b.add('satin', K.box(6, 0.04, 0.04), 0x2a2b2e, [3, 15.3, 0], [0, 0, 0.5]);
    b.add('matte', K.box(1.8, 1.5, 1.3), 0x8f8f8c, [5.2, 12.9, 0]);
    b.add('satin', K.cyl(0.03, 0.03, 6.4, 6), 0x2a2b2e, [-12, 10.3, 0]); b.add('paint', K.box(0.5, 0.6, 0.3), YL, [-12, 6.9, 0]); b.add('metal', K.tor(0.2, 0.05, 6, 12, PI * 1.4), 0x55585c, [-12, 6.4, 0]);
    b.pop();
    // the phone
    b.add('paint', K.rbox(4.7, 9.8, 0.5, 0.24), 0x0b0c0e, [-8.0, 8.9, 1.25]); b.add('satin', K.box(0.3, 4.2, 0.3), DK2, [-8.0, 2.1, 1.1]); b.add('satin', K.box(0.3, 0.3, 2.4), DK2, [-8.0, 9, 0.1]);
    var ph = screen(4.2, 9.2, 256, 560, function (g, w, h) {
      g.fillStyle = '#f3f4f6'; g.fillRect(0, 0, w, h); g.fillStyle = '#16181c'; g.fillRect(0, 0, w, 92); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#FFC72C'; g.font = ANTON.replace('%', 30); g.fillText(MC.STEPS[3].full.toUpperCase(), 16, 40, w - 32); g.fillStyle = '#fff'; g.font = SANS.replace('%', 16); g.fillText(MC.STEPS[3].nick, 16, 72);
      [[108, 120, '#c9d3dc'], [240, 54, '#fff'], [304, 54, '#fff'], [368, 96, '#dfe5ea'], [476, 46, '#FFC72C']].forEach(function (q, n) { g.fillStyle = q[2]; rr(g, 14, q[0], w - 28, q[1], 10); g.fill(); if (n === 1 || n === 2) { g.fillStyle = '#9aa3ad'; g.fillRect(28, q[0] + 16, 120, 7); g.fillRect(28, q[0] + 32, 170, 7); } });
    });
    put(ph, grp, -8.0, 8.9, 1.52);
    solid(pl, 0.5, -4.8, 9.6); solid(pl, 12, -2.5, 3.2); solid(pl, -8, -1, 3.8); pl.pinH = 34; finish(pl, b, tb, grp);
  };

  /* ---------- the skyline: towers well behind the ring, one merged mesh ---------- */
  function skyline() {
    var tb = new TB(), grp = new T.Group(), r = K.rnd(97), n = D.q.lite ? 30 : 46, tint = [0xc3d0da, 0xa3b2bd, 0xd4dadd, 0x8996a0, 0xd8cfc0, 0xb1c0cd], i;
    for (i = 0; i < n; i++) {
      var a = (i + r() * 0.7) / n * PI * 2, rad = 195 + r() * 120, x = Math.cos(a) * rad, z = Math.sin(a) * rad, w = 18 + r() * 16, d = 18 + r() * 14, h = 34 + r() * r() * 96; if (Math.abs(x) < 26 || Math.abs(z) < 26) continue;
      var ry = Math.round(r() * 3) * 0.26; tb.add('curtain', tbox(w, h, d, 6, 14.4), tint[i % 6], [x, h / 2, z], [0, ry, 0]);
      tb.add('concrete', tbox(w * 0.5, 3.2, d * 0.5, 2.4), 0x9a9a98, [x, h + 1.6, z], [0, ry, 0]);
      if (h > 70) tb.add('curtain', tbox(w * 0.62, h * 0.22, d * 0.62, 6, 14.4), tint[(i + 2) % 6], [x, h + h * 0.11, z], [0, ry, 0]);
    }
    tb.build(grp); grp.children.forEach(function (m) { m.castShadow = false; }); place(grp, 0, 0, 0, 0);
  }

  /* ---------- street furniture: lamps both sides of the ring, signals where the arms meet it ---------- */
  function signal() { var b = new K.Bag(); b.add('satin', K.cyl(0.1, 0.14, 6.4, 12), 0x2a2b2e, [0, 3.2, 0]); b.add('satin', K.box(5.2, 0.12, 0.12), 0x2a2b2e, [2.6, 6.1, 0]); b.add('satin', K.rbox(0.42, 1.2, 0.34, 0.06), 0x111214, [4.9, 5.4, 0]); [[0.38, 0x3a1210, 'satin'], [0, 0x3a2c0c, 'satin'], [-0.38, 0x35e07a, 'glow']].forEach(function (q) { b.add(q[2], K.cyl(0.13, 0.13, 0.06, 12), q[1], [4.9, 5.4 + q[0], 0.19], [PI / 2, 0, 0]); b.add(q[2], K.cyl(0.13, 0.13, 0.06, 12), q[1], [4.9, 5.4 + q[0], -0.19], [PI / 2, 0, 0]); }); return b.build(); }
  function furniture() {
    var lamps = [], sig = [], R = D.RING, i;
    for (i = 0; i < 16; i++) { var a = (i + 0.5) / 16 * PI * 2; [[R + 8.2, PI - a], [R - 8.2, -a]].forEach(function (q) { var x = Math.cos(a) * q[0], z = Math.sin(a) * q[0]; lamps.push([x, 0, z, 1.5, q[1]]); collide(x, z, 0.35); }); }
    for (i = 0; i < 4; i++) { var c = i * PI / 2; [[R + 8.3, c - 0.1, PI - c], [R - 8.3, c + 0.115, -c]].forEach(function (q) { var x = Math.cos(q[1]) * q[0], z = Math.sin(q[1]) * q[0]; sig.push([x, 0, z, 1, q[2]]); collide(x, z, 0.35); }); }
    scatter(lampPost(), lamps); scatter(signal(), sig); D.lampList = lamps;
  }
  D.loadShots = function () {}; D.pickBoard = function () { return -1; };

  /* ---------- everything ---------- */
  MC.buildPlaces = function (mark) {
    makeTextures(); studio();
    D.places.forEach(function (pl) { (LANDMARK[pl.slug] || totem)(pl); });
    skyline(); furniture(); arrows(); beacons(); mark('props', 0.96);
  };
})();
