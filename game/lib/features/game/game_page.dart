import 'package:flame/game.dart';
import 'package:flutter/services.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:material_ui/material_ui.dart';

import '../../di.dart';
import '../../l10n/app_localizations.dart';
import '../../services/analytics_service.dart';
import '../levels/level_repository.dart';
import '../progress/progress_bloc.dart';
import '../progress/save_data.dart';
import '../progress/settings_bloc.dart';
import 'buzz_game.dart';
import 'game_session.dart';
import 'game_ui_cubit.dart';

String hintText(AppLocalizations l, String key) => key == 'pista.cubrir' ? l.hintCover : l.hintTwoSides;

class GamePage extends StatefulWidget {
  const GamePage({super.key, required this.levelId});
  final int levelId;
  @override
  State<GamePage> createState() => _GamePageState();
}

class _GamePageState extends State<GamePage> {
  BuzzGame? _game;
  final _ui = GameUiCubit();
  late int _levelId = widget.levelId;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final repo = getIt<LevelRepository>();
    final level = await repo.level(_levelId);
    final cfg = await repo.physics();
    if (!mounted) return;
    final session = GameSession(level, cfg, getIt<AnalyticsService>())
      ..reduceShake = context.read<SettingsBloc>().state.reduceShake
      ..onResult = _onResult;
    _game?.session.dispose();
    setState(() => _game = BuzzGame(session, cfg));
    _ui.reset();
  }

  void _onResult(GameState s) {
    final g = _game!;
    if (s == GameState.ganado) {
      HapticFeedback.mediumImpact();
      context.read<ProgressBloc>().add(LevelCompleted(g.session.level.id, g.session.stars));
      _ui.won(g.session.stars);
    } else {
      HapticFeedback.lightImpact();
      _ui.lost();
    }
  }

  void _retry() {
    _game!.session.restart();
    _ui.reset();
  }

  void _next() {
    if (_levelId >= totalLevels) { Navigator.of(context).pop(); return; }
    _levelId++;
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
    return Scaffold(
      backgroundColor: const Color(0xFF0B1030),
      body: g == null
          ? const Center(child: CircularProgressIndicator())
          : BlocProvider.value(
              value: _ui,
              child: Stack(children: [
                Positioned.fill(child: GameWidget(game: g)),
                SafeArea(child: _Hud(game: g, ui: _ui, onHint: () => g.session.showHint())),
                BlocBuilder<GameUiCubit, GameUiState>(builder: (context, st) {
                  switch (st.phase) {
                    case GamePhase.paused:
                      return _Panel(title: l.pause, children: [
                        _Btn(label: l.resume, icon: Icons.play_arrow, onTap: () { g.resumeEngine(); _ui.resume(); }),
                        _Btn(label: l.retry, icon: Icons.refresh, onTap: () { g.resumeEngine(); _retry(); }),
                        _Btn(label: l.home, icon: Icons.home, onTap: () => Navigator.of(context).pop()),
                      ]);
                    case GamePhase.won:
                      return _Panel(title: l.won, stars: st.stars, children: [
                        _Btn(label: _levelId >= totalLevels ? l.home : l.next, icon: Icons.arrow_forward, onTap: _next),
                        _Btn(label: l.retry, icon: Icons.refresh, onTap: _retry),
                      ]);
                    case GamePhase.lost:
                      return _Panel(title: l.lost, children: [
                        _Btn(label: l.retry, icon: Icons.refresh, onTap: _retry, big: true),
                        _Btn(label: l.hint, icon: Icons.lightbulb, onTap: () { g.session.showHint(); _ui.reset(); }),
                        _Btn(label: l.home, icon: Icons.home, onTap: () => Navigator.of(context).pop()),
                      ]);
                    case GamePhase.playing:
                      return const SizedBox.shrink();
                  }
                }),
              ]),
            ),
    );
  }
}

class _Hud extends StatelessWidget {
  const _Hud({required this.game, required this.ui, required this.onHint});
  final BuzzGame game;
  final GameUiCubit ui;
  final VoidCallback onHint;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    return Padding(
      padding: const EdgeInsets.all(8),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          _RoundIcon(icon: Icons.pause, tooltip: l.pause, onTap: () { game.pauseEngine(); ui.pause(); }),
          const SizedBox(width: 8),
          Expanded(
            child: ValueListenableBuilder<HudData>(
              valueListenable: game.hud,
              builder: (context, h, _) => Semantics(
                label: l.inkLeft,
                value: '${(h.ink * 100).round()}%',
                child: Container(
                  height: 28,
                  decoration: BoxDecoration(color: const Color(0x9920123A), borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFF20123A), width: 3)),
                  clipBehavior: Clip.antiAlias,
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: FractionallySizedBox(widthFactor: h.ink.clamp(0, 1), child: Container(color: h.ink > 0.5 ? const Color(0xFFFFD93B) : (h.ink > 0.2 ? const Color(0xFFFF9A3B) : const Color(0xFFFF4B3B)))),
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(width: 8),
          _RoundIcon(icon: Icons.lightbulb, tooltip: l.hint, onTap: onHint),
        ]),
        ValueListenableBuilder<HudData>(
          valueListenable: game.hud,
          builder: (context, h, _) {
            final sim = h.state == GameState.simulando;
            final count = sim && h.timeLeft <= 3 && h.timeLeft > 0;
            final text = count ? '${h.timeLeft.ceil()}' : (sim ? h.timeLeft.toStringAsFixed(1) : (h.state == GameState.esperando || h.state == GameState.dibujando ? l.drawToProtect : ''));
            return Align(
              alignment: Alignment.center,
              child: Padding(
                padding: const EdgeInsets.only(top: 12),
                child: Text(text, style: TextStyle(fontSize: count ? 120 : 24, fontWeight: FontWeight.w900, color: count ? const Color(0xFFFFD93B) : Colors.white, shadows: const [Shadow(color: Color(0xFF20123A), blurRadius: 6), Shadow(color: Color(0xFF20123A), offset: Offset(2, 2))])),
              ),
            );
          },
        ),
      ]),
    );
  }
}

class _RoundIcon extends StatelessWidget {
  const _RoundIcon({required this.icon, required this.tooltip, required this.onTap});
  final IconData icon;
  final String tooltip;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => Semantics(
        button: true,
        label: tooltip,
        child: Material(
          color: const Color(0xFF2EC4B6),
          shape: const CircleBorder(side: BorderSide(color: Color(0xFF20123A), width: 3)),
          child: InkWell(customBorder: const CircleBorder(), onTap: onTap, child: SizedBox(width: 52, height: 52, child: Icon(icon, color: Colors.white))),
        ),
      );
}

class _Panel extends StatelessWidget {
  const _Panel({required this.title, required this.children, this.stars});
  final String title;
  final int? stars;
  final List<Widget> children;
  @override
  Widget build(BuildContext context) => Positioned.fill(
        child: ColoredBox(
          color: const Color(0xAA140A3C),
          child: SafeArea(
            child: Center(
              child: SingleChildScrollView(
                child: Column(mainAxisSize: MainAxisSize.min, children: [
                  Text(title, textAlign: TextAlign.center, style: const TextStyle(fontSize: 44, fontWeight: FontWeight.w900, color: Color(0xFFFFD93B), shadows: [Shadow(color: Color(0xFF20123A), offset: Offset(3, 3))])),
                  if (stars != null)
                    Semantics(
                      label: AppLocalizations.of(context).starsOf(stars!),
                      child: Row(mainAxisSize: MainAxisSize.min, children: [for (var i = 0; i < 3; i++) Icon(Icons.star, size: 64, color: i < stars! ? const Color(0xFFFFD93B) : const Color(0xFF4A3A7A))]),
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
        style: FilledButton.styleFrom(minimumSize: Size(220, big ? 72 : 56), backgroundColor: const Color(0xFF2EC4B6), foregroundColor: Colors.white),
      );
}
