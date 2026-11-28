# Buzz Guard

Puzzle casual de «dibuja para proteger». Un personaje duerme en una hamaca en un patio caribeño, se fue la luz y llegan los mosquitos. Dibujas **una línea**; al soltar el dedo cae con física, los mosquitos atacan y, si el personaje aguanta 8 segundos, ganas.

Dos entregables que comparten niveles y parámetros:

| Carpeta | Qué es |
|---|---|
| `playable/` | Anuncio HTML5 jugable (TypeScript estricto, Canvas 2D, planck.js, Vite). Un HTML por red publicitaria. |
| `game/` | Juego móvil Flutter (Flame + Forge2D, Bloc, Android e iOS). |
| `levels/` | **Fuente única** de los 20 niveles (JSON). |
| `shared/` | Física, textos, esquema de niveles y URLs de tienda (provisionales). |
| `assets-src/` | Generador de los SVG originales. |
| `tools/` | Validador de niveles, verificador de builds, sincronizador de assets. |
| `docs/` | Redes publicitarias, física, QA y capturas. |

## Requisitos

- Node 24 y npm 11
- Flutter estable (probado con 3.50.1 / Dart 3.14) con toolchain C (Xcode / NDK): Forge2D compila Box2D nativo
- Google Chrome instalado (los tests e2e usan el Chrome del sistema, no descargan navegadores)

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
Abre la URL que imprime Vite y dibuja una «tienda de campaña» sobre el personaje. Para el juego Flutter:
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
| Esquema y validación de niveles | `npm run validate:levels` |
| Unitarias + 20 niveles en planck.js | `npm test` |
| Tipos estrictos (lint) | `npm run lint` |
| Playwright (toques simulados, ganar, perder, CTA, vertical/horizontal; capturas en `docs/capturas`) | `npm run build:test --prefix playable && npm run e2e` |
| Flutter: unitarias, Bloc, widgets y 20 niveles en Forge2D | `cd game && flutter test` |
| Análisis Flutter | `cd game && flutter analyze` |
| Todo (JS + Flutter) | `npm run test:all` |

## Cómo crear un nivel

1. Copia `levels/nivel_02.json` a `levels/nivel_NN.json` (`NN` con dos dígitos; el `id` debe coincidir).
2. Edita los campos (coordenadas en px del mundo 720×1280, origen arriba-izquierda, `y` hacia abajo; 50 px = 1 m):
   - `tinta`: longitud máxima del trazo en px. `duracion`: segundos a sobrevivir (8).
   - `personaje`, `criaderos` (`x`, `y`, `cantidad`, `intervalo`, `retraso`), `obstaculos` (`plataforma` o `bloque`, `angulo`, `movil`), `peligros` (`agua`, `fogata`, `cactus`).
   - `umbralesEstrellas`: fracción máxima de tinta para 3 y 2 estrellas.
   - `trazoSolucion`: polilínea que gana con margen; `pista`: clave de `shared/texts.json` (y de los `.arb` de Flutter).
3. Valida el esquema: `npm run validate:levels`.
4. Encuentra/ajusta una solución con margen de ±8 px: `SOLVE=1 npx vitest run src/test/zsolve.test.ts` dentro de `playable/` (lee `playable/scripts/level-defs.ts`), o dibújala a mano.
5. Comprueba en ambos motores: `npm test` (planck.js) y `cd game && flutter test` (Forge2D). Cada nivel debe **perder sin dibujar** y **ganar con `trazoSolucion` desplazado ±8 px** en los dos.
6. `npm run sync:game-assets` copia los JSON a `game/assets/`.

> planck.js (Box2D 2.x) y Forge2D (Box2D 3) se comportan distinto. Si un nivel pasa en uno y falla en el otro, busca otra solución válida en ambos (ver `docs/fisica.md`).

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

## Decisiones, plan y estado

`PLAN.md`, `DECISIONES.md` y `PROGRESO.md` recogen el plan, las decisiones tomadas y el estado de cada fase.
