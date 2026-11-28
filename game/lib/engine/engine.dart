import 'models.dart';

/// Expande una ruta por waypoints a las celdas que recorre el móvil.
List<Cell> expandPath(MoverDef m) {
  final pts = m.ruta;
  final cells = <Cell>[pts.first];
  void walk(Cell a, Cell b) {
    final dx = (b.x - a.x).sign, dy = (b.y - a.y).sign;
    var x = a.x, y = a.y;
    while (x != b.x || y != b.y) {
      x += dx; y += dy;
      cells.add(Cell(x, y));
    }
  }

  for (var i = 1; i < pts.length; i++) { walk(pts[i - 1], pts[i]); }
  if (m.modo == 'bucle') {
    walk(pts.last, pts.first);
    cells.removeLast();
    return cells;
  }
  for (var i = cells.length - 2; i >= 1; i--) { cells.add(cells[i]); }
  return cells;
}

/// Motor determinista del gusano. Idéntico al de TypeScript (se comprueba con replays).
class Engine {
  Engine(this.rules, this.level)
      : cols = rules.cols,
        rows = rules.rows,
        wrap = level.wrap,
        walls = List<bool>.filled(rules.cols * rules.rows, false),
        intervaloBase = level.intervaloBaseMs ?? rules.intervaloBaseMs,
        intervaloMin = level.intervaloMinMs ?? rules.intervaloMinMs,
        aceleraCada = level.aceleraCada ?? rules.aceleraCada,
        aceleraMs = level.aceleraMs ?? rules.aceleraMs,
        pDorada = level.dorada ?? rules.dorada,
        pPoder = level.poder ?? rules.poder,
        ventanaCombo = level.ventanaCombo ?? rules.ventanaCombo,
        dir = level.inicio?.dir ?? rules.inicioDir {
    final letters = <String, List<Cell>>{};
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        final c = level.mapa[y][x];
        if (c == '#') {
          walls[y * cols + x] = true;
        } else if (c.codeUnitAt(0) >= 97 && c.codeUnitAt(0) <= 122) {
          (letters[c] ??= []).add(Cell(x, y));
        }
      }
    }
    for (final cells in letters.values) {
      if (cells.length != 2) throw StateError('portal sin pareja');
      portals[idx(cells[0])] = cells[1];
      portals[idx(cells[1])] = cells[0];
    }
    paths = [for (final m in level.moviles) expandPath(m)];
    periods = [for (final m in level.moviles) m.periodo];
    final sx = level.inicio?.x ?? rules.inicioX, sy = level.inicio?.y ?? rules.inicioY;
    final (bx, by) = dirVec(opposite(dir));
    for (var i = 0; i < rules.largoInicial; i++) { snake.add(Cell(sx + bx * i, sy + by * i)); }
    rngA = level.semilla & 0xFFFFFFFF;
    _fill();
  }

  final Rules rules;
  final Level level;
  final int cols, rows, intervaloBase, intervaloMin, aceleraCada, aceleraMs, ventanaCombo;
  final bool wrap;
  final double pDorada, pPoder;
  final List<bool> walls;
  final Map<int, Cell> portals = {};
  late final List<List<Cell>> paths;
  late final List<int> periods;

  int tickCount = 0;
  Status status = Status.jugando;
  Dir dir;
  List<Dir> queue = [];
  List<Cell> snake = [];
  int grow = 0;
  List<Food> foods = [];
  int score = 0, combo = 1, lastEat = -1000000000, eaten = 0, shield = 0, magnet = 0, slow = 0;
  int rngA = 0;

  int idx(Cell c) => c.y * cols + c.x;
  Cell get head => snake.first;
  int get length => snake.length;

  double _rnd() {
    rngA = (rngA + 0x6d2b79f5) & 0xFFFFFFFF;
    var t = rngA;
    t = _imul(t ^ (t >> 15), t | 1);
    t ^= (t + _imul(t ^ (t >> 7), t | 61)) & 0xFFFFFFFF;
    return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296;
  }

  static int _imul(int a, int b) => ((a & 0xFFFFFFFF) * (b & 0xFFFFFFFF)) & 0xFFFFFFFF;

  Cell moverAt(int i, int t) {
    final p = paths[i];
    return p[(t ~/ periods[i]) % p.length];
  }

  bool isWall(Cell c) => walls[idx(c)];

  bool queueDir(Dir d) {
    final last = queue.isNotEmpty ? queue.last : dir;
    if (d == last || d == opposite(last)) return false;
    if (queue.length >= rules.colaEntradas) return false;
    queue.add(d);
    return true;
  }

  int intervalMs() {
    final base = [intervaloMin, intervaloBase - (eaten ~/ aceleraCada) * aceleraMs].reduce((a, b) => a > b ? a : b);
    return (slow > 0 ? base * rules.factorLento : base.toDouble()).round();
  }

  bool _occupied(Cell c) {
    if (isWall(c) || portals.containsKey(idx(c))) return true;
    for (final s in snake) { if (s.x == c.x && s.y == c.y) return true; }
    for (final f in foods) { if (f.x == c.x && f.y == c.y) return true; }
    for (var m = 0; m < paths.length; m++) {
      for (final dt in [0, 1, 2]) {
        final p = moverAt(m, tickCount + dt);
        if (p.x == c.x && p.y == c.y) return true;
      }
    }
    return false;
  }

  bool _spawn(FoodKind kind, int ttl) {
    final free = <Cell>[];
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        final c = Cell(x, y);
        if (!_occupied(c)) free.add(c);
      }
    }
    if (free.isEmpty) return false;
    final c = free[(_rnd() * free.length).floor()];
    foods.add(Food(c.x, c.y, kind, ttl));
    return true;
  }

  int _count(bool Function(Food) pred) => foods.where(pred).length;

  void _fill() {
    while (_count((f) => f.kind == FoodKind.normal) < level.comidas) {
      if (!_spawn(FoodKind.normal, 0)) break;
    }
  }

  bool _isPower(Food f) => f.kind == FoodKind.escudo || f.kind == FoodKind.iman || f.kind == FoodKind.lento;

  void _afterEatRolls() {
    if (pDorada > 0 && _count((f) => f.kind == FoodKind.dorada) == 0 && _rnd() < pDorada) _spawn(FoodKind.dorada, rules.ttlDorada);
    if (level.poderes.isNotEmpty && _count(_isPower) == 0 && _rnd() < pPoder) {
      final kind = level.poderes[(_rnd() * level.poderes.length).floor()];
      _spawn(kind, rules.ttlPoder);
    }
    if (level.veneno > 0 && _count((f) => f.kind == FoodKind.veneno) < rules.venenoMax && _rnd() < level.veneno) _spawn(FoodKind.veneno, rules.ttlVeneno);
  }

  List<GameEvent> tick() {
    final ev = <GameEvent>[];
    if (status != Status.jugando) return ev;
    final t = tickCount;
    if (queue.isNotEmpty) dir = queue.removeAt(0);
    final (vx, vy) = dirVec(dir);
    final h = head;
    var nx = h.x + vx, ny = h.y + vy;
    String? collision;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) {
      if (wrap) {
        nx = (nx + cols) % cols;
        ny = (ny + rows) % rows;
      } else {
        collision = 'muro';
      }
    }
    var target = Cell(nx, ny);
    var teleported = false;
    if (collision == null) {
      final p = portals[idx(target)];
      if (p != null) { target = p; teleported = true; }
    }
    if (collision == null) {
      if (isWall(target)) {
        collision = 'muro';
      } else {
        for (var m = 0; m < paths.length; m++) {
          final nxt = moverAt(m, t + 1), cur = moverAt(m, t);
          if (nxt.x == target.x && nxt.y == target.y) { collision = 'movil'; break; }
          if (cur.x == target.x && cur.y == target.y && nxt.x == h.x && nxt.y == h.y) { collision = 'movil'; break; }
        }
        if (collision == null) {
          final len = grow > 0 ? snake.length : snake.length - 1;
          for (var i = 0; i < len; i++) {
            if (snake[i].x == target.x && snake[i].y == target.y) { collision = 'cuerpo'; break; }
          }
        }
      }
    }
    if (collision != null) {
      if (shield > 0) {
        shield--;
        ev.add(ShieldEvent(target.x, target.y));
      } else {
        status = Status.muerto;
        ev.add(DieEvent(collision));
        return ev;
      }
    }
    snake.insert(0, target);
    if (grow > 0) { grow--; } else { snake.removeLast(); }
    tickCount = t + 1;
    if (teleported) ev.add(PortalEvent(target.x, target.y));

    final fi = foods.indexWhere((f) => f.x == target.x && f.y == target.y);
    if (fi >= 0) {
      final f = foods.removeAt(fi);
      if (f.kind == FoodKind.normal || f.kind == FoodKind.dorada) {
        final golden = f.kind == FoodKind.dorada;
        combo = tickCount - lastEat <= ventanaCombo ? (combo + 1 < rules.comboMax ? combo + 1 : rules.comboMax) : 1;
        lastEat = tickCount;
        final pts = (golden ? rules.puntosDorada : rules.puntosComida) * combo;
        score += pts;
        grow += golden ? rules.crecerDorada : rules.crecerComida;
        eaten++;
        ev.add(EatEvent(f.x, f.y, pts, combo, golden));
        _afterEatRolls();
      } else if (f.kind == FoodKind.veneno) {
        final keep = snake.length - rules.venenoEncoge > 2 ? snake.length - rules.venenoEncoge : 2;
        snake = snake.sublist(0, keep);
        grow = 0;
        score = score + rules.venenoPuntos > 0 ? score + rules.venenoPuntos : 0;
        combo = 1;
        ev.add(PoisonEvent(f.x, f.y, rules.venenoPuntos));
      } else {
        if (f.kind == FoodKind.escudo) {
          shield = 1;
        } else if (f.kind == FoodKind.iman) {
          magnet = rules.ticksIman;
        } else {
          slow = rules.ticksLento;
        }
        ev.add(PowerEvent(f.x, f.y, f.kind));
      }
    }
    if (tickCount - lastEat > ventanaCombo) combo = 1;

    if (magnet > 0) {
      for (final f in foods) {
        if (f.kind != FoodKind.normal && f.kind != FoodKind.dorada) continue;
        final dx = head.x - f.x, dy = head.y - f.y;
        if (dx.abs() + dy.abs() > rules.radioIman || (dx == 0 && dy == 0)) continue;
        final step = dx.abs() >= dy.abs() ? Cell(f.x + dx.sign, f.y) : Cell(f.x, f.y + dy.sign);
        if (!isWall(step) && !portals.containsKey(idx(step)) && !foods.any((o) => !identical(o, f) && o.x == step.x && o.y == step.y)) {
          f.x = step.x;
          f.y = step.y;
        }
      }
      magnet--;
    }
    if (slow > 0) slow--;
    foods = foods.where((f) {
      if (f.kind == FoodKind.normal) return true;
      f.ttl--;
      return f.ttl > 0;
    }).toList();
    _fill();

    final m = level.meta;
    final won = switch (m.tipo) {
      'comer' => eaten >= m.n,
      'longitud' => snake.length >= m.n,
      'puntos' => score >= m.n,
      _ => tickCount >= m.n,
    };
    if (won) {
      status = Status.ganado;
      ev.add(const WinEvent());
    } else if (level.limiteTicks > 0 && tickCount >= level.limiteTicks) {
      status = Status.muerto;
      ev.add(const DieEvent('tiempo'));
    }
    return ev;
  }

  int stars() {
    final v = level.estrellasPor == 'ticks' ? tickCount : score;
    if (level.estrellasPor == 'ticks') return v <= level.estrellasTres ? 3 : (v <= level.estrellasDos ? 2 : 1);
    return v >= level.estrellasTres ? 3 : (v >= level.estrellasDos ? 2 : 1);
  }

  /// Hash FNV-1a de 32 bits del estado (igual que en TypeScript).
  int hash() {
    var h = 0x811c9dc5;
    void mix(int n) {
      for (final shift in [0, 8, 16]) {
        h ^= (n >> shift) & 0xff;
        h = (h * 0x01000193) & 0xFFFFFFFF;
      }
    }

    mix(tickCount); mix(score); mix(combo); mix(eaten); mix(shield); mix(magnet); mix(slow);
    mix(status == Status.jugando ? 0 : (status == Status.ganado ? 1 : 2));
    mix(dir.index); mix(grow);
    for (final c in snake) { mix(c.x); mix(c.y); }
    for (final f in foods) { mix(f.kind.index); mix(f.x); mix(f.y); mix(f.ttl); }
    return h & 0xFFFFFFFF;
  }
}
