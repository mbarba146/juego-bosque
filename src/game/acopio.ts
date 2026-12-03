// Resumen de una carga para las fichas del puesto de acopio y de la carreta (plan-v3 §1c). Lógica pura.
import type { Item } from './tipos';

export interface Ficha { item: Item; n: number }
export interface ResumenCarga {
  /** Una por tipo, de más a menos piezas; a igualdad, el que apareció primero en la carga. */
  fichas: Ficha[];
  /** Piezas de los tipos que no caben (0 si caben todos). Ocupa el último de los `max` sitios. */
  mas: number;
}

/**
 * Agrupa la carga por tipo. Si hay más tipos que `max`, se muestran `max - 1` fichas y el resto
 * (los tipos sobrantes, la última ficha incluida) se suma en `mas` para dibujar "+N".
 */
export function resumenCarga(items: readonly Item[], max: number): ResumenCarga {
  const cuenta = new Map<Item, number>();
  for (const it of items) cuenta.set(it, (cuenta.get(it) ?? 0) + 1);
  // Array.prototype.sort es estable: el empate respeta el orden de primera aparición.
  const todas: Ficha[] = [...cuenta].map(([item, n]) => ({ item, n })).sort((a, b) => b.n - a.n);
  if (max <= 0) return { fichas: [], mas: items.length };
  if (todas.length <= max) return { fichas: todas, mas: 0 };
  const fichas = todas.slice(0, max - 1);
  const mas = todas.slice(max - 1).reduce((s, f) => s + f.n, 0);
  return { fichas, mas };
}

/** Piezas apiladas a la vista en la carreta (hasta 4): vacía 0, 1–6 son 2, 7–13 son 3, 14 o más son 4. */
export function piezasApiladas(n: number): number {
  if (n <= 0) return 0;
  if (n <= 6) return 2;
  return n <= 13 ? 3 : 4;
}
