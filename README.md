# Gusano Neón

Un **Snake moderno** con estética neón: portales, guardias móviles, comida dorada y venenosa, poderes (escudo, imán, cámara lenta), combos y **20 niveles distintos**. Dos entregables que comparten reglas y niveles:

| Carpeta | Qué es |
|---|---|
| `playable/` | Anuncio HTML5 jugable (TypeScript estricto, Canvas 2D, Vite). Un HTML por red publicitaria. |
| `game/` | Juego móvil Flutter (Flame, Bloc, Android e iOS). |
| `levels/` | **Fuente única** de los 20 niveles (JSON con mapa ASCII). |
| `shared/` | Reglas (`rules.json`), textos es/en, esquema de niveles, **replays** del bot y URLs de tienda (provisionales). |
| `tools/` | Generador de niveles, validador, verificador de builds y sincronizador de assets. |
| `docs/` | Redes publicitarias, QA y capturas. |

## Cómo se juega

Desliza el dedo (o usa las flechas / WASD) para girar. Come para crecer y sumar puntos; comer seguido sube el **combo** (hasta x5). No choques con muros, con tu cuerpo ni con los guardias rojos.

| Elemento | Efecto |
|---|---|
| Orbe rosa | +10 y crece 1 |
| Estrella dorada | +50, crece 2, desaparece pronto |
| Orbe morado (veneno) | Te encoge 2 y resta 20 |
| Escudo / imán / reloj | Absorbe un choque / atrae la comida cercana / ralentiza |
| Portales | Entra por uno y sales por su pareja |
| Bordes con línea discontinua | Se conectan: sales por un lado y entras por el otro |

Modos: **Aventura** (20 niveles con metas distintas: comer, llegar a una longitud, puntos, sobrevivir, contrarreloj), **Clásico** y **Sin bordes** (sin fin, con récord).

## Los 20 niveles

Cada nivel cambia el mapa, la meta o introduce una mecánica: campo abierto, pilares, zigzag, sin bordes, portales, comida dorada, poderes, guardia patrullero, veneno, laberintos, guardias que se cruzan, contrarreloj, imán, telaraña con salidas que dan la vuelta al mapa, veneno + guardias, laberinto veloz, cámaras con portales, resistencia (350 pasos entre 4 guardias), turbo y un jefe final. Un **bot de referencia** (búsqueda de seguridad + BFS) los completa todos y de sus partidas salen el `par` y las estrellas de cada nivel.

## Requisitos

- Node 24 y npm 11
- Flutter estable (probado con 3.50.1 / Dart 3.14)
- Google Chrome (los tests e2e usan el Chrome del sistema, no descargan navegadores)

## Instalación

```bash
npm install
```
```bash
npm --prefix playable install
```
```bash
npm run sync:game-assets && cd game && flutter pub get && flutter gen-l10n
```

## Probarlo en menos de 2 minutos

```bash
npm test && npm run build
```
```bash
npm --prefix playable run dev
```
```bash
cd game && flutter test && flutter run
```

## Ejecución

| Qué | Comando |
|---|---|
| Playable en desarrollo | `npm --prefix playable run dev` |
| Builds de todas las redes (+ pesos) | `npm run build` |
| Verificar builds (peso, URLs externas, CTA) | `npm run verify:builds` |
| Juego Flutter | `cd game && flutter run` |
| APK debug | `cd game && flutter build apk --debug` |
| iOS sin firma | `cd game && flutter build ios --debug --no-codesign` |

## Pruebas

| Qué | Comando |
|---|---|
| Esquema y validación de los 20 niveles | `npm run validate:levels` |
| Motor TS, bot en los 20 niveles, replays, validador | `npm test` |
| Tipos estrictos (lint) | `npm run lint` |
| Playwright: deslizamientos reales, ganar, perder, CTA, vertical/horizontal (capturas en `docs/capturas`) | `npm --prefix playable run build:test && npm run e2e` |
| Flutter: motor, **replays idénticos a TS**, sesión, guardado, Bloc y widgets | `cd game && flutter test` |
| Análisis Flutter | `cd game && flutter analyze` |
| Todo (JS + Flutter) | `npm run test:all` |

### Un solo motor, dos implementaciones

El motor es determinista (tick a tick, RNG con semilla). Está escrito en TypeScript (`playable/src/engine`) y en Dart (`game/lib/engine`). El bot juega cada nivel en TS y graba las entradas y el hash del estado final en `shared/replays/`. Los tests de Flutter reproducen **esas mismas entradas** y exigen el mismo hash, así que cualquier divergencia entre motores rompe el test.

## Cómo crear un nivel

1. Edita `tools/make-levels.mjs`: añade un nivel con `add(id, mapa, meta, opciones, moviles)`. Mapa 15×25: `#` muro, `.` vacío, letras `a-z` portales (cada letra exactamente 2 veces). La zona de salida (x 6-8, y 15-21) debe quedar libre.
   - `meta`: `{ tipo: 'comer' | 'longitud' | 'puntos' | 'sobrevivir', n }`.
   - `opciones`: `wrap`, `intervaloBaseMs`, `comidas`, `dorada`, `poder`, `poderes`, `veneno`, `limiteTicks`…
   - `moviles`: `{ ruta: [[x,y],...], periodo, modo: 'bucle' | 'vaiven' }` (rutas ortogonales).
2. Añade sus textos `lvl.N.name` y `lvl.N.idea` en `shared/texts.json` y en los `.arb` de `game/lib/l10n`.
3. `npm run levels:build` genera el JSON, hace jugar al bot, calcula `par`, estrellas y límite de tiempo y graba el replay.
4. `npm run validate:levels && npm test` (el bot debe ganar y el replay debe reproducirse) y `npm run sync:game-assets` + `cd game && flutter test`.

## Cómo subir cada anuncio

`npm run build` deja en `playable/dist/`:

| Red | Qué subir | Llamada de CTA |
|---|---|---|
| AppLovin | `dist/applovin/index.html` | `mraid.open(url)` |
| Unity Ads | `dist/unity/index.html` | `mraid.open(url)` (espera `viewableChange`) |
| Meta | `dist/meta/index.html` | `FbPlayableAd.onCTAClick()` |
| Google Ads | `dist/google.zip` | `ExitApi.exit()` |
| TikTok | `dist/tiktok.zip` | `window.openAppStore()` |
| Mintegral | `dist/mintegral.zip` | `window.install()`, `gameReady`/`gameEnd` |
| Pruebas | `dist/test/index.html` | `window.open` |

Antes de subir:

1. **Sustituye las URLs de tienda** de `shared/stores.json` (hoy son ejemplos provisionales) y vuelve a construir.
2. Revisa `docs/redes.md`: hay requisitos **sin confirmar** (peso real en Google, `config.json` de TikTok, API de Mintegral, URL de `exitapi.js`).
3. Pasa el paquete por el validador oficial de cada red (no incluidos en este repositorio).
