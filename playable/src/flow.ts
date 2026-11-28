import { Game } from './game';
import { LEVELS } from './levels';
import type { AdNetwork } from './net/adapter';
import type { Vec } from './core/types';

export type Stage = 1 | 2 | 'fin';
export type ButtonId = 'cta' | 'download' | 'hint';
export interface Button { id: ButtonId; x: number; y: number; w: number; h: number }

export const IDLE_HAND_S = 5;
const HAND_CYCLE = 3.2;

/** Posición y progreso de la mano tutorial sobre una polilínea (t en segundos del ciclo). */
export function handPose(path: [number, number][], t: number): { x: number; y: number; progress: number; down: boolean; alpha: number } {
  const c = ((t % HAND_CYCLE) + HAND_CYCLE) % HAND_CYCLE;
  const lens: number[] = []; let total = 0;
  for (let i = 1; i < path.length; i++) { const l = Math.hypot(path[i]![0] - path[i - 1]![0], path[i]![1] - path[i - 1]![1]); lens.push(l); total += l; }
  const move0 = 0.5, move1 = 2.1;
  const p = c < move0 ? 0 : c > move1 ? 1 : (c - move0) / (move1 - move0);
  let d = p * total, i = 0;
  while (i < lens.length - 1 && d > lens[i]!) { d -= lens[i]!; i++; }
  const a = path[i]!, b = path[i + 1] ?? a, k = lens[i] ? Math.min(1, d / lens[i]!) : 0;
  const alpha = c < 0.3 ? c / 0.3 : c > 2.6 ? Math.max(0, 1 - (c - 2.6) / 0.5) : 1;
  return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, progress: p, down: c >= 0.3 && c <= 2.4, alpha };
}

/** Guion del anuncio: nivel 1 → nivel 2 → pantalla final con CTA. Sin DOM. */
export class Flow {
  stage: Stage = 1;
  game: Game;
  losses = 0;            // derrotas seguidas
  stars: number[] = [];  // estrellas por nivel ganado
  handOn = true;         // mano tutorial visible desde el segundo 0
  handT = 0;
  hintOn = false;
  idle = 0;
  endT = 0;
  buttons: Button[] = []; // los rellena el render cada frame
  ctaClicks = 0;
  paused = false;
  private advanced = false;

  constructor(readonly net: AdNetwork) {
    this.game = this.makeGame(0);
  }

  private makeGame(i: number): Game {
    const g = new Game(LEVELS[i]!);
    g.showRetryOnWin = false;
    g.skipIntro();
    g.onEvent = (e, n) => {
      if (e === 'lose') this.losses++;
      if (e === 'win') this.losses = 0;
      this.onEvent(e, n);
    };
    return g;
  }
  /** Gancho externo (audio). */
  onEvent: (e: Parameters<Game['onEvent']>[0], n?: number) => void = () => {};

  get level() { return this.game.level; }
  get offerHelp(): boolean { return this.stage !== 'fin' && this.game.state.current === 'perdido' && this.losses >= 2; }
  get totalStars(): number { return this.stars.length ? Math.round(this.stars.reduce((a, b) => a + b, 0) / this.stars.length) : 0; }

  update(dt: number): void {
    if (this.paused) return;
    this.handT += dt;
    if (this.stage === 'fin') { this.endT += dt; return; }
    this.game.update(dt);
    const s = this.game.state.current;
    if (s === 'esperando') {
      this.idle += dt;
      if (this.idle >= IDLE_HAND_S) this.handOn = true;
    } else this.idle = 0;
    if (s === 'ganado' && this.game.resultT > 1.9 && !this.advanced) this.advance();
  }

  private advance(): void {
    this.advanced = true;
    this.stars.push(this.game.stars);
    this.hintOn = false; this.handOn = false;
    if (this.stage === 1) {
      this.stage = 2; this.game = this.makeGame(1); this.advanced = false; this.idle = 0;
    } else {
      this.stage = 'fin'; this.endT = 0;
      this.net.gameEnd();
    }
  }

  private hit(p: Vec): Button | undefined {
    return this.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  }

  /** `true` si el toque lo consumió un botón. */
  pointerDown(p: Vec): boolean {
    const b = this.hit(p);
    if (b) {
      if (b.id === 'cta' || b.id === 'download') { this.ctaClicks++; this.net.openStore(); }
      else if (b.id === 'hint') this.showHint();
      return true;
    }
    if (this.stage === 'fin') return false;
    this.idle = 0;
    if (this.game.state.current === 'esperando') { this.handOn = false; this.hintOn = false; }
    this.game.pointerDown(p);
    return false;
  }
  pointerMove(p: Vec): void { if (this.stage !== 'fin') this.game.pointerMove(p); }
  pointerUp(): void { if (this.stage !== 'fin') this.game.pointerUp(); }
  cancel(): void { if (this.stage !== 'fin') this.game.discard(); }

  /** Reinicia el nivel y muestra el trazo solución animado. */
  showHint(): void {
    this.game.restart();
    this.hintOn = true; this.handOn = true; this.handT = 0; this.idle = 0;
  }

  get handPath(): [number, number][] { return this.level.trazoSolucion; }
}
