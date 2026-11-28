// Guardado: serializar y deserializar el estado completo (clave bosque.save.v1, design/ux.md §5).
//
// El texto guardado NO es de confianza: el localStorage se comparte con cualquier otra página del
// mismo origen, y cualquiera puede editarlo. Por eso deserialize no devuelve el objeto leído:
// arma un estado NUEVO campo por campo, con tipos, rangos, longitudes y claves conocidas.
// Lo que no pasa se descarta entero (null) y el juego empieza una partida nueva.
import { zoneNumber } from './estado';
import type { Animal, AnimalKind, Customer, GameData, Item, State, Tree, TreeKind, UpgradeProgress } from './tipos';

export const SAVE_KEY = 'bosque.save.v1';
export const SAVE_BACKUP_KEY = 'bosque.save.backup';
export const SAVE_VERSION = 1;

// Límites de seguridad de la validación (no son valores de juego): cotas holgadas que una
// partida real nunca alcanza y que impiden que un guardado manipulado cuelgue la página.
/** Largo máximo del texto guardado; una partida real pesa unos pocos KB. */
export const MAX_SAVE_CHARS = 200_000;
const MAX_ENTITIES = 256; // árboles o animales
const MAX_CUSTOMERS = 64;
const MAX_COUNT = 1e9; // monedas, contadores, ids
const MAX_TIME = 1e9; // segundos
const MAX_TICK = 1e12;
const COORD_MARGIN = 1000; // píxeles fuera del mundo que se toleran (los clientes entran desde fuera)
const TREE_VARIANTS = 3;

/** Texto JSON de la partida. Los eventos pendientes del paso son efímeros y no se guardan. */
export function serialize(state: State): string {
  return JSON.stringify({ version: SAVE_VERSION, state: { ...state, events: [] } });
}

class Invalido extends Error {}
const fail = (): never => { throw new Invalido(); };

const PROHIBIDAS: readonly string[] = ['__proto__', 'constructor', 'prototype'];

/** Un objeto plano con exactamente las claves dadas: ni de más, ni de menos, ni heredadas. */
function obj(v: unknown, keys: readonly string[]): Record<string, unknown> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return fail();
  const own = Object.keys(v);
  for (const k of own) if (PROHIBIDAS.includes(k) || !keys.includes(k)) return fail();
  for (const k of keys) if (!Object.hasOwn(v, k)) return fail();
  return v as Record<string, unknown>;
}

function num(v: unknown, lo: number, hi: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) return fail();
  return v;
}

function int(v: unknown, lo: number, hi: number): number {
  if (!Number.isInteger(v)) return fail();
  return num(v, lo, hi);
}

function bool(v: unknown): boolean {
  if (typeof v !== 'boolean') return fail();
  return v;
}

function oneOf<T extends string | number>(v: unknown, options: readonly T[]): T {
  if (!options.includes(v as T)) return fail();
  return v as T;
}

function arr(v: unknown, max: number): unknown[] {
  if (!Array.isArray(v) || v.length > max) return fail();
  return v;
}

const face = (v: unknown): 1 | -1 => oneOf(v, [1, -1] as const);

function unique<T>(list: T[]): T[] {
  if (new Set(list).size !== list.length) return fail();
  return list;
}

const STATE_KEYS = [
  'mode', 't', 'tick', 'seed', 'rng', 'player', 'carry', 'coins', 'groundCoins', 'counter', 'customers',
  'nextCustomerId', 'spawnT', 'spawned', 'scarfPending', 'trees', 'animals', 'upgrades', 'cards', 'stats',
  'idleT', 'settings', 'events',
] as const;

function validar(raw: unknown, data: GameData): State {
  const b = data.balance;
  const top = obj(raw, ['version', 'state']);
  if (top.version !== SAVE_VERSION) return fail();
  const s = obj(top.state, STATE_KEYS);

  // Lo que se permite sale de los datos del juego.
  const upgradeIds = b.upgrades.map(u => u.id);
  const cardIds = data.cartas.map(c => c.id);
  const zones = Object.keys(b.zones).map(zoneNumber);
  const treeKinds = Object.keys(b.trees) as TreeKind[];
  const animalKinds = Object.keys(b.animals) as AnimalKind[];
  const items = Object.keys(b.resources) as Item[];
  const meats = items.filter(i => i !== 'wood');
  let maxCarry = b.player.carry_capacity;
  for (const u of b.upgrades) if (typeof u.effect.carry_capacity === 'number') maxCarry = Math.max(maxCarry, u.effect.carry_capacity);

  const x = (v: unknown): number => num(v, -COORD_MARGIN, b.world.width + COORD_MARGIN);
  const y = (v: unknown): number => num(v, -COORD_MARGIN, b.world.height + COORD_MARGIN);
  const time = (v: unknown): number => num(v, -MAX_TIME, MAX_TIME);
  const count = (v: unknown): number => int(v, 0, MAX_COUNT);

  let mode = oneOf(s.mode, ['play', 'card', 'diary'] as const);
  if (mode === 'diary') mode = 'play'; // el diario abierto se carga como juego en curso

  const p = obj(s.player, ['x', 'y', 'face', 'moving', 'hitT', 'dropT']);
  const player: State['player'] = {
    x: num(p.x, 0, b.world.width), y: num(p.y, 0, b.world.height), face: face(p.face), moving: bool(p.moving),
    hitT: time(p.hitT), dropT: time(p.dropT),
  };

  const carry = arr(s.carry, maxCarry).map(i => oneOf(i, items));

  const c = obj(s.counter, ['meat', 'serveT', 'dropT']);
  const counter: State['counter'] = {
    meat: arr(c.meat, b.shop.counter_capacity).map(i => oneOf(i, meats)),
    serveT: time(c.serveT), dropT: time(c.dropT),
  };

  const customers = arr(s.customers, MAX_CUSTOMERS).map((v): Customer => {
    const o = obj(v, ['id', 'x', 'y', 'wants', 'served', 'phase', 'variant', 'scarf', 'face']);
    const wants = int(o.wants, 0, b.customers.buy_max);
    return {
      id: count(o.id), x: x(o.x), y: y(o.y), wants, served: int(o.served, 0, wants),
      phase: oneOf(o.phase, ['arriving', 'waiting', 'leaving'] as const),
      variant: int(o.variant, 0, data.layout.customers.variants - 1), scarf: bool(o.scarf), face: face(o.face),
    };
  });
  unique(customers.map(k => k.id));

  const trees = arr(s.trees, MAX_ENTITIES).map((v): Tree => {
    const o = obj(v, ['id', 'kind', 'x', 'y', 'hp', 'alive', 'respawnT', 'zone', 'variant']);
    const kind = oneOf(o.kind, treeKinds);
    return {
      id: count(o.id), kind, x: x(o.x), y: y(o.y), hp: num(o.hp, -MAX_COUNT, b.trees[kind].hp), alive: bool(o.alive),
      respawnT: time(o.respawnT), zone: oneOf(o.zone, zones), variant: int(o.variant, 0, TREE_VARIANTS - 1),
    };
  });
  unique(trees.map(k => k.id));

  const animals = arr(s.animals, MAX_ENTITIES).map((v): Animal => {
    const o = obj(v, ['id', 'kind', 'x', 'y', 'homeX', 'homeY', 'hp', 'alive', 'respawnT', 'fleeT', 'fx', 'fy', 'face', 'zone']);
    const kind = oneOf(o.kind, animalKinds);
    return {
      id: count(o.id), kind, x: x(o.x), y: y(o.y), homeX: x(o.homeX), homeY: y(o.homeY),
      hp: num(o.hp, -MAX_COUNT, b.animals[kind].hp), alive: bool(o.alive), respawnT: time(o.respawnT),
      fleeT: time(o.fleeT), fx: num(o.fx, -2, 2), fy: num(o.fy, -2, 2), face: face(o.face), zone: oneOf(o.zone, zones),
    };
  });
  unique(animals.map(k => k.id));

  const u = obj(s.upgrades, ['bought', 'progress']);
  const bought = unique(arr(u.bought, upgradeIds.length).map(id => oneOf(id, upgradeIds)));
  if (typeof u.progress !== 'object' || u.progress === null || Array.isArray(u.progress)) return fail();
  const progress: Record<string, UpgradeProgress> = {};
  for (const id of Object.keys(u.progress)) {
    if (PROHIBIDAS.includes(id) || !upgradeIds.includes(id)) return fail();
    const up = b.upgrades.find(k => k.id === id)!;
    const o = obj((u.progress as Record<string, unknown>)[id], ['coins', 'wood', 'accC', 'accW']);
    progress[id] = { coins: int(o.coins, 0, up.coins), wood: int(o.wood, 0, up.wood), accC: num(o.accC, 0, 1), accW: num(o.accW, 0, 1) };
  }

  const k = obj(s.cards, ['found', 'sinceDropT', 'actions', 'loot', 'open']);
  const found = unique(arr(k.found, cardIds.length).map(id => oneOf(id, cardIds)));
  let loot: State['cards']['loot'] = null;
  if (k.loot !== null) {
    const o = obj(k.loot, ['id', 'x', 'y']);
    loot = { id: oneOf(o.id, cardIds), x: x(o.x), y: y(o.y) };
  }
  const open = k.open === null ? null : oneOf(k.open, cardIds);
  // Una carta abierta es una carta ya encontrada, y solo hay carta abierta en el modo carta.
  if ((mode === 'card') !== (open !== null)) return fail();
  if (open !== null && !found.includes(open)) return fail();
  const cards: State['cards'] = { found, sinceDropT: num(k.sinceDropT, 0, MAX_TIME), actions: count(k.actions), loot, open };

  const st = obj(s.stats, ['trees', 'animals', 'sales']);
  const settings = obj(s.settings, ['muted']);
  arr(s.events, 0); // los eventos no se guardan: solo se acepta la lista vacía

  return {
    mode, t: num(s.t, 0, MAX_TIME), tick: int(s.tick, 0, MAX_TICK),
    seed: num(s.seed, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER), rng: int(s.rng, -(2 ** 31), 2 ** 31 - 1),
    player, carry, coins: count(s.coins), groundCoins: count(s.groundCoins), counter, customers,
    nextCustomerId: count(s.nextCustomerId), spawnT: time(s.spawnT), spawned: count(s.spawned),
    scarfPending: bool(s.scarfPending), trees, animals, upgrades: { bought, progress }, cards,
    stats: { trees: count(st.trees), animals: count(st.animals), sales: count(st.sales) },
    idleT: num(s.idleT, 0, MAX_TIME), settings: { muted: bool(settings.muted) }, events: [],
  };
}

/**
 * Devuelve un estado nuevo armado desde el texto guardado, o null si el texto está dañado,
 * es de otra versión o trae cualquier cosa fuera de lo esperado. Nunca lanza.
 */
export function deserialize(text: string, data: GameData): State | null {
  if (typeof text !== 'string' || text.length > MAX_SAVE_CHARS) return null;
  try {
    return validar(JSON.parse(text), data);
  } catch {
    return null;
  }
}
