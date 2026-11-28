import type { Cell } from './engine/types';

/** Mundo lógico 720×1280 (vertical). La rejilla 15×25 ocupa 600×1000 con celdas de 40 px. */
export const WORLD_W = 720;
export const WORLD_H = 1280;
export const CELL = 40;
export const OX = 60;
export const OY = 150;

export const cellCenter = (c: Cell): { x: number; y: number } => ({ x: OX + c.x * CELL + CELL / 2, y: OY + c.y * CELL + CELL / 2 });
