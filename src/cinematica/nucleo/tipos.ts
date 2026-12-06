// Contratos de la cinemática (design/v4/tecnica-cinematica.md §3). Sin Phaser y sin DOM.

export const ANCHO = 207;
export const ALTO = 448;
/** Zona segura vertical: nada esencial fuera de y 56..392. */
export const SEGURA_Y0 = 56;
export const SEGURA_Y1 = 392;
/** Matriz de Bayer 4 × 4 (valores 0..15), fila por fila: `BAYER[(y & 3) * 4 + (x & 3)]`. */
export const BAYER = new Uint8Array([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]);
/** Bit 7 de `pix`: píxel emisivo (color puro de la paleta; ignora la luz y el tinte del ambiente). */
export const EMISIVO = 128;

/**
 * Búfer indexado de 207 × 448.
 * - `pix`: índice de color por píxel (0 = vacío, 1..35 = clave de la paleta); bit 7 = emisivo.
 * - `luz`: nivel de luz 0..4 por píxel.
 * - `cam`: cámara en píxeles del mundo. Lo que se dibuja cae en pantalla en x − round(cam.x × par).
 * - `par`: factor de parallax de la capa actual (1 = se mueve con la cámara, 0 = pegado a la pantalla).
 *   Se cambia con `capa(l, factor)`; `limpiar` lo deja en 1.
 */
export interface Lienzo {
  ancho: 207;
  alto: 448;
  pix: Uint8Array;
  luz: Uint8Array;
  cam: { x: number; y: number };
  par: number;
}

export type AmbienteId =
  | 'claro' | 'lumbre' | 'helada' | 'trato' | 'pintado' | 'gris' | 'nevado' | 'ascua' | 'amanecer';

export interface Ambiente {
  /** Color hacia el que cae la sombra (nivel 0 ≈ este color). */
  sombra: string;
  /** Color que tiñe las claves, conservando su claridad. */
  tinte: string;
  /** 0 = sin teñir (nivel 4 = paleta exacta), 1 = todo del tono del tinte. */
  fuerza: number;
  /** Nivel de luz con el que empieza un plano de este ambiente (0..4). */
  luzBase: number;
}

export type Salida = 'corte' | 'fundido' | 'iris' | 'escarcha' | 'blanco' | 'crema';

export interface Plano {
  /** "P3.8" */
  id: string;
  /** 0..7 */
  acto: number;
  /** Duración en ms (de planos/tiempos.ts). */
  ms: number;
  ambiente: AmbienteId;
  /** t = ms dentro del plano; p = t / ms. Función pura de t. */
  dibujar(l: Lienzo, t: number, p: number): void;
  salida?: { tipo: Salida; ms: number };
  /** Marcas de sonido, sin audio todavía. */
  sonidos?: { en: number; id: string }[];
  /**
   * Instantes clave (ms dentro del plano) para las capturas de revisión: los cuadros que cuentan el plano.
   * Fuera de la transición de salida (un fundido a medias no es una clave). Opcional: sin él, quien captura
   * reparte los instantes a su manera.
   */
  claves?: number[];
}

/** Sprite ya convertido: `pix` lleva índices de paleta (0 = transparente), fila por fila. */
export interface Sprite {
  w: number;
  h: number;
  pix: Uint8Array;
}

/** Una pieza de demostración: dibuja algo en el lienzo en el instante t (ms). Función pura de t. */
export type Ficha = (l: Lienzo, t: number) => void;
/** Lo que exporta cada archivo de arte como `FICHAS`, para `scripts/cine-lamina.mjs`. */
export type Fichas = Record<string, Ficha>;

/** Caja en coordenadas del mundo (las mismas x, y que recibió quien dibujó). */
export interface Caja {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Color al dibujar: una clave de la paleta ('k') o un índice ya resuelto (p. ej. `emi('y')`). */
export type Color = string | number;
