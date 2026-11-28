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

## Cómo retomar
`cd buzz_guard && npm install && npm --prefix playable install && npm test`. Siguiente: fase 5 (playable completo, adaptadores por red, Playwright).
