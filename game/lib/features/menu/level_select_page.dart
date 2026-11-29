import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:material_ui/material_ui.dart';

import '../../l10n/app_localizations.dart';
import '../../di.dart';
import '../game/game_page.dart';
import '../game/game_repository.dart';
import '../progress/progress_bloc.dart';
import 'widgets.dart';

class LevelSelectPage extends StatelessWidget {
  const LevelSelectPage({super.key});
  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    return Scaffold(
      body: NeonBackground(
        child: Column(children: [
          PageHeader(title: l.levels, backLabel: l.back),
          Expanded(
            child: ValueListenableBuilder<int>(
              valueListenable: getIt<GameRepository>().levelCount,
              builder: (context, count, _) => BlocBuilder<ProgressBloc, ProgressState>(
                builder: (context, p) => GridView.count(
                  padding: const EdgeInsets.all(16),
                  crossAxisCount: 2,
                  childAspectRatio: 1.9,
                  mainAxisSpacing: 12,
                  crossAxisSpacing: 12,
                  children: [for (var id = 1; id <= count; id++) _LevelTile(id: id, stars: p.starsFor(id), unlocked: p.isUnlocked(id))],
                ),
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
      label: unlocked ? '${l.level(id)}, ${levelName(l, id)}, ${l.starsOf(stars)}' : '${l.level(id)}, ${l.locked}',
      child: Material(
        color: unlocked ? const Color(0xFF14295E) : const Color(0xFF241C4A),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: BorderSide(color: unlocked ? kNeon : const Color(0xFF4A3A7A), width: 2)),
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: unlocked ? () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => GamePage(mode: AdventureMode(id)))) : null,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            child: unlocked
                ? Row(children: [
                    Text('$id', style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w900, color: kNeon)),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(levelName(l, id), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: Colors.white)),
                        Row(children: [for (var i = 0; i < 3; i++) Icon(Icons.star, size: 18, color: i < stars ? const Color(0xFFFFD93B) : Colors.white24)]),
                      ]),
                    ),
                  ])
                : Row(children: [const Icon(Icons.lock, color: Colors.white38), const SizedBox(width: 10), Text('$id', style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w900, color: Colors.white38))]),
          ),
        ),
      ),
    );
  }
}
