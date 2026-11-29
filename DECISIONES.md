# DECISIONES

| Fecha | Decisión | Motivo |
|-------|----------|--------|
| 2026-11-28 | Pivot de Buzz Guard a **Gusano Neón** (Snake moderno). Buzz Guard queda en el historial de git (commit `59ddda4`) | Los 20 niveles anteriores se resolvían todos con el mismo trazo; el usuario los encontró aburridos |
| 2026-11-28 | Motor **determinista por ticks** (sin reloj), RNG mulberry32 con semilla por nivel y hash FNV-1a del estado | Permite bot, replays y verificar dos implementaciones |
| 2026-11-28 | Dos implementaciones del motor (TypeScript para el anuncio, Dart para la app) comprobadas con **replays del bot con el mismo hash** | Sin duplicar niveles ni reglas a mano: `shared/rules.json` y `levels/` son la única fuente |
| 2026-11-28 | Niveles como **mapas ASCII** 15×25 generados por `tools/make-levels.mjs`, validados y luego jugados por el bot | Variedad real (mapas, metas, mecánicas) y comprobación automática |
| 2026-11-28 | Mecánicas: portales (a-z por parejas), bordes conectados, guardias móviles (ruta ortogonal, periodo, bucle/vaivén), veneno, comida dorada con caducidad, poderes (escudo, imán, lento), combo ×5, límite de tiempo | «Moderno con poderes» |
| 2026-11-28 | Giros con **cola de 2 entradas** y sin media vuelta; la partida arranca con el primer deslizamiento | Buen control táctil; en el anuncio nadie pierde sin haber tocado |
| 2026-11-28 | El escudo absorbe un choque (incluido el borde sin wrap, que lo atraviesa) | Poder útil y fácil de entender |
| 2026-11-28 | Estrellas por pasos (1.6×/2.6× el par del bot); en «Resistencia», por puntos | Premia la eficiencia |
| 2026-11-28 | Anuncio: 2 niveles reales del juego con meta corta (comer 4 y comer 5 con portales) + pantalla final | 20-30 s de juego fiel al producto |
| 2026-11-28 | Anuncio reutiliza adaptadores de red, builds, verificador y Playwright de la versión anterior; mundo 720×1280 con la rejilla de 40 px | Menos riesgo |
| 2026-11-28 | Flutter sin Forge2D ni Box2D: el motor es Dart puro y Flame solo dibuja | El gusano no necesita física; más rápido de compilar y probar |
| 2026-11-28 | Flutter: `package:material_ui` (Flutter 3.50 separó Material) y `GlobalMaterialLocalizations.delegates` | Evita APIs deprecadas |
| 2026-11-28 | Flutter sin audio; el anuncio sí lo tiene | Alcance; queda como pendiente |
| 2026-11-28 | Sin atribución de herramientas externas en commits ni PRs (petición del usuario) | Privacidad del autor |
| 2026-11-27 | Objetivo de peso < 1 MB por build | Google puede limitar a 1 MB; ver `docs/redes.md` |
| 2026-11-28 | Bundle ID / applicationId: `com.neonworm.snake` (Android e iOS), sin nombre personal. Permanente una vez publicado | Los stores rechazan `com.example` |
| 2026-11-28 | Niveles 21+ descargables desde un servidor privado (Nginx en TrueFondo, ruta secreta + clave `X-Game-Key`), con manifest SHA-256, caché local y respaldo empaquetado. URL y clave por `--dart-define`, nunca en git | Añadir niveles sin publicar versión; los niveles nuevos no son públicos |
