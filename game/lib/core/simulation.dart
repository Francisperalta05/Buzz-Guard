import 'dart:math' as math;

import 'package:flame_forge2d/flame_forge2d.dart';

import 'flow_field.dart';
import 'geometry.dart';
import 'models.dart';
import 'utils.dart';

enum Result { ganado, perdido }

enum Cause { mosquito, golpe, peligro, caida }

enum _Tag { char, mosq, line, obst }

class _Mosq {
  _Mosq(this.body);
  final Body body;
  double px = 0, py = 0;
  double? hitAt;
}

class _Spawn {
  _Spawn(this.t, this.x, this.y);
  final double t, x, y;
}

class HitEvent {
  const HitEvent(this.x, this.y);
  final double x, y;
}

class MosquitoView {
  const MosquitoView(this.x, this.y, this.vx, this.squash);
  final double x, y, vx, squash;
}

/// Simulación determinista (paso fijo) con Forge2D (Box2D v3). Sin Flutter ni Flame.
/// Requiere `await initializeForge2D()` antes de crearla.
class Simulation {
  Simulation(this.level, this.cfg)
      : _s = cfg.pxPerM,
        _world = World(gravity: Vector2(0, cfg.gravity)),
        _rng = Rng(cfg.seed),
        _flow = FlowField(cfg.worldW, cfg.worldH, cfg.cell) {
    _build();
  }

  final Level level;
  final PhysicsConfig cfg;
  final double _s;
  final World _world;
  final Rng _rng;
  final FlowField _flow;

  double time = 0;
  bool launched = false;
  Result? result;
  Cause? cause;
  double nearest = double.infinity;
  List<HitEvent> hits = [];

  late Body _char;
  double _cpx = 0, _cpy = 0;
  final List<(Body, Obstacle, double, double)> _obst = []; // cuerpo, def, px, py previos
  Body? _line;
  double _lpx = 0, _lpy = 0, _lpa = 0;
  List<Pt> _lineLocal = [];
  final List<_Mosq> _mosq = [];
  final List<_Spawn> _spawns = [];
  double _flowTimer = 0;
  bool _disposed = false;

  double _m(double px) => px / _s;

  ShapeDef _def(_Tag t, {double density = 1, double friction = 0.6, double restitution = 0, int group = 0, bool events = false}) => ShapeDef(
        material: SurfaceMaterial(friction: friction, restitution: restitution),
        density: density,
        filter: Filter(groupIndex: group),
        userData: t,
        enableContactEvents: events,
        enableHitEvents: events,
      );

  void _build() {
    for (final o in level.obstaculos) {
      final body = _world.createBody(BodyDef(
        type: o.movil != null ? BodyType.kinematic : BodyType.static,
        position: Vector2(_m(o.x), _m(o.y)),
        rotation: Rot.fromAngle(o.angulo * math.pi / 180),
      ));
      body.createShape(Polygon.box(_m(o.ancho / 2), _m(o.alto / 2)), _def(_Tag.obst, friction: 0.6));
      _obst.add((body, o, body.position.x, body.position.y));
    }
    _char = _world.createBody(BodyDef(type: BodyType.dynamic, position: Vector2(_m(level.px), _m(level.py)), fixedRotation: true));
    _char.createShape(Polygon.box(_m(level.pw / 2), _m(level.ph / 2)), _def(_Tag.char, density: 1, friction: 0.8, events: true));
    _cpx = _char.position.x; _cpy = _char.position.y;
    for (final c in level.criaderos) {
      for (var k = 0; k < c.cantidad; k++) { _spawns.add(_Spawn(cfg.spawnDelay + c.retraso + k * c.intervalo, c.x, c.y)); }
    }
    _spawns.sort((a, b) => a.t.compareTo(b.t));
  }

  void dispose() {
    if (_disposed) return;
    _disposed = true;
    _world.destroy();
  }

  /// Suelta la línea: crea el cuerpo dinámico y arranca el reloj de mosquitos.
  void launch(List<Pt> points) {
    if (launched) return;
    launched = true;
    if (points.length < 2) { _refreshFlow(); return; }
    var cx = 0.0, cy = 0.0;
    for (final p in points) { cx += p.x; cy += p.y; }
    cx /= points.length; cy /= points.length;
    final body = _world.createBody(BodyDef(type: BodyType.dynamic, position: Vector2(_m(cx), _m(cy)), isBullet: true));
    final local = [for (final p in points) Pt(p.x - cx, p.y - cy)];
    final d = _def(_Tag.line, density: cfg.lineDensity, friction: cfg.lineFriction, restitution: cfg.lineRestitution, events: true);
    for (var i = 0; i + 1 < local.length; i++) {
      final a = local[i], b = local[i + 1];
      final len = math.sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y));
      if (len < 0.01) continue;
      body.createShape(
        Polygon.offsetBox(_m(len / 2), _m(cfg.lineW / 2), center: Vector2(_m((a.x + b.x) / 2), _m((a.y + b.y) / 2)), rotation: math.atan2(b.y - a.y, b.x - a.x)),
        d,
      );
    }
    for (final p in local) { body.createShape(Circle(center: Vector2(_m(p.x), _m(p.y)), radius: _m(cfg.lineW / 2)), d); }
    _line = body;
    _lineLocal = local;
    _lpx = body.position.x; _lpy = body.position.y; _lpa = body.angle;
    _refreshFlow();
  }

  (double, double) _worldPoint(Body b, Pt l) {
    final r = b.rotation, p = b.position;
    final lx = _m(l.x), ly = _m(l.y);
    return ((p.x + r.cos * lx - r.sin * ly) * _s, (p.y + r.sin * lx + r.cos * ly) * _s);
  }

  List<(double, double)> linePoints() => _line == null ? [] : [for (final l in _lineLocal) _worldPoint(_line!, l)];

  void _refreshFlow() {
    final mr = cfg.mosqRadius, half = cfg.lineW / 2;
    final line = linePoints();
    final rects = [for (final o in _obst) Rect2(o.$1.position.x * _s, o.$1.position.y * _s, o.$2.ancho, o.$2.alto, o.$1.angle)];
    final cp = _char.position;
    final gx = cp.x * _s, gy = cp.y * _s;
    final charRect = Rect2(gx, gy, level.pw, level.ph, 0);
    _flow.compute(
      (x, y) {
        for (final r in rects) { if (pointInRect(x, y, r, mr)) return true; }
        for (var i = 0; i + 1 < line.length; i++) {
          if (nearestOnSegment(x, y, line[i].$1, line[i].$2, line[i + 1].$1, line[i + 1].$2).dist < half + mr) return true;
        }
        return false;
      },
      (x, y) => pointInRect(x, y, charRect, mr + cfg.cell / 2),
      gx, gy,
    );
    _flowTimer = 0;
  }

  void _lose(Cause c) {
    if (result != null) return;
    result = Result.perdido;
    cause = c;
  }

  /// Un paso fijo de cfg.dt segundos.
  void step() {
    if (result != null) return;
    hits = [];
    final dt = cfg.dt;
    final cp = _char.position;
    _cpx = cp.x; _cpy = cp.y;
    if (_line != null) { final p = _line!.position; _lpx = p.x; _lpy = p.y; _lpa = _line!.angle; }
    for (final m in _mosq) { final p = m.body.position; m.px = p.x; m.py = p.y; }
    if (!launched) return;
    time += dt;
    for (final o in _obst) {
      final mv = o.$2.movil;
      if (mv == null) continue;
      final ph = 2 * math.pi * (time / mv.periodo) + mv.fase;
      final off = math.sin(ph) * mv.amplitud;
      final tx = _m(o.$2.x + (mv.eje == 'x' ? off : 0)), ty = _m(o.$2.y + (mv.eje == 'y' ? off : 0));
      final cur = o.$1.position;
      o.$1.linearVelocity = Vector2((tx - cur.x) / dt, (ty - cur.y) / dt);
    }
    while (_spawns.isNotEmpty && _spawns.first.t <= time) { _spawn(_spawns.removeAt(0)); }
    _flowTimer += dt * 1000;
    if (_flowTimer >= cfg.flowMs) _refreshFlow();
    _steer();
    final n = cfg.substeps;
    for (var i = 0; i < n; i++) {
      _world.step(dt / n, subStepCount: 4);
      _readEvents();
      if (result != null) break;
    }
    _checkRules();
    if (result == null && time >= level.duracion) result = Result.ganado;
  }

  void _spawn(_Spawn s) {
    final body = _world.createBody(BodyDef(
      type: BodyType.dynamic, position: Vector2(_m(s.x), _m(s.y)), gravityScale: 0, isBullet: true, linearDamping: 1.5, fixedRotation: true,
    ));
    body.createShape(Circle(center: Vector2.zero(), radius: _m(cfg.mosqRadius)), _def(_Tag.mosq, density: 1, friction: 0, restitution: 0.2, group: -1, events: true));
    final m = _Mosq(body)..px = body.position.x..py = body.position.y;
    _mosq.add(m);
  }

  _Tag? _tag(Shape s) => s.userData as _Tag?;

  void _readEvents() {
    final ev = _world.contactEvents;
    for (final b in ev.begin) {
      final a = _tag(b.shapeA), c = _tag(b.shapeB);
      if ((a == _Tag.char && c == _Tag.mosq) || (a == _Tag.mosq && c == _Tag.char)) _lose(Cause.mosquito);
      if ((a == _Tag.line && c == _Tag.mosq) || (a == _Tag.mosq && c == _Tag.line)) {
        final p = b.points.isNotEmpty ? b.points.first.point : Vector2.zero();
        hits.add(HitEvent(p.x * _s, p.y * _s));
        final mosqShape = a == _Tag.mosq ? b.shapeA : b.shapeB;
        for (final m in _mosq) { if (m.body == mosqShape.body) m.hitAt = time; }
      }
    }
    for (final h in ev.hit) {
      final a = _tag(h.shapeA), c = _tag(h.shapeB);
      if (((a == _Tag.char && c == _Tag.line) || (a == _Tag.line && c == _Tag.char)) && h.approachSpeed > cfg.hardHit) _lose(Cause.golpe);
    }
  }

  void _steer() {
    final vmax = cfg.mosqVmax, sepR = _m(cfg.mosqSep);
    final line = linePoints();
    final cp = _char.position;
    nearest = double.infinity;
    for (final t in _mosq) {
      final b = t.body, pos = b.position;
      final px = pos.x * _s, py = pos.y * _s;
      var d = _flow.dir(px, py);
      if (d == null) {
        var best = double.infinity;
        (double, double)? tgt;
        for (var i = 0; i + 1 < line.length; i++) {
          final r = nearestOnSegment(px, py, line[i].$1, line[i].$2, line[i + 1].$1, line[i + 1].$2);
          if (r.dist < best) { best = r.dist; tgt = (r.x, r.y); }
        }
        if (tgt != null) {
          final l = math.sqrt((tgt.$1 - px) * (tgt.$1 - px) + (tgt.$2 - py) * (tgt.$2 - py));
          final k = l == 0 ? 1.0 : l;
          d = ((tgt.$1 - px) / k, (tgt.$2 - py) / k);
        } else {
          final l = math.sqrt((cp.x * _s - px) * (cp.x * _s - px) + (cp.y * _s - py) * (cp.y * _s - py));
          final k = l == 0 ? 1.0 : l;
          d = ((cp.x * _s - px) / k, (cp.y * _s - py) / k);
        }
      }
      final v = b.linearVelocity, mass = b.mass;
      final k = 4 * mass;
      var fx = (d.$1 * vmax - v.x) * k, fy = (d.$2 * vmax - v.y) * k;
      for (final o in _mosq) {
        if (identical(o, t)) continue;
        final q = o.body.position, dx = pos.x - q.x, dy = pos.y - q.y;
        final dd = math.sqrt(dx * dx + dy * dy);
        if (dd < sepR && dd > 1e-6) {
          final w = (1 - dd / sepR) * mass * 12;
          fx += dx / dd * w; fy += dy / dd * w;
        }
      }
      final ang = _rng.next() * math.pi * 2;
      fx += math.cos(ang) * cfg.mosqNoise * mass;
      fy += math.sin(ang) * cfg.mosqNoise * mass;
      final fl = math.sqrt(fx * fx + fy * fy);
      if (fl > cfg.mosqForce) { fx *= cfg.mosqForce / fl; fy *= cfg.mosqForce / fl; }
      b.applyForce(Vector2(fx, fy));
      final sp = math.sqrt(v.x * v.x + v.y * v.y);
      if (sp > vmax) b.linearVelocity = Vector2(v.x / sp * vmax, v.y / sp * vmax);
      final dc = math.sqrt((pos.x - cp.x) * (pos.x - cp.x) + (pos.y - cp.y) * (pos.y - cp.y)) * _s;
      if (dc < nearest) nearest = dc;
    }
  }

  void _checkRules() {
    final cp = _char.position;
    final x = cp.x * _s, y = cp.y * _s;
    if (y > cfg.worldH + 100) { _lose(Cause.caida); return; }
    for (final h in level.peligros) {
      if (pointInRect(x, y, Rect2(h.x, h.y, h.ancho, h.alto, 0))) { _lose(Cause.peligro); return; }
    }
  }

  // ---- lectura para render (interpolada) ----
  double _lerp(double a, double b, double t) => a + (b - a) * t;

  ({double x, double y}) charPose(double alpha) {
    final p = _char.position;
    return (x: _lerp(_cpx, p.x, alpha) * _s, y: _lerp(_cpy, p.y, alpha) * _s);
  }

  List<(double, double, double, double, double)> obstaclePoses(double alpha) => [
        for (final o in _obst) (_lerp(o.$3, o.$1.position.x, alpha) * _s, _lerp(o.$4, o.$1.position.y, alpha) * _s, o.$1.angle, o.$2.ancho, o.$2.alto),
      ];

  List<(double, double)> lineRender(double alpha) {
    final b = _line;
    if (b == null) return [];
    final p = b.position;
    final x = _lerp(_lpx, p.x, alpha) * _s, y = _lerp(_lpy, p.y, alpha) * _s, a = _lerp(_lpa, b.angle, alpha);
    final c = math.cos(a), s = math.sin(a);
    return [for (final l in _lineLocal) (x + l.x * c - l.y * s, y + l.x * s + l.y * c)];
  }

  List<MosquitoView> mosquitoViews(double alpha) => [
        for (final m in _mosq)
          MosquitoView(
            _lerp(m.px, m.body.position.x, alpha) * _s,
            _lerp(m.py, m.body.position.y, alpha) * _s,
            m.body.linearVelocity.x,
            m.hitAt == null ? 0 : math.max(0, 1 - (time - m.hitAt!) / 0.15),
          ),
      ];

  int get mosquitoCount => _mosq.length;
}
