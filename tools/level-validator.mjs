import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
export const rules = readJson('shared/rules.json');
export const texts = readJson('shared/texts.json');
const ajv = new Ajv2020({ allErrors: true, strict: true });
const validateSchema = ajv.compile(readJson('shared/level.schema.json'));

const VEC = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** Reglas semánticas que el esquema no puede expresar. Devuelve la lista de errores. */
export function validateLevel(level, file) {
  if (!validateSchema(level)) return validateSchema.errors.map((e) => `${e.instancePath || '/'} ${e.message}`);
  const errs = [];
  const { cols, rows } = rules;
  if (file && file !== `nivel_${String(level.id).padStart(2, '0')}.json`) errs.push(`archivo ${file} no coincide con id ${level.id}`);
  const wall = (x, y) => level.mapa[y][x] === '#';
  const letters = {};
  level.mapa.forEach((r, y) => [...r].forEach((c, x) => { if (c >= 'a' && c <= 'z') (letters[c] ??= []).push([x, y]); }));
  for (const [c, cells] of Object.entries(letters)) if (cells.length !== 2) errs.push(`portal '${c}' aparece ${cells.length} veces (deben ser 2)`);
  const portal = new Map();
  for (const cells of Object.values(letters)) if (cells.length === 2) { portal.set(cells[0].join(), cells[1]); portal.set(cells[1].join(), cells[0]); }
  const st = level.inicio ?? rules.inicio;
  const d = { N: 0, E: 1, S: 2, W: 3 }[st.dir];
  for (let i = 0; i < rules.largoInicial; i++) {
    const x = st.x - VEC[d][0] * i, y = st.y - VEC[d][1] * i;
    if (x < 0 || y < 0 || x >= cols || y >= rows || level.mapa[y][x] !== '.') errs.push(`la salida (${x},${y}) no está libre`);
  }
  level.moviles.forEach((m, i) => {
    for (const [x, y] of m.ruta) {
      if (x < 0 || y < 0 || x >= cols || y >= rows) errs.push(`móvil ${i}: punto (${x},${y}) fuera del mapa`);
      else if (wall(x, y)) errs.push(`móvil ${i}: punto (${x},${y}) sobre un muro`);
    }
    for (let k = 1; k < m.ruta.length; k++) if (m.ruta[k][0] !== m.ruta[k - 1][0] && m.ruta[k][1] !== m.ruta[k - 1][1]) errs.push(`móvil ${i}: tramo no ortogonal`);
  });
  // alcance: todas las celdas libres deben ser alcanzables desde la salida (con wrap y portales)
  const free = []; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!wall(x, y) && !letters[level.mapa[y][x]]) free.push([x, y]);
  const seen = new Set([st.x + ',' + st.y]); const q = [[st.x, st.y]];
  for (let h = 0; h < q.length; h++) {
    const [cx, cy] = q[h];
    for (const [dx, dy] of VEC) {
      let nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) { if (!level.opciones.wrap) continue; nx = (nx + cols) % cols; ny = (ny + rows) % rows; }
      if (wall(nx, ny)) continue;
      const p = portal.get(nx + ',' + ny); if (p) { nx = p[0]; ny = p[1]; }
      const k = nx + ',' + ny; if (seen.has(k)) continue; seen.add(k); q.push([nx, ny]);
    }
  }
  const unreachable = free.filter(([x, y]) => !seen.has(x + ',' + y)).length;
  if (unreachable > 0) errs.push(`${unreachable} celdas libres inalcanzables`);
  if (level.meta.tipo === 'longitud' && level.meta.n <= rules.largoInicial) errs.push('la meta de longitud ya se cumple al empezar');
  if (level.estrellas.tres === 0 || level.par === 0) errs.push('faltan par/estrellas (ejecuta BUILD_LEVELS=1 en playable)');
  if (level.estrellas.por === 'ticks' && level.estrellas.tres >= level.estrellas.dos) errs.push('umbrales de estrellas invertidos');
  for (const lang of Object.keys(texts)) for (const k of [`lvl.${level.id}.name`, `lvl.${level.id}.idea`]) if (!(k in texts[lang])) errs.push(`falta texto ${k} en ${lang}`);
  return errs;
}

export function loadLevels() {
  const dir = join(root, 'levels');
  return readdirSync(dir).filter((f) => /^nivel_\d+\.json$/.test(f)).sort().map((f) => ({ file: f, level: JSON.parse(readFileSync(join(dir, f), 'utf8')) }));
}
