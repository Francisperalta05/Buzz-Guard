import n1 from '../../levels/nivel_01.json';
import n2 from '../../levels/nivel_02.json';
import type { LevelData } from './core/types';

/** Niveles del anuncio (los mismos JSON que usa el juego). */
export const LEVELS = [n1, n2] as unknown as LevelData[];
