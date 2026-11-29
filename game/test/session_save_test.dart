import 'package:flutter_test/flutter_test.dart';
import 'package:neon_worm/engine/models.dart';
import 'package:neon_worm/features/game/session.dart';
import 'package:neon_worm/features/progress/progress_bloc.dart';
import 'package:neon_worm/features/progress/save_data.dart';
import 'package:neon_worm/features/progress/save_repository.dart';
import 'package:neon_worm/features/progress/settings_bloc.dart';
import 'package:neon_worm/services/analytics_service.dart';

import 'support.dart';

void main() {
  final rules = loadRules();
  final levels = loadLevels();

  /// Avanza hasta que el motor haga un tick (dt < intervalo → como mucho 1 tick por update).
  void oneTick(GameSession s) {
    final t = s.engine.tickCount;
    for (var i = 0; i < 400 && s.engine.tickCount == t && s.status == Status.jugando; i++) { s.update(0.02); }
  }

  group('sesión', () {
    test('no avanza hasta el primer giro; el 180° no arranca', () {
      final s = GameSession(rules, levels[0], NoopAnalyticsService());
      s.update(1);
      expect(s.engine.tickCount, 0);
      expect(s.swipe(Dir.s), isFalse);
      expect(s.started, isFalse);
      expect(s.swipe(Dir.e), isTrue);
      oneTick(s);
      expect(s.engine.dir, Dir.e);
    });
    test('ganar el nivel 1 repitiendo el replay del bot por la sesión en tiempo real', () {
      final a = RecordingAnalytics();
      final s = GameSession(rules, levels[0], a);
      final saved = loadReplay(1);
      final inputs = (saved['inputs'] as List).cast<List>();
      var i = 0;
      var guard = 0;
      s.swipe(s.engine.dir); // arranca la partida sin girar
      while (s.status == Status.jugando && guard++ < 5000) {
        if (i < inputs.length && inputs[i][0] == s.engine.tickCount) {
          s.engine.queue = [dirFrom(inputs[i][1] as String)];
          i++;
        }
        oneTick(s);
      }
      expect(s.status, Status.ganado);
      expect(s.engine.hash(), saved['hash']);
      expect(a.events, containsAllInOrder([Events.levelStart, Events.levelWin]));
    });
    test('morir registra level_fail y activa la sacudida (salvo reducir movimiento)', () {
      for (final reduce in [false, true]) {
        final a = RecordingAnalytics();
        final s = GameSession(rules, levels[0], a)..reduceShake = reduce;
        s.swipe(Dir.n);
        for (var i = 0; i < 400 && s.status == Status.jugando; i++) { s.update(0.05); }
        expect(s.status, Status.muerto);
        expect(a.events, contains(Events.levelFail));
        expect(s.shake > 0, !reduce);
      }
    });
    test('pausa congela el motor', () {
      final s = GameSession(rules, levels[0], NoopAnalyticsService())..swipe(Dir.n);
      s.paused = true;
      s.update(2);
      expect(s.engine.tickCount, 0);
    });
    test('modo sin fin: Level.endless con y sin bordes', () {
      final w = GameSession(rules, Level.endless(wrap: true, seed: 3), NoopAnalyticsService())..swipe(Dir.n);
      for (var i = 0; i < 100; i++) { w.update(0.1); }
      expect(w.status, Status.jugando);
      final c = GameSession(rules, Level.endless(wrap: false, seed: 3), NoopAnalyticsService())..swipe(Dir.n);
      for (var i = 0; i < 400 && c.status == Status.jugando; i++) { c.update(0.1); }
      expect(c.status, Status.muerto);
    });
  });

  group('guardado versionado', () {
    test('ida y vuelta', () {
      const d = SaveData(unlocked: 5, stars: {1: 3, 2: 2, 4: 1}, bestClassic: 120, bestWrap: 340, sound: false, reduceShake: true, locale: 'en');
      final r = SaveData.decode(d.encode());
      expect(r.unlocked, 5);
      expect(r.stars, {1: 3, 2: 2, 4: 1});
      expect((r.bestClassic, r.bestWrap, r.sound, r.reduceShake, r.locale), (120, 340, false, true, 'en'));
    });
    test('datos corruptos o de otra versión → valores por defecto', () {
      for (final raw in [null, '', 'no es json', '[]', '{"v":99}', '{"v":"x"}', '{"v":1,"stars":5}']) {
        final r = SaveData.decode(raw);
        expect(r.unlocked, 1, reason: '$raw');
        expect(r.stars, isEmpty);
      }
    });
    test('sanea tipos erróneos y rangos', () {
      final r = SaveData.decode('{"v":1,"unlocked":999,"stars":{"3":9,"x":2,"250":1,"2":"a"},"bestClassic":-5,"bestWrap":"x","sound":"si","locale":"fr"}');
      expect(r.unlocked, 200); // tope absoluto de niveles (maxLevels)
      expect(r.stars, {3: 3});
      expect((r.bestClassic, r.bestWrap), (0, 0));
      expect(r.sound, isTrue);
      expect(r.locale, isNull);
    });
    test('un nivel con estrellas desbloquea el siguiente', () => expect(SaveData.decode('{"v":1,"unlocked":1,"stars":{"6":2}}').unlocked, 7));
    test('el repositorio tolera fallos de lectura y escritura', () async {
      final st = MemoryStorage()..failReads = true;
      final repo = SaveRepository(st);
      expect((await repo.load()).unlocked, 1);
      st.failWrites = true;
      expect((await repo.update((s) => s.copyWith(unlocked: 4))).unlocked, 4);
    });
  });

  group('Bloc', () {
    test('ProgressBloc: completa niveles, conserva la mejor puntuación y desbloquea', () async {
      final st = MemoryStorage();
      final bloc = ProgressBloc(SaveRepository(st))..add(const ProgressStarted());
      await bloc.stream.firstWhere((s) => s.loaded);
      bloc.add(const LevelCompleted(1, 2));
      await bloc.stream.firstWhere((s) => s.starsFor(1) == 2);
      bloc.add(const LevelCompleted(1, 1));
      bloc.add(const LevelCompleted(2, 3));
      await bloc.stream.firstWhere((s) => s.starsFor(2) == 3);
      expect(bloc.state.starsFor(1), 2);
      expect(bloc.state.totalStars, 5);
      expect(bloc.state.isUnlocked(3), isTrue);
      expect(bloc.state.isUnlocked(4), isFalse);
      final reload = ProgressBloc(SaveRepository(st))..add(const ProgressStarted());
      await reload.stream.firstWhere((s) => s.loaded);
      expect(reload.state.starsFor(2), 3);
      await bloc.close();
      await reload.close();
    });
    test('ProgressBloc: récords por modo solo suben y el reset conserva ajustes', () async {
      final repo = SaveRepository(MemoryStorage());
      final settings = SettingsBloc(repo)..add(const SettingsStarted());
      settings.add(const SoundToggled(false));
      await settings.stream.firstWhere((s) => !s.sound);
      final bloc = ProgressBloc(repo)..add(const ProgressStarted());
      await bloc.stream.firstWhere((s) => s.loaded);
      bloc.add(const ScoreRecorded(wrap: false, score: 100));
      await bloc.stream.firstWhere((s) => s.bestClassic == 100);
      bloc.add(const ScoreRecorded(wrap: false, score: 40));
      bloc.add(const ScoreRecorded(wrap: true, score: 70));
      await bloc.stream.firstWhere((s) => s.bestWrap == 70);
      expect(bloc.state.bestClassic, 100);
      bloc.add(const ProgressReset());
      await bloc.stream.firstWhere((s) => s.bestClassic == 0);
      expect(repo.data.sound, isFalse);
      await bloc.close();
      await settings.close();
    });
    test('SettingsBloc: sonido, sacudidas e idioma', () async {
      final bloc = SettingsBloc(SaveRepository(MemoryStorage()))..add(const SettingsStarted());
      bloc.add(const SoundToggled(false));
      await bloc.stream.firstWhere((s) => !s.sound);
      bloc.add(const ReduceShakeToggled(true));
      await bloc.stream.firstWhere((s) => s.reduceShake);
      bloc.add(const LocaleChanged('en'));
      await bloc.stream.firstWhere((s) => s.locale == 'en');
      bloc.add(const LocaleChanged(null));
      await bloc.stream.firstWhere((s) => s.locale == null);
      await bloc.close();
    });
  });
}
