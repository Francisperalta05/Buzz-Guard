import 'dart:convert';

enum Dir { n, e, s, w }

const _dirChars = {'N': Dir.n, 'E': Dir.e, 'S': Dir.s, 'W': Dir.w};

Dir dirFrom(String c) => _dirChars[c]!;
String dirChar(Dir d) => d.name.toUpperCase();

Dir opposite(Dir d) => switch (d) { Dir.n => Dir.s, Dir.s => Dir.n, Dir.e => Dir.w, Dir.w => Dir.e };

(int, int) dirVec(Dir d) => switch (d) { Dir.n => (0, -1), Dir.s => (0, 1), Dir.e => (1, 0), Dir.w => (-1, 0) };

enum FoodKind { normal, dorada, veneno, escudo, iman, lento }

FoodKind foodKindFrom(String s) => FoodKind.values.firstWhere((k) => k.name == s);

class Cell {
  const Cell(this.x, this.y);
  final int x, y;
  @override
  bool operator ==(Object other) => other is Cell && other.x == x && other.y == y;
  @override
  int get hashCode => Object.hash(x, y);
  @override
  String toString() => '($x,$y)';
}

class Food {
  Food(this.x, this.y, this.kind, this.ttl);
  int x, y, ttl;
  final FoodKind kind;
}

class Rules {
  Rules(Map<String, dynamic> j)
      : cols = j['cols'] as int,
        rows = j['rows'] as int,
        largoInicial = j['largoInicial'] as int,
        inicioX = j['inicio']['x'] as int,
        inicioY = j['inicio']['y'] as int,
        inicioDir = dirFrom(j['inicio']['dir'] as String),
        intervaloBaseMs = j['intervaloBaseMs'] as int,
        intervaloMinMs = j['intervaloMinMs'] as int,
        aceleraCada = j['aceleraCada'] as int,
        aceleraMs = j['aceleraMs'] as int,
        factorLento = (j['factorLento'] as num).toDouble(),
        ticksLento = j['ticksLento'] as int,
        ticksIman = j['ticksIman'] as int,
        radioIman = j['radioIman'] as int,
        ventanaCombo = j['ventanaCombo'] as int,
        comboMax = j['comboMax'] as int,
        puntosComida = j['puntosComida'] as int,
        crecerComida = j['crecerComida'] as int,
        puntosDorada = j['puntosDorada'] as int,
        crecerDorada = j['crecerDorada'] as int,
        ttlDorada = j['ttlDorada'] as int,
        ttlPoder = j['ttlPoder'] as int,
        ttlVeneno = j['ttlVeneno'] as int,
        venenoEncoge = j['veneno']['encoge'] as int,
        venenoPuntos = j['veneno']['puntos'] as int,
        venenoMax = j['veneno']['maxActivos'] as int,
        colaEntradas = j['colaEntradas'] as int,
        dorada = (j['dorada'] as num).toDouble(),
        poder = (j['poder'] as num).toDouble();

  final int cols, rows, largoInicial, inicioX, inicioY, intervaloBaseMs, intervaloMinMs, aceleraCada, aceleraMs, ticksLento, ticksIman, radioIman;
  final int ventanaCombo, comboMax, puntosComida, crecerComida, puntosDorada, crecerDorada, ttlDorada, ttlPoder, ttlVeneno, venenoEncoge, venenoPuntos, venenoMax, colaEntradas;
  final Dir inicioDir;
  final double factorLento, dorada, poder;

  static Rules parse(String source) => Rules(jsonDecode(source) as Map<String, dynamic>);
}

class MoverDef {
  MoverDef(this.ruta, this.periodo, this.modo);
  final List<Cell> ruta;
  final int periodo;
  final String modo; // bucle | vaiven
}

class Goal {
  const Goal(this.tipo, this.n);
  final String tipo; // comer | longitud | puntos | sobrevivir
  final int n;
}

class Level {
  Level({
    required this.id, required this.mapa, required this.meta, required this.moviles, required this.estrellasPor,
    required this.estrellasTres, required this.estrellasDos, required this.par, required this.semilla,
    this.inicio, this.wrap = false, this.intervaloBaseMs, this.intervaloMinMs, this.aceleraCada, this.aceleraMs,
    this.comidas = 1, this.dorada, this.poder, this.poderes = const [], this.veneno = 0, this.ventanaCombo, this.limiteTicks = 0,
  });

  final int id, par, semilla, estrellasTres, estrellasDos, comidas, limiteTicks;
  final List<String> mapa;
  final ({int x, int y, Dir dir})? inicio;
  final Goal meta;
  final List<MoverDef> moviles;
  final String estrellasPor; // ticks | puntos
  final bool wrap;
  final int? intervaloBaseMs, intervaloMinMs, aceleraCada, aceleraMs, ventanaCombo;
  final double? dorada, poder;
  final double veneno;
  final List<FoodKind> poderes;

  factory Level.fromJson(Map<String, dynamic> j) {
    final o = j['opciones'] as Map<String, dynamic>;
    final ini = j['inicio'] as Map<String, dynamic>?;
    final est = j['estrellas'] as Map<String, dynamic>;
    return Level(
      id: j['id'] as int,
      mapa: List<String>.from(j['mapa'] as List),
      meta: Goal(j['meta']['tipo'] as String, j['meta']['n'] as int),
      moviles: [
        for (final m in j['moviles'] as List)
          MoverDef([for (final p in m['ruta'] as List) Cell(p[0] as int, p[1] as int)], m['periodo'] as int, m['modo'] as String),
      ],
      estrellasPor: est['por'] as String,
      estrellasTres: est['tres'] as int,
      estrellasDos: est['dos'] as int,
      par: j['par'] as int,
      semilla: j['semilla'] as int,
      inicio: ini == null ? null : (x: ini['x'] as int, y: ini['y'] as int, dir: dirFrom(ini['dir'] as String)),
      wrap: (o['wrap'] as bool?) ?? false,
      intervaloBaseMs: o['intervaloBaseMs'] as int?,
      intervaloMinMs: o['intervaloMinMs'] as int?,
      aceleraCada: o['aceleraCada'] as int?,
      aceleraMs: o['aceleraMs'] as int?,
      comidas: (o['comidas'] as int?) ?? 1,
      dorada: (o['dorada'] as num?)?.toDouble(),
      poder: (o['poder'] as num?)?.toDouble(),
      poderes: [for (final p in (o['poderes'] as List?) ?? const []) foodKindFrom(p as String)],
      veneno: ((o['veneno'] as num?) ?? 0).toDouble(),
      ventanaCombo: o['ventanaCombo'] as int?,
      limiteTicks: (o['limiteTicks'] as int?) ?? 0,
    );
  }

  static Level parse(String source) => Level.fromJson(jsonDecode(source) as Map<String, dynamic>);

  /// Modo sin fin (Clásico / Sin bordes): mapa vacío, sin meta alcanzable y con todos los extras.
  factory Level.endless({required bool wrap, required int seed}) => Level(
        id: 0,
        mapa: List.filled(25, '.' * 15),
        meta: const Goal('sobrevivir', 1 << 30),
        moviles: const [],
        estrellasPor: 'puntos', estrellasTres: 1, estrellasDos: 1, par: 0, semilla: seed,
        wrap: wrap, intervaloBaseMs: 170, aceleraCada: 3, aceleraMs: 5, comidas: 1,
        dorada: 0.1, poder: 0.15, poderes: const [FoodKind.escudo, FoodKind.iman, FoodKind.lento], veneno: 0.12,
      );
}

enum Status { jugando, ganado, muerto }

sealed class GameEvent {
  const GameEvent();
}

class EatEvent extends GameEvent {
  const EatEvent(this.x, this.y, this.points, this.combo, this.golden);
  final int x, y, points, combo;
  final bool golden;
}

class PoisonEvent extends GameEvent {
  const PoisonEvent(this.x, this.y, this.points);
  final int x, y, points;
}

class PowerEvent extends GameEvent {
  const PowerEvent(this.x, this.y, this.kind);
  final int x, y;
  final FoodKind kind;
}

class ShieldEvent extends GameEvent {
  const ShieldEvent(this.x, this.y);
  final int x, y;
}

class PortalEvent extends GameEvent {
  const PortalEvent(this.x, this.y);
  final int x, y;
}

class DieEvent extends GameEvent {
  const DieEvent(this.cause);
  final String cause; // muro | cuerpo | movil | tiempo
}

class WinEvent extends GameEvent {
  const WinEvent();
}
