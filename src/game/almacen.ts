// Almacén de la base: leña y carne que el jugador y los empleados dejan, sin tope (economia-v2 §4).
// Sin Phaser ni DOM. El mostrador vende de aquí; las puertas y la arena cobran de aquí.
import type { Category, GameData, Item, State } from './tipos';

export function categoryOf(data: GameData, item: Item): Category {
  return data.balance.resources[item].category;
}

export function priceOfItem(data: GameData, item: Item): number {
  return data.balance.resources[item]?.price ?? 0;
}

export function addStock(state: State, item: Item, n = 1): void {
  state.stock[item] = (state.stock[item] ?? 0) + n;
}

/** Quita una pieza del almacén; false si no hay. */
export function takeStock(state: State, item: Item): boolean {
  if ((state.stock[item] ?? 0) <= 0) return false;
  state.stock[item]--;
  if (state.stock[item] === 0) delete state.stock[item];
  return true;
}

/** Recursos de una categoría, del más caro al más barato (orden de venta, balance.shop.sell_order). */
export function itemsOf(data: GameData, cat: Category, order: 'desc' | 'asc' = 'desc'): Item[] {
  const items = Object.keys(data.balance.resources).filter(i => data.balance.resources[i].category === cat);
  items.sort((a, b) => (data.balance.resources[b].price - data.balance.resources[a].price) * (order === 'desc' ? 1 : -1));
  return items;
}

/** Piezas en el almacén de una categoría. */
export function stockOf(state: State, data: GameData, cat: Category): number {
  let n = 0;
  for (const [item, k] of Object.entries(state.stock)) if (data.balance.resources[item]?.category === cat) n += k;
  return n;
}

/** Piezas de una categoría en la carga. */
export function carryOf(state: State, data: GameData, cat: Category): number {
  return state.carry.filter(i => categoryOf(data, i) === cat).length;
}

/** Lo que las puertas, la entrada o la cabaña tienen apartado: no se vende (economia-v2 §4.1.7). */
export interface Reserve {
  specific: Record<string, number>;
  /** Leña cualquiera apartada. */
  anyFirewood: number;
}

export const NO_RESERVE: Reserve = { specific: {}, anyFirewood: 0 };

/** Piezas de la categoría que se pueden vender ahora (almacén menos lo apartado). */
export function sellableCount(state: State, data: GameData, cat: Category, reserve: Reserve = NO_RESERVE): number {
  let held = cat === 'firewood' ? reserve.anyFirewood : 0;
  for (const [item, n] of Object.entries(reserve.specific)) {
    if (data.balance.resources[item]?.category === cat) held += Math.min(n, state.stock[item] ?? 0);
  }
  return Math.max(0, stockOf(state, data, cat) - held);
}

/** El recurso que se vende ahora en la categoría: el más caro que tenga existencias libres. null si no hay. */
export function nextSale(state: State, data: GameData, cat: Category, reserve: Reserve = NO_RESERVE): Item | null {
  if (sellableCount(state, data, cat, reserve) <= 0) return null;
  for (const item of itemsOf(data, cat, 'desc')) {
    if ((state.stock[item] ?? 0) - (reserve.specific[item] ?? 0) > 0) return item;
  }
  return null;
}
