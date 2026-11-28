import 'package:buzz_guard/core/models.dart';
import 'package:buzz_guard/core/simulation.dart';
import 'package:flame_forge2d/flame_forge2d.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support.dart';

void main() {
  late PhysicsConfig cfg;
  late List<Level> levels;

  setUpAll(() async {
    await initializeForge2D();
    cfg = loadPhysics();
    levels = loadLevels();
  });

  test('hay 20 niveles', () => expect(levels.map((l) => l.id), List.generate(20, (i) => i + 1)));

  for (var id = 1; id <= 20; id++) {
    group('nivel $id (Forge2D)', () {
      test('pierde sin dibujar', () {
        final r = runLevel(levels[id - 1], cfg, null);
        expect(r.result, Result.perdido, reason: '$r');
      });
      test('gana con trazoSolucion, también desplazado ±8 px', () {
        final l = levels[id - 1];
        for (final (dx, dy) in [(0.0, 0.0), (8.0, 0.0), (-8.0, 0.0), (0.0, 8.0), (0.0, -8.0)]) {
          final r = runLevel(l, cfg, l.trazoSolucion, dx: dx, dy: dy);
          expect(r.result, Result.ganado, reason: 'offset ($dx,$dy): $r');
        }
      });
    });
  }
}
