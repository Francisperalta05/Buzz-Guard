import 'dart:math' as math;

import '../../core/models.dart';
import '../../core/simulation.dart';
import '../../core/stroke.dart';
import '../../core/utils.dart';
import '../../services/analytics_service.dart';

enum GameState { intro, esperando, dibujando, simulando, ganado, perdido }

enum Mood { dormido, alerta, asustado, feliz, picado }

class Particle {
  Particle(this.x, this.y, this.vx, this.vy) : life = 0.35;
  double x, y, vx, vy, life;
}

/// Reglas del juego (estados, trazo, tinta, estrellas) sobre la simulación. Sin Flutter ni Flame.
class GameSession {
  GameSession(this.level, this.cfg, this.analytics) {
    sim = Simulation(level, cfg);
    stroke = Stroke(level, cfg);
    analytics.log(Events.levelStart, {'level': level.id});
  }

  final Level level;
  final PhysicsConfig cfg;
  final AnalyticsService analytics;
  late Simulation sim;
  late Stroke stroke;

  GameState state = GameState.intro;
  int stars = 0;
  double resultT = 0;
  double shake = 0;
  bool reduceShake = false;
  bool hintOn = false;
  double hintT = 0;
  final List<Particle> particles = [];
  void Function(GameState)? onResult;

  double _acc = 0, _introT = 0, _lastSecond = -1;
  int _fx = 0x9e3779b9;
  bool _disposed = false;

  double get alpha => _acc / cfg.dt;
  double get timeLeft => (level.duracion - sim.time).clamp(0, level.duracion);
  double get inkLeft => level.tinta == 0 ? 0 : stroke.remaining / level.tinta;

  Mood get mood => switch (state) {
        GameState.ganado => Mood.feliz,
        GameState.perdido => Mood.picado,
        GameState.simulando => sim.nearest < 130 ? Mood.asustado : (sim.nearest < 380 ? Mood.alerta : Mood.dormido),
        _ => Mood.dormido,
      };

  double _rnd() {
    _fx = (_fx * 1664525 + 1013904223) & 0xFFFFFFFF;
    return _fx / 4294967296;
  }

  void _burst(double x, double y, int n) {
    for (var i = 0; i < n; i++) {
      final a = _rnd() * 6.283, v = 60 + _rnd() * 160;
      particles.add(Particle(x, y, v * math.cos(a), v * math.sin(a)));
    }
  }

  void update(double dtReal) {
    if (_disposed) return;
    final dt = dtReal > 0.1 ? 0.1 : dtReal;
    for (final p in particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; }
    particles.removeWhere((p) => p.life <= 0);
    shake = (shake - dt * 2.5).clamp(0, 1);
    hintT += dt;
    switch (state) {
      case GameState.intro:
        _introT += dt;
        if (_introT >= 0.5) state = GameState.esperando;
      case GameState.simulando:
        _acc += dt;
        var n = 0;
        while (_acc >= cfg.dt && n < cfg.maxStepsPerFrame) {
          sim.step();
          _acc -= cfg.dt;
          n++;
          for (final h in sim.hits) { _burst(h.x, h.y, 5); }
          final sec = timeLeft.ceilToDouble();
          if (sec != _lastSecond) _lastSecond = sec;
          if (sim.result != null) break;
        }
        if (n == cfg.maxStepsPerFrame) _acc = 0;
        if (sim.result != null) _finish();
      case GameState.ganado || GameState.perdido:
        resultT += dt;
      default:
    }
  }

  void _finish() {
    resultT = 0;
    if (sim.result == Result.ganado) {
      state = GameState.ganado;
      stars = starsFor(stroke.used, level.tinta, level.tres, level.dos);
      analytics.log(Events.levelWin, {'level': level.id, 'stars': stars});
    } else {
      state = GameState.perdido;
      stars = 0;
      if (!reduceShake) shake = 1;
      analytics.log(Events.levelFail, {'level': level.id, 'cause': sim.cause?.name});
    }
    onResult?.call(state);
  }

  void pointerDown(Pt p) {
    if (state != GameState.esperando) return;
    stroke = Stroke(level, cfg);
    if (!stroke.add(p)) return;
    hintOn = false;
    state = GameState.dibujando;
  }

  void pointerMove(Pt p) {
    if (state == GameState.dibujando) stroke.add(p);
  }

  void pointerUp() {
    if (state != GameState.dibujando) return;
    analytics.log(Events.strokeEnd, {'level': level.id, 'ink_used': stroke.used.round()});
    if (stroke.used < cfg.minLength) { discard(); return; }
    final pts = simplifyStroke(stroke.points, cfg.rdpTolerance, cfg.maxSegments);
    state = GameState.simulando;
    _acc = 0;
    sim.launch(pts);
  }

  /// pointercancel o trazo corto: no gasta el intento.
  void discard() {
    if (state != GameState.dibujando) return;
    state = GameState.esperando;
    stroke = Stroke(level, cfg);
  }

  /// Reinicio inmediato (solo crea una simulación nueva).
  void restart({bool countRetry = true}) {
    if (countRetry) analytics.log(Events.retry, {'level': level.id});
    sim.dispose();
    sim = Simulation(level, cfg);
    stroke = Stroke(level, cfg);
    stars = 0; _acc = 0; resultT = 0; shake = 0; hintOn = false;
    particles.clear();
    state = GameState.esperando;
  }

  /// Reinicia el nivel y muestra el trazo solución.
  void showHint() {
    analytics.log(Events.hint, {'level': level.id});
    restart(countRetry: false);
    hintOn = true;
    hintT = 0;
  }

  void dispose() {
    if (_disposed) return;
    _disposed = true;
    sim.dispose();
  }
}
