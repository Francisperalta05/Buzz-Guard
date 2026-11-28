import { it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runLevel } from '../core/headless';
import type { LevelData } from '../core/types';
it.skipIf(!process.env['PICK'])('elige candidato válido en planck', () => {
  const id = Number(process.env['PICK']);
  const f = join(__dirname, `../../../levels/nivel_${String(id).padStart(2, '0')}.json`);
  const L = JSON.parse(readFileSync(f, 'utf8')) as LevelData;
  const cands = JSON.parse(readFileSync(`/tmp/cands_${id}.json`, 'utf8')) as { used: number; tr: [number, number][] }[];
  for (const c of cands) {
    const ok = [[0,0],[8,0],[-8,0],[0,8],[0,-8],[14,0],[-14,0]].every(([x,y]) => runLevel(L, c.tr, { x: x!, y: y! }).result === 'ganado');
    if (ok) { L.trazoSolucion = c.tr; writeFileSync(f, JSON.stringify(L, null, 2) + '\n'); process.stderr.write(`elegido ${JSON.stringify(c.tr)} tinta ${c.used}\n`); return; }
  }
  process.stderr.write('ninguno válido en ambos\n');
});
