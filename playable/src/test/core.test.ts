import { describe, it, expect } from 'vitest';
import level from '../../../levels/nivel_01.json';
import { PHYSICS, runLevel, drawStroke, densify } from '../core/headless';
import { Simulation } from '../core/sim';
import { Stroke } from '../core/stroke';
import { rdp, simplifyStroke } from '../core/simplify';
import { starsFor } from '../core/stars';
import { GameState } from '../core/state';
import type { LevelData } from '../core/types';

const L = level as unknown as LevelData;

describe('tinta y trazo', () => {
  it('consume tinta por distancia', () => {
    const s = new Stroke(L, PHYSICS);
    s.add({ x: 100, y: 200 }); s.add({ x: 200, y: 200 });
    expect(s.used).toBeCloseTo(100, 3);
  });
  it('se detiene al agotar la tinta', () => {
    const s = new Stroke({ ...L, tinta: 150 }, PHYSICS);
    s.add({ x: 100, y: 200 }); s.add({ x: 400, y: 200 }); s.add({ x: 600, y: 200 });
    expect(s.used).toBeCloseTo(150, 3);
    expect(s.exhausted).toBe(true);
    expect(s.add({ x: 600, y: 300 })).toBe(false);
  });
  it('se recorta al tocar el personaje', () => {
    const s = new Stroke(L, PHYSICS);
    s.add({ x: 360, y: 700 }); s.add({ x: 360, y: 1000 });
    const last = s.points[s.points.length - 1]!;
    // personaje: y 912±35 → borde superior 877, menos medio ancho de línea (7)
    expect(last.y).toBeLessThan(877 - 6);
    expect(last.y).toBeGreaterThan(877 - 9);
  });
  it('se recorta contra los bordes', () => {
    const s = new Stroke(L, PHYSICS);
    s.add({ x: 100, y: 300 }); s.add({ x: -200, y: 300 });
    expect(s.points[s.points.length - 1]!.x).toBeGreaterThanOrEqual(7 - 1e-6);
  });
  it('se recorta contra criaderos y no empieza dentro de uno', () => {
    const c = L.criaderos[0]!;
    const s = new Stroke(L, PHYSICS);
    expect(s.add({ x: c.x, y: c.y })).toBe(false);
    s.add({ x: c.x + 200, y: c.y }); s.add({ x: c.x - 200, y: c.y });
    expect(s.points[s.points.length - 1]!.x).toBeGreaterThan(c.x + PHYSICS.criadero.radio);
  });
  it('descarta trazos menores que la longitud mínima', () => {
    expect(drawStroke(L, densify([[300, 300], [310, 300]]))).toBeNull();
  });
  it('un trazo demasiado corto no cuenta como intento', () => {
    expect(runLevel(L, [[300, 300], [310, 300]]).cause).toBe('trazo-corto');
  });
});

describe('simplificación', () => {
  it('RDP reduce puntos colineales a 2', () => {
    const pts = Array.from({ length: 50 }, (_, i) => ({ x: i * 5, y: 100 }));
    expect(rdp(pts, 1)).toHaveLength(2);
  });
  it('respeta un máximo de 60 segmentos', () => {
    const pts = Array.from({ length: 700 }, (_, i) => ({ x: 20 + i, y: 300 + Math.sin(i / 3) * 30 }));
    expect(simplifyStroke(pts, 0.1, 60).length - 1).toBeLessThanOrEqual(60);
  });
});

describe('estrellas', () => {
  const th = { tres: 0.4, dos: 0.7 };
  it('3, 2 y 1 estrellas según tinta usada', () => {
    expect(starsFor(40, 100, th)).toBe(3);
    expect(starsFor(41, 100, th)).toBe(2);
    expect(starsFor(70, 100, th)).toBe(2);
    expect(starsFor(71, 100, th)).toBe(1);
  });
});

describe('estados', () => {
  it('sigue el flujo válido y rechaza saltos', () => {
    const g = new GameState();
    expect(g.go('simulando')).toBe(false);
    expect(g.go('esperando')).toBe(true);
    expect(g.go('dibujando')).toBe(true);
    expect(g.go('esperando')).toBe(true); // descartado
    expect(g.go('dibujando')).toBe(true);
    expect(g.go('simulando')).toBe(true);
    expect(g.go('ganado')).toBe(true);
    expect(g.go('esperando')).toBe(false);
    g.reset();
    expect(g.current).toBe('esperando');
  });
});

describe('simulación nivel 1', () => {
  it('pierde sin dibujar (mosquito alcanza al personaje)', () => {
    const r = runLevel(L, null);
    expect(r.result).toBe('perdido');
    expect(r.cause).toBe('mosquito');
  });
  it('gana con la solución, también desplazada ±8 px', () => {
    for (const [x, y] of [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]] as const) {
      const r = runLevel(L, L.trazoSolucion, { x, y });
      expect(r.result, `offset ${x},${y}`).toBe('ganado');
    }
  });
  it('la solución usa tinta suficiente para al menos 1 estrella y no supera la tinta', () => {
    const r = runLevel(L, L.trazoSolucion);
    expect(r.used).toBeLessThanOrEqual(L.tinta);
    expect(starsFor(r.used, L.tinta, L.umbralesEstrellas)).toBeGreaterThanOrEqual(2);
  });
  it('es determinista', () => {
    expect(runLevel(L, L.trazoSolucion)).toEqual(runLevel(L, L.trazoSolucion));
    expect(runLevel(L, null)).toEqual(runLevel(L, null));
  });
  it('los mosquitos aparecen escalonados 0.4 s después de soltar', () => {
    const sim = new Simulation(L, PHYSICS);
    sim.launch([]);
    const counts: number[] = [];
    for (let i = 0; i < 90; i++) { sim.step(); if (i === 23 || i === 25 || i === 59) counts.push(sim.mosquitoCount); }
    expect(counts[0]).toBe(0);          // t≈0.40 aún no
    expect(counts[1]).toBe(1);          // primero tras 0.4 s
    expect(counts[2]).toBeGreaterThanOrEqual(2); // luego escalonados
  });
  it('reiniciar (crear la simulación) tarda menos de 300 ms', () => {
    const t0 = performance.now();
    const sim = new Simulation(L, PHYSICS); sim.launch([]);
    expect(performance.now() - t0).toBeLessThan(PHYSICS.reinicioMaxMs);
  });
});

describe('10 trazos distintos (calibración de la fase 3)', () => {
  const T: [string, [number, number][], 'ganado' | 'perdido'][] = [
    ['techo plano alto', [[250, 700], [470, 700]], 'perdido'],
    ['techo plano bajo', [[260, 850], [460, 850]], 'perdido'],
    ['tienda (solución)', [[200, 840], [360, 690], [520, 840]], 'ganado'],
    ['pared izquierda', [[260, 800], [260, 940]], 'perdido'],
    ['rampa', [[200, 780], [480, 880]], 'perdido'],
    ['V invertida estrecha', [[310, 840], [360, 740], [410, 840]], 'perdido'],
    ['arco ancho', [[150, 900], [250, 760], [360, 720], [470, 760], [570, 900]], 'ganado'],
    ['cerca del criadero', [[150, 520], [300, 600]], 'perdido'],
    ['garabato', [[300, 700], [420, 760], [300, 790], [430, 830], [300, 860]], 'perdido'],
    ['línea larga diagonal', [[100, 500], [600, 800]], 'perdido'],
  ];
  for (const [name, t, expected] of T) {
    it(`${name} → ${expected}`, () => expect(runLevel(L, t).result).toBe(expected));
  }
});

describe('feedback', () => {
  it('la simulación emite golpes mosquito↔línea (para partículas y squash)', () => {
    const sim = new Simulation(L, PHYSICS);
    const d = drawStroke(L, densify(L.trazoSolucion))!;
    sim.launch(d.points);
    let hits = 0, squash = 0;
    for (let i = 0; i < 480 && !sim.result; i++) {
      sim.step(); hits += sim.hits.length;
      squash = Math.max(squash, ...sim.snapshot(0).mosquitoes.map((m) => m.squash));
    }
    expect(hits).toBeGreaterThan(0);
    expect(squash).toBeGreaterThan(0);
  });
});
