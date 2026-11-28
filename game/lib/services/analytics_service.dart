/// Eventos de analítica del juego.
class Events {
  static const levelStart = 'level_start';
  static const strokeEnd = 'stroke_end';
  static const levelWin = 'level_win';
  static const levelFail = 'level_fail';
  static const retry = 'retry';
  static const hint = 'hint';
}

abstract class AnalyticsService {
  void log(String event, [Map<String, Object?> params = const {}]);
}

/// No recoge nada ni envía nada.
class NoopAnalyticsService implements AnalyticsService {
  @override
  void log(String event, [Map<String, Object?> params = const {}]) {}
}
