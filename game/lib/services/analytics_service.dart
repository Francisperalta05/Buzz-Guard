/// Eventos de analítica del juego.
class Events {
  static const gameStart = 'game_start';
  static const levelStart = 'level_start';
  static const levelWin = 'level_win';
  static const levelFail = 'level_fail';
  static const retry = 'retry';
  static const powerUp = 'power_up';
  static const highScore = 'high_score';
}

abstract class AnalyticsService {
  void log(String event, [Map<String, Object?> params = const {}]);
}

/// No recoge nada ni envía nada.
class NoopAnalyticsService implements AnalyticsService {
  @override
  void log(String event, [Map<String, Object?> params = const {}]) {}
}
