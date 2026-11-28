import { describe, it, expect } from 'vitest';
import { Game, type GameEvent } from '../game';
import { buzzParams, Sfx } from '../audio';
import { densify } from '../core/headless';
import { LEVELS } from '../levels';

function play(g: Game, pts: [number, number][]) {
  const d = densify(pts, 6);
  g.pointerDown(d[0]!);
  for (const p of d.slice(1)) g.pointerMove(p);
  g.pointerUp();
}
function run(g: Game, seconds: number) { for (let i = 0; i < seconds * 60; i++) g.update(1 / 60); }
const events = (g: Game) => { const e: string[] = []; g.onEvent = (x: GameEvent, n?: number) => e.push(n ? `${x}${n}` : x); return e; };

describe('flujo de juego con arte/audio', () => {
  it('victoria: eventos, estrellas una a una, confeti y ánimo feliz', () => {
    const g = new Game(LEVELS[0]!); const ev = events(g);
    run(g, 1); expect(g.state.current).toBe('esperando'); expect(g.mood).toBe('dormido');
    play(g, [[200, 840], [360, 690], [520, 840]]);
    expect(g.state.current).toBe('simulando');
    run(g, 9);
    expect(g.state.current).toBe('ganado'); expect(g.mood).toBe('feliz');
    expect(g.confetti.length).toBeGreaterThan(0);
    run(g, 3);
    expect(g.starsShown).toBe(g.stars);
    expect(ev).toEqual(expect.arrayContaining(['stroke-start', 'stroke-end', 'drop', 'win', 'star1', 'hit']));
    expect(ev.filter((e) => e.startsWith('tick')).length).toBe(3); // 3, 2, 1
    expect(ev.indexOf('star1')).toBeLessThan(ev.indexOf('star2'));
  });
  it('derrota: ánimo picado, sacudida (salvo reducir movimiento) y reintento con guarda de 350 ms', () => {
    const g = new Game(LEVELS[0]!); g.reduceMotion = false; const ev = events(g);
    run(g, 1);
    g.pointerDown({ x: 100, y: 1100 }); g.pointerUp(); // trazo corto: no gasta intento
    expect(g.state.current).toBe('esperando');
    play(g, [[300, 1150], [320, 1150], [340, 1150], [360, 1150]]); // lejos del personaje: pierde
    for (let i = 0; i < 600 && g.state.current === 'simulando'; i++) g.update(1 / 60);
    expect(g.state.current).toBe('perdido'); expect(g.mood).toBe('picado'); expect(ev).toContain('lose');
    expect(g.shake).toBeGreaterThan(0);
    g.pointerDown({ x: 10, y: 10 }); expect(g.state.current).toBe('perdido'); // demasiado pronto
    run(g, 0.5);
    g.pointerDown({ x: 10, y: 10 }); expect(g.state.current).toBe('esperando');
    expect(ev).toContain('retry');
  });
  it('reducir movimiento desactiva la sacudida', () => {
    const g = new Game(LEVELS[0]!); g.reduceMotion = true; run(g, 1);
    play(g, [[300, 1150], [320, 1150], [340, 1150], [360, 1150]]);
    for (let i = 0; i < 600 && g.state.current === 'simulando'; i++) g.update(1 / 60);
    expect(g.state.current).toBe('perdido'); expect(g.shake).toBe(0);
  });
});

describe('audio', () => {
  it('el zumbido sube con la cercanía', () => {
    const far = buzzParams(600), near = buzzParams(50);
    expect(near.freq).toBeGreaterThan(far.freq);
    expect(near.gain).toBeGreaterThan(far.gain);
  });
  it('sin AudioContext no lanza (antes del primer toque no hay audio)', () => {
    const s = new Sfx();
    expect(() => { s.strokeStart(); s.hit(); s.win(); s.buzzUpdate(100); s.setActive(false); }).not.toThrow();
    expect(() => s.unlock()).not.toThrow();
  });
});

import { Flow, handPose } from '../flow';
import { createNetwork } from '../net/adapter';

describe('guion del anuncio (Flow)', () => {
  const mk = () => { const opened: string[] = []; const net = { ...createNetwork('test'), openStore: () => { opened.push('x'); }, gameEnd: () => { opened.push('end'); } }; return { flow: new Flow(net), opened }; };
  const runF = (f: Flow, s: number) => { for (let i = 0; i < s * 60; i++) f.update(1 / 60); };
  const drawF = (f: Flow, pts: [number, number][]) => { const d = densify(pts, 6); f.pointerDown(d[0]!); d.slice(1).forEach((p) => f.pointerMove(p)); f.pointerUp(); };

  it('es interactivo desde el primer frame y arranca con la mano', () => {
    const { flow } = mk();
    expect(flow.game.state.current).toBe('esperando'); expect(flow.handOn).toBe(true);
  });
  it('nivel 1 → nivel 2 → final; gameEnd una vez; la tienda no se abre sola', () => {
    const { flow, opened } = mk();
    drawF(flow, flow.level.trazoSolucion); expect(flow.handOn).toBe(false);
    runF(flow, 12); expect(flow.stage).toBe(2);
    drawF(flow, flow.level.trazoSolucion); runF(flow, 12);
    expect(flow.stage).toBe('fin'); expect(opened).toEqual(['end']);
    runF(flow, 10); expect(opened).toEqual(['end']);
    flow.buttons = [{ id: 'cta', x: 0, y: 0, w: 100, h: 100 }];
    flow.pointerDown({ x: 50, y: 50 }); expect(opened).toEqual(['end', 'x']);
  });
  it('2 derrotas seguidas ofrecen ayuda; ganar reinicia la cuenta', () => {
    const { flow } = mk();
    for (let i = 0; i < 2; i++) { drawF(flow, [[300, 1150], [340, 1150], [400, 1150]]); runF(flow, 9); if (i === 0) { expect(flow.offerHelp).toBe(false); runF(flow, 0.5); flow.pointerDown({ x: 5, y: 5 }); } }
    expect(flow.losses).toBe(2); expect(flow.offerHelp).toBe(true);
    flow.buttons = [{ id: 'hint', x: 0, y: 0, w: 100, h: 100 }];
    flow.pointerDown({ x: 10, y: 10 });
    expect(flow.hintOn).toBe(true); expect(flow.game.state.current).toBe('esperando');
  });
  it('la mano vuelve tras 5 s sin interacción', () => {
    const { flow } = mk();
    drawF(flow, [[300, 1150], [315, 1150]]); // trazo corto
    expect(flow.handOn).toBe(false); runF(flow, 4.5); expect(flow.handOn).toBe(false); runF(flow, 1); expect(flow.handOn).toBe(true);
  });
  it('handPose recorre el trazo de principio a fin', () => {
    const path: [number, number][] = [[0, 0], [100, 0]];
    expect(handPose(path, 0.6).progress).toBeLessThan(0.2);
    expect(handPose(path, 2.2).progress).toBe(1);
    expect(handPose(path, 1.3).x).toBeGreaterThan(30);
  });
});
