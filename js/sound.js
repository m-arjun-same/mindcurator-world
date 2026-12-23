/* Procedural world sound: no files, starts after a user gesture, N mute via MCW.muted. */
export function createSound() {
  let ctx = null, master, ambGain, cafeGain, engine, engineGain, noiseBuf;
  let lastPos = null, stepAcc = 0, wasInside = false, birdT = 4, clinkT = 7;
  function noise() {
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    return b;
  }
  function loopNoise(freq, type, gain) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = gain;
    src.connect(f).connect(g).connect(master); src.start(); return g;
  }
  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
      noiseBuf = noise();
      ambGain = loopNoise(520, 'lowpass', 0.018);          // city / wind bed
      cafeGain = loopNoise(1400, 'bandpass', 0);           // café murmur bed
      engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 55;
      const ef = ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 420;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engine.connect(ef).connect(engineGain).connect(master); engine.start();
    } catch (e) { ctx = null; }
  }
  addEventListener('pointerdown', start, { passive: true });
  addEventListener('keydown', start);
  function blip(freq, dur, gain, type = 'sine', slide = 0) {
    if (!ctx || (window.MCW && MCW.muted)) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function thock(gain = 0.05, freq = 150) {
    if (!ctx || (window.MCW && MCW.muted)) return;
    const t = ctx.currentTime, src = ctx.createBufferSource(); src.buffer = noiseBuf;
    src.playbackRate.value = 0.7 + Math.random() * 0.5;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    src.connect(f).connect(g).connect(master); src.start(t, Math.random()); src.stop(t + 0.12);
  }
  return {
    /* s: {x,z,inside,where,driving,speedKmh,onFoot,hour,night,rain} */
    update(dt, s) {
      if (!ctx) return;
      const muted = !!(window.MCW && MCW.muted);
      master.gain.value += ((muted ? 0 : 0.8) - master.gain.value) * Math.min(1, dt * 8);
      if (muted) return;
      const cafe = s.inside && /build|understand/i.test(s.where || '');
      ambGain.gain.value += (((s.inside ? 0.006 : 0.018) + (s.rain ? 0.035 : 0)) - ambGain.gain.value) * dt * 2;
      cafeGain.gain.value += ((cafe ? 0.012 : 0) - cafeGain.gain.value) * dt * 2;
      const spd = s.driving ? Math.abs(s.speedKmh || 0) : 0;
      engineGain.gain.value += ((s.driving ? 0.012 + Math.min(0.035, spd * 0.00045) : 0) - engineGain.gain.value) * Math.min(1, dt * 5);
      engine.frequency.value = 48 + spd * 1.65 + Math.sin(performance.now()*.03)*Math.min(8,spd*.08); /* Lambo V12-ish rise */
      if (s.inside !== wasInside) { wasInside = s.inside; thock(0.035, 700); blip(s.inside ? 880 : 660, 0.07, 0.012); }
      if (lastPos && s.onFoot) {
        stepAcc += Math.hypot(s.x - lastPos[0], s.z - lastPos[1]);
        if (stepAcc > 1.55) { stepAcc = 0; thock(s.inside ? 0.028 : 0.04, s.inside ? 900 : 420); }
      }
      lastPos = [s.x, s.z];
      birdT -= dt;
      if (birdT <= 0) { birdT = 5 + Math.random() * 9;
        if (!s.inside && !s.night && !s.rain && s.hour > 5.5 && s.hour < 19) { const f = 2400 + Math.random() * 1400; blip(f, 0.14, 0.014, 'sine', 500); setTimeout(() => blip(f * 1.12, 0.11, 0.01, 'sine', -350), 170); } }
      clinkT -= dt;
      if (clinkT <= 0) { clinkT = 6 + Math.random() * 8; if (cafe) blip(2900 + Math.random() * 900, 0.06, 0.008, 'triangle'); }
    },
    door() { thock(0.04, 650); },
  };
}
