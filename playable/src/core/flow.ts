import type { Vec } from './types';

/** Campo de flujo en cuadrícula: distancia (Dijkstra 8 vecinos) desde las celdas meta. */
export class FlowField {
  readonly cols: number;
  readonly rows: number;
  dist: Float64Array;
  blocked: Uint8Array;
  private goalPoint: Vec = { x: 0, y: 0 };

  constructor(private W: number, private H: number, readonly cell: number) {
    this.cols = Math.ceil(W / cell);
    this.rows = Math.ceil(H / cell);
    this.dist = new Float64Array(this.cols * this.rows).fill(Infinity);
    this.blocked = new Uint8Array(this.cols * this.rows);
  }

  center(i: number): Vec { return { x: ((i % this.cols) + 0.5) * this.cell, y: (Math.floor(i / this.cols) + 0.5) * this.cell }; }
  index(p: Vec): number {
    const cx = Math.min(this.cols - 1, Math.max(0, Math.floor(p.x / this.cell)));
    const cy = Math.min(this.rows - 1, Math.max(0, Math.floor(p.y / this.cell)));
    return cy * this.cols + cx;
  }

  compute(isBlocked: (p: Vec) => boolean, isGoal: (p: Vec) => boolean, goalPoint: Vec): void {
    const n = this.cols * this.rows;
    this.goalPoint = goalPoint;
    this.dist.fill(Infinity);
    const heap: [number, number][] = [];
    const push = (d: number, i: number) => {
      heap.push([d, i]);
      let k = heap.length - 1;
      while (k > 0) {
        const par = (k - 1) >> 1;
        if (heap[par]![0] <= heap[k]![0]) break;
        [heap[par], heap[k]] = [heap[k]!, heap[par]!]; k = par;
      }
    };
    const pop = (): [number, number] => {
      const top = heap[0]!, last = heap.pop()!;
      if (heap.length) {
        heap[0] = last; let k = 0;
        for (;;) {
          const l = 2 * k + 1, r = l + 1; let m = k;
          if (l < heap.length && heap[l]![0] < heap[m]![0]) m = l;
          if (r < heap.length && heap[r]![0] < heap[m]![0]) m = r;
          if (m === k) break;
          [heap[m], heap[k]] = [heap[k]!, heap[m]!]; k = m;
        }
      }
      return top;
    };
    for (let i = 0; i < n; i++) {
      const c = this.center(i);
      this.blocked[i] = isBlocked(c) ? 1 : 0;
      if (!this.blocked[i] && isGoal(c)) { this.dist[i] = 0; push(0, i); }
    }
    while (heap.length) {
      const [d, i] = pop();
      if (d > this.dist[i]!) continue;
      const cx = i % this.cols, cy = (i / this.cols) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= this.cols || ny >= this.rows) continue;
        const j = ny * this.cols + nx;
        if (this.blocked[j]) continue;
        if (dx && dy && (this.blocked[cy * this.cols + nx] || this.blocked[ny * this.cols + cx])) continue;
        const nd = d + (dx && dy ? 1.4142 : 1);
        if (nd < this.dist[j]!) { this.dist[j] = nd; push(nd, j); }
      }
    }
  }

  /**
   * Dirección unitaria hacia la meta desde p.
   * null = sin ruta (celda inalcanzable). En la meta, apunta directo al objetivo.
   */
  dir(p: Vec): Vec | null {
    const i = this.index(p);
    const here = this.dist[i]!;
    if (here === 0) return unit(this.goalPoint.x - p.x, this.goalPoint.y - p.y);
    const cx = i % this.cols, cy = (i / this.cols) | 0;
    let best = Infinity, bj = -1;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= this.cols || ny >= this.rows) continue;
      const j = ny * this.cols + nx, d = this.dist[j]!;
      if (d < best) { best = d; bj = j; }
    }
    if (bj < 0 || best === Infinity) return null;
    if (here !== Infinity && best >= here) return null;
    const c = this.center(bj);
    return unit(c.x - p.x, c.y - p.y);
  }
}

function unit(x: number, y: number): Vec {
  const l = Math.hypot(x, y) || 1;
  return { x: x / l, y: y / l };
}
