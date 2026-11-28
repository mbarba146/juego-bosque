// Estado inicial y utilidades compartidas de la lógica (design/spec-maqueta.md).
import { rand } from './rules';
import type { Animal, AnimalKind, Customer, GameData, Item, State, Stats, Tree, TreeKind } from './tipos';

export function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** Número de zona ("zone_2" -> 2). */
export function zoneNumber(key: string): number {
  return Number(key.replace('zone_', '')) || 1;
}

/** Zona a la que pertenece una altura del mundo (la zona 1 es la base y el linde). */
export function zoneAt(data: GameData, y: number): number {
  let best = 1;
  let bestMin = Infinity;
  for (const [key, z] of Object.entries(data.balance.zones)) {
    if (y >= z.y_min && y < z.y_max + 0.0001 && z.y_min < bestMin) {
      best = zoneNumber(key);
      bestMin = z.y_min;
    }
  }
  return best;
}

/** Estadísticas del jugador y la tienda según las mejoras compradas, aplicadas en orden de compra. */
export function derive(state: State, data: GameData): Stats {
  const b = data.balance;
  const s: Stats = {
    capacity: b.player.carry_capacity,
    damage: b.player.damage,
    speed: b.player.speed,
    seller: false,
    queueMax: b.shop.queue_max,
    spawnInterval: b.customers.spawn_interval_s,
    zones: Object.entries(b.zones).filter(([, z]) => z.unlocked).map(([k]) => k),
  };
  for (const id of state.upgrades.bought) {
    const up = b.upgrades.find(u => u.id === id);
    if (!up) continue;
    const e = up.effect;
    if (typeof e.carry_capacity === 'number') s.capacity = e.carry_capacity;
    if (typeof e.damage === 'number') s.damage = e.damage;
    if (typeof e.speed === 'number') s.speed = e.speed;
    if (e.seller === true) s.seller = true;
    if (typeof e.queue_max === 'number') s.queueMax = e.queue_max;
    if (typeof e.spawn_interval_s === 'number') s.spawnInterval = e.spawn_interval_s;
    if (typeof e.unlock_zone === 'string' && !s.zones.includes(e.unlock_zone)) s.zones.push(e.unlock_zone);
  }
  return s;
}

/** Altura mínima que puede pisar el jugador: la cerca de la zona 2 cierra el paso hasta comprar el camino. */
export function minWalkY(data: GameData, stats: Stats): number {
  const z2 = data.balance.zones.zone_2;
  const top = z2 ? z2.y_min : 0;
  const open = stats.zones.includes('zone_2');
  return open ? top + 8 : data.layout.fence.y + 6;
}

export function freeSpace(state: State, stats: Stats): number {
  return stats.capacity - state.carry.length;
}

export function countItem(items: Item[], item: Item): number {
  let n = 0;
  for (const i of items) if (i === item) n++;
  return n;
}

/** Cola de clientes activos (los que no se van), en orden de llegada. */
export function queueOf(state: State): Customer[] {
  return state.customers.filter(c => c.phase !== 'leaving');
}

export function queueSlotX(data: GameData, index: number): number {
  return data.layout.queue.x0 + data.layout.queue.spacing * index;
}

export function makeCustomer(state: State, data: GameData, x: number, phase: Customer['phase']): Customer {
  const b = data.balance;
  const lay = data.layout.customers;
  const wants = b.customers.buy_min + Math.floor(rand(state) * (b.customers.buy_max - b.customers.buy_min + 1));
  const variant = Math.floor(rand(state) * lay.variants);
  // Bufanda amarilla: pista de las cartas 1 y 5. Una de cada `scarf_every` y siempre la que sigue a la carta 5.
  const scarf = state.scarfPending || state.spawned % lay.scarf_every === lay.scarf_first_index;
  state.scarfPending = false;
  state.spawned++;
  // La clienta de la bufanda no pide carne: llega, deja una moneda y se va (ver serve en mostrador.ts).
  const c: Customer = {
    id: state.nextCustomerId++, x, y: data.layout.queue.y, wants: scarf ? 0 : wants, served: 0, phase, variant, scarf, face: -1,
  };
  return c;
}

function placeSpots(state: State, data: GameData, zoneKey: string, kinds: [string, number][], taken: [number, number][]): [string, number, number][] {
  const z = data.balance.zones[zoneKey];
  const pl = data.layout.placement;
  const top = z.y_min + pl.zone_top_margin + 24;
  const bottom = z.y_max >= data.balance.world.height ? pl.base_clear_y : z.y_max - pl.zone_top_margin;
  const out: [string, number, number][] = [];
  for (const [kind, n] of kinds) {
    for (let i = 0; i < n; i++) {
      let x = 0;
      let y = 0;
      for (let tries = 0; tries < pl.max_tries; tries++) {
        x = Math.round(pl.margin_x + rand(state) * (data.balance.world.width - 2 * pl.margin_x));
        y = Math.round(top + rand(state) * (bottom - top));
        if (taken.every(([tx, ty]) => dist(tx, ty, x, y) >= pl.min_spacing)) break;
      }
      taken.push([x, y]);
      out.push([kind, x, y]);
    }
  }
  return out;
}

/** Una partida nueva, determinista con la semilla. */
export function newState(data: GameData, seed: number): State {
  const b = data.balance;
  const state: State = {
    mode: 'play', t: 0, tick: 0, seed, rng: seed | 0,
    player: { x: data.layout.player.start[0], y: data.layout.player.start[1], face: 1, moving: false, hitT: 0, dropT: 0 },
    carry: [], coins: 0, groundCoins: 0,
    counter: { meat: [], serveT: 0, dropT: 0 },
    customers: [], nextCustomerId: 1, spawnT: b.customers.spawn_interval_s, spawned: 0, scarfPending: false,
    trees: [], animals: [],
    upgrades: { bought: [], progress: {} },
    cards: { found: [], sinceDropT: 0, actions: 0, loot: null, open: null },
    stats: { trees: 0, animals: 0, sales: 0 },
    idleT: 0,
    settings: { muted: false },
    events: [],
  };

  const taken: [number, number][] = [[data.layout.counter.x, data.layout.counter.y]];
  let animalId = 1;
  let treeId = 1;
  for (const zoneKey of Object.keys(b.zones).sort()) {
    const z = b.zones[zoneKey];
    const zn = zoneNumber(zoneKey);
    const spots = placeSpots(state, data, zoneKey, [...Object.entries(z.trees), ...Object.entries(z.animals)], taken);
    for (const [kind, x, y] of spots) {
      if (kind in b.trees) {
        state.trees.push({
          id: treeId++, kind: kind as TreeKind, x, y, hp: b.trees[kind].hp, alive: true, respawnT: 0, zone: zn,
          variant: Math.floor(rand(state) * 3),
        } satisfies Tree);
      } else {
        const a = b.animals[kind];
        state.animals.push({
          id: animalId++, kind: kind as AnimalKind, x, y, homeX: x, homeY: y, hp: a.hp, alive: true,
          respawnT: 0, fleeT: 0, fx: 0, fy: 0, face: rand(state) < 0.5 ? 1 : -1, zone: zn,
        } satisfies Animal);
      }
    }
  }
  // El primer conejo queda a la mano de la base, para que el arranque se entienda.
  const first = state.animals.find(a => a.kind === 'rabbit' && a.zone === 1);
  if (first) {
    first.x = first.homeX = data.layout.first_rabbit[0];
    first.y = first.homeY = data.layout.first_rabbit[1];
  }
  // Clientes que ya esperan al abrir.
  for (let i = 0; i < b.shop.queue_start; i++) {
    const c = makeCustomer(state, data, queueSlotX(data, i), 'waiting');
    state.customers.push(c);
  }
  return state;
}
