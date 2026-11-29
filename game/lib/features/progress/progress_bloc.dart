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

/// Récord de un modo sin fin (`wrap` = «Sin bordes»).
class ScoreRecorded extends ProgressEvent {
  const ScoreRecorded({required this.wrap, required this.score});
  final bool wrap;
  final int score;
}

class ProgressReset extends ProgressEvent {
  const ProgressReset();
}

class ProgressState extends Equatable {
  const ProgressState({this.unlocked = 1, this.stars = const {}, this.bestClassic = 0, this.bestWrap = 0, this.loaded = false});
  final int unlocked, bestClassic, bestWrap;
  final Map<int, int> stars;
  final bool loaded;
  int starsFor(int id) => stars[id] ?? 0;
  bool isUnlocked(int id) => id <= unlocked;
  int get totalStars => stars.values.fold(0, (a, b) => a + b);
  @override
  List<Object?> get props => [unlocked, stars, bestClassic, bestWrap, loaded];

  factory ProgressState.from(SaveData d) => ProgressState(unlocked: d.unlocked, stars: d.stars, bestClassic: d.bestClassic, bestWrap: d.bestWrap, loaded: true);
}

class ProgressBloc extends Bloc<ProgressEvent, ProgressState> {
  ProgressBloc(this._repo, {int Function()? levelCount})
      : _levelCount = levelCount ?? (() => bundledLevels),
        super(const ProgressState()) {
    on<ProgressStarted>((e, emit) async => emit(ProgressState.from(await _repo.load())));
    on<LevelCompleted>((e, emit) async {
      final d = await _repo.update((s) {
        final stars = Map<int, int>.of(s.stars);
        final best = e.stars.clamp(1, 3);
        if (best > (stars[e.id] ?? 0)) stars[e.id] = best;
        final unlocked = e.id + 1 > s.unlocked && e.id + 1 <= _levelCount() ? e.id + 1 : s.unlocked;
        return s.copyWith(stars: stars, unlocked: unlocked);
      });
      emit(ProgressState.from(d));
    });
    on<ScoreRecorded>((e, emit) async {
      final d = await _repo.update((s) => e.wrap
          ? (e.score > s.bestWrap ? s.copyWith(bestWrap: e.score) : s)
          : (e.score > s.bestClassic ? s.copyWith(bestClassic: e.score) : s));
      emit(ProgressState.from(d));
    });
    on<ProgressReset>((e, emit) async {
      final d = await _repo.update((s) => SaveData(sound: s.sound, reduceShake: s.reduceShake, locale: s.locale));
      emit(ProgressState.from(d));
    });
  }
  final SaveRepository _repo;
  final int Function() _levelCount;
}
