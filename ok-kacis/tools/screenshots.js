#!/usr/bin/env node
/*
 * Prizmo ham oyun görüntülerini 7 dilde üretir (iPhone 6,9 inç: 1320×2868).
 * Çıktı: store/raw-screenshots/<dil>/1-hero.jpg … 5-menu.jpg
 * Tanıtım görselleri (başlıklı) bunlardan üretilir: tools/marketing-shots.js
 *
 * Gerekenler: Playwright (Chromium ile).
 *   node ok-kacis/tools/screenshots.js            # bütün diller
 *   node ok-kacis/tools/screenshots.js tr en      # sadece bazıları
 */
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const GAME = 'file://' + path.join(ROOT, 'www', 'index.html') + '?debug';
const OUT = path.join(ROOT, 'store', 'raw-screenshots');
const WEB = path.join(ROOT, 'site', 'img', 'screens');
const listing = JSON.parse(fs.readFileSync(path.join(ROOT, 'store', 'listing.json'), 'utf8'));
const BROWSER_LOCALE = { tr: 'tr-TR', en: 'en-US', pt: 'pt-BR', de: 'de-DE', fr: 'fr-FR', ja: 'ja-JP', ko: 'ko-KR' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let sharp = null;
try { sharp = require('sharp'); } catch (e) { /* isteğe bağlı */ }

async function open(browser, lang) {
  const ctx = await browser.newContext({
    viewport: { width: 440, height: 956 },
    deviceScaleFactor: 3,
    locale: BROWSER_LOCALE[lang],
  });
  const page = await ctx.newPage();
  await page.goto(GAME);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.querySelectorAll('#heroVid video')].every((v) => v.readyState >= 3), null, { timeout: 15000 });
  await sleep(300);
  return { ctx, page };
}
const P = (page, fn, arg) => page.evaluate(fn, arg);
const level = async (page, n) => {
  await P(page, (l) => { window.__prizma.closeMenu(); window.__prizma.start(l); document.getElementById('intro').hidden = true; }, n);
  await sleep(1700); // okların yerine gelmesi
};
// Videonun belirli bir anını bekle
const videoAt = (page, kind, t) => page.waitForFunction(([k, s]) => {
  const v = document.querySelector(`#heroVid video[data-kind="${k}"]`);
  return v && !document.getElementById('heroVid').hidden && v.currentTime >= s;
}, [kind, t], { timeout: 12000, polling: 16 });

// Kayıtlı çözümden, şu anki düzende sekerek çıkabilecek okları bulur
const bouncers = (page) => P(page, () => {
  const s = window.__prizma.state;
  return s.solution[0].arrows;
});

const SCENES = [
  {
    file: '1-hero.jpg',
    async run(page) {
      await level(page, 31);
      await P(page, () => window.__prizma.give('bomb'));
      await page.click('.pw[data-p="bomb"]');
      const arrows = await page.$$('#board .arrow');
      await arrows[Math.min(4, arrows.length - 1)].click();
      await videoAt(page, 'fly', 1.97);
      await sleep(60);
    },
  },
  {
    file: '2-mirror.jpg',
    async run(page) {
      await level(page, 22);
      const sol = (await P(page, () => window.__prizma.state.solution))[0];
      await P(page, (cfg) => window.__prizma.debugSlots(cfg), sol.config);
      // İki oku art arda aynadan sektirerek çıkar (övgü yazısı çıksın), üçüncüsünün yolunu göster
      for (let k = 0; k < 2; k++) {
        const id = await P(page, () => window.__prizma.bouncer());
        if (id == null) break;
        await page.click(`#board .arrow[data-id="${id}"]`);
        await page.waitForFunction(() => !document.querySelector('#spin').disabled || document.querySelector('.praise'), null, { timeout: 5000 });
        await page.waitForFunction((x) => !document.querySelector(`#board .arrow[data-id="${x}"]`), id, { timeout: 5000 });
      }
      const next = await P(page, () => window.__prizma.bouncer());
      if (next != null) await page.hover(`#board .arrow[data-id="${next}"]`);
      await page.waitForSelector('.praise', { timeout: 1500 }).catch(() => {});
      await sleep(260);
    },
  },
  {
    file: '3-reels.jpg',
    async run(page) {
      await level(page, 31);
      for (let i = 0; i < 30; i++) {
        await page.click('#spin', { force: true });
        const landed = await page.waitForSelector('.reel.tease', { timeout: 3500 }).then(() => true).catch(() => false);
        if (landed) {
          await page.waitForSelector('.reel.tease', { state: 'detached', timeout: 6000 });
          await sleep(330);
          return;
        }
        await sleep(400);
        const spins = await P(page, () => window.__prizma.state.spins);
        if (spins <= 0) await level(page, 31);
      }
    },
  },
  {
    file: '4-rainbow.jpg',
    async run(page) {
      await level(page, 22);
      await P(page, () => window.__prizma.fill());
      await sleep(1900);
      await page.click('#ult', { force: true });
      const arrows = await page.$$('#board .arrow');
      await arrows[0].click();
      await videoAt(page, 'rain', 1.72);
      await sleep(40);
    },
  },
  {
    file: '5-menu.jpg',
    async run(page) {
      await P(page, () => window.__prizma.openMenu());
      await sleep(500);
    },
  },
];

(async () => {
  const only = process.argv.slice(2);
  const langs = Object.keys(listing.locales).filter((l) => !only.length || only.includes(l));
  const browser = await chromium.launch();
  fs.mkdirSync(WEB, { recursive: true });
  for (const lang of langs) {
    const dir = path.join(OUT, listing.locales[lang]);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    for (const scene of SCENES) {
      const { ctx, page } = await open(browser, lang);
      await scene.run(page);
      const file = path.join(dir, scene.file);
      await page.screenshot({ path: file, type: 'jpeg', quality: 88 });
      if (sharp && scene.file.startsWith('2-')) {
        await sharp(file).resize(600).jpeg({ quality: 80, mozjpeg: true }).toFile(path.join(WEB, `${lang}.jpg`));
      }
      await ctx.close();
    }
    console.log('ok', lang);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
