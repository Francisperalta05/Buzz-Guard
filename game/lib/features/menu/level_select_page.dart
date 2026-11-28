import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:material_ui/material_ui.dart';

import '../../l10n/app_localizations.dart';
import '../game/game_page.dart';
import '../progress/progress_bloc.dart';
import '../progress/save_data.dart';
import 'widgets.dart';

class LevelSelectPage extends StatelessWidget {
  const LevelSelectPage({super.key});
  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    return Scaffold(
      body: NightBackground(
        child: Column(children: [
          Row(children: [
            IconButton(constraints: const BoxConstraints(minWidth: 48, minHeight: 48), tooltip: l.back, icon: const Icon(Icons.arrow_back, color: Colors.white), onPressed: () => Navigator.of(context).pop()),
            Text(l.levels, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w900, color: Colors.white)),
          ]),
          Expanded(
            child: BlocBuilder<ProgressBloc, ProgressState>(
              builder: (context, p) => GridView.count(
                padding: const EdgeInsets.all(16),
                crossAxisCount: 4,
                mainAxisSpacing: 12,
                crossAxisSpacing: 12,
                children: [for (var id = 1; id <= totalLevels; id++) _LevelTile(id: id, stars: p.starsFor(id), unlocked: p.isUnlocked(id))],
              ),
            ),
          ),
        ]),
      ),
    );
  }
}

class _LevelTile extends StatelessWidget {
  const _LevelTile({required this.id, required this.stars, required this.unlocked});
  final int id, stars;
  final bool unlocked;
  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    return Semantics(
      button: true,
      enabled: unlocked,
      label: unlocked ? '${l.level(id)}, ${l.starsOf(stars)}' : '${l.level(id)}, ${l.locked}',
      child: Material(
        color: unlocked ? const Color(0xFF2EC4B6) : const Color(0xFF4A3A7A),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: const BorderSide(color: kInk, width: 3)),
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: unlocked ? () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => GamePage(levelId: id))) : null,
          child: Center(
            child: unlocked
                ? Column(mainAxisSize: MainAxisSize.min, children: [
                    Text('$id', style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w900, color: Colors.white)),
                    Row(mainAxisSize: MainAxisSize.min, children: [for (var i = 0; i < 3; i++) Icon(Icons.star, size: 16, color: i < stars ? const Color(0xFFFFD93B) : Colors.black26)]),
                  ])
                : const Icon(Icons.lock, color: Colors.white70, size: 30),
          ),
        ),
      ),
    );
  }
}
