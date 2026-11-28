import 'dart:math' as math;
import 'dart:ui';

import '../../core/models.dart';
import '../../core/simulation.dart';
import 'game_session.dart';

const _outline = Color(0xFF20123A);
const _white = Color(0xFFFFFFFF);

/// Dibuja el mundo lógico 720×1280 (arte original por código, estética de anuncio casual).
class WorldPainter {
  WorldPainter(this.cfg);
  final PhysicsConfig cfg;

  Paint _fill(Color c) => Paint()..color = c;
  Paint _line(Color c, double w) => Paint()..color = c..style = PaintingStyle.stroke..strokeWidth = w..strokeCap = StrokeCap.round..strokeJoin = StrokeJoin.round;

  void paint(Canvas c, GameSession s, double time) {
    final w = cfg.worldW, h = cfg.worldH;
    c.save();
    c.clipRect(Rect.fromLTWH(0, 0, w, h));
    if (s.shake > 0) c.translate(math.sin(time * 50) * 8 * s.shake, math.cos(time * 43) * 8 * s.shake);
    final alpha = s.state == GameState.simulando ? s.alpha : 0.0;
    final cp = s.sim.charPose(alpha);
    if (s.state == GameState.perdido) {
      final k = 1 + 0.45 * math.min(1, s.resultT / 0.5);
      c.translate(cp.x, cp.y); c.scale(k, k); c.translate(-cp.x, -cp.y);
    }
    _background(c, w, h);
    for (final o in s.sim.obstaclePoses(alpha)) { _plank(c, o.$1, o.$2, o.$3, o.$4, o.$5); }
    for (final hz in s.level.peligros) { _hazard(c, hz, time); }
    for (final n in s.level.criaderos) { _nest(c, n.x, n.y); }
    _character(c, cp.x, cp.y, s.mood, time);
    // línea
    final pts = s.state == GameState.dibujando ? [for (final p in s.stroke.points) (p.x, p.y)] : s.sim.lineRender(alpha);
    if (pts.length > 1) {
      final path = Path()..moveTo(pts.first.$1, pts.first.$2);
      for (final p in pts) { path.lineTo(p.$1, p.$2); }
      c.drawPath(path, _line(_outline, cfg.lineW + 8));
      c.drawPath(path, _line(const Color(0xFFFFE066), cfg.lineW + 8)..maskFilter = const MaskFilter.blur(BlurStyle.normal, 10));
      c.drawPath(path, _line(const Color(0xFFFFD93B), cfg.lineW));
      c.drawPath(path, _line(const Color(0xFFFFF6B0), 4));
    }
    for (final m in s.sim.mosquitoViews(alpha)) { _mosquito(c, m, cp.x, time); }
    for (final p in s.particles) {
      c.drawRect(Rect.fromCenter(center: Offset(p.x, p.y), width: 6, height: 6), _fill(const Color(0xFFFFE066).withValues(alpha: (p.life / 0.35).clamp(0, 1))));
    }
    if (s.hintOn && s.state == GameState.esperando) _hint(c, s);
    c.restore();
  }

  void _background(Canvas c, double w, double h) {
    c.drawRect(Rect.fromLTWH(0, 0, w, h), Paint()..shader = Gradient.linear(Offset.zero, Offset(0, h), const [Color(0xFF0D1240), Color(0xFF3A1F78), Color(0xFF5A2A86)], const [0, 0.55, 1]));
    final rnd = math.Random(7);
    for (var i = 0; i < 60; i++) {
      c.drawCircle(Offset(rnd.nextDouble() * w, rnd.nextDouble() * h * 0.5), 1 + rnd.nextDouble() * 2, _fill(_white.withValues(alpha: 0.35 + rnd.nextDouble() * 0.6)));
    }
    c.drawCircle(const Offset(570, 170), 120, Paint()..shader = Gradient.radial(const Offset(570, 170), 120, const [Color(0x66FFF4BE), Color(0x00FFF4BE)]));
    c.drawCircle(const Offset(570, 170), 58, _fill(const Color(0xFFFFF4BE)));
    c.drawCircle(const Offset(570, 170), 58, _line(_outline, 6));
    // casa apagada
    final house = Path()..moveTo(60, 700)..lineTo(60, 540)..lineTo(180, 470)..lineTo(300, 540)..lineTo(300, 700)..close();
    c.drawPath(house, _fill(const Color(0xFF2A1856)));
    c.drawPath(house, _line(_outline, 6));
    c.drawRect(const Rect.fromLTWH(110, 580, 50, 60), _fill(const Color(0xFF3D2A78)));
    c.drawRect(const Rect.fromLTWH(200, 580, 50, 60), _fill(const Color(0xFF3D2A78)));
    // palmeras
    for (final (x, hh, f) in [(660.0, 520.0, -1.0), (40.0, 400.0, 1.0)]) {
      final trunk = Path()..moveTo(x, 1000)..quadraticBezierTo(x + f * 40, 1000 - hh / 2, x + f * 20, 1000 - hh);
      c.drawPath(trunk, _line(_outline, 22));
      c.drawPath(trunk, _line(const Color(0xFF17163F), 12));
      final tx = x + f * 20, ty = 1000 - hh;
      for (var i = -3; i <= 3; i++) {
        final leaf = Path()..moveTo(tx, ty)..quadraticBezierTo(tx + i * 38, ty - 50 + i.abs() * 14, tx + i * 62, ty + 20 + i.abs() * 18)..quadraticBezierTo(tx + i * 34, ty - 10 + i.abs() * 8, tx, ty);
        c.drawPath(leaf, _fill(const Color(0xFF1B3B52)));
        c.drawPath(leaf, _line(_outline, 5));
      }
    }
    // suelo
    c.drawRect(Rect.fromLTWH(0, 1010, w, h - 1010), _fill(const Color(0xFF5E3A20)));
    for (var y = 1010.0; y < h; y += 54) { c.drawLine(Offset(0, y), Offset(w, y), _line(_outline, 5)); }
  }

  void _plank(Canvas c, double x, double y, double a, double w, double h) {
    c.save(); c.translate(x, y); c.rotate(a);
    final r = RRect.fromRectAndRadius(Rect.fromCenter(center: Offset.zero, width: w, height: h), Radius.circular(math.min(10, h / 2)));
    c.drawRRect(r, _fill(const Color(0xFFC98A4B)));
    c.drawRRect(r, _line(_outline, 6));
    c.drawRect(Rect.fromLTWH(-w / 2 + 8, -h / 2 + 4, w - 16, math.max(3, h * 0.25)), _fill(const Color(0xFFE3A964)));
    c.restore();
  }

  void _hazard(Canvas c, Hazard hz, double time) {
    switch (hz.tipo) {
      case 'agua':
        final p = Path()..moveTo(hz.x - hz.ancho / 2, hz.y + hz.alto / 2)..lineTo(hz.x - hz.ancho / 2, hz.y - hz.alto / 2 + 8);
        for (var i = 0; i <= 12; i++) { p.lineTo(hz.x - hz.ancho / 2 + hz.ancho * i / 12, hz.y - hz.alto / 2 + 8 + math.sin(time * 3 + i) * 5); }
        p.lineTo(hz.x + hz.ancho / 2, hz.y + hz.alto / 2); p.close();
        c.drawPath(p, _fill(const Color(0xFF2F9BFF))); c.drawPath(p, _line(_outline, 5));
      case 'fogata':
        for (final (dx, col, sc) in [(-0.25, const Color(0xFFFF6B35), 0.8), (0.25, const Color(0xFFFF6B35), 0.7), (0.0, const Color(0xFFFFB83D), 1.0)]) {
          final fx = hz.x + dx * hz.ancho, fl = 1 + math.sin(time * 9 + dx * 9) * 0.08;
          final p = Path()..moveTo(fx - hz.ancho * 0.2 * sc, hz.y + hz.alto / 2)..quadraticBezierTo(fx - hz.ancho * 0.22 * sc, hz.y, fx, hz.y - hz.alto / 2 * sc * fl)
            ..quadraticBezierTo(fx + hz.ancho * 0.22 * sc, hz.y, fx + hz.ancho * 0.2 * sc, hz.y + hz.alto / 2)..close();
          c.drawPath(p, _fill(col)); c.drawPath(p, _line(_outline, 5));
        }
      default:
        final body = RRect.fromRectAndRadius(Rect.fromCenter(center: Offset(hz.x, hz.y), width: hz.ancho * 0.36, height: hz.alto), const Radius.circular(14));
        c.drawRRect(body, _fill(const Color(0xFF3FBF6A))); c.drawRRect(body, _line(_outline, 5));
        for (final sgn in [-1.0, 1.0]) {
          final arm = RRect.fromRectAndRadius(Rect.fromLTWH(sgn < 0 ? hz.x - hz.ancho * 0.46 : hz.x + hz.ancho * 0.14, hz.y - hz.alto * 0.1, hz.ancho * 0.32, hz.alto * 0.18), const Radius.circular(9));
          c.drawRRect(arm, _fill(const Color(0xFF3FBF6A))); c.drawRRect(arm, _line(_outline, 5));
        }
    }
  }

  void _nest(Canvas c, double x, double y) {
    final body = Path()..moveTo(x - 24, y - 6)..quadraticBezierTo(x - 28, y + 32, x, y + 34)..quadraticBezierTo(x + 28, y + 32, x + 24, y - 6)..close();
    c.drawPath(body, _fill(const Color(0xFFC8643A))); c.drawPath(body, _line(_outline, 5));
    final top = Rect.fromCenter(center: Offset(x, y - 6), width: 52, height: 18);
    c.drawOval(top, _fill(const Color(0xFF2F9E6E))); c.drawOval(top, _line(_outline, 5));
  }

  void _character(Canvas c, double x, double y, Mood mood, double time) {
    c.save();
    final breath = mood == Mood.dormido ? math.sin(time * 2) * 0.03 : 0.0;
    final trem = mood == Mood.asustado ? math.sin(time * 60) * 2 : 0.0;
    c.translate(x + trem, y + 14); c.scale(1 + breath * 0.4, 1 + breath);
    // hamaca
    final back = Path()..moveTo(-96, -40)..quadraticBezierTo(0, 70, 96, -40)..quadraticBezierTo(0, 0, -96, -40)..close();
    c.drawPath(back, _fill(const Color(0xFFFF8A3D))); c.drawPath(back, _line(_outline, 5));
    // cuerpo
    c.drawOval(Rect.fromCenter(center: const Offset(10, -14), width: 88, height: 40), _fill(const Color(0xFF2EC4B6)));
    c.drawOval(Rect.fromCenter(center: const Offset(10, -14), width: 88, height: 40), _line(_outline, 5));
    c.drawOval(Rect.fromCenter(center: const Offset(56, -20), width: 44, height: 24), _fill(const Color(0xFF3A5BD9)));
    c.drawCircle(const Offset(-40, -22), 25, _fill(const Color(0xFFF4B183)));
    c.drawCircle(const Offset(-40, -22), 25, _line(_outline, 5));
    c.drawArc(Rect.fromCenter(center: const Offset(-40, -30), width: 50, height: 40), math.pi, math.pi, true, _fill(const Color(0xFF3B2314)));
    // cara
    final eye = _line(_outline, 4);
    switch (mood) {
      case Mood.dormido:
        c.drawArc(const Rect.fromLTWH(-53, -28, 12, 10), 0, math.pi, false, eye);
        c.drawArc(const Rect.fromLTWH(-35, -28, 12, 10), 0, math.pi, false, eye);
      case Mood.alerta:
        for (final ex in [-47.0, -29.0]) { c.drawCircle(Offset(ex, -24), 7, _fill(_white)); c.drawCircle(Offset(ex + 1, -23), 3, _fill(_outline)); }
      case Mood.asustado:
        for (final ex in [-47.0, -29.0]) { c.drawCircle(Offset(ex, -24), 9, _fill(_white)); c.drawCircle(Offset(ex + 1, -23), 2.5, _fill(_outline)); }
        c.drawOval(Rect.fromCenter(center: const Offset(-38, -6), width: 12, height: 16), _fill(_outline));
      case Mood.feliz:
        c.drawArc(const Rect.fromLTWH(-53, -32, 12, 10), math.pi, math.pi, false, eye);
        c.drawArc(const Rect.fromLTWH(-35, -32, 12, 10), math.pi, math.pi, false, eye);
        c.drawArc(Rect.fromCenter(center: const Offset(-38, -10), width: 26, height: 20), 0, math.pi, true, _fill(_white));
      case Mood.picado:
        c.drawLine(const Offset(-52, -30), const Offset(-42, -25), eye); c.drawLine(const Offset(-52, -20), const Offset(-42, -25), eye);
        c.drawLine(const Offset(-24, -30), const Offset(-34, -25), eye); c.drawLine(const Offset(-24, -20), const Offset(-34, -25), eye);
        for (final p in const [Offset(-56, -12), Offset(-22, -14), Offset(-36, -44), Offset(18, -18), Offset(60, -24)]) {
          c.drawCircle(p, 6, _fill(const Color(0xFFFF5D73))); c.drawCircle(p, 6, _line(_outline, 3));
        }
    }
    final front = Path()..moveTo(-88, -30)..quadraticBezierTo(0, 44, 88, -30)..quadraticBezierTo(0, -6, -88, -30)..close();
    c.drawPath(front, _fill(const Color(0xFFFF6B35))); c.drawPath(front, _line(_outline, 5));
    c.restore();
  }

  void _mosquito(Canvas c, MosquitoView m, double charX, double time) {
    final face = (charX - m.x) >= 0 ? 1.0 : -1.0;
    c.save(); c.translate(m.x, m.y); c.scale(face * (1 + 0.3 * m.squash), 1 - 0.3 * m.squash);
    final flap = math.sin(time * 50 + m.x) * 0.55;
    for (final k in [-1.0, 1.0]) {
      c.save(); c.translate(-2, -12); c.rotate(-0.9 + k * flap * 0.5);
      final wing = Rect.fromLTWH(0, -9, 36, 18);
      c.drawOval(wing, _fill(const Color(0xCCBFE9FF))); c.drawOval(wing, _line(_outline, 2.5));
      c.restore();
    }
    c.drawOval(Rect.fromCenter(center: const Offset(-8, 4), width: 22, height: 16), _fill(const Color(0xFF4A1F73)));
    c.drawOval(Rect.fromCenter(center: Offset.zero, width: 30, height: 22), _fill(const Color(0xFF6B34A0)));
    c.drawOval(Rect.fromCenter(center: Offset.zero, width: 30, height: 22), _line(_outline, 3));
    c.drawCircle(const Offset(15, -3), 11, _fill(const Color(0xFF7A3FB3)));
    c.drawCircle(const Offset(15, -3), 11, _line(_outline, 3));
    c.drawCircle(const Offset(18, -5), 6, _fill(_white)); c.drawCircle(const Offset(19, -4), 3, _fill(_outline));
    c.drawLine(const Offset(24, 2), const Offset(34, 10), _line(const Color(0xFFE8E8E8), 3));
    c.restore();
  }

  void _hint(Canvas c, GameSession s) {
    final path = s.level.trazoSolucion;
    final t = (s.hintT % 3.2) / 3.2;
    final p = Path()..moveTo(path.first.x, path.first.y);
    final lens = <double>[for (var i = 1; i < path.length; i++) math.sqrt(math.pow(path[i].x - path[i - 1].x, 2) + math.pow(path[i].y - path[i - 1].y, 2))];
    final total = lens.fold(0.0, (a, b) => a + b);
    final want = (t < 0.15 ? 0 : t > 0.7 ? 1 : (t - 0.15) / 0.55) * total;
    var acc = 0.0, hx = path.first.x, hy = path.first.y;
    for (var i = 1; i < path.length; i++) {
      final l = lens[i - 1];
      if (acc + l <= want) { p.lineTo(path[i].x, path[i].y); acc += l; hx = path[i].x; hy = path[i].y; } else {
        final k = (want - acc) / l;
        hx = path[i - 1].x + (path[i].x - path[i - 1].x) * k; hy = path[i - 1].y + (path[i].y - path[i - 1].y) * k;
        p.lineTo(hx, hy);
        break;
      }
    }
    c.drawPath(p, _line(const Color(0xCCFFE066), 12));
    c.drawCircle(Offset(hx, hy), 22, _fill(const Color(0xFFFFE0C2))); c.drawCircle(Offset(hx, hy), 22, _line(_outline, 5));
  }
}


