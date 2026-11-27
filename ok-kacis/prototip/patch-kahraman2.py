import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:90])
    s = s.replace(old, new)

# ---------- CSS ----------
rep(".intro-face {", """.beam-layer { position: absolute; left: 0; top: 0; pointer-events: none; z-index: 6; overflow: visible; }
.palm-glow { position: absolute; z-index: 6; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%; pointer-events: none;
  background: radial-gradient(circle, #ffffff 0%, rgba(255, 255, 255, 0.9) 22%, rgba(120, 220, 255, 0.55) 45%, rgba(217, 70, 239, 0) 72%); }
.intro-face {""")

# ---------- JS: kahraman hareketi ----------
rep("  function heroMoment() {", r"""  /* Prizmo'nun hareketi: uçarak gelir, avuçlarında ışık toplar, hedefe iki prizma ışını
     gönderir (çarpma anında onImpact çalışır), sonra yukarı uçup gider. */
  const PALMS = [[0.36, 0.56], [0.88, 0.55]];
  function heroAct(target, onImpact, D) {
    return new Promise((resolve) => {
      const hero = $('hero');
      if (reduce || !hero || !hero.animate) { if (onImpact) onImpact(); resolve(); return; }
      hero.getAnimations().forEach((x) => x.cancel());
      hero.querySelector('.hero-rays').getAnimations().forEach((x) => x.cancel());
      heroBusy = true; heroAt = performance.now();
      hero.hidden = false;
      SND.hero();
      D = D || 1800;
      const fly = hero.animate([
        { transform: 'translateY(70%) scale(0.5)', opacity: 0 },
        { transform: 'translateY(-4%) scale(1.03)', opacity: 1, offset: 0.24, easing: 'ease-out' },
        { transform: 'translateY(0%) scale(1)', opacity: 1, offset: 0.32, easing: 'ease-in-out' },
        { transform: 'translateY(-7%) scale(1.09)', opacity: 1, offset: 0.46, easing: 'ease-in' },
        { transform: 'translateY(3%) scale(1.01)', opacity: 1, offset: 0.52, easing: 'ease-out' },
        { transform: 'translateY(-2%) scale(1)', opacity: 1, offset: 0.72, easing: 'cubic-bezier(.5,0,.8,.4)' },
        { transform: 'translateY(-125%) scale(0.78)', opacity: 0 },
      ], { duration: D, easing: 'linear' });
      hero.querySelector('.hero-rays').animate([
        { opacity: 0, transform: 'rotate(0deg) scale(0.4)' },
        { opacity: 0.5, transform: 'rotate(30deg) scale(0.8)', offset: 0.32 },
        { opacity: 1, transform: 'rotate(70deg) scale(1.15)', offset: 0.5 },
        { opacity: 0.5, transform: 'rotate(120deg) scale(1.1)', offset: 0.72 },
        { opacity: 0, transform: 'rotate(160deg) scale(1.2)' },
      ], { duration: D, easing: 'linear' });
      const palms = () => {
        const pr = $('phone').getBoundingClientRect(), hr = hero.getBoundingClientRect();
        return PALMS.map(([fx, fy]) => [hr.left - pr.left + hr.width * fx, hr.top - pr.top + hr.height * fy]);
      };
      // Avuçlarda ışık toplanır
      setTimeout(() => {
        SND.tease(0.28);
        for (const [x, y] of palms()) {
          const g = document.createElement('div');
          g.className = 'palm-glow';
          g.style.left = x + 'px'; g.style.top = y + 'px';
          $('phone').appendChild(g);
          g.animate([{ transform: 'scale(0.1)', opacity: 0 }, { transform: 'scale(1.5)', opacity: 1, offset: 0.7 }, { transform: 'scale(0.6)', opacity: 0 }], { duration: D * 0.24, easing: 'ease-in' }).onfinish = () => g.remove();
        }
      }, D * 0.3);
      // Işınlar ve çarpma
      setTimeout(() => {
        const ph = $('phone'), w = ph.clientWidth, h = ph.clientHeight;
        const NSs = 'http://www.w3.org/2000/svg';
        const layer = document.createElementNS(NSs, 'svg');
        layer.setAttribute('class', 'beam-layer');
        layer.setAttribute('width', w); layer.setAttribute('height', h);
        layer.setAttribute('viewBox', `0 0 ${w} ${h}`);
        const defs = document.createElementNS(NSs, 'defs');
        layer.appendChild(defs);
        const f = document.createElementNS(NSs, 'filter');
        f.setAttribute('id', 'beamBlur'); f.setAttribute('x', '-50%'); f.setAttribute('y', '-50%'); f.setAttribute('width', '200%'); f.setAttribute('height', '200%');
        const fb = document.createElementNS(NSs, 'feGaussianBlur'); fb.setAttribute('stdDeviation', '5'); f.appendChild(fb); defs.appendChild(f);
        const [tx, ty] = target;
        palms().forEach(([x, y], i) => {
          const gr = document.createElementNS(NSs, 'linearGradient');
          gr.setAttribute('id', 'beamG' + i); gr.setAttribute('gradientUnits', 'userSpaceOnUse');
          gr.setAttribute('x1', x); gr.setAttribute('y1', y); gr.setAttribute('x2', tx); gr.setAttribute('y2', ty);
          ['#ff3355', '#ff8400', '#ffcc00', '#00d47e', '#00b4ff', '#6366f1', '#d946ef'].forEach((c, k) => {
            const stop = document.createElementNS(NSs, 'stop'); stop.setAttribute('offset', String(k / 6)); stop.setAttribute('stop-color', c); gr.appendChild(stop);
          });
          defs.appendChild(gr);
          const d = `M${x} ${y} L${tx} ${ty}`;
          [['#ffffff', 16, 0.55, 'url(#beamBlur)'], ['url(#beamG' + i + ')', 7, 1, ''], ['#ffffff', 2.2, 0.95, '']].forEach(([stroke, sw, op, filter]) => {
            const path = document.createElementNS(NSs, 'path');
            path.setAttribute('d', d); path.setAttribute('stroke', stroke); path.setAttribute('stroke-width', sw);
            path.setAttribute('stroke-linecap', 'round'); path.setAttribute('fill', 'none'); path.setAttribute('opacity', op);
            path.setAttribute('pathLength', '1'); path.setAttribute('stroke-dasharray', '1');
            if (filter) path.setAttribute('filter', filter);
            layer.appendChild(path);
            path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0, offset: 0.3 }, { strokeDashoffset: 0 }], { duration: 520, easing: 'ease-out', fill: 'forwards' });
          });
        });
        ph.appendChild(layer);
        layer.animate([{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], { duration: 560 }).onfinish = () => layer.remove();
        SND.warp();
        setTimeout(() => {
          shockwave(tx, ty, '#ffffff');
          J.burst(tx, ty, 70, { power: 9, spread: Math.PI * 2 });
          scene.pulse('255,255,255', 1);
          lightUp();
          if (onImpact) onImpact();
        }, 150);
      }, D * 0.47);
      fly.onfinish = () => { hero.hidden = true; heroBusy = false; resolve(); };
    });
  }

  function heroMoment() {""")

# Bomba gücü: önce Prizmo gelir, okun üstüne ışın gönderir, sonra bombalı ok fırlar
rep("""  function fire(a) {
    if (busy || spinning || hearts <= 0) return;
    clearPath();
    const power = armed;""", """  function fire(a) {
    if (busy || spinning || hearts <= 0) return;
    clearPath();
    const power = armed;
    if (power === 'bomb' && !a.charged && !reduce) {
      a.charged = true;
      busy = true; hud();
      say('Prizmo bombayı hazırlıyor…');
      heroAct(toPhone(X(a.c), Y(a.r)), () => { a.body.style.filter = 'drop-shadow(0 0 6px #ffcc00)'; SND.boom(); shake(); }, 1500)
        .then(() => { busy = false; fire(a); });
      return;
    }""")

# Bölüm sonu: her seviyede Prizmo gelir, tahtadaki her şeyi prizma kırıntılarına çevirir
rep("""      if (hearts === 3) heroMoment();""", """      heroFinale();""")
rep("  function praise(text, kind, sub, ms) {", """  function heroFinale() {
    const vb = svg.viewBox.baseVal;
    heroAct(toPhone(vb.width / 2, vb.height / 2), () => {
      SND.boom(); shake(); J.vibrate([40, 60, 40]);
      let i = 0;
      for (const k in tileNodes) {
        const node = tileNodes[k];
        const [r, c] = k.split(',').map(Number);
        const [px, py] = toPhone(X(c), Y(r));
        setTimeout(() => {
          J.burst(px, py, 14, { power: 6, spread: Math.PI * 2 });
          if (node.animate && !reduce) {
            node.style.transformOrigin = `${X(c)}px ${Y(r)}px`;
            node.animate([{ scale: '1', opacity: 1 }, { scale: '1.4', opacity: 0 }], { duration: 260, fill: 'forwards' });
          }
        }, i++ * 40);
      }
    }, 1900);
  }
  function praise(text, kind, sub, ms) {""", count=1)

# Yeni seviyede oklar kendi kenarlarından uçarak yerlerine döner, karolar belirir
rep("""    drawBoard(); buildReels(); buildPowers(); syncSlots(); hud();""", """    drawBoard(); buildReels(); buildPowers(); syncSlots(); hud();
    const settle = arrive();
    if (settle) { busy = true; hud(); setTimeout(() => { busy = false; hud(); }, settle); }""")
rep("  let autoNext = 0;", """  function arrive() {
    if (reduce || !svg.animate) return 0;
    const S = L.size;
    let i = 0;
    for (const k in tileNodes) {
      const [r, c] = k.split(',').map(Number);
      const g = tileNodes[k];
      g.style.transformOrigin = `${X(c)}px ${Y(r)}px`;
      g.animate([{ scale: '0', opacity: 0 }, { scale: '1.15', opacity: 1, offset: 0.7 }, { scale: '1', opacity: 1 }], { duration: 360, delay: 40 + i++ * 35, easing: 'ease-out', fill: 'backwards' });
    }
    const list = st.arrows.slice().sort((p, q) => p.r - q.r || p.c - q.c);
    list.forEach((a, j) => {
      const [dr, dc] = STEP[a.d];
      const cells = dr > 0 ? S - a.r : dr < 0 ? a.r + 1 : dc > 0 ? S - a.c : a.c + 1;
      const dist = cells * C + 40;
      a.node.animate([
        { translate: `${dc * dist}px ${dr * dist}px`, opacity: 0 },
        { translate: `${-dc * 7}px ${-dr * 7}px`, opacity: 1, offset: 0.78 },
        { translate: '0px 0px', opacity: 1 },
      ], { duration: 520, delay: 180 + j * 45, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
    });
    SND.whir();
    setTimeout(() => SND.whir(), 260);
    return 180 + list.length * 45 + 520;
  }
  let autoNext = 0;""")

open(p, 'w', encoding='utf-8').write(s)
print('patched')
