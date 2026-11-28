// ignore: unused_import
import 'package:intl/intl.dart' as intl;

import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appTitle => 'Buzz Guard';

  @override
  String get play => 'Play';

  @override
  String get levels => 'Levels';

  @override
  String get settings => 'Settings';

  @override
  String get privacy => 'Privacy';

  @override
  String level(int n) {
    return 'Level $n';
  }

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
  String get hint => 'Hint';

  @override
  String get won => 'You did it!';

  @override
  String get lost => 'Bitten!';

  @override
  String get drawToProtect => 'Draw to protect him';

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
  String get hintCover => 'Cover the character from above.';

  @override
  String get hintTwoSides => 'Two nests: protect both sides.';

  @override
  String get privacyBody =>
      'Provisional text. Buzz Guard collects no personal data, uses no ads or analytics and requests no permissions. Progress is stored only on your device. This policy will be replaced by the final one before release.';

  @override
  String get back => 'Back';

  @override
  String starsOf(int n) {
    return '$n of 3 stars';
  }

  @override
  String get inkLeft => 'Ink';
}
