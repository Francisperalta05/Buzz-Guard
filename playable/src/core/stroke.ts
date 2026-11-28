import type { LevelData, PhysicsConfig, Vec } from './types';
import { dist, segmentCircleEntry, segmentRectEntry, type Rect } from './geometry';

const rad = (d: number) => (d * Math.PI) / 180;

export function blockers(level: LevelData): { rects: Rect[]; circles: { c: Vec; r: number }[] } {
  const p = level.personaje;
  const rects: Rect[] = [{ cx: p.x, cy: p.y, w: p.ancho ?? 120, h: p.alto ?? 70, angle: 0 }];
  for (const o of level.obstaculos) rects.push({ cx: o.x, cy: o.y, w: o.ancho, h: o.alto, angle: rad(o.angulo ?? 0) });
  return { rects, circles: [] };
}

/** Trazo en curso: consume tinta por distancia y se recorta al tocar personaje, obstáculos, criaderos o bordes. */
export class Stroke {
  readonly points: Vec[] = [];
  used = 0;
  private readonly half: number;
  private readonly rects: Rect[];
  private readonly circles: { c: Vec; r: number }[];

  constructor(private level: LevelData, private cfg: PhysicsConfig) {
    this.half = cfg.linea.ancho / 2;
    const b = blockers(level);
    this.rects = b.rects;
    this.circles = level.criaderos.map((c) => ({ c: { x: c.x, y: c.y }, r: cfg.criadero.radio }));
  }

  get cap(): number { return this.level.tinta; }
  get remaining(): number { return Math.max(0, this.cap - this.used); }
  get exhausted(): boolean { return this.remaining < 0.5; }

  private blockedPoint(p: Vec): boolean {
    return this.firstEntry(p, p) !== null;
  }

  /** Menor t en que el segmento choca con algo (borde incluido), o null. */
  private firstEntry(a: Vec, b: Vec): number | null {
    let best: number | null = null;
    const take = (t: number | null) => { if (t !== null && (best === null || t < best)) best = t; };
    for (const r of this.rects) take(segmentRectEntry(a, b, r, this.half));
    for (const c of this.circles) take(segmentCircleEntry(a, b, c.c, c.r + this.half));
    const { ancho: W, alto: H } = this.cfg.mundo, m = this.half;
    if (b.x < m || b.x > W - m || b.y < m || b.y > H - m) {
      const tx = b.x < m ? (m - a.x) / (b.x - a.x) : b.x > W - m ? (W - m - a.x) / (b.x - a.x) : 1;
      const ty = b.y < m ? (m - a.y) / (b.y - a.y) : b.y > H - m ? (H - m - a.y) / (b.y - a.y) : 1;
      take(Math.max(0, Math.min(tx, ty)));
    }
    return best;
  }

  /** Añade un punto del puntero. Devuelve true si el trazo creció. */
  add(p: Vec): boolean {
    if (this.exhausted) return false;
    if (this.points.length === 0) {
      const q = { x: p.x, y: p.y };
      if (this.blockedPoint(q)) return false;
      this.points.push(q);
      return true;
    }
    const a = this.points[this.points.length - 1]!;
    let len = dist(a, p);
    if (len < 2) return false;
    let target = p;
    const t = this.firstEntry(a, p);
    if (t !== null) {
      const tt = Math.max(0, t - 0.5 / len);
      target = { x: a.x + (p.x - a.x) * tt, y: a.y + (p.y - a.y) * tt };
      len = dist(a, target);
    }
    if (len > this.remaining) {
      const k = this.remaining / len;
      target = { x: a.x + (target.x - a.x) * k, y: a.y + (target.y - a.y) * k };
      len = this.remaining;
    }
    if (len < 0.5) return false;
    this.points.push(target);
    this.used += len;
    return true;
  }
}
