// ignore: unused_import
import 'package:intl/intl.dart' as intl;

import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Spanish Castilian (`es`).
class AppLocalizationsEs extends AppLocalizations {
  AppLocalizationsEs([String locale = 'es']) : super(locale);

  @override
  String get appTitle => 'Gusano Neón';

  @override
  String get play => 'Jugar';

  @override
  String get adventure => 'Aventura';

  @override
  String get adventureDesc => '20 niveles distintos';

  @override
  String get classic => 'Clásico';

  @override
  String get classicDesc => 'Sin fin: los muros matan';

  @override
  String get wrapMode => 'Sin bordes';

  @override
  String get wrapDesc => 'Sin fin: los bordes se conectan';

  @override
  String get levels => 'Niveles';

  @override
  String get settings => 'Ajustes';

  @override
  String get privacy => 'Privacidad';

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
  String get won => '¡Nivel superado!';

  @override
  String get lost => '¡Game over!';

  @override
  String get score => 'Puntos';

  @override
  String get best => 'Récord';

  @override
  String get newBest => '¡Nuevo récord!';

  @override
  String get swipeToStart => 'Desliza para empezar';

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
  String get back => 'Atrás';

  @override
  String get goal => 'Meta';

  @override
  String get privacyBody =>
      'Texto provisional. Gusano Neón no recoge datos personales, no usa anuncios ni analíticas y no pide permisos. El progreso y los récords se guardan solo en tu dispositivo. Esta política se sustituirá por la definitiva antes de publicar.';

  @override
  String level(int n) {
    return 'Nivel $n';
  }

  @override
  String starsOf(int n) {
    return '$n de 3 estrellas';
  }

  @override
  String get lvl1Name => 'Despertar';

  @override
  String get lvl1Idea => 'Come y crece. Los bordes son mortales.';

  @override
  String get lvl2Name => 'Pilares';

  @override
  String get lvl2Idea => 'Rodea los pilares sin chocar.';

  @override
  String get lvl3Name => 'Zigzag';

  @override
  String get lvl3Idea => 'Sigue el camino en zigzag.';

  @override
  String get lvl4Name => 'Sin bordes';

  @override
  String get lvl4Idea =>
      'Los bordes se conectan: sal por un lado, entra por el otro.';

  @override
  String get lvl5Name => 'Portales';

  @override
  String get lvl5Idea => 'El muro solo se cruza con portales.';

  @override
  String get lvl6Name => 'Fiebre dorada';

  @override
  String get lvl6Idea => 'La comida dorada vale 50 y desaparece pronto.';

  @override
  String get lvl7Name => 'Poderes';

  @override
  String get lvl7Idea => 'Escudo, imán y cámara lenta te salvan.';

  @override
  String get lvl8Name => 'Patrulla';

  @override
  String get lvl8Idea => 'Un guardia patrulla el centro: cronometra tu paso.';

  @override
  String get lvl9Name => 'Veneno';

  @override
  String get lvl9Idea => 'La comida morada te encoge. Llega a longitud 12.';

  @override
  String get lvl10Name => 'Laberinto';

  @override
  String get lvl10Idea => 'Pasillos largos y giros cerrados.';

  @override
  String get lvl11Name => 'Cruce';

  @override
  String get lvl11Idea => 'Dos guardias se cruzan en tu camino.';

  @override
  String get lvl12Name => 'Contrarreloj';

  @override
  String get lvl12Idea => 'Come 14 antes de que se acabe el tiempo.';

  @override
  String get lvl13Name => 'Imán';

  @override
  String get lvl13Idea => 'La comida cae en rincones: usa el imán.';

  @override
  String get lvl14Name => 'Telaraña';

  @override
  String get lvl14Idea =>
      'Anillo de muros con salidas que dan la vuelta al mapa.';

  @override
  String get lvl15Name => 'Peligro doble';

  @override
  String get lvl15Idea => 'Veneno y guardias a la vez.';

  @override
  String get lvl16Name => 'Laberinto veloz';

  @override
  String get lvl16Idea => 'Pasillos estrechos y cada vez más rápido.';

  @override
  String get lvl17Name => 'Cámaras';

  @override
  String get lvl17Idea => 'Tres cámaras unidas por portales y vigiladas.';

  @override
  String get lvl18Name => 'Resistencia';

  @override
  String get lvl18Idea => 'Sobrevive 350 pasos entre cuatro guardias.';

  @override
  String get lvl19Name => 'Turbo';

  @override
  String get lvl19Idea => 'Velocidad máxima: encadena combos.';

  @override
  String get lvl20Name => 'El jefe';

  @override
  String get lvl20Idea =>
      'Todo a la vez. Come 18 antes de que acabe el tiempo.';
}
