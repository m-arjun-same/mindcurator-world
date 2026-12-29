/* Mind Curator World — LED video screens. One component: a dark bezel, the lit face, a fine grid of pixels that only shows up
   close, and (where asked) a faint spill of light on the ground in front.
   What it shows, one line per screen:   src: 'assets/video/<name>.mp4'   or   reel: { kind, picks }
   - a video: nothing of it is fetched at the start. Its poster (<name>.jpg beside it) is what the screen shows. Only when the
     person or the car is within range AND the screen is in view is a <video> made (muted, looping, playsinline) and played;
     when he leaves or looks away it pauses, and after a while the video and its texture are thrown away, back to the poster.
   - a reel: moving pictures made here from the studio's own work captures and its own words; held to the same rule: a still
     until he is near, redrawn only while it is the chosen screen.
   Never more than one screen playing (two on the high tier): the nearest one in view wins. */
import * as THREE from 'three';

const list = [], _p = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Vector3(), _f = new THREE.Frustum(), _m = new THREE.Matrix4(), _s = new THREE.Sphere();
const stats = { videoFetches: 0, playing: 0, reelFrames: 0, imgFetches: 0 };
let grid = null;
const F = (w, px) => w + ' ' + Math.round(px) + 'px "Helvetica Neue", Helvetica, Arial, sans-serif';
const V = () => '?v=' + ((window.MC && (MC.PIN || MC.V)) || 1);
const work = () => (window.MC && MC.WORK) || [];
const cover = (g, im, x, y, w, h, fx = 0.5, fy = 0, zoom = 1) => { if (!im || !im.width) { g.fillStyle = '#15171b'; g.fillRect(x, y, w, h); return; } const s = Math.max(w / im.width, h / im.height) * zoom, sw = w / s, sh = h / s; g.drawImage(im, (im.width - sw) * fx, (im.height - sh) * fy, sw, sh, x, y, w, h); };

function pitch() { if (grid) return grid; const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.clearRect(0, 0, 16, 16); g.fillStyle = 'rgba(0,0,0,0.85)'; g.fillRect(0, 0, 16, 3); g.fillRect(0, 0, 3, 16);
  grid = new THREE.CanvasTexture(c); grid.wrapS = grid.wrapT = THREE.RepeatWrapping; grid.generateMipmaps = true; grid.minFilter = THREE.LinearMipmapLinearFilter; grid.magFilter = THREE.LinearFilter; return grid; }

/* ---- the reels: draw(g, W, H, t, S) where S.im(i) gives a work capture (fetched the first time it is asked for) ---- */
const REELS = {
  /* a showreel: each site held for a few seconds, drifting slowly down its page, cross-fading to the next; its name under it */
  show(g, W, H, t, S) { const P = S.picks, D = 5.5, n = Math.floor(t / D), k = (t % D) / D, a = P[n % P.length], b = P[(n + 1) % P.length];
    /* cinematic full-bleed: the site fills the screen, title over a bottom scrim */
    g.fillStyle = '#0d1d30'; g.fillRect(0, 0, W, H); cover(g, S.im(a), 0, 0, W, H, 0.5, k * 0.85, 1.1);
    if (k > 0.86) { g.globalAlpha = (k - 0.86) / 0.14; cover(g, S.im(b), 0, 0, W, H, 0.5, 0, 1.1); g.globalAlpha = 1; }
    let gr = g.createLinearGradient(0, H * 0.5, 0, H); gr.addColorStop(0, 'rgba(5,10,17,0)'); gr.addColorStop(0.65, 'rgba(5,10,17,0.62)'); gr.addColorStop(1, 'rgba(5,10,17,0.92)');
    g.fillStyle = gr; g.fillRect(0, H * 0.5, W, H * 0.5);
    gr = g.createLinearGradient(0, 0, 0, H * 0.2); gr.addColorStop(0, 'rgba(5,10,17,0.66)'); gr.addColorStop(1, 'rgba(5,10,17,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H * 0.2);
    const it = work()[a] || {}, u = Math.min(H, W * 0.72) / 100;
    g.textBaseline = 'middle'; g.textAlign = 'left';
    g.fillStyle = 'rgba(242,240,234,0.92)'; g.font = F(600, 3.4 * u); g.fillText('MIND CURATOR', W * 0.04, H * 0.075, W * 0.34);
    g.font = F(500, 3 * u); g.fillStyle = 'rgba(242,240,234,0.66)'; g.textAlign = 'right';
    g.fillText('WORK    PROCESS    CONTACT', W * 0.96, H * 0.075, W * 0.5); g.textAlign = 'left';
    g.fillStyle = '#ff7d1f'; g.fillRect(W * 0.04, H * 0.74, 7 * u, Math.max(2, u * 0.7));
    g.font = F(700, 3.6 * u); g.fillStyle = '#ffb37a';
    g.fillText('LIVE WEBSITE  \u00b7  ' + String((n % P.length) + 1).padStart(2, '0') + ' / ' + String(P.length).padStart(2, '0'), W * 0.04 + 9.5 * u, H * 0.747, W * 0.7);
    let ts = 11 * u; g.font = F(300, ts);
    while (g.measureText(it.title || '').width > W * 0.88 && ts > 5 * u) { ts *= 0.92; g.font = F(300, ts); }
    g.fillStyle = '#f6f4ee'; g.fillText(it.title || '', W * 0.038, H * 0.855, W * 0.92);
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(0, H - Math.max(3, u * 0.8), W, Math.max(3, u * 0.8));
    g.fillStyle = '#ff7d1f'; g.fillRect(0, H - Math.max(3, u * 0.8), W * ((n % P.length) + k) / P.length, Math.max(3, u * 0.8)); },
  /* a long low band: the captures pass slowly, their names between them */
  band(g, W, H, t, S) { const P = S.picks, cw = H * 1.7, gap = H * 0.5, step = cw + gap, off = (t * H * 0.11) % (step * P.length); g.fillStyle = '#0d1d30'; g.fillRect(0, 0, W, H);
    for (let i = -1; i < W / step + 2; i++) { const j = Math.floor(off / step) + i, x = i * step - (off % step), idx = P[((j % P.length) + P.length) % P.length]; cover(g, S.im(idx), x, H * 0.08, cw, H * 0.68, 0.5, 0, 1);
      g.fillStyle = '#f2f0ea'; g.font = F(500, H * 0.1); g.textBaseline = 'middle'; g.fillText(((work()[idx] || {}).title || '').slice(0, 30), x, H * 0.88, cw); } },
  /* the launch screen: the step's own words, one line at a time, over a site that has just gone live */
  live(g, W, H, t, S) { const P = S.picks, st = ((window.MC && MC.STEPS) || []).find((s) => s.slug === 'go-live') || {}, lines = [st.name || 'Go-Live'].concat(st.headline || [], st.stops || []), D = 3.2, n = Math.floor(t / D), k = (t % D) / D, im = S.im(P[Math.floor(t / (D * 3)) % P.length]);
    g.fillStyle = '#0d1d30'; g.fillRect(0, 0, W, H); cover(g, im, 0, H * 0.42, W, H * 0.58, 0.5, ((t / (D * 3)) % 1) * 0.8, 1.05); const gr = g.createLinearGradient(0, H * 0.36, 0, H * 0.62); gr.addColorStop(0, '#0d1d30'); gr.addColorStop(1, 'rgba(11,12,15,0)'); g.fillStyle = gr; g.fillRect(0, H * 0.36, W, H * 0.3);
    g.fillStyle = '#ff7d1f'; g.font = F(500, W * 0.05); g.textBaseline = 'middle'; g.fillText('STEP ' + String((((window.MC && MC.STEPS) || []).indexOf(st)) + 1).padStart(2, '0'), W * 0.08, H * 0.08);
    const e = Math.min(1, k / 0.25), o = k > 0.85 ? (1 - k) / 0.15 : e; g.globalAlpha = Math.max(0, o); g.fillStyle = '#f2f0ea'; g.font = F(300, W * 0.115); const words = String(lines[n % lines.length]).split(' '); let line = '', y = H * 0.19 + (1 - e) * H * 0.02;
    for (const w of words) { if (g.measureText(line + w).width > W * 0.84 && line) { g.fillText(line.trim(), W * 0.08, y); y += W * 0.13; line = ''; } line += w + ' '; } g.fillText(line.trim(), W * 0.08, y); g.globalAlpha = 1; },
  /* a phone: one site scrolling in a phone's shape */
  phone(g, W, H, t, S) { const P = S.picks, D = 9, n = Math.floor(t / D), k = (t % D) / D, im = S.im(P[n % P.length]); g.fillStyle = '#0d1d30'; g.fillRect(0, 0, W, H); const top = H * 0.06;
    cover(g, im, 0, top, W, H - top, 0.12 + 0.76 * (0.5 - 0.5 * Math.cos(k * Math.PI * 2)), 0, 1); g.fillStyle = '#0d1d30'; g.fillRect(0, 0, W, top); g.fillStyle = '#f2f0ea'; g.font = F(500, top * 0.45); g.textBaseline = 'middle'; g.fillText(((work()[P[n % P.length]] || {}).title || '').slice(0, 22), W * 0.06, top / 2, W * 0.88);
    if (k > 0.92) { g.globalAlpha = (k - 0.92) / 0.08; cover(g, S.im(P[(n + 1) % P.length]), 0, top, W, H - top, 0.12, 0, 1); g.globalAlpha = 1; } }
};

/* o: { name, w, h, src?, reel?: { kind, picks }, range = 50, px = 1024, spill = false, bezel = 0.12, curve = 0 (radius of a wall bowed towards the viewer) } */
export function ledScreen(env, o) {
  const tier = (env.q && env.q.tier) || 0, G = new THREE.Group(), w = o.w, h = o.h, bz = o.bezel == null ? 0.12 : o.bezel, asp = w / h;
  const geo = (ww, hh, zz) => { if (!o.curve) return new THREE.PlaneGeometry(ww, hh).translate(0, 0, zz); const R = o.curve, th = ww / R, g = new THREE.CylinderGeometry(R, R, hh, 48, 1, true, -th / 2, th); g.translate(0, 0, -R + zz); return g; };
  const frame = new THREE.Mesh(o.curve ? geo(w + 2 * bz, h + 2 * bz, -0.02) : new THREE.BoxGeometry(w + 2 * bz, h + 2 * bz, 0.16).translate(0, 0, -0.085), new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.5, metalness: 0.6, side: o.curve ? THREE.DoubleSide : THREE.FrontSide })); G.add(frame);
  /* the picture: lit from within, held below white so nothing blooms; still plain to read in daylight */
  const mat = new THREE.MeshBasicMaterial({ color: 0xd9d9d9, toneMapped: false }), face = new THREE.Mesh(geo(w, h, 0.004), mat); G.add(face);
  const gt = pitch().clone(); gt.needsUpdate = true; gt.repeat.set(w / 0.02, h / 0.02); const dots = new THREE.Mesh(geo(w, h, 0.008), new THREE.MeshBasicMaterial({ map: gt, transparent: true, opacity: 0.55, depthWrite: false })); G.add(dots);
  if (o.spill) { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.1, Math.min(h, 6)).rotateX(-Math.PI / 2).translate(0, -h / 2 - (o.drop || 0) + 0.03, Math.min(h, 6) / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0x9fb4d0, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending })); G.add(sp); }
  G.traverse((m) => { m.userData.ghost = true; if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } });
  const S = { o, G, mat, state: 'poster', idle: 0, t: 0, acc: 0, picks: (o.reel && o.reel.picks) || [0], imgs: {}, video: null, vtex: null, poster: null, canvas: null, ctex: null, range: o.range || 50, rad: Math.hypot(w, h) / 2,
    im(i) { let e = S.imgs[i]; if (!e) { const it = work()[((i % work().length) + work().length) % work().length]; e = S.imgs[i] = new Image(); if (it) { stats.imgFetches++; e.src = it.img + V(); } } return e.complete && e.naturalWidth ? e : null; } };
  /* fit a picture of aspect a to the face without stretching it (cover) */
  const fit = (tex, a) => { tex.colorSpace = THREE.SRGBColorSpace; if (a > asp) { tex.repeat.set(asp / a, 1); tex.offset.set((1 - asp / a) / 2, 0); } else { tex.repeat.set(1, a / asp); tex.offset.set(0, (1 - a / asp) / 2); } };
  const pxW = Math.min(o.px || 1024, tier ? 1024 : 640) * (asp >= 1 ? 1 : asp), cw = Math.max(64, Math.round(pxW)), chh = Math.max(64, Math.round(cw / asp));
  const drawReel = () => { if (!S.canvas) { S.canvas = document.createElement('canvas'); S.canvas.width = cw; S.canvas.height = chh; S.ctex = new THREE.CanvasTexture(S.canvas); S.ctex.colorSpace = THREE.SRGBColorSpace; S.ctex.anisotropy = 4; }
    REELS[o.reel.kind](S.canvas.getContext('2d'), cw, chh, S.t, S); S.ctex.needsUpdate = true; stats.reelFrames++; if (mat.map !== S.ctex) { mat.map = S.ctex; mat.needsUpdate = true; } };
  /* the poster: for a video, the still beside it; for a reel, its first frame (one capture is fetched for it) */
  if (o.src) { const im = new Image(); im.onload = () => { const t = new THREE.Texture(im); fit(t, im.width / im.height); t.needsUpdate = true; S.poster = t; if (S.state !== 'play') { mat.map = t; mat.needsUpdate = true; } }; im.src = o.src.replace(/\.\w+$/, '.jpg') + V(); mat.color.set(0x15171b); im.addEventListener('load', () => mat.color.set(0xd9d9d9)); }
  else { const first = S.im(S.picks[0]) || S.imgs[S.picks[0]]; drawReel(); if (first && !first.complete) first.addEventListener('load', () => { if (S.state !== 'play') drawReel(); }); }
  S.play = () => { if (S.state === 'play') return; S.state = 'play'; S.idle = 0;
    if (o.src) { if (!S.video) { const v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto'; v.crossOrigin = 'anonymous'; v.src = o.src; stats.videoFetches++; S.video = v;
        v.addEventListener('playing', () => { if (S.video !== v || S.state !== 'play') return; if (!S.vtex) { S.vtex = new THREE.VideoTexture(v); fit(S.vtex, v.videoWidth / v.videoHeight); } mat.map = S.vtex; mat.needsUpdate = true; }); }
      const p = S.video.play(); if (p && p.catch) p.catch(() => {}); } };
  S.pause = () => { if (S.state !== 'play') return; S.state = 'held'; S.heldAt = performance.now(); if (S.video) S.video.pause(); };
  S.release = () => { S.state = 'poster'; if (S.video) { S.video.pause(); S.video.removeAttribute('src'); S.video.load(); S.video = null; } if (S.vtex) { S.vtex.dispose(); S.vtex = null; } if (o.src && S.poster) { mat.map = S.poster; mat.needsUpdate = true; }
    if (!o.src) { for (const k of Object.keys(S.imgs)) if (+k !== S.picks[0]) delete S.imgs[k]; S.t = 0; drawReel(); } };
  S.tick = (dt, low) => { if (S.state === 'play' && !o.src) { S.t += dt; S.acc += dt; const every = low ? 1 / 12 : 1 / 30; if (S.acc >= every) { S.acc = 0; drawReel(); } } else if (S.state === 'held') { if (performance.now() - S.heldAt > 25000) S.release(); } };
  list.push(S); return G;
}

export const leds = {
  list, stats,
  /* who: where the person (or the car) is. The nearest screens in view play; the rest hold or go back to their poster */
  update(dt, camera, who, indoors) { if (!list.length) return; const tier = (leds.tier || 0), max = tier >= 2 ? 2 : 1; _m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _f.setFromProjectionMatrix(_m);
    for (let i = list.length - 1; i >= 0; i--) { const S = list[i]; let r = S.G; while (r.parent) r = r.parent; if (r.isScene) S.seen = true; else if (S.seen) { S.release(); list.splice(i, 1); } }
    const can = []; for (const S of list) { if (!S.seen) continue; S.G.getWorldPosition(_p); const d = Math.hypot(_p.x - who.x, _p.z - who.z); S.G.getWorldDirection(_n); _c.copy(camera.position).sub(_p); _s.center.copy(_p); _s.radius = S.rad;
      let vis = true; for (let q = S.G; q; q = q.parent) if (!q.visible) { vis = false; break; } if (vis && d < (indoors ? Math.min(S.range, 14) : S.range) &&   /* under a roof he cannot see a screen across town */ (S.o.curve || _n.dot(_c) > 0) && _f.intersectsSphere(_s)) can.push([d, S]); }
    can.sort((a, b) => a[0] - b[0]); const on = can.slice(0, max).map((c) => c[1]); let n = 0;
    for (const S of list) { if (on.includes(S)) { S.play(); n++; } else S.pause(); S.tick(dt, tier < 1); } stats.playing = n; }
};
