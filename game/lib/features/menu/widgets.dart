import 'package:material_ui/material_ui.dart';

const kInk = Color(0xFF10062B);
const kNeon = Color(0xFF00E5FF);
const kPink = Color(0xFFFF3DF0);

/// Fondo neón común de los menús.
class NeonBackground extends StatelessWidget {
  const NeonBackground({super.key, required this.child});
  final Widget child;
  @override
  Widget build(BuildContext context) => Container(
        decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFF05041A), Color(0xFF140A3A)])),
        child: SafeArea(child: child),
      );
}

class BigButton extends StatelessWidget {
  const BigButton({super.key, required this.label, required this.onTap, this.icon, this.subtitle, this.color = const Color(0xFF2EC4B6)});
  final String label;
  final String? subtitle;
  final VoidCallback onTap;
  final IconData? icon;
  final Color color;
  @override
  Widget build(BuildContext context) => ConstrainedBox(
        constraints: const BoxConstraints(minWidth: 280, maxWidth: 340, minHeight: 64),
        child: FilledButton(
          onPressed: onTap,
          style: FilledButton.styleFrom(backgroundColor: color, foregroundColor: Colors.white, minimumSize: const Size(280, 64), side: const BorderSide(color: Colors.white, width: 2), padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10)),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            if (icon != null) ...[Icon(icon, size: 28), const SizedBox(width: 12)],
            Flexible(
              child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
                if (subtitle != null) Text(subtitle!, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500, color: Colors.white70)),
              ]),
            ),
          ]),
        ),
      );
}

const titleStyle = TextStyle(fontSize: 54, fontWeight: FontWeight.w900, color: Color(0xFFFFD93B), shadows: [Shadow(color: kPink, blurRadius: 22), Shadow(color: kInk, offset: Offset(3, 4))]);

class PageHeader extends StatelessWidget {
  const PageHeader({super.key, required this.title, required this.backLabel});
  final String title, backLabel;
  @override
  Widget build(BuildContext context) => Row(children: [
        IconButton(constraints: const BoxConstraints(minWidth: 48, minHeight: 48), tooltip: backLabel, icon: const Icon(Icons.arrow_back, color: Colors.white), onPressed: () => Navigator.of(context).pop()),
        Text(title, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w900, color: Colors.white)),
      ]);
}
