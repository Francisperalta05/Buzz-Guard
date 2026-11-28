// Buscador de soluciones en Forge2D. Solo con SOLVE=<id>:  SOLVE=10 flutter test test/zsolve_test.dart
import 'dart:convert';
import 'dart:io';

import 'package:buzz_guard/core/models.dart';
import 'package:buzz_guard/core/stroke.dart';
import 'package:buzz_guard/core/utils.dart';
import 'package:flame_forge2d/flame_forge2d.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support.dart';

void main() {
  final id = int.tryParse(Platform.environment['SOLVE'] ?? '');
  test('busca soluciones', skip: id == null, () async {
    await initializeForge2D();
    final cfg = loadPhysics();
    final level = loadLevels()[id! - 1];
    final found = <(double, List<List<double>>)>[];
    for (final cx in [360.0, 330.0, 390.0]) {
      for (final base in [800.0, 840.0, 880.0, 920.0]) {
        for (final hw in [110.0, 140.0, 170.0, 200.0, 240.0]) {
          for (final h in [90.0, 130.0, 170.0, 220.0]) {
            final cands = <List<List<double>>>[
              [[cx - hw, base], [cx, base - h], [cx + hw, base]],
              [[cx - hw, base], [cx - hw * 0.55, base - h], [cx + hw * 0.55, base - h], [cx + hw, base]],
              [[cx - hw, base], [cx - hw * 0.7, base - h * 0.8], [cx, base - h], [cx + hw * 0.7, base - h * 0.8], [cx + hw, base]],
            ];
            for (final c in cands) {
              final tr = [for (final p in c) Pt(p[0], p[1])];
              final s = Stroke(level, cfg);
              for (final p in densify(tr)) { s.add(p); }
              if (s.used < cfg.minLength || s.used > level.tinta) continue;
              var ok = true;
              for (final (dx, dy) in [(0.0, 0.0), (8.0, 0.0), (-8.0, 0.0), (0.0, 8.0), (0.0, -8.0), (14.0, 0.0), (-14.0, 0.0)]) {
                if (runLevel(level, cfg, tr, dx: dx, dy: dy).result.toString() != 'Result.ganado') { ok = false; break; }
              }
              if (ok) found.add((s.used, c));
            }
          }
        }
      }
    }
    found.sort((a, b) => a.$1.compareTo(b.$1));
    File('/tmp/cands_$id.json').writeAsStringSync(jsonEncode([for (final f in found.take(25)) {'used': f.$1, 'tr': f.$2}]));
    // ignore: avoid_print
    print('candidatos: ${found.length}');
  }, timeout: const Timeout(Duration(minutes: 20)));
}
