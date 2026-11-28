import 'dart:math' as math;

/// Rectángulo con ángulo (radianes), en px del mundo lógico.
class Rect2 {
  const Rect2(this.cx, this.cy, this.w, this.h, this.angle);
  final double cx, cy, w, h, angle;
}

(double, double) _toLocal(Rect2 r, double x, double y) {
  final dx = x - r.cx, dy = y - r.cy;
  final c = math.cos(-r.angle), s = math.sin(-r.angle);
  return (dx * c - dy * s, dx * s + dy * c);
}

bool pointInRect(double x, double y, Rect2 r, [double margin = 0]) {
  final (lx, ly) = _toLocal(r, x, y);
  return lx.abs() <= r.w / 2 + margin && ly.abs() <= r.h / 2 + margin;
}

/// Primer t∈[0,1] en que el segmento a→b entra en el rectángulo inflado; 0 si a ya está dentro; null si no entra.
double? segmentRectEntry(double ax, double ay, double bx, double by, Rect2 r, [double margin = 0]) {
  final (lax, lay) = _toLocal(r, ax, ay);
  final (lbx, lby) = _toLocal(r, bx, by);
  final hx = r.w / 2 + margin, hy = r.h / 2 + margin;
  var t0 = 0.0, t1 = 1.0;
  for (final (p, q, h) in [(lax, lbx - lax, hx), (lay, lby - lay, hy)]) {
    if (q.abs() < 1e-9) {
      if (p.abs() > h) return null;
      continue;
    }
    var ta = (-h - p) / q, tb = (h - p) / q;
    if (ta > tb) {
      final t = ta; ta = tb; tb = t;
    }
    t0 = math.max(t0, ta);
    t1 = math.min(t1, tb);
    if (t0 > t1) return null;
  }
  return t0;
}

double? segmentCircleEntry(double ax, double ay, double bx, double by, double cx, double cy, double rad) {
  final dx = bx - ax, dy = by - ay, fx = ax - cx, fy = ay - cy;
  final a = dx * dx + dy * dy, b = 2 * (fx * dx + fy * dy), c = fx * fx + fy * fy - rad * rad;
  if (c <= 0) return 0;
  if (a < 1e-12) return null;
  final disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  final t = (-b - math.sqrt(disc)) / (2 * a);
  return t >= 0 && t <= 1 ? t : null;
}

class Nearest {
  const Nearest(this.x, this.y, this.dist);
  final double x, y, dist;
}

Nearest nearestOnSegment(double px, double py, double ax, double ay, double bx, double by) {
  final dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  final t = l2 < 1e-12 ? 0.0 : math.max(0.0, math.min(1.0, ((px - ax) * dx + (py - ay) * dy) / l2));
  final qx = ax + dx * t, qy = ay + dy * t;
  return Nearest(qx, qy, math.sqrt((px - qx) * (px - qx) + (py - qy) * (py - qy)));
}
