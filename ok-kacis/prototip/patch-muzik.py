"""Prizma: anlık üretilen, oyuna tepki veren arka plan müziği (juice) ve oyuna bağlanması (src)."""
import sys
juice_path, src_path = sys.argv[1], sys.argv[2]

def patch(path, pairs):
    s = open(path, encoding='utf-8').read()
    for old, new in pairs:
        n = s.count(old)
        assert n == 1, (path, n, old[:90])
        s = s.replace(old, new)
    open(path, 'w', encoding='utf-8').write(s)

MUSIC = r"""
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
    const VOL = 0.2;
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
"""

patch(juice_path, [
    ("  let ctx = null, master = null, noiseBuf = null, enabled = true;",
     "  let ctx = null, master = null, comp = null, noiseBuf = null, enabled = true;"),
    ("      const comp = ctx.createDynamicsCompressor();", "      comp = ctx.createDynamicsCompressor();"),
    ("  /* ---------------- 7 Renkli Metalik Konfeti ---------------- */", MUSIC + "\n  /* ---------------- 7 Renkli Metalik Konfeti ---------------- */"),
    ("  return { reduce, sound, attach, scene,", "  return { reduce, sound, music, attach, scene,"),
])

patch(src_path, [
    # Müzik düğmesi
    ("""          <button class="sound-btn" id="sound" type="button" aria-label="Sesi kapat"></button>""",
     """          <button class="sound-btn" id="music" type="button" aria-label="Müziği kapat"></button>
          <button class="sound-btn" id="sound" type="button" aria-label="Sesi kapat"></button>"""),
    ("""  $('sound').addEventListener('click', () => { SND.setEnabled(!SND.enabled); soundIcon(); SND.tap(); });""",
     """  $('sound').addEventListener('click', () => { SND.setEnabled(!SND.enabled); soundIcon(); SND.tap(); });
  const MUS = J.music;
  function musicIcon() {
    $('music').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.5V5l11-2v12.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="6.5" cy="17.5" r="2.6" fill="currentColor"/><circle cx="17.5" cy="15.5" r="2.6" fill="currentColor"/>' +
      (MUS.enabled ? '' : '<path d="M3 3l18 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>') + '</svg>';
    $('music').setAttribute('aria-label', MUS.enabled ? 'Müziği kapat' : 'Müziği aç');
  }
  $('music').addEventListener('click', () => { MUS.setEnabled(!MUS.enabled); musicIcon(); SND.tap(); });
  document.addEventListener('pointerdown', () => MUS.start());
  musicIcon();"""),
    # Seri → yoğunluk
    ("""        SND.exit(streak);""",
     """        SND.exit(streak);
        if (streak >= 2) MUS.intensity(streak >= 4 ? 2 : 1, 7000);"""),
    # Çark bekletirken gerilim
    ("""          if (!teasing) { teasing = true; r.box.classList.add('tease'); SND.tease(T2 / 1000); }""",
     """          if (!teasing) { teasing = true; r.box.classList.add('tease'); SND.tease(T2 / 1000); MUS.tension(true); }"""),
    ("""        if (done) { r.strip.style.filter = 'none'; r.box.classList.remove('tease'); resolve(); }""",
     """        if (done) { r.strip.style.filter = 'none'; r.box.classList.remove('tease'); if (teasing) MUS.tension(false); resolve(); }"""),
    # Kahraman anları ve büyük sesler
    ("""        scene.pulse('255,255,255', 1);
        J.vibrate([30, 50, 30]);
        if (clip.palms)""",
     """        scene.pulse('255,255,255', 1);
        J.vibrate([30, 50, 30]);
        MUS.swell(); MUS.intensity(2, 5000);
        if (clip.palms)"""),
    ("""      SND.win(); J.rain(170); J.vibrate([40, 60, 40]); lightUp();""",
     """      SND.win(); J.rain(170); J.vibrate([40, 60, 40]); lightUp(); MUS.duck(1.6);"""),
    ("""    if (hearts <= 0) { SND.lose();""", """    if (hearts <= 0) { SND.lose(); MUS.duck(1.4);"""),
])
print('patched')
