/*
 * Prizma — "his" katmanı: ses efektleri (dosyasız, Web Audio), konfeti,
 * övgü yazıları ve titreşim. Oyun kuralları burada değil; oyun yalnızca
 * doğru anda bu işlevleri çağırır.
 */
window.Juice = (function () {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Ses ---------------- */
  let ctx = null, master = null, noiseBuf = null, enabled = true;
  try { enabled = localStorage.getItem('prizma.sound') !== 'off'; } catch (e) { /* yok say */ }
  const VOLUME = 0.5;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
      master = ctx.createGain();
      master.gain.value = enabled ? VOLUME : 0;
      const comp = ctx.createDynamicsCompressor();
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
    lose() { [392, 311.13, 233.08].forEach((f, i) => tone({ type: 'triangle', f0: f, f1: f * 0.96, dur: 0.32, vol: 0.18, delay: i * 0.15 })); },
  };

  /* ---------------- Konfeti ---------------- */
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
  function palette() {
    const s = getComputedStyle(document.documentElement);
    return ['--gold', '--teal', '--amber', '--magenta', '--blue', '--violet'].map((v) => s.getPropertyValue(v).trim() || '#f2a900');
  }
  function spawn(x, y, n, o) {
    if (reduce || !canvas) return;
    const cols = (o && o.colors) || palette();
    for (let i = 0; i < n; i++) {
      const a = o && o.rain ? Math.PI / 2 + (Math.random() - 0.5) * 0.6 : -Math.PI / 2 + (Math.random() - 0.5) * ((o && o.spread) || Math.PI * 1.6);
      const v = o && o.rain ? 1 + Math.random() * 2 : ((o && o.power) || 7) * (0.5 + Math.random() * 0.7);
      parts.push({
        x: o && o.rain ? Math.random() * host.clientWidth : x, y: o && o.rain ? -10 - Math.random() * 80 : y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        w: 5 + Math.random() * 6, h: 3 + Math.random() * 5,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4,
        col: cols[i % cols.length], life: 0, max: 90 + Math.random() * 60,
        shape: Math.random() < 0.25 ? 'star' : Math.random() < 0.5 ? 'circle' : 'rect',
      });
    }
    if (!running) { running = true; requestAnimationFrame(loop); }
  }
  function star(ctx, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? r * 0.45 : r, a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
  }
  function loop() {
    c2.setTransform(dpr, 0, 0, dpr, 0, 0);
    c2.clearRect(0, 0, canvas.width, canvas.height);
    parts = parts.filter((p) => p.life < p.max && p.y < host.clientHeight + 30);
    for (const p of parts) {
      p.life++; p.vy += 0.18; p.vx *= 0.985; p.vy *= 0.985;
      p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      c2.save();
      c2.globalAlpha = Math.min(1, (p.max - p.life) / 25);
      c2.translate(p.x, p.y); c2.rotate(p.rot);
      c2.fillStyle = p.col;
      if (p.shape === 'star') star(c2, p.w * 0.8);
      else if (p.shape === 'circle') { c2.beginPath(); c2.arc(0, 0, p.h * 0.7, 0, Math.PI * 2); c2.fill(); }
      else { c2.scale(1, Math.cos(p.life * 0.15)); c2.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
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
    el.animate([
      { transform: 'translate(-50%, -50%) scale(0.2) rotate(-12deg)', opacity: 0 },
      { transform: 'translate(-50%, -50%) scale(1.18) rotate(3deg)', opacity: 1, offset: 0.22 },
      { transform: 'translate(-50%, -50%) scale(1) rotate(-2deg)', opacity: 1, offset: 0.36 },
      { transform: 'translate(-50%, -58%) scale(1) rotate(-2deg)', opacity: 1, offset: 0.8 },
      { transform: 'translate(-50%, -80%) scale(0.9) rotate(-2deg)', opacity: 0 },
    ], { duration: life, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => el.remove();
  }

  function vibrate(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* yok say */ } }

  return { reduce, sound, attach, burst: (x, y, n, o) => spawn(x, y, n || 40, o), rain: (n) => spawn(0, 0, n || 120, { rain: true }), praise, vibrate };
})();
