import { describe, it, expect } from 'vitest';
import { loadLevels, validateLevel } from '../tools/level-validator.mjs';

const all = loadLevels();
describe('niveles', () => {
  it('hay 20 niveles con ids 1..20', () => expect(all.map((l) => l.level.id)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1)));
  for (const { file, level } of all) it(`${file} es válido`, () => expect(validateLevel(level, file)).toEqual([]));
  it('rechaza un portal sin pareja', () => {
    const l = structuredClone(all[0].level); l.mapa[0] = 'a' + l.mapa[0].slice(1);
    expect(validateLevel(l).join()).toMatch(/portal 'a'/);
  });
  it('rechaza un móvil sobre un muro', () => {
    const l = structuredClone(all[2].level); l.moviles = [{ ruta: [[0, 3], [5, 3]], periodo: 2, modo: 'vaiven' }];
    expect(validateLevel(l).join()).toMatch(/sobre un muro/);
  });
  it('rechaza salida bloqueada', () => {
    const l = structuredClone(all[0].level); l.mapa[18] = l.mapa[18].slice(0, 7) + '#' + l.mapa[18].slice(8);
    expect(validateLevel(l).join()).toMatch(/salida/);
  });
  it('rechaza celdas inalcanzables', () => {
    const l = structuredClone(all[0].level); l.mapa[5] = '###############'; l.mapa[4] = '#' + l.mapa[4].slice(1, 14) + '#'; l.mapa[3] = l.mapa[5];
    expect(validateLevel(l).join()).toMatch(/inalcanzables/);
  });
  it('los 20 niveles son distintos entre sí (mapa, meta, móviles u opciones)', () => {
    const sig = all.map(({ level: l }) => JSON.stringify([l.mapa, l.meta, l.moviles, l.opciones]));
    expect(new Set(sig).size).toBe(20);
  });
  it('cada mecánica aparece al menos una vez', () => {
    const lv = all.map((l) => l.level);
    expect(lv.some((l) => l.opciones.wrap)).toBe(true);
    expect(lv.some((l) => l.mapa.join('').match(/[a-z]/))).toBe(true);
    expect(lv.some((l) => l.moviles.length)).toBe(true);
    expect(lv.some((l) => (l.opciones.veneno ?? 0) > 0)).toBe(true);
    expect(lv.some((l) => l.opciones.limiteTicks)).toBe(true);
    expect(lv.some((l) => l.meta.tipo === 'sobrevivir')).toBe(true);
    expect(lv.some((l) => l.opciones.poderes?.includes('iman'))).toBe(true);
  });
});
