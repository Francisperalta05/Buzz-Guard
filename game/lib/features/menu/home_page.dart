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

  void _push(BuildContext c, Widget w) => Navigator.of(c).push(MaterialPageRoute<void>(builder: (_) => w));

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    return Scaffold(
      body: NeonBackground(
        child: Center(
          child: SingleChildScrollView(
            child: BlocBuilder<ProgressBloc, ProgressState>(
              builder: (context, p) => Column(mainAxisSize: MainAxisSize.min, children: [
                const Icon(Icons.pest_control, size: 80, color: Color(0xFF3DFFA8)),
                Text(l.appTitle, style: titleStyle),
                const SizedBox(height: 28),
                BigButton(label: l.adventure, subtitle: '${l.adventureDesc} · ★ ${p.totalStars}/60', icon: Icons.map, color: const Color(0xFFFF8A3D), onTap: () => _push(context, const LevelSelectPage())),
                const SizedBox(height: 12),
                BigButton(label: l.classic, subtitle: '${l.classicDesc} · ${l.best}: ${p.bestClassic}', icon: Icons.all_inclusive, onTap: () => _push(context, const GamePage(mode: EndlessMode(wrap: false)))),
                const SizedBox(height: 12),
                BigButton(label: l.wrapMode, subtitle: '${l.wrapDesc} · ${l.best}: ${p.bestWrap}', icon: Icons.sync_alt, color: const Color(0xFF7C4DFF), onTap: () => _push(context, const GamePage(mode: EndlessMode(wrap: true)))),
                const SizedBox(height: 12),
                BigButton(label: l.settings, icon: Icons.settings, color: const Color(0xFF3A2F6B), onTap: () => _push(context, const SettingsPage())),
                TextButton(style: TextButton.styleFrom(minimumSize: const Size(48, 48), foregroundColor: Colors.white70), onPressed: () => _push(context, const PrivacyPage()), child: Text(l.privacy)),
              ]),
            ),
          ),
        ),
      ),
    );
  }
}
