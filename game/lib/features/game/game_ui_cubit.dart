import 'package:equatable/equatable.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

enum GamePhase { playing, paused, won, lost }

class GameUiState extends Equatable {
  const GameUiState({this.phase = GamePhase.playing, this.stars = 0, this.score = 0, this.best = 0, this.newBest = false});
  final GamePhase phase;
  final int stars, score, best;
  final bool newBest;
  @override
  List<Object?> get props => [phase, stars, score, best, newBest];
}

/// Estado de los menús sobre el juego (pausa, victoria, derrota). La simulación no pasa por aquí.
class GameUiCubit extends Cubit<GameUiState> {
  GameUiCubit() : super(const GameUiState());
  void won(int stars, int score) => emit(GameUiState(phase: GamePhase.won, stars: stars, score: score));
  void lost(int score, {int best = 0, bool newBest = false}) => emit(GameUiState(phase: GamePhase.lost, score: score, best: best, newBest: newBest));
  void pause() { if (state.phase == GamePhase.playing) emit(const GameUiState(phase: GamePhase.paused)); }
  void resume() { if (state.phase == GamePhase.paused) emit(const GameUiState()); }
  void reset() => emit(const GameUiState());
}
