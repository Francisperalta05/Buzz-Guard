import 'dart:convert';
import 'dart:io';

import 'package:neon_worm/engine/models.dart';
import 'package:neon_worm/features/game/game_repository.dart';
import 'package:neon_worm/features/progress/save_repository.dart';
import 'package:neon_worm/services/analytics_service.dart';

/// Raíz del repositorio (los tests corren con cwd = game/).
final repoRoot = Directory.current.parent.path;

Rules loadRules() => Rules.parse(File('$repoRoot/shared/rules.json').readAsStringSync());

List<Level> loadLevels() {
  final files = Directory('$repoRoot/levels').listSync().whereType<File>().where((f) => RegExp(r'nivel_\d+\.json$').hasMatch(f.path)).toList()
    ..sort((a, b) => a.path.compareTo(b.path));
  return [for (final f in files) Level.parse(f.readAsStringSync())];
}

Map<String, dynamic> loadReplay(int id) => jsonDecode(File('$repoRoot/shared/replays/nivel_${id.toString().padLeft(2, '0')}.json').readAsStringSync()) as Map<String, dynamic>;

List<String> emptyMap() => List.filled(25, '.' * 15);

List<String> mapWith(List<(int, int, String)> cells) {
  final m = [for (final r in emptyMap()) r.split('')];
  for (final (x, y, c) in cells) { m[y][x] = c; }
  return [for (final r in m) r.join()];
}

Level mk({List<String>? mapa, Goal? meta, bool wrap = false, double dorada = 0, double poder = 0, double veneno = 0, int comidas = 1, int limite = 0, List<FoodKind> poderes = const [], List<MoverDef> moviles = const [], int semilla = 7}) => Level(
      id: 1, mapa: mapa ?? emptyMap(), meta: meta ?? const Goal('comer', 999), moviles: moviles, estrellasPor: 'ticks', estrellasTres: 50, estrellasDos: 100, par: 50, semilla: semilla,
      wrap: wrap, dorada: dorada, poder: poder, veneno: veneno, comidas: comidas, limiteTicks: limite, poderes: poderes,
    );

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

class FileGameRepository implements GameRepository {
  FileGameRepository() : _rules = loadRules(), _levels = loadLevels();
  final Rules _rules;
  final List<Level> _levels;
  @override
  Future<Rules> rules() async => _rules;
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
