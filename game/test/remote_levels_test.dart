import 'dart:convert';
import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:neon_worm/features/game/game_repository.dart';
import 'package:neon_worm/features/progress/progress_bloc.dart';
import 'package:neon_worm/features/progress/save_data.dart';
import 'package:neon_worm/features/progress/save_repository.dart';
import 'package:neon_worm/services/remote_levels.dart';

import 'support.dart';

class MemStore implements RemoteStore {
  String? value;
  @override
  Future<String?> read() async => value;
  @override
  Future<void> write(String data) async => value = data;
}

const _cfg = LevelsConfig(baseUrl: 'https://ejemplo.test/ruta/api', apiKey: 'clave-de-prueba');

/// Nivel 21 de prueba construido a partir del nivel 1 (mismo mapa válido).
String level21({int id = 21, int? rows}) {
  final j = jsonDecode(File('$repoRoot/levels/nivel_01.json').readAsStringSync()) as Map<String, dynamic>;
  j['id'] = id;
  if (rows != null) j['mapa'] = (j['mapa'] as List).take(rows).toList();
  return jsonEncode(j);
}

String shaOf(String s) => sha256.convert(utf8.encode(s)).toString();

class FakeServer {
  FakeServer(this.files);
  final Map<String, String> files; // ruta → contenido
  final calls = <String>[];
  final keys = <String?>[];
  bool down = false;

  Future<List<int>> fetch(Uri url, Map<String, String> headers) async {
    calls.add(url.path);
    keys.add(headers['X-Game-Key']);
    if (down) throw const SocketException('sin red');
    final name = url.pathSegments.last;
    final body = files[name];
    if (body == null) throw const HttpException('HTTP 404');
    return utf8.encode(body);
  }
}

String manifest(List<Map<String, Object?>> levels) => jsonEncode({'version': 1, 'levels': levels});

void main() {
  group('RemoteLevelsService', () {
    test('descarga niveles nuevos, verifica el hash y los guarda en caché', () async {
      final lv = level21();
      final srv = FakeServer({
        'manifest.json': manifest([
          {'id': 21, 'file': 'nivel_21.json', 'sha256': shaOf(lv), 'name': {'es': 'Nivel remoto', 'en': 'Remote level'}, 'idea': {'es': 'Una idea'}},
        ]),
        'nivel_21.json': lv,
      });
      final store = MemStore();
      final svc = RemoteLevelsService(config: _cfg, fetch: srv.fetch, store: store);
      expect(await svc.sync(), isTrue);
      expect(svc.has(21), isTrue);
      expect(svc.level(21)!.id, 21);
      expect(svc.name(21, 'en'), 'Remote level');
      expect(svc.name(21, 'es'), 'Nivel remoto');
      expect(svc.idea(21, 'en'), 'Una idea'); // sin traducción cae al español
      expect(srv.keys.every((k) => k == 'clave-de-prueba'), isTrue, reason: 'cada petición lleva la clave de la app');

      // Otra instancia lee la caché sin red.
      final offline = RemoteLevelsService(config: _cfg, fetch: (_, _) async => throw const SocketException('x'), store: store);
      await offline.loadCache();
      expect(offline.has(21), isTrue);
      expect(offline.level(21)!.id, 21);
    });

    test('el servidor también puede servir los niveles empaquetados (1-20)', () async {
      final lv = level21(id: 1);
      final srv = FakeServer({
        'manifest.json': manifest([{'id': 1, 'file': 'nivel_01.json', 'sha256': shaOf(lv)}]),
        'nivel_01.json': lv,
      });
      final svc = RemoteLevelsService(config: _cfg, fetch: srv.fetch, store: MemStore());
      expect(await svc.sync(), isTrue);
      expect(svc.level(1)!.id, 1);
    });

    test('no vuelve a descargar un nivel cuyo hash no cambió', () async {
      final lv = level21();
      final srv = FakeServer({
        'manifest.json': manifest([{'id': 21, 'file': 'nivel_21.json', 'sha256': shaOf(lv)}]),
        'nivel_21.json': lv,
      });
      final svc = RemoteLevelsService(config: _cfg, fetch: srv.fetch, store: MemStore());
      await svc.sync();
      srv.calls.clear();
      expect(await svc.sync(), isFalse);
      expect(srv.calls, ['/ruta/api/manifest.json']);
    });

    test('rechaza un nivel cuyo contenido no coincide con el hash', () async {
      final lv = level21();
      final srv = FakeServer({
        'manifest.json': manifest([{'id': 21, 'file': 'nivel_21.json', 'sha256': shaOf('otra cosa')}]),
        'nivel_21.json': lv,
      });
      final svc = RemoteLevelsService(config: _cfg, fetch: srv.fetch, store: MemStore());
      expect(await svc.sync(), isFalse);
      expect(svc.has(21), isFalse);
    });

    test('rechaza niveles inválidos: id distinto, mapa de otro tamaño o JSON roto', () async {
      final bad1 = level21(id: 22); // id no coincide con el manifest
      final bad2 = level21(rows: 10);
      const bad3 = '{no es json';
      final srv = FakeServer({
        'manifest.json': manifest([
          {'id': 21, 'file': 'nivel_21.json', 'sha256': shaOf(bad1)},
          {'id': 22, 'file': 'nivel_22.json', 'sha256': shaOf(bad2)},
          {'id': 23, 'file': 'nivel_23.json', 'sha256': shaOf(bad3)},
        ]),
        'nivel_21.json': bad1,
        'nivel_22.json': bad2,
        'nivel_23.json': bad3,
      });
      final svc = RemoteLevelsService(config: _cfg, fetch: srv.fetch, store: MemStore());
      expect(await svc.sync(), isFalse);
      expect(svc.ids, isEmpty);
    });

    test('un nivel malo no impide cargar los buenos', () async {
      final good = level21(id: 22);
      final srv = FakeServer({
        'manifest.json': manifest([
          {'id': 21, 'file': 'nivel_21.json', 'sha256': shaOf('x')},
          {'id': 22, 'file': 'nivel_22.json', 'sha256': shaOf(good)},
        ]),
        'nivel_21.json': level21(),
        'nivel_22.json': good,
      });
      final svc = RemoteLevelsService(config: _cfg, fetch: srv.fetch, store: MemStore());
      expect(await svc.sync(), isTrue);
      expect(svc.ids.toList(), [22]);
    });

    test('ignora entradas con nombre de archivo o hash peligrosos', () async {
      final lv = level21();
      final srv = FakeServer({
        'manifest.json': manifest([
          {'id': 21, 'file': '../../etc/passwd', 'sha256': shaOf(lv)},
          {'id': 21, 'file': 'nivel_21.json', 'sha256': 'ZZZ'},
          {'id': 0, 'file': 'nivel_00.json', 'sha256': shaOf(lv)},
          {'id': 9999, 'file': 'nivel_99.json', 'sha256': shaOf(lv)},
        ]),
        'nivel_21.json': lv,
      });
      final svc = RemoteLevelsService(config: _cfg, fetch: srv.fetch, store: MemStore());
      expect(await svc.sync(), isFalse);
      expect(srv.calls, ['/ruta/api/manifest.json']);
    });

    test('sin red o con el servidor caído conserva la caché y no lanza', () async {
      final lv = level21();
      final srv = FakeServer({
        'manifest.json': manifest([{'id': 21, 'file': 'nivel_21.json', 'sha256': shaOf(lv)}]),
        'nivel_21.json': lv,
      });
      final store = MemStore();
      final svc = RemoteLevelsService(config: _cfg, fetch: srv.fetch, store: store);
      await svc.sync();
      srv.down = true;
      expect(await svc.sync(), isFalse);
      expect(svc.has(21), isTrue);
    });

    test('manifest con formato inválido se ignora', () async {
      for (final body in ['no json', '[]', '{"version":0,"levels":[]}', '{"version":1,"levels":"x"}']) {
        final srv = FakeServer({'manifest.json': body});
        final svc = RemoteLevelsService(config: _cfg, fetch: srv.fetch, store: MemStore());
        expect(await svc.sync(), isFalse, reason: body);
      }
    });

    test('sin configuración (o sin https) no hace ninguna petición', () async {
      var calls = 0;
      Future<List<int>> spy(Uri u, Map<String, String> h) async {
        calls++;
        return [];
      }

      for (final cfg in [const LevelsConfig(baseUrl: '', apiKey: ''), const LevelsConfig(baseUrl: 'http://x.test/a', apiKey: 'k'), const LevelsConfig(baseUrl: 'https://x.test/a', apiKey: '')]) {
        final svc = RemoteLevelsService(config: cfg, fetch: spy, store: MemStore());
        expect(svc.enabled, isFalse);
        expect(await svc.sync(), isFalse);
      }
      expect(calls, 0);
    });

    test('una caché corrupta se descarta sin romper nada', () async {
      final store = MemStore()..value = '{"v":1,"levels":{"21":{"sha":"x","json":"basura"}}}';
      final svc = RemoteLevelsService(config: _cfg, fetch: (_, _) async => [], store: store);
      await svc.loadCache();
      expect(svc.ids, isEmpty);
      store.value = 'no es json';
      await svc.loadCache();
      expect(svc.ids, isEmpty);
    });
  });

  group('AssetGameRepository + progreso con niveles remotos', () {
    test('levelCount crece con los niveles contiguos y no con los que dejan hueco', () async {
      final l21 = level21();
      final l23 = level21(id: 23);
      final srv = FakeServer({
        'manifest.json': manifest([
          {'id': 21, 'file': 'nivel_21.json', 'sha256': shaOf(l21)},
          {'id': 23, 'file': 'nivel_23.json', 'sha256': shaOf(l23)},
        ]),
        'nivel_21.json': l21,
        'nivel_23.json': l23,
      });
      final repo = AssetGameRepository(remote: RemoteLevelsService(config: _cfg, fetch: srv.fetch, store: MemStore()));
      await repo.init();
      expect(repo.levelCount.value, bundledLevels);
      await repo.syncRemote();
      expect(repo.levelCount.value, 21, reason: 'el 22 falta, el 23 queda fuera hasta que exista el 22');
      expect(repo.remoteName(21, 'es'), isNull);
    });

    test('el progreso se desbloquea hasta el último nivel disponible y no más', () async {
      Future<ProgressBloc> start(int Function() count) async {
        final b = ProgressBloc(SaveRepository(MemoryStorage()), levelCount: count)..add(const ProgressStarted());
        await b.stream.firstWhere((s) => s.loaded);
        return b;
      }

      // Sin descargas: terminar el 20 no desbloquea el 21.
      final b1 = await start(() => 20);
      b1.add(const LevelCompleted(20, 3));
      await b1.stream.firstWhere((s) => s.starsFor(20) == 3);
      expect(b1.state.isUnlocked(21), isFalse);
      await b1.close();
      // Con 21 niveles disponibles: sí.
      final b2 = await start(() => 21);
      b2.add(const LevelCompleted(20, 3));
      await b2.stream.firstWhere((s) => s.starsFor(20) == 3);
      expect(b2.state.isUnlocked(21), isTrue);
      await b2.close();
    });
  });
}
