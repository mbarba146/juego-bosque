// Relojes y números de la nieve (osos-v3 §9 y §10.2). Funciones puras: sin Phaser, sin DOM y sin azar.
// Lo que parece azar (la pausa de cada árbol, la deriva de cada copo) sale de un hash del id o del índice.

/** Frames de la lágrima (sprite `lagrima`) y duración de cada uno. */
export const FRAMES_LAGRIMA = 8;
export const MS_FRAME_LAGRIMA = 280;
export const CICLO_GOTA_MS = FRAMES_LAGRIMA * MS_FRAME_LAGRIMA;
/** Pausa entre dos gotas del mismo ojo: de 1,5 a 4 s, distinta por árbol. */
export const PAUSA_MIN_MS = 1500;
export const PAUSA_MAX_MS = 4000;
/** La gota que cae deja 1 px en la nieve del pie durante este tiempo. */
export const MANCHA_PIE_MS = 2000;

/** Mezcla de bits (Wang): un entero cualquiera sale como otro entero sin relación visible. Siempre sin signo. */
export function hash32(n: number): number {
  let h = (n | 0) ^ 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Pausa de un árbol, en ms (1 500 a 4 000). Depende solo de su `id`. */
export function pausaArbol(id: number): number {
  return PAUSA_MIN_MS + (hash32(id) % (PAUSA_MAX_MS - PAUSA_MIN_MS + 1));
}

/** Duración de un ciclo completo (gota y pausa) de un árbol. */
export function cicloArbol(id: number): number {
  return CICLO_GOTA_MS + pausaArbol(id);
}

export interface MarcoLagrima {
  /** Frame 0–7 de la gota, o null mientras dura la pausa. */
  frame: number | null;
  /** Ms desde que terminó de caer la última gota (0 si la gota va cayendo): sirve para el píxel del pie. */
  desdeCaida: number;
}

/**
 * Qué se ve de la lágrima de un ojo en el instante `tMs`. El ojo derecho (`ojo` 1) va medio ciclo detrás del izquierdo.
 * El resultado no cambia entre dos cuadros del mismo instante.
 */
export function marcoLagrima(id: number, ojo: 0 | 1, tMs: number): MarcoLagrima {
  const ciclo = cicloArbol(id);
  const fase = (((tMs + ojo * ciclo / 2) % ciclo) + ciclo) % ciclo;
  if (fase < CICLO_GOTA_MS) return { frame: Math.floor(fase / MS_FRAME_LAGRIMA), desdeCaida: 0 };
  return { frame: null, desdeCaida: fase - CICLO_GOTA_MS };
}

/** ¿Se ve el píxel `e` en la nieve del pie? Dura `MANCHA_PIE_MS` tras cada caída, o hasta que caiga la siguiente. */
export function manchaVisible(m: MarcoLagrima): boolean {
  return m.frame === null && m.desdeCaida < MANCHA_PIE_MS;
}

// ---- Ventisca ------------------------------------------------------------------------------------

export type FaseVentisca = 'calma' | 'aviso' | 'racha';

/** Lo que `data/osos.json` pone en el bloque `ventisca` y que la vista necesita. */
export interface CfgVentisca {
  velo_alfa: number; claro_px: number;
  copos_calma: number; copos_racha: number; vel_copos_calma: number; vel_copos_racha: number;
}

export interface TonoVentisca {
  /** Cuántos copos se ven (de 0 al máximo del bloque). */
  copos: number;
  /** Velocidad de caída en px/s. */
  vel: number;
  /** Inclinación: px que se corre un copo a un lado por cada px que baja (0 = recta). */
  inclina: number;
  /** Alfa del velo (0 a `velo_alfa`). */
  velo: number;
}

/** Fracción del tiempo de la racha que dura el fundido de entrada y el de salida del velo. */
export const FUNDIDO_ENTRADA = 0.1;
export const FUNDIDO_SALIDA = 0.2;
/** Inclinación de los copos a toda racha (diagonal). */
export const INCLINA_RACHA = 1.2;

const mezcla = (a: number, b: number, t: number): number => a + (b - a) * Math.min(1, Math.max(0, t));

/**
 * El tono de la ventisca en una fase y un avance (0–1 dentro de la fase). En calma caen 24 copos rectos y lentos; en el
 * aviso el viento sube y se inclinan; en la racha son 48, rápidos y en diagonal, con el velo encima.
 * Con `reducido` (prefers-reduced-motion) los copos no aceleran ni se inclinan y el velo aparece sin fundido.
 */
export function tonoVentisca(fase: FaseVentisca, avance: number, cfg: CfgVentisca, reducido: boolean): TonoVentisca {
  const a = Math.min(1, Math.max(0, avance));
  if (reducido) {
    return { copos: fase === 'racha' ? cfg.copos_racha : cfg.copos_calma, vel: cfg.vel_copos_calma, inclina: 0, velo: fase === 'racha' ? cfg.velo_alfa : 0 };
  }
  if (fase === 'calma') return { copos: cfg.copos_calma, vel: cfg.vel_copos_calma, inclina: 0, velo: 0 };
  if (fase === 'aviso') {
    return {
      copos: Math.round(mezcla(cfg.copos_calma, cfg.copos_racha, a)),
      vel: mezcla(cfg.vel_copos_calma, cfg.vel_copos_racha, a),
      inclina: mezcla(0, INCLINA_RACHA, a),
      velo: 0,
    };
  }
  // Racha: el aviso ya subió el viento, así que los copos arrancan a toda fuerza y solo aflojan al final;
  // el velo entra con un fundido corto y sale con otro más largo.
  const afloja = Math.min(1, (1 - a) / FUNDIDO_SALIDA);
  const velo = Math.min(1, a / FUNDIDO_ENTRADA, afloja);
  return {
    copos: Math.round(mezcla(cfg.copos_calma, cfg.copos_racha, afloja)),
    vel: mezcla(cfg.vel_copos_calma, cfg.vel_copos_racha, afloja),
    inclina: mezcla(0, INCLINA_RACHA, afloja),
    velo: cfg.velo_alfa * velo,
  };
}

/**
 * Posición de un copo en pantalla. `reloj` son segundos de recorrido acumulado a la velocidad del momento (no el tiempo
 * a secas: así un cambio de velocidad no teletransporta los copos). Cada copo tiene su columna, su fase y su deriva.
 */
export function posicionCopo(i: number, recorrido: number, inclina: number, ancho: number, alto: number): { x: number; y: number; grande: boolean } {
  const h = hash32(i * 2654435761 + 12345);
  const x0 = (h % 10000) / 10000 * ancho;
  const y0 = ((h >>> 8) % 10000) / 10000 * alto;
  const deriva = ((h >>> 16) % 7 - 3) * 0.04; // cada copo se desvía un poco para que no caigan en fila
  const y = (((y0 + recorrido) % alto) + alto) % alto;
  const x = ((((x0 + (inclina + deriva) * recorrido) % ancho) + ancho) % ancho);
  return { x: Math.floor(x), y: Math.floor(y), grande: (h & 3) === 0 };
}
