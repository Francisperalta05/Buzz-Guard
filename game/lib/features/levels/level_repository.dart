import 'package:flutter/services.dart' show rootBundle;

import '../../core/models.dart';

abstract class LevelRepository {
  Future<PhysicsConfig> physics();
  Future<Level> level(int id);
}

/// Carga los JSON compartidos (copiados a assets por `npm run sync:game-assets`).
class AssetLevelRepository implements LevelRepository {
  PhysicsConfig? _cfg;
  final Map<int, Level> _cache = {};

  @override
  Future<PhysicsConfig> physics() async => _cfg ??= PhysicsConfig.parse(await rootBundle.loadString('assets/config/physics.json'));

  @override
  Future<Level> level(int id) async {
    final hit = _cache[id];
    if (hit != null) return hit;
    final l = Level.parse(await rootBundle.loadString('assets/levels/nivel_${id.toString().padLeft(2, '0')}.json'));
    return _cache[id] = l;
  }
}
