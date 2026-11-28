// Construye un anuncio autocontenido por red en playable/dist/<red>/ y los ZIP que piden Google, TikTok y Mintegral.
import { build } from 'vite';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync } from 'fflate';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const NETS = ['test', 'applovin', 'unity', 'meta', 'google', 'tiktok', 'mintegral'];
const only = process.argv[2];
const rows = [];

for (const net of NETS.filter((n) => !only || n === only)) {
  process.env.NETWORK = net;
  await build({ root, configFile: join(root, 'vite.config.ts'), logLevel: 'silent' });
  const dir = join(root, 'dist', net);
  const html = readFileSync(join(dir, 'index.html'));
  const extra = [];
  if (net === 'google') {
    writeFileSync(join(root, 'dist', 'google.zip'), zipSync({ 'index.html': html }, { level: 9 }));
    extra.push('google.zip');
  }
  if (net === 'tiktok') {
    // config.json: valores de orientación PROVISIONALES (ver docs/redes.md)
    const cfg = Buffer.from(JSON.stringify({ playable_orientation: 0 }));
    writeFileSync(join(dir, 'config.json'), cfg);
    writeFileSync(join(root, 'dist', 'tiktok.zip'), zipSync({ 'index.html': html, 'config.json': cfg }, { level: 9 }));
    extra.push('tiktok.zip');
  }
  if (net === 'mintegral') {
    writeFileSync(join(root, 'dist', 'mintegral.zip'), zipSync({ 'buzz_guard.html': html }, { level: 9 }));
    extra.push('mintegral.zip');
  }
  const files = readdirSync(dir);
  rows.push({ net, html: html.length, gzip: null, files: files.join(','), extra: extra.join(',') });
}
console.log('\nred          html (KB)  archivos            paquete');
for (const r of rows) console.log(`${r.net.padEnd(12)} ${(r.html / 1024).toFixed(0).padStart(8)}  ${r.files.padEnd(18)}  ${r.extra}`);
