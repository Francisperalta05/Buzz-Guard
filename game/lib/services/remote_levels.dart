import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../engine/models.dart';

/// Dirección del servidor y clave de la app. Se inyectan al compilar y NUNCA se guardan en el repositorio:
/// `--dart-define=LEVELS_BASE_URL=https://dominio/ruta/api --dart-define=LEVELS_API_KEY=...`
/// Sin ellas la descarga queda desactivada y el juego usa solo los niveles empaquetados.
class LevelsConfig {
  const LevelsConfig({required this.baseUrl, required this.apiKey});
  static const fromEnvironment = LevelsConfig(
    baseUrl: String.fromEnvironment('LEVELS_BASE_URL'),
    apiKey: String.fromEnvironment('LEVELS_API_KEY'),
  );
  final String baseUrl, apiKey;
  bool get enabled => baseUrl.startsWith('https://') && apiKey.isNotEmpty;
  Uri url(String file) =>
      Uri.parse('${baseUrl.endsWith('/') ? baseUrl : '$baseUrl/'}$file');
}

/// Descarga el cuerpo de una URL (lanza si no es 200). Inyectable para pruebas.
typedef Fetch = Future<List<int>> Function(
  Uri url,
  Map<String, String> headers,
);

Future<List<int>> httpFetch(Uri url, Map<String, String> headers) async {
  final client = HttpClient()..connectionTimeout = const Duration(seconds: 8);
  try {
    final req = await client.getUrl(url);
    headers.forEach(req.headers.set);
    final res = await req.close().timeout(const Duration(seconds: 15));
    if (res.statusCode != 200) throw HttpException('HTTP ${res.statusCode}');
    final out = <int>[];
    await for (final chunk in res.timeout(const Duration(seconds: 15))) {
      out.addAll(chunk);
      if (out.length > RemoteLevelsService.maxBytes) {
        throw const HttpException('respuesta demasiado grande');
      }
    }
    return out;
  } finally {
    client.close(force: true);
  }
}

abstract class RemoteStore {
  Future<String?> read();
  Future<void> write(String data);
}

class PrefsRemoteStore implements RemoteStore {
  static const _key = 'neon_worm_remote_levels';
  @override
  Future<String?> read() async =>
      (await SharedPreferences.getInstance()).getString(_key);
  @override
  Future<void> write(String data) async =>
      (await SharedPreferences.getInstance()).setString(_key, data);
}

class RemoteLevel {
  const RemoteLevel({
    required this.id,
    required this.sha,
    required this.json,
    this.names = const {},
    this.ideas = const {},
  });
  final int id;
  final String sha, json;
  final Map<String, String> names, ideas;

  Map<String, dynamic> toJson() => {
    'sha': sha,
    'json': json,
    'names': names,
    'ideas': ideas,
  };
}

/// Niveles descargados de tu servidor: manifest con hash SHA-256 por nivel, validación estricta y caché local.
/// Cualquier fallo (red, formato, hash) se ignora y el juego sigue con la caché o los niveles empaquetados.
class RemoteLevelsService {
  RemoteLevelsService({
    this._config = LevelsConfig.fromEnvironment,
    Fetch? fetch,
    RemoteStore? store,
  }) : _fetch = fetch ?? httpFetch,
       _store = store ?? PrefsRemoteStore();

  static const maxLevels = 200;
  static const maxBytes = 64 * 1024;
  static const cols = 15, rows = 25;
  static final _fileRe = RegExp(r'^nivel_\d{2,3}\.json$');
  static final _shaRe = RegExp(r'^[0-9a-f]{64}$');

  final LevelsConfig _config;
  final Fetch _fetch;
  final RemoteStore _store;
  final Map<int, RemoteLevel> _levels = {};
  Future<bool>? _syncing;

  bool get enabled => _config.enabled;
  Iterable<int> get ids => _levels.keys;
  bool has(int id) => _levels.containsKey(id);
  Level? level(int id) {
    final r = _levels[id];
    if (r == null) return null;
    try {
      return Level.parse(r.json);
    } catch (_) {
      return null;
    }
  }

  String? name(int id, String lang) =>
      _levels[id]?.names[lang] ?? _levels[id]?.names['es'];
  String? idea(int id, String lang) =>
      _levels[id]?.ideas[lang] ?? _levels[id]?.ideas['es'];

  /// Lee la caché local (rápido, sin red).
  Future<void> loadCache() async {
    try {
      final raw = await _store.read();
      if (raw == null || raw.isEmpty) return;
      final j = jsonDecode(raw);
      if (j is! Map || j['v'] != 1 || j['levels'] is! Map) return;
      (j['levels'] as Map).forEach((k, v) {
        final id = int.tryParse('$k');
        if (id == null || id < 1 || id > maxLevels || v is! Map) return;
        final json = v['json'], sha = v['sha'];
        if (json is! String || sha is! String || !_shaRe.hasMatch(sha)) return;
        if (_validLevel(json, id) == null) return;
        _levels[id] = RemoteLevel(
          id: id,
          sha: sha,
          json: json,
          names: _texts(v['names'], 40),
          ideas: _texts(v['ideas'], 160),
        );
      });
    } catch (_) {
      /* caché ilegible: se ignora */
    }
  }

  /// Consulta el servidor y descarga los niveles nuevos o cambiados. Devuelve true si algo cambió.
  Future<bool> sync() =>
      _syncing ??= _sync().whenComplete(() => _syncing = null);

  Future<bool> _sync() async {
    if (!enabled) return false;
    var changed = false;
    try {
      final headers = {
        'X-Game-Key': _config.apiKey,
        'Accept': 'application/json',
      };
      final manifest = jsonDecode(
        utf8.decode(await _fetch(_config.url('manifest.json'), headers)),
      );
      if (manifest is! Map ||
          manifest['version'] is! int ||
          (manifest['version'] as int) < 1 ||
          manifest['levels'] is! List) {
        return false;
      }
      final entries = (manifest['levels'] as List).take(maxLevels);
      for (final e in entries) {
        try {
          if (e is! Map) continue;
          final id = e['id'], file = e['file'], sha = e['sha256'];
          if (id is! int ||
              id < 1 ||
              id > maxLevels ||
              file is! String ||
              !_fileRe.hasMatch(file) ||
              sha is! String ||
              !_shaRe.hasMatch(sha)) {
            continue;
          }
          if (_levels[id]?.sha == sha) continue;
          final bytes = await _fetch(_config.url(file), headers);
          if (bytes.length > maxBytes ||
              sha256.convert(bytes).toString() != sha) {
            continue;
          }
          final json = utf8.decode(bytes);
          if (_validLevel(json, id) == null) continue;
          _levels[id] = RemoteLevel(
            id: id,
            sha: sha,
            json: json,
            names: _texts(e['name'], 40),
            ideas: _texts(e['idea'], 160),
          );
          changed = true;
        } catch (_) {
          /* un nivel malo no impide los demás */
        }
      }
      if (changed) await _persist();
    } catch (_) {
      /* sin red o servidor caído: se sigue con lo que hay */
    }
    return changed;
  }

  Future<void> _persist() async {
    try {
      await _store.write(
        jsonEncode({
          'v': 1,
          'levels': {for (final r in _levels.values) '${r.id}': r.toJson()},
        }),
      );
    } catch (_) {
      /* sin almacenamiento: queda en memoria */
    }
  }

  static Level? _validLevel(String json, int id) {
    try {
      final l = Level.parse(json);
      if (l.id != id ||
          l.mapa.length != rows ||
          l.mapa.any((r) => r.length != cols)) {
        return null;
      }
      if (l.par <= 0 || l.estrellasTres <= 0) return null;
      return l;
    } catch (_) {
      return null;
    }
  }

  static Map<String, String> _texts(Object? raw, int max) {
    if (raw is! Map) return const {};
    return {
      for (final e in raw.entries)
        if ((e.key == 'es' || e.key == 'en') &&
            e.value is String &&
            (e.value as String).trim().isNotEmpty)
          e.key as String: (e.value as String).trim().substring(
            0,
            (e.value as String).trim().length.clamp(0, max),
          ),
    };
  }
}
