import { PHYSICS } from './core/headless';
import { GameState } from './core/state';
import { Simulation } from './core/sim';
import { Stroke } from './core/stroke';
import { simplifyStroke } from './core/simplify';
import { starsFor } from './core/stars';
import type { LevelData, Vec } from './core/types';

const INTRO_S = 0.5;

export type GameEvent = 'stroke-start' | 'stroke-end' | 'drop' | 'hit' | 'win' | 'lose' | 'star' | 'tick' | 'tick-final' | 'retry';
export type Mood = 'dormido' | 'alerta' | 'asustado' | 'feliz' | 'picado';
export interface Confetti { x: number; y: number; vx: number; vy: number; rot: number; vr: number; color: string; size: number }

export interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number }

/** Controlador: une entrada, estados, trazo y simulación. Sin DOM. */
export class Game {
  readonly level: LevelData;
  readonly state = new GameState();
  sim: Simulation;
  stroke: Stroke;
  /** Si es false, la pantalla de victoria no muestra el botón de reintentar (el guion avanza solo). */
  showRetryOnWin = true;
  stars = 0;
  paused = false;
  /** Opción de accesibilidad: sin sacudidas. */
  reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  particles: Particle[] = [];
  confetti: Confetti[] = [];
  /** Segundos desde que terminó el intento. */
  resultT = 0;
  starsShown = 0;
  onEvent: (e: GameEvent, n?: number) => void = () => {};
  private lastSecond = -1;
  shake = 0;
  private fx = 0x9e3779b9;
  private acc = 0;
  private introT = 0;
  private retryReady = 0;

  constructor(level: LevelData) {
    this.level = level;
    this.sim = new Simulation(level, PHYSICS);
    this.stroke = new Stroke(level, PHYSICS);
  }

  /** El anuncio es interactivo desde el primer frame: salta la intro. */
  skipIntro(): void { this.state.go('esperando'); }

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
    for (const c of this.confetti) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 260 * dt; c.rot += c.vr * dt; }
    this.confetti = this.confetti.filter((c) => c.y < PHYSICS.mundo.alto + 60);
    if (this.state.current === 'ganado' || this.state.current === 'perdido') {
      this.resultT += dt;
      if (this.state.current === 'ganado') {
        const shown = this.resultT < 0.5 ? 0 : Math.min(this.stars, Math.floor((this.resultT - 0.5) / 0.45) + 1);
        while (this.starsShown < shown) { this.starsShown++; this.onEvent('star', this.starsShown); }
      }
    }
    const cur = this.state.current;
    if (cur === 'intro') {
      this.introT += dt;
      if (this.introT >= INTRO_S) this.state.go('esperando');
    } else if (cur === 'simulando') {
      this.acc += dt;
      let n = 0;
      while (this.acc >= PHYSICS.paso.dt && n < PHYSICS.paso.maxPasosPorFrame) {
        this.sim.step(); this.acc -= PHYSICS.paso.dt; n++;
        for (const h of this.sim.hits) { this.burst(h.x, h.y, 5); this.onEvent('hit'); }
        const sec = Math.ceil(this.timeLeft);
        if (sec !== this.lastSecond) { this.lastSecond = sec; if (sec <= 3 && sec >= 1) this.onEvent(sec === 1 ? 'tick-final' : 'tick'); }
        if (this.sim.result) break;
      }
      if (n === PHYSICS.paso.maxPasosPorFrame) this.acc = 0;
      if (this.sim.result) {
        this.state.go(this.sim.result);
        this.stars = this.sim.result === 'ganado' ? starsFor(this.stroke.used, this.level.tinta, this.level.umbralesEstrellas) : 0;
        this.retryReady = performance.now();
        this.resultT = 0; this.starsShown = 0;
        if (this.sim.result === 'perdido') { if (!this.reduceMotion) this.shake = 1; this.onEvent('lose'); }
        else { this.spawnConfetti(); this.onEvent('win'); }
      }
    }
  }

  private spawnConfetti(): void {
    const cols = ['#ffd23f', '#ff5d73', '#2ec4b6', '#9b5de5', '#ff8a3d', '#6ec6ff'];
    for (let i = 0; i < 110; i++) {
      this.confetti.push({ x: this.rnd() * PHYSICS.mundo.ancho, y: -20 - this.rnd() * 400, vx: (this.rnd() - 0.5) * 120, vy: 80 + this.rnd() * 160,
        rot: this.rnd() * 6, vr: (this.rnd() - 0.5) * 10, color: cols[Math.floor(this.rnd() * cols.length)]!, size: 8 + this.rnd() * 8 });
    }
  }

  /** Estado de ánimo del personaje según la situación. */
  get mood(): Mood {
    const s = this.state.current;
    if (s === 'ganado') return 'feliz';
    if (s === 'perdido') return 'picado';
    if (s === 'simulando') return this.sim.nearest < 130 ? 'asustado' : this.sim.nearest < 380 ? 'alerta' : 'dormido';
    return 'dormido';
  }

  pointerDown(p: Vec): void {
    const s = this.state.current;
    if (s === 'ganado' || s === 'perdido') { if (this.resultT > 0.35) { this.onEvent('retry'); this.restart(); } return; }
    if (s !== 'esperando') return;
    this.stroke = new Stroke(this.level, PHYSICS);
    if (!this.stroke.add(p)) return;
    this.state.go('dibujando');
    this.onEvent('stroke-start');
  }

  pointerMove(p: Vec): void {
    if (this.state.current === 'dibujando') this.stroke.add(p);
  }

  pointerUp(): void {
    if (this.state.current !== 'dibujando') return;
    if (this.stroke.used < PHYSICS.linea.longitudMinima) { this.discard(); return; }
    const pts = simplifyStroke(this.stroke.points, PHYSICS.linea.toleranciaRDP, PHYSICS.linea.maxSegmentos);
    this.state.go('simulando');
    this.onEvent('stroke-end'); this.onEvent('drop');
    this.acc = 0; this.lastSecond = -1;
    this.sim.launch(pts);
  }

  /** pointercancel o trazo corto: no gasta el intento. */
  discard(): void {
    if (this.state.current !== 'dibujando') return;
    this.onEvent('stroke-end');
    this.state.go('esperando');
    this.stroke = new Stroke(this.level, PHYSICS);
  }

  restart(): void {
    this.sim = new Simulation(this.level, PHYSICS);
    this.stroke = new Stroke(this.level, PHYSICS);
    this.stars = 0; this.acc = 0; this.particles = []; this.confetti = []; this.shake = 0; this.resultT = 0; this.starsShown = 0;
    this.state.reset();
  }

  get timeLeft(): number { return Math.max(0, this.level.duracion - this.sim.time); }
  get inkLeft(): number { return this.stroke.remaining / this.level.tinta; }
  get lastRetryMs(): number { return this.retryReady; }
}
