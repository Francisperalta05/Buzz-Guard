import 'package:flutter/services.dart' show rootBundle;

import '../../engine/models.dart';

abstract class GameRepository {
  Future<Rules> rules();
  Future<Level> level(int id);
}

/// Carga las reglas y niveles compartidos (copiados a assets por `npm run sync:game-assets`).
class AssetGameRepository implements GameRepository {
  Rules? _rules;
  final Map<int, Level> _cache = {};

  @override
  Future<Rules> rules() async => _rules ??= Rules.parse(await rootBundle.loadString('assets/config/rules.json'));

  @override
  Future<Level> level(int id) async => _cache[id] ??= Level.parse(await rootBundle.loadString('assets/levels/nivel_${id.toString().padLeft(2, '0')}.json'));
}
