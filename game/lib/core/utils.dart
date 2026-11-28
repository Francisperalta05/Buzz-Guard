import 'dart:math' as math;
import 'geometry.dart';
import 'models.dart';

/// mulberry32 determinista.
class Rng {
  Rng(int seed) : _a = seed & 0xFFFFFFFF;
  int _a;
  static int _imul(int a, int b) => ((a & 0xFFFFFFFF) * (b & 0xFFFFFFFF)) & 0xFFFFFFFF;
  double next() {
    _a = (_a + 0x6d2b79f5) & 0xFFFFFFFF;
    var t = _a;
    t = _imul(t ^ (t >> 15), t | 1);
    t ^= (t + _imul(t ^ (t >> 7), t | 61)) & 0xFFFFFFFF;
    return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296;
  }
}

/// Ramer-Douglas-Peucker.
List<Pt> rdp(List<Pt> pts, double eps) {
  if (pts.length < 3) return List.of(pts);
  final a = pts.first, b = pts.last;
  var maxD = -1.0, idx = 0;
  for (var i = 1; i < pts.length - 1; i++) {
    final d = nearestOnSegment(pts[i].x, pts[i].y, a.x, a.y, b.x, b.y).dist;
    if (d > maxD) { maxD = d; idx = i; }
  }
  if (maxD <= eps) return [a, b];
  final left = rdp(pts.sublist(0, idx + 1), eps);
  return [...left.sublist(0, left.length - 1), ...rdp(pts.sublist(idx), eps)];
}

List<Pt> simplifyStroke(List<Pt> pts, double eps, int maxSegments) {
  var e = eps;
  var out = rdp(pts, e);
  while (out.length - 1 > maxSegments) { e *= 1.5; out = rdp(pts, e); }
  return out;
}

int starsFor(double used, double cap, double tres, double dos) {
  final r = cap > 0 ? used / cap : 1.0;
  return r <= tres ? 3 : (r <= dos ? 2 : 1);
}

double strokeLength(List<Pt> p) {
  var s = 0.0;
  for (var i = 1; i < p.length; i++) { s += math.sqrt(math.pow(p[i].x - p[i - 1].x, 2) + math.pow(p[i].y - p[i - 1].y, 2)); }
  return s;
}

/// Interpola una polilínea cada [step] px (emula el movimiento del dedo).
List<Pt> densify(List<Pt> pts, [double step = 6]) {
  final out = <Pt>[];
  for (var i = 0; i + 1 < pts.length; i++) {
    final a = pts[i], b = pts[i + 1];
    final n = math.max(1, (math.sqrt(math.pow(b.x - a.x, 2) + math.pow(b.y - a.y, 2)) / step).ceil());
    for (var k = 0; k < n; k++) { out.add(Pt(a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n)); }
  }
  out.add(pts.last);
  return out;
}
