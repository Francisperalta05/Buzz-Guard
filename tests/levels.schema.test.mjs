import { describe, it, expect } from 'vitest';
import { loadLevels, validateLevel, trazoLongitud } from '../tools/level-validator.mjs';

const base = () => structuredClone(loadLevels()[0].level);

describe('esquema de niveles', () => {
  it('todos los niveles existentes son válidos', () => {
    for (const { file, level } of loadLevels()) expect(validateLevel(level, file), file).toEqual([]);
  });
  it('rechaza campos faltantes', () => {
    const l = base(); delete l.tinta;
    expect(validateLevel(l).length).toBeGreaterThan(0);
  });
  it('rechaza campos desconocidos', () => {
    const l = base(); l.extra = 1;
    expect(validateLevel(l).length).toBeGreaterThan(0);
  });
  it('rechaza trazo solución que excede la tinta', () => {
    const l = base(); l.tinta = 50;
    expect(validateLevel(l).join()).toMatch(/excede la tinta/);
  });
  it('rechaza umbrales invertidos', () => {
    const l = base(); l.umbralesEstrellas = { tres: 0.8, dos: 0.5 };
    expect(validateLevel(l).join()).toMatch(/umbral/);
  });
  it('rechaza pista sin texto', () => {
    const l = base(); l.pista = 'pista.inexistente';
    expect(validateLevel(l).join()).toMatch(/falta en texts/);
  });
  it('rechaza elementos fuera del mundo', () => {
    const l = base(); l.criaderos[0].x = 9999;
    expect(validateLevel(l).join()).toMatch(/fuera del mundo/);
  });
  it('mide la longitud del trazo', () => {
    expect(trazoLongitud([[0, 0], [3, 4]])).toBe(5);
  });
});
