const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'prizma-oyun.src.html'), 'utf8');
const engine = fs.readFileSync(path.join(__dirname, '..', 'www', 'js', 'prizma.js'), 'utf8');
const juice = fs.readFileSync(path.join(__dirname, '..', 'www', 'js', 'prizma-juice.js'), 'utf8');
for (const [name, code] of [['engine', engine], ['juice', juice]]) if (/<\/script/i.test(code)) throw new Error('script tag in ' + name);
// Görseller ve video tek dosyalık sürümde data: adresi olarak gömülür; yerelde img/ klasöründen de açılır.
const MIME = { webp: 'image/webp', mp4: 'video/mp4' };
const inline = (html) => html.replace(/img\/((?:kahraman|prizmo)-[a-z0-9-]+\.(webp|mp4))/g, (m, f, ext) =>
  `data:${MIME[ext]};base64,` + fs.readFileSync(path.join(__dirname, 'img', f)).toString('base64'));
const out = inline(src.replace('/*PRIZMA_ENGINE*/', () => engine).replace('/*JUICE*/', () => juice));
fs.writeFileSync(path.join(__dirname, 'prizma-oyun.html'), out);
console.log('ok', out.length);
