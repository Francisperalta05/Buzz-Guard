import 'package:material_ui/material_ui.dart';

import '../../l10n/app_localizations.dart';
import 'widgets.dart';

class PrivacyPage extends StatelessWidget {
  const PrivacyPage({super.key});
  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    return Scaffold(
      body: NeonBackground(
        child: Column(children: [
          PageHeader(title: l.privacy, backLabel: l.back),
          Expanded(child: SingleChildScrollView(padding: const EdgeInsets.all(20), child: Text(l.privacyBody, style: const TextStyle(color: Colors.white, fontSize: 18, height: 1.4)))),
        ]),
      ),
    );
  }
}
