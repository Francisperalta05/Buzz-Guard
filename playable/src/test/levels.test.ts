import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runLevel } from '../core/headless';
import type { LevelData } from '../core/types';

const dir = join(__dirname, '../../../levels');
const levels = readdirSync(dir).filter((f) => /^nivel_\d+\.json$/.test(f)).sort()
  .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as LevelData);

describe.each(levels.map((l) => [l.id, l] as const))('nivel %i (planck.js)', (_id, L) => {
  it('pierde sin dibujar', () => {
    expect(runLevel(L, null).result).toBe('perdido');
  });
  it('gana con trazoSolucion y tolera desplazarlo ±8 px', () => {
    for (const [x, y] of [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]] as const) {
      const r = runLevel(L, L.trazoSolucion, { x, y });
      expect(r.result, `offset ${x},${y} → ${r.cause}`).toBe('ganado');
    }
  });
});
