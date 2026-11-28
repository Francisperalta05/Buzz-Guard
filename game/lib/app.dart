import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:material_ui/material_ui.dart';

import 'di.dart';
import 'features/menu/home_page.dart';
import 'features/menu/splash_page.dart';
import 'features/progress/progress_bloc.dart';
import 'features/progress/save_repository.dart';
import 'features/progress/settings_bloc.dart';
import 'l10n/app_localizations.dart';

class BuzzGuardApp extends StatelessWidget {
  const BuzzGuardApp({super.key, this.splashDelay = const Duration(milliseconds: 1200)});
  final Duration splashDelay;

  @override
  Widget build(BuildContext context) {
    final repo = getIt<SaveRepository>();
    return MultiBlocProvider(
      providers: [
        BlocProvider(create: (_) => ProgressBloc(repo)..add(const ProgressStarted())),
        BlocProvider(create: (_) => SettingsBloc(repo)..add(const SettingsStarted())),
      ],
      child: BlocBuilder<SettingsBloc, SettingsState>(
        builder: (context, s) => MaterialApp(
          debugShowCheckedModeBanner: false,
          onGenerateTitle: (c) => AppLocalizations.of(c).appTitle,
          locale: s.locale == null ? null : Locale(s.locale!),
          supportedLocales: AppLocalizations.supportedLocales,
          localizationsDelegates: [AppLocalizations.delegate, ...GlobalMaterialLocalizations.delegates],
          theme: ThemeData(useMaterial3: true, colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF5A2A86), brightness: Brightness.dark)),
          home: Builder(
            builder: (ctx) => SplashPage(
              delay: splashDelay,
              onDone: () => Navigator.of(ctx).pushReplacement(MaterialPageRoute<void>(builder: (_) => const HomePage())),
            ),
          ),
        ),
      ),
    );
  }
}
