export type GameStateName = 'intro' | 'esperando' | 'dibujando' | 'simulando' | 'ganado' | 'perdido';

const allowed: Record<GameStateName, GameStateName[]> = {
  intro: ['esperando'],
  esperando: ['dibujando'],
  dibujando: ['simulando', 'esperando'],
  simulando: ['ganado', 'perdido'],
  ganado: [],
  perdido: [],
};

export class GameState {
  current: GameStateName = 'intro';
  /** Devuelve true si la transición es válida y se aplicó. */
  go(next: GameStateName): boolean {
    if (!allowed[this.current].includes(next)) return false;
    this.current = next;
    return true;
  }
  reset(): void { this.current = 'esperando'; }
}
