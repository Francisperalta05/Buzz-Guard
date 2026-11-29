import 'dart:math' as math;

import 'package:flame/game.dart';
import 'package:flutter/services.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:material_ui/material_ui.dart';

import '../../di.dart';
import '../../engine/models.dart';
import '../../l10n/app_localizations.dart';
import '../../services/analytics_service.dart';
import '../progress/progress_bloc.dart';
import '../progress/save_data.dart';
import '../progress/settings_bloc.dart';
import 'game_repository.dart';
import 'game_ui_cubit.dart';
import 'neon_game.dart';
import 'session.dart';

/// Qué se juega: un nivel de la aventura o uno de los modos sin fin.
sealed class GameMode {
  const GameMode();
}

class AdventureMode extends GameMode {
  const AdventureMode(this.levelId);
  final int levelId;
}

class EndlessMode extends GameMode {
  const EndlessMode({required this.wrap});
  final bool wrap;
}

String levelName(AppLocalizations l, int id) {
  final remote = getIt<GameRepository>().remoteName(id, l.localeName);
  if (remote != null) return remote;
  if (id > bundledLevels) return l.level(id);
  return _byId(id, [l.lvl1Name, l.lvl2Name, l.lvl3Name, l.lvl4Name, l.lvl5Name, l.lvl6Name, l.lvl7Name, l.lvl8Name, l.lvl9Name, l.lvl10Name, l.lvl11Name, l.lvl12Name, l.lvl13Name, l.lvl14Name, l.lvl15Name, l.lvl16Name, l.lvl17Name, l.lvl18Name, l.lvl19Name, l.lvl20Name]);
}

String levelIdea(AppLocalizations l, int id) {
  final remote = getIt<GameRepository>().remoteIdea(id, l.localeName);
  if (remote != null) return remote;
  if (id > bundledLevels) return '';
  return _byId(id, [l.lvl1Idea, l.lvl2Idea, l.lvl3Idea, l.lvl4Idea, l.lvl5Idea, l.lvl6Idea, l.lvl7Idea, l.lvl8Idea, l.lvl9Idea, l.lvl10Idea, l.lvl11Idea, l.lvl12Idea, l.lvl13Idea, l.lvl14Idea, l.lvl15Idea, l.lvl16Idea, l.lvl17Idea, l.lvl18Idea, l.lvl19Idea, l.lvl20Idea]);
}

String _byId(int id, List<String> all) => all[(id - 1).clamp(0, all.length - 1)];

class GamePage extends StatefulWidget {
  const GamePage({super.key, required this.mode});
  final GameMode mode;
  @override
  State<GamePage> createState() => _GamePageState();
}

class _GamePageState extends State<GamePage> {
  NeonGame? _game;
  final _ui = GameUiCubit();
  late GameMode _mode = widget.mode;
  Rules? _rules;
  bool _fired = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  int get _levelId => _mode is AdventureMode ? (_mode as AdventureMode).levelId : 0;

  Future<void> _load() async {
    final repo = getIt<GameRepository>();
    final rules = _rules ??= await repo.rules();
    final level = switch (_mode) {
      AdventureMode(:final levelId) => await repo.level(levelId),
      EndlessMode(:final wrap) => Level.endless(wrap: wrap, seed: DateTime.now().microsecondsSinceEpoch & 0x7FFFFFFF),
    };
    if (!mounted) return;
    final l = AppLocalizations.of(context);
    final session = GameSession(rules, level, getIt<AnalyticsService>(), mode: _mode is AdventureMode ? 'aventura' : ((_mode as EndlessMode).wrap ? 'sin_bordes' : 'clasico'))
      ..reduceShake = context.read<SettingsBloc>().state.reduceShake
      ..onEvent = _onEvent;
    _fired = false;
    setState(() => _game = NeonGame(session, rules, swipeText: l.swipeToStart));
    _ui.reset();
  }

  void _onEvent(GameEvent e) {
    switch (e) {
      case EatEvent():
        HapticFeedback.selectionClick();
      case PortalEvent() || PowerEvent():
        HapticFeedback.lightImpact();
      case DieEvent() || WinEvent():
        _finish(e);
      default:
        break;
    }
  }

  void _finish(GameEvent e) {
    if (_fired) return;
    _fired = true;
    final g = _game!.session, eng = g.engine;
    if (e is WinEvent) {
      HapticFeedback.mediumImpact();
      final stars = eng.stars();
      context.read<ProgressBloc>().add(LevelCompleted(g.level.id, stars));
      _ui.won(stars, eng.score);
    } else {
      HapticFeedback.heavyImpact();
      final m = _mode;
      var best = 0;
      var isBest = false;
      if (m is EndlessMode) {
        final p = context.read<ProgressBloc>().state;
        best = m.wrap ? p.bestWrap : p.bestClassic;
        isBest = eng.score > best;
        context.read<ProgressBloc>().add(ScoreRecorded(wrap: m.wrap, score: eng.score));
        best = math.max(best, eng.score);
      }
      _ui.lost(eng.score, best: best, newBest: isBest);
    }
  }

  Future<void> _retry() async {
    getIt<AnalyticsService>().log(Events.retry, {'level': _levelId});
    await _load();
  }

  void _next() {
    final m = _mode;
    if (m is! AdventureMode || m.levelId >= getIt<GameRepository>().levelCount.value) { Navigator.of(context).pop(); return; }
    _mode = AdventureMode(m.levelId + 1);
    setState(() => _game = null);
    _load();
  }

  @override
  void dispose() {
    _ui.close();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final g = _game;
    final m = _mode;
    return Scaffold(
      backgroundColor: const Color(0xFF05041A),
      body: g == null
          ? const Center(child: CircularProgressIndicator())
          : BlocProvider.value(
              value: _ui,
              child: Stack(children: [
                Positioned.fill(child: GameWidget(game: g)),
                SafeArea(
                  child: Align(
                    alignment: Alignment.topRight,
                    child: Padding(
                      padding: const EdgeInsets.all(8),
                      child: _RoundIcon(icon: Icons.pause, label: l.pause, onTap: () { g.pauseEngine(); g.session.paused = true; _ui.pause(); }),
                    ),
                  ),
                ),
                BlocBuilder<GameUiCubit, GameUiState>(builder: (context, st) {
                  void resume() { g.resumeEngine(); g.session.paused = false; _ui.resume(); }
                  switch (st.phase) {
                    case GamePhase.paused:
                      return _Panel(title: l.pause, children: [
                        _Btn(label: l.resume, icon: Icons.play_arrow, onTap: resume),
                        _Btn(label: l.retry, icon: Icons.refresh, onTap: () { g.resumeEngine(); _retry(); }),
                        _Btn(label: l.home, icon: Icons.home, onTap: () => Navigator.of(context).pop()),
                      ]);
                    case GamePhase.won:
                      return _Panel(title: l.won, stars: st.stars, subtitle: '${l.score}: ${st.score}', children: [
                        _Btn(label: (m is AdventureMode && m.levelId < getIt<GameRepository>().levelCount.value) ? l.next : l.home, icon: Icons.arrow_forward, onTap: _next),
                        _Btn(label: l.retry, icon: Icons.refresh, onTap: _retry),
                      ]);
                    case GamePhase.lost:
                      return _Panel(
                        title: l.lost,
                        subtitle: m is EndlessMode ? '${l.score}: ${st.score}   ${st.newBest ? l.newBest : '${l.best}: ${st.best}'}' : '${l.score}: ${st.score}',
                        children: [
                          _Btn(label: l.retry, icon: Icons.refresh, onTap: _retry, big: true),
                          _Btn(label: l.home, icon: Icons.home, onTap: () => Navigator.of(context).pop()),
                        ],
                      );
                    case GamePhase.playing:
                      return const SizedBox.shrink();
                  }
                }),
              ]),
            ),
    );
  }
}

class _RoundIcon extends StatelessWidget {
  const _RoundIcon({required this.icon, required this.label, required this.onTap});
  final IconData icon;
  final String label;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => Semantics(
        button: true,
        label: label,
        child: Material(
          color: const Color(0xFF2EC4B6),
          shape: const CircleBorder(side: BorderSide(color: Color(0xFFFFFFFF), width: 2)),
          child: InkWell(customBorder: const CircleBorder(), onTap: onTap, child: SizedBox(width: 52, height: 52, child: Icon(icon, color: Colors.white))),
        ),
      );
}

class _Panel extends StatelessWidget {
  const _Panel({required this.title, required this.children, this.stars, this.subtitle});
  final String title;
  final String? subtitle;
  final int? stars;
  final List<Widget> children;
  @override
  Widget build(BuildContext context) => Positioned.fill(
        child: ColoredBox(
          color: const Color(0xCC0A0526),
          child: SafeArea(
            child: Center(
              child: SingleChildScrollView(
                child: Column(mainAxisSize: MainAxisSize.min, children: [
                  Text(title, textAlign: TextAlign.center, style: const TextStyle(fontSize: 44, fontWeight: FontWeight.w900, color: Color(0xFFFFD93B), shadows: [Shadow(color: Color(0xFFFF3DF0), blurRadius: 16)])),
                  if (subtitle != null) Padding(padding: const EdgeInsets.only(top: 6), child: Text(subtitle!, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: Colors.white))),
                  if (stars != null)
                    Semantics(
                      label: AppLocalizations.of(context).starsOf(stars!),
                      child: Row(mainAxisSize: MainAxisSize.min, children: [for (var i = 0; i < 3; i++) Icon(Icons.star, size: 64, color: i < stars! ? const Color(0xFFFFD93B) : const Color(0xFF3A2F6B))]),
                    ),
                  const SizedBox(height: 16),
                  ...children.map((c) => Padding(padding: const EdgeInsets.symmetric(vertical: 6), child: c)),
                ]),
              ),
            ),
          ),
        ),
      );
}

class _Btn extends StatelessWidget {
  const _Btn({required this.label, required this.icon, required this.onTap, this.big = false});
  final String label;
  final IconData icon;
  final VoidCallback onTap;
  final bool big;
  @override
  Widget build(BuildContext context) => FilledButton.icon(
        onPressed: onTap,
        icon: Icon(icon, size: big ? 36 : 24),
        label: Text(label, style: TextStyle(fontSize: big ? 28 : 20, fontWeight: FontWeight.w800)),
        style: FilledButton.styleFrom(minimumSize: Size(230, big ? 72 : 56), backgroundColor: const Color(0xFF2EC4B6), foregroundColor: Colors.white, side: const BorderSide(color: Colors.white, width: 2)),
      );
}
