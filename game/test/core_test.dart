import 'package:buzz_guard/core/models.dart';
import 'package:buzz_guard/core/simulation.dart';
import 'package:buzz_guard/core/stroke.dart';
import 'package:buzz_guard/core/utils.dart';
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

  group('carga de niveles', () {
    test('los 20 niveles cargan con datos coherentes', () {
      expect(levels, hasLength(20));
      for (final l in levels) {
        expect(l.duracion, 8, reason: 'nivel ${l.id}');
        expect(l.criaderos, isNotEmpty);
        expect(l.trazoSolucion.length, greaterThanOrEqualTo(2));
        expect(l.tres, lessThan(l.dos));
        expect(strokeLength(l.trazoSolucion), lessThanOrEqualTo(l.tinta));
      }
    });
    test('niveles 12-15 tienen peligros y 17-19 objetos móviles', () {
      for (final id in [12, 13, 14, 15]) { expect(levels[id - 1].peligros, isNotEmpty); }
      for (final id in [17, 18, 19]) { expect(levels[id - 1].obstaculos.any((o) => o.movil != null), isTrue); }
    });
    test('un JSON inválido lanza', () => expect(() => Level.parse('{"id":1}'), throwsA(anything)));
  });

  group('tinta y trazo', () {
    test('consume tinta por distancia', () {
      final s = Stroke(levels[0], cfg)..add(const Pt(100, 200))..add(const Pt(200, 200));
      expect(s.used, closeTo(100, 1e-6));
    });
    test('se detiene al agotar la tinta', () {
      final l = Level.fromJson({...{}, ..._json(levels[0]), 'tinta': 150});
      final s = Stroke(l, cfg)..add(const Pt(100, 200))..add(const Pt(400, 200))..add(const Pt(600, 200));
      expect(s.used, closeTo(150, 1e-6));
      expect(s.exhausted, isTrue);
      expect(s.add(const Pt(600, 300)), isFalse);
    });
    test('se recorta al tocar el personaje', () {
      final s = Stroke(levels[0], cfg)..add(const Pt(360, 700))..add(const Pt(360, 1000));
      expect(s.points.last.y, lessThan(877 - 6));
      expect(s.points.last.y, greaterThan(877 - 9));
    });
    test('se recorta contra los bordes y criaderos', () {
      final b = Stroke(levels[0], cfg)..add(const Pt(100, 300))..add(const Pt(-200, 300));
      expect(b.points.last.x, greaterThanOrEqualTo(7 - 1e-6));
      final n = levels[0].criaderos.first;
      final c = Stroke(levels[0], cfg);
      expect(c.add(Pt(n.x, n.y)), isFalse);
    });
  });

  group('simplificación y estrellas', () {
    test('RDP colineal → 2 puntos', () => expect(rdp([for (var i = 0; i < 50; i++) Pt(i * 5.0, 100)], 1), hasLength(2)));
    test('máximo 60 segmentos', () {
      final pts = [for (var i = 0; i < 700; i++) Pt(20.0 + i, 300 + 30 * (i / 3).remainder(6.28))];
      expect(simplifyStroke(pts, 0.1, 60).length - 1, lessThanOrEqualTo(60));
    });
    test('3, 2 y 1 estrellas', () {
      expect(starsFor(40, 100, 0.4, 0.7), 3);
      expect(starsFor(41, 100, 0.4, 0.7), 2);
      expect(starsFor(70, 100, 0.4, 0.7), 2);
      expect(starsFor(71, 100, 0.4, 0.7), 1);
    });
  });

  group('simulación', () {
    test('es determinista', () {
      final a = runLevel(levels[1], cfg, levels[1].trazoSolucion);
      final b = runLevel(levels[1], cfg, levels[1].trazoSolucion);
      expect((a.result, a.cause, a.time), (b.result, b.cause, b.time));
    });
    test('los mosquitos aparecen escalonados 0.4 s después de soltar', () {
      final sim = Simulation(levels[0], cfg)..launch([]);
      final counts = <int>[];
      for (var i = 0; i < 90; i++) {
        sim.step();
        if (i == 23 || i == 25 || i == 59) counts.add(sim.mosquitoCount);
      }
      expect(counts[0], 0);
      expect(counts[1], 1);
      expect(counts[2], greaterThanOrEqualTo(2));
      sim.dispose();
    });
    test('reiniciar tarda menos de 300 ms', () {
      final sw = Stopwatch()..start();
      Simulation(levels[19], cfg).dispose();
      expect(sw.elapsedMilliseconds, lessThan(cfg.dt > 0 ? 300 : 0));
    });
    test('una línea sobre el personaje a gran velocidad lo derrota (golpe) o no gana', () {
      final r = runLevel(levels[0], cfg, const [Pt(250, 300), Pt(470, 300)]);
      expect(r.result, Result.perdido);
    });
  });
}

Map<String, dynamic> _json(Level l) => {
      'id': l.id, 'version': l.version, 'duracion': l.duracion, 'tinta': l.tinta,
      'personaje': {'x': l.px, 'y': l.py, 'ancho': l.pw, 'alto': l.ph},
      'criaderos': [for (final c in l.criaderos) {'x': c.x, 'y': c.y, 'cantidad': c.cantidad, 'intervalo': c.intervalo}],
      'obstaculos': [for (final o in l.obstaculos) {'tipo': o.tipo, 'x': o.x, 'y': o.y, 'ancho': o.ancho, 'alto': o.alto, 'angulo': o.angulo}],
      'peligros': <dynamic>[],
      'umbralesEstrellas': {'tres': l.tres, 'dos': l.dos},
      'trazoSolucion': [for (final p in l.trazoSolucion) [p.x, p.y]],
      'pista': l.pista,
    };
