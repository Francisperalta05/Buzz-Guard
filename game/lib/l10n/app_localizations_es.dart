// ignore: unused_import
import 'package:intl/intl.dart' as intl;

import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Spanish Castilian (`es`).
class AppLocalizationsEs extends AppLocalizations {
  AppLocalizationsEs([String locale = 'es']) : super(locale);

  @override
  String get appTitle => 'Buzz Guard';

  @override
  String get play => 'Jugar';

  @override
  String get levels => 'Niveles';

  @override
  String get settings => 'Ajustes';

  @override
  String get privacy => 'Privacidad';

  @override
  String level(int n) {
    return 'Nivel $n';
  }

  @override
  String get locked => 'Bloqueado';

  @override
  String get retry => 'Reintentar';

  @override
  String get next => 'Siguiente';

  @override
  String get home => 'Inicio';

  @override
  String get pause => 'Pausa';

  @override
  String get resume => 'Continuar';

  @override
  String get hint => 'Pista';

  @override
  String get won => '¡Lo lograste!';

  @override
  String get lost => '¡Te picaron!';

  @override
  String get drawToProtect => 'Dibuja para protegerlo';

  @override
  String get sound => 'Sonido';

  @override
  String get reduceShake => 'Reducir sacudidas';

  @override
  String get language => 'Idioma';

  @override
  String get languageSystem => 'Del sistema';

  @override
  String get languageEs => 'Español';

  @override
  String get languageEn => 'English';

  @override
  String get hintCover => 'Cubre al personaje por arriba.';

  @override
  String get hintTwoSides => 'Hay dos criaderos: protege ambos lados.';

  @override
  String get privacyBody =>
      'Texto provisional. Buzz Guard no recoge datos personales, no usa anuncios ni analíticas y no pide permisos. El progreso se guarda solo en tu dispositivo. Esta política se sustituirá por la definitiva antes de publicar.';

  @override
  String get back => 'Atrás';

  @override
  String starsOf(int n) {
    return '$n de 3 estrellas';
  }

  @override
  String get inkLeft => 'Tinta';
}
