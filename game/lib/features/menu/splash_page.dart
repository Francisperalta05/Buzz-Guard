import 'dart:async';

import 'package:material_ui/material_ui.dart';

import '../../l10n/app_localizations.dart';
import 'widgets.dart';

class SplashPage extends StatefulWidget {
  const SplashPage({super.key, required this.onDone, this.delay = const Duration(milliseconds: 1200)});
  final VoidCallback onDone;
  final Duration delay;
  @override
  State<SplashPage> createState() => _SplashPageState();
}

class _SplashPageState extends State<SplashPage> {
  Timer? _t;
  @override
  void initState() {
    super.initState();
    _t = Timer(widget.delay, () { if (mounted) widget.onDone(); });
  }

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        body: NeonBackground(
          child: Center(
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              const Icon(Icons.pest_control, size: 96, color: Color(0xFF3DFFA8)),
              Text(AppLocalizations.of(context).appTitle, style: titleStyle),
            ]),
          ),
        ),
      );
}
