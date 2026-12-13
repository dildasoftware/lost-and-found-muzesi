// Statik site: derleme yok. Amplify'ın beklediği "dist" klasörüne dosyaları kopyalar.
const fs = require('fs'), path = require('path');
const skip = new Set(['.git', 'node_modules', 'dist', 'package.json', 'build.js']);
fs.rmSync('dist', { recursive: true, force: true });
fs.mkdirSync('dist');
for (const n of fs.readdirSync('.')) if (!skip.has(n)) fs.cpSync(n, path.join('dist', n), { recursive: true });
console.log('dist hazır:', fs.readdirSync('dist').join(', '));
