import 'package:flame/game.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart' show Icons;
import 'package:neon_worm/app.dart';
import 'package:neon_worm/di.dart';
import 'package:neon_worm/engine/models.dart';
import 'package:neon_worm/features/game/neon_game.dart';
import 'package:neon_worm/features/progress/save_data.dart';

import 'support.dart';

Future<void> _boot(WidgetTester t, {MemoryStorage? storage}) async {
  await setupDi(storage: storage ?? MemoryStorage(const SaveData(locale: 'es').encode()), games: FileGameRepository(), analytics: RecordingAnalytics());
  t.view.physicalSize = const Size(400, 800);
  t.view.devicePixelRatio = 1;
  addTearDown(t.view.reset);
  await t.pumpWidget(const NeonWormApp(splashDelay: Duration(milliseconds: 100)));
  await t.pump(const Duration(milliseconds: 300));
  await t.pump(const Duration(milliseconds: 400));
}

NeonGame _game(WidgetTester t) => t.widget<GameWidget<NeonGame>>(find.byType(GameWidget<NeonGame>)).game!;

Future<void> _pumpUntil(WidgetTester t, bool Function() cond, {int max = 600, int ms = 20}) async {
  for (var i = 0; i < max && !cond(); i++) { await t.pump(Duration(milliseconds: ms)); }
}

Future<void> _openGame(WidgetTester t) async {
  await t.pump(const Duration(milliseconds: 300));
  await _pumpUntil(t, () => find.byType(GameWidget<NeonGame>).evaluate().isNotEmpty, max: 60);
  await t.pump(const Duration(milliseconds: 100));
}

void main() {
  setUpAll(() {
    TestWidgetsFlutterBinding.ensureInitialized();
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(const MethodChannel('flutter/haptic'), (_) async => null);
  });

  testWidgets('splash → inicio con los modos y botones principales', (t) async {
    await _boot(t);
    for (final s in ['Aventura', 'Clásico', 'Sin bordes', 'Ajustes', 'Privacidad']) { expect(find.text(s), findsOneWidget, reason: s); }
  });

  testWidgets('selector: nombres distintos por nivel, solo el 1 desbloqueado en partida nueva', (t) async {
    await _boot(t);
    await t.tap(find.text('Aventura'));
    await t.pumpAndSettle();
    expect(find.text('Despertar'), findsOneWidget);
    expect(find.byIcon(Icons.lock), findsWidgets);
    expect(find.text('Pilares'), findsNothing);
  });

  testWidgets('selector respeta el progreso guardado', (t) async {
    final st = MemoryStorage(const SaveData(unlocked: 5, stars: {1: 3, 2: 2, 3: 1, 4: 2}, locale: 'es').encode());
    await _boot(t, storage: st);
    await t.tap(find.text('Aventura'));
    await t.pumpAndSettle();
    expect(find.text('Portales'), findsOneWidget); // nivel 5
    expect(find.text('Fiebre dorada'), findsNothing); // nivel 6 bloqueado
  });

  testWidgets('ajustes: cambia a inglés y la UI se traduce; privacidad muestra el texto provisional', (t) async {
    await _boot(t);
    await t.tap(find.text('Ajustes'));
    await t.pumpAndSettle();
    await t.tap(find.text('English'));
    await t.pumpAndSettle();
    expect(find.text('Settings'), findsOneWidget);
    await t.tap(find.byTooltip('Back'));
    await t.pumpAndSettle();
    expect(find.text('Adventure'), findsOneWidget);
    await t.tap(find.text('Privacy'));
    await t.pumpAndSettle();
    expect(find.textContaining('Provisional text'), findsOneWidget);
  });

  testWidgets('modo clásico: chocar muestra Game over con Reintentar y reinicia', (t) async {
    await _boot(t);
    await t.tap(find.text('Clásico'));
    await _openGame(t);
    final g = _game(t);
    g.session.swipe(Dir.n);
    await _pumpUntil(t, () => g.session.status == Status.muerto, max: 800);
    await t.pump(const Duration(milliseconds: 100));
    expect(find.text('¡Game over!'), findsOneWidget);
    await t.tap(find.text('Reintentar'));
    await _openGame(t);
    expect(find.text('¡Game over!'), findsNothing);
    expect(_game(t).session.started, isFalse);
  });

  testWidgets('aventura: ganar el nivel 1 guarda estrellas, desbloquea el 2 y «Siguiente» abre el 2', (t) async {
    final st = MemoryStorage(const SaveData(locale: 'es').encode());
    await _boot(t, storage: st);
    await t.tap(find.text('Aventura'));
    await t.pumpAndSettle();
    await t.tap(find.text('Despertar'));
    await _openGame(t);
    final g = _game(t);
    final inputs = (loadReplay(1)['inputs'] as List).cast<List>();
    var i = 0;
    g.session.swipe(g.session.engine.dir);
    for (var n = 0; n < 1500 && g.session.status == Status.jugando; n++) {
      if (i < inputs.length && inputs[i][0] == g.session.engine.tickCount) {
        g.session.engine.queue = [dirFrom(inputs[i][1] as String)];
        i++;
      }
      await t.pump(const Duration(milliseconds: 20));
    }
    expect(g.session.status, Status.ganado);
    await t.pump(const Duration(milliseconds: 200));
    expect(find.text('¡Nivel superado!'), findsOneWidget);
    expect(SaveData.decode(st.value).unlocked, 2);
    await t.tap(find.text('Siguiente'));
    await _openGame(t);
    expect(_game(t).session.level.id, 2);
  });

  testWidgets('pausa muestra el menú y Continuar lo cierra', (t) async {
    await _boot(t);
    await t.tap(find.text('Clásico'));
    await _openGame(t);
    await t.tap(find.byIcon(Icons.pause));
    await t.pump(const Duration(milliseconds: 200));
    expect(find.text('Continuar'), findsOneWidget);
    await t.tap(find.text('Continuar'));
    await t.pump(const Duration(milliseconds: 200));
    expect(find.text('Continuar'), findsNothing);
  });
}
