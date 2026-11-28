import type { Vec } from './types';

export interface Rect { cx: number; cy: number; w: number; h: number; angle: number } // angle en radianes

const toLocal = (r: Rect, p: Vec): Vec => {
  const dx = p.x - r.cx, dy = p.y - r.cy, c = Math.cos(-r.angle), s = Math.sin(-r.angle);
  return { x: dx * c - dy * s, y: dx * s + dy * c };
};

export function pointInRect(p: Vec, r: Rect, margin = 0): boolean {
  const l = toLocal(r, p);
  return Math.abs(l.x) <= r.w / 2 + margin && Math.abs(l.y) <= r.h / 2 + margin;
}

/** Primer t∈[0,1] en que el segmento a→b entra en el rectángulo inflado; 0 si a ya está dentro; null si no entra. */
export function segmentRectEntry(a: Vec, b: Vec, r: Rect, margin = 0): number | null {
  const la = toLocal(r, a), lb = toLocal(r, b);
  const hx = r.w / 2 + margin, hy = r.h / 2 + margin;
  let t0 = 0, t1 = 1;
  const d = { x: lb.x - la.x, y: lb.y - la.y };
  for (const [p, q, h] of [[la.x, d.x, hx], [la.y, d.y, hy]] as const) {
    if (Math.abs(q) < 1e-9) { if (Math.abs(p) > h) return null; continue; }
    let ta = (-h - p) / q, tb = (h - p) / q;
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
    if (t0 > t1) return null;
  }
  return t0;
}

export function segmentCircleEntry(a: Vec, b: Vec, c: Vec, rad: number): number | null {
  const dx = b.x - a.x, dy = b.y - a.y, fx = a.x - c.x, fy = a.y - c.y;
  const A = dx * dx + dy * dy, B = 2 * (fx * dx + fy * dy), C = fx * fx + fy * fy - rad * rad;
  if (C <= 0) return 0;
  if (A < 1e-12) return null;
  const disc = B * B - 4 * A * C;
  if (disc < 0) return null;
  const t = (-B - Math.sqrt(disc)) / (2 * A);
  return t >= 0 && t <= 1 ? t : null;
}

export function nearestOnSegment(p: Vec, a: Vec, b: Vec): { point: Vec; dist: number } {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
  const t = l2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  const q = { x: a.x + dx * t, y: a.y + dy * t };
  return { point: q, dist: Math.hypot(p.x - q.x, p.y - q.y) };
}

export const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);
