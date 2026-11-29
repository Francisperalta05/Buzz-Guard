// Calcula par/estrellas de los niveles descargables (levels-remote/). Solo con REMOTE_LEVELS=1:
//   npm run levels:remote
import { it } from 'vitest';
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Engine } from '../engine/engine';
import { playWithBot } from '../engine/bot';
import { RULES } from '../engine/load';
import type { Level } from '../engine/types';

const dir = join(__dirname, '../../../levels-remote');

it.skipIf(!process.env['REMOTE_LEVELS'])('par y estrellas de niveles remotos', () => {
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => /^nivel_\d{2,3}\.json$/.test(f)).sort() : [];
  const lines: string[] = [];
  let fallos = 0;
  for (const name of files) {
    const f = join(dir, name);
    const raw = JSON.parse(readFileSync(f, 'utf8')) as Level & Record<string, unknown>;
    const probe: Level = { ...raw, opciones: { ...raw.opciones, limiteTicks: 0 } };
    const r0 = playWithBot(new Engine(RULES, probe));
    if (r0.status !== 'ganado') { fallos++; lines.push(`${name}: EL BOT NO GANA (${r0.status}, ${r0.ticks} ticks, puntos ${r0.score}). Hazlo más fácil o revisa el mapa.`); continue; }
    const estrellas = raw.meta.tipo === 'sobrevivir'
      ? { por: 'puntos' as const, tres: Math.max(1, Math.round(r0.score * 0.8)), dos: Math.max(1, Math.round(r0.score * 0.4)) }
      : { por: 'ticks' as const, tres: Math.ceil(r0.ticks * 1.6), dos: Math.ceil(r0.ticks * 2.6) };
    const final = { ...raw, estrellas, par: r0.ticks };
    writeFileSync(f, JSON.stringify(final, null, 2) + '\n');
    lines.push(`${name}: OK, par ${r0.ticks} ticks, 3★ ≤ ${estrellas.tres}, 2★ ≤ ${estrellas.dos}`);
  }
  process.stderr.write((lines.join('\n') || 'No hay niveles en levels-remote/') + '\n');
  if (fallos) throw new Error(`${fallos} nivel(es) que el bot no gana`);
}, 600_000);
