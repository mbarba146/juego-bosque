// Asignación magnética de toques a botones (design/ux-v2.md §4.2). Pura: sin DOM.

export type IdBoton = 'disparar' | 'rodar' | 'frasco';

export interface BotonGeom { id: IdBoton; cx: number; cy: number; r: number }

export interface Disposicion {
  /** Solo los toques con x > xMin e y > yMin entran en la zona derecha. */
  xMin: number;
  yMin: number;
  /** Distancia máxima al borde del botón para que un toque "fuera" se le asigne (60 pt). */
  imanPt: number;
  botones: BotonGeom[];
}

export const IMAN_PT = 60;

/** Distancia del punto al borde del botón (negativa si está dentro). */
export function distanciaAlBorde(x: number, y: number, b: BotonGeom): number {
  return Math.hypot(x - b.cx, y - b.cy) - b.r;
}

/**
 * Botón al que pertenece un toque que empieza en (x, y), o null.
 * Gana el de borde más cercano; el límite (imanPt) es inclusivo.
 */
export function asignarBoton(x: number, y: number, d: Disposicion): IdBoton | null {
  if (!(x > d.xMin) || !(y > d.yMin)) return null;
  let mejor: IdBoton | null = null;
  let dMejor = Infinity;
  for (const b of d.botones) {
    const dist = distanciaAlBorde(x, y, b);
    if (dist <= d.imanPt && dist < dMejor) { dMejor = dist; mejor = b.id; }
  }
  return mejor;
}
