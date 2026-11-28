import 'package:material_ui/material_ui.dart';

const kInk = Color(0xFF20123A);

/// Fondo nocturno común de los menús.
class NightBackground extends StatelessWidget {
  const NightBackground({super.key, required this.child});
  final Widget child;
  @override
  Widget build(BuildContext context) => Container(
        decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFF0D1240), Color(0xFF3A1F78), Color(0xFF5A2A86)])),
        child: SafeArea(child: child),
      );
}

class BigButton extends StatelessWidget {
  const BigButton({super.key, required this.label, required this.onTap, this.icon, this.color = const Color(0xFF2EC4B6)});
  final String label;
  final VoidCallback onTap;
  final IconData? icon;
  final Color color;
  @override
  Widget build(BuildContext context) => ConstrainedBox(
        constraints: const BoxConstraints(minWidth: 240, minHeight: 64),
        child: FilledButton.icon(
          onPressed: onTap,
          icon: icon == null ? const SizedBox.shrink() : Icon(icon, size: 28),
          label: Text(label, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
          style: FilledButton.styleFrom(backgroundColor: color, foregroundColor: Colors.white, minimumSize: const Size(240, 64), side: const BorderSide(color: kInk, width: 3)),
        ),
      );
}

const titleStyle = TextStyle(fontSize: 56, fontWeight: FontWeight.w900, color: Color(0xFFFFD93B), shadows: [Shadow(color: kInk, offset: Offset(3, 4))]);
