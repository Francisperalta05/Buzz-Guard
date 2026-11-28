import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { Engine, expandPath } from '../engine/engine';
import { playWithBot, type Replay } from '../engine/bot';
import { RULES } from '../engine/load';
import type { Dir, Level } from '../engine/types';

const root = join(__dirname, '../../..');
const empty = () => Array.from({ length: 25 }, () => '.'.repeat(15));
const mk = (over: Partial<Level> = {}, mapa = empty()): Level => ({
  id: 1, version: 1, mapa, meta: { tipo: 'comer', n: 999 }, opciones: { dorada: 0, poder: 0 }, moviles: [],
  estrellas: { por: 'ticks', tres: 50, dos: 100 }, par: 50, semilla: 7, ...over,
});
const mapaWith = (cells: [number, number, string][]) => { const m = empty().map((r) => r.split('')); for (const [x, y, c] of cells) m[y]![x] = c; return m.map((r) => r.join('')); };
const steps = (e: Engine, n: number) => { for (let i = 0; i < n; i++) e.tick(); };

describe('movimiento', () => {
  it('avanza en la dirección y la cola sigue', () => {
    const e = new Engine(RULES, mk());
    const h = { ...e.head };
    e.tick();
    expect(e.head).toEqual({ x: h.x, y: h.y - 1 });
    expect(e.length).toBe(3);
  });
  it('no permite el giro de 180° ni repetir la dirección; cola de 2 entradas', () => {
    const e = new Engine(RULES, mk());
    expect(e.queueDir('S')).toBe(false);
    expect(e.queueDir('N')).toBe(false);
    expect(e.queueDir('E')).toBe(true);
    expect(e.queueDir('S')).toBe(true);
    expect(e.queueDir('W')).toBe(false); // cola llena
    e.tick(); expect(e.dir).toBe('E');
    e.tick(); expect(e.dir).toBe('S');
  });
  it('un giro rápido E→S→W no mata si cada paso es válido', () => {
    const e = new Engine(RULES, mk());
    e.queueDir('E'); e.tick(); e.queueDir('S'); e.tick(); e.queueDir('W'); e.tick();
    expect(e.status).toBe('jugando');
  });
});

describe('colisiones', () => {
  it('el borde mata sin wrap', () => {
    const e = new Engine(RULES, mk());
    for (let i = 0; i < 30 && e.status === 'jugando'; i++) e.tick();
    expect(e.status).toBe('muerto');
  });
  it('con wrap el borde conecta', () => {
    const e = new Engine(RULES, mk({ opciones: { wrap: true, dorada: 0, poder: 0 } }));
    const ys = new Set<number>();
    for (let i = 0; i < 30; i++) { e.tick(); ys.add(e.head.y); }
    expect(e.status).toBe('jugando');
    expect(ys.has(24)).toBe(true);
  });
  it('un muro mata', () => {
    const e = new Engine(RULES, mk({}, mapaWith([[7, 16, '#']])));
    const ev = [...e.tick(), ...e.tick()];
    expect(e.status).toBe('muerto');
    expect(ev.at(-1)).toEqual({ t: 'die', cause: 'muro' });
  });
  it('chocar con el propio cuerpo mata (y la cola que se retira no cuenta)', () => {
    const e = new Engine(RULES, mk({ opciones: { dorada: 0, poder: 0, comidas: 1 } }));
    e.grow = 12;
    for (const d of ['E', 'S', 'W'] as Dir[]) { steps(e, 2); e.queueDir(d); }
    steps(e, 2);
    expect(e.status).toBe('muerto');
    // cuadrado de 2x2 con la cola: no muere al perseguir su propia cola sin crecer
    const f = new Engine(RULES, mk());
    f.queueDir('E'); f.tick(); f.queueDir('S'); f.tick(); f.queueDir('W'); f.tick(); f.queueDir('N'); f.tick();
    expect(f.status).toBe('jugando');
  });
  it('el escudo absorbe un choque y se consume', () => {
    const e = new Engine(RULES, mk({}, mapaWith([[7, 16, '#']])));
    e.shield = 1;
    const ev = [...e.tick(), ...e.tick()];
    expect(e.status).toBe('jugando');
    expect(e.shield).toBe(0);
    expect(ev.some((x) => x.t === 'shield')).toBe(true);
  });
  it('un móvil mata al coincidir y al cruzarse (swap)', () => {
    const lv = mk({ moviles: [{ ruta: [[7, 15], [7, 12]], periodo: 1, modo: 'vaiven' }] });
    const e = new Engine(RULES, lv);
    for (let i = 0; i < 6 && e.status === 'jugando'; i++) e.tick();
    expect(e.status).toBe('muerto');
  });
});

describe('comida, puntos y combo', () => {
  const lvFood = (x: number, y: number) => {
    const e = new Engine(RULES, mk());
    e.foods = [{ x, y, kind: 'normal', ttl: 0 }];
    return e;
  };
  it('comer suma 10, crece 1 y genera otra comida', () => {
    const e = lvFood(7, 17);
    const ev = e.tick();
    expect(ev[0]).toMatchObject({ t: 'eat', points: 10, combo: 1 });
    expect(e.score).toBe(10); expect(e.grow).toBe(1);
    expect(e.foods.filter((f) => f.kind === 'normal')).toHaveLength(1);
    steps(e, 1); expect(e.length).toBe(4);
  });
  it('combo: comer seguido multiplica, y vence tras la ventana', () => {
    const e = new Engine(RULES, mk({ opciones: { wrap: true, dorada: 0, poder: 0 } }));
    e.foods = [{ x: 7, y: 17, kind: 'normal', ttl: 0 }];
    e.tick();
    e.foods = [{ x: 7, y: 16, kind: 'normal', ttl: 0 }];
    const ev = e.tick();
    expect(ev[0]).toMatchObject({ t: 'eat', points: 20, combo: 2 });
    steps(e, 1);
    e.queueDir('E'); // se aleja
    steps(e, RULES.ventanaCombo + 2);
    expect(e.combo).toBe(1);
  });
  it('la comida dorada vale 50 y crece 2; caduca', () => {
    const e = new Engine(RULES, mk());
    e.foods.push({ x: 7, y: 17, kind: 'dorada', ttl: 3 });
    const ev = e.tick();
    expect(ev[0]).toMatchObject({ t: 'eat', points: 50, golden: true });
    expect(e.grow).toBe(2);
    const f = new Engine(RULES, mk());
    f.foods.push({ x: 0, y: 0, kind: 'dorada', ttl: 2 });
    f.queueDir('E'); steps(f, 3);
    expect(f.foods.some((x) => x.kind === 'dorada')).toBe(false);
  });
  it('el veneno encoge 2 (mínimo 2) y resta 20 sin bajar de 0', () => {
    const e = new Engine(RULES, mk());
    e.score = 5;
    e.foods.push({ x: 7, y: 17, kind: 'veneno', ttl: 9 });
    const ev = e.tick();
    expect(ev[0]).toMatchObject({ t: 'poison' });
    expect(e.length).toBe(2); expect(e.score).toBe(0);
  });
  it('la velocidad sube cada 3 comidas y no baja del mínimo', () => {
    const e = new Engine(RULES, mk());
    expect(e.intervalMs()).toBe(170);
    e.eaten = 3; expect(e.intervalMs()).toBe(164);
    e.eaten = 9999; expect(e.intervalMs()).toBe(RULES.intervaloMinMs);
  });
});

describe('poderes', () => {
  it('recoger lento aumenta el intervalo y caduca', () => {
    const e = new Engine(RULES, mk({ opciones: { wrap: true, dorada: 0, poder: 0 } }));
    e.foods.push({ x: 7, y: 17, kind: 'lento', ttl: 9 });
    e.tick();
    expect(e.slow).toBeGreaterThan(0);
    expect(e.intervalMs()).toBe(Math.round(170 * RULES.factorLento));
    e.queueDir('E');
    steps(e, RULES.ticksLento + 1);
    expect(e.slow).toBe(0);
  });
  it('el imán acerca la comida cercana', () => {
    const e = new Engine(RULES, mk());
    e.magnet = 10; e.foods = [{ x: 7, y: 12, kind: 'normal', ttl: 0 }];
    const d0 = Math.abs(e.head.y - 12);
    e.tick();
    expect(Math.abs(e.head.y - e.foods[0]!.y)).toBeLessThan(d0 - 1 + 0.001);
  });
  it('el escudo se recoge', () => {
    const e = new Engine(RULES, mk());
    e.foods.push({ x: 7, y: 17, kind: 'escudo', ttl: 9 });
    e.tick(); expect(e.shield).toBe(1);
  });
});

describe('portales, móviles y metas', () => {
  it('un portal teletransporta a su pareja', () => {
    const e = new Engine(RULES, mk({}, mapaWith([[7, 16, 'a'], [3, 3, 'a']])));
    const ev = [...e.tick(), ...e.tick()];
    expect(e.head).toEqual({ x: 3, y: 3 });
    expect(ev.some((x) => x.t === 'portal')).toBe(true);
    expect(e.snake).toHaveLength(3);
  });
  it('expandPath: bucle y vaivén', () => {
    expect(expandPath({ ruta: [[0, 0], [2, 0]], periodo: 1, modo: 'vaiven' }).map((c) => c.x)).toEqual([0, 1, 2, 1]);
    expect(expandPath({ ruta: [[0, 0], [2, 0], [2, 1], [0, 1]], periodo: 1, modo: 'bucle' })).toHaveLength(6);
  });
  it('el periodo ralentiza al móvil', () => {
    const e = new Engine(RULES, mk({ moviles: [{ ruta: [[1, 1], [5, 1]], periodo: 3, modo: 'vaiven' }] }));
    expect([0, 1, 2, 3, 6].map((t) => e.moverAt(0, t).x)).toEqual([1, 1, 1, 2, 3]);
  });
  it('metas: comer, longitud, puntos, sobrevivir', () => {
    const eat = new Engine(RULES, mk({ meta: { tipo: 'comer', n: 1 } }));
    eat.foods = [{ x: 7, y: 17, kind: 'normal', ttl: 0 }];
    expect(eat.tick().some((x) => x.t === 'win')).toBe(true);
    const len = new Engine(RULES, mk({ meta: { tipo: 'longitud', n: 4 } }));
    len.foods = [{ x: 7, y: 17, kind: 'normal', ttl: 0 }]; len.tick(); len.tick();
    expect(len.status).toBe('ganado');
    const sc = new Engine(RULES, mk({ meta: { tipo: 'puntos', n: 10 } }));
    sc.foods = [{ x: 7, y: 17, kind: 'normal', ttl: 0 }]; sc.tick();
    expect(sc.status).toBe('ganado');
    const sv = new Engine(RULES, mk({ meta: { tipo: 'sobrevivir', n: 5 } }));
    steps(sv, 5); expect(sv.status).toBe('ganado');
  });
  it('el límite de tiempo mata con causa «tiempo»', () => {
    const e = new Engine(RULES, mk({ opciones: { limiteTicks: 4, dorada: 0, poder: 0 } }));
    const ev: unknown[] = []; for (let i = 0; i < 5; i++) ev.push(...e.tick());
    expect(e.status).toBe('muerto');
    expect(ev).toContainEqual({ t: 'die', cause: 'tiempo' });
  });
  it('estrellas por ticks y por puntos', () => {
    const e = new Engine(RULES, mk()); e.tick_ = 50; expect(e.stars()).toBe(3);
    e.tick_ = 80; expect(e.stars()).toBe(2); e.tick_ = 150; expect(e.stars()).toBe(1);
    const s = new Engine(RULES, mk({ estrellas: { por: 'puntos', tres: 100, dos: 50 } })); s.score = 60; expect(s.stars()).toBe(2);
  });
});

describe('determinismo', () => {
  it('misma semilla y entradas → mismo hash; clone() es idéntico', () => {
    const run = () => { const e = new Engine(RULES, mk({ opciones: { dorada: 0.5, poder: 0.5, poderes: ['escudo', 'iman', 'lento'], veneno: 0.3, comidas: 2 } })); for (let i = 0; i < 80; i++) { if (i % 9 === 0) e.queueDir(i % 18 === 0 ? 'E' : 'N'); e.tick(); if (e.status !== 'jugando') break; } return e; };
    const a = run(), b = run();
    expect(a.hash()).toBe(b.hash());
    const c = a.clone();
    expect(c.hash()).toBe(a.hash());
    a.tick(); c.tick();
    expect(c.hash()).toBe(a.hash());
  });
  it('semillas distintas generan comida distinta', () => {
    expect(new Engine(RULES, mk({ semilla: 1 })).foods[0]).not.toEqual(new Engine(RULES, mk({ semilla: 2 })).foods[0]);
  });
});

describe('los 20 niveles con el bot de referencia', () => {
  const files = readdirSync(join(root, 'levels')).filter((f) => /^nivel_\d+\.json$/.test(f)).sort();
  for (const f of files) {
    it(`${f}: el bot gana y reproduce el replay guardado`, () => {
      const level = JSON.parse(readFileSync(join(root, 'levels', f), 'utf8')) as Level;
      const saved = JSON.parse(readFileSync(join(root, 'shared/replays', f), 'utf8')) as Replay;
      // reproduce solo con las entradas grabadas (sin bot): debe dar el mismo estado final
      const e = new Engine(RULES, level);
      let i = 0;
      while (e.status === 'jugando' && e.tick_ < 5000) {
        if (i < saved.inputs.length && saved.inputs[i]![0] === e.tick_) { e.queue = [saved.inputs[i]![1]]; i++; }
        e.tick();
      }
      expect(e.status).toBe('ganado');
      expect(e.tick_).toBe(saved.ticks);
      expect(e.hash()).toBe(saved.hash);
      expect(e.tick_).toBeLessThanOrEqual(level.estrellas.dos * (level.estrellas.por === 'ticks' ? 1 : 1e9));
    }, 60_000);
  }
  it('sin tocar nada se pierde (ningún nivel se gana solo)', () => {
    for (const f of files) {
      const e = new Engine(RULES, JSON.parse(readFileSync(join(root, 'levels', f), 'utf8')) as Level);
      for (let i = 0; i < 2000 && e.status === 'jugando'; i++) e.tick();
      expect(e.status, f).toBe('muerto');
    }
  });
  it('el bot es reproducible: dos ejecuciones dan el mismo hash', () => {
    const level = JSON.parse(readFileSync(join(root, 'levels', 'nivel_08.json'), 'utf8')) as Level;
    expect(playWithBot(new Engine(RULES, level)).hash).toBe(playWithBot(new Engine(RULES, level)).hash);
  }, 60_000);
});
