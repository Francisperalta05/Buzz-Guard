// Rendimiento de Forge2D (solo con BENCH=1):  BENCH=1 flutter test test/zbench_test.dart
import 'dart:io';

import 'package:buzz_guard/core/simulation.dart';
import 'package:buzz_guard/core/stroke.dart';
import 'package:buzz_guard/core/utils.dart';
import 'package:flame_forge2d/flame_forge2d.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support.dart';

void main() {
  test('ms por paso de simulación', skip: Platform.environment['BENCH'] == null, () async {
    await initializeForge2D();
    final cfg = loadPhysics();
    final levels = loadLevels();
    for (final id in [1, 2, 20]) {
      final l = levels[id - 1];
      final s = Stroke(l, cfg);
      for (final p in densify(l.trazoSolucion)) { s.add(p); }
      final sim = Simulation(l, cfg)..launch(simplifyStroke(s.points, cfg.rdpTolerance, cfg.maxSegments));
      final times = <double>[];
      var maxM = 0;
      for (var i = 0; i < 480 && sim.result == null; i++) {
        final sw = Stopwatch()..start();
        sim.step();
        times.add(sw.elapsedMicroseconds / 1000);
        if (sim.mosquitoCount > maxM) maxM = sim.mosquitoCount;
      }
      times.sort();
      final avg = times.reduce((a, b) => a + b) / times.length;
      // ignore: avoid_print
      print('nivel $id: mosquitos máx $maxM, paso medio ${avg.toStringAsFixed(2)} ms, p95 ${times[(times.length * 0.95).floor()].toStringAsFixed(2)} ms, máx ${times.last.toStringAsFixed(2)} ms');
      sim.dispose();
    }
  });
}
