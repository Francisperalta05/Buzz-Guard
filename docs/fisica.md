# Física y calibración

Parámetros en `shared/physics.json` (única fuente, leída por el playable y por Flutter).

| Parámetro | Valor | Nota |
|---|---|---|
| Escala | 50 px = 1 m, mundo 720×1280 | |
| Paso | 1/60 s fijo con acumulador, interpolación al render, 2 subpasos | |
| Gravedad | 9.8 m/s² (eje y hacia abajo) | |
| Línea | ancho 14 px, densidad 2.0, fricción 0.6, restitución 0.05, ≤ 60 segmentos, RDP 3 px | cuerpo único con cajas + círculos en los vértices, `bullet` (CCD) |
| Mosquito | radio 13 px, v máx 4 m/s, fuerza máx 3 N, separación 30 px, ruido 0.6, semilla 20260101 | sin gravedad, sin colisión entre mosquitos |
| Búsqueda de ruta | celda 20 px, recalculo cada 200 ms, Dijkstra 8 vecinos | sin ruta → empujan el punto más cercano de la línea |
| Golpe fuerte | 4.0 m/s | planck: Δv del personaje por impulso; Forge2D: `approachSpeed` del evento hit |

## Diferencias entre motores

- **planck.js (Box2D 2.x)**: impactos medidos por impulso (`post-solve` / masa del personaje).
- **Forge2D (Box2D 3, FFI)**: eventos de contacto/hit por paso (`approachSpeed`).
- Resultado de la calibración: 39 de 40 comprobaciones del nivel pasaron en Forge2D sin tocar nada; el **nivel 10** (plataforma inclinada) perdía por golpe fuerte con la solución original, por lo que se buscó una solución válida en ambos (`[[250,880],[283,808],[360,790],[437,808],[470,880]]`).
- Los 20 niveles: pierden sin dibujar y ganan con `trazoSolucion` ±8 px en **los dos motores** (tests automáticos).

## Limitación conocida del diseño de niveles

El buscador automático encuentra para casi todos los niveles la misma familia de solución (una «tienda» de ~300 px que sella al personaje contra la plataforma). La dificultad la dan la tinta disponible (niveles 8-20), los obstáculos y peligros, y los objetos móviles; el diseño manual de soluciones más variadas queda pendiente.
