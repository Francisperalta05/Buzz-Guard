export interface Vec { x: number; y: number }

export interface LevelData {
  id: number; version: number; idea?: string; duracion: number; tinta: number;
  personaje: { x: number; y: number; ancho?: number; alto?: number };
  criaderos: { x: number; y: number; cantidad: number; intervalo: number; retraso?: number }[];
  obstaculos: {
    tipo: 'plataforma' | 'bloque'; x: number; y: number; ancho: number; alto: number; angulo?: number;
    movil?: { eje: 'x' | 'y'; amplitud: number; periodo: number; fase?: number };
  }[];
  peligros: { tipo: 'agua' | 'fogata' | 'cactus'; x: number; y: number; ancho: number; alto: number }[];
  umbralesEstrellas: { tres: number; dos: number };
  trazoSolucion: [number, number][];
  pista: string;
}

export interface PhysicsConfig {
  mundo: { ancho: number; alto: number; pxPorMetro: number };
  paso: { dt: number; maxPasosPorFrame: number; subpasosMosquito: number };
  gravedad: number;
  linea: { ancho: number; densidad: number; friccion: number; restitucion: number; maxSegmentos: number; toleranciaRDP: number; longitudMinima: number };
  mosquito: { radio: number; velocidadMax: number; fuerzaMax: number; separacion: number; ruido: number; semilla: number; retrasoInicial: number };
  flujo: { celda: number; recalculoMs: number };
  personaje: { golpeFuerte: number };
  estrellas: { tres: number; dos: number };
  criadero: { radio: number };
  reinicioMaxMs: number;
}
