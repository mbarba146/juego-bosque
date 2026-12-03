// Estado inicial y utilidades compartidas de la lógica (economia-v2, ux-v2).
import { piesOcupados, reservas } from './estructuras';
import { NO_RESERVE, sellableCount, type Reserve } from './almacen';
import { crearMonte } from './osos/inicial';
import { rand } from './rules';
import type { Animal, Category, Customer, GameData, Item, Progress, State, Stats, Tree } from './tipos';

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

/** Zona a la que pertenece una altura del mundo (la zona 1 incluye la base). */
export function zoneAt(data: GameData, y: number): number {
  for (const [key, z] of Object.entries(data.balance.zones)) {
    if (y >= z.y_min && y < z.y_max) return zoneNumber(key);
  }
  return 1;
}

/** Estadísticas del jugador y la tienda según las mejoras compradas, en orden de compra; carga, velocidad, daño y fila toman el máximo. */
export function derive(state: State, data: GameData): Stats {
  const b = data.balance;
  const s: Stats = {
    capacity: b.player.carry_capacity, damage: b.player.damage, speed: b.player.speed,
    seller: 0, registers: 1, queueMax: b.shop.queue_max, spawnMult: 1, meatMult: 1, shotgun: false,
    zones: Object.entries(b.zones).filter(([, z]) => z.unlocked).map(([k]) => k),
    hires: {}, combat: {}, respawnAt: null, arenaEntryMult: 1,
  };
  for (const id of state.upgrades.bought) {
    const up = b.upgrades.find(u => u.id === id);
    if (!up) continue;
    const e = up.effect;
    if (typeof e.carry_capacity === 'number') s.capacity = Math.max(s.capacity, e.carry_capacity);
    if (typeof e.damage === 'number') s.damage = Math.max(s.damage, e.damage);
    if (typeof e.speed === 'number') s.speed = Math.max(s.speed, e.speed);
    if (typeof e.queue_max === 'number') s.queueMax = Math.max(s.queueMax, e.queue_max);
    if (typeof e.spawn_mult === 'number') s.spawnMult *= e.spawn_mult;
    if (typeof e.meat_price_mult === 'number') s.meatMult = e.meat_price_mult;
    if (e.shotgun === true) s.shotgun = true;
    if (typeof e.hire === 'string') s.hires[e.hire] = 1;
    if (typeof e.employee_level === 'string') s.hires[e.employee_level] = (s.hires[e.employee_level] ?? 0) + 1;
    if (typeof e.combat_upgrade === 'string') s.combat[e.combat_upgrade] = (s.combat[e.combat_upgrade] ?? 0) + 1;
    if (typeof e.respawn_at === 'string') s.respawnAt = e.respawn_at;
    if (typeof e.arena_entry_mult === 'number') s.arenaEntryMult = e.arena_entry_mult;
    if (typeof e.unlock_zone === 'string' && !s.zones.includes(e.unlock_zone)) s.zones.push(e.unlock_zone);
  }
  s.seller = s.hires.vendedor ?? 0;
  s.registers = Math.min(b.shop.registers_max, 1 + (s.hires.cajera ?? 0));
  return s;
}

/** Número de la zona de la arena (la de `unlock.arena`; si ninguna lo marca, la última del balance). */
export function arenaZone(data: GameData): number {
  const entries = Object.entries(data.balance.zones);
  const marked = entries.find(([, z]) => z.unlock?.arena === true);
  return zoneNumber((marked ?? entries[entries.length - 1])[0]);
}

/** Última zona que se camina: la anterior a la arena. */
export function lastWalkZone(data: GameData): number {
  return arenaZone(data) - 1;
}

/** Huecos de los contadores por zona (índice 0 sin uso y hasta la zona de la arena). */
export function zoneSlots(data: GameData): number {
  return arenaZone(data) + 1;
}

/** Zona más honda abierta según las mejoras compradas. */
export function deepestZone(stats: Stats): number {
  return Math.max(1, ...stats.zones.map(zoneNumber));
}

/** Altura mínima que puede pisar el jugador: la cerca de la zona siguiente cierra el paso (borde superior de la más honda abierta). */
export function minWalkY(data: GameData, stats: Stats): number {
  const deepest = Math.min(lastWalkZone(data), deepestZone(stats));
  return data.balance.zones[`zone_${deepest}`].y_min + 8;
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

/** Categoría que pide el siguiente cliente (economia-v2 §4.1.4): sigue al almacén, con la base de la zona. */
export function pickCategory(state: State, data: GameData, share: number, reserve: Reserve = NO_RESERVE): Category {
  if (share >= 1) return 'firewood';
  if (share <= 0) return 'meat';
  const cap = data.balance.firewood.mix_stock_cap;
  const L = Math.min(cap, sellableCount(state, data, 'firewood', reserve));
  const C = Math.min(cap, sellableCount(state, data, 'meat', reserve));
  const f = share * (L + 1);
  const m = (1 - share) * (C + 1);
  return rand(state) < f / (f + m) ? 'firewood' : 'meat';
}

export function makeCustomer(state: State, data: GameData, x: number, phase: Customer['phase'], forceCat?: Category, reserve: Reserve = NO_RESERVE): Customer {
  const b = data.balance;
  const lay = data.layout.customers;
  const zone = b.zones[`zone_${Math.min(lastWalkZone(data), state.world.deepest)}`];
  const wants = zone.buy_min + Math.floor(rand(state) * (zone.buy_max - zone.buy_min + 1));
  const variant = Math.floor(rand(state) * lay.variants);
  const cat = forceCat ?? pickCategory(state, data, zone.firewood_share, reserve);
  // Bufanda amarilla: pista de las cartas 1 y 5. Una de cada `scarf_every` y siempre la que sigue a la carta 5.
  const scarf = state.scarfPending || state.spawned % lay.scarf_every === lay.scarf_first_index;
  state.scarfPending = false;
  state.spawned++;
  const patience = state.rush.phase === 'active' ? b.rush.patience_s : b.customers.patience_s;
  // La clienta de la bufanda no pide nada: llega, deja una moneda y se va (ver serve en mostrador.ts).
  return {
    id: state.nextCustomerId++, x, y: data.layout.queue.y, cat, wants: scarf ? 0 : wants, served: 0, phase, variant, scarf,
    face: -1, patience, patienceMax: patience, opened: false, serving: false, angry: false, spent: 0,
  };
}

export function placeSpots(state: State, data: GameData, zoneKey: string, kinds: [string, number][], taken: [number, number][]): [string, number, number][] {
  const z = data.balance.zones[zoneKey];
  const pl = data.layout.placement;
  const top = z.y_min + pl.zone_top_margin + pl.top_extra;
  const bottom = z.y_max >= data.balance.world.height ? pl.base_clear_y : z.y_max - pl.zone_top_margin;
  const out: [string, number, number][] = [];
  const vedadoArbol = reservas(data), vedadoAnimal = reservas(data, false);
  for (const [kind, n] of kinds) {
    const vedado = kind in data.balance.trees ? vedadoArbol : vedadoAnimal;
    for (let i = 0; i < n; i++) {
      let x = 0;
      let y = 0;
      for (let tries = 0; tries < pl.max_tries; tries++) {
        x = Math.round(pl.margin_x + rand(state) * (data.balance.world.width - 2 * pl.margin_x));
        y = Math.round(top + rand(state) * (bottom - top));
        if (taken.every(([tx, ty]) => dist(tx, ty, x, y) >= pl.min_spacing) && !vedado.some(r => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1)) break;
      }
      taken.push([x, y]);
      out.push([kind, x, y]);
    }
  }
  return out;
}

export function emptyProgress(): Progress {
  return { coins: 0, items: {}, accC: 0, acc: {} };
}

/** Una partida nueva, determinista con la semilla. */
export function newState(data: GameData, seed: number): State {
  const b = data.balance;
  const state: State = {
    mode: 'play', t: 0, tick: 0, seed, rng: seed | 0, resumeT: 0,
    player: { x: data.layout.player.start[0], y: data.layout.player.start[1], face: 1, moving: false, hitT: 0, dropT: 0, stunT: 0 },
    carry: [], coins: 0, groundCoins: 0, earned: 0, stock: {}, regT: [0, 0, 0],
    customers: [], nextCustomerId: 1, spawnT: b.zones.zone_1.customer_spawn_s, spawned: 0, scarfPending: false,
    trees: [], animals: [],
    upgrades: { bought: [], progress: {} },
    cards: { found: [], sinceDropT: 0, actions: 0, loot: null, open: null, eligActions: 0, jitter: [] },
    stats: { trees: 0, animals: 0, sales: 0, angry: 0, kills: {}, zoneActions: Array(zoneSlots(data)).fill(0), zoneKills: Array(zoneSlots(data)).fill(0) },
    world: { deepest: 1, earnedAt: Array(zoneSlots(data)).fill(0) },
    rush: { phase: 'idle', t: 0, nextAt: b.rush.first_at_s, count: 0, served: 0, tips: 0, lost: 0, best: 0, last: null },
    combo: { n: 0, t: 0, best: 0 },
    sinceBuyT: 0,
    employees: [], nextEmployeeId: 1, dropBox: [],
    arena: { paid: false, progress: emptyProgress(), deaths: 0, inside: false, won: false, cabinAt: null, terminado: false },
    monte: crearMonte(data),
    celebration: null,
    final: null,
    idleT: 0,
    settings: { muted: false },
    events: [],
  };

  // Variación fija de las cartas por partida (economia-v2 §9: ±15 %).
  for (let i = 0; i < b.card_drops.cards.length; i++) {
    state.cards.jitter.push(1 + (rand(state) * 2 - 1) * b.card_drops.earned_jitter);
  }

  const lay = data.layout;
  const taken: [number, number][] = [[lay.counter.x, lay.counter.y], lay.landmarks.drop_box, lay.landmarks.encino, lay.landmarks.arena_circle];
  for (const p of Object.values(lay.upgrade_circles)) taken.push(p);
  taken.push(...piesOcupados(data)); // ningún árbol ni animal nace donde va una estructura (B6)
  let animalId = 1;
  let treeId = 1;
  for (const zoneKey of Object.keys(b.zones).sort()) {
    const z = b.zones[zoneKey];
    const zn = zoneNumber(zoneKey);
    const trees = Object.entries(z.trees).map(([k, n]): [string, number] => [k, n]);
    // Los árboles antiguos de la zona de los osos tienen sitio fijo (cada uno en el territorio de un oso): landmarks.antiguos.
    const fixedAncient = zn === data.osos.zona ? lay.landmarks.antiguos.slice(0, z.trees.ancient ?? 0) : [];
    if (fixedAncient.length > 0) {
      const t = trees.find(([k]) => k === 'ancient');
      if (t) t[1] -= fixedAncient.length;
    }
    const spots = placeSpots(state, data, zoneKey, [...trees, ...Object.entries(z.animals)], taken);
    spots.unshift(...fixedAncient.map(([x, y]): [string, number, number] => ['ancient', x, y]));
    for (const [kind, x, y] of spots) {
      if (kind in b.trees) {
        state.trees.push({
          id: treeId++, kind, x, y, hp: b.trees[kind].hp, alive: true, respawnT: 0, zone: zn,
          variant: Math.floor(rand(state) * data.layout.placement.tree_variants),
        } satisfies Tree);
      } else {
        const a = b.animals[kind];
        state.animals.push({
          id: animalId++, kind, x, y, homeX: x, homeY: y, hp: a.hp, alive: true,
          respawnT: 0, fleeT: 0, fx: 0, fy: 0, face: rand(state) < 0.5 ? 1 : -1, zone: zn, stunCd: 0,
        } satisfies Animal);
      }
    }
  }
  // Clientes que ya esperan al abrir: piden lo que dice el balance (leña).
  for (let i = 0; i < b.shop.queue_start; i++) {
    state.customers.push(makeCustomer(state, data, queueSlotX(data, i), 'waiting', b.firewood.first_customers_want));
  }
  return state;
}

/** Cartas que el jugador ya leyó: las encontradas menos la que sigue abierta. Las reacciones del mundo van contra estas. */
export function readCards(state: State): number[] {
  return state.cards.found.filter(id => id !== state.cards.open);
}
