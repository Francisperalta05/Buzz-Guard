// Rendimiento de la simulación (solo con BENCH=1):  BENCH=1 npx vitest run src/test/zbench.test.ts
import { it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Simulation } from '../core/sim';
import { drawStroke, densify, PHYSICS } from '../core/headless';
import type { LevelData } from '../core/types';

it.skipIf(!process.env['BENCH'])('ms por paso de simulación', () => {
  const out: string[] = [];
  for (const id of [1, 2, 20]) {
    const L = JSON.parse(readFileSync(join(__dirname, `../../../levels/nivel_${String(id).padStart(2, '0')}.json`), 'utf8')) as LevelData;
    const d = drawStroke(L, densify(L.trazoSolucion))!;
    const sim = new Simulation(L, PHYSICS);
    sim.launch(d.points);
    const times: number[] = [];
    let maxMosq = 0;
    for (let i = 0; i < 480 && !sim.result; i++) {
      const t0 = performance.now(); sim.step(); times.push(performance.now() - t0);
      maxMosq = Math.max(maxMosq, sim.mosquitoCount);
    }
    times.sort((a, b) => a - b);
    const avg = times.reduce((a, b) => a + b, 0) / times.length;
    out.push(`nivel ${id}: mosquitos máx ${maxMosq}, paso medio ${avg.toFixed(2)} ms, p95 ${times[Math.floor(times.length * 0.95)]!.toFixed(2)} ms, máx ${times[times.length - 1]!.toFixed(2)} ms (presupuesto 16.6 ms)`);
  }
  process.stderr.write(out.join('\n') + '\n');
});
