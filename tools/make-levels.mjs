// Genera los 20 mapas de levels/nivel_XX.json. Cada nivel cambia el mapa, la meta o una mecánica distinta.
// Después `par` y `estrellas` los calcula el bot (playable/src/test/zbuild.test.ts).
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const W = 15, H = 25;
const blank = () => Array.from({ length: H }, () => Array(W).fill('.'));
const set = (g, x, y, c = '#') => { if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
const hline = (g, y, x0, x1, c = '#') => { for (let x = x0; x <= x1; x++) set(g, x, y, c); };
const vline = (g, x, y0, y1, c = '#') => { for (let y = y0; y <= y1; y++) set(g, x, y, c); };
const rect = (g, x, y, w, h, c = '#') => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(g, x + i, y + j, c); };
const outline = (g, x0, y0, x1, y1) => { hline(g, y0, x0, x1); hline(g, y1, x0, x1); vline(g, x0, y0, y1); vline(g, x1, y0, y1); };
const out = (g) => g.map((r) => r.join(''));

const L = [];
const add = (id, g, meta, opciones = {}, moviles = [], extra = {}) => L.push({ id, g, meta, opciones, moviles, extra });

// 1 Despertar: campo abierto, lento
add(1, blank(), { tipo: 'comer', n: 6 }, { intervaloBaseMs: 190, aceleraCada: 4, dorada: 0, poder: 0 });

// 2 Pilares
{ const g = blank(); for (const [x, y] of [[3, 3], [10, 3], [3, 8], [10, 8], [6, 5], [3, 12], [10, 12], [6, 10]]) rect(g, x, y, 2, 2);
  add(2, g, { tipo: 'comer', n: 8 }, { intervaloBaseMs: 180, dorada: 0, poder: 0 }); }

// 3 Zigzag
{ const g = blank(); hline(g, 3, 0, 11); hline(g, 7, 3, 14); hline(g, 11, 0, 11); hline(g, 14, 3, 14);
  add(3, g, { tipo: 'comer', n: 8 }, { intervaloBaseMs: 170, dorada: 0, poder: 0 }); }

// 4 Sin bordes (wrap) + cruz
{ const g = blank(); vline(g, 7, 2, 11); hline(g, 7, 2, 4); hline(g, 7, 10, 12); rect(g, 2, 2, 2, 2); rect(g, 11, 2, 2, 2); rect(g, 2, 21, 2, 2); rect(g, 11, 21, 2, 2);
  add(4, g, { tipo: 'comer', n: 10 }, { wrap: true, intervaloBaseMs: 160, dorada: 0, poder: 0 }); }

// 5 Portales: muro completo y dos pares
{ const g = blank(); hline(g, 12, 0, 14); set(g, 3, 14, 'a'); set(g, 3, 10, 'a'); set(g, 11, 14, 'b'); set(g, 11, 10, 'b');
  add(5, g, { tipo: 'comer', n: 8 }, { intervaloBaseMs: 170, dorada: 0, poder: 0, comidas: 2 }); }

// 6 Fiebre dorada
{ const g = blank(); rect(g, 0, 0, 2, 2); rect(g, 13, 0, 2, 2); rect(g, 0, 23, 2, 2); rect(g, 13, 23, 2, 2); rect(g, 6, 5, 3, 1);
  add(6, g, { tipo: 'puntos', n: 300 }, { intervaloBaseMs: 150, dorada: 0.6, poder: 0, comidas: 2, ventanaCombo: 30 }); }

// 7 Poderes + espinas
{ const g = blank(); for (let y = 2; y < 14; y += 3) for (let x = (y / 3) % 2 === 0 ? 1 : 3; x < W; x += 4) set(g, x, y);
  add(7, g, { tipo: 'comer', n: 10 }, { intervaloBaseMs: 150, dorada: 0.05, poder: 0.6, poderes: ['escudo', 'iman', 'lento'], comidas: 2 }); }

// 8 Patrulla
{ const g = blank(); rect(g, 0, 4, 2, 2); rect(g, 13, 4, 2, 2);
  add(8, g, { tipo: 'comer', n: 8 }, { intervaloBaseMs: 160, dorada: 0, poder: 0 }, [{ ruta: [[1, 9], [13, 9]], periodo: 2, modo: 'vaiven' }]); }

// 9 Veneno
{ const g = blank(); rect(g, 3, 4, 2, 2); rect(g, 10, 4, 2, 2); rect(g, 3, 10, 2, 2); rect(g, 10, 10, 2, 2);
  add(9, g, { tipo: 'longitud', n: 12 }, { intervaloBaseMs: 160, veneno: 0.4, comidas: 2, dorada: 0, poder: 0 }); }

// 10 Laberinto I (serpiente)
{ const g = blank(); hline(g, 3, 0, 10); hline(g, 7, 4, 14); hline(g, 11, 0, 10); hline(g, 14, 4, 14);
  add(10, g, { tipo: 'comer', n: 10 }, { intervaloBaseMs: 150, dorada: 0, poder: 0 }); }

// 11 Cruce (dos guardias que se cruzan)
{ const g = blank(); rect(g, 6, 3, 3, 1); rect(g, 6, 12, 3, 1);
  add(11, g, { tipo: 'comer', n: 8 }, { intervaloBaseMs: 150, dorada: 0, poder: 0, comidas: 2 },
    [{ ruta: [[2, 2], [2, 14]], periodo: 2, modo: 'vaiven' }, { ruta: [[3, 7], [12, 7]], periodo: 3, modo: 'vaiven' }]); }

// 12 Contrarreloj
{ const g = blank(); for (const [x, y] of [[3, 3], [11, 3], [7, 6], [3, 9], [11, 9], [7, 12]]) rect(g, x, y, 1, 2);
  add(12, g, { tipo: 'comer', n: 14 }, { intervaloBaseMs: 110, intervaloMinMs: 80, dorada: 0, poder: 0.1, poderes: ['lento'], comidas: 3 }, [], { limiteFactor: 2.2 }); }

// 13 Imán: bolsillos en U
{ const g = blank(); for (const [x, y] of [[1, 2], [9, 2], [1, 8], [9, 8]]) { hline(g, y, x, x + 4); vline(g, x, y, y + 2); vline(g, x + 4, y, y + 2); }
  add(13, g, { tipo: 'puntos', n: 400 }, { intervaloBaseMs: 150, dorada: 0.3, poder: 0.7, poderes: ['iman'], comidas: 2 }); }

// 14 Telaraña (anillo + wrap + portal interior)
{ const g = blank(); outline(g, 2, 3, 12, 22); set(g, 7, 3, '.'); set(g, 7, 22, '.'); set(g, 2, 12, '.'); set(g, 12, 12, '.'); set(g, 5, 8, 'c'); set(g, 9, 16, 'c'); rect(g, 6, 11, 3, 2);
  add(14, g, { tipo: 'comer', n: 12 }, { wrap: true, intervaloBaseMs: 150, dorada: 0.05, poder: 0, comidas: 2 }); }

// 15 Veneno + dos guardias
{ const g = blank(); rect(g, 6, 4, 3, 2); rect(g, 1, 10, 2, 2); rect(g, 12, 10, 2, 2);
  add(15, g, { tipo: 'longitud', n: 14 }, { intervaloBaseMs: 150, veneno: 0.3, comidas: 2, dorada: 0, poder: 0.1, poderes: ['escudo'] },
    [{ ruta: [[2, 2], [12, 2], [12, 8], [2, 8]], periodo: 2, modo: 'bucle' }, { ruta: [[4, 13], [10, 13]], periodo: 2, modo: 'vaiven' }]); }

// 16 Laberinto II veloz
{ const g = blank(); vline(g, 3, 3, 24); vline(g, 11, 0, 21); hline(g, 8, 4, 8); hline(g, 4, 6, 10); hline(g, 12, 6, 10); vline(g, 7, 13, 13);
  add(16, g, { tipo: 'comer', n: 12 }, { intervaloBaseMs: 130, intervaloMinMs: 70, aceleraCada: 2, aceleraMs: 8, dorada: 0, poder: 0 }); }

// 17 Cámaras con portales
{ const g = blank(); hline(g, 8, 0, 14); hline(g, 14, 0, 14); set(g, 2, 6, 'a'); set(g, 12, 17, 'a'); set(g, 12, 10, 'b'); set(g, 2, 22, 'b'); set(g, 7, 4, 'd'); set(g, 7, 12, 'd'); rect(g, 3, 19, 2, 1);
  add(17, g, { tipo: 'comer', n: 10 }, { intervaloBaseMs: 150, dorada: 0, poder: 0, comidas: 2 },
    [{ ruta: [[3, 3], [11, 3]], periodo: 3, modo: 'vaiven' }, { ruta: [[3, 11], [11, 11]], periodo: 3, modo: 'vaiven' }]); }

// 18 Resistencia
{ const g = blank(); rect(g, 6, 6, 3, 2); rect(g, 6, 11, 3, 1);
  add(18, g, { tipo: 'sobrevivir', n: 350 }, { intervaloBaseMs: 140, dorada: 0.1, poder: 0.1, poderes: ['escudo', 'lento'], comidas: 1 },
    [{ ruta: [[1, 4], [13, 4]], periodo: 2, modo: 'vaiven' }, { ruta: [[1, 9], [13, 9]], periodo: 3, modo: 'vaiven' }, { ruta: [[1, 13], [13, 13]], periodo: 2, modo: 'vaiven' }, { ruta: [[2, 1], [2, 13]], periodo: 3, modo: 'vaiven' }]); }

// 19 Turbo
{ const g = blank(); for (const [x, y] of [[2, 4], [12, 4], [7, 7], [2, 11], [12, 11]]) rect(g, x, y, 1, 3);
  add(19, g, { tipo: 'puntos', n: 500 }, { intervaloBaseMs: 85, intervaloMinMs: 55, aceleraCada: 4, dorada: 0.25, poder: 0.05, poderes: ['lento'], comidas: 3, ventanaCombo: 28 }); }

// 20 El jefe
{ const g = blank(); rect(g, 0, 0, 3, 2); rect(g, 12, 0, 3, 2); outline(g, 4, 5, 10, 9); set(g, 7, 5, '.'); set(g, 4, 7, '.'); set(g, 10, 7, '.'); set(g, 1, 14, 'a'); set(g, 13, 3, 'a'); set(g, 13, 14, 'b'); set(g, 1, 3, 'b');
  add(20, g, { tipo: 'comer', n: 18 }, { intervaloBaseMs: 130, intervaloMinMs: 75, veneno: 0.2, dorada: 0.15, poder: 0.2, poderes: ['escudo', 'lento'], comidas: 2 },
    [{ ruta: [[1, 11], [13, 11], [13, 13], [1, 13]], periodo: 2, modo: 'bucle' }, { ruta: [[3, 2], [11, 2]], periodo: 2, modo: 'vaiven' }, { ruta: [[2, 5], [2, 10]], periodo: 3, modo: 'vaiven' }], { limiteFactor: 2.4 }); }

for (const { id, g, meta, opciones, moviles, extra } of L) {
  for (let y = 15; y <= 21; y++) for (let x = 6; x <= 8; x++) if (g[y][x] !== '.') throw new Error(`nivel ${id}: la zona de salida (${x},${y}) debe estar libre`);
  const file = join(root, 'levels', `nivel_${String(id).padStart(2, '0')}.json`);
  // conserva par/estrellas ya calculados si el archivo existe
  let prev = null;
  if (existsSync(file)) prev = JSON.parse(readFileSync(file, 'utf8'));
  const level = {
    id, version: 1, mapa: out(g), meta,
    opciones: { ...opciones, ...(prev?.opciones?.limiteTicks && extra.limiteFactor ? { limiteTicks: prev.opciones.limiteTicks } : {}) },
    moviles,
    estrellas: prev?.estrellas ?? { por: meta.tipo === 'sobrevivir' ? 'puntos' : 'ticks', tres: 0, dos: 0 },
    par: prev?.par ?? 0,
    semilla: 1000 + id,
  };
  writeFileSync(file, JSON.stringify(level, null, 2) + '\n');
  if (extra.limiteFactor) level._limiteFactor = extra.limiteFactor;
}
writeFileSync(join(root, 'tools', 'level-extras.json'), JSON.stringify(Object.fromEntries(L.filter((l) => l.extra.limiteFactor).map((l) => [l.id, l.extra.limiteFactor]))));
console.log(`ok: ${L.length} niveles`);
