# Misión: crear "Buzz Guard"

Actúa como equipo senior de juegos casuales móviles (programación, game design, arte 2D, QA y user acquisition). Construye de principio a fin un puzzle de "dibuja para proteger" con dos entregables: un anuncio jugable HTML5 y el juego móvil.

## 0. Forma de trabajar
- Trabaja de forma autónoma. Ante una duda menor, decide y anótalo en `DECISIONES.md`.
- Detente solo si necesitas credenciales, pagar algo, borrar archivos existentes o publicar.
- No hagas commit ni push.
- Escribe `PLAN.md` y continúa sin esperar aprobación.
- Mantén `PROGRESO.md` con cada fase para poder retomar en otra sesión.
- No marques nada como terminado sin haberlo ejecutado. No dejes TODOs, funciones vacías ni botones sin acción.
- Revisa las versiones estables actuales de las dependencias antes de fijarlas.

## 1. Concepto
Un personaje duerme en una hamaca en un patio caribeño. Es de noche y se fue la luz. El jugador dibuja una línea para protegerlo de los mosquitos. Al levantar el dedo, la línea cae con física y los mosquitos atacan. Si sobrevive 8 segundos, gana.

Objetivo: entenderse en 3 segundos sin leer, jugarse con un dedo y provocar "una vez más".

## 2. Estructura
```
/levels          JSON compartidos
/assets-src      SVG originales y script de exportación
/shared          config de física, textos y esquema de niveles
/playable        anuncio HTML5
/game            Flutter
/docs
```
Una sola fuente de verdad para niveles y parámetros.

## 3. Reglas
- Estados: `intro → esperando → dibujando → simulando → ganado | perdido`.
- Una sola línea continua por intento.
- La tinta se consume por distancia; al agotarse, el trazo se detiene.
- Un trazo menor que la longitud mínima se descarta sin gastar el intento.
- El trazo no puede atravesar personaje, obstáculos, criaderos ni bordes: se recorta en el punto de contacto.
- Procesa un solo puntero; ignora el multitáctil. Maneja `pointercancel`.
- Se pierde si un mosquito toca al personaje, o si este recibe un golpe fuerte o cae en un peligro.
- Los mosquitos aparecen escalonados desde los criaderos 0.4 s después de soltar.
- Estrellas: 3 si usa ≤40 % de la tinta, 2 si ≤70 %, 1 en los demás casos. Umbrales configurables por nivel.
- Reinicio inmediato, en menos de 300 ms.

## 4. Física (valores iniciales, ajústalos jugando y documenta)
- Escala: 50 px = 1 m en un mundo lógico de 720×1280.
- Paso fijo de 1/60 s con acumulador; interpola al renderizar.
- Gravedad: 9.8 m/s².
- Línea: simplificar con Ramer-Douglas-Peucker; cuerpo dinámico único compuesto por segmentos con grosor; ancho 14 px; densidad 2.0; fricción 0.6; restitución 0.05. Máximo 60 segmentos.
- Mosquito: círculo de radio 13 px; sin gravedad; velocidad máxima 4 m/s; fuerza limitada; separación entre ellos; ruido aleatorio con semilla fija.
- Búsqueda de ruta: campo de flujo sobre una cuadrícula, recalculado cada 200 ms, para rodear la línea. Si no hay ruta, empujan en grupo el punto más cercano.
- Usa CCD o subpasos para evitar que atraviesen la línea.
- Simulación determinista dentro de cada motor.
- planck.js y Forge2D pueden comportarse distinto: calibra y valida cada nivel en ambos.

## 5. Niveles
Esquema JSON validado: `id`, `version`, `duracion`, `tinta`, `personaje`, `criaderos` (posición, cantidad, intervalo), `obstaculos`, `peligros`, `umbralesEstrellas`, `trazoSolucion`, `pista`.

20 niveles:
- 1-3: un criadero, enseñar a cubrir.
- 4-7: dos criaderos.
- 8-11: plataformas inclinadas; la línea puede resbalar.
- 12-15: peligros (agua, fogata, cactus).
- 16-19: poca tinta y objetos móviles.
- 20: nivel final con enjambre grande.

Cada nivel introduce o combina una sola idea. Debe tener solución con margen (que tolere desplazar el trazo ±8 px). Crea un test que reproduzca cada `trazoSolucion` y confirme la victoria, y que confirme la derrota sin dibujar.

## 6. Arte y sensación de juego
- Estética de anuncio casual: colores saturados, formas redondeadas, contorno oscuro grueso, sombras simples.
- Todo original, en SVG o por código. No copiar personajes, marcas, música ni recursos de otros juegos.
- Paleta: noche azul/morada, hamaca de colores cálidos, tinta amarilla brillante.
- Personaje con estados: dormido (respira, "Zzz"), alerta, asustado, feliz, picado (ronchas caricaturescas, sin nada gráfico).
- Mosquitos grandes, expresivos, con alas animadas.
- Al dibujar: brillo en la línea, sonido de trazo y barra de tinta que cambia de color.
- Al golpear la línea: partículas y squash.
- Ganar: confeti, estrellas una a una, vibración corta.
- Perder: zoom al personaje, sacudida suave y botón grande de reintentar.
- Cuenta regresiva grande en los últimos 3 s.
- Sonidos sintetizados con Web Audio / archivos generados por script. Zumbido que sube con la cercanía. Nada de audio antes del primer toque.
- Pantallas respetan safe areas; botones de al menos 48 px.
- No depender solo del color; opción de reducir sacudidas.

## 7. Playable HTML5
Stack: TypeScript estricto, Canvas 2D, planck.js, Vite. Sin frameworks de UI.

Guion (20-30 s):
1. 0 s: escena visible y mano animada que muestra un trazo. Sin menú ni pantalla de carga larga.
2. Nivel 1, casi imposible de fallar si se cubre al personaje.
3. Nivel 2, con dos criaderos y tensión real.
4. Pantalla final: icono, nombre, estrellas y botón "Jugar gratis".
- Tras 2 derrotas, ofrecer pista y CTA, sin obligar.
- Sin interacción en 5 s, vuelve la mano tutorial.
- Botón de descarga pequeño y persistente, lejos de la zona de dibujo y del botón de cierre de la red.

Requisitos:
- Un solo HTML autocontenido por red, objetivo < 2 MB.
- Sin peticiones externas, salvo el SDK que una red exija.
- Interactivo en menos de 2 s; 60 fps en gama media, nunca menos de 30.
- Vertical y horizontal; redimensionar sin perder el estado.
- Pausar física y audio al ocultarse.
- Nunca abrir la tienda sin un toque en el CTA. Sin botones de cierre falsos.
- Sin `localStorage` obligatorio.
- Mecánica y arte fieles al juego real.

Redes: adaptador `AdNetwork { ready, onVisibility, openStore, gameEnd }`.
- AppLovin y Unity: `mraid.open(url)`.
- Meta: `FbPlayableAd.onCTAClick()`.
- Google: `ExitApi.exit()`, ZIP.
- TikTok: `window.openAppStore()`.
- Mintegral: `window.install()`, `gameReady`/`gameEnd`, ZIP.
- Web de pruebas: `window.open`.

Antes de implementar, verifica cada requisito en la documentación oficial (peso, empaquetado, MRAID, orientación, audio). Guarda tabla con enlace y fecha en `docs/redes.md`; marca lo no confirmado. URLs de tienda en `shared/config`, claramente marcadas como provisionales.

## 8. Juego Flutter
- Flutter estable, Android e iOS, Flame + flame_forge2d.
- Clean Architecture ligera por features; Bloc para menús, progreso y ajustes. La simulación vive en Flame, no en Bloc.
- Pantallas: splash, inicio, selector de niveles, juego, victoria, derrota, pausa, ajustes, privacidad (texto provisional).
- Guardado local versionado: niveles desbloqueados, estrellas y ajustes. Debe tolerar datos corruptos.
- Pista por nivel que muestra el trazo solución.
- Español e inglés con archivos de localización.
- Interfaces `AdsService` y `AnalyticsService` con implementación vacía registrada. Sin SDK reales.
- Eventos: `level_start`, `stroke_end`, `level_win`, `level_fail`, `retry`, `hint`.
- Sin permisos innecesarios ni recolección de datos.

## 9. Pruebas
- Unitarias: tinta, simplificación del trazo, estrellas, estados, carga de niveles, guardado.
- Bloc y widgets: menús, selector, victoria y derrota.
- Soluciones de los 20 niveles en ambos motores.
- Playable con Playwright: toques simulados, ganar, perder, CTA (simulado), vertical y horizontal. Capturas en `docs/capturas`; revísalas y corrige.
- Verificador de build: peso, URLs externas y llamada CTA correcta.
- CI en GitHub Actions: lint, tests y builds.

## 10. Fases (no avances si la anterior falla)
1. Plan, estructura y esquema de niveles.
2. Prototipo gris: dibujar, física y mosquitos en 1 nivel.
3. Diversión: ajustar física y feedback; probar 10 trazos distintos.
4. Arte y audio.
5. Playable completo y builds por red.
6. Juego Flutter y 20 niveles.
7. QA, rendimiento y documentación.

## 11. Criterios de aceptación
- [ ] `npm run build` genera todos los builds y reporta el peso.
- [ ] `npm test` en verde.
- [ ] `flutter analyze` sin problemas y `flutter test` en verde.
- [ ] APK debug compila; iOS compila sin firma si el entorno lo permite.
- [ ] Los 20 niveles pasan el test de solución.
- [ ] El playable se completa de principio a fin con toques.
- [ ] README con instalación, ejecución, pruebas, cómo crear un nivel y cómo subir cada anuncio.

## 12. Reporte final
Entrega: qué funciona (con evidencia), qué no se pudo probar (dispositivos reales, validadores de redes), decisiones tomadas, pendientes y los comandos para probarlo en menos de 2 minutos.

Empieza ahora por la fase 1.
