// Todas las matrices de las estructuras (B4), reunidas, y el mostrador sin toldo derivado del que ya existe.
import { MATRICES_BASE_1 } from './matrices_base_1';
import { MATRICES_BASE_2 } from './matrices_base_2';
import { MATRICES_BASE_3 } from './matrices_base_3';
import { MATRICES_CAMPAMENTO_1 } from './matrices_campamento_1';
import { MATRICES_CAMPAMENTO_2 } from './matrices_campamento_2';

export const MATRICES: Record<string, string[]> = {
  ...MATRICES_BASE_1, ...MATRICES_BASE_2, ...MATRICES_BASE_3, ...MATRICES_CAMPAMENTO_1, ...MATRICES_CAMPAMENTO_2,
};

/**
 * El mostrador de siempre sin las `filas` de arriba (el toldo): se reutiliza el mismo dibujo, no se copia.
 * Arriba de los postes y de la barra del gancho se pone una fila de contorno `k`, que el recorte se llevó.
 */
export function sinToldo(mostrador: string[], filas: number): string[] {
  const resto = mostrador.slice(filas);
  const borde = [...resto[0]].map(c => (c !== '.' ? 'k' : '.')).join('');
  return [borde, ...resto];
}

/** Ancho y alto de una matriz (en px del mundo). */
export function tamano(rows: string[]): [number, number] {
  return [rows[0].length, rows.length];
}
