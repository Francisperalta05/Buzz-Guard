# Buzz Guard (Flutter)

Juego móvil (Android e iOS) con Flame + Forge2D (Box2D 3). Lee los niveles y la física de `../levels` y `../shared` (copiados a `assets/` con `npm run sync:game-assets` desde la raíz).

```bash
flutter pub get && flutter gen-l10n
flutter test
flutter run
```

Estructura: `lib/core` (simulación, trazo, geometría), `lib/features/{game,menu,progress,levels}`, `lib/services` (`AdsService` y `AnalyticsService` vacíos), `lib/l10n` (es/en). Ver el README de la raíz.
