p = 'prizma-oyun.src.html'
s = open(p, encoding='utf-8').read()
a = "window.__prizma = { start, hero: () => heroMoment(), "
assert s.count(a) == 1
s = s.replace(a, "window.__prizma = { start, hero: () => heroMoment(), give(pw) { inv[pw] = (inv[pw] || 0) + 1; hud(); }, ")
open(p, 'w', encoding='utf-8').write(s)
print('ok')
