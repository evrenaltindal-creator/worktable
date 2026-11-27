/*
 * Prizmo — oyun arayüzü: tahta çizimi, çark, güçler, Prizmo kahraman anları,
 * seviye ve zamana karşı modları, menü ve ayarlar.
 * Kurallar ve seviye üretimi prizma.js'te; ses/konfeti/müzik prizma-juice.js'te;
 * metinler prizmo-i18n.js'te.
 */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const C = 56, M = 28;
  const STEP = Prizma.STEP;
  const ANG = { R: 0, D: 90, L: 180, U: -90 };
  const COLORSETS = { 1: ['blue'], 2: ['teal', 'amber'], 3: ['teal', 'magenta', 'amber'], 4: ['teal', 'amber', 'magenta', 'blue'] };
  const I18N = window.PrizmoI18n, tt = I18N.t;
  const powerName = (p) => tt('power_' + p);
  const UNLOCK = { bomb: 11, ghost: 21, portal: 31 };
  const REEL_UNLOCK = [1, 4, 9];
  const $ = (id) => document.getElementById(id);
  const svg = $('board');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* yok say */ } },
  };

  const J = window.Juice, SND = J.sound;
  let streak = 0, lastExit = 0, icUid = 0;
  const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim();
  function toPhone(x, y) {
    const pr = $('phone').getBoundingClientRect(), sr = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
    return [sr.left - pr.left + (x * sr.width) / vb.width, sr.top - pr.top + (y * sr.height) / vb.height];
  }
  function centerOf(node) {
    const pr = $('phone').getBoundingClientRect(), r = node.getBoundingClientRect();
    return [r.left - pr.left + r.width / 2, r.top - pr.top + r.height / 2];
  }
  let scene = { pulse() {} };
  /* Prizmo: büyük anlarda uçarak gelir, prizma renkleri saçar, yukarı uçup gider. */
  let heroAt = -1e9, heroBusy = false;
  /* Prizmo'nun hareketi: uçarak gelir, avuçlarında ışık toplar, hedefe iki prizma ışını
     gönderir (çarpma anında onImpact çalışır), sonra yukarı uçup gider. */
  const PALMS = [[0.27, 0.76], [0.72, 0.76]];
  /* Avuçlardan hedefe iki gökkuşağı ışını; 150 ms sonra çarpma. */
  function beamShot(sources, target, onImpact) {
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
    sources.forEach(([x, y], i) => {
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
  }

  /* Prizmo videosu: yükselir, avuçlarında ışık toplar, patlatır, yukarı uçar. Patlama anında ışın hedefe gider. */
  /* Prizmo klipleri: fly = ışın atar, rain = gökkuşağı yağdırır, shield = kalkan açar. Zamanlar saniye. */
  const CLIPS = {
    fly: { gather: 1.25, impact: 1.85, palms: [[0.2, 0.67], [0.77, 0.67]] },
    rain: { gather: 1.15, impact: 1.5 },
    shield: { gather: 1.05, impact: 1.42 },
  };
  const videoFailed = {};
  let heroToken = 0;
  const clipEl = (kind) => { const box = $('heroVid'); return box && box.querySelector(`video[data-kind="${kind}"]`); };
  function videoReady(kind) {
    kind = kind || 'fly';
    const v = clipEl(kind);
    return !!v && !videoFailed[kind] && v.readyState >= 3;
  }
  function heroVideo(target, onImpact, rate, kind) {
    kind = kind || 'fly';
    const clip = CLIPS[kind];
    return new Promise((resolve) => {
      const box = $('heroVid'), v = clipEl(kind), token = ++heroToken;
      box.getAnimations().forEach((x) => x.cancel());
      box.querySelectorAll('video').forEach((x) => { if (x !== v) { x.pause(); x.classList.remove('on'); } });
      v.classList.add('on');
      heroBusy = true; heroAt = performance.now();
      box.hidden = false;
      try { v.currentTime = 0; } catch (e) { /* yok say */ }
      v.playbackRate = rate;
      SND.hero();
      box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, fill: 'forwards' });
      let done = false, gathered = false, fired = false;
      const palms = () => {
        const pr = $('phone').getBoundingClientRect(), br = v.getBoundingClientRect();
        return clip.palms.map(([fx, fy]) => [br.left - pr.left + br.width * fx, br.top - pr.top + br.height * fy]);
      };
      const impact = () => {
        if (fired) return;
        fired = true;
        scene.pulse('255,255,255', 1);
        J.vibrate([30, 50, 30]);
        MUS.swell(); MUS.intensity(2, 5000);
        if (clip.palms) beamShot(palms(), target, onImpact);
        else { lightUp(); if (onImpact) onImpact(); }
      };
      const finish = () => {
        if (done) return;
        done = true;
        if (!fired) impact();
        if (token === heroToken) {
          box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).onfinish = () => { if (token === heroToken) { box.hidden = true; v.pause(); } };
          heroBusy = false;
        }
        resolve();
      };
      const tick = () => {
        if (done) return;
        if (token !== heroToken) { finish(); return; }
        const t = v.currentTime;
        if (!gathered && t >= clip.gather) { gathered = true; SND.tease(Math.max(0.3, (clip.impact - clip.gather) / rate)); }
        if (t >= clip.impact) impact();
        if (v.ended || t >= (v.duration || 3) - 0.08) finish(); else requestAnimationFrame(tick);
      };
      const started = v.play();
      if (started && started.then) {
        started.then(() => requestAnimationFrame(tick)).catch(() => {
          videoFailed[kind] = true; box.hidden = true; heroBusy = false;
          heroAct(target, onImpact, rate > 1 ? 1500 : 1900).then(resolve);
        });
      } else requestAnimationFrame(tick);
      setTimeout(finish, 3200 / rate + 900);
    });
  }
  /* Klip hazırsa onu, değilse ışınlı uçuşu oynatır. */
  function heroPlay(kind, target, onImpact) {
    if (!reduce && videoReady(kind)) return heroVideo(target, onImpact, 1, kind);
    return heroAct(target, onImpact, 1900);
  }

  function heroAct(target, onImpact, D) {
    if (!reduce && videoReady('fly')) return heroVideo(target, onImpact, D && D < 1700 ? 1.3 : 1, 'fly');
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
      setTimeout(() => beamShot(palms(), target, onImpact), D * 0.47);
      fly.onfinish = () => { hero.hidden = true; heroBusy = false; resolve(); };
    });
  }

  function heroMoment() {
    const now = performance.now();
    if (heroBusy || now - heroAt < 6000 || reduce) return;
    if (videoReady('fly')) {
      const vb = svg.viewBox.baseVal;
      heroAct(toPhone(vb.width / 2, vb.height * 0.42), () => { SND.reward(); }, 1900);
      return;
    }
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
  function heroFinale() {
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
  function praise(text, kind, sub, ms) {
    scene.pulse(kind === 'cool' ? '50,210,255' : kind === 'pink' ? '255,65,155' : '255,212,45', 0.78);
    const layer = $('praise');
    layer.textContent = '';
    J.praise(layer, text, { kind, sub, ms });
  }
  let L, st, n, hearts, spins, held, starSlots, inv, armed, busy, spinning, freeSpinUsed, layer, tileNodes, slotNodes, reels, shownSym;

  const el = (name, attrs, parent) => {
    const node = document.createElementNS(NS, name);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  };
  const X = (c) => M + c * C + C / 2;
  const Y = (r) => M + r * C + C / 2;
  const colorVar = (i) => `var(--${COLORSETS[L.colors][i]})`;
  const colorName = (i) => tt('color_' + COLORSETS[L.colors][i]);

  /* ---------- canlı 3B yüksek kontrastlı simgeler ---------- */
  function icon(kind, size) {
    const s = size || 40;
    const u = ++icUid;
    if (kind === 'bomb') {
      return `<svg viewBox="0 0 40 40" width="${s}" height="${s}" aria-hidden="true"><defs>` +
        `<radialGradient id="ib${u}" cx="34%" cy="30%" r="68%"><stop offset="0%" stop-color="#9ca8c4"/><stop offset="28%" stop-color="#3c465e"/><stop offset="72%" stop-color="#171c29"/><stop offset="100%" stop-color="#080a12"/></radialGradient>` +
        `<linearGradient id="ic${u}" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#b86b00"/><stop offset="45%" stop-color="#ffe159"/><stop offset="100%" stop-color="#8c4d00"/></linearGradient>` +
        `<radialGradient id="is${u}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffffff"/><stop offset="42%" stop-color="#ffe033"/><stop offset="100%" stop-color="#ff3300" stop-opacity="0"/></radialGradient></defs>` +
        `<ellipse cx="18" cy="35" rx="10" ry="2.6" fill="#090a1a" opacity="0.38"/>` +
        `<circle cx="18" cy="24" r="11.5" fill="url(#ib${u})"/>` +
        `<ellipse cx="13.8" cy="19.5" rx="3.8" ry="2.2" fill="#ffffff" opacity="0.62" transform="rotate(-34 13.8 19.5)"/>` +
        `<path d="M13 33.2A10.5 10.5 0 0 0 26.5 30" fill="none" stroke="#ff8800" stroke-width="1.3" opacity="0.55" stroke-linecap="round"/>` +
        `<rect x="14.2" y="10.2" width="7.6" height="4.2" rx="1.4" fill="url(#ic${u})"/>` +
        `<path d="M18.5 10.4 Q 23 4.5 29.5 8" fill="none" stroke="#c98d36" stroke-width="2.4" stroke-linecap="round"/>` +
        `<circle cx="30" cy="8.2" r="7" fill="url(#is${u})"/>` +
        `<path d="M30 3L31 7.2L35.2 8.2L31 9.2L30 13.4L29 9.2L24.8 8.2L29 7.2Z" fill="#fffce0"/></svg>`;
    }
    if (kind === 'ghost') {
      return `<svg viewBox="0 0 40 40" width="${s}" height="${s}" aria-hidden="true"><defs>` +
        `<radialGradient id="ig${u}" cx="38%" cy="28%" r="72%"><stop offset="0%" stop-color="#ffffff"/><stop offset="50%" stop-color="#baf3ff"/><stop offset="100%" stop-color="#00b4ff"/></radialGradient>` +
        `<linearGradient id="ig2_${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.9"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/></linearGradient></defs>` +
        `<ellipse cx="20" cy="36.2" rx="9" ry="2.2" fill="#004488" opacity="0.28"/>` +
        `<path d="M9 33.5V17.5a11 11 0 0 1 22 0v16l-3.7-3.2-3.6 3.2-3.7-3.2-3.6 3.2-3.7-3.2z" fill="url(#ig${u})" stroke="#0077cc" stroke-width="1.6" stroke-linejoin="round"/>` +
        `<path d="M12.5 17a7.5 7.5 0 0 1 15 0v4c-4-2-11-2-15 0z" fill="url(#ig2_${u})" opacity="0.75"/>` +
        `<ellipse cx="16" cy="18.8" rx="2.3" ry="2.8" fill="#0e1633"/><ellipse cx="24" cy="18.8" rx="2.3" ry="2.8" fill="#0e1633"/>` +
        `<circle cx="15.2" cy="17.7" r="0.9" fill="#ffffff"/><circle cx="23.2" cy="17.7" r="0.9" fill="#ffffff"/></svg>`;
    }
    if (kind === 'portal') {
      return `<svg viewBox="0 0 40 40" width="${s}" height="${s}" aria-hidden="true"><defs>` +
        `<radialGradient id="ip${u}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffffff"/><stop offset="28%" stop-color="#f099ff"/><stop offset="68%" stop-color="#9b26ff"/><stop offset="100%" stop-color="#29045c"/></radialGradient>` +
        `<linearGradient id="ipr${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff75d8"/><stop offset="50%" stop-color="#a842ff"/><stop offset="100%" stop-color="#3b0780"/></linearGradient></defs>` +
        `<circle cx="20" cy="20" r="15.5" fill="url(#ip${u})" stroke="url(#ipr${u})" stroke-width="3.2"/>` +
        `<path d="M10.5 16.5A10 10 0 0 1 26.5 12" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.9"/>` +
        `<path d="M29.5 23.5A10 10 0 0 1 13.5 28" fill="none" stroke="#ff99f0" stroke-width="1.8" stroke-linecap="round" opacity="0.85"/>` +
        `<circle cx="20" cy="20" r="4.5" fill="#ffffff" opacity="0.95"/></svg>`;
    }
    if (kind === 'star') {
      return `<svg viewBox="0 0 40 40" width="${s}" height="${s}" aria-hidden="true"><defs>` +
        `<linearGradient id="ist${u}" x1="0" y1="0" x2="0.8" y2="1"><stop offset="0%" stop-color="#fff9b8"/><stop offset="45%" stop-color="#ffd000"/><stop offset="100%" stop-color="#ff7700"/></linearGradient></defs>` +
        `<path d="M20 3.8l4.7 10.1 11 1.3-8.2 7.5 2.2 10.9L20 28.2 10.3 33.6l2.2-10.9-8.2-7.5 11-1.3z" fill="url(#ist${u})" stroke="#b84d00" stroke-width="1.4" stroke-linejoin="round"/>` +
        `<path d="M20 4.5v15.8l-14.5-4.7 9.8-1.1z" fill="#ffffff" opacity="0.4"/>` +
        `<path d="M20 20.3l9.5 12.8-9.5-5.1z" fill="#993d00" opacity="0.28"/></svg>`;
    }
    if (kind === '.') {
      return `<svg viewBox="0 0 40 40" width="${s}" height="${s}" aria-hidden="true">` +
        `<rect x="7" y="7" width="26" height="26" rx="7" fill="rgba(49,46,129,0.12)" stroke="#3b4677" stroke-width="2.8" stroke-dasharray="4.5 3.5"/>` +
        `<circle cx="20" cy="20" r="2.8" fill="#3b4677"/></svg>`;
    }
    if (kind === 'lock') {
      return `<svg viewBox="0 0 40 40" width="${s}" height="${s}" aria-hidden="true"><defs>` +
        `<linearGradient id="il${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe570"/><stop offset="55%" stop-color="#ff9d00"/><stop offset="100%" stop-color="#b35300"/></linearGradient></defs>` +
        `<path d="M14.5 18v-4.2a5.5 5.5 0 0 1 11 0V18" fill="none" stroke="#cbd5f5" stroke-width="3.2" stroke-linecap="round"/>` +
        `<rect x="10.5" y="17.5" width="19" height="15" rx="3.5" fill="url(#il${u})" stroke="#fff3b0" stroke-width="0.9"/>` +
        `<circle cx="20" cy="24" r="2" fill="#2e1500"/><path d="M20 25v3.2" stroke="#2e1500" stroke-width="1.8" stroke-linecap="round"/></svg>`;
    }
    const rot = kind === '/' ? 0 : 90;
    return `<svg viewBox="0 0 40 40" width="${s}" height="${s}" aria-hidden="true"><defs>` +
      `<linearGradient id="im${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="32%" stop-color="#e8edf6"/><stop offset="70%" stop-color="#a7b4cc"/><stop offset="100%" stop-color="#5f6c88"/></linearGradient></defs>` +
      `<g transform="rotate(${rot} 20 20)">` +
      `<line x1="8.5" y1="32.5" x2="32.5" y2="8.5" stroke="#2b3347" stroke-width="8.5" stroke-linecap="round"/>` +
      `<line x1="8" y1="31.5" x2="31.5" y2="8" stroke="url(#im${u})" stroke-width="6.5" stroke-linecap="round"/>` +
      `<line x1="11" y1="27.5" x2="27.5" y2="11" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.94"/>` +
      `<circle cx="20" cy="20" r="2.7" fill="#ffffff" stroke="#4b5670" stroke-width="1.2"/></g></svg>`;
  }
  document.querySelectorAll('[data-icon]').forEach((node) => { node.outerHTML = icon(node.dataset.icon, 36); });

  /* ---------- yüksek kontrastlı koyu çivit-kadife prizma tahtası ---------- */
  function drawBoard() {
    const S = L.size, W = S * C + 2 * M, B = S * C;
    svg.setAttribute('viewBox', `0 0 ${W} ${W}`);
    svg.textContent = '';
    const defs = el('defs', {}, svg);

    // Yöne bağlı yüksek kontrastlı üst-sol stüdyo ışığı degradeleri (oklar için)
    const LIGHT = { R: [0, 1], D: [1, 0], L: [0, -1], U: [-1, 0] };
    COLORSETS[L.colors].forEach((name, i) => {
      for (const d in LIGHT) {
        const [vx, vy] = LIGHT[d];
        const gr = el('linearGradient', { id: `g${i}${d}`, x1: 0.5 - vx * 0.52, y1: 0.5 - vy * 0.52, x2: 0.5 + vx * 0.52, y2: 0.5 + vy * 0.52 }, defs);
        el('stop', { offset: '0', style: `stop-color: color-mix(in srgb, var(--${name}) 32%, #ffffff)` }, gr);
        el('stop', { offset: '0.36', style: `stop-color: color-mix(in srgb, var(--${name}) 88%, #ffffff)` }, gr);
        el('stop', { offset: '0.74', style: `stop-color: var(--${name})` }, gr);
        el('stop', { offset: '1', style: `stop-color: color-mix(in srgb, var(--${name}) 65%, #06061a)` }, gr);
      }
    });

    const soft = el('filter', { id: 'soft', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
    el('feGaussianBlur', { stdDeviation: 2.6 }, soft);
    const softLg = el('filter', { id: 'softLg', x: '-40%', y: '-40%', width: '180%', height: '180%' }, defs);
    el('feGaussianBlur', { stdDeviation: 5.5 }, softLg);

    const lin = (id, stops, x2, y2) => {
      const gr = el('linearGradient', { id, x1: 0, y1: 0, x2: x2 == null ? 0 : x2, y2: y2 == null ? 1 : y2 }, defs);
      stops.forEach(([o, c, op]) => el('stop', { offset: o, style: `stop-color: ${c}; stop-opacity: ${op == null ? 1 : op}` }, gr));
    };
    const rad = (id, stops, cx, cy, r) => {
      const gr = el('radialGradient', { id, cx, cy, r: r || 0.65 }, defs);
      stops.forEach(([o, c, op]) => el('stop', { offset: o, style: `stop-color: ${c}; stop-opacity: ${op == null ? 1 : op}` }, gr));
    };

    // Canlı gökkuşağı çerçeve ve yüksek kontrastlı koyu çivit tahta malzemeleri
    lin('prismRim', [['0', '#ff3355'], ['0.2', '#ff8400'], ['0.4', '#ffcc00'], ['0.6', '#00d47e'], ['0.8', '#00b4ff'], ['1', '#a842ff']], 1, 1);
    lin('chassis', [['0', '#2b245e'], ['0.5', '#191642'], ['1', '#0e0c29']], 0.25, 1);
    lin('chromeCap', [['0', '#ffffff'], ['0.45', '#b8c7e8'], ['1', '#4d5c85']], 1, 1);
    rad('trayBed', [['0', '#2f3a6b'], ['0.6', '#212952'], ['1', '#151a38']], 0.35, 0.26, 0.9);
    lin('stoneTop', [['0', '#a4b2cf'], ['0.45', '#7382a3'], ['1', '#475370']], 0.28, 1);
    lin('padTop', [['0', '#ffffff'], ['0.55', '#e8efff'], ['1', '#c6d4f2']], 0.2, 1);
    lin('mirrorGlass', [['0', '#ffffff'], ['0.3', '#eef2f9'], ['0.62', '#b3bfd6'], ['1', '#66738f']], 0, 1);
    lin('brass', [['0', '#9e5800'], ['0.38', '#ffe666'], ['0.68', '#ff9900'], ['1', '#6e3800']], 1, 0);
    rad('bombBall', [['0', '#b2bed9'], ['0.24', '#46506b'], ['0.68', '#1a2030'], ['0.92', '#0a0d17'], ['1', '#45547a']], 0.34, 0.28, 0.68);
    rad('emberGlow', [['0', '#ffffff', 1], ['0.35', '#ffe033', 0.96], ['0.75', '#ff4500', 0.55], ['1', '#ff2200', 0]], 0.5, 0.5, 0.5);
    rad('gateGlow', [['0', '#c052ff', 0.68], ['0.6', '#a842ff', 0.2], ['1', '#a842ff', 0]], 0.5, 0.5, 0.5);
    rad('gateCore', [['0', '#ffffff'], ['0.22', '#f2a8ff'], ['0.54', '#9424ff'], ['0.86', '#2a065e'], ['1', '#110229']], 0.5, 0.5, 0.52);
    rad('slotWell', [['0', '#181f42'], ['0.72', '#263061'], ['1', '#3b4a8c']], 0.5, 0.55, 0.68);
    // 3 çark yuvası için farklı canlı rozet renkleri
    rad('badge0', [['0', '#70eeff'], ['0.55', '#0099ff'], ['1', '#0047a3']], 0.34, 0.28, 0.72);
    rad('badge1', [['0', '#ff99cc'], ['0.55', '#ff2b85'], ['1', '#990044']], 0.34, 0.28, 0.72);
    rad('badge2', [['0', '#ffea75'], ['0.55', '#ff8800'], ['1', '#a34400']], 0.34, 0.28, 0.72);

    // 1. Dış şasi gölgesi ve gökkuşağı şeritli koyu çerçeve
    el('rect', { x: M - 11, y: M - 4, width: B + 22, height: B + 23, rx: 17, fill: '#050412', opacity: 0.72, filter: 'url(#softLg)' }, svg);
    el('rect', { x: M - 12, y: M - 12, width: B + 24, height: B + 24, rx: 16, fill: 'url(#chassis)', stroke: 'url(#prismRim)', 'stroke-width': 1.6 }, svg);

    // 2. Koyu çivit-kadife dama desenli yüksek kontrastlı oyun yatağı (ne beyaz ne sepya!)
    el('rect', { x: M - 1.5, y: M - 1.5, width: B + 3, height: B + 3, rx: 9.5, fill: '#0b0d24' }, svg);
    el('rect', { x: M, y: M, width: B, height: B, rx: 8, fill: 'url(#trayBed)' }, svg);

    const checker = el('g', { 'pointer-events': 'none' }, svg);
    for (let r = 0; r < S; r++) {
      for (let c = 0; c < S; c++) {
        if ((r + c) % 2 === 1) {
          el('rect', { x: M + c * C, y: M + r * C, width: C, height: C, fill: '#0e132e', opacity: 0.32 }, checker);
        } else {
          el('rect', { x: M + c * C, y: M + r * C, width: C, height: C, fill: '#6c82d4', opacity: 0.1 }, checker);
        }
      }
    }
    // İç girinti çerçeve gölgesi
    el('rect', { x: M + 0.5, y: M + 0.5, width: B - 1, height: B - 1, rx: 8, fill: 'none', stroke: 'rgba(6,8,24,0.65)', 'stroke-width': 2.2 }, svg);

    // 3. Parlak ince ızgara çizgileri ve kesişim yıldız noktaları
    const grid = el('g', { 'pointer-events': 'none' }, svg);
    for (let i = 1; i < S; i++) {
      const p = M + i * C;
      el('line', { x1: p, y1: M + 2, x2: p, y2: M + B - 2, stroke: 'rgba(155,178,255,0.16)', 'stroke-width': 1 }, grid);
      el('line', { x1: M + 2, y1: p, x2: M + B - 2, y2: p, stroke: 'rgba(155,178,255,0.16)', 'stroke-width': 1 }, grid);
    }
    for (let r = 1; r < S; r++) {
      for (let c = 1; c < S; c++) {
        el('circle', { cx: M + c * C, cy: M + r * C, r: 1.35, fill: 'rgba(195,212,255,0.38)' }, grid);
      }
    }

    // 4. Dört kenar parlak neon-kristal ışık rayları ve krom köşe başlıkları
    const E = M + B, g = 10, sd = L.sides;
    const rail = (d, col, horizontal) => {
      el('path', { d, stroke: col, 'stroke-width': g + 10, 'stroke-linecap': 'round', fill: 'none', opacity: 0.34, filter: 'url(#soft)' }, svg);
      el('path', { d, transform: horizontal ? 'translate(0 3)' : 'translate(2.5 2)', style: `stroke: color-mix(in srgb, ${col} 40%, #050514)`, 'stroke-width': g + 1.2, 'stroke-linecap': 'round', fill: 'none' }, svg);
      el('path', { d, stroke: col, 'stroke-width': g, 'stroke-linecap': 'round', fill: 'none' }, svg);
      el('path', { d, transform: horizontal ? 'translate(0 -1.3)' : 'translate(-1.3 0)', style: `stroke: color-mix(in srgb, ${col} 35%, #ffffff)`, 'stroke-width': g * 0.44, 'stroke-linecap': 'round', fill: 'none', opacity: 0.85 }, svg);
      el('path', { d, transform: horizontal ? 'translate(0 -2.5)' : 'translate(-2.4 0)', stroke: '#ffffff', 'stroke-width': 1.6, 'stroke-linecap': 'round', fill: 'none', opacity: 0.9 }, svg);
    };
    rail(`M${M + 4} ${M - g / 2 - 1}H${E - 4}`, colorVar(sd.U), true);
    rail(`M${E + g / 2 + 1} ${M + 4}V${E - 4}`, colorVar(sd.R), false);
    rail(`M${M - g / 2 - 1} ${M + 4}V${E - 4}`, colorVar(sd.L), false);
    rail(`M${M + 4} ${E + g / 2 + 1}H${E - 4}`, colorVar(sd.D), true);

    const corners = [[M - 5, M - 5], [E + 5, M - 5], [M - 5, E + 5], [E + 5, E + 5]];
    for (const [cx, cy] of corners) {
      const cg = el('g', { transform: `translate(${cx} ${cy})` }, svg);
      el('circle', { r: 6.4, fill: '#060514', opacity: 0.65, cy: 1.6 }, cg);
      el('circle', { r: 6, fill: 'url(#chromeCap)', stroke: '#ffffff', 'stroke-width': 0.8 }, cg);
      el('circle', { r: 2.1, fill: '#35406b' }, cg);
      el('line', { x1: -1.4, y1: -1.4, x2: 1.4, y2: 1.4, stroke: '#ffffff', 'stroke-width': 0.8 }, cg);
    }

    layer = { tiles: el('g', {}, svg), path: el('g', {}, svg), arrows: el('g', {}, svg), fx: el('g', { 'pointer-events': 'none' }, svg) };
    tileNodes = {}; slotNodes = [];
    for (const k in st.tiles) drawTile(k, st.tiles[k]);
    drawArrows();
  }

  function cellBox(g, extra) {
    return el('rect', Object.assign({ x: -C / 2 + 3.5, y: -C / 2 + 3.5, width: C - 7, height: C - 7, rx: 8, fill: '#eef4ff', opacity: 0.95 }, extra || {}), g);
  }
  function pedestal(g) {
    el('rect', { x: -C / 2 + 4.5, y: -C / 2 + 9.5, width: C - 9, height: C - 9, rx: 9, fill: '#06081a', opacity: 0.5, filter: 'url(#soft)' }, g);
    for (let q = 4; q >= 1; q--) {
      el('rect', { x: -C / 2 + 3.5, y: -C / 2 + 3.5 + q, width: C - 7, height: C - 7, rx: 8, style: `fill: color-mix(in srgb, #8ea2d6 ${42 + q * 8}%, #161c3d)` }, g);
    }
    const top = cellBox(g, { opacity: 1, fill: 'url(#padTop)', stroke: '#ffffff', 'stroke-width': 1 });
    for (const [sx, sy] of [[-18, -18], [18, -18], [-18, 18], [18, 18]]) {
      el('circle', { cx: sx, cy: sy, r: 1.5, fill: '#6c80b8' }, g);
      el('circle', { cx: sx - 0.35, cy: sy - 0.35, r: 0.55, fill: '#ffffff', opacity: 0.9 }, g);
    }
    return top;
  }
  function mirrorGlyph(parent) {
    const m = el('g', { class: 'mline' }, parent);
    el('line', { x1: -15.5, y1: 22.5, x2: 18.5, y2: -11.5, stroke: '#05081a', 'stroke-width': 8.5, 'stroke-linecap': 'round', opacity: 0.42, filter: 'url(#soft)' }, m);
    el('line', { x1: -17.5, y1: 20.5, x2: 17.5, y2: -14.5, stroke: '#2b3347', 'stroke-width': 9.2, 'stroke-linecap': 'round' }, m);
    el('line', { x1: -17, y1: 17, x2: 17, y2: -17, stroke: 'url(#mirrorGlass)', 'stroke-width': 6.8, 'stroke-linecap': 'round' }, m);
    el('line', { x1: -13.5, y1: 12.2, x2: 12.2, y2: -13.5, stroke: '#ffffff', 'stroke-width': 2.1, 'stroke-linecap': 'round', opacity: 0.95 }, m);
    el('circle', { r: 3.6, fill: 'url(#chromeCap)', stroke: '#2b3347', 'stroke-width': 1 }, m);
    el('circle', { cx: -0.9, cy: -0.9, r: 1.1, fill: '#ffffff', opacity: 0.95 }, m);
    return m;
  }
  function setLine(line, t) {
    line.style.transform = t === '.' ? 'rotate(45deg) scale(0.2)' : `rotate(${t === '/' ? 0 : 90}deg)`;
    line.style.opacity = t === '.' ? '0' : '1';
  }
  function drawTile(k, tile) {
    const [r, c] = k.split(',').map(Number);
    const g = el('g', { transform: `translate(${X(c)} ${Y(r)})` }, layer.tiles);
    tileNodes[k] = g;
    if (tile.t === 'mirror') {
      pedestal(g);
      setLine(mirrorGlyph(g), tile.m);
    } else if (tile.t === 'slot') {
      // Koyu çivit üzerinde parlayan döner ayna yuvası
      cellBox(g, { fill: 'rgba(130,155,255,0.12)', stroke: 'rgba(160,185,255,0.42)', 'stroke-width': 1.2 });
      el('circle', { r: 21.5, fill: 'url(#slotWell)', stroke: 'rgba(140,185,255,0.55)', 'stroke-width': 1.5 }, g);
      for (let d = 0; d < 8; d++) {
        const a = (d * Math.PI) / 4;
        el('line', { x1: Math.cos(a) * 16.5, y1: Math.sin(a) * 16.5, x2: Math.cos(a) * 19.5, y2: Math.sin(a) * 19.5, stroke: 'rgba(190,215,255,0.45)', 'stroke-width': 1 }, g);
      }
      el('circle', { r: 3.2, fill: '#88b4ff', opacity: 0.6 }, g);
      const ring = el('circle', { r: 23.5, fill: 'none', stroke: 'var(--gold)', 'stroke-width': 3.2, 'stroke-dasharray': '6 4', visibility: 'hidden' }, g);
      const line = mirrorGlyph(g);
      const glow = el('rect', { x: -C / 2 + 3.5, y: -C / 2 + 3.5, width: C - 7, height: C - 7, rx: 8, fill: 'var(--gold)', opacity: 0 }, g);
      // Her çark yuvasına kendi canlı renginde numara madalyonu (1: mavi, 2: pembe, 3: turuncu)
      const b = el('g', { transform: `translate(${C / 2 - 9.5} ${C / 2 - 9.5})` }, g);
      el('circle', { cy: 1.5, r: 8.6, fill: '#050614', opacity: 0.55 }, b);
      el('circle', { r: 8.6, fill: `url(#badge${tile.i % 3})`, stroke: '#ffffff', 'stroke-width': 1.1 }, b);
      const tx = el('text', { y: 3.5, 'text-anchor': 'middle', 'font-family': 'JetBrains Mono, monospace', 'font-size': 10, 'font-weight': 800, fill: '#ffffff' }, b);
      tx.textContent = String(tile.i + 1);
      const i = tile.i;
      const cycle = () => {
        if (!starSlots[i] || busy || spinning) return;
        const order = ['/', '\\', '.'];
        st.slotState[i] = order[(order.indexOf(st.slotState[i]) + 1) % 3];
        setLine(line, st.slotState[i]);
        SND.flip();
        clearPath();
        say(tt('mirrorSet', { i: i + 1, s: st.slotState[i] === '.' ? tt('symBlank') : st.slotState[i] }));
      };
      g.addEventListener('click', cycle);
      g.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && starSlots[i]) { e.preventDefault(); cycle(); } });
      slotNodes[i] = { g, line, ring, glow };
      setLine(line, st.slotState[i]);
    } else if (tile.t === 'stone') {
      // Yontulmuş yüksek kontrastlı kuvars-bazalt taş bloğu
      el('rect', { x: -C / 2 + 5.5, y: -C / 2 + 13.5, width: C - 9, height: C - 11, rx: 9, fill: '#050614', opacity: 0.62, filter: 'url(#soft)' }, g);
      for (let q = 8; q >= 1; q--) {
        el('rect', { x: -C / 2 + 4.5, y: -C / 2 + 2.5 + q, width: C - 9, height: C - 11, rx: 8.5, style: `fill: color-mix(in srgb, #525f80 ${38 + q * 4}%, #0c1021)` }, g);
      }
      el('rect', { x: -C / 2 + 4.5, y: -C / 2 + 2.5, width: C - 9, height: C - 11, rx: 8.5, fill: 'url(#stoneTop)', stroke: 'rgba(225,236,255,0.45)', 'stroke-width': 1.1 }, g);
      el('rect', { x: -C / 2 + 8.5, y: -C / 2 + 6, width: C - 17, height: C - 18, rx: 5, fill: 'none', stroke: 'rgba(255,255,255,0.28)', 'stroke-width': 1.4 }, g);
      el('path', { d: `M${-C / 2 + 9} ${-C / 2 + 5.5}H${C / 2 - 11}`, stroke: '#ffffff', 'stroke-width': 2.2, 'stroke-linecap': 'round', opacity: 0.52 }, g);
      for (const [mx, my, mr, op] of [[-13, 8, 1.3, 0.35], [11, -10, 1.5, 0.32], [7, 10, 1.1, 0.4], [-7, -13, 1.2, 0.32], [14, 3, 1, 0.3]]) {
        el('circle', { cx: mx, cy: my, r: mr, fill: op > 0.33 ? '#1c2338' : '#f0f6ff', opacity: op }, g);
      }
      el('path', { d: 'M-14 -9L-4 -3L-8 7M4 -15L6 -5L15 1', stroke: '#151b30', 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.8 }, g);
      el('path', { d: 'M-13 -8L-3 -2L-7 8M5 -14L7 -4L16 2', stroke: '#eef5ff', 'stroke-width': 1.1, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.55 }, g);
    } else if (tile.t === 'bomb') {
      el('ellipse', { cx: 1.5, cy: 16, rx: 14.5, ry: 4.8, fill: '#050614', opacity: 0.65, filter: 'url(#soft)' }, g);
      el('circle', { cx: 0, cy: 2.5, r: 14.2, fill: 'url(#bombBall)', stroke: '#6c7ba3', 'stroke-width': 0.9 }, g);
      el('ellipse', { cx: -5.2, cy: -3.8, rx: 4.8, ry: 2.6, fill: '#ffffff', opacity: 0.68, transform: 'rotate(-35 -5.2 -3.8)' }, g);
      el('path', { d: 'M-6 13.5A12.5 12.5 0 0 0 9.5 11', fill: 'none', stroke: '#ff9933', 'stroke-width': 1.4, opacity: 0.6, 'stroke-linecap': 'round' }, g);
      el('rect', { x: -4.8, y: -14.2, width: 9.6, height: 5.2, rx: 1.6, fill: 'url(#brass)', stroke: '#4d2a00', 'stroke-width': 0.7 }, g);
      el('path', { d: 'M1.5 -13.5 Q 8 -22 14 -17.5', stroke: '#734d1d', 'stroke-width': 3.2, fill: 'none', 'stroke-linecap': 'round' }, g);
      el('path', { d: 'M1.5 -13.5 Q 8 -22 14 -17.5', stroke: '#ffd275', 'stroke-width': 1.7, fill: 'none', 'stroke-linecap': 'round', 'stroke-dasharray': '2.5 1.8' }, g);
      el('circle', { cx: 14, cy: -17.5, r: 9.2, fill: 'url(#emberGlow)', class: reduce ? '' : 'spark' }, g);
      el('path', { d: 'M14 -22.5L15 -18.5L19 -17.5L15 -16.5L14 -12.5L13 -16.5L9 -17.5L13 -18.5Z', fill: '#fffce0', class: reduce ? '' : 'spark' }, g);
    } else if (tile.t === 'gate') {
      el('circle', { r: 29, fill: 'url(#gateGlow)' }, g);
      el('circle', { cx: 0, cy: 2.5, r: 21.5, fill: '#0a021c', opacity: 0.65, filter: 'url(#soft)' }, g);
      el('circle', { r: 19.5, fill: 'url(#gateCore)' }, g);
      el('circle', { r: 14.5, fill: 'none', stroke: '#ff85f2', 'stroke-width': 2.3, 'stroke-dasharray': '11 7', class: reduce ? '' : 'spinny', opacity: 0.92 }, g);
      el('circle', { r: 9.2, fill: 'none', stroke: '#70f0ff', 'stroke-width': 1.7, 'stroke-dasharray': '6 6', class: reduce ? '' : 'spinny-rev', opacity: 0.9 }, g);
      el('circle', { cx: 0, cy: 2.2, r: 21, fill: 'none', stroke: '#4d0e8f', 'stroke-width': 5 }, g);
      el('circle', { r: 21, fill: 'none', stroke: 'var(--violet)', 'stroke-width': 4.5 }, g);
      el('path', { d: 'M-15.5 -11.5 A 19.5 19.5 0 0 1 9.5 -17.5', stroke: '#ffffff', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round', opacity: 0.88 }, g);
      el('circle', { r: 4.2, fill: '#ffffff', opacity: 0.96 }, g);
    }
  }

  function syncSlots(flash) {
    slotNodes.forEach((s, i) => {
      if (!s) return;
      setLine(s.line, st.slotState[i]);
      s.ring.setAttribute('visibility', starSlots[i] ? 'visible' : 'hidden');
      s.g.classList.toggle('pick', !!starSlots[i]);
      if (starSlots[i]) { s.g.setAttribute('tabindex', '0'); s.g.setAttribute('role', 'button'); s.g.setAttribute('aria-label', tt('mirrorPickAria', { i: i + 1 })); }
      else { s.g.removeAttribute('tabindex'); s.g.removeAttribute('role'); s.g.removeAttribute('aria-label'); }
      if (flash && flash[i]) { s.glow.classList.remove('slot-glow'); void s.glow.getBoundingClientRect(); s.glow.classList.add('slot-glow'); }
    });
  }

  function drawArrows() {
    layer.arrows.textContent = '';
    const SHAPE = 'M-17 -6.2H3V-15.2L19.5 0L3 15.2V6.2H-17Z';
    const INNER_BEVEL = 'M-14.2 -3.8H5V-10.2L15.2 0L5 10.2V3.8H-14.2Z';
    for (const a of st.arrows) {
      const g = el('g', { class: 'arrow', 'data-id': a.id, tabindex: '0', role: 'button', 'aria-label': tt('arrowAria', { c: colorName(a.col), d: tt('dir_' + a.d) }) }, layer.arrows);
      a.node = g;
      el('rect', { x: -C / 2 + 4, y: -C / 2 + 4, width: C - 8, height: C - 8, rx: 10, fill: 'transparent', class: 'tile', stroke: 'none' }, g);
      a.shadow = el('path', { d: SHAPE, fill: '#050614', opacity: 0.6, filter: 'url(#soft)', class: 'ashadow' }, g);
      a.depths = [];
      for (let q = 7; q >= 1; q--) {
        a.depths.push({
          k: q * 1.15,
          node: el('path', { d: SHAPE, style: `fill: color-mix(in srgb, ${colorVar(a.col)} ${38 + q * 4}%, #06061a)`, 'stroke-linejoin': 'round' }, g),
        });
      }
      const face = el('g', { class: 'aface' }, g);
      a.rot = el('g', {}, face);
      a.body = el('path', { d: SHAPE, 'stroke-linejoin': 'round', style: `stroke: color-mix(in srgb, ${colorVar(a.col)} 45%, #ffffff); stroke-width: 1.45` }, a.rot);
      el('path', { d: INNER_BEVEL, fill: 'none', stroke: 'rgba(255,255,255,0.34)', 'stroke-width': 1, 'stroke-linejoin': 'round' }, a.rot);
      el('path', { d: 'M-15.2 -4.2H4.2V-12L16.2 -1', fill: 'none', stroke: '#ffffff', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.78 }, a.rot);
      el('path', { d: 'M-15 4.6H4.2V12.2L16.5 1', fill: 'none', stroke: '#07081a', 'stroke-width': 1.1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.34 }, a.rot);
      el('ellipse', { cx: 8.8, cy: -4.6, rx: 3.5, ry: 1.6, fill: '#ffffff', opacity: 0.82, transform: 'rotate(38 8.8 -4.6)' }, a.rot);
      face.style.animationDelay = (-Math.random() * 3).toFixed(2) + 's';
      place(a, X(a.c), Y(a.r), ANG[a.d]);
      g.addEventListener('click', () => fire(a));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fire(a); } });
      g.addEventListener('mouseenter', () => show(a));
      g.addEventListener('focus', () => show(a));
      g.addEventListener('mouseleave', clearPath);
      g.addEventListener('blur', clearPath);
    }
  }
  const DIR_OF = { 0: 'R', 90: 'D', 180: 'L', '-180': 'L', '-90': 'U', 270: 'U' };
  function place(a, x, y, ang) {
    a.node.setAttribute('transform', `translate(${x} ${y})`);
    a.shadow.setAttribute('transform', `translate(3.5 13.5) rotate(${ang})`);
    for (const d of a.depths) d.node.setAttribute('transform', `translate(0 ${d.k}) rotate(${ang})`);
    a.rot.setAttribute('transform', `rotate(${ang})`);
    const d = DIR_OF[Math.round(ang)];
    if (d && a.lit !== d) { a.lit = d; a.body.setAttribute('fill', `url(#g${a.col}${d})`); }
  }

  function clearPath() { if (layer) layer.path.textContent = ''; }
  function show(a) {
    clearPath();
    if (!showPath || busy || spinning) return;
    if (armed === 'portal') {
      el('circle', { cx: X(a.c), cy: Y(a.r), r: 24, fill: 'none', stroke: 'var(--violet)', 'stroke-width': 3, 'stroke-dasharray': '5 4' }, layer.path);
      return;
    }
    if (armed === 'rainbow') {
      [a].concat(st.arrows.filter((x) => x !== a && x.col === a.col)).slice(0, 5).forEach((t) =>
        el('circle', { cx: X(t.c), cy: Y(t.r), r: 24, fill: 'none', stroke: '#ffffff', 'stroke-width': 3, 'stroke-dasharray': '5 4' }, layer.path));
      return;
    }
    const t = Prizma.trace(L, st, a, { power: armed });
    const color = t.ok ? colorVar(a.col) : 'var(--bad)';
    const segs = [];
    let cur = [];
    for (const p of t.pts) { if (p.jump) { segs.push(cur); cur = []; } cur.push(p); }
    segs.push(cur);
    for (const s of segs) {
      if (s.length > 1) {
        const ptsStr = s.map((p) => X(p.c) + ',' + Y(p.r)).join(' ');
        el('polyline', { points: ptsStr, fill: 'none', stroke: color, 'stroke-width': 7, 'stroke-linecap': 'round', opacity: 0.32, filter: 'url(#soft)' }, layer.path);
        el('polyline', { points: ptsStr, fill: 'none', stroke: color, 'stroke-width': 3.2, 'stroke-dasharray': '6 5', 'stroke-linecap': 'round', opacity: 0.96 }, layer.path);
      }
    }
    for (const e of t.events) el('circle', { cx: X(e.c), cy: Y(e.r), r: 20, fill: 'none', stroke: 'var(--gold)', 'stroke-width': 3 }, layer.path);
    const last = t.pts[t.pts.length - 1];
    const b = el('g', { transform: `translate(${X(last.c)} ${Y(last.r)})` }, layer.path);
    el('circle', { r: 9.5, fill: color, stroke: '#ffffff', 'stroke-width': 1.6 }, b);
    el('path', { d: t.ok ? 'M-4 0L-1 3L4 -3' : 'M-3 -3L3 3M3 -3L-3 3', stroke: '#ffffff', 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round' }, b);
  }

  /* ---------- efektler ---------- */
  function burst(x, y, color) {
    if (reduce) return;
    const g = el('g', {}, layer.fx);
    const parts = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
      parts.push({ a, v: 38 + Math.random() * 44, node: el('circle', { r: 2.5 + Math.random() * 3.2, fill: i % 3 === 0 ? '#ffffff' : i % 2 ? color : 'var(--gold)' }, g) });
    }
    const ring = el('circle', { cx: x, cy: y, r: 6, fill: 'none', stroke: 'var(--gold)', 'stroke-width': 4 }, g);
    const t0 = performance.now();
    (function f(now) {
      const k = Math.min(1, (now - t0) / 520);
      for (const p of parts) {
        p.node.setAttribute('cx', x + Math.cos(p.a) * p.v * k);
        p.node.setAttribute('cy', y + Math.sin(p.a) * p.v * k);
        p.node.setAttribute('opacity', 1 - k);
      }
      ring.setAttribute('r', 6 + 32 * k);
      ring.setAttribute('opacity', 1 - k);
      if (k < 1) requestAnimationFrame(f); else g.remove();
    })(t0);
  }
  function popText(x, y, text) {
    if (reduce) return;
    const t = el('text', { x, y, 'text-anchor': 'middle', 'font-family': 'Bricolage Grotesque, system-ui, sans-serif', 'font-size': 20, 'font-weight': 800, fill: '#ffe033', stroke: '#130e36', 'stroke-width': 3.5, 'paint-order': 'stroke' }, layer.fx);
    t.textContent = text;
    const t0 = performance.now();
    (function f(now) {
      const k = Math.min(1, (now - t0) / 900);
      t.setAttribute('y', String(y - 30 * k));
      t.setAttribute('opacity', String(1 - k));
      if (k < 1) requestAnimationFrame(f); else t.remove();
    })(t0);
  }
  function shake() { svg.classList.remove('shake'); void svg.getBoundingClientRect(); svg.classList.add('shake'); }

  function fly(a, res, ok, onEvent, done) {
    const pts = res.pts.map((p) => ({ x: X(p.c), y: Y(p.r), jump: p.jump }));
    if (ok) { const last = pts[pts.length - 1], [dr, dc] = STEP[res.dir]; pts.push({ x: last.x + dc * 80, y: last.y + dr * 80 }); }
    const segs = []; let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const len = pts[i].jump ? 0 : Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      segs.push({ p: pts[i - 1], q: pts[i], len, from: total, ang: Math.atan2(pts[i].y - pts[i - 1].y, pts[i].x - pts[i - 1].x) * 180 / Math.PI });
      total += len;
    }
    const events = res.events.map((e) => ({ ...e, px: e.at * C, done: false }));
    const fireEvents = (upto) => { for (const e of events) if (!e.done && e.px <= upto) { e.done = true; onEvent(e); } };
    if (reduce) { fireEvents(Infinity); done(); return; }
    const out = total, dur = Math.max(220, out / 0.5);
    const t0 = performance.now(), ang0 = ANG[a.d];
    let lastTrail = 0, lastSeg = 0;
    const trailColor = res.ghost ? 'var(--mirror)' : colorVar(a.col);
    if (res.ghost) a.node.setAttribute('opacity', '0.45');
    function frame(now) {
      const k = Math.min(1, (now - t0) / dur);
      const forward = ok ? k : (k < 0.5 ? k * 2 : 1);
      let dist = ok ? k * total : (k < 0.5 ? k * 2 : (1 - k) * 2) * total;
      if (forward === k || k < 0.5) fireEvents(dist);
      let s = segs[0];
      for (const seg of segs) { s = seg; if (dist <= seg.from + seg.len) break; }
      const f = s.len ? Math.min(1, Math.max(0, (dist - s.from) / s.len)) : 1;
      const px = s.p.x + (s.q.x - s.p.x) * f, py = s.p.y + (s.q.y - s.p.y) * f;
      place(a, px, py, ok ? s.ang : ang0);
      const si = segs.indexOf(s);
      if (si > lastSeg && (ok || k < 0.5)) {
        lastSeg = si;
        if (segs[si - 1] && segs[si - 1].q.jump) SND.warp(); else if (s.len > 0) SND.bounce(si);
      }
      if (now - lastTrail > 24 && (ok || k < 0.5)) {
        lastTrail = now;
        const tr = el('circle', { cx: px, cy: py, r: 7.5, fill: trailColor, class: 'trail', filter: 'url(#soft)' }, layer.fx);
        setTimeout(() => tr.remove(), 450);
      }
      if (ok && k > 0.82) a.node.setAttribute('opacity', String(Math.max(0, (1 - k) / 0.18)));
      if (k < 1) requestAnimationFrame(frame); else { fireEvents(Infinity); a.node.setAttribute('opacity', '1'); done(); }
    }
    requestAnimationFrame(frame);
  }

  /* ---------- oyun ---------- */
  function say(text, cls, button) {
    const m = $('msg');
    m.className = 'msg ' + (cls || '');
    m.textContent = '';
    const span = document.createElement('span'); span.textContent = text; m.appendChild(span);
    if (button) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = button.label;
      b.addEventListener('click', button.onClick); m.appendChild(b);
    }
  }
  function activeReels() { return L.slots.length; }
  function hud() {
    const ta = mode === 'ta';
    $('lvl').textContent = n;
    $('lvlBox').hidden = ta;
    $('timerBox').hidden = !ta;
    $('hearts').hidden = ta;
    $('hearts').textContent = '♥'.repeat(Math.max(0, hearts)) + '♡'.repeat(3 - Math.max(0, hearts));
    $('spins').textContent = spins === Infinity ? '∞' : spins;
    $('leftBox').textContent = ta ? tt('hudScore') + ' ' + score : tt('arrowsLeft', { n: st.arrows.length });
    if ($('ult')) renderMeter();
    const over = hearts <= 0 || !st.arrows.length;
    $('spin').disabled = spins <= 0 || busy || spinning || over || paused;
    const heldCount = held.filter(Boolean).length;
    reels.forEach((r, i) => {
      const active = i < activeReels();
      r.btn.disabled = !active || spinning || over || (!held[i] && heldCount >= activeReels() - 1);
      r.btn.setAttribute('aria-pressed', String(!!held[i]));
      r.box.classList.toggle('held', !!held[i]);
    });
    document.querySelectorAll('.pw').forEach((b) => {
      const p = b.dataset.p, open = n >= UNLOCK[p];
      b.disabled = !open || !inv[p] || busy || spinning || over;
      b.setAttribute('aria-pressed', String(armed === p));
      b.querySelector('.cnt').textContent = open ? inv[p] : '';
    });
  }

  function canMove() {
    if (Object.values(inv).some((x) => x > 0)) return true;
    const opts = L.slots.map((_, i) => (starSlots[i] ? ['/', '\\', '.'] : [st.slotState[i]]));
    const combos = opts.reduce((acc, o) => acc.flatMap((c) => o.map((x) => c.concat(x))), [[]]);
    const saved = st.slotState;
    for (const cfg of combos) {
      st.slotState = cfg;
      if (st.arrows.some((a) => Prizma.trace(L, st, a).ok)) { st.slotState = saved; return true; }
    }
    st.slotState = saved;
    return false;
  }

  function checkEnd() {
    if (!st.arrows.length) {
      if (mode === 'ta') { taBoardDone(); hud(); return; }
      const best = Math.max(n + 1, +(store.get('prizma.level') || 1));
      store.set('prizma.level', String(best));
      burst(svg.viewBox.baseVal.width / 2, svg.viewBox.baseVal.height / 2, 'var(--accent)');
      SND.win(); J.rain(170); J.vibrate([40, 60, 40]); lightUp(); MUS.duck(1.6);
      praise(hearts === 3 ? tt('pr_perfect') : tt('pr_levelDone'), hearts === 3 ? 'pink' : '', '★'.repeat(hearts) + '☆'.repeat(3 - hearts), 2200);
      heroFinale();
      let left = 4;
      const label = () => tt('nextLevel', { s: left });
      const go = () => { clearInterval(autoNext); autoNext = 0; start(n + 1); };
      say(tt('levelDone', { n }), 'win', { label: label(), onClick: go });
      clearInterval(autoNext);
      autoNext = setInterval(() => {
        if (paused) return;
        left--;
        const b = $('msg').querySelector('button');
        if (b) b.textContent = label();
        if (left <= 0) go();
      }, 1000);
      hud(); return;
    }
    if (hearts <= 0) {
      SND.lose(); MUS.duck(1.4);
      say(tt('outOfHearts'), 'lose', { label: tt('tryAgain'), onClick: () => start(n) });
      hud(); return;
    }
    if (spins <= 0 && !canMove()) {
      if (!freeSpinUsed) {
        say(tt('noSpins'), 'lose', { label: tt('callPrizmo'), onClick: () => {
          if (freeSpinUsed) return;
          freeSpinUsed = true; busy = true; hud();
          say(tt('prizmoComing'));
          const vb = svg.viewBox.baseVal;
          heroPlay('fly', toPhone(vb.width / 2, vb.height * 0.85), () => {
            spins += 3; busy = false;
            praise(tt('pr_spins'), 'cool', tt('pr_spinsSub'), 1300);
            say(tt('prizmoBrought')); hud();
          });
        } });
      } else say(tt('stuck'), 'lose', { label: tt('tryAgain'), onClick: () => start(n) });
    }
    hud();
  }

  function fire(a) {
    if (busy || spinning || hearts <= 0 || paused) return;
    clearPath();
    const power = armed;
    if (power === 'rainbow') { ultimate(a); return; }
    if (power === 'bomb' && !a.charged && !reduce) {
      a.charged = true;
      busy = true; hud();
      say(tt('bombPrep'));
      heroAct(toPhone(X(a.c), Y(a.r)), () => { a.body.style.filter = 'drop-shadow(0 0 6px #ffcc00)'; SND.boom(); shake(); }, 1500)
        .then(() => { busy = false; fire(a); });
      return;
    }
    if (power === 'portal') {
      armed = null; inv.portal--; busy = true; hud();
      const cx = X(a.c), cy = Y(a.r), t0 = performance.now();
      const ring = el('circle', { cx, cy, r: 4, fill: 'none', stroke: 'var(--violet)', 'stroke-width': 4 }, layer.fx);
      SND.warp();
      { const [qx, qy] = toPhone(cx, cy); J.burst(qx, qy, 30, { colors: ['#a842ff', '#ff75d8', '#70f0ff', '#ffffff'], power: 6 }); }
      const end = () => {
        ring.remove(); a.node.remove();
        st.arrows = st.arrows.filter((x) => x !== a);
        busy = false; popText(cx, cy, tt('pop_portal')); say(tt('portalOut', { c: colorName(a.col) }));
        hud(); checkEnd();
      };
      if (reduce) { end(); return; }
      (function f(now) {
        const k = Math.min(1, (now - t0) / 600);
        ring.setAttribute('r', String(4 + 22 * Math.sin(k * Math.PI)));
        a.node.setAttribute('transform', `translate(${cx} ${cy}) rotate(${540 * k}) scale(${1 - k})`);
        if (k < 1) requestAnimationFrame(f); else end();
      })(t0);
      return;
    }
    const res = Prizma.trace(L, st, a, { power });
    res.ghost = power === 'ghost';
    if (power === 'ghost') SND.ghost(); else SND.whoosh(streak + 1);
    if (power) { inv[power]--; armed = null; }
    busy = true; hud();
    const onEvent = (e) => {
      const x = X(e.c), y = Y(e.r);
      const k = e.r + ',' + e.c;
      if (e.type === 'pick') {
        if (tileNodes[k]) { tileNodes[k].remove(); delete tileNodes[k]; }
        delete st.tiles[k];
        el('circle', { cx: -12, cy: 0, r: 6, fill: 'url(#bombBall)', stroke: 'var(--gold)', 'stroke-width': 1.8 }, a.rot);
        SND.reward();
        popText(x, y, tt('pop_bomb'));
      } else if (e.type === 'breakStone') {
        if (tileNodes[k]) { tileNodes[k].remove(); delete tileNodes[k]; }
        delete st.tiles[k];
        burst(x, y, 'var(--stone)');
        SND.crack(); shake();
      } else if (e.type === 'breakArrow') {
        const victim = st.arrows.find((v) => v.id === e.arrow.id);
        if (victim) { victim.node.remove(); st.arrows = st.arrows.filter((v) => v !== victim); }
        burst(x, y, colorVar(e.arrow.col));
        SND.boom(); shake(); J.vibrate(40);
        const [qx, qy] = toPhone(x, y);
        J.burst(qx, qy, 24, { colors: [cssVar(COLORSETS[L.colors][e.arrow.col]), cssVar('gold')], power: 6 });
      }
    };
    fly(a, res, res.ok, onEvent, () => {
      busy = false;
      if (res.ok) {
        a.node.remove();
        st.arrows = st.arrows.filter((x) => x !== a);
        const broke = res.events.filter((e) => e.type === 'breakArrow').length;
        const smashed = res.events.filter((e) => e.type === 'breakStone').length;
        addMeter((res.bounces > 0 ? 10 + 5 * (res.bounces - 1) : 3) + broke * 8);
        const now = performance.now();
        streak = now - lastExit < 3200 ? streak + 1 : 1;
        lastExit = now;
        SND.exit(streak);
        if (streak >= 2) MUS.intensity(streak >= 4 ? 2 : 1, 7000);
        const edge = res.pts[res.pts.length - 1];
        const [ex, ey] = toPhone(X(edge.c), Y(edge.r));
        J.burst(ex, ey, 14 + Math.min(streak, 5) * 4, { colors: [cssVar(COLORSETS[L.colors][a.col]), cssVar('gold'), '#ffffff'], power: 5 });
        const words = [null, null, tt('pr_nice'), tt('pr_great'), tt('pr_super'), tt('pr_amazing'), tt('pr_genius')];
        let pr = null;
        if (broke >= 2) pr = [tt('pr_smash'), 'pink', tt('pr_smashSub', { n: broke })];
        else if (res.bounces >= 3) pr = [tt('pr_bounce'), 'cool', tt('pr_bounceSub', { n: res.bounces })];
        else if (streak >= 2) pr = [words[Math.min(streak, 6)], streak >= 5 ? 'pink' : streak >= 4 ? 'cool' : '', tt('pr_streakSub', { n: streak })];
        if (pr && st.arrows.length > 1) {
          praise(pr[0], pr[1], pr[2]);
          SND.praise(Math.min(streak, 5));
          if (streak >= 4 || broke >= 2 || res.bounces >= 3) { const [cx0, cy0] = toPhone(svg.viewBox.baseVal.width / 2, svg.viewBox.baseVal.height * 0.44); J.burst(cx0, cy0, 50, { power: 8 }); }
          J.vibrate(25);
        }
        if (st.arrows.length && (broke >= 1 || smashed >= 2 || streak >= 5)) heroMoment();
        if (mode === 'ta') {
          const gain = 10 * (1 + res.bounces) * Math.min(Math.max(streak, 1), 5) + broke * 15;
          score += gain;
          const end = res.pts[res.pts.length - 1];
          popText(Math.min(Math.max(X(end.c), 60), svg.viewBox.baseVal.width - 60), Math.min(Math.max(Y(end.r) + 26, 40), svg.viewBox.baseVal.height - 20), '+' + gain);
        }
        if (res.bounces > 0 && mode !== 'ta') {
          spins++;
          const last = res.pts[res.pts.length - 1];
          popText(Math.min(Math.max(X(last.c), 70), svg.viewBox.baseVal.width - 70), Math.min(Math.max(Y(last.r), 40), svg.viewBox.baseVal.height - 20), tt('pop_spin'));
        }
        const bits = [];
        if (res.bounces > 1) bits.push(tt('msgBouncedN', { n: res.bounces })); else if (res.bounces === 1) bits.push(tt('msgBounced'));
        if (broke) bits.push(tt('msgBroke', { n: broke }));
        if (res.bounces > 0 && mode !== 'ta') bits.push(tt('msgPlusSpin'));
        say(bits.length ? bits.join(' · ') + '.' : (mode === 'ta' ? '' : tt('msgStraight')));
      } else {
        const saved = mode === 'ta' ? false : useShield();
        if (mode === 'ta') taDelta(-3);
        else if (!saved) hearts--;
        shake(); streak = 0;
        SND.bump(); J.vibrate(70);
        const fl = el('rect', { x: M, y: M, width: L.size * C, height: L.size * C, rx: 8, fill: 'var(--bad)', opacity: 0 }, layer.fx);
        if (fl.animate && !reduce) fl.animate([{ opacity: 0.3 }, { opacity: 0 }], { duration: 380 }).onfinish = () => fl.remove(); else fl.remove();
        const why = res.end === 'arrow' ? tt('why_arrow') : res.end === 'stone' ? tt('why_stone') : res.end === 'loop' ? tt('why_loop') : tt('why_edge', { c: colorName(a.col), e: colorName(L.sides[res.side]) });
        say(why + ' ' + (mode === 'ta' ? tt('ta_penalty') : saved ? tt('shieldSaved') : tt('lostHeart')), saved ? '' : 'lose');
        if (mode !== 'ta' && !saved && hearts === 1) setTimeout(callShield, 500);
      }
      hud(); checkEnd();
    });
  }

  /* ---------- çark ---------- */
  function symbolPool() {
    const pool = [['/', 3], ['\\', 3], ['.', 2], ['*', 1]];
    if (n >= UNLOCK.bomb) pool.push(['bomb', 0.8]);
    if (n >= UNLOCK.ghost) pool.push(['ghost', 0.7]);
    if (n >= UNLOCK.portal) pool.push(['portal', 0.5]);
    return pool;
  }
  function pick() {
    const pool = symbolPool();
    let s = Math.random() * pool.reduce((x, p) => x + p[1], 0);
    for (const [sym, w] of pool) { s -= w; if (s < 0) return sym; }
    return '/';
  }
  const symIcon = (s) => icon(s === '*' ? 'star' : s, 44);
  const symLabel = (s) => (s === '.' ? tt('symBlank') : s === '*' ? tt('symStar') : s === '/' || s === '\\' ? s : powerName(s));

  function buildReels() {
    const wrap = $('reels');
    wrap.textContent = '';
    reels = [0, 1, 2].map((i) => {
      const col = document.createElement('div'); col.className = 'reel-col';
      col.innerHTML = `<div class="reel-head"><span class="num">${i + 1}</span></div>`;
      const box = document.createElement('div'); box.className = 'reel';
      const strip = document.createElement('div'); strip.className = 'strip';
      box.appendChild(strip); col.appendChild(box);
      const btn = document.createElement('button'); btn.className = 'hold'; btn.type = 'button'; btn.textContent = tt('holdBtn');
      btn.addEventListener('click', () => { if (spinning) return; held[i] = !held[i]; SND.tap(); hud(); });
      col.appendChild(btn); wrap.appendChild(col);
      const r = { box, strip, btn };
      if (i >= activeReels()) {
        box.classList.add('locked');
        box.innerHTML = `<div class="locked-label">${icon('lock', 24)}<span>${tt('reelLocked', { n: REEL_UNLOCK[i] })}</span></div>`;
        box.setAttribute('aria-label', tt('reelLockedAria', { n: REEL_UNLOCK[i] }));
      } else setReel(r, [shownSym[i]], 0);
      return r;
    });
  }
  const SYM_H = 64, WIN_H = 78;
  function setReel(r, syms, idx) {
    r.strip.style.transition = 'none';
    r.strip.innerHTML = syms.map((s) => `<div class="sym">${symIcon(s)}</div>`).join('');
    r.strip.style.transform = `translateY(${(WIN_H - SYM_H) / 2 - idx * SYM_H}px)`;
    r.box.setAttribute('aria-label', tt('reelAria', { s: symLabel(syms[idx]) }));
  }

  function buildPowers() {
    const wrap = $('powers');
    wrap.textContent = '';
    for (const p of Prizma.POWERS) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'pw'; b.dataset.p = p;
      const open = n >= UNLOCK[p];
      b.innerHTML = icon(p, 23) + (open ? '<span class="cnt"></span>' : `<span class="cnt"></span><span class="lock">${tt('powerLockedShort', { n: UNLOCK[p] })}</span>`);
      b.setAttribute('aria-label', open ? powerName(p) : tt('powerLockedAria', { p: powerName(p), n: UNLOCK[p] }));
      b.addEventListener('click', () => {
        if (busy || spinning) return;
        armed = armed === p ? null : p;
        SND.tap();
        clearPath();
        say(armed ? tt('msgPowerArmed', { p: powerName(p) }) : tt('msgPowerOff'));
        hud();
      });
      wrap.appendChild(b);
    }
  }

  function celebratePower(p, i) {
    const r = reels[i];
    r.box.classList.add('win');
    setTimeout(() => r.box.classList.remove('win'), 1100);
    SND.reward(); J.vibrate([25, 35, 25]);
    const [rx, ry] = centerOf(r.box);
    J.burst(rx, ry, 55, { power: 9 });
    const btn = document.querySelector(`.pw[data-p="${p}"]`);
    if (!btn || reduce) return;
    const [bx, by] = centerOf(btn);
    const flyEl = document.createElement('div');
    flyEl.className = 'fly-icon';
    flyEl.innerHTML = icon(p, 48);
    flyEl.style.left = rx + 'px'; flyEl.style.top = ry + 'px';
    $('phone').appendChild(flyEl);
    flyEl.animate([
      { transform: 'translate(0, 0) scale(0.4)', opacity: 0 },
      { transform: 'translate(0, -46px) scale(1.5)', opacity: 1, offset: 0.35 },
      { transform: `translate(${bx - rx}px, ${by - ry}px) scale(0.6)`, opacity: 0.9 },
    ], { duration: 900, easing: 'cubic-bezier(.3,.7,.3,1)' }).onfinish = () => {
      flyEl.remove();
      btn.classList.remove('pulse'); void btn.offsetWidth; btn.classList.add('pulse');
    };
  }

  const SHOW = { bomb: 1, ghost: 1, portal: 1, '*': 1 };
  function shockwave(x, y, color) {
    if (reduce) return;
    const ring = document.createElement('div');
    ring.className = 'shock';
    ring.style.left = x + 'px'; ring.style.top = y + 'px';
    if (color) ring.style.borderColor = color;
    $('phone').appendChild(ring);
    ring.animate([{ transform: 'scale(0.3)', opacity: 1 }, { transform: 'scale(7)', opacity: 0 }], { duration: 650, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => ring.remove();
  }

  function animateReel(r, syms, target, t1, tease) {
    setReel(r, syms, 0);
    if (reduce) { setReel(r, [syms[target]], 0); return Promise.resolve(); }
    const base = (WIN_H - SYM_H) / 2, D = target * SYM_H;
    const crawl = tease ? 3 * SYM_H : 0, OVER = tease ? 22 : 12;
    const T1 = t1 * 1000, T2 = tease ? 1650 : 0, TS = tease ? 340 : 220, A = 0.12, KA = 1 / (1 - A / 2);
    return new Promise((resolve) => {
      const t0 = performance.now();
      let lastIdx = 0, lastTick = 0, prevY = 0, prevT = t0, teasing = false;
      function frame(now) {
        const t = now - t0;
        let y, done = false;
        if (t < T1) {
          const u = t / T1;
          y = tease ? (D - crawl) * KA * (u < A ? (u * u) / (2 * A) : u - A / 2) : (D + OVER) * (1 - Math.pow(1 - u, 3));
        } else if (tease && t < T1 + T2) {
          if (!teasing) { teasing = true; r.box.classList.add('tease'); SND.tease(T2 / 1000); MUS.tension(true); }
          const u = (t - T1) / T2;
          y = D - crawl + (crawl + OVER) * (1 - Math.pow(1 - u, 3));
        } else {
          const us = Math.min(1, (t - T1 - T2) / TS);
          y = D + OVER * Math.pow(1 - us, 2) * Math.cos(us * Math.PI * 1.5);
          done = us >= 1;
        }
        const v = Math.abs(y - prevY) / Math.max(1, now - prevT);
        prevY = y; prevT = now;
        const blur = Math.min(3.5, v * 1.1);
        r.strip.style.filter = blur > 0.35 ? `blur(${blur.toFixed(2)}px)` : 'none';
        r.strip.style.transform = `translateY(${base - y}px)`;
        const idx = Math.floor((y + SYM_H / 2) / SYM_H);
        if (idx !== lastIdx) {
          lastIdx = idx;
          if (teasing) SND.tickSlow(); else if (now - lastTick > 42) { SND.tick(); lastTick = now; }
        }
        if (done) { r.strip.style.filter = 'none'; r.box.classList.remove('tease'); if (teasing) MUS.tension(false); resolve(); }
        else requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  function lightUp() {
    const m = document.querySelector('.marquee');
    if (!m) return;
    m.classList.remove('lit'); void m.offsetWidth; m.classList.add('lit');
  }
  function onLand(i, s, target) {
    const r = reels[i];
    SND.stop(i);
    shownSym[i] = s;
    const show = !!SHOW[s];
    const fl = document.createElement('div');
    fl.className = 'reel-flash';
    r.box.appendChild(fl);
    if (fl.animate && !reduce) fl.animate([{ opacity: show ? 1 : 0.4 }, { opacity: 0 }], { duration: show ? 520 : 240 }).onfinish = () => fl.remove();
    else fl.remove();
    if (show) {
      const symEl = r.strip.children[target];
      if (symEl) symEl.classList.add('pop');
      SND.land();
      lightUp();
      const cab = document.querySelector('.cabinet');
      cab.classList.remove('shake'); void cab.offsetWidth; cab.classList.add('shake');
      const [rx, ry] = centerOf(r.box);
      shockwave(rx, ry, s === 'ghost' ? '#00d4ff' : s === 'portal' ? '#e83cff' : null);
      scene.pulse(s === 'ghost' ? '0,212,255' : s === 'portal' ? '232,60,255' : '255,204,0', 1);
      if (s === '*') {
        starSlots[i] = true;
        J.burst(rx, ry, 35, { power: 8 });
        SND.reward();
        praise(tt('pr_star'), '', tt('pr_starSub', { i: i + 1 }), 1200);
      } else {
        inv[s] = Math.min(9, inv[s] + 1);
        starSlots[i] = false;
        celebratePower(s, i);
        praise(s === 'ghost' ? powerName(s) : tt('pop_' + s), s === 'ghost' ? 'cool' : s === 'portal' ? 'pink' : '', tt('pr_powerSub'), 1300);
      }
    } else {
      starSlots[i] = false;
      st.slotState[i] = s;
    }
    const flash = [];
    flash[i] = true;
    syncSlots(flash);
    hud();
  }

  function finishSpin(results) {
    const got = results.filter((x, i) => x && !held[i] && Prizma.POWERS.includes(x)).map((x) => powerName(x));
    held = [false, false, false];
    spinning = false;
    syncSlots();
    const notes = [];
    const act = results.filter((x) => x !== null);
    if (act.length === 3 && act.every((x) => x === act[0]) && act[0] !== '.') {
      spins += 2; notes.push(tt('msgTriple'));
      praise(tt('pr_triple'), 'cool', tt('pr_tripleSub'), 1500);
      lightUp();
      heroMoment();
      SND.win(); J.vibrate([30, 40, 30]);
      reels.forEach((r) => { const [rx, ry] = centerOf(r.box); J.burst(rx, ry, 35, { power: 9 }); shockwave(rx, ry); });
    }
    if (got.length) {
      const counts = {};
      got.forEach((g) => { counts[g] = (counts[g] || 0) + 1; });
      notes.push(tt('msgWon', { list: Object.entries(counts).map(([g, c]) => (c > 1 ? c + '× ' : '') + g).join(', ') }));
    }
    if (starSlots.some(Boolean)) notes.push(tt('msgPickStar'));
    say(notes.length ? notes.join(' · ') : tt('msgSettled'), notes[0] === tt('msgTriple') ? 'win' : '');
    hud(); checkEnd();
  }

  function spin() {
    if (spins <= 0 || busy || spinning || hearts <= 0 || !st.arrows.length || paused) return;
    spinning = true; spins--; armed = null; clearPath(); hud();
    say(tt('msgSpinning'));
    SND.tap(); SND.whir();
    const k = activeReels();
    const results = [0, 1, 2].map((i) => (i >= k ? null : held[i] ? shownSym[i] : pick()));
    const moving = [0, 1, 2].filter((i) => results[i] !== null && !held[i]);
    if (!moving.length) { spinning = false; hud(); return; }
    const teasers = moving.filter((i) => SHOW[results[i]]);
    const normals = moving.filter((i) => !SHOW[results[i]]);
    const lastNormal = 0.7 + Math.max(0, normals.length - 1) * 0.28;
    const showable = ['*'].concat(Prizma.POWERS.filter((p) => n >= UNLOCK[p]));
    const jobs = moving.map((i) => {
      const tease = !!SHOW[results[i]];
      const t1 = tease ? (normals.length ? lastNormal : 0.4) + 0.35 + teasers.indexOf(i) * 1.9 : 0.7 + normals.indexOf(i) * 0.28;
      const count = tease ? Math.round(t1 * 20) + 3 : Math.round(t1 * 16) + 4;
      const syms = [shownSym[i]];
      for (let q = 1; q < count; q++) syms.push(pick());
      if (tease) {
        const other = showable.filter((x) => x !== results[i]);
        if (other.length) syms[syms.length - 1] = other[Math.floor(Math.random() * other.length)];
      }
      syms.push(results[i]);
      const target = syms.length - 1;
      syms.push(pick());
      return animateReel(reels[i], syms, target, t1, tease && !reduce).then(() => onLand(i, results[i], target));
    });
    Promise.all(jobs).then(() => finishSpin(results));
  }

  /* ---------- seviye ---------- */
  function arrive() {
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
  let meter = 0;
  try { meter = Math.min(100, +(localStorage.getItem('prizma.meter') || 0)); } catch (e) { meter = 0; }
  function renderMeter() {
    $('meterFill').style.width = meter + '%';
    $('meter').setAttribute('aria-valuenow', String(Math.round(meter)));
    const ult = $('ult');
    ult.disabled = meter < 100 || busy || spinning || hearts <= 0 || !st || !st.arrows.length;
    ult.classList.toggle('ready', meter >= 100);
    ult.setAttribute('aria-pressed', String(armed === 'rainbow'));
  }
  function addMeter(v) {
    if (v <= 0) return;
    const was = meter;
    meter = Math.min(100, meter + v);
    try { localStorage.setItem('prizma.meter', String(meter)); } catch (e) { /* yok say */ }
    renderMeter();
    if (was < 100 && meter >= 100) {
      SND.reward(); lightUp();
      setTimeout(() => praise(tt('pr_ready'), 'cool', tt('pr_readySub'), 1500), 350);
    }
  }
  function liftAway(a, i) {
    const k = st.arrows.indexOf(a);
    if (k >= 0) st.arrows.splice(k, 1);
    const [px, py] = toPhone(X(a.c), Y(a.r));
    J.burst(px, py, 26, { power: 6, spread: Math.PI * 2 });
    SND.exit(i + 1);
    if (reduce || !a.node.animate) { a.node.remove(); return; }
    for (let q = 0; q < 6; q++) {
      const tr = el('circle', { cx: X(a.c), cy: Y(a.r) - q * 34, r: 8 - q, fill: ['#ff3355', '#ff8400', '#ffcc00', '#00d47e', '#00b4ff', '#d946ef'][q], class: 'trail' }, layer.fx);
      setTimeout(() => tr.remove(), 500);
    }
    a.node.animate([
      { translate: '0px 0px', opacity: 1 },
      { translate: '0px 12px', opacity: 1, offset: 0.2 },
      { translate: '0px -460px', opacity: 0 },
    ], { duration: 650, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' }).onfinish = () => a.node.remove();
  }
  function ultimate(a) {
    armed = null;
    const same = st.arrows.filter((x) => x !== a && x.col === a.col);
    const targets = [a].concat(same).slice(0, 5);
    meter = 0;
    try { localStorage.setItem('prizma.meter', '0'); } catch (e) { /* yok say */ }
    busy = true; clearPath(); hud(); renderMeter();
    say(tt('rainbowCalling'));
    const vb = svg.viewBox.baseVal;
    heroPlay('rain', toPhone(vb.width / 2, vb.height / 2), () => {
      targets.forEach((tg, i) => setTimeout(() => liftAway(tg, i), i * 130));
      setTimeout(() => {
        busy = false;
        if (mode === 'ta') score += targets.length * 20;
        praise(tt('pr_rainbow'), 'pink', tt('pr_rainbowSub', { n: targets.length }), 1300);
        say(tt('rainbowDone', { n: targets.length }));
        hud(); checkEnd();
      }, targets.length * 130 + 700);
    });
  }

  /* Kalkan: canın 1'e düşünce Prizmo gelir (bölüm başına bir kez); bir sonraki hata affedilir. */
  let shield = false, shieldUsed = false;
  function renderShield() {
    $('stage').classList.toggle('shielded', shield);
    $('shieldIco').hidden = !shield;
  }
  function callShield() {
    if (mode === 'ta' || shieldUsed || shield || hearts !== 1 || !st.arrows.length) return;
    shieldUsed = true;
    busy = true; hud();
    say(tt('shieldComing'));
    const vb = svg.viewBox.baseVal;
    heroPlay('shield', toPhone(vb.width / 2, vb.height / 2), () => {
      shield = true; renderShield();
      SND.reward();
      praise(tt('pr_shield'), 'cool', tt('pr_shieldSub'), 1400);
      say(tt('shieldOn'));
      busy = false; hud();
    });
  }
  function useShield() {
    if (!shield) return false;
    shield = false; renderShield();
    const vb = svg.viewBox.baseVal;
    const [cx, cy] = toPhone(vb.width / 2, vb.height / 2);
    J.burst(cx, cy, 60, { colors: ['#7fe3ff', '#d9a0ff', '#ffffff'], power: 9, spread: Math.PI * 2 });
    shockwave(cx, cy, '#7fe3ff');
    SND.crack();
    return true;
  }

  const MUS = J.music;
  const VERSION = '1.0';
  const PRIVACY_URL = 'https://evrenaltindal-creator.github.io/worktable/ok-kacis/site/gizlilik.html';
  let autoNext = 0;
  let mode = 'level', score = 0, paused = false, sheetOpen = false;
  let showPath = store.get('prizmo.path') !== '0';
  let timeLeft = 0, taTimer = 0, taLast = 0, taRound = 0, taBoards = 0;
  const TA_START = 90;

  /* ---------- tahta kurulumu (iki mod için ortak) ---------- */
  function setupBoard(gen) {
    if (autoNext) { clearInterval(autoNext); autoNext = 0; }
    L = gen;
    st = Prizma.newState(L);
    streak = 0; lastExit = 0;
    $('praise').textContent = '';
    hearts = 3; spins = mode === 'ta' ? Infinity : L.spins;
    held = [false, false, false]; starSlots = [false, false, false];
    shownSym = ['.', '.', '.'];
    shield = false; shieldUsed = false;
    inv = { bomb: 0, ghost: 0, portal: 0 }; armed = null; busy = false; spinning = false; freeSpinUsed = false;
    drawBoard(); buildReels(); buildPowers(); syncSlots(); hud(); renderShield();
    const settle = arrive();
    if (settle) { busy = true; hud(); setTimeout(() => { busy = false; hud(); }, settle); }
  }

  /* ---------- seviye modu ---------- */
  function start(level) {
    stopTA();
    mode = 'level';
    n = Math.max(1, level | 0);
    setupBoard(Prizma.generate(n));
    say(tt('msgStart'));
    const key = L.intro;
    $('intro').hidden = !key;
    if (key) {
      $('intro-title').textContent = tt('intro_' + key + '_t');
      $('intro-text').textContent = tt('intro_' + key + '_x');
      $('intro-tag').textContent = tt('introTag', { n });
    }
  }

  /* ---------- zamana karşı ---------- */
  function startTA() {
    stopTA();
    mode = 'ta'; score = 0; taRound = 0; taBoards = 0; timeLeft = TA_START;
    nextTABoard();
    say(tt('ta_go'), 'win');
    taLast = performance.now();
    taTimer = setInterval(tickTA, 100);
    renderTimer();
  }
  function stopTA() { if (taTimer) { clearInterval(taTimer); taTimer = 0; } }
  function nextTABoard() {
    n = Math.min(6 + taRound * 3, 45);
    setupBoard(Prizma.generate(n, 1 + Math.floor(Math.random() * 1e6)));
    $('intro').hidden = true;
  }
  function tickTA() {
    const now = performance.now(), dt = (now - taLast) / 1000;
    taLast = now;
    if (mode !== 'ta' || paused || document.hidden) return;
    timeLeft = Math.max(0, timeLeft - dt);
    renderTimer();
    if (timeLeft <= 0) endTA();
  }
  function renderTimer() {
    const sec = Math.ceil(timeLeft);
    $('timer').textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
    $('timerBox').classList.toggle('low', timeLeft <= 10);
  }
  function taDelta(sec) {
    timeLeft = Math.max(0, timeLeft + sec);
    renderTimer();
    const d = $('timerDelta');
    d.textContent = sec > 0 ? tt('ta_bonus') : tt('ta_penalty');
    d.className = 'timer-delta ' + (sec > 0 ? 'up' : 'down');
    if (d.animate && !reduce) d.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-14px)' }], { duration: 900, fill: 'forwards' });
  }
  function taBoardDone() {
    taBoards++; taRound++;
    const bonus = 100 + taRound * 20;
    score += bonus;
    taDelta(10);
    SND.win(); J.rain(90); lightUp(); MUS.duck(1);
    praise(tt('pr_levelDone'), 'cool', '+' + bonus, 1100);
    if (taBoards % 3 === 0) heroMoment();
    busy = true; hud();
    setTimeout(() => { if (mode === 'ta' && timeLeft > 0) nextTABoard(); }, 1200);
  }
  function endTA() {
    stopTA();
    busy = true; hud();
    const best = +(store.get('prizmo.taBest') || 0);
    const isBest = score > best;
    if (isBest) store.set('prizmo.taBest', String(score));
    SND.win(); MUS.duck(2);
    if (isBest) J.rain(160);
    showSheet(tt('ta_over'), (body) => {
      const box = document.createElement('div');
      box.className = 'result';
      [[tt('ta_score'), score], [tt('ta_boards'), taBoards], [tt('ta_best'), Math.max(best, score)]].forEach(([k, v]) => {
        const row = document.createElement('div'); row.className = 'res-row';
        const a = document.createElement('span'); a.textContent = k;
        const b = document.createElement('b'); b.textContent = v;
        row.append(a, b); box.append(row);
      });
      if (isBest) { const p = document.createElement('p'); p.className = 'newbest'; p.textContent = tt('ta_newBest'); box.append(p); }
      body.append(box,
        button(tt('ta_again'), 'big primary', () => { hideSheet(); startTA(); }),
        button(tt('menu'), 'big', () => { hideSheet(); openMenu(); }));
    }, { noClose: true });
  }

  /* ---------- menü, sayfalar, ayarlar ---------- */
  function button(label, cls, onClick) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = cls; b.textContent = label;
    b.addEventListener('click', () => { SND.tap(); onClick(); });
    return b;
  }
  function setPaused() {
    paused = sheetOpen || !$('menu').hidden;
    if (st) hud();
  }
  function showSheet(title, fill, opts) {
    $('sheetTitle').textContent = title;
    const body = $('sheetBody');
    body.textContent = '';
    fill(body);
    $('sheetClose').hidden = !!(opts && opts.noClose);
    $('sheet').hidden = false;
    sheetOpen = true; setPaused();
    const first = $('sheet').querySelector('button:not([hidden]), select, input');
    if (first) first.focus({ preventScroll: true });
  }
  function hideSheet() { $('sheet').hidden = true; sheetOpen = false; setPaused(); }
  function continueLevel() { return Math.max(1, +(store.get('prizma.level') || 1)); }
  function openMenu() {
    if (mode === 'ta') start(continueLevel()); // zamana karşıdan çıkınca arkada seviye tahtası hazır dursun
    $('menu').hidden = false;
    setPaused();
    $('playLevel').textContent = tt('levelN', { n: continueLevel() });
    const best = +(store.get('prizmo.taBest') || 0);
    $('taBest').textContent = best ? tt('best', { n: best }) : '';
  }
  function closeMenu() { $('menu').hidden = true; setPaused(); }
  function playFromMenu() {
    const lvl = continueLevel();
    closeMenu();
    if (!(mode === 'level' && L && n === lvl && st.arrows.length && hearts > 0)) start(lvl);
  }
  function taFromMenu() {
    showSheet(tt('timeAttack'), (body) => {
      const p = document.createElement('p'); p.textContent = tt('ta_rules');
      body.append(p, button(tt('start'), 'big primary', () => { hideSheet(); closeMenu(); startTA(); }));
    });
  }
  function powerRow(iconHtml, title, text) {
    const row = document.createElement('div'); row.className = 'power';
    const ic = document.createElement('span'); ic.className = 'power-ic'; ic.innerHTML = iconHtml;
    const p = document.createElement('p');
    const b = document.createElement('b'); b.textContent = title;
    p.append(b, document.createTextNode(text));
    row.append(ic, p);
    return row;
  }
  const RAINBOW_ICON = '<svg viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="rbwH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff3355"/><stop offset="0.5" stop-color="#ffcc00"/><stop offset="1" stop-color="#6366f1"/></linearGradient></defs><path d="M5 30a15 15 0 0 1 30 0" fill="none" stroke="url(#rbwH)" stroke-width="6" stroke-linecap="round"/></svg>';
  const SHIELD_ICON = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4 34 12v16l-14 8-14-8V12z" fill="rgba(127,227,255,0.25)" stroke="#38bdf8" stroke-width="3" stroke-linejoin="round"/></svg>';
  function openHowTo() {
    showSheet(tt('howTo'), (body) => {
      const a = document.createElement('p'); a.textContent = tt('howtoGoal');
      const b = document.createElement('p'); b.textContent = tt('howtoReels');
      body.append(a, b,
        powerRow(icon('bomb', 34), powerName('bomb'), tt('p_bomb_d')),
        powerRow(icon('ghost', 34), powerName('ghost'), tt('p_ghost_d')),
        powerRow(icon('portal', 34), powerName('portal'), tt('p_portal_d')),
        powerRow(icon('star', 34), tt('symStar').replace(/^./, (c) => c.toLocaleUpperCase(I18N.info.locale)), tt('p_star_d')),
        powerRow(RAINBOW_ICON, tt('p_rainbow_t'), tt('p_rainbow_d')),
        powerRow(SHIELD_ICON, tt('p_shield_t'), tt('p_shield_d')));
    });
  }
  function toggleRow(id, label, on, change) {
    const row = document.createElement('label'); row.className = 'set-row';
    const span = document.createElement('span'); span.textContent = label;
    const input = document.createElement('input'); input.type = 'checkbox'; input.id = id; input.className = 'switch'; input.checked = on;
    input.addEventListener('change', () => { change(input.checked); SND.tap(); });
    row.append(span, input);
    return row;
  }
  function openSettings() {
    showSheet(tt('settings'), (body) => {
      body.append(
        toggleRow('setSound', tt('sound'), SND.enabled, (v) => SND.setEnabled(v)),
        toggleRow('setMusic', tt('music'), MUS.enabled, (v) => MUS.setEnabled(v)),
        toggleRow('setPath', tt('showPath'), showPath, (v) => { showPath = v; store.set('prizmo.path', v ? '1' : '0'); clearPath(); }));
      const row = document.createElement('label'); row.className = 'set-row';
      const span = document.createElement('span'); span.textContent = tt('language');
      const sel = document.createElement('select'); sel.id = 'setLang';
      I18N.LANGS.forEach((l) => { const o = new Option(l.name, l.code); o.selected = l.code === I18N.lang; sel.add(o); });
      sel.addEventListener('change', () => { I18N.setLang(sel.value, true); applyLanguage(); openSettings(); });
      row.append(span, sel);
      body.append(row);
      if ($('menu').hidden && mode === 'level') body.append(button(tt('restartLevel'), 'big', () => { hideSheet(); start(n); }));
      const link = document.createElement('a');
      link.href = PRIVACY_URL; link.target = '_blank'; link.rel = 'noopener'; link.className = 'set-link';
      link.textContent = tt('privacy');
      const ver = document.createElement('p'); ver.className = 'set-ver'; ver.textContent = tt('version', { v: VERSION });
      body.append(link, ver);
    });
  }

  /* ---------- dil ---------- */
  function applyStatic() {
    document.documentElement.lang = I18N.lang;
    document.title = tt('appName') + ' – ' + tt('tagline');
    document.querySelectorAll('[data-i18n]').forEach((node) => { node.textContent = tt(node.dataset.i18n); });
    document.querySelectorAll('[data-i18n-aria]').forEach((node) => { node.setAttribute('aria-label', tt(node.dataset.i18nAria)); });
  }
  function applyLanguage() {
    applyStatic();
    if (L && !busy && !spinning) { buildReels(); buildPowers(); drawArrows(); syncSlots(); }
    if (st) hud();
    if (!$('menu').hidden) openMenu();
  }

  /* ---------- başlatma ---------- */
  document.addEventListener('pointerdown', () => { SND.unlock(); MUS.start(); });
  J.attach($('phone'));
  scene = J.scene($('scene'));
  { const pre = new Image(); pre.src = $('hero').querySelector('img').src; $('heroVid').querySelectorAll('video').forEach((v) => { try { v.load(); } catch (e) { /* yok say */ } }); }
  $('ult').addEventListener('click', () => {
    if (meter < 100 || busy || spinning || paused) return;
    armed = armed === 'rainbow' ? null : 'rainbow';
    SND.tap(); clearPath();
    say(armed ? tt('rainbowArmed') : tt('rainbowOff'));
    hud();
  });
  $('spin').addEventListener('click', spin);
  $('intro-ok').addEventListener('click', () => { $('intro').hidden = true; });
  $('btnHome').addEventListener('click', () => { SND.tap(); openMenu(); });
  $('btnGear').addEventListener('click', () => { SND.tap(); openSettings(); });
  $('btnPlay').addEventListener('click', () => { SND.tap(); playFromMenu(); });
  $('btnTA').addEventListener('click', () => { SND.tap(); taFromMenu(); });
  $('btnHow').addEventListener('click', () => { SND.tap(); openHowTo(); });
  $('btnSettings').addEventListener('click', () => { SND.tap(); openSettings(); });
  $('sheetClose').addEventListener('click', () => { SND.tap(); hideSheet(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheetOpen && !$('sheetClose').hidden) hideSheet(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) taLast = performance.now(); });

  applyStatic();
  if (/[?&]debug\b/.test(location.search)) {
    window.__prizma = {
      start, startTA, openMenu, closeMenu, openSettings, openHowTo, hideSheet,
      hero: () => heroMoment(),
      give(pw) { inv[pw] = (inv[pw] || 0) + 1; hud(); },
      fill() { addMeter(100); },
      failing() { const x = st.arrows.find((q) => !Prizma.trace(L, st, q).ok); return x ? x.id : null; },
      debugSlots(cfg) { st.slotState = cfg.slice(); syncSlots(); },
      bouncer() {
        let best = null, most = -1;
        for (const a of st.arrows) { const r = Prizma.trace(L, st, a); if (r.ok && r.bounces > most) { most = r.bounces; best = a.id; } }
        return best;
      },
      setTime(sec) { timeLeft = sec; renderTimer(); },
      get state() { return { n, mode, score, timeLeft, arrows: st.arrows.length, spins, hearts, inv: { ...inv }, slotState: st.slotState.slice(), solution: L.solution }; },
    };
  }
  start(continueLevel());
  if (!/[?&]play\b/.test(location.search)) openMenu();
})();
