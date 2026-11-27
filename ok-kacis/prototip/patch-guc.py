import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:90])
    s = s.replace(old, new)

# ---------- CSS ----------
rep(".hero-vid video { width: 100%; aspect-ratio: 600 / 480; display: block;",
    ".hero-vid video:not(.on) { display: none; }\n.hero-vid video { width: 100%; aspect-ratio: 600 / 480; display: block;")
rep(".intro-face {", """.meter-row { display: flex; align-items: center; gap: 8px; padding: 0 2px; }
.meter { flex: 1; height: 12px; border-radius: 6px; overflow: hidden; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.16); }
.meter i { display: block; height: 100%; width: 0; border-radius: 6px; transition: width 0.45s cubic-bezier(.2,.8,.3,1);
  background: linear-gradient(90deg, #ff3355, #ff8400, #ffcc00, #00d47e, #00b4ff, #6366f1, #d946ef); }
.ult { flex: none; font: 800 0.74rem/1 var(--f-display); letter-spacing: 0.02em; padding: 0.5rem 0.7rem; border-radius: 10px; border: 0; cursor: pointer; color: #14243a;
  background: linear-gradient(90deg, #ff8fa3, #ffd36b, #7ff0b8, #7fd3ff, #d9a3ff); }
.ult:disabled { opacity: 0.35; filter: grayscale(0.7); cursor: default; }
.ult.ready { animation: ultReady 0.9s ease-in-out infinite alternate; }
.ult[aria-pressed="true"] { outline: 3px solid #ffffff; outline-offset: 2px; }
@keyframes ultReady { to { transform: scale(1.06); box-shadow: 0 0 16px rgba(255, 255, 255, 0.7); } }
.shield-ico { display: inline-grid; place-items: center; }
.shield-ico svg { width: 16px; height: 18px; }
.stage.shielded .board-wrap::after { content: ""; position: absolute; inset: 0; border-radius: 14px; pointer-events: none; z-index: 2;
  box-shadow: 0 0 0 3px rgba(127, 227, 255, 0.95), 0 0 26px rgba(127, 227, 255, 0.8), inset 0 0 34px rgba(127, 227, 255, 0.35);
  animation: shieldGlow 1.6s ease-in-out infinite alternate; }
@keyframes shieldGlow { to { box-shadow: 0 0 0 3px rgba(217, 160, 255, 0.95), 0 0 34px rgba(217, 160, 255, 0.8), inset 0 0 40px rgba(217, 160, 255, 0.3); } }
.intro-face {""")
rep("  .shake, .slot-glow, .spinny, .spinny-rev, .trail, .pw.pulse, .marquee.lit .spectrum { animation: none; }",
    "  .shake, .slot-glow, .spinny, .spinny-rev, .trail, .pw.pulse, .marquee.lit .spectrum, .ult.ready, .stage.shielded .board-wrap::after { animation: none; }")

# ---------- HTML ----------
rep("""<div class="hero-vid" id="heroVid" aria-hidden="true" hidden><video src="img/prizmo-ucus.mp4" muted playsinline preload="auto"></video></div>""",
    """<div class="hero-vid" id="heroVid" aria-hidden="true" hidden><video data-kind="fly" src="img/prizmo-ucus.mp4" muted playsinline preload="auto"></video><video data-kind="rain" src="img/prizmo-yagmur.mp4" muted playsinline preload="auto"></video><video data-kind="shield" src="img/prizmo-kalkan.mp4" muted playsinline preload="auto"></video></div>""")
rep("""            <span class="hearts" id="hearts" aria-label="Can">♥♥♥</span>""",
    """            <span class="hearts" id="hearts" aria-label="Can">♥♥♥</span>
            <span class="shield-ico" id="shieldIco" title="Kalkan" hidden><svg viewBox="0 0 20 22" aria-label="Kalkan açık"><path d="M10 1.5 18.5 6.2v9.6L10 20.5 1.5 15.8V6.2z" fill="rgba(127,227,255,0.25)" stroke="#7fe3ff" stroke-width="2" stroke-linejoin="round"/></svg></span>""")
rep("""          <div class="powers" id="powers"></div>""", """          <div class="meter-row">
            <div class="meter" role="progressbar" aria-label="Prizma gücü" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="meter"><i id="meterFill"></i></div>
            <button class="ult" id="ult" type="button" disabled aria-pressed="false">Gökkuşağı</button>
          </div>
          <div class="powers" id="powers"></div>""")
rep("""<p><b>Yıldız.</b> O çarkın aynasının yönünü sen seçersin.</p></div>""",
    """<p><b>Yıldız.</b> O çarkın aynasının yönünü sen seçersin.</p></div>
        <div class="power"><svg viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="rbw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff3355"/><stop offset="0.5" stop-color="#ffcc00"/><stop offset="1" stop-color="#6366f1"/></linearGradient></defs><path d="M5 30a15 15 0 0 1 30 0" fill="none" stroke="url(#rbw)" stroke-width="6" stroke-linecap="round"/></svg><p><b>Gökkuşağı.</b> Aynadan sekerek çıkardığın oklar prizma göstergesini doldurur. Dolunca Prizmo gelir ve dokunduğun renkteki 5 oka kadar hepsini uçurur.</p></div>
        <div class="power"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4 34 12v16l-14 8-14-8V12z" fill="rgba(127,227,255,0.25)" stroke="#38bdf8" stroke-width="3" stroke-linejoin="round"/></svg><p><b>Kalkan.</b> Canın 1'e düşünce Prizmo gelip kalkan açar (bölüm başına bir kez). Bir sonraki hatanda can gitmez.</p></div>""")

# ---------- Video altyapısı: üç klip ----------
a = s.index("  let videoFailed = false;")
b = s.index("  function heroAct(target, onImpact, D) {")
s = s[:a] + r"""  /* Prizmo klipleri: fly = ışın atar, rain = gökkuşağı yağdırır, shield = kalkan açar. Zamanlar saniye. */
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

""" + s[b:]
rep("    if (!reduce && videoReady()) return heroVideo(target, onImpact, D && D < 1700 ? 1.3 : 1);",
    "    if (!reduce && videoReady('fly')) return heroVideo(target, onImpact, D && D < 1700 ? 1.3 : 1, 'fly');")
rep("    if (videoReady()) {\n      const vb = svg.viewBox.baseVal;", "    if (videoReady('fly')) {\n      const vb = svg.viewBox.baseVal;")
rep("const v = $('heroVid').querySelector('video'); try { v.load(); } catch (e) { /* yok say */ }",
    "$('heroVid').querySelectorAll('video').forEach((v) => { try { v.load(); } catch (e) { /* yok say */ } });")

# ---------- Prizma göstergesi ve Gökkuşağı ----------
rep("  let autoNext = 0;", r"""  let meter = 0;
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
      setTimeout(() => praise('Prizma gücü hazır!', 'cool', 'Gökkuşağı düğmesine bas', 1500), 350);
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
    say('Prizmo gökkuşağını çağırıyor…');
    const vb = svg.viewBox.baseVal;
    heroPlay('rain', toPhone(vb.width / 2, vb.height / 2), () => {
      targets.forEach((t, i) => setTimeout(() => liftAway(t, i), i * 130));
      setTimeout(() => {
        busy = false;
        praise('Gökkuşağı!', 'pink', `${targets.length} ok uçtu`, 1300);
        say(`Gökkuşağı ${targets.length} oku uçurdu.`);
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
    if (shieldUsed || shield || hearts !== 1 || !st.arrows.length) return;
    shieldUsed = true;
    busy = true; hud();
    say('Prizmo seni korumaya geliyor…');
    const vb = svg.viewBox.baseVal;
    heroPlay('shield', toPhone(vb.width / 2, vb.height / 2), () => {
      shield = true; renderShield();
      SND.reward();
      praise('Kalkan!', 'cool', 'bir hatan affedilecek', 1400);
      say('Kalkan açık: bir sonraki hatanda can gitmez.');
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

  let autoNext = 0;""")

# Gösterge dolumu: sekerek çıkış ve kırılan oklar
rep("""        const smashed = res.events.filter((e) => e.type === 'breakStone').length;""",
    """        const smashed = res.events.filter((e) => e.type === 'breakStone').length;
        addMeter((res.bounces > 0 ? 10 + 5 * (res.bounces - 1) : 3) + broke * 8);""")

# Gökkuşağı: oka dokununca o renk
rep("""    const power = armed;
    if (power === 'bomb' && !a.charged && !reduce) {""", """    const power = armed;
    if (power === 'rainbow') { ultimate(a); return; }
    if (power === 'bomb' && !a.charged && !reduce) {""")
rep("""    if (armed === 'portal') {
      el('circle', { cx: X(a.c), cy: Y(a.r), r: 24, fill: 'none', stroke: 'var(--violet)', 'stroke-width': 3, 'stroke-dasharray': '5 4' }, layer.path);
      return;
    }""", """    if (armed === 'portal') {
      el('circle', { cx: X(a.c), cy: Y(a.r), r: 24, fill: 'none', stroke: 'var(--violet)', 'stroke-width': 3, 'stroke-dasharray': '5 4' }, layer.path);
      return;
    }
    if (armed === 'rainbow') {
      [a].concat(st.arrows.filter((x) => x !== a && x.col === a.col)).slice(0, 5).forEach((t) =>
        el('circle', { cx: X(t.c), cy: Y(t.r), r: 24, fill: 'none', stroke: '#ffffff', 'stroke-width': 3, 'stroke-dasharray': '5 4' }, layer.path));
      return;
    }""")

# Kalkan: hata anı
rep("""        hearts--; shake(); streak = 0;""", """        const saved = useShield();
        if (!saved) hearts--;
        shake(); streak = 0;""")
rep("""        say(why + ' −1 can.', 'lose');""", """        say(why + (saved ? ' Kalkan seni korudu, can gitmedi.' : ' −1 can.'), saved ? '' : 'lose');
        if (!saved && hearts === 1) setTimeout(callShield, 500);""")

# Takılınca: Prizmo'yu çağır (+3 çevirme)
rep("""        say('Çevirme kalmadı.', 'lose', { label: '+3 çevirme (ücretsiz)', onClick: () => { freeSpinUsed = true; spins += 3; say('3 çevirme eklendi.'); hud(); } });""",
    """        say('Çevirme kalmadı.', 'lose', { label: "Prizmo'yu çağır (+3 çevirme)", onClick: () => {
          if (freeSpinUsed) return;
          freeSpinUsed = true; busy = true; hud();
          say('Prizmo geliyor…');
          const vb = svg.viewBox.baseVal;
          heroPlay('fly', toPhone(vb.width / 2, vb.height * 0.85), () => {
            spins += 3; busy = false;
            praise('+3 çevirme', 'cool', 'Prizmo getirdi', 1300);
            say('Prizmo 3 çevirme getirdi.'); hud();
          });
        } });""")

# hud ve başlangıç
rep("""    shownSym = ['.', '.', '.'];""", """    shownSym = ['.', '.', '.'];
    shield = false; shieldUsed = false;""")
rep("""    drawBoard(); buildReels(); buildPowers(); syncSlots(); hud();""", """    drawBoard(); buildReels(); buildPowers(); syncSlots(); hud(); renderShield();""")
rep("""  $('spin').addEventListener('click', spin);""", """  $('ult').addEventListener('click', () => {
    if (meter < 100 || busy || spinning) return;
    armed = armed === 'rainbow' ? null : 'rainbow';
    SND.tap(); clearPath();
    say(armed ? 'Gökkuşağı hazır: bir oka dokun, o renkteki oklar (en fazla 5) uçup gidecek.' : 'Gökkuşağı bırakıldı.');
    hud();
  });
  $('spin').addEventListener('click', spin);""")

open(p, 'w', encoding='utf-8').write(s)
print('patched')

s = open(p, encoding='utf-8').read()
old = "    $('spins').textContent = spins;\n"
assert s.count(old) == 1
s = s.replace(old, old + "    if ($('ult')) renderMeter();\n")
open(p, 'w', encoding='utf-8').write(s)
print('hud hooked')
