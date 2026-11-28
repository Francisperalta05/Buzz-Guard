// Verifica los builds del playable: peso, peticiones externas y llamada de CTA correcta por red.
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'playable/dist');
const { unzipSync } = createRequire(join(root, 'playable/package.json'))('fflate');
const stores = JSON.parse(readFileSync(join(root, 'shared/stores.json'), 'utf8'));

const LIMIT = 1024 * 1024; // objetivo común: < 1 MB (el límite más estricto documentado, ver docs/redes.md)
const CTA = {
  test: ['window.open'], applovin: ['.open(', 'mraid'], unity: ['.open(', 'mraid'], meta: ['FbPlayableAd', 'onCTAClick'],
  google: ['ExitApi', '.exit()'], tiktok: ['openAppStore'], mintegral: ['install', 'gameEnd'],
};
const ALLOWED_URL = [/^http:\/\/www\.w3\.org\/2000\/svg$/, ...[stores.android, stores.ios].map((u) => new RegExp('^' + u.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '$'))];
const GOOGLE_SDK = 'https://tpc.googlesyndication.com/pagead/gadgets/html5/api/exitapi.js';

let bad = 0;
const rows = [];
for (const net of Object.keys(CTA)) {
  const errs = [];
  const file = join(dist, net, 'index.html');
  if (!existsSync(file)) { rows.push([net, '-', '-', 'FALTA index.html']); bad++; continue; }
  const buf = readFileSync(file), html = buf.toString('utf8');
  if (buf.length >= LIMIT) errs.push(`pesa ${buf.length} B (≥ 1 MB)`);
  // peticiones externas: etiquetas con src/href externos y cualquier URL no permitida
  const urls = [...html.matchAll(/https?:\/\/[^\s"'`)<>\\]+/g)].map((m) => m[0]);
  for (const u of urls) {
    if (net === 'google' && u === GOOGLE_SDK) continue;
    if (!ALLOWED_URL.some((re) => re.test(u))) errs.push(`URL externa: ${u}`);
  }
  for (const m of html.matchAll(/<(?:script|link|img|iframe)[^>]+(?:src|href)=["']([^"']+)["']/g)) {
    if (!(net === 'google' && m[1] === GOOGLE_SDK)) errs.push(`recurso externo: ${m[1]}`);
  }
  if (/fetch\(|XMLHttpRequest|sendBeacon/.test(html)) errs.push('contiene fetch/XHR/sendBeacon');
  if (/localStorage|sessionStorage/.test(html)) errs.push('usa almacenamiento local');
  for (const token of CTA[net]) if (!html.includes(token)) errs.push(`falta llamada de CTA: ${token}`);
  // paquetes ZIP
  const zip = { google: 'google.zip', tiktok: 'tiktok.zip', mintegral: 'mintegral.zip' }[net];
  if (zip) {
    const zp = join(dist, zip);
    if (!existsSync(zp)) errs.push(`falta ${zip}`);
    else {
      const z = readFileSync(zp), files = unzipSync(new Uint8Array(z));
      const inner = net === 'mintegral' ? 'buzz_guard.html' : 'index.html';
      if (!files[inner]) errs.push(`${zip} sin ${inner}`);
      if (net === 'tiktok' && !files['config.json']) errs.push('tiktok.zip sin config.json');
      if (z.length >= LIMIT) errs.push(`${zip} ≥ 1 MB`);
    }
  }
  if (net === 'meta' && buf.length > 2 * 1024 * 1024) errs.push('Meta: HTML > 2 MB');
  rows.push([net, (buf.length / 1024).toFixed(0) + ' KB', (gzipSync(buf).length / 1024).toFixed(0) + ' KB', errs.length ? 'FALLA' : 'ok']);
  errs.forEach((e) => console.log(`  ${net}: ${e}`));
  bad += errs.length;
}
console.log('\nred          html      gzip     estado');
for (const r of rows) console.log(`${String(r[0]).padEnd(12)} ${String(r[1]).padEnd(9)} ${String(r[2]).padEnd(8)} ${r[3]}`);
console.log(bad ? `\n${bad} problema(s)` : '\nTodos los builds cumplen: peso < 1 MB, sin peticiones externas y CTA correcta.');
process.exit(bad ? 1 : 0);
