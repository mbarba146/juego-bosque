// Tira de la tienda (plan-v3 §1b): cuánta gente hay en la fila y qué piden que no hay. Lógica pura, sin DOM.
import { sellableCount } from './almacen';
import { currentReserve } from './mostrador';
import type { Category, GameData, State } from './tipos';

export type NivelTira = 'ok' | 'falta' | 'urge' | 'critico';

export interface ResumenTienda {
  /** Clientes en la fila que piden algo (sin la clienta que no pide ni los que ya se van). */
  fila: number;
  /** Lo que falta por categoría: pedido menos vendible, nunca negativo. */
  falta: Record<Category, number>;
  nivel: NivelTira;
}

const CATEGORIAS: Category[] = ['firewood', 'meat'];

export function resumenTienda(state: State, data: GameData): ResumenTienda {
  const reserve = currentReserve(state, data);
  const fila = state.customers.filter(c => c.phase !== 'leaving' && !c.scarf);
  const pedido: Record<Category, number> = { firewood: 0, meat: 0 };
  for (const c of fila) pedido[c.cat] += Math.max(0, c.wants - c.served);
  const falta: Record<Category, number> = { firewood: 0, meat: 0 };
  for (const cat of CATEGORIAS) falta[cat] = Math.max(0, pedido[cat] - sellableCount(state, data, cat, reserve));

  let nivel: NivelTira = 'ok';
  if (CATEGORIAS.some(cat => falta[cat] > 0)) {
    nivel = 'falta';
    const { patience_warn: urge, patience_critical: critico } = data.layout.ui;
    // Solo cuentan los clientes que piden algo que no hay.
    for (const c of fila) {
      if (falta[c.cat] <= 0 || c.wants - c.served <= 0) continue;
      const p = c.patience / c.patienceMax;
      if (p < critico) nivel = 'critico';
      else if (p < urge && nivel !== 'critico') nivel = 'urge';
    }
  }
  return { fila: fila.length, falta, nivel };
}
