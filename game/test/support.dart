import 'dart:io';

import 'package:buzz_guard/core/models.dart';
import 'package:buzz_guard/core/simulation.dart';
import 'package:buzz_guard/core/stroke.dart';
import 'package:buzz_guard/core/utils.dart';
import 'package:buzz_guard/features/levels/level_repository.dart';
import 'package:buzz_guard/features/progress/save_repository.dart';
import 'package:buzz_guard/services/analytics_service.dart';

/// Raíz del repositorio (los tests corren con cwd = game/).
final repoRoot = Directory.current.parent.path;

PhysicsConfig loadPhysics() => PhysicsConfig.parse(File('$repoRoot/shared/physics.json').readAsStringSync());

List<Level> loadLevels() {
  final dir = Directory('$repoRoot/levels');
  final files = dir.listSync().whereType<File>().where((f) => RegExp(r'nivel_\d+\.json$').hasMatch(f.path)).toList()
    ..sort((a, b) => a.path.compareTo(b.path));
  return [for (final f in files) Level.parse(f.readAsStringSync())];
}

class Outcome {
  Outcome(this.result, this.cause, this.time, this.used);
  final Result? result;
  final Cause? cause;
  final double time, used;
  @override
  String toString() => '$result/$cause/${time.toStringAsFixed(1)}';
}

/// Ejecuta un nivel completo sin UI. [trazo] null = no dibujar.
Outcome runLevel(Level level, PhysicsConfig cfg, List<Pt>? trazo, {double dx = 0, double dy = 0}) {
  final sim = Simulation(level, cfg);
  var used = 0.0;
  try {
    if (trazo == null) {
      sim.launch([]);
    } else {
      final s = Stroke(level, cfg);
      for (final p in densify([for (final q in trazo) Pt(q.x + dx, q.y + dy)])) { s.add(p); }
      if (s.used < cfg.minLength) return Outcome(null, null, 0, 0);
      used = s.used;
      sim.launch(simplifyStroke(s.points, cfg.rdpTolerance, cfg.maxSegments));
    }
    final maxSteps = ((level.duracion + 2) / cfg.dt).ceil();
    for (var i = 0; i < maxSteps && sim.result == null; i++) { sim.step(); }
    return Outcome(sim.result, sim.cause, sim.time, used);
  } finally {
    sim.dispose();
  }
}

class MemoryStorage implements SaveStorage {
  MemoryStorage([this.value]);
  String? value;
  bool failReads = false, failWrites = false;
  @override
  Future<String?> read() async {
    if (failReads) throw StateError('lectura');
    return value;
  }

  @override
  Future<void> write(String data) async {
    if (failWrites) throw StateError('escritura');
    value = data;
  }
}

class FileLevelRepository implements LevelRepository {
  FileLevelRepository() : _cfg = loadPhysics(), _levels = loadLevels();
  final PhysicsConfig _cfg;
  final List<Level> _levels;
  @override
  Future<PhysicsConfig> physics() async => _cfg;
  @override
  Future<Level> level(int id) async => _levels[id - 1];
}

class RecordingAnalytics implements AnalyticsService {
  final events = <String>[];
  final params = <Map<String, Object?>>[];
  @override
  void log(String event, [Map<String, Object?> p = const {}]) {
    events.add(event);
    params.add(p);
  }
}
