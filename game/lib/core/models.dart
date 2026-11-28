import 'dart:convert';

class Pt {
  const Pt(this.x, this.y);
  final double x, y;
}

class Nest {
  const Nest(this.x, this.y, this.cantidad, this.intervalo, this.retraso);
  final double x, y, intervalo, retraso;
  final int cantidad;
}

class Obstacle {
  const Obstacle({required this.tipo, required this.x, required this.y, required this.ancho, required this.alto, required this.angulo, this.movil});
  final String tipo;
  final double x, y, ancho, alto, angulo;
  final Mover? movil;
}

class Mover {
  const Mover(this.eje, this.amplitud, this.periodo, this.fase);
  final String eje;
  final double amplitud, periodo, fase;
}

class Hazard {
  const Hazard(this.tipo, this.x, this.y, this.ancho, this.alto);
  final String tipo;
  final double x, y, ancho, alto;
}

class Level {
  Level({
    required this.id, required this.version, required this.duracion, required this.tinta, required this.px, required this.py,
    required this.pw, required this.ph, required this.criaderos, required this.obstaculos, required this.peligros,
    required this.tres, required this.dos, required this.trazoSolucion, required this.pista, this.idea = '',
  });

  final int id, version;
  final double duracion, tinta, px, py, pw, ph, tres, dos;
  final List<Nest> criaderos;
  final List<Obstacle> obstaculos;
  final List<Hazard> peligros;
  final List<Pt> trazoSolucion;
  final String pista, idea;

  static double _d(Object? v) => (v as num).toDouble();

  factory Level.fromJson(Map<String, dynamic> j) {
    final p = j['personaje'] as Map<String, dynamic>;
    final u = j['umbralesEstrellas'] as Map<String, dynamic>;
    return Level(
      id: j['id'] as int,
      version: j['version'] as int,
      idea: (j['idea'] as String?) ?? '',
      duracion: _d(j['duracion']),
      tinta: _d(j['tinta']),
      px: _d(p['x']), py: _d(p['y']), pw: _d(p['ancho'] ?? 120), ph: _d(p['alto'] ?? 70),
      criaderos: [for (final c in j['criaderos'] as List) Nest(_d(c['x']), _d(c['y']), c['cantidad'] as int, _d(c['intervalo']), _d(c['retraso'] ?? 0))],
      obstaculos: [
        for (final o in j['obstaculos'] as List)
          Obstacle(
            tipo: o['tipo'] as String, x: _d(o['x']), y: _d(o['y']), ancho: _d(o['ancho']), alto: _d(o['alto']), angulo: _d(o['angulo'] ?? 0),
            movil: o['movil'] == null ? null : Mover(o['movil']['eje'] as String, _d(o['movil']['amplitud']), _d(o['movil']['periodo']), _d(o['movil']['fase'] ?? 0)),
          ),
      ],
      peligros: [for (final h in j['peligros'] as List) Hazard(h['tipo'] as String, _d(h['x']), _d(h['y']), _d(h['ancho']), _d(h['alto']))],
      tres: _d(u['tres']), dos: _d(u['dos']),
      trazoSolucion: [for (final p in j['trazoSolucion'] as List) Pt(_d(p[0]), _d(p[1]))],
      pista: j['pista'] as String,
    );
  }

  static Level parse(String source) => Level.fromJson(jsonDecode(source) as Map<String, dynamic>);
}

class PhysicsConfig {
  PhysicsConfig(Map<String, dynamic> j)
      : worldW = _n(j['mundo']['ancho']), worldH = _n(j['mundo']['alto']), pxPerM = _n(j['mundo']['pxPorMetro']),
        dt = _n(j['paso']['dt']), maxStepsPerFrame = (j['paso']['maxPasosPorFrame'] as num).toInt(), substeps = (j['paso']['subpasosMosquito'] as num).toInt(),
        gravity = _n(j['gravedad']),
        lineW = _n(j['linea']['ancho']), lineDensity = _n(j['linea']['densidad']), lineFriction = _n(j['linea']['friccion']),
        lineRestitution = _n(j['linea']['restitucion']), maxSegments = (j['linea']['maxSegmentos'] as num).toInt(),
        rdpTolerance = _n(j['linea']['toleranciaRDP']), minLength = _n(j['linea']['longitudMinima']),
        mosqRadius = _n(j['mosquito']['radio']), mosqVmax = _n(j['mosquito']['velocidadMax']), mosqForce = _n(j['mosquito']['fuerzaMax']),
        mosqSep = _n(j['mosquito']['separacion']), mosqNoise = _n(j['mosquito']['ruido']), seed = (j['mosquito']['semilla'] as num).toInt(),
        spawnDelay = _n(j['mosquito']['retrasoInicial']),
        cell = _n(j['flujo']['celda']), flowMs = _n(j['flujo']['recalculoMs']),
        hardHit = _n(j['personaje']['golpeFuerte']), nestRadius = _n(j['criadero']['radio']);

  static double _n(Object? v) => (v as num).toDouble();
  final double worldW, worldH, pxPerM, dt, gravity, lineW, lineDensity, lineFriction, lineRestitution, rdpTolerance, minLength;
  final double mosqRadius, mosqVmax, mosqForce, mosqSep, mosqNoise, spawnDelay, cell, flowMs, hardHit, nestRadius;
  final int maxStepsPerFrame, substeps, maxSegments, seed;

  static PhysicsConfig parse(String source) => PhysicsConfig(jsonDecode(source) as Map<String, dynamic>);
}
