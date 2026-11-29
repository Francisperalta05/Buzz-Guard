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

## Niveles descargables (servidor privado)

La app puede descargar niveles nuevos (21 en adelante) de tu servidor, sin publicar versión nueva. Los 20 primeros siguen empaquetados y sirven de respaldo si no hay red.

**La dirección y la clave NO están en el repositorio.** Se inyectan al compilar (los valores están solo en `/home/ubuntu/juego-credenciales.txt` del servidor):

```bash
cd game
flutter build appbundle --release \
  --dart-define=LEVELS_BASE_URL=https://TU-DOMINIO/RUTA-SECRETA/api \
  --dart-define=LEVELS_API_KEY=CLAVE-DE-LA-APP
flutter build ipa --release --export-method app-store \
  --dart-define=LEVELS_BASE_URL=https://TU-DOMINIO/RUTA-SECRETA/api \
  --dart-define=LEVELS_API_KEY=CLAVE-DE-LA-APP
```

Sin `--dart-define` la descarga queda desactivada (la app funciona igual, solo con los 20 niveles).

**Niveles 1-20 en el servidor.** El servidor también sirve los 20 primeros niveles (`server/seed/manifest.json` + `levels/`). La app los pide primero allí y, si no hay red, usa los empaquetados. Si editas un nivel 1-20 en el panel, los jugadores con la app actualizada lo reciben sin versión nueva. Los hashes del manifest deben coincidir con el contenido: no edites los archivos a mano en el servidor, usa el panel.

**Crear un nivel nuevo**
1. `node tools/new-remote-level.mjs 21` crea `levels-remote/nivel_21.json` con un mapa vacío (25 filas × 15 columnas: `#` muro, `.` libre, letras `a`-`z` = portales por pares; la zona de salida x 6-8, y 15-21 debe quedar libre).
2. Edita el mapa, `meta` (`comer`, `longitud`, `puntos`, `sobrevivir`), `opciones`, `moviles` y los textos `nombre`/`idea`.
3. `npm run levels:remote` hace que el bot juegue el nivel y calcule `par` y `estrellas`; si no lo puede ganar, lo dice.
4. Publícalo desde el panel (https://truefondo.com/neonworm/: pega el JSON y pulsa Publicar) o con el método de abajo.

**Añadir niveles sin actualizar la app**
1. Crea los JSON en `levels-remote/` (`nivel_21.json`, `nivel_22.json`…; carpeta ignorada por git). Mismo formato que `levels/`; opcionalmente `"nombre": {"es","en"}` e `"idea": {"es","en"}`.
2. `node tools/make-remote-manifest.mjs` valida cada nivel, calcula el SHA-256 y genera `manifest.json`.
3. Sube los archivos a `/srv/juego-niveles/api/` del servidor (el script imprime el comando).
4. La app los baja la próxima vez que se abra. Los ids deben ser contiguos (21, 22, 23…).

**Qué hace la app:** pide `manifest.json` con la cabecera `X-Game-Key`; descarga solo los niveles nuevos o cambiados; comprueba el SHA-256, el id y el tamaño del mapa; los guarda en caché local. Si algo falla (sin red, hash distinto, JSON roto) ignora ese nivel y sigue con lo que tiene.

**Límites:** solo datos de niveles con las mecánicas existentes; una mecánica nueva exige versión nueva de la app. La clave viaja dentro de la app, así que evita el acceso casual pero no es infalible.

**Antes de publicar esta versión:** la app pasa a conectarse a tu servidor (permiso `INTERNET` en Android). Actualiza la política de privacidad (web y texto dentro de la app) y las etiquetas de privacidad de ambas tiendas: el servidor recibe la IP del dispositivo.
