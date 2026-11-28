import { Engine, OPPOSITE } from './engine/engine';
import { RULES } from './engine/load';
import type { Cell, Dir, GameEvent, Level } from './engine/types';
import { cellCenter } from './layout';

export interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number }
export interface Popup { x: number; y: number; text: string; life: number; color: string }

/** Bucle de tiempo real del gusano: acumula milisegundos, ejecuta ticks del motor e interpola. Sin DOM. */
export class Session {
  engine: Engine;
  started = false;
  paused = false;
  prev: Cell[];
  acc = 0;
  shake = 0;
  flash = 0;
  time = 0;
  deadT = 0;
  winT = 0;
  particles: Particle[] = [];
  popups: Popup[] = [];
  reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  onEvent: (e: GameEvent) => void = () => {};
  onTurn: () => void = () => {};
  private fx = 0x9e3779b9;

  constructor(readonly level: Level) {
    this.engine = new Engine(RULES, level);
    this.prev = this.engine.snake.map((c) => ({ ...c }));
  }

  private rnd(): number { this.fx = (Math.imul(this.fx, 1664525) + 1013904223) >>> 0; return this.fx / 4294967296; }
  get alpha(): number { return this.started ? Math.min(1, this.acc / this.engine.intervalMs()) : 0; }
  get status() { return this.engine.status; }

  /** Entrada de dirección. El primer giro válido arranca la partida. */
  swipe(d: Dir): boolean {
    if (this.engine.status !== 'jugando' || this.paused) return false;
    if (!this.started) {
      if (d === OPPOSITE[this.engine.dir]) return false;
      this.started = true; this.acc = 0;
      if (d !== this.engine.dir) this.engine.queueDir(d);
      this.onTurn();
      return true;
    }
    const ok = this.engine.queueDir(d);
    if (ok) this.onTurn();
    return ok;
  }

  private burst(cell: Cell, n: number, color: string, speed = 220): void {
    const { x: cx, y: cy } = cellCenter(cell);
    for (let i = 0; i < n; i++) {
      const a = this.rnd() * Math.PI * 2, v = (0.3 + this.rnd() * 0.7) * speed;
      this.particles.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5, max: 0.5, color, size: 3 + this.rnd() * 4 });
    }
  }

  private handle(events: GameEvent[]): void {
    for (const e of events) {
      if (e.t === 'eat') {
        this.burst(e, e.golden ? 22 : 12, e.golden ? '#ffe14d' : '#ff4fd8');
        this.popups.push({ ...cellCenter(e), text: `+${e.points}${e.combo > 1 ? ' x' + e.combo : ''}`, life: 0.9, color: e.golden ? '#ffe14d' : '#ffffff' });
      } else if (e.t === 'poison') { this.burst(e, 14, '#9b5de5'); this.popups.push({ ...cellCenter(e), text: `${e.points}`, life: 0.9, color: '#c77dff' }); if (!this.reduceMotion) this.shake = 0.5; }
      else if (e.t === 'power') { this.burst(e, 16, '#4dd8ff'); this.flash = 0.35; }
      else if (e.t === 'shield') { this.burst(e, 18, '#4dd8ff'); if (!this.reduceMotion) this.shake = 0.6; }
      else if (e.t === 'portal') this.burst(e, 10, '#b388ff');
      else if (e.t === 'die') { if (!this.reduceMotion) this.shake = 1; this.deadT = 0; this.flash = 0.5; }
      else if (e.t === 'win') this.winT = 0;
      this.onEvent(e);
    }
  }

  /** Un paso del motor (también lo usan los tests). */
  step(): GameEvent[] {
    this.prev = this.engine.snake.map((c) => ({ ...c }));
    const ev = this.engine.tick();
    return ev;
  }

  update(dtSec: number): void {
    if (this.paused) return;
    const dt = Math.min(dtSec, 0.1);
    this.time += dt;
    for (const p of this.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const p of this.popups) { p.life -= dt; p.y -= 40 * dt; }
    this.popups = this.popups.filter((p) => p.life > 0);
    this.shake = Math.max(0, this.shake - dt * 2.2);
    this.flash = Math.max(0, this.flash - dt * 2.5);
    if (this.engine.status === 'muerto') this.deadT += dt;
    if (this.engine.status === 'ganado') this.winT += dt;
    if (!this.started || this.engine.status !== 'jugando') return;
    this.acc += dt * 1000;
    let n = 0;
    while (this.acc >= this.engine.intervalMs() && n < 4 && this.engine.status === 'jugando') {
      this.acc -= this.engine.intervalMs();
      this.handle(this.step());
      n++;
    }
    if (n === 4) this.acc = 0;
  }
}
