# DECISIONES

| Fecha | Decisión | Motivo |
|-------|----------|--------|
| 2026-11-27 | Esquema con claves en español (`criaderos`, `trazoSolucion`…) tal como pide el prompt | Fidelidad al prompt |
| 2026-11-27 | JSON Schema 2020-12 + Ajv 8 (modo estricto) y reglas semánticas aparte en `tools/level-validator.mjs` | El esquema no expresa longitud del trazo ≤ tinta, ni pistas existentes en textos |
| 2026-11-27 | Coordenadas de niveles en px lógicos 720×1280, origen arriba-izquierda | Misma convención en canvas y Flame |
| 2026-11-27 | `tinta` en px de longitud de trazo; umbrales de estrellas por nivel como fracción (`tres`, `dos`) | Spec §3, configurables por nivel |
| 2026-11-27 | `pista` es clave de texto; la pista visual es `trazoSolucion` | Spec §8: la pista muestra el trazo solución |
| 2026-11-27 | Obstáculos: `plataforma` y `bloque`, con `angulo` y `movil` opcionales; peligros: `agua`, `fogata`, `cactus` | Cubre niveles 8-19 |
| 2026-11-27 | Máx. 4 criaderos y 40 mosquitos por criadero | Rendimiento del enjambre del nivel 20 |
| 2026-11-27 | Un único `package.json` en la raíz para validador y tests; `playable/` tendrá el suyo | Simplicidad |
| 2026-11-27 | `nivel_01.json` tiene `trazoSolucion` provisional; se valida con simulación en fase 2/3 y se ajusta | La simulación aún no existe |
| 2026-11-27 | `stores.json` marcado `provisional: true` | Spec §7 |
| 2026-11-27 | Objetivo de peso < 1 MB por build | Google puede limitar a 1 MB; ver docs/redes.md |
| 2026-11-27 | `fuerzaMax` del mosquito 3 N (antes 14), `criadero.radio` 24 px, `golpeFuerte` 2.5 m/s (Δv del personaje por impulso de la línea) | Valores calibrados con el nivel 1 |
| 2026-11-27 | Nivel 1: tinta 800, umbrales 0.6/0.8, solución en tienda de campaña (200,840)-(360,690)-(520,840), uso 439 px | La solución debe poder dar 3 estrellas; con apex bajo (h<150) la línea golpea al personaje al caer |
| 2026-11-27 | Personaje = caja dinámica con rotación fija, densidad 1; mosquitos sin colisión entre sí (`filterGroupIndex -1`) | Simplicidad y rendimiento |
| 2026-11-27 | Los peligros no bloquean el trazo (solo personaje, obstáculos, criaderos y bordes) | Permite tapar agua/fuego con la línea |
| 2026-11-27 | Campo de flujo con `Float64Array` | Con `Float32Array` el Dijkstra re-expandía nodos por redondeo y agotaba la memoria |
| 2026-11-27 | `subpasosMosquito`=2: cada paso fijo se divide en 2 subpasos de planck; línea y mosquitos con `bullet` (CCD) | Evitar atravesar la línea |
| 2026-11-27 | `golpeFuerte` = 4.0 m/s | Con 2.5 una línea cayendo cerca del personaje perdía casi siempre; con 4.0 solo pierden las caídas violentas |
| 2026-11-27 | Sacudida desactivable con `prefers-reduced-motion` (`Game.reduceMotion`); el ajuste visible llega con la UI | Accesibilidad |
| 2026-11-27 | Arte 100 % original generado por código (SVG por plantilla en `assets-src/build.mjs`), sin recursos externos | Spec §6 |
| 2026-11-27 | Sprites embebidos como cadenas SVG y rasterizados a canvas 2x al cargar | Un solo HTML autocontenido, peso mínimo |
| 2026-11-27 | Mosquito dibujado a 1.3x del tamaño físico (cuerpo ≈ hitbox con alas) | «Mosquitos grandes y expresivos» |
| 2026-11-27 | Botón de reintentar abajo (y=1060) y mosquitos se esfuman al ganar | No tapar al personaje feliz |
| 2026-11-27 | Los toques tras ganar/perder se ignoran 350 ms | Evitar reinicios accidentales; el reinicio en sí tarda ~2 ms |
| 2026-11-27 | El anuncio salta el estado `intro` (el juego Flutter lo conserva) | El primer toque debe valer desde el segundo 0 |
| 2026-11-27 | Mismo build para todas las redes salvo `__NETWORK__` y, en Google, `exitapi.js` | Una sola fuente; el verificador lo comprueba |
| 2026-11-27 | Mintegral: ZIP con `buzz_guard.html` (nombre idéntico) y `gameReady`/`gameEnd`/`install` si existen | Solo fuentes de terceros; sin confirmar |
| 2026-11-27 | TikTok: `config.json` con `playable_orientation: 0` | Valor PROVISIONAL, sin confirmar en documentación oficial |
| 2026-11-27 | Horizontal: se mantiene el mundo 720×1280 centrado y escalado a la altura, con laterales de fondo oscurecido | Conserva mecánica y estado idénticos; cada banda vertical en móviles muy alargados es fondo |
| 2026-11-27 | Botones táctiles ≥ 56 px CSS calculados con la escala real | Spec §6 (≥ 48 px) |
| 2026-11-27 | Flutter: `package:material_ui` (Flutter 3.50 separó Material) y delegados `GlobalMaterialLocalizations.delegates` | Evita APIs deprecadas |
| 2026-11-27 | Forge2D 0.15 es Box2D v3 por FFI (eventos de contacto/hit, no listeners): golpe fuerte = `approachSpeed` > 4 m/s | Diferencia real con planck |
| 2026-11-27 | `GameSession` (reglas) separada de `BuzzGame` (Flame, solo render/entrada) y de Bloc (menús) | La simulación vive en Flame/Forge2D, no en Bloc |
| 2026-11-27 | Flutter sin audio | Fuera del alcance mínimo del prompt para el juego; el audio del playable sí existe |
| 2026-11-27 | Tinta por tramos: 3-7 = solución/0.38; 8-15 = 600 px; 16-19 = 360 px; 20 = 400 px | Más poca tinta a medida que avanzan los niveles |
| 2026-11-27 | `l10n` generado excluido del análisis | El generador de Flutter aún usa delegados deprecados |
