/*
 * Prizma kural ve üretici testleri. Çalıştırmak için:  node ok-kacis/test/prizma.test.js
 */
'use strict';
const assert = require('assert');
const path = require('path');
const P = require(path.join(__dirname, '..', 'www', 'js', 'prizma.js'));

/* Elle kurulmuş küçük tahtalarda kurallar */
function board(size, tiles, arrows, colors) {
  return { size, colors: colors || 1, sides: P.sideColors(colors || 1), tiles, slots: Object.keys(tiles).filter((k) => tiles[k].t === 'slot'), arrows };
}
{
  // Ayna: sağa giden ok / aynasında yukarı döner.
  const b = board(4, { '2,2': { t: 'mirror', m: '/' } }, [{ id: 0, r: 2, c: 0, d: 'R', col: 0 }]);
  const st = P.newState(b);
  const res = P.trace(b, st, st.arrows[0]);
  assert.strictEqual(res.ok, true);
  assert.strictEqual(res.side, 'U');
  assert.strictEqual(res.bounces, 1);
}
{
  // Renk kapısı: iki renkte üst-alt 0, sol-sağ 1.
  const b = board(4, {}, [{ id: 0, r: 1, c: 1, d: 'R', col: 0 }], 2);
  const st = P.newState(b);
  assert.strictEqual(P.trace(b, st, st.arrows[0]).ok, false);
  st.arrows[0].d = 'U';
  assert.strictEqual(P.trace(b, st, st.arrows[0]).ok, true);
}
{
  // Çark aynası: boşken düz geçer, \ iken aşağı döner.
  const b = board(4, { '1,2': { t: 'slot', i: 0 } }, [{ id: 0, r: 1, c: 0, d: 'R', col: 0 }]);
  const st = P.newState(b);
  assert.strictEqual(P.trace(b, st, st.arrows[0]).side, 'R');
  st.slotState[0] = '\\';
  assert.strictEqual(P.trace(b, st, st.arrows[0]).side, 'D');
}
{
  // Taş keser; bomba gücü kırar; görünmezlik değmeden geçer.
  const b = board(5, { '2,2': { t: 'stone' } }, [{ id: 0, r: 2, c: 0, d: 'R', col: 0 }, { id: 1, r: 2, c: 3, d: 'U', col: 0 }]);
  let st = P.newState(b);
  assert.strictEqual(P.trace(b, st, st.arrows[0]).end, 'stone');
  const bomb = P.trace(b, st, st.arrows[0], { power: 'bomb' });
  assert.strictEqual(bomb.ok, true);
  assert.deepStrictEqual(bomb.events.map((e) => e.type), ['breakStone', 'breakArrow']);
  P.apply(b, st, st.arrows[0], bomb);
  assert.strictEqual(st.arrows.length, 0, 'bomba yolundaki oku da kırar');
  assert.strictEqual(st.tiles['2,2'], undefined, 'kırılan taş silinir');
  st = P.newState(b);
  const ghost = P.trace(b, st, st.arrows[0], { power: 'ghost' });
  assert.strictEqual(ghost.ok, true);
  assert.strictEqual(ghost.events.length, 0);
}
{
  // Bomba karesi: geçen ok bombayı alır, sonraki taşı kırar.
  const b = board(5, { '2,1': { t: 'bomb' }, '2,3': { t: 'stone' } }, [{ id: 0, r: 2, c: 0, d: 'R', col: 0 }]);
  const st = P.newState(b);
  const res = P.trace(b, st, st.arrows[0]);
  assert.strictEqual(res.ok, true);
  assert.deepStrictEqual(res.events.map((e) => e.type), ['pick', 'breakStone']);
}
{
  // Portal kapısı: giren ok eşinden aynı yönde çıkar.
  const b = board(5, { '1,1': { t: 'gate', to: [3, 3], id: 0 }, '3,3': { t: 'gate', to: [1, 1], id: 0 } }, [{ id: 0, r: 1, c: 0, d: 'R', col: 0 }]);
  const st = P.newState(b);
  const res = P.trace(b, st, st.arrows[0]);
  assert.strictEqual(res.ok, true);
  assert.ok(res.pts.some((p) => p.jump && p.r === 3 && p.c === 3));
}

/* İlerleme */
assert.strictEqual(P.params(1).colors, 1);
assert.strictEqual(P.params(15).colors, 1);
assert.strictEqual(P.params(16).colors, 2);
assert.strictEqual(P.params(31).colors, 3);
assert.strictEqual(P.params(51).colors, 4);
assert.deepStrictEqual(P.params(10).powers, []);
assert.deepStrictEqual(P.params(31).powers, ['bomb', 'ghost', 'portal']);

/* Üretilen seviyeler: çözülebilir, renkler doğru, karolar çakışmıyor */
const LEVELS = 120;
const t0 = Date.now();
let short = 0;
for (let n = 1; n <= LEVELS; n++) {
  const L = P.generate(n);
  const p = P.params(n);
  assert.ok(P.verify(L), `seviye ${n}: kayıtlı çözüm geçersiz`);
  assert.strictEqual(L.size, p.size, `seviye ${n}: boyut`);
  assert.ok(L.arrows.length >= Math.ceil(p.arrows * 0.75), `seviye ${n}: ok sayısı ${L.arrows.length}/${p.arrows}`);
  if (L.arrows.length < p.arrows) short++;
  const seen = new Set(Object.keys(L.tiles));
  for (const a of L.arrows) {
    const k = a.r + ',' + a.c;
    assert.ok(!seen.has(k), `seviye ${n}: hücre ${k} çakışıyor`);
    seen.add(k);
    assert.ok(a.col >= 0 && a.col < p.colors, `seviye ${n}: ok rengi`);
  }
  const used = new Set(L.arrows.map((a) => a.col));
  if (p.colors > 1) assert.ok(used.size >= 2, `seviye ${n}: en az iki renk ok olmalı`);
  assert.deepStrictEqual(P.generate(n), L, `seviye ${n}: aynı numara aynı tahtayı vermeli`);
}
console.log(`prizma: ${LEVELS} seviye doğrulandı (${short} tanesi hedeften az okla), ${Date.now() - t0} ms`);
