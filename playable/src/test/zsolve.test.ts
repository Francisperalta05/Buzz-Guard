// Buscador de soluciones. Solo corre con SOLVE=1:  SOLVE=1 npx vitest run src/test/zsolve.test.ts
import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DEFS } from '../../scripts/level-defs';
import { runLevel, drawStroke, densify, PHYSICS } from '../core/headless';
import type { LevelData } from '../core/types';

type P = [number, number][];
const OFFS = [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]] as const;

function candidates(): P[] {
  const out: P[] = [];
  for (const cx of [360, 320, 400]) for (const base of [820, 860, 900, 935]) for (const hw of [100, 130, 160, 200, 240]) for (const h of [90, 130, 170, 220, 270]) {
    out.push([[cx - hw, base], [cx, base - h], [cx + hw, base]]);                                                   // tienda
    out.push([[cx - hw, base], [cx - hw * 0.55, base - h], [cx + hw * 0.55, base - h], [cx + hw, base]]);          // trapecio
    out.push([[cx - hw, base], [cx - hw * 0.7, base - h * 0.8], [cx, base - h], [cx + hw * 0.7, base - h * 0.8], [cx + hw, base]]); // arco
  }
  return out;
}

it.skipIf(!process.env['SOLVE'])('busca soluciones para los niveles 3-20', () => {
  const cands = candidates();
  const lines: string[] = [];
  for (const d of DEFS) {
    const base: LevelData = { ...d, version: 1, duracion: 8, tinta: 2000, personaje: d.personaje ?? { x: 360, y: 912, ancho: 120, alto: 70 }, umbralesEstrellas: { tres: 0.4, dos: 0.7 }, trazoSolucion: [[0, 0], [100, 0]] } as LevelData;
    if (runLevel(base, null).result !== 'perdido') { lines.push(`nivel ${d.id}: GANA SIN DIBUJAR`); continue; }
    let best: { tr: P; used: number; margin: number } | null = null;
    for (const tr of cands) {
      const dr = drawStroke(base, densify(tr));
      if (!dr || dr.used > 1100) continue;
      if (best && dr.used >= best.used) continue;
      if (runLevel(base, tr).result !== 'ganado') continue;
      if (!OFFS.every(([x, y]) => runLevel(base, tr, { x, y }).result === 'ganado')) continue;
      // margen extra: ±14 px en las cuatro direcciones
      const m = [[14, 0], [-14, 0], [0, 14], [0, -14]].every(([x, y]) => runLevel(base, tr, { x: x!, y: y! }).result === 'ganado') ? 14 : 8;
      if (best && m < best.margin) continue;
      best = { tr, used: dr.used, margin: m };
    }
    if (!best) { lines.push(`nivel ${d.id}: SIN SOLUCIÓN`); continue; }
    const poca = d.band !== 'normal';
    const tinta = Math.ceil((poca ? best.used * 1.5 : best.used / 0.38) / 10) * 10;
    const umb = poca ? { tres: Math.min(1, Math.round(((best.used * 1.1) / tinta) * 100) / 100), dos: Math.min(1, Math.round(((best.used * 1.3) / tinta) * 100) / 100) } : { tres: 0.4, dos: 0.7 };
    const lv: LevelData = { ...base, tinta, umbralesEstrellas: umb, trazoSolucion: best.tr };
    const { band: _b, ...clean } = lv as LevelData & { band?: string };
    writeFileSync(join(__dirname, `../../../levels/nivel_${String(d.id).padStart(2, '0')}.json`), JSON.stringify(clean, null, 2) + '\n');
    lines.push(`nivel ${d.id}: tinta ${tinta} usada ${best.used.toFixed(0)} margen ±${best.margin} umbrales ${JSON.stringify(umb)}`);
    process.stderr.write(lines[lines.length - 1] + '\n');
  }
  process.stderr.write('\n' + lines.join('\n') + '\n');
}, 3_000_000);
void PHYSICS;
