import 'package:get_it/get_it.dart';

import 'features/levels/level_repository.dart';
import 'features/progress/save_repository.dart';
import 'services/ads_service.dart';
import 'services/analytics_service.dart';

final getIt = GetIt.instance;

/// Registro de dependencias. Los servicios de anuncios y analítica son implementaciones vacías.
Future<void> setupDi({SaveStorage? storage, LevelRepository? levels, AnalyticsService? analytics}) async {
  await getIt.reset();
  getIt
    ..registerSingleton<AdsService>(NoopAdsService())
    ..registerSingleton<AnalyticsService>(analytics ?? NoopAnalyticsService())
    ..registerSingleton<LevelRepository>(levels ?? AssetLevelRepository())
    ..registerSingleton<SaveRepository>(SaveRepository(storage ?? PrefsSaveStorage()));
}
