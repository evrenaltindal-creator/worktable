import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:90])
    s = s.replace(old, new)

# ---------- CSS ----------
rep(".intro-card .tag {", """.hero-fly { position: absolute; left: 50%; bottom: 0; height: 88%; aspect-ratio: 518 / 760; translate: -50% 0; z-index: 3; pointer-events: none; }
.hero-fly img { position: relative; width: 100%; height: 100%; display: block;
  -webkit-mask-image: radial-gradient(ellipse 50% 52% at 50% 48%, #000 58%, transparent 100%); mask-image: radial-gradient(ellipse 50% 52% at 50% 48%, #000 58%, transparent 100%); }
.hero-rays { position: absolute; left: 50%; top: 28%; width: 190%; aspect-ratio: 1; translate: -50% -50%; border-radius: 50%; opacity: 0;
  background: repeating-conic-gradient(from 0deg, #ff3355 0deg 7deg, transparent 7deg 13deg, #ffcc00 13deg 20deg, transparent 20deg 26deg, #00d47e 26deg 33deg, transparent 33deg 39deg, #00b4ff 39deg 46deg, transparent 46deg 52deg, #d946ef 52deg 59deg, transparent 59deg 65deg);
  -webkit-mask-image: radial-gradient(circle, #000 0%, rgba(0, 0, 0, 0.6) 30%, transparent 62%); mask-image: radial-gradient(circle, #000 0%, rgba(0, 0, 0, 0.6) 30%, transparent 62%); }
.intro-face { width: 58px; height: 58px; border-radius: 50%; padding: 3px; object-fit: cover;
  background: conic-gradient(#ff3355, #ff8400, #ffcc00, #00d47e, #00b4ff, #6366f1, #d946ef, #ff3355); }
.intro-card .tag {""")

# ---------- HTML ----------
rep("""              <div class="intro-card">
                <span class="tag" id="intro-tag">Yeni</span>""", """              <div class="intro-card">
                <img class="intro-face" src="img/kahraman-yuz-256.webp" alt="Prizmo" width="58" height="58">
                <span class="tag" id="intro-tag">Yeni</span>""")
rep("""            <div class="praise-layer" id="praise"></div>""", """            <div class="praise-layer" id="praise"></div>
            <div class="hero-fly" id="hero" aria-hidden="true" hidden><div class="hero-rays"></div><img src="img/kahraman-ucan.webp" alt=""></div>""")

# ---------- JS: kahraman anı ----------
rep("  function praise(text, kind, sub, ms) {", """  /* Prizmo: büyük anlarda uçarak gelir, prizma renkleri saçar, yukarı uçup gider. */
  let heroAt = -1e9, heroBusy = false;
  function heroMoment() {
    const now = performance.now();
    if (heroBusy || now - heroAt < 6000 || reduce) return;
    const hero = $('hero');
    if (!hero || !hero.animate) return;
    heroBusy = true; heroAt = now;
    hero.hidden = false;
    SND.hero();
    const D = 2500;
    const fly = hero.animate([
      { transform: 'translateY(70%) scale(0.5)', opacity: 0 },
      { transform: 'translateY(-4%) scale(1.03)', opacity: 1, offset: 0.22, easing: 'ease-out' },
      { transform: 'translateY(0%) scale(1)', opacity: 1, offset: 0.3, easing: 'ease-in-out' },
      { transform: 'translateY(-3%) scale(1)', opacity: 1, offset: 0.68, easing: 'cubic-bezier(.5,0,.8,.4)' },
      { transform: 'translateY(-125%) scale(0.78)', opacity: 0 },
    ], { duration: D, easing: 'linear' });
    hero.querySelector('.hero-rays').animate([
      { opacity: 0, transform: 'rotate(0deg) scale(0.4)' },
      { opacity: 0.95, transform: 'rotate(40deg) scale(1)', offset: 0.32 },
      { opacity: 0.7, transform: 'rotate(110deg) scale(1.08)', offset: 0.62 },
      { opacity: 0, transform: 'rotate(160deg) scale(1.2)' },
    ], { duration: D, easing: 'linear' });
    const spray = (count, power) => {
      const pr = $('phone').getBoundingClientRect(), hr = hero.getBoundingClientRect();
      const x = hr.left - pr.left + hr.width / 2, y = hr.top - pr.top + hr.height * 0.27;
      J.burst(x, y, count, { power, spread: Math.PI * 2 });
      shockwave(x, y, '#ffffff');
    };
    setTimeout(() => { spray(110, 11); SND.reward(); J.vibrate([30, 50, 30]); scene.pulse('255,255,255', 1); lightUp(); }, D * 0.3);
    setTimeout(() => { spray(70, 9); scene.pulse('200,120,255', 0.8); }, D * 0.5);
    fly.onfinish = () => { hero.hidden = true; heroBusy = false; };
  }
  function praise(text, kind, sub, ms) {""")

# Tetikleyiciler: bomba oku kırınca, 2+ taş kırılınca, 5'li seri
rep("""        const broke = res.events.filter((e) => e.type === 'breakArrow').length;""", """        const broke = res.events.filter((e) => e.type === 'breakArrow').length;
        const smashed = res.events.filter((e) => e.type === 'breakStone').length;""")
rep("""          J.vibrate(25);
        }""", """          J.vibrate(25);
        }
        if (st.arrows.length && (broke >= 1 || smashed >= 2 || streak >= 5)) heroMoment();""")
# Üçlü
rep("""      praise('ÜÇLÜ!', 'cool', '+2 çevirme', 1500);
      lightUp();""", """      praise('ÜÇLÜ!', 'cool', '+2 çevirme', 1500);
      lightUp();
      heroMoment();""")

# ---------- Otomatik sonraki seviye ----------
rep("""      say(`Seviye ${n} tamam!`, 'win', { label: 'Sonraki seviye →', onClick: () => start(n + 1) });""", """      if (hearts === 3) heroMoment();
      let left = 4;
      const label = () => `Sonraki seviye → ${left}`;
      const go = () => { clearInterval(autoNext); autoNext = 0; start(n + 1); };
      say(`Seviye ${n} tamam!`, 'win', { label: label(), onClick: go });
      clearInterval(autoNext);
      autoNext = setInterval(() => {
        left--;
        const b = $('msg').querySelector('button');
        if (b) b.textContent = label();
        if (left <= 0) go();
      }, 1000);""")
rep("""  function start(level) {
    n = Math.max(1, level | 0);""", """  let autoNext = 0;
  function start(level) {
    if (autoNext) { clearInterval(autoNext); autoNext = 0; }
    n = Math.max(1, level | 0);""")
rep("""  scene = J.scene($('scene'));""", """  scene = J.scene($('scene'));
  { const pre = new Image(); pre.src = $('hero').querySelector('img').src; }""")

open(p, 'w', encoding='utf-8').write(s)
print('patched')
