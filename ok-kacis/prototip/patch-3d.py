import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:90])
    s = s.replace(old, new)

# ---------- CSS ----------
rep(""".arrow .aface { transition: transform 0.12s ease; }
.arrow:hover .aface, .arrow:focus-visible .aface { transform: translateY(-3px); }
.arrow:active .aface { transform: translateY(2px); }""", """.arrow .aface { transition: translate 0.12s ease; animation: bob 2.8s ease-in-out infinite; }
@keyframes bob { 50% { transform: translateY(-2px); } }
.arrow:hover .aface, .arrow:focus-visible .aface { translate: 0 -3px; }
.arrow:active .aface { translate: 0 2px; }
.spark { animation: spark 0.22s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: center; }
@keyframes spark { to { transform: scale(1.55); opacity: 0.55; } }
.stage { position: relative; border-radius: 20px; overflow: hidden; padding: 4px 6px 8px; display: grid; gap: 4px; background: #182a6e; isolation: isolate; }
.scene { position: absolute; inset: 0; width: 100%; height: 100%; z-index: -1; display: block; }
.stage .hud { color: rgba(234, 242, 255, 0.78); padding: 8px 8px 0; }
.stage .hud b { color: #ffffff; }
.stage .hearts { color: #ff6b78; }
.stage .sound-btn { color: #eaf2ff; }
.reel::before { content: ""; position: absolute; inset: 0; z-index: 2; pointer-events: none; background: linear-gradient(100deg, rgba(255, 255, 255, 0) 28%, rgba(255, 255, 255, 0.38) 42%, rgba(255, 255, 255, 0) 56%); }
.reel.tease { border-color: var(--gold); animation: tease 0.42s ease-in-out infinite alternate; }
@keyframes tease { from { box-shadow: 0 0 0 2px var(--gold), 0 0 8px var(--gold); } to { box-shadow: 0 0 0 4px #fff3b0, 0 0 30px 4px var(--gold); } }
.reel-flash { position: absolute; inset: 0; z-index: 3; pointer-events: none; background: radial-gradient(circle, #ffffff 0%, rgba(255, 236, 170, 0.8) 40%, rgba(255, 210, 80, 0) 75%); opacity: 0; }
.sym.pop svg { animation: sympop 0.65s cubic-bezier(.2,.9,.3,1.4); }
@keyframes sympop { 0% { transform: scale(1); } 35% { transform: scale(1.75) rotate(-8deg); } 100% { transform: scale(1); } }
.sym svg { filter: drop-shadow(0 3px 2px rgba(10, 20, 40, 0.35)); }
.shock { position: absolute; z-index: 6; width: 24px; height: 24px; margin: -12px 0 0 -12px; border-radius: 50%; border: 4px solid var(--gold); pointer-events: none; opacity: 0; }""")
rep(""".reel::after { content: ""; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(var(--cab) 0%, transparent 24%, transparent 76%, var(--cab) 100%); opacity: 0.4; }""",
    """.reel::after { content: ""; position: absolute; inset: 0; z-index: 2; pointer-events: none; background: linear-gradient(rgba(6, 14, 30, 0.55) 0%, transparent 26%, transparent 74%, rgba(6, 14, 30, 0.55) 100%); box-shadow: inset 0 8px 12px -6px rgba(0, 0, 0, 0.55), inset 0 -8px 12px -6px rgba(0, 0, 0, 0.45); }""")
rep("  .arrow .aface { transition: none; }", "  .arrow .aface, .spark, .reel.tease { transition: none; animation: none; }")

# ---------- HTML: sahne ----------
rep("""      <div class="phone" id="phone">
        <div class="hud">""", """      <div class="phone" id="phone">
        <div class="stage" id="stage">
        <canvas class="scene" id="scene" aria-hidden="true"></canvas>
        <div class="hud">""")
rep("""        </div>
        <div class="cabinet">""", """        </div>
        </div>
        <div class="cabinet">""")

# ---------- tahta: tepsi, raylar, degradeler ----------
rep("""    el('feGaussianBlur', { stdDeviation: 2.4 }, soft);
    el('rect', { x: M, y: M, width: S * C, height: S * C, rx: 8, fill: 'var(--tint)' }, svg);""", """    el('feGaussianBlur', { stdDeviation: 2.4 }, soft);
    const lin = (id, stops) => { const gr = el('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, defs); stops.forEach(([o, c]) => el('stop', { offset: o, style: `stop-color: ${c}` }, gr)); };
    const rad = (id, stops, cx, cy) => { const gr = el('radialGradient', { id, cx, cy, r: 0.62 }, defs); stops.forEach(([o, c, op]) => el('stop', { offset: o, style: `stop-color: ${c}; stop-opacity: ${op == null ? 1 : op}` }, gr)); };
    lin('stoneTop', [['0', 'color-mix(in srgb, var(--stone) 62%, #ffffff)'], ['1', 'var(--stone)']]);
    lin('padTop', [['0', 'var(--surface)'], ['1', 'color-mix(in srgb, var(--surface) 80%, var(--tint))']]);
    lin('tray', [['0', 'color-mix(in srgb, var(--tint) 88%, #ffffff)'], ['1', 'var(--tint)']]);
    rad('bombBall', [['0', '#8b99b3'], ['0.45', '#2c3649'], ['1', '#0b1019']], 0.35, 0.3);
    rad('gateGlow', [['0', 'var(--violet)', 0.65], ['1', 'var(--violet)', 0]], 0.5, 0.5);
    el('rect', { x: M + 4, y: M + 16, width: S * C - 8, height: S * C, rx: 10, fill: '#050b18', opacity: 0.5, filter: 'url(#soft)' }, svg);
    el('rect', { x: M, y: M + 8, width: S * C, height: S * C, rx: 10, style: 'fill: color-mix(in srgb, var(--tint) 45%, #0b1630)' }, svg);
    el('rect', { x: M, y: M, width: S * C, height: S * C, rx: 8, fill: 'url(#tray)' }, svg);""")
rep("""    el('path', { d: `M${M} ${M - g / 2}H${E}`, stroke: colorVar(sd.U), 'stroke-width': g, 'stroke-linecap': 'round' }, svg);
    el('path', { d: `M${E + g / 2} ${M}V${E}`, stroke: colorVar(sd.R), 'stroke-width': g, 'stroke-linecap': 'round' }, svg);
    el('path', { d: `M${M} ${E + g / 2}H${E}`, stroke: colorVar(sd.D), 'stroke-width': g, 'stroke-linecap': 'round' }, svg);
    el('path', { d: `M${M - g / 2} ${M}V${E}`, stroke: colorVar(sd.L), 'stroke-width': g, 'stroke-linecap': 'round' }, svg);""", """    const rail = (d, col) => {
      el('path', { d, transform: 'translate(0 4)', style: `stroke: color-mix(in srgb, ${col} 55%, #000000)`, 'stroke-width': g + 1, 'stroke-linecap': 'round', fill: 'none' }, svg);
      el('path', { d, stroke: col, 'stroke-width': g, 'stroke-linecap': 'round', fill: 'none' }, svg);
      el('path', { d, transform: 'translate(0 -2)', stroke: '#ffffff', 'stroke-width': 2, 'stroke-linecap': 'round', fill: 'none', opacity: 0.5 }, svg);
    };
    rail(`M${M} ${M - g / 2}H${E}`, colorVar(sd.U));
    rail(`M${E + g / 2} ${M}V${E}`, colorVar(sd.R));
    rail(`M${M - g / 2} ${M}V${E}`, colorVar(sd.L));
    rail(`M${M} ${E + g / 2}H${E}`, colorVar(sd.D));""")

# ---------- karolar ----------
rep("""  function mirrorGlyph(parent) {""", """  function pedestal(g) {
    el('rect', { x: -C / 2 + 4, y: -C / 2 + 10, width: C - 8, height: C - 8, rx: 8, fill: '#0b1426', opacity: 0.25, filter: 'url(#soft)' }, g);
    for (let q = 5; q >= 1; q--) el('rect', { x: -C / 2 + 3, y: -C / 2 + 3 + q, width: C - 6, height: C - 6, rx: 7, style: `fill: color-mix(in srgb, var(--surface) ${62 + q * 3}%, #14243a)` }, g);
    return cellBox(g, { opacity: 1, fill: 'url(#padTop)' });
  }
  function mirrorGlyph(parent) {""")
rep("""      cellBox(g);
      setLine(mirrorGlyph(g), tile.m);""", """      pedestal(g);
      setLine(mirrorGlyph(g), tile.m);""")
rep("""    el('line', { x1: -17, y1: 20, x2: 17, y2: -14, stroke: 'var(--mirror-dark)', 'stroke-width': 6, 'stroke-linecap': 'round' }, m);""", """    el('line', { x1: -16, y1: 23, x2: 18, y2: -11, stroke: '#0b1426', 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0.25, filter: 'url(#soft)' }, m);
    el('line', { x1: -17, y1: 21, x2: 17, y2: -13, stroke: 'var(--mirror-dark)', 'stroke-width': 7, 'stroke-linecap': 'round' }, m);""")
rep("""      el('rect', { x: -C / 2 + 7, y: -C / 2 + 11, width: C - 12, height: C - 12, rx: 9, fill: '#14243a', opacity: 0.25, filter: 'url(#soft)' }, g);
      el('rect', { x: -C / 2 + 5, y: -C / 2 + 9, width: C - 10, height: C - 10, rx: 9, style: 'fill: color-mix(in srgb, var(--stone) 70%, #000000)' }, g);
      el('rect', { x: -C / 2 + 5, y: -C / 2 + 5, width: C - 10, height: C - 10, rx: 9, fill: 'var(--stone)' }, g);
      el('rect', { x: -C / 2 + 9, y: -C / 2 + 8, width: C - 18, height: 6, rx: 3, fill: '#ffffff', opacity: 0.22 }, g);
      el('path', { d: 'M-12 -6L-3 -1L-6 9M4 -13L6 -2L14 3', stroke: 'var(--tint)', 'stroke-width': 2.2, fill: 'none', 'stroke-linecap': 'round', opacity: 0.7 }, g);""", """      el('rect', { x: -C / 2 + 6, y: -C / 2 + 14, width: C - 10, height: C - 12, rx: 9, fill: '#0b1426', opacity: 0.4, filter: 'url(#soft)' }, g);
      for (let q = 9; q >= 1; q--) el('rect', { x: -C / 2 + 5, y: -C / 2 + 2 + q, width: C - 10, height: C - 12, rx: 9, style: `fill: color-mix(in srgb, var(--stone) ${48 + q * 2}%, #000000)` }, g);
      el('rect', { x: -C / 2 + 5, y: -C / 2 + 2, width: C - 10, height: C - 12, rx: 9, fill: 'url(#stoneTop)' }, g);
      el('rect', { x: -C / 2 + 9, y: -C / 2 + 4, width: C - 18, height: 5, rx: 2.5, fill: '#ffffff', opacity: 0.32 }, g);
      el('path', { d: 'M-12 -9L-3 -4L-6 6M4 -15L6 -5L14 0', stroke: '#1b2636', 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round', opacity: 0.55 }, g);
      el('path', { d: 'M-12 -8L-3 -3L-6 7M4 -14L6 -4L14 1', stroke: '#ffffff', 'stroke-width': 1, fill: 'none', 'stroke-linecap': 'round', opacity: 0.35, transform: 'translate(1 1)' }, g);""")
rep("""      cellBox(g, { opacity: 0.6 });
      const ic = el('g', { transform: 'translate(-17 -17) scale(0.85)' }, g);
      ic.innerHTML = icon('bomb').replace(/^<svg[^>]*>|<\\/svg>$/g, '');""", """      el('ellipse', { cx: 1, cy: 15, rx: 14, ry: 4.5, fill: '#0b1426', opacity: 0.4, filter: 'url(#soft)' }, g);
      el('circle', { cx: 0, cy: 2, r: 13.5, fill: 'url(#bombBall)' }, g);
      el('ellipse', { cx: -5, cy: -4, rx: 4.6, ry: 2.8, fill: '#ffffff', opacity: 0.6, transform: 'rotate(-35 -5 -4)' }, g);
      el('rect', { x: -4.5, y: -14, width: 9, height: 5, rx: 1.5, fill: '#3b4558' }, g);
      el('path', { d: 'M2 -13 Q 8 -21 13 -17', stroke: '#9a7a46', 'stroke-width': 2.4, fill: 'none', 'stroke-linecap': 'round' }, g);
      el('circle', { cx: 13, cy: -17, r: 3.6, fill: 'var(--gold)', class: reduce ? '' : 'spark' }, g);
      el('circle', { cx: 13, cy: -17, r: 1.6, fill: '#ffffff' }, g);""")
rep("""      el('circle', { r: 21, fill: 'none', stroke: 'var(--violet)', 'stroke-width': 4 }, g);""", """      el('circle', { r: 27, fill: 'url(#gateGlow)' }, g);
      el('ellipse', { cx: 0, cy: 3, rx: 21, ry: 21, fill: 'none', style: 'stroke: color-mix(in srgb, var(--violet) 55%, #000000)', 'stroke-width': 5 }, g);
      el('circle', { r: 21, fill: 'none', stroke: 'var(--violet)', 'stroke-width': 4.5 }, g);
      el('path', { d: 'M-15 -11 A 19 19 0 0 1 8 -18', stroke: '#ffffff', 'stroke-width': 1.8, fill: 'none', 'stroke-linecap': 'round', opacity: 0.6 }, g);""")

# ---------- oklar: daha kalın gövde ----------
rep("""      a.shadow = el('path', { d: SHAPE, fill: '#14243a', opacity: 0.28, filter: 'url(#soft)' }, g);
      a.depth = el('path', { d: SHAPE, style: `fill: color-mix(in srgb, ${colorVar(a.col)} 60%, #000000)`, 'stroke-linejoin': 'round' }, g);""", """      a.shadow = el('path', { d: SHAPE, fill: '#0b1426', opacity: 0.38, filter: 'url(#soft)' }, g);
      a.depths = [];
      for (let q = 7; q >= 1; q--) a.depths.push({ k: q * 1.15, node: el('path', { d: SHAPE, style: `fill: color-mix(in srgb, ${colorVar(a.col)} ${42 + q * 3}%, #000000)`, 'stroke-linejoin': 'round' }, g) });""")
rep("""      el('path', { d: 'M-14 -3H4V-10.5', fill: 'none', stroke: '#ffffff', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.55 }, a.rot);""", """      el('path', { d: 'M-14 -3H4V-10.5', fill: 'none', stroke: '#ffffff', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.55 }, a.rot);
      el('ellipse', { cx: 9, cy: -5, rx: 3.2, ry: 1.6, fill: '#ffffff', opacity: 0.6, transform: 'rotate(40 9 -5)' }, a.rot);
      face.style.animationDelay = (-Math.random() * 2.8).toFixed(2) + 's';""")
rep("""    a.shadow.setAttribute('transform', `translate(2 9) rotate(${ang})`);
    a.depth.setAttribute('transform', `translate(0 4.5) rotate(${ang})`);""", """    a.shadow.setAttribute('transform', `translate(3 13) rotate(${ang})`);
    for (const d of a.depths) d.node.setAttribute('transform', `translate(0 ${d.k}) rotate(${ang})`);""")

# ---------- sahne nabzı ----------
rep("""  function praise(text, kind, sub, ms) {
    const layer = $('praise');""", """  let scene = { pulse() {} };
  function praise(text, kind, sub, ms) {
    scene.pulse(kind === 'cool' ? '120,190,255' : kind === 'pink' ? '255,120,190' : '255,205,80', 0.7);
    const layer = $('praise');""")
rep("""  J.attach($('phone'));""", """  J.attach($('phone'));
  scene = J.scene($('scene'));""")

# ---------- çark: yeni dönüş ----------
a = s.index("  function spin() {")
b = s.index("  /* ---------- seviye ---------- */")
s = s[:a] + r"""  const SHOW = { bomb: 1, ghost: 1, portal: 1, '*': 1 };
  function shockwave(x, y, color) {
    if (reduce) return;
    const ring = document.createElement('div');
    ring.className = 'shock';
    ring.style.left = x + 'px'; ring.style.top = y + 'px';
    if (color) ring.style.borderColor = color;
    $('phone').appendChild(ring);
    ring.animate([{ transform: 'scale(0.3)', opacity: 1 }, { transform: 'scale(7)', opacity: 0 }], { duration: 650, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => ring.remove();
  }

  /* Gerçek çark hissi: hızlı dönüş, bulanıklık, tık sesleri; güç gelecekse son üç simgede yavaşlayıp bekletir, sonra "pat". */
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
          if (!teasing) { teasing = true; r.box.classList.add('tease'); SND.tease(T2 / 1000); }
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
        if (done) { r.strip.style.filter = 'none'; r.box.classList.remove('tease'); resolve(); }
        else requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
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
      const cab = document.querySelector('.cabinet');
      cab.classList.remove('shake'); void cab.offsetWidth; cab.classList.add('shake');
      const [rx, ry] = centerOf(r.box);
      shockwave(rx, ry, s === 'ghost' ? '#9fc1ff' : s === 'portal' ? '#b89bff' : null);
      scene.pulse(s === 'ghost' ? '150,190,255' : s === 'portal' ? '180,140,255' : '255,200,70', 1);
      if (s === '*') {
        starSlots[i] = true;
        J.burst(rx, ry, 35, { power: 8 });
        SND.reward();
        praise('Yıldız!', '', `${i + 1}. aynayı sen seç`, 1200);
      } else {
        inv[s] = Math.min(9, inv[s] + 1);
        starSlots[i] = false;
        celebratePower(s, i);
        praise(POWER_NAMES[s] + '!', s === 'ghost' ? 'cool' : s === 'portal' ? 'pink' : '', 'kazandın', 1300);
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
    const got = results.filter((x, i) => x && !held[i] && POWER_NAMES[x]).map((x) => POWER_NAMES[x]);
    held = [false, false, false];
    spinning = false;
    syncSlots();
    const notes = [];
    const act = results.filter((x) => x !== null);
    if (act.length === 3 && act.every((x) => x === act[0]) && act[0] !== '.') {
      spins += 2; notes.push('Üçlü! +2 çevirme');
      praise('ÜÇLÜ!', 'cool', '+2 çevirme', 1500);
      SND.win(); J.vibrate([30, 40, 30]);
      reels.forEach((r) => { const [rx, ry] = centerOf(r.box); J.burst(rx, ry, 35, { power: 9 }); shockwave(rx, ry); });
    }
    if (got.length) notes.push(got.join(' ve ') + ' kazandın');
    if (starSlots.some(Boolean)) notes.push('Yıldızlı aynaya dokunup yönünü seç');
    say(notes.length ? notes.join('. ') + '.' : 'Aynalar yerleşti.', notes[0] && notes[0].startsWith('Üçlü') ? 'win' : '');
    hud(); checkEnd();
  }

  function spin() {
    if (spins <= 0 || busy || spinning || hearts <= 0 || !st.arrows.length) return;
    spinning = true; spins--; armed = null; clearPath(); hud();
    say('Çark dönüyor…');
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

""" + s[b:]

open(p, 'w', encoding='utf-8').write(s)
print('patched')
