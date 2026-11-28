// Reglas base del juego: paso fijo y generador de azar con semilla.
// Lógica pura, sin navegador: Vitest la corre en Node (tests/unit/).

/** Paso de simulación en segundos: todo movimiento es por segundo, nunca por cuadro. */
export const STEP = 1 / 60;

/** Un paso de mulberry32: devuelve el nuevo estado interno y el número en [0, 1). */
function mulberry(s: number): { s: number; v: number } {
  const n = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(n ^ (n >>> 15), n | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return { s: n, v: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

/**
 * Generador con semilla (mulberry32). Todo el azar del juego sale de aquí,
 * nunca de Math.random, para que una repetición sea idéntica.
 */
export function makeRng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    const r = mulberry(s);
    s = r.s;
    return r.v;
  };
}

/** Un contenedor con el estado del generador, para poder guardarlo con la partida. */
export interface RngHolder {
  rng: number;
}

/** Siguiente número en [0, 1) del generador guardado en el estado (misma secuencia que makeRng). */
export function rand(h: RngHolder): number {
  const r = mulberry(h.rng);
  h.rng = r.s;
  return r.v;
}
