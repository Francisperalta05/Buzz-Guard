// Calcula par/estrellas con el bot y graba los replays. Solo con BUILD_LEVELS=1:
//   BUILD_LEVELS=1 npx vitest run src/test/zbuild.test.ts
import { it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Engine } from '../engine/engine';
import { playWithBot } from '../engine/bot';
import { RULES } from '../engine/load';
import type { Level } from '../engine/types';

const root = join(__dirname, '../../..');
const extras = JSON.parse(readFileSync(join(root, 'tools/level-extras.json'), 'utf8')) as Record<string, number>;

it.skipIf(!process.env['BUILD_LEVELS'])('par, estrellas y replays', () => {
  const lines: string[] = [];
  for (let id = 1; id <= 20; id++) {
    const f = join(root, `levels/nivel_${String(id).padStart(2, '0')}.json`);
    const level = JSON.parse(readFileSync(f, 'utf8')) as Level;
    // 1ª pasada sin límite de tiempo para medir el par
    const probe: Level = { ...level, opciones: { ...level.opciones, limiteTicks: 0 } };
    const r0 = playWithBot(new Engine(RULES, probe));
    if (r0.status !== 'ganado') { lines.push(`nivel ${id}: EL BOT NO GANA (${r0.status}, ${r0.ticks} ticks, puntos ${r0.score})`); continue; }
    const factor = extras[String(id)];
    const opciones = { ...level.opciones };
    if (factor) opciones.limiteTicks = Math.ceil(r0.ticks * factor);
    const estrellas = level.meta.tipo === 'sobrevivir'
      ? { por: 'puntos' as const, tres: Math.max(1, Math.round(r0.score * 0.8)), dos: Math.max(1, Math.round(r0.score * 0.4)) }
      : { por: 'ticks' as const, tres: Math.ceil(r0.ticks * 1.6), dos: Math.ceil(r0.ticks * 2.6) };
    const final: Level = { ...level, opciones, estrellas, par: r0.ticks };
    const r = playWithBot(new Engine(RULES, final));
    writeFileSync(f, JSON.stringify(final, null, 2) + '\n');
    writeFileSync(join(root, `shared/replays/nivel_${String(id).padStart(2, '0')}.json`), JSON.stringify(r) + '\n');
    lines.push(`nivel ${id}: ${r.status} en ${r.ticks} ticks, puntos ${r.score}, largo ${r.length}, estrellas ${r.stars}${final.opciones.limiteTicks ? ', límite ' + final.opciones.limiteTicks : ''}`);
  }
  process.stderr.write(lines.join('\n') + '\n');
}, 600_000);
