# PLAN – Buzz Guard

Fuente de verdad: `PROMPT_buzz_guard.md`. Este plan se ejecuta sin esperar aprobación.

## Estructura
```
levels/       nivel_01..20.json (única fuente de niveles)
shared/       physics.json, texts.json, stores.json, level.schema.json
assets-src/   SVG originales + script de exportación
playable/     TypeScript + Canvas 2D + planck.js + Vite
game/         Flutter + Flame + flame_forge2d
tools/        validador de niveles, verificador de build
tests/        tests de raíz (vitest)
docs/         redes.md, capturas/, física, créditos
```

## Versiones verificadas (2026-11-27)
Node 24.14 · npm 11.12 · Flutter 3.50.1 / Dart 3.14.0 ·
planck 1.5.1 · vite 8.4.0 · typescript 7.0.2 · vitest 5.1.2 · playwright 1.65.1 · ajv 8.20.0 ·
flame 1.38.2 · flame_forge2d 0.20.0 · flutter_bloc 9.1.2 · get_it 9.3.0 · shared_preferences 2.5.6.
(Se revalidan en la fase que las use; la compatibilidad flame ↔ flame_forge2d se comprueba al crear `game/`.)

## Fases
| # | Fase | Salida | Puerta |
|---|------|--------|--------|
| 1 | Plan, estructura, esquema | carpetas, schema, validador, nivel 1, tests | `npm test` verde |
| 2 | Prototipo gris | dibujo, física, mosquitos, estados en 1 nivel (playable, formas simples) | tests de núcleo + ganar/perder sin dibujar |
| 3 | Diversión | ajuste de física, feedback, 10 trazos probados | tabla de trazos en DECISIONES.md |
| 4 | Arte y audio | SVG, sprites, Web Audio sintetizado | revisión de capturas |
| 5 | Playable completo | guion 20-30 s, adaptadores por red, build y verificador | Playwright + verificador |
| 6 | Flutter y 20 niveles | app, Bloc, guardado, l10n, niveles 2-20 | solución de 20 niveles en ambos motores |
| 7 | QA y docs | CI, rendimiento, README, reporte | criterios de aceptación §11 |

## Decisiones de arquitectura
- Lógica de simulación pura (sin DOM) en `playable/src/core` para poder testearla en Node con planck.js.
- Flutter replica la simulación con Forge2D leyendo los mismos JSON (copiados/ensamblados como asset por script, no duplicados a mano).
- Todos los parámetros de física salen de `shared/physics.json`.
- Cada nivel se valida con `tools/validate-levels.mjs` (esquema + reglas semánticas).

## Riesgos
- planck.js y Forge2D divergen → calibrar y validar cada nivel en ambos.
- Requisitos de las redes publicitarias cambian → `docs/redes.md` con fecha y estado de verificación.
- Sin dispositivos reales ni validadores oficiales de red en este entorno → se reportará como no probado.
