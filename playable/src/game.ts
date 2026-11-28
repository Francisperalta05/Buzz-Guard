import levelData from '../../levels/nivel_01.json';
import { PHYSICS } from './core/headless';
import { GameState } from './core/state';
import { Simulation } from './core/sim';
import { Stroke } from './core/stroke';
import { simplifyStroke } from './core/simplify';
import { starsFor } from './core/stars';
import type { LevelData, Vec } from './core/types';

const INTRO_S = 0.5;

export interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number }

/** Controlador: une entrada, estados, trazo y simulación. Sin DOM. */
export class Game {
  readonly level = levelData as unknown as LevelData;
  readonly state = new GameState();
  sim = new Simulation(this.level, PHYSICS);
  stroke = new Stroke(this.level, PHYSICS);
  stars = 0;
  paused = false;
  /** Opción de accesibilidad: sin sacudidas. */
  reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  particles: Particle[] = [];
  shake = 0;
  private fx = 0x9e3779b9;
  private acc = 0;
  private introT = 0;
  private retryReady = 0;

  get alpha(): number { return this.acc / PHYSICS.paso.dt; }

  /** Aleatoriedad solo visual (no afecta a la simulación). */
  private rnd(): number { this.fx = (Math.imul(this.fx, 1664525) + 1013904223) >>> 0; return this.fx / 4294967296; }

  private burst(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const a = this.rnd() * Math.PI * 2, v = 60 + this.rnd() * 160;
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.35, max: 0.35 });
    }
  }

  update(dtReal: number): void {
    if (this.paused) return;
    const dt = Math.min(dtReal, 0.1);
    for (const p of this.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; }
    this.particles = this.particles.filter((p) => p.life > 0);
    this.shake = Math.max(0, this.shake - dt * 2.5);
    const cur = this.state.current;
    if (cur === 'intro') {
      this.introT += dt;
      if (this.introT >= INTRO_S) this.state.go('esperando');
    } else if (cur === 'simulando') {
      this.acc += dt;
      let n = 0;
      while (this.acc >= PHYSICS.paso.dt && n < PHYSICS.paso.maxPasosPorFrame) {
        this.sim.step(); this.acc -= PHYSICS.paso.dt; n++;
        for (const h of this.sim.hits) this.burst(h.x, h.y, 5);
        if (this.sim.result) break;
      }
      if (n === PHYSICS.paso.maxPasosPorFrame) this.acc = 0;
      if (this.sim.result) {
        this.state.go(this.sim.result);
        this.stars = this.sim.result === 'ganado' ? starsFor(this.stroke.used, this.level.tinta, this.level.umbralesEstrellas) : 0;
        this.retryReady = performance.now();
        if (this.sim.result === 'perdido' && !this.reduceMotion) this.shake = 1;
      }
    }
  }

  pointerDown(p: Vec): void {
    const s = this.state.current;
    if (s === 'ganado' || s === 'perdido') { this.restart(); return; }
    if (s !== 'esperando') return;
    this.stroke = new Stroke(this.level, PHYSICS);
    if (!this.stroke.add(p)) return;
    this.state.go('dibujando');
  }

  pointerMove(p: Vec): void {
    if (this.state.current === 'dibujando') this.stroke.add(p);
  }

  pointerUp(): void {
    if (this.state.current !== 'dibujando') return;
    if (this.stroke.used < PHYSICS.linea.longitudMinima) { this.discard(); return; }
    const pts = simplifyStroke(this.stroke.points, PHYSICS.linea.toleranciaRDP, PHYSICS.linea.maxSegmentos);
    this.state.go('simulando');
    this.acc = 0;
    this.sim.launch(pts);
  }

  /** pointercancel o trazo corto: no gasta el intento. */
  discard(): void {
    if (this.state.current !== 'dibujando') return;
    this.state.go('esperando');
    this.stroke = new Stroke(this.level, PHYSICS);
  }

  restart(): void {
    this.sim = new Simulation(this.level, PHYSICS);
    this.stroke = new Stroke(this.level, PHYSICS);
    this.stars = 0; this.acc = 0; this.particles = []; this.shake = 0;
    this.state.reset();
  }

  get timeLeft(): number { return Math.max(0, this.level.duracion - this.sim.time); }
  get inkLeft(): number { return this.stroke.remaining / this.level.tinta; }
  get lastRetryMs(): number { return this.retryReady; }
}
