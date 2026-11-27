/*
 * Prizmo dil testi: her dilde her anahtar var mı, yer tutucular aynı mı?
 * Çalıştırmak için: node ok-kacis/test/prizmo-i18n.test.js
 */
'use strict';
const assert = require('assert');
const path = require('path');
const I = require(path.join(__dirname, '..', 'www', 'js', 'prizmo-i18n.js'));

const base = I.STRINGS.tr;
const keys = Object.keys(base);
const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join(',');
let checked = 0;
for (const { code } of I.LANGS) {
  const table = I.STRINGS[code];
  assert.ok(table, `${code}: dil tablosu yok`);
  for (const k of keys) {
    assert.ok(typeof table[k] === 'string' && table[k].length, `${code}: "${k}" eksik`);
    assert.strictEqual(holes(table[k]), holes(base[k]), `${code}: "${k}" yer tutucuları farklı`);
    checked++;
  }
  for (const k of Object.keys(table)) {
    const root = k.endsWith('_one') ? k.slice(0, -4) : k;
    assert.ok(k in base || root in base, `${code}: fazladan anahtar "${k}"`);
    if (k.endsWith('_one')) assert.strictEqual(holes(table[k]), holes(base[root]), `${code}: "${k}" yer tutucuları farklı`);
  }
}
// Tekil/çoğul ve doldurma
I.setLang('en');
assert.strictEqual(I.t('arrowsLeft', { n: 1 }), '1 arrow');
assert.strictEqual(I.t('arrowsLeft', { n: 3 }), '3 arrows');
I.setLang('tr');
assert.strictEqual(I.t('arrowsLeft', { n: 1 }), '1 ok');
assert.strictEqual(I.t('levelN', { n: 7 }), 'Seviye 7');
I.setLang('xx');
assert.strictEqual(I.lang, 'en');
console.log(`prizmo-i18n: ${I.LANGS.length} dil, ${checked} metin kontrol edildi`);
