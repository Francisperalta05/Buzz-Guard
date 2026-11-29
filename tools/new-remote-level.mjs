// Crea la plantilla de un nivel descargable: node tools/new-remote-level.mjs 21
// Edita luego el "mapa" (25 filas x 15 columnas: # muro, . libre, letras a-z = portales por pares)
// y las opciones. Después: npm run levels:remote (el bot calcula par y estrellas).
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const id = Number(process.argv[2]);
if (!Number.isInteger(id) || id < 21 || id > 200) { console.error('Uso: node tools/new-remote-level.mjs <id entre 21 y 200>'); process.exit(1); }
const dir = join(root, 'levels-remote');
mkdirSync(dir, { recursive: true });
const file = join(dir, `nivel_${id}.json`);
if (existsSync(file)) { console.error(`${file} ya existe`); process.exit(1); }
const mapa = Array.from({ length: 25 }, (_, y) => (y === 0 || y === 24 ? '#'.repeat(15) : '#' + '.'.repeat(13) + '#'));
const level = {
  id, version: 1, mapa,
  meta: { tipo: 'comer', n: 10 },
  opciones: { intervaloBaseMs: 150, dorada: 0, poder: 0, comidas: 2 },
  moviles: [],
  estrellas: { por: 'ticks', tres: 0, dos: 0 },
  par: 0,
  semilla: 1000 + id,
  nombre: { es: 'Nombre del nivel', en: 'Level name' },
  idea: { es: 'Una frase corta', en: 'A short line' },
};
writeFileSync(file, JSON.stringify(level, null, 2) + '\n');
console.log(`Creado ${file}\nEdítalo y luego ejecuta: npm run levels:remote`);
