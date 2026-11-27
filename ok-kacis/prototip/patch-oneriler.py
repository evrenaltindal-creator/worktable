import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:90])
    s = s.replace(old, new)

# 1) Çark camındaki parlama daha hafif
rep("rgba(255, 255, 255, 0) 24%, rgba(255, 255, 255, 0.52) 36%, rgba(255, 255, 255, 0.08) 44%, rgba(255, 255, 255, 0) 56%",
    "rgba(255, 255, 255, 0) 26%, rgba(255, 255, 255, 0.2) 36%, rgba(255, 255, 255, 0.04) 44%, rgba(255, 255, 255, 0) 54%")

# 1b) "Boş ayna" simgesi daha koyu ve okunur
rep("""`<rect x="7" y="7" width="26" height="26" rx="7" fill="rgba(99,102,241,0.1)" stroke="#7c8ac4" stroke-width="2" stroke-dasharray="4 4"/>` +
        `<circle cx="20" cy="20" r="2.4" fill="#7c8ac4" opacity="0.65"/></svg>`;""",
    """`<rect x="7" y="7" width="26" height="26" rx="7" fill="rgba(49,46,129,0.12)" stroke="#3b4677" stroke-width="2.8" stroke-dasharray="4.5 3.5"/>` +
        `<circle cx="20" cy="20" r="2.8" fill="#3b4677"/></svg>`;""")

# 2) Aynalar gümüş: mavi oklarla karışmasın
rep("lin('mirrorGlass', [['0', '#ffffff'], ['0.26', '#70eeff'], ['0.65', '#1d8cff'], ['1', '#3b24b8']], 0, 1);",
    "lin('mirrorGlass', [['0', '#ffffff'], ['0.3', '#eef2f9'], ['0.62', '#b3bfd6'], ['1', '#66738f']], 0, 1);")
rep("el('line', { x1: -17.5, y1: 20.5, x2: 17.5, y2: -14.5, stroke: '#172566', 'stroke-width': 9.2, 'stroke-linecap': 'round' }, m);",
    "el('line', { x1: -17.5, y1: 20.5, x2: 17.5, y2: -14.5, stroke: '#2b3347', 'stroke-width': 9.2, 'stroke-linecap': 'round' }, m);")
rep("el('circle', { r: 3.6, fill: 'url(#chromeCap)', stroke: '#1b2b7a', 'stroke-width': 1 }, m);",
    "el('circle', { r: 3.6, fill: 'url(#chromeCap)', stroke: '#2b3347', 'stroke-width': 1 }, m);")
rep("""`<linearGradient id="im${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="32%" stop-color="#56e0ff"/><stop offset="70%" stop-color="#2563eb"/><stop offset="100%" stop-color="#4f46e5"/></linearGradient></defs>` +""",
    """`<linearGradient id="im${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="32%" stop-color="#e8edf6"/><stop offset="70%" stop-color="#a7b4cc"/><stop offset="100%" stop-color="#5f6c88"/></linearGradient></defs>` +""")
rep("""`<line x1="8.5" y1="32.5" x2="32.5" y2="8.5" stroke="#141e5c" stroke-width="8.5" stroke-linecap="round"/>` +""",
    """`<line x1="8.5" y1="32.5" x2="32.5" y2="8.5" stroke="#2b3347" stroke-width="8.5" stroke-linecap="round"/>` +""")
rep("""`<circle cx="20" cy="20" r="2.7" fill="#ffffff" stroke="#1d4ed8" stroke-width="1.2"/></g></svg>`;""",
    """`<circle cx="20" cy="20" r="2.7" fill="#ffffff" stroke="#4b5670" stroke-width="1.2"/></g></svg>`;""")
rep("  --mirror: #38bdf8;\n  --mirror-dark: #1d4ed8;", "  --mirror: #c9d3e6;\n  --mirror-dark: #5f6c88;")
rep("--mirror: #56ccf2; --mirror-dark: #2563eb;", "--mirror: #d3dcec; --mirror-dark: #6b7895;", count=2)

# 3) Yanıp sönen ampuller yerine durgun ışık tayfı; yalnızca olaylarda bir kez parlar
a = s.index("/* 7 renkli gökkuşağı arcade ampul şeridi */")
b = s.index(".marquee-title {")
s = s[:a] + """/* Prizma tayfı: durgun ışık şeridi, yalnızca çark durunca ya da ödülde bir kez parlar */
.marquee { display: flex; align-items: center; gap: 10px; padding: 2px 6px 3px; }
.spectrum { flex: 1; height: 4px; border-radius: 2px; opacity: 0.6;
  background: linear-gradient(90deg, #ff3355, #ff8400, #ffcc00, #00d47e, #00b4ff, #6366f1, #d946ef); }
.spectrum.l { -webkit-mask-image: linear-gradient(90deg, transparent, #000 70%); mask-image: linear-gradient(90deg, transparent, #000 70%); }
.spectrum.r { -webkit-mask-image: linear-gradient(270deg, transparent, #000 70%); mask-image: linear-gradient(270deg, transparent, #000 70%); }
.prism-ico { width: 18px; height: 16px; flex: none; }
.marquee.lit .spectrum { animation: lit 0.9s ease-out; }
@keyframes lit { 25% { opacity: 1; filter: brightness(1.7) drop-shadow(0 0 6px #ffffff); } }
""" + s[b:]
rep("  .shake, .slot-glow, .spinny, .spinny-rev, .trail, .pw.pulse, .bulb { animation: none; }",
    "  .shake, .slot-glow, .spinny, .spinny-rev, .trail, .pw.pulse, .marquee.lit .spectrum { animation: none; }")
rep("""            <span class="bulb b1"></span><span class="bulb b2"></span><span class="bulb b3"></span>
            <span class="marquee-title">PRİZMA ÇARK</span>
            <span class="bulb b4"></span><span class="bulb b5"></span><span class="bulb b6"></span><span class="bulb b7"></span>""",
    """            <span class="spectrum l"></span>
            <svg class="prism-ico" viewBox="0 0 18 16"><path d="M9 1.5 16.5 14.5h-15z" fill="rgba(255,255,255,0.16)" stroke="#ffffff" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 4.5 6 12.5" stroke="#ffffff" stroke-width="1" opacity="0.6"/></svg>
            <span class="marquee-title">PRİZMA ÇARK</span>
            <span class="spectrum r"></span>""")

# Tayf yalnızca olaylarda parlar
rep("  function onLand(i, s, target) {", """  function lightUp() {
    const m = document.querySelector('.marquee');
    if (!m) return;
    m.classList.remove('lit'); void m.offsetWidth; m.classList.add('lit');
  }
  function onLand(i, s, target) {""")
rep("      SND.land();", "      SND.land();\n      lightUp();")
rep("      praise('ÜÇLÜ!', 'cool', '+2 çevirme', 1500);", "      praise('ÜÇLÜ!', 'cool', '+2 çevirme', 1500);\n      lightUp();")
rep("      SND.win(); J.rain(170); J.vibrate([40, 60, 40]);", "      SND.win(); J.rain(170); J.vibrate([40, 60, 40]); lightUp();")

open(p, 'w', encoding='utf-8').write(s)
print('patched')
