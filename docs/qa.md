# QA y rendimiento

Fecha de las mediciones: 2026-11-27, Mac con Apple Silicon (escritorio, no móvil).

## Qué se verificó y cómo

| Área | Evidencia |
|---|---|
| Esquema y 20 niveles | `npm run validate:levels` (Ajv + reglas semánticas) |
| Mecánica del playable | 78 tests Vitest (trazo, tinta, recorte, RDP, estrellas, estados, guion, audio sin contexto) |
| 20 niveles en planck.js | `levels.test.ts`: pierde sin dibujar, gana con `trazoSolucion` ±8 px |
| 20 niveles en Forge2D | `game/test/solutions_test.dart`: lo mismo con Box2D 3 nativo |
| Playable de principio a fin | Playwright (Chrome real, 6 tests): flujo completo con CTA simulado, 2 derrotas → pista/CTA, mano a los 5 s, vertical/horizontal sin perder estado, pausa al ocultar, multitáctil ignorado |
| Capturas | `docs/capturas/*.png` revisadas a mano; se corrigieron la pantalla final (transparencia de la victoria) y la intro que tragaba el primer toque |
| Builds | `npm run build` + `tools/verify-builds.mjs`: 254 KB/59 KB gzip por red, 0 peticiones externas (salvo `exitapi.js` en Google), CTA correcta |
| Flutter | `flutter analyze` sin problemas; `flutter test` 74 tests (núcleo, sesión, guardado corrupto, Bloc, widgets, 20 niveles); APK debug y iOS sin firma compilan |
| App Flutter en pantalla | Simulador iPhone 16 Pro: splash, inicio, partida, dibujo con gesto, mosquitos, cuenta 3-2-1 y victoria con estrellas |

## Rendimiento de la simulación (por paso fijo de 16.6 ms)

| Nivel | Mosquitos máx. | planck.js (media / p95 / máx) | Forge2D (media / p95 / máx) |
|---|---|---|---|
| 1 | 6 | 0.18 / 0.61 / 5.6 ms | 0.10 / 0.24 / 6.1 ms |
| 2 | 12 | 0.12 / 0.41 / 1.9 ms | 0.05 / 0.20 / 2.3 ms |
| 20 | 40 | 0.39 / 1.05 / 28.3 ms | 0.10 / 0.29 / 1.3 ms |

La media es de 1-3 % del presupuesto de un frame. Hay picos aislados (28 ms en planck, nivel 20) que coinciden con el recálculo del campo de flujo o el arranque de la JIT; el acumulador limita a 5 pasos por frame para que un pico no se convierta en espiral. **Medido en escritorio**: en un móvil de gama media será varias veces más lento y no se ha probado.

## No probado (limitaciones)

- **Dispositivos reales** (Android e iOS físicos) y rendimiento de 60 fps / mínimo 30 fps en gama media.
- **Validadores oficiales** de AppLovin, Unity, Meta, Google, TikTok y Mintegral, y los puntos «sin confirmar» de `docs/redes.md`.
- **Audio a oído** y vibración háptica en dispositivo: solo hay tests de lógica; el audio del juego Flutter no se implementó (solo el del playable).
- **Accesibilidad con lector de pantalla** (hay etiquetas semánticas, no se probó con VoiceOver/TalkBack).
- **Pantalla de victoria y derrota** del playable en horizontal.
- **Diseño de niveles**: las 20 soluciones son parecidas (ver `docs/fisica.md`); falta jugar los niveles a mano para valorar la dificultad real.
- El juego Flutter no usa las ilustraciones SVG del anuncio (dibuja una versión equivalente por código), así que el arte no es idéntico píxel a píxel.
