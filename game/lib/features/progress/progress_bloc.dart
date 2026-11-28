import 'package:equatable/equatable.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import 'save_data.dart';
import 'save_repository.dart';

sealed class ProgressEvent {
  const ProgressEvent();
}

class ProgressStarted extends ProgressEvent {
  const ProgressStarted();
}

class LevelCompleted extends ProgressEvent {
  const LevelCompleted(this.id, this.stars);
  final int id, stars;
}

class ProgressReset extends ProgressEvent {
  const ProgressReset();
}

class ProgressState extends Equatable {
  const ProgressState({this.unlocked = 1, this.stars = const {}, this.loaded = false});
  final int unlocked;
  final Map<int, int> stars;
  final bool loaded;
  int starsFor(int id) => stars[id] ?? 0;
  bool isUnlocked(int id) => id <= unlocked;
  int get totalStars => stars.values.fold(0, (a, b) => a + b);
  @override
  List<Object?> get props => [unlocked, stars, loaded];
}

class ProgressBloc extends Bloc<ProgressEvent, ProgressState> {
  ProgressBloc(this._repo) : super(const ProgressState()) {
    on<ProgressStarted>((e, emit) async {
      final d = await _repo.load();
      emit(ProgressState(unlocked: d.unlocked, stars: d.stars, loaded: true));
    });
    on<LevelCompleted>((e, emit) async {
      final d = await _repo.update((s) {
        final stars = Map<int, int>.of(s.stars);
        final best = e.stars.clamp(1, 3);
        if (best > (stars[e.id] ?? 0)) stars[e.id] = best;
        final unlocked = e.id + 1 > s.unlocked && e.id + 1 <= totalLevels ? e.id + 1 : s.unlocked;
        return s.copyWith(stars: stars, unlocked: unlocked);
      });
      emit(ProgressState(unlocked: d.unlocked, stars: d.stars, loaded: true));
    });
    on<ProgressReset>((e, emit) async {
      final d = await _repo.update((s) => SaveData(sound: s.sound, reduceShake: s.reduceShake, locale: s.locale));
      emit(ProgressState(unlocked: d.unlocked, stars: d.stars, loaded: true));
    });
  }
  final SaveRepository _repo;
}
