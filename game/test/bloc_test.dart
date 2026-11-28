import 'package:buzz_guard/features/progress/progress_bloc.dart';
import 'package:buzz_guard/features/progress/save_repository.dart';
import 'package:buzz_guard/features/progress/settings_bloc.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support.dart';

void main() {
  test('ProgressBloc: carga, completa niveles, conserva la mejor puntuación y desbloquea', () async {
    final st = MemoryStorage();
    final bloc = ProgressBloc(SaveRepository(st))..add(const ProgressStarted());
    await bloc.stream.firstWhere((s) => s.loaded);
    expect(bloc.state.unlocked, 1);
    bloc.add(const LevelCompleted(1, 2));
    await bloc.stream.firstWhere((s) => s.starsFor(1) == 2);
    expect(bloc.state.unlocked, 2);
    bloc.add(const LevelCompleted(1, 1)); // peor: no baja
    bloc.add(const LevelCompleted(2, 3));
    await bloc.stream.firstWhere((s) => s.starsFor(2) == 3);
    expect(bloc.state.starsFor(1), 2);
    expect(bloc.state.totalStars, 5);
    expect(bloc.state.isUnlocked(3), isTrue);
    expect(bloc.state.isUnlocked(4), isFalse);
    // persistió
    final reload = ProgressBloc(SaveRepository(st))..add(const ProgressStarted());
    await reload.stream.firstWhere((s) => s.loaded);
    expect(reload.state.starsFor(2), 3);
    await bloc.close();
    await reload.close();
  });

  test('ProgressBloc: el nivel 20 no desbloquea uno inexistente y reset conserva ajustes', () async {
    final repo = SaveRepository(MemoryStorage());
    final settings = SettingsBloc(repo)..add(const SettingsStarted());
    settings.add(const SoundToggled(false));
    await settings.stream.firstWhere((s) => !s.sound);
    final bloc = ProgressBloc(repo)..add(const ProgressStarted());
    await bloc.stream.firstWhere((s) => s.loaded);
    bloc.add(const LevelCompleted(19, 2));
    bloc.add(const LevelCompleted(20, 3));
    await bloc.stream.firstWhere((s) => s.starsFor(20) == 3);
    expect(bloc.state.unlocked, 20);
    bloc.add(const ProgressReset());
    await bloc.stream.firstWhere((s) => s.totalStars == 0);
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
    expect(bloc.state.sound, isFalse);
    await bloc.close();
  });
}
