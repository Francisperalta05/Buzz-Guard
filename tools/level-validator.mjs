import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

export const physics = readJson('shared/physics.json');
export const texts = readJson('shared/texts.json');
const schema = readJson('shared/level.schema.json');
const ajv = new Ajv2020({ allErrors: true, useDefaults: true, strict: true });
const validateSchema = ajv.compile(schema);

export const trazoLongitud = (p) =>
  p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);

/** Devuelve lista de errores (vacía si el nivel es válido). */
export function validateLevel(level, nombreArchivo) {
  const errs = [];
  if (!validateSchema(level)) {
    return validateSchema.errors.map((e) => `${e.instancePath || '/'} ${e.message}`);
  }
  const { ancho: W, alto: H } = physics.mundo;
  const dentro = (x, y) => x >= 0 && x <= W && y >= 0 && y <= H;
  if (nombreArchivo) {
    const esperado = `nivel_${String(level.id).padStart(2, '0')}.json`;
    if (nombreArchivo !== esperado) errs.push(`archivo ${nombreArchivo} debería llamarse ${esperado}`);
  }
  if (!dentro(level.personaje.x, level.personaje.y)) errs.push('personaje fuera del mundo');
  level.criaderos.forEach((c, i) => dentro(c.x, c.y) || errs.push(`criadero ${i} fuera del mundo`));
  level.obstaculos.forEach((o, i) => dentro(o.x, o.y) || errs.push(`obstáculo ${i} fuera del mundo`));
  level.peligros.forEach((o, i) => dentro(o.x, o.y) || errs.push(`peligro ${i} fuera del mundo`));
  level.trazoSolucion.forEach(([x, y], i) => dentro(x, y) || errs.push(`trazo punto ${i} fuera del mundo`));
  const largo = trazoLongitud(level.trazoSolucion);
  if (largo < physics.linea.longitudMinima) errs.push(`trazoSolucion (${largo.toFixed(0)} px) menor que la longitud mínima`);
  if (largo > level.tinta) errs.push(`trazoSolucion (${largo.toFixed(0)} px) excede la tinta (${level.tinta})`);
  if (level.umbralesEstrellas.tres >= level.umbralesEstrellas.dos) errs.push('umbral de 3 estrellas debe ser menor que el de 2');
  for (const lang of Object.keys(texts)) {
    if (!(level.pista in texts[lang])) errs.push(`pista "${level.pista}" falta en texts.${lang}`);
  }
  return errs;
}

export function loadLevels() {
  const dir = join(root, 'levels');
  return readdirSync(dir)
    .filter((f) => /^nivel_\d+\.json$/.test(f))
    .sort()
    .map((f) => ({ file: f, level: JSON.parse(readFileSync(join(dir, f), 'utf8')) }));
}
