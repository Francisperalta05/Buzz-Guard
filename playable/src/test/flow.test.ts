import { describe, it, expect } from 'vitest';
import { Game, type GameEvent } from '../game';
import { buzzParams, Sfx } from '../audio';
import { densify } from '../core/headless';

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
    const g = new Game(); const ev = events(g);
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
    const g = new Game(); g.reduceMotion = false; const ev = events(g);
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
    const g = new Game(); g.reduceMotion = true; run(g, 1);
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
