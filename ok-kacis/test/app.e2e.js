/*
 * Prizmo uygulaması uçtan uca kontrol (tarayıcıda). Çalıştırmak için:
 *   node ok-kacis/test/app.e2e.js [ekran-görüntüsü-klasörü]
 * Playwright ve Chromium gerektirir (npm test'e dahil değildir).
 */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const assert = require('assert');
const OUT = process.argv[2] || null;

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: 'tr-TR', reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'file://' + path.join(__dirname, '..', 'www', 'index.html') + '?debug';
  await p.goto(url);
  await p.waitForTimeout(600);
  const shot = async (name) => { if (OUT) await p.screenshot({ path: path.join(OUT, name + '.png') }); };
  const state = () => p.evaluate(() => window.__prizma.state);

  // Menü
  assert.strictEqual(await p.isVisible('#menu'), true, 'menü açık başlamalı');
  assert.match(await p.textContent('#btnPlay'), /Devam et/);
  await shot('01-menu');

  // Seviye modu: kayıtlı çözümle 1, 16, 51 seviyelerini bitir
  await p.click('#btnPlay');
  for (const lvl of [1, 16, 51]) {
    await p.evaluate((l) => { window.__prizma.start(l); document.getElementById('intro').hidden = true; }, lvl);
    const sol = (await state()).solution;
    for (const step of sol) {
      await p.evaluate((cfg) => window.__prizma.debugSlots(cfg), step.config);
      for (const id of step.arrows) {
        const node = await p.$(`#board .arrow[data-id="${id}"]`);
        if (node) { await node.click(); await p.waitForTimeout(25); }
      }
    }
    const s = await state();
    assert.strictEqual(s.arrows, 0, `seviye ${lvl} bitmedi`);
    assert.strictEqual(s.hearts, 3, `seviye ${lvl}: can kaybı`);
    assert.match(await p.textContent('#msg'), /Seviye \d+ tamam/);
  }
  await p.evaluate(() => { window.__prizma.start(31); document.getElementById('intro').hidden = true; });
  await shot('02-oyun');

  // Zamana karşı
  await p.evaluate(() => window.__prizma.startTA());
  let s = await state();
  assert.strictEqual(s.mode, 'ta');
  assert.strictEqual(await p.textContent('#spins'), '∞');
  const id = await p.evaluate(() => window.__prizma.failing());
  if (id != null) {
    const before = (await state()).timeLeft;
    await p.click(`#board .arrow[data-id="${id}"]`);
    await p.waitForTimeout(50);
    const after = (await state()).timeLeft;
    assert.ok(before - after >= 2.9, 'hata süreden 3 sn düşmeli');
    assert.strictEqual((await state()).hearts, 3, 'zamana karşıda can gitmemeli');
  }
  await shot('03-zamana-karsi');
  await p.evaluate(() => window.__prizma.setTime(0.2));
  await p.waitForTimeout(500);
  assert.strictEqual(await p.isVisible('#sheet'), true, 'süre bitince sonuç sayfası');
  await shot('04-sonuc');
  await p.click('#sheetBody .big:not(.primary)');
  assert.strictEqual(await p.isVisible('#menu'), true, 'menüye dönmeli');

  // Ayarlar ve dil
  await p.click('#btnSettings');
  await p.selectOption('#setLang', 'ja');
  await p.waitForTimeout(100);
  assert.strictEqual(await p.textContent('#sheetTitle'), '設定');
  await shot('05-ayarlar-ja');
  await p.click('#sheetClose');
  assert.match(await p.textContent('#btnPlay'), /つづける/);
  await p.click('#btnHow');
  await shot('06-nasil-ja');
  await p.click('#sheetClose');
  await p.click('#btnSettings');
  await p.selectOption('#setLang', 'tr');
  await p.click('#sheetClose');

  // Taşma kontrolü
  const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.strictEqual(over, 0, 'yatay taşma');
  assert.deepStrictEqual(errs, [], 'sayfa hataları: ' + errs.join(' | '));
  console.log('app.e2e: menü, 3 seviye, zamana karşı, ayarlar ve dil tamam');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
