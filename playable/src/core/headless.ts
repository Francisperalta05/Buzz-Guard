import physics from '../../../shared/physics.json';
import type { LevelData, PhysicsConfig, Vec } from './types';
import { Simulation } from './sim';
import { Stroke } from './stroke';
import { simplifyStroke } from './simplify';

export const PHYSICS = physics as PhysicsConfig;

/** Dibuja un trazo punto a punto (como el puntero) y devuelve la polilínea simplificada, o null si es demasiado corto. */
export function drawStroke(level: LevelData, raw: Vec[], cfg = PHYSICS): { points: Vec[]; used: number } | null {
  const s = new Stroke(level, cfg);
  for (const p of raw) s.add(p);
  let len = 0;
  for (let i = 1; i < s.points.length; i++) len += Math.hypot(s.points[i]!.x - s.points[i - 1]!.x, s.points[i]!.y - s.points[i - 1]!.y);
  if (len < cfg.linea.longitudMinima) return null;
  return { points: simplifyStroke(s.points, cfg.linea.toleranciaRDP, cfg.linea.maxSegmentos), used: s.used };
}

/** Interpola una polilínea cada `step` px para emular movimientos del dedo. */
export function densify(pts: [number, number][], step = 6): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i]!, [bx, by] = pts[i + 1]!;
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
    for (let k = 0; k < n; k++) out.push({ x: ax + ((bx - ax) * k) / n, y: ay + ((by - ay) * k) / n });
  }
  const l = pts[pts.length - 1]!; out.push({ x: l[0], y: l[1] });
  return out;
}

export interface RunOutcome { result: 'ganado' | 'perdido' | null; cause: string | null; time: number; used: number }

/** Ejecuta un nivel completo sin DOM. `trazo` = puntos [x,y] en px, o null para no dibujar. */
export function runLevel(level: LevelData, trazo: [number, number][] | null, offset: Vec = { x: 0, y: 0 }, cfg = PHYSICS): RunOutcome {
  const sim = new Simulation(level, cfg);
  let used = 0;
  if (trazo) {
    const shifted = trazo.map(([x, y]) => [x + offset.x, y + offset.y] as [number, number]);
    const d = drawStroke(level, densify(shifted), cfg);
    if (d) { sim.launch(d.points); used = d.used; }
    else return { result: null, cause: 'trazo-corto', time: 0, used: 0 };
  } else sim.launch([]);
  const maxSteps = Math.ceil((level.duracion + 2) / cfg.paso.dt);
  for (let i = 0; i < maxSteps && !sim.result; i++) sim.step();
  return { result: sim.result, cause: sim.cause, time: sim.time, used };
}
