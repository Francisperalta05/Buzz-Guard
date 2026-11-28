import 'dart:math' as math;
import 'dart:ui';

import 'package:flutter/painting.dart' show HSLColor, TextPainter, TextSpan, TextStyle, TextDirection, FontWeight;

import '../../engine/models.dart';
import 'session.dart';

const _bg0 = Color(0xFF05041A), _bg1 = Color(0xFF140A3A), _wall = Color(0xFF00E5FF), _wallFill = Color(0xFF0A1F4A);
const _pink = Color(0xFFFF3DF0), _gold = Color(0xFFFFD93B), _poison = Color(0xFF9B5DE5), _power = Color(0xFF4DD8FF), _red = Color(0xFFFF3B5C);

Color _hsl(double h, double l) => HSLColor.fromAHSL(1, h % 360, 1, l.clamp(0, 1)).toColor();

/// Dibuja el mundo lógico 720×1280 con estética neón. La capa estática se graba una vez por nivel.
class NeonPainter {
  NeonPainter(this.rules);
  final Rules rules;
  final Map<int, Picture> _static = {};

  Paint _p(Color c, {double? w, double blur = 0}) {
    final p = Paint()..color = c;
    if (w != null) {
      p..style = PaintingStyle.stroke..strokeWidth = w..strokeCap = StrokeCap.round..strokeJoin = StrokeJoin.round;
    }
    if (blur > 0) p.maskFilter = MaskFilter.blur(BlurStyle.normal, blur);
    return p;
  }

  Picture _layer(Level level) => _static[level.id * 2 + (level.wrap ? 1 : 0)] ??= _recordStatic(level);

  Picture _recordStatic(Level level) {
    final rec = PictureRecorder();
    final c = Canvas(rec);
    c.drawRect(const Rect.fromLTWH(0, 0, worldW, worldH), Paint()..shader = Gradient.linear(Offset.zero, const Offset(0, worldH), const [_bg0, _bg1]));
    final grid = _p(const Color(0x1A5078FF), w: 1);
    for (var x = 0; x <= rules.cols; x++) { c.drawLine(Offset(gridOx + x * cellPx, gridOy), Offset(gridOx + x * cellPx, gridOy + rules.rows * cellPx), grid); }
    for (var y = 0; y <= rules.rows; y++) { c.drawLine(Offset(gridOx, gridOy + y * cellPx), Offset(gridOx + rules.cols * cellPx, gridOy + y * cellPx), grid); }
    final frameColor = level.wrap ? const Color(0xFFB388FF) : _wall;
    final frame = Rect.fromLTWH(gridOx - 2, gridOy - 2, rules.cols * cellPx + 4, rules.rows * cellPx + 4);
    c.drawRect(frame, _p(frameColor, w: 6, blur: 8));
    c.drawRect(frame, _p(frameColor, w: 3));
    for (var y = 0; y < rules.rows; y++) {
      for (var x = 0; x < rules.cols; x++) {
        if (level.mapa[y][x] != '#') continue;
        final r = RRect.fromRectAndRadius(Rect.fromLTWH(gridOx + x * cellPx + 3, gridOy + y * cellPx + 3, cellPx - 6, cellPx - 6), const Radius.circular(7));
        c.drawRRect(r, _p(_wall, w: 5, blur: 6));
        c.drawRRect(r, _p(_wallFill));
        c.drawRRect(r, _p(_wall, w: 2.5));
      }
    }
    return rec.endRecording();
  }

  void paint(Canvas c, GameSession s) {
    c.save();
    c.clipRect(const Rect.fromLTWH(0, 0, worldW, worldH));
    if (s.shake > 0) c.translate(math.sin(s.time * 60) * 9 * s.shake, math.cos(s.time * 47) * 9 * s.shake);
    c.drawPicture(_layer(s.level));
    _portals(c, s);
    for (final f in s.engine.foods) { _food(c, f, s.time); }
    _movers(c, s);
    _snake(c, s);
    for (final p in s.particles) {
      c.drawRect(Rect.fromCenter(center: Offset(p.x, p.y), width: p.size, height: p.size), Paint()..color = p.color.withValues(alpha: (p.life / 0.5).clamp(0, 1)));
    }
    for (final p in s.popups) { _text(c, p.text, p.x, p.y, 26, p.color.withValues(alpha: (p.life * 2).clamp(0, 1)), center: true); }
    if (s.engine.slow > 0) c.drawRect(const Rect.fromLTWH(0, 0, worldW, worldH), Paint()..color = const Color(0x1A3C8CFF));
    if (s.flash > 0) c.drawRect(const Rect.fromLTWH(0, 0, worldW, worldH), Paint()..color = Color.fromRGBO(255, 255, 255, s.flash * 0.35));
    c.restore();
    _hud(c, s);
  }

  void _portals(Canvas c, GameSession s) {
    final e = s.engine;
    e.portals.forEach((k, _) {
      final x = k % e.cols, y = k ~/ e.cols;
      final hue = (s.level.mapa[y].codeUnitAt(x) * 53) % 360;
      final p = cellCenter(x, y);
      final col = _hsl(hue.toDouble(), 0.65);
      for (var r = 0; r < 2; r++) {
        final a = s.time * (r == 1 ? -3 : 3);
        c.drawArc(Rect.fromCircle(center: p, radius: 8.0 + r * 7), a, math.pi * 1.5, false, _p(col.withValues(alpha: 0.5), w: 6, blur: 5));
        c.drawArc(Rect.fromCircle(center: p, radius: 8.0 + r * 7), a, math.pi * 1.5, false, _p(col, w: 3));
      }
    });
  }

  void _glowCircle(Canvas c, Offset o, double r, Color col, {double blur = 10}) {
    c.drawCircle(o, r + 3, _p(col, blur: blur));
    c.drawCircle(o, r, _p(col));
  }

  void _food(Canvas c, Food f, double t) {
    final o = cellCenter(f.x, f.y);
    final pulse = 1 + math.sin(t * 6 + f.x) * 0.08;
    switch (f.kind) {
      case FoodKind.normal:
        _glowCircle(c, o, 11 * pulse, _pink);
        c.drawCircle(o.translate(-3, -3), 3, _p(const Color(0xFFFFFFFF)));
      case FoodKind.dorada:
        final path = Path();
        for (var i = 0; i < 10; i++) {
          final a = -math.pi / 2 + i * math.pi / 5, rr = i.isOdd ? 6.75 * pulse : 15 * pulse;
          final pt = Offset(o.dx + math.cos(a) * rr, o.dy + math.sin(a) * rr);
          i == 0 ? path.moveTo(pt.dx, pt.dy) : path.lineTo(pt.dx, pt.dy);
        }
        path.close();
        c.drawPath(path, _p(_gold, blur: 9));
        c.drawPath(path, _p(_gold));
        c.drawArc(Rect.fromCircle(center: o, radius: 19), -math.pi / 2, math.pi * 2 * f.ttl / rules.ttlDorada, false, _p(const Color(0xCCFFD93B), w: 3));
      case FoodKind.veneno:
        _glowCircle(c, o, 12 * pulse, _poison);
        final x = _p(const Color(0xFF1A0B3B), w: 3);
        c.drawLine(o.translate(-5, -5), o.translate(5, 5), x);
        c.drawLine(o.translate(5, -5), o.translate(-5, 5), x);
      case FoodKind.escudo || FoodKind.iman || FoodKind.lento:
        c.drawCircle(o, 15 * pulse, _p(const Color(0xE60A1F4A)));
        c.drawCircle(o, 15 * pulse, _p(_power, w: 7, blur: 5));
        c.drawCircle(o, 15 * pulse, _p(_power, w: 3));
        final w = _p(const Color(0xFFFFFFFF), w: 3);
        final path = Path();
        if (f.kind == FoodKind.escudo) {
          path..moveTo(o.dx, o.dy - 8)..lineTo(o.dx + 7, o.dy - 4)..lineTo(o.dx + 5, o.dy + 5)..lineTo(o.dx, o.dy + 9)..lineTo(o.dx - 5, o.dy + 5)..lineTo(o.dx - 7, o.dy - 4)..close();
        } else if (f.kind == FoodKind.iman) {
          path..moveTo(o.dx - 6, o.dy - 7)..lineTo(o.dx - 6, o.dy + 2)..arcToPoint(Offset(o.dx + 6, o.dy + 2), radius: const Radius.circular(6), clockwise: false)..lineTo(o.dx + 6, o.dy - 7);
        } else {
          path..addOval(Rect.fromCircle(center: o, radius: 7))..moveTo(o.dx, o.dy)..lineTo(o.dx, o.dy - 5)..moveTo(o.dx, o.dy)..lineTo(o.dx + 4, o.dy + 2);
        }
        c.drawPath(path, w);
    }
  }

  void _movers(Canvas c, GameSession s) {
    final e = s.engine;
    for (var m = 0; m < e.paths.length; m++) {
      final cur = e.moverAt(m, e.tickCount), nxt = e.moverAt(m, e.tickCount + 1);
      final per = e.periods[m];
      final stepNow = (e.tickCount + 1) % per == 0 || per == 1;
      final prog = s.started && e.status == Status.jugando ? s.alpha : 0.0;
      final o = stepNow ? cellCenter(cur.x + (nxt.x - cur.x) * prog, cur.y + (nxt.y - cur.y) * prog) : cellCenter(cur.x, cur.y);
      c.save();
      c.translate(o.dx, o.dy);
      c.rotate(s.time * 2 + m);
      final path = Path();
      for (var i = 0; i < 8; i++) {
        final r = i.isOdd ? 9.0 : 17.0, an = i * math.pi / 4;
        i == 0 ? path.moveTo(math.cos(an) * r, math.sin(an) * r) : path.lineTo(math.cos(an) * r, math.sin(an) * r);
      }
      path.close();
      c.drawPath(path, _p(_red, blur: 8));
      c.drawPath(path, _p(_red));
      c.drawCircle(Offset.zero, 4, _p(const Color(0xFFFFFFFF)));
      c.restore();
    }
  }

  Color _snakeColor(int i, int n, bool slow) {
    final k = n <= 1 ? 0.0 : i / (n - 1);
    return slow ? _hsl(190 - k * 60, 0.62 - k * 0.12) : _hsl(150 + k * 140, 0.62 - k * 0.12);
  }

  void _snake(Canvas c, GameSession s) {
    final e = s.engine, a = s.alpha, n = e.snake.length;
    final pts = <Offset>[];
    for (var i = 0; i < n; i++) {
      final cur = e.snake[i], pv = s.prev[math.min(i, s.prev.length - 1)];
      final jump = (cur.x - pv.x).abs() > 1 || (cur.y - pv.y).abs() > 1;
      pts.add(jump || !s.started ? cellCenter(cur.x, cur.y) : cellCenter(pv.x + (cur.x - pv.x) * a, pv.y + (cur.y - pv.y) * a));
    }
    final dead = e.status == Status.muerto;
    final alpha = dead ? math.max(0.35, 1 - s.deadT * 0.8) : 1.0;
    // brillo: un solo trazo desenfocado por tramo conectado
    for (var i = n - 2; i >= 0; i--) {
      if ((pts[i] - pts[i + 1]).distance > cellPx * 1.6) continue;
      final col = _snakeColor(i, n, e.slow > 0).withValues(alpha: alpha);
      c.drawLine(pts[i + 1], pts[i], _p(col.withValues(alpha: 0.55 * alpha), w: cellPx * 0.9, blur: 9));
      c.drawLine(pts[i + 1], pts[i], _p(col, w: cellPx * 0.74));
      c.drawLine(pts[i + 1], pts[i], _p(Color.fromRGBO(255, 255, 255, 0.35 * alpha), w: cellPx * 0.16));
    }
    final h = pts.first;
    final (dx, dy) = dirVec(e.dir);
    _glowCircle(c, h, cellPx * 0.45, _snakeColor(0, n, e.slow > 0).withValues(alpha: alpha), blur: 12);
    final px = -dy, py = dx;
    for (final sg in [-1, 1]) {
      final ex = h.dx + dx * 7 + px * 8 * sg, ey = h.dy + dy * 7 + py * 8 * sg;
      c.drawCircle(Offset(ex, ey), 5.5, _p(const Color(0xFFFFFFFF)));
      c.drawCircle(Offset(ex + dx * 2, ey + dy * 2), 2.8, _p(const Color(0xFF10062B)));
    }
    if (e.shield > 0) {
      final r = cellPx * 0.7 + math.sin(s.time * 8) * 2;
      c.drawCircle(h, r, _p(_power, w: 6, blur: 6));
      c.drawCircle(h, r, _p(_power, w: 3));
    }
  }

  void _text(Canvas c, String t, double x, double y, double size, Color color, {bool center = false, bool right = false}) {
    final tp = TextPainter(
      text: TextSpan(text: t, style: TextStyle(fontSize: size, fontWeight: FontWeight.w800, color: color, shadows: const [Shadow(color: Color(0xFF10062B), blurRadius: 4), Shadow(color: Color(0xFF10062B), offset: Offset(2, 2))])),
      textDirection: TextDirection.ltr,
    )..layout();
    c.drawParagraphLike(tp, x, y, center: center, right: right);
  }

  void _hud(Canvas c, GameSession s) {
    final e = s.engine, m = s.level.meta;
    final top = 24.0;
    _text(c, '${e.score}', 60, top + 6, 60, const Color(0xFFFFFFFF));
    if (e.combo > 1) {
      final r = RRect.fromRectAndRadius(Rect.fromLTWH(60, top + 74, 96, 36), const Radius.circular(18));
      c.drawRRect(r, _p(_pink, blur: 8));
      c.drawRRect(r, _p(_pink));
      _text(c, 'x${e.combo}', 108, top + 77, 28, const Color(0xFFFFFFFF), center: true);
    }
    if (m.tipo != 'sobrevivir' || m.n < 100000) {
      final cur = switch (m.tipo) { 'comer' => e.eaten, 'longitud' => e.length, 'puntos' => e.score, _ => e.tickCount };
      final k = (cur / m.n).clamp(0.0, 1.0);
      final bar = RRect.fromRectAndRadius(const Rect.fromLTWH(250, 40, 330, 26), const Radius.circular(13));
      c.drawRRect(bar, _p(const Color(0x1FFFFFFF)));
      if (k > 0.01) {
        final fill = RRect.fromRectAndRadius(Rect.fromLTWH(250, 40, 330 * k, 26), const Radius.circular(13));
        c.drawRRect(fill, Paint()..shader = Gradient.linear(const Offset(250, 0), const Offset(580, 0), const [Color(0xFF00E5FF), _pink]));
      }
      _text(c, m.tipo == 'sobrevivir' ? '${(m.n - e.tickCount).clamp(0, m.n)}' : '${cur.clamp(0, m.n)}/${m.n}', 415, top + 50, 28, const Color(0xFFFFFFFF), center: true);
    }
    if (e.level.limiteTicks > 0) {
      final left = (e.level.limiteTicks - e.tickCount).clamp(0, e.level.limiteTicks);
      _text(c, '${(left * e.intervalMs() / 1000).ceil()}s', 660, top + 50, 26, left < 40 ? const Color(0xFFFF6B6B) : _gold, right: true);
    }
    var px = 250.0;
    for (final (label, v, mx) in [('S', e.shield, 1), ('M', e.magnet, e.rules.ticksIman), ('T', e.slow, e.rules.ticksLento)]) {
      if (v <= 0) continue;
      _text(c, label, px, top + 82, 24, _power);
      c.drawRect(Rect.fromLTWH(px, top + 112, 34 * (v / mx).clamp(0, 1), 4), _p(_power));
      px += 56;
    }
    if (!s.started && s.engine.status == Status.jugando) {
      final pulse = 0.6 + 0.4 * math.sin(s.time * 4);
      _swipeHint(c, pulse);
    }
  }

  /// Texto traducido de «desliza para empezar»; lo fija GamePage.
  String swipeText = '';

  void _swipeHint(Canvas c, double pulse) {
    if (swipeText.isEmpty) return;
    _text(c, swipeText, worldW / 2, 700, 40, Color.fromRGBO(255, 255, 255, pulse), center: true);
  }
}

extension on Canvas {
  void drawParagraphLike(TextPainter tp, double x, double y, {bool center = false, bool right = false}) {
    final dx = center ? x - tp.width / 2 : (right ? x - tp.width : x);
    tp.paint(this, Offset(dx, y - (center ? tp.height / 2 : 0)));
  }
}
