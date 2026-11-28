// ignore: unused_import
import 'package:intl/intl.dart' as intl;

import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appTitle => 'Neon Worm';

  @override
  String get play => 'Play';

  @override
  String get adventure => 'Adventure';

  @override
  String get adventureDesc => '20 distinct levels';

  @override
  String get classic => 'Classic';

  @override
  String get classicDesc => 'Endless: walls kill';

  @override
  String get wrapMode => 'No Borders';

  @override
  String get wrapDesc => 'Endless: edges connect';

  @override
  String get levels => 'Levels';

  @override
  String get settings => 'Settings';

  @override
  String get privacy => 'Privacy';

  @override
  String get locked => 'Locked';

  @override
  String get retry => 'Retry';

  @override
  String get next => 'Next';

  @override
  String get home => 'Home';

  @override
  String get pause => 'Pause';

  @override
  String get resume => 'Resume';

  @override
  String get won => 'Level clear!';

  @override
  String get lost => 'Game over!';

  @override
  String get score => 'Score';

  @override
  String get best => 'Best';

  @override
  String get newBest => 'New best!';

  @override
  String get swipeToStart => 'Swipe to start';

  @override
  String get sound => 'Sound';

  @override
  String get reduceShake => 'Reduce screen shake';

  @override
  String get language => 'Language';

  @override
  String get languageSystem => 'System';

  @override
  String get languageEs => 'Español';

  @override
  String get languageEn => 'English';

  @override
  String get back => 'Back';

  @override
  String get goal => 'Goal';

  @override
  String get privacyBody =>
      'Provisional text. Neon Worm collects no personal data, uses no ads or analytics and requests no permissions. Progress and high scores are stored only on your device. This policy will be replaced by the final one before release.';

  @override
  String level(int n) {
    return 'Level $n';
  }

  @override
  String starsOf(int n) {
    return '$n of 3 stars';
  }

  @override
  String get lvl1Name => 'Awakening';

  @override
  String get lvl1Idea => 'Eat and grow. Edges are deadly.';

  @override
  String get lvl2Name => 'Pillars';

  @override
  String get lvl2Idea => 'Weave around the pillars without crashing.';

  @override
  String get lvl3Name => 'Zigzag';

  @override
  String get lvl3Idea => 'Follow the zigzag path.';

  @override
  String get lvl4Name => 'No Borders';

  @override
  String get lvl4Idea => 'Edges connect: leave one side, enter the other.';

  @override
  String get lvl5Name => 'Portals';

  @override
  String get lvl5Idea => 'The wall can only be crossed through portals.';

  @override
  String get lvl6Name => 'Golden Rush';

  @override
  String get lvl6Idea => 'Golden food is worth 50 and vanishes fast.';

  @override
  String get lvl7Name => 'Power-ups';

  @override
  String get lvl7Idea => 'Shield, magnet and slow-mo save the day.';

  @override
  String get lvl8Name => 'Patrol';

  @override
  String get lvl8Idea => 'A guard patrols the middle: time your move.';

  @override
  String get lvl9Name => 'Poison';

  @override
  String get lvl9Idea => 'Purple food shrinks you. Reach length 12.';

  @override
  String get lvl10Name => 'Maze';

  @override
  String get lvl10Idea => 'Long corridors and tight turns.';

  @override
  String get lvl11Name => 'Crossfire';

  @override
  String get lvl11Idea => 'Two guards cross your path.';

  @override
  String get lvl12Name => 'Time Attack';

  @override
  String get lvl12Idea => 'Eat 14 before time runs out.';

  @override
  String get lvl13Name => 'Magnet';

  @override
  String get lvl13Idea => 'Food lands in corners: use the magnet.';

  @override
  String get lvl14Name => 'Web';

  @override
  String get lvl14Idea => 'A wall ring whose exits wrap around the map.';

  @override
  String get lvl15Name => 'Double Trouble';

  @override
  String get lvl15Idea => 'Poison and guards at once.';

  @override
  String get lvl16Name => 'Speed Maze';

  @override
  String get lvl16Idea => 'Tight corridors and ever faster.';

  @override
  String get lvl17Name => 'Chambers';

  @override
  String get lvl17Idea => 'Three guarded chambers linked by portals.';

  @override
  String get lvl18Name => 'Endurance';

  @override
  String get lvl18Idea => 'Survive 350 steps among four guards.';

  @override
  String get lvl19Name => 'Turbo';

  @override
  String get lvl19Idea => 'Top speed: chain combos.';

  @override
  String get lvl20Name => 'The Boss';

  @override
  String get lvl20Idea => 'Everything at once. Eat 18 before time runs out.';
}
