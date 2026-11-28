import 'dart:math' as math;
import 'dart:ui';

import '../../engine/engine.dart';
import '../../engine/models.dart';
import '../../services/analytics_service.dart';

/// Mundo lógico 720×1280 (vertical). La rejilla 15×25 ocupa 600×1000 con celdas de 40 px.
const double worldW = 720, worldH = 1280, cellPx = 40, gridOx = 60, gridOy = 150;

Offset cellCenter(num x, num y) => Offset(gridOx + x * cellPx + cellPx / 2, gridOy + y * cellPx + cellPx / 2);

class Particle {
  Particle(this.x, this.y, this.vx, this.vy, this.color, this.size) : life = 0.5;
  double x, y, vx, vy, life, size;
  final Color color;
}

class Popup {
  Popup(this.x, this.y, this.text, this.color) : life = 0.9;
  double x, y, life;
  final String text;
  final Color color;
}

/// Bucle de tiempo real: acumula milisegundos, ejecuta ticks del motor e interpola. Sin Flutter widgets.
class GameSession {
  GameSession(this.rules, this.level, this.analytics, {this.mode = 'aventura'}) {
    engine = Engine(rules, level);
    prev = List.of(engine.snake);
    analytics.log(Events.levelStart, {'level': level.id, 'mode': mode});
  }

  final Rules rules;
  final Level level;
  final AnalyticsService analytics;
  final String mode;
  late Engine engine;
  late List<Cell> prev;
  bool started = false;
  bool paused = false;
  bool reduceShake = false;
  double acc = 0, shake = 0, flash = 0, time = 0, deadT = 0, winT = 0;
  final List<Particle> particles = [];
  final List<Popup> popups = [];
  void Function(GameEvent)? onEvent;
  int _fx = 0x9e3779b9;
  bool _resultSent = false;

  double _rnd() {
    _fx = (_fx * 1664525 + 1013904223) & 0xFFFFFFFF;
    return _fx / 4294967296;
  }

  double get alpha => started ? (acc / engine.intervalMs()).clamp(0.0, 1.0) : 0;
  Status get status => engine.status;

  /// Entrada de dirección. El primer giro válido arranca la partida.
  bool swipe(Dir d) {
    if (engine.status != Status.jugando || paused) return false;
    if (!started) {
      if (d == opposite(engine.dir)) return false;
      started = true;
      acc = 0;
      if (d != engine.dir) engine.queueDir(d);
      return true;
    }
    return engine.queueDir(d);
  }

  void _burst(int cx, int cy, int n, Color color) {
    final c = cellCenter(cx, cy);
    for (var i = 0; i < n; i++) {
      final a = _rnd() * math.pi * 2, v = (0.3 + _rnd() * 0.7) * 220;
      particles.add(Particle(c.dx, c.dy, math.cos(a) * v, math.sin(a) * v, color, 3 + _rnd() * 4));
    }
  }

  void _handle(List<GameEvent> events) {
    for (final e in events) {
      switch (e) {
        case EatEvent():
          _burst(e.x, e.y, e.golden ? 22 : 12, e.golden ? const Color(0xFFFFE14D) : const Color(0xFFFF4FD8));
          final c = cellCenter(e.x, e.y);
          popups.add(Popup(c.dx, c.dy, '+${e.points}${e.combo > 1 ? ' x${e.combo}' : ''}', e.golden ? const Color(0xFFFFE14D) : const Color(0xFFFFFFFF)));
        case PoisonEvent():
          _burst(e.x, e.y, 14, const Color(0xFF9B5DE5));
          final c = cellCenter(e.x, e.y);
          popups.add(Popup(c.dx, c.dy, '${e.points}', const Color(0xFFC77DFF)));
          if (!reduceShake) shake = 0.5;
        case PowerEvent():
          _burst(e.x, e.y, 16, const Color(0xFF4DD8FF));
          flash = 0.35;
          analytics.log(Events.powerUp, {'kind': e.kind.name});
        case ShieldEvent():
          _burst(e.x, e.y, 18, const Color(0xFF4DD8FF));
          if (!reduceShake) shake = 0.6;
        case PortalEvent():
          _burst(e.x, e.y, 10, const Color(0xFFB388FF));
        case DieEvent():
          if (!reduceShake) shake = 1;
          deadT = 0;
          flash = 0.5;
        case WinEvent():
          winT = 0;
      }
      onEvent?.call(e);
    }
    if (!_resultSent && engine.status != Status.jugando) {
      _resultSent = true;
      analytics.log(engine.status == Status.ganado ? Events.levelWin : Events.levelFail, {'level': level.id, 'mode': mode, 'score': engine.score, 'ticks': engine.tickCount});
    }
  }

  /// Un paso del motor (también lo usan los tests).
  List<GameEvent> step() {
    prev = List.of(engine.snake);
    return engine.tick();
  }

  void update(double dtSec) {
    if (paused) return;
    final dt = math.min(dtSec, 0.1);
    time += dt;
    for (final p in particles) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96;
    }
    particles.removeWhere((p) => p.life <= 0);
    for (final p in popups) { p.life -= dt; p.y -= 40 * dt; }
    popups.removeWhere((p) => p.life <= 0);
    shake = math.max(0, shake - dt * 2.2);
    flash = math.max(0, flash - dt * 2.5);
    if (engine.status == Status.muerto) deadT += dt;
    if (engine.status == Status.ganado) winT += dt;
    if (!started || engine.status != Status.jugando) return;
    acc += dt * 1000;
    var n = 0;
    while (acc >= engine.intervalMs() && n < 4 && engine.status == Status.jugando) {
      acc -= engine.intervalMs();
      _handle(step());
      n++;
    }
    if (n == 4) acc = 0;
  }
}
