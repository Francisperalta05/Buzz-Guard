import 'dart:async';

import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:material_ui/material_ui.dart';

import '../../l10n/app_localizations.dart';
import '../progress/progress_bloc.dart';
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
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    return Scaffold(
      body: NightBackground(
        child: Center(
          child: BlocBuilder<ProgressBloc, ProgressState>(
            builder: (context, _) => Column(mainAxisSize: MainAxisSize.min, children: [
              const Icon(Icons.bug_report, size: 96, color: Color(0xFFB07EE8)),
              Text(l.appTitle, style: titleStyle),
            ]),
          ),
        ),
      ),
    );
  }
}
