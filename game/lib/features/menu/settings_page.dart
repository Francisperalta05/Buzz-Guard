import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:material_ui/material_ui.dart';

import '../../l10n/app_localizations.dart';
import '../progress/settings_bloc.dart';
import 'widgets.dart';

class SettingsPage extends StatelessWidget {
  const SettingsPage({super.key});
  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    return Scaffold(
      body: NightBackground(
        child: Column(children: [
          Row(children: [
            IconButton(constraints: const BoxConstraints(minWidth: 48, minHeight: 48), tooltip: l.back, icon: const Icon(Icons.arrow_back, color: Colors.white), onPressed: () => Navigator.of(context).pop()),
            Text(l.settings, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w900, color: Colors.white)),
          ]),
          Expanded(
            child: BlocBuilder<SettingsBloc, SettingsState>(
              builder: (context, s) => ListView(padding: const EdgeInsets.all(16), children: [
                SwitchListTile(title: Text(l.sound, style: const TextStyle(color: Colors.white, fontSize: 20)), value: s.sound, onChanged: (v) => context.read<SettingsBloc>().add(SoundToggled(v))),
                SwitchListTile(title: Text(l.reduceShake, style: const TextStyle(color: Colors.white, fontSize: 20)), value: s.reduceShake, onChanged: (v) => context.read<SettingsBloc>().add(ReduceShakeToggled(v))),
                const SizedBox(height: 12),
                Text(l.language, style: const TextStyle(color: Colors.white70, fontSize: 16)),
                const SizedBox(height: 8),
                SegmentedButton<String>(
                  segments: [
                    ButtonSegment(value: 'system', label: Text(l.languageSystem)),
                    ButtonSegment(value: 'es', label: Text(l.languageEs)),
                    ButtonSegment(value: 'en', label: Text(l.languageEn)),
                  ],
                  selected: {s.locale ?? 'system'},
                  onSelectionChanged: (v) => context.read<SettingsBloc>().add(LocaleChanged(v.first == 'system' ? null : v.first)),
                ),
              ]),
            ),
          ),
        ]),
      ),
    );
  }
}
