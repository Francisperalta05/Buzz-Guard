import { botDir } from './engine/bot';
import type { Dir, Level } from './engine/types';
import n1 from '../../levels/nivel_01.json';
import n5 from '../../levels/nivel_05.json';
import type { AdNetwork } from './net/adapter';
import { Session } from './session';
import type { GameEvent } from './engine/types';

export type Stage = 1 | 2 | 'fin';
export type ButtonId = 'cta' | 'download' | 'hint';
export interface Button { id: ButtonId; x: number; y: number; w: number; h: number }

export const IDLE_HAND_S = 5;
const HAND_CYCLE = 2.4;

/** Niveles del anuncio: los mismos del juego con una meta más corta para que dure 20-30 s. */
export const AD_LEVELS: Level[] = [
  { ...(n1 as unknown as Level), meta: { tipo: 'comer', n: 4 }, estrellas: { por: 'ticks', tres: 90, dos: 140 } },
  { ...(n5 as unknown as Level), meta: { tipo: 'comer', n: 5 }, estrellas: { por: 'ticks', tres: 110, dos: 170 } },
];

/** Gesto de «desliza»: progreso, posición y opacidad dentro de un ciclo. */
export function handPose(t: number): { progress: number; down: boolean; alpha: number } {
  const c = ((t % HAND_CYCLE) + HAND_CYCLE) % HAND_CYCLE;
  const p = c < 0.4 ? 0 : c > 1.4 ? 1 : (c - 0.4) / 1.0;
  return { progress: p, down: c >= 0.25 && c <= 1.6, alpha: c < 0.25 ? c / 0.25 : c > 1.9 ? Math.max(0, 1 - (c - 1.9) / 0.5) : 1 };
}

/** Guion del anuncio: nivel 1 → nivel 2 → pantalla final con CTA. Sin DOM. */
export class Flow {
  stage: Stage = 1;
  game: Session;
  losses = 0;
  scores: number[] = [];
  stars: number[] = [];
  handOn = true;
  handT = 0;
  idle = 0;
  endT = 0;
  buttons: Button[] = [];
  ctaClicks = 0;
  paused = false;
  onEvent: (e: GameEvent | { t: 'tick' } | { t: 'star'; n: number } | { t: 'retry' } | { t: 'turn' }) => void = () => {};
  private advanced = false;
  private starsShown = 0;

  constructor(readonly net: AdNetwork) { this.game = this.make(0); }

  private make(i: number): Session {
    const g = new Session(AD_LEVELS[i]!);
    g.onEvent = (e) => {
      if (e.t === 'die') this.losses++;
      if (e.t === 'win') this.losses = 0;
      this.onEvent(e);
    };
    g.onTurn = () => this.onEvent({ t: 'turn' });
    this.starsShown = 0;
    this.handDir = botDir(g.engine, 3);
    return g;
  }

  get level() { return this.game.level; }
  get offerHelp(): boolean { return this.stage !== 'fin' && this.game.status === 'muerto' && this.losses >= 2; }
  get totalStars(): number { return this.stars.length ? Math.round(this.stars.reduce((a, b) => a + b, 0) / this.stars.length) : 0; }
  get totalScore(): number { return this.scores.reduce((a, b) => a + b, 0); }
  /** Dirección que muestra la mano: la que recomendaría el bot al empezar el nivel. */
  handDir: Dir = 'N';

  update(dt: number): void {
    if (this.paused) return;
    this.handT += dt;
    if (this.stage === 'fin') { this.endT += dt; return; }
    this.game.update(dt);
    const g = this.game;
    if (!g.started && g.status === 'jugando') { this.idle += dt; if (this.idle >= IDLE_HAND_S) this.handOn = true; } else this.idle = 0;
    if (g.status === 'ganado') {
      const stars = g.engine.stars();
      while (this.starsShown < stars && g.winT > 0.5 + this.starsShown * 0.35) { this.starsShown++; this.onEvent({ t: 'star', n: this.starsShown }); }
      if (g.winT > 2.2 && !this.advanced) this.advance();
    }
  }

  private advance(): void {
    this.advanced = true;
    this.scores.push(this.game.engine.score);
    this.stars.push(this.game.engine.stars());
    this.handOn = false;
    if (this.stage === 1) { this.stage = 2; this.game = this.make(1); this.advanced = false; this.handOn = true; this.idle = 0; }
    else { this.stage = 'fin'; this.endT = 0; this.net.gameEnd(); }
  }

  private hit(x: number, y: number): Button | undefined { return this.buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); }

  /** Toque en coordenadas del mundo. `true` si lo consumió un botón. */
  pointerDown(x: number, y: number): boolean {
    const b = this.hit(x, y);
    if (b) {
      if (b.id === 'cta' || b.id === 'download') { this.ctaClicks++; this.net.openStore(); }
      else this.showHint();
      return true;
    }
    if (this.stage === 'fin') return false;
    this.idle = 0;
    if (this.game.status === 'muerto' && this.game.deadT > 0.35) { this.retry(); return false; }
    return false;
  }

  swipe(d: Dir): void {
    if (this.stage === 'fin' || this.paused) return;
    this.idle = 0;
    if (this.game.swipe(d)) this.handOn = false;
  }

  retry(): void {
    this.onEvent({ t: 'retry' });
    this.game = this.make(this.stage === 1 ? 0 : 1);
    this.advanced = false;
    this.handOn = false;
  }

  /** Reinicia el nivel mostrando la mano con la primera dirección recomendada. */
  showHint(): void { this.retry(); this.handOn = true; this.handT = 0; this.idle = 0; }
}
