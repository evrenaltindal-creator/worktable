p = 'prizma-oyun.src.html'
s = open(p, encoding='utf-8').read()
a = "give(pw) { inv[pw] = (inv[pw] || 0) + 1; hud(); }, "
assert s.count(a) == 1
s = s.replace(a, a + "fill() { addMeter(100); }, failing() { const x = st.arrows.find((q) => !Prizma.trace(L, st, q).ok); return x ? x.id : null; }, ")
# Aynı gücü iki kez kazanınca "Bomba ve Bomba" yerine "2 Bomba"
b = "    if (got.length) notes.push(got.join(' ve ') + ' kazandın');"
assert s.count(b) == 1
s = s.replace(b, """    if (got.length) {
      const counts = {};
      got.forEach((g) => { counts[g] = (counts[g] || 0) + 1; });
      notes.push(Object.entries(counts).map(([g, c]) => (c > 1 ? c + ' ' : '') + g).join(' ve ') + ' kazandın');
    }""")
open(p, 'w', encoding='utf-8').write(s)
print('ok')
