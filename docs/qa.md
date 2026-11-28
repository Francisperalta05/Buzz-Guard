# QA y rendimiento

Fecha: 2026-11-28, Mac con Apple Silicon (escritorio, no móvil).

## Qué se verificó y cómo

| Área | Evidencia |
|---|---|
| Niveles | `npm run validate:levels` (Ajv + reglas semánticas + alcance de celdas) y 27 tests de raíz |
| Motor TypeScript | 47 tests Vitest: movimiento, cola de giros, colisiones, escudo, combo, dorada, veneno, velocidad, imán, lento, portales, móviles (incluido el cruce), metas, límite de tiempo, estrellas, determinismo y `clone()` |
| Los 20 niveles | El bot gana los 20, sin tocar nada se pierde en los 20 y el replay guardado se reproduce con el mismo hash |
| Motor Dart | `flutter test`: 40 replays (ganar + perder sin tocar) y reglas; **mismo hash final que TypeScript en los 20 niveles** |
| Anuncio jugable | Playwright con Chrome real (6 tests): partida completa con deslizamientos reales siguiendo al bot, CTA solo con toque, 2 derrotas → pista/CTA, mano a los 5 s, vertical/horizontal sin perder estado, pausa al ocultar, multitáctil ignorado |
| Capturas | `docs/capturas/*.png`, revisadas a mano; se corrigieron el icono de la pantalla final (coordenadas), los muros que se veían bajo la tarjeta final y los botones de pista/CTA oscurecidos por el velo de «Game over» |
| Builds | `npm run build` + `tools/verify-builds.mjs`: 37 KB (13 KB gzip) por red, 0 peticiones externas salvo `exitapi.js` en Google, CTA correcta |
| Flutter | `flutter analyze` sin problemas; 71 tests (motor, replays, sesión, guardado corrupto, Bloc, widgets); APK debug e iOS sin firma compilan |
| App Flutter en pantalla | Simulador iPhone 16 Pro: splash, menú, selector de niveles, partida con deslizamientos reales y Game over |

Los tests de widgets encontraron un desbordamiento real de los botones del menú en pantallas de 400 px, ya corregido.

## No probado (limitaciones)

- **Dispositivos reales** (Android e iOS físicos) y rendimiento 60 fps en gama media. El render usa `shadowBlur` (web) y `MaskFilter` (Flutter) en cada segmento: es lo primero que habría que medir en un móvil modesto.
- **Validadores oficiales** de las redes y los puntos «sin confirmar» de `docs/redes.md`.
- **Audio**: el anuncio tiene sonidos sintetizados (sin probar a oído); **el juego Flutter no tiene audio** (el ajuste «Sonido» se guarda pero aún no controla nada) y usa solo vibración háptica.
- **Dificultad real** de los niveles con jugadores humanos (ver `docs/niveles.md`).
- Lector de pantalla (hay etiquetas semánticas, sin probar con VoiceOver/TalkBack) y el anuncio en horizontal con partida en curso más allá de la captura.
- El CI de GitHub Actions está escrito pero **no se ha ejecutado**.
