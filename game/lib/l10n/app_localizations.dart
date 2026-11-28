import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_en.dart';
import 'app_localizations_es.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations)!;
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('en'),
    Locale('es'),
  ];

  /// No description provided for @appTitle.
  ///
  /// In es, this message translates to:
  /// **'Gusano Neón'**
  String get appTitle;

  /// No description provided for @play.
  ///
  /// In es, this message translates to:
  /// **'Jugar'**
  String get play;

  /// No description provided for @adventure.
  ///
  /// In es, this message translates to:
  /// **'Aventura'**
  String get adventure;

  /// No description provided for @adventureDesc.
  ///
  /// In es, this message translates to:
  /// **'20 niveles distintos'**
  String get adventureDesc;

  /// No description provided for @classic.
  ///
  /// In es, this message translates to:
  /// **'Clásico'**
  String get classic;

  /// No description provided for @classicDesc.
  ///
  /// In es, this message translates to:
  /// **'Sin fin: los muros matan'**
  String get classicDesc;

  /// No description provided for @wrapMode.
  ///
  /// In es, this message translates to:
  /// **'Sin bordes'**
  String get wrapMode;

  /// No description provided for @wrapDesc.
  ///
  /// In es, this message translates to:
  /// **'Sin fin: los bordes se conectan'**
  String get wrapDesc;

  /// No description provided for @levels.
  ///
  /// In es, this message translates to:
  /// **'Niveles'**
  String get levels;

  /// No description provided for @settings.
  ///
  /// In es, this message translates to:
  /// **'Ajustes'**
  String get settings;

  /// No description provided for @privacy.
  ///
  /// In es, this message translates to:
  /// **'Privacidad'**
  String get privacy;

  /// No description provided for @locked.
  ///
  /// In es, this message translates to:
  /// **'Bloqueado'**
  String get locked;

  /// No description provided for @retry.
  ///
  /// In es, this message translates to:
  /// **'Reintentar'**
  String get retry;

  /// No description provided for @next.
  ///
  /// In es, this message translates to:
  /// **'Siguiente'**
  String get next;

  /// No description provided for @home.
  ///
  /// In es, this message translates to:
  /// **'Inicio'**
  String get home;

  /// No description provided for @pause.
  ///
  /// In es, this message translates to:
  /// **'Pausa'**
  String get pause;

  /// No description provided for @resume.
  ///
  /// In es, this message translates to:
  /// **'Continuar'**
  String get resume;

  /// No description provided for @won.
  ///
  /// In es, this message translates to:
  /// **'¡Nivel superado!'**
  String get won;

  /// No description provided for @lost.
  ///
  /// In es, this message translates to:
  /// **'¡Game over!'**
  String get lost;

  /// No description provided for @score.
  ///
  /// In es, this message translates to:
  /// **'Puntos'**
  String get score;

  /// No description provided for @best.
  ///
  /// In es, this message translates to:
  /// **'Récord'**
  String get best;

  /// No description provided for @newBest.
  ///
  /// In es, this message translates to:
  /// **'¡Nuevo récord!'**
  String get newBest;

  /// No description provided for @swipeToStart.
  ///
  /// In es, this message translates to:
  /// **'Desliza para empezar'**
  String get swipeToStart;

  /// No description provided for @sound.
  ///
  /// In es, this message translates to:
  /// **'Sonido'**
  String get sound;

  /// No description provided for @reduceShake.
  ///
  /// In es, this message translates to:
  /// **'Reducir sacudidas'**
  String get reduceShake;

  /// No description provided for @language.
  ///
  /// In es, this message translates to:
  /// **'Idioma'**
  String get language;

  /// No description provided for @languageSystem.
  ///
  /// In es, this message translates to:
  /// **'Del sistema'**
  String get languageSystem;

  /// No description provided for @languageEs.
  ///
  /// In es, this message translates to:
  /// **'Español'**
  String get languageEs;

  /// No description provided for @languageEn.
  ///
  /// In es, this message translates to:
  /// **'English'**
  String get languageEn;

  /// No description provided for @back.
  ///
  /// In es, this message translates to:
  /// **'Atrás'**
  String get back;

  /// No description provided for @goal.
  ///
  /// In es, this message translates to:
  /// **'Meta'**
  String get goal;

  /// No description provided for @privacyBody.
  ///
  /// In es, this message translates to:
  /// **'Texto provisional. Gusano Neón no recoge datos personales, no usa anuncios ni analíticas y no pide permisos. El progreso y los récords se guardan solo en tu dispositivo. Esta política se sustituirá por la definitiva antes de publicar.'**
  String get privacyBody;

  /// No description provided for @level.
  ///
  /// In es, this message translates to:
  /// **'Nivel {n}'**
  String level(int n);

  /// No description provided for @starsOf.
  ///
  /// In es, this message translates to:
  /// **'{n} de 3 estrellas'**
  String starsOf(int n);

  /// No description provided for @lvl1Name.
  ///
  /// In es, this message translates to:
  /// **'Despertar'**
  String get lvl1Name;

  /// No description provided for @lvl1Idea.
  ///
  /// In es, this message translates to:
  /// **'Come y crece. Los bordes son mortales.'**
  String get lvl1Idea;

  /// No description provided for @lvl2Name.
  ///
  /// In es, this message translates to:
  /// **'Pilares'**
  String get lvl2Name;

  /// No description provided for @lvl2Idea.
  ///
  /// In es, this message translates to:
  /// **'Rodea los pilares sin chocar.'**
  String get lvl2Idea;

  /// No description provided for @lvl3Name.
  ///
  /// In es, this message translates to:
  /// **'Zigzag'**
  String get lvl3Name;

  /// No description provided for @lvl3Idea.
  ///
  /// In es, this message translates to:
  /// **'Sigue el camino en zigzag.'**
  String get lvl3Idea;

  /// No description provided for @lvl4Name.
  ///
  /// In es, this message translates to:
  /// **'Sin bordes'**
  String get lvl4Name;

  /// No description provided for @lvl4Idea.
  ///
  /// In es, this message translates to:
  /// **'Los bordes se conectan: sal por un lado, entra por el otro.'**
  String get lvl4Idea;

  /// No description provided for @lvl5Name.
  ///
  /// In es, this message translates to:
  /// **'Portales'**
  String get lvl5Name;

  /// No description provided for @lvl5Idea.
  ///
  /// In es, this message translates to:
  /// **'El muro solo se cruza con portales.'**
  String get lvl5Idea;

  /// No description provided for @lvl6Name.
  ///
  /// In es, this message translates to:
  /// **'Fiebre dorada'**
  String get lvl6Name;

  /// No description provided for @lvl6Idea.
  ///
  /// In es, this message translates to:
  /// **'La comida dorada vale 50 y desaparece pronto.'**
  String get lvl6Idea;

  /// No description provided for @lvl7Name.
  ///
  /// In es, this message translates to:
  /// **'Poderes'**
  String get lvl7Name;

  /// No description provided for @lvl7Idea.
  ///
  /// In es, this message translates to:
  /// **'Escudo, imán y cámara lenta te salvan.'**
  String get lvl7Idea;

  /// No description provided for @lvl8Name.
  ///
  /// In es, this message translates to:
  /// **'Patrulla'**
  String get lvl8Name;

  /// No description provided for @lvl8Idea.
  ///
  /// In es, this message translates to:
  /// **'Un guardia patrulla el centro: cronometra tu paso.'**
  String get lvl8Idea;

  /// No description provided for @lvl9Name.
  ///
  /// In es, this message translates to:
  /// **'Veneno'**
  String get lvl9Name;

  /// No description provided for @lvl9Idea.
  ///
  /// In es, this message translates to:
  /// **'La comida morada te encoge. Llega a longitud 12.'**
  String get lvl9Idea;

  /// No description provided for @lvl10Name.
  ///
  /// In es, this message translates to:
  /// **'Laberinto'**
  String get lvl10Name;

  /// No description provided for @lvl10Idea.
  ///
  /// In es, this message translates to:
  /// **'Pasillos largos y giros cerrados.'**
  String get lvl10Idea;

  /// No description provided for @lvl11Name.
  ///
  /// In es, this message translates to:
  /// **'Cruce'**
  String get lvl11Name;

  /// No description provided for @lvl11Idea.
  ///
  /// In es, this message translates to:
  /// **'Dos guardias se cruzan en tu camino.'**
  String get lvl11Idea;

  /// No description provided for @lvl12Name.
  ///
  /// In es, this message translates to:
  /// **'Contrarreloj'**
  String get lvl12Name;

  /// No description provided for @lvl12Idea.
  ///
  /// In es, this message translates to:
  /// **'Come 14 antes de que se acabe el tiempo.'**
  String get lvl12Idea;

  /// No description provided for @lvl13Name.
  ///
  /// In es, this message translates to:
  /// **'Imán'**
  String get lvl13Name;

  /// No description provided for @lvl13Idea.
  ///
  /// In es, this message translates to:
  /// **'La comida cae en rincones: usa el imán.'**
  String get lvl13Idea;

  /// No description provided for @lvl14Name.
  ///
  /// In es, this message translates to:
  /// **'Telaraña'**
  String get lvl14Name;

  /// No description provided for @lvl14Idea.
  ///
  /// In es, this message translates to:
  /// **'Anillo de muros con salidas que dan la vuelta al mapa.'**
  String get lvl14Idea;

  /// No description provided for @lvl15Name.
  ///
  /// In es, this message translates to:
  /// **'Peligro doble'**
  String get lvl15Name;

  /// No description provided for @lvl15Idea.
  ///
  /// In es, this message translates to:
  /// **'Veneno y guardias a la vez.'**
  String get lvl15Idea;

  /// No description provided for @lvl16Name.
  ///
  /// In es, this message translates to:
  /// **'Laberinto veloz'**
  String get lvl16Name;

  /// No description provided for @lvl16Idea.
  ///
  /// In es, this message translates to:
  /// **'Pasillos estrechos y cada vez más rápido.'**
  String get lvl16Idea;

  /// No description provided for @lvl17Name.
  ///
  /// In es, this message translates to:
  /// **'Cámaras'**
  String get lvl17Name;

  /// No description provided for @lvl17Idea.
  ///
  /// In es, this message translates to:
  /// **'Tres cámaras unidas por portales y vigiladas.'**
  String get lvl17Idea;

  /// No description provided for @lvl18Name.
  ///
  /// In es, this message translates to:
  /// **'Resistencia'**
  String get lvl18Name;

  /// No description provided for @lvl18Idea.
  ///
  /// In es, this message translates to:
  /// **'Sobrevive 350 pasos entre cuatro guardias.'**
  String get lvl18Idea;

  /// No description provided for @lvl19Name.
  ///
  /// In es, this message translates to:
  /// **'Turbo'**
  String get lvl19Name;

  /// No description provided for @lvl19Idea.
  ///
  /// In es, this message translates to:
  /// **'Velocidad máxima: encadena combos.'**
  String get lvl19Idea;

  /// No description provided for @lvl20Name.
  ///
  /// In es, this message translates to:
  /// **'El jefe'**
  String get lvl20Name;

  /// No description provided for @lvl20Idea.
  ///
  /// In es, this message translates to:
  /// **'Todo a la vez. Come 18 antes de que acabe el tiempo.'**
  String get lvl20Idea;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['en', 'es'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'en':
      return AppLocalizationsEn();
    case 'es':
      return AppLocalizationsEs();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
