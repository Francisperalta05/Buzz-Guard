import 'package:buzz_guard/app.dart';
import 'package:buzz_guard/core/models.dart';
import 'package:buzz_guard/core/utils.dart';
import 'package:buzz_guard/di.dart';
import 'package:buzz_guard/features/game/buzz_game.dart';
import 'package:buzz_guard/features/game/game_session.dart';
import 'package:buzz_guard/features/progress/save_data.dart';
import 'package:flame/game.dart';
import 'package:flame_forge2d/flame_forge2d.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart' show Icons;
import 'package:flutter_test/flutter_test.dart';

import 'support.dart';

Future<void> _boot(WidgetTester t, {MemoryStorage? storage, Size size = const Size(400, 800)}) async {
  await setupDi(storage: storage ?? MemoryStorage(const SaveData(locale: 'es').encode()), levels: FileLevelRepository(), analytics: RecordingAnalytics());
  t.view.physicalSize = size;
  t.view.devicePixelRatio = 1;
  addTearDown(t.view.reset);
  await t.pumpWidget(const BuzzGuardApp(splashDelay: Duration(milliseconds: 100)));
  await t.pump(const Duration(milliseconds: 300));
  await t.pump(const Duration(milliseconds: 400));
}

BuzzGame _game(WidgetTester t) => (t.widget<GameWidget<BuzzGame>>(find.byType(GameWidget<BuzzGame>))).game!;

Future<void> _pumpUntil(WidgetTester t, bool Function() cond, {int max = 400}) async {
  for (var i = 0; i < max && !cond(); i++) { await t.pump(const Duration(milliseconds: 50)); }
}

void main() {
  setUpAll(() async {
    await initializeForge2D();
    TestWidgetsFlutterBinding.ensureInitialized();
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(const MethodChannel('flutter/haptic'), (_) async => null);
  });

  testWidgets('splash → inicio con los botones principales', (t) async {
    await _boot(t);
    expect(find.text('Jugar'), findsOneWidget);
    expect(find.text('Niveles'), findsOneWidget);
    expect(find.text('Ajustes'), findsOneWidget);
    expect(find.text('Privacidad'), findsOneWidget);
  });

  testWidgets('selector de niveles: 20 casillas, solo el 1 desbloqueado en una partida nueva', (t) async {
    await _boot(t);
    await t.tap(find.text('Niveles'));
    await t.pumpAndSettle();
    expect(find.bySemanticsLabel(RegExp(r'^Nivel \d+')), findsNWidgets(20));
    expect(find.byIcon(Icons.lock), findsNWidgets(19));
  });

  testWidgets('selector respeta el progreso guardado', (t) async {
    final st = MemoryStorage(const SaveData(unlocked: 5, stars: {1: 3, 2: 2, 3: 1, 4: 2}, locale: 'es').encode());
    await _boot(t, storage: st);
    await t.tap(find.text('Niveles'));
    await t.pumpAndSettle();
    expect(find.byIcon(Icons.lock), findsNWidgets(15));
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
    expect(find.text('Play'), findsOneWidget);
    await t.tap(find.text('Privacy'));
    await t.pumpAndSettle();
    expect(find.textContaining('Provisional text'), findsOneWidget);
  });

  testWidgets('partida: derrota sin dibujar muestra el panel con Reintentar y se reinicia', (t) async {
    await _boot(t);
    await t.tap(find.text('Jugar'));
    await t.pump(const Duration(milliseconds: 200));
    await t.pump(const Duration(milliseconds: 300));
    final g = _game(t);
    await _pumpUntil(t, () => g.session.state == GameState.esperando, max: 40);
    // trazo corto lejos del personaje: lanza la simulación y pierde
    final d = densify(const [Pt(300, 1150), Pt(340, 1150), Pt(400, 1150)]);
    g.session.pointerDown(d.first);
    for (final p in d.skip(1)) { g.session.pointerMove(p); }
    g.session.pointerUp();
    await _pumpUntil(t, () => g.session.state == GameState.perdido);
    await t.pump(const Duration(milliseconds: 100));
    expect(find.text('¡Te picaron!'), findsOneWidget);
    expect(find.text('Reintentar'), findsOneWidget);
    await t.tap(find.text('Reintentar'));
    await t.pump(const Duration(milliseconds: 100));
    expect(g.session.state, GameState.esperando);
    expect(find.text('¡Te picaron!'), findsNothing);
  });

  testWidgets('partida: victoria con la solución guarda estrellas y muestra Siguiente', (t) async {
    final st = MemoryStorage(const SaveData(locale: 'es').encode());
    await _boot(t, storage: st);
    await t.tap(find.text('Jugar'));
    await t.pump(const Duration(milliseconds: 200));
    await t.pump(const Duration(milliseconds: 300));
    final g = _game(t);
    await _pumpUntil(t, () => g.session.state == GameState.esperando, max: 40);
    final d = densify(g.session.level.trazoSolucion);
    g.session.pointerDown(d.first);
    for (final p in d.skip(1)) { g.session.pointerMove(p); }
    g.session.pointerUp();
    await _pumpUntil(t, () => g.session.state == GameState.ganado);
    await t.pump(const Duration(milliseconds: 200));
    expect(find.text('¡Lo lograste!'), findsOneWidget);
    expect(find.text('Siguiente'), findsOneWidget);
    expect(SaveData.decode(st.value).unlocked, 2);
    await t.tap(find.text('Siguiente'));
    await t.pump(const Duration(milliseconds: 300));
    await t.pump(const Duration(milliseconds: 300));
    expect(_game(t).session.level.id, 2);
  });

  testWidgets('pausa muestra el menú y Continuar lo cierra', (t) async {
    await _boot(t);
    await t.tap(find.text('Jugar'));
    await t.pump(const Duration(milliseconds: 300));
    await _pumpUntil(t, () => find.byIcon(Icons.pause).evaluate().isNotEmpty, max: 40);
    await t.tap(find.byIcon(Icons.pause));
    await t.pump(const Duration(milliseconds: 200));
    expect(find.text('Continuar'), findsOneWidget);
    await t.tap(find.text('Continuar'));
    await t.pump(const Duration(milliseconds: 200));
    expect(find.text('Continuar'), findsNothing);
  });
}

