import 'package:collection/collection.dart';
import 'dart:math' as math;

/// Campo de flujo en cuadrícula: distancia (Dijkstra, 8 vecinos) desde las celdas meta.
class FlowField {
  FlowField(this.w, this.h, this.cell)
      : cols = (w / cell).ceil(),
        rows = (h / cell).ceil() {
    dist = List.filled(cols * rows, double.infinity);
    blocked = List.filled(cols * rows, false);
  }

  final double w, h, cell;
  final int cols, rows;
  late List<double> dist;
  late List<bool> blocked;
  double _gx = 0, _gy = 0;

  (double, double) center(int i) => (((i % cols) + 0.5) * cell, ((i ~/ cols) + 0.5) * cell);
  int index(double x, double y) =>
      (y / cell).floor().clamp(0, rows - 1) * cols + (x / cell).floor().clamp(0, cols - 1);

  void compute(bool Function(double, double) isBlocked, bool Function(double, double) isGoal, double gx, double gy) {
    _gx = gx; _gy = gy;
    final n = cols * rows;
    for (var i = 0; i < n; i++) { dist[i] = double.infinity; }
    final pq = HeapPriorityQueue<(double, int)>((a, b) => a.$1.compareTo(b.$1));
    for (var i = 0; i < n; i++) {
      final (cx, cy) = center(i);
      blocked[i] = isBlocked(cx, cy);
      if (!blocked[i] && isGoal(cx, cy)) { dist[i] = 0; pq.add((0, i)); }
    }
    while (pq.isNotEmpty) {
      final (d, i) = pq.removeFirst();
      if (d > dist[i]) continue;
      final cx = i % cols, cy = i ~/ cols;
      for (var dy = -1; dy <= 1; dy++) {
        for (var dx = -1; dx <= 1; dx++) {
          if (dx == 0 && dy == 0) continue;
          final nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
          final j = ny * cols + nx;
          if (blocked[j]) continue;
          if (dx != 0 && dy != 0 && (blocked[cy * cols + nx] || blocked[ny * cols + cx])) continue;
          final nd = d + (dx != 0 && dy != 0 ? 1.4142 : 1.0);
          if (nd < dist[j]) { dist[j] = nd; pq.add((nd, j)); }
        }
      }
    }
  }

  /// Dirección unitaria hacia la meta, o null si no hay ruta.
  (double, double)? dir(double x, double y) {
    final i = index(x, y);
    final here = dist[i];
    if (here == 0) return _unit(_gx - x, _gy - y);
    final cx = i % cols, cy = i ~/ cols;
    var best = double.infinity;
    var bj = -1;
    for (var dy = -1; dy <= 1; dy++) {
      for (var dx = -1; dx <= 1; dx++) {
        if (dx == 0 && dy == 0) continue;
        final nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        final j = ny * cols + nx;
        if (dist[j] < best) { best = dist[j]; bj = j; }
      }
    }
    if (bj < 0 || best == double.infinity) return null;
    if (here != double.infinity && best >= here) return null;
    final (px, py) = center(bj);
    return _unit(px - x, py - y);
  }

  (double, double) _unit(double x, double y) {
    final l = math.sqrt(x * x + y * y);
    final k = l == 0 ? 1.0 : l;
    return (x / k, y / k);
  }
}
