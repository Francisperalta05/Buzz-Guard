import levelData from '../../levels/nivel_01.json';
import { PHYSICS } from './core/headless';
import { GameState } from './core/state';
import { Simulation } from './core/sim';
import { Stroke } from './core/stroke';
import { simplifyStroke } from './core/simplify';
import { starsFor } from './core/stars';
import type { LevelData, Vec } from './core/types';

const INTRO_S = 0.5;

/** Controlador: une entrada, estados, trazo y simulación. Sin DOM. */
export class Game {
  readonly level = levelData as unknown as LevelData;
  readonly state = new GameState();
  sim = new Simulation(this.level, PHYSICS);
  stroke = new Stroke(this.level, PHYSICS);
  stars = 0;
  paused = false;
  private acc = 0;
  private introT = 0;
  private retryReady = 0;

  get alpha(): number { return this.acc / PHYSICS.paso.dt; }

  update(dtReal: number): void {
    if (this.paused) return;
    const dt = Math.min(dtReal, 0.1);
    const cur = this.state.current;
    if (cur === 'intro') {
      this.introT += dt;
      if (this.introT >= INTRO_S) this.state.go('esperando');
    } else if (cur === 'simulando') {
      this.acc += dt;
      let n = 0;
      while (this.acc >= PHYSICS.paso.dt && n < PHYSICS.paso.maxPasosPorFrame) {
        this.sim.step(); this.acc -= PHYSICS.paso.dt; n++;
        if (this.sim.result) break;
      }
      if (n === PHYSICS.paso.maxPasosPorFrame) this.acc = 0;
      if (this.sim.result) {
        this.state.go(this.sim.result);
        this.stars = this.sim.result === 'ganado' ? starsFor(this.stroke.used, this.level.tinta, this.level.umbralesEstrellas) : 0;
        this.retryReady = performance.now();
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
    this.stars = 0; this.acc = 0;
    this.state.reset();
  }

  get timeLeft(): number { return Math.max(0, this.level.duracion - this.sim.time); }
  get inkLeft(): number { return this.stroke.remaining / this.level.tinta; }
  get lastRetryMs(): number { return this.retryReady; }
}
