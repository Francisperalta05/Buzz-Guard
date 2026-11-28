export type Dir = 'N' | 'E' | 'S' | 'W';
export type PowerKind = 'escudo' | 'iman' | 'lento';
export type FoodKind = 'normal' | 'dorada' | 'veneno' | PowerKind;

export interface Rules {
  cols: number; rows: number; largoInicial: number;
  inicio: { x: number; y: number; dir: Dir };
  intervaloBaseMs: number; intervaloMinMs: number; aceleraCada: number; aceleraMs: number;
  factorLento: number; ticksLento: number; ticksIman: number; radioIman: number;
  ventanaCombo: number; comboMax: number;
  puntosComida: number; crecerComida: number; puntosDorada: number; crecerDorada: number;
  ttlDorada: number; ttlPoder: number; ttlVeneno: number;
  veneno: { encoge: number; puntos: number; maxActivos: number };
  colaEntradas: number; dorada: number; poder: number;
}

export interface LevelOptions {
  wrap?: boolean; intervaloBaseMs?: number; intervaloMinMs?: number; aceleraCada?: number; aceleraMs?: number;
  comidas?: number; dorada?: number; poder?: number; poderes?: PowerKind[]; veneno?: number; ventanaCombo?: number; limiteTicks?: number;
}

export interface MoverDef { ruta: [number, number][]; periodo: number; modo: 'bucle' | 'vaiven' }

export interface Level {
  id: number; version: number; mapa: string[];
  inicio?: { x: number; y: number; dir: Dir };
  meta: { tipo: 'comer' | 'longitud' | 'puntos' | 'sobrevivir'; n: number };
  opciones: LevelOptions; moviles: MoverDef[];
  estrellas: { por: 'ticks' | 'puntos'; tres: number; dos: number };
  par: number; semilla: number;
}

export interface Cell { x: number; y: number }
export interface Food extends Cell { kind: FoodKind; ttl: number }

export type GameEvent =
  | { t: 'eat'; x: number; y: number; points: number; combo: number; golden: boolean }
  | { t: 'poison'; x: number; y: number; points: number }
  | { t: 'power'; x: number; y: number; kind: PowerKind }
  | { t: 'shield'; x: number; y: number }
  | { t: 'portal'; x: number; y: number }
  | { t: 'die'; cause: 'muro' | 'cuerpo' | 'movil' | 'tiempo' }
  | { t: 'win' };

export type Status = 'jugando' | 'ganado' | 'muerto';
