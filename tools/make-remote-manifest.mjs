// Genera manifest.json para los niveles que se sirven desde tu servidor privado.
// Uso: node tools/make-remote-manifest.mjs [carpeta]   (por defecto: levels-remote/)
// La carpeta contiene nivel_21.json, nivel_22.json… (mismo formato que levels/). NO se versiona (está en .gitignore).
// Campos opcionales en cada nivel: "nombre": {"es","en"} e "idea": {"es","en"}; van al manifest.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { validateLevel } from './level-validator.mjs';

const dir = resolve(process.argv[2] ?? 'levels-remote');
if (!existsSync(dir)) {
  console.error(`No existe la carpeta ${dir}. Créala y pon dentro nivel_21.json, nivel_22.json…`);
  process.exit(1);
}
const BUNDLED = 20;
const files = readdirSync(dir).filter((f) => /^nivel_\d{2,3}\.json$/.test(f)).sort();
const levels = [];
let bad = 0;
for (const file of files) {
  const raw = readFileSync(join(dir, file));
  if (raw.length > 64 * 1024) { console.log(`FAIL ${file}\n     - pesa más de 64 KB`); bad++; continue; }
  let level;
  try { level = JSON.parse(raw.toString('utf8')); } catch (e) { console.log(`FAIL ${file}\n     - JSON inválido`); bad++; continue; }
  // Los textos de niveles descargados viajan en el manifest, no en shared/texts.json.
  const errs = validateLevel(level, file).filter((e) => !e.startsWith('falta texto'));
  if (level.id <= BUNDLED) errs.push(`id ${level.id}: los niveles 1-${BUNDLED} vienen empaquetados en la app`);
  console.log(`${errs.length ? 'FAIL' : 'ok  '} ${file}`);
  errs.forEach((e) => console.log(`     - ${e}`));
  if (errs.length) { bad += errs.length; continue; }
  const entry = { id: level.id, file, sha256: createHash('sha256').update(raw).digest('hex') };
  if (level.nombre) entry.name = level.nombre;
  if (level.idea) entry.idea = level.idea;
  levels.push(entry);
}
if (bad) { console.error('\nHay errores; no se genera el manifest.'); process.exit(1); }
const ids = levels.map((l) => l.id).sort((a, b) => a - b);
ids.forEach((id, i) => { if (id !== BUNDLED + 1 + i) console.warn(`AVISO: el nivel ${id} no es contiguo (se esperaba ${BUNDLED + 1 + i}); la app solo muestra hasta el último contiguo.`); });
writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ version: 1, levels }, null, 2) + '\n');
console.log(`\nmanifest.json con ${levels.length} nivel(es) en ${dir}`);
console.log('Subir al servidor (sustituye RUTA y el archivo de clave de SSH):');
console.log(`  scp -i <clave.pem> ${dir}/*.json ubuntu@<IP-del-servidor>:/tmp/ && ssh -i <clave.pem> ubuntu@<IP-del-servidor> "sudo cp /tmp/nivel_*.json /tmp/manifest.json /srv/juego-niveles/api/ && sudo chmod a+r /srv/juego-niveles/api/*"`);
