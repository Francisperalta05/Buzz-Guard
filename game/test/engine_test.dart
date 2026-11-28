import 'package:flutter_test/flutter_test.dart';
import 'package:neon_worm/engine/engine.dart';
import 'package:neon_worm/engine/models.dart';

import 'support.dart';

void main() {
  final rules = loadRules();
  final levels = loadLevels();

  group('replays idénticos al motor de TypeScript', () {
    test('hay 20 niveles', () => expect(levels.map((l) => l.id), List.generate(20, (i) => i + 1)));
    for (var id = 1; id <= 20; id++) {
      test('nivel $id: mismas entradas → mismo estado final (ticks, puntos y hash)', () {
        final saved = loadReplay(id);
        final e = Engine(rules, levels[id - 1]);
        final inputs = (saved['inputs'] as List).cast<List>();
        var i = 0;
        while (e.status == Status.jugando && e.tickCount < 5000) {
          if (i < inputs.length && inputs[i][0] == e.tickCount) {
            e.queue = [dirFrom(inputs[i][1] as String)];
            i++;
          }
          e.tick();
        }
        expect(e.status, Status.ganado);
        expect(e.tickCount, saved['ticks']);
        expect(e.score, saved['score']);
        expect(e.length, saved['length']);
        expect(e.hash(), saved['hash']);
        expect(e.stars(), saved['stars']);
      });
      test('nivel $id: sin tocar nada se pierde', () {
        final e = Engine(rules, levels[id - 1]);
        for (var i = 0; i < 2000 && e.status == Status.jugando; i++) { e.tick(); }
        expect(e.status, Status.muerto);
      });
    }
  });

  group('reglas', () {
    test('avanza y respeta la cola de giros (sin 180°, máx. 2)', () {
      final e = Engine(rules, mk());
      final h = e.head;
      e.tick();
      expect(e.head, Cell(h.x, h.y - 1));
      expect(e.queueDir(Dir.s), isFalse);
      expect(e.queueDir(Dir.n), isFalse);
      expect(e.queueDir(Dir.e), isTrue);
      expect(e.queueDir(Dir.s), isTrue);
      expect(e.queueDir(Dir.w), isFalse);
    });
    test('el borde mata sin wrap y conecta con wrap', () {
      final a = Engine(rules, mk());
      for (var i = 0; i < 30 && a.status == Status.jugando; i++) { a.tick(); }
      expect(a.status, Status.muerto);
      final b = Engine(rules, mk(wrap: true));
      for (var i = 0; i < 30; i++) { b.tick(); }
      expect(b.status, Status.jugando);
    });
    test('un muro mata y el escudo lo absorbe una vez', () {
      final m = mapWith([(7, 16, '#')]);
      final a = Engine(rules, mk(mapa: m));
      a.tick(); a.tick();
      expect(a.status, Status.muerto);
      final b = Engine(rules, mk(mapa: m))..shield = 1;
      final ev = [...b.tick(), ...b.tick()];
      expect(b.status, Status.jugando);
      expect(b.shield, 0);
      expect(ev.whereType<ShieldEvent>(), isNotEmpty);
    });
    test('comer suma 10, crece 1 y combo multiplica', () {
      final e = Engine(rules, mk(wrap: true));
      e.foods = [Food(7, 17, FoodKind.normal, 0)];
      var ev = e.tick();
      expect((ev.first as EatEvent).points, 10);
      expect(e.grow, 1);
      e.foods = [Food(7, 16, FoodKind.normal, 0)];
      ev = e.tick();
      expect((ev.first as EatEvent).points, 20);
      expect(e.combo, 2);
    });
    test('dorada vale 50; veneno encoge 2 (mín. 2) y resta sin bajar de 0', () {
      final e = Engine(rules, mk());
      e.foods = [Food(7, 17, FoodKind.dorada, 9)];
      expect((e.tick().first as EatEvent).points, 50);
      final p = Engine(rules, mk())..score = 5;
      p.foods = [Food(7, 17, FoodKind.veneno, 9)];
      p.tick();
      expect(p.length, 2);
      expect(p.score, 0);
    });
    test('velocidad: sube cada 3 comidas y respeta el mínimo; lento la ralentiza', () {
      final e = Engine(rules, mk());
      expect(e.intervalMs(), 170);
      e.eaten = 3;
      expect(e.intervalMs(), 164);
      e.eaten = 9999;
      expect(e.intervalMs(), rules.intervaloMinMs);
      e.eaten = 0;
      e.slow = 5;
      expect(e.intervalMs(), (170 * rules.factorLento).round());
    });
    test('portales teletransportan; móviles matan; el imán acerca', () {
      final p = Engine(rules, mk(mapa: mapWith([(7, 16, 'a'), (3, 3, 'a')])));
      p.tick(); p.tick();
      expect(p.head, const Cell(3, 3));
      final m = Engine(rules, mk(moviles: [MoverDef(const [Cell(7, 15), Cell(7, 12)], 1, 'vaiven')]));
      for (var i = 0; i < 6 && m.status == Status.jugando; i++) { m.tick(); }
      expect(m.status, Status.muerto);
      final g = Engine(rules, mk())..magnet = 10;
      g.foods = [Food(7, 13, FoodKind.normal, 0)];
      g.tick();
      expect(g.foods.first.y, 14);
    });
    test('metas y límite de tiempo', () {
      final c = Engine(rules, mk(meta: const Goal('comer', 1)));
      c.foods = [Food(7, 17, FoodKind.normal, 0)];
      expect(c.tick().last, isA<WinEvent>());
      final s = Engine(rules, mk(meta: const Goal('sobrevivir', 5)));
      for (var i = 0; i < 5; i++) { s.tick(); }
      expect(s.status, Status.ganado);
      final t = Engine(rules, mk(limite: 4));
      final all = <GameEvent>[];
      for (var i = 0; i < 5; i++) { all.addAll(t.tick()); }
      expect(all.whereType<DieEvent>().single.cause, 'tiempo');
    });
    test('expandPath: bucle y vaivén', () {
      expect(expandPath(MoverDef(const [Cell(0, 0), Cell(2, 0)], 1, 'vaiven')).map((c) => c.x), [0, 1, 2, 1]);
      expect(expandPath(MoverDef(const [Cell(0, 0), Cell(2, 0), Cell(2, 1), Cell(0, 1)], 1, 'bucle')), hasLength(6));
    });
    test('modo sin fin: nunca se gana y es determinista', () {
      final a = Engine(rules, Level.endless(wrap: true, seed: 5));
      final b = Engine(rules, Level.endless(wrap: true, seed: 5));
      for (var i = 0; i < 200; i++) {
        if (i % 11 == 0) { a.queueDir(i % 22 == 0 ? Dir.e : Dir.n); b.queueDir(i % 22 == 0 ? Dir.e : Dir.n); }
        a.tick(); b.tick();
      }
      expect(a.hash(), b.hash());
      expect(a.status, isNot(Status.ganado));
    });
  });
}
