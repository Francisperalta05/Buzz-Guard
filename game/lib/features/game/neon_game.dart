import 'dart:ui';

import 'package:flame/components.dart';
import 'package:flame/events.dart';
import 'package:flame/game.dart';
import 'package:flutter/foundation.dart';

import '../../engine/models.dart';
import 'painter.dart';
import 'session.dart';

/// Datos que la interfaz de Flutter necesita de la partida.
class HudData {
  const HudData(this.status, this.score);
  final Status status;
  final int score;
}

/// Motor visual (Flame). Las reglas viven en [GameSession]/[Engine], no en Bloc.
class NeonGame extends FlameGame {
  NeonGame(this.session, Rules rules, {String swipeText = ''}) : _painter = NeonPainter(rules)..swipeText = swipeText;

  final GameSession session;
  final NeonPainter _painter;
  final ValueNotifier<HudData> hud = ValueNotifier(const HudData(Status.jugando, 0));
  int? _pointer;
  Offset _origin = Offset.zero;

  static const double swipePx = 22;

  double get _scale => (size.x / worldW) < (size.y / worldH) ? size.x / worldW : size.y / worldH;

  @override
  Future<void> onLoad() async {
    await super.onLoad();
    await add(_Input());
  }

  @override
  void update(double dt) {
    super.update(dt);
    session.update(dt);
    final h = hud.value;
    if (h.status != session.status || h.score != session.engine.score) hud.value = HudData(session.status, session.engine.score);
  }

  @override
  void render(Canvas canvas) {
    final s = _scale;
    canvas.drawRect(Rect.fromLTWH(0, 0, size.x, size.y), Paint()..color = const Color(0xFF05041A));
    canvas.save();
    canvas.translate((size.x - worldW * s) / 2, (size.y - worldH * s) / 2);
    canvas.scale(s);
    _painter.paint(canvas, session);
    canvas.restore();
    super.render(canvas);
  }

  // entrada de un solo puntero con deslizamientos encadenables
  bool begin(int id, Vector2 pos) {
    if (_pointer != null) return false;
    _pointer = id;
    _origin = Offset(pos.x, pos.y);
    return true;
  }

  void move(int id, Vector2 pos) {
    if (id != _pointer) return;
    final d = Offset(pos.x, pos.y) - _origin;
    if (d.dx.abs() < swipePx && d.dy.abs() < swipePx) return;
    session.swipe(d.dx.abs() > d.dy.abs() ? (d.dx > 0 ? Dir.e : Dir.w) : (d.dy > 0 ? Dir.s : Dir.n));
    _origin = Offset(pos.x, pos.y);
  }

  void end(int id) {
    if (id == _pointer) _pointer = null;
  }

  @override
  void onRemove() {
    hud.dispose();
    super.onRemove();
  }
}

class _Input extends PositionComponent with DragCallbacks, HasGameReference<NeonGame> {
  _Input() : super(priority: 100);

  @override
  void onGameResize(Vector2 s) {
    super.onGameResize(s);
    size = s;
  }

  @override
  void onDragStart(DragStartEvent event) {
    super.onDragStart(event);
    game.begin(event.pointerId, event.canvasPosition);
  }

  @override
  void onDragUpdate(DragUpdateEvent event) => game.move(event.pointerId, event.canvasEndPosition);

  @override
  void onDragEnd(DragEndEvent event) {
    super.onDragEnd(event);
    game.end(event.pointerId);
  }

  @override
  void onDragCancel(DragCancelEvent event) {
    super.onDragCancel(event);
    game.end(event.pointerId);
  }
}
