# PROGRESO

## Fase 1 – Plan, estructura y esquema: COMPLETA
- [x] Versiones estables revisadas (ver PLAN.md)
- [x] Carpetas creadas
- [x] PLAN.md, DECISIONES.md
- [x] `shared/level.schema.json`, `physics.json`, `texts.json`, `stores.json`
- [x] `tools/level-validator.mjs` + CLI; `levels/nivel_01.json`
- [x] `npm test` (8/8) y `npm run validate:levels` ejecutados en verde
- [x] `docs/redes.md` creado (conflictos y pendientes marcados)

## Fase 2 – Prototipo gris: COMPLETA
- [x] `playable/src/core`: geometría, trazo (tinta, recorte, mínimo), RDP (≤60 segmentos), estrellas, estados, campo de flujo, simulación planck.js determinista
- [x] `playable/src`: controlador `Game`, render Canvas gris con interpolación, entrada de un solo puntero (multitáctil ignorado, `pointercancel` descarta sin gastar intento)
- [x] Nivel 1: pierde sin dibujar (mosquito a los ~5.3 s); gana con la solución y con desplazamientos de ±8 px
- [x] 17 tests (`npm test`) y `tsc --noEmit` en verde; `vite build` OK
- [x] Verificado en navegador (dibujar, simular, ganar con 3 estrellas, reintento con toque, multitáctil, cancelación)
- Pendiente de fase 3: ajustar sensación/física, probar 10 trazos distintos

## Fase 3 – Diversión: COMPLETA (parte de código)
- [x] 10 trazos distintos probados en el nivel 1 (2 ganan, 8 pierden por mosquito o golpe fuerte); fijados como tests de regresión
- [x] `golpeFuerte` 2.5 → 4.0 m/s: con 2.5 casi cualquier línea que cae cerca del personaje era derrota inmediata
- [x] Feedback: brillo en la línea, partículas y squash de mosquito al golpear la línea, sacudida al perder (respeta `prefers-reduced-motion`), barra de tinta amarilla→naranja→roja, cuenta de tiempo
- [x] 28 tests en verde
- No hecho aún (fase 4): sonido de trazo, zumbido, vibración al ganar, confeti, estrellas una a una, zoom al perder, cuenta regresiva grande (necesitan arte/audio)

## Fase 4 – Arte y audio: COMPLETA (verificación visual parcial)
- [x] `assets-src/build.mjs` genera 8 SVG originales (`assets-src/svg/`) y `playable/src/art/sprites.ts`: personaje en 5 estados (dormido, alerta, asustado, feliz, picado con ronchas), mosquito grande con alas animadas por código, criadero
- [x] Fondo nocturno (luna, palmeras, casa apagada, luces apagadas, patio) y peligros (agua, fogata, cactus) dibujados por código
- [x] Audio Web Audio sintetizado (`audio.ts`): trazo, caída, golpes, zumbido que sube con la cercanía, cuenta, estrellas, victoria, derrota; el contexto nace en el primer toque; se suspende al ocultar la página
- [x] Feedback: personaje respira/Zzz/tiembla, cuenta regresiva grande 3-2-1, confeti, estrellas una a una, vibración, zoom y sacudida al perder, botón grande de reintentar (guarda de 350 ms), safe area superior
- [x] 33 tests en verde, `tsc` limpio, `vite build` OK (252 kB JS)
- Visto en navegador: pantalla de espera, dibujo y simulación con mosquitos. NO se llegó a ver en pantalla la victoria/derrota ya reubicadas (el panel quedó oculto); cubierto por tests de lógica. Se revisará con Playwright en la fase 5.
- Sin probar: sonido real a oído, vibración en dispositivo

## Fase 5 – Playable completo y builds por red: COMPLETA
- [x] Nivel 2 (dos criaderos) y test genérico por nivel (`levels.test.ts`): pierde sin dibujar y gana con `trazoSolucion` ±8 px
- [x] Guion (`flow.ts`): mano tutorial desde 0 s → nivel 1 → nivel 2 → pantalla final (icono, nombre, estrellas, «Jugar gratis»); 2 derrotas seguidas ofrecen Pista y CTA sin obligar; 5 s sin interacción vuelve la mano; botón de descarga persistente abajo-izquierda
- [x] Adaptadores `AdNetwork { ready, onVisibility, openStore, gameEnd }` (`net/adapter.ts`): AppLovin/Unity (MRAID), Meta, Google, TikTok, Mintegral y web de pruebas
- [x] `npm run build` genera 7 builds autocontenidos (254 KB, 59 KB gzip) + `google.zip`, `tiktok.zip`, `mintegral.zip`; `tools/verify-builds.mjs` comprueba peso < 1 MB, cero peticiones externas (salvo exitapi.js de Google) y la llamada de CTA de cada red
- [x] Playwright (Chrome real, 6 tests): flujo completo con CTA simulado, derrotas+pista, mano a los 5 s, vertical/horizontal sin perder estado, pausa al ocultar, multitáctil ignorado
- [x] Capturas en `docs/capturas/` revisadas; corregido: la pantalla final dejaba ver «You did it!» debajo; la intro de 0.5 s tragaba el primer toque (ahora el anuncio es interactivo desde el primer frame)
- No probado: validadores oficiales de cada red, dispositivos reales, rendimiento 60 fps en gama media (fase 7)

## Fase 6 – Flutter y 20 niveles: COMPLETA
- [x] Niveles 3-20 generados con buscador automático (`playable/scripts/level-defs.ts` + `zsolve.test.ts`) y validados: pierden sin dibujar y ganan con la solución ±8 px en **planck.js y Forge2D**; el nivel 10 se rehízo porque en Forge2D perdía por golpe fuerte
- [x] `game/`: Flame + Forge2D (Box2D 3 nativo), Clean Architecture ligera por features, Bloc (progreso, ajustes, UI de partida), get_it, guardado versionado tolerante a datos corruptos, l10n es/en, `AdsService`/`AnalyticsService` vacíos con los 6 eventos
- [x] Pantallas: splash, inicio, selector, juego, victoria, derrota, pausa, ajustes, privacidad (texto provisional)
- [x] `flutter analyze` sin problemas, 74 tests en verde, APK debug (264 s) e iOS sin firma compilan; probado en simulador iPhone 16 Pro

## Fase 7 – QA, rendimiento y documentación: COMPLETA
- [x] CI en `.github/workflows/ci.yml` (lint, tests, builds, e2e, Flutter, APK, iOS sin firma) — **no ejecutado en GitHub todavía**
- [x] README, `docs/fisica.md`, `docs/qa.md` con rendimiento y limitaciones

## Cómo retomar
`cd buzz_guard && npm install && npm --prefix playable install && npm test`. Todas las fases hechas. Pendientes en `docs/qa.md`.
