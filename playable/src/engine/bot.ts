import { DIRS, Engine, OPPOSITE } from './engine';
import type { Cell, Dir } from './types';

const VEC: Record<Dir, Cell> = { N: { x: 0, y: -1 }, S: { x: 0, y: 1 }, E: { x: 1, y: 0 }, W: { x: -1, y: 0 } };

/** ¿Sobrevive `depth` pasos eligiendo bien? */
function safe(e: Engine, d: Dir, depth: number): boolean {
  const c = e.clone();
  c.queue = [d];
  c.tick();
  if (c.status === 'muerto') return false;
  if (c.status === 'ganado' || depth <= 1) return true;
  for (const n of DIRS) if (n !== OPPOSITE[c.dir] && safe(c, n, depth - 1)) return true;
  return false;
}

/** Distancia BFS (con wrap y portales) desde `from` hasta alguna celda objetivo; Infinity si no hay. */
function bfs(e: Engine, from: Cell, goals: Set<number>): number {
  const blocked = new Set<number>();
  for (let i = 1; i < e.snake.length - 1; i++) blocked.add(e.idx(e.snake[i]!));
  for (let m = 0; m < e.paths.length; m++) blocked.add(e.idx(e.moverAt(m, e.tick_)));
  const dist = new Map<number, number>([[e.idx(from), 0]]);
  const q: Cell[] = [from];
  for (let h = 0; h < q.length; h++) {
    const c = q[h]!, d = dist.get(e.idx(c))!;
    if (goals.has(e.idx(c))) return d;
    for (const dir of DIRS) {
      let nx = c.x + VEC[dir].x, ny = c.y + VEC[dir].y;
      if (nx < 0 || ny < 0 || nx >= e.cols || ny >= e.rows) { if (!e.wrap) continue; nx = (nx + e.cols) % e.cols; ny = (ny + e.rows) % e.rows; }
      let n: Cell = { x: nx, y: ny };
      const p = e.portals.get(e.idx(n));
      if (p) n = p;
      const k = e.idx(n);
      if (dist.has(k) || e.isWall(n) || blocked.has(k)) continue;
      dist.set(k, d + 1);
      q.push(n);
    }
  }
  return Infinity;
}

function area(e: Engine, from: Cell): number {
  const seen = new Set<number>([e.idx(from)]);
  const q: Cell[] = [from];
  for (let h = 0; h < q.length && q.length < 400; h++) {
    const c = q[h]!;
    for (const dir of DIRS) {
      let nx = c.x + VEC[dir].x, ny = c.y + VEC[dir].y;
      if (nx < 0 || ny < 0 || nx >= e.cols || ny >= e.rows) { if (!e.wrap) continue; nx = (nx + e.cols) % e.cols; ny = (ny + e.rows) % e.rows; }
      let n: Cell = { x: nx, y: ny };
      const p = e.portals.get(e.idx(n));
      if (p) n = p;
      const k = e.idx(n);
      if (seen.has(k) || e.isWall(n)) continue;
      if (e.snake.some((s) => s.x === n.x && s.y === n.y)) continue;
      seen.add(k); q.push(n);
    }
  }
  return seen.size;
}

/** Bot de referencia: búsqueda de seguridad a `depth` pasos + BFS a la comida más cercana + desempate por espacio libre. */
export function botDir(e: Engine, depth = 5): Dir {
  const cand = DIRS.filter((d) => d !== OPPOSITE[e.queue.length ? e.queue[e.queue.length - 1]! : e.dir]);
  const okDirs = cand.filter((d) => safe(e, d, depth));
  const pool = okDirs.length ? okDirs : cand.filter((d) => safe(e, d, 1));
  const use = pool.length ? pool : cand;
  const goals = new Set<number>(e.foods.filter((f) => f.kind !== 'veneno').map((f) => e.idx(f)));
  let best = use[0]!, bestKey = Infinity;
  for (const d of use) {
    const c = e.clone();
    c.queue = [d];
    c.tick();
    if (c.status === 'muerto') continue;
    const dist = e.level.meta.tipo === 'sobrevivir' && !goals.size ? 0 : bfs(c, c.head, goals);
    const key = (Number.isFinite(dist) ? dist : 999) * 1000 - Math.min(area(c, c.head), 400);
    if (key < bestKey) { bestKey = key; best = d; }
  }
  return best;
}

export interface Replay { id: number; inputs: [number, Dir][]; ticks: number; score: number; length: number; status: string; hash: number; stars: number }

/** Juega el nivel entero con el bot y graba las entradas (tick, dirección). */
export function playWithBot(e: Engine, maxTicks = 4000): Replay {
  const inputs: [number, Dir][] = [];
  while (e.status === 'jugando' && e.tick_ < maxTicks) {
    const d = botDir(e);
    if (d !== e.dir) { inputs.push([e.tick_, d]); e.queue = [d]; }
    e.tick();
  }
  return { id: e.level.id, inputs, ticks: e.tick_, score: e.score, length: e.length, status: e.status, hash: e.hash(), stars: e.status === 'ganado' ? e.stars() : 0 };
}
