/*
 * Prizma — "his" katmanı: ses efektleri (dosyasız, Web Audio), 7 renkli metalik
 * konfeti/kıvılcım, övgü yazıları, yüksek kontrastlı gökkuşağı prizma sahnesi ve titreşim.
 */
window.Juice = (function () {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Ses ---------------- */
  let ctx = null, master = null, comp = null, noiseBuf = null, enabled = true;
  try { enabled = localStorage.getItem('prizma.sound') !== 'off'; } catch (e) { /* yok say */ }
  const VOLUME = 0.5;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
      master = ctx.createGain();
      master.gain.value = enabled ? VOLUME : 0;
      comp = ctx.createDynamicsCompressor();
      master.connect(comp);
      comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(o) {
    if (!enabled) return;
    const c = ensure(); if (!c) return;
    const t0 = c.currentTime + (o.delay || 0);
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f0, t0);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t0 + o.dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(o.vol || 0.2, t0 + (o.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + o.dur + 0.05);
  }
  function noise(o) {
    if (!enabled) return;
    const c = ensure(); if (!c) return;
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate * 0.8, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t0 = c.currentTime + (o.delay || 0);
    const src = c.createBufferSource(); src.buffer = noiseBuf;
    const f = c.createBiquadFilter();
    f.type = o.filter || 'bandpass'; f.Q.value = o.q || 1.2;
    f.frequency.setValueAtTime(o.f0, t0);
    f.frequency.exponentialRampToValueAtTime(o.f1 || o.f0, t0 + o.dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(o.vol || 0.2, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + o.dur + 0.05);
  }
  const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5, 1568, 1760];
  const sound = {
    unlock() { ensure(); },
    get enabled() { return enabled; },
    setEnabled(v) {
      enabled = !!v;
      try { localStorage.setItem('prizma.sound', enabled ? 'on' : 'off'); } catch (e) { /* yok say */ }
      if (master) master.gain.setTargetAtTime(enabled ? VOLUME : 0, ctx.currentTime, 0.02);
    },
    tap() { tone({ type: 'sine', f0: 660, f1: 880, dur: 0.06, vol: 0.12 }); },
    whoosh(level) {
      const k = 1 + Math.min(6, (level || 1) - 1) * 0.12;
      noise({ f0: 500 * k, f1: 3400 * k, dur: 0.26, vol: 0.3 });
      tone({ type: 'triangle', f0: 360 * k, f1: 920 * k, dur: 0.16, vol: 0.1 });
    },
    bounce(i) { tone({ type: 'sine', f0: 990 + (i || 0) * 180, f1: 1500 + (i || 0) * 180, dur: 0.09, vol: 0.14 }); },
    exit(level) {
      const base = Math.min(NOTES.length - 3, Math.max(0, (level || 1) - 1));
      [0, 2].forEach((s, i) => tone({ type: 'triangle', f0: NOTES[base + s], dur: 0.18, vol: 0.13, delay: i * 0.06 }));
    },
    praise(level) {
      const n = Math.min(6, 2 + (level || 1));
      for (let i = 0; i < n; i++) tone({ type: 'triangle', f0: NOTES[i + 2], dur: 0.2, vol: 0.15, delay: i * 0.055 });
      noise({ f0: 6000, f1: 10000, dur: 0.4, vol: 0.07, delay: 0.08 });
    },
    bump() {
      tone({ type: 'sine', f0: 170, f1: 52, dur: 0.24, vol: 0.55 });
      noise({ f0: 900, f1: 280, dur: 0.08, vol: 0.22 });
    },
    boom() {
      noise({ filter: 'lowpass', q: 0.7, f0: 1800, f1: 120, dur: 0.6, vol: 0.6 });
      tone({ type: 'sine', f0: 120, f1: 38, dur: 0.5, vol: 0.6 });
    },
    crack() { noise({ f0: 2600, f1: 700, dur: 0.16, vol: 0.3 }); tone({ type: 'square', f0: 220, f1: 90, dur: 0.08, vol: 0.06 }); },
    warp() {
      tone({ type: 'sine', f0: 300, f1: 1400, dur: 0.35, vol: 0.18 });
      tone({ type: 'triangle', f0: 1400, f1: 500, dur: 0.3, vol: 0.1, delay: 0.25 });
    },
    ghost() { tone({ type: 'sine', f0: 700, f1: 520, dur: 0.5, vol: 0.12 }); tone({ type: 'sine', f0: 706, f1: 526, dur: 0.5, vol: 0.12 }); },
    flip() { tone({ type: 'square', f0: 1400, dur: 0.03, vol: 0.05 }); tone({ type: 'sine', f0: 900, f1: 1300, dur: 0.07, vol: 0.1, delay: 0.02 }); },
    tick() { tone({ type: 'sine', f0: 1250, dur: 0.03, vol: 0.06 }); },
    stop(i) { tone({ type: 'triangle', f0: 330 + (i || 0) * 80, f1: 260 + (i || 0) * 80, dur: 0.12, vol: 0.2 }); noise({ f0: 1500, dur: 0.05, vol: 0.1 }); },
    reward() {
      [0, 2, 4, 7].forEach((s, i) => tone({ type: 'triangle', f0: NOTES[s], dur: 0.28, vol: 0.16, delay: i * 0.07 }));
      [0, 1, 2].forEach((i) => tone({ type: 'sine', f0: 2093 + i * 300, dur: 0.12, vol: 0.06, delay: 0.3 + i * 0.05 }));
    },
    win() {
      [0, 2, 4, 5, 7, 9].forEach((s, i) => tone({ type: 'triangle', f0: NOTES[s], dur: 0.3, vol: 0.17, delay: i * 0.09 }));
      tone({ type: 'sine', f0: NOTES[5], dur: 0.9, vol: 0.12, delay: 0.55 });
      noise({ f0: 6000, f1: 11000, dur: 0.7, vol: 0.06, delay: 0.5 });
    },
    hero() {
      noise({ f0: 300, f1: 5200, dur: 0.7, vol: 0.28 });
      tone({ type: 'sine', f0: 220, f1: 880, dur: 0.6, vol: 0.14 });
      [0, 4, 7, 9].forEach((s, i) => tone({ type: 'triangle', f0: NOTES[s] * 2, dur: 0.35, vol: 0.08, delay: 0.55 + i * 0.06 }));
    },
    whir() { noise({ f0: 300, f1: 1400, dur: 0.35, vol: 0.12 }); tone({ type: 'triangle', f0: 140, f1: 420, dur: 0.3, vol: 0.08 }); },
    tickSlow() { tone({ type: 'triangle', f0: 880, dur: 0.06, vol: 0.14 }); noise({ f0: 3000, dur: 0.03, vol: 0.06 }); },
    tease(sec) {
      if (!enabled) return;
      const c = ensure(); if (!c) return;
      const t0 = c.currentTime, d = sec || 1.4;
      const osc = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, t0);
      osc.frequency.exponentialRampToValueAtTime(700, t0 + d);
      lfo.frequency.setValueAtTime(9, t0);
      lfo.frequency.linearRampToValueAtTime(18, t0 + d);
      lg.gain.value = 0.05;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.09, t0 + 0.1);
      g.gain.linearRampToValueAtTime(0.13, t0 + d);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.08);
      lfo.connect(lg); lg.connect(g.gain);
      osc.connect(g); g.connect(master);
      osc.start(t0); lfo.start(t0); osc.stop(t0 + d + 0.1); lfo.stop(t0 + d + 0.1);
    },
    land() {
      tone({ type: 'sine', f0: 160, f1: 60, dur: 0.3, vol: 0.55 });
      noise({ filter: 'lowpass', q: 0.8, f0: 2500, f1: 200, dur: 0.35, vol: 0.35 });
      [0, 4, 7, 9].forEach((s, i) => tone({ type: 'triangle', f0: NOTES[s] * 2, dur: 0.22, vol: 0.1, delay: 0.06 + i * 0.045 }));
    },
    lose() { [392, 311.13, 233.08].forEach((f, i) => tone({ type: 'triangle', f0: f, f1: f * 0.96, dur: 0.32, vol: 0.18, delay: i * 0.15 })); },
  };


  /* ---------------- Müzik: anlık üretilen, oyuna tepki veren döngü ----------------
     Fa maj7 – Sol6 – Mi m7 – La m7, 88 vuruş/dk. Katmanlar: pad, bas, arpej (+yankı),
     yoğunluk 1'de hafif davul ve shaker, 2'de parıltı arpeji ve hi-hat.
     Gerilim (çark bekletirken) filtreyi kapatıp nabız ekler; swell kahraman anlarında açar. */
  const music = (() => {
    let on = true;
    try { on = localStorage.getItem('prizma.music') !== 'off'; } catch (e) { /* yok say */ }
    let out = null, filt = null, delay = null, fb = null, wet = null;
    let timer = 0, nextT = 0, step = 0, intensity = 0, intensityUntil = 0, tension = false, loop = 0;
    const BPM = 88, E = 60 / BPM / 2;           // sekizlik süre
    const VOL = 0.34;
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    const CHORDS = [
      { root: 41, tones: [53, 57, 60, 64] },   // Fa maj7
      { root: 43, tones: [55, 59, 62, 64] },   // Sol6
      { root: 40, tones: [52, 55, 59, 62] },   // Mi m7
      { root: 45, tones: [57, 60, 64, 67] },   // La m7
    ];
    const ARPS = [[0, 1, 2, 3, 2, 1, 2, 3], [0, 2, 1, 3, 2, 3, 1, 2], [3, 2, 1, 0, 1, 2, 3, 2], [0, 1, 3, 2, 3, 1, 2, 1]];
    function build() {
      if (out || !ensure()) return !!out;
      out = ctx.createGain(); out.gain.value = 0;
      filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 2600; filt.Q.value = 0.6;
      delay = ctx.createDelay(1); delay.delayTime.value = E * 3;
      fb = ctx.createGain(); fb.gain.value = 0.32;
      wet = ctx.createGain(); wet.gain.value = 0.28;
      filt.connect(out);
      delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(filt);
      out.connect(comp);
      return true;
    }
    function voice(type, freq, t, dur, vol, attack, toDelay, detune) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (detune) o.detune.setValueAtTime(detune, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(filt);
      if (toDelay) g.connect(delay);
      o.start(t); o.stop(t + dur + 0.05);
    }
    function hit(t, f0, f1, dur, vol, ftype, freq) {
      if (!noiseBuf) noise({ f0: 1000, dur: 0.01, vol: 0.0001 });
      const src = ctx.createBufferSource(); src.buffer = noiseBuf;
      const bf = ctx.createBiquadFilter(); bf.type = ftype; bf.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bf); bf.connect(g); g.connect(filt);
      src.start(t); src.stop(t + dur + 0.02);
      if (f0) {
        const o = ctx.createOscillator(), og = ctx.createGain();
        o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
        og.gain.setValueAtTime(vol * 2.2, t); og.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(og); og.connect(filt); o.start(t); o.stop(t + dur + 0.02);
      }
    }
    function schedule(t) {
      const ch = CHORDS[Math.floor(step / 8) % CHORDS.length];
      const s8 = step % 8;
      const lvl = performance.now() < intensityUntil ? intensity : 0;
      if (s8 === 0) {
        ch.tones.forEach((m, i) => {
          voice('triangle', hz(m), t, E * 8.4, 0.05, 0.5, false, (i - 1.5) * 4);
          voice('sawtooth', hz(m), t, E * 8.4, 0.012, 0.7, false, (1.5 - i) * 7);
        });
        if (Math.floor(step / 8) % 4 === 0) loop++;
      }
      if (s8 === 0 || s8 === 4 || (lvl >= 1 && s8 === 6)) voice('sine', hz(ch.root), t, E * 3.5, 0.16, 0.02);
      const pat = ARPS[(loop + Math.floor(step / 8)) % ARPS.length];
      if (s8 !== 1 || lvl >= 1) voice('triangle', hz(ch.tones[pat[s8]] + 12), t, E * 1.6, 0.05, 0.008, true);
      if (lvl >= 2 && s8 % 2 === 1) voice('sine', hz(ch.tones[pat[(s8 + 3) % 8]] + 24), t, E * 1.2, 0.025, 0.005, true);
      if (lvl >= 1) {
        if (s8 === 0 || s8 === 4) hit(t, 120, 45, 0.25, 0.09, 'lowpass', 180);
        if (s8 % 2 === 1) hit(t, 0, 0, 0.06, 0.03, 'highpass', 7000);
      }
      if (lvl >= 2) hit(t, 0, 0, 0.035, 0.022, 'highpass', 9500);
      if (tension && s8 % 2 === 0) voice('square', hz(ch.root + 24), t, E * 0.6, 0.02, 0.005);
    }
    function pump() {
      if (!ctx) return;
      while (nextT < ctx.currentTime + 0.15) { schedule(nextT); nextT += E; step++; }
    }
    function start() {
      if (!on || timer || !build()) return;
      nextT = ctx.currentTime + 0.08;
      out.gain.cancelScheduledValues(ctx.currentTime);
      out.gain.setTargetAtTime(VOL, ctx.currentTime, 0.8);
      timer = setInterval(pump, 30);
    }
    function stop() {
      if (!timer) return;
      clearInterval(timer); timer = 0;
      if (out) out.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (on && out) start(); });
    return {
      start,
      get enabled() { return on; },
      setEnabled(v) {
        on = !!v;
        try { localStorage.setItem('prizma.music', on ? 'on' : 'off'); } catch (e) { /* yok say */ }
        if (on) start(); else stop();
      },
      /** 0: sakin, 1: davul, 2: parıltı. ms sonra kendiliğinden sakine döner. */
      intensity(level, ms) { intensity = level; intensityUntil = performance.now() + (ms || 7000); },
      tension(v) {
        tension = !!v;
        if (filt) filt.frequency.setTargetAtTime(v ? 700 : 2600, ctx.currentTime, v ? 0.25 : 0.4);
      },
      swell() {
        if (!filt) return;
        filt.frequency.cancelScheduledValues(ctx.currentTime);
        filt.frequency.setTargetAtTime(6500, ctx.currentTime, 0.15);
        filt.frequency.setTargetAtTime(2600, ctx.currentTime + 1.4, 0.6);
      },
      /** Büyük ses efektlerinde müziği kısa süre kısar. */
      duck(sec) {
        if (!out || !timer) return;
        const t = ctx.currentTime;
        out.gain.cancelScheduledValues(t);
        out.gain.setTargetAtTime(VOL * 0.35, t, 0.05);
        out.gain.setTargetAtTime(VOL, t + (sec || 1), 0.5);
      },
    };
  })();

  /* ---------------- 7 Renkli Metalik Konfeti ---------------- */
  let canvas = null, c2 = null, host = null, parts = [], running = false, dpr = 1;
  function attach(el) {
    host = el;
    canvas = document.createElement('canvas');
    canvas.className = 'confetti';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);
    c2 = canvas.getContext('2d');
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = host.clientWidth * dpr; canvas.height = host.clientHeight * dpr;
    };
    resize();
    window.addEventListener('resize', resize);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(host);
  }
  const RAINBOW = ['#ff3b5c', '#ff8800', '#ffd000', '#00d47e', '#00b4ff', '#6366f1', '#d946ef'];
  function spawn(x, y, n, o) {
    if (reduce || !canvas) return;
    const cols = (o && o.colors) || RAINBOW;
    for (let i = 0; i < n; i++) {
      const a = o && o.rain ? Math.PI / 2 + (Math.random() - 0.5) * 0.65 : -Math.PI / 2 + (Math.random() - 0.5) * ((o && o.spread) || Math.PI * 1.7);
      const v = o && o.rain ? 1.2 + Math.random() * 2.2 : ((o && o.power) || 7) * (0.45 + Math.random() * 0.8);
      parts.push({
        x: o && o.rain ? Math.random() * host.clientWidth : x, y: o && o.rain ? -12 - Math.random() * 90 : y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        w: 5.5 + Math.random() * 6.5, h: 3 + Math.random() * 5,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.35,
        tilt: Math.random() * Math.PI, vt: 0.12 + Math.random() * 0.14,
        col: cols[i % cols.length], life: 0, max: 95 + Math.random() * 65,
        shape: Math.random() < 0.24 ? 'spark' : Math.random() < 0.48 ? 'circle' : 'foil',
      });
    }
    if (!running) { running = true; requestAnimationFrame(loop); }
  }
  function drawSpark(ctx, r) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rr = i % 2 ? r * 0.28 : r, a = (i / 8) * Math.PI * 2;
      ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
  }
  function loop() {
    c2.setTransform(dpr, 0, 0, dpr, 0, 0);
    c2.clearRect(0, 0, canvas.width, canvas.height);
    parts = parts.filter((p) => p.life < p.max && p.y < host.clientHeight + 35);
    for (const p of parts) {
      p.life++; p.vy += 0.16; p.vx *= 0.985; p.vy *= 0.985;
      p.x += p.vx + Math.sin(p.life * 0.08 + p.tilt) * 0.25;
      p.y += p.vy; p.rot += p.vr; p.tilt += p.vt;
      const alpha = Math.min(1, (p.max - p.life) / 28);
      c2.save();
      c2.globalAlpha = alpha;
      c2.translate(p.x, p.y); c2.rotate(p.rot);
      if (p.shape === 'spark') {
        c2.shadowColor = p.col; c2.shadowBlur = 8;
        c2.fillStyle = '#ffffff';
        drawSpark(c2, p.w * 0.85);
      } else if (p.shape === 'circle') {
        const rg = c2.createRadialGradient(-p.h * 0.2, -p.h * 0.2, 0.5, 0, 0, p.h * 0.85);
        rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.45, p.col); rg.addColorStop(1, p.col);
        c2.fillStyle = rg;
        c2.beginPath(); c2.arc(0, 0, p.h * 0.72, 0, Math.PI * 2); c2.fill();
      } else {
        const sc = Math.cos(p.tilt);
        c2.scale(1, sc);
        c2.fillStyle = Math.abs(sc) > 0.82 ? '#ffffff' : p.col;
        c2.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      c2.restore();
    }
    if (parts.length) requestAnimationFrame(loop);
    else { running = false; c2.clearRect(0, 0, canvas.width, canvas.height); }
  }

  /* ---------------- Övgü yazısı ---------------- */
  function praise(layer, text, o) {
    const el = document.createElement('div');
    el.className = 'praise ' + ((o && o.kind) || '');
    el.textContent = text;
    if (o && o.sub) { const s = document.createElement('small'); s.textContent = o.sub; el.appendChild(s); }
    layer.appendChild(el);
    const life = (o && o.ms) || 1100;
    if (reduce || !el.animate) { setTimeout(() => el.remove(), life); return; }
    // Yumuşatma her adıma ayrı verilir; tüm animasyona verilirse yazı erken solar.
    const pop = 'cubic-bezier(.2,.8,.3,1.2)';
    el.animate([
      { transform: 'translate(-50%, -50%) scale(0.2) rotate(-10deg)', opacity: 0, easing: pop },
      { transform: 'translate(-50%, -50%) scale(1.14) rotate(2deg)', opacity: 1, offset: 0.18, easing: 'ease-out' },
      { transform: 'translate(-50%, -50%) scale(1) rotate(-1deg)', opacity: 1, offset: 0.3, easing: 'linear' },
      { transform: 'translate(-50%, -56%) scale(1) rotate(-1deg)', opacity: 1, offset: 0.82, easing: 'ease-in' },
      { transform: 'translate(-50%, -80%) scale(0.9) rotate(-1deg)', opacity: 0 },
    ], { duration: life, easing: 'linear' }).onfinish = () => el.remove();
  }

  /* ---------------- Sahne: 7 Renkli Gökkuşağı Prizma Işıkları ---------------- */
  function scene(canvas) {
    const g = canvas.getContext('2d');
    let w = 0, h = 0, ratio = 1, glow = 0, glowCol = '255,210,70', raf = 0, t0 = performance.now();
    const bokeh = [], dust = [], crystals = [];
    // 7 temel gökkuşağı tonu: kırmızı, turuncu, sarı, yeşil, camgöbeği, çivit mavi, mor
    const HUES = [352, 28, 48, 152, 194, 232, 285];
    function size() {
      ratio = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.max(1, w * ratio); canvas.height = Math.max(1, h * ratio);
    }
    function seed() {
      bokeh.length = 0; dust.length = 0; crystals.length = 0;
      for (let i = 0; i < 14; i++) {
        bokeh.push({
          x: Math.random(), y: Math.random(), r: 24 + Math.random() * 54,
          vx: (Math.random() - 0.5) * 0.00005, vy: -0.00003 - Math.random() * 0.00006,
          hue: HUES[i % HUES.length], a: 0.09 + Math.random() * 0.09, p: Math.random() * 6.28,
        });
      }
      for (let i = 0; i < 42; i++) {
        dust.push({
          x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.5,
          vy: 0.000035 + Math.random() * 0.00008, p: Math.random() * 6.28,
          hue: HUES[i % HUES.length],
        });
      }
      for (let i = 0; i < 10; i++) {
        crystals.push({
          x: Math.random(), y: Math.random(), s: 10 + Math.random() * 17,
          r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.003,
          vy: 0.000035 + Math.random() * 0.000075, hue: HUES[i % HUES.length], z: 0.45 + Math.random() * 0.55,
        });
      }
    }
    function draw(now) {
      const t = (now - t0) / 1000;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);

      // Yüksek kontrastlı derin çivit-mor prizma gökyüzü
      const bg = g.createRadialGradient(w * 0.5, h * 0.14, 14, w * 0.5, h * 0.52, Math.max(w, h) * 0.95);
      bg.addColorStop(0, '#2a1d5c');
      bg.addColorStop(0.45, '#191845');
      bg.addColorStop(0.82, '#101230');
      bg.addColorStop(1, '#090a1d');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);

      g.save();
      g.globalCompositeOperation = 'screen';

      // 7 renkli prizma ışık huzmeleri
      const ox = w * 0.5, oy = -h * 0.22;
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * 0.5 + (i - 3) * 0.15 + Math.sin(t * 0.16 + i * 1.1) * 0.08;
        const spread = 0.068 + 0.018 * Math.sin(t * 0.4 + i);
        const len = h * 1.55;
        g.beginPath();
        g.moveTo(ox, oy);
        g.lineTo(ox + Math.cos(a - spread) * len, oy + Math.sin(a - spread) * len);
        g.lineTo(ox + Math.cos(a + spread) * len, oy + Math.sin(a + spread) * len);
        g.closePath();
        const hue = (HUES[i] + t * 5) % 360;
        const lg = g.createLinearGradient(ox, oy, ox + Math.cos(a) * len, oy + Math.sin(a) * len);
        lg.addColorStop(0, `hsla(${hue}, 95%, 68%, ${0.13 + glow * 0.16})`);
        lg.addColorStop(0.55, `hsla(${hue}, 90%, 58%, ${0.045 + glow * 0.06})`);
        lg.addColorStop(1, `hsla(${hue}, 85%, 50%, 0)`);
        g.fillStyle = lg; g.fill();
      }

      // 7 renkli bokeh ışık küreleri
      for (const b of bokeh) {
        b.x += b.vx * 16; b.y += b.vy * 16;
        if (b.y < -0.2) { b.y = 1.2; b.x = Math.random(); }
        if (b.x < -0.2) b.x = 1.2; if (b.x > 1.2) b.x = -0.2;
        const bx = b.x * w, by = b.y * h;
        const pulse = 0.78 + 0.22 * Math.sin(t * 0.9 + b.p);
        const rg = g.createRadialGradient(bx, by, 0, bx, by, b.r);
        rg.addColorStop(0, `hsla(${b.hue}, 96%, 72%, ${b.a * pulse})`);
        rg.addColorStop(0.6, `hsla(${b.hue}, 92%, 58%, ${b.a * 0.35 * pulse})`);
        rg.addColorStop(1, `hsla(${b.hue}, 90%, 50%, 0)`);
        g.fillStyle = rg;
        g.beginPath(); g.arc(bx, by, b.r, 0, 6.28); g.fill();
      }

      // Renkli süzülen kristal prizmalar
      for (const p of crystals) {
        p.y -= p.vy * 16; p.r += p.vr * 16;
        if (p.y < -0.12) { p.y = 1.12; p.x = Math.random(); }
        const x = p.x * w + Math.sin(t * 0.28 + p.hue) * 9 * p.z, y = p.y * h, s = p.s * p.z;
        g.save(); g.translate(x, y); g.rotate(p.r);
        g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.78, s * 0.42); g.lineTo(-s * 0.78, s * 0.42); g.closePath();
        const pg = g.createLinearGradient(-s, -s, s, s);
        pg.addColorStop(0, `hsla(${p.hue}, 95%, 78%, ${0.2 * p.z})`);
        pg.addColorStop(0.5, `hsla(${(p.hue + 40) % 360}, 92%, 66%, ${0.08 * p.z})`);
        pg.addColorStop(1, `hsla(${(p.hue + 80) % 360}, 90%, 58%, 0.01)`);
        g.fillStyle = pg; g.fill();
        g.strokeStyle = `hsla(${p.hue}, 100%, 86%, ${0.32 * p.z})`; g.lineWidth = 0.9; g.stroke();
        g.restore();
      }

      // Parlak ışık zerrecikleri
      for (const s of dust) {
        s.y -= s.vy * 16;
        if (s.y < -0.05) { s.y = 1.05; s.x = Math.random(); }
        const a = 0.22 + 0.68 * Math.max(0, Math.sin(t * 1.8 + s.p));
        g.fillStyle = `hsla(${s.hue}, 100%, 88%, ${a * 0.75})`;
        g.beginPath(); g.arc(s.x * w, s.y * h, s.r, 0, 6.28); g.fill();
      }

      if (glow > 0.01) {
        const rg = g.createRadialGradient(w / 2, h * 0.5, 10, w / 2, h * 0.5, Math.max(w, h) * 0.75);
        rg.addColorStop(0, `rgba(${glowCol}, ${glow * 0.46})`);
        rg.addColorStop(1, `rgba(${glowCol}, 0)`);
        g.fillStyle = rg; g.fillRect(0, 0, w, h);
        glow *= 0.93;
      }
      g.restore();

      if (!reduce && !document.hidden) raf = requestAnimationFrame(draw); else raf = 0;
    }
    size(); seed();
    if (window.ResizeObserver) new ResizeObserver(() => { size(); if (!raf) draw(performance.now()); }).observe(canvas);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !raf && !reduce) raf = requestAnimationFrame(draw); });
    raf = requestAnimationFrame(draw);
    return {
      pulse(rgb, k) { glowCol = rgb || '255,210,70'; glow = Math.min(1, glow + (k || 0.8)); if (reduce) draw(performance.now()); },
    };
  }

  function vibrate(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* yok say */ } }

  return { reduce, sound, music, attach, scene, burst: (x, y, n, o) => spawn(x, y, n || 40, o), rain: (n) => spawn(0, 0, n || 120, { rain: true }), praise, vibrate };
})();
