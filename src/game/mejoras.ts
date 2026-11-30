// Mejoras y puertas: círculos de compra en el suelo. Pararse encima va pagando monedas y recursos; el pago parcial se guarda.
// Implementa design/economia-v2.md §7 (todas las mejoras), §4.1 (lo apartado), §5.2 (ayuda al torpe) y las puertas por carta leída.
import { itemsOf, takeStock, type Reserve } from './almacen';
import { countItem, dist, readCards, zoneNumber } from './estado';
import type { Cost, GameData, Progress, State, Upgrade } from './tipos';

export type UpgradeStatus = 'available' | 'locked' | 'bought';

export function isBought(state: State, id: string): boolean {
  return state.upgrades.bought.includes(id);
}

/** Los requisitos de mejoras previas están comprados (aún sin mirar la carta). */
export function requiresMet(state: State, up: Upgrade): boolean {
  return !isBought(state, up.id) && up.requires.every(r => isBought(state, r));
}

/** La mejora ya aparece en el mundo: las de combate esperan a las caídas (decisión 6). */
export function appears(state: State, up: Upgrade): boolean {
  return state.arena.deaths >= (up.requires_arena_deaths ?? 0);
}

/** Se puede pagar ahora: requisitos, carta leída (si la puerta la pide) y caídas. */
export function isAvailable(state: State, up: Upgrade): boolean {
  if (!requiresMet(state, up) || !appears(state, up)) return false;
  if (up.requires_card !== undefined && !readCards(state).includes(up.requires_card)) return false;
  return true;
}

/** Costo base de una mejora: monedas más recursos (la leña de los caminos y los `items` de la cabaña). */
export function baseCost(up: Upgrade): Cost {
  const items: Record<string, number> = { ...(up.items ?? {}) };
  if (up.wood > 0 && up.wood_item) items[up.wood_item] = (items[up.wood_item] ?? 0) + up.wood;
  return { coins: up.coins, items };
}

/** La mejora que recibe el descuento de `catch_up`: la primera disponible que no es de combate (obligatoria antes que opcional). */
export function catchUpTarget(state: State, data: GameData): Upgrade | null {
  const list = data.balance.upgrades.filter(u => isAvailable(state, u) && u.kind !== 'combat' && u.kind !== 'loop');
  return list.find(u => !u.optional) ?? list[0] ?? null;
}

/** Descuento actual de la ayuda (0 a max_discount): empieza tras after_s sin comprar y sube por minuto. */
export function catchUpDiscount(state: State, data: GameData): number {
  const c = data.balance.catch_up;
  if (state.sinceBuyT < c.after_s) return 0;
  return Math.min(c.max_discount, ((state.sinceBuyT - c.after_s) / 60) * c.discount_per_min);
}

/** Costo real con la ayuda aplicada (solo a las monedas del círculo objetivo). */
export function costOf(state: State, data: GameData, up: Upgrade): Cost {
  const c = baseCost(up);
  if (catchUpTarget(state, data)?.id === up.id) c.coins = Math.ceil(c.coins * (1 - catchUpDiscount(state, data)));
  return c;
}

/** Las disponibles más la siguiente bloqueada (en gris) que ya aparece. */
export function visibleUpgrades(state: State, data: GameData): { up: Upgrade; status: UpgradeStatus }[] {
  const out: { up: Upgrade; status: UpgradeStatus }[] = [];
  let lockedShown = false;
  for (const up of data.balance.upgrades) {
    if (isBought(state, up.id)) continue;
    if (isAvailable(state, up)) out.push({ up, status: 'available' });
    else if (!lockedShown && appears(state, up)) {
      out.push({ up, status: 'locked' });
      lockedShown = true;
    }
  }
  return out;
}

export function progressOf(state: State, id: string): Progress {
  return state.upgrades.progress[id] ?? { coins: 0, items: {}, accC: 0, acc: {} };
}

export function totalPaid(p: Progress): number {
  return p.coins + Object.values(p.items).reduce((a, b) => a + b, 0);
}

export function totalCost(c: Cost): number {
  return c.coins + Object.values(c.items).reduce((a, b) => a + b, 0);
}

/** Fracción pagada (0 a 1) del costo total. */
export function fractionOf(p: Progress, c: Cost): number {
  const total = totalCost(c);
  return total === 0 ? 1 : Math.min(1, totalPaid(p) / total);
}

export function fraction(state: State, data: GameData, up: Upgrade): number {
  return fractionOf(progressOf(state, up.id), costOf(state, data, up));
}

export function circlePos(data: GameData, id: string): [number, number] | undefined {
  return data.layout.upgrade_circles[id];
}

/** Lo que las puertas disponibles, la entrada de la arena y la cabaña tienen apartado (economia-v2 §4.1.7). */
export function reserveNeeds(state: State, data: GameData, arenaCost: Cost | null): Reserve {
  const r: Reserve = { specific: {}, anyFirewood: 0 };
  const add = (cost: Cost, p: Progress): void => {
    for (const [k, need] of Object.entries(cost.items)) {
      const left = Math.max(0, need - (p.items[k] ?? 0));
      if (k === 'firewood_any') r.anyFirewood += left;
      else r.specific[k] = (r.specific[k] ?? 0) + left;
    }
  };
  for (const up of data.balance.upgrades) {
    if (!requiresMet(state, up) || !appears(state, up)) continue;
    if (up.kind !== 'path' && up.kind !== 'loop') continue;
    const p = progressOf(state, up.id);
    // Desviación del spec: la cuerda de un camino solo cae cuando ya juntaste sus monedas. Apartarla antes deja la
    // tienda sin leña que vender justo cuando hacen falta esas monedas (la tienda se atascaría en la zona 1).
    if (up.kind === 'path' && state.coins + p.coins < up.coins) continue;
    add(baseCost(up), p);
  }
  if (arenaCost && !state.arena.paid) add(arenaCost, state.arena.progress);
  return r;
}

/**
 * Toma una pieza para pagar. Lo específico sale de la carga y luego del almacén. `firewood_any` sale primero del
 * almacén (la leña más barata primero), después de la carga, y nunca toma una pieza que otra clave del mismo costo
 * todavía necesita (`pending`: lo que falta de cada clave específica).
 */
export function takeFor(state: State, data: GameData, key: string, pending: Record<string, number> = {}): boolean {
  if (key === 'firewood_any') {
    const items = itemsOf(data, 'firewood', 'asc');
    const spare = (item: string): number => (state.stock[item] ?? 0) + countItem(state.carry, item) - (pending[item] ?? 0);
    for (const item of items) if (spare(item) > 0 && takeStock(state, item)) return true;
    for (const item of items) {
      const i = state.carry.indexOf(item);
      if (i >= 0 && spare(item) > 0) { state.carry.splice(i, 1); return true; }
    }
    return false;
  }
  const i = state.carry.lastIndexOf(key);
  if (i >= 0) { state.carry.splice(i, 1); return true; }
  return takeStock(state, key);
}

/** Un paso de pago sobre un círculo: devuelve true si el costo quedó completo. */
export function payTick(state: State, data: GameData, p: Progress, cost: Cost, dt: number): boolean {
  const fill = data.layout.buy.fill_s;
  p.accC += (cost.coins / fill) * dt;
  while (p.accC >= 1 && p.coins < cost.coins && state.coins > 0) {
    p.accC -= 1; p.coins++; state.coins--; state.idleT = 0;
  }
  // Lo específico se cobra antes que la leña cualquiera, y esta respeta lo que aquello aún necesita.
  const pending: Record<string, number> = {};
  for (const [k, need] of Object.entries(cost.items)) if (k !== 'firewood_any') pending[k] = Math.max(0, need - (p.items[k] ?? 0));
  const keys = Object.entries(cost.items).sort(([a], [b]) => Number(a === 'firewood_any') - Number(b === 'firewood_any'));
  for (const [k, need] of keys) {
    p.acc[k] = (p.acc[k] ?? 0) + (need / fill) * dt;
    while (p.acc[k] >= 1 && (p.items[k] ?? 0) < need) {
      if (!takeFor(state, data, k, pending)) break;
      if (k in pending) pending[k]--;
      p.acc[k] -= 1; p.items[k] = (p.items[k] ?? 0) + 1; state.idleT = 0;
    }
    // Sin recursos no se acumula crédito: al volver a tenerlos paga a ritmo normal, no de golpe.
    p.acc[k] = Math.min(p.acc[k], 1);
  }
  p.accC = Math.min(p.accC, 1);
  return p.coins >= cost.coins && Object.entries(cost.items).every(([k, need]) => (p.items[k] ?? 0) >= need);
}

/** Abre una zona: la celebración congela el juego (ux-v2 §3). */
export function openZone(state: State, data: GameData, zoneKey: string): void {
  const zn = zoneNumber(zoneKey);
  state.world.deepest = Math.max(state.world.deepest, zn);
  state.world.earnedAt[zn] = state.earned;
  state.celebration = { zone: zn, t: 0 };
  state.mode = 'zone';
  state.events.push({ t: 'zone_open', zone: zn });
  void data;
}

/** Paga la mejora disponible sobre la que está parado el jugador. Devuelve el id si se completó. */
export function updateUpgrades(state: State, data: GameData, dt: number): string | null {
  const pl = state.player;
  for (const { up, status } of visibleUpgrades(state, data)) {
    if (status !== 'available') continue;
    const pos = circlePos(data, up.id);
    if (!pos || dist(pl.x, pl.y, pos[0], pos[1]) > data.layout.buy.radius) continue;

    const p = (state.upgrades.progress[up.id] ??= { coins: 0, items: {}, accC: 0, acc: {} });
    const cost = costOf(state, data, up);
    if (!payTick(state, data, p, cost, dt)) return null; // un solo círculo a la vez
    state.coins += Math.max(0, p.coins - cost.coins); // el descuento llegó después de pagar: se devuelve el excedente

    state.upgrades.bought.push(up.id);
    delete state.upgrades.progress[up.id];
    state.sinceBuyT = 0;
    state.events.push({ t: 'buy', id: up.id });
    const hire = up.effect.hire;
    if (typeof hire === 'string') state.events.push({ t: 'hire', id: up.id, kind: hire as 'lenador' });
    if (typeof up.effect.unlock_zone === 'string') openZone(state, data, up.effect.unlock_zone);
    return up.id;
  }
  return null;
}
