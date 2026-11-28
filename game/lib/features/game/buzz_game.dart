import 'dart:ui';

import 'package:flame/components.dart';
import 'package:flame/events.dart';
import 'package:flame/game.dart';
import 'package:flutter/foundation.dart';

import '../../core/models.dart';
import 'game_session.dart';
import 'painter.dart';

class HudData {
  const HudData(this.ink, this.timeLeft, this.state);
  final double ink, timeLeft;
  final GameState state;
}

/// Motor visual (Flame). La simulación vive en [GameSession]/Forge2D, no en Bloc.
class BuzzGame extends FlameGame {
  BuzzGame(this.session, this.cfg) : _painter = WorldPainter(cfg);

  final GameSession session;
  final PhysicsConfig cfg;
  final WorldPainter _painter;
  final ValueNotifier<HudData> hud = ValueNotifier(const HudData(1, 8, GameState.intro));
  double _time = 0;
  int? _pointer;

  double get _scale => (size.x / cfg.worldW) < (size.y / cfg.worldH) ? size.x / cfg.worldW : size.y / cfg.worldH;
  Pt toWorld(Vector2 p) {
    final s = _scale;
    return Pt((p.x - (size.x - cfg.worldW * s) / 2) / s, (p.y - (size.y - cfg.worldH * s) / 2) / s);
  }

  @override
  Future<void> onLoad() async {
    await super.onLoad();
    await add(_Input(this));
  }

  @override
  void update(double dt) {
    super.update(dt);
    _time += dt;
    session.update(dt);
    final h = hud.value;
    if (h.state != session.state || (h.ink - session.inkLeft).abs() > 0.005 || (h.timeLeft - session.timeLeft).abs() > 0.05) {
      hud.value = HudData(session.inkLeft, session.timeLeft, session.state);
    }
  }

  @override
  void render(Canvas canvas) {
    final s = _scale;
    canvas.drawRect(Rect.fromLTWH(0, 0, size.x, size.y), Paint()..color = const Color(0xFF0B1030));
    canvas.save();
    canvas.translate((size.x - cfg.worldW * s) / 2, (size.y - cfg.worldH * s) / 2);
    canvas.scale(s);
    _painter.paint(canvas, session, _time);
    canvas.restore();
    super.render(canvas);
  }

  // entrada de un solo puntero
  bool begin(int id, Vector2 pos) {
    if (_pointer != null) return false;
    _pointer = id;
    session.pointerDown(toWorld(pos));
    return true;
  }

  void move(int id, Vector2 pos) {
    if (id == _pointer) session.pointerMove(toWorld(pos));
  }

  void end(int id, {required bool cancel}) {
    if (id != _pointer) return;
    _pointer = null;
    if (cancel) { session.discard(); } else { session.pointerUp(); }
  }

  @override
  void onRemove() {
    session.dispose();
    super.onRemove();
  }
}

class _Input extends PositionComponent with DragCallbacks, HasGameReference<BuzzGame> {
  _Input(BuzzGame g) : super(priority: 100);

  @override
  void onGameResize(Vector2 s) {
    super.onGameResize(s);
    size = s;
  }

  @override
  void onDragStart(DragStartEvent event) {
    super.onDragStart(event);
    if (!game.begin(event.pointerId, event.canvasPosition)) event.continuePropagation = false;
  }

  @override
  void onDragUpdate(DragUpdateEvent event) => game.move(event.pointerId, event.canvasEndPosition);

  @override
  void onDragEnd(DragEndEvent event) {
    super.onDragEnd(event);
    game.end(event.pointerId, cancel: false);
  }

  @override
  void onDragCancel(DragCancelEvent event) {
    super.onDragCancel(event);
    game.end(event.pointerId, cancel: true);
  }
}
