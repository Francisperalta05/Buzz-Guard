import 'dart:async';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import 'app.dart';
import 'di.dart';
import 'features/game/game_repository.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp]);
  await setupDi();
  runApp(const NeonWormApp());
  unawaited(getIt<GameRepository>().syncRemote());
}
