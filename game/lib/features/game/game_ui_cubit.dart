import 'package:equatable/equatable.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

enum GamePhase { playing, paused, won, lost }

class GameUiState extends Equatable {
  const GameUiState({this.phase = GamePhase.playing, this.stars = 0});
  final GamePhase phase;
  final int stars;
  @override
  List<Object?> get props => [phase, stars];
}

/// Estado de los menús sobre el juego (pausa, victoria, derrota). La simulación no pasa por aquí.
class GameUiCubit extends Cubit<GameUiState> {
  GameUiCubit() : super(const GameUiState());
  void won(int stars) => emit(GameUiState(phase: GamePhase.won, stars: stars));
  void lost() => emit(const GameUiState(phase: GamePhase.lost));
  void pause() { if (state.phase == GamePhase.playing) emit(const GameUiState(phase: GamePhase.paused)); }
  void resume() { if (state.phase == GamePhase.paused) emit(const GameUiState()); }
  void reset() => emit(const GameUiState());
}
