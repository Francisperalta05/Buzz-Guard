import 'dart:convert';

const int saveVersion = 1;
const int bundledLevels = 20; // niveles empaquetados en la app
const int maxLevels = 200; // tope absoluto, también para sanear lo guardado

/// Datos guardados (versionados). Siempre válidos: lo corrupto se sanea o se descarta.
class SaveData {
  const SaveData({this.unlocked = 1, this.stars = const {}, this.bestClassic = 0, this.bestWrap = 0, this.sound = true, this.reduceShake = false, this.locale});

  final int unlocked; // niveles desbloqueados (1..20)
  final Map<int, int> stars; // id → 1..3
  final int bestClassic, bestWrap;
  final bool sound, reduceShake;
  final String? locale; // null = del sistema

  SaveData copyWith({int? unlocked, Map<int, int>? stars, int? bestClassic, int? bestWrap, bool? sound, bool? reduceShake, String? locale, bool clearLocale = false}) => SaveData(
        unlocked: unlocked ?? this.unlocked,
        stars: stars ?? this.stars,
        bestClassic: bestClassic ?? this.bestClassic,
        bestWrap: bestWrap ?? this.bestWrap,
        sound: sound ?? this.sound,
        reduceShake: reduceShake ?? this.reduceShake,
        locale: clearLocale ? null : (locale ?? this.locale),
      );

  String encode() => jsonEncode({
        'v': saveVersion,
        'unlocked': unlocked,
        'stars': {for (final e in stars.entries) '${e.key}': e.value},
        'bestClassic': bestClassic,
        'bestWrap': bestWrap,
        'sound': sound,
        'reduceShake': reduceShake,
        'locale': locale,
      });

  /// Tolera datos corruptos, de otra versión o con tipos erróneos.
  static SaveData decode(String? raw) {
    if (raw == null || raw.isEmpty) return const SaveData();
    try {
      final j = jsonDecode(raw);
      if (j is! Map<String, dynamic>) return const SaveData();
      final v = j['v'];
      if (v is! int || v > saveVersion || v < 1) return const SaveData();
      final stars = <int, int>{};
      final rawStars = j['stars'];
      if (rawStars is Map) {
        rawStars.forEach((k, val) {
          final id = int.tryParse('$k');
          if (id != null && id >= 1 && id <= maxLevels && val is int && val >= 1) stars[id] = val.clamp(1, 3);
        });
      }
      var unlocked = j['unlocked'] is int ? (j['unlocked'] as int).clamp(1, maxLevels) : 1;
      for (final id in stars.keys) {
        if (id + 1 > unlocked && id + 1 <= maxLevels) unlocked = id + 1;
      }
      int score(Object? x) => x is int && x > 0 ? x : 0;
      final loc = j['locale'];
      return SaveData(
        unlocked: unlocked,
        stars: stars,
        bestClassic: score(j['bestClassic']),
        bestWrap: score(j['bestWrap']),
        sound: j['sound'] is bool ? j['sound'] as bool : true,
        reduceShake: j['reduceShake'] is bool ? j['reduceShake'] as bool : false,
        locale: (loc == 'es' || loc == 'en') ? loc as String : null,
      );
    } catch (_) {
      return const SaveData();
    }
  }
}
