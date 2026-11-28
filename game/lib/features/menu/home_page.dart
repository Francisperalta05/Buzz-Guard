import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:material_ui/material_ui.dart';

import '../../l10n/app_localizations.dart';
import '../game/game_page.dart';
import '../progress/progress_bloc.dart';
import 'level_select_page.dart';
import 'privacy_page.dart';
import 'settings_page.dart';
import 'widgets.dart';

class HomePage extends StatelessWidget {
  const HomePage({super.key});
  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    return Scaffold(
      body: NightBackground(
        child: Center(
          child: SingleChildScrollView(
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              const Icon(Icons.bug_report, size: 88, color: Color(0xFFB07EE8)),
              Text(l.appTitle, style: titleStyle),
              const SizedBox(height: 32),
              BlocBuilder<ProgressBloc, ProgressState>(
                builder: (context, p) => BigButton(
                  label: l.play,
                  icon: Icons.play_arrow,
                  color: const Color(0xFFFF8A3D),
                  onTap: () {
                    final id = p.unlocked.clamp(1, 20);
                    Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => GamePage(levelId: id)));
                  },
                ),
              ),
              const SizedBox(height: 14),
              BigButton(label: l.levels, icon: Icons.grid_view, onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const LevelSelectPage()))),
              const SizedBox(height: 14),
              BigButton(label: l.settings, icon: Icons.settings, onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const SettingsPage()))),
              const SizedBox(height: 14),
              TextButton(
                style: TextButton.styleFrom(minimumSize: const Size(48, 48), foregroundColor: Colors.white70),
                onPressed: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const PrivacyPage())),
                child: Text(l.privacy),
              ),
            ]),
          ),
        ),
      ),
    );
  }
}
