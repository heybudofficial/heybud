/* The soundtrack. TAKE MEE's own notes, drum pattern and drop bass, split into five stems.
   A stem you haven't found plays from its place on the map; once found, it plays everywhere. */
(function () {
  const HB = window.HB, BPM = 193, SPB = 60 / BPM, LOOP = 32; // 8 bars of 4
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  /* from the project's arrangement, in beats */
  const KICK = [0, 5, 8, 13, 16, 21, 24, 29, 31], SNARE = [2, 6, 10, 14, 18, 22, 26, 30], NOHAT = [0, 16];
  const LEAD = [[0, 4, [54, 59, 66]], [8, 4, [55, 59, 71]], [16, 1, [57, 62, 69, 74]], [17.5, .5, [62, 69, 74]], [18.5, 1.5, [57, 62, 69, 74]], [24, 6, [64, 69, 73]]];
  const VOX = [[2, 0], [4, 0], [6, 0], [8, 1], [10, 1], [12, 1], [14, 2], [18, 5], [18.5, 5], [20, 4], [20.5, 4], [22, 3], [22.5, 3], [24, 3], [24.5, 3], [26, 3], [26.5, 3], [28, 3], [28.5, 3], [30, 4], [30.5, 4]];
  const VOXN = [59, 62, 64, 66, 69, 71];
  const CHORD = [[47, 54, 59, 62, 66], [43, 50, 59, 62, 66], [50, 57, 62, 66, 69], [52, 57, 61, 64, 69]]; // Bm, G, D, A over E
  const ROOT = [35, 31, 38, 40];

  const A = HB.audio = {
    ctx: null, ready: false, muted: false, mode: 'title', aux: null, buf: {}, L: {}, step: 0, t0: 0, fall0: performance.now() / 1000, energy: 0,
    STEMS: ['drums', 'bass', 'chords', 'lead', 'vox'], have: {},

    async load(onBytes) {
      this.raw = {}; for (const n of ['bass-a', 'bass-b']) { try { const r = await fetch('audio/' + n + '.mp3'); this.raw[n] = await r.arrayBuffer(); } catch (e) { /* synth bass covers it */ } onBytes && onBytes(); }
    },
    /* call from a tap or key press */
    start() {
      if (this.ctx) { this.ctx.resume && this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older phones */ }
      const c = this.ctx = new AC({ latencyHint: 'interactive' });
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -9; comp.ratio.value = 12; comp.attack.value = .003; comp.release.value = .16;
      this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : .92; this.an = c.createAnalyser(); this.an.fftSize = 512; this.an.smoothingTimeConstant = .74; this.fft = new Uint8Array(this.an.frequencyBinCount);
      this.music = c.createGain(); this.music.gain.value = 1.4; this.sfx = c.createGain(); this.sfx.gain.value = .9; this.duck = c.createGain();
      this.music.connect(this.duck); this.duck.connect(this.an); this.an.connect(comp); this.sfx.connect(comp);
      /* soft ceiling: loud moments round off instead of clipping */
      const pre = c.createGain(), roof = c.createWaveShaper(), cv = new Float32Array(4097); pre.gain.value = .5; for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 2, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .62 ? a : .62 + .36 * Math.tanh((a - .62) / .36)); } roof.curve = cv; roof.oversample = '2x'; comp.connect(pre); pre.connect(roof); roof.connect(this.master); this.master.connect(c.destination);
      const N = c.sampleRate * 1.5, nb = this.noise = c.createBuffer(1, N, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < N; i++) d[i] = Math.random() * 2 - 1;
      /* short room for sfx and voices */
      const ir = c.createBuffer(2, c.sampleRate * 1.6, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); }
      this.verb = c.createConvolver(); this.verb.buffer = ir; const vg = c.createGain(); vg.gain.value = .5; this.verb.connect(vg); vg.connect(comp);
      this.echo = c.createDelay(1); this.echo.delayTime.value = SPB * .75; const fb = c.createGain(); fb.gain.value = .34; const eg = c.createGain(); eg.gain.value = .5; this.echo.connect(fb); fb.connect(this.echo); this.echo.connect(eg); eg.connect(this.music);
      for (const n of [...this.STEMS, 'air']) {
        const g = c.createGain(), f = c.createBiquadFilter(), p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 18000; f.connect(g); g.connect(p); p.connect(this.music); this.L[n] = { in: f, g, f, p, v: 0 };
      }
      { const s = c.createGain(); s.gain.value = .22; this.L.vox.g.connect(s); s.connect(this.verb); const s2 = c.createGain(); s2.gain.value = .35; this.L.lead.g.connect(s2); s2.connect(this.echo); const s3 = c.createGain(); s3.gain.value = .3; this.L.chords.g.connect(s3); s3.connect(this.verb); }
      this.pump = c.createGain(); this.pump.connect(this.L.chords.in);
      /* wind bed */
      const w = c.createBufferSource(); w.buffer = nb; w.loop = true; const wf = c.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = .5; const wl = c.createOscillator(), wg = c.createGain(); wl.frequency.value = .07; wg.gain.value = 180; wl.connect(wg); wg.connect(wf.frequency); wl.start(); w.connect(wf); wf.connect(this.L.air.in); w.start();
      for (const n in this.raw || {}) c.decodeAudioData(this.raw[n].slice(0), (b) => { const x = b.getChannelData(0); let i = 0; while (i < x.length && Math.abs(x[i]) < .02) i++; this.buf[n] = { b, off: Math.max(0, i / b.sampleRate - .002) }; }, () => {});
      this.t0 = c.currentTime + .12; this.step = 0; this.ready = true; this.timer = setInterval(() => this.tick(), 25); c.resume && c.resume();
      document.addEventListener('visibilitychange', () => { if (!this.ctx) return; document.hidden ? this.ctx.suspend() : this.ctx.resume(); });
    },
    /* beats since the loop began: the clock the whole world runs on */
    beat() { return this.ready && this.ctx.state === 'running' ? (this.ctx.currentTime - this.t0 - (this.ctx.outputLatency || 0) * .5) / SPB : (performance.now() / 1000 - this.fall0) / SPB; },
    /* distance in seconds to the nearest pulse of the half-time groove */
    offBeat() { const p = this.beat() / 2, d = p - Math.round(p); return d * 2 * SPB; },
    tick() {
      const c = this.ctx; if (c.state !== 'running') return; const now = c.currentTime; let guard = 0;
      if (this.t0 + this.step * SPB / 4 < now - .4) this.step = Math.ceil((now - this.t0) / (SPB / 4));
      while (this.t0 + this.step * SPB / 4 < now + .14 && guard++ < 24) { this.play(this.step, this.t0 + this.step * SPB / 4); this.step++; }
    },
    play(step, t) {
      if (this.aux) return; const beat = (step / 4) % LOOP, bar8 = Math.floor(step / 4 / LOOP), full = this.mode === 'show', L = this.L, on = (n) => L[n].v > .004;
      if (on('drums')) {
        if (KICK.includes(beat)) this.kick(t, L.drums.in, 1); if (SNARE.includes(beat)) this.snare(t, L.drums.in, .9);
        if (step % 4 === 0 && !NOHAT.includes(beat)) this.hat(t, L.drums.in, .55, .05); if (full && step % 4 === 2) this.hat(t, L.drums.in, .36, .12);
        /* the show gets the second-drop pattern the project file doesn't have yet */
        if (full && bar8 % 2 === 1) { if ([3, 11, 19, 27].includes(beat)) this.kick(t, L.drums.in, .7); if (beat % 8 > 6.9 || (beat >= 28 && step % 2 === 0)) this.hat(t, L.drums.in, .22, .03); if (beat >= 30) this.snare(t, L.drums.in, .35 + (beat - 30) * .2); }
      }
      if (KICK.includes(beat) && (on('drums') || full)) { const g = this.pump.gain; g.cancelScheduledValues(t); g.setValueAtTime(.32, t); g.linearRampToValueAtTime(1, t + .22); }
      if (on('bass')) { if (beat === 0) this.bass('bass-a', t, 0); if (beat === 16) this.bass('bass-b', t, 2); }
      if (on('chords') && beat % 8 === 0) this.pad(t, CHORD[beat / 8], 8 * SPB, this.pump);
      if (on('lead')) for (const [s, d, n] of LEAD) if (beat >= s && beat < s + d && step % 2 === 0) { const k = Math.round((beat - s) * 2); this.chip(t, mtof(n[k % n.length] + (k % 8 > 5 ? 12 : 0)), SPB * .42, L.lead.in, .17); }
      if (on('vox')) for (const [s, n] of VOX) if (s === beat) this.voice(t, mtof(VOXN[n]), n > 2 ? .16 : .3, L.vox.in, .5, n > 2 ? 'ei' : 'ey');
    },
    kick(t, out, v) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(168, t); o.frequency.exponentialRampToValueAtTime(46, t + .11); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .34); o.connect(g); g.connect(out); o.start(t); o.stop(t + .36); this.burst(t, out, v * .28, .012, 3200, 'highpass'); },
    snare(t, out, v) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(165, t + .08); g.gain.setValueAtTime(v * .55, t); g.gain.exponentialRampToValueAtTime(.001, t + .13); o.connect(g); g.connect(out); o.start(t); o.stop(t + .15); this.burst(t, out, v * .8, .17, 2300, 'bandpass', .6); this.burst(t, out, v * .45, .08, 6000, 'highpass'); },
    hat(t, out, v, d) { this.burst(t, out, v, d, 8200, 'highpass'); },
    burst(t, out, v, d, f, type, Q = .8) { const c = this.ctx, s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; q.type = type; q.frequency.value = f; q.Q.value = Q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(q); q.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + .02); },
    bass(n, t, k) {
      const c = this.ctx, B = this.buf[n]; if (B) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = B.b; g.gain.value = .8; s.connect(g); g.connect(this.L.bass.in); s.start(t, B.off, 16 * SPB); return; }
      for (let i = 0; i < 2; i++) { const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), T = t + i * 8 * SPB; o.type = o2.type = 'sawtooth'; o.frequency.value = mtof(ROOT[k + i]); o2.frequency.value = mtof(ROOT[k + i]) * 1.008; f.type = 'lowpass'; f.frequency.value = 420; g.gain.setValueAtTime(.4, T); g.gain.setTargetAtTime(0, T + 7.6 * SPB, .05); o.connect(f); o2.connect(f); f.connect(g); g.connect(this.L.bass.in); o.start(T); o2.start(T); o.stop(T + 8.4 * SPB); o2.stop(T + 8.4 * SPB); }
    },
    pad(t, notes, d, out) {
      const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.Q.value = .8; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(2600, t + d * .7); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.062, t + .05); g.gain.setValueAtTime(.062, t + d - .12); g.gain.linearRampToValueAtTime(0, t + d + .1); f.connect(g); g.connect(out);
      notes.forEach((n, i) => { for (const k of i ? [-9, 8] : [0]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(n); o.detune.value = k + i; o.connect(f); o.start(t); o.stop(t + d + .15); } });
    },
    chip(t, f, d, out, v) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.setTargetAtTime(v * .35, t + .02, .05); g.gain.setTargetAtTime(0, t + d, .02); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .12); },
    /* a small formant voice: h, e, i */
    voice(t, f, d, out, v, kind) {
      const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), mix = c.createGain(), g = c.createGain(); o.type = 'sawtooth'; o2.type = 'square'; o.frequency.setValueAtTime(f * .94, t); o.frequency.linearRampToValueAtTime(f, t + .04); o.frequency.setTargetAtTime(f * 1.03, t + d * .6, .06); o2.frequency.value = f * .5; const q = c.createGain(); q.gain.value = .3; o.connect(mix); o2.connect(q); q.connect(mix);
      const F = kind === 'ei' ? [[620, 330], [1850, 2350], [2600, 3100]] : [[560, 300], [1800, 2420], [2550, 3150]];
      F.forEach(([a, b], i) => { const p = c.createBiquadFilter(), k = c.createGain(); p.type = 'bandpass'; p.Q.value = [6, 11, 12][i]; p.frequency.setValueAtTime(a, t); p.frequency.setValueAtTime(a, t + d * .35); p.frequency.linearRampToValueAtTime(b, t + d * .85); k.gain.value = [1.6, 1.25, .7][i]; mix.connect(p); p.connect(k); k.connect(g); });
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .025); g.gain.setValueAtTime(v, t + d * .6); g.gain.exponentialRampToValueAtTime(.001, t + d + .08); g.connect(out); this.burst(t - .0 > 0 ? t : 0, out, v * .16, .05, 1700, 'bandpass', .8); o.start(t); o2.start(t); o.stop(t + d + .1); o2.stop(t + d + .1);
    },

    /* ---------- one-shots ---------- */
    now() { return this.ctx.currentTime + .005; }, ok() { return this.ready && this.ctx.state === 'running'; },
    root() { return [59, 55, 62, 64][Math.floor((((this.beat() % LOOP) + LOOP) % LOOP) / 8)] || 59; },
    hey(on, big) { if (!this.ok()) return; const t = this.now(), f = mtof(this.root() + (on ? 12 : 7)); this.voice(t, f, .26, this.sfx, big ? .95 : .72, 'ey'); this.voice(t + .012, f * (on ? 1.5 : 1.006), .24, this.verb, .5, 'ey'); if (on) this.arp([0, 7, 12, 16], .035, .1, 12); },
    arp(iv, gap, v, up = 0, d = .1) { if (!this.ok()) return; const t = this.now(), r = this.root() + up; iv.forEach((k, i) => this.chip(t + i * gap, mtof(r + k), d, this.sfx, v)); },
    sweep(a, b, d, v, type = 'square', out) { if (!this.ok()) return; const c = this.ctx, t = this.now(), o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(out || this.sfx); o.start(t); o.stop(t + d + .02); },
    jump() { this.sweep(260, 620, .13, .09); }, jump2() { this.sweep(420, 980, .16, .1); this.sweep(210, 490, .16, .06, 'triangle'); },
    land(v) { if (!this.ok()) return; this.sweep(130, 52, .1, .14 + v * .2, 'sine'); this.burst(this.now(), this.sfx, .05 + v * .1, .08, 900, 'lowpass'); }, stepSfx() { if (this.ok()) this.burst(this.now(), this.sfx, .028, .035, 1500 + Math.random() * 900, 'bandpass'); },
    bounce(k) { this.sweep(70 + k * 12, 210 + k * 70, .3, .42, 'sine'); this.sweep(140, 420 + k * 140, .24, .09); }, pop() { this.sweep(900, 120, .1, .1); if (this.ok()) this.burst(this.now(), this.sfx, .24, .13, 2600, 'bandpass'); },
    note(k) { this.arp([k], 0, .13, 12, .16); if (this.ok()) this.voice(this.now(), mtof(this.root() + k), .18, this.verb, .2, 'ei'); }, pick() { this.arp([0, 4, 7, 12], .05, .11, 12); }, tape() { this.arp([0, 7, 12, 19, 24], .06, .12, 12, .14); if (this.ok()) this.burst(this.now(), this.sfx, .2, .05, 3000, 'highpass'); },
    stem() { this.arp([0, 7, 12, 14, 16, 19, 24, 28], .075, .13, 0, .3); this.sweep(60, 240, .9, .3, 'sine'); }, level() { this.arp([0, 4, 7, 12, 16, 19, 24], .055, .13, 12, .2); }, hurt() { this.sweep(320, 70, .28, .2, 'sawtooth'); if (this.ok()) this.burst(this.now(), this.sfx, .3, .2, 700, 'lowpass'); }, ui() { this.arp([12], 0, .06, 12, .04); }, uiBack() { this.arp([7], 0, .06, 0, .05); }, talk(k) { if (this.ok()) this.chip(this.now(), mtof(57 + k), .03, this.sfx, .045); }, zap() { this.sweep(1400, 180, .22, .1, 'sawtooth'); this.arp([0, 12, 24], .03, .08, 12); }, thump() { this.sweep(95, 34, .5, .6, 'sine'); }, mute() { this.sweep(240, 60, .6, .14, 'triangle'); },

    swish(n) { if (!this.ok()) return; const t = this.now(); this.burst(t, this.sfx, .20, .11, [1900, 2500, 1500, 1200][n], 'bandpass', 1.1); this.sweep([520, 700, 420, 300][n], [240, 300, 1100, 1400][n], n > 1 ? .22 : .11, .05, 'triangle'); },
    whack(ko) { if (!this.ok()) return; this.burst(this.now(), this.sfx, .42, .09, 1100, 'bandpass', .7); this.sweep(ko ? 420 : 300, 90, .12, .2, 'square'); }, clink() { this.sweep(2600, 1900, .12, .08, 'triangle'); this.arp([24, 31], .02, .06, 12, .05); }, crack() { if (!this.ok()) return; const t = this.now(); this.burst(t, this.sfx, .4, .12, 900, 'bandpass', .6); this.burst(t + .05, this.sfx, .25, .1, 2200, 'bandpass', .8); this.sweep(200, 60, .12, .16, 'triangle'); },
    boing() { this.sweep(180, 520, .2, .07, 'sine'); }, blah() { if (this.ok()) { const t = this.now(); this.voice(t, 190, .14, this.sfx, .16, 'ey'); this.voice(t + .13, 165, .16, this.sfx, .14, 'ey'); } }, rustle() { if (this.ok()) this.burst(this.now(), this.sfx, .12, .1, 4200, 'highpass'); },
    coin(v) { this.arp(v > 4 ? [12, 16, 19] : [12, 19], .05, .07, 12, .06); }, heart() { this.arp([0, 4, 7], .06, .09, 12, .12); }, chest() { this.sweep(90, 160, .4, .18, 'sawtooth'); this.arp([0, 2, 4, 5, 7, 9, 11], .09, .06, 0, .08); }, item() { this.arp([0, 5, 9, 12, 17, 21, 24], .07, .13, 0, .34); this.sweep(60, 200, .8, .24, 'sine'); }, charged() { this.arp([19, 24], .04, .07, 12, .08); }, solved() { this.arp([0, 3, 7, 10, 14, 19, 22], .085, .11, 12, .16); },
    boom() { if (!this.ok()) return; const t = this.now(); this.sweep(120, 26, .95, 1.1, 'sine'); this.burst(t, this.sfx, .55, .24, 700, 'lowpass'); this.burst(t, this.sfx, .3, .08, 2600, 'bandpass', .6); }, tickSfx(k) { this.sweep(k < .8 ? 1900 : 1250, k < .8 ? 1900 : 1250, .08, .035, 'square'); }, plug() { this.sweep(300, 1800, .16, .09, 'triangle'); if (this.ok()) this.burst(this.now() + .06, this.sfx, .2, .05, 3000, 'bandpass', 1); },
    inhale() { if (!this.ok()) return; const c = this.ctx, t = this.now(), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(1700, t + 3); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.32, t + .5); g.gain.linearRampToValueAtTime(.0001, t + 3.1); s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t); s.stop(t + 3.2); }, gulp() { this.sweep(420, 90, .4, .22, 'sine'); }, scribble() { if (this.ok()) { const t = this.now(); for (let i = 0; i < 5; i++) this.burst(t + i * .08, this.sfx, .14, .06, 3200 + (i & 1) * 1400, 'bandpass', 2); } },
    door() { this.sweep(70, 120, .5, .3, 'sawtooth'); if (this.ok()) this.burst(this.now(), this.sfx, .2, .4, 500, 'lowpass'); }, launch() { if (!this.ok()) return; const c = this.ctx, t = this.now(), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(1500, t + 4); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.85, t + .5); g.gain.setValueAtTime(.85, t + 3.6); g.gain.linearRampToValueAtTime(.0001, t + 6.4); s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t); s.stop(t + 6.6); this.sweep(36, 74, 5.6, .5, 'sawtooth'); },

    /* ---------- mix ---------- */
    set(n, v, pan = 0, cut = 18000, ramp = .12) { const l = this.L[n]; if (!l) return; l.v = v; if (!this.ready) return; const t = this.ctx.currentTime; l.g.gain.setTargetAtTime(v, t, ramp); if (l.p.pan) l.p.pan.setTargetAtTime(pan, t, .08); l.f.frequency.setTargetAtTime(cut, t, ramp); },
    /* p: player, yaw: camera yaw, spots: where each lost stem lies */
    mix(p, yaw, spots) {
      if (!this.ready || this.aux) return; const m = this.mode, lvl = { drums: .86, bass: .6, chords: 1.1, lead: 1.25, vox: 1.25 };
      for (const n of this.STEMS) {
        if (m === 'title') { this.set(n, n === 'chords' ? .5 : n === 'lead' ? .22 : 0, 0, n === 'chords' ? 900 : 1700, .5); continue; }
        if (m === 'show') { this.set(n, lvl[n] * 1.06, 0, 18000, .05); continue; }
        if (this.have[n]) { this.set(n, lvl[n] * (m === 'talk' ? .45 : m === 'boss' ? .85 : .72), 0, m === 'talk' ? 1500 : 18000, .25); continue; }
        const s = spots[n]; if (!s) { this.set(n, 0); continue; } const dx = s.x - p.x, dz = s.z - p.z, d = Math.hypot(dx, dz), k = Math.max(n === 'chords' ? .2 : 0, 1 - d / 52), a = Math.atan2(dx, dz) - yaw;
        this.set(n, m === 'talk' ? lvl[n] * k * .2 : lvl[n] * Math.pow(k, 1.5) * .8, Math.max(-.8, Math.min(.8, -Math.sin(a) * Math.min(1, d / 10) * .8)), 700 + 15000 * k * k, .15);
      }
      this.set('air', m === 'title' ? .05 : m === 'show' ? 0 : .055, 0, 2400, .6);
    },
    toggle(m) { this.muted = m === undefined ? !this.muted : m; if (this.ready) this.master.gain.setTargetAtTime(this.muted ? 0 : .92, this.ctx.currentTime, .03); return this.muted; },
    /* play the visitor's own file through the world */
    async playFile(file) {
      this.start(); const b = await new Promise((ok, no) => file.arrayBuffer().then((x) => this.ctx.decodeAudioData(x, ok, no), no)); this.stopFile(); const s = this.ctx.createBufferSource(); s.buffer = b; s.loop = true; const g = this.ctx.createGain(); g.gain.value = .9; s.connect(g); g.connect(this.music);
      for (const n of [...this.STEMS, 'air']) this.set(n, 0); this.aux = { s, name: file.name }; s.start(); return file.name;
    },
    stopFile() { if (this.aux) { try { this.aux.s.stop(); } catch (e) { /* already stopped */ } this.aux = null; this.t0 = this.ctx.currentTime + .1; this.step = 0; } },
    /* spectrum for the skyline, pulses for everything else */
    sense(dt) {
      const U = HB.U, sp = HB.gfx.spec, b = this.beat(), ph = ((b / 2) % 1 + 1) % 1; let low = 0;
      if (this.ready && this.ctx.state === 'running') { this.an.getByteFrequencyData(this.fft); for (let i = 0; i < 64; i++) { const k = Math.floor(Math.pow(i / 63, 1.9) * 200) + 1; const v = Math.max(this.fft[k], this.fft[k + 1]); sp[i * 4] = v; sp[i * 4 + 3] = 255; } for (let i = 1; i < 5; i++) low += this.fft[i] / 255 / 4; }
      else for (let i = 0; i < 64; i++) { const v = 60 + 50 * Math.sin(i * .5 + b * .4) * Math.sin(i * .13 - b * .23); sp[i * 4] = Math.max(0, v); sp[i * 4 + 3] = 255; }
      HB.gfx.specTex.needsUpdate = true; const p = this.aux ? Math.pow(low, 3) * 1.2 : Math.pow(1 - ph, 3.2); U.hbBeat.value = p; U.hbLow.value += (low - U.hbLow.value) * Math.min(1, dt * 18); this.phase = ph;
    }
  };
})();
