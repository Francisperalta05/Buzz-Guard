import 'package:get_it/get_it.dart';

import 'features/game/game_repository.dart';
import 'features/progress/save_repository.dart';
import 'services/ads_service.dart';
import 'services/analytics_service.dart';

final getIt = GetIt.instance;

/// Registro de dependencias. Los servicios de anuncios y analítica son implementaciones vacías.
Future<void> setupDi({SaveStorage? storage, GameRepository? games, AnalyticsService? analytics}) async {
  await getIt.reset();
  getIt
    ..registerSingleton<AdsService>(NoopAdsService())
    ..registerSingleton<AnalyticsService>(analytics ?? NoopAnalyticsService())
    ..registerSingleton<GameRepository>(games ?? AssetGameRepository())
    ..registerSingleton<SaveRepository>(SaveRepository(storage ?? PrefsSaveStorage()));
  await getIt<GameRepository>().init();
}
