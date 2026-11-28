/* Esporta soltanto i file pubblici del configuratore per Cloudflare Pages. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
fs.mkdirSync(output, { recursive: true });
// La pulizia è limitata alla directory generata, mai ai documenti cliente.
for (const name of fs.readdirSync(output)) fs.rmSync(path.join(output, name), { recursive: true, force: true });
for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
  if (entry.isFile() && /\.(?:html|css|js|webmanifest)$/.test(entry.name)) fs.copyFileSync(path.join(root, entry.name), path.join(output, entry.name));
}
for (const name of ['assets', 'vendor']) fs.cpSync(path.join(root, name), path.join(output, name), { recursive: true });
console.log('File pubblici del configuratore pronti in dist/');
