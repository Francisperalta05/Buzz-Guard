import type { Vec } from './types';
import { nearestOnSegment } from './geometry';

/** Ramer-Douglas-Peucker. */
export function rdp(pts: Vec[], eps: number): Vec[] {
  if (pts.length < 3) return pts.slice();
  const a = pts[0]!, b = pts[pts.length - 1]!;
  let maxD = -1, idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = nearestOnSegment(pts[i]!, a, b).dist;
    if (d > maxD) { maxD = d; idx = i; }
  }
  if (maxD <= eps) return [a, b];
  const left = rdp(pts.slice(0, idx + 1), eps);
  return left.slice(0, -1).concat(rdp(pts.slice(idx), eps));
}

/** RDP aumentando la tolerancia hasta no superar maxSegmentos. */
export function simplifyStroke(pts: Vec[], eps: number, maxSegments: number): Vec[] {
  let e = eps, out = rdp(pts, e);
  while (out.length - 1 > maxSegments) { e *= 1.5; out = rdp(pts, e); }
  return out;
}
