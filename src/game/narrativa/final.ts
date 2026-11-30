// Secuencia de la escena final como datos. Sin dibujo.
import { textos } from './textos';

export interface PasoFinal {
  id: string;
  /** Duración en ms (0 = la dicta el jugador). */
  ms: number;
  sinSaludo: boolean;
  nieve: boolean;
  sinRebrote: boolean;
  sinNiebla: boolean;
}

/** Paso en el que se enciende cada bandera; se mantiene hasta el final. */
const ENCIENDE = {
  sinSaludo: 'despertar_silencio',
  nieve: 'nieva',
  sinRebrote: 'nada_rebrota',
  sinNiebla: 'sin_niebla',
} as const;

export function pasosFinal(): PasoFinal[] {
  const pasos = textos().final.pasos;
  const idx = (id: string) => pasos.findIndex(p => p.id === id);
  return pasos.map((p, i) => ({
    id: p.id,
    ms: p.ms,
    sinSaludo: i >= idx(ENCIENDE.sinSaludo),
    nieve: i >= idx(ENCIENDE.nieve),
    sinRebrote: i >= idx(ENCIENDE.sinRebrote),
    sinNiebla: i >= idx(ENCIENDE.sinNiebla),
  }));
}
