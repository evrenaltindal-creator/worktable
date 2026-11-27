/*
 * Prizmo kimliği: uygulama ikonu (1024, saydamsız) ve açılış ekranı (2732²).
 * Çalıştırmak için: node ok-kacis/tools/make-identity.js   (Playwright gerekir)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const ICON_SRC = path.join(ROOT, 'prototip', 'img', 'kahraman-ikon-1024.png');
const IOS = path.join(ROOT, 'ios', 'App', 'App', 'Assets.xcassets');

(async () => {
  // İkon: yakın çekim kahraman görseli (zaten 1024×1024, RGB).
  fs.copyFileSync(ICON_SRC, path.join(ROOT, 'resources', 'icon-1024.png'));
  fs.copyFileSync(ICON_SRC, path.join(IOS, 'AppIcon.appiconset', 'AppIcon-512@2x.png'));

  // Açılış ekranı
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1366, height: 1366 }, deviceScaleFactor: 2 });
  await p.goto('file://' + path.join(__dirname, 'splash.html'));
  await p.waitForTimeout(400);
  const out = path.join(ROOT, 'resources', 'splash-2732.png');
  await p.screenshot({ path: out, omitBackground: false });
  await b.close();
  for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) {
    fs.copyFileSync(out, path.join(IOS, 'Splash.imageset', f));
  }
  console.log('ikon ve açılış ekranı yazıldı');
})();
