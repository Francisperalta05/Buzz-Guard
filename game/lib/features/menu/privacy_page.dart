import 'package:material_ui/material_ui.dart';

import '../../l10n/app_localizations.dart';
import 'widgets.dart';

class PrivacyPage extends StatelessWidget {
  const PrivacyPage({super.key});
  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    return Scaffold(
      body: NightBackground(
        child: Column(children: [
          Row(children: [
            IconButton(constraints: const BoxConstraints(minWidth: 48, minHeight: 48), tooltip: l.back, icon: const Icon(Icons.arrow_back, color: Colors.white), onPressed: () => Navigator.of(context).pop()),
            Text(l.privacy, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w900, color: Colors.white)),
          ]),
          Expanded(child: SingleChildScrollView(padding: const EdgeInsets.all(20), child: Text(l.privacyBody, style: const TextStyle(color: Colors.white, fontSize: 18, height: 1.4)))),
        ]),
      ),
    );
  }
}
