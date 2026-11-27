import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:90])
    s = s.replace(old, new)

# ---------- Işın atışını ayrı işleve al ----------
a = s.index("      // Işınlar ve çarpma\n      setTimeout(() => {\n")
b = s.index("      }, D * 0.47);\n", a)
body = s[a + len("      // Işınlar ve çarpma\n      setTimeout(() => {\n"):b]
body = '\n'.join(line[4:] if line.startswith('    ') else line for line in body.split('\n'))
body = body.replace('palms().forEach(', 'sources.forEach(')
assert 'palms()' not in body
s = s[:a] + "      // Işınlar ve çarpma\n      setTimeout(() => beamShot(palms(), target, onImpact), D * 0.47);\n" + s[b + len("      }, D * 0.47);\n"):]
rep("  function heroAct(target, onImpact, D) {\n    return new Promise((resolve) => {", """  /* Avuçlardan hedefe iki gökkuşağı ışını; 150 ms sonra çarpma. */
  function beamShot(sources, target, onImpact) {
""" + body + """  }

  /* Prizmo videosu: yükselir, avuçlarında ışık toplar, patlatır, yukarı uçar. Patlama anında ışın hedefe gider. */
  let videoFailed = false;
  const VPALMS = [[0.2, 0.67], [0.77, 0.67]];
  function videoReady() {
    const box = $('heroVid'), v = box && box.querySelector('video');
    return !!v && !videoFailed && v.readyState >= 3;
  }
  function heroVideo(target, onImpact, rate) {
    return new Promise((resolve) => {
      const box = $('heroVid'), v = box.querySelector('video');
      box.getAnimations().forEach((x) => x.cancel());
      heroBusy = true; heroAt = performance.now();
      box.hidden = false;
      try { v.currentTime = 0; } catch (e) { /* yok say */ }
      v.playbackRate = rate;
      SND.hero();
      box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, fill: 'forwards' });
      let done = false, gathered = false, fired = false;
      const finish = () => {
        if (done) return;
        done = true;
        box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).onfinish = () => { box.hidden = true; v.pause(); };
        heroBusy = false;
        resolve();
      };
      const palms = () => {
        const pr = $('phone').getBoundingClientRect(), br = v.getBoundingClientRect();
        return VPALMS.map(([fx, fy]) => [br.left - pr.left + br.width * fx, br.top - pr.top + br.height * fy]);
      };
      const tick = () => {
        if (done) return;
        const t = v.currentTime;
        if (!gathered && t >= 1.25) { gathered = true; SND.tease(0.55 / rate); }
        if (!fired && t >= 1.85) { fired = true; scene.pulse('255,255,255', 1); J.vibrate([30, 50, 30]); beamShot(palms(), target, onImpact); }
        if (v.ended || t >= (v.duration || 3) - 0.08) finish(); else requestAnimationFrame(tick);
      };
      const started = v.play();
      if (started && started.then) {
        started.then(() => requestAnimationFrame(tick)).catch(() => {
          videoFailed = true; box.hidden = true; heroBusy = false;
          heroAct(target, onImpact, rate > 1 ? 1500 : 1900).then(resolve);
        });
      } else requestAnimationFrame(tick);
      setTimeout(finish, 3200 / rate + 900);
    });
  }

  function heroAct(target, onImpact, D) {
    if (!reduce && videoReady()) return heroVideo(target, onImpact, D && D < 1700 ? 1.3 : 1);
    return new Promise((resolve) => {""")

# Büyük anlar da videoyu kullansın
rep("""  function heroMoment() {
    const now = performance.now();
    if (heroBusy || now - heroAt < 6000 || reduce) return;""", """  function heroMoment() {
    const now = performance.now();
    if (heroBusy || now - heroAt < 6000 || reduce) return;
    if (videoReady()) {
      const vb = svg.viewBox.baseVal;
      heroAct(toPhone(vb.width / 2, vb.height * 0.42), () => { SND.reward(); }, 1900);
      return;
    }""")

# ---------- Video öğesi; yedek görsel artık videodan alınmış kare ----------
rep("""<div class="hero-fly" id="hero" aria-hidden="true" hidden><div class="hero-rays"></div><img src="img/kahraman-ucan.webp" alt=""></div>""",
    """<div class="hero-fly" id="hero" aria-hidden="true" hidden><div class="hero-rays"></div><img src="img/prizmo-ucus-kare.webp" alt=""></div>
            <div class="hero-vid" id="heroVid" aria-hidden="true" hidden><video src="img/prizmo-ucus.mp4" muted playsinline preload="auto"></video></div>""")
rep("const PALMS = [[0.36, 0.56], [0.88, 0.55]];", "const PALMS = [[0.27, 0.76], [0.72, 0.76]];")
rep(".hero-fly { position: absolute; left: 50%; bottom: 0; height: 88%; aspect-ratio: 518 / 760;",
    ".hero-vid { position: absolute; left: 0; right: 0; top: 50%; translate: 0 -52%; z-index: 3; pointer-events: none; }\n"
    ".hero-vid video { width: 100%; aspect-ratio: 600 / 480; display: block;\n"
    "  -webkit-mask-image: radial-gradient(ellipse 50% 50% at 50% 50%, #000 62%, transparent 100%); mask-image: radial-gradient(ellipse 50% 50% at 50% 50%, #000 62%, transparent 100%); }\n"
    ".hero-fly { position: absolute; left: 50%; bottom: 6%; width: 100%; aspect-ratio: 600 / 480;")
rep("  { const pre = new Image(); pre.src = $('hero').querySelector('img').src; }",
    "  { const pre = new Image(); pre.src = $('hero').querySelector('img').src; const v = $('heroVid').querySelector('video'); try { v.load(); } catch (e) { /* yok say */ } }")

open(p, 'w', encoding='utf-8').write(s)
print('patched')
