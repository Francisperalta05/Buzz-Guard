import 'package:buzz_guard/core/models.dart';
import 'package:buzz_guard/core/utils.dart';
import 'package:buzz_guard/features/game/game_session.dart';
import 'package:buzz_guard/features/progress/save_data.dart';
import 'package:buzz_guard/features/progress/save_repository.dart';
import 'package:buzz_guard/services/analytics_service.dart';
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

  void draw(GameSession s, List<Pt> tr) {
    final d = densify(tr);
    s.pointerDown(d.first);
    for (final p in d.skip(1)) { s.pointerMove(p); }
    s.pointerUp();
  }

  void run(GameSession s, double sec) { for (var i = 0; i < sec * 60; i++) { s.update(1 / 60); } }

  group('estados y eventos', () {
    test('flujo ganar: intro → esperando → dibujando → simulando → ganado + eventos', () {
      final a = RecordingAnalytics();
      final s = GameSession(levels[0], cfg, a);
      expect(s.state, GameState.intro);
      s.pointerDown(const Pt(200, 840));
      expect(s.state, GameState.intro, reason: 'la intro ignora toques');
      run(s, 0.6);
      expect(s.state, GameState.esperando);
      draw(s, levels[0].trazoSolucion);
      expect(s.state, GameState.simulando);
      run(s, 9);
      expect(s.state, GameState.ganado);
      expect(s.stars, inInclusiveRange(1, 3));
      expect(a.events, containsAllInOrder([Events.levelStart, Events.strokeEnd, Events.levelWin]));
      s.dispose();
    });
    test('perder + reintentar + pista registran eventos', () {
      final a = RecordingAnalytics();
      final s = GameSession(levels[0], cfg, a)..reduceShake = false;
      run(s, 0.6);
      draw(s, const [Pt(300, 1150), Pt(340, 1150), Pt(400, 1150)]);
      for (var i = 0; i < 600 && s.state == GameState.simulando; i++) { s.update(1 / 60); }
      expect(s.state, GameState.perdido);
      expect(s.shake, greaterThan(0));
      s.restart();
      expect(s.state, GameState.esperando);
      s.showHint();
      expect(s.hintOn, isTrue);
      expect(a.events, containsAll([Events.levelFail, Events.retry, Events.hint]));
      s.dispose();
    });
    test('trazo corto y cancelación no gastan el intento', () {
      final s = GameSession(levels[0], cfg, NoopAnalyticsService());
      run(s, 0.6);
      draw(s, const [Pt(300, 1150), Pt(315, 1150)]);
      expect(s.state, GameState.esperando);
      s.pointerDown(const Pt(300, 1150)); s.pointerMove(const Pt(380, 1150));
      expect(s.state, GameState.dibujando);
      s.discard();
      expect(s.state, GameState.esperando);
      expect(s.sim.launched, isFalse);
      s.dispose();
    });
    test('reducir sacudidas desactiva el shake', () {
      final s = GameSession(levels[0], cfg, NoopAnalyticsService())..reduceShake = true;
      run(s, 0.6);
      draw(s, const [Pt(300, 1150), Pt(340, 1150), Pt(400, 1150)]);
      for (var i = 0; i < 600 && s.state == GameState.simulando; i++) { s.update(1 / 60); }
      expect(s.state, GameState.perdido);
      expect(s.shake, 0);
      s.dispose();
    });
  });

  group('guardado versionado', () {
    test('ida y vuelta', () {
      final d = const SaveData(unlocked: 5, stars: {1: 3, 2: 2, 4: 1}, sound: false, reduceShake: true, locale: 'en');
      final r = SaveData.decode(d.encode());
      expect(r.unlocked, 5);
      expect(r.stars, {1: 3, 2: 2, 4: 1});
      expect((r.sound, r.reduceShake, r.locale), (false, true, 'en'));
    });
    test('datos corruptos o de otra versión → valores por defecto', () {
      for (final raw in [null, '', 'no es json', '[]', '{"v":99}', '{"v":"x"}', '{"v":1,"stars":5}']) {
        final r = SaveData.decode(raw);
        expect(r.unlocked, 1, reason: '$raw');
        expect(r.stars, isEmpty);
      }
    });
    test('sanea tipos erróneos y rangos', () {
      final r = SaveData.decode('{"v":1,"unlocked":999,"stars":{"3":9,"x":2,"50":1,"2":"a"},"sound":"si","locale":"fr"}');
      expect(r.unlocked, 20);
      expect(r.stars, {3: 3});
      expect(r.sound, isTrue);
      expect(r.locale, isNull);
    });
    test('un nivel con estrellas desbloquea el siguiente', () {
      expect(SaveData.decode('{"v":1,"unlocked":1,"stars":{"6":2}}').unlocked, 7);
    });
    test('el repositorio tolera fallos de lectura y escritura', () async {
      final st = MemoryStorage()..failReads = true;
      final repo = SaveRepository(st);
      expect((await repo.load()).unlocked, 1);
      st.failWrites = true;
      final d = await repo.update((s) => s.copyWith(unlocked: 4));
      expect(d.unlocked, 4);
    });
  });
}
