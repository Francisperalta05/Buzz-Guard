# Compilar y subir a las tiendas

App: **Neon Worm: Snake Glow** · ID: `com.neonworm.snake` · Equipo de Apple: `UJHRB28A7D`

Antes de cada subida, **sube el número de build** en `game/pubspec.yaml` (`version: 1.0.0+N`; el `+N` debe ser mayor que el anterior en cada tienda).

## Android (Google Play)

```bash
cd game
flutter build appbundle --release
```

Resultado: `game/build/app/outputs/bundle/release/app-release.aab`. Súbelo en Play Console → tu app → Pruebas / Producción → Crear versión.

**Firma.** El AAB se firma con la *clave de subida* (upload key). El keystore y sus contraseñas están **fuera del repo**, en la carpeta `neon-worm-keys/` (junto al repo), archivo `CREDENCIALES.txt`. Gradle las lee de `game/android/key.properties`, que está en `.gitignore`. Si clonas el repo en otro equipo, copia ese archivo y el keystore, y ajusta `storeFile` a la ruta del keystore. Sin `key.properties`, el build release firma con la clave de depuración y Play lo rechazará.

Al primer AAB, Play te pedirá activar **Play App Signing**: acéptalo. Google guarda la clave real y tu keystore queda como clave de subida (si la pierdes, Google puede restablecerla).

## iOS (App Store)

**Una sola vez**: Xcode → Settings → Accounts → añade la cuenta de Apple del equipo `UJHRB28A7D` (la del programa Apple Developer, Individual). Sin ella el export falla con «No Account for Team». Después, en `game/ios`, `open Runner.xcworkspace` → Runner → Signing & Capabilities → Team = ese equipo (ya está en el proyecto).

```bash
cd game
flutter build ipa --release --export-method app-store
```

Resultado: `game/build/ios/ipa/*.ipa`. Súbelo con **uno** de estos:

```bash
# A) App Transporter (más simple; arrastra el .ipa)
open -a Transporter game/build/ios/ipa/*.ipa

# B) Línea de comandos con contraseña específica de app
#    (appleid.apple.com → Contraseñas específicas de app; guárdala en el llavero)
xcrun altool --upload-app --type ios -f game/build/ios/ipa/*.ipa \
  --username TU_APPLE_ID --password @keychain:AC_PASSWORD
```

Alternativa sin `.ipa`: `open game/build/ios/archive/Runner.xcarchive` → Distribute App → App Store Connect → Upload.

Tras subir, el build tarda unos minutos en procesarse. Luego aparece en App Store Connect → versión 1.0 → Compilación → «+».
