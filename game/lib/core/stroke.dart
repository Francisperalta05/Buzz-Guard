import 'dart:math' as math;

import 'geometry.dart';
import 'models.dart';

const _rad = 3.141592653589793 / 180;

/// Trazo en curso: consume tinta por distancia y se recorta contra personaje, obstáculos, criaderos y bordes.
class Stroke {
  Stroke(this.level, this.cfg)
      : _half = cfg.lineW / 2,
        _rects = [
          Rect2(level.px, level.py, level.pw, level.ph, 0),
          for (final o in level.obstaculos) Rect2(o.x, o.y, o.ancho, o.alto, o.angulo * _rad),
        ];

  final Level level;
  final PhysicsConfig cfg;
  final List<Pt> points = [];
  double used = 0;
  final double _half;
  final List<Rect2> _rects;

  double get cap => level.tinta;
  double get remaining => (cap - used).clamp(0, double.infinity);
  bool get exhausted => remaining < 0.5;

  double? _firstEntry(Pt a, Pt b) {
    double? best;
    void take(double? t) { if (t != null && (best == null || t < best!)) best = t; }
    for (final r in _rects) { take(segmentRectEntry(a.x, a.y, b.x, b.y, r, _half)); }
    for (final c in level.criaderos) { take(segmentCircleEntry(a.x, a.y, b.x, b.y, c.x, c.y, cfg.nestRadius + _half)); }
    final w = cfg.worldW, h = cfg.worldH, m = _half;
    if (b.x < m || b.x > w - m || b.y < m || b.y > h - m) {
      final tx = b.x < m ? (m - a.x) / (b.x - a.x) : b.x > w - m ? (w - m - a.x) / (b.x - a.x) : 1.0;
      final ty = b.y < m ? (m - a.y) / (b.y - a.y) : b.y > h - m ? (h - m - a.y) / (b.y - a.y) : 1.0;
      take((tx < ty ? tx : ty).clamp(0.0, 1.0));
    }
    return best;
  }

  /// Añade un punto del puntero. true si el trazo creció.
  bool add(Pt p) {
    if (exhausted) return false;
    if (points.isEmpty) {
      if (_firstEntry(p, p) != null) return false;
      points.add(Pt(p.x, p.y));
      return true;
    }
    final a = points.last;
    var len = _dist(a, p);
    if (len < 2) return false;
    var target = p;
    final t = _firstEntry(a, p);
    if (t != null) {
      final tt = (t - 0.5 / len).clamp(0.0, 1.0);
      target = Pt(a.x + (p.x - a.x) * tt, a.y + (p.y - a.y) * tt);
      len = _dist(a, target);
    }
    if (len > remaining) {
      final k = remaining / len;
      target = Pt(a.x + (target.x - a.x) * k, a.y + (target.y - a.y) * k);
      len = remaining;
    }
    if (len < 0.5) return false;
    points.add(target);
    used += len;
    return true;
  }

  static double _dist(Pt a, Pt b) => math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y));
}
