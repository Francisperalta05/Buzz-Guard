import 'package:flutter/foundation.dart' show ValueListenable, ValueNotifier;
import 'package:flutter/services.dart' show rootBundle;

import '../../engine/models.dart';
import '../../services/remote_levels.dart';
import '../progress/save_data.dart';

abstract class GameRepository {
  Future<Rules> rules();
  Future<Level> level(int id);

  /// Niveles jugables: los empaquetados (1..20) más los descargados contiguos.
  ValueListenable<int> get levelCount => _fixedCount;
  static final ValueNotifier<int> _fixedCount = ValueNotifier(bundledLevels);

  /// Nombre e idea de un nivel descargado (null si el nivel es de los empaquetados).
  String? remoteName(int id, String lang) => null;
  String? remoteIdea(int id, String lang) => null;

  /// Carga la caché local de niveles descargados (rápido, sin red).
  Future<void> init() async {}

  /// Consulta el servidor en segundo plano. Nunca lanza.
  Future<void> syncRemote() async {}
}

/// Carga las reglas y niveles compartidos (copiados a assets por `npm run sync:game-assets`)
/// y, si hay servidor configurado, los niveles descargados.
class AssetGameRepository implements GameRepository {
  AssetGameRepository({RemoteLevelsService? remote})
    : _remote = remote ?? RemoteLevelsService();

  final RemoteLevelsService _remote;
  Rules? _rules;
  final Map<int, Level> _cache = {};
  final ValueNotifier<int> _count = ValueNotifier(bundledLevels);

  @override
  ValueListenable<int> get levelCount => _count;

  @override
  Future<Rules> rules() async => _rules ??= Rules.parse(
    await rootBundle.loadString('assets/config/rules.json'),
  );

  @override
  Future<Level> level(int id) async => _cache[id] ??=
      _remote.level(id) ??
      Level.parse(
        await rootBundle.loadString(
          'assets/levels/nivel_${id.toString().padLeft(2, '0')}.json',
        ),
      );

  @override
  String? remoteName(int id, String lang) => _remote.name(id, lang);
  @override
  String? remoteIdea(int id, String lang) => _remote.idea(id, lang);

  @override
  Future<void> init() async {
    await _remote.loadCache();
    _recount();
  }

  @override
  Future<void> syncRemote() async {
    if (await _remote.sync()) {
      _cache.clear();
      _recount();
    }
  }

  void _recount() {
    var n = bundledLevels;
    while (_remote.has(n + 1)) {
      n++;
    }
    _count.value = n;
  }
}
