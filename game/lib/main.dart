import 'package:flame_forge2d/flame_forge2d.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import 'app.dart';
import 'di.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initializeForge2D();
  await SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp]);
  await setupDi();
  runApp(const BuzzGuardApp());
}
