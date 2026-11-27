const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'prizma-oyun.src.html'), 'utf8');
const engine = fs.readFileSync(path.join(__dirname, '..', 'www', 'js', 'prizma.js'), 'utf8');
if (/<\/script/i.test(engine)) throw new Error('script tag in engine');
const juice = fs.readFileSync(path.join(__dirname, '..', 'www', 'js', 'prizma-juice.js'), 'utf8');
if (/<\/script/i.test(juice)) throw new Error('script tag in juice');
fs.writeFileSync(path.join(__dirname, 'prizma-oyun.html'), src.replace('/*PRIZMA_ENGINE*/', () => engine).replace('/*JUICE*/', () => juice));
console.log('ok');
