# Diseño de los 20 niveles

Cada nivel cambia el mapa, la meta o introduce una mecánica. El **bot de referencia** (búsqueda de seguridad a 5 pasos + BFS a la comida) los completa todos; de su partida salen el `par` (pasos), las estrellas y el límite de tiempo de los niveles contrarreloj. Las estrellas por ticks son: 3★ ≤ 1.6 × par, 2★ ≤ 2.6 × par (en «Resistencia», por puntos).

| # | Nombre | Meta | Muros | Mecánicas | Pasos del bot | Puntos del bot |
|---|---|---|---|---|---|---|
| 1 | Despertar | comer 6 | 0 | — | 55 | 200 |
| 2 | Pilares | comer 8 | 32 | — | 83 | 300 |
| 3 | Zigzag | comer 8 | 48 | — | 219 | 100 |
| 4 | Sin bordes | comer 10 | 32 | sin bordes | 95 | 400 |
| 5 | Portales | comer 8 | 15 | portales | 51 | 300 |
| 6 | Fiebre dorada | puntos 300 | 19 | dorada | 72 | 400 |
| 7 | Poderes | comer 10 | 12 | poderes: escudo/iman/lento | 122 | 360 |
| 8 | Patrulla | comer 8 | 8 | 1 guardia(s) | 81 | 300 |
| 9 | Veneno | longitud 12 | 16 | veneno | 75 | 280 |
| 10 | Laberinto | comer 10 | 44 | — | 243 | 170 |
| 11 | Cruce | comer 8 | 6 | 2 guardia(s) | 79 | 300 |
| 12 | Contrarreloj | comer 14 | 12 | poderes: lento, límite 260 pasos | 118 | 600 |
| 13 | Imán | puntos 400 | 36 | dorada, poderes: iman | 66 | 450 |
| 14 | Telaraña | comer 12 | 60 | sin bordes, portales | 92 | 700 |
| 15 | Peligro doble | longitud 14 | 14 | 2 guardia(s), veneno, poderes: escudo | 103 | 410 |
| 16 | Laberinto veloz | comer 12 | 60 | — | 200 | 230 |
| 17 | Cámaras | comer 10 | 32 | portales, 2 guardia(s) | 110 | 400 |
| 18 | Resistencia | sobrevivir 350 | 9 | 4 guardia(s), poderes: escudo/lento | 350 | 1160 |
| 19 | Turbo | puntos 500 | 15 | dorada, poderes: lento | 70 | 670 |
| 20 | El jefe | comer 18 | 29 | portales, 3 guardia(s), veneno, poderes: escudo/lento, límite 394 pasos | 164 | 1200 |

## Qué se verificó

- `npm run validate:levels`: esquema, salida libre, portales por parejas, móviles sobre celdas libres y en rutas ortogonales, **todas las celdas libres alcanzables** (con bordes conectados y portales) y textos es/en.
- `npm test`: el bot gana los 20 niveles; sin tocar nada se pierde en los 20; los 20 niveles son distintos entre sí y cada mecánica aparece al menos una vez.
- `flutter test`: el motor Dart reproduce las entradas del bot en los 20 niveles con **el mismo hash de estado final** que el motor TypeScript.

## Límite conocido

El bot es muy bueno; los límites de tiempo de los niveles 12 y 20 son 2.2× y 2.4× el par del bot, pensados para que un jugador humano atento llegue, pero **la dificultad percibida no se ha medido con personas**. Conviene jugar los 20 niveles a mano y ajustar `limiteFactor` y las opciones en `tools/make-levels.mjs`.
